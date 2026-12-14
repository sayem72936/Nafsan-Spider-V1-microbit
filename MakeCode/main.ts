// ============================================================================
//  NAFSAN micro:bit robots - shared core (same in every robot)
//  * Generic PCA9685 16-channel servo board (the common blue "16-channel 12-bit PWM / servo
//    driver"), I2C address 0x40 (no address jumpers bridged), wired to the micro:bit's I2C:
//    SDA -> P20, SCL -> P19, VCC -> 3V3, GND -> G (all on the breakout's I2C header)
//      servo S1..S8  -> PCA9685 channel 0..7       (50 Hz, pulse in microseconds)
//      servo S9      -> channel 8                  (only the Dog uses it: neck)
//      motor M1..M4  -> channel pairs (14,15) (12,13) (10,11) (8,9) -> IN1 / IN2 of the
//                       DRV8833 motor-driver modules (2 motors per module)
//  * Bluetooth LE UART: the phone app sends text commands ending in a newline
//  * HC-SR04P ultrasonic sensor (3.3 V version) on P1 (TRIG) / P2 (ECHO)
//  No extensions needed except "bluetooth" (already in pxt.json).
// ============================================================================

namespace drv {
    const ADDR = 0x40
    // IN1 / IN2 channels of M1..M4
    const M_IN1 = [14, 12, 10, 8]
    const M_IN2 = [15, 13, 11, 9]
    // The DRV8833 gives the motors the full battery voltage (7.4 V); TT motors are 3-6 V motors,
    // so full speed (255) is limited to this share of the time.
    export let MOTOR_MAX_PCT = 75
    let ready = false

    function w8(reg: number, v: number) {
        const b = pins.createBuffer(2)
        b[0] = reg
        b[1] = v
        pins.i2cWriteBuffer(ADDR, b)
    }

    function r8(reg: number): number {
        pins.i2cWriteNumber(ADDR, reg, NumberFormat.UInt8BE, true)
        return pins.i2cReadNumber(ADDR, NumberFormat.UInt8BE)
    }

    /** Wake the PCA9685, 50 Hz, auto-increment on, every output off. */
    export function init() {
        w8(0x00, 0x00)
        const old = r8(0x00)
        w8(0x00, (old & 0x7F) | 0x10)          // sleep
        w8(0xFE, 121)                          // prescale: 25 MHz / 4096 / 50 Hz - 1
        w8(0x00, old)
        control.waitMicros(5000)
        w8(0x00, old | 0xA1)                   // restart + auto-increment + all-call
        w8(0x01, 0x04)                         // outputs push-pull (totem pole)
        ready = true
    }

    /** One PWM channel: on at 0, off at `off` (0..4095; 4095 = fully on). */
    export function pwm(ch: number, off: number) {
        if (!ready) init()
        off = Math.max(0, Math.min(4095, Math.round(off)))
        const b = pins.createBuffer(5)
        b[0] = 0x06 + 4 * ch
        if (off >= 4095) {                     // full on: bit 12 of ON_H
            b[1] = 0
            b[2] = 0x10
            b[3] = 0
            b[4] = 0
        } else {
            b[1] = 0
            b[2] = 0
            b[3] = off & 0xFF
            b[4] = (off >> 8) & 0x0F
        }
        pins.i2cWriteBuffer(ADDR, b)
    }

    /** Servo S1..S9, pulse in microseconds (0 = signal off, the servo goes limp). */
    export function servoUs(s: number, us: number) {
        pwm(s - 1, us <= 0 ? 0 : us * 4096 / 20000)
    }

    /** Servos S1..S8 in one I2C write. us[0] = S1 ... us[7] = S8 (shorter arrays: the rest off). */
    export function servosUs(us: number[]) {
        if (!ready) init()
        const b = pins.createBuffer(33)
        b[0] = 0x06                            // channel 0 = S1 first
        for (let ch = 0; ch < 8; ch++) {
            const v = ch < us.length && us[ch] > 0 ? Math.round(us[ch] * 4096 / 20000) : 0
            const i = 1 + 4 * ch
            b[i] = 0
            b[i + 1] = 0
            b[i + 2] = v & 0xFF
            b[i + 3] = (v >> 8) & 0x0F
        }
        pins.i2cWriteBuffer(ADDR, b)
    }

    /** Servo angle 0..180 deg -> pulse 544..2400 us (the same scale as the Arduino Servo library,
     *  so every angle tested in the CAD fit checks means the same thing here). */
    export function angleUs(deg: number): number {
        deg = Math.max(0, Math.min(180, deg))
        return 544 + deg * 1856 / 180
    }

    /** DC motor M1..M4, speed -255..255 (+ = "forward" as wired: motor red wire on OUT1 / OUT3). */
    export function motor(m: number, speed: number) {
        if (m < 1 || m > 4) return
        speed = Math.max(-255, Math.min(255, speed))
        const v = Math.abs(speed) * 4095 * MOTOR_MAX_PCT / (255 * 100)
        if (speed >= 0) {
            pwm(M_IN2[m - 1], 0)
            pwm(M_IN1[m - 1], v)
        } else {
            pwm(M_IN1[m - 1], 0)
            pwm(M_IN2[m - 1], v)
        }
    }

    export function motorsOff() {
        for (let m = 1; m <= 4; m++) motor(m, 0)
    }
}

namespace sonar {
    let trig = DigitalPin.P1
    let echo = DigitalPin.P2

    export function setPins(t: DigitalPin, e: DigitalPin) {
        trig = t
        echo = e
    }

    /** Distance in cm (400 = nothing in range). */
    export function cm(): number {
        pins.setPull(echo, PinPullMode.PullDown)
        pins.digitalWritePin(trig, 0)
        control.waitMicros(2)
        pins.digitalWritePin(trig, 1)
        control.waitMicros(10)
        pins.digitalWritePin(trig, 0)
        const us = pins.pulseIn(echo, PulseValue.High, 23000)
        if (us <= 0) return 400
        return Math.min(400, Math.idiv(us, 58))
    }
}

namespace link {
    export let connected = false
    export let lastCmd = 0
    let handler: (c: string) => void = null

    /** Start the Bluetooth UART; every character received is passed to `h`. */
    export function start(h: (c: string) => void) {
        handler = h
        bluetooth.startUartService()
        bluetooth.onBluetoothConnected(function () {
            connected = true
            lastCmd = control.millis()
        })
        bluetooth.onBluetoothDisconnected(function () {
            connected = false
            if (handler) handler("D")          // link lost: stop everything
        })
        bluetooth.onUartDataReceived(serial.delimiters(Delimiters.NewLine), function () {
            const s = bluetooth.uartReadUntil(serial.delimiters(Delimiters.NewLine))
            lastCmd = control.millis()
            for (let i = 0; i < s.length; i++) {
                const c = s.charAt(i)
                if (c != "\r" && c != " " && handler) handler(c)
            }
        })
    }

    export function send(s: string) {
        if (connected) bluetooth.uartWriteString(s + "\n")
    }
}

function clamp(v: number, lo: number, hi: number): number {
    return v < lo ? lo : (v > hi ? hi : v)
}

/** 0..1 eased (cosine) */
function smooth(s: number): number {
    return 0.5 - 0.5 * Math.cos(Math.PI * s)
}

/** Short tone on the micro:bit V2 speaker, without stopping the program. */
function beep(ms: number, hz: number) {
    control.inBackground(function () {
        music.playTone(hz, ms)
    })
}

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
