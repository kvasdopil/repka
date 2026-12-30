# blender -b --factory-startup -P tools/shlem.py: the helmet of the goose, red with a white star on each side and a strap under the beak, built round the one head that wears it.
# It stands in the measure of his body at rest (metres, y up, front to +z), so the game hangs it on the bone of the head as it is.
# Out come build/models/shlem.bin and art/src/shlem-{color,normal,surface}.jpg; in the last one red is shade, green how rough, blue how much of a metal. Then node tools/pack-models.mjs shlem and npm run build -- art.
import os
import sys

import bpy
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
sys.dont_write_bytecode = True
sys.path[:0] = [os.path.join(ROOT, "tools", "sculpt")]
from carry import carry
from sdf import fbm, noise, write

SIZE = 2048
scene = bpy.context.scene
SHELL, TRIM, LINING, STRAP, STEEL = range(5)


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

# --- the shape. The head is 0.21 wide at the eyes and the neck 0.29 just below them: the wall goes straight down and ends where the neck grows wider than it
MID, LEVEL, HIGH = -.035, 1.765, .154  # the axis stands here; the dome begins at this level and is so high
WIDE, FRONT, BACK = .160, .190, .180


def around(phi):
    """How far the wall is from the axis; 0 looks to the front."""
    long = np.where(np.cos(phi) > 0, FRONT, BACK)
    return ((abs(np.sin(phi)) / WIDE) ** 2.15 + (abs(np.cos(phi)) / long) ** 2.15) ** (-1 / 2.15)


def edge(phi):
    """The height of the edge: level over the brow, down behind the eye, lowest at the ear, a little higher at the nape."""
    a = np.degrees(abs((phi + np.pi) % (2 * np.pi) - np.pi))
    return 1.824 - (1.824 - 1.690) * ss(50, 84, a) + .017 * ss(100, 175, a)


def wall(phi, d):
    """A point `d` below the crown, along the wall."""
    y = LEVEL + HIGH - d
    up = np.clip((y - LEVEL) / HIGH, 0, 1)
    r = around(phi) * np.where(y > LEVEL, (1 - up**2.08) ** (1 / 2.08), 1 - 2.2 * np.clip(LEVEL - y, 0, 1) ** 2)
    return np.stack([np.sin(phi) * r, y, MID + np.cos(phi) * r], -1)


def outward(phi, d):
    e = 1e-3
    return unit(np.cross(wall(phi, d + e) - wall(phi, np.maximum(d - e, 1e-6)), wall(phi + e, d) - wall(phi - e, d)))


verts, faces, kinds = [], [], []


def sheet(p, kind, closed=(False, False), flip=False):
    """A grid of points becomes a sheet of squares."""
    at, (n, m) = sum(len(v) for v in verts), p.shape[:2]
    verts.append(p.reshape(-1, 3))
    for i in range(n if closed[0] else n - 1):
        for j in range(m if closed[1] else m - 1):
            q = [at + (i + a) % n * m + (j + b) % m for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))]
            faces.append(q[::-1] if flip else q)
            kinds.append(kind)


def tube(path, normal, half, kind, ring=8, closed=True, power=2.0):
    """Sweeps an oval along a path: `half` is half its width across and half its thickness along the normal."""
    t = np.roll(path, -1, 0) - np.roll(path, 1, 0)
    if not closed:
        t[0], t[-1] = path[1] - path[0], path[-1] - path[-2]
    t = unit(t)
    normal = unit(normal - t * (normal * t).sum(-1, keepdims=True))
    side = np.cross(t, normal)
    a = np.linspace(0, 2 * np.pi, ring, endpoint=False) + np.pi / ring
    c, s = (np.sign(f(a)) * abs(f(a)) ** (2 / power) for f in (np.cos, np.sin))
    sheet(path[:, None] + side[:, None] * half[0] * c[None, :, None] + normal[:, None] * half[1] * s[None, :, None], kind, (closed, True))


