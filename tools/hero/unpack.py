# 1. Takes the generated body apart: points without seams, weights for our bones, their joints, the pictures and the colour of every point.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import bpy, json, struct, numpy as np
from place import SOURCE, WHO, at
from skeleton import BID, BONES, THEIRS
from slit import LINES, slit
from teeth import MOUTHS, teeth
# what stands the mesh on the ground at our height, and how far round a point its colour is looked up, in pixels
SCALE, SHIFT, SPREAD = {"ded": (2.0874, (.0106, .0134, -.0266), (-8, -3, 0, 3, 8)), "babka": (2 / .98014, (-.004, 0, 0), (-6, -2, 2, 6)), "vnuchka": (2 / .998047, (0, 0, 0), (-4, 0, 4)), "zhuchka": (1.563, (0, 0, 0), (-4, 0, 4)), "koshka": (2, (0, .24, 0), (-4, 0, 4)), "myshka": (2, (-.004, .22, 0), (-4, 0, 4)), "krot": (2.004, (-.004, -.08, 0), (-4, 0, 4)), "repka": (2 / .998, (0, 0, 0), (-4, 0, 4)), "gus": (2 / .998, (0, 0, 0), (-4, 0, 4)), "kolobok": (1.66, (0, 0, 0), (-4, 0, 4))}[WHO]
raw = open(SOURCE, "rb").read(); size = struct.unpack("<I", raw[12:16])[0]; J = json.loads(raw[20:20 + size]); B = raw[28 + size:]
def accessor(i):
    A = J["accessors"][i]; v = J["bufferViews"][A["bufferView"]]
    kind = {5121: "u1", 5123: "<u2", 5125: "<u4", 5126: "<f4"}[A["componentType"]]; wide = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}[A["type"]]
    return np.frombuffer(B, kind, A["count"] * wide, v.get("byteOffset", 0) + A.get("byteOffset", 0)).reshape(-1, wide)
def blender(q):
    if WHO not in ("ded", "babka"): q = np.stack([-q[..., 2], q[..., 1], q[..., 0]], -1)  # Tripo's connector lets a body look along x, its web page along z
    return np.stack([q[..., 0], -q[..., 2], q[..., 1]], -1) * SCALE + np.array(SHIFT, float)
