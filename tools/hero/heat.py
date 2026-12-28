# 6. Which bone moves what, by heat.
import os,sys; sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
import bpy, numpy as np
from joints import *
from place import at
bpy.ops.wm.open_mainfile(filepath=at("retopo.blend"))
for o in list(bpy.data.objects):
    if o.name!="lo": bpy.data.objects.remove(o)
lo=bpy.data.objects["lo"]; me=lo.data; n=len(me.vertices)
arm=bpy.data.armatures.new("a"); ob=bpy.data.objects.new("a",arm); bpy.context.scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active=ob; bpy.ops.object.mode_set(mode="EDIT")
TAIL={"hips":SRC["spine"],"spine":SRC["chest"],"chest":(0,.06,1.60),"neck":SRC["head"],"head":(0,.02,1.97),"clavL":SRC["armL"],"clavR":SRC["armR"],"footL":(.31,-.22,.06),"footR":(-.33,-.27,.06)}
for s in "LR":
    TAIL.update({f"arm{s}":SRC[f"fore{s}"],f"fore{s}":SRC[f"hand{s}"],f"thigh{s}":SRC[f"shin{s}"],f"shin{s}":SRC[f"foot{s}"]})
    TAIL[f"hand{s}"]=SRC[f"hand{s}"]*.35+.65*(SRC[f"index0{s}"]+SRC[f"middle0{s}"]+SRC[f"ring0{s}"]+SRC[f"pinky0{s}"])/4
    for f in FINGERS[s]:
        TAIL.update({f"{f}0{s}":SRC[f"{f}1{s}"],f"{f}1{s}":SRC[f"{f}2{s}"],f"{f}2{s}":TIP[f"{f}{s}"]})
for b in BONES:
    if b=="jaw": continue
    e=arm.edit_bones.new(b); e.head=SRC[b]; e.tail=TAIL[b]; e.use_deform=True
bpy.ops.object.mode_set(mode="OBJECT")
for o in bpy.context.selected_objects: o.select_set(False)
lo.select_set(True); ob.select_set(True); bpy.context.view_layer.objects.active=ob
print("LOG",bpy.ops.object.parent_set(type="ARMATURE_AUTO"))
W=np.zeros((n,len(BONES))); G={g.index:BID[g.name] for g in lo.vertex_groups}
for v in me.vertices:
    for g in v.groups: W[v.index,G[g.group]]=g.weight
print("LOG unweighted",(W.sum(1)<1e-3).sum(), "sum",W.sum(1).min(),W.sum(1).max())
N=np.empty(n*3); me.vertices.foreach_get("normal",N)
E=np.empty(len(me.edges)*2,int); me.edges.foreach_get("vertices",E)
me.calc_loop_triangles(); T=np.array([t.loops[:] for t in me.loop_triangles])
np.savez(at("weights.npz"),W=W,E=E.reshape(-1,2),N=N.reshape(-1,3),T=T)
