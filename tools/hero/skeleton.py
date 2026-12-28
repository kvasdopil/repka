"""The bones of the game, and what the generator calls them. Joints are in Blender space: a body faces -y, z is up."""
import numpy as np
from place import WHO

FINGERS = ("thumb", "index", "middle", "ring", "pinky")
BEAST = WHO in ("zhuchka",)  # on four paws: the hands are the front ones, there are no fingers
TAILED = BEAST or WHO in ("koshka", "myshka")  # the generator gives nobody a tail
PARENT = {"spine": "hips", "chest": "spine", "neck": "chest", "head": "neck", "jaw": "head"}
THEIRS = {"Hips": "hips", "Spine": "spine", "Spine1": "chest", "Spine2": "chest", "Neck": "neck", "Head": "head", "HeadTop_End": "head", "neutral_bone": "hips"}
SIDES = {"L": "Left", "R": "Right"}
LIMBS = {"Arm": "arm", "ForeArm": "fore", "Hand": "hand", "UpLeg": "thigh", "Leg": "shin", "Foot": "foot"}
for s, side in SIDES.items():
    PARENT.update({f"clav{s}": "chest", f"arm{s}": f"clav{s}", f"fore{s}": f"arm{s}", f"hand{s}": f"fore{s}", f"thigh{s}": "hips", f"shin{s}": f"thigh{s}", f"foot{s}": f"shin{s}"})
    THEIRS.update({f"{side}{k}": v + s for k, v in {**LIMBS, "Shoulder": "clav", "ToeBase": "foot", "Toe_End": "foot"}.items()})
    for f in () if BEAST else FINGERS:
        PARENT.update({f"{f}0{s}": f"hand{s}", f"{f}1{s}": f"{f}0{s}", f"{f}2{s}": f"{f}1{s}"})
        THEIRS.update({f"{side}Hand{f.capitalize()}{i}": f"{f}{min(i, 3) - 1}{s}" for i in range(1, 5)})
if TAILED: PARENT.update({f"tail{i}": f"tail{i - 1}" if i else "hips" for i in range(6)})
BONES = ["hips", *PARENT]
BID = {b: i for i, b in enumerate(BONES)}


def hands(theirs):
    """Joints of the fingers and their tips, where the generator found them."""
    joints, tips = {}, {}
    for s, side in SIDES.items():
        for f in FINGERS:
            for i in range(3):
                joints[f"{f}{i}{s}"] = theirs[f"{side}Hand{f.capitalize()}{i + 1}"]
            tips[f + s] = theirs[f"{side}Hand{f.capitalize()}4"]
    return joints, tips


def game(p):
    """Blender space to the game's: y up, facing +z."""
    p = np.asarray(p, float)
    return np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)
