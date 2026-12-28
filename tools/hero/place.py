"""Where a generated body comes from, models/source/<name>.glb, and where the work on it lies: build/hero/<name>, never committed."""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
WHO = sys.argv[sys.argv.index("--") + 1]
SOURCE = os.path.join(ROOT, "models", "source", WHO + ".glb")
WORK = os.path.join(ROOT, "build", "hero", WHO)
MODEL = os.path.join(ROOT, "build", "models", WHO + ".bin")
sys.path[:0] = [HERE, os.path.join(ROOT, "tools", "sculpt")]
sys.dont_write_bytecode = True


def at(name):
    return os.path.join(WORK, name)


def painted(kind):
    return os.path.join(ROOT, "art", "src", f"{WHO}-{kind}.jpg")
