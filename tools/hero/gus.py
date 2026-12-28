# 2. Gus: which bone moves what, from the beak to the webbed feet, and the numbers of the stance. Everything is measured on this one mesh.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import numpy as np
from body import *
from skeleton import hands
JOINTS, TIPS = hands(theirs); SCALE = .93
JOINTS.update({"hips": (0, -.03, .92), "spine": (0, -.03, 1.12), "chest": (0, .02, 1.34), "neck": (0, .04, 1.66), "head": (0, .01, 1.80), "jaw": (0, -.085, 1.834)})
for s, side, t in (("L", "Left", 1), ("R", "Right", -1)):
    JOINTS.update({"clav" + s: (t * .10, .04, 1.60), "arm" + s: (t * .41, .035, 1.55), "thigh" + s: (t * .165, -.045, .85), "shin" + s: (t * .232, -.060, .44)})  # the knee stands in front of the line from the hip to the foot: a pose turns the thigh by that
    JOINTS.update({k + s: theirs[side + v] for k, v in (("fore", "ForeArm"), ("hand", "Hand"), ("foot", "Foot"))})
REST = {k: game(JOINTS[k]) * SCALE for k in ("hips", "spine", "chest", "neck", "head", "clavL", "armL", "thighL", "shinL", "footL")}
stance = Stance(JOINTS, TIPS, REST, scale=SCALE, arm=1.0, palm=1.0, nod=0)
# --- what is what
r, g, b = col.T; light = col.mean(1); horn = smooth((r > b * 2.2).astype(float), 1); belt = (z > .95) & (z < 1.13) & (ax < .24); bill = horn * (z > 1.7); feather = (1 - horn) * ~belt
# --- weights
W0[(z > .72) & (z < .985) & (y > np.interp(z, [.72, .78, .88, .98], [.155, .135, .09, .06])) & (ax < .26)] = one(hips=1)  # the tail stays behind when a leg goes forward
W, near, rest = limbs(1.225, (ax > .5) & (abs(z - .95) < .04), np.interp(z, [1.22, 1.30, 1.40, 1.50, 1.60, 1.72], [.395, .37, .355, .345, .30, .26]), groin=(.95, .74))
# the skull ends on a slope from the throat to the nape; below it the neck is short, thick and soft
skull = np.maximum(ss(-.05, .05, z - 1.79 - .26 * y), (y < -.11) & (z > 1.76))
W = trunk(W, rest, near, waist=(1.12, 1.26), ribs=(1.26, 1.44), head=skull, clav=ss(.12, .34, ax) * ss(1.36, 1.58, z) * .8, neck=ss(1.62, 1.76, z) * ss(.26, .12, ax) * .8)
# the lower half of the beak with the tongue: what is under the gap, lower at the edges than in the middle
gap = [np.interp(-y, [.112, .135, .147, .170, .202, .230, .256, .290], k) for k in ((1.834, 1.838, 1.840, 1.840, 1.830, 1.820, 1.812, 1.806), (1.834, 1.828, 1.826, 1.826, 1.824, 1.820, 1.812, 1.806))]
W[:, BID["head"]] += W[:, BID["neck"]] * ((y < -.11) & (z > 1.76)); W[(y < -.11) & (z > 1.76), BID["neck"]] = 0
jaw(W, (z < np.where(ax < .04, *gap)) * (z > 1.76) * (ax < .075) * ss(-.075, -.125, y))
P = stance.pose(W)
print("HEAD", int((W[:, BID["head"]] > .5).sum()), "JAW", int((W[:, BID["jaw"]] > .5).sum()), "HORN", int((horn > .5).sum()))
# --- out
flesh = np.clip(W[:, arms].sum(1), 0, 1) * (W[:, hand].sum(1) < .5) * (z > 1.05); own = np.clip(surface[:, 1], .3, .95); own = np.where(feather > .5, np.maximum(own, .78), own); rough = smooth(own * (1 - bill) + .52 * bill, 1)  # the feathers are dry: what is stretched at the armpit would glitter
ball = [dict(c=stance.spot((t * .0525, -.0965, 1.910)), r=[.0135, .0118, .008], tilt=t * .1, turn=t * 1.12) for t in (1, -1)]  # they look aside, as a bird's do
save(P, W, stance, np.stack([flesh, rough, .35 * feather + .6 * horn * ~belt], 1), np.zeros(n), np.zeros(n, int), ("body",), dict(eyes=ball, headc=stance.spot((0, -.06, 1.88))), smooth(.8 - .45 * skull, 1))  # the brow would leave the face in the dark
