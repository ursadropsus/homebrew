"""walkers and a carriage in eight poses, seen from five sides (the others are mirrored)"""
import sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from blend import *
from mathutils import Matrix
WHO=opt('who','0,1,2,3,4,c').split(','); PX=120; YAW=[0,45,90,135,180]; N_=8
for n,c in dict(black=(.035,.037,.06),brown=(.16,.085,.05),grey=(.15,.15,.18),trouser=(.09,.085,.10),blue=(.10,.17,.42),red=(.48,.07,.07),cream=(.66,.58,.46),violet=(.30,.22,.42),shawl=(.55,.42,.22),white=(.75,.7,.62),brolly=(.06,.075,.13),brolly2=(.17,.10,.19),brolly3=(.10,.16,.16),skin=(.70,.42,.30),hair=(.10,.05,.03),straw=(.62,.45,.2),wood=(.2,.1,.05),horse=(.20,.09,.045),mane=(.04,.025,.02),coach=(.05,.11,.085),coach2=(.02,.02,.028),gold=(.7,.45,.12),steel=(.05,.05,.06),pane=(.35,.42,.55)).items(): material(n,c,.65)
shining('lantern',(1,.62,.24),14,'a'); shining('inside',(1,.62,.30),.9,'a')
def P(me,at=(0,0,0),turn=(0,0,0),size=1): return put('f',me,at,turn,size)
V=Vector
def person(who,p):
    s=math.sin(2*math.pi*p); hip=.90-.025*abs(s); ang=lambda q:.46*math.sin(2*math.pi*(p+q))
    lady=who in (2,3,4); cloth={0:'black',1:'brown',2:'blue',3:'red',4:'cream'}[who]
    feet=[]
    for side,q in ((-1,0),(1,.5)):
        a=ang(q); lift=max(0,math.cos(2*math.pi*(p+q))); a2=a-.95*lift*(1 if a<.3 else .6); h=V((side*.09,0,hip)); k=h+.44*V((0,-math.sin(a),-math.cos(a))); f=k+.44*V((0,-math.sin(a2),-math.cos(a2))); feet.append((f,a2))
        if not lady: P(tube('thigh',h,k,.095,.075,'trouser',9)); P(tube('shin',k,f,.075,.055,'trouser',9))
        P(tube('foot',f+V((0,.04,-.03)),f+V((0,-.17,-.045)),.05,.04,'black',8))
    if lady:
        v=[];n=26;prof=[(.02,.47),(.10,.46),(.35,.38),(.65,.27),(.92,.17),(1.02,.135),(1.15,.155),(1.32,.185),(1.42,.15),(1.5,.06)]
        for z,r in prof:
            low=max(0,1-z/.95)
            for i in range(n):
                t=2*math.pi*i/n; x,y=math.cos(t)*r,math.sin(t)*r*(.92 if z>.95 else 1); fold=1+.05*low*math.sin(t*9+p*6.28)
                x=x*fold+low*.05*math.sin(2*math.pi*p+.6); y=y*fold+(.17*math.exp(-((z-.78)/.2)**2)+low*.13)*max(0,math.sin(t))-low*.05*math.cos(4*math.pi*p); v.append((x,y,z+(.012*abs(s) if z>.5 else 0)))
        f=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(prof)-1) for i in range(n)]; P(mesh('dress',v,f,cloth,True))
        if who!=3: P(lathe('shawl',[(.30,1.02),(.27,1.2),(.2,1.38),(.07,1.5)],{2:'violet',4:'shawl'}[who],14),(0,.02,0),(-.08,0,0),(1.05,.85,1))
        P(lathe('collar',[(.075,1.44),(.09,1.52),(.06,1.55)],'white',10))
    else:
        v=[];n=22;prof=[(.52,.27),(.75,.235),(1.0,.19),(1.2,.215),(1.36,.215),(1.45,.12),(1.52,.06)]
        for z,r in prof:
            low=max(0,1-(z-.5)/.5)
            for i in range(n): t=2*math.pi*i/n; v.append((math.cos(t)*r*1.12,math.sin(t)*r*(.78+.45*low*abs(s))+low*.05,z))
        f=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(prof)-1) for i in range(n)]; P(mesh('coat',v,f,cloth,True)); P(lathe('scarf',[(.085,1.43),(.10,1.5),(.07,1.55)],'white' if who else 'red',10))
    # arms: one swings, one may hold an umbrella
    sleeve='violet' if who==2 else cloth; roof=who in (0,2,4); w=.17 if lady else .23
    def arm(a,b,c): P(tube('upper',a,b,.062,.052,sleeve,8)); P(tube('lower',b,c,.05,.036,sleeve,8)); P(lathe('hand',[(0,-.045),(.04,0),(0,.045)],'skin',8),c)
    g=.55*math.sin(2*math.pi*p); a=V((-w,0,1.36)); b=a+.29*V((-.12,-math.sin(g),-math.cos(g))); c=b+.26*V((.05,-math.sin(g+.35),-math.cos(g+.35)))
    if who==3: b=V((-.24,.04,1.1)); c=V((-.06,-.22,1.08))
    arm(a,b,c)
    if who==1: P(tube('cane',c,V((c.x-.02,c.y-.1-.15*max(0,s),.03)),.014,.012,'wood',6))
    if roof:
        a=V((w,0,1.36)); b=V((w+.05,-.08,1.09)); c=V((w-.07,-.27,1.24)); arm(a,b,c); top=c+V((-.03,.03,.94)); P(tube('stick',c+V((0,0,-.1)),top,.013,.011,'wood',6))
        v=[];f=[];n=32; prof=[(.03,0),(.24,-.045),(.46,-.15),(.63,-.31)]
        for r,z in prof:
            for i in range(n): t=2*math.pi*i/n; e=abs(math.sin(4*t)); v.append((math.cos(t)*r*(1-.06*e),math.sin(t)*r*(1-.06*e),z+(.045*e if r>.6 else .02*e)))
        f=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(3) for i in range(n)]; P(mesh('brolly',v,f,{0:'brolly',2:'brolly2',4:'brolly3'}[who],True),top,(.16+.02*s,.05,0)); P(tube('tip',top,top+V((0,-.02,.09)),.012,.006,'wood',5))
    else:
        a=V((w,0,1.36)); g=-g; b=a+.29*V((.12,-math.sin(g),-math.cos(g))); c=b+.26*V((-.05,-math.sin(g+.35),-math.cos(g+.35)))
        if who==3: b=V((.24,.04,1.1)); c=V((.05,-.23,1.07)); P(lathe('muff',[(0,-.14),(.09,-.13),(.1,0),(.09,.13),(0,.14)],'white',10),(0,-.24,1.08),(0,math.pi/2,0))
        arm(a,b,c)
    P(lathe('head',[(0,1.52),(.06,1.54),(.095,1.61),(.10,1.68),(.075,1.76),(0,1.79)],'skin',12),(0,-.015,0)); P(lathe('hair',[(0,1.58),(.09,1.6),(.108,1.69),(.08,1.775),(0,1.8)],'hair',12),(0,.028,0))
    if lady: P(lathe('bun',[(0,-.06),(.06,0),(0,.06)],'hair',8),(0,.11,1.71)); P(lathe('hat',[(.02,1.90),(.10,1.88),(.115,1.79),(.22,1.765),(.23,1.755),(0,1.75)],{2:'black',3:'black',4:'straw'}[who],16),(0,-.02,0),(-.05,0,0)); P(tube('feather',(.09,.02,1.82),(.06,.2,1.95),.035,.012,{2:'white',3:'red',4:'violet'}[who],6))
    else: P(lathe('tophat',[(0,2.0),(.115,2.0),(.105,1.79),(.18,1.775),(.18,1.765),(0,1.76)],'black',18),(0,0,0),(-.04,0,0))
