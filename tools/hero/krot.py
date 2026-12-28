# 2. Krot: which bone moves what, from the snout to the claws, and the numbers of the stance. Everything is measured on this one mesh.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import numpy as np
from body import *
from skeleton import hands
JOINTS, TIPS = hands(theirs); SCALE = .93
JOINTS.update({"hips": (0, .03, .86), "spine": (0, .05, 1.02), "chest": (0, .06, 1.28), "neck": (0, .05, 1.70), "head": (0, .035, 1.80), "jaw": (0, -.03, 1.825)})
for s, side, t in (("L", "Left", 1), ("R", "Right", -1)):
    JOINTS.update({"clav" + s: (t * .10, .05, 1.60), "arm" + s: (t * .40, .045, 1.54), "fore" + s: (t * .545, .05, 1.20), "hand" + s: (t * .645, -.05, .895)})
    JOINTS.update({"thigh" + s: (t * .205, .01, .74), "shin" + s: (t * .235, .0, .43), "foot" + s: theirs[side + "Foot"]})
REST = {k: game(JOINTS[k]) * SCALE for k in ("hips", "spine", "chest", "neck", "head", "clavL", "armL", "thighL", "shinL", "footL")}
# --- what is what
r, g, b = col.T; light = col.mean(1); cloth = smooth((r > g * 3.2).astype(float), 1) * (ax < .42) * (z > .38) * (z < 1.10); claw = smooth(((light > .55) & (r - g < .14)).astype(float), 1)
for k in TIPS:  # a finger ends where its claw does
    own = np.flatnonzero((claw > .5) & (W0[:, BID[k[:-1] + "2" + k[-1]]] > .5) & (z > .3)); TIPS[k] = V[own[np.argmax(np.linalg.norm(V[own] - JOINTS[k[:-1] + "2" + k[-1]], axis=1))]]
stance = Stance(JOINTS, TIPS, REST, scale=SCALE, arm=1.0, palm=1.0, nod=0)
snout = (y < -.082) & (z > 1.722) & (ax < .06); black = ss(.10, .05, r - b) * ss(.34, .24, light)
# --- weights
W, near, rest = limbs(1.20, (ax > .55) & (abs(z - .9) < .04), np.interp(z, [1.20, 1.35, 1.50, 1.62, 1.72], [.375, .355, .350, .32, .30]), groin=(.80, .57))
W = trunk(W, rest, near, waist=(.94, 1.16), ribs=(1.18, 1.42), head=np.maximum(ss(1.735, 1.85, z), snout), clav=ss(.10, .32, ax) * ss(1.36, 1.60, z) * .8, neck=ss(1.64, 1.77, z) * ss(.27, .10, ax) * .7)
jaw(W, ss(1.822, 1.812, z) * ss(1.765, 1.78, z) * ss(-.035, -.06, y) * ss(.055, .035, ax) * ~snout * .8)
P = stance.pose(W)
print("HEAD", int((W[:, BID["head"]] > .5).sum()), "SNOUT", int(snout.sum()), "CLOTH", int((cloth > .5).sum()), "CLAW", int((claw > .5).sum()))
# --- out
skin = 1 - cloth; flesh = skin * np.clip(W[:, arms].sum(1), 0, 1) * (W[:, hand].sum(1) < .5) * (z > .92); own = np.clip(surface[:, 1], .3, .95)
wet = black * ss(1.86, 1.76, z); rough = smooth(own * (1 - wet) + .36 * wet, 1)  # the plush of the head is dry, the rest looks oiled
lens = [dict(c=stance.spot((t * .061, -.095, 1.905)), r=[.028, .028, .01], tilt=0) for t in (1, -1)]
save(P, W, stance, np.stack([flesh, rough, skin], 1), np.zeros(n), np.zeros(n, int), ("body",), dict(eyes=lens, headc=stance.spot((0, .03, 1.88)), hold=[.308, -.233, .145]))  # where the claws of thumb and index meet, from the wrist: along the forearm, to the back of the hand, to the thumb
