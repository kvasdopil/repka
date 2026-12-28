"""python3 tools/motion.py <79_94.bvh> <walk.bvh> [out] : recordings become poses of Ded, models/ded-moves.bin.gz.

The posing: CMU motion capture database, subject 79, trial 94 (a bodybuilder's routine), as BVH from
https://github.com/una-dinosauria/cmu-mocap (data/079/79_94.bvh).
The walk: Bandai-Namco-Research-Motiondataset-1, dataset-1_walk_giant_002.bvh, CC BY-NC 4.0, from
https://github.com/BandaiNamcoResearchInc/Bandai-Namco-Research-Motiondataset. With ..._001.bvh he walks hunched:
that is models/spare/ded-moves-hunched.bin.gz.
Needs numpy. The BVH files themselves are not kept here.
"""
import gzip
import json
import struct
import sys
from pathlib import Path

import giant
import numpy as np
from retarget import MODELS, SIZE, poses, read, skeleton

# name in the game: (first second, last second)
CLIPS = {"flex": (1.7, 7.3)}
FPS = 30
REACH = 4  # the same number as in src/engine/moves.js

JOINTS = dict(
    hips="Hips", chest="Spine1", head="Head",
    shL="LeftArm", shR="RightArm", elL="LeftForeArm", elR="RightForeArm", haL="LeftHand", haR="RightHand",
    thL="LeftUpLeg", thR="RightUpLeg", knL="LeftLeg", knR="RightLeg", anL="LeftFoot", anR="RightFoot",
)  # fmt: skip


def resample(p, dt):
    """Take the shiver of the markers out, then keep `FPS` poses a second."""
    w = 3 if dt > 0.01 else 7
    bell = np.hanning(w + 2)[1:-1]
    bell /= bell.sum()
    soft = np.pad(p, [(w, w), (0, 0)], mode="edge")
    soft = np.apply_along_axis(lambda c: np.convolve(c, bell, "same"), 0, soft)[w:-w]
    at = np.arange(0, (len(p) - 1) * dt, 1 / FPS) / dt
    return np.stack([np.interp(at, np.arange(len(p)), soft[:, c]) for c in range(SIZE)], 1)


def pack(clips):
    """16 bits a number, then deltas and byte planes, as in tools/pack-models.mjs."""
    head, body = {}, b""
    for name, (p, sec) in clips.items():
        q = np.round((np.clip(p, -REACH, REACH) + REACH) / (2 * REACH) * 65535).astype(np.int64)
        d = (np.diff(q, axis=0, prepend=0) + 32768) % 65536 - 32768
        z = ((d << 1) ^ (d >> 15)) & 65535
        head[name] = dict(n=len(q), sec=round(sec, 3), at=len(body))
        for c in range(SIZE):
            body += (z[:, c] & 255).astype("u1").tobytes() + (z[:, c] >> 8).astype("u1").tobytes()
    h = json.dumps(head, separators=(",", ":")).encode()
    return gzip.compress(struct.pack("<I", len(h)) + h + body, 9, mtime=0)


if __name__ == "__main__":
    if len(sys.argv) not in (3, 4):
        sys.exit(__doc__)
    first = lambda m: {k: v[0] for k, v in m.items()}  # the posing starts in a T-pose
    rest, clips = skeleton("ded"), {}
    dt, P, R = read(sys.argv[1], JOINTS)
    for name, (a, b) in CLIPS.items():
        cut = slice(int(a / dt), int(b / dt) + 1)
        part = ({k: v[cut] for k, v in m.items()} for m in (P, R))
        p = resample(poses(*part, first(P), first(R), rest), dt)
        clips[name] = p, len(p) / FPS
    clips["walk"] = giant.walk(sys.argv[2], rest)
    packed = pack(clips)
    out = Path(sys.argv[3]) if len(sys.argv) == 4 else MODELS / "ded-moves.bin.gz"
    out.write_bytes(packed)
    print({k: len(p) for k, (p, _) in clips.items()}, len(packed), "bytes")
