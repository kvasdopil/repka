# 2. Koshka: which bone moves what, from the ears to the end of her tail, and the numbers of her stance. Everything is measured on this one mesh.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import numpy as np
from body import *
from skeleton import hands
JOINTS, TIPS = hands(theirs); SCALE = .93
JOINTS.update({"hips": (0, -.03, 1.06), "spine": (0, -.05, 1.20), "chest": (0, -.01, 1.42), "neck": (0, .0, 1.69), "head": (0, -.075, 1.755), "jaw": (0, -.115, 1.745)})
for s, side, t in (("L", "Left", 1), ("R", "Right", -1)):
    JOINTS.update({"clav" + s: (t * .07, .0, 1.62), "arm" + s: (t * .33, .0, 1.58), "fore" + s: (t * .395, -.03, 1.28), "hand" + s: (t * .45, -.12, .905)})
    JOINTS.update({k + s: theirs[side + v] for k, v in (("thigh", "UpLeg"), ("shin", "Leg"), ("foot", "Foot"))})
REST = {k: game(JOINTS[k]) * SCALE for k in ("hips", "spine", "chest", "neck", "head", "clavL", "armL", "thighL", "shinL", "footL")}
# --- the tail: generated hanging, worn upright. Both lines in the game's space, from the root to the tip
HUNG = game([(0, .135, 1.045), (.015, .215, .93), (.02, .265, .80), (.01, .315, .715), (-.005, .37, .645), (-.03, .43, .59), (-.06, .50, .557), (-.095, .575, .532), (-.125, .645, .527), (-.146, .70, .538), (-.150, .738, .545)])
WORN = np.array([(0, .972, -.126), (.01, .885, -.20), (.03, .87, -.33), (.07, .93, -.47), (.12, 1.06, -.58), (.17, 1.22, -.63), (.22, 1.39, -.63), (.265, 1.55, -.58), (.30, 1.69, -.49), (.325, 1.79, -.38), (.335, 1.83, -.27)])


class Line:
    """A smooth line through points, with a frame that does not spin on the way."""

    def __init__(self, points):
        q = np.concatenate([2 * points[:1] - points[1:2], points, 2 * points[-1:] - points[-2:-1]]); out = []
        for i in range(len(points) - 1):
            a, b, c, d = q[i:i + 4]; t = np.linspace(0, 1, 24, endpoint=False)[:, None]
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        self.p = np.concatenate(out + [points[-1:]]); self.t = unit(np.gradient(self.p, axis=0)); far = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(self.p, axis=0), axis=1))])
        self.s = far / far[-1]; side = np.array([1., 0, 0]); self.x = []
        for t in self.t: side = unit(side - t * (side @ t)); self.x.append(side)
        self.x = np.array(self.x); self.y = np.cross(self.t, self.x)

    def at(self, s, what): return np.stack([np.interp(s, self.s, what[:, i]) for i in range(3)], -1)


