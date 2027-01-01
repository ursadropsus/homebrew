"""CASA LUMEN's lounge in the hotel of NEON COAST: the first shop one can walk about in (docs/career.md). So far only stills, to see
whether the place is right before anything is built from it.

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P shops\\lumen\\make.py -- [options]
      --samples 192    render quality      --scale 1    0.5 = a quick look      --only door,wall,stage,window,hold    which stills
      --only light     the shapes of the room and the light on them, for the page: room.bin, light.webp
      --only rest      its woods and floor, and what shines back from everything: walnut.webp, floor.webp, round.webp
      --to renders/shop

The modules are the real ones: `devices/bodies/make.py -- <type> --only whole --to renders/shop/modules/<type>.blend` first.
Space: metres, x right, y ahead (the door is at y = 0), z up. A module's 100 px are K / 10 m.
"""
import sys
from pathlib import Path
sys.dont_write_bytecode = True; ROOT = Path(__file__).resolve().parents[2]; sys.path[:0] = [str(ROOT / 'scenes'), str(ROOT / 'tools')]
from blend import *
from mathutils import Matrix
sys.path.insert(0, str(ROOT / 'shops'))
import lettering, bake
from bake import relief
MAKER = lettering.makers()['lumen']; OUT = Path(opt('to', str(ROOT / 'renders' / 'shop'))).resolve(); BODIES = ROOT / 'devices' / 'bodies'
rgb = lambda h: tuple((lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5))
put_ = lambda me, *a: put('room', me, *a)
K = 1.25                                                 # how large the modules are here: at 1 they look lost from the door
X, Y, Z = 4.0, 7.4, 3.3                                  # half as wide, as deep, as high as the room

# ---------- materials ----------
material('wine', rgb('#64212f'), .62, .06, 1.2, .02); material('ceiling', rgb('#cdb48f'), .8); material('niche', rgb('#c99f62'), .75, .05, 2); material('cream', rgb('#efe2c4'), .55); material('mustard', rgb('#b9812c'), .9, .1, 9, .05); material('velvet', rgb('#7d1630'), .9, .12, 9, .05)
material('rug', rgb('#1f5a56'), .97, .12, 30, .3); material('rug2', rgb('#e6c793'), .97, .1, 30, .3); material('leaf', rgb('#2f5a34'), .45, .3, 6); material('earth', rgb('#22160f'), .95); material('pot', rgb('#c4683c'), .7)
material('carton', rgb('#741f34'), .5, .04, 5); material('label', rgb('#f1e5c9'), .6); material('ink', rgb('#2b1418'), .6); material('gilt', rgb('#d3a24c'), .3, metal=1); material('coffee', rgb('#1d0d06'), .1)
b = M['velvet'].node_tree.nodes['Principled BSDF']; b.inputs['Sheen Weight'].default_value = .8; b.inputs['Sheen Tint'].default_value = (1, .45, .5, 1); b.inputs['Sheen Weight'].default_value = .4
material('brass', rgb('#d3a24c'), .24, metal=1); material('china', rgb('#f4eee0'), .15)
def wood(name, dark, light, stretch, rough=.32):
    m = material(name, rgb(light), rough); t = m.node_tree; N, K = t.nodes, t.links; b = N['Principled BSDF']; b.inputs['Coat Weight'].default_value = .35; b.inputs['Coat Roughness'].default_value = .2
    co, mp, n, r = (N.new('ShaderNode' + k) for k in ('NewGeometry', 'Mapping', 'TexNoise', 'ValToRGB')); mp.inputs['Scale'].default_value = stretch
    n.inputs['Scale'].default_value = 3; n.inputs['Detail'].default_value = 8; n.inputs['Distortion'].default_value = 1.2
    e = r.color_ramp.elements; e[0].position, e[1].position = .34, .68; e[0].color, e[1].color = (*rgb(dark), 1), (*rgb(light), 1)
    K.new(co.outputs['Position'], mp.inputs[0]); K.new(mp.outputs[0], n.inputs['Vector']); K.new(n.outputs[0], r.inputs[0]); K.new(r.outputs[0], b.inputs['Base Color']); return m
wood('walnut', '#33201a', '#75503a', (7, 7, .5)); wood('walnut across', '#2f1d17', '#6c4833', (7, .6, 7)); wood('walnut wide', '#2f1d17', '#6c4833', (.6, 7, 7))      # quieter and less orange than in the first stills
def terrazzo():
    m = material('floor', rgb('#d9c7ad'), .16); t = m.node_tree; N, K = t.nodes, t.links; b = N['Principled BSDF']; geo = N.new('ShaderNodeNewGeometry'); last = None
    for i, (size, share, colour) in enumerate(((19, .24, '#b98c80'), (27, .20, '#a08a76'), (37, .26, '#efe5d2'), (23, .15, '#c9a273'))):
        mp = N.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (i * 3.7, i * 1.3, 0); v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = size; v.inputs['Randomness'].default_value = 1
        c = N.new('ShaderNodeMath'); c.operation = 'LESS_THAN'; c.inputs[1].default_value = share; x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; p, q = [s for s in x.inputs if s.type == 'RGBA'][:2]
        K.new(geo.outputs['Position'], mp.inputs[0]); K.new(mp.outputs[0], v.inputs['Vector']); K.new(v.outputs['Distance'], c.inputs[0]); K.new(c.outputs[0], x.inputs[0])
        if last: K.new(last, p)
        else: p.default_value = (*rgb('#d9c7ad'), 1)
        q.default_value = (*rgb(colour), 1); last = [s for s in x.outputs if s.type == 'RGBA'][0]
    K.new(last, b.inputs['Base Color'])
terrazzo()
def glowing(name, colour, strength):
    m = material(name, colour); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (*colour, 1); b.inputs['Emission Strength'].default_value = strength
glowing('opal', (1, .74, .46), 2.6); glowing('letters', (1, .56, .24), 3.2); glowing('fly', (.85, 1, .3), 30); glowing('hud', (1, .93, .8), 1.8); glowing('hud dim', (.95, .74, .5), 1.4); glowing('neon', (1, .12, .45), 9)

