"""The drum sounds of BROKEN BEAT: every one worked out here from tones and noise, no recording is in them.

    PY -I tools/broken-beat-sounds.py [folder]        (PY = the Python inside Blender: it has numpy; ffmpeg has to be on the path)

Writes broken-beat.ogg + broken-beat.json (where each sound is in it) into devices/recordings, or into the folder given.
A soft hit is another sound, not a quieter one: kick0 to kick4 and snare0 to snare4 go from soft to hard. The dice are fixed, so it always writes the same ones;
keep the order of the lines, or all of them change."""
import json, subprocess, sys, wave
from pathlib import Path
import numpy as np

OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "devices" / "recordings"
sr = 48000; rng = np.random.default_rng(11)

def filt(x,lo=None,hi=None,o=2):
    N=len(x)+4096; F=np.fft.rfft(x,N,axis=0); f=np.fft.rfftfreq(N,1/sr); g=np.ones_like(f)
    if lo: g*=1/np.sqrt(1+(lo/np.maximum(f,1))**(2*o))
    if hi: g*=1/np.sqrt(1+(f/hi)**(2*o))
    return np.fft.irfft(F*(g if x.ndim==1 else g[:,None]),N,axis=0)[:len(x)]
T=lambda d: np.arange(int(d*sr))/sr
noise=lambda d: rng.standard_normal(int(d*sr))
def kick(f=52,drop=140,fast=38,long=.34,knock=.5,dirt=2.2):
    t=T(long*2.6); x=np.sin(2*np.pi*(f*t+drop/fast*(1-np.exp(-t*fast))))*np.exp(-t/long); k=np.sin(2*np.pi*(180*t+3*(1-np.exp(-t*90))))*np.exp(-t*45)*knock+filt(noise(long*2.6),700,3800)*np.exp(-t*170)*.35*knock
    return np.tanh((x+k)*dirt)/dirt*1.4*np.minimum(1,(t[::-1])/.01)
def snare(f=182,wires=1.,long=.13,tone=.7,lo=900,hi=7000,dirt=2.6):
    t=T(.5); b=(np.sin(2*np.pi*(f*t+1.1*(1-np.exp(-t*110))))*np.exp(-t*19)+.5*np.sin(2*np.pi*f*1.62*t)*np.exp(-t*27)+.2*np.sin(2*np.pi*f*2.71*t)*np.exp(-t*45))*tone
    z=filt(noise(.5),lo,hi)*(np.exp(-t/long)*.55+np.exp(-t*85)*.6)*wires; return np.tanh((b+z)*dirt)/dirt
def hat(long=.035,lo=6500,hi=13000,metal=.4):
    t=T(max(.06,long*5)); m=sum(np.sign(np.sin(2*np.pi*q*t+i)) for i,q in enumerate((327,482,661,845,1121,1408)))/6; return filt(noise(max(.06,long*5))*(1-metal)+m*metal*2.2,lo,hi,3)*np.exp(-t/long)
def ride(f=1): t=T(1.1); m=sum(np.sin(2*np.pi*q*f*t+i*2)*np.exp(-t*(3+i*.7)) for i,q in enumerate((623,941,1377,2210,3104,4180,5390)))/5; return (m*.5+filt(noise(1.1),5000,11000)*np.exp(-t*9)*.35)
def tom(f=88,long=.22): t=T(.8); return np.tanh((np.sin(2*np.pi*(f*t+1.6*(1-np.exp(-t*30))))*np.exp(-t/long)+filt(noise(.8),300,2200)*np.exp(-t*60)*.25)*2)/2
def click(f=2400): t=T(.03); return (np.sin(2*np.pi*f*t)*np.exp(-t*260)+filt(noise(.03),3000,12000)*np.exp(-t*420)*.8)

