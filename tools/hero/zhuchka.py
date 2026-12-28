# 2. Zhuchka: which bone moves what, from the kettlebell on her collar to the stub of her tail. Everything is measured on this one mesh; it stands as it was drawn.
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import numpy as np
from beast import Stand, heat
from body import *
fw = -y  # the way she looks
# --- joints: left and right are measured apart, she stands with one hind leg behind the other
JOINTS = {"hips": (0, .48, .72), "spine": (0, .17, .74), "chest": (0, -.08, .78), "neck": (0, -.29, .93), "head": (.01, -.45, 1.03), "jaw": (.01, -.55, 1.00)}
JOINTS.update({"clavL": (.12, -.20, .82), "armL": (.27, -.31, .66), "foreL": (.295, -.175, .42), "handL": (.28, -.27, .11), "thighL": (.15, .52, .71), "shinL": (.21, .47, .42), "footL": (.195, .645, .27)})
JOINTS.update({"clavR": (-.12, -.20, .82), "armR": (-.28, -.31, .66), "foreR": (-.31, -.175, .42), "handR": (-.29, -.26, .11), "thighR": (-.15, .49, .71), "shinR": (-.23, .40, .42), "footR": (-.23, .545, .27)})
TAIL = np.linspace((-.005, .575, .845), (-.02, .775, .935), 7); JOINTS.update({f"tail{i}": p for i, p in enumerate(TAIL[:6])})
stand = Stand(JOINTS)
W = heat(stand, {"head": (.01, -.74, 1.02), "handL": (.29, -.42, .04), "handR": (-.30, -.41, .04), "footL": (.21, .66, .04), "footR": (-.24, .55, .04), "tail5": TAIL[6]}, skip=("jaw",))
print("COLD", int((W.sum(1) < .01).sum()))
W = smooth(W, 2); W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
# --- what is what: `along` grows from the tail to the nose square to the plane of the collar
r, g, b = col.T; light = col.mean(1); warm = r - b; along = .496 * z + .868 * fw; far = np.hypot(x - .005, (z - 1.0) * .868 - (fw - .43) * .496)
loose = piece != np.bincount(piece).argmax()  # the kettlebell and its link are not grown to her
bell = loose & (np.bincount(piece)[piece] > 100)
collar = smooth(((along > .80) & (along < .90) & (light < .40) & (far > .17) & ~loose).astype(float), 1)
def stiff(m, w): W[:] = W * (1 - m[:, None]) + w[None] * m[:, None]
# --- the head ends inside the collar, and the collar is one ring
W[:, BID["neck"]] += W[:, BID["head"]]; W[:, BID["head"]] = 0; front = ss(.885, .935, along) * ~loose * (z > .8); stiff(front, one(head=1)); stiff(np.clip(collar * 1.6, 0, 1), one(neck=1))
stiff(loose.astype(float), one(neck=1)); stiff(bell.astype(float), one(neck=.5, chest=.5))
# the lower jaw takes its two fangs and the tongue along; the lips that hang over it stay
lower = (abs(x - .012) < np.interp(z, [.86, .95, .97], [.10, .075, .066])) & (fw > np.where(z > .93, .58, .64)) & (z > .86) & (z < np.interp(fw, [.61, .66, .70], [1.026, 1.031, 1.036])); jaw(W, smooth(lower.astype(float), 1, .75))
W /= W.sum(1, keepdims=True); P = stand.pose()
# --- out
wraps = (z > .085) & (z < .36) & (fw > .06) & (warm < .10); coat = smooth(((light > .42) & ~wraps & (z > .10)).astype(float), 1)
flesh = coat * (1 - front) * ss(.30, .42, z) * (1 - collar); rough = smooth(np.clip(surface[:, 1], .3, .95), 1)
iron = loose | (light < .36) & (warm < .10) & (z > .5); socket = np.minimum(np.hypot(x - .111, z - 1.146), np.hypot(x + .090, z - 1.146)) + 9 * (fw < .5)
# the sky does not reach under her chin: without this the kettlebell hangs in a black hole
dark = np.where(iron | (collar > .5), .35, 1 - .45 * ss(.38, .48, fw) * ss(.95, .85, z)) * np.where(front > .5, .8, 1); dark = smooth(dark, 2) * (1 - .8 * ss(.06, .035, socket))
part = np.where((front > .5) | (collar > .5), 1, 0)
save(P, W, stand, np.stack([flesh, rough, coat * .7], 1), np.zeros(n), part, ("body", "head"),
     dict(eyes=eyes(stand, .0104, .0990, 1.146, .018, [.0265, .023, .024], .10), headc=stand.spot((.01, -.58, 1.08)), quad=True, tail=[game(p).tolist() for p in TAIL[:6]], tailend=game(TAIL[6]).tolist()), dark)
