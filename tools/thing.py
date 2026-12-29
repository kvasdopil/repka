# blender -b --factory-startup -P tools/thing.py -- <name> <full.glb> [triangles]: a thing from Tripo, two million triangles, becomes one the game can carry.
# It gets a mesh of its own with a layout of its own, and Cycles carries the colour, the small forms and the surface over from the full one.
# Out come build/models/<name>.bin (front to +z, feet at zero, one unit high) and art/src/<name>-{color,normal,surface}.jpg; in the last one red is shade, green how rough, blue how much of a metal.
import os
import sys

import bmesh
import bpy
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
sys.dont_write_bytecode = True
sys.path[:0] = [os.path.join(ROOT, "tools", "sculpt")]
from sdf import write

argv = sys.argv[sys.argv.index("--") + 1 :]
NAME, FULL, WANT = argv[0], argv[1], int(argv[2]) if len(argv) > 2 else 24000
SIZE = 4096
scene = bpy.context.scene


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# --- what the generator gets wrong. It knows no metal and bakes leather dry; `c` is the colour, `s` the surface, `x y z` the place on the thing as it stands in the game
def kreslo(c, s, x, y, z):
    r, tone = np.maximum(c[..., 0], 1e-3), c.mean(-1)
    pale = c[..., 1] / r  # brass is yellow, the hide red
    scroll = (np.hypot(abs(x) - .355, y - .255) < .125) & (z > .27)
    nail = (y > .36) & (tone > .30)
    gold = ss(.55, .66, pale) * np.maximum(scroll, nail * ss(.30, .40, tone))
    hide = ss(.56, .46, pale)
    lit = ss(.08, .62, tone)[..., None]
    brass = np.array([.20, .10, .03]) * (1 - lit) + np.array([1, .74, .33]) * lit
    c[:] = c * (1 - gold[..., None]) + brass * gold[..., None]
    c[:] = c * (1 - hide[..., None] * np.array([0, .22, .30]))
    s[..., 1] = s[..., 1] * (1 - .34 * hide) * (1 - gold) + (.50 - .24 * lit[..., 0]) * gold
    s[..., 2] = np.maximum(s[..., 2], gold)


def disk(c, s, x, y, z):
    tone, top = c.mean(-1), np.maximum(c.max(-1), 1e-3)
    bare = ss(.40, .16, (top - c.min(-1)) / top) * ss(.22, .42, tone)  # grey is where the ground has rubbed the rust off
    s[..., 1] = s[..., 1] * (1 - bare) + .38 * bare
    s[..., 2] = np.maximum(s[..., 2], .9 * bare)


def syr(c, s, x, y, z):
    left = x - x[c.max(-1) > .02].min()
    face = (left > .06) & (left < .3) & (y > .2) & (y < .8) & (c[..., 0] > 2.5 * c[..., 2])
    edge = (ss(.05, .02, left) * ss(.95, .9, y))[..., None]  # nobody drew the tip, and it was given a rind
    c[:] = c * (1 - edge) + np.median(c[face], 0) * edge
    c[:] = c * (1 + 1.6 * ss(.04, .01, y))[..., None]  # nor the bottom: it came out nearly black
    fat = ss(.30, .55, 1 - c[..., 2] / np.maximum(c[..., 0], 1e-3)) * ss(.45, .62, c[..., 0])  # cheese shines, its rind does not
    s[..., 1] = s[..., 1] * (1 - fat) + .4 * fat


def izba(c, s, x, y, z):
    frame = ss(.11, .10, abs(x - .275)) * ss(.115, .105, abs(y - .295)) * ss(.292, .298, z)  # ox blood, not brown
    c[:] = c * (1 + frame[..., None] * np.array([.12, -.3, -.3]))


def pen(c, s, x, y, z):
    """No view shows the cut from above. It is drawn on its own, crack to the front, and laid on what is level."""
    im = bpy.data.images.load(os.path.join(ROOT, "art", "refs", "pen-top.jpg"))
    n = im.size[0]
    px = np.empty(n * n * 4, np.float32)
    im.pixels.foreach_get(px)
    cut = px.reshape(n, n, 4)[..., :3]
    seen = c.max(-1) > .02
    high = seen & (y > .955)
    wide = [np.percentile(abs(q[high]), 99.5) for q in (x, z)]
    u, v = x / wide[0], z / wide[1]
    k = (ss(.968, .984, y) * ss(1.02, .93, np.hypot(u, v)) * seen)[..., None]
    at = lambda q: np.clip(((q * .47 + .5) * n).astype(int), 0, n - 1)  # without the rim of bark in the drawing
    c[:] = c * (1 - k) + cut[at(-v), at(u)] * k
    s[..., 1] = s[..., 1] * (1 - k[..., 0]) + .62 * k[..., 0]


