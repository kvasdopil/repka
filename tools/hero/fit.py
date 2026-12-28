# 7. Shapes the face and the beard, stands the body into the rest pose of the game and writes it out.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import bpy, json, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from joints import *
from place import MODEL, at
from face_form import carve, EYE_X, EYE_Z, MID
from beard_form import inside, lengthen
S, ARM, HAND, NOD, EYE_IN = .93, 1.12, 1.16, 11, -.0015
d = np.load(at("weights.npz")); c = np.load(at("points.npz")); W0, E, T = d["W"], d["E"], d["T"]; V, col, uv, vi = c["V"], c["c"], c["uv"], c["vi"]
n = len(V); x, y, z = V.T; ax = abs(x)
def ss(a, b, t): t = np.clip((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def unit(v): return v / np.linalg.norm(v, axis=-1, keepdims=True)
def smooth(a, k, keep=.4):
    deg = np.bincount(E.ravel(), minlength=n).astype(float)
    a = a.astype(float); one = a.ndim == 1
    if one: a = a[:, None]
    for _ in range(k):
        s = np.zeros_like(a); np.add.at(s, E[:, 0], a[E[:, 1]]); np.add.at(s, E[:, 1], a[E[:, 0]]); a = a * keep + (1 - keep) * s / deg[:, None]
    return a[:, 0] if one else a
# --- what is what
r, g, b = col.T; lum = col.mean(1); warm = r - b
bracer = (z > .955) & (z < 1.215) & (ax > .34)
arm = W0[:, [BID[k] for k in BONES if k[:-1] in ("arm", "fore", "hand") or k[:-2] in FINGERS["L"]]].sum(1)
zone = (z > 1.235) & (z < 1.75) | (ax > .34) & (z < .955) & (arm > .5) | (ax > .36) & (z > 1.215)
pelt = smooth(((z > 1.36) & (r < .42) & (warm < .22) & ~((abs(x) < .16) & (y < -.05) & (z > 1.6))).astype(float), 3)
face = ss(1.80, 1.82, z) * ss(-.09, -.11, y) * ss(.085, .06, ax) * (warm > .16)
skin = smooth((zone & (r > .42) & (warm > .17)).astype(float) * (1 - ss(.4, .6, pelt)), 2)
skin = np.maximum(skin, face)
hair = smooth(((z > 1.55) & (warm < .17) & (r > .34) & ((ax < .17) | (z > 1.75)) & (y < .12)).astype(float), 2)
grown = inside(x, y, z, .012); hair = np.maximum(hair, grown); skin = skin * (1 - grown); pelt = pelt * (1 - grown)
# --- weights: arms, fingers and legs by heat, the trunk by height
W = np.zeros_like(W0); limb = [i for i, k in enumerate(BONES) if k[-1] in "LR" and not k.startswith("clav")]
w = W0 / W0.sum(1, keepdims=True); W[:, limb] = w[:, limb]
# below the armpit an arm is whatever hangs together with the hand; the trousers next to it are not
low = z < 1.20; near = np.zeros(n, bool); near[(ax > .5) & (abs(z - .9) < .03)] = True
while True:
    a, b_ = E.T; m = low[a] & low[b_] & (near[a] != near[b_])
    if not m.any(): break
    near[a[m]] = near[b_[m]] = True
isarm = near | ~low
arms = [i for i in limb if not BONES[i].startswith(("thigh", "shin", "foot"))]
W[:, arms] *= isarm[:, None]; legs = [i for i in limb if i not in arms]; W[near[:, None] & np.isin(np.arange(W.shape[1]), legs)[None]] = 0
W[near] /= np.maximum(W[near][:, arms].sum(1, keepdims=True), 1e-6)
W[:, arms] *= (1 - .45 * ss(.3, .7, pelt))[:, None]
rest = 1 - W.sum(1)
lvl = {"hips": 1 - ss(.92, 1.08, z)}; lvl["spine"] = ss(.92, 1.08, z) * (1 - ss(1.12, 1.30, z)); top = ss(1.12, 1.30, z)
heat_head = w[:, BID["head"]] + w[:, BID["neck"]] * .5
beard = ss(-.06, -.10, y) * ss(.17, .12, ax) * ss(1.50, 1.56, z) * (hair > .3); beard = np.maximum(beard, grown)
head = np.maximum(heat_head, beard * (.35 + .65 * ss(1.56, 1.74, z)))
head = np.maximum(head, ss(1.78, 1.84, z)); head *= ss(.20, .12, y + (1.9 - z) * .3); head *= ss(.24, .15, ax) * (1 - ss(.35, .65, pelt) * ss(1.86, 1.80, z))
clav = ss(.10, .30, ax) * ss(1.30, 1.50, z) * .8
trunk = np.zeros_like(W); trunk[:, BID["hips"]] = lvl["hips"]; trunk[:, BID["spine"]] = lvl["spine"]
trunk[:, BID["head"]] = top * head; t = top * (1 - head)
trunk[:, BID["neck"]] = t * ss(1.64, 1.74, z) * ss(.22, .1, ax) * .6; t = t - trunk[:, BID["neck"]]
trunk[:, BID["clavL"]] = t * clav * (x > 0); trunk[:, BID["clavR"]] = t * clav * (x < 0); trunk[:, BID["chest"]] = t * (1 - clav)
W += trunk * rest[:, None]
fing = [i for i, k in enumerate(BONES) if k[:-2] in FINGERS["L"] or k[:-1] == "hand"]
isf = W[:, fing].sum(1) > .5
Ws = np.where(near[:, None], W, smooth(np.where(near[:, None], 0, W), 6)); Ws /= Ws.sum(1, keepdims=True); m = near & ~isf; Ws[m] = smooth(W, 4)[m]; Ws[near][:, legs] = 0; W = np.where(isf[:, None], smooth(W, 1, .6), Ws)
# the mouth is under the moustache: the beard drops when he roars
jaw = beard * ss(1.845, 1.80, z) * ss(1.55, 1.68, z) * .8; W[:, BID["jaw"]] += W[:, BID["head"]] * jaw; W[:, BID["head"]] *= 1 - jaw
# --- the rest stance of the game
V1 = carve(V, d["N"]); soft = (inside(x, y, z, .05) * ss(1.70, 1.62, z))[:, None]
V1 = lengthen(V1 + (smooth(V1, 10) - V1) * soft); V1 = V1 + (smooth(V1, 4) - V1) * soft; G = game(V1); J = {k: game(v) for k, v in SRC.items()}; Z = np.array([0, 0, 1.])
def frame(a, b):
    a = unit(np.asarray(a, float)); b = np.asarray(b, float); b = unit(b - a * (a @ b)); return np.stack([a, b, np.cross(a, b)], 1)
def turn(a, t):
    a = unit(a); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
REST = {"hips": (0, .78, 0), "spine": (0, .93, -.03), "chest": (0, 1.135, -.055), "neck": (0, 1.545, -.05), "head": (0, 1.690, .034), "jaw": (0, 1.718, .062),
        "clavL": (.056, 1.46, -.05), "armL": (.365, 1.395, -.085), "thighL": (.142, .745, -.025), "shinL": (.247, .428, .006), "footL": (.284, .121, -.03)}
l1 = np.linalg.norm(J["foreL"] - J["armL"]) * S * ARM; l2 = np.linalg.norm(J["handL"] - J["foreL"]) * S * ARM
up, lo = unit(np.array([.74, -.66, -.10])), unit(np.array([.73, -.66, .20]))
REST["foreL"] = np.array(REST["armL"]) + up * l1; REST["handL"] = REST["foreL"] + lo * l2
REST = {k: np.asarray(v, float) for k, v in REST.items()}
M = np.array([-1, 1, 1.])
for k in list(REST):
    if k.endswith("L"): REST[k[:-1] + "R"] = REST[k] * M
A = {}  # bone -> (matrix, moves this point, to that point)
for k in ("hips", "spine", "chest", "neck", "head", "jaw", "clavL", "clavR"): A[k] = np.eye(3) * S
nod = turn(np.array([1., 0, 0]), np.radians(NOD)); A["head"] = A["jaw"] = nod * S; REST["jaw"] = np.asarray(REST["head"]) + A["head"] @ (J["jaw"] - J["head"])
twist = {}
for s in "LR":
    f = M if s == "R" else 1
    for k, q in (("arm", "fore"), ("thigh", "shin"), ("shin", "foot")):
        a, bb = J[q + s] - J[k + s], REST[q + s] - REST[k + s]; Rm = frame(bb, Z) @ frame(a, Z).T; ln = np.linalg.norm(bb) / np.linalg.norm(a); u = unit(a)
        A[k + s] = Rm @ (np.eye(3) * S + (ln - S) * np.outer(u, u))
    A["foot" + s] = np.eye(3) * S
    a, bb = J["hand" + s] - J["fore" + s], REST["hand" + s] - REST["fore" + s]; u = unit(a); ln = np.linalg.norm(bb) / np.linalg.norm(a)
    Rm = frame(bb, Z) @ frame(a, Z).T; A["fore" + s] = Rm @ (np.eye(3) * S + (ln - S) * np.outer(u, u))
    kn = sum(J[q + "0" + s] for q in ("index", "middle", "ring", "pinky")) / 4; line = J["index0" + s] - J["pinky0" + s]
    Hm = frame(bb, Z) @ frame(kn - J["hand" + s], line).T; A["hand" + s] = Hm * S * HAND
    v = Hm @ Rm.T; u2 = unit(bb); tw = np.arctan2(u2 @ np.cross(Rm.T @ Z, Rm.T @ v @ Z) if 0 else u2 @ np.cross(Z - u2 * (u2 @ Z), v @ Z), (Z - u2 * (u2 @ Z)) @ (v @ Z)); twist[s] = (u2, tw)
    for q in FINGERS[s]:
        for i in range(3): k = f"{q}{i}{s}"; REST[k] = REST["hand" + s] + A["hand" + s] @ (J[k] - J["hand" + s]); A[k] = A["hand" + s]
tips = {k: (REST["hand" + k[-1]] + A["hand" + k[-1]] @ (game(v) - J["hand" + k[-1]])) for k, v in TIP.items()}
P = np.zeros((n, 3))
for k, i in BID.items():
    q = (G - J[k]) @ A[k].T
    if k[:4] == "fore":
        s = k[-1]; u2, tw = twist[s]; a = J["hand" + s] - J[k]; t = np.clip((G - J[k]) @ a / (a @ a), 0, 1); K = turn
        ang = tw * t; q = q * np.cos(ang)[:, None] + np.cross(u2, q) * np.sin(ang)[:, None] + u2 * (q @ u2)[:, None] * (1 - np.cos(ang))[:, None]
    P += W[:, i:i + 1] * (q + REST[k])
P[:, 1] -= P[:, 1].min()
# the bear's head on the right shoulder stood in front of his face: it hangs its nose lower and further out
droop = ss(.04, .24, P[:, 2]) * ss(1.40, 1.50, P[:, 1]) * ss(-.03, -.09, P[:, 0]) * ss(.25, .5, smooth(pelt, 4)); P += droop[:, None] * np.array([-.045, -.115, -.02])
# and its scruff lay as high as his ears
low = ss(1.60, 1.70, P[:, 1]) * ss(.25, .5, smooth(pelt, 4)) * ss(.06, .12, abs(P[:, 0])) * (1 - W[:, BID['head']]); P[:, 1] -= low * .035
# --- normals and shade in that stance
me = bpy.data.meshes.new("m"); F = vi[T]; me.from_pydata([tuple(p) for p in P], [], [tuple(int(i) for i in f) for f in F]); me.update()
N = np.empty(n * 3); me.vertices.foreach_get("normal", N); N = N.reshape(-1, 3)
fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); fn *= fn[:, 2:] > 0; Nf = np.zeros_like(P)
for i in range(3): np.add.at(Nf, F[:, i], fn)
g = (inside(x, y, z, .016) > .5) & (z < 1.70) & (np.linalg.norm(Nf, axis=1) > 1e-9); N[g] = unit(Nf[g])
bvh = BVHTree.FromPolygons([Vector(p) for p in P], [tuple(int(i) for i in f) for f in F]); rng = np.random.default_rng(1); D = unit(rng.normal(size=(56, 3))); ao = np.zeros(n)
for i in range(n):
    o = Vector(P[i] + N[i] * .004); hit = tot = 0
    for q in D:
        k = float(q @ N[i])
        if k < .05: continue
        tot += k; h = bvh.ray_cast(o, Vector(q), .45)
        if h[3] is not None: hit += k * (1 - h[3] / .45)
    ao[i] = 1 - hit / tot
ao = smooth(ao, 1, .6); q = inside(x, y, z, .03) * ss(1.70, 1.64, z); ao = ao * (1 - q) + np.maximum(ao, .86) * q
# --- one vertex per corner of the picture
key = np.round(uv * 65535).astype(np.int64); full = np.stack([vi, key[:, 0], key[:, 1]], 1); uq, first, inv = np.unique(full, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
own = vi[first]; idx = inv[T]
muscle = skin * np.clip(W[:, arms].sum(1) * 1.0 + W[:, BID["chest"]] * .8, 0, 1) * (W[:, fing].sum(1) < .5) * ss(1.2, 1.28, z)
rough = np.where(pelt > .5, .95, np.where(hair > .5, .8, np.where(bracer, .62, .84))); rough = smooth(rough * (1 - skin) + .52 * skin, 1)
aux = np.stack([muscle, rough, skin], 1); tuck = inside(x, y, z, .016) * ss(1.72, 1.66, z)
part = np.zeros(n, int); part[(W[:, BID["head"]] + W[:, BID["jaw"]] > .5)] = 1; part[(part == 0) & (pelt > .5)] = 2
class Part: pass
def cut(tag, sel):
    I = idx[sel]; used, new = np.unique(I, return_inverse=True); s = Part(); o = own[used]
    s.P, s.N, s.col, s.ao, s.aux, s.vm, s.uv, s.I = P[o], N[o], col[o].clip(0, 1), ao[o], aux[o], tuck[o], uv[first[used]], new.reshape(-1, 3)
    q = W[o]; ix = np.argsort(-q, 1)[:, :4]; wt = np.take_along_axis(q, ix, 1); s.ix, s.wt = ix, wt / wt.sum(1, keepdims=True); return tag, s
fp = np.array([np.bincount(part[f], minlength=3).argmax() for f in F])
parts = [cut(t, fp == i) for i, t in enumerate(("body", "head", "pelt")) if (fp == i).any()]
def spot(p, k="head"): return REST[k] + A[k] @ (game(np.array(p)) - J[k])
src = BVHTree.FromPolygons([Vector(p) for p in V1], [tuple(int(i) for i in f) for f in F])
def socket(x, z): return x, src.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))[0].y + EYE_IN, z
eyes = [dict(c=spot(socket(MID + t * EYE_X, EYE_Z)).tolist(), r=[.0142, .0086, .0105], tilt=t * .10) for t in (1, -1)]
bones = [dict(n=k, p=REST[k].tolist(), par=PARENT.get(k)) for k in BONES]
from sdf import write
os.makedirs(os.path.dirname(MODEL), exist_ok=True)
write(MODEL, "ded", parts, bones, dict(eyes=eyes, headc=spot((.008, -.03, 1.87)).tolist(), heads=1.0, hand=1.2, boot=[.12, .20], tips={k: v.tolist() for k, v in tips.items()}))
