"""A recorded person becomes a pose of ours: reading BVH, turning joints, building Ded again with his own lengths.

Bones are not copied: the people in the suits have narrow shoulders and long legs. Turns of the body are taken as they
are, arms as directions, legs as places for the feet, and then everything is built again with Ded's own lengths.
"""
import gzip
import json
import struct
from pathlib import Path

import numpy as np

MODELS = Path(__file__).resolve().parent.parent / "models"
JAW, SHRUG = 0.12, 0.35

# the order of FIELDS in src/engine/rig.js
FIELDS = "hip hipR spine chest neck head hL hR eL eR gL gR dL dR fL fR kL kR tL tR ex curl".split()
OFF = {f: i * 3 for i, f in enumerate(FIELDS)}
SIZE = len(FIELDS) * 3


# --- rotations -----------------------------------------------------------------------------------
def turn(axis, a):
    c, s, o = np.cos(a), np.sin(a), np.zeros_like(a)
    i = o + 1
    m = {
        "X": [i, o, o, o, c, -s, o, s, c],
        "Y": [c, o, s, o, i, o, -s, o, c],
        "Z": [c, -s, o, s, c, o, o, o, i],
    }[axis]
    return np.stack(m, -1).reshape(a.shape + (3, 3))


def euler(m):
    """YXZ, as three.js has it."""
    x = np.arcsin(np.clip(-m[..., 1, 2], -1, 1))
    return np.stack([x, np.arctan2(m[..., 0, 2], m[..., 2, 2]), np.arctan2(m[..., 1, 0], m[..., 1, 1])], -1)


def matrix(e):
    return turn("Y", e[..., 1]) @ turn("X", e[..., 0]) @ turn("Z", e[..., 2])


def log(m):
    a = np.arccos(np.clip((np.trace(m, axis1=-2, axis2=-1) - 1) / 2, -1, 1))
    v = np.stack([m[..., 2, 1] - m[..., 1, 2], m[..., 0, 2] - m[..., 2, 0], m[..., 1, 0] - m[..., 0, 1]], -1)
    s = np.sin(a)
    return v * np.where(s > 1e-6, a / (2 * np.maximum(s, 1e-9)), 0.5)[..., None]


def exp(w):
    a, k = np.linalg.norm(w, axis=-1)[..., None, None], unit(w)
    K = np.zeros(w.shape[:-1] + (3, 3))
    K[..., 0, 1], K[..., 0, 2], K[..., 1, 2] = -k[..., 2], k[..., 1], -k[..., 0]
    K -= back(K)
    return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * (K @ K)


def back(m):
    return np.swapaxes(m, -1, -2)


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def by(m, v):
    return np.einsum("nij,nj->ni", m, np.broadcast_to(v, (len(m), 3)))


# --- the recording -------------------------------------------------------------------------------
def read(path, joints):
    """Seconds a frame, then where every joint is and how it is turned: frames x joints. `joints`: our name, theirs."""
    head, data = Path(path).read_text().split("MOTION")
    names, parents, offsets, channels, stack = [], [], [], [], []
    words = iter(head.split())
    for w in words:
        if w in ("ROOT", "JOINT", "End"):
            name = next(words)
            names.append(name if w != "End" else names[stack[-1]] + "_end")
            parents.append(stack[-1] if stack else -1)
            channels.append([])
        elif w == "{":
            stack.append(len(names) - 1)
        elif w == "}":
            stack.pop()
        elif w == "OFFSET":
            offsets.append([float(next(words)) for _ in range(3)])
        elif w == "CHANNELS":
            channels[stack[-1]] = [next(words) for _ in range(int(next(words)))]
    lines = data.strip().split("\n")
    dt = float(lines[1].split(":")[1])
    rows = np.array([[float(x) for x in line.split()] for line in lines[2:] if line.strip()])
    P = np.zeros((len(rows), len(names), 3))
    R = np.zeros((len(rows), len(names), 3, 3))
    at = 0
    for j, parent in enumerate(parents):
        p, r = np.tile(offsets[j], (len(rows), 1)), np.tile(np.eye(3), (len(rows), 1, 1))
        for c in channels[j]:
            v = rows[:, at]
            at += 1
            if c.endswith("position"):
                p[:, "XYZ".index(c[0])] = v
            else:
                r = r @ turn(c[0], np.radians(v))
        P[:, j] = p if parent < 0 else P[:, parent] + by(R[:, parent], p)
        R[:, j] = r if parent < 0 else R[:, parent] @ r
    pick = {k: names.index(v) for k, v in joints.items()}
    return dt, {k: P[:, j] for k, j in pick.items()}, {k: R[:, j] for k, j in pick.items()}


# --- Ded -----------------------------------------------------------------------------------------
def skeleton(name):
    b = gzip.open(MODELS / f"{name}.bin.gz").read()
    size = struct.unpack("<I", b[:4])[0]
    return {x["n"]: np.array(x["p"]) for x in json.loads(b[4 : 4 + size])["bones"]}


