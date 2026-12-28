# 4. Paints grey locks, colour and relief, over the mash of bones and holes the beard ended in.
import bpy,sys,os,numpy as np
sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
from place import WORK as out
from beard_form import inside,width,ss,MIDDLE
N=1024
def load(f,data=False):
    im=bpy.data.images.load(os.path.join(out,f)); 
    if data: im.colorspace_settings.name="Non-Color"
    w,h=im.size; a=np.empty(w*h*4,np.float32); im.pixels.foreach_get(a); return im,a.reshape(h,w,4)
pos=np.load(os.path.join(out,"pos.npy"))[...,:3].astype(np.float32); on=(np.abs(pos).sum(-1)>1e-6); kn=on.copy()
for _ in range(4):
    s=np.zeros_like(pos); n=np.zeros((N,N),np.float32)
    for d,ax in ((1,0),(-1,0),(1,1),(-1,1)): k=np.roll(kn,d,ax); s+=np.roll(pos,d,ax)*k[...,None]; n+=k
    e=~kn&(n>0); pos[e]=s[e]/n[e][:,None]; kn|=e
im,A=load("color-clean.png"); F=A.shape[0]; K=F//N
near=inside(pos[...,0],pos[...,1],pos[...,2],.03)>0
y,x=np.nonzero(np.kron(near&kn,np.ones((K,K),bool)))
def at(z,y,x):
    v,u=(y+.5)/K-.5,(x+.5)/K-.5; i=np.clip(np.floor(v).astype(int),0,N-2); j=np.clip(np.floor(u).astype(int),0,N-2); a=np.clip(v-i,0,1)[:,None]; b=np.clip(u-j,0,1)[:,None]
    return (z[i,j]*(1-b)+z[i,j+1]*b)*(1-a)+(z[i+1,j]*(1-b)+z[i+1,j+1]*b)*a
p=at(pos,y,x).astype(np.float64); X,Y,Z=p.T; rng=np.random.default_rng(4); tab=rng.random((256,256))
def noise(u,v):
    i,j=np.floor(u).astype(int),np.floor(v).astype(int); a,b=u-i,v-j; a=a*a*(3-2*a); b=b*b*(3-2*b); g=lambda i,j:tab[i%256,j%256]
    return (g(i,j)*(1-b)+g(i,j+1)*b)*(1-a)+(g(i+1,j)*(1-b)+g(i+1,j+1)*b)*a
# locks of hair, stroke over stroke: across is the place between the two edges, down is the height
W,H,Z1,Z2=1500,2200,1.80,1.39; can=np.full((H,W),.12,np.float32)
def stroke(s0,z0,ln,wd,tone,bend,lean):
    r0=(Z1-z0)/(Z1-Z2)*H; n=int(ln/(Z1-Z2)*H); r=np.arange(max(0,int(r0)),min(H,int(r0)+n))
    if len(r)<2: return
    t=(r-r0)/n; c=(s0+lean*t+bend*np.sin(t*5+s0*9)*t)*W/2.4+W/2; half=wd*(1-t)**.6+.35; val=tone*(.55+.6*t)
    for o in range(-4,5):
        q=np.round(c).astype(int)+o; f=np.clip(half-abs(q-c)+.5,0,1)*(1-t**4)*.92; ok=(q>=0)&(q<W); edge=1-.35*abs(q-c)/(half+.3)
        can[r[ok],q[ok]]=can[r[ok],q[ok]]*(1-f[ok])+(val*edge)[ok]*f[ok]
for layer in range(5):
    locks=rng.uniform(-1.15,1.15,130)
    for z0 in np.sort(rng.uniform(1.42,1.84,2600)):       # the lower ones first, the upper lie over them
        l=locks[rng.integers(130)]; j=rng.normal(); stroke(l+j*.022,z0,rng.uniform(.07,.17),rng.uniform(.5,1.7),np.clip(.62+.30*rng.normal()*.6+.12*np.sin(l*40+layer),.18,1),rng.uniform(-.05,.05),-j*.018+.05*np.sin(l*17+layer))
def blur(m,r,ax):
    c=np.cumsum(np.pad(m,[(r+1,r) if i==ax else (0,0) for i in range(2)],mode="edge"),axis=ax,dtype=np.float64); n=m.shape[ax]; t=lambda a,b:c[a:b] if ax==0 else c[:,a:b]
    return ((t(2*r+1,2*r+1+n)-t(0,n))/(2*r+1)).astype(np.float32)
# every lock is a roll of its own: light on its back, dark beside it
g0=np.linspace(-1.2,1.2,W); zz=np.linspace(Z1,Z2,H)[:,None]; roll=np.zeros_like(can)
for fr,ph,am in ((9.0,.4,.6),(21.0,2.1,.4)): roll+=am*np.abs(np.sin(g0*fr+ph+1.1*np.sin(zz*16+g0*3+ph)+.6*np.sin(zz*41+g0*7)))**.7
can=can*(.38+.80*roll); hgt=blur(blur(can,2,1),4,0)*.6+blur(blur(roll,6,1),6,0)*1.6; slope=np.gradient(hgt,axis=1)*W/2.4
s=(X-MIDDLE)/(width(Z)+.02); u=np.clip((s/2.4+.5)*W,0,W-1.01); v=np.clip((Z1-Z)/(Z1-Z2)*H,0,H-1.01); i,j=v.astype(int),u.astype(int); a,b=v-i,u-j
k=(can[i,j]*(1-b)+can[i,j+1]*b)*(1-a)+(can[i+1,j]*(1-b)+can[i+1,j+1]*b)*a; k=np.clip(k*1.12,0,1); sl=slope[i,j]
dark,light=np.array([.25,.20,.165]),np.array([.93,.875,.81]); c=dark+(light-dark)*k[:,None]; c*=(1-.15*ss(1.60,1.42,Z))[:,None]
old=A[y,x,:3]; lum=old.mean(1); sat=(old.max(1)-old.min(1))/np.maximum(old.max(1),.01)
ragged=.035*(noise(s*24+90,Z*2)-.5); m=inside(X,Y,Z-ragged*ss(1.6,1.45,Z)*1.6,.008)
bad=np.maximum(ss(1.74,1.68,Z),ss(.62,.45,lum)*ss(1.80,1.76,Z)); m=m*bad
A[y,x,:3]=old*(1-m[:,None])+c*m[:,None]; im.pixels.foreach_set(A.ravel()); im.filepath_raw=os.path.join(out,"color-beard.png"); im.file_format="PNG"; im.save()
# the same locks as relief: across the beard, turned into each island's own directions
def way(ax):
    d=np.gradient(np.where(kn[...,None],pos,np.nan),axis=ax); d=np.nan_to_num(d); return d/np.maximum(np.linalg.norm(d,axis=-1,keepdims=True),1e-9)
tu,tv=(at(way(ax),y,x)[:,0] for ax in (1,0)); amp=np.clip(sl*.055,-1.1,1.1)*np.clip(m*1.2,0,1)
im,A=load("normal.png",True); w=(m*np.where(Z<1.66,1,.6))[:,None]; o=A[y,x,:3]*2-1; o=o*(1-w)+np.array([0,0,1.])*w; o[:,0]-=amp*tu; o[:,1]-=amp*tv; o/=np.linalg.norm(o,axis=1,keepdims=True); A[y,x,:3]=o*.5+.5; im.pixels.foreach_set(A.ravel()); im.filepath_raw=os.path.join(out,"normal-beard.png"); im.file_format="PNG"; im.save(); print("LOG beard texels",len(y),"changed",int((m>.4).sum()))
