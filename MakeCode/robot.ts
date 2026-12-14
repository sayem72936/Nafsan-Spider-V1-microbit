// ============================================================================
//  NAFSAN SPIDER V1 - micro:bit edition: 4-legged walking robot, Bluetooth LE
// ============================================================================
//  Hardware : BBC micro:bit V2 on a micro:bit breakout board + a PCA9685 16-channel servo board
//             8 x SG90 servos on S1..S8:  S1 FL hip  S2 FL knee  S3 FR hip  S4 FR knee
//                                         S5 RL hip  S6 RL knee  S7 RR hip  S8 RR knee
//             HC-SR04P eyes: TRIG -> P1, ECHO -> P2 (3V3 / GND from the same headers)
//             2 x 18650 -> switch -> breakout power (micro:bit) and 5 V 3 A buck -> PCA9685 V+ (servos)
//  Phone app: PhoneApp/NafsanSpider_Controller.html (Web Bluetooth), or any
//             Bluetooth UART app that sends the characters below + newline.
//
//  Commands:  F forward  B back  L turn left  R turn right  S stop
//             G fwd-left  I fwd-right  H back-left  J back-right   Y crab left  T crab right
//             0..9 speed (slow..fast)  q fastest
//             U / u body higher / lower   K trot gait   k creep gait
//             P stand  O rest  C calibrate (every servo to 90 deg)
//             W wave  E dance  Z push-ups   A auto obstacle-avoid  M manual
//             V / v horn on / off   D stop everything   # app hello (failsafe + telemetry)
//  micro:bit buttons:  A = calibrate pose   B = wave   A+B = auto avoid on / off
// ============================================================================

// ---------------- calibration ----------------
// fine trim in degrees, after the horns are fitted in calibrate pose (see the guide)
const TRIM = [0, 0, 0, 0, 0, 0, 0, 0]
// a servo turns the wrong way? flip its 1 to -1
const DIR = [1, 1, 1, 1, 1, 1, 1, 1]

// ---------------- geometry (matches the 3D model, do not change) ----------------
const FWD = [-1, 1, -1, 1]          // FL FR RL RR: hip sign that moves the foot forward
const SIDE = [1, 1, -1, -1]         // hip sign that moves the foot to the left
const HIP_MIN = -40, HIP_MAX = 40   // tested collision-free range (CAD/check_fit.py)
const KNEE_MIN = -40, KNEE_MAX = 35

// ---------------- tuning ----------------
const STRIDE = 18, TURN = 16, LIFT = 28
const HEIGHT_MIN = -15, HEIGHT_MAX = 25
const MAX_STEP = 6.0                // deg per 20 ms tick outside the gait
const TICK_MS = 20
const FAILSAFE_MS = 700
const AVOID_CM = 20

// ---------------- state ----------------
let cur = [0, 0, 0, 0, 0, 0, 0, 0]
let tgt = [0, 0, 0, 0, 0, 0, 0, 0]
let height = 0
let speedLevel = 7
let trot = true
let vx = 0, vy = 0, wz = 0
let phase = 0
let walking = false
let autoMode = false
let smartApp = false
let calibrating = false
let distCm = 400
let avoidStep = 0, avoidUntil = 0
let horn = false

// key-frame actions: 8 joint angles + time in 10 ms units
const WAVE = [
    [0, 15, 0, 0, 0, 0, 0, -15, 40], [25, -40, 0, 0, 0, 0, 0, -15, 40], [-15, -40, 0, 0, 0, 0, 0, -15, 30],
    [25, -40, 0, 0, 0, 0, 0, -15, 30], [-15, -40, 0, 0, 0, 0, 0, -15, 30], [25, -40, 0, 0, 0, 0, 0, -15, 30],
    [0, 15, 0, 0, 0, 0, 0, -15, 40], [0, 0, 0, 0, 0, 0, 0, 0, 40]]
const DANCE = [
    [20, 15, 20, -15, 20, -15, 20, 15, 30], [-20, -15, -20, 15, -20, 15, -20, -15, 30],
    [20, 15, 20, -15, 20, -15, 20, 15, 30], [-20, -15, -20, 15, -20, 15, -20, -15, 30],
    [0, 25, 0, 25, 0, -20, 0, -20, 30], [0, -20, 0, -20, 0, 25, 0, 25, 30],
    [0, 25, 0, 25, 0, -20, 0, -20, 30], [0, -20, 0, -20, 0, 25, 0, 25, 30],
    [30, 0, -30, 0, -30, 0, 30, 0, 35], [-30, 0, 30, 0, 30, 0, -30, 0, 35], [0, 0, 0, 0, 0, 0, 0, 0, 40]]
