# 1. A generated body of a million triangles becomes 23 thousand polygons with two pictures; hands and face get more than their share.
import bpy, sys, os, time
sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
from place import WORK as out, at
import numpy as np
src, faces, vox, tex = at("source.glb"), 19000, .006, 4096
T=time.time()
def log(*a): print("LOG %.0fs"%(time.time()-T), *a, flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
ms=[o for o in bpy.context.scene.objects if o.type=="MESH"]
log("meshes",[(o.name,len(o.data.vertices),len(o.data.polygons)) for o in ms])
def only(o):
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active=o
for o in ms: o.select_set(True)
bpy.context.view_layer.objects.active=ms[0]
if len(ms)>1: bpy.ops.object.join()
hi=bpy.context.view_layer.objects.active; hi.name="hi"
only(hi); bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM"); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
s=2.0/hi.dimensions.z; hi.scale=(s,s,s); bpy.ops.object.transform_apply(scale=True)
co=np.empty(len(hi.data.vertices)*3); hi.data.vertices.foreach_get("co",co); co=co.reshape(-1,3); lo,hh=co.min(0),co.max(0)
hi.location=(-(lo[0]+hh[0])/2,-(lo[1]+hh[1])/2,-lo[2]); bpy.ops.object.transform_apply(location=True)
log("size",tuple(round(v,3) for v in hi.dimensions))
lo_=hi.copy(); lo_.data=hi.data.copy(); lo_.name="lo"; bpy.context.collection.objects.link(lo_); only(lo_); lo_.data.materials.clear()
m=lo_.modifiers.new("v","REMESH"); m.mode="VOXEL"; m.voxel_size=vox; m.adaptivity=0; bpy.ops.object.modifier_apply(modifier="v")
# loose crumbs away
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.separate(type="LOOSE"); bpy.ops.object.mode_set(mode="OBJECT")
ps=sorted([o for o in bpy.context.selected_objects if o!=hi],key=lambda o:-len(o.data.vertices))
log("islands",[len(o.data.vertices) for o in ps[:12]],len(ps))
keep=[o for o in ps if len(o.data.vertices)>len(ps[0].data.vertices)*.004]
for o in ps:
    if o not in keep: bpy.data.objects.remove(o)
bpy.ops.object.select_all(action="DESELECT")
for o in keep: o.select_set(True)
bpy.context.view_layer.objects.active=keep[0]
if len(keep)>1: bpy.ops.object.join()
lo_=bpy.context.view_layer.objects.active; lo_.name="lo"
log("voxel",len(lo_.data.polygons))
# the model has hidden layers under the cloth; only its outside is wanted
skin=lo_.copy(); skin.data=lo_.data.copy(); skin.name="skin"; bpy.context.collection.objects.link(skin); only(lo_)
# QuadriFlow refuses near-zero edges, and the voxel mesh has some
m=lo_.modifiers.new("e","SMOOTH"); m.iterations=2; bpy.ops.object.modifier_apply(modifier="e")
# QuadriFlow spreads faces evenly, so what deserves more of them (hands, head) is swollen for its sake and shrunk back after
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform
from mathutils import Vector
def get(me): 
    c=np.empty(len(me.vertices)*3); me.vertices.foreach_get("co",c); return c.reshape(-1,3)
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode="OBJECT")
P0=get(lo_.data); tri=np.empty(len(lo_.data.polygons)*3,int); lo_.data.polygons.foreach_get("vertices",tri); tri=tri.reshape(-1,3)
def ease(x): x=np.clip(x,0,1); return x*x*(3-2*x)
W=P0.copy(); X=P0[:,0]; Z=P0[:,2]
def swell(c,w,k):
    global W
    W=W+(P0-c)*(w*k)[:,None]
zones=[]; nb=[[] for _ in P0]
for x,y,z in tri.tolist(): nb[x]+=(y,z); nb[y]+=(x,z); nb[z]+=(x,y)
for sd in (1,-1):
    # the hand is what can be reached from its fingers without climbing past the forearm; the hip beside it is not
    reg=(X*sd>.30)&(Z<1.12); st=[int(np.argmax(np.where(reg&(Z>.70)&(Z<.86),X*sd,-9)))]; seen=np.zeros(len(P0),bool); seen[st[0]]=True
    while st:
        for j in nb[st.pop()]:
            if reg[j] and not seen[j]: seen[j]=True; st.append(j)
    w=(1-ease((Z-.93)/.17))*seen; c=P0[seen&(abs(Z-.95)<.02)].mean(0); c[2]=.97  # from the wrist down, or the cuff would fold over itself
    zones.append((c.round(3).tolist(),int(seen.sum()),P0[seen].min(0).round(2).tolist()))
    W=W+(P0-c)*(w*1.1)[:,None]+np.array([sd*.32,0,0])*w[:,None]
