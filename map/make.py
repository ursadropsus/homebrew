"""THE MAP one travels by (docs/career.md, in the making): the whole world as one small landscape, modelled once and seen from one camera,
then drawn. The land, the coast, the sockets and the cable are in here, all other places in country.py, the pen in pen.py. Looks:
  ink     a pen on paper: lines where shapes end, hatching that lies on what it shades, and the sea as old charts have it, in lines along the shore
  lit     the same drawing, and the place one is at (--at) in its own light, which runs into the paper
  page    what the page needs, in map/page: the drawing without the cable, each place of --at lit as a piece of its own, and map.json. With --at cabin,pines the cabin stands there
  model   the same landscape as a painted model, the quickest way to see what stands where

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P map\\make.py -- [options]
      --scale 1    0.4 = a quick look      --samples 200    --looks ink,lit,model      --at coast      --out renders/map

Space: one unit is about the size of a house. x to the right, y away, z up; the sea lies at 0. A place = a function; everything in it is put()
with a material and a KIND, which says how the pen treats it. Numbers in `own` are shared by what is to be drawn as one thing.
"""
import bpy, math, sys, tempfile
import numpy as np
from mathutils import Vector, Matrix
from pathlib import Path

HERE = Path(__file__).resolve().parent; ROOT = HERE.parent
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda k, d: ARGS[ARGS.index('--' + k) + 1] if '--' + k in ARGS else d
SCALE, SAMPLES, LOOKS, OUT = float(opt('scale', 1)), int(opt('samples', 200)), opt('looks', 'ink,lit,model').split(','), ROOT / opt('out', 'renders/map')
W, H = int(2400 * SCALE), int(1500 * SCALE); OUT.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); scene = bpy.context.scene; rnd = np.random.default_rng(5)
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(v, float) - a) / (b - a), 0, 1))
T, RZ, RX, RY = Matrix.Translation, (lambda a: Matrix.Rotation(a, 4, 'Z')), (lambda a: Matrix.Rotation(a, 4, 'X')), (lambda a: Matrix.Rotation(a, 4, 'Y'))
SZ = lambda *s: Matrix.Diagonal((*(s if len(s) == 3 else s * 3), 1))

# ---------- materials ----------
GROUND, SEA, WALL, LEAF, DARK, THING, CORD, NAME, CLOUD = range(1, 10)      # kinds
M, GLOWS = {}, []
def lin(h): c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return [float(v) for v in np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)] + [1]
def mat(name, hex_, rough=.7, metal=0, glow=0, day=0, grain=.12):
    """glow = how much it shines at night, day = by day"""
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if grain and not glow:
        n, r, g = N.new('ShaderNodeTexNoise'), N.new('ShaderNodeMapRange'), N.new('ShaderNodeNewGeometry'); n.inputs['Scale'].default_value = 5; n.inputs['Detail'].default_value = 6; L.new(g.outputs['Position'], n.inputs['Vector']); r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = 1 - grain * 2, 1 + grain * 2; L.new(n.outputs[0], r.inputs[0])
        h = N.new('ShaderNodeHueSaturation'); h.inputs['Color'].default_value = lin(hex_); L.new(r.outputs[0], h.inputs['Value']); L.new(h.outputs[0], b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = lin(hex_)
    if glow: b.inputs['Emission Color'].default_value = lin(hex_); GLOWS.append((b, glow, day))
    M[name] = m
for a in (('white', '#ece6d8'), ('cream', '#dfd2b4'), ('teal', '#2f7f80'), ('mint', '#9fd0b8'), ('red', '#c23a2a'), ('coral', '#d8705c'), ('terracotta', '#b5543e'), ('pink', '#e5a3a8'), ('lilac', '#a992c4'), ('concrete', '#8b9491', .9), ('wood', '#8a6340'), ('dark', '#2a2a30', .5), ('window', '#1e2c38', .15),
          ('pine', '#24402c', .85), ('palm', '#3c6a3a', .6), ('bush', '#54703a', .9), ('bark', '#6a5240', .9), ('tin', '#a9b0ac', .45, .5), ('brass', '#d7a548', .25, 1), ('steel', '#c8cbd0', .2, 1), ('yellow', '#f0b93a', .5), ('blue', '#3c6fb0', .5), ('black', '#111114', .35), ('foam', '#eef4f2', .9), ('glass', '#a8d4d8', .1), ('paved', '#cdbfa8', .9), ('roo', '#a8744c', .9), ('cord', '#e0502e', .45), ('rock', '#8e7556', .95)): mat(*a)
for a in (('pool', '#2fd6d6', .05, 0, 2.2, .25), ('neon pink', '#ff3d96', .3, 0, 9, .5), ('neon cyan', '#38e8f0', .3, 0, 3.2, .4), ('dome', '#ffc978', .4, 0, 2.6, .2), ('warm', '#ffb45a', .5, 0, 6, .15), ('lamp', '#ffd596', .5, 0, 30, .4), ('violet', '#8a4dff', .3, 0, 7, .4), ('p1', '#ff8a1e', .6, 0, 2.5, .15), ('p2', '#ff3a7c', .6, 0, 2.5, .15), ('p3', '#3fe08a', .6, 0, 2.5, .15)): mat(*a)

# ---------- shapes ----------
N_ID, BLOBS = [0], []
def put(v, f, mt, kind=THING, at=None, soft=False, own=None, attrs=None):
    """own = a number shared by what is to be drawn as one thing"""
    if isinstance(v, bpy.types.Mesh): me = v
    else: me = bpy.data.meshes.new('m'); me.from_pydata([tuple(p) for p in v], [], [tuple(q) for q in f]); me.materials.append(M[mt])
    if soft: me.shade_smooth()
    o = bpy.data.objects.new('o', me); scene.collection.objects.link(o)
    if me is v and me.users > 1 or me in BLOBS: o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = M[mt]          # a shape shared by many, each in its own colour
    if at is not None: o.matrix_world = FRAME @ (at if isinstance(at, Matrix) else T(at))
    else: o.matrix_world = FRAME
    N_ID[0] += 1; i = N_ID[0] if own is None else 50000 + own; o.color = ((i * .61803) % 1, (i * .75488) % 1, kind / 16, 1); return o
FRAME = Matrix()
def inside(m, fn):
    global FRAME; was = FRAME; FRAME = FRAME @ m
    try: fn()
    finally: FRAME = was
def B(a, b, mt, kind=WALL, at=None, own=None):
    (x0, y0, z0), (x1, y1, z1) = a, b; v = [(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
    return put(v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mt, kind, at, own=own)
def lathe(prof, mt, kind=THING, at=None, n=28, soft=True, own=None, arc=math.tau):
    full = arc > 6.28; k = n if full else n + 1; v = [(r * math.cos(arc * i / n), r * math.sin(arc * i / n), z) for r, z in prof for i in range(k)]
    f = [(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i) for j in range(len(prof) - 1) for i in range(n)]; o = put(v, f, mt, kind, at, own=own)
    if soft: o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=.7)
    return o
cyl = lambda r, z0, z1, mt, kind=THING, at=None, n=24, own=None: lathe([(0, z0), (r, z0), (r, z1), (0, z1)], mt, kind, at, n, own=own)
def tube(pts, r, mt, kind=THING, n=8, own=None):
    pts = [Vector(p) for p in pts]; v, f = [], []; up = Vector((0, 0, 1))
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); s = d.cross(up if abs(d.z) < .95 else Vector((1, 0, 0))).normalized(); t = s.cross(d); q = r(i / (len(pts) - 1)) if callable(r) else r
        v += [p + (s * math.cos(a) + t * math.sin(a)) * q for a in np.linspace(0, math.tau, n, endpoint=False)]
    for i in range(len(pts) - 1): f += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    f += [tuple(range(n))[::-1], tuple(range(len(v) - n, len(v)))]; return put(v, f, mt, kind, soft=True, own=own)
def slab(outline, z0, z1, mt, kind=WALL, at=None, own=None):
    n = len(outline); v = [(*p, z0) for p in outline] + [(*p, z1) for p in outline]
    return put(v, [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], mt, kind, at, own=own)
def rounded(x0, y0, x1, y1, rs, n=9):
    """a rectangle with a radius per corner: front left, front right, back right, back left"""
    out = []
    for (cx, cy, a), r in zip(((x0, y0, math.pi), (x1, y0, 1.5 * math.pi), (x1, y1, 0), (x0, y1, .5 * math.pi)), rs):
        sx, sy = (1 if cx == x0 else -1), (1 if cy == y0 else -1)
        out += [(cx + sx * r + r * math.cos(a + math.pi / 2 * i / n), cy + sy * r + r * math.sin(a + math.pi / 2 * i / n)) for i in range(n + 1)] if r else [(cx, cy)]
    return out
def grown(o, d): c = np.array(o); m = c.mean(0); n = c - m; l = np.abs(n).max(0); return [tuple(p) for p in m + n * (1 + d / l)]
def arches(n, w, h, r, deep, mt, at, own):
    """a wall of arches along x"""
    for i in range(n):
        c, sp = (i + .5) * w, h - r - .12; out = [(i * w, 0), (c - r, 0)] + [(c - r * math.cos(a), sp + r * math.sin(a)) for a in np.linspace(0, math.pi, 13)] + [(c + r, 0), ((i + 1) * w, 0), ((i + 1) * w, h), (i * w, h)]
        k = len(out); v = [(x, y, z) for y in (0, deep) for x, z in out]; put(v, [tuple(range(k)), tuple(range(k, 2 * k))[::-1]] + [(j, j + k, (j + 1) % k + k, (j + 1) % k) for j in range(k)], mt, WALL, at, own=own)
FONT = bpy.data.fonts.load(str(ROOT / 'instruments/studio/fonts/ZF2334-Regular.otf'))
def words(s, size, mt, at, deep=.02, kind=DARK):
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.font = FONT; c.size = size; c.extrude = deep; c.align_x = 'CENTER'; c.align_y = 'CENTER'; o = bpy.data.objects.new('t', c); scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); me.materials.clear(); me.materials.append(M[mt]); return put(me, None, mt, kind, at)

