"""Roots, the far crag, stones and the turnip in its bed."""
import math

import numpy as np

from anatomy import Body
from common import finish
from sdf import Sculpt, V, d_turnip, fbm, noise, unit


def d_bark(p, t):
    f = np.sin((np.arctan2(p[..., 1], p[..., 2]) * 5 + p[..., 0] * 1.6 + 3 * noise(p * 0.7))) * 0.5 + 0.5
    return 0.16 * f + 0.30 * (fbm(p * 0.9, 3) - 0.5) + 0.05 * noise(p * 5)


def chain(s, pts, r0, r1, **kw):
    n = len(pts) - 1
    for i in range(n):
        s.C(pts[i], pts[i + 1], r0 + (r1 - r0) * i / n, r0 + (r1 - r0) * (i + 1) / n, **kw)


def spline(P, n):
    P = [V(*p) for p in P]
    P = [2 * P[0] - P[1], *P, 2 * P[-1] - P[-2]]
    out = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = P[i - 1 : i + 3]
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-2]]


def env_body(name, fn, voxel, adapt=0.03, band=0.14, blotch=0.2):
    s = Sculpt(name, voxel, band)
    s.set(bones="hips", sss=0, pump=0, rough=0.9, col=(0.5, 0.5, 0.5))
    fn(s)
    finish(s, adapt=adapt, blotch=blotch)
    b = Body()
    return [("body", s)], b, dict(eyes=[], headc=[0, 0, 0], heads=1)


def roots():
    def fn(s):
        r = np.random.default_rng(12)
        s.set(k=0.35, disp=d_bark)
        main = spline([(-15, -1.5, 1), (-12, 3.4, 0.4), (-6, 7.6, 0), (1, 9.0, -0.6), (8, 7.4, -0.2), (12.5, 3.2, 0.6), (14.5, -1.5, 1)], 7)
        for j in range(4):
            a0 = j * math.pi / 2
            chain(s, [p + V(0, math.sin(a0 + i * 0.16), math.cos(a0 + i * 0.16)) * 0.75 for i, p in enumerate(main)], 0.85, 0.62)
        for i, (st, n) in enumerate(((6, 7), (11, 6), (17, 7), (24, 6), (29, 7), (34, 6), (14, 5), (21, 5))):
            q = main[st].copy()
            d = unit(V(r.normal(0, 0.6), 0.5 if i % 2 else -0.8, r.normal(0.3, 0.6)))
            pts = [q.copy()]
            for _ in range(n):
                d = unit(d + V(r.normal(0, 0.45), r.normal(-0.08, 0.35), r.normal(0, 0.4)))
                q = q + d * 0.95
                pts.append(q.copy())
            chain(s, pts, 0.42, 0.07)
    return env_body("roots", fn, 0.125, band=0.9)


def perekladina():
    """The low root the cat trains on: one thick bough, two legs."""
    def fn(s):
        s.set(k=0.14, disp=lambda p, t: 0.45 * d_bark(p * 1.7, t))
        chain(s, spline([(-3.6, -0.6, 0.3), (-3.1, 2.2, 0.1), (-2.4, 4.6, 0), (-1.2, 5.35, 0), (0, 5.45, 0), (1.3, 5.35, 0), (2.5, 4.7, 0), (3.2, 2.2, -0.1), (3.8, -0.6, -0.3)], 5), 0.42, 0.40)
        for x, d in ((-2.6, (-1.2, 1.5, 0.2)), (2.7, (1.1, 1.7, -0.3)), (-3.1, (-1.4, -0.2, 0.9)), (3.2, (1.3, 0.1, 0.8)), (-1.6, (-0.3, 1.4, -0.5))):
            p = V(x, 4.4 if abs(x) < 3 else 2.0, 0)
            chain(s, [p, p + V(*d) * 0.55, p + V(*d) * 1.0 + V(0.1, 0.25, 0.1)], 0.24, 0.04)
    return env_body("perekladina", fn, 0.052, band=0.5)


def gora():
    """The far crag happens to be a flexed arm."""
    def fn(s):
        rock = lambda p, t: 0.10 * (fbm(p * 6, 4) - 0.5) + 0.04 * np.abs(noise(p * 14) - 0.5)
        s.set(k=0.05, disp=rock)
        s.C((-0.9, -0.55, 0), (-0.3, 0.0, 0), 0.42, 0.34)
        s.E((-0.75, 0.10, 0), (-0.05, 0.28, 0), 0.24, 0.32, (0, 1, 0), 0.5)
        s.E((-0.75, -0.25, 0), (0.0, -0.10, 0), 0.24, 0.24, (0, -1, 0), 0.3)
        s.C((-0.02, 0.02, 0), (0.12, 0.78, 0), 0.23, 0.13)
        s.E((0.06, 0.0, 0), (0.20, 0.52, 0), 0.17, 0.16, (1, 0.1, 0), 0.3)
        s.S((0.10, 0.93, 0), (0.17, 0.17, 0.16))
        for i in range(4):
            s.C((-0.03 + 0.0 * i, 1.02 - i * 0.075, 0.10), (-0.02, 1.02 - i * 0.075, -0.10), 0.055, 0.055, k=0.02)
        s.C((0.12, 0.86, 0.14), (-0.02, 0.95, 0.15), 0.055, 0.045, k=0.02)
        s.S((-1.3, -1.0, 0), (1.3, 0.7, 0.6))
    return env_body("gora", fn, 0.022)


def turnip_bulb():
    def fn(s):
        s.set(col=(0.82, 0.58, 0.20), rough=0.32, sss=1, k=0.05, disp=d_turnip)
        s.S((0, -0.02, 0), (0.50, 0.36, 0.50))
        s.S((0, 0.30, 0), (0.13, 0.05, 0.13), col=(0.55, 0.48, 0.16), k=0.10)
        s.C((0, -0.3, 0), (0.03, -0.85, 0.02), 0.12, 0.012, col=(0.80, 0.66, 0.40))
    return env_body("bulb", fn, 0.018, adapt=0.02, blotch=0.10)


def kamen():
    def fn(s):
        s.set(k=0.05, disp=lambda p, t: 0.10 * (fbm(p * 3, 4) - 0.5))
        s.S((0, 0.0, 0), (0.50, 0.42, 0.44))
        s.S((0.18, 0.12, -0.1), (0.3, 0.32, 0.3))
        s.S((-0.4, 0.55, 0.3), (0.35, 0.22, 0.5), op="sub", k=0.03)
    return env_body("kamen", fn, 0.028)
