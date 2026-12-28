# 3. Repairs the generated picture and puts both pictures where the game packs them from.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import bpy, shutil, numpy as np
from mathutils.kdtree import KDTree
from body import V, at, ax, col, n, piece, ss, uv, vi, x, y, z
from place import WHO, painted
from raster import pixels
from slit import above
im = bpy.data.images.load(at("color.jpg")); w, h = im.size; px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(h, w, 4)
def ded():
    """An evening sun is painted into his right arm: its broad tones are taken from the left one."""
    M = np.load(at("masks.npz")); kind = np.where((z > .955) & (z < 1.215) & (ax > .34), 1, np.where(M["pelt"] > .5, 2, np.where(M["skin"] > .5, 0, 3))); zone = (ax > .27) & (z > .72) & (z < 1.75); gain = np.ones((n, 3))
    def broad(sel, places, k):
        t = KDTree(sel.sum()); C = col[sel]; out = np.zeros((len(places), 3))
        for i, j in enumerate(np.flatnonzero(sel)): t.insert(V[j], i)
        t.balance()
        for i, q in enumerate(places):
            f = t.find_n(q, k); by = np.array([1 / (.03 + e[2]) ** 2 for e in f]); out[i] = (C[[e[1] for e in f]] * by[:, None]).sum(0) / by.sum()
        return out
    for k in (0, 1, 3):
        R, L = zone & (x < 0) & (kind == k), zone & (x > 0) & (kind == k); gain[R] = broad(L, V[R] * [-1, 1, 1], 26) / np.maximum(broad(R, V[R], 26), .02)
    gain = 1 + (np.clip(gain, .45, 1.12) - 1) * (ss(.27, .34, ax) * (x < 0))[:, None]; G = np.ones((h, w, 3), np.float32)
    for q, k in zip(uv.reshape(-1, 3, 2), gain[vi.reshape(-1, 3)]):
        if abs(k - 1).max() < .01 or (p := pixels(q, w, h, .12, 3)) is None: continue
        G[p[0], p[1]] = k[0] * (1 - p[2] - p[3]) + k[1] * p[2] + k[2] * p[3]
    px[..., :3] = np.clip(px[..., :3] * G, 0, 1)
def babka():
    """The taps on her bracers came out green."""
    r, g, b = col.T; m = (ax > .40) & (z > 1.02) & (z < 1.26) & (r - b > .12) & (g > r * .78); mask = np.zeros((h, w), bool)
    for q in uv.reshape(-1, 3, 2)[m[vi.reshape(-1, 3)].sum(1) >= 2]:
        if (p := pixels(q, w, h, .1, 2)) is not None: mask[p[0], p[1]] = True
    px[mask, :3] = np.clip(px[mask][:, :3].mean(1, keepdims=True) * np.array([1.35, 1.01, .54]), 0, 1)
def vnuchka():
    """Nothing to repair here: her face was done by face.py."""