# ---------- where everything is ----------
WHERE = {'coast': (7, 1), 'beach': (-7, 1), 'museum': (6.4, -8.2), 'paris': (-11.2, -8.7), 'balcony': (13.2, 9.3), 'foundry': (1.0, 14.6), 'campfire': (-11.0, 10.6), 'pines': (-13.4, 21.2), 'cabin': (-19.2, 22.4), 'horn': (-22.5, 9.2), 'stones': (25.2, 9.6), 'steppe': (20.5, 20.4), 'orbit': (13.5, 32)}; HIGH = .9
PADS = ((-19.2, 22.4, 1.3, 2.9), (-22.5, 9.2, 1.4, .9), (25.2, 9.6, 1.7, .9), (13.2, 11.2, 5.6, .5), (1.0, 15.8, 3.9, 1.9), (-11.0, 11.0, 4.0, 1.0), (-13.4, 21.0, 2.6, 3.7), (20.5, 20.8, 3.6, .9), (14.5, 18.8, 3.6, .8))      # level ground: x, y, how far, how high
CLEAR = ((-17.2, -9.8, 5.2, 7.5), (2.4, 9.3, 9.0, 11.6), (10.3, 20.5, 2.8, 7.4), (-24.5, -16.2, 15.6, 19.4), (-5.5, 4.5, 19.6, 24), (-26, -19.5, 7, 12))      # room for names
ATS = opt('at', 'coast').split(','); AT = ATS[0]
LAMPS = []
def night(place, at, power, colour):
    """a lamp that is on only while one is at that place"""
    if place in ATS: d = bpy.data.lights.new('l', 'POINT'); d.energy = power; d.color = colour; d.shadow_soft_size = .15; o = bpy.data.objects.new('l', d); scene.collection.objects.link(o); o.location = FRAME @ Vector(at); o.hide_render = True; LAMPS.append((place, o))

# ---------- the land ----------
q_ = np.random.default_rng(7); BUMPS = [(q_.uniform(.25, 1.9), q_.uniform(0, 6.28), q_.uniform(0, 6.28)) for _ in range(26)]
bumps = lambda x, y, k=1.0: sum(np.sin((x * np.cos(a) + y * np.sin(a)) * f * k + p) / (1 + f * 1.5) for f, a, p in BUMPS) / 5
def shore(x):
    """where land begins: a bay with a beach, a point of rock, then a straight quay"""
    x = np.asarray(x, float); bay = -3.0 + 2.6 * np.exp(-((x + 7.0) / 3.6) ** 2); quay = -1.9 + .05 * np.maximum(0, x - 13.5) ** 2
    bay = bay + .05 * np.maximum(0, -x - 13) ** 2; return bay + (quay - bay) * smooth(.9, 1.5, x) - 2.0 * np.exp(-((x + 1.1) / 1.35) ** 4) * (1 + .1 * np.sin(x * 9))