# the columns stand closer where the edge runs down
fine = np.linspace(-np.pi, np.pi, 4001)
pace = np.cumsum(np.hypot(1, 7 * np.gradient(edge(fine), fine)))
COLUMNS = 84
phi = np.interp(np.arange(COLUMNS) / COLUMNS, (pace - pace[0]) / (pace[-1] - pace[0]), fine)
deep = LEVEL + HIGH - edge(phi)
rows = np.linspace(0, 1, 17)[1:] ** 1.5  # near the crown a little depth is a long way


def dome(rows, less, kind, flip=False):
    """The wall or its lining, `less` further in, closed at the crown."""
    first = sum(len(v) for v in verts)
    sheet(np.stack([(lambda d: wall(phi, d) - outward(phi, d) * less)(np.maximum(deep * k, 1e-4)) for k in rows]), kind, (False, True), flip)
    top = sum(len(v) for v in verts)
    verts.append(np.array([[0, LEVEL + HIGH - less, MID]]))
    for j in range(COLUMNS):
        two = [first + j, first + (j + 1) % COLUMNS]
        faces.append([top, *(two[::-1] if flip else two)])
        kinds.append(kind)


THICK = .017
dome(rows, 0, SHELL)
dome(rows[1::2], THICK, LINING, flip=True)
rim, out = wall(phi, deep), outward(phi, deep)
tube(rim - out * THICK * .48, out, (.0062, THICK * .62), TRIM, 10, power=2.6)

# the strap lies on the skin under the beak, where it moves with the head and not with the jaw: measured from the axis, every ten degrees
LIES = np.array([[0, 1.633, .098], [.022, 1.634, .097], [.043, 1.637, .087], [.060, 1.641, .072], [.073, 1.647, .056], [.086, 1.654, .042], [.099, 1.662, .027], [.112, 1.672, .011], [.124, 1.685, -.006], [.133, 1.703, -.018], [.138, 1.724, -.024]])
half = LIES + unit(LIES * [1, 0, 1] - [0, 0, MID]) * .007
path = np.concatenate([half[:0:-1] * [-1, 1, 1], half])
s = np.linspace(0, len(path) - 1, 61)
path = np.stack([np.interp(s, range(len(path)), path[:, k]) for k in range(3)], -1)
for _ in range(6):
    path[1:-1] = (path[:-2] + 2 * path[1:-1] + path[2:]) / 4
tube(path, path * [1, 0, 1] - [0, 0, MID], (.0095, .0028), STRAP, 8, closed=False, power=4)
# its buckle, on the left cheek
at = 43
n = unit(path[at] * [1, 0, 1] - [0, 0, MID])
t = unit(path[at + 1] - path[at - 1])
side = np.cross(t, n)
a = np.linspace(0, 2 * np.pi, 20, endpoint=False)
c, s = (np.sign(f(a)) * abs(f(a)) ** .45 for f in (np.cos, np.sin))
tube(path[at] + n * .003 + t * .0105 * c[:, None] + side * .0135 * s[:, None], np.tile(n, (20, 1)), (.0021, .0021), STEEL, 6)
tube(path[at] + n * .0048 + side * np.linspace(-.013, .013, 4)[:, None], np.tile(n, (4, 1)), (.0017, .0017), STEEL, 6, closed=False)

# --- in Blender, where z is up
P = np.concatenate(verts)
mesh = bpy.data.meshes.new("shlem")
mesh.from_pydata(np.stack([P[:, 0], -P[:, 2], P[:, 1]], -1).tolist(), [], faces)
place = lambda q: np.stack([q[..., 0], q[..., 2], -q[..., 1]], -1)
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
shlem = bpy.data.objects.new("shlem", mesh)
scene.collection.objects.link(shlem)
bpy.context.view_layer.objects.active = shlem
shlem.select_set(True)
mesh.attributes.new("kind", "FLOAT", "FACE").data.foreach_set("value", np.array(kinds, np.float32))
bpy.ops.object.shade_smooth()
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=np.radians(66), island_margin=.004, area_weight=.4)
bpy.ops.object.mode_set(mode="OBJECT")
mesh.calc_loop_triangles()
print("SHLEM", len(mesh.loop_triangles), "triangles", flush=True)