gs=[snare(176+d*3,.6,.05,.5,700,3800) for d in range(4)]; hs=[hat(.026+.008*i,5200,11000,.3) for i in range(4)]; tight=hat(.013,8000,15000,.1); tick=[click(f)*.5 for f in(1900,2600,3400)]
def pad(*q): m=max(len(x) for x in q); return sum(np.pad(x,(0,m-len(x))) for x in q)
KICK=np.tanh(pad(kick(50,150,40,.24,.9,2.6),kick(47,220,60,.13,.5,1.6)*.6)*1.5)/1.25; PUSH=np.tanh(pad(kick(54,130,45,.15,.9,2.6))*1.4)/1.25
clap=lambda: (lambda t: sum(np.where(t>=d,np.exp(-(t-d).clip(0)*(90 if d<.02 else 24)),0) for d in(0,.009,.021))*filt(noise(.3),900,5200)*.35)(T(.3))
SNARE=[np.tanh(pad(snare(186+d,1.,.12,.9),snare(236,.7,.05,.5,1800,11000,1.6)*.55,clap()*.8)*1.5)/1.2 for d in(0,3)]; RIM=np.tanh(pad(snare(236,.6,.035,.7,1500,9000,1.6),tick[0])*1.3)/1.2
# a soft hit is another sound, not a quieter one: duller, shorter; and never twice the same
SOFT=[.2,.4,.6,.8,1.]
def snareAt(v): d=rng.uniform(-3,3); return np.tanh(pad(snare(184+d+5*v,.35+.65*v,.05+.08*v,.55+.4*v,700+200*v,2600+5200*v**1.3),(snare(236,.7,.05,.5,1800,11000,1.6)*.55+0)*max(0,v-.45)*1.7,clap()*.9*max(0,v-.55)*2)*(1+.6*v))/1.2
def kickAt(v): d=rng.uniform(-1,1); return np.tanh(pad(kick(50+d,90+70*v,40,.13+.11*v,.25+.7*v,1.6+v),kick(47,220,60,.13,.5,1.6)*.6*v)*(1+.5*v))/1.25
SN={v:[snareAt(v) for _ in range(5)] for v in SOFT}; KK={v:[kickAt(v) for _ in range(4)] for v in SOFT}
KN=np.tanh(pad(snare(150,.55,.02,.9,900,4200,2.2)*.8,tick[1]*.5))
def env(x,a=.001): m=max(2,int(a*sr)); x=x.copy(); x[:m]*=np.linspace(0,1,m); x[-m*3:]*=np.linspace(1,0,m*3); return x
def metal(f,long,parts=(1,1.47,2.09,2.56,3.42,4.18)): t=T(long*4); return env(sum(np.sin(2*np.pi*f*q*t+i)*np.exp(-t/long*(1+i*.45))/(1+i*.35) for i,q in enumerate(parts))*.42+filt(noise(long*4),3000,9000)*np.exp(-t*300)*.5)
def zap(f0,f1,long): t=T(long); return env(np.tanh(np.sin(2*np.pi*(f1*t+(f0-f1)*long*.18*(1-np.exp(-t/(long*.18)))))*2)*np.exp(-t/(long*.4))*.6)
def crush(x,hold,levels): i=(np.arange(len(x))//hold)*hold; return env(np.round(x[i]*levels)/levels)
def scratch(long,turns): t=T(long); p=(.5-.5*np.cos(2*np.pi*turns*t/long)); src=filt(noise(.4),500,5000)*.6+np.sign(np.sin(2*np.pi*310*T(.4)))*.25; v=np.abs(np.gradient(p)); return env(np.interp(p*.13*sr,np.arange(len(src)),src)*(v/v.max())**.6,.004)
def freeze(x,sec):                               # one moment held still: its colour, without its time
  L=int(sec*sr); m=np.abs(np.fft.rfft(x*np.hanning(len(x)))); m=np.interp(np.linspace(0,1,L//2+1),np.linspace(0,1,len(m)),m); y=np.stack([np.fft.irfft(m*np.exp(2j*np.pi*rng.random(L//2+1)),L) for _ in(0,1)],1); return y/np.sqrt((y**2).mean())
TOM=[tom(f,l) for f,l in((172,.12),(128,.16),(94,.2))]; TIN=metal(612,.05); CLANK=metal(338,.13); GLASS=metal(1870,.09,(1,1.83,2.71)); WOOD=env(np.sin(2*np.pi*880*T(.06))*np.exp(-T(.06)*90)+np.sin(2*np.pi*1420*T(.06))*np.exp(-T(.06)*120)*.5)
SHAKE=env(filt(noise(.09),4200,9500)*np.sin(np.pi*np.linspace(0,1,int(.09*sr)))**2*.9,.004); BITSN=crush(snareAt(.9),14,5); BITTOM=crush(tom(150,.14),22,4); BACK=env(snareAt(.8)[::-1][-int(.26*sr):]*np.linspace(0,1,int(.26*sr))**2)
CLAP=env(clap()*1.6); BRUSH=env(filt(noise(.16),1200,6500)*np.exp(-T(.16)*16)*.5,.01); BOOM=env(np.sin(2*np.pi*(41*T(.7)+3.4*(1-np.exp(-T(.7)*9))))*np.exp(-T(.7)*4.4))
SCR=[scratch(.24,1.5),scratch(.2,1),scratch(.32,2.5)]; ZAP=[zap(2600,180,.13),zap(420,2400,.09)]; DUST=[env(crush(filt(noise(.02+.01*i),1500+900*i,9000)*.8,5+4*i,3)) for i in range(4)]
items={}
def add(k,*xs): items[k]=[np.asarray(x_,float) for x_ in xs]
for i,v in enumerate(SOFT): add(f'kick{i}',*KK[v][:3]); add(f'snare{i}',*SN[v][:4])
add('knock',KN); add('rim',RIM); add('hat',*hs); add('open',hat(.12,5200,12000,.35)); add('tight',tight); add('ride',ride()); add('wood',WOOD); add('tin',TIN); add('clank',CLANK); add('glass',GLASS); add('tom',*TOM); add('bitsnare',BITSN); add('bittom',BITTOM); add('clap',CLAP); add('shaker',SHAKE); add('back',BACK); add('scratch',*SCR); add('zap',*ZAP); add('dust',*DUST); add('brush',BRUSH)
h=freeze(snareAt(1),2.4)*.085*2.1/.95; add('hold',h[:,0],h[:,1])
out=[];book={};at=0
for k,xs in items.items():
  book[k]=[]
  for x_ in xs:
    e=np.abs(x_); q=np.nonzero(e>e.max()*.0015)[0][-1]+1 if k!='hold' else len(x_); x_=x_[:min(len(x_),q+200)].copy(); m=min(200,len(x_)//4); x_[-m:]*=np.linspace(1,0,m) if k!='hold' else 1
    book[k].append([at,len(x_)]); out.append(x_); out.append(np.zeros(1400)); at+=len(x_)+1400
X=np.concatenate(out); g=.97/np.abs(X).max()
with wave.open(str(OUT/'broken-beat.wav'),'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((X*g*32767).astype(np.int16).tobytes())
KEEP='--wav' in sys.argv
subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(OUT/'broken-beat.wav'),'-c:a','libvorbis','-q:a','7',str(OUT/'broken-beat.ogg')],check=True)
if not KEEP: (OUT/'broken-beat.wav').unlink()
(OUT/'broken-beat.json').write_text(json.dumps({'rate':sr,'length':len(X),'gain':round(1/g,5),'sounds':book})+'\n',newline='\n'); print(round(len(X)/sr,1),'seconds,',len(book),'sounds')
