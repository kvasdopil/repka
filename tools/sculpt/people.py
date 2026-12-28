"""Grandfather, grandmother and the granddaughter."""
import math

import numpy as np

from anatomy import Body, arm_veins
from common import cat_tail, finish
from face import human_face
from sdf import Sculpt, V, d_belly, d_cloth, d_fur, d_mail, d_turnip, unit


def ded():
    b = Body(leg=0.78, torso=0.70, sw=0.49, hw=0.15, ua=0.37, fa=0.35, delt=1.95, arm=1.95, fore=1.9, pec=1.72, lat=1.65, trap=2.15,
             leg_m=1.4, waist=1.18, glute=1.15, hand=1.85, neck=1.75, headup=0.15, headfwd=0.13, chestw=1.45, chestd=1.42, stance=0.15, foot=1.5)
    skin, face, worn = (0.60, 0.36, 0.27), (0.60, 0.315, 0.24), (0.50, 0.265, 0.205)
    s = Sculpt("ded", 0.0092)
    Body.torso_prims(s, b, skin)
    Body.arm_prims(s, b, skin, worn, fore_col=(0.52, 0.31, 0.29))
    Body.pants(s, b, (0.045, 0.040, 0.045), 0.86, 1.22)
    Body.boots(s, b, (0.20, 0.125, 0.085), 1.28, 0.93)
    Body.sash(s, b, (0.50, 0.035, 0.035), 1.12, 0.10, 0.030)
    arm_veins(s, b, 1.15, 2)
    finish(s)
    h = Sculpt("ded-head", 0.0040)
    eyes = human_face(h, b.J["head"] + V(0, 0.055, 0.0), face, 1.0, 1.3, 1.45, 1.15, 1.35)
    c = b.J["head"] + V(0, 0.055, 0.0)
    h.set(col=(0.62, 0.58, 0.54), rough=0.9, sss=0.1, k=0.01, bones="head")
    h.S(c + V(0, 0.060, -0.030), (0.084, 0.082, 0.096))
    h.S(c + V(0, -0.02, -0.06), (0.080, 0.09, 0.065))
    h.set(bones="jaw")
    h.S(c + V(0, -0.115, 0.050), (0.055, 0.045, 0.036))
    h.set(col=face, sss=1, rough=0.45)
    h.set(bones="neck", k=0.02)
    h.C(b.J["neck"] + V(0, 0.03, -0.01), b.J["head"] + V(0, 0.02, -0.02), 0.092, 0.07)
    finish(h, csig=0.006)
    return [("body", s), ("head", h)], b, dict(eyes=eyes, headc=(b.J["head"] + V(0, 0.055, 0)).tolist(), heads=1.0)


def babka():
    b = Body(leg=0.92, torso=0.62, sw=0.39, hw=0.14, ua=0.34, fa=0.32, delt=1.62, arm=1.62, fore=1.58, pec=1.35, lat=1.45, trap=1.6,
             leg_m=1.6, waist=0.95, glute=1.2, hand=1.5, neck=1.35, headup=0.14, headfwd=0.08, chestw=1.2, chestd=1.18, stance=0.13, foot=1.1)
    skin, pink = (0.42, 0.37, 0.55), (0.70, 0.40, 0.44)
    s = Sculpt("babka", 0.0088)
    Body.torso_prims(s, b, skin)
    Body.arm_prims(s, b, skin, (0.55, 0.36, 0.44), fore_col=(0.40, 0.36, 0.55))
    Body.leg_prims(s, b, pink, low=False)
    # leather halter, apron belt, shorts
    cy, y, T = b.leg + b.torso * 0.62, b.leg, b.torso
    s.set(col=(0.10, 0.07, 0.07), rough=0.7, sss=0, pump=0.6, k=0.012, colb=None, disp=d_cloth)
    s.E((0.0, cy + 0.06, 0.145), (0.235, cy + 0.09, 0.07), 0.095, 0.095, (0.25, 0, 1), 0.25, m=True, bones="chest")
    s.E((0.0, cy - 0.02, 0.145), (0.22, cy + 0.02, 0.05), 0.085, 0.090, (0.25, 0, 1), 0.25, m=True, bones="chest")
    s.E((0.15, cy + 0.08, 0.08), (0.05, b.leg + T + 0.05, -0.03), 0.03, 0.04, (0, 0, 1), 0.8, m=True, bones="chest")
    s.set(pump=0.0)
    s.S((0, y - 0.03, -0.015), (0.20, 0.115, 0.165), bones="hips", k=0.02)
    s.C(b.J["thighL"] + V(0, 0.0, -0.01), b.J["thighL"] + V(0.02, -0.09, -0.01), 0.118, 0.122, m=True, bones={"hips": 0.45, "thighL": 0.55})
    Body.boots(s, b, (0.17, 0.10, 0.075), 1.22, 1.04)
    Body.sash(s, b, (0.42, 0.05, 0.05), 1.06, 0.07, 0.022)
    arm_veins(s, b, 0.95, 2)
    s.vein(b.J["thighL"] + V(0.05, -0.1, 0.2), V(0.1, -1, 0), 0.22, 0.006, 0.6)
    finish(s)
    h = Sculpt("babka-head", 0.0040)
    c = b.J["head"] + V(0, 0.055, 0.0)
    eyes = human_face(h, c, (0.50, 0.38, 0.50), 1.0, 1.0, 1.25, 1.12, 1.05)
    red = (0.55, 0.05, 0.07)
    h.set(col=red, rough=0.8, sss=0.1, disp=d_cloth, bones="head", k=0.008)
    h.S(c + V(0, 0.062, -0.024), (0.088, 0.086, 0.101))
    h.S(c + V(0, 0.02, -0.055), (0.083, 0.085, 0.072))
    h.S(c + V(0, 0.0, -0.125), (0.030, 0.028, 0.026))
    h.C(c + V(0.01, -0.01, -0.13), c + V(0.045, -0.13, -0.17), 0.022, 0.012, bones=["head", "neck"])
    h.C(c + V(-0.01, -0.01, -0.13), c + V(-0.03, -0.17, -0.165), 0.022, 0.012, bones=["head", "neck"])
    h.set(bones="neck", col=(0.52, 0.34, 0.46), disp=None, sss=1, k=0.02)
    h.C(b.J["neck"] + V(0, 0.03, -0.01), b.J["head"] + V(0, 0.02, -0.02), 0.074, 0.062)
    finish(h, csig=0.004)
    return [("body", s), ("head", h)], b, dict(eyes=eyes, headc=c.tolist(), heads=1.0)


