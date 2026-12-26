"""PARIS, the street itself: a boulevard after the rain, modelled and rendered as light, without the people who are near. Also which thing is where (ids) and how far away (where)"""
import sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from blend import *
import math
OUT = Path(opt('out', '.'))
# a boulevard after rain, the blue hour, gaslight
material('stone1', (.42,.36,.29), vary=.18, scale=.5); material('stone2', (.36,.32,.29), vary=.18, scale=.4); material('stone3', (.46,.38,.27), vary=.2, scale=.6)
material('zinc', (.13,.16,.21), .5, vary=.2, scale=.4); material('ironwork', (.03,.035,.04), .5); material('dark', (.05,.045,.06), .7)
material('cobble', (.075,.075,.09), .13, vary=.45, scale=.7, bump=.35); material('walk', (.14,.13,.135), .22, vary=.35, scale=.8, bump=.2)
material('bark', (.06,.045,.04)); material('leafa', (.95,.50,.08), .8, vary=.4, scale=3); material('leafb', (.80,.62,.14), .8, vary=.4, scale=3)
for n,c in dict(coat1=(.03,.03,.05), coat2=(.07,.045,.04), dress1=(.10,.13,.28), dress2=(.32,.07,.09), dress3=(.28,.24,.32), dress4=(.55,.50,.42), brolly=(.045,.05,.075), brolly2=(.09,.07,.11), skin=(.55,.33,.23), horse=(.10,.05,.03), horse2=(.35,.32,.3), coach=(.05,.03,.035), coach2=(.05,.10,.075), green=(.03,.10,.07), hat=(.45,.13,.08)).items(): material(n,c,.6)
shining('winA',(1,.55,.20),1.5,'a'); shining('winB',(1,.66,.34),.8,'a'); material('pane',(.05,.07,.12),.15)
shining('shop',(1,.56,.20),1.9,'a'); shining('gas',(1,.70,.34),30,'a'); shining('lantern',(1,.42,.14),40,'a')
shining('awn',(.5,.08,.05),.15,'a',(.45,.07,.05)); shining('poster1',(.9,.6,.3),.5,'a',(.5,.4,.2)); shining('poster2',(.8,.2,.12),.4,'a',(.5,.1,.08))
ROAD, PAVE = 8.5, 7.0
def quad(v,f,a,b,c,d,m): k=len(v); v.extend((a,b,c,d)); f.append(((k,k+1,k+2,k+3),m))
def house(s, y0, y1, h):
    x = s*(ROAD+PAVE); w = R.choice(('stone1','stone2','stone3'))
    put('s', box('house',(min(x,x+s*14),y0,0),(max(x,x+s*14),y1,h),w))
    # mansard roof
    a,b = x+s*.2, x+s*2.6; v=[(a,y0,h),(a,y1,h),(b,y1,h+4.4),(b,y0,h+4.4),(x+s*14,y1,h+4.6),(x+s*14,y0,h+4.6),(x+s*14,y0,h),(x+s*14,y1,h)]
    put('s', mesh('roof',v,[(0,1,2,3),(3,2,4,5),(0,3,5,6),(1,7,4,2)],'zinc'))
    for z in (4.3,h-.1): put('s', box('cornice',(min(x-s*.45,x),y0,z),(max(x-s*.45,x),y1,z+.35),w))
    for _ in range(R.randint(2,4)):
        c=R.uniform(y0+1,y1-1); put('s', box('stack',(min(b,b+s*1.1),c-.8,h+3),(max(b,b+s*1.1),c+.8,h+6.4+R.random()),'stone2'))
        for q in (-.4,0,.4): put('s', tube('pot',(b+s*.5,c+q,h+6.2),(b+s*.5,c+q,h+7.6),.13,.1,'hat',8))
    v,f=[],[]; mats=['pane','winA','winB','shop','awn','ironwork']; e=x-s*.04
    n=max(2,int((y1-y0)/2.6)); st=(y1-y0)/n
    for i in range(n):
        c=y0+(i+.5)*st; z=5.2
        while z<h-2.2:
            m=R.choices((0,1,2),(9,2,2))[0]; quad(v,f,(e,c-.55,z),(e,c+.55,z),(e,c+.55,z+2.3),(e,c-.55,z+2.3),m)
            for q in (-1,1): quad(v,f,(e-s*.02,c+q*.75-.17,z-.05),(e-s*.02,c+q*.75+.17,z-.05),(e-s*.02,c+q*.75+.17,z+2.35),(e-s*.02,c+q*.75-.17,z+2.35),0) if R.random()<.7 else None
            z+=3.5
        # dormer
        put('s', box('dormer',(min(x+s*.3,x+s*2),c-.7,h+.6),(max(x+s*.3,x+s*2),c+.7,h+2.9),'zinc')); d=x+s*.26
        quad(v,f,(d,c-.45,h+.9),(d,c+.45,h+.9),(d,c+.45,h+2.5),(d,c-.45,h+2.5),R.choice((0,0,1,2)))
        if R.random()<.88: quad(v,f,(e,c-st*.4,.7),(e,c+st*.4,.7),(e,c+st*.4,3.2),(e,c-st*.4,3.2),3)
        if R.random()<.55: quad(v,f,(e,c-st*.46,3.7),(e,c+st*.46,3.7),(e-s*1.9,c+st*.46,2.85),(e-s*1.9,c-st*.46,2.85),4)
    for z in (5.0,h-5.6): quad(v,f,(e-s*.6,y0+.4,z),(e-s*.6,y1-.4,z),(e-s*.6,y1-.4,z+.75),(e-s*.6,y0+.4,z+.75),5)
    put('s', mesh('front',v,f,mats))