def land(x, y):
    x, y = np.asarray(x, float), np.asarray(y, float); t = y - shore(x); point = np.exp(-((x + 1.1) / 1.7) ** 4) * smooth(6, 2, y + 2); quay = smooth(.95, 1.2, x) * smooth(19, 16, x)
    beach = -.5 + .5 * smooth(-1.2, 0, t) + .16 * smooth(0, 1.6, t) + .26 * smooth(1.5, 2.3, t); cliff = -.5 + 1.75 * smooth(-.15, .35, t + .12 * bumps(x, y, 3)) + .35 * smooth(.3, 2.5, t); flat = np.where(t > 0, .42, -.5)
    z = beach * (1 - quay) + flat * quay; z = z * (1 - point) + np.maximum(z, cliff) * point
    bump = lambda cx, cy, rx, ry, h: h * np.exp(-((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2)
    hills = smooth(4.5, 8, y) * (.25 + .5 * (1 + bumps(x, y, .5))) + bump(-15, 26, 7, 5.5, 6.2) * (1 + .3 * bumps(x, y, 1.1)) + bump(-5, 28, 5, 4, 5.0) * (1 + .4 * bumps(y, x, 1.2)) + bump(3, 27, 5, 4, 3.6) * (1 + .3 * bumps(x, y, 1.3)) + bump(1, 15.5, 5.5, 4.5, 1.8) + .9 * smooth(3.5, 7, y) * smooth(4.2, 1.4, np.abs(x - .2)) * smooth(9, 7, y)
    rough = .035 * bumps(x, y, 2.6) * (1 - quay * smooth(5, 3, y)) * smooth(.2, 1, t); z = z + np.maximum(hills, 0) + rough; cx, cy = WHERE['paris']; r = (np.abs((x - cx) / 5.3) ** 3 + np.abs((y - cy - .8) / 2.75) ** 3) ** (1 / 3) + .03 * bumps(x, y, 2); z = np.where(y < -5, np.where(r < 1, .36, -.5), z)
    for a, b, r, h in PADS: z = z + (h - z) * smooth(r * 1.7, r * .95, np.hypot(x - a, (y - b) * 1.1)) if h else z
    return z
Z = lambda x, y: float(land(x, y))
def ground():
    xs, ys = np.linspace(-34, 38, 900), np.concatenate([np.linspace(-14, 5, 420), np.linspace(5, 40, 330)[1:]]); x, y = np.meshgrid(xs, ys); z = land(x, y); n, m = len(xs), len(ys); i = np.arange(n * (m - 1)).reshape(m - 1, n)[:, :-1].ravel()
    o = put(np.stack([x, y, z], -1).reshape(-1, 3), (lambda f: f[(y + 1.1 * bumps(x, y, .9) < 24.5 + 5 * smooth(6, -2, x)).ravel()[f[:, 0]]])(np.stack([i, i + 1, i + n + 1, i + n], -1)), 'paved', GROUND, soft=True); t = y - shore(x); quay = smooth(.95, 1.2, x) * smooth(5.2, 4.6, y)
    # beyond the last hills there is only paper
    gy, gx = np.gradient(z, ys, xs); steep = smooth(.7, 1.3, np.hypot(gx, gy)) * (1 - quay); grass = smooth(1.5, 2.1, t + .5 * bumps(x, y, 2)) * (1 - quay)
    col = lambda h: np.array(lin(h)[:3])[None, None]; c = col('#dcc08c') * (1 - grass[..., None]) + col('#7d9150') * grass[..., None]; c = c * (1 - quay[..., None]) + col('#cfbfa6') * quay[..., None]; town = np.maximum(smooth(6.3, 5.4, np.hypot(x - 13.2, (y - 11.2) * 1.1)), smooth(-5, -5.5, y)); c = c * (1 - town[..., None]) + col('#b9b2aa') * town[..., None]; dry_ = smooth(13, 17, x + 2 * bumps(x, y, .8)) * smooth(13, 17, y); c = c * (1 - dry_[..., None]) + col('#bd9f56') * dry_[..., None]; snow = smooth(2.6, 3.6, z + .5 * bumps(x, y, 1.5)) * smooth(7, 3, x); steep = steep * (1 - town) * (1 - .6 * snow); c = c * (1 - snow[..., None]) + col('#e6eef4') * snow[..., None]; c = c * (1 - steep[..., None]) + col('#8a6f50') * steep[..., None]; c = c * (1 + .22 * bumps(x, y, 1.4))[..., None] * (.55 + .45 * smooth(-.02, .1, z))[..., None]
    a = np.ones((n * m, 4), np.float32); a[:, :3] = np.clip(c, 0, 1).reshape(-1, 3); o.data.color_attributes.new('c', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', a.ravel())
    g = bpy.data.materials.new('ground'); g.use_nodes = True; b = g.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .95; k = g.node_tree.nodes.new('ShaderNodeAttribute'); k.attribute_name = 'c'; g.node_tree.links.new(k.outputs[0], b.inputs[0]); o.data.materials.clear(); o.data.materials.append(g)
ground()
def sea():
    xs, ys = np.linspace(-40, 42, 800), np.linspace(-22, 24, 560); x, y = np.meshgrid(xs, ys); d = shore(x) - y; z = .012 * bumps(x, y, 4) + .008 * bumps(y, x, 9); bay = np.exp(-((x + 7) / 4.6) ** 2); foam = np.zeros(x.shape)
    for c, a in ((.45, .05), (1.15, .1), (2.0, .12)): t = d - c - .1 * np.sin(x * 2.1 + c * 5); z += a * bay * np.where(t > 0, np.exp(-(t / .28) ** 2), np.exp(-(t / .1) ** 2)); foam = np.maximum(foam, bay * smooth(.16, 0, np.abs(t + .06)) * smooth(-.5, .3, np.sin(x * 1.3 + c * 9)))
    foam = np.maximum(foam, smooth(.09, 0, np.abs(z - land(x, y))) * .8); n, m = len(xs), len(ys); i = np.arange(n * (m - 1)).reshape(m - 1, n)[:, :-1].ravel(); o = put(np.stack([x, y, z], -1).reshape(-1, 3), np.stack([i, i + 1, i + n + 1, i + n], -1), 'pool', SEA, soft=True)
    deep = smooth(0, 4.5, d)[..., None]; c = (np.array(lin('#3fb0a4')[:3]) * (1 - deep) + np.array(lin('#0f4a63')[:3]) * deep); c = c * (1 - foam[..., None]) + .85 * foam[..., None]; a = np.ones((n * m, 4), np.float32); a[:, :3] = c.reshape(-1, 3); o.data.color_attributes.new('c', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', a.ravel())
    g = bpy.data.materials.new('sea'); g.use_nodes = True; b = g.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .13; k = g.node_tree.nodes.new('ShaderNodeAttribute'); k.attribute_name = 'c'; g.node_tree.links.new(k.outputs[0], b.inputs[0]); o.data.materials.clear(); o.data.materials.append(g)
sea()

# ---------- what grows ----------
def spray(r, n, rise, seed, drop=.0):
    """one ring of branches: a star whose tips turn up"""
    q = np.random.default_rng(seed); v, f = [(0, 0, .0), (0, 0, -.05)], []
    for i in range(n):
        a = math.tau * (i + q.uniform(-.2, .2)) / n; l = r * q.uniform(.85, 1.12); w = .55 * r * math.pi / n; d, s = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0)); k = len(v)
        v += [d * l * .55 + s * w + Vector((0, 0, -drop * .4)), d * l + Vector((0, 0, rise - drop)), d * l * .55 - s * w + Vector((0, 0, -drop * .4)), d * l * .55 + Vector((0, 0, -.07 * r - drop * .4))]; f += [(0, k + 2, k + 1, k), (1, k, k + 3), (k, k + 1, k + 3), (k + 1, k + 2, k + 3), (1, k + 3, k + 2)]
    return v, f
def pine(x, y, tall, seed):
    """a Norfolk pine: level rings of branches round one straight trunk"""
    q = np.random.default_rng(seed); z = Z(x, y); own = 1000 + seed; n = 12; tube([(x, y, z - .1), (x, y, z + tall)], lambda t: .045 * (1 - t) + .008, 'bark', LEAF, 6)
    for i in range(n):
        k = i / n; v, f = spray(tall * .215 * (1 - k) ** .85 + .04, 11, tall * .035, seed * 20 + i); put(v, f, 'pine', LEAF, T((x, y, z + tall * (.2 + .8 * k))) @ RZ(q.uniform(0, 6)))
def palm(x, y, tall, seed, z=None):
    q = np.random.default_rng(seed); z = Z(x, y) if z is None else z; a = q.uniform(0, 6.28); l = tall * .13; at = lambda t: Vector((x + math.cos(a) * l * t * t, y + math.sin(a) * l * t * t, z + tall * t)); tube([at(t) for t in np.linspace(0, 1, 9)], lambda t: (.045 - .018 * t) * tall / 1.6, 'bark', THING, 7); c = at(1)
    for i in range(11):
        b = math.tau * i / 11 + q.uniform(-.2, .2); d, s = Vector((math.cos(b), math.sin(b), 0)), Vector((-math.sin(b), math.cos(b), 0)); r = tall * .42 * q.uniform(.85, 1.1); up = q.uniform(.25, .6); v, f = [], []
        for j, t in enumerate(np.linspace(0, 1, 7)): p = c + d * r * t + Vector((0, 0, r * (up * t - 1.15 * t * t))); w = r * .17 * math.sin(math.pi * min(1, .12 + t * .88)) ** .7 * (1 if j % 2 else .72); v += [p + s * w - Vector((0, 0, w * .6)), p, p - s * w - Vector((0, 0, w * .6))]
        for j in range(6): f += [(j * 3, j * 3 + 1, j * 3 + 4, j * 3 + 3), (j * 3 + 1, j * 3 + 2, j * 3 + 5, j * 3 + 4)]
        put(v, f, 'palm', LEAF)
def blob(seed):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3); o = bpy.context.active_object; me = o.data.copy(); bpy.data.objects.remove(o); q = np.random.default_rng(seed); c = [Vector(q.normal(0, 1, 3)).normalized() for _ in range(16)]
    for v in me.vertices: n = v.co.normalized(); v.co = n * (.72 + .3 * max(max(0, n.dot(k)) ** 7 for k in c)); v.co.z = v.co.z * .85 + .5
    me.materials.append(M['bush']); me.shade_smooth(); return me
BLOBS = [blob(i) for i in range(5)]
def bush(x, y, r, i): put(BLOBS[i % 5], None, 'bush', LEAF, T((x, y, Z(x, y) - .1 * r)) @ RZ(i * 2.1) @ SZ(r, r, r * (1 + .25 * (i % 3))))
def way(pts, w, mt='paved'):
    """a road laid on the land"""
    pts = [Vector((*p, 0)) for p in pts]; v = []
    for i, p in enumerate(pts): d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); s = Vector((-d.y, d.x, 0)) * w; v += [(*(p + s * k).xy, Z(*(p + s * k).xy) + .035) for k in (1, 0, -1)]
    put(v, [(i * 3 + k, i * 3 + k + 3, i * 3 + k + 4, i * 3 + k + 1) for i in range(len(pts) - 1) for k in (0, 1)], mt, THING)
