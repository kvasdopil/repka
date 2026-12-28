"""What the generated face lacks: sockets with lids, a frown, a broken nose with nostrils, cheekbones, folds."""
import numpy as np

MID, EYE_X, EYE_Z = 0.010, 0.0315, 1.8885  # the face is not quite in the middle


def carve(V, N):
    """New places for the points `V` with normals `N`; Blender space, he faces -y, metres of a man two metres tall."""
    x, y, z = V.T
    u = x - MID
    a = np.abs(u)
    s = np.sign(u)
    bell = lambda cx, cz, sx, sz: np.exp(-(((a - cx) / sx) ** 2) - ((z - cz) / sz) ** 2)
    line = lambda d, w: np.exp(-((d / w) ** 2))

    def crease(ax, az, bx, bz, w):
        """A groove from one point to another that fades at its ends."""
        dx, dz = bx - ax, bz - az
        n = dx * dx + dz * dz
        t = np.clip(((a - ax) * dx + (z - az) * dz) / n, 0, 1)
        return line(np.hypot(a - ax - t * dx, z - az - t * dz), w) * (0.35 + 0.65 * np.sin(np.pi * np.clip(t, 0.05, 0.95)))

    out = np.zeros(len(V))
    # the brow hangs over the eyes and comes down to the nose
    brow = 1.8985 + 0.16 * np.clip(a, 0, 0.045)
    out += 0.0078 * line(z - brow - 0.003, 0.0078) * np.clip((0.066 - a) / 0.02, 0, 1)
    out += 0.0035 * bell(0.012, 1.904, 0.008, 0.006)
    out -= 0.0045 * crease(0.0065, 1.899, 0.0085, 1.919, 0.0019)
    out -= 0.0030 * line(u, 0.0022) * line(z - 1.8965, 0.004)
    # sockets, and lids around the ball of the eye
    out -= 0.0105 * bell(EYE_X, EYE_Z, 0.0165, 0.0085)
    r = np.hypot((a - EYE_X) / 0.0150, (z - EYE_Z - 0.10 * (a - EYE_X)) / 0.0072)
    out += 0.0050 * line(r - 1.0, 0.24)
    out += 0.0030 * line(np.hypot((a - EYE_X) / 0.021, (z - EYE_Z + 0.001) / 0.0165) - 1, 0.13) * (z < EYE_Z)
    out -= 0.0022 * line(np.hypot((a - EYE_X) / 0.024, (z - EYE_Z + 0.001) / 0.0215) - 1, 0.09) * (z < EYE_Z - 0.004)
    # crow's feet
    for k, dz in enumerate((0.007, 0.0, -0.007)):
        out -= 0.0016 * crease(0.0515, EYE_Z + dz * 0.5, 0.066, EYE_Z + dz * 1.7, 0.0013)
    # the nose: a hump, a bulb, wings, nostrils
    out += 0.0055 * np.exp(-(((u - 0.0015) / 0.0085) ** 2) - ((z - 1.8815) / 0.008) ** 2)
    out += 0.0060 * bell(0, 1.8605, 0.0125, 0.0085)
    out += 0.0050 * bell(0.0225, 1.8545, 0.0075, 0.0070)
    out -= 0.0040 * crease(0.0145, 1.8665, 0.0165, 1.8520, 0.0022)
    out -= 0.0050 * crease(0.0315, 1.8655, 0.0335, 1.8500, 0.0026)
    hole = bell(0.0115, 1.8468, 0.0058, 0.0034)
    out -= 0.0130 * hole
    # cheeks
    out += 0.0065 * bell(0.0585, 1.8695, 0.017, 0.010)
    out -= 0.0040 * bell(0.060, 1.8450, 0.015, 0.009)
    out -= 0.0042 * crease(0.0375, 1.8570, 0.0530, 1.8310, 0.0042)
    # forehead
    for z0, amp in ((1.9245, 0.0026), (1.9345, 0.0024), (1.9445, 0.0018)):
        out -= amp * line(z - z0 - 0.0022 * np.cos(u * 95 + z0 * 700) - 0.05 * a, 0.0016) * np.clip((0.050 - a) / 0.02, 0, 1)
    out += 0.0022 * line(z - 1.930, 0.0028) * np.clip((0.045 - a) / 0.02, 0, 1)
    front = np.clip((-N[:, 1] - 0.05) / 0.3, 0, 1) * (y < -0.045) * (np.abs(u) < 0.085) * (z > 1.80) * (z < 1.965)
    way = N * 0.45 + np.array([0, -0.55, 0])
    # wings of the nose spread sideways, the nostrils go up
    side = np.zeros_like(V)
    side[:, 0] = s * 0.0035 * bell(0.0225, 1.8545, 0.008, 0.007)
    side[:, 2] = 0.004 * hole
    return V + (way * out[:, None] + side) * front[:, None]
