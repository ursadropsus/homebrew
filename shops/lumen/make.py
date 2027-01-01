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
X, Y, Z = 4.0, 7.4, 4.5                                  # half as wide, as deep, as high as the room
H, MID, SUN = 3.2, (-.35, 3.2), (1, .42, .27)            # how high the spotlights hang (HANG: H is the picture's height further down) and the walnut reaches; the middle (seat, rug, dome); where the sun stands. The page works out its shafts from SUN and WIN
DOOR, BY, SPRING = -2.4, Y + 4.0, 2.5                    # the opening into the second room: its middle; where that room ends; where its vault begins
HANG = H; WIN = {'at': [1.25, 3.4, 5.55], 'half': .86, 'low': .62, 'spring': 2.75}      # three arches of glass in the right wall

# ---------- materials ----------
material('wine', rgb('#64212f'), .62, .06, 1.2, .02); material('ceiling', rgb('#7d5f4c'), .8); material('niche', rgb('#c99f62'), .75, .05, 2); material('cream', rgb('#efe2c4'), .55); material('mustard', rgb('#b9812c'), .9, .1, 9, .05); material('velvet', rgb('#7d1630'), .9, .12, 9, .05)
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
    m = material('floor', rgb('#8f7c6b'), .16); t = m.node_tree; N, K = t.nodes, t.links; b = N['Principled BSDF']; geo = N.new('ShaderNodeNewGeometry'); last = None
    for i, (size, share, colour) in enumerate(((19, .24, '#7a4a44'), (27, .20, '#5d5048'), (37, .26, '#b9a88f'), (23, .15, '#9a7140'))):
        mp = N.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (i * 3.7, i * 1.3, 0); v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = size; v.inputs['Randomness'].default_value = 1
        c = N.new('ShaderNodeMath'); c.operation = 'LESS_THAN'; c.inputs[1].default_value = share; x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; p, q = [s for s in x.inputs if s.type == 'RGBA'][:2]
        K.new(geo.outputs['Position'], mp.inputs[0]); K.new(mp.outputs[0], v.inputs['Vector']); K.new(v.outputs['Distance'], c.inputs[0]); K.new(c.outputs[0], x.inputs[0])
        if last: K.new(last, p)
        else: p.default_value = (*rgb('#8f7c6b'), 1)
        q.default_value = (*rgb(colour), 1); last = [s for s in x.outputs if s.type == 'RGBA'][0]
    K.new(last, b.inputs['Base Color'])
terrazzo()
def glowing(name, colour, strength):
    m = material(name, colour); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (*colour, 1); b.inputs['Emission Strength'].default_value = strength
glowing('opal', (1, .74, .46), 2.6); glowing('letters', (1, .56, .24), 3.2); glowing('fly', (.85, 1, .3), 30); glowing('hud', (1, .93, .8), 1.8); glowing('hud dim', (.95, .74, .5), 1.4); glowing('neon', (1, .12, .45), 9)

material('stucco', rgb('#25443f'), .7, .05, 2, .02); material('plaster', rgb('#b59c80'), .6); material('lemon', rgb('#e2b21c'), .4); material('dial', rgb('#f1e5c9'), .4)
def marble():
    """white from Carrara: broad grey clouds, thin dark veins, a little gold beside them"""
    m = material('marble', rgb('#e8ddcf'), .12); t = m.node_tree; N, L = t.nodes, t.links; b = N['Principled BSDF']; geo = N.new('ShaderNodeNewGeometry'); last = None
    for size, twist, wide, colour, much in ((1.1, 2.2, .16, '#b7aaa6', .55), (1.7, 3.2, .022, '#6f6066', .8), (1.35, 2.7, .03, '#b98f55', .55), (4.2, 1.6, .012, '#8a7c80', .45)):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = size; n.inputs['Detail'].default_value = 7; n.inputs['Distortion'].default_value = twist; d, f = N.new('ShaderNodeMath'), N.new('ShaderNodeMapRange'); d.operation = 'COMPARE'
        d = N.new('ShaderNodeMath'); d.operation = 'SUBTRACT'; d.inputs[1].default_value = .5; a = N.new('ShaderNodeMath'); a.operation = 'ABSOLUTE'; f.inputs['From Min'].default_value = 0; f.inputs['From Max'].default_value = wide; f.inputs['To Min'].default_value = much; f.inputs['To Max'].default_value = 0
        mp = N.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (size * 3.1, size, 0); mp.inputs['Rotation'].default_value = (.3, .4, .6); x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; p, q = [i for i in x.inputs if i.type == 'RGBA'][:2]
        L.new(geo.outputs['Position'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs['Vector']); L.new(n.outputs[0], d.inputs[0]); L.new(d.outputs[0], a.inputs[0]); L.new(a.outputs[0], f.inputs[0]); L.new(f.outputs[0], x.inputs[0])
        if last: L.new(last, p)
        else: p.default_value = (*rgb('#e8ddcf'), 1)
        q.default_value = (*rgb(colour), 1); last = [i for i in x.outputs if i.type == 'RGBA'][0]
    L.new(last, b.inputs['Base Color']); M['marble round'] = m.copy(); M['marble round'].name = 'marble round'
marble()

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
    room_ = w * .9 - pw - w * .06; cap = min(h * .15, room_ / words('CASA LUMEN', 1)[1]); mid = -w * .44 + pw + w * .05 + room_ / 2
    for me in writing('CASA LUMEN', cap, 'ink', .0008): on(me, front(mid, h * .47))
    for me in writing('ORGANI ELETTRICI', cap * .42, 'gilt', .0008, 'label'): on(me, front(mid, h * .29))
    return h + .003
def facing(me, to):
    """every face looks to this place: light is baked on the side a face looks to"""
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me); bm.normal_update(); bmesh.ops.reverse_faces(bm, faces=[f for f in bm.faces if (Vector(to) - f.calc_center_median()).dot(f.normal) < 0]); bm.to_mesh(me); bm.free(); return me
def column(x, y, h, r, z0=0, flutes=20):
    """marble, fluted, a little fuller below the middle; a square foot, rings of brass"""
    put_(box('foot', (x - r * 1.5, y - r * 1.5, z0), (x + r * 1.5, y + r * 1.5, z0 + r * .5), 'marble')); tor = lambda R, t, zz: [(R + t * math.cos(a), zz + t * math.sin(a)) for a in [-math.pi / 2 + math.pi * i / 8 for i in range(9)]]
    put_(lathe('base', [(0, r * 1.3)] + tor(r * 1.08, r * .12, r * 1.12)[::-1] + tor(r * 1.18, r * .22, r * .72)[::-1] + [(0, r * .5)], 'marble round', 48), (x, y, z0)); top = h - r * 1.35
    v, f, n, m = [], [], flutes * 5, 26
    for j in range(m + 1):
        t = j / m; zz = r * 1.3 + (top - r * 1.3) * t; R = r * (1 - .15 * t ** 1.8); deep = min(1, t * m / 2, (1 - t) * m / 2)
        for i in range(n): a = math.tau * i / n; q = R * (1 - .085 * deep * abs(math.sin(a * flutes / 2)) ** .8); v.append((math.cos(a) * q, math.sin(a) * q, zz))
    for j in range(m): f += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    put_(mesh('shaft', v, f, 'marble round', True), (x, y, z0)); k = r * .85
    put_(lathe('astragal', [(k, top + r * .17)] + tor(k * 1.05, r * .09, top + r * .08)[::-1] + [(k, top)], 'brass', 48), (x, y, z0)); put_(lathe('echinus', [(0, top + r * .9), (r * 1.3, top + r * .9), (r * 1.28, top + r * .72), (r * 1.08, top + r * .5), (k, top + r * .36), (k, top + r * .1)], 'marble round', 48), (x, y, z0))
    put_(box('abacus', (x - r * 1.42, y - r * 1.42, z0 + top + r * .9), (x + r * 1.42, y + r * 1.42, z0 + h), 'marble'))