# --- the pictures: where every spot of the layout lies, then the paint is put on by numbers
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.use_denoising = False
scene.render.bake.margin = 10
mat = bpy.data.materials.new("shlem")
mat.use_nodes = True
mesh.materials.append(mat)
nodes, links = mat.node_tree.nodes, mat.node_tree.links
shader = next(k for k in nodes if k.type == "BSDF_PRINCIPLED")
out_ = next(k for k in nodes if k.type == "OUTPUT_MATERIAL")
glow, target = nodes.new("ShaderNodeEmission"), nodes.new("ShaderNodeTexImage")


def take(kind, samples=1, deep=True):
    im = bpy.data.images.new(kind, SIZE, SIZE, alpha=False, float_buffer=deep)
    im.colorspace_settings.name = "Non-Color"
    target.image = im
    nodes.active = target
    scene.cycles.samples = samples
    bpy.ops.object.bake(type=kind)
    px = np.empty(SIZE * SIZE * 4, np.float32)
    im.pixels.foreach_get(px)
    return im, px.reshape(SIZE, SIZE, 4)[..., :3]


def keep(px, name, srgb=False):
    im = px if isinstance(px, bpy.types.Image) else bpy.data.images.new(name, SIZE, SIZE, alpha=False)
    if im is not px:
        im.colorspace_settings.name = "sRGB" if srgb else "Non-Color"
        im.pixels.foreach_set(np.concatenate([px, np.ones((SIZE, SIZE, 1))], -1).astype(np.float32).ravel())
    im.filepath_raw = os.path.join(ROOT, "art", "src", f"shlem-{name}.jpg")
    im.file_format = "JPEG"
    im.save(quality=92)


shade = take("AO", 32)[1][..., 0]
links.new(glow.outputs[0], out_.inputs["Surface"])
geometry, own = nodes.new("ShaderNodeNewGeometry"), nodes.new("ShaderNodeAttribute")
own.attribute_name = "kind"
links.new(geometry.outputs["Position"], glow.inputs["Color"])
q = place(take("EMIT")[1]).astype(np.float32)
links.new(own.outputs["Fac"], glow.inputs["Color"])
kind = np.round(take("EMIT")[1][..., 0]).astype(int)
x, y, z = np.moveaxis(q, -1, 0)

colour, rough, metal, high = np.zeros((SIZE, SIZE, 3)), np.full((SIZE, SIZE), .8), np.zeros((SIZE, SIZE)), np.zeros((SIZE, SIZE))


def lay(k, tone, r=None, m=None):
    global rough, metal
    colour[:] = colour * (1 - k[..., None]) + np.asarray(tone) * k[..., None]
    if r is not None:
        rough = rough * (1 - k) + r * k
    if m is not None:
        metal = metal * (1 - k) + m * k


cloud, grain = fbm(q * 14, 4), fbm(q * 120, 3)
over = y - edge(np.arctan2(x, z - MID))  # how high over the edge
# the shell: an old red, darker where it is thin, sun-bleached on the crown
is_ = lambda n: (kind == n).astype(float)
shell = is_(SHELL)
red = np.array([.60, .022, .024])
lay(shell, red, .44)
colour *= (1 - shell[..., None]) + shell[..., None] * (.80 + .42 * cloud)[..., None]
lay(shell * .10 * ss(1.84, 1.90, y), [.80, .16, .12], .42)
# a star on each side, in the middle of it, one point up
STAR, ACROSS = (-.060, 1.770), .065
u, v = (z - STAR[0]) / ACROSS, (y - STAR[1]) / ACROSS
a = np.arctan2(u, v)
sector = abs((a + np.pi / 5) % (2 * np.pi / 5) - np.pi / 5)
r = np.hypot(u, v)
# the straight line from a point of the star to the notch beside it
notch = .40
px_, py_ = r * np.cos(sector), r * np.sin(sector)
nx, ny = notch * np.cos(np.pi / 5), notch * np.sin(np.pi / 5)
inside = ((1 - px_) * ny - py_ * (1 - nx)) / np.hypot(ny, 1 - nx) * ACROSS  # metres from its edge
star = shell * ss(-.0004, .0004, inside - .0005 * (grain - .5)) * (abs(x) > .09)
lay(star, [.97, .96, .93], .5)
colour *= 1 - (star * (.02 + .16 * (1 - cloud)))[..., None]
high += star * .12  # it was painted on by hand, and thick
# what a life with a barbell does to paint: chips along the edge, scratches, dents down to the steel
worn = fbm(q * 95 + 3, 3) + .15 * ss(.016, .0, over) + .10 * ss(.52, .75, fbm(q * 9 + 5, 2)) - .05 * star
chips = ss(.755, .775, worn)
lines = np.zeros((SIZE, SIZE))
rng = np.random.default_rng(5)
for _ in range(46):
    c0 = wall(np.array(rng.uniform(-np.pi, np.pi)), np.array(rng.uniform(.01, .16)))
    way = unit(rng.normal(size=3) * [1, .5, 1])
    off = q - c0
    along = off @ way
    long = rng.uniform(.012, .05)
    away = np.linalg.norm(off - along[..., None] * way, axis=-1) + .0016 * (noise(q * 90) - .5)
    lines = np.maximum(lines, ss(.0009, .0002, away) * ss(long, long * .6, abs(along)) * rng.uniform(.35, 1))