def spline(ps, n=14):
    ps = [Vector(p) for p in ps]; out = []
    for i in range(len(ps) - 1):
        a, b, c, d = ps[max(i - 1, 0)], ps[i], ps[i + 1], ps[min(i + 2, len(ps) - 1)]; out += [.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for t in np.linspace(0, 1, n, endpoint=False)]
    return out + [ps[-1]]
# ---------- the sockets, and the one cable ----------
def socket(x, y, r, z=None, cap=False):
    z = Z(x, y) if z is None else z; at = T((x, y, z)); cyl(r * 1.55, -.3, r * .16, 'white', WALL, at, 40); lathe([(r * 1.18 if i % 2 else r * 1.18, 0) for i in range(1)] + [(r * 1.18, r * .5), (r * .8, r * .55)], 'steel', THING, at @ T((0, 0, r * .1)), 6, False); lathe([(r * .86, r * .5), (r * .86, r * 1.0), (r * .76, r * 1.08), (r * .5, r * 1.08), (r * .5, r * .5)], 'brass', THING, at, 36)
    if cap: lathe([(0, r * 1.2), (r * .84, r * 1.16), (r * .95, r * 1.0), (r * .95, r * .8)], 'black', DARK, at, 36)
    else: cyl(r * .5, r * .5, r * .9, 'black', DARK, at, 30)
R_ = .42; SOCKETS = {'coast': (3.15, -.95, .42), 'beach': (-6.0, .55, .36), 'museum': (3.9, -8.6, .3), 'paris': (-10.95, -9.55, .36), 'balcony': (13.15, 6.25, .38), 'foundry': (-.5, 12.9, .42), 'campfire': (-10.45, 8.85, .4), 'pines': (-11.7125, 19.575, .45), 'steppe': (20.905, 17.835, .513), 'orbit': (11.85, 30.05, .54, -.9), 'cabin': (-18.075, 21.025, .375)}
CORDS = {'coast': ((1.0, -7), (.2, -14)), 'foundry': ((.9, 3), (.2, -14)), 'campfire': ((-17, 5.5), (-29, 3)), 'balcony': ((20, 3), (30, -2)), 'steppe': ((26, 14), (36, 10)), 'beach': ((-4, -7), (-3, -14)), 'pines': ((-20, 15), (-32, 13))}      # by which way the cable leaves the paper
def cable():
    """from the socket up, over, and down to the edge of the paper"""
    x, y, r = SOCKETS[AT][:3]; z = Z(x, y); k = r / .42; at = T((x, y, z)) @ SZ(k); lathe([(.19, .3), (.19, .62), (.3, .64), (.34, .7), (.34, 1.3), (.3, 1.36), (.17, 1.4), (.13, 1.85), (.09, 1.88)], 'black', THING, at, 32); [lathe([(.345, h), (.365, h + .03), (.345, h + .06)], 'brass', THING, at, 32) for h in (.84, 1.1)]
    (ax, ay), (bx, by) = CORDS[AT]; d = Vector((ax - x, ay - y, 0)); l = d.length; d /= l; o = Vector((x, y, z)); up = lambda u, h: o + d * u + Vector((0, 0, h)); over = lambda a, b: (Z(a, b) + 1.9 if Z(a, b) > 0 else .1); g, e = over(ax, ay), over(bx, by)          # high over land, or the woods would swallow it
    return tube(spline([up(0, 1.8 * k), up(.06, 2.35 * k), up(.9, 2.9 * k), up(l * .35, 2.5 * k), up(l * .7, max(1.1, g - z + .6)), Vector((ax, ay, g)), Vector(((ax + bx) / 2 + .5, (ay + by) / 2 + .4, over((ax + bx) / 2, (ay + by) / 2))), Vector((bx, by, e))], 18), .12, 'cord', CORD, 14)
socket(3.15, -.95, R_); CABLE = bpy.data.objects.new('none', None) if 'page' in LOOKS else cable()          # on the page it is alive

