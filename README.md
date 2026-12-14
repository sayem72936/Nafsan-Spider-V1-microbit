# NAFSAN SPIDER V1 – micro:bit edition: 3D-printed 4-legged walking robot

![NAFSAN SPIDER V1 micro:bit](Images/spider_iso.png)

A four-legged spider that walks, turns, crab-walks, waves, dances and avoids obstacles on its own.
This edition runs on a **BBC micro:bit V2** in a **micro:bit breakout board** with a **PCA9685
servo board**, instead of an Arduino Nano. It moves on **8 SG90 micro servos** (2 per leg) and sees
with an **HC-SR04P** ultrasonic sensor (the "eyes" in its head). You drive it from a phone over the
micro:bit's own **Bluetooth**, so there is no HC-05 module. The micro:bit stands up through a slot in
the roof. Its LED display is the spider's face, and you can see it through a window in the back of
the shell.

What changed from the Arduino version:

- The Nano, the expansion board and the HC-05 (with its resistor divider) are replaced by **one
  micro:bit and one PCA9685 servo board**. Every servo plugs straight into the board.
- The buzzer is gone. The micro:bit V2 has a speaker.
- The body plate has new pads for the electronics carrier, and the shell is 8 mm wider to fit the PCA9685. The shell has a **roof slot** for the micro:bit
  (USB plugs in from above), a **rear window** for the display and the A / B buttons, and the
  switch moved to the front of the roof. Legs, hips and servos are unchanged.
- The program is **MakeCode** (a `.hex` file you drag onto the micro:bit). The phone app is a
  **Web Bluetooth page**, so there is nothing to install.

![The spider trotting (from the animation)](Images/spider_animation_preview.gif)

**▶ Watch the 3D animation:** [Images/spider_animation.mp4](Images/spider_animation.mp4). It shows
the parts going together, then the trot, spin, crab walk, creep gait, wave, dance, push-ups and auto
avoid. A copy of the robot program drives the legs, so the video moves the way the real robot does.

| Folder | What's inside |
|---|---|
| `STL/` | **The print files: 2 beds for a 200 × 200 mm printer**, laid out in print orientation, plus previews. `STL/single_parts/` has each part on its own for reprints. |
| `MakeCode/` | **`NafsanSpider_microbit.hex`: drag it onto the MICROBIT drive.** `main.ts` + `pxt.json` = the MakeCode project (`robot.ts` = the spider part of it). |
| `PhoneApp/` | **`NafsanSpider_Controller.html`**: the phone app (Web Bluetooth). `build_app.py` regenerates it. |
| `CAD/` | Parametric source (Python). `spider_generator.py` = the parts, `check_fit.py` = fit and collision tests (`check_fit_report.txt` = latest result), `bed_layouts.py` = print beds, `mb_hw.py` = the electronics carrier, breakout, PCA9685 + micro:bit model. |
| `Images/` | Rendered views, bed previews, the 2D design sheet, the wiring diagram, the step-by-step assembly pictures (`guide/`), the phone app screenshot and the 3D animation. |
| `NAFSAN Spider V1 (microbit) - Build Guide.pdf` | **This guide as a printable PDF.** `CAD/build_guide_pdf.py` rebuilds it. |

---

## 1. How it works

Each leg has two servos:

- **Hip servo** (in the body plate, shaft up) swings the leg forward and back.
- **Knee servo** (on the printed hip part) lifts the leg up and pushes it down.

The 4 legs sit on the diagonals (X layout). All 4 hips are identical, and so are all 4 legs, so you
print 4 of each. It walks in one of two gaits, and you switch between them in the app:

- **Trot:** diagonal legs step together. It is fast.
- **Creep:** one leg at a time. It is slower but steadier.

The micro:bit sends the 8 servo positions 50 times a second to the PCA9685 servo board
over I2C. It reads the HC-SR04P 10 times a second, and it talks to the phone over Bluetooth LE.

| Walking | Inside (shell removed) |
|---|---|
| ![walking](Images/spider_walking.png) | ![inside](Images/spider_inside.png) |

**Main sizes**

- Body plate: 122 × 110 mm.
- Whole robot: about 237 × 217 mm with the legs, and 98 mm tall.
- The body stands 40 mm off the ground, with 19 mm clearance under the battery.
- Each foot can lift up to 42 mm.

### Studs that fit LEGO® bricks: 2 × 4 on top, 2 × 4 underneath

