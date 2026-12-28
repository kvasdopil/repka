# 2. Repka: which bone moves what, from the crown to the toes, and the numbers of her stance. Everything is measured on this one mesh.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import numpy as np
from body import *
from skeleton import hands
from slit import above
JOINTS, TIPS = hands(theirs); SCALE = .93
JOINTS.update({"hips": (0, -.03, 1.04), "spine": (0, -.04, 1.20), "chest": (0, .0, 1.38), "neck": (0, -.02, 1.64), "head": (0, -.13, 1.69), "jaw": (0, -.18, 1.70)})
for s, side, t in (("L", "Left", 1), ("R", "Right", -1)):
    JOINTS.update({"clav" + s: (t * .10, .02, 1.61), "arm" + s: (t * .39, .012, 1.578)})
    JOINTS.update({k + s: theirs[side + v] for k, v in (("fore", "ForeArm"), ("hand", "Hand"), ("thigh", "UpLeg"), ("shin", "Leg"), ("foot", "Foot"))})
REST = {k: game(JOINTS[k]) * SCALE for k in ("hips", "spine", "chest", "neck", "head", "clavL", "armL", "thighL", "shinL", "footL")}
stance = Stance(JOINTS, TIPS, REST, scale=SCALE, arm=1.04, palm=1.08, nod=0)
# --- what is what
r, g, b = col.T; cloth = smooth(((r - g > .20) & (z > .72) & (z < 1.16) & (ax < .36)).astype(float), 1)
# --- weights
W, near, rest = limbs(1.28, (ax > .50) & (abs(z - 1.0) < .03), np.interp(z, [1.28, 1.45, 1.60, 1.72], [.305, .325, .31, .27]), groin=(1.10, .84))
# the face is a mask in the front of the bulb, and the bulb round it belongs to the chest: she has no neck at all
head = ss(-.17, -.225, y) * ss(.125, .088, ax) * ss(1.597, 1.625, z) * ss(1.88, 1.80, z)
W = trunk(W, rest, near, waist=(1.08, 1.22), ribs=(1.24, 1.42), head=head, clav=ss(.12, .32, ax) * ss(1.40, 1.58, z) * .8, neck=0)
jaw(W, ss(1.05, -1.05, above("repka", V)) * ss(-.20, -.25, y) * ss(.085, .05, ax))  # what is under the slit: the lower lip and the chin
P = stance.pose(W)
# --- out
skin = (1 - cloth) * ss(1.905, 1.885, z); flesh = skin * np.clip(W[:, arms].sum(1), 0, 1) * (W[:, hand].sum(1) < .5) * (z > 1.15)
rough = smooth(np.clip(surface[:, 1], .3, .95) * np.where(cloth > .5, 1.2, .95), 1).clip(0, 1)  # the root is waxy, the rag is not; the stalks on the crown are no flesh
save(P, W, stance, np.stack([flesh, rough, skin], 1), np.zeros(n), np.zeros(n, int), ("body",),  # a face of another material would have a rim round it
     dict(eyes=eyes(stance, -.002, .0517, 1.747, .004, [.0175, .0072, .0095], .15), headc=stance.spot((0, -.14, 1.75)), crown=stance.spot((0, -.01, 1.915), "chest")))