# ---------- BEACH ----------
def beach():
    for i, (x, y, t) in enumerate(((-9.6, 2.4, 2.5), (-9.0, 3.5, 2.9), (-8.2, 4.7, 2.6), (-6.5, 4.4, 3.0), (-5.0, 4.6, 2.5), (-3.6, 3.2, 2.7), (-3.2, 1.9, 2.3), (-10.6, 1.2, 2.3), (-11.4, 2.6, 2.8), (-12.6, 1.4, 2.5), (-10.4, 4.2, 2.7))): pine(x, y, t, i)
    way([(-6.0, -1.3 + k * .1) for k in range(27)], .14)
    def club():
        B((-1.3, 0, -.3), (1.3, 1.25, .72), 'cream', own=1); B((-1.3, -.012, -.02), (1.3, 0, .16), 'teal', own=2); B((-1.3, -.02, .58), (1.3, .0, .74), 'teal')
        for x in (-1.05, -.2, .65): B((x, -.02, .0), (x + .55, .02, .55), 'dark', DARK); B((x - .01, -.05, .34), (x + .56, -.01, .56), 'tin'); 
        n = 27; put([(-1.45 + 2.9 * i / n, y, (.80 if y < 0 else 1.06) + (.022 if i % 2 else 0)) for y in (-.18, 1.4) for i in range(n + 1)], [(i, i + 1, i + n + 2, i + n + 1) for i in range(n)], 'tin', WALL)
        B((.25, .35, .7), (1.15, 1.05, 1.42), 'white'); B((.22, .32, 1.0), (1.18, 1.08, 1.3), 'window', DARK); B((.15, .25, 1.42), (1.25, 1.15, 1.49), 'teal'); tube([(.7, .7, 1.45), (.7, .7, 2.35)], .018, 'white'); B((.7, .69, 2.05), (1.15, .71, 2.19), 'red', THING); B((.7, .69, 2.19), (1.15, .71, 2.33), 'yellow', THING)
        B((-1.7, -.75, -.3), (1.5, 0, .02), 'paved')
    inside(T((-8.0, 1.25, Z(-8, 1.6))) @ RZ(.12) @ SZ(.92), club)
    def boat():
        v, n = [], 15
        for i in range(n): t = -1 + 2 * i / (n - 1); w = .17 * (1 - abs(t) ** 2.4) + .004; h = .17 + .1 * t * t; v += [(t * .62, -w, h), (t * .6, -w * .6, .06 + .05 * t * t), (t * .58, 0, .03 + .05 * t * t), (t * .6, w * .6, .06 + .05 * t * t), (t * .62, w, h)]
        put(v, [(i * 5 + k, i * 5 + k + 5, i * 5 + k + 6, i * 5 + k + 1) for i in range(n - 1) for k in range(4)], 'white'); [B((x, -.14, .16), (x + .07, .14, .18), 'wood', THING) for x in (-.3, 0, .28)]; tube([(-.62, -.005, .275)] + [(t * .62, -.17 * (1 - abs(t) ** 2.4) - .01, .175 + .1 * t * t) for t in np.linspace(-.95, .95, 12)], .014, 'red')
    inside(T((-8.6, -.1, Z(-8.6, -.1) - .02)) @ RZ(.9) @ RX(.16), boat)
    def milk():
        B((-.75, 0, -.3), (.75, 1.0, .66), 'mint', own=3); [B((-.751, -.004, z), (.751, 1.0, z + .012), 'white', own=3) for z in (.2, .34, .48)]; B((-.6, -.02, .16), (.1, 0, .5), 'warm', DARK); B((.25, -.02, 0), (.58, 0, .52), 'dark', DARK); n = 10
        for i in range(n): x0, x1 = -.85 + 1.7 * i / n, -.85 + 1.7 * (i + 1) / n; put([(x0, 0, .7), (x1, 0, .7), (x1, -.48, .52), (x0, -.48, .52), (x1, -.48, .44), (x0, -.48, .44)], [(0, 3, 2, 1), (3, 5, 4, 2)], 'white' if i % 2 else 'red', THING)
        put([(-.85, -.05, .72), (.85, -.05, .72), (.85, 1.1, .72), (-.85, 1.1, .72), (-.85, .5, 1.05), (.85, .5, 1.05)], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], 'tin', WALL); words('MILK BAR', .26, 'red', T((0, -.06, .86)) @ RX(math.pi / 2), .02)
        lathe([(0, 1.0), (.1, 1.28), (.12, 1.3)], 'yellow', THING, (.55, .1, 0), 18); put(BLOBS[0], None, 'white', THING, T((.55, .1, 1.29)) @ SZ(.15, .15, .17))
    inside(T((-4.45, 1.35, Z(-4.45, 1.5))) @ RZ(-.28), milk)
    def ute():
        B((-.42, -.17, .1), (.42, .17, .22), 'blue', THING); put([(-.02, -.16, .22), (.3, -.16, .22), (.3, .16, .22), (-.02, .16, .22), (.02, -.14, .38), (.2, -.14, .38), (.2, .14, .38), (.02, .14, .38)], [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'blue', THING)
        for x in (-.26, .27): cyl(.085, -.185, .185, 'black', DARK, T((x, 0, .09)) @ RX(math.pi / 2), 18)
        for i, (x, w, h) in enumerate(((-.4, .2, .5), (-.19, .17, .36))):
            B((x, -.16, .22), (x + w, .16, .22 + h), ('red', 'yellow')[i], WALL); [cyl(w * .36, 0, .02, 'black', DARK, T((x + w / 2, -.16, .22 + h * k)) @ RX(math.pi / 2), 18) for k in (.28, .72)]
    inside(T((-3.0, .75, Z(-3.0, .75) + .01)) @ RZ(-.35) @ SZ(1.15), ute)
    def shade(x, y, a, b): n = 8; z = Z(x, y); tube([(x, y, z), (x + .05, y, z + .62)], .012, 'wood'); [put([(0, 0, .12), (.34 * math.cos(i * math.tau / n), .34 * math.sin(i * math.tau / n), 0), (.34 * math.cos((i + 1) * math.tau / n), .34 * math.sin((i + 1) * math.tau / n), 0)], [(0, 1, 2)], (a, b)[i % 2], THING, T((x + .05, y, z + .54)) @ RY(.14)) for i in range(n)]; B((x - .28, y - .22, z), (x - .1, y + .2, z + .03), b, THING)
    for a in ((-6.9, -.35, 'red', 'white'), (-5.0, -.6, 'yellow', 'white'), (-4.0, -1.1, 'teal', 'white'), (-9.8, -.75, 'coral', 'white')): shade(*a)
    def roo():
        put(BLOBS[1], None, 'roo', THING, T((0, 0, .1)) @ RY(-.5) @ SZ(.09, .07, .15)); put(BLOBS[2], None, 'roo', THING, T((.09, 0, .29)) @ SZ(.055, .035, .045)); tube([(-.05, 0, .1), (-.14, 0, .03), (-.28, 0, .015)], lambda t: .03 * (1 - t) + .005, 'roo'); [tube([(.085, s, .32), (.075, s * 1.5, .41)], lambda t: .013, 'roo', n=5) for s in (-.02, .02)]; [tube([(0, s, .1), (.06, s, .02), (.14, s, .01)], .02, 'roo', n=5) for s in (-.05, .05)]
    for x, y, a in ((-7.1, 2.9, .3), (-6.6, 3.15, 2.6), (-7.5, 3.3, 1.2)): inside(T((x, y, Z(x, y))) @ RZ(a) @ SZ(1.25), roo)
    inside(T((-5.4, -2.45, .13)) @ RZ(.5) @ RX(.12), lambda: (put([(math.cos(a) * .28, math.sin(a) * .075, .02) for a in np.linspace(0, math.tau, 20, endpoint=False)], [tuple(range(20))], 'yellow', THING), tube([(0, .02, .02), (.02, .0, .14), (-.02, 0, .27)], .026, 'dark', DARK), tube([(-.16, .0, .22), (-.02, 0, .24), (.14, .02, .2)], .015, 'dark', DARK), put(BLOBS[0], None, 'dark', DARK, T((-.02, 0, .27)) @ SZ(.038))))
    socket(-6.0, .55, .36); night('beach', (-8.0, .2, .7), 25, (1, .6, .25)); night('beach', (-4.5, .5, .6), 18, (1, .62, .4))
beach()
def point():
    """the rock between the two places, with its light"""
    x, y = -1.05, -1.7; z = Z(x, y); at = T((x, y, z - .05)); [lathe([(r0, z0), (r1, z1)], 'white' if i % 2 == 0 else 'red', WALL, at, 30) for i, (r0, z0, r1, z1) in enumerate((.34 - .13 * k / 5, 1.9 * k / 5, .34 - .13 * (k + 1) / 5, 1.9 * (k + 1) / 5) for k in range(5))]
    lathe([(.21, 1.9), (.32, 1.92), (.32, 1.97), (.15, 1.97)], 'dark', THING, at); lathe([(.14, 1.97), (.14, 2.22)], 'lamp', THING, at); lathe([(.2, 2.22), (.12, 2.36), (0, 2.44)], 'red', THING, at); [tube([(x + .3 * math.cos(a), y + .3 * math.sin(a), z + 1.9), (x + .3 * math.cos(a), y + .3 * math.sin(a), z + 2.05)], .008, 'dark', n=4) for a in np.linspace(0, 6.28, 12)]
    inside(T((x + .55, y + .55, Z(x + .55, y + .55))), lambda: (B((-.25, -.18, -.1), (.25, .18, .26), 'white'), put([(-.3, -.22, .26), (.3, -.22, .26), (.3, .22, .26), (-.3, .22, .26), (-.3, 0, .46), (.3, 0, .46)], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], 'red', WALL), B((-.05, -.19, .0), (.06, -.18, .17), 'dark', DARK)))
    q = np.random.default_rng(4)
    for i in range(16): a = q.uniform(-2.9, -.2); r = q.uniform(1.5, 2.2); px, py = -1.1 + r * .95 * math.cos(a), -2.55 + r * .95 * math.sin(a) + .3; k = q.uniform(.1, .28); m = BLOBS[i % 5]; put(m, None, 'rock', WALL, T((px, py, -.12)) @ RZ(i) @ SZ(k * 1.3, k, k)).active_material = None or m.materials[0]
