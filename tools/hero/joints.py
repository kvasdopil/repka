"""Where the joints of the generated man are (Blender space: he faces -y), and where the game wants them at rest (game space: y up, he faces +z)."""
import numpy as np

SRC = {
    "hips": (0, .02, .84), "spine": (0, .04, 1.0), "chest": (0, .07, 1.22), "neck": (0, .06, 1.66), "head": (0, .0, 1.77), "jaw": (0, -.03, 1.80),
    "clavL": (.06, .06, 1.57), "armL": (.39, .10, 1.50), "foreL": (.478, .075, 1.215), "handL": (.54, -.042, .955),
    "clavR": (-.06, .06, 1.57), "armR": (-.39, .10, 1.50), "foreR": (-.478, .078, 1.215), "handR": (-.545, -.04, .955),
    "thighL": (.15, .03, .80), "shinL": (.262, .012, .46), "footL": (.297, .055, .13),
    "thighR": (-.15, .02, .80), "shinR": (-.272, -.035, .46), "footR": (-.318, .005, .13),
}
FINGERS = {  # knuckle, two joints, tip
    "L": dict(thumb=[(.475, -.06, .943), (.446, -.078, .905), (.435, -.088, .87), (.42, -.088, .832)],
              index=[(.503, -.122, .85), (.488, -.124, .80), (.462, -.112, .772), (.447, -.102, .742)],
              middle=[(.546, -.098, .855), (.537, -.10, .795), (.51, -.083, .757), (.475, -.055, .716)],
              ring=[(.583, -.064, .855), (.58, -.07, .793), (.548, -.05, .755), (.505, -.022, .716)],
              pinky=[(.587, -.026, .85), (.583, -.024, .797), (.562, -.014, .768), (.553, -.003, .743)]),
    "R": dict(thumb=[(-.478, -.06, .945), (-.445, -.08, .907), (-.43, -.077, .873), (-.424, -.075, .84)],
              index=[(-.51, -.122, .855), (-.488, -.116, .805), (-.463, -.10, .775), (-.452, -.093, .743)],
              middle=[(-.562, -.096, .86), (-.543, -.092, .805), (-.512, -.068, .762), (-.482, -.042, .710)],
              ring=[(-.595, -.058, .86), (-.578, -.053, .80), (-.543, -.022, .765), (-.52, -.004, .731)],
              pinky=[(-.592, -.015, .855), (-.583, -.004, .805), (-.562, .012, .775), (-.55, .02, .752)]),
}  # fmt: skip
for s, fs in FINGERS.items():
    for f, js in fs.items():
        for i in range(3):
            SRC[f"{f}{i}{s}"] = js[i]
SRC = {k: np.array(v, float) for k, v in SRC.items()}
TIP = {f"{f}{s}": np.array(js[3], float) for s, fs in FINGERS.items() for f, js in fs.items()}

PARENT = {"spine": "hips", "chest": "spine", "neck": "chest", "head": "neck", "jaw": "head"}
for s in "LR":
    PARENT.update({f"clav{s}": "chest", f"arm{s}": f"clav{s}", f"fore{s}": f"arm{s}", f"hand{s}": f"fore{s}", f"thigh{s}": "hips", f"shin{s}": f"thigh{s}", f"foot{s}": f"shin{s}"})
    for f in FINGERS[s]:
        PARENT.update({f"{f}0{s}": f"hand{s}", f"{f}1{s}": f"{f}0{s}", f"{f}2{s}": f"{f}1{s}"})
BONES = ["hips", *PARENT]
BID = {b: i for i, b in enumerate(BONES)}


def game(p):
    p = np.asarray(p, float)
    return np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)
