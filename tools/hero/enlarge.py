# 1c. The generator gives a face a hundredth of the picture, and the game halves the picture. The face is unwrapped again onto a strip of its own on top, big enough to keep every pixel it was given.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import bpy, numpy as np
import portrait
from place import WHO, at
from raster import load, pixels, sample, spin, store
# the box round the face, in Blender space: x to both sides, y from the nose to the ears, z from the chin to the brow
FACES = {"koshka": dict(aside=.11, back=-.09, low=1.695, top=1.875),
         "ded": dict(aside=.12, back=-.02, low=1.70, top=1.98, more=4),  # with the upper half of the beard
         "babka": dict(aside=.105, back=-.02, low=1.745, top=1.965),
         "myshka": dict(aside=.13, back=-.10, low=1.58, top=2, more=4, ears=dict(aside=.09, back=.12, low=1.76)),  # with the band and the dome
         "gus": dict(aside=.10, back=-.05, low=1.765, top=1.95)}  # the beak and the eyes
if WHO not in FACES: sys.exit()
S = FACES[WHO]; more = S.get("more", 2.5)  # the game halves the picture, and a little is lost when pixels move; a portrait can fill more than that
d = dict(np.load(at("points.npz"))); V, vi, uv = d["V"], d["vi"].reshape(-1, 3), d["uv"].reshape(-1, 3, 2); c = V[vi].mean(1)
mine = (abs(c[:, 0]) < S["aside"]) & (c[:, 1] < S["back"]) & (c[:, 2] > S["low"]) & (c[:, 2] < S["top"])
def largest(mine):
    """Only the largest piece: triangles hang together by an edge that just the two of them share."""
    own = np.flatnonzero(mine); sides = np.sort(vi[own][:, [[0, 1], [1, 2], [2, 0]]], -1).reshape(-1, 2); _, side, much = np.unique(sides, axis=0, return_inverse=True, return_counts=True); side = side.reshape(-1, 3)
    piece = np.arange(len(own))
    while True:
        low = np.full(len(much), len(own)); np.minimum.at(low, side.ravel(), np.repeat(piece, 3)); low[much != 2] = len(own); new = np.minimum(piece, low[side].min(1))
        if (new == piece).all(): break
        piece = new
    mine[own[piece != np.bincount(piece).argmax()]] = False; return mine
def area(t): e, k = t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]; return abs(e[:, 0] * k[:, 1] - e[:, 1] * k[:, 0])
def unwrap(mine):
    """A new unwrapping, as even as it gets, in pixels from its own corner."""
    used, F = np.unique(vi[mine], return_inverse=True); F = F.reshape(-1, 3)
    me = bpy.data.meshes.new("face"); me.from_pydata([tuple(p) for p in V[used]], [], [tuple(int(i) for i in f) for f in F]); me.uv_layers.new(name="uv"); o = bpy.data.objects.new("face", me)
    bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.unwrap(method="ANGLE_BASED", margin=0); bpy.ops.object.mode_set(mode="OBJECT"); own = np.empty(len(F) * 6); me.uv_layers[0].data.foreach_get("uv", own); own = own.reshape(-1, 3, 2); old = uv[mine] * (w, h)
    own = own * np.sqrt(area(old).sum() / area(own).sum()) * more; return own - (own.min((0, 1)) - 6)
color, normal = load(at("color.jpg")), load(at("normal.jpg")); h, w = color.shape[:2]; less = h // normal.shape[0]
mine = largest(mine); layer = np.zeros(len(vi), int); places = np.zeros((len(vi), 3, 2)); places[mine] = own = unwrap(mine)
if E := S.get("ears"):  # what looks forward and blushes, one ear above the other on what is left of the strip
    f = np.cross(V[vi[:, 1]] - V[vi[:, 0]], V[vi[:, 2]] - V[vi[:, 0]]); f = f[:, 1] / np.linalg.norm(f, axis=1); blush = d["col"][:, 0] - d["col"][:, 1] > .1; corner = np.array([own[..., 0].max() + 6, 0])
    for i, side in enumerate((1, -1)):
        ear = largest(~mine & (c[:, 0] * side > E["aside"]) & (c[:, 1] < E["back"]) & (c[:, 2] > E["low"]) & blush[vi].all(1) & (f < -.1)); q = unwrap(ear) + corner; places[ear] = q; mine |= ear; layer[ear] = i + 1; corner = corner + (0, q[..., 1].max() - corner[1])
