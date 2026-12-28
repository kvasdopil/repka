"""Teeth that did not survive the simplified mesh: what is left of them goes back into the throat, and two new rows stand in front of it."""
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from raster import load, pixels, store
# the opening of the mouth, seen from the front: its corners and points between them, the edge of the upper lip and of the lower one;
# the rows are bent like the lips, `front` is how far out they stand in the middle; `patch` is a free corner of the picture, in shares of it, for enamel and gums
MOUTHS = {"kolobok": dict(xs=(-.110, -.076, -.046, -.008, .031, .069, .107, .135, .150), over=(.574, .582, .5935, .597, .5958, .5935, .591, .580, .573), under=(.572, .569, .568, .568, .568, .568, .568, .569, .571),
                          middle=.020, front=-.401, bend=5.4, back=-.30, patch=(.4395, .879, .118))}
# half of a row from the middle outwards: half the width of a tooth, how far it reaches past the edge of the lip, how pointed it is
UPPER = ((.0160, .021, .1), (.0130, .015, .2), (.0135, .030, .7), (.0115, .015, .3), (.0090, .008, .3))
LOWER = ((.0110, .017, .1), (.0115, .018, .2), (.0135, .028, .7), (.0120, .017, .3), (.0090, .009, .3))
ROUND, LEVELS = 10, (0, .4, .72, .9, 1)


def edges(who, x):
    """How high the upper and the lower lip end over `x`."""
    M = MOUTHS[who]; return np.interp(x, M["xs"], M["over"]), np.interp(x, M["xs"], M["under"])


def inside(who, V, T):
    """What lies in the opening, or behind the lips."""
    M = MOUTHS[who]; x, y, z = V.T; over, under = edges(who, x); near = (x > M["xs"][0]) & (x < M["xs"][-1]) & (z > .53) & (z < .635) & (y < M["back"] + .02); m = near & (z < over - .001) & (z > under + .001)
    t = BVHTree.FromPolygons([Vector(p) for p in V], [tuple(int(i) for i in f) for f in T])
    for i in np.flatnonzero(near & ~m): m[i] = t.ray_cast(Vector(V[i]) + Vector((0, -.004, 0)), Vector((0, -1, 0)), .1)[3] is not None
    return m


def tooth(c, out, root, tip, wide, sharp, turn):
    """A rounded peg from `root` to `tip`; `out` is where its front looks. Returns points, triangles and how far down each point is."""
    side = np.array([-out[1], out[0], 0]); a = np.arange(ROUND) / ROUND * 2 * np.pi + np.pi / ROUND; P, k = [], []
    for u in LEVELS:
        w = wide * (1.12 - .08 * (1 - u)) * (1 - sharp * u ** 1.6) * (1 - .45 * max(0, u - .72) ** 2 / .0784); d = .0125 * (1 - .45 * u); square = np.maximum(abs(np.cos(a)), abs(np.sin(a))) ** -.55
        for q, s in zip(a, square): P.append(c + side * (np.cos(q) * s * w + turn * u) + out * np.sin(q) * s * d + np.array([0, 0, root + (tip - root) * u])); k.append(u)
    P.append(c + side * turn + np.array([0, 0, tip + (tip - root) * .04])); k.append(1.); T = []
    for r in range(len(LEVELS) - 1):
        for i in range(ROUND): j = (i + 1) % ROUND; q = r * ROUND; T += [(q + i, q + j, q + ROUND + j), (q + i, q + ROUND + j, q + ROUND + i)]
    q = (len(LEVELS) - 1) * ROUND; T += [(q + i, q + (i + 1) % ROUND, q + ROUND) for i in range(ROUND)]; T = np.array(T); return np.array(P), T if tip > root else T[:, ::-1], np.array(k)


def teeth(who, V, T, C, W, piece, color, normal):
    """`T` are triangles, `C` their corners on the picture. The files of the picture get the enamel painted in."""
    M = MOUTHS[who]; wet = inside(who, V, T); V = V.copy(); V[wet, 1] = np.maximum(V[wet, 1], M["back"]); rng = np.random.default_rng(7)
    px = load(color); h, w = px.shape[:2]; bump = load(normal); k = wet[T].astype(float); left, low, size = M["patch"]
    for t, c in zip(k, C):  # the throat is dark, and the lips turn dark on the way in
        if t.any() and (p := pixels(c, w, h, .05, 2)) is not None:
            d = np.clip((t[0] * (1 - p[2] - p[3]) + t[1] * p[2] + t[2] * p[3]) * 1.6, 0, 1); px[p[0], p[1]] = px[p[0], p[1]] * (1 - d) + np.array([.085, .022, .018]) * d; q = c * (bump.shape[1], bump.shape[0])
            if t.all() and (p := pixels(c, bump.shape[1], bump.shape[0], .05, 1)) is not None: bump[p[0], p[1]] = (.5, .5, 1)
    # enamel: brown at the gums, bone at the tip, with thin upright cracks
    x0, y0, s = int(left * w), int(low * h), int(size * w); down = np.linspace(0, 1, s)[:, None, None]; across = np.repeat(rng.normal(0, 1, s // 6 + 1), 6)[:s][None, :, None]
    bone = np.array([.46, .24, .13]) * (1 - np.clip(down * 2.6, 0, 1)) + np.array([.96, .82, .61]) * np.clip(down * 2.6, 0, 1); px[y0:y0 + s, x0:x0 + s] = np.clip(bone * (1 + .014 * across), 0, 1)
    q = bump.shape[0] / h; bump[int(y0 * q):int((y0 + s) * q), int(x0 * q):int((x0 + s) * q)] = (.5, .5, 1); store(px, color); store(bump, normal)
    for row, up in ((UPPER, 1), (LOWER, -1)):
        for hand in (1, -1):
            at = 0
            for wide, past, sharp in row:
                x = M["middle"] + hand * (at + wide); at += 2 * wide + .0006; off = x - M["middle"]; over, under = edges(who, x); lip = over if up > 0 else under
                out = np.array([-2 * M["bend"] * off, -1, 0]); out = out / np.linalg.norm(out) * [-1, 1, 1]; c = np.array([x, M["front"] + M["bend"] * off * off + (0 if up > 0 else .017), 0]); slip = rng.uniform(-1, 1, 3)
                P, t, u = tooth(c, out, lip + up * .034, lip - up * (past + .003 * slip[0]), wide * (1 + .04 * slip[1]), sharp, .0018 * slip[2])
                spot = np.stack([left + size * (.15 + .7 * ((P[:, 0] - x) / wide * .5 + .5).clip(0, 1)), low + size * (.08 + .84 * u)], 1); T = np.concatenate([T, t + len(V)]); C = np.concatenate([C, spot[t]])
                V = np.concatenate([V, P]); W = np.concatenate([W, np.zeros((len(P), W.shape[1]))]); piece = np.concatenate([piece, np.full(len(P), piece.max() + 1)]); wet = np.concatenate([wet, np.zeros(len(P), bool)])
    return V, T, C, W, piece, wet
