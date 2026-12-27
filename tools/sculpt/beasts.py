"""Cat, mouse, dog and the mole below."""
import math

import numpy as np

from anatomy import Body, arm_veins
from common import cat_tail, finish
from face import human_face
from sdf import Sculpt, V, d_belly, d_cloth, d_fur, d_mail, d_turnip, unit


def koshka():
    b = Body(leg=0.82, torso=0.68, sw=0.49, hw=0.145, ua=0.4, fa=0.38, delt=2.0, arm=1.95, fore=1.95, pec=1.75, lat=1.75, trap=2.1,
             leg_m=1.45, waist=1.0, glute=1.1, hand=1.95, neck=1.6, headup=0.16, headfwd=0.11, chestw=1.42, chestd=1.35, stance=0.15)
    blk = (0.050, 0.046, 0.056)
    s = Sculpt("koshka", 0.0092)
    Body.torso_prims(s, b, blk)
    Body.arm_prims(s, b, blk, (0.075, 0.066, 0.074))
    Body.leg_prims(s, b, blk)
    f = b.J["footL"]
    s.set(col=(0.055, 0.05, 0.058), k=0.02, pump=0)
    s.S(f + V(0.01, -0.035, 0.06), (0.075, 0.048, 0.13), m=True, bones="footL")
    for i, x in enumerate((-0.045, -0.015, 0.018, 0.048)):
        s.S(f + V(0.01 + x, -0.045, 0.165 + (0.014 if i in (1, 2) else 0)), (0.022, 0.030, 0.036), m=True, bones="footL", k=0.010)
        s.C(f + V(0.01 + x, -0.05, 0.19), f + V(0.01 + x, -0.072, 0.222), 0.008, 0.002, m=True, bones="footL", k=0.003, col=(0.6, 0.55, 0.48), rough=0.3)
    t = cat_tail(b)
    for i in range(6):
        s.C(t[i], t[i + 1], 0.044 - i * 0.0015, 0.0425 - i * 0.0015, bones=[f"tail{i}", f"tail{min(i + 1, 5)}"], k=0.02, disp=d_fur)
    for q in s.p:
        q.sss, q.rough = 0.25 if q.sss else 0, min(q.rough, 0.36)
    Body.sash(s, b, (0.45, 0.03, 0.035), 1.10, 0.05, 0.028)
    finish(s, blotch=0.10)
    h = Sculpt("koshka-head", 0.0042)
    c = b.J["head"] + V(0, 0.055, 0.0)
    h.set(col=blk, rough=0.42, sss=0.2, pump=0, k=0.02, bones="head", disp=d_fur)
    h.S(c + V(0, 0.02, 0), (0.092, 0.082, 0.090))
    h.S(c + V(0.045, -0.012, 0.042), (0.042, 0.036, 0.036), m=True)
    h.S(c + V(0.020, -0.026, 0.082), (0.024, 0.019, 0.022), m=True, k=0.010)
    h.S(c + V(0, -0.045, 0.066), (0.024, 0.015, 0.022), bones="jaw", k=0.012)
    h.C(c + V(0, 0.035, 0.075), c + V(0, -0.006, 0.096), 0.016, 0.011)
    h.S(c + V(0, -0.010, 0.103), (0.010, 0.007, 0.007), k=0.004, col=(0.20, 0.09, 0.10), rough=0.2, disp=None)
    h.C(c + V(0.012, 0.030, 0.082), c + V(0.060, 0.054, 0.052), 0.013, 0.010, m=True, k=0.012)
    h.C(c + V(0.050, 0.070, 0.0), c + V(0.074, 0.160, -0.008), 0.036, 0.004, m=True, k=0.016)
    h.C(c + V(0.054, 0.080, 0.030), c + V(0.073, 0.138, 0.010), 0.018, 0.003, m=True, op="sub", k=0.008)
    h.S(c + V(0.036, 0.018, 0.090), (0.022, 0.012, 0.018), m=True, op="sub", k=0.008)
    h.C(b.J["neck"] + V(0, 0.02, -0.01), c + V(0, -0.02, -0.03), 0.095, 0.070, bones="neck", k=0.03)
    finish(h, csig=0.004)
    eyes = [{"c": (c + V(0.038 * x, 0.019, 0.066)).tolist(), "r": [0.021, 0.0105, 0.012], "tilt": 0.42 * x} for x in (1, -1)]
    return [("body", s), ("head", h)], b, dict(eyes=eyes, headc=c.tolist(), heads=0.9, tail=t[:6], tailend=t[6].tolist(), fur=1)