def poses(P, R, P0, R0, rest, wide=0.75, out=0.35, facing=None):
    """`P0`, `R0` are the T-pose. `wide` and `out` keep his elbows and fists off lats like those."""
    far = lambda a, b: np.linalg.norm(rest[a] - rest[b])
    leg = sum(np.linalg.norm(P0[a] - P0[b]) for a, b in (("thL", "knL"), ("knL", "anL")))
    k = (far("thighL", "shinL") + far("shinL", "footL")) / leg
    n = len(P["hips"])
    # he faces the way he mostly faced
    yaw = lambda v: np.arctan2(-v[..., 2], v[..., 0])
    if facing is None:
        facing = np.median(np.unwrap(yaw(P["thL"] - P["thR"])))
    Y = np.tile(turn("Y", np.array(-facing)), (n, 1, 1))
    Y0 = turn("Y", -yaw(P0["thL"] - P0["thR"]))
    turned = lambda j: Y @ R[j] @ R0[j].T @ Y0.T
    p = np.zeros((n, SIZE))

    def put(field, v):
        p[:, OFF[field] : OFF[field] + 3] = v

    # the bend between pelvis and chest is shared by two bones, the one up to the head by neck and head
    pelvis, chest, head = turned("hips"), turned("chest"), euler(turned("head"))
    bend = log(back(pelvis) @ chest)
    half = pelvis @ exp(bend * 0.5)
    chest = pelvis @ exp(bend)
    head[:, 0] -= head[:, 0].mean() * 0.75  # his eyes stay on the viewer
    nod = log(back(chest) @ matrix(head))
    put("hipR", euler(pelvis))
    put("spine", euler(exp(bend * 0.5)))
    put("chest", euler(exp(bend * 0.5)))
    put("neck", euler(exp(nod * 0.4)))
    put("head", euler(exp(nod * 0.6)))

    floor = np.percentile(np.minimum(P["anL"][:, 1], P["anR"][:, 1]), 4)
    tall = leg + (P0["hips"] - P0["thL"])[1]
    hip = by(Y, P["hips"] - P["hips"].mean(0)) * k
    hip[:, 1] = rest["hips"][1] + (P["hips"][:, 1] - floor - tall) * k
    put("hip", hip)
    top = hip + by(pelvis, rest["spine"] - rest["hips"]) + by(half, rest["chest"] - rest["spine"])

    for S, x in (("L", 1), ("R", -1)):
        thigh, knee, foot = (P[j + S] for j in ("th", "kn", "an"))
        own = rest["foot" + S]
        d = (by(Y, foot - P["hips"]) - by(Y, thigh - P["hips"]) * [1, 0, 0]) * k
        up = own[1] + np.maximum(0, foot[:, 1] - floor) * k
        put("f" + S, np.stack([hip[:, 0] + own[0] * 0.62 + d[:, 0], up, hip[:, 2] + own[2] + d[:, 2]], 1))
        t = euler(turned("an" + S))
        # the knee of a straight leg points nowhere in particular, and a leg that turns inside out shows: then it
        # goes where the toes go
        toes = np.stack([np.sin(t[:, 1]), 0 * t[:, 1], np.cos(t[:, 1])], 1)
        put("k" + S, unit(by(Y, knee - (thigh + foot) / 2) / leg + toes * 0.2 + [x * 0.04, 0, 0]))
        t[:, 0] -= np.median(t[foot[:, 1] < floor + leg * 0.03, 0])
        put("t" + S, t * [1, 1, 0.4] + [0, x * 0.06, 0])

        def arm(a, b, push):
            v = by(back(chest), unit(by(Y, P[b + S] - P[a + S])))
            v[:, 0] += x * push * np.maximum(0, -v[:, 1])
            return by(chest, unit(v))

        shoulder = top + by(chest, rest["arm" + S] - rest["chest"])
        elbow = shoulder + arm("sh", "el", wide) * far("arm" + S, "fore" + S)
        hand = elbow + arm("el", "ha", out) * far("fore" + S, "hand" + S)
        put("h" + S, hand)
        # where the elbow points; an arm that is nearly straight needs a hint
        along = unit(hand - shoulder)
        pole = elbow - (shoulder + hand) / 2
        pole -= along * (pole * along).sum(1, keepdims=True)
        weak = np.maximum(0, 0.1 - np.linalg.norm(pole, axis=1, keepdims=True))
        put("e" + S, unit(pole + np.array([x * 0.5, 0.05, -0.45]) * weak))
        p[:, OFF["g" + S] + 2], p[:, OFF["d" + S] + 1] = 1, -1
    p[:, OFF["ex"]], p[:, OFF["ex"] + 2] = JAW, SHRUG
    p[:, OFF["curl"] : OFF["curl"] + 2] = 1  # nobody poses with open hands
    return p


def mirrored(p):
    q = np.empty_like(p)
    for f in FIELDS:
        twin = f[:-1] + {"L": "R", "R": "L"}[f[-1]] if f[-1] in "LR" and f != "hipR" else f
        turns = f in ("hipR", "spine", "chest", "neck", "head", "tL", "tR")
        q[:, OFF[f] : OFF[f] + 3] = p[:, OFF[twin] : OFF[twin] + 3] * ([1, -1, -1] if turns else [-1, 1, 1])
    for f in ("ex", "curl"):
        q[:, OFF[f] : OFF[f] + 3] = p[:, OFF[f] : OFF[f] + 3]
    return q
