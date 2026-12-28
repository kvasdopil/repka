"""Which pixels of a picture a triangle covers."""
import numpy as np


def pixels(tri, w, h, edge, gap):
    """`tri` in shares of the picture; a rim of `edge` of its size comes along. Returns rows, columns and where they are in the triangle."""
    a = tri * (w, h); lo = np.floor(a.min(0)).astype(int) - gap; hi = np.ceil(a.max(0)).astype(int) + gap + 1; X, Y = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1]))
    q = np.stack([X, Y], -1) + .5 - a[0]; e, f = a[1] - a[0], a[2] - a[0]; k = e[0] * f[1] - e[1] * f[0]
    if abs(k) < 1e-9: return None
    u = (q[..., 0] * f[1] - q[..., 1] * f[0]) / k; v = (e[0] * q[..., 1] - e[1] * q[..., 0]) / k; m = (u > -edge) & (v > -edge) & (u + v < 1 + edge)
    return np.clip(Y[m], 0, h - 1), np.clip(X[m], 0, w - 1), u[m, None], v[m, None]
