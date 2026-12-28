"""One lap of a walk from the Bandai Namco dataset, as poses of Ded. Used by tools/motion.py."""
import numpy as np
from retarget import by, mirrored, poses, read, turn, unit

STEPS = 32  # poses a lap
JOINTS = dict(
    hips="Hips", spine="Spine", chest="Chest", neck="Neck", head="Head",
    shL="UpperArm_L", shR="UpperArm_R", elL="LowerArm_L", elR="LowerArm_R", haL="Hand_L", haR="Hand_R",
    thL="UpperLeg_L", thR="UpperLeg_R", knL="LowerLeg_L", knR="LowerLeg_R", anL="Foot_L", anR="Foot_R",
)  # fmt: skip


def frame(across, up):
    x = unit(across)
    z = unit(np.cross(x, up))
    return np.stack([x, np.cross(z, x), z], -1)


def straighten(P, R):
    """He walks along +z on the spot, and the turns of his trunk are read off his joints: these bones have axes of
    their own, and no T-pose tells which."""
    n, frames = len(P["hips"]), np.arange(len(P["hips"]))
    way = P["hips"][-1] - P["hips"][0]
    Y = np.tile(turn("Y", np.array(-np.arctan2(way[0], way[2]))), (n, 1, 1))
    along = lambda v: np.polyval(np.polyfit(frames, v, 1), frames)
    path = np.stack([along(P["hips"][:, 0]), 0.0 * frames, along(P["hips"][:, 2])], 1)
    P = {k: by(Y, v - path) for k, v in P.items()}
    # on average he looks where he goes, level
    u, _, v = np.linalg.svd((Y @ R["head"]).mean(0))
    still = np.tile(np.eye(3), (n, 1, 1))
    return P, dict(
        hips=frame(P["thL"] - P["thR"], P["spine"] - P["hips"]),
        chest=frame(P["shL"] - P["shR"], P["neck"] - P["chest"]),
        head=Y @ R["head"] @ (u @ v).T,
        anL=still,
        anR=still,
    )


def standing(P):
    """The T-pose the recording does not have: straight legs under the hips, nothing turned."""
    far = lambda a, b: float(np.linalg.norm(P[a] - P[b], axis=1).mean())
    thigh, shin, half = far("thL", "knL"), far("knL", "anL"), far("thL", "thR") / 2
    up = float((P["hips"] - (P["thL"] + P["thR"]) / 2)[:, 1].mean())
    P0 = {"hips": np.array([0, thigh + shin + up, 0])}
    for S, x in (("L", half), ("R", -half)):
        for j, y in (("th", thigh + shin), ("kn", shin), ("an", 0)):
            P0[j + S] = np.array([x, y, 0])
    return P0, {k: np.eye(3) for k in ("hips", "chest", "head", "anL", "anR")}


def laps(P):
    """From the left foot being farthest in front to the next time it is, in frames."""
    ahead, w = P["anL"][:, 2] - P["anR"][:, 2], 6
    top = [
        i
        for i in range(w, len(ahead) - w)
        if ahead[i] == ahead[i - w : i + w + 1].max() and ahead[i] > ahead.max() / 2
    ]
    return list(zip(top[:-1], top[1:]))


def between(m, at):
    """The recording between its frames: there are only thirty of them a second."""
    i = np.floor(at).astype(int)
    k = (at - i).reshape((-1,) + (1,) * (m.ndim - 1))
    v = m[i] * (1 - k) + m[i + 1] * k
    if m.ndim == 3:
        u, _, w = np.linalg.svd(v)
        v = u @ w
    return v


def walk(path, rest):
    """The mean of all his laps, both sides alike so that it closes. Poses, then seconds."""
    dt, P, R = read(path, JOINTS)
    P0, R0 = standing(P)
    P, R = straighten(P, R)
    found = laps(P)
    p = 0
    for a, b in found:
        at = np.linspace(a, b, STEPS + 1)[:-1]
        part = ({k: between(v, at) for k, v in m.items()} for m in (P, R))
        p = p + poses(*part, P0, R0, rest, wide=0.12, out=0.0, facing=0.0) / len(found)
    p = (p + np.roll(mirrored(p), STEPS // 2, axis=0)) / 2
    f = np.fft.rfft(p, axis=0)
    f[5:] = 0  # what is quicker than that is the shiver of the markers
    p = np.fft.irfft(f, STEPS, axis=0)
    return np.concatenate([p, p[:1]]), (found[0][1] - found[0][0]) * dt