for s in (-1,1):
    y=-4
    while y<330:
        d=R.uniform(13,22); house(s,y,y+d,R.uniform(17.5,21.5)); y+=d
        if R.random()<.18: y+=7
put('s', mesh('road',[(-ROAD,-6,0),(ROAD,-6,0),(ROAD,900,0),(-ROAD,900,0)],[(0,1,2,3)],'cobble'))
for s in (-1,1): put('s', box('pave',(min(s*ROAD,s*30),-6,-.2),(max(s*ROAD,s*30),900,.15),'walk'))
# an opera house closing the far end
put('s', box('far',(-24,345,0),(24,360,20),'stone3')); put('s', lathe('dome',[(13,20),(13,24),(12,29),(8,34),(3,37),(1.4,38),(1.2,42),(0,44)],'zinc',32),(0,352,0))
THINGS=[]
def number(k0,x,y,kind):
    if y>62: return
    THINGS.append([kind,x,y])
    for o in layers['s'][k0:]: o.pass_index=len(THINGS)
bulb=lathe('bulb',[(0,-.24),(.17,-.2),(.24,.14),(.12,.3),(0,.32)],'gas',12)
def lampost(x,y,power=260):
    k0=len(layers['s'])
    put('s', lathe('foot',[(.32,.1),(.30,.5),(.14,.9),(.10,1.6),(.075,3.6),(.14,3.75),(.05,3.9)],'ironwork',12),(x,y,0)); put('s',bulb,(x,y,4.25)); put('s',lathe('cap',[(.33,4.55),(.1,4.85),(0,5.05)],'ironwork',10),(x,y,0))
    lamp('a',(x,y,4.2),power,(1,.60,.26),.25); number(k0,x,y,'lamp')
for i in range(15):
    for s in (-1,1):
        y=9.5+i*15+(5 if s>0 else 0); lampost(s*(ROAD+.7),y,230 if y<130 else 150)
blade=mesh('leaf',[(-.16,0,0),(0,-.11,0),(.16,0,0),(0,.11,0)],[(0,1,2,3)],'leafa'); blade2=mesh('leaf',[(-.16,0,0),(0,-.11,0),(.16,0,0),(0,.11,0)],[(0,1,2,3)],'leafb')
def tree(x,y,h):
    k0=len(layers['s'])
    put('s', tube('trunk',(x,y,0),(x+R.uniform(-.2,.2),y,h*.5),.17,.11,'bark',8)); v,f=[],[]
    for _ in range(16):
        a=R.uniform(0,6.28); put('s', tube('twig',(x,y,h*R.uniform(.32,.5)),(x+math.cos(a)*R.uniform(.8,2),y+math.sin(a)*R.uniform(.8,2),h*R.uniform(.65,1)),.05,.012,'bark',5))
    for _ in range(2600):
        a=R.uniform(0,6.28); r=2.1*R.random()**.5; z=h*.7+R.gauss(0,h*.15); q=Vector((x+math.cos(a)*r,y+math.sin(a)*r,z)); u=Vector((R.gauss(0,1),R.gauss(0,1),R.gauss(0,1))).normalized()*.11; w=u.orthogonal().normalized()*.08
        k=len(v); v.extend((q-u,q-w,q+u,q+w)); f.append(((k,k+1,k+2,k+3),R.choice((0,0,1))))
    put('s', mesh('crown',v,f,['leafa','leafb'])); number(k0,x,y,'tree')
for i in range(13):
    for s in (-1,1): tree(s*(ROAD+1.7),17+i*15+(5 if s>0 else 0),R.uniform(7,9))