h=Z>1.72; c=P0[h].mean(0); q=np.linalg.norm((P0-c)/np.array([.17,.22,.2]),axis=1); swell(c,1-ease((q-.7)/1.0),.4)
log("zones",zones,c.round(3).tolist())
lo_.data.vertices.foreach_set("co",W.ravel()); lo_.data.update()
bvh=BVHTree.FromPolygons([Vector(v) for v in W],tri.tolist(),all_triangles=True)
r=bpy.ops.object.quadriflow_remesh(mode="FACES",target_faces=faces,use_preserve_sharp=False,use_preserve_boundary=False,smooth_normals=True,seed=1)
assert "FINISHED" in r, r
log("quadriflow",len(lo_.data.polygons))
Q=get(lo_.data); R=Q.copy()
for i,v in enumerate(Q):
    p,_,f,_=bvh.find_nearest(Vector(v)); t=tri[f]
    R[i]=barycentric_transform(p,*[Vector(W[j]) for j in t],*[Vector(P0[j]) for j in t])
lo_.data.vertices.foreach_set("co",R.ravel()); lo_.data.update()
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT")
def nrm():
    n=np.empty(len(lo_.data.polygons)*3); lo_.data.polygons.foreach_get("normal",n); return n.reshape(-1,3)
N0=nrm(); R=get(lo_.data)
sw=lo_.modifiers.new("s","SHRINKWRAP"); sw.target=skin; sw.wrap_method="NEAREST_SURFACEPOINT"; bpy.ops.object.modifier_apply(modifier="s")
# where the wrap folds a face over or runs off to another layer, the vertex stays where it was
Y=get(lo_.data); far=np.linalg.norm(Y-R,axis=1)>.012; Y[far]=R[far]; fl=[list(p.vertices) for p in lo_.data.polygons]
for it in range(12):
    lo_.data.vertices.foreach_set("co",Y.ravel()); lo_.data.update(); bad=(nrm()*N0).sum(1)<.5
    if not bad.any(): break
    vs=sorted({v for i in np.nonzero(bad)[0] for v in fl[i]}); Y[vs]=Y[vs]*.4+R[vs]*.6
log("wrap: far",int(far.sum()),"rounds",it,"still folded",int(bad.sum()))
# a face needs far more than an even share: split its polygons again and again towards the eyes, and lay the new points on the original
import bmesh
bm=bmesh.new(); bm.from_mesh(lo_.data); old=len(bm.verts)
for hw,z0,z1 in ((.088,1.775,1.965),(.074,1.80,1.945),(.062,1.835,1.918)):
    bm.normal_update(); fs=[]
    for f in bm.faces:
        q=f.calc_center_median()
        if abs(q.x-.01)<hw and z0<q.z<z1 and q.y<-.04 and f.normal.y<-.1: fs.append(f)
    bmesh.ops.subdivide_edges(bm,edges=list({e for f in fs for e in f.edges}),cuts=1,use_grid_fill=True)
bm.verts.index_update(); hb=BVHTree.FromObject(hi,bpy.context.evaluated_depsgraph_get()); mv=0
for v in bm.verts:
    if v.index<old and not (abs(v.co.x-.01)<.075 and 1.80<v.co.z<1.95 and v.co.y<-.05): continue
    q,nn,_,dd=hb.find_nearest(v.co,.012)
    if q is not None and nn.dot(v.normal)>.3: v.co=q; mv+=1
bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4]); bm.to_mesh(lo_.data); bm.free(); lo_.data.update(); log("face finer: points",old,"->",len(lo_.data.vertices),"laid",mv,"polygons",len(lo_.data.polygons))
bpy.ops.object.shade_smooth()
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=1.35,island_margin=0.002,area_weight=0.3)
bpy.ops.object.mode_set(mode="OBJECT")
# the face is a sheet of its own, seen from the front, with more of the picture than its size deserves
me=lo_.data; Vv=get(me); L=len(me.loops); lv=np.empty(L,np.int32); me.loops.foreach_get("vertex_index",lv); ls=np.empty(len(me.polygons),np.int32); lt=ls.copy(); me.polygons.foreach_get("loop_start",ls); me.polygons.foreach_get("loop_total",lt)
c=np.array([Vv[lv[a:a+b]].mean(0) for a,b in zip(ls,lt)]); nr=np.empty(len(ls)*3); me.polygons.foreach_get("normal",nr); nr=nr.reshape(-1,3); ar=np.empty(len(ls)); me.polygons.foreach_get("area",ar)
U=np.empty(L*2,np.float32); me.uv_layers.active.data.foreach_get("uv",U); U=U.reshape(-1,2)
fc=(np.abs(c[:,0]-.01)<.10)&(c[:,2]>1.752)&(c[:,2]<1.975)&(c[:,1]<-.02)&(nr[:,1]<-.04)
ed={}
for i in np.nonzero(fc)[0]:
    for e in me.polygons[i].edge_keys: ed.setdefault(e,[]).append(int(i))
