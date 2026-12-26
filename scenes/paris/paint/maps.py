"""what the scene's painting pass needs to know of the street: how far away everything is (depth), which way strokes run (flow), what can hide a walker (cover)"""
import json,math; import numpy as np; from strokes import *
enc=lambda d:np.clip(np.log2(np.maximum(d,5)/5)/7,0,1)                    # as enc() in street.js
grey=lambda a:np.repeat(np.clip(a,0,1)[...,None],3,-1).astype(np.float32)
w=np.load('where.npy'); d=enc(np.where(w[...,3]>0,w[...,0],600)); np.save('depth.npy',grey(big(blur(d,.6),324,512)))
p=np.load('plate1.npy'); H,W=p.shape[:2]; k=big(w[...,2],H,W); g=np.where((k>.5)&(k<1.5),0,np.where(k<.5,-.35,math.pi/2)).astype(np.float32); a=flow(p,5,16,g,1.0)
f=blur(np.stack([np.cos(2*a),np.sin(2*a),a*0],-1),5); np.save('flow.npy',(f*.5+.5)[2::4,2::4].astype(np.float32))
T=json.load(open('things.json')); L=np.array([1.0]+[float(enc(np.float64(t[2]))) for t in T]+[1.0]*240); np.save('cover.npy',grey(L[np.load('ids.npy')]))
