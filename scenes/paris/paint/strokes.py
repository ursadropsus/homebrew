"""paints a picture: strokes with bristles, laid from broad to fine, each with its own thickness"""
import numpy as np, math
def blur(a,s):
    if s<.4: return a
    n=int(s*2.6)+1; k=np.exp(-np.arange(-n,n+1)**2/(2*s*s)); k/=k.sum(); a=a.astype(np.float32)
    if s>6:                                            # smaller first: as good and much quicker
        f=int(s//3); h,w=a.shape[:2]; H,W=h//f*f,w//f*f; b=a[:H,:W].reshape(H//f,f,W//f,f,*a.shape[2:]).mean((1,3)); b=blur(b,s/f); return big(b,h,w)
    for ax in (0,1):
        p=[(0,0)]*a.ndim; p[ax]=(n,n); q=np.pad(a,p,'edge'); o=np.zeros_like(a)
        for i,v in enumerate(k): o+=np.float32(v)*np.take(q,range(i,i+a.shape[ax]),ax) if False else np.float32(v)*(q[i:i+a.shape[0]] if ax==0 else q[:,i:i+a.shape[1]])
        a=o
    return a
def big(b,h,w):
    H,W=b.shape[:2]; y=np.clip((np.arange(h)+.5)*H/h-.5,0,H-1); x=np.clip((np.arange(w)+.5)*W/w-.5,0,W-1); j,i=y.astype(int),x.astype(int); J,I=np.minimum(j+1,H-1),np.minimum(i+1,W-1)
    sh=(1,)*(b.ndim-2); fy=(y-j).reshape(-1,1,*sh).astype(np.float32); fx=(x-i).reshape(1,-1,*sh).astype(np.float32)
    return (b[j][:,i]*(1-fx)+b[j][:,I]*fx)*(1-fy)+(b[J][:,i]*(1-fx)+b[J][:,I]*fx)*fy
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
class Brushes:
    NU,NV=96,40
    def __init__(s,n=48,seed=3):
        r=np.random.default_rng(seed); u=np.linspace(-1,1,s.NU)[:,None]; v=np.linspace(-1,1,s.NV)[None]; s.a=[]; s.h=[]; s.k=[]
        for _ in range(n):
            line=lambda fine: np.interp(np.linspace(0,1,s.NV),np.linspace(0,1,fine),r.random(fine))[None]
            b=.55*line(18)+.45*line(34); wob=np.interp(np.linspace(0,1,s.NU),np.linspace(0,1,7),r.normal(0,.07,7))[:,None]
            e0,e1=-.93+.16*line(13),.98-.42*line(15)**1.3; a=smooth(e0-.05,e0+.05,u)*(1-smooth(e1-.09,e1+.05,u))*(1-smooth(.80,.98,np.abs(v+wob)))
            dry=smooth(.05,1.05,u)*r.uniform(.2,.95); a=a*(1-dry*smooth(.42,.62,1-b))
            h=(.30+.70*b)*(1+.55*smooth(.5,.85,np.abs(v+wob)))*(1-.35*smooth(-.6,1,u)); h=h+.55*np.exp(-((u-e1+.12)/.09)**2)*b      # ridges, a lip at the sides, a lump where it's lifted off
            s.a.append(a); s.h.append(h*a); s.k.append(np.broadcast_to((b-.5)*2,(s.NU,s.NV)))
        s.a,s.h,s.k=(np.stack(q).astype(np.float32) for q in (s.a,s.h,s.k))
B=Brushes()
class Canvas:
    def __init__(s,ground):
        s.c=ground.astype(np.float32).copy(); s.h=np.zeros(ground.shape[:2],np.float32); s.on=np.zeros_like(s.h)
    def stroke(s,x,y,ang,L,Wd,col,which,bend=0,thick=1,opa=1,streak=.10):
        H,W=s.h.shape; r=int(L+Wd+abs(bend)*L)+2; x0,x1,y0,y1=max(0,int(x)-r),min(W,int(x)+r+1),max(0,int(y)-r),min(H,int(y)+r+1)
        ca,sa=math.cos(ang),math.sin(ang); ex,ey=abs(ca)*L+abs(sa)*Wd*(1.2)+abs(bend)*L+2,abs(sa)*L+abs(ca)*Wd*1.2+abs(bend)*L+2
        x0,x1,y0,y1=max(x0,int(x-ex)),min(x1,int(x+ex)+1),max(y0,int(y-ey)),min(y1,int(y+ey)+1)
        if x1<=x0 or y1<=y0: return
        dx=np.arange(x0,x1,dtype=np.float32)-x; dy=(np.arange(y0,y1,dtype=np.float32)-y)[:,None]
        u=(dx*ca+dy*sa)/L; v=(dy*ca-dx*sa)/Wd-bend*L/Wd*(u*u-.33)
        i=((u+1)*.5*(B.NU-1)+.5).astype(np.int32); j=((v+1)*.5*(B.NV-1)+.5).astype(np.int32); ok=(i>=0)&(i<B.NU)&(j>=0)&(j<B.NV)
        i=np.clip(i,0,B.NU-1); j=np.clip(j,0,B.NV-1); a=B.a[which][i,j]*ok*opa; q=(slice(y0,y1),slice(x0,x1)); A=a[...,None]
        s.c[q]=s.c[q]*(1-A)+(col*(1+streak*B.k[which][i,j][...,None]))*A
        s.h[q]=s.h[q]*(1-.62*a)+B.h[which][i,j]*ok*thick; s.on[q]=np.maximum(s.on[q],a)
def flow(ref,s=3,wide=10,guide=None,trust=1.0):
    """which way strokes run: along edges where there are any, else as the guide says"""
    g=blur(ref.mean(-1) if ref.ndim==3 else ref,s); gx=np.gradient(g,axis=1); gy=np.gradient(g,axis=0); xx,yy,xy=(blur(q,wide) for q in (gx*gx,gy*gy,gx*gy))
    e=xx+yy; w=trust*e/(e+np.percentile(e,60)+1e-9); two=np.arctan2(2*xy,xx-yy)+math.pi; c,si=np.cos(two)*w,np.sin(two)*w
    if guide is not None: c=c+np.cos(2*guide)*(1-w)*.8; si=si+np.sin(2*guide)*(1-w)*.8
    return .5*np.arctan2(si,c)
def paint(cv,ref,layers,angle,rng,vary=.05,hue=.06,need=None,where=None,sat=1.0,warm=None):
    """layers: (half width, half length, how close, how wrong it must be, thickness). need: 0..1, where small strokes are wanted. where: 0..1, where paint goes at all"""
    H,W=cv.h.shape; n_all=0
    for Wd,L,close,wrong,thick in layers:
        soft=blur(ref,Wd*.55); step=Wd*close; ys,xs=np.mgrid[0:H:step,0:W:step]; p=np.stack([xs.ravel(),ys.ravel()],1)+rng.uniform(-.6,.6,(xs.size,2))*step
        p=p[(p[:,0]>=0)&(p[:,0]<W-1)&(p[:,1]>=0)&(p[:,1]<H-1)]; xi,yi=p[:,0].astype(int),p[:,1].astype(int); keep=np.ones(len(p),bool)
        if wrong>0:
            err=blur(np.abs(cv.c-soft).max(-1),Wd*.5); lim=wrong if need is None else wrong*(1.9-1.5*need[yi,xi]); keep&=err[yi,xi]>lim
        if where is not None: keep&=rng.random(len(p))<where[yi,xi]
        p,xi,yi=p[keep],xi[keep],yi[keep]; order=rng.permutation(len(p)); p,xi,yi=p[order],xi[order],yi[order]; n=len(p); n_all+=n
        cols=soft[yi,xi].copy(); g=cols.mean(-1,keepdims=True); cols=g+(cols-g)*sat
        cols*=1+rng.normal(0,vary,(n,1)); t=rng.normal(0,hue,(n,1)); cols+=t*np.array([1,.05,-1.15])*(.25+g*.6)+rng.normal(0,hue*.35,(n,1))*np.array([-.5,1,-.5])*(.2+g*.5)      # broken colour: warmer and cooler side by side
        ang=angle[yi,xi]+rng.normal(0,.13,n); ls=L*rng.uniform(.65,1.25,n); ws=Wd*rng.uniform(.75,1.2,n); br=rng.integers(0,len(B.a),n); bd=rng.normal(0,.10,n); fl=rng.random(n)<.5
        for k in range(n): cv.stroke(p[k,0],p[k,1],ang[k]+(math.pi if fl[k] else 0),ls[k],ws[k],np.clip(cols[k],0,1.25),br[k],bd[k],thick)
    return n_all
def normals(h,k):
    return -np.gradient(h,axis=1)*k,-np.gradient(h,axis=0)*k
