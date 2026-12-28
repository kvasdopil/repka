# 1b. The generator paints a face softer than it was drawn and gives it a hundredth of the picture. The face gets a strip of its own on top of the picture, painted from the drawing.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import bpy, numpy as np
from place import ROOT, WHO, at
from raster import blur, load, pixels, sample, spin, store
# where the front view on the sheet has the crown, the hairline, the brows, the pupils, the nostrils, the mouth and the chin, in pixels from the top, and how high they are on the body
SHEETS = {"vnuchka": dict(rows=(47.6, 82.4, 116.6, 133.6, 164.4, 182.8, 213.6), high=(1.998, 1.9505, 1.9027, 1.878, 1.840, 1.8117, 1.7638), middle=(409.8, -.0037), wide=685,
                          low=1.752, top=1.966, axis=.04, round=.1)}
if WHO not in SHEETS: sys.exit()
S = SHEETS[WHO]; FINE = 4000  # pixels in a metre of the strip, before the game shrinks it
def ss(a, b, t): t = np.clip((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
d = dict(np.load(at("points.npz"))); V, vi, uv = d["V"], d["vi"].reshape(-1, 3), d["uv"].reshape(-1, 3, 2)
N = np.zeros_like(V); f = np.cross(V[vi[:, 1]] - V[vi[:, 0]], V[vi[:, 2]] - V[vi[:, 0]])
for k in range(3): np.add.at(N, vi[:, k], f)
N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
# --- the face goes round an axis inside the head
angle = np.arctan2(V[:, 0], S["axis"] - V[:, 1]); c = V[vi].mean(1); a = angle[vi]; out = np.stack([np.sin(a.mean(1)), -np.cos(a.mean(1))], 1)
mine = (c[:, 2] > S["low"]) & (c[:, 2] < S["top"]) & (abs(a).max(1) < 1.45) & (np.ptp(a, axis=1) < 1) & (c[:, 1] < S["axis"]) & (abs(c[:, 0]) < .1)
fu = f / np.linalg.norm(f, axis=1, keepdims=True); mine &= ((fu[:, :2] * out).sum(1) > .12) | (c[:, 1] < -.05)
color, normal = load(at("color.jpg")), load(at("normal.jpg")); h, w = color.shape[:2]
z = V[:, 2]; x0, z0 = -1.5 * S["round"], z[vi[mine]].min() - .003; tall = int(np.ceil((z[vi[mine]].max() + .003 - z0) * FINE / 8) * 8); wide = int(3 * S["round"] * FINE / 8) * 8; H = h + tall
own = np.stack([(angle * S["round"] - x0) * FINE / wide, (z - z0) * FINE / tall], 1)  # in shares of the strip
old = np.zeros((tall, wide, 3)); drawn = np.zeros((tall, wide, 3)); bump = np.zeros((tall, wide, 3)); bump[:] = (.5, .5, 1); by = np.zeros((tall, wide)); done = np.zeros((tall, wide), bool); near = np.full((tall, wide), -9.)
sheet = load(os.path.join(ROOT, "art", "refs", f"{WHO}-turn.jpg")); rows = np.array(S["rows"]); high = np.array(S["high"])
def row(q):  # a smooth curve through the marks, straight beyond them
    t = np.linspace(1.70, 2.02, 641); r = np.interp(t, high[::-1], rows[::-1]); lo, hi = t < high[-1], t > high[0]; r[lo] = rows[-1] + (high[-1] - t[lo]) * 700; r[hi] = rows[0] - (t[hi] - high[0]) * 700
    k = np.exp(-np.linspace(-2, 2, 25) ** 2); return np.interp(q, t, np.convolve(np.pad(r, 12, "reflect", reflect_type="odd"), k / k.sum(), "valid"))
for i in np.flatnonzero(mine):
    p = pixels(own[vi[i]], wide, tall, .06, 2)
    if p is None: continue
    Y, X, u, v = p; q = lambda e: e[0] * (1 - u - v) + e[1] * u + e[2] * v
    P, n3, t = q(V[vi[i]]), q(N[vi[i]]), q(uv[i]) * (w, h); inside = (u[:, 0] >= 0) & (v[:, 0] >= 0) & (u[:, 0] + v[:, 0] <= 1)
    # where the face folds over itself the outer layer wins; a rim never paints over the inside of a neighbour
    rank = np.where(inside, 1, 0) + np.hypot(P[:, 0], P[:, 1] - S["axis"]); g = rank > near[Y, X]; Y, X, P, n3, t = Y[g], X[g], P[g], n3[g], t[g]; near[Y, X] = rank[g]; done[Y, X] = True
    old[Y, X] = sample(color, t[:, 0], t[:, 1])
    drawn[Y, X] = sample(sheet, S["middle"][0] + (P[:, 0] - S["middle"][1]) * S["wide"], sheet.shape[0] - row(P[:, 2]))
    # the small forms turn together with the triangle
    bump[Y, X] = spin(sample(normal, t[:, 0], t[:, 1]), V[vi[i]], uv[i] * (w, h), own[vi[i]] * (wide, tall))
    n3 /= np.linalg.norm(n3, axis=1, keepdims=True); turn = abs(np.arctan2(P[:, 0], S["axis"] - P[:, 1]))
    by[Y, X] = ss(1.02, .74, turn) * ss(1.756, 1.772, P[:, 2]) * np.maximum(ss(-.80, -.45, n3[:, 2]), ss(1.785, 1.80, P[:, 2])) * ss(.88, .62, n3[:, 2]) * ss(.075, .062, abs(P[:, 0]))
# --- the drawing keeps its lines and takes the broad tones of the skin round it
q = done[..., None]; mean = old[done].mean(0); fill = lambda e: np.where(q, e, e[done].mean(0)); gain = np.clip(blur(fill(old), .022 * FINE) / np.maximum(blur(fill(drawn), .022 * FINE), .05), .6, 1.5)
soft = blur(fill(drawn), 24); crisp = np.clip(drawn + (drawn - soft) * .35, 0, 1) * gain; k = by[..., None]; strip = np.where(q, old * (1 - k) + crisp * k, mean)
np.savez(at("face.npz"), old=old, drawn=drawn, by=by, done=done)
def grow(px, more, rest): t = np.empty((H, w, 3), np.float32); t[:h] = px; t[h:] = rest; t[h:, :wide] = np.clip(more, 0, 1); return t
store(grow(color, strip, mean), at("color.jpg")); store(grow(normal, bump, (.5, .5, 1)), at("normal.jpg"))
uv = uv * (1, h / H); uv[mine] = own[vi[mine]] * (wide / w, tall / H) + (0, h / H); d["uv"] = uv.reshape(-1, 2); np.savez(at("points.npz"), **d)
print("SCULPT", WHO, "face", mine.sum(), "triangles", wide, "x", tall, "pixels; the picture is now", w, "x", H)