point()

# ---------- NEON COAST ----------
def coast():
    z = .42
    # the hotel: rounded towards the sea, in bands, a stepped tower behind, the pool on its roof
    def hotel():
        plan = rounded(0, 0, 3.5, 2.1, (.95, .25, 0, 0)); own = 200; F = .36
        slab(grown(plan, -.28), 0, .8, 'terracotta', own=own); arches(7, .5, .74, .17, .14, 'coral', (.0, -.1, 0), own + 1); slab(grown(plan, .07), .74, .84, 'cream')
        B((.15, .1, .02), (3.3, .2, .5), 'warm', DARK)
        for k in range(6):
            b = .84 + k * F; slab(grown(plan, -.1), b, b + F, 'window', DARK, own=own + 2); slab(grown(plan, .05), b + F * .66, b + F + .012, 'white' if k % 2 else 'pink')
            if k % 2 == 0: slab(grown(plan, -.085), b + .1, b + .15, 'warm', DARK)
            for x in np.arange(.95, 3.45, .31): B((x, .03, b), (x + .07, .1, b + F), 'white', own=own + 3)
        top = .84 + 6 * F; slab(plan, top, top + .06, 'cream'); [slab(grown(plan, .075), top + k, top + k + .025, 'neon cyan', DARK) for k in (.0,)]
        B((.75, .35, top + .05), (2.2, 1.15, top + .12), 'white'); B((.83, .43, top + .1), (2.12, 1.07, top + .135), 'pool', THING); B((.45, .68, top + .1), (1.05, .78, top + .2), 'white', THING)
        palm(.55, 1.5, .8, 31, top + .05); palm(2.45, .45, .75, 32, top + .05)
        for x in (1.0, 1.35, 1.7): B((x, 1.3, top + .06), (x + .16, 1.65, top + .11), 'coral', THING)
        # the tower
        for i, (d, h) in enumerate(((0, 2.0), (.16, 1.0), (.3, .55))): B((2.6 + d, 1.3 + d, top if i else 0), (3.7 - d, 2.4 - d, 4.2 + (0, 1.1, 1.75)[i]), ('pink', 'white', 'pink')[i], own=own + 10 + i)
        for j in range(12):
            for i in range(3): lit = (i * 7 + j * 5) % 4 != 0; (B((2.74 + i * .29, 1.285, 3.1 + j * .19 - .05), (2.9 + i * .29, 1.3, 3.2 + j * .19 - .05), 'warm' if lit else 'window', DARK) if j < 5 else None)
        for h, d in ((4.2, .0), (5.3, .16), (5.95, .3)): B((2.57 + d, 1.27 + d, h), (3.73 - d, 2.43 - d, h + .05), 'neon cyan', DARK)
        tube([(3.15, 1.85, 5.95), (3.15, 1.85, 6.9)], lambda t: .035 * (1 - t) + .006, 'steel'); B((2.3, .98, 2.7), (2.52, 1.3, 5.0), 'dark', WALL); [words(c, .42, 'neon pink', T((2.41, .96, 4.78 - i * .44)) @ RX(math.pi / 2), .025) for i, c in enumerate('HOTEL')]
        # Casa Lumen's dome, high up
        lathe([(.62, 0), (.62, .14), (.56, .16)], 'white', WALL, (.95, 1.5, top), 36); lathe([(.54 * math.cos(a), .16 + .5 * math.sin(a)) for a in np.linspace(0, 1.5, 9)], 'dome', THING, (.95, 1.5, top), 36); [tube([(.95 + .555 * math.cos(a) * math.cos(b), 1.5 + .555 * math.cos(a) * math.sin(b), top + .16 + .515 * math.sin(a)) for a in np.linspace(0, 1.57, 8)], .016, 'brass', n=5) for b in np.linspace(0, 6.28, 13)[:-1]]
    inside(T((4.35, .35, z)), hotel)
    def fosforo():
        B((0, 0, 0), (1.5, 1.5, 1.05), 'dark', WALL); B((-.05, -.06, .78), (1.55, .0, 1.12), 'black', DARK); words('FOSFORO', .27, 'p1', T((.75, -.07, .95)) @ RX(math.pi / 2), .02); B((.1, -.02, 0), (1.4, .0, .7), 'violet', DARK)
        for i in range(4): B((.12 + i * .33, -.05, .1), (.36 + i * .33, -.03, .55), ('p2', 'p3', 'p1', 'p2')[i], THING)
        zig = [(1.5 * i / 12, .12 if i % 2 else 0) for i in range(13)]; put([(x, 0, 1.2 + h + k) for k in (0, .09) for x, h in zig], [(i, i + 1, i + 14, i + 13) for i in range(12)], 'p3', THING, (0, -.03, 0))
        tube([(0, 0, 1.05), (0, 0, 1.75)], .015, 'steel'); tube([(1.5, 0, 1.05), (1.5, 0, 1.75)], .015, 'steel'); tube([(1.5 * t, 0, 1.72 - .25 * math.sin(math.pi * t)) for t in np.linspace(0, 1, 12)], .007, 'dark', n=4)
        for i in range(5): t = (i + .7) / 5.4; h = 1.72 - .25 * math.sin(math.pi * t); B((1.5 * t - .09, -.006, h - .26), (1.5 * t + .09, .006, h), ('p1', 'p3', 'p2', 'p1', 'p3')[i], THING)
    inside(T((8.15, .75, z)), fosforo)
    def veloura():
        B((0, 0, 0), (1.9, 1.9, 1.75), 'lilac', own=230); c = T((.95, -.02, .78)) @ RX(math.pi / 2); n = 24; put([(0, 0, 0)] + [(.72 * math.cos(math.pi * i / n), .72 * math.sin(math.pi * i / n), 0) for i in range(n + 1)], [(0, i + 1, i + 2) for i in range(n)], 'violet', DARK, c)
        for r in (.72, .4): tube([tuple((c @ Vector((r * math.cos(a), r * math.sin(a), .02)))) for a in np.linspace(0, math.pi, 22)], .025 if r > .5 else .012, 'brass')
        [tube([tuple(c @ Vector((.1 * math.cos(a), .1 * math.sin(a), .02))), tuple(c @ Vector((.72 * math.cos(a), .72 * math.sin(a), .02)))], .011, 'brass', n=5) for a in np.linspace(0, math.pi, 9)]
        B((.72, -.03, 0), (1.18, 0, .6), 'dark', DARK); [B((-.06 + d, -.06 + d, 1.75 + k * .12), (1.96 - d, 1.96 - d, 1.87 + k * .12), ('white', 'lilac')[k], own=231 + k) for k, d in enumerate((0, .2))]; words('VELOURA', .3, 'neon pink', T((.95, -.1, 1.72)) @ RX(math.pi / 2), .025)
        tube([(.95, .9, 1.95), (.95, .9, 2.25)], .03, 'dark'); lathe([(.36 * math.sin(a), 2.55 - .36 * math.cos(a)) for a in np.linspace(0, math.pi, 11)], 'steel', THING, (.95, .9, 0), 18, False)
    inside(T((10.05, .55, z)), veloura)
    # along the water: rail, lamps, palms, a car, a landing stage
    for i, x in enumerate(np.arange(1.6, 13, 1.15)):
        if abs(x - 3.15) > .6: palm(x + .2, -1.25 + .1 * (i % 2), 1.15 + .2 * (i % 3), 40 + i)
        tube([(x - .35, -1.5, z), (x - .35, -1.5, z + .62)], .014, 'dark', n=5); put(BLOBS[0], None, 'lamp', THING, T((x - .35, -1.5, z + .6)) @ SZ(.06))
    own = 260; [B((x, -1.74, z), (x + .02, -1.72, z + .17), 'white', THING, own=own) for x in np.arange(1.5, 13.4, .17)]; B((1.5, -1.745, z + .17), (13.4, -1.715, z + .195), 'white', THING)
    def car(c): B((-.36, -.15, .06), (.36, .15, .17), c, THING); B((-.1, -.13, .17), (.2, .13, .2), 'cream', THING); put([(-.12, -.13, .17), (-.12, .13, .17), (-.05, .12, .28), (-.05, -.12, .28)], [(0, 1, 2, 3)], 'glass', THING); [cyl(.065, -.16, .16, 'black', DARK, T((x, 0, .065)) @ RX(math.pi / 2), 16) for x in (-.22, .22)]
    inside(T((6.3, -.62, z)) @ RZ(3.05), lambda: car('coral')); inside(T((8.9, -.5, z)) @ RZ(.1), lambda: car('teal'))
    def pier():
        B((-.22, -3.1, .3), (.22, .2, .36), 'wood', THING); [tube([(s, y, -.4), (s, y, .44)], .03, 'wood', n=6) for y in np.arange(-3, .1, .5) for s in (-.2, .2)]; B((-.6, -3.7, .3), (.6, -2.9, .36), 'wood', THING); lathe([(.42, .36), (.42, .8)], 'white', WALL, (0, -3.3, 0), 10, False); lathe([(.58, .8), (.1, 1.2), (.05, 1.4), (0, 1.42)], 'coral', WALL, (0, -3.3, 0), 10, False)
    inside(T((10.2, -1.8, 0)), pier)
    night('coast', (1.5, -2.2, 1.2), 1, (1, .4, .6))