def zhuchka():
    """Specks of the white coat got into the pelt and the kettlebell, black ones onto the tongue; iron and leather are too dark for an evening; the throat is as pink as the tongue."""
    r, g, b = col.T; light, warm, tris = col.mean(1), r - b, vi.reshape(-1, 3)
    pelt = (light < .42) & (warm > .055) & (z > .74) & (y > -.40); iron = (light < .40) & (warm < .13) & (z > .5) & (.496 * z - .868 * y < .90) & (y < -.18) & ~(pelt & (warm > .09)); tongue = (r - g > .22) & (y < -.55) & (ax < .09)
    def cover(m): return fill(m[tris].sum(1) >= 2)
    def fill(which):
        mask = np.zeros((h, w), bool)
        for q in uv.reshape(-1, 3, 2)[which]:
            if (p := pixels(q, w, h, .05, 1)) is not None: mask[p[0], p[1]] = True
        return mask
    rgb = px[..., :3]; tone = rgb.mean(-1); hair, wet, metal = cover(pelt), cover(tongue), cover(iron)
    bad = hair & (tone > .42); rgb[bad] = np.median(rgb[hair & ~bad], 0) * (.8 + .5 * (tone[bad] - .42))[:, None]
    bad = wet & (tone < .16); rgb[bad] = np.median(rgb[wet & ~bad], 0) * .8
    loose = cover(piece != np.bincount(piece).argmax()); bad = loose & (tone > .30); rgb[bad] = np.median(rgb[loose & ~bad], 0)
    low = (z < 1.026)[tris].sum(1); rgb[fill((low > 0) & (low < 3) & ((y > -.67) & (y < -.58) & (abs(x - .012) < .066) & (z > 1.0) & (z < 1.08))[tris].all(1))] = (.10, .03, .035)
    m = metal & ~hair; rgb[m] = np.clip(rgb[m] * (1 + .7 * ss(.50, .36, tone[m]))[:, None], 0, 1)  # the coat at the edge of the iron stays as it is
    return fill(((np.hypot(x - .01, z - .62) < .14) & (y < -.40) & (piece == np.bincount(piece).argmax()))[tris].all(1))  # the outline of the kettlebell is pressed into her chest
def koshka():
    """Black fur came out dark grey and turns brown in a low sun: all but her cloth, eyes and shackles is brought down to soot. Her fangs get lost in the shade of the muzzle, so they are painted bone white."""
    def cover(m):
        mask = np.zeros((h, w), bool)
        for q in uv.reshape(-1, 3, 2)[m[vi.reshape(-1, 3)].all(1)]:
            if (p := pixels(q, w, h, .05, 1)) is not None: mask[p[0], p[1]] = True
        return mask
    rgb = px[..., :3]; tone = rgb.mean(-1); red = rgb[..., 0] - rgb[..., 1]; iron = cover(piece != np.bincount(piece).argmax()); mouth = cover((ax < .055) & (z > 1.695) & (z < 1.755) & (y < -.15))
    fur = ((1 - ss(.08, .16, red)) * (1 - ss(.30, .42, tone)) * ~iron)[..., None]; fang = (mouth * ss(.27, .36, tone))[..., None]
    rgb[:] = rgb * (1 - fur) + tone[..., None] * np.array([.50, .49, .55]) * fur; rgb[:] = rgb * (1 - fang) + np.array([.93, .88, .74]) * fang
def myshka():
    """A white mouse came out pink and grey: all light skin that is not blushing goes white with a little blue in it. Nothing white is greener than it is red: the band shines onto the drawing only."""
    rgb = px[..., :3]; r, g, b = np.moveaxis(rgb, -1, 0); tone = rgb.mean(-1); white = (ss(.34, .46, tone) * ss(.17, .08, r - g))[..., None]
    chin = np.zeros((h, w), bool); own = (abs(x + .005) < .058) & (z > 1.583) & (z < 1.655) & (y < -.19)
    for q in uv.reshape(-1, 3, 2)[own[vi.reshape(-1, 3)].any(1)]:
        if (p := pixels(q, w, h, .05, 1)) is not None: chin[p[0], p[1]] = True
    k = chin * ss(.20, .30, tone) * ss(.17, .08, r - g); rgb *= (1 + k * np.clip(.80 / np.maximum(tone, .05) - 1, 0, 1.6) * .9)[..., None]; tone = rgb.mean(-1); white = np.maximum(white, k[..., None])  # a chin in the shade of black whiskers looks like a tongue
    pale = tone[..., None] * np.array([1.0, 1.0, 1.035]) * 1.06 * .75 + rgb * .27; rgb[:] = np.clip(rgb * (1 - white) + pale * white, 0, 1)
