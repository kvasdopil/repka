"""blender -b --python games/repka/tools/sculpt/main.py -- <outdir> [names]"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import beasts
import oddities
import people
import scenery
from sdf import write
from skeleton import skeleton

ALL = {
    **{n: getattr(people, n) for n in ("ded", "babka", "vnuchka")},
    **{n: getattr(beasts, n) for n in ("koshka", "myshka", "zhuchka", "krot")},
    **{n: getattr(oddities, n) for n in ("repka", "kolobok", "gus")},
    **{n: getattr(scenery, n) for n in ("roots", "perekladina", "gora", "kamen")},
    "bulb": scenery.turnip_bulb,
}

argv = sys.argv[sys.argv.index("--") + 1 :]
out = argv[0]
os.makedirs(out, exist_ok=True)
for name in argv[1:] or ALL:
    parts, b, extra = ALL[name]()
    tail = extra.pop("tail", None)
    extra["hand"] = b.hand
    write(os.path.join(out, name + ".bin"), name, parts, skeleton(b.J, tail), extra)