bare = shell * np.maximum(chips, lines * .8 * (grain > .35))
around_chip = shell * ss(.725, .755, worn) * (1 - bare)
lay(around_chip * .55, [.23, .03, .03], .5)
lay(bare, np.array([.30, .285, .27]), .42, .85)
colour *= 1 - (bare * .5 * (1 - grain))[..., None]
high -= bare * .55 + around_chip * .08
# dust in the lower part, soot from the torches on the crown
dust = shell * ss(.05, .0, over) * ss(.35, .7, cloud) * .5
lay(dust, [.20, .13, .08], .75)
high += shell * .10 * (fbm(q * 26, 2) - .5)
# the edge of black rubber, the lining of worn leather, the strap
lay(is_(TRIM), [.030, .030, .034], .55)
lay(is_(TRIM) * ss(.62, .72, fbm(q * 80, 3)), [.12, .11, .10], .7)
lay(is_(LINING), np.array([.060, .040, .030]), .82)
colour *= 1 + (is_(LINING) * (cloud - .5))[..., None]
lay(is_(STRAP), [.030, .042, .075], .58)
colour *= 1 + (is_(STRAP) * 1.6 * (grain - .5))[..., None]
lay(is_(STRAP) * ss(.60, .72, fbm(q * 70, 3)), [.13, .115, .10], .75)
high += is_(STRAP) * .18 * grain + is_(LINING) * .5 * fbm(q * 60, 3)
lay(is_(STEEL), [.42, .40, .37], .34, 1)

encode = lambda c: np.where(c < .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
keep(encode(np.clip(colour, 0, 1)), "color")
keep(np.stack([shade, np.clip(rough + .10 * (grain - .5), .1, 1), np.clip(metal, 0, 1)], -1), "surface")

# the small forms: the heights above, in millimetres, as light sees them
relief = bpy.data.images.new("relief", SIZE, SIZE, alpha=False, float_buffer=True)
relief.colorspace_settings.name = "Non-Color"
relief.pixels.foreach_set(np.concatenate([np.repeat((high * .5 + .5)[..., None], 3, -1), np.ones((SIZE, SIZE, 1))], -1).astype(np.float32).ravel())
pic, bump = nodes.new("ShaderNodeTexImage"), nodes.new("ShaderNodeBump")
pic.image = relief
bump.inputs["Distance"].default_value = .0024
links.new(pic.outputs["Color"], bump.inputs["Height"])
links.new(bump.outputs["Normal"], shader.inputs["Normal"])
links.new(shader.outputs[0], out_.inputs["Surface"])
keep(take("NORMAL", 4, deep=False)[0], "normal")

part = carry(mesh, place, place)
os.makedirs(os.path.join(ROOT, "build", "models"), exist_ok=True)
write(os.path.join(ROOT, "build", "models", "shlem.bin"), "shlem", [("body", part)], [], {})