def cornice(a, b, z, out, k=1.0, mat='plaster', teeth=True):
    """mouldings along a wall from a to b (x, y), stepping out towards `out`, with the row of teeth below"""
    (ax, ay), (bx, by), (ox, oy) = a, b, out
    for z0, z1, o in ((0, .07, .05), (.13, .2, .17), (.2, .25, .21), (.25, .33, .27)):
        o *= k; put_(box('cornice', (min(ax, bx, ax + ox * o), min(ay, by, ay + oy * o), z + z0 * k), (max(ax, bx, ax + ox * o), max(ay, by, ay + oy * o), z + z1 * k), mat))
    put_(box('cornice', (min(ax, bx, ax + ox * .08 * k), min(ay, by, ay + oy * .08 * k), z + .07 * k), (max(ax, bx, ax + ox * .08 * k), max(ay, by, ay + oy * .08 * k), z + .13 * k), mat)); L_ = math.hypot(bx - ax, by - ay); n = int(L_ / (.13 * k))
    if teeth:
        for i in range(n): t = (i + .5) / n; cx, cy = ax + (bx - ax) * t, ay + (by - ay) * t; w = .035 * k; put_(box('tooth', (cx - (w if not ox else 0) + min(0, ox * .14 * k), cy - (w if not oy else 0) + min(0, oy * .14 * k), z + .075 * k), (cx + (w if not ox else 0) + max(0, ox * .14 * k), cy + (w if not oy else 0) + max(0, oy * .14 * k), z + .129 * k), 'tooth'))