def myshka():
    b = Body(leg=0.6, torso=0.66, sw=0.52, hw=0.13, ua=0.37, fa=0.36, delt=2.05, arm=2.0, fore=2.0, pec=1.85, lat=1.75, trap=2.2,
             leg_m=1.35, waist=1.0, glute=1.0, hand=1.95, neck=1.7, headup=0.13, headfwd=0.14, chestw=1.5, chestd=1.42, stance=0.11)
    w, pk = (0.72, 0.63, 0.66), (0.86, 0.45, 0.46)
    s = Sculpt("myshka", 0.0090)
    Body.torso_prims(s, b, w)
    Body.arm_prims(s, b, w, (0.82, 0.60, 0.61), fore_col=(0.76, 0.62, 0.66))
    Body.leg_prims(s, b, w)
    s.set(col=(0.05, 0.045, 0.05), rough=0.55, sss=0, pump=0, k=0.012, disp=None, colb=None)
    s.S((0, b.leg - 0.015, -0.01), (0.185, 0.085, 0.155), bones="hips")
    f = b.J["footL"]
    s.set(col=pk, rough=0.5, sss=1, k=0.014)
    s.C(f, f + V(0.01, -0.045, 0.07), 0.036, 0.030, m=True, bones="footL", colb=pk)
    s.C(f + V(0, -0.045, -0.035), f + V(0.01, -0.055, 0.09), 0.030, 0.026, m=True, bones="footL")
    for x in (-0.05, -0.018, 0.018, 0.05):
        s.C(f + V(0.01 + x * 0.5, -0.055, 0.08), f + V(0.01 + x * 1.5, -0.062, 0.185 - abs(x) * 0.5), 0.017, 0.012, m=True, bones="footL", k=0.008)
    t = cat_tail(b, up=False)
    for i in range(6):
        s.C(t[i], t[i + 1], 0.034 - i * 0.004, 0.030 - i * 0.004, bones=[f"tail{i}", f"tail{min(i + 1, 5)}"], k=0.02, col=(0.88, 0.42, 0.42), colb=(0.88, 0.42, 0.42))
    arm_veins(s, b, 1.1, 2)
    finish(s, blotch=0.10)
    h = Sculpt("myshka-head", 0.0040)
    c = b.J["head"] + V(0, 0.05, 0.0)
    h.set(col=w, rough=0.5, sss=1, pump=0, k=0.02, bones="head", colb=None, disp=None)
    h.S(c + V(0, 0.012, 0), (0.074, 0.074, 0.082))
    h.S(c + V(0.030, -0.008, 0.042), (0.036, 0.034, 0.040), m=True)
    h.C(c + V(0, 0.010, 0.05), c + V(0, -0.012, 0.115), 0.040, 0.021, col=w, colb=(0.86, 0.55, 0.56))
    h.S(c + V(0, -0.008, 0.136), (0.013, 0.010, 0.010), k=0.006, col=(0.85, 0.30, 0.33), rough=0.25)
    h.S(c + V(0.014, -0.028, 0.105), (0.017, 0.014, 0.020), m=True, k=0.008)
    h.S(c + V(0, -0.050, 0.070), (0.032, 0.020, 0.040), bones="jaw", k=0.012)
    h.C(c + V(0.006, -0.036, 0.117), c + V(0.005, -0.054, 0.120), 0.0055, 0.0045, m=True, k=0.002, col=(0.93, 0.88, 0.70), rough=0.2)
    h.C(c + V(0.008, 0.036, 0.072), c + V(0.050, 0.050, 0.042), 0.013, 0.011, m=True, k=0.012)
    h.S(c + V(0.094, 0.064, -0.012), (0.056, 0.058, 0.012), m=True, k=0.012, col=(0.92, 0.42, 0.40))
    h.S(c + V(0.095, 0.064, 0.004), (0.043, 0.045, 0.010), m=True, op="sub", k=0.008)
    h.S(c + V(0.031, 0.018, 0.080), (0.018, 0.011, 0.018), m=True, op="sub", k=0.008)
    h.C(b.J["neck"] + V(0, 0.02, -0.01), c + V(0, -0.02, -0.02), 0.088, 0.066, bones="neck", k=0.03)
    finish(h, csig=0.004)
    eyes = [{"c": (c + V(0.032 * x, 0.019, 0.060)).tolist(), "r": [0.0165, 0.0095, 0.012], "tilt": 0.35 * x} for x in (1, -1)]
    return [("body", s), ("head", h)], b, dict(eyes=eyes, headc=c.tolist(), heads=0.8, tail=t[:6], tailend=t[6].tolist(), fur=1)


