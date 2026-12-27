"""A human head about 0.24 tall."""
import numpy as np

from sdf import V


def human_face(s, c, col, h=1.0, angry=1.0, nose=1.0, jaw=1.0, brow=1.0, lips=None, fem=0.0):
    """Head about 0.24 tall centred at c; the jaw is its own bone."""
    def p(x, y, z):
        return c + V(x, y, z) * h

    s.set(col=col, colb=None, rough=0.45, sss=1.0, pump=0.0, disp=None, k=0.018 * h, bones="head")
    s.S(p(0, 0.045, -0.014), V(0.076, 0.086, 0.095) * h)
    s.S(p(0, -0.012, 0.034), V(0.060, 0.074, 0.056) * h)
    s.S(p(0.044, -0.002, 0.056), V(0.024, 0.015, 0.022) * h, m=True, k=0.014 * h)
    s.C(p(0.010, 0.030, 0.090), p(0.052, 0.034 + 0.010 * angry, 0.066), 0.0125 * h * brow, 0.0115 * h * brow, m=True, k=0.012 * h)
    s.C(p(0, 0.030, 0.088), p(0, -0.012, 0.106 + 0.008 * nose), 0.010 * h, 0.0125 * h * nose, k=0.012 * h)
    s.S(p(0, -0.018, 0.106 + 0.006 * nose), V(0.014, 0.012, 0.014) * h * nose, k=0.008 * h)
    s.S(p(0.013 * nose, -0.021, 0.098), V(0.0085, 0.008, 0.012) * h * nose, m=True, k=0.006 * h)
    s.C(p(0.016, -0.028, 0.092), p(0.036, -0.058, 0.070), 0.008 * h, 0.010 * h, m=True, k=0.014 * h)
    s.S(p(0.076, 0.004, -0.008), V(0.010, 0.032, 0.021) * h, m=True, k=0.008 * h)
    s.S(p(0.066, 0.05, 0.03), V(0.012, 0.02, 0.02) * h, m=True)
    L = lips or tuple(np.array(col) * V(0.95, 0.62, 0.62))
    s.S(p(0, -0.047, 0.088), V(0.024, 0.0065, 0.012) * h, k=0.006 * h, col=L)
    s.set(bones="jaw")
    s.C(p(0.050 * jaw, -0.050, 0.010), p(0.014, -0.086, 0.060), 0.025 * h * jaw, 0.021 * h, m=True, k=0.02 * h)
    s.S(p(0, -0.086, 0.070), V(0.025 * jaw, 0.020, 0.019) * h, k=0.014 * h)
    s.S(p(0, -0.059, 0.085), V(0.021, 0.0075, 0.012) * h, k=0.006 * h, col=L)
    s.set(bones="head")
    s.S(p(0.030, 0.012, 0.094), V(0.020, 0.0125, 0.020) * h, R=None, m=True, op="sub", k=0.010 * h)
    s.S(p(0, -0.0535, 0.10), V(0.030, 0.0022, 0.02) * h, op="sub", k=0.004 * h)
    s.S(p(0.088, 0.006, -0.002), V(0.007, 0.018, 0.010) * h, m=True, op="sub", k=0.006 * h)
    s.S(p(0.009 * nose, -0.030, 0.104), V(0.0045, 0.005, 0.006) * h, m=True, op="sub", k=0.004 * h)
    return [{"c": (p(x * 0.0295, 0.0125, 0.0735)).tolist(), "r": [0.0155 * h, 0.0085 * h, 0.012 * h], "tilt": 0.30 * angry * x} for x in (1, -1)]
