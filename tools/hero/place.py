"""Where the work on the hero lies: build/hero, never committed."""
import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
WORK = os.path.join(ROOT, "build", "hero")
MODEL = os.path.join(ROOT, "build", "models", "ded.bin")
sys.path.append(os.path.join(ROOT, "tools", "sculpt"))
sys.dont_write_bytecode = True


def at(name):
    return os.path.join(WORK, name)
