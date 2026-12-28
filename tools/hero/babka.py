# 2. Babka: which bone moves what, from the pans on her shoulders to the apron, and the numbers of her stance. Everything is measured on this one mesh.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import numpy as np
from mathutils import Vector
from body import *
from skeleton import hands
JOINTS, TIPS = hands(theirs); SCALE = .93
JOINTS.update({"hips": (0, .02, 1.02), "spine": (0, .03, 1.17), "chest": (0, .03, 1.34), "neck": (0, .05, 1.70), "head": (0, .02, 1.785), "jaw": (0, -.02, 1.81)})
for s, side, t in (("L", "Left", 1), ("R", "Right", -1)):
    JOINTS.update({"clav" + s: (t * .06, .04, 1.60), "arm" + s: (t * .30, .06, 1.56), "fore" + s: (t * .405, .065, 1.285)})
    JOINTS.update({"hand" + s: theirs[side + "Hand"], "thigh" + s: theirs[side + "UpLeg"], "shin" + s: theirs[side + "Leg"], "foot" + s: theirs[side + "Foot"]})
REST = {k: game(JOINTS[k]) * SCALE for k in ("hips", "spine", "chest", "neck", "head", "clavL", "armL", "thighL", "shinL", "footL")}
stance = Stance(JOINTS, TIPS, REST, scale=SCALE, arm=1.14, palm=1.12, nod=0)
# --- what is what
r, g, b = col.T; light = col.mean(1); arm = W0[:, arms].sum(1)
pan = smooth(((z > 1.55) & (ax > .135) & (light < .30) & (r - b < .10) & (r < .36)).astype(float), 3); pan = np.maximum(pan, ((z > 1.80) & (ax > .20)).astype(float))
face = ss(1.745, 1.775, z) * ss(.03, .0, y) * ss(.105, .085, ax) * ((r - g < .22) & (z < 1.955))
skin = smooth(np.maximum(((arm > .5) & (z > 1.245) & (ax > .27) & (z < 1.60) | (ax > .36) & (z < 1.045)).astype(float) * (1 - ss(.3, .6, pan)), np.maximum(face, cap == 1)) * (cap > -1), 1)
hair = smooth(((light > .42) & (abs(r - b) < .10) & (z > 1.55) & (y < .10) & (ax > .075) & (ax < .17)).astype(float), 1) * (1 - skin)
# --- weights
W, near, rest = limbs(1.30, (ax > .42) & (abs(z - .95) < .03), np.interp(z, [1.30, 1.45, 1.60, 1.70], [.315, .285, .25, .23]), groin=(1.14, .86))
# the head ends at the collar; braids and the tail of the scarf leave it slowly and lie down on the chest
braid = np.maximum(hair, ss(.07, .12, ax) * ss(.17, .15, ax) * (z < 1.80) * (y < 0)); head = np.where(braid > .3, ss(1.60, 1.84, z), ss(1.735, 1.79, z))
head = np.where((y > .08) & (z < 1.85), ss(1.66, 1.86, z), head) * (1 - ss(.2, .6, pan))
W = trunk(W, rest, near, waist=(1.08, 1.22), ribs=(1.24, 1.42), head=head, clav=ss(.10, .28, ax) * ss(1.38, 1.56, z) * .8, neck=ss(1.66, 1.74, z) * ss(.18, .08, ax) * .6)
# an apron hangs from the belt and goes with both thighs exactly as much as the trousers under it do, or they would come through
hull = tree(V); under = np.zeros(n)
for i in np.flatnonzero((z > .42) & (z < 1.12) & (ax < .36) & (y < .02) & ~near): under[i] = hull.ray_cast(Vector(V[i]) + Vector((0, -.004, 0)), Vector((0, -1, 0)), .30)[0] is not None
apron = ss(-.10, -.15, y) * ss(.42, .46, z) * ss(1.12, 1.06, z) * (1 - near) * (1 - under); tails = ss(.10, .16, y) * ss(.46, .50, z) * ss(1.12, 1.04, z) * (1 - near) * (light > .30)
rows = np.linspace(.44, 1.12, 18); held = np.array([W[m][:, BID["hips"]].mean() if (m := (under > 0) & (abs(z - q) < .04)).any() else np.nan for q in rows]); ok = ~np.isnan(held)
hips = np.where(y > 0, .25 + .75 * ss(.70, 1.04, z), np.interp(z, rows, np.interp(rows, rows[ok], held[ok]))); left = ss(-.20, .20, x)
cloth = np.zeros_like(W); cloth[:, BID["hips"]] = hips; cloth[:, BID["thighL"]] = (1 - hips) * left; cloth[:, BID["thighR"]] = (1 - hips) * (1 - left)
V[:, 1] += .035 * smooth(under, 1) * (under > 0) * ss(1.12, 1.02, z); k = np.clip(apron + tails, 0, 1)[:, None]; W = W * (1 - k) + cloth * k
# iron and wood do not bend: each piece moves as one
def stiff(m, w): W[:] = W * (1 - m[:, None]) + w[None] * m[:, None]
for s, side in (("L", x > 0), ("R", x < 0)):
    stiff(ss(.3, .7, pan) * side, one(**{"clav" + s: .62, "arm" + s: .20, "chest": .18}))
    stiff(ss(.36, .39, ax) * ss(1.03, 1.07, z) * ss(1.265, 1.225, z) * side, one(**{"fore" + s: 1}))
stiff(((np.hypot(x, z - 1.19) < .115) & (y < -.24)).astype(float), one(hips=.6, spine=.4))  # the lid on her belt
for k in np.unique(piece):
    m = piece == k
    if k != np.bincount(piece).argmax(): stiff(m.astype(float), one(**{"hips": .8, "thigh" + ("L" if x[m].mean() > 0 else "R"): .2}))
jaw(W, ss(1.822, 1.812, z) * ss(1.735, 1.76, z) * ss(-.03, -.07, y) * ss(.10, .07, ax) * .9)  # lower lip and chin
P = stance.pose(W)
# --- out
flesh = skin * np.clip(W[:, arms].sum(1), 0, 1) * (W[:, hand].sum(1) < .5) * (z > 1.25); rough = smooth(np.clip(surface[:, 1], .25, .95) * (1 - skin) + .55 * skin, 1)
save(P, W, stance, np.stack([flesh, rough, skin], 1), np.zeros(n), np.where(W[:, BID["head"]] + W[:, BID["jaw"]] > .5, 1, 0), ("body", "head"),
     dict(eyes=eyes(stance, -.0045, .0350, 1.879, .0034, [.0122, .0053, .0066], .12), headc=stance.spot((0, -.02, 1.88)), boot=[.10, .20]), dark=1 - np.where(cap < 0, .9, .6) * smooth(cap != 0, 1))