const PUSHUPS = [
    [0, 30, 0, 30, 0, 30, 0, 30, 40], [0, -25, 0, -25, 0, -25, 0, -25, 50], [0, 30, 0, 30, 0, 30, 0, 30, 50],
    [0, -25, 0, -25, 0, -25, 0, -25, 50], [0, 30, 0, 30, 0, 30, 0, 30, 50], [0, 0, 0, 0, 0, 0, 0, 0, 40]]
let action: number[][] = null
let actionIdx = 0
let frameStart = 0
let frameFrom = [0, 0, 0, 0, 0, 0, 0, 0]

function clampJoint(i: number, a: number): number {
    return i % 2 == 0 ? clamp(a, HIP_MIN, HIP_MAX) : clamp(a, KNEE_MIN, KNEE_MAX)
}

function writeServos() {
    const us: number[] = []
    for (let i = 0; i < 8; i++) us.push(drv.angleUs(90 + DIR[i] * clampJoint(i, cur[i]) + TRIM[i]))
    drv.servosUs(us)
}

function standPose(p: number[]) {
    for (let l = 0; l < 4; l++) {
        p[2 * l] = 0
        p[2 * l + 1] = height
    }
}

function startAction(a: number[][]) {
    walking = false
    vx = vy = wz = 0
    calibrating = false
    action = a
    actionIdx = 0
    frameStart = control.millis()
    for (let i = 0; i < 8; i++) frameFrom[i] = cur[i]
}

function stopAll() {
    action = null
    walking = false
    vx = vy = wz = 0
    calibrating = false
    standPose(tgt)
}

function drive(x: number, y: number, w: number) {
    action = null
    calibrating = false
    vx = x
    vy = y
    wz = w
    if (!walking) {
        walking = true
        phase = 0
    }
}

const OFF_T = [0.0, 0.5, 0.5, 0.0]
const OFF_C = [0.0, 0.5, 0.75, 0.25]

function gaitPose(dt: number) {
    let period = 1500 - 100 * speedLevel
    if (!trot) period *= 1.6
    phase += dt / period
    if (phase >= 1) phase -= 1
    const duty = trot ? 0.5 : 0.75
    for (let l = 0; l < 4; l++) {
        const a = clamp(STRIDE * (vx * FWD[l] + vy * SIDE[l]) + TURN * wz, HIP_MIN * 0.95, HIP_MAX * 0.95)
        let p = phase - (trot ? OFF_T[l] : OFF_C[l])
        if (p < 0) p += 1
        let hip = 0
        let knee = height
        if (p < 1 - duty) {
            const s = p / (1 - duty)
            hip = -a + 2 * a * smooth(s)
            knee = height - LIFT * Math.sin(Math.PI * s)
        } else {
            const s = (p - (1 - duty)) / duty
            hip = a - 2 * a * s
        }
        cur[2 * l] = hip
        cur[2 * l + 1] = knee
    }
}

function handle(c: string) {
    if (c >= "0" && c <= "9") {
        speedLevel = c.charCodeAt(0) - 48 + 1
        return
    }
    if (c == "F") drive(1, 0, 0)
    else if (c == "B") drive(-1, 0, 0)
    else if (c == "L") drive(0, 0, 1)
    else if (c == "R") drive(0, 0, -1)
    else if (c == "G") drive(1, 0, 0.6)
    else if (c == "I") drive(1, 0, -0.6)
    else if (c == "H") drive(-1, 0, -0.6)
    else if (c == "J") drive(-1, 0, 0.6)
    else if (c == "Y") drive(0, 1, 0)
    else if (c == "T") drive(0, -1, 0)
    else if (c == "S") {
        if (!autoMode) {
            walking = false
            vx = vy = wz = 0
            standPose(tgt)
        }
    }
    else if (c == "q") speedLevel = 10
    else if (c == "U") { height = Math.min(height + 5, HEIGHT_MAX); if (!walking && !action) standPose(tgt) }
    else if (c == "u") { height = Math.max(height - 5, HEIGHT_MIN); if (!walking && !action) standPose(tgt) }
    else if (c == "K") trot = true
    else if (c == "k") trot = false
    else if (c == "P") stopAll()
    else if (c == "O") { stopAll(); for (let l = 0; l < 4; l++) tgt[2 * l + 1] = KNEE_MIN + 10 }
    else if (c == "C") { stopAll(); height = 0; standPose(tgt); calibrating = true }
    else if (c == "W") startAction(WAVE)
    else if (c == "E") startAction(DANCE)
    else if (c == "Z") startAction(PUSHUPS)
    else if (c == "A") { autoMode = true; avoidStep = 0; beep(80, 2200) }
    else if (c == "M") { autoMode = false; stopAll() }
    else if (c == "V") { horn = true; music.ringTone(1800) }
    else if (c == "v") { horn = false; music.stopAllSounds() }
    else if (c == "D") { autoMode = false; stopAll(); horn = false; music.stopAllSounds() }
    else if (c == "#") { smartApp = true; beep(60, 2600) }
}

