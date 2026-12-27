"""Mesh, paint and bind a finished sculpt."""
from sdf import V
from skeleton import BID


def finish(s, **kw):
    s.mesh(kw.pop("adapt", 0.02))
    s.paint(BID, **kw)
    return s


def cat_tail(b, n=6, up=True):
    y = b.leg
    pts = [V(0, y + 0.02, -0.13)]
    for i in range(1, n + 1):
        pts.append(pts[-1] + (V(0, 0.02 + 0.045 * i, -0.19 + 0.022 * i) if up else V(0.0, -0.10 + 0.017 * i, -0.13)))
    return pts