# ---------- shapes ----------
ASIDE = bpy.data.scenes.new('aside')                     # outlines become plates in here: in the full scene each one would have all of it worked out again
def flat(name, groups, depth, mat, bevel=0):
    """outlines (x, y; holes run the other way round, or lie in the same group) as a plate `depth` thick, lying in x y, its face up"""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    for q in groups:
        s = cu.splines.new('POLY'); s.points.add(len(q) - 1); s.use_cyclic_u = True
        for pt, (x, y) in zip(s.points, q): pt.co = (x, y, 0, 1)
    cu.extrude = depth / 2; cu.bevel_depth = bevel
    o = bpy.data.objects.new(name, cu); ASIDE.collection.objects.link(o); 
    with bpy.context.temp_override(scene=ASIDE, view_layer=ASIDE.view_layers[0]): me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    me.materials.clear(); me.materials.append(M[mat]); return me
def words(text, cap, style='display', **more):
    """lettering of the maker, its middle at 0"""
    polys = lettering.text(text, {**MAKER[style], **more}, 100)[0]; k = cap / 100; xs = [x for p in polys for x, _ in p]; mid = (min(xs) + max(xs)) / 2
    return [[((x - mid) * k, (y - 50) * k) for x, y in p] for p in polys], (max(xs) - min(xs)) * k
def writing(text, cap, mat, depth=.002, style='display', **more):
    """one plate per stroke, each a hair higher: strokes may cross"""
    groups = []
    for q in words(text, cap, style, **more)[0]:
        if lettering.area(q) < 0 and groups: groups[-1].append(q)
        else: groups.append([q])
    return [flat('letter', g, depth * (1 + .04 * i), mat) for i, g in enumerate(groups)]