function autoAvoid() {
    const now = control.millis()
    if (avoidStep == 0) {
        if (distCm > 0 && distCm < AVOID_CM) {
            beep(120, 1500)
            drive(-1, 0, 0)
            avoidStep = 1
            avoidUntil = now + 1500
        } else drive(1, 0, 0)
    } else if (avoidStep == 1) {
        if (now > avoidUntil) {
            drive(0, 0, Math.randomBoolean() ? 1 : -1)
            avoidStep = 2
            avoidUntil = now + 2200
        }
    } else if (now > avoidUntil) avoidStep = 0
}

// ---------------- display: the micro:bit face ----------------
let shown = -1
function face() {
    let f = 0
    if (calibrating) f = 1
    else if (autoMode) f = 2
    else if (action) f = 3
    else if (walking) f = 4
    else if (link.connected) f = 5
    if (f == shown) return
    shown = f
    if (f == 0) basic.showIcon(IconNames.Asleep)
    else if (f == 1) basic.showIcon(IconNames.Target)
    else if (f == 2) basic.showIcon(IconNames.Surprised)
    else if (f == 3) basic.showIcon(IconNames.Happy)
    else if (f == 4) basic.showIcon(IconNames.Chessboard)
    else basic.showIcon(IconNames.Yes)
}

input.onButtonPressed(Button.A, function () { handle("C") })
input.onButtonPressed(Button.B, function () { handle("W") })
input.onButtonPressed(Button.AB, function () { handle(autoMode ? "M" : "A") })

// ---------------- start ----------------
sonar.setPins(DigitalPin.P1, DigitalPin.P2)
drv.init()
standPose(cur)
standPose(tgt)
for (let i = 0; i < 8; i++) {                  // one servo at a time: gentle on the battery
    drv.servoUs(i + 1, drv.angleUs(90 + DIR[i] * cur[i] + TRIM[i]))
    basic.pause(120)
}
link.start(handle)
beep(70, 2200)
basic.pause(120)
beep(70, 2800)

// ultrasonic + telemetry, 10 x per second
control.inBackground(function () {
    let n = 0
    while (true) {
        distCm = sonar.cm()
        if (autoMode && !action) autoAvoid()
        if (smartApp && ++n % 5 == 0) link.send("Eyes " + (distCm >= 400 ? "--" : "" + distCm) + " cm")
        basic.pause(100)
    }
})

// 50 Hz motion loop
let lastTick = control.millis()
basic.forever(function () {
    const now = control.millis()
    let dt = now - lastTick
    if (dt < TICK_MS) {
        basic.pause(TICK_MS - dt)
        return
    }
    if (dt > 100) dt = TICK_MS
    lastTick = now
    if (smartApp && !autoMode && walking && now - link.lastCmd > FAILSAFE_MS) {
        walking = false
        vx = vy = wz = 0
        standPose(tgt)
    }
    if (action) {
        const f = action[actionIdx]
        let s = (now - frameStart) / (f[8] * 10)
        if (s >= 1) s = 1
        for (let i = 0; i < 8; i++) {
            const goal = f[i] + (i % 2 == 1 ? height : 0)
            cur[i] = frameFrom[i] + (goal - frameFrom[i]) * smooth(s)
        }
        if (s >= 1) {
            for (let i = 0; i < 8; i++) frameFrom[i] = cur[i]
            frameStart = now
            actionIdx++
            if (actionIdx >= action.length) {
                action = null
                standPose(tgt)
            }
        }
    } else if (walking) {
        gaitPose(dt)
    } else {
        for (let i = 0; i < 8; i++) cur[i] += clamp(tgt[i] - cur[i], -MAX_STEP, MAX_STEP)
    }
    if (calibrating) for (let i = 0; i < 8; i++) cur[i] = 0
    writeServos()
    face()
})
