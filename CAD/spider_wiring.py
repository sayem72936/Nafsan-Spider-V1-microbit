#!/usr/bin/env python3
"""Draws Images/spider_wiring_diagram.svg and .png - NAFSAN SPIDER V1, micro:bit edition.

Run:  python spider_wiring.py      (the PNG needs Chrome or Edge, the SVG does not)
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import mb_wiring  # noqa: E402

ROOT = os.path.dirname(HERE)
CFG = {
    "title": "NAFSAN SPIDER V1",
    "servos": [("S1", ("FRONT-LEFT", "hip")), ("S2", ("FRONT-LEFT", "knee")),
               ("S3", ("FRONT-RIGHT", "hip")), ("S4", ("FRONT-RIGHT", "knee")),
               ("S5", ("REAR-LEFT", "hip")), ("S6", ("REAR-LEFT", "knee")),
               ("S7", ("REAR-RIGHT", "hip")), ("S8", ("REAR-RIGHT", "knee"))],
    "sonar": "HC-SR04P (eyes, in the head)",
    "buck_amps": "3 A",
    "map_title": "WHICH SERVO IS WHICH",
    "map_lines": ["Robot seen from above, head at the front:",
                  "  FRONT-LEFT  hip S1 · knee S2      FRONT-RIGHT hip S3 · knee S4",
                  "  REAR-LEFT   hip S5 · knee S6      REAR-RIGHT  hip S7 · knee S8",
                  "Hip servo (in the body plate) swings the leg forward / back.",
                  "Knee servo (on the hip part) lifts the leg.",
                  "HC-SR04P: VCC → 3V, TRIG → P1, ECHO → P2, GND → GND",
                  "micro:bit display faces the rear window of the shell."],
}

if __name__ == "__main__":
    mb_wiring.draw(CFG, os.path.join(ROOT, "Images", "spider_wiring_diagram.svg"),
                   os.path.join(ROOT, "Images", "spider_wiring_diagram.png"))