FACE = {'door': 0, 'left': math.pi / 2, 'right': -math.pi / 2}     # which way something on a wall looks: to the door, or from the left / right wall
def upright(at, look, lean=0, size=1): return Matrix.Translation(at) @ Matrix.Rotation(FACE.get(look, look), 4, 'Z') @ Matrix.Rotation(math.pi / 2 - lean, 4, 'X') @ Matrix.Scale(size, 4)
def hang(me, at, look, lean=0, size=1): o = put_(me); o.matrix_world = upright(at, look, lean, size); return o
def arch(w, h, n=28): return [(-w / 2, 0), (w / 2, 0)] + [(w / 2 * math.cos(math.pi * i / n), h - w / 2 + w / 2 * math.sin(math.pi * i / n)) for i in range(n + 1)]
rect = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def round_(w, d, r, n=8): return [(sx * (w / 2 - r) + r * math.cos(a), sy * (d / 2 - r) + r * math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in [math.radians(a0 + 90 * i / n) for i in range(n + 1)]]
def area(at, to, size, power, colour):
    d = bpy.data.lights.new('soft', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = size; d.energy = power; d.color = colour; o = bpy.data.objects.new('soft', d); o.location = at
    o.rotation_euler = (Vector(at) - Vector(to)).to_track_quat('Z', 'Y').to_euler(); o.visible_camera = o.visible_glossy = False; scene.collection.objects.link(o); return o
def beam(at, to, power, colour=(1, .8, .58), wide=50, soft=.03):
    d = bpy.data.lights.new('beam', 'SPOT'); d.energy = power; d.color = colour; d.spot_size = math.radians(wide); d.spot_blend = .7; d.shadow_soft_size = soft
    o = bpy.data.objects.new('beam', d); o.location = at; o.rotation_euler = (Vector(at) - Vector(to)).to_track_quat('Z', 'Y').to_euler(); scene.collection.objects.link(o); return o

# ---------- the goods ----------
COLS = {}
def goods(kind):
    if kind not in COLS:
        with bpy.data.libraries.load(str(OUT / 'modules' / f'{kind}.blend')) as (src, dst): dst.collections = list(src.collections)
        COLS[kind] = dst.collections[0]
        if kind == 'orchestra': relief(COLS[kind])
    return COLS[kind]
def size(kind): return [v / 1000 * K for v in next(o for o in goods(kind).objects if o.type == 'EMPTY')['size']]
_lathe = lathe
def lathe(name, profile, mat, n=32):
    """as in blend.py, but always facing outwards: light is baked on the side a face looks to"""
    me = _lathe(name, profile, mat, n); low = min(v.co.z for v in me.vertices) - .01; c = Vector((0, 0, low))
    if sum((me.vertices[p.vertices[0]].co - c).dot(p.normal) * p.area for p in me.polygons) < 0: me.flip_normals()
    return me
SPOTS = []                                               # every module that stands here, for the page
def module(kind, at, look, lean=0):
    """stands with its lower edge at `at`"""
    w, h, d = size(kind); o = bpy.data.objects.new(kind, None); o.instance_type = 'COLLECTION'; o.instance_collection = goods(kind); scene.collection.objects.link(o)
    o.matrix_world = upright(at, look, lean) @ Matrix.Translation((0, h / 2, 0)) @ Matrix.Scale(.1 * K, 4); SPOTS.append((kind, look, lean, o)); return o
def picture(name, file, w, h, back='label'):
    """a drawing in ink (the picture's own see-through ink) on paper"""
    me = bpy.data.meshes.new(name); me.from_pydata([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new()
    for l, c in zip(uv.data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = c
    if name not in M:
        m = material(name, (.9, .8, .6), .6); N, K = m.node_tree.nodes, m.node_tree.links; t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(str(file), check_existing=True); x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'
        p, q = [s for s in x.inputs if s.type == 'RGBA'][:2]; p.default_value = (*rgb('#f1e5c9'), 1); q.default_value = (*rgb('#2b1418'), 1); K.new(t.outputs['Alpha'], x.inputs[0]); K.new([s for s in x.outputs if s.type == 'RGBA'][0], N['Principled BSDF'].inputs['Base Color'])
    me.materials.append(M[name]); return me
NAMES = {'poly': 'POLY SYNTH', 'ensemble': 'CHORUS', 'strike': 'STRIKE', 'orchestra': 'ORCHESTRA', 'jar': 'JAR', 'piano': 'FELT PIANO', 'pianos': 'PIANO', 'ants': 'ANT FARM', 'phrase': 'PHRASING', 'roll': 'PIANO ROLL', 'broken': 'BROKEN BEAT'}
def carton(kind, at, look, k=1.0, turn=0):
    """what it is sold in: wine red, a cream band with its drawing and its name. Returns how high it is"""
    w, h, d = size(kind); w, h, d = min(w * 1.08, .82) * k, max(.16, min(h * 1.0, .34)) * k, .3 * k; look = FACE.get(look, look) + turn; T = lambda x, y, z: Matrix.Translation(at) @ Matrix.Rotation(look, 4, 'Z') @ Matrix.Translation((x, y, z))
    def on(me, m): o = put_(me); o.matrix_world = m; return o
    on(box('carton', (-w / 2, -d / 2, 0), (w / 2, d / 2, h), 'carton'), T(0, 0, 0)); on(box('lid', (-w / 2 - .003, -d / 2 - .003, h * .8), (w / 2 + .003, d / 2 + .003, h + .003), 'carton'), T(0, 0, 0))
    front = lambda x, z, q=.0045: T(x, -d / 2 - q, z) @ Matrix.Rotation(math.pi / 2, 4, 'X')
    on(flat('band', [rect(-w * .46, -h * .33, w * .46, h * .33)], .001, 'label'), front(0, h * .42, .001))
    s = json.loads((BODIES / kind / 'layout.json').read_text(encoding='utf-8'))['size']; ph = h * .54; pw = ph * s[0] / s[1]
    if pw > w * .4: ph *= w * .4 / pw; pw = w * .4
    on(picture('ink ' + kind, BODIES / kind / 'sketch.webp', pw, ph), front(-w * .44 + pw / 2 + w * .01, h * .42, .003))
    room_ = w * .9 - pw - w * .06; cap = min(h * .15, room_ / words(NAMES[kind], 1)[1])
    for me in writing(NAMES[kind], cap, 'ink', .0008): on(me, front(-w * .44 + pw + w * .05 + room_ / 2, h * .47))
    for me in writing('CASA LUMEN', cap * .5, 'gilt', .0008): on(me, front(-w * .44 + pw + w * .05 + room_ / 2, h * .27))
    return h + .003
def tag(kind, at, look, lean=.35):
    """a small card in a brass foot: only the name; the price is for who looks closer"""
    cap = .013; w = words(NAMES[kind], cap)[1] + .03; m = upright(at, look, lean)
    o = put_(flat('card', [round_(w, .036, .004)], .002, 'label')); o.matrix_world = m @ Matrix.Translation((0, .022, 0)); o = put_(flat('foot', [round_(w * .5, .008, .002)], .012, 'brass')); o.matrix_world = m
    for me in writing(NAMES[kind], cap, 'ink', .0006): o = put_(me); o.matrix_world = m @ Matrix.Translation((0, .022, .0016))

# ---------- the room ----------
put_(box('floor', (-X - .6, -1, -.1), (X + .3, Y + 3, 0), 'floor')); put_(box('ceiling', (-X - .6, -1, Z), (X + .3, Y + 3, Z + .1), 'ceiling')); put_(box('back of us', (-X - .6, -1, 0), (X + .3, -.9, Z), 'wine'))
# the left wall: walnut, with lit arches; behind each a niche. Underneath, an open shelf with the stock
SHELF = {}
ARCHES = [(1.35, 'roll'), (2.65, 'poly'), (3.95, 'strike'), (5.25, 'ants'), (6.5, 'broken')]; AW, AH, SILL, DEEP = 1.06, 1.12, .98, .42
wall = [rect(-.95, 0, Y, Z)] + [[(y + px, SILL + pz) for px, pz in arch(AW, AH)][::-1] for y, _ in ARCHES] + [rect(y - .52, .1, y + .52, .84)[::-1] for y, _ in ARCHES]
o = put_(flat('left wall', wall, .05, 'walnut')); o.matrix_world = Matrix.Translation((-X, 0, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X')
put_(box('niches', (-X - DEEP - .05, -1, 0), (-X - DEEP, Y, Z), 'niche')); put_(box('sill', (-X - DEEP, -1, SILL - .05), (-X + .06, Y, SILL), 'walnut across')); put_(box('low', (-X - DEEP, -1, .05), (-X + .02, Y, .1), 'walnut across'))
for i, (y, kind) in enumerate(ARCHES):
    ring = [(y + px, SILL + pz) for px, pz in arch(AW + .05, AH + .025)] ; hole = [(y + px, SILL + pz) for px, pz in arch(AW, AH)][::-1]
    o = put_(flat('brass arch', [ring, hole], .064, 'brass')); o.matrix_world = Matrix.Translation((-X, 0, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X')
    if i: put_(box('between', (-X - DEEP, y - .652, .1), (-X - .02, y - .638, Z), 'niche'))
    SHELF[kind] = module(kind, (-X - .1, y, SILL + .004), 'left', .12); tag(kind, (-X + .035, y, SILL + .003), 'left')
    beam((-X - .06, y, SILL + AH - .06), (-X - .1, y, SILL + .15), 22, wide=130); lamp('w', (-X - DEEP + .1, y, SILL + AH - .22), 3.5, (1, .62, .34), .03)
    rnd = random.Random(i); n = 1 if size(kind)[0] > .5 else 2
    for j in range(2): h = carton(kind, (-X - .16, y + rnd.uniform(-.03, .03), .1 + (.002 if j == 0 else h)), 'left', .98 - .02 * j, rnd.uniform(-.03, .03))
# the back wall: wine red, the name in light, an arch into the next room
DOOR = -2.55; hole = [(DOOR + px, pz + .001) for px, pz in arch(1.25, 2.35)][::-1]
o = put_(flat('back wall', [rect(-X - .5, 0, X + .3, Z), hole], .2, 'wine')); o.matrix_world = Matrix.Translation((0, Y + .1, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
o = put_(flat('door arch', [[(DOOR + px, pz) for px, pz in arch(1.33, 2.39)], hole], .24, 'brass')); o.matrix_world = Matrix.Translation((0, Y + .1, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
put_(box('next end', (-X - .7, Y + .2, 0), (-X - .6, Y + 2.4, Z), 'wine')); put_(box('next wall', (-X - .6, Y + 2.3, 0), (1, Y + 2.4, Z), 'walnut')); put_(box('next side', (-.9, Y + .2, 0), (-.8, Y + 2.4, Z), 'wine')); lamp('w', (DOOR, Y + 1.2, 2.6), 60, (1, .66, .38), .15)
put_(lathe('plinth', [(0, .82), (.3, .82), (.31, .81), (.31, .03), (.28, 0)], 'cream', 64), (DOOR, Y + 1.5, 0)); module('jar', (DOOR, Y + 1.42, .82), 'door')
name, wide = words('CASA LUMEN', .3)
for me in writing('CASA LUMEN', .3, 'letters', .03): hang(me, (.62, Y - .06, 2.72), 'door')
for me in writing('ORGANI ELETTRICI', .075, 'gilt', .012, 'label'): hang(me, (.62, Y - .02, 2.42), 'door')
area((.62, Y - .16, 2.72), (.62, Y, 2.72), (wide, .3), 14, (1, .62, .34))
# the little theatre: a round dais, a plinth with the ORCHESTRA, velvet round the back
C = (.62, Y - 1.05)
put_(lathe('dais', [(0, .14), (1.28, .14), (1.3, .13), (1.3, .02), (1.27, 0)], 'walnut wide', 96), (*C, 0)); put_(lathe('dais edge', [(1.301, .135), (1.312, .13), (1.312, .11), (1.301, .105)], 'brass', 96), (*C, 0))
put_(lathe('plinth', [(0, .8), (.76, .8), (.78, .78), (.78, .74), (.7, .68), (.63, .3), (.7, .18), (.74, .14)], 'cream', 96), (*C, 0)); put_(lathe('plinth ring', [(.781, .78), (.792, .77), (.792, .75), (.781, .74)], 'brass', 96), (*C, 0))
v, f, n = [], [], 420
for i in range(n + 1):
    a = math.radians(12 + 156 * i / n); r = 1.02 + .035 * math.sin(i * .46) + .012 * math.sin(i * 1.13)
    for z, k in ((.14, 1.02), (.9, 1), (2.1, .985)): v.append((C[0] + math.cos(a) * r * k, C[1] + math.sin(a) * r * k * .88, z))
for i in range(n): f += [(i * 3 + j, i * 3 + 3 + j, i * 3 + 4 + j, i * 3 + 1 + j) for j in (0, 1)]
put_(mesh('curtain', v, f, 'velvet', True))
rail = [Vector((C[0] + math.cos(math.radians(8 + 164 * i / 40)) * 1.01, C[1] + math.sin(math.radians(8 + 164 * i / 40)) * .89, 2.12)) for i in range(41)]
for a, c in zip(rail, rail[1:]): put_(tube('rail', a, c, .016, .016, 'brass', 12))
module('orchestra', (C[0], C[1] - .1, .805), 'door', .06); tag('orchestra', (C[0], C[1] - .55, .805), 'door')
for x in (-.75, .75): beam((C[0] + x, C[1] - 1.5, Z - .1), (C[0], C[1], 1.25), 150, wide=34)
# beside it, the small ones in rows on a walnut board, each on a brass pin; the counter below
put_(box('board', (2.22, Y - .05, 1.12), (3.82, Y, 2.34), 'walnut wide'))
SMALL = ['ensemble', 'phrase', 'ensemble', 'ensemble', 'phrase', 'ensemble']
for i, kind in enumerate(SMALL): module(kind, (3.02 + (i % 3 - 1) * .5, Y - .1, 1.24 + .55 * (i // 3) + (.03 if kind == 'phrase' else .055) * -1 + .05), 'door')
put_(box('bar light', (2.3, Y - .13, 2.4), (3.74, Y - .1, 2.42), 'opal'))
put_(box('counter', (2.3, Y - 1.2, 0), (3.75, Y - .72, .94), 'walnut wide')); put_(box('counter top', (2.25, Y - 1.25, .94), (3.8, Y - .67, .975), 'cream'))
for i in range(17): put_(tube('rib', (2.34 + i * .086, Y - 1.205, .03), (2.34 + i * .086, Y - 1.205, .92), .03, .03, 'walnut', 12))
# whoever sells here has only just stepped out: a cup, a lamp left on, a ledger
put_(lathe('saucer', [(0, .004), (.05, .006), (.07, .014), (.072, .016), (.05, .01), (0, .008)], 'china', 48), (2.75, Y - 1.05, .975)); put_(lathe('cup', [(0, .01), (.022, .01), (.036, .03), (.039, .058), (.036, .058), (.033, .03), (0, .014)], 'china', 48), (2.75, Y - 1.05, .975)); put_(lathe('coffee', [(0, .048), (.036, .048)], 'coffee', 32), (2.75, Y - 1.05, .975))
put_(lathe('lamp foot', [(0, .02), (.08, .015), (.085, 0)], 'brass', 48), (3.45, Y - .95, .975)); put_(tube('stem', (3.45, Y - .95, .98), (3.45, Y - .95, 1.25), .008, .008, 'brass', 12)); put_(lathe('shade', [(0, .1), (.07, .085), (.12, .03), (.13, 0)], 'opal', 48), (3.45, Y - .95, 1.24)); lamp('w', (3.45, Y - .95, 1.2), 5, (1, .68, .4), .05)
o = put_(box('ledger', (-.13, -.09, 0), (.13, .09, .025), 'velvet')); o.location = (3.1, Y - 1.0, .975); o.rotation_euler.z = .2
carton('phrase', (2.45, Y - .9, .975), 'door', .8, .25)
# the right wall: glass from the sill to the ceiling, thin brass bars, the sea at dusk behind it
W0, W1, LOW = .5, 6.3, .62
put_(box('under glass', (X, -1, 0), (X + .2, Y, LOW), 'wine')); put_(box('before', (X, -1, 0), (X + .2, W0, Z), 'wine')); put_(box('after', (X, W1, 0), (X + .2, Y, Z), 'wine')); put_(box('over', (X, -1, 3.02), (X + .2, Y, Z), 'wine')); put_(box('ledge', (X - .3, W0, LOW - .04), (X + .1, W1, LOW), 'cream'))
for i in range(5): y = W0 + (W1 - W0) * i / 4; put_(tube('bar', (X + .06, y, LOW), (X + .06, y, 3.02), .018, .018, 'brass', 12))
put_(tube('bar', (X + .06, W0, 2.45), (X + .06, W1, 2.45), .014, .014, 'brass', 12))
def outside():
    m = bpy.data.materials.new('dusk'); m.use_nodes = True; t = m.node_tree; N, K = t.nodes, t.links; N.clear(); out, em, geo, sep, r, sr = (N.new('ShaderNode' + k) for k in ('OutputMaterial', 'Emission', 'NewGeometry', 'SeparateXYZ', 'ValToRGB', 'MapRange'))
    sr.inputs['From Min'].default_value, sr.inputs['From Max'].default_value = -8, 26; K.new(geo.outputs['Position'], sep.inputs[0]); K.new(sep.outputs['Z'], sr.inputs[0]); K.new(sr.outputs[0], r.inputs[0]); K.new(r.outputs[0], em.inputs[0]); K.new(em.outputs[0], out.inputs[0]); em.inputs[1].default_value = 1.35
    stops = ((0, '#1b2a52'), (.27, '#54467c'), (.284, '#ffb070'), (.33, '#ff8a72'), (.45, '#c9609a'), (.68, '#5a4a9c'), (1, '#27306e')); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for q, (p, c) in zip(e, stops): q.position = p; q.color = (*rgb(c), 1)
    M['dusk'] = m
outside(); glowing('sun', (1, .42, .16), 2.4)
put_(mesh('sky', [(40, -60, -8), (40, 80, -8), (40, 80, 30), (40, -60, 30)], [(0, 1, 2, 3)], 'dusk')); o = put_(lathe('sun', [(0, 0), (2.6, 0)], 'sun', 64), (39.5, 32, 4.0)); o.rotation_euler = (0, math.pi / 2, 0)
put_(box('terrace', (X + .2, -4, -.12), (X + 4.5, 20, -.02), 'cream')); material('night leaf', rgb('#1b2436'), .8)
def palm(x, y, h, seed):
    q = random.Random(seed); top = Vector((x + q.uniform(-.4, .4), y + q.uniform(-.4, .4), h)); put_(tube('trunk', (x, y, -3), top, .13, .09, 'night leaf', 10, .1))
    for k in range(15):
        a = math.tau * k / 15 + q.uniform(-.1, .1); L_ = q.uniform(1.7, 2.3); v, f = [], []; side = Vector((-math.sin(a), math.cos(a), 0))
        for i in range(25):
            s = i / 24; p = top + Vector((math.cos(a) * L_ * s, math.sin(a) * L_ * s, .75 * s - 1.7 * s * s + q.uniform(0, .01))); w = .34 * math.sin(math.pi * min(1, s * .93 + .06)) ** .6
            for sgn in (-1, 1): v += [tuple(p), tuple(p + side * sgn * w + Vector((math.cos(a) * .16, math.sin(a) * .16, -w * .6))), tuple(p + Vector((math.cos(a) * .035, math.sin(a) * .035, 0)))]; j = len(v) - 3; f.append((j, j + 1, j + 2))
        put_(mesh('frond', v, f, 'night leaf'))
palm(X + 3.6, 4.6, 3.1, 1); palm(X + 6, 8.5, 3.6, 2); palm(X + 5, 13, 2.9, 3); palm(X + 4.2, 1.6, 2.6, 4)
sun('d', 2.6, (1, .52, .32), (1, .72, .24), .02); area((X + 1.6, 3.4, 2.1), (0, 3.4, .8), (5.6, 2.6), 190, (.78, .5, .82))
# in front of the glass the two pianos on long low consoles, one of them open; jars on the ledge where the light goes through them
def console(x, y, w, d, h):
    put_(box('console', (x - d / 2, y - w / 2, h - .14), (x + d / 2, y + w / 2, h), 'walnut across')); put_(box('console line', (x - d / 2 - .003, y - w / 2, h - .15), (x - d / 2 + .01, y + w / 2, h - .143), 'brass'))
    for sx in (-1, 1):
        for sy in (-1, 1): put_(tube('leg', (x + sx * (d / 2 - .06), y + sy * (w / 2 - .1), h - .14), (x + sx * (d / 2 - .02), y + sy * (w / 2 - .05), 0), .02, .011, 'brass', 12))
console(2.95, 4.35, 1.32, .42, .8); module('pianos-1', (2.93, 4.35, .803), 'right', .16); tag('pianos', (2.79, 3.83, .803), 'right')
console(2.95, 2.55, 1.12, .42, .8); module('piano', (2.93, 2.55, .803), 'right', .16); tag('piano', (2.79, 2.08, .803), 'right')
beam((1.7, 4.35, Z - .1), (2.93, 4.35, 1.0), 60, wide=38); beam((1.7, 2.55, Z - .1), (2.93, 2.55, 1.0), 50, wide=36)
for y, n in ((4.03, 'pianos'), (4.72, 'pianos')): carton(n, (3.0, y, .002), 'right', .72, .04)
for i, y in enumerate((5.55, 5.9)):
    module('jar', (X - .13, y, LOW), 'right'); rnd = random.Random(i)
    for _ in range(9): a, r = rnd.uniform(0, math.tau), rnd.uniform(0, .055); put_(lathe('fly', [(0, -.0016), (.0016, 0), (0, .0016)], 'fly', 8), (X - .05 + math.cos(a) * r, y + math.sin(a) * r, LOW + rnd.uniform(.12, .19)))
    lamp('w', (X - .05, y, LOW + .15), .25, (.85, 1, .35), .02)
# the middle: a round rug, a velvet seat to listen from, ferns
put_(lathe('rug', [(0, .012), (1.38, .012), (1.4, .004), (1.4, 0)], 'rug', 96), (-.35, 3.2, 0)); put_(lathe('rug ring', [(1.05, .0135), (1.2, .0135)], 'rug2', 96), (-.35, 3.2, 0)); put_(lathe('rug ring', [(.88, .0135), (.93, .0135)], 'rug2', 96), (-.35, 3.2, 0))
put_(lathe('seat', [(0, .4), (.36, .4), (.45, .385), (.5, .33), (.5, .2), (.46, .13), (.42, .12)], 'mustard', 96), (-.35, 3.2, 0)); put_(lathe('seat foot', [(.42, .12), (.42, .02), (.4, .012)], 'brass', 96), (-.35, 3.2, 0)); put_(lathe('button', [(0, .407), (.02, .403), (.026, .395)], 'brass', 24), (-.35, 3.2, 0))
def fern(x, y, r, seed, h=.42):
    q = random.Random(seed); put_(lathe('pot', [(0, .02), (r * .3, 0), (r * .42, h), (r * .45, h), (r * .45, h + .03), (r * .38, h + .03), (r * .36, h - .02), (0, h - .02)], 'pot', 48), (x, y, 0))
    for k in range(34):
        a, L_, up = q.uniform(0, math.tau), r * q.uniform(.75, 1.15), q.uniform(.5, 1.25); v, f = [], []; side = Vector((-math.sin(a), math.cos(a), 0)); d = Vector((math.cos(a), math.sin(a), 0))
        for i in range(30):
            s = i / 29; p = Vector((x, y, h)) + d * L_ * s + Vector((0, 0, L_ * (up * 1.5 * s - 1.5 * s * s))); w = r * .13 * math.sin(math.pi * min(1, s * .9 + .08))
            for sg in (-1, 1): j = len(v); v += [tuple(p), tuple(p + side * sg * w + d * w * .5 - Vector((0, 0, w * .3))), tuple(p + d * L_ * .026)]; f.append((j, j + 1, j + 2))
        put_(mesh('fern', v, f, 'leaf'))
fern(-3.45, Y - .5, .55, 1); fern(1.95, Y - .55, .42, 2, .3); fern(3.4, 1.25, .6, 3); fern(-3.55, .35, .5, 4)
# light from opal globes on brass stems, hung like notes
for x, y, z, r in ((-1.75, 2.0, 2.35, .15), (-1.35, 2.5, 2.62, .1), (-1.85, 3.0, 2.5, .12), (1.95, 2.3, 2.62, .13), (2.25, 2.9, 2.42, .15), (1.85, 3.4, 2.78, .09), (-1.6, 5.0, 2.45, .13), (-1.2, 5.5, 2.65, .09)):
    put_(lathe('globe', [(r * math.sin(math.pi * i / 24), -r * math.cos(math.pi * i / 24)) for i in range(25)], 'opal', 48), (x, y, z)); put_(tube('stem', (x, y, z + r), (x, y, Z), .006, .006, 'brass', 10)); put_(lathe('cap', [(r * .3, r * .93), (r * .3, r * 1.1), (0, r * 1.15)], 'brass', 32), (x, y, z)); lamp('w', (x, y, z - r - .02), 90 * r, (1, .72, .46), r)
# by the door in the back: a poster of the house
put_(box('frame', (-1.42, Y - .04, 1.15), (-.78, Y, 2.05), 'brass')); hang(picture('poster', BODIES / 'pianos' / 'sketch.webp', .56, .3), (-1.1, Y - .045, 1.68), 'door'); hang(flat('sheet', [rect(-.29, -.42, .29, .42)], .002, 'label'), (-1.1, Y - .0425, 1.6), 'door')
for t, c, z in (('A PIANO', .05, 1.42), ('FOR EVERY ROOM', .026, 1.34), ('CASA LUMEN', .02, 1.24)):
    for me in writing(t, c, 'ink', .001): hang(me, (-1.1, Y - .045, z), 'door')

# ---------- for the page (shops/shop.view.js) ----------
# where one can walk: rooms [x0, y0, x1, y1] that touch, and what stands in the way in them: circles [x, y, r], boxes [x0, y0, x1, y1]
WALK = {'rooms': [[-3.72, -.62, 3.62, Y - .28], [DOOR - .4, Y - .5, DOOR + .4, Y + .7], [-4.2, Y + .45, -1.12, Y + 2.05]], 'from': [-.35, -.2, 0], 'eyes': 1.56,
        'round': [[-.35, 3.2, .72], [C[0], C[1], 1.48], [-3.45, Y - .5, .4], [3.4, 1.25, .42], [-3.55, .35, .38], [DOOR, Y + 1.5, .5], [1.95, Y - .55, .35]], 'boxes': [[2.05, Y - 1.45, 4, Y], [2.52, 3.5, 4, 5.2], [2.52, 1.8, 4, 3.3], [3.5, -1, 4, Y]]}
def lit_by(kind, look, at):
    """the lamp a module is mostly seen by (place, colour), and how much light comes from all around it"""
    if look == 'left': return [at.x + .3, at.y, at.z + 1.0], [.62, .43, .27], 1.25
    if look == 'right': return [at.x - 1.1, at.y, Z - .1], [6.0, 4.4, 3.0], 1.0
    if kind == 'orchestra': return [at.x, at.y - 1.6, Z - .1], [10.0, 7.4, 5.0], 1.0
    if at.y > Y + .5: return [at.x, at.y - .4, 2.6], [3.0, 2.0, 1.2], .8
    return [at.x, at.y - .6, 2.75], [1.6, 1.15, .8], 1.0
def away():
    """without the goods and what is only for the stills"""
    for *_, o in SPOTS: o.hide_render = True
def light():
    HERE_ = Path(__file__).resolve().parent; bake.gpu(scene, 128); away(); T4 = np.array(bake.TURN); SIZE = int(opt('map', 4096)); METAL = ('brass', 'gilt'); GLOWS = ('opal', 'letters'); SKIP = ('dusk', 'sun', 'fly', 'hud', 'hud dim', 'neon')
    TILE = {'walnut': 'walnut', 'walnut across': 'walnut', 'walnut wide': 'walnut', 'floor': 'floor'}; POINT = ('leaf', 'night leaf', 'ink', 'label', 'china', 'coffee', 'earth', 'pot'); flat_, big, small, metal, glow, ink = [], [], [], [], [], {}
    bpy.context.view_layer.update()
    for o in layers['room']:
        n = o.data.materials[0].name
        if n in SKIP: continue
        if n.startswith('ink ') or n == 'poster': ink.setdefault(n, []).append(o)
        elif n in METAL: metal.append(o)
        elif n in GLOWS: glow.append(o)
        else: (small if n in POINT else big).append(o)
    def joined(objs, name):
        """copies melted into one, in the room's space; the originals no longer count for the light (the copy does)"""
        import bmesh
        bm = bmesh.new(); mats = []
        for o in objs:
            me = o.data.copy(); me.transform(o.matrix_world); m = me.materials[0]; i = mats.index(m) if m in mats else (mats.append(m), len(mats) - 1)[1]
            if o.matrix_world.determinant() < 0: me.flip_normals()
            me.polygons.foreach_set('material_index', np.full(len(me.polygons), i, np.int32)); bm.from_mesh(me); bpy.data.meshes.remove(me); o.hide_render = True
        if name == 'big':      # what nobody can ever see needs no place on the picture
            gone = [f for f in bm.faces if (lambda c, n: (c.z > Z - .001 and n.z > .5) or (c.z < .001 and n.z < -.5) or (c.x < -X - .45 and n.x < -.5) or (c.x > X + .15 and n.x > .5) or (c.y > Y + 2.3 and n.y > .5) or c.y < -.95)(f.calc_center_median(), f.normal)]
            bmesh.ops.delete(bm, geom=gone, context='FACES')
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
        for m in mats: me.materials.append(m)
        o = bpy.data.objects.new(name, me); scene.collection.objects.link(o); return o
    A, B_, I = joined(big, 'big'), joined(small, 'small'), {n: joined(v, n) for n, v in ink.items()}
    say('joined'); bpy.ops.object.select_all(action='DESELECT') if bpy.context.view_layer.objects.active else None
    def only_this(o):
        for q in bpy.context.selected_objects: q.select_set(False)
        o.select_set(True); bpy.context.view_layer.objects.active = o
    only_this(A); [A.data.uv_layers.remove(u) for u in list(A.data.uv_layers)]; A.data.uv_layers.new(name='spot'); A.data.uv_layers['spot'].active = A.data.uv_layers['spot'].active_render = True; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0006, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); say('laid out')
    img = bpy.data.images.new('light', SIZE, SIZE, float_buffer=True, alpha=True); img.generated_color = (0, 0, 0, 0)
    for m in A.data.materials: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.nodes.active = t; t.select = True
    scene.render.bake.margin = 6; scene.render.bake.use_clear = True
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, use_clear=True); say('lit')
    # smoothed by the same denoiser that pictures get: the map as a picture that shines, seen straight on
    side = bpy.data.scenes.new('side'); pl = bpy.data.meshes.new('pl'); pl.from_pydata([(-.5, -.5, 0), (.5, -.5, 0), (.5, .5, 0), (-.5, .5, 0)], [], [(0, 1, 2, 3)]); uv = pl.uv_layers.new()
    for l, c in zip(uv.data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = c
    m = bpy.data.materials.new('map'); m.use_nodes = True; N, K_ = m.node_tree.nodes, m.node_tree.links; N.clear(); t, e, out = N.new('ShaderNodeTexImage'), N.new('ShaderNodeEmission'), N.new('ShaderNodeOutputMaterial'); t.image = img; t.interpolation = 'Closest'; K_.new(t.outputs[0], e.inputs[0]); K_.new(e.outputs[0], out.inputs[0]); pl.materials.append(m)
    side.collection.objects.link(bpy.data.objects.new('pl', pl)); c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); c.data.type = 'ORTHO'; c.data.ortho_scale = 1; c.location = (0, 0, 2); side.collection.objects.link(c); side.camera = c; side.render.resolution_x = side.render.resolution_y = SIZE
    bake.gpu(side, 1); side.cycles.use_denoising = True; side.cycles.filter_width = .01; side.view_settings.view_transform = 'Raw'
    with bpy.context.temp_override(scene=side, view_layer=side.view_layers[0]): a = bake.shot(side, TMP / 'map.exr')[..., :3]
    top = float(np.percentile(a.max(-1), 99.9)); bake.picture(HERE_ / 'light.webp', bake.srgb(a / top), 90); say('light up to', round(top, 3))
    # small things carry their light at their corners
    def by_corner(o):
        me = o.data; q = me.color_attributes.new('lit', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = q; only_this(o); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
        v = np.empty(len(me.vertices) * 4, np.float32); q.data.foreach_get('color', v); return v.reshape(-1, 4)[:, :3]
    parts = []; plain = lambda m: np.array(next(b for b in m.node_tree.nodes if b.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value[:3]); LOUD = 4.0; tone = lambda v: np.round(bake.srgb(v / LOUD) * 255).astype(np.uint8)
    four = lambda c, w=255: np.concatenate([c, np.full((len(c), 1), w, np.uint8)], 1)
    c = bake.corners(A.data, bake.TURN, ('spot',)); names = [m.name for m in A.data.materials]; raw = c['at']; nor = c['n']
    for what in ('walnut', 'floor', None):
        for shiny in ((0,) if what else (0, 1)):
            k = np.zeros(len(raw), bool)
            for i, n in enumerate(names):
                if TILE.get(n) == what and (what or (n in ('cream', 'carton')) == bool(shiny)): k |= c['mat'] == i
            if not k.any(): continue
            at, n_, spot_, mat = raw[k], nor[k], c['spot'][k], c['mat'][k]; more = {'spot': np.round(np.clip(spot_, 0, 1) * 65535).astype(np.uint16)}
            if what:      # where on the wood or floor: the grain runs up, along or across the room
                x, y, z = at[:, 0], -at[:, 2], at[:, 1]; ax = np.abs(n_[:, 0]) > np.abs(n_[:, 2]); up = np.abs(n_[:, 1]) > .7; run = np.array([{'walnut': 0, 'walnut across': 1, 'walnut wide': 2, 'floor': 3}.get(q, 0) for q in names])[mat]
                side_ = np.where(up, x, np.where(ax, y, x)); u, v = np.where(run == 0, side_, np.where(run == 1, np.where(up, x, z), np.where(run == 2, np.where(up, y, z), x))), np.where(run == 0, np.where(up, y, z), np.where(run == 1, y, np.where(run == 2, x, y)))
                more['tile'] = np.round((np.stack([u, v], 1) + 20) / 40 * 65535).astype(np.uint16)
            else: more['ink'] = four(np.round(bake.srgb(np.array([plain(m) for m in A.data.materials])[mat]) * 255).astype(np.uint8))
            parts.append(bake.part((what or 'plain') + ('-satin' if shiny else ''), at, n_, **more))
    v = by_corner(B_); c = bake.corners(B_.data, bake.TURN); inks = np.array([plain(m) for m in B_.data.materials]); parts.append(bake.part('small', c['at'], c['n'], ink=four(tone(v[c['vert']] * inks[c['mat']])))); say('small things')
    for n, o in I.items():
        v = by_corner(o); c = bake.corners(o.data, bake.TURN, (o.data.uv_layers[0].name,)); parts.append(bake.part('picture ' + ('pianos' if n == 'poster' else n[4:]), c['at'], c['n'], ink=four(tone(v[c['vert']])), uv=np.round(np.clip(c[o.data.uv_layers[0].name], 0, 1) * 65535).astype(np.uint16)))
    def gather(objs): cs = [(bake.corners(o.data, bake.TURN @ o.matrix_world), o) for o in objs]; return np.concatenate([c['at'] for c, _ in cs]), np.concatenate([c['n'] for c, _ in cs]), cs
    at, n_, cs = gather(metal); parts.append(bake.part('metal', at, n_)); at, n_, cs = gather(glow)
    parts.append(bake.part('glow', at, n_, ink=four(np.concatenate([np.tile(np.round(bake.srgb(np.array((1, .74, .46) if o.data.materials[0].name == 'opal' else (1, .56, .24))) * 255).astype(np.uint8), (len(c['at']), 1)) for c, o in cs]))))
    spots = []
    for kind, look_, lean, o in SPOTS:
        at = o.matrix_world.translation; to, colour, all_round = lit_by(kind, look_, at); m = bake.TURN @ o.matrix_world
        spots.append({'type': kind, 'm': [round(m[i][j], 5) for j in range(4) for i in range(4)], 'lamp': [round(to[0], 3), round(to[2], 3), round(-to[1], 3)], 'color': colour, 'round': all_round, 'hung': look_ == 'door' and kind in SMALL})
    bake.write(HERE_ / 'room.bin', parts, light=top, loud=LOUD, spots=spots, walk=WALK, sky=[X, W0, W1, LOW]); say('done')
def rest():
    HERE_ = Path(__file__).resolve().parent; away()
    # what shines back: all round, from where one mostly stands
    p = bpy.data.objects.new('round', bpy.data.cameras.new('round')); scene.collection.objects.link(p); p.data.type = 'PANO'; p.data.panorama_type = 'EQUIRECTANGULAR'; p.location = (-.2, 3.4, 1.5); p.rotation_euler = (math.pi / 2, 0, 0); scene.camera = p; bake.gpu(scene, 96); scene.cycles.use_denoising = True; scene.render.film_transparent = False
    scene.render.resolution_x, scene.render.resolution_y = 1024, 512; a = bake.shot(scene, TMP / 'r.exr')[..., :3]; bake.picture(HERE_ / 'round.webp', bake.srgb(a / 4), 90); say('all round')
    # the woods and the floor without light, 2 × 2 m of each
    side = bpy.data.scenes.new('side'); c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); c.data.type = 'ORTHO'; c.data.ortho_scale = 2; side.collection.objects.link(c); side.camera = c; side.render.resolution_x = side.render.resolution_y = 2048; side.view_settings.view_transform = 'Raw'; bake.gpu(side, 16); side.cycles.use_denoising = False
    pl = bpy.data.meshes.new('pl'); pl.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new('pl', pl); side.collection.objects.link(o)
    for name, turn in (('walnut', math.pi / 2), ('floor', 0)):
        pl.materials.clear(); bake.shows_colour(M[name]); pl.materials.append(M[name]); o.rotation_euler = c.rotation_euler = (turn, 0, 0); c.location = (0, -2, 0) if turn else (0, 0, 2)
        with bpy.context.temp_override(scene=side, view_layer=side.view_layers[0]): a = bake.shot(side, TMP / 't.exr')[..., :3]
        bake.picture(HERE_ / f'{name}.webp', bake.srgb(a), 86)
# ---------- stills ----------
air('d', (.35, .22, .4), .12); area((0, 3.6, Z - .05), (0, 3.6, 0), (6, 6), 95, (1, .76, .54))
camera(1.5, 0, 24, 4, 8); cam = scene.camera; W, H = round(1920 * SCALE), round(1080 * SCALE); scene.render.resolution_x, scene.render.resolution_y = W, H
scene.render.film_transparent = False; scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Medium High Contrast'; scene.view_settings.exposure = .75
scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_mode = 'RGB'; scene.render.image_settings.color_depth = '8'; scene.cycles.max_bounces = 10
def look(at, to, lens, stop=8, focus=None):
    cam.location = at; cam.rotation_euler = (Vector(at) - Vector(to)).to_track_quat('Z', 'Y').to_euler(); cam.data.lens = lens; cam.data.dof.aperture_fstop = stop; cam.data.dof.focus_distance = focus or (Vector(at) - Vector(to)).length; bpy.context.view_layer.update()
held = []
def said(rows, away):
    """what the page would write over the picture, here as letters floating where the picture is sharp: [text, cap, x, y, material, style], in parts of the picture's width from its middle"""
    k = away * 36 / cam.data.lens
    for text, cap, x, y, mat, style in rows:
        if text == '.':
            o = put_(lathe('dot', [(0, 0), (cap * k, 0)], mat, 24)); o.matrix_world = cam.matrix_world @ Matrix.Translation((x * k, y * k, -away)); held.append(o); continue
        w = words(text, cap * k, style)[1]; x = -w / 2 / k if x is None else x
        for me in writing(text, cap * k, mat, .00002, style): o = put_(me); o.matrix_world = cam.matrix_world @ Matrix.Translation((x * k + w / 2, y * k, -away)); held.append(o)
def door(): look((-.35, -.2, 1.56), (.1, 5, 1.27), 21, 11)
def wall(): look((-1.55, 1.05, 1.5), (-3.95, 3.75, 1.28), 27, 5.6, 3.0)
def stage(): look((-.15, 4.05, 1.45), (.72, 6.3, 1.36), 30, 5.6)
def window(): look((.35, 1.35, 1.5), (3.35, 4.45, 1.08), 27, 5.6)
def glance():
    look((-2.35, 2.65, 1.42), (-4.08, 2.65, 1.16), 35, 5.6); said([['.', .0016, 0, 0, 'hud', ''], ['POLY SYNTH', .0125, None, -.192, 'hud', 'display'], ['150 WARMTH', .0085, None, -.215, 'hud', 'label']], 1.0)
def hold():
    look((-1.9, 2.5, 1.5), (-3.9, 3.7, 1.3), 40, 2.0, .98)
    SHELF['strike'].hide_render = True; scene.view_settings.exposure = -.1               # taken off its shelf; the room steps back
    o = module('strike', (0, 0, 0), 'door'); o.matrix_world = cam.matrix_world @ Matrix.Translation((-.135, .0, -1.0)) @ Matrix.Rotation(.62, 4, 'Y') @ Matrix.Rotation(.2, 4, 'X') @ Matrix.Scale(.068, 4); held.append(o)
    held.append(area(cam.matrix_world @ Vector((-.9, .8, -.2)), o.location, (.5, .5), 17, (1, .85, .7)))
    said([['STRIKE', .024, .155, .10, 'hud', 'display'], ['CASA LUMEN', .009, .155, .066, 'hud dim', 'label'], ['STRINGS, BELLS, SKINS AND', .0078, .155, .024, 'hud', 'label'], ['PLATES. HIT THEM.', .0078, .155, .006, 'hud', 'label'], ['80 SLIME', .0105, .155, -.036, 'hud', 'label'], ['200 WARMTH', .0105, .155, -.058, 'hud', 'label'], ['TAKE IT', .0085, .155, -.1, 'hud', 'label'], ['PUT IT BACK', .0085, .235, -.1, 'hud dim', 'label']], .98)
if opt('only', '') in ('light', 'rest'): globals()[opt('only', '')](); sys.exit(0)
for name in opt('only', 'door,wall,stage,window,glance,hold').split(','):
    globals()[name](); scene.render.filepath = str(OUT / f'{name}.png'); bpy.ops.render.render(write_still=True); say(name)
    for o in held: bpy.data.objects.remove(o)
    held.clear()
