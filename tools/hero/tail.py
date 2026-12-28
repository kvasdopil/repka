# The tail of a person: the generator lets it hang, the game wears it on another line. Both lines run from the root to the tip in the game's space.
import numpy as np
from skeleton import BID


def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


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

    def nearest(self, points):
        """How far each point is from the line, and how far along it, from 0 to 1."""
        i = np.array([np.argmin(((self.p - g) ** 2).sum(1)) for g in points])
        return np.linalg.norm(self.p[i] - points, axis=1), self.s[i]


def hang(stance, hung, worn, scale):
    """Tells the stance where the six bones of the tail were, and where they are."""
    for i, s in enumerate(np.linspace(0, 1, 7)[:6]): k = f"tail{i}"; stance.J[k] = hung.at(s, hung.p); stance.rest[k] = worn.at(s, worn.p); stance.A[k] = np.eye(3) * scale


def bend(P, W, G, hung, worn, along, up, thin, root):
    """Moves every point of the tail from one line to the other, together with the ring round it, and gives it to its bones. `up`: how much of a point is tail."""
    off = G - hung.at(along, hung.p); own = np.stack([(off * hung.at(along, hung.x)).sum(1), (off * hung.at(along, hung.y)).sum(1), (off * hung.at(along, hung.t)).sum(1)], 1) * thin
    Q = worn.at(along, worn.p) + own[:, :1] * worn.at(along, worn.x) + own[:, 1:2] * worn.at(along, worn.y) + own[:, 2:] * worn.at(along, worn.t); P = P + (Q - P) * up[:, None]
    mid = np.clip(along * 6 - .5, 0, 5); i = np.minimum(mid.astype(int), 4); f = mid - i; T = np.zeros_like(W); at = np.arange(len(W)); T[at, BID["tail0"] + i] = 1 - f; T[at, BID["tail0"] + i + 1] += f
    return P, np.where((along > 0)[:, None], root[None] * (1 - up[:, None]) + T * up[:, None], W)
