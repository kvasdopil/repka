# 2. Myshka: which bone moves what, from the ears to the end of the tail, and the numbers of the stance. Everything is measured on this one mesh.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import numpy as np
from body import *
from skeleton import hands
from tail import Line, bend, hang
JOINTS, TIPS = hands(theirs); SCALE = .93
JOINTS.update({"hips": (0, -.02, .86), "spine": (0, -.03, 1.0), "chest": (0, .0, 1.24), "neck": (0, .02, 1.69), "head": (0, -.055, 1.755), "jaw": (0, -.15, 1.70)})
for s, side, t in (("L", "Left", 1), ("R", "Right", -1)):
    JOINTS.update({"clav" + s: (t * .10, .06, 1.58), "arm" + s: (t * .42, .07, 1.52), "fore" + s: (t * .55, .08, 1.12), "hand" + s: (t * .622, -.087, .727)})
    JOINTS.update({k + s: theirs[side + v] for k, v in (("thigh", "UpLeg"), ("shin", "Leg"), ("foot", "Foot"))})
REST = {k: game(JOINTS[k]) * SCALE for k in ("hips", "spine", "chest", "neck", "head", "clavL", "armL", "thighL", "shinL", "footL")}
# --- the tail: generated hanging, worn trailing aside. Both lines in the game's space, from the root to the tip
HUNG = game([(-.007, .152, .775), (-.007, .187, .699), (-.011, .203, .645), (-.023, .217, .58), (-.033, .243, .522), (-.032, .269, .461), (-.032, .306, .408), (-.023, .343, .364), (-.01, .386, .326), (.013, .432, .294), (.035, .485, .265), (.063, .544, .243), (.087, .602, .235), (.104, .663, .233), (.094, .717, .249), (.071, .763, .274), (.06, .776, .29)])
WORN = np.array([(-.006, .72, -.14), (.0, .64, -.21), (.02, .56, -.29), (.06, .49, -.38), (.13, .44, -.47), (.23, .43, -.55), (.34, .47, -.60), (.44, .55, -.61), (.52, .67, -.58), (.565, .80, -.53), (.57, .92, -.48), (.54, 1.01, -.45)])

hung, worn = Line(HUNG), Line(WORN); G = game(V); gap, s_ = hung.nearest(G)
r, g, b = col.T; light = col.mean(1); band = smooth((r - g > .30).astype(float), 1); black = light < .22; pink = ss(.10, .20, r - g) * (1 - band)
tail = (gap < .06) & (s_ > .02) & (y > np.interp(z, [.60, .74, .78], [.10, .135, .165])) & (z < .80) & ~black
along = np.where(tail, s_, 0.); up = np.where(tail, ss(.02, .14, s_), 0.)
stance = Stance(JOINTS, TIPS, REST, scale=SCALE, arm=1.0, palm=1.1, nod=0); hang(stance, hung, worn, SCALE)
def spread(seed, ok):
    """Everything that hangs together with the seed inside `ok`."""
    near = seed & ok
    while True:
        a, b = E.T; m = ok[a] & ok[b] & (near[a] != near[b])
        if not m.any(): return near
        near[a[m]] = near[b[m]] = True
# --- weights
W0[tail] = one(hips=1); W, near, rest = limbs(1.18, (ax > .5) & (abs(z - .8) < .03), np.interp(z, [1.18, 1.30, 1.50, 1.65, 1.75], [.36, .385, .36, .30, .26]), groin=(.92, .70))
# there is no neck: the head hangs in front of the hill of the shoulders, over a line from the chin past the ears to the knot of the band
head = spread((y < -.32) & (z > 1.68), z > np.interp(y, [-.40, -.30, -.25, -.21, -.185, -.12, -.07, 0, .15, .30], [1.54, 1.56, 1.562, 1.58, 1.585, 1.69, 1.77, 1.80, 1.86, 1.90]))
W = trunk(W, rest, near, waist=(.90, 1.06), ribs=(1.10, 1.32), head=head.astype(float), clav=ss(.12, .34, ax) * ss(1.34, 1.56, z) * .8, neck=ss(1.62, 1.74, z) * ss(.24, .08, ax) * .6)
mid = abs(x + .005); jaw(W, smooth(head * ss(1.667, 1.658, z) * ss(.062, .048, mid) * ss(-.185, -.21, y) * ~black, 1, .7))
T = np.zeros_like(W); T[:, BID["hips"]] = 1; P = stance.pose(np.where(tail[:, None], T, W))
P, W = bend(P, W, G, hung, worn, along, up, SCALE * np.array([1, 1, 1]), one(hips=1))
print("TAIL", int(tail.sum()), "HEAD", int((W[:, BID["head"]] > .5).sum()), "JAW", int((W[:, BID["jaw"]] > .5).sum()))
# --- out
ear = head * (ax > .10) * (z > 1.765) * (y > -.115) * pink; thin = smooth(np.maximum(ear, np.where(tail, .7, 0)), 1)  # the sun shines through
cloth = np.maximum(band, smooth((black & (z < 1)).astype(float), 1)); hair = smooth((black & (z > 1)).astype(float), 1); skin = (1 - cloth) * (1 - hair)
flesh = skin * np.clip(W[:, arms].sum(1), 0, 1) * (W[:, hand].sum(1) < .5) * (z > .80); rough = smooth(np.clip(surface[:, 1], .3, .95), 1)
dark = smooth(1 - .95 * ss(1.69, 1.66, z) * ss(-.17, -.21, y) * (W[:, BID["head"]] + W[:, BID["jaw"]] > .5), 1)  # the chin sits deep between the whiskers
root = tree(V).ray_cast(Vector((.070, -1, 1.70)), Vector((0, 1, 0)))[0]  # where the whiskers grow
save(P, W, stance, np.stack([flesh, rough, skin], 1), thin, np.zeros(n, int), ("body",),
     dict(eyes=eyes(stance, -.005, .065, 1.760, .002, [.0245, .0095, .0080], .62, .75), headc=stance.spot((0, -.12, 1.80)), lip=stance.spot(tuple(root)),
          tail=[stance.rest[f"tail{i}"].tolist() for i in range(6)], tailend=WORN[-1].tolist()), dark)
