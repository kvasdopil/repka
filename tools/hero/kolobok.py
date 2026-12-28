# 2. Kolobok: a stiff ball with two arms and a face. The generator gives a skeleton to nobody without legs, so his joints are measured on this one mesh; he stands as he was drawn.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import numpy as np
from beast import Stand, heat
from body import *
from teeth import edges
throat = np.load(at("points.npz"))["throat"]
FLAT = .92  # a ball is drawn and generated taller than it is wide
# --- joints: the left arm, the right one is its mirror. The ball turns round its middle, the face slides along it. He has no legs, but the poses ask where they are
LEFT = {"clav": (.330, -.005, .772), "arm": (.378, -.007, .774), "fore": (.578, .050, .618), "hand": (.706, -.040, .299),
        "thumb0": (.672, -.172, .286), "thumb1": (.641, -.202, .242), "thumb2": (.627, -.221, .194), "index0": (.742, -.168, .181), "index1": (.729, -.180, .101), "index2": (.701, -.182, .049),
        "middle0": (.764, -.106, .181), "middle1": (.765, -.114, .090), "middle2": (.725, -.117, .030), "ring0": (.769, -.032, .173), "ring1": (.764, -.045, .090), "ring2": (.728, -.051, .030),
        "pinky0": (.748, .026, .173), "pinky1": (.738, .025, .093), "pinky2": (.715, .019, .049), "thigh": (.14, 0, .40), "shin": (.15, -.03, .20), "foot": (.16, 0, .02)}
TIPS = {"thumb": (.619, -.232, .148), "index": (.692, -.183, .021), "middle": (.720, -.118, .005), "ring": (.722, -.053, .007), "pinky": (.707, .014, .027)}
JOINTS = {"hips": (0, 0, .51), "spine": (0, 0, .51), "chest": (0, 0, .51), "neck": (0, 0, .66), "head": (0, 0, .70), "jaw": (.03, -.17, .60)}
for s, t in (("L", 1), ("R", -1)): JOINTS.update({k + s: (t * q[0], *q[1:]) for k, q in LEFT.items()})
ends = {k + s: np.array(q) * (t, 1, 1) for k, q in TIPS.items() for s, t in (("L", 1), ("R", -1))}
stand = Stand(JOINTS); stiff = [k for k in BONES if k in ("hips", "spine", "neck", "head", "jaw") or k.startswith(("clav", "thigh", "shin", "foot"))]
W = heat(stand, {"chest": (0, 0, .95), **{f"{k[:-1]}2{k[-1]}": q for k, q in ends.items()}, **{"hand" + s: JOINTS["middle0" + s] for s in "LR"}}, skip=stiff)
print("COLD", int((W.sum(1) < .01).sum()))
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
# --- the ball is stiff below the shoulders: it does not follow an arm that hangs next to it
ball = (np.hypot(np.hypot(x, y) / .455, (z - .51) / .525) < 1.04) & (z < .66) & (W[:, BID["chest"]] > .35); own = smooth(ball.astype(float), 3)[:, None]; W = W * (1 - own) + one(chest=1) * own
# where the shoulder grows out of the ball the arm begins at once, or a raised arm lifts the crown with it
arm = 1 - W[:, BID["chest"]]; much = smooth(ss(.30, .85, arm), 2, .5); W[:, BID["chest"]] = 0; W *= (much / np.maximum(arm, 1e-6))[:, None] * (arm > .02)[:, None]; W[:, BID["chest"]] = 1 - W.sum(1)
# --- the face is a mask that slides on the ball, the lower lip and the chin open it
aside = abs(x - .03); over, under = edges("kolobok", x); peg = piece != np.bincount(piece).argmax(); upper = np.array([z[piece == p].mean() for p in range(piece.max() + 1)])[piece] > .578
mask = ss(.40, .22, aside) * ss(.42, .55, z) * ss(1.0, .86, z) * (y < 0); mask = np.where(peg | throat, 1, mask) * W[:, BID["chest"]]; W[:, BID["chest"]] -= mask; W[:, BID["head"]] += mask
low = ss(over + .001, under - .001, z) * ss(.155, .085, aside) * ss(.40, .52, z) * (y < -.15); jaw(W, np.where(peg, ~upper, np.where(throat, low, smooth(low, 1, .8) * (z < over))))
# --- rounder: the ball is pressed together, the arms come down with their shoulders
arm = W[:, [i for i in arms if not BONES[i].startswith("clav")]].sum(1); drop = (1 - FLAT) * LEFT["arm"][2]
P = np.stack([x, y, z * (1 - (1 - FLAT) * (1 - arm)) - drop * arm], 1)
def down(k, q): return (q[0], q[1], q[2] - drop if BID[k] in arms else q[2] * FLAT)
stand = Stand({k: down(k, q) for k, q in JOINTS.items()}); stand.tips = {k: game(np.array(q) - (0, 0, drop)) for k, q in ends.items()}
# --- out
r, g, b = col.T; cloth = smooth(((r - g > .22) & (g < .16) & (z > .27) & (z < .46) & (ax > .5)).astype(float), 1); crumb = ss(.42, .55, g) * (1 - cloth) * ~peg
flesh = arm * (W[:, hand].sum(1) < .5) * (1 - cloth); rough = np.where(peg, .34, np.where(throat, .5, smooth(np.clip(surface[:, 1], .5, .95) * (1 + .5 * crumb) + .2 * cloth, 1))).clip(0, 1); skin = .35 * (1 - cloth) * (1 - .7 * crumb) * ~peg  # bread is no flesh: less of the red that light finds in a body
socket = np.hypot(abs(x - .017) - .103, z - .77) + 9 * (y > -.2); dark = np.where(peg, .3, np.where(throat, 1, (1 - .75 * ss(.085, .045, socket)) * (1 - .6 * crumb)))  # teeth, eyes and the crumb deep in a cut are not lost in the shade
look = eyes(stand, .017, .103, .770, .006, [.030, .0125, .016], .12)
for e in look: e["c"][1] *= FLAT
save(game(P), W, stand, np.stack([flesh, rough, skin], 1), np.zeros(n), np.zeros(n, int), ("body",), dict(eyes=look, headc=[.03, .70 * FLAT, 0]), dark)
print("SCULPT kolobok", "crumb", round(crumb.mean(), 3), "cloth", round(cloth.mean(), 3), "colour", np.round(np.median(col[~peg], 0), 2), "rough", np.round(np.percentile(surface[:, 1], [5, 50, 95]), 2), "size", np.round(np.ptp(P[arm < .1], axis=0), 3), "low", round(P[arm < .1][:, 2].min(), 3))