def coach(p):
    s=math.sin(4*math.pi*p); up=.018*s
    P(box('cab',(-.70,1.0,.72+up),(.70,2.9,2.3+up),'coach')); P(box('roof',(-.78,.9,2.3+up),(.78,3.0,2.4+up),'coach2')); P(box('floor',(-.72,-.1,.68+up),(.72,3.0,.78+up),'coach2')); P(box('box',(-.55,.15,.78+up),(.55,.8,1.35+up),'coach2'))
    for q in (-.71,.71): P(mesh('glass',[(q,1.45,1.35+up),(q,2.45,1.35+up),(q,2.45,2.12+up),(q,1.45,2.12+up)],[(0,1,2,3)],'inside'))
    P(mesh('front',[(-.5,.99,1.4+up),(.5,.99,1.4+up),(.5,.99,2.12+up),(-.5,.99,2.12+up)],[(0,1,2,3)],'inside')); P(mesh('back',[(-.32,2.91,1.6+up),(.32,2.91,1.6+up),(.32,2.91,2.05+up),(-.32,2.91,2.05+up)],[(0,1,2,3)],'inside'))
    for q in (-.82,.82):
        for y,r in ((.35,.46),(2.35,.62)):
            m=Matrix.Translation((q,y,r))@Matrix.Rotation(math.pi/2,4,'Y'); o=P(lathe('wheel',[(r-.075,-.04),(r,-.04),(r,.04),(r-.075,.04),(r-.075,-.04)],'coach2',28)); o.matrix_world=m
            for a in range(6): o=P(tube('spoke',(-r+.05,0,0),(r-.05,0,0),.022,.022,'gold',4)); o.matrix_world=m@Matrix.Rotation(a*math.pi/6-p*math.pi*2/3*2,4,'Z')
        P(lathe('lantern',[(0,-.15),(.09,-.12),(.11,.1),(0,.19)],'lantern',10),(q*.95,.72,1.72+up)); P(tube('shaft',(q*.5,-.0,.95),(q*.42,-2.4,1.1),.03,.025,'wood',6))
    P(lathe('driver',[(.28,1.3),(.27,1.55),(.2,1.75),(.26,1.98),(.13,2.12),(.06,2.18)],'grey',14),(0,.42,up)); P(lathe('dhead',[(0,2.15),(.09,2.22),(.1,2.32),(0,2.42)],'skin',10),(0,.40,up)); P(lathe('dhat',[(0,2.62),(.12,2.62),(.11,2.42),(.19,2.40),(0,2.39)],'black',14),(0,.42,up))
    for q in (-.2,.2): P(tube('darm',(q*1.2,.4,1.9+up),(q*.6,.02,1.6+up),.07,.05,'grey',7)); P(tube('rein',(q*.6,.0,1.6+up),(q*.55,-2.7,1.72),.01,.01,'black',4))
    # the horse, trotting
    b=.03*s; H=lambda *a:P(tube(*a))
    P(lathe('barrel',[(0,-1.02),(.2,-.98),(.31,-.7),(.33,-.2),(.31,.3),(.34,.72),(.24,.98),(0,1.04)],'horse',18),(0,-1.55,1.26+b),(-math.pi/2,0,0),(.92,1.05,1))
    H('neck',(0,-2.3,1.42+b),(0,-2.85,2.02+b),.24,.13,'horse',12); H('head',(0,-2.78,2.08+b),(0,-3.2,1.72+b),.125,.075,'horse',10); H('mane',(0,-2.18,1.62+b),(0,-2.74,2.2+b),.07,.06,'mane',6)
    for q in (-.06,.06): H('ear',(q,-2.76,2.15+b),(q*1.2,-2.74,2.31+b),.035,.01,'horse',5)
    H('tail',(0,-.55,1.42+b),(0,-.36,.72+b),.07,.03,'mane',6); H('collar',(0,-2.22,1.12+b),(0,-2.42,1.7+b),.29,.2,'mane',12)
    for q,y,ph in ((-.16,-2.2,0),(.16,-2.2,.5),(-.16,-.8,.5),(.16,-.8,0)):
        a=.5*math.sin(2*math.pi*(p+ph)); l=max(0,math.cos(2*math.pi*(p+ph))); a2=a-1.0*l; h=V((q,y,1.12+b)); k=h+.55*V((0,-math.sin(a),-math.cos(a))); f=k+.55*V((0,-math.sin(a2),-math.cos(a2))); H('leg',h,k,.115,.07,'horse',8); H('shin',k,f,.06,.05,'horse',7); H('hoof',f,f+V((0,-.03,-.06)),.06,.075,'mane',8)