used, F = np.unique(vi[mine], return_inverse=True); F = F.reshape(-1, 3); own = places[mine]; old = uv[mine] * (w, h); layer = layer[mine]
wide, tall = (np.ceil((own.max((0, 1)) + 6) / 8) * 8).astype(int); assert wide <= w
# what did not unfold, or lies on top of something else, stays where it was
count = np.zeros((tall, wide), int); cover = [pixels(b / (wide, tall), wide, tall, 0, 0) for b in own]
for p in cover:
    if p is not None: count[p[0], p[1]] += 1
good = np.array([p is not None and len(p[0]) > 0 and (count[p[0], p[1]] < 2).mean() > .9 for p in cover]) & (area(own) > area(old) * 1.2)
print("SCULPT", WHO, "face", len(F), "triangles, left out", (~good).sum()); mine[np.flatnonzero(mine)[~good]] = False; F, own, old, layer = F[good], own[good], old[good], layer[good]
# --- the same pixels again, only larger
paint = np.empty((tall, wide, 3)); bump = np.empty((tall, wide, 3)); bump[:] = (.5, .5, 1); rank = np.full((tall, wide), -9.); place = np.zeros((tall, wide, 3)); facing = np.zeros((tall, wide)); which = np.zeros((tall, wide), int); paint[:] = np.median(d["col"][used], 0)
for f, a, b, k in zip(F, old, own, layer):
    if (p := pixels(b / (wide, tall), wide, tall, .3, 3)) is None: continue
    Y, X, u, v = p; inside = np.minimum(np.minimum(u, v), 1 - u - v)[:, 0]; g = inside > rank[Y, X]; Y, X, u, v = Y[g], X[g], u[g], v[g]; rank[Y, X] = inside[g]; which[Y, X] = k  # a rim never paints over the inside of a neighbour
    c = V[used][f]; n = np.cross(c[1] - c[0], c[2] - c[0]); place[Y, X] = c[0] * (1 - u - v) + c[1] * u + c[2] * v; facing[Y, X] = -n[1] / np.linalg.norm(n)
    t = a[0] * (1 - u - v) + a[1] * u + a[2] * v; paint[Y, X] = sample(color, t[:, 0], t[:, 1]); bump[Y, X] = spin(sample(normal, t[:, 0] / less, t[:, 1] / less), V[used][f], a, b)
if WHO in portrait.FACES: paint, bump = portrait.lay(WHO, paint, bump, rank > -9, place, facing, which, np.sqrt(area(own).sum() / np.linalg.norm(np.cross(*(V[used][F][:, 1:] - V[used][F][:, :1]).swapaxes(0, 1)), axis=1).sum()))
H = h + tall
def grow(px, more, rest): t = np.empty((H, w, 3), np.float32); t[:h] = px; t[h:] = rest; t[h:, :wide] = np.clip(more, 0, 1); return t
store(grow(color, paint, np.median(d["col"][used], 0)), at("color.jpg")); store(grow(normal.repeat(less, 0).repeat(less, 1), bump, (.5, .5, 1)), at("normal.jpg"))
uv = uv * (1, h / H); uv[mine] = own / (w, H) + (0, h / H); d["uv"] = uv.reshape(-1, 2); np.savez(at("points.npz"), **d)
print("SCULPT", WHO, "face", wide, "x", tall, "pixels; the picture is now", w, "x", H)