def person(x,y,kind,up=True,size=1,turn=0):
    g=0.15 if abs(x)>ROAD else 0; at=(x,y,g)
    if kind.startswith('dress'):
        put('s', lathe('skirt',[(.02,.02),(.42,.02),(.36,.5),(.2,1.0),(.15,1.08),(.2,1.32),(.17,1.45),(.06,1.52)],kind,16),at,(0,0,0),size); put('s', lathe('bustle',[(0,.6),(.26,.75),(.2,1.0),(0,1.06)],kind,10),(x+.16*math.cos(turn),y+.16*math.sin(turn),g),(0,0,0),size)
        put('s', lathe('hat',[(0,1.86),(.12,1.84),(.13,1.76),(.27,1.72),(0,1.7)],R.choice(('hat','coat1','dress4')),12),at,(0,0,0),size)
    else:
        for q in (-.09,.09): put('s', tube('leg',(q,0,.02),(q,R.uniform(-.15,.15)*0,.8),.07,.09,'coat1',7),at,(0,0,turn),size)
        put('s', lathe('coat',[(.05,.55),(.25,.55),(.2,1.0),(.25,1.38),(.12,1.5),(.05,1.54)],kind,14),at,(0,0,0),size)
        put('s', lathe('tophat',[(0,2.02),(.13,2.02),(.12,1.79),(.19,1.77),(0,1.76)],'coat1',14),at,(0,0,0),size)
    for q in (-1,1): put('s', tube('arm',(q*.17,0,1.38),(q*.26,-.10,.98),.07,.055,kind,7),at,(0,0,turn),size); put('s', tube('fore',(q*.26,-.10,.98),(q*.08,-.26,1.12),.055,.04,kind,7),at,(0,0,turn),size)
    put('s', lathe('head',[(0,1.52),(.085,1.57),(.1,1.67),(.07,1.77),(0,1.8)],'skin',10),at,(0,0,0),size)
    if up:
        b=R.choice(('brolly','brolly','brolly2')); n=8; z=2.18; prof=[(0,.36),(.25,.33),(.48,.22),(.64,.04)]
        put('s', lathe('brolly',[(r,z+h) for r,h in prof[::-1]],b,8),(x+.1,y,g),(R.uniform(-.12,.12),R.uniform(-.15,.15),R.random()),size); put('s', tube('stick',(x+.1,y,g+1.1),(x+.1,y,g+2.6),.012,.012,'ironwork',5))
def carriage(x,y,toward,c='coach'):
    t=0 if toward else math.pi; g=lambda me,*a: put('s',me,(x,y,0),(0,0,t))
    g(box('cab',(-.72,.2,.75),(.72,2.2,2.35),c)); g(box('top',(-.8,.1,2.35),(.8,2.3,2.45),'coat1')); g(box('seat',(-.5,-.5,1.0),(.5,.2,1.5),c))
    for q in (-.735,.735): g(mesh('glass',[(q,.6,1.4),(q,1.8,1.4),(q,1.8,2.1),(q,.6,2.1)],[(0,1,2,3)],'winB'))
    g(mesh('glass',[(-.5,2.215,1.45),(.5,2.215,1.45),(.5,2.215,2.1),(-.5,2.215,2.1)],[(0,1,2,3)],'pane'))
    for q in (-.8,.8):
        for yy,r in ((.0,.45),(1.9,.6)):
            me=lathe('wheel',[(r-.07,-.04),(r,-.04),(r,.04),(r-.07,.04),(r-.07,-.04)],'coat1',22); o=put('s',me); m=Matrix.Translation((x,y,0))@Matrix.Rotation(t,4,'Z')@Matrix.Translation((q,yy,r))@Matrix.Rotation(math.pi/2,4,'Y'); o.matrix_world=m
            for a in range(6):
                o=put('s',tube('spoke',(-r+.05,0,0),(r-.05,0,0),.02,.02,'coat1',4)); o.matrix_world=m@Matrix.Rotation(a*math.pi/6,4,'Z')
        o=put('s',lathe('lantern',[(0,-.12),(.1,-.1),(.1,.1),(0,.15)],'lantern',8)); o.matrix_world=Matrix.Translation((x,y,0))@Matrix.Rotation(t,4,'Z')@Matrix.Translation((q*1.05,-.1,1.75))
    h=R.choice(('horse','horse','horse2')); g(tube('belly',(0,-2.5,1.25),(0,-1.1,1.25),.33,.36,h,12)); g(tube('neck',(0,-2.45,1.4),(0,-3.0,2.05),.22,.13,h,10)); g(tube('nose',(0,-2.95,2.1),(0,-3.35,1.8),.13,.08,h,8))
    for q in (-.18,.18):
        for yy in (-2.4,-1.2): g(tube('leg',(q,yy,1.15),(q,yy+R.uniform(-.25,.25),0),.09,.055,h,6))
    X=x+(0 if toward else 0); Y=y+(-.15 if toward else .15); put('s', lathe('driver',[(.05,1.45),(.27,1.45),(.27,2.0),(.1,2.15),(.1,2.35),(.17,2.36),(.13,2.6),(0,2.6)],'coat1',12),(X,Y,0))