material('tooth', rgb('#b59c80'), .6)
def skirting(a, b, out): (ax, ay), (bx, by), (ox, oy) = a, b, out; put_(box('skirting', (min(ax, ax + ox * .03), min(ay, ay + oy * .03), 0), (max(bx, bx + ox * .03), max(by, by + oy * .03), .16), 'marble')); put_(box('skirting line', (min(ax, ax + ox * .036), min(ay, ay + oy * .036), .16), (max(bx, bx + ox * .036), max(by, by + oy * .036), .172), 'brass'))
wall_ = lambda me, x: setattr(put_(me), 'matrix_world', Matrix.Translation((x, 0, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X'))      # a plate (along y, up) as a wall at x

# ---------- the room ----------
put_(box('floor', (-X - .7, -1, -.1), (X + .3, BY + .3, 0), 'floor')); put_(box('back of us', (-X - .6, -1, 0), (X + .3, -.9, Z), 'wine')); circle = lambda R, n=96: [(MID[0] + R * math.cos(math.tau * i / n), MID[1] + R * math.sin(math.tau * i / n)) for i in range(n)]
put_(flat('ceiling', [rect(-X - .6, -1, X + .3, Y + .05), circle(1.5)[::-1]], .1, 'ceiling'), (0, 0, Z + .05))
# the dome over the middle, five rows of coffers, open at the top
DR, DH, RINGS, CELLS, TOP = 1.49, 1.25, 5, 20, .46; t1 = math.acos(TOP / DR); dome = lambda t, a, out=0: Vector((MID[0] + (DR + out) * math.cos(t) * math.cos(a), MID[1] + (DR + out) * math.cos(t) * math.sin(a), Z + (DH + out) * math.sin(t))); v, f = [], []
for i in range(RINGS):
    ta, tb = t1 * (1 - (1 - i / RINGS) ** 1.0), t1 * (i + 1) / RINGS
    for j in range(CELLS):
        a, b = math.tau * j / CELLS, math.tau * (j + 1) / CELLS; e, g = (b - a) * .13, (tb - ta) * .13; e2, g2 = (b - a) * .2, (tb - ta) * .2; n = len(v)
        v += [dome(ta, a), dome(ta, b), dome(tb, b), dome(tb, a), dome(ta + g, a + e), dome(ta + g, b - e), dome(tb - g, b - e), dome(tb - g, a + e), dome(ta + g2, a + e2, .075), dome(ta + g2, b - e2, .075), dome(tb - g2, b - e2, .075), dome(tb - g2, a + e2, .075)]
        for k in range(4): q = (k + 1) % 4; f += [(n + k, n + q, n + 4 + q, n + 4 + k), (n + 4 + k, n + 4 + q, n + 8 + q, n + 8 + k)]
        f.append((n + 8, n + 9, n + 10, n + 11)); m = (ta + tb) / 2; c = dome(m, (a + b) / 2, .06); s_ = .05 * (1 - .12 * i); o = put_(lathe('rosette', [(0, .02), (s_ * .35, .018), (s_ * .5, .006), (s_ * .8, .014), (s_, 0)], 'gilt', 12)); o.matrix_world = Matrix.Translation(c) @ (Vector((MID[0], MID[1], Z)) - c).to_track_quat('Z', 'Y').to_matrix().to_4x4()
put_(facing(mesh('dome', [tuple(q) for q in v], f, 'plaster'), (*MID, Z))); put_(lathe('dome lip', [(1.5, 0), (1.56, 0), (1.56, -.03), (1.48, -.03), (1.48, .02)], 'brass', 96), (*MID, Z)); ot = Z + DH * math.sin(t1); put_(lathe('oculus', [(TOP + .03, .2), (TOP - .012, .2), (TOP - .012, -.02), (TOP + .03, -.02)], 'brass', 64), (*MID, ot))
for R in (2.0, 2.06): put_(flat('ceiling line', [circle(R), circle(R - .018)[::-1]], .012, 'gilt'), (0, 0, Z - .004))
for x0, y0, x1, y1 in ((-3.4, -.4, 3.4, 6.85),): put_(flat('ceiling line', [rect(x0, y0, x1, y1), rect(x0 + .025, y0 + .025, x1 - .025, y1 - .025)[::-1]], .012, 'gilt'), (0, 0, Z - .004))
# inlaid in the floor: a ring of brass round the rug, and a band of marble along the walls
put_(flat('inlay', [circle(1.66), circle(1.645)[::-1]], .003, 'brass'), (0, 0, .0005)); put_(flat('inlay', [circle(1.74), circle(1.732)[::-1]], .003, 'brass'), (0, 0, .0005))
for d in (.34, .52): put_(flat('inlay', [rect(-X + d, -.9 + d, X - d, Y - d), rect(-X + d + .01, -.9 + d + .01, X - d - .01, Y - d - .01)[::-1]], .003, 'brass'), (0, 0, .0005))
# the left wall: walnut, with lit arches; behind each a niche. Underneath, an open shelf with the stock
SHELF = {}
ARCHES = [(1.35, 'roll'), (2.65, 'poly'), (3.95, 'strike'), (5.25, 'ants'), (6.5, 'broken')]; AW, AH, SILL, DEEP = 1.06, 1.12, .98, .42
wall = [rect(-.95, 0, Y, H)] + [[(y + px, SILL + pz - .01) for px, pz in arch(AW + .025, AH + .0225)][::-1] for y, _ in ARCHES] + [rect(y - .52, .1, y + .52, .84)[::-1] for y, _ in ARCHES]
o = put_(flat('left wall', wall, .05, 'walnut')); o.matrix_world = Matrix.Translation((-X, 0, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X')
put_(box('niches', (-X - DEEP - .05, -1, 0), (-X - DEEP, Y, H), 'niche')); put_(box('sill', (-X - DEEP, -1, SILL - .05), (-X + .06, Y, SILL), 'walnut across')); put_(box('low', (-X - DEEP, -1, .05), (-X + .02, Y, .1), 'walnut across'))
put_(box('last niche', (-X - DEEP, ARCHES[-1][0] + .62, .1), (-X - .03, ARCHES[-1][0] + .64, H), 'niche')); put_(box('upper left', (-X - .6, -1, H), (-X, Y, Z), 'wine')); cornice((-X, -.9), (-X, Y), H - .1, (1, 0), .8)
for i, (y, kind) in enumerate(ARCHES):
    ring = [(y + px, SILL + pz) for px, pz in arch(AW + .05, AH + .025)] ; hole = [(y + px, SILL + pz) for px, pz in arch(AW, AH)][::-1]
    o = put_(flat('brass arch', [ring, hole], .064, 'brass')); o.matrix_world = Matrix.Translation((-X, 0, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X')
    if i: put_(box('between', (-X - DEEP, y - .652, .1), (-X - .03, y - .638, H), 'niche'))
    SHELF[kind] = module(kind, (-X - .1, y, SILL + .004), 'left', .12)
    beam((-X - .06, y, SILL + AH - .06), (-X - .1, y, SILL + .15), 22, wide=130); lamp('w', (-X - DEEP + .1, y, SILL + AH - .22), 3.5, (1, .62, .34), .03)
    rnd = random.Random(i); n = 1 if size(kind)[0] > .5 else 2
    for j in range(2): h = carton(kind, (-X - .16, y + rnd.uniform(-.03, .03), .1 + (.002 if j == 0 else h)), 'left', .98 - .02 * j, rnd.uniform(-.03, .03))
# the back wall: wine red, the name in light, an arch into the next room
# the opening into the next room as Palladio drew it: an arch on two columns, a narrower way on either side
RA, IM = .7, 2.42; bow = lambda R, n=32: [(DOOR + R * math.cos(math.pi * i / n), IM + R * math.sin(math.pi * i / n)) for i in range(n + 1)]; hole = ([(DOOR - 1.42, .001), (DOOR + 1.42, .001), (DOOR + 1.42, 2.3), (DOOR + RA + .03, 2.3)] + bow(RA + .03) + [(DOOR - RA - .03, 2.3), (DOOR - 1.42, 2.3)])[::-1]
stand = Matrix.Rotation(math.pi / 2, 4, 'X'); o = put_(flat('back wall', [rect(-X - .5, 0, X + .3, 4.9), hole], .2, 'wine')); o.matrix_world = Matrix.Translation((0, Y + .1, 0)) @ stand; o = put_(flat('back of it', [rect(-X - .7, 0, -.1, 4.9), hole], .04, 'stucco')); o.matrix_world = Matrix.Translation((0, Y + .22, 0)) @ stand
o = put_(flat('archivolt', [[(DOOR - RA - .17, IM)] + [(DOOR + RA + .17, IM)] + bow(RA + .17)[1:-1], [(DOOR - RA, IM + .001), (DOOR + RA, IM + .001)][::-1] + bow(RA)[1:-1][::-1]] if 0 else [bow(RA + .17) + bow(RA)[::-1]], .32, 'marble')); o.matrix_world = Matrix.Translation((0, Y + .12, 0)) @ stand
o = put_(flat('archivolt line', [bow(RA + .2) + bow(RA + .172)[::-1]], .34, 'brass')); o.matrix_world = Matrix.Translation((0, Y + .12, 0)) @ stand
put_(mesh('keystone', [(DOOR + sx * w, Y + .12 + sy * .2, z) for z, w in ((IM + RA - .03, .06), (IM + RA + .26, .1)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)], 'marble'))
for sg in (-1, 1):
    a, b = sorted((DOOR + sg * (RA - .01), DOOR + sg * 1.5)); put_(box('entablature', (a, Y - .06, 2.16), (b, Y + .3, 2.34), 'marble')); put_(box('entablature top', (a - .03, Y - .09, 2.34), (b + .03, Y + .33, IM), 'marble')); column(DOOR + sg * .86, Y + .12, 2.16, .115); a, b = sorted((DOOR + sg * 1.36, DOOR + sg * 1.5)); put_(box('pilaster', (a, Y - .05, 0), (b, Y + .29, 2.16), 'marble'))
put_(box('threshold', (DOOR - 1.36, Y - .03, -.01), (DOOR + 1.36, Y + .26, .004), 'brass'))
# the second room: pale stucco under a vault, the JAR by itself in the middle, the upright PIANO at its end
BX0, BX1, BR = DOOR - 2.2, DOOR + 2.2, 2.2; put_(box('next left', (BX0 - .1, Y + .2, 0), (BX0, BY + .1, 4.9), 'stucco')); put_(box('next right', (BX1, Y + .24, 0), (BX1 + .1, BY + .1, 4.9), 'stucco'))
def vault(R, y0, y1, mat, n=40): return facing(mesh('vault', [(DOOR + R * math.cos(math.pi * i / n), y, SPRING + R * math.sin(math.pi * i / n)) for i in range(n + 1) for y in (y0, y1)], [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(n)], mat, True), (DOOR, (y0 + y1) / 2, SPRING))
put_(vault(BR, Y + .2, BY + .1, 'plaster'))
for y in (Y + .3, Y + 1.42, Y + 2.66, BY - .1):
    rib = [(DOOR + R * math.cos(math.pi * i / 40), SPRING + R * math.sin(math.pi * i / 40)) for R, k in ((BR + .02, 1), (BR - .07, -1)) for i in range(41)[::k]]; o = put_(flat('rib', [rib], .17, 'marble')); o.matrix_world = Matrix.Translation((0, y, 0)) @ stand
    for x0, x1 in ((BX0 - .01, BX0 + .07), (BX1 - .07, BX1 + .01)): put_(box('pilaster', (x0, y - .085, 0), (x1, y + .085, SPRING - .1), 'marble'))
for x, sg in ((BX0, 1), (BX1, -1)): a, b = sorted((x, x + sg * .11)); put_(box('impost', (a, Y + .24, SPRING - .1), (b, BY, SPRING), 'marble')); put_(box('impost line', (a + (.0 if sg > 0 else -.006), Y + .24, SPRING - .115), (b + (.006 if sg > 0 else 0), BY, SPRING - .1), 'brass'))
NA = arch(2.3, 2.75); NO = arch(2.34, 2.77); N2 = [(DOOR + x, z) for x, z in NO][::-1]; o = put_(flat('end wall', [rect(BX0 - .1, 0, BX1 + .1, 4.9), [(x, z + .001) for x, z in N2]], .1, 'stucco')); o.matrix_world = Matrix.Translation((0, BY + .05, 0)) @ stand
o = put_(flat('end arch', [[(DOOR + x, z) for x, z in arch(2.46, 2.83)], [(DOOR + x, z + .001) for x, z in NA][::-1]], .16, 'brass')); o.matrix_world = Matrix.Translation((0, BY + .05, 0)) @ stand; put_(box('end', (DOOR - 1.4, BY + .3, 0), (DOOR + 1.4, BY + .4, 3), 'walnut')); put_(box('end side', (DOOR - 1.4, BY + .1, 0), (DOOR - 1.3, BY + .4, 3), 'niche')); put_(box('end side', (DOOR + 1.3, BY + .1, 0), (DOOR + 1.4, BY + .4, 3), 'niche')); put_(box('end top', (DOOR - 1.4, BY + .1, 2.9), (DOOR + 1.4, BY + .4, 3), 'niche')); lamp('w', (DOOR, BY + .1, 2.3), 7, (1, .66, .38), .1)
for x0, x1 in ((BX0, DOOR - 1.23), (DOOR + 1.23, BX1)): skirting((x0, BY), (x1, BY), (0, -1))
PL = (DOOR, Y + 1.95); put_(lathe('step', [(0, .1), (.62, .1), (.64, .09), (.64, .01), (.62, 0)], 'marble', 80), (*PL, 0)); put_(lathe('step line', [(.641, .1), (.65, .095), (.65, .08), (.641, .075)], 'brass', 80), (*PL, 0)); put_(lathe('plinth', [(0, .86), (.27, .86), (.29, .85), (.29, .8), (.25, .76), (.22, .5), (.23, .24), (.28, .18), (.29, .1)], 'marble', 72), (*PL, 0)); module('jar', (DOOR, PL[1] - .07, .863), 'door')
beam((DOOR, PL[1] - .9, 3.7), (DOOR, PL[1], .95), 190, wide=30); lamp('w', (DOOR, PL[1], 3.5), 7, (1, .74, .5), .2)
for sg in (-1, 1):      # lights on the walls: a brass cup, an opal globe
    for y in (Y + .86, Y + 3.3): x = DOOR + sg * 2.12; put_(tube('arm', (DOOR + sg * 2.2, y, 1.9), (x - sg * .06, y, 1.95), .012, .012, 'brass', 10)); put_(lathe('cup', [(.05, .03), (.03, 0), (0, -.02)], 'brass', 24), (x - sg * .06, y, 1.95)); put_(lathe('globe', [(.09 * math.sin(math.pi * i / 20), .09 - .09 * math.cos(math.pi * i / 20)) for i in range(21)], 'opal', 36), (x - sg * .06, y, 1.96)); lamp('w', (x - sg * .2, y, 2.06), 5, (1, .7, .44), .09)
# the temple round the ORCHESTRA: two columns, a beam with the name in light, a gable broken open for a globe
C = (.62, Y - 1.05); TW = 1.2; name, wide = words('CASA LUMEN', .225)
for sg in (-1, 1): column(C[0] + sg * TW, Y - .24, 2.66, .125)
put_(box('beam', (C[0] - TW - .2, Y - .44, 2.66), (C[0] + TW + .2, Y, 2.84), 'marble')); put_(box('frieze', (C[0] - TW - .17, Y - .41, 2.84), (C[0] + TW + .17, Y, 3.24), 'wine')); cornice((C[0] - TW - .18, Y - .4), (C[0] + TW + .18, Y - .4), 3.24, (0, -1), .5, 'marble'); put_(box('cornice back', (C[0] - TW - .18, Y - .4, 3.24), (C[0] + TW + .18, Y, 3.405), 'marble'))
for sg in (-1, 1):
    a = [(sg * (TW + .3), 0), (sg * .34, .44), (sg * .34, .33), (sg * (TW + .02), 0)]; b = [(sg * (TW - .02), .005), (sg * .36, .322), (sg * .36, .005)]
    for q, d, m in ((a, .46, 'marble'), (b, .3, 'wine')): o = put_(flat('gable', [q if sg < 0 else q[::-1]], d, m)); o.matrix_world = Matrix.Translation((C[0], Y - d / 2, 3.405)) @ stand
put_(lathe('urn', [(0, 0), (.1, 0), (.1, .03), (.05, .05), (.05, .09), (.11, .15), (.115, .17), (0, .17)], 'brass', 40), (C[0], Y - .24, 3.405)); put_(lathe('globe', [(.17 * math.sin(math.pi * i / 24), -.17 * math.cos(math.pi * i / 24)) for i in range(25)], 'opal', 48), (C[0], Y - .24, 3.74)); lamp('w', (C[0], Y - .6, 3.74), 11, (1, .72, .46), .17)
for me in writing('CASA LUMEN', .225, 'letters', .03): hang(me, (C[0], Y - .45, 3.05), 'door')
for me in writing('ORGANI ELETTRICI', .07, 'gilt', .012, 'label'): hang(me, (C[0], Y - .45, 2.75), 'door')
area((C[0], Y - .6, 3.05), (C[0], Y, 3.05), (wide, .3), 7, (1, .62, .34))
skirting((DOOR + 1.5, Y), (X, Y), (0, -1))
# the little theatre: a round dais, a plinth with the ORCHESTRA, velvet round the back
put_(lathe('dais', [(0, .14), (1.28, .14), (1.3, .13), (1.3, .02), (1.27, 0)], 'walnut wide', 96), (*C, 0)); put_(lathe('dais edge', [(1.301, .135), (1.312, .13), (1.312, .11), (1.301, .105)], 'brass', 96), (*C, 0))
put_(lathe('plinth', [(0, .8), (.76, .8), (.78, .78), (.78, .74), (.7, .68), (.63, .3), (.7, .18), (.74, .14)], 'marble', 96), (*C, 0)); put_(lathe('plinth ring', [(.781, .78), (.792, .77), (.792, .75), (.781, .74)], 'brass', 96), (*C, 0))
v, f, n = [], [], 420
for i in range(n + 1):
    a = math.radians(12 + 156 * i / n); r = 1.02 + .035 * math.sin(i * .46) + .012 * math.sin(i * 1.13)
    for z, k in ((.14, 1.02), (.9, 1), (2.45, .985)): v.append((C[0] + math.cos(a) * r * k, C[1] + math.sin(a) * r * k * .88, z))
for i in range(n): f += [(i * 3 + j, i * 3 + 3 + j, i * 3 + 4 + j, i * 3 + 1 + j) for j in (0, 1)]
put_(mesh('curtain', v, f, 'velvet', True))
rail = [Vector((C[0] + math.cos(math.radians(8 + 164 * i / 40)) * 1.01, C[1] + math.sin(math.radians(8 + 164 * i / 40)) * .89, 2.47)) for i in range(41)]
for a, c in zip(rail, rail[1:]): put_(tube('rail', a, c, .016, .016, 'brass', 12))
module('orchestra', (C[0], C[1] - .1, .805), 'door', .06)
for x in (-.75, .75): beam((C[0] + x, C[1] - 1.5, H), (C[0], C[1], 1.25), 150, wide=34)
# beside it, the small ones in rows on a walnut board, each on a brass pin; the counter below
put_(box('board', (2.22, Y - .05, 1.12), (3.82, Y, 2.34), 'walnut wide'))
SMALL = ['ensemble', 'phrase', 'ensemble', 'ensemble', 'phrase', 'ensemble']
for i, kind in enumerate(SMALL): module(kind, (3.02 + (i % 3 - 1) * .5, Y - .1, 1.24 + .55 * (i // 3) + (.03 if kind == 'phrase' else .055) * -1 + .05), 'door')
put_(box('bar light', (2.3, Y - .13, 2.4), (3.74, Y - .1, 2.42), 'opal'))
put_(box('counter', (2.3, Y - 1.2, 0), (3.75, Y - .72, .94), 'walnut wide')); put_(box('counter top', (2.25, Y - 1.25, .94), (3.8, Y - .67, .975), 'marble'))
for i in range(17): put_(tube('rib', (2.34 + i * .086, Y - 1.205, .03), (2.34 + i * .086, Y - 1.205, .92), .03, .03, 'walnut', 12))
# whoever sells here has only just stepped out: a cup, a lamp left on, a ledger
put_(lathe('saucer', [(0, .004), (.05, .006), (.07, .014), (.072, .016), (.05, .01), (0, .008)], 'china', 48), (2.75, Y - 1.05, .975)); put_(lathe('cup', [(0, .01), (.022, .01), (.036, .03), (.039, .058), (.036, .058), (.033, .03), (0, .014)], 'china', 48), (2.75, Y - 1.05, .975)); put_(lathe('coffee', [(0, .048), (.036, .048)], 'coffee', 32), (2.75, Y - 1.05, .975))
put_(lathe('lamp foot', [(0, .02), (.08, .015), (.085, 0)], 'brass', 48), (3.45, Y - .95, .975)); put_(tube('stem', (3.45, Y - .95, .98), (3.45, Y - .95, 1.25), .008, .008, 'brass', 12)); put_(lathe('shade', [(0, .1), (.07, .085), (.12, .03), (.13, 0)], 'opal', 48), (3.45, Y - .95, 1.24)); lamp('w', (3.45, Y - .95, 1.2), 5, (1, .68, .4), .05)
o = put_(box('ledger', (-.13, -.09, 0), (.13, .09, .025), 'velvet')); o.location = (3.1, Y - 1.0, .975); o.rotation_euler.z = .2
carton('phrase', (2.45, Y - .9, .975), 'door', .8, .25)
# the right wall: three tall arches of glass, marble between them, high above the clouds
W0, W1, LOW = .3, 6.5, WIN['low']; wa = lambda y, half, low=LOW: [(y - half, low), (y + half, low)] + [(y + half * math.cos(math.pi * i / 40), WIN['spring'] + half * math.sin(math.pi * i / 40)) for i in range(41)]
wall_(flat('window wall', [rect(-1, 0, Y, Z + .1)] + [wa(y, WIN['half'] + .02, LOW - .02)[::-1] for y in WIN['at']], .26, 'wine'), X + .13); put_(box('ledge', (X - .3, W0, LOW - .05), (X + .28, W1, LOW), 'marble')); cornice((X, -.9), (X, Y), Z - .36, (-1, 0)); cornice((-X, -.9), (-X, Y), Z - .36, (1, 0)); cornice((-X, Y), (X, Y), Z - .36, (0, -1)); cornice((-X, -.9), (X, -.9), Z - .36, (0, 1))
for y in WIN['at']:
    h, sp = WIN['half'], WIN['spring']; arc = lambda R: [(y + R * math.cos(math.pi * i / 40), sp + R * math.sin(math.pi * i / 40)) for i in range(41)]; wall_(flat('surround', [arc(h + .13) + arc(h)[::-1]], .34, 'marble'), X + .13); wall_(flat('surround line', [arc(h + .155) + arc(h + .132)[::-1]], .35, 'brass'), X + .13)
    for sg in (-1, 1): a, b = sorted((y + sg * h, y + sg * (h + .13))); put_(box('jamb', (X - .04, a, LOW), (X + .3, b, sp - .1), 'marble')); put_(box('jamb cap', (X - .06, a - .012, sp - .1), (X + .31, b + .012, sp), 'marble'))
    bar = lambda a, b, t=.012: put_(tube('bar', (X + .2, *a), (X + .2, *b), t, t, 'brass', 8)); bar((y - h, sp), (y + h, sp), .016); bar((y - h, 1.72), (y + h, 1.72))
    for x in (-h / 3, h / 3): bar((y + x, LOW), (y + x, sp))
    for a in (45, 90, 135): a = math.radians(a); bar((y + .3 * math.cos(a), sp + .3 * math.sin(a)), (y + h * math.cos(a), sp + h * math.sin(a)))
    q = [(y + .3 * math.cos(math.pi * i / 16), sp + .3 * math.sin(math.pi * i / 16)) for i in range(17)]; [bar(a, b) for a, b in zip(q, q[1:])]
skirting((X, -.9), (X, Y), (-1, 0))
N_, K_2 = world.node_tree.nodes, world.node_tree.links; geo, sep, ramp, sr = (N_.new('ShaderNode' + k) for k in ('TexCoord', 'SeparateXYZ', 'ValToRGB', 'MapRange')); sr.inputs['From Min'].default_value, sr.inputs['From Max'].default_value = -.5, 1; K_2.new(geo.outputs['Generated'], sep.inputs[0]); K_2.new(sep.outputs['Z'], sr.inputs[0]); K_2.new(sr.outputs[0], ramp.inputs[0]); e = ramp.color_ramp.elements
stops = ((0, '#7d6a9c'), (.28, '#c995ac'), (.335, '#ffc79a'), (.4, '#ffb38f'), (.52, '#c48db8'), (.75, '#6f78bd'), (1, '#4a62ac'))
while len(e) < len(stops): e.new(.5)
for q, (p, c) in zip(e, stops): q.position = p; q.color = (*rgb(c), 1)
K_2.new(ramp.outputs[0], world.node_tree.nodes['Background'].inputs[0])
sun('d', 17, (1, .6, .34), SUN, .012); area((X + 1.2, 3.4, 2.3), (0, 3.4, .8), (5.8, 3.2), 42, (.62, .5, 1)); area((*MID, Z + 1.9), (*MID, 0), (.8, .8), 45, (.66, .66, 1))
# light for single things, the rest may stay dark: columns from close by, so their flutes show; posters, trees, the seat
for x, y in ((DOOR - .86, Y), (DOOR + .86, Y), (C[0] - TW, Y - .36), (C[0] + TW, Y - .36)): beam((x + .25, y - .75, 3.9), (x, y + .1, 1.2), 70, (1, .8, .6), 24, .015)
for x in (-2.35, 1.75): beam((x, .1, 3.9), (x, -.9, 1.6), 75, (1, .8, .6), 30, .015)
for x, y in ((-3.5, .3), (3.5, .1)): beam((x * .8, y + .5, 4.0), (x, y, 1.3), 60, (1, .86, .66), 28, .015)
beam((3.02, Y - .9, 4.0), (3.02, Y, 3.2), 28, (1, .8, .6), 50, .015); beam((MID[0], MID[1], Z + 1.5), (*MID, 0), 420, (.74, .74, 1), 15, .05)
# a sun of brass over the small ones
for i in range(28):
    a = math.tau * i / 28; q = .5 if i % 2 else .36; d = Vector((math.cos(a), 0, math.sin(a))); put_(tube('ray', Vector((3.02, Y - .035, 3.3)) + d * .15, Vector((3.02, Y - .035, 3.3)) + d * q, .013, .003, 'brass', 6))
o = put_(lathe('dial', [(0, .05), (.15, .045), (.16, .03), (.16, 0)], 'dial', 48)); o.matrix_world = upright((3.02, Y, 3.3), 'door'); o = put_(lathe('dial rim', [(.15, .055), (.175, .05), (.18, 0)], 'brass', 48)); o.matrix_world = upright((3.02, Y, 3.3), 'door')
for a, l, t in ((52, .075, .006), (-96, .115, .004)): a = math.radians(a); put_(tube('hand', (3.02, Y - .056, 3.3), (3.02 + math.sin(a) * l, Y - .056, 3.3 + math.cos(a) * l), t, t * .6, 'brass', 6))
# behind us, the way in: two doors of walnut under an arch of marble, the house's posters beside them
EN = -.35; dz, dw = 2.2, .82; ar = lambda R, n=32: [(EN + R * math.cos(math.pi * i / n), dz + R * math.sin(math.pi * i / n)) for i in range(n + 1)]; at_door = lambda me, y: setattr(put_(me), 'matrix_world', Matrix.Translation((0, y, 0)) @ Matrix.Rotation(math.pi, 4, 'Z') @ stand)
mir = lambda q: [(-x, z) for x, z in q][::-1]; at_door(flat('fan', [mir(ar(dw))], .03, 'niche'), -.885); at_door(flat('archivolt', [mir(ar(dw + .16) + ar(dw)[::-1])], .1, 'marble'), -.86)
for sg in (-1, 1):
    a, b = sorted((EN + sg * dw, EN + sg * (dw + .16))); put_(box('jamb', (a, -.91, 0), (b, -.81, dz), 'marble')); a, b = sorted((EN + sg * .006, EN + sg * dw)); put_(box('leaf', (a, -.91, 0), (b, -.855, dz - .04), 'walnut'))
    for z0, z1 in ((.18, .82), (.96, 2.02)): put_(box('panel', (a + .12, -.86, z0), (b - .12, -.842, z1), 'walnut')); put_(box('panel line', (a + .105, -.86, z0 - .015), (b - .105, -.85, z1 + .015), 'brass'))
    put_(tube('handle', (EN + sg * .06, -.8, .95), (EN + sg * .06, -.8, 1.35), .012, .012, 'brass', 12))
    for z in (.98, 1.32): put_(tube('handle', (EN + sg * .06, -.855, z), (EN + sg * .06, -.8, z), .008, .008, 'brass', 8))
put_(box('lintel', (EN - dw, -.91, dz - .04), (EN + dw, -.83, dz + .04), 'marble'))
for i in range(1, 8): a = math.pi * i / 8; put_(tube('ray', (EN + .16 * math.cos(a), -.865, dz + .04 + .16 * math.sin(a)), (EN + (dw - .01) * math.cos(a), -.865, dz + (dw - .01) * math.sin(a)), .01, .01, 'brass', 6))
skirting((-X, -.9), (EN - dw - .16, -.9), (0, 1)); skirting((EN + dw + .16, -.9), (X, -.9), (0, 1))
# in front of the glass the two pianos on long low consoles, one of them open; jars on the ledge where the light goes through them
def console(x, y, w, d, h):
    put_(box('console', (x - d / 2, y - w / 2, h - .14), (x + d / 2, y + w / 2, h), 'walnut across')); put_(box('console line', (x - d / 2 - .003, y - w / 2, h - .15), (x - d / 2 + .01, y + w / 2, h - .143), 'brass'))
    for sx in (-1, 1):
        for sy in (-1, 1): put_(tube('leg', (x + sx * (d / 2 - .06), y + sy * (w / 2 - .1), h - .14), (x + sx * (d / 2 - .02), y + sy * (w / 2 - .05), 0), .02, .011, 'brass', 12))
console(2.95, 4.35, 1.32, .42, .8); module('pianos-1', (2.93, 4.35, .803), 'right', .16)
console(2.95, 2.55, 1.12, .42, .8); module('piano', (2.93, 2.55, .803), 'right', .16)
beam((1.7, 4.35, H), (2.93, 4.35, 1.0), 60, wide=38); beam((1.7, 2.55, H), (2.93, 2.55, 1.0), 50, wide=36)
for y, n in ((4.03, 'pianos'), (4.72, 'pianos')): carton(n, (3.0, y, .002), 'right', .72, .04)
for i, y in enumerate((5.55, 5.9)):
    module('jar', (X - .13, y, LOW), 'right'); rnd = random.Random(i)
    for _ in range(9): a, r = rnd.uniform(0, math.tau), rnd.uniform(0, .055); put_(lathe('fly', [(0, -.0016), (.0016, 0), (0, .0016)], 'fly', 8), (X - .05 + math.cos(a) * r, y + math.sin(a) * r, LOW + rnd.uniform(.12, .19)))
    lamp('w', (X - .05, y, LOW + .15), .25, (.85, 1, .35), .02)
put_(box('bench', (DOOR - .8, BY - .36, .68), (DOOR + .8, BY + .12, .8), 'walnut wide')); put_(box('bench line', (DOOR - .8, BY - .364, .672), (DOOR + .8, BY - .35, .682), 'brass'))
for x in (-.72, .72):
    for y in (BY - .3, BY + .05): put_(tube('leg', (DOOR + x, y, .68), (DOOR + x * 1.04, y, 0), .022, .012, 'brass', 12))
module('pianos', (DOOR, BY - .12, .803), 'door', .1); beam((DOOR, BY - 1.7, 3.4), (DOOR, BY, 1.1), 150, wide=36)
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
def lemon(x, y, seed, h=1.35):
    """a lemon tree in a terracotta pot"""
    q = random.Random(seed); put_(lathe('pot', [(0, .02), (.17, 0), (.25, .3), (.25, .36), (.28, .36), (.28, .42), (.24, .42), (.23, .36), (0, .36)], 'pot', 40), (x, y, 0)); put_(tube('trunk', (x, y, .34), (x + .02, y, h - .1), .026, .018, 'walnut round', 10)); v, f = [], []; top = Vector((x + .02, y, h + .16)); spot_ = lambda R: top + Vector((q.gauss(0, 1), q.gauss(0, 1), q.gauss(0, .9))).normalized() * R * q.uniform(.72, 1)
    for _ in range(560):
        p = spot_(.42); d = ((p - top).normalized() + Vector((q.uniform(-.8, .8), q.uniform(-.8, .8), q.uniform(-.9, .4)))).normalized(); sd = d.cross(Vector((q.random(), q.random(), 1))).normalized(); l, w = q.uniform(.08, .12), .026; n = len(v); up = d.cross(sd) * .012; v += [tuple(p), tuple(p + d * l * .5 + sd * w + up), tuple(p + d * l), tuple(p + d * l * .5 - sd * w + up)]; f += [(n, n + 1, n + 2), (n, n + 2, n + 3)]
    put_(mesh('leaves', v, f, 'leaf'))
    for _ in range(15): put_(lathe('lemon', [(0, -.047), (.012, -.04), (.03, -.02), (.034, 0), (.03, .02), (.012, .038), (0, .05)], 'lemon', 14), tuple(spot_(.43)))
material('walnut round', rgb('#5a3b2a'), .7); lemon(-3.5, .3, 4); lemon(3.5, .1, 5); fern(DOOR - 1.75, BY - .45, .5, 1); fern(DOOR + 1.75, BY - .45, .5, 2)
# light from opal globes on brass stems, hung like notes
for x, y, z, r in ((-2.35, 1.6, 2.75, .15), (-2.0, 2.15, 3.1, .1), (-2.5, 2.7, 2.9, .12), (1.95, 1.9, 3.05, .13), (2.3, 2.5, 2.8, .15), (1.9, 3.0, 3.25, .09), (-2.3, 5.0, 2.8, .13), (-1.95, 5.5, 3.1, .09)):
    put_(lathe('globe', [(r * math.sin(math.pi * i / 24), -r * math.cos(math.pi * i / 24)) for i in range(25)], 'opal', 48), (x, y, z)); put_(tube('stem', (x, y, z + r), (x, y, Z), .006, .006, 'brass', 10)); put_(lathe('cap', [(r * .3, r * .93), (r * .3, r * 1.1), (0, r * 1.15)], 'brass', 32), (x, y, z)); lamp('w', (x, y, z - r - .02), 42 * r, (1, .72, .46), r)
for x, y in ((-X, -.9), (X, -.9), (-X, Y), (X, Y)): put_(tube('corner', (x, y, .17), (x, y, Z - .36), .03, .03, 'plaster', 16))
# posters of the house, either side of the way in
PO = math.pi
for k, (x, pic, lines, tall) in enumerate(((-2.35, 'pianos', ('A PIANO', 'FOR EVERY ROOM'), .3), (1.75, 'orchestra', ('AN ORCHESTRA', 'AT HOME BY SEVEN'), .36))):
    put_(box('frame', (x - .4, -.9, 1.1), (x + .4, -.86, 2.22), 'brass')); hang(flat('sheet', [rect(-.365, -.525, .365, .525)], .002, 'label'), (x, -.8575, 1.66), PO); hang(picture('poster ' + pic, BODIES / pic / 'sketch.webp', .62, tall), (x, -.855, 1.8), PO)
    for t, c, z in ((lines[0], min(.06, .6 / words(lines[0], 1)[1]), 1.47), (lines[1], .03, 1.37), ('CASA LUMEN', .022, 1.22)):
        for me in writing(t, c, 'ink', .001): hang(me, (x, -.855, z), PO)
area((0, Y - .5, H + .3), (0, Y - .5, Z), (6.5, .3), 9, (1, .7, .44)); area((-X + .5, 3.4, H + .3), (-X + .5, 3.4, Z), (.3, 6.5), 9, (1, .7, .44))

# ---------- for the page (shops/shop.view.js) ----------
# where one can walk: rooms [x0, y0, x1, y1] that touch, and what stands in the way in them: circles [x, y, r], boxes [x0, y0, x1, y1]
WALK = {'rooms': [[-3.72, -.62, 3.62, Y - .28], [DOOR - .55, Y - .5, DOOR + .55, Y + .8], [BX0 + .15, Y + .5, BX1 - .15, BY - .1]], 'from': [-.35, -.2, 0], 'eyes': 1.56,
        'round': [[-.35, 3.2, .72], [C[0], C[1], 1.48], [C[0] - TW, Y - .24, .24], [C[0] + TW, Y - .24, .24], [3.5, .1, .36], [-3.5, .3, .36], [*PL, .72], [DOOR - 1.75, BY - .45, .34], [DOOR + 1.75, BY - .45, .34]], 'boxes': [[2.05, Y - 1.45, 4, Y], [2.52, 3.5, 4, 5.2], [2.52, 1.8, 4, 3.3], [3.5, -1, 4, Y], [DOOR - 1, BY - .5, DOOR + 1, BY]]}
def lit_by(kind, look, at):
    """the lamp a module is mostly seen by (place, colour), and how much light comes from all around it"""
    if look == 'left': return [at.x + .3, at.y, at.z + 1.0], [1.25, .86, .52], .6
    if look == 'right': return [at.x - 1.1, at.y, HANG], [11.0, 8.0, 5.2], .5
    if kind == 'orchestra': return [at.x, at.y - 1.6, HANG], [17.0, 12.2, 8.0], .5
    if at.y > Y + .5: return [at.x, at.y - .9, 2.9], [12.0, 8.6, 5.6], .5
    return [at.x, at.y - .6, 2.75], [2.4, 1.7, 1.1], .6
def away():
    """without the goods and what is only for the stills"""
    for *_, o in SPOTS: o.hide_render = True
EYES = ((-.2, 3.0, 1.6), (DOOR, Y + 1.1, 1.6))           # from where what shines back was seen, in each room
def light():
    HERE_ = Path(__file__).resolve().parent; bake.gpu(scene, int(opt('samples', 128))); away(); T4 = np.array(bake.TURN); SIZE = int(opt('map', 4096)); METAL = ('brass', 'gilt'); GLOWS = ('opal', 'letters'); SKIP = ('fly', 'hud', 'hud dim', 'neon')
    TILE = {'walnut': 'walnut', 'walnut across': 'walnut', 'walnut wide': 'walnut', 'floor': 'floor', 'marble': 'marble'}; POINT = ('leaf', 'lemon', 'tooth', 'walnut round', 'dial', 'marble round', 'ink', 'label', 'china', 'coffee', 'earth', 'pot'); flat_, big, small, metal, glow, ink = [], [], [], [], [], {}
    bpy.context.view_layer.update()
    for o in layers['room']:
        n = o.data.materials[0].name
        if n in SKIP: continue
        if n.startswith(('ink ', 'poster ')): ink.setdefault(n, []).append(o)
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
            gone = [f for f in bm.faces if (lambda c, n: (c.z > Z - .001 and n.z > .5) or (c.z < .001 and n.z < -.5) or (c.x < -X - .45 and n.x < -.5) or (c.x > X + .25 and n.x > .5) or (c.y > BY + .35 and n.y > .5) or c.y < -.95)(f.calc_center_median(), f.normal)]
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
    for what in ('walnut', 'floor', 'marble', None):
        for shiny in ((0,) if what else (0, 1)):
            k = np.zeros(len(raw), bool)
            for i, n in enumerate(names):
                if TILE.get(n) == what and (what or (n in ('cream', 'carton')) == bool(shiny)): k |= c['mat'] == i
            if not k.any(): continue
            at, n_, spot_, mat = raw[k], nor[k], c['spot'][k], c['mat'][k]; more = {'spot': np.round(np.clip(spot_, 0, 1) * 65535).astype(np.uint16)}
            if what == 'marble': pass      # the page lays it on from three sides
            elif what:      # where on the wood or floor: the grain runs up, along or across the room
                x, y, z = at[:, 0], -at[:, 2], at[:, 1]; ax = np.abs(n_[:, 0]) > np.abs(n_[:, 2]); up = np.abs(n_[:, 1]) > .7; run = np.array([{'walnut': 0, 'walnut across': 1, 'walnut wide': 2, 'floor': 3}.get(q, 0) for q in names])[mat]
                side_ = np.where(up, x, np.where(ax, y, x)); u, v = np.where(run == 0, side_, np.where(run == 1, np.where(up, x, z), np.where(run == 2, np.where(up, y, z), x))), np.where(run == 0, np.where(up, y, z), np.where(run == 1, y, np.where(run == 2, x, y)))
                more['tile'] = np.round((np.stack([u, v], 1) + 20) / 40 * 65535).astype(np.uint16)
            else: more['ink'] = four(np.round(bake.srgb(np.array([plain(m) for m in A.data.materials])[mat]) * 255).astype(np.uint8))
            parts.append(bake.part((what or 'plain') + ('-satin' if shiny else ''), at, n_, **more))
    v = by_corner(B_); c = bake.corners(B_.data, bake.TURN); inks = np.array([(1, 1, 1) if m.name == 'marble round' else plain(m) for m in B_.data.materials]); k = c['mat'] == [m.name for m in B_.data.materials].index('marble round'); ink_ = four(tone(v[c['vert']] * inks[c['mat']])); parts += [bake.part('small', c['at'][~k], c['n'][~k], ink=ink_[~k]), bake.part('marble-round', c['at'][k], c['n'][k], ink=ink_[k])]; say('small things')
    for n, o in I.items():
        v = by_corner(o); c = bake.corners(o.data, bake.TURN, (o.data.uv_layers[0].name,)); parts.append(bake.part('picture ' + n.split(' ')[1], c['at'], c['n'], ink=four(tone(v[c['vert']])), uv=np.round(np.clip(c[o.data.uv_layers[0].name], 0, 1) * 65535).astype(np.uint16)))
    def gather(objs): cs = [(bake.corners(o.data, bake.TURN @ o.matrix_world), o) for o in objs]; return np.concatenate([c['at'] for c, _ in cs]), np.concatenate([c['n'] for c, _ in cs]), cs
    at, n_, cs = gather(metal); parts.append(bake.part('metal', at, n_)); at, n_, cs = gather(glow)
    parts.append(bake.part('glow', at, n_, ink=four(np.concatenate([np.tile(np.round(bake.srgb(np.array((1, .74, .46) if o.data.materials[0].name == 'opal' else (1, .56, .24))) * 255).astype(np.uint8), (len(c['at']), 1)) for c, o in cs]))))
    spots = []
    for kind, look_, lean, o in SPOTS:
        at = o.matrix_world.translation; to, colour, all_round = lit_by(kind, look_, at); m = bake.TURN @ o.matrix_world
        spots.append({'type': kind, 'm': [round(m[i][j], 5) for j in range(4) for i in range(4)], 'lamp': [round(to[0], 3), round(to[2], 3), round(-to[1], 3)], 'color': colour, 'round': all_round, 'hung': look_ == 'door' and kind in SMALL})
    bake.write(HERE_ / 'room.bin', parts, light=top, loud=LOUD, spots=spots, walk=WALK, sun=SUN, windows={**WIN, 'x': X}, oculus=[*MID, TOP, Z], rooms=[[-X, -.9, 0, X, Y, Z], [BX0, Y + .24, 0, BX1, BY, 4.4]], eyes=[list(q) for q in EYES]); say('done')
def rest():
    HERE_ = Path(__file__).resolve().parent; away()
    # what shines back: all round, from where one mostly stands
    p = bpy.data.objects.new('round', bpy.data.cameras.new('round')); scene.collection.objects.link(p); p.data.type = 'PANO'; p.data.panorama_type = 'EQUIRECTANGULAR'; p.rotation_euler = (math.pi / 2, 0, 0); scene.camera = p; bake.gpu(scene, int(opt('samples', 96))); scene.cycles.use_denoising = True; scene.render.film_transparent = False
    scene.render.resolution_x, scene.render.resolution_y = 2048, 1024
    for i, at in enumerate(EYES): p.location = at; a = bake.shot(scene, TMP / 'r.exr')[..., :3]; bake.picture(HERE_ / f"round{i or ''}.webp", bake.srgb(a / 4), 88)
    say('all round')
    # the woods and the floor without light, 2 × 2 m of each
    side = bpy.data.scenes.new('side'); c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); c.data.type = 'ORTHO'; c.data.ortho_scale = 2; side.collection.objects.link(c); side.camera = c; side.render.resolution_x = side.render.resolution_y = 2048; side.view_settings.view_transform = 'Raw'; bake.gpu(side, 16); side.cycles.use_denoising = False
    pl = bpy.data.meshes.new('pl'); pl.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new('pl', pl); side.collection.objects.link(o)
    for name, turn in (('walnut', math.pi / 2), ('floor', 0), ('marble', 0)):
        pl.materials.clear(); bake.shows_colour(M[name]); pl.materials.append(M[name]); o.rotation_euler = c.rotation_euler = (turn, 0, 0); c.location = (0, -2, 0) if turn else (0, 0, 2)
        with bpy.context.temp_override(scene=side, view_layer=side.view_layers[0]): a = bake.shot(side, TMP / 't.exr')[..., :3]
        bake.picture(HERE_ / f'{name}.webp', bake.srgb(a), 86)
# ---------- stills ----------
air('d', (.35, .22, .4), .6); area((0, 3.6, H), (0, 3.6, 0), (6, 6), 5, (1, .7, .5))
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
def window(): look((-1.6, 1.2, 1.5), (3.6, 4.4, 1.75), 20, 11)
def up(): look((-.9, .6, 1.5), (-.2, 4.2, 4.3), 18, 11)
def beyond(): look((-2.0, 5.2, 1.5), (-2.45, 9.5, 1.55), 22, 11)
def back(): look((.6, 5.0, 1.5), (-.5, -.9, 1.7), 20, 11)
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
