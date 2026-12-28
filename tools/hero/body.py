"""What every generated body goes through: measuring by height and colour, from the generator's stance into ours, shade, and out to a file."""
import bpy, json, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from place import MODEL, WHO, at
from skeleton import BID, BONES, FINGERS, PARENT, game

d = np.load(at("points.npz"))
V, W0, vi, uv, col, piece = (d[k] for k in ("V", "W", "vi", "uv", "col", "piece"))
surface = d["surface"] if "surface" in d else None
n = len(V); x, y, z = V.T; ax = abs(x)
cap = d["cap"] if "cap" in d else np.zeros(n)  # the skin that armpit.py put on its cut: 1 the arm, -1 the trunk, -2 the inside of a pelt
below = d["below"] if "below" in d else None  # how far under the end of that cut
bite, inside = (d[k] if k in d else np.zeros(n) for k in ("jaw", "inside"))  # from mouth.py: how much of the jaw a point takes; .5 the edge of a lip, 1 the throat, 2 the teeth
facing = d["facing"] if "facing" in d else np.zeros((n, 3))  # and the way the skin round the lips faced before they were cut
F = vi.reshape(-1, 3); E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0)
theirs = {k: np.array(v) for k, v in json.load(open(at("joints.json"))).items()}
limb = [i for i, k in enumerate(BONES) if k[-1] in "LR" and not k.startswith("clav")]
legs = [i for i in limb if BONES[i].startswith(("thigh", "shin", "foot"))]; arms = [i for i in limb if i not in legs]
hand = [i for i, k in enumerate(BONES) if k[:-2] in FINGERS or k[:-1] == "hand"]