def budka(c, s, x, y, z):
    """The hole came out as grey as a shut door. The gnawed frame in front of it is lighter and stays."""
    k = ss(.225, .20, abs(x)) * ss(.56, .52, y) * (z > .1) * ss(.24, .14, c.max(-1))
    c[:] = c * (1 - .88 * k[..., None])
    s[..., 1] = s[..., 1] * (1 - k) + k


REPAIR = {"kreslo": kreslo, "disk": disk, "syr": syr, "izba": izba, "pen": pen, "budka": budka}


# --- the shape, where the three views did not say it: in the axes of the game, before anything is measured or baked
def slice_of(x, y, z):
    """The generator saw the cheese only from its sides and made a brick of it. From above it is a slice, and its top is level."""
    t = (x - x.min()) / np.ptp(x)
    at = np.linspace(.06, .88, 30)
    edge = lambda q, k: np.polyval(np.polyfit(at, [np.percentile(q[abs(t - a) < .014], k) for a in at], 1), t)
    front, back, top = edge(z, 99.5), edge(z, .5), edge(y - y.min(), 99.5)
    print("THING slice: wide at the tip and at the rind", *(round(float((front - back)[i]), 3) for i in (t.argmin(), t.argmax())), flush=True)
    width = np.ptp(z) * (.05 + .95 * t)
    return x, y.min() + (y - y.min()) * top.max() / top, ((z - back) / (front - back) - .5) * width


SHAPE = {"syr": slice_of}
# what stands without its bottom: nobody drew it, and either the game has its own there or nobody ever sees it
OPEN = {"izba", "pen", "kolodec"}


def alone(*all_, active):
    bpy.ops.object.select_all(action="DESELECT")
    for o in all_:
        o.select_set(True)
    bpy.context.view_layer.objects.active = active


for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
bpy.ops.import_scene.gltf(filepath=FULL)
full = max((o for o in bpy.data.objects if o.type == "MESH"), key=lambda o: len(o.data.polygons))
alone(full, active=full)
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
bpy.ops.object.transform_apply()
print("THING full", len(full.data.polygons), "triangles", [round(v, 3) for v in full.dimensions], flush=True)

if NAME in SHAPE:
    p = np.empty(len(full.data.vertices) * 3, np.float32)
    full.data.vertices.foreach_get("co", p)
    p = p.reshape(-1, 3).astype(float)
    p[:, 1], p[:, 2], p[:, 0] = SHAPE[NAME](p[:, 1], p[:, 2], p[:, 0])
    full.data.vertices.foreach_set("co", p.astype(np.float32).ravel())
    # its normals belong to the old shape; sewn together along the seams of the picture, it gets new ones without a crease
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=1e-6)
    bpy.ops.object.mode_set(mode="OBJECT")
    if full.data.has_custom_normals:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    bpy.ops.object.shade_smooth()

# --- the mesh of the game: without the seams of the old picture, or the mesh would tear along them
low = full.copy()
low.data = full.data.copy()
scene.collection.objects.link(low)
alone(low, active=low)
low.data.materials.clear()
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.remove_doubles(threshold=1e-6)
bpy.ops.object.mode_set(mode="OBJECT")
if low.data.has_custom_normals:
    bpy.ops.mesh.customdata_custom_splitnormals_clear()
m = low.modifiers.new("slim", "DECIMATE")
m.ratio = min(1, WANT / len(low.data.polygons))
bpy.ops.object.modifier_apply(modifier="slim")
bpy.ops.object.shade_smooth()
if NAME in OPEN:
    b = bmesh.new()
    b.from_mesh(low.data)
    ground = min(v.co.z for v in b.verts) + .012 * low.dimensions.z
    under = [f for f in b.faces if f.normal.z < -.8 and all(v.co.z < ground for v in f.verts)]
    bmesh.ops.delete(b, geom=under, context="FACES")
    b.to_mesh(low.data)
    b.free()
    print("THING open, without", len(under), "triangles", flush=True)
while low.data.uv_layers:
    low.data.uv_layers.remove(low.data.uv_layers[0])
low.data.uv_layers.new(name="uv")
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=np.radians(60), island_margin=0.0015, area_weight=0.3)
bpy.ops.object.mode_set(mode="OBJECT")
print("THING slim", len(low.data.polygons), "triangles", flush=True)

# Tripo's connector lets a thing look along x; in the game x is right, y up and z to the front
turn = lambda q: np.stack([q[..., 1], q[..., 2], q[..., 0]], -1)
box = turn(np.array([low.matrix_world @ v.co for v in low.data.vertices]))
lo, hi = box.min(0), box.max(0)
game = lambda q: (turn(q) - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) / (hi[1] - lo[1])

