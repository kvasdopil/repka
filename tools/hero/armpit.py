# 1d. The generator melts a thick arm and the ribs into one lump from the elbow up, and Ded's pelt into the back of the arm. A raised arm then drags the flank along like a wing.
# The lump is cut along the crease; both sides of the cut get a skin of their own, painted with a plain piece of the same skin, shirt or fur.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import numpy as np
from mathutils.geometry import delaunay_2d_cdt
from place import WHO, at
from raster import load, sample, store
from split import split
# the crease, measured on sections of the mesh. ribs: how far from the middle the arm begins, by height, in front and behind; bust: how much further out the cut passes a chest that stands out before the crease; back: where the pelt begins behind the arm; top: how high the cut goes beside the ribs and under the pelt
# paint: plain pieces of the picture, left, top, right and bottom, for the arm, the trunk and the inside of the pelt
CUTS = {"ded": dict(low=1.22, ribs=[(1.22, .28, .28), (1.26, .272, .272), (1.30, .284, .284), (1.34, .267, .267), (1.38, .267, .267), (1.42, .275, .275), (1.46, .29, .29)], back=[(1.26, .20), (1.30, .213), (1.34, .222), (1.38, .223), (1.42, .217), (1.46, .187), (1.50, .15), (1.56, .107)], top=(1.465, 1.56),
                    paint=((2360, 2830, 2620, 3005), (2010, 3225, 2190, 3385), (1890, 2600, 2060, 2790))),
        "babka": dict(low=1.24, bust=.03, ribs=[(1.26, .25, .25), (1.30, .25, .25), (1.34, .237, .226), (1.38, .231, .217), (1.42, .238, .228), (1.46, .243, .237)], top=(1.465, 1.465),
                      paint=((1640, 3220, 1890, 3760), (1670, 2600, 1800, 2740)))}