coast()

# ---------- DROWNED MUSEUM, out at sea ----------
def museum():
    L_, R, h = 1.9, 1.0, .55
    def hall():
        B((-L_, -R - .16, -2), (L_, -R + .1, h), 'concrete', own=300); B((-L_, R - .1, -2), (L_, R + .16, h), 'concrete', own=301)
        for e, s in ((-L_, -1), (L_, 1)): n = 20; a = [(R * 1.12 * math.cos(math.pi * i / n), h + R * .8 * math.sin(math.pi * i / n)) for i in range(n + 1)]; out = [(R * 1.12, -2)] + a + [(-R * 1.12, -2)]; k = len(out); put([(e + d, y, z) for d in (0, .14 * -s) for y, z in out], [tuple(range(k)), tuple(range(k, 2 * k))[::-1]] + [(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)], 'concrete', WALL, own=302 + s)
        nx, na = 9, 8; P = lambda i, j: (-L_ + .1 + (2 * L_ - .2) * i / nx, R * math.cos(math.pi * j / na), h + .02 + R * .78 * math.sin(math.pi * j / na)); gone = {(5, 2), (5, 3), (6, 2), (6, 3), (6, 4), (5, 4), (4, 3), (7, 3), (2, 5), (1, 2)}
        for i in range(nx):
            for j in range(na):
                if (i, j) not in gone: put([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], [(0, 1, 2, 3)], 'glass', THING, own=310 + (i * 3 + j) % 2)
        for i in range(nx + 1): tube([P(i, t) for t in np.linspace(0, na, 17)], .03, 'concrete', n=5)
        for j in range(na + 1): tube([P(0, j), P(nx, j)], .016, 'concrete', n=5)
        for x in np.arange(-1.6, 1.7, .64): B((x, -R - .24, -1), (x + .2, -R - .1, h + .06), 'concrete')
        B((-1.5, -.9, -.2), (1.5, .9, .1), 'dark', DARK)
        # the machine on the roof: round body, six legs, two barrels
        def tank():
            lathe([(0, .1), (.2, .12), (.27, .22), (.2, .34), (0, .38)], 'dark', DARK, None, 20); [tube([(.18 * math.cos(a), .18 * math.sin(a), .22), (.46 * math.cos(a), .46 * math.sin(a), .38), (.6 * math.cos(a), .6 * math.sin(a), .0 - .2 * abs(math.sin(a)))], .035, 'dark', n=6) for a in (.5, 1.57, 2.64, 3.64, 4.71, 5.78)]; [tube([(.2, s, .25), (.52, s, .24)], .022, 'black', DARK, n=6) for s in (-.06, .06)]
        inside(T((-.75, 0, h + .8)) @ RZ(-.6), tank)
    inside(T((*WHERE['museum'], -.02)) @ RZ(.2) @ RY(.07) @ RX(-.03), hall); socket(3.9, -8.6, .3, .1)
