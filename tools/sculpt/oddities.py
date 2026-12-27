"""The turnip itself and the hidden guests."""
import math

import numpy as np

from anatomy import Body, arm_veins
from common import cat_tail, finish
from face import human_face
from sdf import Sculpt, V, d_belly, d_cloth, d_fur, d_mail, d_turnip, unit


def repka():
    """The twist: under the soil the turnip skipped no days either."""
    b = Body(leg=0.62, torso=0.62, sw=0.56, hw=0.17, ua=0.34, fa=0.31, delt=1.95, arm=1.9, fore=1.95, leg_m=1.5, glute=0.8, hand=1.9, stance=0.13, headup=0.05, headfwd=0.0)
    y = b.leg
    g, pale = (0.80, 0.56, 0.17), (0.86, 0.72, 0.42)
    s = Sculpt("repka", 0.0108)
    s.set(col=g, rough=0.34, sss=1.0, pump=0.2, k=0.03, bones="chest", disp=d_turnip, colb=None)
    s.S((0, y + 0.50, 0), (0.50, 0.42, 0.44))
    s.S((0, y + 0.16, 0), (0.33, 0.28, 0.29), bones="spine", col=pale)
    s.C((0, y - 0.02, 0), (0, y - 0.30, -0.02), 0.13, 0.012, bones="hips", col=pale, colb=(0.62, 0.45, 0.24))
    s.set(disp=None, k=0.018, pump=1.0)
    s.E((0.015, y + 0.40, 0.42), (0.34, y + 0.50, 0.27), 0.13, 0.085, (0.4, 0.1, 1), 0.2, m=True, bones="chest")
    for i, (yy, z) in enumerate(((0.235, 0.36), (0.13, 0.315), (0.03, 0.27))):
        s.S((0.068, y + yy, z), (0.064, 0.050, 0.050), m=True, bones="spine", col=pale, k=0.012)
        s.E((0.24, y + yy + 0.03, z - 0.16), (0.15, y + yy - 0.02, z - 0.035), 0.030, 0.034, (0.8, 0, 1), 0.2, m=True, bones="spine", col=pale, k=0.012)
    Body.arm_prims(s, b, g, (0.74, 0.50, 0.22), fore_col=(0.82, 0.60, 0.25))
    Body.leg_prims(s, b, pale)
    f = b.J["footL"]
    s.set(col=(0.62, 0.44, 0.22), k=0.02, pump=0)
    s.S(f + V(0.01, -0.035, 0.08), (0.085, 0.050, 0.15), m=True, bones="footL")
    # face straight on the bulb
    c = V(0, y + 0.70, 0.36)
    s.set(col=g, k=0.02, bones="head", rough=0.34)
    s.C(c + V(0.03, 0.045, 0.045), c + V(0.17, 0.090, -0.01), 0.034, 0.028, m=True)
    s.C(c + V(0, 0.03, 0.05), c + V(0, -0.035, 0.09), 0.026, 0.036)
    s.C(c + V(-0.10, -0.10, 0.045), c + V(0.10, -0.10, 0.045), 0.026, 0.026, bones="jaw", col=(0.70, 0.44, 0.16))
    s.S(c + V(0.085, 0.018, 0.055), (0.048, 0.026, 0.050), m=True, op="sub", k=0.02)
    arm_veins(s, b, 1.2, 1)
    s.set(col=(0.36, 0.50, 0.13), k=0.02, sss=0.6, bones="head")
    s.S((0, y + 0.90, 0), (0.13, 0.06, 0.13))
    finish(s, blotch=0.12)
    eyes = [{"c": (c + V(0.085 * x, 0.016, 0.018)).tolist(), "r": [0.042, 0.022, 0.028], "tilt": 0.36 * x} for x in (1, -1)]
    return [("body", s)], b, dict(eyes=eyes, headc=[0, y + 0.92, 0], heads=1.0)


