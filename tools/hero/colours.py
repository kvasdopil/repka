# 5. The colour under every point of the body.
import bpy,sys,os,numpy as np
sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
from place import at
bpy.ops.wm.open_mainfile(filepath=at("retopo.blend"))
for o in list(bpy.data.objects):
    if o.name!="lo": bpy.data.objects.remove(o)
lo=bpy.data.objects["lo"]; me=lo.data; n=len(me.vertices)
img=bpy.data.images.load(at("color-beard.png")); W,H=img.size; px=np.empty(W*H*4,np.float32); img.pixels.foreach_get(px); px=px.reshape(H,W,4)[:,:,:3]
L=len(me.loops); uv=np.empty(L*2,np.float32); me.uv_layers[0].data.foreach_get("uv",uv); uv=uv.reshape(-1,2); vi=np.empty(L,np.int32); me.loops.foreach_get("vertex_index",vi)
# mean over a small patch so that a single hair does not decide
c=np.zeros((n,3)); k=np.zeros(n)
for dx in (-10,-4,0,4,10):
    for dy in (-10,-4,0,4,10):
        x=np.clip((uv[:,0]*W+dx).astype(int),0,W-1); y=np.clip((uv[:,1]*H+dy).astype(int),0,H-1); q=px[y,x]; ok=q.sum(1)>.02
        np.add.at(c,vi[ok],q[ok]); np.add.at(k,vi[ok],1)
c/=np.maximum(k,1)[:,None]
V=np.empty(n*3); me.vertices.foreach_get("co",V); V=V.reshape(-1,3)
np.savez(at("points.npz"),V=V,c=c,uv=uv,vi=vi)