museum()
socket(-17.8, -3.6, .3, .08, cap=True)      # room for more
def sails():
    for x, y, a, k in ((-3.6, -6.6, .4, 1), (13.6, -6.9, -.5, .9)):
        def boat(): put([(-.3, 0, .1), (0, -.1, .1), (.36, 0, .12), (0, .1, .1), (-.24, 0, 0), (.26, 0, 0)], [(0, 1, 2, 3), (0, 4, 5, 2, 1), (3, 2, 5, 4, 0)], 'wood'); put([(0, 0, .14), (-.28, .04, .16), (0, 0, .85)], [(0, 1, 2)], 'white'); put([(.03, 0, .16), (.3, -.03, .15), (.03, 0, .75)], [(0, 1, 2)], 'white')
        inside(T((x, y, 0)) @ RZ(a) @ SZ(k), boat)
sails()
exec(compile((HERE / 'country.py').read_text(encoding='utf-8'), 'map/country.py', 'exec'))

# ---------- names, as on an old chart: lettered on the water ----------
NAMES = []
def name(s, x, y, size, a=0, gap=1.25, z=None):
    z = max(0, Z(x, y)) + .16 if z is None else z
    c = bpy.data.curves.new('n', 'FONT'); c.body = s; c.font = BOOK; c.size = size; c.space_character = gap; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.space_line = .95; o = bpy.data.objects.new('n', c); scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); me.materials.clear(); me.materials.append(M['black']); NAMES.append(put(me, None, 'black', NAME, T((x, y, z + .5 * size * s.count('\n'))) @ RZ(a) @ RX(.5)))
BOOK = bpy.data.fonts.load(str(ROOT / 'instruments/studio/fonts/Bainsley_Bold.otf'))
if 'cabin' in ATS: NAMES_ = len(NAMES); name('CABIN', -19.9, 19.9, .8, .04); CABIN += NAMES
name('BEACH', -8.0, -3.6, .95, .06); name('NEON COAST', 5.9, -3.9, .95); name('DROWNED\nMUSEUM', 11.6, -8.6, .85, .03); name('PARIS', -4.4, -9.4, .95); name('CITY BALCONY', 17.6, 4.4, .9); name('FOUNDRY', 4.9, 10.9, .95); name('CAMPFIRE', -13.9, 6.3, .95, .05); name('SNOWY\nCLEARING', -20.3, 17.6, .95, .04); name('STEPPE', 24.0, 15.2, 1.1); name('ORBIT', 23.4, 32, 1.2, z=.4)

# ---------- camera, light ----------
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); scene.collection.objects.link(cam); scene.camera = cam; AIM = Vector((1.2, 6.9, .5)); cam.location = AIM + Vector((-.5, -40.0, 34.5)); cam.data.lens = 34.5; cam.data.clip_end = 300
cam.rotation_euler = (AIM - cam.location).to_track_quat('-Z', 'Y').to_euler(); scene.render.engine = 'CYCLES'; prefs = bpy.context.preferences.addons['cycles'].preferences
for t in ('OPTIX', 'CUDA'):
    try: prefs.compute_device_type = t; prefs.get_devices(); [setattr(d, 'use', True) for d in prefs.devices]; scene.cycles.device = 'GPU'; break
    except Exception: pass
scene.render.resolution_x, scene.render.resolution_y = W, H; scene.view_settings.view_transform = 'Standard'; w_ = scene.world = bpy.data.worlds.new('w'); w_.use_nodes = True; SKY = w_.node_tree.nodes['Background']; scene.cycles.sample_clamp_indirect = 3
def sun(at, power, colour, angle=.02): d = bpy.data.lights.new('sun', 'SUN'); d.energy = power; d.color = colour; d.angle = angle; o = bpy.data.objects.new('sun', d); o.rotation_euler = Vector(at).to_track_quat('Z', 'Y').to_euler(); scene.collection.objects.link(o); return o
TMP = Path(tempfile.mkdtemp()); print('things', len(scene.objects), flush=True)
def shoot(name, samples, exr=False, k=1):
    r = scene.render; r.resolution_x, r.resolution_y = W * k, H * k; scene.cycles.samples = samples; scene.cycles.use_denoising = samples > 8; r.filter_size = 1.5; scene.cycles.pixel_filter_type = 'BOX' if samples == 1 else 'BLACKMAN_HARRIS'; scene.cycles.filter_width = .01 if samples == 1 else 1.5
    r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '32'; r.filepath = str(TMP / f'{name}.exr'); bpy.ops.render.render(write_still=True); im = bpy.data.images.load(r.filepath); im.colorspace_settings.name = 'Non-Color'; a = np.empty(W * H * k * k * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(H * k, W * k, 4)[::-1, :, :3].copy()
def save(name, rgb): im = bpy.data.images.new(name, W, H); a = np.ones((H, W, 4), np.float32); a[..., :3] = np.clip(rgb, 0, 1); im.pixels.foreach_set(a[::-1].ravel()); im.filepath_raw = str(OUT / f'{name}.png'); im.file_format = 'PNG'; im.save(); print(name, flush=True)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
def film(c, e=1.0): c = np.maximum(c * e, 0); c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); return srgb(np.clip(c, 0, 1))
def glows(night):
    for p, o in LAMPS: o.hide_render = not (night and p == AT)
    for b, g, d in GLOWS: b.inputs['Emission Strength'].default_value = g if night else d

exec(compile((HERE / 'ornament.py').read_text(encoding='utf-8'), 'map/ornament.py', 'exec'))
exec(compile((HERE / 'pen.py').read_text(encoding='utf-8'), 'map/pen.py', 'exec'))
