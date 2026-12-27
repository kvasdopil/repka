"""A biped frame and the muscle map hung on it."""
import math

import numpy as np

from sdf import V, d_cloth, d_wrap, unit


class Body:
    """A biped frame: joints plus the muscle map hung on them."""

    def __init__(self, **P):
        d = dict(leg=0.92, torso=0.62, sw=0.33, hw=0.125, ua=0.30, fa=0.28, m=1.0, delt=1.0, arm=1.0, fore=1.0,
                 pec=1.0, lat=1.0, trap=1.0, leg_m=1.0, waist=1.0, glute=1.0, hand=1.0, neck=1.0, headup=0.13, headfwd=0.035,
                 chestw=1.0, chestd=1.0, stance=0.10, foot=1.0)
        d.update(P)
        self.__dict__.update(d)
        y = self.leg
        T = self.torso
        J = self.J = {}
        J["hips"] = V(0, y, 0)
        J["spine"] = V(0, y + T * 0.24, 0.0)
        J["chest"] = V(0, y + T * 0.52, -0.01)
        J["neck"] = V(0, y + T + 0.02, -0.02)
        J["head"] = V(0, y + T + self.headup, self.headfwd)
        J["jaw"] = J["head"] + V(0, 0.0, 0.01)
        J["clavL"] = V(0.05, y + T * 0.90, 0.01)
        J["armL"] = V(self.sw, y + T * 0.86, -0.02)
        a = math.radians(28)
        self.ad = V(math.cos(a), -math.sin(a), 0)
        J["foreL"] = J["armL"] + self.ad * self.ua + V(0, 0, -0.035)
        J["handL"] = J["foreL"] + self.ad * self.fa + V(0, 0, 0.06)
        J["thighL"] = V(self.hw, y - 0.03, 0)
        J["shinL"] = V(self.hw + self.stance * 0.55, y * 0.51, 0.03)
        J["footL"] = V(self.hw + self.stance, 0.085, -0.025)
        for k in list(J):
            if k.endswith("L"):
                J[k[:-1] + "R"] = J[k] * V(-1, 1, 1)

    def torso_prims(s, b, skin, **o):
        J, m = b.J, b.m
        y, T, sw = b.leg, b.torso, b.sw
        sy = y + T * 0.86
        cy = y + T * 0.62
        s.set(col=skin, rough=0.42, sss=1.0, disp=None, pump=0.3, colb=None)
        s.S((0, cy, -0.015), (0.20 * b.chestw, T * 0.40, 0.155 * b.chestd), bones="chest", k=0.03)
        s.S((0, y + T * 0.22, 0.0), (0.145 * b.waist, T * 0.30, 0.115 * b.waist), bones="spine", k=0.03)
        s.S((0, y + 0.0, -0.01), (0.155 * b.waist + 0.01, 0.12, 0.125), bones="hips", k=0.03)
        s.set(pump=1.0, k=0.016)
        # pecs: two slabs per side
        P = b.pec
        s.E((0.012, cy + T * 0.13, 0.13 * b.chestd), (sw - 0.015, sy - 0.005, 0.05), 0.085 * P, 0.070 * P, (0.25, 0.25, 1), 0.25, m=True, bones=["chest", {"chest": 0.7, "armL": 0.3}])
        s.E((0.012, cy - T * 0.03, 0.135 * b.chestd), (sw - 0.02, sy - 0.05, 0.05), 0.075 * P, 0.072 * P, (0.25, -0.1, 1), 0.30, m=True, bones=["chest", {"chest": 0.7, "armL": 0.3}])
        # abs
        for i, (yy, w, h) in enumerate(((0.40, 0.050, 0.040), (0.285, 0.047, 0.040), (0.17, 0.044, 0.042), (0.03, 0.040, 0.060))):
            z = 0.112 * b.waist + 0.012 - i * 0.004
            s.S((0.045 * b.waist, y + T * yy, z), (w * b.waist, h * T / 0.62, 0.034), m=True, bones="spine" if i < 3 else "hips", k=0.010)
        # serratus and obliques
        for i in range(4):
            yy = y + T * (0.50 - i * 0.085)
            x = (0.165 - i * 0.012) * (0.4 + 0.6 * b.waist)
            s.E((x + 0.02, yy + 0.02, 0.02), (x - 0.03, yy - 0.025, 0.095 * b.waist + 0.01), 0.024, 0.026, (1, 0, 0.8), 0.1, m=True, bones={"chest": 0.6, "spine": 0.4} if i < 2 else "spine", k=0.010)
        s.E((0.13 * b.waist, y + T * 0.28, -0.02), (0.10 * b.waist, y + 0.03, 0.06), 0.055, 0.040, (1, 0, 0.3), 0.2, m=True, bones=["spine", "hips"])
        # back
        L = b.lat
        s.E((0.055, y + T * 0.16, -0.085), (sw - 0.03, sy - 0.05, -0.075), 0.105 * L, 0.070 * L, (0.55, 0, -1), 0.30, m=True, bones=["spine", {"chest": 0.65, "armL": 0.35}])
        s.E((0.13, y + T * 0.38, -0.06), (sw - 0.005, sy - 0.07, -0.05), 0.075 * L, 0.060 * L, (1, 0, -0.5), 0.35, m=True, bones=["chest", {"chest": 0.6, "armL": 0.4}])
        s.E((0.035, y + 0.02, -0.105), (0.045, y + T * 0.62, -0.135), 0.036, 0.034, (0, 0, -1), 0.25, m=True, bones=["hips", "chest"], k=0.012)
        s.E((0.07, cy + 0.02, -0.14), (sw - 0.03, sy - 0.02, -0.085), 0.050 * L, 0.044 * L, (0, 0, -1), 0.35, m=True, bones=["chest", {"chest": 0.6, "armL": 0.4}], k=0.010)
        s.E((0.06, cy - 0.055, -0.14), (sw - 0.06, sy - 0.085, -0.10), 0.040 * L, 0.040 * L, (0, 0, -1), 0.35, m=True, bones="chest", k=0.010)
        for i, (y0, x1, y1, w) in enumerate(((0.62, 0.21, 0.80, 0.060), (0.50, 0.23, 0.66, 0.050), (0.40, 0.19, 0.50, 0.040))):
            s.E((0.045, y + T * y0, -0.140 * b.chestd), (x1 * (0.6 + 0.4 * L), y + T * y1, -0.105 * b.chestd), w * L * 0.8, 0.040 * L, (0.25, 0.1, -1), 0.30, m=True, bones="chest" if i < 2 else {"chest": 0.5, "spine": 0.5}, k=0.024)
        # traps
        t = b.trap
        s.E((0.02, y + T + 0.06 * t, -0.055), (sw * 0.92, sy + 0.035 + 0.01 * t, -0.04), 0.060 * t, 0.055 * t, (0, 1, -0.45), 0.45, m=True, bones=["neck", {"clavL": 0.6, "chest": 0.4}], k=0.02)
        s.E((0.025, y + T + 0.05, -0.08), (0.05, cy, -0.145), 0.055 * t, 0.040 * t, (0, 0.2, -1), 0.3, m=True, bones=["neck", "chest"], k=0.014)
        # neck column and straps
        n = b.neck
        s.C((0, y + T * 0.90, -0.035), b.J["head"] + V(0, 0.0, -0.03), 0.075 * n, 0.062 * n, bones=["chest", "neck"], k=0.03)
        s.E((0.018, y + T * 0.92, 0.045), b.J["head"] + V(0.062, 0.02, -0.03), 0.020 * n, 0.020 * n, (0.5, 0, 1), 0.3, m=True, bones=["chest", "neck"], k=0.01)

    def arm_prims(s, b, skin, hand, fist=True, fore_col=None):
        J, A = b.J, b.arm
        a, e, w = J["armL"], J["foreL"], J["handL"]
        d = b.ad
        up = unit(V(d[1] * -1, d[0], 0))
        fw, bk = V(0, 0, 1), V(0, 0, -1)
        D = b.delt
        s.set(col=skin, colb=None, rough=0.40, sss=1.0, disp=None, pump=1.0, k=0.024)
        s.C(a, e, 0.066 * A, 0.056 * A, m=True, bones=["armL", "armL"], pump=0.4)
        cl = {"clavL": 0.45, "armL": 0.55}
        s.E(a - d * 0.075 + up * 0.055 * D, a + d * 0.17 + up * 0.035 * D, 0.066 * D, 0.066 * D, up, 0.35, m=True, bones=[cl, "armL"])
        s.E(a - d * 0.085 + fw * 0.06 * D + up * 0.02 * D, a + d * 0.16 + fw * 0.035 * D, 0.058 * D, 0.056 * D, fw + up * 0.5, 0.35, m=True, bones=[cl, "armL"])
        s.E(a - d * 0.075 + bk * 0.06 * D + up * 0.01 * D, a + d * 0.16 + bk * 0.03 * D, 0.060 * D, 0.058 * D, bk + up * 0.4, 0.35, m=True, bones=[cl, "armL"])
        ua = b.ua
        # biceps faces forward, triceps back, in a palms-down rest
        s.E(a + d * 0.05 + fw * 0.035 * A + up * 0.012 * A, e + d * 0.015 + fw * 0.03 * A, 0.046 * A, 0.056 * A, fw + up * 0.35, 0.55, m=True, bones=["armL", {"armL": 0.8, "foreL": 0.2}])
        s.E(a + d * 0.05 + fw * 0.03 * A - up * 0.02 * A, e + d * 0.01 + fw * 0.03 * A - up * 0.01 * A, 0.040 * A, 0.052 * A, fw - up * 0.4, 0.55, m=True, bones=["armL", {"armL": 0.8, "foreL": 0.2}])
        s.E(a + d * 0.13 + up * 0.04 * A, e + d * 0.04 + up * 0.02 * A, 0.026 * A, 0.030 * A, up, 0.3, m=True, bones=["armL", {"armL": 0.6, "foreL": 0.4}])
        s.E(a + d * 0.02 + bk * 0.05 * A - up * 0.025 * A, e - d * 0.02 + bk * 0.03 * A - up * 0.01 * A, 0.050 * A, 0.060 * A, bk - up * 0.5, 0.40, m=True, bones="armL")
        s.E(a + d * 0.07 + bk * 0.045 * A + up * 0.03 * A, e - d * 0.03 + bk * 0.03 * A + up * 0.015 * A, 0.042 * A, 0.052 * A, bk + up * 0.6, 0.40, m=True, bones="armL")
        s.E(e - d * 0.09 - up * 0.035 * A, e + d * 0.0 - up * 0.02 * A, 0.028 * A, 0.030 * A, up * -1, 0.2, m=True, bones="armL")
        # elbow
        s.S(e + bk * 0.028, 0.036 * (0.5 + 0.5 * A), m=True, bones={"armL": 0.5, "foreL": 0.5}, pump=0.2)
        # forearm
        R = b.fore
        fc = fore_col or skin
        fd = unit(w - e)
        s.set(col=skin, colb=fc)
        fb = ["foreL", {"foreL": 0.8, "handL": 0.2}]
        s.C(e, w, 0.050 * R, 0.036 * R, m=True, bones=fb, pump=0.3)
        s.E(e - d * 0.075 + up * 0.03 * R + fw * 0.012 * R, e + fd * 0.17 + up * 0.015 * R, 0.040 * R, 0.046 * R, up + fw * 0.4, 0.55, m=True, bones=[{"armL": 0.5, "foreL": 0.5}, "foreL"])
        s.E(e - d * 0.01 + fw * 0.03 * R - up * 0.02 * R, e + fd * 0.19 + fw * 0.01 * R - up * 0.01 * R, 0.042 * R, 0.046 * R, fw - up * 0.7, 0.5, m=True, bones=["foreL", "foreL"])
        s.E(e + d * 0.0 + bk * 0.03 * R + up * 0.0 * R, e + fd * 0.20 + bk * 0.012 * R, 0.038 * R, 0.044 * R, bk, 0.5, m=True, bones=["foreL", "foreL"])
        s.E(e + d * 0.01 - up * 0.03 * R, e + fd * 0.17 - up * 0.02 * R, 0.034 * R, 0.036 * R, up * -1 + bk * 0.3, 0.5, m=True, bones=["foreL", "foreL"])
        for zz, uu in ((0.016, -0.018), (-0.004, -0.024), (-0.012, 0.018)):
            s.E(w - fd * 0.10 + fw * zz + up * uu, w + fd * 0.01 + fw * zz * 0.8 + up * uu * 0.8, 0.008 * R, 0.010 * R, fw * zz + up * uu, 0.4, m=True, k=0.008, bones=fb)
        if fist:
            Body.fist(s, w, d, up, fw, b.hand, hand)

    def fist(s, w, d, up, fw, h, col, m=True, claws=False):
        s.set(col=col, colb=None, rough=0.45, pump=0.0, k=0.012, bones="handL", disp=None)
        s.E(w - d * 0.02 * h, w + d * 0.115 * h, 0.058 * h, 0.036 * h, up, 0.0, m=m)
        s.C(w - d * 0.02 * h, w + d * 0.05 * h, 0.036 * h, 0.040 * h, m=m)
        for i, z in enumerate((0.046, 0.016, -0.015, -0.044)):
            o = w + fw * z * h
            r = (0.0195, 0.021, 0.020, 0.0175)[i] * h
            kn = o + d * (0.112, 0.118, 0.114, 0.104)[i] * h + up * 0.006 * h
            s.S(kn, r * 1.12, m=m, k=0.010)
            p1 = kn + d * 0.018 * h - up * 0.050 * h
            p2 = o + d * 0.066 * h - up * 0.078 * h
            p3 = o + d * 0.045 * h - up * 0.045 * h
            s.C(kn, p1, r, r * 0.95, m=m, k=0.007)
            s.C(p1, p2, r * 0.95, r * 0.9, m=m, k=0.007)
            s.C(p2, p3, r * 0.9, r * 0.8, m=m, k=0.006)
        t0 = w + d * 0.02 * h + fw * 0.045 * h - up * 0.01 * h
        t1 = w + d * 0.075 * h + fw * 0.070 * h - up * 0.045 * h
        t2 = w + d * 0.110 * h + fw * 0.040 * h - up * 0.080 * h
        s.C(t0, t1, 0.027 * h, 0.021 * h, m=m)
        s.C(t1, t2, 0.021 * h, 0.018 * h, m=m, k=0.008)

    def leg_prims(s, b, skin, bare_foot=False, low=True):
        J, G = b.J, b.leg_m
        h, k, f = J["thighL"], J["shinL"], J["footL"]
        out, fw, bk = V(1, 0, 0), V(0, 0, 1), V(0, 0, -1)
        d = unit(k - h)
        L = np.linalg.norm(k - h)
        s.set(col=skin, colb=None, rough=0.42, sss=1.0, pump=1.0, disp=None, k=0.022)
        s.C(h, k, 0.075 * G, 0.050 * G, m=True, bones=["thighL", "thighL"], pump=0.3)
        hb = {"hips": 0.6, "thighL": 0.4}
        g = b.glute
        s.S(h + V(-0.02, 0.015, -0.075), (0.090 * g, 0.105 * g, 0.080 * g), m=True, bones={"hips": 0.65, "thighL": 0.35}, k=0.014)
        s.S(h + V(0.05, 0.045, -0.02), (0.055 * g, 0.07, 0.06), m=True, bones={"hips": 0.75, "thighL": 0.25})
        s.E(h + fw * 0.04 + V(0, 0.02, 0), k - d * 0.05 + fw * 0.035, 0.052 * G, 0.055 * G, fw, 0.45, m=True, bones=[hb, "thighL"])
        s.E(h + out * 0.045 + fw * 0.01, k - d * 0.035 + out * 0.030 + fw * 0.02, 0.055 * G, 0.055 * G, out + fw * 0.5, 0.45, m=True, bones=[hb, "thighL"])
        s.E(h + d * L * 0.35 - out * 0.02 + fw * 0.025, k + d * 0.005 - out * 0.032 + fw * 0.025, 0.044 * G, 0.050 * G, fw - out * 0.8, 0.45, m=True, bones="thighL")
        s.E(h - out * 0.02 - V(0, 0.02, 0), k - d * 0.10 - out * 0.02, 0.050 * G, 0.045 * G, out * -1, 0.30, m=True, bones=[hb, "thighL"])
        s.E(h + bk * 0.05 + out * 0.02 - V(0, 0.04, 0), k + bk * 0.03 + out * 0.025, 0.044 * G, 0.052 * G, bk + out * 0.4, 0.45, m=True, bones=[hb, {"thighL": 0.7, "shinL": 0.3}])
        s.E(h + bk * 0.05 - out * 0.02 - V(0, 0.04, 0), k + bk * 0.03 - out * 0.025, 0.040 * G, 0.050 * G, bk - out * 0.4, 0.45, m=True, bones=[hb, {"thighL": 0.7, "shinL": 0.3}])
        s.S(k + fw * 0.040, (0.036, 0.042, 0.030), m=True, bones={"thighL": 0.5, "shinL": 0.5}, pump=0.1)
        if not low:
            return
        c = unit(f - k)
        s.C(k, f, 0.050 * G, 0.036, m=True, bones=["shinL", "shinL"], pump=0.3)
        s.E(k - c * 0.02 + bk * 0.02 + out * 0.022, k + c * 0.24 + bk * 0.012 + out * 0.012, 0.040 * G, 0.055 * G, bk + out * 0.5, 0.55, m=True, bones="shinL")
        s.E(k - c * 0.02 + bk * 0.02 - out * 0.022, k + c * 0.27 + bk * 0.012 - out * 0.012, 0.040 * G, 0.055 * G, bk - out * 0.5, 0.55, m=True, bones="shinL")
        s.E(k + c * 0.03 + fw * 0.015 + out * 0.012, f - c * 0.04 + fw * 0.012, 0.026 * G, 0.030 * G, fw + out * 0.5, 0.4, m=True, bones="shinL")
        s.C(f - c * 0.10 + bk * 0.022, f + V(0, -0.045, -0.040), 0.017, 0.022, m=True, bones=["shinL", "footL"], k=0.012)

    def boots(s, b, col, r=1.0, top=0.95, disp=d_wrap):
        J = b.J
        k, f = J["shinL"], J["footL"]
        g = b.foot
        s.set(col=col, colb=None, rough=0.72, sss=0.0, pump=0.0, k=0.018)
        s.C(f + V(0, -0.01, 0), k + (k - f) * (top - 1), 0.066 * r, 0.112 * r, m=True, bones=["shinL", "shinL"], disp=disp)
        s.C(f + V(0, -0.022, -0.035), f + V(0.012, -0.030, 0.10 * g), 0.058 * g, 0.056 * g, m=True, bones="footL", disp=disp)
        s.S(f + V(0.016, -0.034, 0.15 * g), (0.062 * g, 0.048 * g, 0.075 * g), m=True, bones="footL")
        s.C(f + V(0, -0.072, -0.05), f + V(0.016, -0.074, 0.17 * g), 0.024 * g, 0.026 * g, m=True, bones="footL", col=tuple(c * 0.5 for c in col), k=0.012)

    def pants(s, b, col, end=0.8, r=1.0, disp=d_cloth):
        J = b.J
        h, k = J["thighL"], J["shinL"]
        s.set(col=col, colb=None, rough=0.92, sss=0.0, pump=0.0, k=0.03)
        s.S((0, b.leg - 0.02, -0.02), (0.215 * r, 0.125, 0.165 * r), bones="hips", disp=disp)
        s.C(h + V(0.015, 0.0, -0.01), h + (k - h) * end + V(0.01, 0, 0), 0.128 * r, 0.118 * r, m=True, bones=[{"hips": 0.5, "thighL": 0.5}, "thighL"], disp=disp)

    def sash(s, b, col, r=1.0, y=0.10, fat=0.026):
        n = 26
        W, D = (0.165 * b.waist + 0.012) * r, (0.135 * b.waist + 0.012) * r
        s.set(col=col, colb=None, rough=0.85, sss=0.0, pump=0.0, k=0.012, bones={"hips": 0.7, "spine": 0.3})
        for j in range(3):
            pts = [V(W * math.cos(t), b.leg + y + 0.030 * (j - 1) + 0.008 * math.sin(3 * t + j), D * math.sin(t)) for t in np.linspace(0, 2 * math.pi, n + 1)]
            for p, q in zip(pts, pts[1:]):
                s.C(p, q, fat, fat)