# --- the pictures
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.use_denoising = False
bake = scene.render.bake
bake.use_selected_to_active = True
bake.cage_extrusion = max(full.dimensions) * 0.012
bake.max_ray_distance = max(full.dimensions) * 0.03
bake.margin = 12
mat = bpy.data.materials.new("slim")
mat.use_nodes = True
low.data.materials.append(mat)
target = mat.node_tree.nodes.new("ShaderNodeTexImage")
mat.node_tree.nodes.active = target

theirs = full.data.materials[0].node_tree
shader = next(n for n in theirs.nodes if n.type == "BSDF_PRINCIPLED")
out = next(n for n in theirs.nodes if n.type == "OUTPUT_MATERIAL")
glow = theirs.nodes.new("ShaderNodeEmission")


def source(socket):
    """What feeds a socket of their shader: a picture, or one number for the whole thing."""
    s = shader.inputs[socket]
    if s.links:
        return s.links[0].from_socket
    v = theirs.nodes.new("ShaderNodeRGB" if s.type == "RGBA" else "ShaderNodeValue")
    v.outputs[0].default_value = s.default_value
    return v.outputs[0]


def take(kind, size, colour, samples=1, deep=False):
    im = bpy.data.images.new(kind, size, size, alpha=False, float_buffer=deep)
    im.colorspace_settings.name = "sRGB" if colour else "Non-Color"
    target.image = im
    scene.cycles.samples = samples
    alone(full, low, active=low)
    bpy.ops.object.bake(type=kind)
    px = np.empty(size * size * 4, np.float32)
    im.pixels.foreach_get(px)
    print("THING baked", kind, size, flush=True)
    return im, px.reshape(size, size, 4)


def keep(im, kind):
    im.filepath_raw = os.path.join(ROOT, "art", "src", f"{NAME}-{kind}.jpg")
    im.file_format = "JPEG"
    scene.render.image_settings.quality = 92
    im.save(quality=92)


im, _ = take("NORMAL", SIZE, False)
keep(im, "normal")
shade = take("AO", SIZE // 2, False, 24)[1][..., 0]
theirs.links.new(glow.outputs[0], out.inputs["Surface"])
theirs.links.new(source("Base Color"), glow.inputs["Color"])
colour, paint = take("EMIT", SIZE, True)
both = theirs.nodes.new("ShaderNodeCombineColor")
theirs.links.new(source("Roughness"), both.inputs["Green"])
theirs.links.new(source("Metallic"), both.inputs["Blue"])
theirs.links.new(both.outputs[0], glow.inputs["Color"])
surface, skin = take("EMIT", SIZE // 2, False)
skin[..., 0] = shade
if NAME in REPAIR:
    where = theirs.nodes.new("ShaderNodeNewGeometry")
    theirs.links.new(where.outputs["Position"], glow.inputs["Color"])
    place = game(take("EMIT", SIZE // 2, False, deep=True)[1][..., :3])
    twice = lambda a: a.repeat(2, 0).repeat(2, 1)
    full_skin = twice(skin)
    REPAIR[NAME](paint[..., :3], full_skin[..., :3], *(twice(place[..., k]) for k in range(3)))
    skin = full_skin[::2, ::2]
for im, px, kind in (colour, paint, "color"), (surface, skin, "surface"):
    im.pixels.foreach_set(np.ascontiguousarray(px, np.float32).ravel())
    keep(im, kind)

# --- the file for the game
d = low.data
d.calc_loop_triangles()
loops = np.empty(len(d.loop_triangles) * 3, int)
d.loop_triangles.foreach_get("loops", loops)
co, vi, uv, no = np.empty(len(d.vertices) * 3), np.empty(len(d.loops), int), np.empty(len(d.loops) * 2), np.empty(len(d.vertices) * 3)
d.vertices.foreach_get("co", co)
d.vertices.foreach_get("normal", no)
d.loops.foreach_get("vertex_index", vi)
d.uv_layers[0].data.foreach_get("uv", uv)
co, no, uv = game(co.reshape(-1, 3)), turn(no.reshape(-1, 3)), uv.reshape(-1, 2)
key = np.concatenate([vi[loops][:, None], np.round(uv[loops] * 65535).astype(int)], 1)
_, first, back = np.unique(key, axis=0, return_index=True, return_inverse=True)
own = vi[loops][first]
n = len(own)


class Part:
    pass


s = Part()
s.P, s.N, s.uv, s.I = co[own], no[own], uv[loops][first], back.ravel().reshape(-1, 3)
s.col, s.ao, s.aux, s.vm = np.ones((n, 3)), np.ones(n), np.zeros((n, 3)), np.zeros(n)
s.ix, s.wt = np.zeros((n, 4), int), np.tile([1.0, 0, 0, 0], (n, 1))
write(os.path.join(ROOT, "build", "models", NAME + ".bin"), NAME, [("body", s)], [], {})
print("THING size", np.round(np.ptp(s.P, axis=0), 3).tolist())
