"""A large portrait from art/refs laid on a face: broad tones stay as they were, pores, wrinkles and hairs come from the drawing, into the colour and into the relief."""
import os
import numpy as np
from place import ROOT
from raster import blur, load, sample
# marks: x and z on the body, then the same spot on the portrait in shares of its width and of its height from the top. edge: as far as the portrait is laid
FACES = {
    "ded": dict(marks=[(-.0251, 1.8905, .382, .347), (.036, 1.8905, .643, .347), (-.0004, 1.9, .523, .339), (-.0004, 1.8585, .518, .539), (-.0207, 1.8636, .436, .506), (.0198, 1.8646, .596, .506), (.0006, 1.8382, .523, .635), (-.0277, 1.8281, .424, .678), (.033, 1.82, .623, .685), (.0037, 1.9587, .537, .086), (-.0298, 1.9395, .304, .156), (.0522, 1.9354, .74, .156), (-.0449, 1.9101, .265, .269), (.0533, 1.9132, .755, .269), (-.0085, 1.9041, .487, .315), (.0097, 1.9051, .561, .315), (-.0693, 1.8706, .226, .436), (.0806, 1.8747, .787, .436), (-.0004, 1.7775, .523, .802), (-.0004, 1.7269, .523, .966), (-.0591, 1.7775, .273, .81), (.0563, 1.7775, .74, .81), (.0522, 1.7329, .724, .95), (-.049, 1.7329, .327, .95), (-.0935, 1.8261, .125, .607), (.0948, 1.8261, .903, .607)],
        edge=[(-.0288, 1.9567), (-.0004, 1.9608), (.0442, 1.9476), (.0522, 1.9192), (.0644, 1.8909), (.0806, 1.8666), (.0907, 1.8342), (.0988, 1.8018), (.0806, 1.7856), (.0583, 1.7775), (.0522, 1.7309), (-.0004, 1.7228), (-.0449, 1.7309), (-.0591, 1.7775), (-.0915, 1.7977), (-.0935, 1.8261), (-.0753, 1.8585), (-.0652, 1.8868), (-.049, 1.9111), (-.0308, 1.9192)]),
    "babka": dict(marks=[(-.0395, 1.8794, .366, .391), (.0306, 1.8794, .668, .391), (-.0075, 1.9506, .51, .148), (-.0065, 1.9638, .51, .0), (-.0693, 1.9294, .241, .21), (.0533, 1.9294, .762, .21), (-.0134, 1.9, .491, .327), (-.0034, 1.9, .542, .327), (-.0632, 1.899, .232, .312), (.0539, 1.901, .793, .312), (-.0079, 1.8423, .52, .584), (-.0261, 1.8524, .421, .549), (.0154, 1.8524, .618, .549), (-.0474, 1.8291, .376, .646), (.0286, 1.8301, .653, .646), (-.0069, 1.8231, .519, .674), (-.0352, 1.817, .396, .697), (.0194, 1.818, .621, .689), (-.0474, 1.8089, .354, .748), (.0316, 1.8079, .668, .748), (-.0049, 1.7653, .519, .896), (-.0879, 1.8079, .185, .74), (.0792, 1.8079, .84, .74), (-.0905, 1.8544, .156, .514), (.0816, 1.8544, .861, .514)],
        edge=[(-.0328, 1.9567), (-.0065, 1.9597), (.0239, 1.9577), (.0462, 1.9415), (.0583, 1.9192), (.0684, 1.8949), (.0735, 1.8706), (.0766, 1.8382), (.0745, 1.8058), (.0583, 1.7815), (.0279, 1.7694), (-.0044, 1.7653), (-.0429, 1.7714), (-.0713, 1.7856), (-.0854, 1.8058), (-.0865, 1.8382), (-.0834, 1.8747), (-.0753, 1.903), (-.0652, 1.9294)]),
}
RELIEF = 3.5  # how deep a dark line is
def ss(a, b, t): t = np.clip((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def warp(marks):
    """A thin plate bent through the marks."""
    M = np.array(marks); A = M[:, :2] * 10; n = len(A)
    def U(d): return np.where(d > 0, d * np.log(np.maximum(d, 1e-12)), 0)
    L = np.zeros((n + 3, n + 3)); L[:n, :n] = U(((A[:, None] - A[None]) ** 2).sum(-1)) + 1e-3 * np.eye(n); L[:n, n] = L[n, :n] = 1; L[:n, n + 1:] = A; L[n + 1:, :n] = A.T
    k = np.linalg.solve(L, np.vstack([M[:, 2:], np.zeros((3, 2))]))
    def at(q): q = q * 10; return U(((q[:, None] - A[None]) ** 2).sum(-1)) @ k[:n] + k[n] + q @ k[n + 1:]
    return at


def inside(q, edge, soft):
    """1 inside the outline, 0 outside, `soft` wide between them."""
    e = np.array(edge); a, b = e, np.roll(e, -1, 0); far = np.full(len(q), 9.); odd = np.zeros(len(q), bool)
    for s, t in zip(a, b):
        d = t - s; k = np.clip(((q - s) @ d) / (d @ d), 0, 1); far = np.minimum(far, np.hypot(*(q - s - k[:, None] * d).T))
        odd ^= ((s[1] > q[:, 1]) != (t[1] > q[:, 1])) & (q[:, 0] < s[0] + (q[:, 1] - s[1]) * d[0] / (d[1] or 1e-9))
    return ss(0, soft, far * odd)


def lay(who, paint, bump, done, place, facing, fine):
    """`place` and `facing` say for every pixel of the strip where it is on the body and how much it looks forward; `fine` is pixels in a metre."""
    F = FACES[who]; Y, X = np.nonzero(done); P = place[Y, X]; drawing = load(os.path.join(ROOT, "art", "refs", f"{who}-face.jpg"))
    drawing = drawing.reshape(drawing.shape[0] // 2, 2, drawing.shape[1] // 2, 2, 3).mean((1, 3)); h, w = drawing.shape[:2]  # its pixels are half as large as ours
    q = np.concatenate([warp(F["marks"])(p) for p in np.array_split(P[:, [0, 2]], 40)]); new = np.zeros_like(paint); new[Y, X] = sample(drawing, q[:, 0] * w, (1 - q[:, 1]) * h)
    # what lies behind something else, under a lock of hair, is not touched
    cell = np.floor(P[:, [0, 2]] / .0015).astype(int); cell -= cell.min(0); front = np.full(cell.max(0) + 1, 9.); np.minimum.at(front, tuple(cell.T), P[:, 1])
    by = np.zeros(done.shape); by[Y, X] = inside(P[:, [0, 2]], F["edge"], .012) * ss(.25, .5, facing[Y, X]) * (P[:, 1] < front[tuple(cell.T)] + .012)
    share = np.maximum(blur(done.astype(float), .010 * fine), .02)[..., None]
    def broad(a): return blur(a * done[..., None], .010 * fine) / share
    tone = np.clip(broad(paint) / np.maximum(broad(new), .02), .35, 2.2); light = new.mean(-1); fold = np.where(done, light / np.maximum(blur(np.where(done, light, light[done].mean()), .004 * fine), .05) - 1, 0)
    new = np.clip(new * (1 + .35 * np.clip(fold, -.6, .6)[..., None]), 0, 1)  # evening light eats some of the contrast
    dy, dx = np.gradient(np.clip(fold, -.6, .6)); k = by[..., None]; n = bump * 2 - 1; n[..., 0] -= dx * by * RELIEF; n[..., 1] -= dy * by * RELIEF; n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return paint * (1 - k) + np.clip(new * tone, 0, 1) * k, n * .5 + .5
