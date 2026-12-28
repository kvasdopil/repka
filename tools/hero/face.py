# 3. The painted eyes and nose were four centimetres above the sculpted ones: moves the paint down.
import bpy,sys,os,numpy as np
sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
from place import WORK as out, at
bpy.ops.wm.open_mainfile(filepath=at("retopo.blend"))
from mathutils import Vector
lo=bpy.data.objects["lo"]; me=lo.data; sc=bpy.context.scene
C,Z0,SZ,N=.01,1.85,.32,2600
sc.render.engine="BLENDER_WORKBENCH"; sc.render.resolution_x=sc.render.resolution_y=N; sc.view_settings.view_transform="Standard"; sc.display.shading.light="FLAT"; sc.display.shading.color_type="TEXTURE"; sc.display.render_aa="8"
cam=bpy.data.objects.new("c",bpy.data.cameras.new("c")); cam.data.type="ORTHO"; cam.data.ortho_scale=SZ; sc.collection.objects.link(cam); sc.camera=cam; cam.location=(C,-3,Z0); cam.rotation_euler=Vector((0,1,0)).to_track_quat("-Z","Y").to_euler()
for m in bpy.data.objects["hi"].data.materials:
    m.node_tree.nodes.active=next(n for n in m.node_tree.nodes if n.type=="TEX_IMAGE")
for o in bpy.data.objects: o.hide_render=o.name not in ("hi","c")
sc.render.filepath=os.path.join(out,"front.png"); bpy.ops.render.render(write_still=True)
def load(f):
    im=bpy.data.images.load(os.path.join(out,f)); w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); return im,a.reshape(h,w,4)
_,P=load("front.png"); im,A=load("color-clean.png"); F=A.shape[0]
V=np.empty(len(me.vertices)*3); me.vertices.foreach_get("co",V); V=V.reshape(-1,3); fc=np.load(os.path.join(out,"face.npy"))
uv=me.uv_layers.active.data; pts=[]; q=[]; mask=np.zeros((F,F),bool)
yy,xx=np.mgrid[0:F,0:F]
for i in fc:
    p=me.polygons[i]; u=np.array([uv[l].uv for l in p.loop_indices])*F-.5; pts+=list(u); q+=[V[me.loops[l].vertex_index][[0,2]] for l in p.loop_indices]
    a,b=np.floor(u.min(0)).astype(int)-1,np.ceil(u.max(0)).astype(int)+2; X,Y=xx[a[1]:b[1],a[0]:b[0]],yy[a[1]:b[1],a[0]:b[0]]; sg=[]
    for j in range(len(u)):
        d=u[(j+1)%len(u)]-u[j]; sg.append((X-u[j][0])*d[1]-(Y-u[j][1])*d[0])
    sg=np.array(sg); mask[a[1]:b[1],a[0]:b[0]]|=(sg>=-2).all(0)|(sg<=2).all(0)
pts,q=np.array(pts),np.array(q); M=np.linalg.lstsq(np.c_[pts,np.ones(len(pts))],q,rcond=None)[0]; print("LOG fit error",np.abs(np.c_[pts,np.ones(len(pts))]@M-q).max(),"texels",int(mask.sum()))
def grow(m):
    r=m.copy()
    for d,ax in ((1,0),(-1,0),(1,1),(-1,1)): r|=np.roll(m,d,ax)
    return r
for _ in range(6): mask=grow(mask)
y,x=np.nonzero(mask); w=np.c_[x,y,np.ones(len(x))]@M; X,Z=w.T
paint=np.interp(Z,[1.70,1.768,1.822,1.845,1.888,1.902,1.962,2.0],[1.70,1.768,1.862,1.888,1.920,1.938,1.962,2.0]); t=np.clip((.095-np.abs(X-C))/.03,0,1); t=t*t*(3-2*t); Z2=Z+(paint-Z)*t
u=np.clip((X-C)/SZ*N+N/2-.5,0,N-2); v=np.clip((Z2-Z0)/SZ*N+N/2-.5,0,N-2); i,j=v.astype(int),u.astype(int); a,b=(v-i)[:,None],(u-j)[:,None]
c=(P[i,j]*(1-b)+P[i,j+1]*b)*(1-a)+(P[i+1,j]*(1-b)+P[i+1,j+1]*b)*a; ok=c[:,3]>.99
# the painted face is one dark red bruise: lift the shadows and let some of the red out
g=c[:,:3].copy(); l=g.mean(1,keepdims=True); f=t[:,None]*np.clip((Z-1.80)/.03,0,1)[:,None]; g=(l+(g-l)*.86)*(1+.55*np.clip(1-l/.5,0,1)); c[:,:3]=c[:,:3]*(1-f)+np.clip(g,0,1)*f
A[y[ok],x[ok],:3]=c[ok,:3]; im.pixels.foreach_set(A.ravel()); im.filepath_raw=os.path.join(out,"color-clean.png"); im.file_format="PNG"; im.save(); print("LOG face moved",int(ok.sum()),"of",len(ok))