def zhuchka():
    """Bulldog on the same skeleton: hands are front paws."""
    J = {}
    J["hips"], J["spine"], J["chest"] = V(0, 0.80, -0.46), V(0, 0.80, -0.18), V(0, 0.84, 0.10)
    J["neck"], J["head"] = V(0, 0.98, 0.36), V(0, 1.10, 0.52)
    J["jaw"] = J["head"] + V(0, -0.05, 0.02)
    J["clavL"], J["armL"], J["foreL"], J["handL"] = V(0.12, 0.92, 0.18), V(0.27, 0.80, 0.24), V(0.33, 0.45, 0.13), V(0.31, 0.11, 0.22)
    J["thighL"], J["shinL"], J["footL"] = V(0.15, 0.78, -0.48), V(0.21, 0.43, -0.36), V(0.20, 0.10, -0.54)
    for k in list(J):
        if k.endswith("L"):
            J[k[:-1] + "R"] = J[k] * V(-1, 1, 1)
    w, gr, pk = (0.70, 0.64, 0.60), (0.27, 0.25, 0.26), (0.78, 0.48, 0.45)
    s = Sculpt("zhuchka", 0.0100)
    s.set(col=w, rough=0.55, sss=0.8, pump=0.5, k=0.03, bones="chest")
    s.S((0, 0.84, 0.14), (0.27, 0.27, 0.30))
    s.S((0, 0.84, -0.18), (0.175, 0.185, 0.28), bones="spine")
    s.S((0, 0.82, -0.46), (0.17, 0.165, 0.17), bones="hips")
    s.set(pump=1.0, k=0.016)
    s.E((0.05, 1.02, 0.34), (0.20, 0.94, -0.06), 0.13, 0.10, (0.6, 1, 0), 0.3, m=True, bones="chest", col=gr, colb=w)
    s.E((0.10, 1.03, -0.02), (0.07, 0.94, -0.42), 0.08, 0.055, (0.4, 1, 0), 0.3, m=True, bones=["chest", "hips"])
    s.E((0.20, 0.90, 0.02), (0.13, 0.78, -0.34), 0.10, 0.065, (1, 0.2, 0), 0.3, m=True, bones=["chest", "spine"])
    for i in range(4):
        s.E((0.19 - i * 0.012, 0.80 - i * 0.006, 0.02 - i * 0.085), (0.10, 0.66 + i * 0.01, 0.05 - i * 0.085), 0.030, 0.030, (1, -0.5, 0), 0.2, m=True, bones={"chest": 0.5, "spine": 0.5}, k=0.012)
    s.E((0.02, 0.72, 0.36), (0.25, 0.80, 0.26), 0.13, 0.11, (0.1, -0.2, 1), 0.3, m=True, bones=["chest", {"chest": 0.5, "armL": 0.5}])
    s.E((0.02, 0.62, 0.26), (0.24, 0.68, 0.18), 0.10, 0.09, (0, -1, 0.5), 0.2, m=True, bones="chest")
    s.C((0, 0.92, 0.20), (0, 1.06, 0.46), 0.225, 0.150, bones=["chest", "neck"], k=0.03)
    s.E((0.09, 0.90, 0.38), (0.10, 1.12, 0.36), 0.08, 0.06, (1, 0, 0.5), 0.3, m=True, bones={"chest": 0.4, "neck": 0.6})
    a, e, h = J["armL"], J["foreL"], J["handL"]
    ab = {"clavL": 0.5, "armL": 0.5}
    s.C(a, e, 0.090, 0.075, m=True, bones="armL")
    s.E(a + V(0.02, 0.15, -0.02), a + V(0.075, -0.20, -0.01), 0.110, 0.085, (1, 0, 0.1), 0.35, m=True, bones=[ab, "armL"])
    s.E(a + V(0.0, 0.13, 0.08), a + V(0.045, -0.20, 0.06), 0.090, 0.075, (0.4, 0, 1), 0.35, m=True, bones=[ab, "armL"])
    s.E(a + V(0.02, 0.12, -0.11), e + V(0.01, -0.0, -0.045), 0.090, 0.085, (0.6, 0, -1), 0.3, m=True, bones=[ab, "armL"])
    s.E(a + V(-0.02, -0.05, 0.05), e + V(-0.01, -0.02, 0.05), 0.060, 0.065, (0, 0, 1), 0.3, m=True, bones="armL")
    s.C(e, h, 0.068, 0.056, m=True, bones=["foreL", {"foreL": 0.7, "handL": 0.3}])
    s.E(e + V(0.02, 0.05, 0.03), h + V(0.01, 0.07, 0.02), 0.055, 0.060, (0.6, 0, 1), 0.35, m=True, bones="foreL")
    s.E(e + V(0.01, 0.04, -0.03), h + V(0, 0.10, -0.03), 0.050, 0.050, (0.2, 0, -1), 0.35, m=True, bones="foreL")
    t, k, f = J["thighL"], J["shinL"], J["footL"]
    s.C(t, k, 0.10, 0.075, m=True, bones="thighL")
    s.E(t + V(0.03, 0.10, 0.02), k + V(0.02, 0.02, 0.03), 0.100, 0.085, (1, 0, 0.5), 0.35, m=True, bones=[{"hips": 0.6, "thighL": 0.4}, "thighL"])
    s.E(t + V(0.02, 0.07, -0.10), k + V(0.01, 0.03, -0.09), 0.095, 0.085, (0.6, 0, -1), 0.35, m=True, bones=[{"hips": 0.6, "thighL": 0.4}, "thighL"])
    s.C(k, f + V(0, 0.10, -0.02), 0.070, 0.042, m=True, bones="shinL")
    s.E(k + V(0.01, 0.03, -0.05), f + V(0, 0.16, 0.0), 0.050, 0.055, (0.3, 0, -1), 0.3, m=True, bones="shinL")
    s.C(f + V(0, 0.10, -0.02), f, 0.042, 0.046, m=True, bones=["shinL", "footL"])
    s.set(k=0.02, pump=0)
    for c, bn in ((h, "handL"), (f, "footL")):
        s.S(c + V(0.0, -0.045, 0.04), (0.085, 0.060, 0.11), m=True, bones=bn)
        for x in (-0.054, -0.018, 0.018, 0.054):
            s.S(c + V(x, -0.058, 0.13 - abs(x) * 0.4), (0.025, 0.036, 0.044), m=True, bones=bn, k=0.010, col=w)
            s.C(c + V(x, -0.062, 0.16 - abs(x) * 0.4), c + V(x, -0.092, 0.19 - abs(x) * 0.4), 0.010, 0.003, m=True, bones=bn, k=0.003, col=(0.16, 0.13, 0.12), rough=0.3, sss=0)
    tl = [V(0, 0.90, -0.62) + V(0, 0.02 * i, -0.045 * i) for i in range(7)]
    for i in range(6):
        s.C(tl[i], tl[i + 1], 0.045 - i * 0.004, 0.041 - i * 0.004, bones=f"tail{i}", k=0.02)
    # spiked collar
    n = unit(V(0, 0.45, 0.80))
    u = V(1, 0, 0)
    v = np.cross(n, u)
    cc = V(0, 0.995, 0.355)
    s.set(col=(0.035, 0.03, 0.03), rough=0.45, sss=0, k=0.006, bones="neck")
    q = lambda t, r: cc + u * math.cos(t) * r + v * math.sin(t) * r * 1.02
    N = 22
    for i in range(N):
        s.C(q(2 * math.pi * i / N, 0.248), q(2 * math.pi * (i + 1) / N, 0.248), 0.030)
        s.C(q(2 * math.pi * i / N, 0.240) - n * 0.03, q(2 * math.pi * (i + 1) / N, 0.240) - n * 0.03, 0.026)
    s.set(col=(0.50, 0.47, 0.42), rough=0.25)
    for i in range(11):
        t0 = 2 * math.pi * (i + 0.5) / 11
        s.C(q(t0, 0.262) - n * 0.01, q(t0, 0.350) - n * 0.01, 0.030, 0.003, k=0.004)
    s.vein(a + V(0.12, 0.05, 0.06), V(0, -1, 0.1), 0.30, 0.0075, 0.6)
    s.vein(e + V(0.07, 0.0, 0.05), V(0, -1, 0.1), 0.24, 0.007, 0.6)
    finish(s, blotch=0.14)
    h = Sculpt("zhuchka-head", 0.0066)
    c = J["head"] + V(0, 0.03, 0.02)
    h.set(col=w, rough=0.5, sss=0.9, pump=0, k=0.03, bones="head", colb=None)
    h.S(c + V(0, 0.03, -0.02), (0.165, 0.130, 0.150))
    h.S(c + V(0.075, -0.02, 0.05), (0.085, 0.080, 0.080), m=True)
    h.S(c + V(0, -0.02, 0.10), (0.095, 0.075, 0.070))
    h.set(k=0.014)
    h.E(c + V(0.020, 0.01, 0.170), c + V(0.105, -0.115, 0.105), 0.050, 0.046, (0.5, 0, 1), 0.3, m=True, col=(0.66, 0.52, 0.49))
    h.S(c + V(0.100, -0.115, 0.075), (0.040, 0.055, 0.050), m=True, col=(0.66, 0.52, 0.49))
    h.S(c + V(0, 0.035, 0.172), (0.034, 0.024, 0.022), col=(0.06, 0.05, 0.055), rough=0.2, sss=0, k=0.008)
    h.S(c + V(0.026, 0.028, 0.165), (0.018, 0.018, 0.018), m=True, col=(0.06, 0.05, 0.055), rough=0.2, sss=0, k=0.008)
    for i in range(3):
        h.C(c + V(0, 0.070 + i * 0.030, 0.150 - i * 0.012), c + V(0.080, 0.060 + i * 0.036, 0.118 - i * 0.014), 0.018, 0.013, m=True, k=0.010)
    h.C(c + V(0.020, 0.062, 0.140), c + V(0.105, 0.100, 0.075), 0.030, 0.024, m=True, k=0.014)
    h.C(c + V(0.115, 0.120, -0.02), c + V(0.170, 0.185, -0.01), 0.040, 0.026, m=True, col=pk)
    h.C(c + V(0.170, 0.185, -0.01), c + V(0.200, 0.165, 0.045), 0.026, 0.012, m=True, col=gr)
    h.set(bones="jaw", col=(0.62, 0.46, 0.44))
    h.S(c + V(0, -0.120, 0.085), (0.088, 0.048, 0.085))
    h.C(c + V(0.055, -0.100, 0.148), c + V(0, -0.104, 0.172), 0.024, 0.025, m=True, k=0.012, col=(0.42, 0.20, 0.21), rough=0.3)
    h.C(c + V(0.052, -0.085, 0.158), c + V(0.056, -0.018, 0.172), 0.0145, 0.003, m=True, k=0.003, col=(0.88, 0.82, 0.64), rough=0.2)
    h.C(c + V(0.026, -0.088, 0.170), c + V(0.027, -0.055, 0.180), 0.009, 0.004, m=True, k=0.003, col=(0.88, 0.82, 0.64), rough=0.2)
    h.set(bones="head")
    h.S(c + V(0.062, 0.050, 0.142), (0.034, 0.020, 0.030), m=True, op="sub", k=0.012)
    h.C(b_ := J["neck"] + V(0, 0.0, 0.0), c + V(0, 0, -0.04), 0.17, 0.13, bones="neck", col=w, sss=0.8)
    finish(h, csig=0.006, blotch=0.14)
    eyes = [{"c": (c + V(0.064 * x, 0.051, 0.112)).tolist(), "r": [0.028, 0.0145, 0.018], "tilt": 0.34 * x} for x in (1, -1)]

    class B:
        pass

    b = B()
    b.J, b.hand, b.ad, b.leg, b.sw = J, 1.0, V(0, -1, 0), 0.80, 0.27
    return [("body", s), ("head", h)], b, dict(eyes=eyes, headc=c.tolist(), heads=1.6, tail=tl[:6], tailend=tl[6].tolist(), fur=1, quad=True)


