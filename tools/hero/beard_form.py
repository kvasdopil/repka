"""The generated beard is short and ends in a mash of bones and brown holes: this is the wedge it should be."""
import numpy as np

MIDDLE, TOP, TIP = 0.018, 1.70, 1.405


def ss(a, b, t):
    t = np.clip((t - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def width(z):
    """Half of its width at a height."""
    return 0.012 + 0.150 * np.clip((z - TIP) / (1.61 - TIP), 0, 1) ** 0.8


def inside(x, y, z, soft=0.02):
    """1 on the beard, 0 off it; Blender space, he faces -y."""
    return ss(soft, -soft, np.abs(x - MIDDLE) - width(z)) * ss(TIP - 0.01, TIP + 0.02, z) * ss(1.80, 1.76, z) * np.where(z < 1.67, ss(0.06, 0.02, y), ss(-0.08, -0.12, y))


def lengthen(V):
    x, y, z = V.T
    a = (x - MIDDLE) / (width(z) + 0.02)
    front = 0.262 - 0.045 * a * a - 0.10 * np.clip(1.62 - z, 0, 1) - 0.12 * np.clip(z - 1.66, 0, 1)
    # locks, thicker at the roots
    front = front + 0.0045 * np.sin(a * 11 + 9 * z + 1.3 * np.sin(a * 5)) * ss(1.76, 1.68, z)
    # all of the old end lands on one surface, its underside too: what is folded there faces away and is not drawn
    push = inside(x, y, z, 0.016) * ss(1.70, 1.64, z) * (front + y)
    out = V.copy()
    out[:, 1] -= push
    return out