- **On top: 8 studs** (2 × 4), standard 4.8 mm studs on the standard 8 mm brick grid, in the roof, between the micro:bit slot and the NAFSAN text. The body shell prints roof-down, so the studs stand in a pocket 1.8 mm deep with their tops level with the roof: the roof still prints flat, without supports. Push a 2 × 4 LEGO® brick or plate into the pocket, then build as big as you like on top of it.
- **Underneath: 8 sockets** (2 × 4), under the body plate, below the head. They take the studs of a 2 × 4 brick or plate from below. (Studs pointing down can't print, because the floor lies on the print bed.)
- Eight points hold far better than two, so the mount carries bigger builds: a rider, a sensor holder, a flag, a cargo box, a trailer hitch or your own add-on.
- Too tight or too loose with your bricks? Change `STUD_D` (studs) or `SOCKET_D` (sockets) in `CAD/lego.py` and re-run the generator; the notes at the top of that file say which way to go. `check_fit.py` checks that both spots are flat and solid and that a 2 × 4 brick on them stays clear of everything that moves.

### 2D design sheet

![2D design sheet](Images/spider_2D_design_sheet.png)

## 2. Parts list

| Qty | Part | Notes |
|---|---|---|
| 1 | **BBC micro:bit V2** (V2.0 or V2.2) | V2 is needed for Bluetooth with this program and for the speaker |
| 1 | **PCA9685 16-channel servo board** (the common blue "16-channel 12-bit PWM / servo driver", I2C address 0x40) | Makes the servo pulses (and the motor PWM). Servo **S1 plugs onto channel 0**, S2 onto channel 1 and so on. 62.5 × 25.4 mm. Its two 6-pin end headers get **bent straight up with pliers** (no soldering). |
| 1 | **micro:bit breakout board with an upright edge socket** (search "micro:bit breakout board"; the micro:bit stands up in it and every pin comes out on a 2.54 mm header) | Brings P1, P2, P19 (SCL), P20 (SDA), 3V and GND out to header pins. The pin order differs between makers: follow the labels printed on yours. |
| 1 | **AMS1117-3.3** regulator module (3 pins: IN, GND, OUT) | Makes 3.3 V for the micro:bit and the PCA9685 chip from the buck's 5 V. |
| 8 | SG90 micro servo (9 g), each with its single-arm horn and screws | MG90S (metal gears) is a drop-in upgrade, recommended for the 4 hips |
| 1 | **HC-SR04P** ultrasonic sensor (3.3–5 V version, or RCWL-1601) | The eyes. Same size as the HC-SR04. Do not use the 5 V-only HC-SR04: its echo would put 5 V on a micro:bit pin. |
| 1 | 2 × 18650 battery holder + 2 × 18650 cells | 7.4 V |
| 1 | 5 V buck converter, **3 A or more** (MP1584EN 3 A mini, a 5 V 3 A UBEC, or an XL4015) | Turns 7.4 V into the 5 V the electronics carrier needs. **Never** connect 7.4 V straight to the board. |
| 1 | KCD1 mini rocker switch (cut-out 19 × 13 mm) | In the roof |
| 1 | 470–1000 µF / 10 V capacitor | Across the buck output, stops resets when all servos move |
| 4 | Female-female Dupont jumpers | HC-SR04P to the P-headers |
| 4 | M3 × 10 screws | Shell to plate (from below, they cut their own thread) |
| 16 + 8 | M2 self-tapping ear screws + horn screws | Included with the servos |
| 2 | Velcro straps, 16 mm wide, ~20 cm | Battery holder |
| — | Double-sided foam tape, thin hook-up wire, a micro-USB data cable | |

## 3. Printing

Two jobs, plus the small electronics carrier. The files are in `STL/`, laid out for a **200 × 200 mm bed** (each layout fits inside 190 × 190 mm), every part in its print orientation:

| File | On the bed | Supports |
|---|---|---|
| `NAFSAN_SPIDER_BED_1_plate_2legs.stl` | Body plate + 2 legs | none |
| `NAFSAN_SPIDER_BED_2_shell_4hips_2legs.stl` | Body shell (roof down) + 4 hips + 2 legs | none |
| `NAFSAN_electronics_carrier.stl` | Electronics carrier (flat side down) | none |

| Bed 1 | Bed 2 |
|---|---|
| ![bed 1](Images/bed_1_layout.png) | ![bed 2](Images/bed_2_layout.png) |

**Settings:** PLA or PETG, 0.2 mm layers, 3 walls, 25 % infill (use 40 % for the legs and hips if
your slicer allows per-object settings). No supports, no brim needed.

- **The electronics carrier** (`STL/NAFSAN_electronics_carrier.stl`, about 14 g) holds the micro:bit breakout, the PCA9685 and the AMS1117. Print it flat side down, rails and fence up. It is small, so it can go on the same bed as another job if there is room.
- The horn pockets are on the bed side of the hips and legs. Turn on elephant-foot compensation so the pockets keep their size.
- The roof lettering and the micro:bit slot are on the first layer of bed 2. Level the bed well.

## 4. Measure first (2 minutes with calipers)

SG90 servos and horns differ slightly between makers. If yours differ, change the number at the top
of `CAD/spider_generator.py` and run the scripts again (section 10).

| Parameter | Default | What it is |
|---|---|---|
| `SV_L`, `SV_W` | 22.8, 12.2 | Servo case length and width |
| `FL_Z` | 15.9 | Case bottom to the underside of the mounting ears |
| `FL_HOLE` | 27.8 | Distance between the 2 ear screw holes |
| `HORN_ARM` | 15.0 | Horn centre to the centre of the rounded arm tip |
| `HORN_FIT`, `SV_FIT` | 0.2, 0.3 | Clearances. Raise them if the horn or the servo is too tight. |

Quick test: print one hip first (5 g). Press a horn into its pocket and drop a servo in. If both fit,
print everything.

## 5. Wiring

![Wiring diagram](Images/spider_wiring_diagram.png)

For a sharp version, open `Images/spider_wiring_diagram.svg` (made by `CAD/spider_wiring.py`).

**Power**

```
 BATTERY + ──► roof SWITCH ────► BUCK IN+      BUCK OUT+ (5.0 V) ──┬─► PCA9685 V+ screw terminal (servo power)
                                                                   └─► AMS1117 IN ─► OUT (3.3 V) ─► breakout 3V (micro:bit)
 BATTERY – ────────────────────► BUCK IN–      BUCK OUT– ──► every GND: PCA9685, breakout, AMS1117
                                               + 470–1000 µF capacitor across OUT+ / OUT–
 breakout 3V ─► PCA9685 VCC      breakout P19 ─► PCA9685 SCL      breakout P20 ─► PCA9685 SDA
```

- **Set the buck to 5.0 V with a multimeter BEFORE you connect it.** The 5 V goes only to the PCA9685's
  **V+ screw terminal** (servo power) and the **AMS1117 IN**. The micro:bit and the PCA9685's VCC pin take **3.3 V only**.
- All the GNDs are joined: battery –, buck, PCA9685, breakout, AMS1117.
- **Switch the robot OFF before you plug the USB cable into the micro:bit** to flash it.

**Signals.** Every servo plugs onto the PCA9685, every sensor onto the breakout.

| From | To (PCA9685 / breakout) | Note |
|---|---|---|
| Front-left **hip** / **knee** servo | **0** / **1** (S1 / S2) | Servo plugs: brown = GND, red = V+, orange = PWM |
| Front-right hip / knee | 2 / 3 (S3 / S4) | |
| Rear-left hip / knee | 4 / 5 (S5 / S6) | |
| Rear-right hip / knee | 6 / 7 (S7 / S8) | |
| HC-SR04P **TRIG** | **P1** (P pin) | |
| HC-SR04P **ECHO** | **P2** (P pin) | |
| HC-SR04P VCC / GND | any **3V** / **GND** pin of the breakout | 3.3 V, never 5 V |

Label each servo cable (FL-H, FL-K …) before you build the legs. It saves a lot of guessing.

## 6. Assembly

**Tools:** small Phillips screwdriver, soldering iron (switch and buck wires only), side cutters, multimeter.

### The electronics carrier (build it first)

All the micro:bit electronics sit on one small printed plate, **`STL/NAFSAN_electronics_carrier.stl`**
(58 × 63 × 3 mm, prints flat with no supports in about 25 minutes). It has 4 countersunk corner holes,
2 low rails for the PCA9685 and a low fence for the breakout.

1. **Bend the PCA9685's two 6-pin end headers straight up** with flat-nose pliers, one row at a time.
   They come bent sideways at 90°. Standing upright, they take the jumper plugs from above and keep the board
   narrow enough to fit the robot. No soldering.
2. Stick the **PCA9685** on the 2 rails with foam tape, servo headers along the outer edge.
3. Stick the **micro:bit breakout** on the other half with foam tape, its edge against the fence, the
   socket upright and its pin header towards the PCA9685.
4. Stick the **AMS1117-3.3** module in the free corner between the two boards, at the end of the fence.
5. Jumper wires (female-female): breakout **P19 → SCL**, **P20 → SDA**, **3V → VCC** and **GND → GND**
   of the PCA9685 (its upright end pins). AMS1117 **OUT → 3V** of the breakout, AMS1117 **GND → GND**.
   The AMS1117 **IN** and the PCA9685's **V+ screw terminal** get the buck's 5 V later (section 5).
6. Push the micro:bit into the socket, **display facing away from the PCA9685**.

### Which part goes where

| Part | Where it goes | Fixed with |
|---|---|---|
| Body plate (printed) | The base. Hip servos, board and shell sit on top, battery and buck underneath. | — |
| 4 × SG90 hip servo | In the 4 corner windows of the plate, shaft up and at the outer end | 2 ear screws each |
| 2 × 18650 holder | Under the middle of the plate, cells facing down | 2 velcro straps through the 4 slots |
| Buck converter | Under the plate, right-hand side next to the battery | Foam tape |
| Electronics carrier + micro:bit | On the 4 raised pads, micro:bit socket at the **rear**, display facing back | Foam tape |
| 4 hip parts (printed) | On the hip servo shafts, pointing out along the diagonals | The horn screw |
| 4 × SG90 knee servo | In the hip parts, shaft at the outer end | 2 ear screws each |
| 4 legs (printed) | On the knee servo shafts, from the outside | The horn screw |
| HC-SR04P | Slides into the head of the shell, eyes forward | Held by the grooves and the plate |
| Body shell (printed) | Over everything, head at the front, micro:bit through the roof slot | 4 × M3 × 10 from below |

![Which part goes where](Images/guide/guide_00_parts_map.png)

### Step 1: Hip servos into the plate

![Step 1: hip servos](Images/guide/guide_01_hip_servos.png)

Push each hip servo into its window from the top, shaft up and at the **outer** end (towards the
corner). The ears rest on the plate. Fix each one with its 2 ear screws, then push the cable down
and back up through the oval hole just inside the window.

### Step 2: Battery and buck converter

![Step 2: battery and buck converter](Images/guide/guide_02_battery_buck.png)

The battery holder goes underneath the plate, in the middle, cells facing down so you can change
them. Hold it with 2 velcro straps through the 4 slots.

**Set the buck converter to 5.0 V before you connect anything to it.** Then stick it with foam tape
on the right-hand side, next to the battery. Battery and power wires go up through the rear oval hole.

### Step 3: Electronics carrier and micro:bit

![Step 3: board](Images/guide/guide_03_board.png)

Plug the micro:bit into the breakout's socket, **display facing away from the board**. Stick the
electronics carrier on the 4 raised pads with foam tape, with the socket at the **rear**. The pads lift it
clear of the hip servo tops. Connect the buck converter's 5 V to the PCA9685's V+ screw terminal (+ and –) and to the AMS1117 IN / GND.

### Step 4: Knee servos into the hip parts

![Step 4: knee servos](Images/guide/guide_04_knee_servos.png)

Lower each knee servo into a hip part from above. The ears go on the two uprights, and the shaft is
at the outer end, on the flat (ear) side. Fix it with the 2 ear screws, and make all 4 the same.

### Step 5: Wire, flash, centre the servos

![Step 5: wiring](Images/guide/guide_05_wiring.png)

1. **Wire everything** as in section 5. Plug in the 8 servos (orange signal wire on **PWM**, brown on **GND**):
   - front-left hip S1, knee S2
   - front-right hip S3, knee S4
   - rear-left hip S5, knee S6
   - rear-right hip S7, knee S8

   Do not fit the hips and legs yet.
2. **Flash the program** (section 7), then switch on. All 8 servos go to their neutral position
   (90°), the spider chirps twice and the display shows a sleeping face. Leave it switched on for
   steps 6 and 7.

### Step 6: Fit the hips

![Step 6: hips](Images/guide/guide_06_hips.png)

Press a horn into the pocket under each hip part. Push it onto the hip servo's shaft so the hip
points **straight out along the diagonal**. Turn the horn one spline tooth at a time until it is as
close as possible, then fix it with the horn screw.

### Step 7: Fit the legs

![Step 7: legs](Images/guide/guide_07_legs.png)

Press a horn into each leg's pocket. Push it onto the knee servo's shaft so the first section of the
leg points **outward and a little up**, with the foot straight down. Fix it with the horn screw from
the outside. Check that all 4 feet are at the same height.

### Step 8: HC-SR04P into the head

![Step 8: head](Images/guide/guide_08_head.png)

1. Press the switch into the front of the roof.
2. Turn the shell upside down and slide the HC-SR04P into the head: pins up (towards the roof), eyes
   forward, board edges in the two grooves, until it stops. The plate holds it once the shell is on.
3. Run its 4 jumper wires to P1 / P2 / 3V / GND.

### Step 9: Shell on

![Step 9: shell](Images/guide/guide_09_shell.png)

1. Wire the switch (section 5).
2. Lower the shell onto the plate with the head at the front. The **micro:bit slides up through the
   roof slot**, and the servo cables go through the 4 corner notches.
3. Fix the shell with 4 × M3 × 10 from below.

The micro:bit's top edge sits level with the roof. Its USB socket faces up, so you can flash it
without taking the shell off. You can see the display, and press A and B, through the rear window.

![Finished robot](Images/guide/guide_10_finished.png)

**Finally, trim the servos** (section 8) so it stands level.

## 7. The micro:bit program (MakeCode)

**Flash the ready-made file (easiest):**

1. Plug the micro:bit into the computer with a micro-USB **data** cable. A drive called **MICROBIT** appears.
2. Drag **`MakeCode/NafsanSpider_microbit.hex`** onto it. The yellow LED flashes, and the program starts when it stops.

**Open it in the editor to change it:**

1. Go to **https://makecode.microbit.org**.
2. Choose **Import → Import File**, then pick the `.hex` file (or start a new project and paste
   `MakeCode/main.ts` into the JavaScript view).
3. The Bluetooth extension is included. Edit, then **Download** and drag the new `.hex` onto MICROBIT.

**Settings at the top of `robot.ts`:**

- `TRIM`: the servo trims (section 8).
- `DIR`: flip a 1 to -1 if a servo turns the wrong way.
- `STRIDE`, `LIFT`, `AVOID_CM`: gait and behaviour tuning.

The project is set to **"No pairing required"**: any phone can connect without a PIN.

**Behaviour**

- **Manual:** hold a direction in the app. The spider walks while you hold and stops when you let go.
- **Auto avoid:** it walks forward. If something is closer than 20 cm, it backs off, turns a random way and carries on.
- **Failsafe:** the app repeats the held button every 200 ms. If the phone disconnects, the spider stops within 0.7 s.
- **Telemetry:** the app shows the distance the eyes see.
- **micro:bit display:** a sleeping face = waiting, a tick = connected, a chessboard = walking, a target = calibrate, a surprised face = auto avoid.
- **micro:bit buttons:** **A** = calibrate pose, **B** = wave, **A+B** = auto avoid on / off. These work without a phone.
- **Joint limits:** hips ±40°, knees –40° … +35°. `check_fit.py` tests this whole range for collisions.

**Commands** (text over the Bluetooth UART, each followed by a newline). Any "Bluetooth UART" app can send them.

| Key | Action | Key | Action |
|---|---|---|---|
| F B L R S | forward, back, turn left, turn right, stop | G I H J | curves: fwd-left, fwd-right, back-left, back-right |
| Y T | crab walk left / right | 0–9, q | speed slow … fast |
| U u | body higher / lower | K k | trot gait / creep gait |
| P O | stand / sit down | W E Z | wave hello / dance / push-ups |
| A M | auto-avoid / manual | V v | horn on / off |
| C | calibrate: every servo to 90° | D | stop everything |

## 8. Trimming (after assembly)

Press **A** on the micro:bit, or tap **CALIBRATE** in the app. Every servo goes to 90°. Look at the robot:

- Each hip should point straight out along its diagonal.
- Each foot should point straight down, with all 4 feet on the floor and the body level.

A spline tooth is about 17°, so some joints will be a few degrees off. Correct them in `TRIM` at the
top of `robot.ts`. The value is in degrees, in the order FL-hip, FL-knee, FR-hip, FR-knee, RL-hip,
RL-knee, RR-hip, RR-knee. Download the new `.hex` and flash it.

If a joint moves the wrong way (a leg lifts when it should push), flip its `DIR` value from `1` to
`-1`. With SG90s mounted as described, all 8 are normally `1`.

## 9. Phone app

![Phone app](Images/phone_app.png)

The app is one web page, `PhoneApp/NafsanSpider_Controller.html`. It uses Web Bluetooth to talk to
the micro:bit directly.

1. **Put it on the phone.** Copy the file to the phone and open it in **Chrome** (Android), or host
   the `PhoneApp` folder on any https site, for example GitHub Pages. On an iPhone or iPad, open it
   in the free **Bluefy** browser, because Safari has no Web Bluetooth. Chrome or Edge on a laptop
   also work.
2. Switch the robot on. Tap **CONNECT** and pick **"BBC micro:bit [xxxxx]"**. On Android, allow
   Bluetooth / "Nearby devices" when asked.
3. Chrome menu → **Add to Home screen** makes it open like an app.

The screen has:

- **D-pad:** forward, back, turn left / right and 4 curves. Hold to walk.
- **Crab buttons:** walk sideways.
- **Speed slider** (1–10).
- **Actions:** STAND, SIT, WAVE, DANCE, PUSH-UPS, HORN (hold).
- **Modes:** MANUAL, AUTO AVOID, GAIT (trot / creep), BODY ▼ / ▲, CALIBRATE.
- **Live readout** of the distance the eyes see.

## 10. Changing the design

```
cd CAD
pip install manifold3d numpy pillow
python spider_generator.py     # parts + pictures (CAD/build, Images)
python check_fit.py            # must end with "ALL CHECKS PASSED"
python bed_layouts.py          # print beds -> STL/
python design_sheet.py         # 2D design sheet -> Images/
python animate.py              # 3D animation -> Images/spider_animation.mp4 (needs ffmpeg)
python spider_wiring.py        # wiring diagram -> Images/
python assembly_guide.py       # step-by-step pictures -> Images/guide/
python build_guide_pdf.py      # this README -> the Build Guide PDF (needs Chrome or Edge)
python ../PhoneApp/build_app.py               # phone app
python ../../Common/build_firmware.py "Nafsan Spider robot V1 (microbit)"   # .hex (needs Node.js + pxt-microbit)
```

`check_fit.py` runs 51 checks, and all of them pass (see `CAD/check_fit_report.txt`):

- Every printed part is one solid piece.
- Every servo and horn fits its pocket.
- The shell screw posts line up with the plate holes, and the HC-SR04P is held in the head.
- Nothing clashes in the assembled robot. This includes the electronics carrier, the plugs and the
  micro:bit with its buttons and USB socket.
- The micro:bit's top edge sits level with the roof slot.
- Each leg moves through its whole firmware range without hitting anything.
- All 4 feet touch the ground.

## 11. Troubleshooting

| Problem | Fix |
|---|---|
| MICROBIT drive does not appear | Use a USB **data** cable, not a charge-only one. |
| Phone cannot find the robot | Use Chrome (Android) or Bluefy (iPhone). The micro:bit must be running this program. Its display shows a sleeping face before you connect. Switch Bluetooth and Location on (older Android). |
| micro:bit resets when the legs move, servos twitch | The servos need the buck's 5 V (3 A+) and the capacitor. Charge the cells. Check the PCA9685's V+ terminal screws are tight. |
| Nothing moves, display is on | Check the 5 V reaches the PCA9685's V+ terminal, and that P19 / P20 go to SCL / SDA. |
| Eyes always read "--" | HC-SR04P TRIG on P1, ECHO on P2, VCC on 3V. A 5 V-only HC-SR04 does not work at 3.3 V. |
| Walks in circles / a leg drags | Check the trims (section 8). All 4 feet must touch the floor in calibrate pose. |
| Slips on smooth floors | Add rubber tips to the feet. Use the creep gait and a slower speed. |

## Licence

© 2026 NAFSAN ROBOTICS. Everything here (3D designs, pictures, video, this guide and all the code) is
licensed **CC BY-NC-SA 4.0: non-commercial use only**. You may build, change and share it for
personal, school and club use, as long as you credit NAFSAN ROBOTICS and share your changes the same
way. Selling parts, kits, robots or files, or using the code or designs commercially, needs written
permission. See [LICENSE](LICENSE).

BBC micro:bit is a trademark of the Micro:bit Educational Foundation. NAFSAN ROBOTICS is not connected with or endorsed by the Foundation. LEGO® is a trademark of the LEGO Group, which does not sponsor or endorse this project.