part = J["meshes"][0]["primitives"][0]; at_ = part["attributes"]; P = accessor(at_["POSITION"]).astype(float); uv = accessor(at_["TEXCOORD_0"]).astype(float); I = accessor(part["indices"]).reshape(-1, 3).astype(int)
skin = J["skins"][0] if "skins" in J else None  # a beast comes without a skeleton
heads = np.linalg.inv(accessor(skin["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1))[:, :3, 3] if skin else []
names = [J["nodes"][j]["name"].replace("mixamorig:", "") for j in skin["joints"]] if skin else []
json.dump({k: blender(h).tolist() for k, h in zip(names, heads)}, open(at("joints.json"), "w"))
# --- points: one for every place, whatever the seams of the picture
_, first, same = np.unique(np.round(P, 5), axis=0, return_index=True, return_inverse=True); same = same.ravel(); V = blender(P)[first]
up = np.arange(len(V))
def root(i):
    while up[i] != i: up[i] = up[up[i]]; i = up[i]
    return i
for t in same[I]:
    for q in t[1:]: up[root(q)] = root(t[0])
piece = np.array([root(i) for i in range(len(V))]); crumb = np.zeros(len(V), bool)
if WHO == "ded":  # flakes that hang in the air next to him; loose things on Babka are her keys and spoons
    for k in np.unique(piece):
        m = piece == k
        if m.sum() < 60 and np.ptp(V[m], axis=0).min() < .01: crumb |= m
if WHO == "koshka": crumb = (piece != np.unique(piece)[np.argmax([(piece == k).sum() for k in np.unique(piece)])]) & (V[:, 1] > .4)  # a tuft of fur under the end of her tail
t = same[I]; I = I[~crumb[t].any(1) & (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]
used = np.unique(same[I]); new = -np.ones(len(V), int); new[used] = np.arange(len(used)); V = V[used]; vi = new[same[I]].ravel(); n = len(V)
corner = np.stack([uv[I.ravel(), 0], 1 - uv[I.ravel(), 1]], 1); piece = np.unique(piece[used], return_inverse=True)[1].ravel()
# --- weights
W = np.zeros((len(same) and same.max() + 1, len(BONES))); times = np.zeros(len(W)); np.add.at(times, same, 1)
if skin:
    bone = np.array([BID[THEIRS[k]] for k in names]); who, how = accessor(at_["JOINTS_0"]).astype(int), accessor(at_["WEIGHTS_0"]).astype(float)
    for k in range(4): np.add.at(W, (same, bone[who[:, k]]), how[:, k])
W = (W / times[:, None])[used]
if WHO in LINES: V, t, c, W, piece = slit(WHO, V, vi.reshape(-1, 3), corner.reshape(-1, 3, 2), W, piece); vi, corner, n = t.ravel(), c.reshape(-1, 2), len(V)
# --- pictures
def look(name):
    im = bpy.data.images.load(at(name)); w, h = im.size; px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(h, w, 4)[..., :3]; c = np.zeros((n, 3)); k = np.zeros(n)
    for dx in SPREAD:
        for dy in SPREAD:
            q = px[np.clip((corner[:, 1] * h + dy).astype(int), 0, h - 1), np.clip((corner[:, 0] * w + dx).astype(int), 0, w - 1)]
            g = (q.sum(1) > .02) | (name != "color.jpg") | (WHO != "ded"); np.add.at(c, vi[g], q[g]); np.add.at(k, vi[g], 1)
    return c / np.maximum(k, 1)[:, None]
for im in J["images"]:
    v = J["bufferViews"][im["bufferView"]]; name = "normal.jpg" if "Normal" in im["name"] else "color.jpg" if "BaseColor" in im["name"] else "surface.png"
    open(at(name), "wb").write(B[v["byteOffset"]:v["byteOffset"] + v["byteLength"]])
wet = {}
if WHO in MOUTHS: V, t, c, W, piece, throat = teeth(WHO, V, vi.reshape(-1, 3), corner.reshape(-1, 3, 2), W, piece, at("color.jpg"), at("normal.jpg")); vi, corner, n, wet = t.ravel(), c.reshape(-1, 2), len(V), {"throat": throat}
def rounder(sel):
    """Cuts every chosen triangle into four and lays the new points on the curve between the old ones: ears of a dozen corners become round. Points already in use stay where they are."""
    global V, W, vi, corner, piece, n
    tri, uv3 = vi.reshape(-1, 3), corner.reshape(-1, 3, 2); N = np.zeros_like(V); f = np.cross(V[tri[:, 1]] - V[tri[:, 0]], V[tri[:, 2]] - V[tri[:, 0]])
    for k in range(3): np.add.at(N, tri[:, k], f)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); pairs = np.sort(tri[:, [[0, 1], [1, 2], [2, 0]]], -1); mine = pairs[sel].reshape(-1, 2); e, back = np.unique(mine, axis=0, return_inverse=True); back = back.ravel()
    a, b = V[e[:, 0]], V[e[:, 1]]; mid = (a + b) / 2; bend = ((mid - a) * N[e[:, 0]]).sum(1)[:, None] * N[e[:, 0]] + ((mid - b) * N[e[:, 1]]).sum(1)[:, None] * N[e[:, 1]]
    rim = np.bincount(back) < 2; mid = mid - bend * .5 * ~rim[:, None]  # next to what is not cut the edge stays straight
    m = n + back.reshape(-1, 3); t, u = tri[sel], uv3[sel]; um = (u + u[:, [1, 2, 0]]) / 2
    new = np.concatenate([np.stack([t[:, 0], m[:, 0], m[:, 2]], 1), np.stack([t[:, 1], m[:, 1], m[:, 0]], 1), np.stack([t[:, 2], m[:, 2], m[:, 1]], 1), m])
    nuv = np.concatenate([np.stack([u[:, 0], um[:, 0], um[:, 2]], 1), np.stack([u[:, 1], um[:, 1], um[:, 0]], 1), np.stack([u[:, 2], um[:, 2], um[:, 1]], 1), um])
    V = np.concatenate([V, mid]); W = np.concatenate([W, (W[e[:, 0]] + W[e[:, 1]]) / 2]); piece = np.concatenate([piece, piece[e[:, 0]]]); vi = np.concatenate([tri[~sel], new]).ravel(); corner = np.concatenate([uv3[~sel], nuv]).reshape(-1, 2); n = len(V)
if WHO == "myshka": rounder(((abs(V[:, 0]) > .10) & (abs(V[:, 0]) < .30) & (V[:, 2] > 1.80) & (V[:, 1] > -.12) & (V[:, 1] < .11))[vi.reshape(-1, 3)].all(1))
if WHO == "krot": rounder(((V[:, 2] > 1.42) & (abs(V[:, 0]) < .56))[vi.reshape(-1, 3)].all(1))
extra = {"surface": look("surface.png")} if os.path.exists(at("surface.png")) else {}  # green: how rough, blue: how much of a metal
np.savez(at("points.npz"), V=V, W=W, vi=vi, uv=corner, piece=piece, col=look("color.jpg"), **extra, **wet)
print("SCULPT", WHO, n, "points", len(vi) // 3, "triangles", piece.max() + 1, "pieces")
