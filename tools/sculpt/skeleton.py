"""Bone names, parents and the export order."""
import math

import numpy as np

BONES = [
    "hips", "spine", "chest", "neck", "head", "jaw",
    "clavL", "armL", "foreL", "handL", "clavR", "armR", "foreR", "handR",
    "thighL", "shinL", "footL", "thighR", "shinR", "footR",
    "tail0", "tail1", "tail2", "tail3", "tail4", "tail5",
]
BID = {b: i for i, b in enumerate(BONES)}
PARENT = {
    "spine": "hips", "chest": "spine", "neck": "chest", "head": "neck", "jaw": "head",
    "clavL": "chest", "armL": "clavL", "foreL": "armL", "handL": "foreL",
    "thighL": "hips", "shinL": "thighL", "footL": "shinL",
    "tail0": "hips", **{f"tail{i}": f"tail{i-1}" for i in range(1, 6)},
}


def skeleton(J, tail=None):
    out = []
    for b in BONES:
        if b.startswith("tail"):
            i = int(b[4:])
            if not tail:
                out.append({"n": b, "p": J["hips"].tolist(), "par": "hips" if i == 0 else f"tail{i-1}"})
                continue
            out.append({"n": b, "p": np.asarray(tail[i]).tolist(), "par": "hips" if i == 0 else f"tail{i-1}"})
            continue
        par = PARENT.get(b) or (PARENT[b[:-1] + "L"] if b.endswith("R") and b != "hips" else None)
        if b.endswith("R") and par and par.endswith("L"):
            par = par[:-1] + "R"
        out.append({"n": b, "p": J[b].tolist(), "par": par})
    return out