def vnuchka():
    b = Body(leg=1.00, torso=0.60, sw=0.33, hw=0.13, ua=0.31, fa=0.29, delt=1.42, arm=1.42, fore=1.35, pec=0.95, lat=1.25, trap=1.2,
             leg_m=1.42, waist=0.84, glute=1.1, hand=1.25, neck=1.05, headup=0.15, headfwd=0.03, chestw=1.05, chestd=0.95, stance=0.13)
    mail = (0.42, 0.44, 0.48)
    s = Sculpt("vnuchka", 0.0084)
    Body.torso_prims(s, b, mail)
    Body.arm_prims(s, b, mail, (0.20, 0.13, 0.10), fore_col=(0.30, 0.22, 0.18))
    for q in s.p:
        if "handL" not in q.bones[0] and "handR" not in q.bones[0]:
            q.disp, q.rough, q.sss = d_mail, 0.42, 0.0
    n0 = len(s.p)
    Body.leg_prims(s, b, (0.10, 0.075, 0.075), low=False)
    for q in s.p[n0:]:
        q.rough, q.sss, q.disp = 0.62, 0.0, d_belly
    y, T = b.leg, b.torso
    cy = y + T * 0.62
    # breastplate and corset
    s.set(col=(0.13, 0.085, 0.07), rough=0.5, sss=0, pump=0.2, k=0.010, disp=d_belly, colb=None)
    s.S((0, cy - 0.01, 0.035), (0.205, 0.155, 0.150), bones="chest")
    s.S((0, y + T * 0.26, 0.004), (0.142, 0.125, 0.128), bones="spine")
    s.set(col=(0.36, 0.30, 0.22), rough=0.35)
    for i in range(3):
        s.S((0, y + T * (0.16 + 0.10 * i), 0.004), (0.150, 0.011, 0.136), bones="spine", k=0.004)
    s.set(col=(0.11, 0.075, 0.07), rough=0.7, disp=d_cloth)
    s.S((0, y - 0.02, -0.01), (0.185, 0.115, 0.150), bones="hips", k=0.02)
    # red cowl
    s.set(col=(0.46, 0.035, 0.05), rough=0.88, disp=d_cloth, k=0.014)
    for a in np.linspace(0, 2 * math.pi, 15)[:-1]:
        a2 = a + 2 * math.pi / 14
        q = lambda t, r, yy: V(r * 1.15 * math.cos(t), y + T + yy, r * math.sin(t) - 0.01)
        s.C(q(a, 0.105, 0.005), q(a2, 0.105, 0.005), 0.040, bones={"chest": 0.7, "neck": 0.3})
        s.C(q(a, 0.085, 0.055), q(a2, 0.085, 0.055), 0.030, bones="neck")
    Body.boots(s, b, (0.19, 0.12, 0.085), 1.05, 1.02)
    Body.sash(s, b, (0.50, 0.035, 0.05), 1.10, 0.06, 0.016)
    finish(s, blotch=0.10)
    h = Sculpt("vnuchka-head", 0.0038)
    c = b.J["head"] + V(0, 0.055, 0.0)
    eyes = human_face(h, c, (0.74, 0.60, 0.57), 0.95, 1.0, 0.95, 0.88, 0.8, lips=(0.55, 0.20, 0.22), fem=1)
    h.set(col=(0.86, 0.83, 0.78), rough=0.6, sss=0.2, k=0.006, bones="head", disp=None)
    h.S(c + V(0, 0.056, -0.026), (0.082, 0.085, 0.096))
    h.set(bones="neck", col=(0.74, 0.60, 0.57), sss=1, k=0.02)
    h.C(b.J["neck"] + V(0, 0.03, -0.01), b.J["head"] + V(0, 0.02, -0.02), 0.058, 0.050)
    finish(h, csig=0.004)
    return [("body", s), ("head", h)], b, dict(eyes=eyes, headc=c.tolist(), heads=0.95)