def ss(a, b, t): t = np.clip((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def unit(v): return v / np.linalg.norm(v, axis=-1, keepdims=True)
def one(**w): return np.array([w.get(k, 0.) for k in BONES])
def tree(P): return BVHTree.FromPolygons([Vector(p) for p in P], [tuple(int(i) for i in f) for f in F])


def smooth(a, times, keep=.4):
    deg = np.bincount(E.ravel(), minlength=n).astype(float); a = a.astype(float); flat = a.ndim == 1
    if flat: a = a[:, None]
    for _ in range(times):
        s = np.zeros_like(a); np.add.at(s, E[:, 0], a[E[:, 1]]); np.add.at(s, E[:, 1], a[E[:, 0]]); a = a * keep + (1 - keep) * s / deg[:, None]
    return a[:, 0] if flat else a


def limbs(armpit, seed, line, less=0., groin=None):
    """Arms and legs by the generator's weights; `groin` is where the legs end, from none of them to all. Where the armpit was cut, the cut says how high it is. Returns them, what hangs below the armpit together with a hand, and what is left for the trunk."""
    W = np.zeros_like(W0); w = W0 / W0.sum(1, keepdims=True); W[:, limb] = w[:, limb]
    # below the armpit an arm is whatever hangs together with the hand; the clothes next to it are not
    low = z < armpit if below is None else below > 1e-4; near = seed.copy()
    while True:
        a, b = E.T; m = low[a] & low[b] & (near[a] != near[b])
        if not m.any(): break
        near[a[m]] = near[b[m]] = True
    W[np.ix_(near, legs)] = 0
    if groin: W[:, legs] *= ss(*groin, z)[:, None]
    W[near] /= np.maximum(W[near][:, arms].sum(1, keepdims=True), 1e-6)
    # above it the arm begins outside a line from the armpit to the top of the shoulder: ribs stay with the trunk
    side = ss(-.085, .055, ax - line); own = low if below is None else ss(0, .08, below)  # a cut opens slowly, or its end is a sharp fold
    W[:, arms] *= np.where(low, near * own + side * (1 - own), side)[:, None]; W[:, arms] *= (1 - np.broadcast_to(less, n))[:, None]
    return W, near, 1 - W.sum(1)


def trunk(W, rest, near, waist, ribs, head, clav, neck):
    """The trunk goes by height: `waist` and `ribs` are where the spine and the chest take over."""
    t = np.zeros_like(W); top = ss(*ribs, z); t[:, BID["hips"]] = 1 - ss(*waist, z); t[:, BID["spine"]] = ss(*waist, z) * (1 - top)
    t[:, BID["head"]] = top * head; k = top * (1 - head); t[:, BID["neck"]] = k * neck; k = k - t[:, BID["neck"]]
    t[:, BID["clavL"]] = k * clav * (x > 0); t[:, BID["clavR"]] = k * clav * (x < 0); t[:, BID["chest"]] = k * (1 - clav); W = W + t * rest[:, None]
    fist = W[:, hand].sum(1) > .5; soft = np.where(near[:, None], W, smooth(np.where(near[:, None], 0, W), 6)); soft /= soft.sum(1, keepdims=True)
    m = near & ~fist; soft[m] = smooth(W, 4)[m]; return np.where(fist[:, None], smooth(W, 1, .6), soft)


def jaw(W, k): W[inside > 0] = one(head=1); W[:, BID["jaw"]] += W[:, BID["head"]] * k; W[:, BID["head"]] *= 1 - k


def frame(a, b): a = unit(np.asarray(a, float)); b = np.asarray(b, float); b = unit(b - a * (a @ b)); return np.stack([a, b, np.cross(a, b)], 1)


def turn(a, t): a = unit(a); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K


class Stance:
    """The rest stance of the game. `joints` are the generated ones, `rest` is where the left half and the middle stand here."""

    def __init__(self, joints, tips, rest, scale, arm, palm, nod):
        J = self.J = {k: game(v) for k, v in joints.items()}; REST = dict(rest); Z = np.array([0, 0, 1.]); mirror = np.array([-1, 1, 1.])
        l1 = np.linalg.norm(J["foreL"] - J["armL"]) * scale * arm; l2 = np.linalg.norm(J["handL"] - J["foreL"]) * scale * arm
        REST["foreL"] = np.array(REST["armL"]) + unit(np.array([.74, -.66, -.10])) * l1; REST["handL"] = REST["foreL"] + unit(np.array([.73, -.66, .20])) * l2
        REST = self.rest = {k: np.asarray(v, float) for k, v in REST.items()}
        for k in list(REST):
            if k.endswith("L"): REST[k[:-1] + "R"] = REST[k] * mirror
        A = self.A = {k: np.eye(3) * scale for k in ("hips", "spine", "chest", "neck", "clavL", "clavR")}
        A["head"] = A["jaw"] = turn(np.array([1., 0, 0]), np.radians(nod)) * scale; REST["jaw"] = REST["head"] + A["head"] @ (J["jaw"] - J["head"]); self.twist = {}
        def along(k, q):  # turns a bone into its new direction and stretches it only lengthwise
            a, b = J[q] - J[k], REST[q] - REST[k]; R = frame(b, Z) @ frame(a, Z).T; u = unit(a); return R, b, R @ (np.eye(3) * scale + (np.linalg.norm(b) / np.linalg.norm(a) - scale) * np.outer(u, u))
        for s in "LR":
            for k, q in (("arm", "fore"), ("thigh", "shin"), ("shin", "foot")): A[k + s] = along(k + s, q + s)[2]
            A["foot" + s] = np.eye(3) * scale; R, b, A["fore" + s] = along("fore" + s, "hand" + s)
            knuckles = sum(J[f + "0" + s] for f in FINGERS[1:]) / 4; across = J["index0" + s] - J["pinky0" + s]
            H = frame(b, Z) @ frame(knuckles - J["hand" + s], across).T; A["hand" + s] = H * scale * palm
            # the forearm shares the turn of the wrist along its length
            v = H @ R.T @ Z; u = unit(b); self.twist[s] = u, np.arctan2(u @ np.cross(Z - u * (u @ Z), v), (Z - u * (u @ Z)) @ v)
            for f in FINGERS:
                for i in range(3): k = f"{f}{i}{s}"; REST[k] = REST["hand" + s] + A["hand" + s] @ (J[k] - J["hand" + s]); A[k] = A["hand" + s]
        self.tips = {k: REST["hand" + k[-1]] + A["hand" + k[-1]] @ (game(v) - J["hand" + k[-1]]) for k, v in tips.items()}

    def spot(self, p, k="head"): return (self.rest[k] + self.A[k] @ (game(np.array(p)) - self.J[k])).tolist()

    def pose(self, W):
        G = game(V); P = np.zeros((n, 3))
        for k, i in BID.items():
            q = (G - self.J[k]) @ self.A[k].T
            if k[:4] == "fore":
                u, by = self.twist[k[-1]]; a = self.J["hand" + k[-1]] - self.J[k]; t = by * np.clip((G - self.J[k]) @ a / (a @ a), 0, 1)
                q = q * np.cos(t)[:, None] + np.cross(u, q) * np.sin(t)[:, None] + u * (q @ u)[:, None] * (1 - np.cos(t))[:, None]
            P += W[:, i:i + 1] * (q + self.rest[k])
        P[:, 1] -= P[:, 1].min(); return P


def normals(P):
    me = bpy.data.meshes.new("m"); me.from_pydata([tuple(p) for p in P], [], [tuple(int(i) for i in f) for f in F]); me.update()
    N = np.empty(n * 3); me.vertices.foreach_get("normal", N); N = N.reshape(-1, 3)
    # shards of fur are two-sided and thin: where the two sides cancel out, the neighbours decide
    for _ in range(6):
        bad = ~(np.linalg.norm(N, axis=1) > .5)
        if not bad.any(): break
        N[bad] = 0; q = smooth(N, 1, 0); N[bad] = q[bad] / np.maximum(np.linalg.norm(q[bad], axis=1, keepdims=True), 1e-9)
    N[~(np.linalg.norm(N, axis=1) > .5)] = (0, 1, 0); return N


def shade(P, N):
    """How much of the sky every point sees."""
    t = tree(P); D = unit(np.random.default_rng(1).normal(size=(56, 3))); ao = np.zeros(n)
    for i in range(n):
        o = Vector(P[i] + N[i] * .004); hit = total = 0
        for q in D:
            k = float(q @ N[i])
            if k < .05: continue
            total += k; h = t.ray_cast(o, Vector(q), .45)
            if h[3] is not None: hit += k * (1 - h[3] / .45)
        ao[i] = 1 - hit / max(total, 1e-6)
    return smooth(ao, 1, .6)


def eyes(stance, middle, apart, height, deep, r, tilt, turn=0):
    """An eye sits `deep` behind the skin of its socket, so that the lids cut it. `turn` lets it look aside, on a face as narrow as a wedge."""
    t = tree(V)
    def socket(a): return a, t.ray_cast(Vector((a, -1, height)), Vector((0, 1, 0)))[0].y + deep, height
    return [dict(c=stance.spot(socket(middle + s * apart)), r=r, tilt=s * tilt, **({"turn": s * turn} if turn else {})) for s in (1, -1)]


class Part: pass


def save(P, W, stance, aux, tuck, part, names, meta, dark=1.):
    """`aux`: flesh that swells, roughness, skin. `tuck`: what goes down the throat on demand, or is so thin that the sun shines through. `dark`: how much of the shade stays."""
    from sdf import write
    N = normals(P); m = np.linalg.norm(facing, axis=1) > .5
    if m.any(): N[m] = unit(game(facing[m]) @ stance.A["head"].T)  # a beast has no such stance, and no lips that were cut
    ao = 1 - (1 - shade(P, N)) * dark; aux = np.where(inside[:, None] > 0, (0, 1, 0), aux); ao[inside > 1] = .6; key = np.round(uv * 65535).astype(np.int64)
    # one point per corner of the picture
    _, first, back = np.unique(np.stack([vi, key[:, 0], key[:, 1]], 1), axis=0, return_index=True, return_inverse=True); own = vi[first]; idx = back.ravel().reshape(-1, 3); most = np.array([np.bincount(part[f], minlength=3).argmax() for f in F])
    def cut(sel):
        used, new = np.unique(idx[sel], return_inverse=True); s = Part(); o = own[used]
        s.P, s.N, s.col, s.ao, s.aux, s.vm, s.uv, s.I = P[o], N[o], col[o].clip(0, 1), ao[o], aux[o], tuck[o], uv[first[used]], new.reshape(-1, 3)
        s.ix = np.argsort(-W[o], 1)[:, :4]; wt = np.take_along_axis(W[o], s.ix, 1); s.wt = wt / wt.sum(1, keepdims=True); return s
    write(MODEL, WHO, [(k, cut(most == i)) for i, k in enumerate(names) if (most == i).any()], [dict(n=k, p=stance.rest[k].tolist(), par=PARENT.get(k)) for k in BONES],
          dict(heads=1.0, hand=1.2, tips={k: v.tolist() for k, v in stance.tips.items()}, **meta))