def arm_veins(s, b, r=1.0, dens=1):
    J, d = b.J, b.ad
    up = unit(V(-d[1], d[0], 0))
    fw = V(0, 0, 1)
    a, e, w = J["armL"], J["foreL"], J["handL"]
    s.vein(a + d * 0.0 + fw * 0.14 + up * 0.04, d, 0.62, 0.0068 * r, 0.35)
    s.vein(e + d * 0.02 + fw * 0.06, d + up * 0.25, 0.26, 0.0062 * r, 0.6)
    s.vein(e + d * 0.03 + up * 0.07, d + fw * 0.3, 0.24, 0.0058 * r, 0.6)
    s.vein(e + d * 0.10 - V(0, 0, 0.05), d, 0.18, 0.0052 * r, 0.6)
    s.vein(a + d * 0.05 + up * 0.13, d + fw * 0.5, 0.20, 0.0055 * r, 0.6)
    s.vein(b.J["chest"] + V(0.14, 0.14, 0.2), V(0.5, 0.8, 0), 0.20, 0.0050 * r, 0.6)
    if dens > 1:
        s.vein(b.J["chest"] + V(0.10, 0.05, 0.2), V(1, 0.2, 0), 0.18, 0.0046 * r, 0.7)
        s.vein(b.J["spine"] + V(0.07, -0.08, 0.2), V(0.2, 1, 0), 0.2, 0.0045 * r, 0.6)
        s.vein(a + d * 0.12 - V(0, 0, 0.12), d, 0.2, 0.0052 * r, 0.6)