if WHO not in CUTS: sys.exit()
S = CUTS[WHO]; DENSE, STEP, BAND = 2000, .022, .09  # pixels to a metre; how far the points of the new skin are apart; how far from the cut a triangle can reach
def ss(a, b, t): t = np.clip((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def rib(y, z): h, front, behind = np.array(S["ribs"]).T; k = ss(-.05, .16, y); return np.interp(z, h, front) * (1 - k) + np.interp(z, h, behind) * k + S.get("bust", 0) * ss(-.083, -.115, y)
def back(z): return np.interp(z, *np.array(S["back"]).T) if "back" in S else np.full(np.shape(z), .3)
def top(s): return S["top"][0] + (S["top"][1] - S["top"][0]) * ss(-.03, .03, s)
def arm(P):
    """More than nothing on the side of the arm."""
    out = abs(P[:, 0]) - rib(P[:, 1], P[:, 2]); return np.minimum(out, back(P[:, 2]) - P[:, 1]) if "back" in S else out
def along(P): return P[:, 1] - back(P[:, 2]) + ((abs(P[:, 0]) - rib(P[:, 1], P[:, 2])) if "back" in S else 0)  # the way along the cut: up to 0 from front to back, then outwards under the pelt
def sheet(s, z, side): y = back(z) + np.minimum(s, 0 if "back" in S else 9); return np.stack([side * (rib(y, z) + (np.maximum(s, 0) if "back" in S else 0)), y, z], -1)
def away(s, side): k = ss(-.05, .05, s) if "back" in S else np.zeros(len(s)); q = np.stack([-side * (1 - k), k, 0 * k], -1); return q / np.linalg.norm(q, axis=1, keepdims=True)  # from the arm to the trunk

d = dict(np.load(at("points.npz"))); V, T, C = d["V"], d["vi"].reshape(-1, 3), d["uv"].reshape(-1, 3, 2); more = {k: d[k] for k in ("W", "col", "surface") if k in d}
color, normal = load(at("color.jpg")), load(at("normal.jpg")); h, w = color.shape[:2]; main = d["piece"] == np.bincount(d["piece"]).argmax()
# --- tears: the generator leaves slits in the clothes, and they gape as soon as an arm moves. A slit is sewn up with the colour of its edge
sides = T[:, [[0, 1], [1, 2], [2, 0]]].reshape(-1, 2); there = {tuple(q) for q in sides}; spot = {q: c for q, c in zip(T.ravel(), C.reshape(-1, 2))}; q = V[sides].mean(1); follow = {}
for a, b in sides[(abs(q[:, 0]) > .1) & (q[:, 2] > 1.18) & (q[:, 2] < 1.68)]:
    if (b, a) not in there: follow.setdefault(b, []).append(a)  # the other way round than the triangle that has this edge
sewn = []
while follow:
    first = next(iter(follow)); ring = [first]
    while ring[-1] in follow:
        q = follow[ring[-1]].pop()
        if not follow[ring[-1]]: del follow[ring[-1]]
        if q in ring: sewn.append(ring[ring.index(q):]); ring = ring[:ring.index(q) + 1]
        else: ring.append(q)
def close(ring):
    """The triangles with the least area between them."""
    m = len(ring); P = V[ring]; best = {(i, i + 1): (0, []) for i in range(m)}
    for far in range(2, m):
        for i in range(m - far): k = i + far; best[i, k] = min((best[i, j][0] + best[j, k][0] + np.linalg.norm(np.cross(P[j] - P[i], P[k] - P[i])), best[i, j][1] + best[j, k][1] + [(ring[i], ring[j], ring[k])]) for j in range(i + 1, k))
    return best[0, m - 1][1]
new = [t for ring in sewn if 2 < len(ring) < 16 for t in close(ring)]
if new: T = np.concatenate([T, new]); C = np.concatenate([C, [[spot[t[0]]] * 3 for t in new]])
print("SCULPT", WHO, "slits sewn up", len(sewn), "with", len(new), "triangles")
# --- an edge along the end of the cut and one along the cut
def snap(q, eps): return np.where(abs(q) < eps, 0, q)
near = main & (V[:, 2] > S["low"]) & (abs(arm(V)) < BAND); g = snap(V[:, 2] - top(along(V)), .002)
keep = list(more); V, T, C, g, main, *q = split(V, T, C, g, near, g, main.astype(float), *more.values()); g = snap(g, 1e-6)
f = snap(arm(V), .0015); V, T, C, f, g, main, *q = split(V, T, C, f, (main > .5) & (V[:, 2] > S["low"]) & (g <= 0), f, g, main, *q); f, g = snap(f, 1e-6), snap(g, 1e-6); more = dict(zip(keep, q))
inside = ((g[T] <= 0) & (V[T][..., 2] > S["low"]) & (main[T] > .5)).all(1); assert not (inside & (f[T] > 0).any(1) & (f[T] < 0).any(1)).any()
side = np.where(inside, np.where(f[T].sum(1) < 0, -1, 1), 0); rim = np.zeros(len(V), bool); rim[T[side > 0]] = True; other = np.zeros(len(V), bool); other[T[side < 0]] = True; rim &= other & (f == 0)
# --- the rim: edges with the arm on one side and the trunk on the other
E = np.sort(T[:, [[0, 1], [1, 2], [2, 0]]], -1); owner = {}
for t in np.flatnonzero((side != 0) & (rim[T].sum(1) > 1)):
    for a, b in E[t]:
        if rim[a] and rim[b]: owner.setdefault((a, b), {})[side[t]] = t
owner = {k: v for k, v in owner.items() if len(v) == 2}; assert owner
twin = np.arange(len(V)); mine = np.flatnonzero(rim & (g < 0)); twin[mine] = len(V) + np.arange(len(mine))  # the arm gets its own copy of the rim
def grow(q, new): return np.concatenate([q, new])
def patch(i, wide, tall):
    """As much as it takes of a plain piece of the picture, from soft round scraps laid at random, so that nothing repeats, and its middle colour."""
    a, b, c, e = S["paint"][i]; box = np.concatenate([color[h - e:h - b, a:c], normal[h - e:h - b, a:c]], -1); mean = box.mean((0, 1)); R = min(e - b, c - a) // 2 - 1; rng = np.random.default_rng(i)
    y, x = np.mgrid[-R:R, -R:R]; soft = np.maximum(1 - (x * x + y * y) / R ** 2, 0)[..., None] ** 2; out = np.zeros((tall + 4 * R, wide + 4 * R, 6)); much = np.full((*out.shape[:2], 1), 1e-9)
    for oy in np.arange(R, tall + 3 * R, R * .8):
        for ox in np.arange(R, wide + 3 * R, R * .8):
            Y, X = (int(np.clip(o + rng.uniform(-.3, .3) * R, R, m - R)) for o, m in ((oy, len(out)), (ox, out.shape[1]))); v, u = rng.integers(0, box.shape[0] - 2 * R + 1), rng.integers(0, box.shape[1] - 2 * R + 1)
            out[Y - R:Y + R, X - R:X + R] += soft * (box[v:v + 2 * R, u:u + 2 * R] - mean); much[Y - R:Y + R, X - R:X + R] += soft ** 2
    out = (out / np.sqrt(much))[2 * R:2 * R + tall, 2 * R:2 * R + wide] + mean; bump = out[..., 3:] * 2 - 1; bump = bump / np.linalg.norm(bump, axis=-1, keepdims=True) * .5 + .5; return np.clip(out[..., :3], 0, 1), bump, mean[:3]
face = C.reshape(-1, 2)[C.reshape(-1, 2)[:, 1] * h > h - 1200]; left = int(np.ceil(face[:, 0].max() * w)) + 16; corner = [left, h - 8]; row = 0  # the room next to the face
tris, uvs, points, extra, cap = [], [], [V, V[mine]], {k: [q, q[mine]] for k, q in more.items()}, [np.zeros(len(V) + len(mine))]; count = len(V) + len(mine)
for x in (1, -1):
    segs = np.array([k for k in owner if V[k[0], 0] * x > 0]); ids = np.unique(segs); flat = np.stack([along(V[ids]), V[ids, 2]], 1); at_ = {q: i for i, q in enumerate(ids)}; A, B = (flat[[at_[q] for q in segs[:, i]]] for i in (0, 1))
    def deep(q):
        """How far from the rim, and from the end of the cut."""
        u = np.clip(((q[:, None] - A) * (B - A)).sum(-1) / np.maximum(((B - A) ** 2).sum(-1), 1e-12), 0, 1); r = np.linalg.norm(q[:, None] - A - (B - A) * u[..., None], axis=-1).min(1); return np.minimum(r, top(q[:, 0]) - q[:, 1])
    def within(q):  # straight down the rim is crossed an odd number of times
        lo, hi = np.minimum(A[:, 0], B[:, 0]), np.maximum(A[:, 0], B[:, 0]); s = q[:, None, 0]; m = (s >= lo) & (s < hi); u = (s - A[:, 0]) / np.where(B[:, 0] == A[:, 0], 1, B[:, 0] - A[:, 0]); return ((m & (A[:, 1] + (B[:, 1] - A[:, 1]) * u < q[:, None, 1])).sum(1) % 2 == 1) & (q[:, 1] < top(q[:, 0]) + 1e-6)
    lo, hi = flat.min(0), flat.max(0); ends = sorted(flat[g[ids] == 0][:, 0]); line = np.array([(s, top(s)) for s in np.arange(lo[0], hi[0], STEP) if within(np.array([[s, top(s) - .003]]))[0] and min(abs(s - e) for e in ends) > STEP * .4]).reshape(-1, 2)
    grid = np.stack(np.meshgrid(np.arange(lo[0], hi[0], STEP), np.arange(lo[1], hi[1], STEP)), -1).reshape(-1, 2); grid[:, 0] += (np.round((grid[:, 1] - lo[1]) / STEP) % 2) * STEP / 2; grid = grid[within(grid)]; grid = grid[deep(grid) > STEP * .45]
    rimtop = [i for i, q in enumerate(ids) if g[q] == 0]; order = sorted([(flat[i, 0], i) for i in rimtop] + [(s, len(flat) + i) for i, s in enumerate(line[:, 0])]); joined = [(a[1], b[1]) for a, b in zip(order, order[1:]) if within(np.array([[(a[0] + b[0]) / 2, top((a[0] + b[0]) / 2) - .003]]))[0]]
    every = np.concatenate([flat, line, grid]); out, _, faces, was, _, _ = delaunay_2d_cdt([tuple(q) for q in every], [(at_[a], at_[b]) for a, b in segs] + joined, [], 0, 1e-6)
    out = np.array([tuple(q) for q in out]); was = [q[0] if q else -1 for q in was]; faces = np.array([q for q in faces]); faces = faces[within(out[faces].mean(1))]
    top_ = count + np.arange(len(line)); points.append(sheet(line[:, 0], line[:, 1], x)); count += len(line); cap.append(np.zeros(len(line)))
    size = np.ceil((hi - lo) * DENSE).astype(int) + 16; dist = np.maximum(deep(out), 0); bulge = ss(0, .07, dist)
    def mixed(q, name):  # what is not painted comes from the rim
        r = 1 / (np.linalg.norm(q[:, None] - flat, axis=-1) + .004) ** 3; return (r / r.sum(1, keepdims=True)) @ more[name][ids]
    for name in more: extra[name].append(mixed(line, name))
    for s, high in ((1, .022), (-1, .028)):  # the arm, then the trunk
        new = [i for i, q in enumerate(was) if q < 0 or q >= len(flat) + len(line)]; index = np.array([(twin[ids[q]] if s > 0 else ids[q]) if 0 <= q < len(flat) else top_[q - len(flat)] if 0 <= q < len(flat) + len(line) else -1 for q in was]); index[new] = count + np.arange(len(new)); count += len(new)
        own = out[new]; P = sheet(own[:, 0], own[:, 1], x) + away(own[:, 0], x) * (s * high * bulge[new])[:, None]; points.append(P); cap.append(np.where((own[:, 0] > 0) & (s < 0) & ("back" in S), -2., s))
        # --- paint: the plain piece takes the colour of the crease where it meets it
        if corner[0] + size[0] > w: corner[0] = left; corner[1] -= row + 8; row = 0
        ox, oy = corner[0], corner[1] - size[1]; corner[0] += size[0] + 8; row = max(row, size[1]); assert oy > 4096, "no room next to the face"
        X, Y = np.arange(size[0]), np.arange(size[1]); paint, bump, tone = patch(0 if s > 0 else 1, *size); far = np.stack(np.meshgrid(X[4::8], Y[4::8]), -1).reshape(-1, 2); q = lo + (far + .5 - 8) / DENSE
        around = {i: [] for i in ids}  # the colour next to the crease, on this side of it
        for t in np.flatnonzero((side == s) & rim[T].any(1)):
            for i in T[t]:
                if i in around: around[i] += [k for k in T[t] if not rim[k]]
        near_ = np.array([more["col"][k].mean(0) if k else more["col"][i] for i, k in around.items()]); r = 1 / (np.linalg.norm(q[:, None] - flat, axis=-1) + .006) ** 3; edge = (r / r.sum(1, keepdims=True)) @ near_; k = ss(0, .035, deep(q))[:, None]
        def wide(a): a = a.reshape(len(Y[4::8]), len(X[4::8]), -1); XX, YY = np.meshgrid(X, Y); return sample(a, (XX.ravel() + .5) / 8, (YY.ravel() + .5) / 8).reshape(size[1], size[0], -1)
        if s < 0 and "back" in S:  # skin ends where the pelt begins
            other_, bump_, tone_ = patch(2, *size); m = ss(-.008, .008, lo[0] + (X + .5 - 8) / DENSE + .006 * np.sin(Y / 9.)[:, None])[..., None]; paint = paint * (1 - m) + other_ * m; bump = bump * (1 - m) + bump_ * m; m = ss(-.008, .008, q[:, :1]); tone = tone * (1 - m) + tone_ * m
        paint = paint * wide(np.clip(edge / np.maximum(tone, .02), .35, 1.8) * (1 - k) + k)
        color[oy:oy + size[1], ox:ox + size[0]] = np.clip(paint, 0, 1); normal[oy:oy + size[1], ox:ox + size[0]] = bump
        spot = (out - lo) * DENSE + 8; q = faces.copy(); a, b, c = (out[q[:, i]] for i in range(3)); area = (b - a)[:, 0] * (c - a)[:, 1] - (b - a)[:, 1] * (c - a)[:, 0]; turn = area * x * s > 0; q[turn] = q[turn][:, ::-1]  # judged on the flat: next to the rim the new skin stands almost upright
        tris.append(index[q]); uvs.append((spot[q] + (ox, oy)) / (w, h))
        for name in more: extra[name].append(paint[np.clip(spot[new][:, 1].astype(int), 0, size[1] - 1), np.clip(spot[new][:, 0].astype(int), 0, size[0] - 1)] if name == "col" else mixed(own, name))
    print("SCULPT", WHO, "armpit", "left" if x > 0 else "right", len(segs), "edges of the rim,", len(faces), "triangles on each side,", size[0], "x", size[1], "pixels")
T[side > 0] = twin[T[side > 0]]; V = np.concatenate(points); T = np.concatenate([T, *tris]); C = np.concatenate([C, *uvs])
piece = np.concatenate([d["piece"], np.full(len(V) - len(d["piece"]), np.bincount(d["piece"]).argmax())])
store(color, at("color.jpg")); store(normal, at("normal.jpg")); np.savez(at("points.npz"), V=V, vi=T.ravel(), uv=C.reshape(-1, 2), piece=piece, cap=np.concatenate(cap), below=top(along(V)) - V[:, 2], **{k: np.concatenate(q) for k, q in extra.items()})
