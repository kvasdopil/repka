# 1b. The generator paints a face softer than it was drawn and gives it a hundredth of the picture. The face gets a strip of its own on top of the picture, painted from the drawing.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import bpy, numpy as np
from place import ROOT, WHO, at
from raster import pixels
# where the front view on the sheet has the crown, the hairline, the brows, the pupils, the nostrils, the mouth and the chin, in pixels from the top, and how high they are on the body
SHEETS = {"vnuchka": dict(rows=(47.6, 82.4, 116.6, 133.6, 164.4, 182.8, 213.6), high=(1.998, 1.9505, 1.9027, 1.878, 1.840, 1.8117, 1.7638), middle=(409.8, -.0037), wide=685,
                          low=1.752, top=1.966, axis=.04, round=.1)}
if WHO not in SHEETS: sys.exit()
S = SHEETS[WHO]; FINE = 4000  # pixels in a metre of the strip, before the game shrinks it
def ss(a, b, t): t = np.clip((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def load(path):
    im = bpy.data.images.load(path); w, h = im.size; px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px); return px.reshape(h, w, 4)[..., :3]
def store(px, name):
    h, w = px.shape[:2]; o = bpy.data.images.new("o", w, h); o.pixels.foreach_set(np.concatenate([px, np.ones((h, w, 1), np.float32)], -1).astype(np.float32).ravel())
    o.file_format = "JPEG"; o.filepath_raw = at(name); o.save(filepath=at(name), quality=97)
def sample(px, X, Y):
    """Catmull-Rom between pixels; X and Y in pixels, rows from the bottom."""
    h, w = px.shape[:2]; X = X - .5; Y = Y - .5; i, j = np.floor(X).astype(int), np.floor(Y).astype(int); out = 0
    def four(t): return -.5 * t + t * t - .5 * t ** 3, 1 - 2.5 * t * t + 1.5 * t ** 3, .5 * t + 2 * t * t - 1.5 * t ** 3, -.5 * t * t + .5 * t ** 3
    A, B = four(X - i), four(Y - j)
    for n in range(4):
        for m in range(4): out = out + px[np.clip(j + n - 1, 0, h - 1), np.clip(i + m - 1, 0, w - 1)] * (A[m] * B[n])[:, None]
    return out
def blur(a, r):
    """A wide soft blur, on every eighth pixel."""
    q = a[4::8, 4::8]; r = r / 8; t = np.arange(-int(3 * r), int(3 * r) + 1); k = np.exp(-t * t / (2 * r * r)); k /= k.sum()
    for axis in (0, 1): q = np.apply_along_axis(lambda line: np.convolve(np.pad(line, len(t) // 2, "edge"), k, "valid"), axis, q)
    Y, X = np.mgrid[:a.shape[0], :a.shape[1]]; return sample(q, (X.ravel() + .5) / 8, (Y.ravel() + .5) / 8).reshape(a.shape)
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
    def way(m): e, k = m[1] - m[0], m[2] - m[0]; e3, k3 = V[vi[i, 1]] - V[vi[i, 0]], V[vi[i, 2]] - V[vi[i, 0]]; T = e3 * k[1] - k3 * e[1]; return T / np.linalg.norm(T) * np.sign(e[0] * k[1] - e[1] * k[0])
    T, G = way(uv[i] * (w, h)), way(own[vi[i]] * (wide, tall)); s = np.arctan2(np.dot(np.cross(G, T), fu[i]), np.dot(G, T)); m = sample(normal, t[:, 0], t[:, 1]) * 2 - 1
    bump[Y, X] = np.stack([m[:, 0] * np.cos(s) - m[:, 1] * np.sin(s), m[:, 0] * np.sin(s) + m[:, 1] * np.cos(s), m[:, 2]], 1) * .5 + .5
    n3 /= np.linalg.norm(n3, axis=1, keepdims=True); turn = abs(np.arctan2(P[:, 0], S["axis"] - P[:, 1]))
    by[Y, X] = ss(1.02, .74, turn) * ss(1.756, 1.772, P[:, 2]) * np.maximum(ss(-.80, -.45, n3[:, 2]), ss(1.785, 1.80, P[:, 2])) * ss(.88, .62, n3[:, 2]) * ss(.075, .062, abs(P[:, 0]))
# --- the drawing keeps its lines and takes the broad tones of the skin round it
q = done[..., None]; mean = old[done].mean(0); fill = lambda e: np.where(q, e, e[done].mean(0)); gain = np.clip(blur(fill(old), .022 * FINE) / np.maximum(blur(fill(drawn), .022 * FINE), .05), .6, 1.5)
soft = blur(fill(drawn), 24); crisp = np.clip(drawn + (drawn - soft) * .35, 0, 1) * gain; k = by[..., None]; strip = np.where(q, old * (1 - k) + crisp * k, mean)
np.savez(at("face.npz"), old=old, drawn=drawn, by=by, done=done)
def grow(px, more, rest): t = np.empty((H, w, 3), np.float32); t[:h] = px; t[h:] = rest; t[h:, :wide] = np.clip(more, 0, 1); return t
store(grow(color, strip, mean), "color.jpg"); store(grow(normal, bump, (.5, .5, 1)), "normal.jpg")
uv = uv * (1, h / H); uv[mine] = own[vi[mine]] * (wide / w, tall / H) + (0, h / H); d["uv"] = uv.reshape(-1, 2); np.savez(at("points.npz"), **d)
print("SCULPT", WHO, "face", mine.sum(), "triangles", wide, "x", tall, "pixels; the picture is now", w, "x", H)
