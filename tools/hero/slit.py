"""A mouth that was modelled shut: the mesh gets an edge along the upper lip and one along the lower, so that a jaw opens what is between them and does not pull the lip down to the chin."""
import numpy as np
# how high the line between the lips runs, from the right corner of the mouth to the left one, and half of its thickness
LINES = {"repka": ((-.045, -.03, -.015, 0, .015, .03, .045), (1.677, 1.6815, 1.682, 1.681, 1.681, 1.6775, 1.6725), .0022)}


def above(who, V):
    """How far over the line a point is, in halves of its thickness: 1 is the upper lip, -1 the lower."""
    xs, zs, half = LINES[who]; return (V[:, 2] - np.interp(V[:, 0], xs, zs)) / half


def split(V, T, C, f, near, *more):
    """Gives the mesh an edge along `f` = 0 wherever both ends of an edge are `near`. A point where `f` is exactly nothing already lies on it. Whatever goes with the points is mixed for the new ones."""
    made = {}; at, by, k, tris, corners = len(V), [], [], [], []
    for t, c in zip(T, C):
        ring = []
        for i in range(3):
            a, b = t[i], t[(i + 1) % 3]; ring.append((a, c[i], False))
            if near[a] and near[b] and f[a] * f[b] < 0:
                u = f[a] / (f[a] - f[b]); key = (min(a, b), max(a, b))
                if key not in made: made[key] = at + len(made); by.append((a, b)); k.append(u)
                ring.append((made[key], c[i] * (1 - u) + c[(i + 1) % 3] * u, True))
        if len(ring) > 3:  # begin with a new point; when there are two, so that one old point lies between them
            turn = next(i for i in range(len(ring)) if ring[i][2] and (len(ring) == 4 or ring[(i + 2) % 5][2])); ring = ring[turn:] + ring[:turn]
        for i in range(1, len(ring) - 1): tris.append([ring[j][0] for j in (0, i, i + 1)]); corners.append([ring[j][1] for j in (0, i, i + 1)])
    T, C = np.array(tris), np.array(corners)
    if by:
        by, k = np.array(by), np.array(k)
        def grow(q): m = q[by[:, 0]] * (1 - k.reshape(-1, *[1] * (q.ndim - 1))) + q[by[:, 1]] * k.reshape(-1, *[1] * (q.ndim - 1)); return np.concatenate([q, m.astype(q.dtype)])
        V, more = grow(V), [grow(q) for q in more]
    return V, T, C, *more


def slit(who, V, T, C, *more):
    """Cuts the triangles `T` with corners `C` of the picture along both lips."""
    for level in (1, -1):
        f = above(who, V) - level; V, T, C, *more = split(V, T, C, f, (abs(V[:, 0]) < .085) & (abs(f) < 25) & (V[:, 1] < -.2), *more)
    return V, T, C, *more