def krot():
    b = Body(leg=0.80, torso=0.72, sw=0.52, hw=0.16, ua=0.4, fa=0.37, delt=2.0, arm=1.95, fore=2.05, pec=1.8, lat=1.7, trap=2.1,
             leg_m=1.3, waist=1.55, glute=1.1, hand=2.1, neck=1.6, headup=0.13, headfwd=0.13, chestw=1.5, chestd=1.45, stance=0.16)
    bl, sk = (0.075, 0.080, 0.105), (0.66, 0.36, 0.23)
    s = Sculpt("krot", 0.0098)
    Body.torso_prims(s, b, bl)
    s.set(col=(0.30, 0.17, 0.11), sss=0.8, rough=0.35, pump=0.2, k=0.03)
    s.S((0, b.leg + 0.20, 0.06), (0.21, 0.20, 0.18), bones="spine", disp=d_belly)
    Body.arm_prims(s, b, bl, sk, fore_col=(0.45, 0.24, 0.17))
    w, d = b.J["handL"], b.ad
    up, fw = unit(V(-d[1], d[0], 0)), V(0, 0, 1)
    for z in (0.046, 0.016, -0.015, -0.044):
        kn = w + fw * z * 2.1 + d * 0.13 * 2.1 - up * 0.045 * 2.1
        s.C(kn, kn - up * 0.11 + d * 0.02, 0.022, 0.004, m=True, bones="handL", col=(0.72, 0.58, 0.42), rough=0.25, k=0.004)
    Body.leg_prims(s, b, bl)
    f = b.J["footL"]
    s.set(col=sk, k=0.02, pump=0)
    s.S(f + V(0.01, -0.035, 0.08), (0.080, 0.050, 0.15), m=True, bones="footL")
    s.set(col=(0.50, 0.035, 0.04), rough=0.8, sss=0, disp=d_cloth, k=0.03)
    s.S((0, b.leg - 0.02, 0.0), (0.27, 0.13, 0.21), bones="hips")
    s.C(b.J["thighL"], b.J["thighL"] + (b.J["shinL"] - b.J["thighL"]) * 0.5, 0.155, 0.150, m=True, bones=["hips", "thighL"])
    finish(s, blotch=0.10)
    h = Sculpt("krot-head", 0.0044)
    c = b.J["head"] + V(0, 0.05, 0.0)
    h.set(col=(0.085, 0.085, 0.105), rough=0.4, sss=0.3, pump=0, k=0.03, bones="head", disp=d_fur, colb=None)
    h.S(c + V(0, 0.030, 0), (0.090, 0.095, 0.092))
    h.S(c + V(0, -0.020, 0.030), (0.080, 0.070, 0.075))
    h.C(b.J["neck"] + V(0, 0.02, -0.01), c + V(0, -0.02, -0.02), 0.10, 0.08, bones="neck")
    h.S(c + V(0, -0.075, 0.060), (0.036, 0.018, 0.034), bones="jaw", k=0.014)
    h.set(disp=None, sss=1, col=(0.85, 0.36, 0.34), rough=0.22, k=0.016)
    h.C(c + V(0, 0.012, 0.080), c + V(0, -0.030, 0.170), 0.026, 0.024)
    h.S(c + V(0, -0.033, 0.178), (0.030, 0.026, 0.016), k=0.008)
    h.S(c + V(0.012, -0.034, 0.196), (0.007, 0.009, 0.010), m=True, op="sub", k=0.005)
    finish(h, csig=0.004)
    eyes = [{"c": (c + V(0.040 * x, 0.028, 0.084)).tolist(), "r": [0.018, 0.016, 0.010], "tilt": 0} for x in (1, -1)]
    return [("body", s), ("head", h)], b, dict(eyes=eyes, headc=c.tolist(), heads=0.95, fur=1)
