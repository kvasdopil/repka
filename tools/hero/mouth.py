# 1e. A mouth that was modelled shut is only a painted line, and a jaw drags the skin round it down like a tongue. The mesh is cut along that line between the corners of the mouth, and behind the lips come a throat and two rows of teeth.
# Leaves for every point how much of the jaw it takes, which points are inside (.5 the edge of a lip, 1 the throat, 2 the teeth), and which way the skin round the lips faced before it was cut.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import bpy, numpy as np
from place import WHO, at
from raster import load, store
from split import split
# line: x and z of the dark line between the lips on the picture, from the right corner of the mouth to the left one. front: how far back the lips reach. chin: where the jaw lets go, from below (none of it, all of it), towards the ears and to the sides. ivory: the colour of the teeth, above and below: how wide each of them is, long: how far the upper ones come down, rise: how far the lower ones look over the lip. room: where on the picture there is a free place for the inside of the mouth; without one the picture grows. size: how much larger teeth and throat are than a woman's
MOUTHS = {"babka": dict(line=[(-.0437, 1.8121), (-.0337, 1.8166), (-.025, 1.8203), (-.015, 1.8224), (-.005, 1.8224), (.005, 1.8217), (.0125, 1.8193), (.020, 1.8166), (.030, 1.8119)], front=-.09,
                        chin=((1.735, 1.76), (-.03, -.07), (.10, .07)), ivory=(.80, .71, .54), long=.0075, room=(3600, 4112),
                        above=(6, 6.5, 7, 7.5, 6.5, 8.5, 8.5, 6.5, 7.5, 7, 6.5, 6), below=(6, 6.5, 6.5, 6, 5.5, 5.5, 5.5, 5.5, 6, 6.5, 6.5, 6)),
          "vnuchka": dict(line=[(-.0337, 1.8111), (-.025, 1.8126), (-.015, 1.8147), (-.0044, 1.8145), (.005, 1.8149), (.015, 1.8131), (.025, 1.8114)], front=-.03,
                          chin=((1.745, 1.765), (-.01, -.05), (.08, .05)), ivory=(.90, .86, .77), long=.0105, room=(3600, 4112),
                          above=(6, 7.5, 7, 9.5, 9.5, 7, 7.5, 6), below=(6, 6.5, 6, 6, 6, 6, 6.5, 6)),
          "ded": dict(line=[(-.0310, 1.8285), (-.0260, 1.8335), (-.0200, 1.8370), (-.0120, 1.8380), (0, 1.8378), (.0120, 1.8370), (.0200, 1.8335), (.0260, 1.8310), (.0310, 1.8255)], front=-.05,
                      chin=((1.55, 1.68), (-.06, -.10), (.17, .12)), ivory=(.74, .64, .44), long=.0080, room=(3600, 5400),  # his beard goes with the jaw
                      above=(6, 6.5, 7, 7, 8.5, 8.5, 7, 7, 6.5, 6), below=(6, 6.5, 6.5, 6, 5.5, 5.5, 6, 6.5, 6.5, 6)),
          "repka": dict(line=[(-.0610, 1.6670), (-.0500, 1.6750), (-.0367, 1.6803), (-.0167, 1.6822), (.0033, 1.6820), (.0167, 1.6808), (.0300, 1.6787), (.0433, 1.6742), (.0550, 1.6690)], front=-.22,
                        chin=((1.600, 1.630), (-.20, -.25), (.115, .085)), ivory=(.80, .72, .50), long=.0105, rise=.0035, size=1.6,
                        above=(6, 7, 7.5, 8, 10, 10, 8, 7.5, 7, 6), below=(6, 6.5, 7, 7, 6.5, 6.5, 7, 7, 6.5, 6))}