hung, worn = Line(HUNG), Line(WORN); G = game(V)
near_ = np.array([np.argmin(((hung.p - g) ** 2).sum(1)) for g in G]); gap = np.linalg.norm(hung.p[near_] - G, axis=1); s_ = hung.s[near_]
tail = (gap < .075) & (s_ > .02) & (y > np.interp(z, [.40, .80, .90, 1.0, 1.1], [.24, .20, .165, .150, .150])) & (z < 1.10) & (ax < .2)
along = np.where(tail, s_, 0.); up = np.where(tail, ss(.02, .16, s_), 0.)
JOINTS_T = np.linspace(0, 1, 7); stance = Stance(JOINTS, TIPS, REST, scale=SCALE, arm=1.04, palm=1.08, nod=0)
for i in range(6): k = f"tail{i}"; stance.J[k] = hung.at(JOINTS_T[i], hung.p); stance.rest[k] = worn.at(JOINTS_T[i], worn.p); stance.A[k] = np.eye(3) * SCALE
# --- what is what
r, g, b = col.T; light = col.mean(1); arm = W0[:, arms].sum(1); cloth = smooth((r - g > .16).astype(float), 1); iron = piece != np.bincount(piece).argmax()
# --- weights
W0[tail] = one(hips=1); W, near, rest = limbs(1.33, (ax > .42) & (abs(z - .95) < .03), np.interp(z, [1.33, 1.45, 1.60, 1.70], [.24, .245, .225, .21]), groin=(1.12, .86))
# she has no neck: her head hangs in front of the hill of her shoulders and ends where its back meets them
head = np.maximum(ss(-.055, -.115, y) * ss(.115, .095, ax) * ss(1.665, 1.735, z), ss(1.86, 1.90, z)) * np.where(z > 1.80, ss(.0, -.06, y), 1)
W = trunk(W, rest, near, waist=(1.08, 1.24), ribs=(1.26, 1.46), head=head, clav=ss(.09, .28, ax) * ss(1.38, 1.58, z) * .8, neck=ss(1.60, 1.70, z) * ss(.20, .08, ax) * .6)
def stiff(m, w): W[:] = W * (1 - m[:, None]) + w[None] * m[:, None]
for s, side in (("L", x > 0), ("R", x < 0)): stiff((iron | (z > .885) & (z < 1.015) & near) * side.astype(float), one(**{"fore" + s: 1}))  # shackles do not bend
fang = (light > .30) & (z < 1.745) & (z > 1.70) & (y < -.15) & (ax < .06); jaw(W, ss(1.741, 1.734, z) * ss(1.695, 1.712, z) * ss(-.135, -.165, y) * ss(.075, .055, ax) * ~fang)
T = np.zeros_like(W); T[:, BID["hips"]] = 1; P = stance.pose(np.where(tail[:, None], T, W))
# --- every point of the tail moves from the hung line to the worn one, together with the ring round it
thin = SCALE * np.array([.82, .82, 1]); off = G - hung.at(along, hung.p); own = np.stack([(off * hung.at(along, hung.x)).sum(1), (off * hung.at(along, hung.y)).sum(1), (off * hung.at(along, hung.t)).sum(1)], 1) * thin
Q = worn.at(along, worn.p) + own[:, :1] * worn.at(along, worn.x) + own[:, 1:2] * worn.at(along, worn.y) + own[:, 2:] * worn.at(along, worn.t); P = P + (Q - P) * up[:, None]
mid = np.clip(along * 6 - .5, 0, 5); i = np.minimum(mid.astype(int), 4); f = mid - i; T[:] = 0; T[np.arange(n), BID["tail0"] + i] = 1 - f; T[np.arange(n), BID["tail0"] + i + 1] += f
W = np.where(tail[:, None], one(hips=1)[None] * (1 - up[:, None]) + T * up[:, None], W)
print("TAIL", int(tail.sum()), "HEAD", int((W[:, BID["head"]] > .5).sum()), "JAW", int((W[:, BID["jaw"]] > .5).sum()), "FANG", int(fang.sum()))
# --- out
fur = (1 - cloth) * ~iron; flesh = fur * np.clip(W[:, arms].sum(1), 0, 1) * (W[:, hand].sum(1) < .5) * (z > 1.08); rough = smooth(np.clip(surface[:, 1], .3, .95), 1)
dark = smooth(1 - .75 * ss(-.12, -.17, y) * (W[:, BID["head"]] + W[:, BID["jaw"]] > .5), 1)  # the muzzle hangs over the fangs
save(P, W, stance, np.stack([flesh, rough, fur], 1), np.zeros(n), np.zeros(n, int), ("body",),
     dict(eyes=eyes(stance, -.003, .0393, 1.797, .002, [.0255, .0074, .0070], .60, .70), headc=stance.spot((0, -.10, 1.79)), lip=stance.spot((.034, -.200, 1.752)),
          tail=[stance.rest[f"tail{i}"].tolist() for i in range(6)], tailend=WORN[-1].tolist()), dark)