def kolobok():
    b = Body(leg=0.30, torso=0.62, sw=0.47, hw=0.16, ua=0.27, fa=0.26, delt=1.6, arm=1.6, fore=1.6, leg_m=0.8, hand=1.6, stance=0.08, headup=0.0)
    y = b.leg + 0.30
    d = (0.80, 0.50, 0.20)
    s = Sculpt("kolobok", 0.0125)
    s.set(col=d, rough=0.55, sss=0.8, bones="chest", k=0.03, disp=d_belly, colb=None)
    s.S((0, y, 0), 0.44)
    s.set(k=0.016, disp=None)
    s.C((0.05, y + 0.14, 0.42), (0.21, y + 0.20, 0.34), 0.030, 0.026, m=True, bones="chest")
    s.S((0, y + 0.03, 0.45), (0.05, 0.045, 0.045), bones="chest")
    s.C((-0.13, y - 0.13, 0.40), (0.13, y - 0.13, 0.40), 0.022, 0.022, bones="jaw", col=(0.58, 0.27, 0.12))
    s.S((0.12, y + 0.09, 0.42), (0.05, 0.03, 0.05), m=True, op="sub", k=0.02)
    Body.arm_prims(s, b, d, (0.72, 0.42, 0.17), fore_col=(0.76, 0.46, 0.18))
    finish(s, adapt=0.05)
    eyes = [{"c": [0.12 * x, y + 0.088, 0.385], "r": [0.044, 0.024, 0.030], "tilt": 0.35 * x} for x in (1, -1)]
    return [("body", s)], b, dict(eyes=eyes, headc=[0, y, 0], heads=1.0)


def gus():
    b = Body(leg=0.46, torso=0.56, sw=0.4, hw=0.12, ua=0.28, fa=0.26, delt=1.75, arm=1.7, fore=1.65, pec=1.6, lat=1.5, trap=1.0, leg_m=0.85,
             waist=0.95, hand=1.5, neck=0.8, headup=0.40, headfwd=0.07, chestw=1.3, chestd=1.25, stance=0.06)
    w, o = (0.86, 0.85, 0.82), (0.88, 0.40, 0.06)
    s = Sculpt("gus", 0.0105)
    Body.torso_prims(s, b, w)
    Body.arm_prims(s, b, w, w)
    s.set(col=o, rough=0.5, sss=0.8, pump=0, k=0.014, colb=None)
    f = b.J["footL"]
    s.C(b.J["thighL"], b.J["shinL"], 0.085, 0.045, m=True, bones="thighL", col=w, colb=w)
    s.C(b.J["shinL"], f, 0.036, 0.030, m=True, bones="shinL")
    for x in (-0.07, 0, 0.07):
        s.C(f + V(0, -0.05, 0), f + V(x, -0.066, 0.17), 0.026, 0.016, m=True, bones="footL", k=0.03)
    n, h = b.J["neck"], b.J["head"]
    s.set(col=w, rough=0.6, k=0.03)
    s.C(n - V(0, 0.05, 0), n + V(0, 0.18, 0.02), 0.085, 0.056, bones=["chest", "neck"])
    s.C(n + V(0, 0.18, 0.02), h, 0.056, 0.054, bones=["neck", "head"])
    s.S(h + V(0, 0.03, 0.01), (0.068, 0.064, 0.080), bones="head")
    s.set(col=o, k=0.008, bones="head", rough=0.35)
    s.C(h + V(0, 0.025, 0.075), h + V(0, 0.005, 0.185), 0.034, 0.016)
    s.C(h + V(0, 0.000, 0.070), h + V(0, -0.018, 0.165), 0.024, 0.012, bones="jaw")
    s.E((0, b.leg + 0.05, -0.10), (0, b.leg + 0.12, -0.32), 0.11, 0.05, (0, 1, 0), bones="hips", col=w)
    finish(s, adapt=0.04)
    eyes = [{"c": (h + V(0.052 * x, 0.045, 0.045)).tolist(), "r": [0.014, 0.012, 0.016], "tilt": 0} for x in (1, -1)]
    return [("body", s)], b, dict(eyes=eyes, headc=h.tolist(), heads=0.6)