def krot():
    """Black fur came out grey. The lips under the snout and the glint in the painted eyes, which the spectacles cover, go black too."""
    rgb = px[..., :3]; r, g, b = np.moveaxis(rgb, -1, 0); tone = rgb.mean(-1); fur = (ss(.10, .05, r - b) * ss(.36, .26, tone))[..., None]
    rgb[:] = rgb * (1 - fur) + tone[..., None] * np.array([.62, .64, .74]) * fur; face = np.zeros((h, w), bool)
    own = (ax < .09) & (y > -.105) & (y < -.03) & ((z > 1.785) & (z < 1.845) & (y > -.092) | (abs(z - 1.915) < .022) & (ax > .037))
    for q in uv.reshape(-1, 3, 2)[own[vi.reshape(-1, 3)].any(1)]:
        if (p := pixels(q, w, h, .05, 1)) is not None: face[p[0], p[1]] = True
    m = face & (tone > .12) & ((abs(r - b) < .06) | (r < .55)); rgb[m] = np.array([.07, .07, .08])
def repka():
    """A turnip has no nipples: the skin round them grows over. What opens between the lips is dark."""
    gain = np.ones((n, 3)); flat = np.zeros((h, w), bool); G = np.ones((h, w, 3), np.float32); front = y < -.2
    for s in (1, -1):
        far = np.hypot(x - s * .24, z - 1.41); r, g, b = col.T; m = front & (far < .07); q = np.argmax(np.where(m, r - g, -1)); far = np.hypot(x - x[q], z - z[q])
        ring = front & (far > .035) & (far < .06); tone = np.median(col[ring], 0); k = (ss(.040, .018, far) * front)[:, None]; gain = gain * (1 + (np.clip(tone / np.maximum(col, .05), .6, 1.9) - 1) * k)
    for q, k in zip(uv.reshape(-1, 3, 2), gain[vi.reshape(-1, 3)]):
        if abs(k - 1).max() < .01 or (p := pixels(q, w, h, .12, 2)) is None: continue
        G[p[0], p[1]] = k[0] * (1 - p[2] - p[3]) + k[1] * p[2] + k[2] * p[3]; flat[p[0], p[1]] = True
    lips = (abs(above(WHO, V)) < 1.1) & (ax < .052) & (y < -.28)
    for q in uv.reshape(-1, 3, 2)[lips[vi.reshape(-1, 3)].all(1)]:
        if (p := pixels(q, w, h, 0, 0)) is not None: G[p[0], p[1]] = .22; flat[p[0], p[1]] = True
    px[..., :3] = np.clip(px[..., :3] * G, 0, 1); return flat
def gus():
    """White feathers came out as grey as a wet day: they are lifted and lose their yellow. The belt and what is dark stay, the beak is lit up."""
    rgb = px[..., :3]; r, g, b = np.moveaxis(rgb, -1, 0); tone = rgb.mean(-1); white = (ss(.38, .60, tone) * ss(.16, .08, r - b))[..., None]
    rgb[:] = np.clip(rgb * (1 - white) + (tone[..., None] * np.array([1.0, 1.0, 1.02]) * .7 + rgb * .3) * 1.12 * white, 0, 1); bill = np.zeros((h, w), bool)
    for q in uv.reshape(-1, 3, 2)[((z > 1.76) & (y < -.10))[vi.reshape(-1, 3)].all(1)]:
        if (p := pixels(q, w, h, .05, 1)) is not None: bill[p[0], p[1]] = True
    k = (bill * ss(.25, .40, r - b))[..., None]; rgb[:] = np.clip(rgb * (1 + k * np.array([.22, .34, .30])), 0, 1)  # an evening makes orange brown
def store(px, kind):
    o = bpy.data.images.new("o", w, h); o.pixels.foreach_set(px.ravel()); o.filepath_raw = painted(kind); o.file_format = "JPEG"; o.save(filepath=painted(kind), quality=95)
smooth = globals()[WHO](); store(px, "color")  # it may return pixels without small forms
if smooth is None: shutil.copyfile(at("normal.jpg"), painted("normal"))
else: bpy.data.images.load(at("normal.jpg")).pixels.foreach_get(q := np.empty(w * h * 4, np.float32)); q = q.reshape(h, w, 4); q[smooth, :3] = (.5, .5, 1); store(q, "normal")
