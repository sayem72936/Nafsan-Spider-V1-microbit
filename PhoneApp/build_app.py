#!/usr/bin/env python3
"""Builds NafsanSpider_Controller.html - the phone app of NAFSAN SPIDER V1 (micro:bit edition).

Web Bluetooth app: open it in Chrome on Android (or Bluefy on iPhone), tap CONNECT, pick your
"BBC micro:bit". It sends the one-letter commands of MakeCode/robot.ts. Run:  python build_app.py
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "Common"))
import mb_app  # noqa: E402

H = lambda t, c, cls="": {"text": t, "hold": c, "cls": cls}          # drive while held  # noqa: E731
T = lambda t, c, cls="purple", st=None: {"text": t, "tap": c, "cls": cls, "status": st}  # noqa: E731

CFG = {
    "title": "NAFSAN SPIDER V1", "sub": "4-legged walking robot · micro:bit edition", "accent": "#ff6d00",
    "tele": "Eyes -- cm",
    "items": [
        ("row", [H("↖", "G", "big"), H("▲", "F", "big acc"), H("↗", "I", "big")]),
        ("row", [H("⟲", "L", "big acc"), T("■", "S", "big red"), H("⟳", "R", "big acc")]),
        ("row", [H("↙", "H", "big"), H("▼", "B", "big acc"), H("↘", "J", "big")]),
        ("row", [H("◀ CRAB", "Y"), H("CRAB ▶", "T")]),
        ("slider", {"id": "spd", "label": "Speed", "min": 1, "max": 10, "value": 7, "cmd": "#", "digit": True,
                    "sendOnConnect": True}),
        ("sec", "Actions"),
        ("row", [T("STAND", "P", st="Standing"), T("SIT", "O", st="Resting"), T("WAVE", "W", st="Waving hello")]),
        ("row", [T("DANCE", "E", st="Dancing"), T("PUSH-UPS", "Z", st="Push-ups"),
                 {"text": "HORN", "hold": "V", "up": "v", "cls": "grey"}]),
        ("sec", "Modes"),
        ("row", [T("MANUAL", "M", "grey", "Manual"), T("AUTO AVOID", "A", "grey", "Auto obstacle avoid"),
                 {"text": "GAIT: TROT", "toggle": ("k", "K", "GAIT: CREEP", "GAIT: TROT"), "cls": "grey"}]),
        ("row", [T("BODY ▼", "u", "grey"), T("BODY ▲", "U", "grey"), T("CALIBRATE", "C", "grey",
                                                                      "Calibrate: all servos at 90°")]),
    ],
    "note": "Held arrows walk, release = stop. Android: Chrome · iPhone: Bluefy browser.<br>"
            "micro:bit buttons: A = calibrate · B = wave · A+B = auto avoid",
}

if __name__ == "__main__":
    out = os.path.join(HERE, "NafsanSpider_Controller.html")
    mb_app.build(CFG, out)
    mb_app.screenshot(out, os.path.join(HERE, "..", "Images", "phone_app.png"), 1180)
