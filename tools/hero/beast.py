"""What a body on four paws needs instead of the generator's skeleton: it keeps the stance it was drawn in and gets its weights from Blender."""
import bpy, numpy as np
from mathutils import Vector
from body import F, V, n
from skeleton import BID, BONES, PARENT, game


class Stand:
    """Stands in the game as it was drawn. `joints` and `spot()` are in Blender space, like everything that is measured on the mesh."""
    tips = {}

    def __init__(self, joints): self.joints = {k: np.array(v, float) for k, v in joints.items()}; self.rest = {k: game(v) for k, v in self.joints.items()}
    def spot(self, p): return game(np.array(p, float)).tolist()
    def pose(self): return game(V)


def heat(stand, ends, skip=()):
    """Weights by the warmth every bone sends to the skin round it. `ends` are the tips of the bones that have no child to point at."""
    J = stand.joints; me = bpy.data.meshes.new("m"); me.from_pydata([tuple(p) for p in V], [], [tuple(int(i) for i in f) for f in F]); me.update()
    o = bpy.data.objects.new("m", me); rig = bpy.data.objects.new("r", bpy.data.armatures.new("r")); scene = bpy.context.scene.collection.objects; scene.link(o); scene.link(rig)
    bpy.context.view_layer.objects.active = rig; rig.select_set(True); o.select_set(True); bpy.ops.object.mode_set(mode="EDIT")
    child = {p: k for k, p in reversed(PARENT.items()) if not k.startswith(("clav", "thigh", "tail0", "jaw"))}
    for k in BONES:
        if k in skip: continue
        b = rig.data.edit_bones.new(k); b.head = Vector(J[k]); b.tail = Vector(ends[k] if k in ends else J[child[k]])
    bpy.ops.object.mode_set(mode="OBJECT"); bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    W = np.zeros((n, len(BONES))); own = {g.index: BID[g.name] for g in o.vertex_groups}
    for v in me.vertices:
        for g in v.groups: W[v.index, own[g.group]] = g.weight
    return W