grp={int(i):int(i) for i in np.nonzero(fc)[0]}
def top(i):
    while grp[i]!=i: i=grp[i]
    return i
for v in ed.values():
    if len(v)==2: grp[top(v[0])]=top(v[1])
tops=[top(i) for i in grp]; best=max(set(tops),key=tops.count); fc[:]=False; fc[[i for i in grp if top(i)==best]]=True
def uva(i): q=U[ls[i]:ls[i]+lt[i]].astype(float); x,y=q.T; return .5*abs((x*np.roll(y,-1)-y*np.roll(x,-1)).sum())
k=np.sqrt(sum(uva(i) for i in np.nonzero(~fc)[0])/ar[~fc].sum())*2.7
for i in np.nonzero(fc)[0]:
    sl=slice(ls[i],ls[i]+lt[i]); q=Vv[lv[sl]]; U[sl]=np.stack([(q[:,0]-.01)*k+2,(q[:,2]-1.86)*k+2],1)
me.uv_layers.active.data.foreach_set("uv",U.ravel()); np.save(os.path.join(out,"face.npy"),np.nonzero(fc)[0]); log("face",int(fc.sum()),"density",round(float(k),3))
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT")
bpy.ops.uv.pack_islands(margin=0.002,rotate=True)
bpy.ops.object.mode_set(mode="OBJECT"); log("uv")
sc=bpy.context.scene; sc.render.engine="CYCLES"; sc.cycles.samples=1
try:
    p=bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type="METAL"; p.get_devices()
    for d in p.devices: d.use=True
    sc.cycles.device="GPU"
except Exception as e: log("cpu",e)
mat=bpy.data.materials.new("ded"); mat.use_nodes=True; lo_.data.materials.append(mat); nt=mat.node_tree; bsdf=nt.nodes["Principled BSDF"]; bsdf.inputs["Roughness"].default_value=.75
imgs={}
for n,cs in (("color","sRGB"),("normal","Non-Color")):
    im=bpy.data.images.new(n,tex,tex); im.colorspace_settings.name=cs; nd=nt.nodes.new("ShaderNodeTexImage"); nd.image=im; imgs[n]=(im,nd)
bpy.ops.object.select_all(action="DESELECT"); hi.select_set(True); lo_.select_set(True); bpy.context.view_layer.objects.active=lo_
b=sc.render.bake; b.use_selected_to_active=True; b.cage_extrusion=.016; b.max_ray_distance=.04; b.margin=8
b.use_pass_direct=False; b.use_pass_indirect=False; b.use_pass_color=True
for n,t in (("color","DIFFUSE"),("normal","NORMAL")):
    nt.nodes.active=imgs[n][1]; bpy.ops.object.bake(type=t); im=imgs[n][0]
    im.filepath_raw=os.path.join(out,n+".png"); im.file_format="PNG"; im.save(); log("baked",n)
b.cage_extrusion=.035; b.max_ray_distance=.06; wide=bpy.data.images.new("wide",tex,tex); wn=nt.nodes.new("ShaderNodeTexImage"); wn.image=wide; nt.nodes.active=wn; bpy.ops.object.bake(type="DIFFUSE"); wide.filepath_raw=os.path.join(out,"wide.png"); wide.file_format="PNG"; wide.save(); nt.nodes.remove(wn); log("wide")
b.use_selected_to_active=False; hi.select_set(False)
pm=bpy.data.images.new("pos",1024,1024,float_buffer=True); pm.colorspace_settings.name="Non-Color"; pn=nt.nodes.new("ShaderNodeTexImage"); pn.image=pm; geo=nt.nodes.new("ShaderNodeNewGeometry"); em=nt.nodes.new("ShaderNodeEmission"); ou=nt.nodes["Material Output"]; nt.links.new(geo.outputs["Position"],em.inputs[0]); nt.links.new(em.outputs[0],ou.inputs[0]); nt.nodes.active=pn; b.margin=0; bpy.ops.object.bake(type="EMIT"); nt.links.new(bsdf.outputs[0],ou.inputs[0])
px=np.empty(1024*1024*4,np.float32); pm.pixels.foreach_get(px); np.save(os.path.join(out,"pos.npy"),px.reshape(1024,1024,4)); nt.nodes.remove(pn); log("positions")
nt.links.new(imgs["color"][1].outputs[0],bsdf.inputs["Base Color"])
nm=nt.nodes.new("ShaderNodeNormalMap"); nt.links.new(imgs["normal"][1].outputs[0],nm.inputs["Color"]); nt.links.new(nm.outputs[0],bsdf.inputs["Normal"])
bpy.data.objects.remove(skin)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out,"retopo.blend"))
log("done")
