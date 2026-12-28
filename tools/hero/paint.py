# 3. Repairs the generated picture and puts both pictures where the game packs them from.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import bpy, shutil, numpy as np
from mathutils.kdtree import KDTree
from body import V, at, ax, col, n, ss, uv, vi, x, y, z
from place import WHO, painted
im = bpy.data.images.load(at("color.jpg")); w, h = im.size; px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(h, w, 4)
def pixels(tri, edge, gap):
    """The pixels of one triangle of the picture, with a rim of `edge` of its size, and where they are in it."""
    a = tri * (w, h); lo = np.floor(a.min(0)).astype(int) - gap; hi = np.ceil(a.max(0)).astype(int) + gap + 1; X, Y = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1]))
    q = np.stack([X, Y], -1) + .5 - a[0]; e, f = a[1] - a[0], a[2] - a[0]; k = e[0] * f[1] - e[1] * f[0]
    if abs(k) < 1e-9: return None
    u = (q[..., 0] * f[1] - q[..., 1] * f[0]) / k; v = (e[0] * q[..., 1] - e[1] * q[..., 0]) / k; m = (u > -edge) & (v > -edge) & (u + v < 1 + edge)
    return np.clip(Y[m], 0, h - 1), np.clip(X[m], 0, w - 1), u[m, None], v[m, None]
def ded():
    """An evening sun is painted into his right arm: its broad tones are taken from the left one."""
    M = np.load(at("masks.npz")); kind = np.where((z > .955) & (z < 1.215) & (ax > .34), 1, np.where(M["pelt"] > .5, 2, np.where(M["skin"] > .5, 0, 3))); zone = (ax > .27) & (z > .72) & (z < 1.75); gain = np.ones((n, 3))
    def broad(sel, places, k):
        t = KDTree(sel.sum()); C = col[sel]; out = np.zeros((len(places), 3))
        for i, j in enumerate(np.flatnonzero(sel)): t.insert(V[j], i)
        t.balance()
        for i, q in enumerate(places):
            f = t.find_n(q, k); by = np.array([1 / (.03 + e[2]) ** 2 for e in f]); out[i] = (C[[e[1] for e in f]] * by[:, None]).sum(0) / by.sum()
        return out
    for k in (0, 1, 3):
        R, L = zone & (x < 0) & (kind == k), zone & (x > 0) & (kind == k); gain[R] = broad(L, V[R] * [-1, 1, 1], 26) / np.maximum(broad(R, V[R], 26), .02)
    gain = 1 + (np.clip(gain, .45, 1.12) - 1) * (ss(.27, .34, ax) * (x < 0))[:, None]; G = np.ones((h, w, 3), np.float32)
    for q, k in zip(uv.reshape(-1, 3, 2), gain[vi.reshape(-1, 3)]):
        if abs(k - 1).max() < .01 or (p := pixels(q, .12, 3)) is None: continue
        G[p[0], p[1]] = k[0] * (1 - p[2] - p[3]) + k[1] * p[2] + k[2] * p[3]
    px[..., :3] = np.clip(px[..., :3] * G, 0, 1)
def babka():
    """The taps on her bracers came out green."""
    r, g, b = col.T; m = (ax > .40) & (z > 1.02) & (z < 1.26) & (r - b > .12) & (g > r * .78); mask = np.zeros((h, w), bool)
    for q in uv.reshape(-1, 3, 2)[m[vi.reshape(-1, 3)].sum(1) >= 2]:
        if (p := pixels(q, .1, 2)) is not None: mask[p[0], p[1]] = True
    px[mask, :3] = np.clip(px[mask][:, :3].mean(1, keepdims=True) * np.array([1.35, 1.01, .54]), 0, 1)
globals()[WHO]()
o = bpy.data.images.new("o", w, h); o.pixels.foreach_set(px.ravel()); o.filepath_raw = painted("color"); o.file_format = "JPEG"; o.save(filepath=painted("color"), quality=95)
shutil.copyfile(at("normal.jpg"), painted("normal"))
