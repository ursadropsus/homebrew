"""the stall or the goods painted, with the brush of the street: stall | goods"""
import sys; import numpy as np,math; from strokes import *
what=sys.argv[1]; a=np.load(what+'.npy').astype(np.float32); H,W=a.shape[:2]; rng=np.random.default_rng(11); al=a[...,3]; C=lambda *v:np.array(v,np.float32); st=what=='stall'
lin=np.maximum(a[...,:3],0); wide=blur(lin,4); wa=blur(al,4)[...,None]; un=np.where(al[...,None]>.5,lin/np.maximum(al[...,None],.01),wide/np.maximum(wa,.02))
l=un*(1.55 if st else 1.5); g=l.mean(-1,keepdims=True); ref=np.clip(l*(1+l*.1)/(1+l),0,1)**(1/2.1); g=ref.mean(-1,keepdims=True); ref=g+(ref-g)*1.18+C(.03,.02,.075)*(1-smooth(0,.4,g)); ref=np.clip(ref,0,1.05); hot=smooth(1.6,3.5,lin.max(-1))[...,None]*st; ref=ref*(1-hot)+C(1.0,.88,.52)*hot
d=flow(ref,1.6,4,np.full((H,W),0 if st else math.pi/2,np.float32),1.0); cv=Canvas(ref); on=(al>.55)*1.0; e=np.abs(np.gradient(ref.mean(-1),axis=1))+np.abs(np.gradient(ref.mean(-1),axis=0)); need=np.clip(blur(e,3)*12,0,1)
sizes=[(9,26,.7,0),(5,14,.72,.05),(2.8,8,.8,.07),(1.7,5,.9,.10)] if st else [(8,20,.7,0),(5,15,.72,.04),(3,10,.8,.06),(2,6,.9,.10)]
for wd,ln,cl,wr in sizes: paint(cv,ref,[(wd,ln,cl,wr,1)],d,rng,.09 if st else .035,.10 if st else .035,need if wr else None,on,1.05)
nx,ny=normals(blur(cv.h,.6),.8); dd=1+(nx*-.5+ny*-.62)*.20; o=np.zeros((H,W,4),np.float32); o[...,:3]=np.clip(cv.c*dd[...,None],0,1); o[...,3]=np.maximum(smooth(.45,.75,cv.on),smooth(.5,.8,al))
if st: np.save('shop.npy',o)
else:
    for n,q in zip(('metal','glow','runny','comb','star','flower','bird','wave'),np.split(o,8,1)): np.save(f'good-{n}.npy',q)
print(what,o.shape)
