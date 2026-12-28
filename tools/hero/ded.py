# 2. Ded: what is skin, pelt, hair and beard, which bone moves what, and the numbers of his stance. Everything is measured on this one mesh.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import numpy as np
from body import *
from skeleton import hands
JOINTS, TIPS = hands(theirs)
JOINTS.update({"hips": (0, .02, .84), "spine": (0, .04, 1.0), "chest": (0, .07, 1.22), "neck": (0, .06, 1.66), "head": (0, .0, 1.77), "jaw": (0, -.03, 1.80),
               "clavL": (.06, .06, 1.57), "clavR": (-.06, .06, 1.57), "armL": (.335, .097, 1.575), "armR": (-.335, .097, 1.575),  # under the top of the deltoid
               "thighL": (.15, .03, .80), "shinL": (.262, .012, .46), "footL": (.297, .055, .13), "thighR": (-.15, .02, .80), "shinR": (-.272, -.035, .46), "footR": (-.318, .005, .13),
               "handL": theirs["LeftHand"], "handR": theirs["RightHand"]})
# the generator put the elbows too far back, a measurement on the skin too far forward
JOINTS["foreL"] = (theirs["LeftForeArm"] + (.478, .075, 1.215)) / 2; JOINTS["foreR"] = (theirs["RightForeArm"] + (-.478, .078, 1.215)) / 2
REST = {"hips": (0, .78, 0), "spine": (0, .93, -.03), "chest": (0, 1.135, -.055), "neck": (0, 1.545, -.05), "head": (0, 1.690, .034),
        "clavL": (.056, 1.46, -.05), "armL": (.313, 1.465, -.082), "thighL": (.142, .745, -.025), "shinL": (.247, .428, .006), "footL": (.284, .121, -.03)}
stance = Stance(JOINTS, TIPS, REST, scale=.93, arm=1.05, palm=1.16, nod=11)
# --- what is what
r, g, b = col.T; warm = r - b; green = g / np.maximum(r, 1e-3); grey = (green > .78) & (b / np.maximum(r, 1e-3) > .64)
bracer = (z > .955) & (z < 1.215) & (ax > .34); arm = W0[:, arms].sum(1)
bare = (z > 1.235) & (z < 1.75) | (ax > .34) & (z < .955) & (arm > .5) | (ax > .36) & (z > 1.215)
# his tattoos are as dark as the pelt, so where the pelt lies is measured, not guessed by colour
cape = (z > 1.27) & (y > np.interp(z, [1.25, 1.41, 1.55, 1.69, 1.80], [.23, .18, .10, .02, -.12])) & ((ax > .16) | (y > .13))
paws = (ax > .105) & (ax < .285) & (z > 1.335) & (z < 1.70) & (y < -.10); over = (ax > .15) & (z > 1.64) & (z < 1.86); cape = np.where(cap == 0, cape, cap == -2)
pelt = smooth(((cape | paws | over) & ~(grey & (ax < .19) & (z > 1.5))).astype(float), 2)
face = ss(1.80, 1.82, z) * ss(-.09, -.11, y) * ss(.085, .06, ax) * (warm > .16)
skin = np.maximum(smooth((bare & ~grey & ((z > 1.235) | (green < .69))).astype(float) * (1 - ss(.3, .5, pelt)), 2), face)
hair = smooth(((z > 1.60) & ((ax < .16) & (y < .02) & ((green > .74) | (z < 1.72)) & ~((z > 1.83) & (green < .74)) | (z > 1.88) & (green > .7))).astype(float), 2); skin = skin * (1 - hair)
beard = ss(-.06, -.10, y) * ss(.17, .12, ax) * ss(1.50, 1.56, z) * (hair > .3)
# --- weights
W, near, rest = limbs(1.29, (ax > .5) & (abs(z - .9) < .03), np.interp(z, [1.29, 1.45, 1.60, 1.70], [.345, .315, .27, .24]) + .03 * ss(.3, .7, pelt), less=.25 * ss(.3, .7, pelt), groin=(.98, .70))  # the generator hung his belt and belly on the thighs: in the splits they pulled the waist into a point
w = W0 / W0.sum(1, keepdims=True); head = np.maximum(w[:, BID["head"]] + w[:, BID["neck"]] * .5, beard * (.35 + .65 * ss(1.56, 1.74, z)))
head = np.maximum(head, ss(1.78, 1.84, z)); head *= ss(.20, .12, y + (1.9 - z) * .3); head *= ss(.24, .15, ax) * (1 - ss(.35, .65, pelt) * ss(1.86, 1.80, z))
W = trunk(W, rest, near, waist=(.92, 1.08), ribs=(1.12, 1.30), head=head, clav=ss(.10, .30, ax) * ss(1.30, 1.50, z) * .8, neck=ss(1.64, 1.74, z) * ss(.22, .1, ax) * .6)
jaw(W, beard * ss(1.845, 1.80, z) * ss(1.55, 1.68, z) * .8)  # the mouth is under the moustache: the beard drops when he roars
# cut off from his arms, the sides of the pelt would stand out like wings when he lifts them: they lie closer to his back
V[:, 0] -= np.sign(x) * np.maximum(ax - .25, 0) * .65 * ss(0, .16, below) * np.maximum(smooth(pelt, 1), cap == -2) * (1 - near) * ss(.10, .20, y)
P = stance.pose(W)
# the scruff of the pelt lay as high as his ears
P[:, 1] -= .035 * ss(1.60, 1.70, P[:, 1]) * ss(.25, .5, smooth(pelt, 4)) * ss(.06, .12, abs(P[:, 0])) * (1 - W[:, BID["head"]])
# --- out
flesh = skin * np.clip(W[:, arms].sum(1) + W[:, BID["chest"]] * .8, 0, 1) * (W[:, hand].sum(1) < .5) * ss(1.2, 1.28, z)
rough = smooth(np.where(pelt > .5, .95, np.where(hair > .5, .8, np.where(bracer, .62, .84))) * (1 - skin) + .52 * skin, 1)
part = np.where(W[:, BID["head"]] + W[:, BID["jaw"]] > .5, 1, 0); bear = (x < -.13) & (x > -.37) & (z > 1.56) & (z < 1.90) & (y < -.03); part[(part == 0) & (pelt > .5) & ~bear] = 2
np.savez(at("masks.npz"), skin=skin, pelt=pelt)
save(P, W, stance, np.stack([flesh, rough, skin], 1), beard * ss(1.79, 1.74, z), part, ("body", "head", "pelt"),
     dict(eyes=eyes(stance, .0055, .0305, 1.8785, .0066, [.0128, .0050, .0064], .10), headc=stance.spot((.008, -.03, 1.87)), throat=stance.spot((.008, -.02, 1.74)), boot=[.12, .20]), dark=1 - .6 * smooth(cap != 0, 1))
