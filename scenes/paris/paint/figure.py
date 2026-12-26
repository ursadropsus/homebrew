"""the people and the carriage painted, pose by pose: <who> <which side> <sizes>"""
import sys,time; import numpy as np,math; from strokes import *
w=sys.argv[1]; c=w=='c'; a=np.load(f'fig-{w}.npy').astype(np.float32); part=sys.argv[2]; levs=sys.argv[3]; a=a[int(part):int(part)+1]; ny_,nk,h,wd=a.shape[:4]; px=130 if c else 120; foot=round((.42 if c else .12)*px); rng=np.random.default_rng(40+ord(w)+int(part)); C=lambda *v:np.array(v,np.float32); t0=time.time()
def shrink(q,f):
    H,W=round(q.shape[0]*f),round(q.shape[1]*f); return big(blur(q,.45/f),H,W)
for lev,f,sizes,haze in (('L',1,[(8,20),(5,13),(2.9,8.5)],0),('M',.45,[(4.2,11),(2.2,6.5)],.12),('S',.2,[(2.2,5.5),(1.2,3.2)],.30)):
    if lev not in levs: continue
    if lev=='L': sizes=sizes if not c else [(9,24),(5.5,15),(3,9)]
    rows=[]
    for y in range(ny_):
        row=[]
        for k in range(nk):
            p=a[y,k] if f==1 else shrink(a[y,k],f); H,W=p.shape[:2]; base=H-round(foot*f); R=round(H*.42); al=p[...,3]
            lin=np.maximum(p[...,:3],0); wide=blur(lin,3*f+1); wa=blur(al,3*f+1)[...,None]; un=np.where(al[...,None]>.5,lin/np.maximum(al[...,None],.01),wide/np.maximum(wa,.02))
            un=un*(.25 if not c else .34)*C(1.0,.96,1.08); hot=np.minimum(lin.max(-1),1)>.6; un=np.where((hot&c)[...,None],lin,un); l=un*1.75; ref=np.clip(l*(1+l*.1)/(1+l),0,1)**(1/2.1); g=ref.mean(-1,keepdims=True); ref=g+(ref-g)*1.12+C(.03,.02,.075)*(1-smooth(0,.4,g)); ref=np.clip(ref,0,1.05)*(1-haze)+C(.60,.51,.55)*haze
            hw=(smooth(.30,.55,lin.max(-1))*c)[...,None]; ref=ref*(1-hw)+C(1.0,.80,.44)*hw*(.86+.16*g/max(1e-3,float(g.max())))
            full=np.zeros((base+R,W,4),np.float32); solid=smooth(.35,.65,al)
            cv=Canvas(ref); d=flow(ref,1.2*f+.5,3*f+1,np.full((H,W),math.pi/2,np.float32),1.0)
            for i,(wd_,ln) in enumerate(sizes): paint(cv,ref,[(wd_,ln,.7,0 if i==0 else .085,1)],d,rng,.13,.17,None,(al>.55)*1.0,1.05)
            col=cv.c[:base]; on=np.maximum(smooth(.45,.75,cv.on),solid*.0)[:base]; hh=blur(cv.h,.6); nx,ny=normals(hh,.8); dd=1+(nx*-.5+ny*-.62)[:base]*.20; full[:base,:,:3]=col*dd[...,None]; full[:base,:,3]=on
            # in the wet stone: upside down, drawn out, broken into flat dabs
            up=ref[:base][::-1]; ua=al[:base][::-1]; n=np.clip((np.arange(R)*1.35).astype(int),0,base-1); rr,ra=up[n],ua[n]; r0=rr*.72+C(.12,.11,.20)*.28; rv=Canvas(r0); flat=np.zeros((R,W),np.float32)
            for i,(wd_,ln) in enumerate(sizes[:3]): paint(rv,r0,[(wd_*.8,ln*.9,.8,0 if i==0 else .05,1)],flat,rng,.10,.10,None,(ra>.5)*(1-.45*np.arange(R)/R)[:,None],1.05)
            full[base:,:,:3]=rv.c; full[base:,:,3]=np.clip(rv.on,0,1)*(.88*(1-np.arange(R)/R)**.7)[:,None]; row.append(full)
        rows.append(np.concatenate(row,1))
    np.save(f'part-{w}{lev}{part}.npy',np.concatenate(rows,0)); 
print(w,row[0].shape,round(time.time()-t0,1))
