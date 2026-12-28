# 2. Vnuchka: which bone moves what, from the braid down her back to the record book on her belt, and the numbers of her stance. Everything is measured on this one mesh.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import numpy as np
from body import *
from skeleton import hands
JOINTS, TIPS = hands(theirs); SCALE = .93
JOINTS.update({"hips": (0, .02, 1.02), "spine": (0, .02, 1.17), "chest": (0, .03, 1.35), "neck": (0, .06, 1.71), "head": (0, .045, 1.79), "jaw": (0, .01, 1.825)})
for s, side, t in (("L", "Left", 1), ("R", "Right", -1)):
    JOINTS.update({"clav" + s: (t * .06, .05, 1.62), "arm" + s: (t * .275, .07, 1.575)})
    JOINTS.update({k + s: theirs[side + v] for k, v in (("fore", "ForeArm"), ("hand", "Hand"), ("thigh", "UpLeg"), ("shin", "Leg"), ("foot", "Foot"))})
REST = {k: game(JOINTS[k]) * SCALE for k in ("hips", "spine", "chest", "neck", "head", "clavL", "armL", "thighL", "shinL", "footL")}
stance = Stance(JOINTS, TIPS, REST, scale=SCALE, arm=1.10, palm=1.12, nod=0)
# --- what is what
r, g, b = col.T; light = col.mean(1); arm = W0[:, arms].sum(1); warm = r - b
hair = smooth(((light > .50) & (warm < .16) & ((z > 1.86) & (y > -.045) | (y > .10) & (z > 1.24)) & (ax < .13)).astype(float), 1)
face = ss(1.735, 1.755, z) * ss(.12, .10, y) * ss(.115, .10, ax) * (light > .30) * (warm > .06)
skin = smooth(np.maximum(((arm > .5) & (z > 1.265) & (z < 1.50) & (ax > .20) & (warm > .10) | (ax > .38) & (z < 1.07) & (arm > .5)).astype(float), face * (1 - hair)), 1)
V[:, 1] += np.clip(-.066 - y, 0, None) * .3 * ss(.026, .014, ax) * ss(1.825, 1.838, z) * ss(1.885, 1.87, z)  # the nose came out a third too long
# --- weights
W, near, rest = limbs(1.37, (ax > .42) & (abs(z - .95) < .03), np.interp(z, [1.37, 1.45, 1.60, 1.70], [.235, .235, .215, .20]), groin=(1.12, .86))
# the head ends at the collar; the braid leaves it slowly and lies down on the back
back = np.maximum(hair, ss(.13, .15, y) * (z > 1.76)) * (y > .08); collar = (light < .42) & (warm < .10) & (z < 1.80) & (hair < .3)
head = np.where(back > .3, ss(1.60, 1.84, z), ss(1.735, 1.79, z)) * np.where(collar, .35, 1)
W = trunk(W, rest, near, waist=(1.08, 1.20), ribs=(1.32, 1.50), head=head, clav=ss(.09, .26, ax) * ss(1.40, 1.58, z) * .8 * (1 - back), neck=ss(1.66, 1.74, z) * ss(.16, .08, ax) * .6)
# iron, leather and paper do not bend: each piece moves as one
def stiff(m, w): W[:] = W * (1 - m[:, None]) + w[None] * m[:, None]
for s, side in (("L", x > 0), ("R", x < 0)): stiff(ss(.31, .34, ax) * ss(1.05, 1.08, z) * ss(1.275, 1.245, z) * side * near, one(**{"fore" + s: 1}))
stiff(((np.hypot(x - .01, z - 1.24) < .085) & (y < -.15)).astype(float), one(spine=1))  # the plate on her belt
stiff(((np.hypot(x, z - 1.26) < .055) & (y > .14)).astype(float), one(spine=1))  # the nut on the braid
book = (x > .085) & (x < .31) & (z > .97) & (z < 1.215) & (y < np.interp(z, [.97, 1.21], [-.12, -.11])) & ~near
stiff(smooth(book.astype(float), 1), one(hips=.6, thighL=.4))
jaw(W, ss(1.815, 1.806, z) * ss(1.745, 1.765, z) * ss(-.01, -.05, y) * ss(.08, .05, ax) * .9)  # lower lip and chin
P = stance.pose(W)
# --- out
flesh = skin * np.clip(W[:, arms].sum(1), 0, 1) * (W[:, hand].sum(1) < .5) * (z > 1.25); rough = smooth(np.where(hair > .5, .7, np.clip(surface[:, 1], .3, .95)) * (1 - skin) + .55 * skin, 1)
# the neck and the collar are lit together with the face, or they turn into a black hole between the chin and the cape
part = np.where((W[:, BID["head"]] + W[:, BID["jaw"]] > .5) | (z > 1.655) & (np.hypot(x, y - .05) < .125) & (y < .14) & ((r - g < .10) | (light > .35)), 1, 0)
save(P, W, stance, np.stack([flesh, rough, skin], 1), np.zeros(n), part, ("body", "head"),
     dict(eyes=eyes(stance, -.0035, .0345, 1.877, .0034, [.0118, .0050, .0064], .06), headc=stance.spot((0, .02, 1.88)), boot=[.12, .20]))
