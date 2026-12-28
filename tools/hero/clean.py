# 2. Takes the backdrop of the generated pictures and the spots no ray reached off the colour map.
import bpy,sys,os,time
sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
from place import WORK as out
import numpy as np
from mathutils.kdtree import KDTree
T=time.time(); N=1024
im=bpy.data.images.load(os.path.join(out,"color.png")); K=im.size[0]//N; F=im.size[0]
c4=np.empty(F*F*4,np.float32); im.pixels.foreach_get(c4); c4=c4.reshape(F,F,4)[...,:3]
pos=np.load(os.path.join(out,"pos.npy")); pos=pos[...,:3]; on=np.abs(pos).sum(-1)>1e-6
def up(z):
    q=(np.arange(F)+.5)/K-.5; i=np.clip(np.floor(q).astype(int),0,N-1); j=np.clip(i+1,0,N-1); t=np.clip(q-i,0,1).astype(np.float32); sh=(1,)*(z.ndim-2)
    z=z[i]*(1-t).reshape(F,1,*sh)+z[j]*t.reshape(F,1,*sh); return z[:,i]*(1-t).reshape(1,F,*sh)+z[:,j]*t.reshape(1,F,*sh)
# behind, the sash hangs proud of the trousers and the near rays start under it
wi=bpy.data.images.load(os.path.join(out,"wide.png")); w4=np.empty(F*F*4,np.float32); wi.pixels.foreach_get(w4); w4=w4.reshape(F,F,4)[...,:3]
box=(np.abs(pos[...,0])<.3)&(pos[...,1]>.05)&(pos[...,2]>.8)&(pos[...,2]<1.1)&on
for _ in range(3): box=box|np.roll(box,1,0)|np.roll(box,-1,0)|np.roll(box,1,1)|np.roll(box,-1,1)
q=up(box.astype(np.float32))[...,None]; c4=c4*(1-q)+w4*q
c=c4.reshape(N,K,N,K,3).mean((1,3)); r,g,b=c[...,0],c[...,1],c[...,2]; lum=c.mean(-1)
sat=(c.max(-1)-c.min(-1))/np.maximum(c.max(-1),1e-3); X,Y,Z=(pos[...,i] for i in range(3)); ax=np.abs(X)
# the backdrop left a neutral grey rim; the chain, the beard and the fur are grey by right
arms=(ax>.36)&(Z>.66)&(Z<1.45); feet=Z<.5
halo=on&(lum>.33)&(lum<.64)&((arms&(sat<.2))|(feet&(sat<.09)))
inner=(ax>.28)&(ax<.47)&(Z>1.2)&(Z<1.46)&(Y>-.12)
halo|=on&inner&(sat<.36)&(lum>.3)
halo|=on&(X>-.16)&(X<.02)&(Y>.1)&(Z>.73)&(Z<.88)&(sat<.45)
miss=on&((c.max(-1)<.03)|((np.abs(X+.08)<.035)&(np.abs(Z-1.55)<.06)&(Y<0)&(lum<.37)))
def grow(m,n):
    for _ in range(n): m=m|np.roll(m,1,0)|np.roll(m,-1,0)|np.roll(m,1,1)|np.roll(m,-1,1)
    return m
m=grow(halo|miss,3)&on
def tree(p):
    t=KDTree(len(p))
    for i,v in enumerate(p): t.insert(v,i)
    t.balance(); return t
# the rim of a stain is tinted too: near a stain in space counts as stained, across UV cuts
hp=pos[m][::3]; t=tree(hp); cand=on&~m; ci=np.argwhere(cand&(arms|inner)&(sat<np.where(inner,.44,.36))&(lum>.3)); 
for y,x in ci:
    if t.find(pos[y,x])[2]<.02: m[y,x]=True
good=np.argwhere(on&~m)[::2]; gp=pos[good[:,0],good[:,1]]; gc=c[good[:,0],good[:,1]]; t=tree(gp)
bad=np.argwhere(m); fill=np.empty((len(bad),3),np.float32)
for i,(y,x) in enumerate(bad):
    h=t.find_n(pos[y,x],24); w=np.array([1/(d+.002)**2 for _,_,d in h]); fill[i]=(gc[[j for _,j,_ in h]]*w[:,None]).sum(0)/w.sum()
bp=pos[bad[:,0],bad[:,1]]; t=tree(bp); sm=np.empty_like(fill)
for i,p in enumerate(bp): sm[i]=fill[[j for _,j,_ in t.find_n(p,40)]].mean(0)
print("LOG %.0fs"%(time.time()-T),"halo",int(halo.sum()),"missed",int(miss.sum()),"repainted",len(bad),"of",int(on.sum()),flush=True)
f=c.copy(); f[bad[:,0],bad[:,1]]=sm; a=m.astype(np.float32); kn=on.copy()
for _ in range(4):                          # past the island's edge, for the margin
    s=np.zeros_like(f); n=np.zeros(kn.shape,np.float32); sa=np.zeros_like(n)
    for d,ax in ((1,0),(-1,0),(1,1),(-1,1)): k=np.roll(kn,d,ax); s+=np.roll(f,d,ax)*k[...,None]; sa+=np.roll(a,d,ax)*k; n+=k
    e=~kn&(n>0); f[e]=s[e]/n[e][:,None]; a[e]=sa[e]/n[e]; kn|=e
rng=np.random.default_rng(1); A=up(a)[...,None]; grain=1+.05*(up(rng.random((N,N),np.float32))-.5)[...,None]
res=np.ones((F,F,4),np.float32); res[...,:3]=np.clip(c4*(1-A)+up(f)*grain*A,0,1); im.pixels.foreach_set(res.ravel()); im.filepath_raw=os.path.join(out,"color-clean.png"); im.file_format="PNG"; im.save()