if WHO not in MOUTHS: sys.exit()
S = MOUTHS[WHO]; xs, zs = np.array(S["line"]).T; middle, half = (xs[0] + xs[-1]) / 2, (xs[-1] - xs[0]) / 2
BIG = S.get("size", 1); COLUMNS, SOFT, FULL = round(8 * BIG) * 2, .020 * BIG, .9  # cuts across the lips; how far from the line cheeks still give way; how much of the jaw a chin takes
def ss(a, b, t): t = np.clip((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def snap(q, eps): return np.where(abs(q) < eps, 0, q)
def oval(x): return np.maximum(1 - ((x - middle) / half) ** 2, 0) ** .75  # 1 in the middle of the mouth, 0 at its corners; any rounder and the skin tears next to them
def share(V, f):
    """Lips part in an oval: the lower one goes with the jaw, the upper one stays, a corner takes half."""
    (a, b), (c, e), (g, h) = S["chin"]; k = oval(V[:, 0]); give = ss(SOFT, -SOFT, f); give = np.where(f < 0, give + (1 - give) * k, give * (1 - k))
    return FULL * give * ss(a, b, V[:, 2]) * ss(c, e, V[:, 1]) * ss(g, h, abs(V[:, 0]))

d = dict(np.load(at("points.npz"))); V, T, C = d["V"], d["vi"].reshape(-1, 3), d["uv"].reshape(-1, 3, 2); names = [k for k in d if k not in ("V", "vi", "uv") and len(d[k]) == len(V)]; more = [d[k].astype(float) for k in names]
# points in the middle of a flat triangle would face the way it does, and every triangle would show: they face as the smooth skin did
me = bpy.data.meshes.new("m"); me.from_pydata([tuple(p) for p in V], [], [tuple(int(i) for i in t) for t in T]); facing = np.empty(len(V) * 3); me.vertices.foreach_get("normal", facing); names.append("facing"); more.append(facing.reshape(-1, 3))
# --- edges across the lips, then one between them and two on either side: the generator gave a mouth half a dozen triangles, and they cannot make an oval
def near(V): return (V[:, 1] < S["front"]) & (abs(V[:, 0] - middle) < half * 1.7) & (abs(V[:, 2] - np.interp(V[:, 0], xs, zs)) < .032 * BIG)
for x in middle - half * np.cos(np.linspace(0, np.pi, COLUMNS + 1)): V, T, C, *more = split(V, T, C, snap(V[:, 0] - x, .0004), near(V), *more)
f = snap(V[:, 2] - np.interp(V[:, 0], xs, zs), .0004); V, T, C, f, *more = split(V, T, C, f, near(V), f, *more); f = snap(f, 1e-7)
for level in (.005, -.005, .013, -.013): V, T, C, f, *more = split(V, T, C, snap(f - level * BIG, .0004), near(V), f, *more); f = snap(f, 1e-7)
def needles():
    """A triangle as thin as a needle turns over when its corners go with the jaw unevenly, and leaves a crack: its long side is laid across to the next triangle."""
    P = V[T]; side = np.linalg.norm(P[:, [1, 2, 0]] - P, axis=-1); long = side.max(1); thin = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1) / np.maximum(long, 1e-12) ** 2
    mine = np.flatnonzero(near(V)[T].all(1)); there = {(T[t][i], T[t][(i + 1) % 3]): (t, i) for t in mine for i in range(3)}; done = set()
    def height(q): e = V[q]; m = max(np.linalg.norm(e[i] - e[i - 1]) for i in range(3)); return np.linalg.norm(np.cross(e[1] - e[0], e[2] - e[0])) / m ** 2
    for t in mine[np.argsort(thin[mine])]:
        if thin[t] > .12: break
        i = side[t].argmax(); a, b, c = np.roll(T[t], -i); u, j = there.get((b, a), (t, 0))
        if u == t or t in done or u in done or f[a] == 0 == f[b]: continue
        A, B_, E = np.roll(C[t], -i, 0); b2, a2, D = np.roll(C[u], -j, 0); e = np.roll(T[u], -j)[2]
        if abs(A - a2).max() + abs(B_ - b2).max() > 1e-7 or min(height([a, e, c]), height([e, b, c])) <= min(thin[t], thin[u]): continue  # a seam of the picture stays
        T[t], C[t], T[u], C[u] = (a, e, c), (A, D, E), (e, b, c), (D, B_, E); done |= {t, u}
    return len(done) // 2
turned = [needles() for _ in range(5)]
# --- the lips part
rim = np.flatnonzero((f == 0) & near(V) & (abs(V[:, 0] - middle) < half + .0005)); rim = rim[np.argsort(V[rim, 0])]; sides = {tuple(sorted(q)) for q in T[:, [[0, 1], [1, 2], [2, 0]]].reshape(-1, 2).tolist()}
assert all(tuple(sorted(q)) in sides for q in zip(rim.tolist(), rim[1:].tolist())), "the line between the lips is torn"
# lips of half a dozen flat triangles have a beak in the middle and notches in profile: they are laid on a curve
bend = np.polyfit(V[rim, 0] - middle, V[rim, 1], 4); a = abs(V[:, 0] - middle) / half; curve = np.polyval(bend, np.clip(V[:, 0] - middle, -half, half)) - np.interp(V[:, 0], V[rim, 0], V[rim, 1])
V[:, 1] += curve * np.exp(-(f / .009 / BIG) ** 2) * ss(1.5, 1, a) * near(V)
twin = np.arange(len(V)); twin[rim[1:-1]] = len(V) + np.arange(len(rim) - 2); under = (f[T].sum(1) < 0) & np.isin(T, rim).any(1); assert not (under & (f[T] > 0).any(1)).any()
T[under] = twin[T[under]]; low = twin[rim]; V = np.concatenate([V, V[rim[1:-1]]]); f = np.concatenate([f, np.full(len(rim) - 2, -1e-9)]); more = [np.concatenate([q, q[rim[1:-1]]]) for q in more]
jaw = share(V, f); inside = np.zeros(len(V)); inside[rim] = inside[low] = .5; tris, uvs, points, moves, kinds, count = [], [], [], [], [], len(V)
# --- four pictures next to the face: teeth above, teeth below, the palate, the tongue. They lie one over the other in a free place, or side by side on a new strip on top
color, normal = load(at("color.jpg")), load(at("normal.jpg")); h, w = color.shape[:2]
if "room" in S: WIDE, TALL = 480, 96; (X0, Y0), STEP = S["room"], (0, TALL); q = d["uv"] * (w, h); assert not ((q[:, 0] > X0 - 8) & (q[:, 1] > Y0 - 8) & (q[:, 1] < Y0 + 4 * TALL + 8)).any(), "no room for a mouth"
else:
    WIDE, TALL = 960, 192; (X0, Y0), STEP = (8, h + 8), (WIDE, 0); H = h + TALL + 16; C = C * (1, h / H); h = H
    color, normal = (np.concatenate([q, np.full((TALL + 16, w, 3), rest, np.float32)]) for q, rest in ((color, np.median(d["col"], 0)), (normal, (.5, .5, 1))))
def spot(u, v, i): return np.stack([(X0 + i * STEP[0] + 4 + u * (WIDE - 8)) / w, (Y0 + i * STEP[1] + 4 + v * (TALL - 8)) / h], -1)
u, v = np.meshgrid((np.arange(WIDE) - 3.5) / (WIDE - 8), (np.arange(TALL) - 3.5) / (TALL - 8)); u, v = u.clip(0, 1), v.clip(0, 1); lip = np.median(d["col"][near(d["V"]) & (abs(d["V"][:, 2] - np.interp(d["V"][:, 0], xs, zs)) < .006) & (abs(d["V"][:, 0] - middle) < half * .6)], 0)
def mixed(v, stops): return np.stack([np.interp(v, [q[0] for q in stops], [q[1][k] for q in stops]) for k in range(3)], -1)
def teeth(sizes, down):
    """A row with dark gaps and rounded corners, darker to the back; the gum comes down between the necks."""
    e = np.cumsum([0, *sizes]); e = e / e[-1]; i = np.clip(np.searchsorted(e, u, "right") - 1, 0, len(sizes) - 1); t = (u - e[i]) / (e[i + 1] - e[i]) * 2 - 1; edge = v if down else 1 - v  # 0 where it bites
    body = np.array(S["ivory"]) * ((1 - .55 * abs(t) ** 5) * (1 - .35 * (abs(u - .5) * 2) ** 2) * (.86 + .14 * ss(0, .2, edge)))[..., None]; body = body * (1 - .30 * ss(.45, .8, edge)[..., None] * np.array([0, .35, .8])); gum = ss(.02, -.02, .80 - .13 * t * t - edge)[..., None]
    out = body * (1 - gum) + np.array([.42, .17, .16]) * gum; gap = np.maximum(ss(.93, 1, abs(t)), ss(.85, 1.05, np.hypot(ss(.55, 1, abs(t)), ss(.16, 0, edge))))[..., None] * (1 - gum); return out * (1 - gap) + np.array([.10, .05, .04]) * gap
dark = (.045, .012, .012); wet = (.20, .065, .06); tongue = mixed(v, [(0, dark), (.35, (.24, .09, .08)), (.62, (.40, .17, .16)), (.78, wet), (1, lip * .8)]); floor = mixed(v, [(0, dark), (.5, (.12, .035, .035)), (.8, wet), (1, lip * .8)]); k = ss(.9, .55, abs(u - .5) * 2)[..., None]
for i, px in enumerate((teeth(S["above"], True), teeth(S["below"], False), floor, tongue * k + floor * (1 - k))):
    here = np.s_[Y0 + i * STEP[1]:Y0 + i * STEP[1] + TALL, X0 + i * STEP[0]:X0 + i * STEP[0] + WIDE]; color[here] = px; normal[here] = (.5, .5, 1)
store(color, at("color.jpg")); store(normal, at("normal.jpg"))
def sheet(ids, UV, flip):
    """Triangles between rows of points that lie one behind the other."""
    a, b, c, e = ((ids[i:len(ids) - 1 + i, j:ids.shape[1] - 1 + j].ravel(), UV[i:len(ids) - 1 + i, j:ids.shape[1] - 1 + j].reshape(-1, 2)) for i, j in ((0, 0), (0, 1), (1, 1), (1, 0)))
    for t in ((a, b, c), (a, c, e)): t = t[::-1] if flip else t; tris.append(np.stack([q[0] for q in t], 1)); uvs.append(np.stack([q[1] for q in t], 1))
def add(P, move, kind):
    global count
    P = P.reshape(-1, 3); points.append(P); moves.append(np.broadcast_to(move, len(P))); kinds.append(np.full(len(P), kind)); count += len(P); return np.arange(count - len(P), count)
# --- the throat: from either lip inwards, over the palate and over the tongue, to a wall at the back
P = V[rim]; x = P[:, 0]; k = oval(x); k[[0, -1]] = 0; m = len(rim); y0, z0 = np.interp(middle, x, P[:, 1]), np.interp(middle, x, P[:, 2]); along = np.linspace(0, 1, m); hump = ss(.3, .9, k)
def ring(deep, up, narrow, flat): return np.stack([middle + (x - middle) * narrow, P[:, 1] * (1 - flat) + y0 * flat + deep * BIG, P[:, 2] * (1 - flat) + z0 * flat + up * k * BIG], 1)
back = []
for s, own, rings in ((1, rim, ((.004, .0005, 1, 0), (.012, .010, .96, 0), (.028, .012, .8, .4), (.050, .003, .5, .8))), (-1, low, ((.004, -.0005, 1, 0), (.012, -.013, .96, 0), (.028, -.008 + .006 * hump, .8, .4), (.050, -.004, .5, .8)))):
    move = FULL * (.5 * (1 - k) if s > 0 else 1 - .5 * (1 - k)); ids = np.stack([own, *(add(ring(*q), move, 1) for q in rings)]); sheet(ids, np.stack([spot(along, np.full(m, q), 2 if s > 0 else 3) for q in (1, .82, .62, .38, 0)]), s > 0); back.append(ids[-1])
sheet(np.stack(back), np.stack([spot(along, np.zeros(m), 2)] * 2), True)
# --- the teeth stand on an arch behind the lips; the upper row hangs a little over the lower one
t = np.linspace(-1, 1, 25); bow = (P[[0, -1], 1].mean() - y0) * .75 ** 2 * t * t; arch = middle + half * .75 * t
for s, move, deep, rows in ((1, 0, .0075, ((.0015, .006), (0, -.001), (.0002, -S["long"]), (.004, .0005 - S["long"]))), (-1, FULL, .0105, ((.0015, -.015), (0, -.009), (.0002, S.get("rise", -.0035)), (.004, S.get("rise", -.0035) - .0005)))):
    ids = np.stack([add(np.stack([arch, y0 + (deep + q) * BIG + bow, np.full(len(t), z0 + up * BIG)], 1), move, 2) for q, up in rows]); sheet(ids, np.stack([spot((t + 1) / 2, np.full(len(t), q if s > 0 else 1 - q), 0 if s > 0 else 1) for q in (1, .5, .03, 0)]), s > 0)
print("SCULPT", WHO, "mouth", len(rim) - 1, "edges of a lip,", sum(map(len, tris)), "triangles inside, needles turned", sum(turned))
new = count - len(V); at_lip = rim[m // 2]; more = {k: np.concatenate([q, np.repeat(q[at_lip:at_lip + 1], new, 0)]) for k, q in zip(names, more)}; more["piece"] = np.round(more["piece"]).astype(int); more["facing"][~np.concatenate([near(V), np.zeros(new, bool)])] = 0
np.savez(at("points.npz"), V=np.concatenate([V, *points]), vi=np.concatenate([T, *tris]).ravel(), uv=np.concatenate([C, *uvs]).reshape(-1, 2), jaw=np.concatenate([jaw, *moves]), inside=np.concatenate([inside, *kinds]), **more)