from mathutils import Matrix
def column(x,y):      # a poster column
    put('s', lathe('morris',[(.72,.15),(.72,.5),(.62,.55),(.62,3.0),(.78,3.1),(.8,3.4),(.62,3.55),(.45,4.1),(.12,4.5),(0,4.9)],'green',24),(x,y,0))
    v,f=[],[]
    for i,(a0,a1,z0,z1) in enumerate(((-2.7,-1.9,1.5,2.9),(-1.85,-1.0,1.1,2.8),(-2.6,-1.95,.7,1.4),(-.95,-.3,1.4,2.8))):
        for k in range(5):
            a,b=(a0+(a1-a0)*(k+j)/5 for j in (0,1)); r=.635; quad(v,f,(x+r*math.cos(a),y+r*math.sin(a),z0),(x+r*math.cos(b),y+r*math.sin(b),z0),(x+r*math.cos(b),y+r*math.sin(b),z1),(x+r*math.cos(a),y+r*math.sin(a),z1),i%2)
    put('s', mesh('bills',v,f,['poster1','poster2']))
column(-10.3,12.5); column(10.6,31)
def table(x,y):
    put('s', lathe('table',[(0,.9),(.36,.9),(.36,.86),(.04,.84),(.04,.2),(.25,.15)],'dress4',16),(x,y,0))
for q in range(5): table(12.4+R.uniform(-.3,.3),9.5+q*2.2); person(13.2,9.9+q*2.2,R.choice(('coat2','dress3','dress2')),False,.82)
for _ in range(120):
    y=72+R.random()**1.3*110; s=R.choice((-1,1)); x=s*R.uniform(ROAD+1.2,ROAD+6) if R.random()<.8 else R.uniform(-ROAD,ROAD)
    person(x,y,R.choice(('coat1','coat1','coat2','dress1','dress2','dress3','dress4')),R.random()<.62)
carriage(3,82,True); carriage(-4,90,False); carriage(3.5,110,True)
air('a',(.30,.38,.66),.85); sun('a',.28,(1,.62,.45),(.25,.9,.16),.3)
camera(2.75,3.2,27,16,8,x=-.4)
for o in layers['s']: o.visible_camera=True
for g,what in lit.items():
    for w in what:
        if isinstance(w,tuple): w[0].default_value=w[1]
a=shoot(); np.save(str(OUT/'street.npy'),a.astype(np.float32)); say('rendered')
m=bpy.data.materials.new('id'); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); o_=t.nodes.new('ShaderNodeOutputMaterial'); e_=t.nodes.new('ShaderNodeEmission'); i_=t.nodes.new('ShaderNodeObjectInfo'); c_=t.nodes.new('ShaderNodeCombineColor'); t.links.new(i_.outputs['Object Index'],c_.inputs[0]); t.links.new(c_.outputs[0],e_.inputs[0]); t.links.new(e_.outputs[0],o_.inputs[0])
bpy.context.view_layer.material_override=m; scene.cycles.samples=1; scene.cycles.use_denoising=False; b=shoot(); np.save(str(OUT/'ids.npy'),np.rint(b[...,0]).astype(np.uint8)); (OUT/'things.json').write_text(json.dumps(THINGS)); say('ids',b[...,0].max(),len(THINGS))
# what is where: distance and which way it faces, on a coarse grid
dg=bpy.context.evaluated_depsgraph_get(); cam=scene.camera; gw,gh=W//8,H//8; g=np.zeros((gh,gw,4),np.float32); rot=cam.matrix_world.to_3x3(); L_=cam.data.lens
for j in range(gh):
    for i in range(gw):
        d=(rot@Vector((((i+.5)/gw-.5)*36/L_,(.5-(j+.5)/gh)*36/L_*H/W,-1))).normalized(); hit,p,n,_,ob,_=scene.ray_cast(dg,cam.location,d)
        if hit: g[j,i]=((p-cam.location).length,abs(n.x),{'road':1,'pave':1,'front':2,'house':2,'cornice':2,'roof':2,'crown':3}.get(ob.name.split('.')[0],4),1)
np.save(str(OUT/'where.npy'),g); say('done')
