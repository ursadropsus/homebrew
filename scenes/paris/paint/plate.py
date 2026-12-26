"""the street painted: one of three paintings of the same picture (SEED), so that spots of it can be painted again while one watches"""
import sys,time; SEED=int(sys.argv[1]); import numpy as np,math; from strokes import *
t0=time.time(); a=np.load('street.npy'); w=np.load('where.npy'); H,W=a.shape[:2]; rng=np.random.default_rng(5); yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
hit=a[...,3:]; dist=np.where(w[...,3]>0,w[...,0],400); far=big(dist,H,W); kind=w[np.minimum(yy.astype(int)//8,w.shape[0]-1),np.minimum(xx.astype(int)//8,w.shape[1]-1),2]
n1,n2=(blur(rng.random((H,W)),s) for s in (70,24)); n1,n2=((n-n.mean())/n.std() for n in (n1,n2))
# evening sky: lemon and rose low down, violet and slate above, clouds lit from under
hx,hy=W*.507,H*.575; up=np.clip((hy-yy)/hy,0,1); q=blur(rng.random((H,W)),40); streaks=np.sin((yy*2.2+xx*.35)/95+n1*1.5)*.5+n2*.25; k=np.clip(up+streaks*.10,0,1)[...,None]; C=lambda *v:np.array(v,np.float32)
sky=C(.97,.80,.55)*(1-smooth(0,.26,k))+C(.84,.60,.58)*(smooth(0,.26,k)-smooth(.2,.55,k))+C(.52,.51,.66)*(smooth(.2,.55,k)-smooth(.5,.95,k))+C(.33,.38,.54)*smooth(.5,.95,k)
sky+=np.clip(streaks,0,1)[...,None]*C(.20,.13,.09)*(1-k*.6)
lin=np.maximum(a[...,:3],0)*1.75; dev=lin*(1+lin*.10)/(1+lin); im=np.clip(dev,0,1)**(1/2.1)
haze=(1-np.exp(-np.maximum(far-14,0)/190))[...,None]; im=im*(1-haze*.75)+C(.74,.62,.62)*haze*.75
ref=im*np.clip(hit,0,1)+sky*(1-np.clip(hit,0,1)); glow=blur(np.maximum(ref-.80,0),26)*1.5+blur(np.maximum(ref-.85,0),7)*.8; ref=ref+glow*C(1,.72,.40)
g=ref.mean(-1,keepdims=True); ref=g+(ref-g)*1.10; ref+=C(.035,.03,.085)*(1-smooth(0,.42,g))+C(.035,.01,-.05)*smooth(.55,.95,g); ref=np.clip(ref,0,1.05); None
skyg=-.30+.5*n1*.6; vert=np.full((H,W),math.pi/2,np.float32)+.12*n2; ground=.10*n2; leaf=n2*2.4+n1
guide=np.where(kind==1,ground,np.where(kind==2,vert,np.where(kind==3,leaf,np.where(kind==0,skyg,vert)))).astype(np.float32); ang=flow(ref,2.2,8,guide,1.0)
e=np.abs(np.gradient(ref.mean(-1),axis=1))+np.abs(np.gradient(ref.mean(-1),axis=0)); near=np.where(kind==4,1,.0); need=np.clip(blur(e,6)*14+blur(near,8)*.55,0,1)*(1-.55*smooth(60,300,far)*(kind!=0))
rng=np.random.default_rng(100+SEED); ref=ref*(1+(SEED-1)*.10*(blur((ref.min(-1)>.72).astype(np.float32),14)*hit[...,0])[...,None])
cv=Canvas(np.broadcast_to(C(.36,.27,.30),(H,W,3)))          # a warm ground that shows between the strokes
n=paint(cv,ref,[(19,62,.72,0,1),(11,38,.78,.055,1),(6.4,22,.8,.07,.95),(3.6,13,.85,.10,.8),(2.1,8,.95,.17,.6)],ang,rng,.075,.10,need,None,1.06)
# last of all the lights: thick dabs of nearly pure paint
br=ref.max(-1)*(ref.mean(-1)>.80)*hit[...,0]; ys,xs=np.nonzero(br>.98); pick=rng.permutation(len(ys))[:900]
for i in pick:
    y,x=ys[i],xs[i]; c=np.clip(ref[y,x]*C(1.05,.98,.78)+rng.normal(0,.03,3),0,1.15); cv.stroke(x,y,ang[y,x] if kind[y,x]!=1 else rng.normal(0,.15),rng.uniform(5,11),rng.uniform(2.2,4),c,rng.integers(0,48),0,1.7)
nx,ny=normals(blur(cv.h,.6),1.0); l=np.sqrt(nx*nx+ny*ny+1); L=np.array([-.5,-.62,.60]); d=(nx*L[0]+ny*L[1]+L[2])/l; s=np.maximum(0,(nx*-.30+ny*-.37+.88)/l)**38
o=cv.c*(1+(d-L[2])*.42)[...,None]+((s-.0)*.05*(d>L[2]+.05))[...,None]; np.save(f'plate{SEED}.npy',o.astype(np.float32)); print('strokes',n,round(time.time()-t0,1))