def clear():
    for o in layers['f']: me=o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    layers['f'].clear()
air('a',(.34,.42,.72),1.0); sun('a',2.6,(1,.60,.28),(-.85,-.35,.32),.4); sun('a',1.0,(1,.74,.5),(.5,-.7,.7),.4)
camera(2.75,-5,50,14,99); cam=scene.camera; cam.data.type='ORTHO'; cam.data.dof.use_dof=False; scene.cycles.use_denoising=True
for g,what in lit.items():
    for w in what:
        if isinstance(w,tuple): w[0].default_value=w[1]
import blend
FOOT=.12
def cell(wide,high,px):
    w,h=round(wide*px),round(high*px); scene.render.resolution_x,scene.render.resolution_y=w,h; cam.data.ortho_scale=max(wide,high); e=math.radians(-5); f=V((0,math.cos(e),math.sin(e))); u=V((0,-math.sin(e),math.cos(e))); cam.location=u*(high/2-FOOT)-f*20; blend.W,blend.H=w,h
for who in WHO:
    c=who=='c'; wide,high=(5.4,3.1) if c else (2.0,2.62); px=130 if c else PX; FOOT=.42 if c else .12; cell(wide,high,px); yaws=[0,20,180,200] if c else YAW; out=[]
    for yaw in yaws:
        for k in range(N_):
            clear(); (coach if c else lambda p:person(int(who),p))(k/N_); bpy.context.view_layer.update(); R_=Matrix.Rotation(math.radians(yaw),4,'Z')@(Matrix.Translation((0,0,0)))
            for o in layers['f']: o.matrix_world=R_@o.matrix_world
            out.append(blend.shoot().astype(np.float16))
    np.save(str(Path(opt('out', '.'))/f'fig-{who}.npy'),np.stack(out).reshape(len(yaws),N_,*out[0].shape)); say(who,'done')
