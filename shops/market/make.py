"""THE NIGHT MARKET round the campfire: the second shop one walks about in (docs/career.md). Half a circle of stalls with their
backs to the mist, the fire in the middle, the open side where one arrives. Stills, and with --page all the page needs (page.py, shops/shop.view.js).

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P shops\\market\\make.py -- [options]
      --samples 160    render quality      --scale 1    0.5 = a quick look      --only arrive,saaz,...    which stills (see the end)
      --to renders/shop
      --page light         what the page needs: shapes and light (room.bin, ground.webp, map0.webp, map1.webp), then what shines back (round.webp). To try something out: --samples 8 --map 1024

The modules are the real ones: `devices/bodies/make.py -- <type> --only whole --to renders/shop/modules/<type>.blend` first.
Space: metres, the fire at 0, one arrives from -y. Every stall is built in a space of its own (`stall`): x right as one
stands before it, y away from the fire, z up, its front at y = 0.
"""
import sys
from pathlib import Path
sys.dont_write_bytecode = True; ROOT = Path(__file__).resolve().parents[2]; sys.path[:0] = [str(ROOT / 'scenes'), str(ROOT / 'tools'), str(ROOT / 'shops')]
from blend import *
from mathutils import Matrix
import lettering, bake
MAKERS = lettering.makers(); OUT = Path(opt('to', str(ROOT / 'renders' / 'shop'))).resolve(); T, RX, RY, RZ = Matrix.Translation, *(lambda a, k=k: Matrix.Rotation(a, 4, k) for k in 'XYZ')
rgb = lambda h: tuple((lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5))
K, ROUND = 1.1, 5.6                                      # how large the modules are (100 px = K / 10 m); how far from the fire the stalls stand

# ---------- materials ----------
def nodes(name, colour=(.5, .5, .5), rough=.6, metal=0): m = material(name, colour, rough, metal=metal); t = m.node_tree; return t.nodes, t.links, t.nodes['Principled BSDF']
def cloudy(N, L, dark, light, stretch=(1, 1, 1), size=3, lo=.34, hi=.68, twist=1.2):
    """a colour that wanders between two, along the grain of a thing (its own space)"""
    co, mp, n, r = (N.new('ShaderNode' + k) for k in ('TexCoord', 'Mapping', 'TexNoise', 'ValToRGB')); mp.inputs['Scale'].default_value = stretch; n.inputs['Scale'].default_value = size; n.inputs['Detail'].default_value = 8; n.inputs['Distortion'].default_value = twist
    e = r.color_ramp.elements; e[0].position, e[1].position = lo, hi; e[0].color, e[1].color = (*rgb(dark), 1), (*rgb(light), 1); L.new(co.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs['Vector']); L.new(n.outputs[0], r.inputs[0]); return r.outputs[0], n.outputs[0]
def bumpy(N, L, b, h, much=.3): k = N.new('ShaderNodeBump'); k.inputs['Strength'].default_value = much; k.inputs['Distance'].default_value = .01; L.new(h, k.inputs['Height']); L.new(k.outputs[0], b.inputs['Normal'])
GRAIN = {'x': (.7, 9, 9), 'y': (9, .7, 9), 'z': (9, 9, .7)}
def wood(name, dark, light, rough=.55):
    for k, v in GRAIN.items(): N, L, b = nodes(f'{name} {k}', rough=rough); c, h = cloudy(N, L, dark, light, v); L.new(c, b.inputs['Base Color']); bumpy(N, L, b, h)
def painted(name, colour, under, lo=.56, hi=.6, rough=.5):
    """paint that flakes off old boards"""
    for k, v in GRAIN.items():
        N, L, b = nodes(f'{name} {k}', rough=rough); c, h = cloudy(N, L, under[0], under[1], v); f, _ = cloudy(N, L, '#000000', '#ffffff', tuple(.35 * q + .6 for q in v), 2.6, lo, hi); x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; p, q = [s for s in x.inputs if s.type == 'RGBA'][:2]
        d, _ = cloudy(N, L, colour[0], colour[1], (1, 1, 1), 2); L.new(f, x.inputs[0]); L.new(d, p); L.new(c, q); L.new([s for s in x.outputs if s.type == 'RGBA'][0], b.inputs['Base Color']); bumpy(N, L, b, h)
wood('old', '#2a2019', '#6d5845', .7); wood('rose', '#22110b', '#54291a', .35); wood('black', '#0c0a0b', '#231c1f', .45); wood('crate', '#4e3820', '#9a7648', .75)
painted('blue', ('#31505a', '#4b6d76'), ('#3b2b20', '#8a7059')); painted('orange', ('#a83c14', '#cc5620'), ('#4a1c0c', '#7a3a1c'), .68, .72, .32); painted('sky', ('#1b5f86', '#2b7ca6'), ('#16303c', '#2a5264'), .7, .74, .35)
def tin(name, a, b_, rough=.45, metal=.8): N, L, b = nodes(name, rough=rough, metal=metal); c, h = cloudy(N, L, a, b_, (1, 1, 1), 5, .42, .66, .4); L.new(c, b.inputs['Base Color']); bumpy(N, L, b, h, .15)
tin('tin', '#77786f', '#6a3f22'); tin('dark tin', '#3a3a38', '#4c2c1a'); tin('teal tin', '#1f7f84', '#6b4427', .5, .3); material('brass', rgb('#c9963f'), .26, metal=1); material('iron', rgb('#25211f'), .55, .2, 20, .2, 1); material('silver', rgb('#c8c6c0'), .25, metal=1)
material('bone', rgb('#efe4c8'), .5); material('cream', rgb('#f1e4c4'), .6); material('ink', rgb('#241a14'), .7); material('card', rgb('#c8b48a'), .85); material('rope', rgb('#9a8763'), .9); material('wax', rgb('#efe2c0'), .5); material('leather', rgb('#4a2a18'), .5, .15, 20, .1); material('enamel', rgb('#2c5f7c'), .2); material('grass', rgb('#3c4a22'), .9, .4, 1.5); material('thorn', rgb('#2c211c'), .85); material('coat', rgb('#3a3b3a'), .95, .1, 30, .3); material('bark', (.12, .075, .045), .9, .5, 9, .9); material('cut', (.26, .165, .09), .8, .2, 20); material('stone', (.085, .08, .078), .7, .4, 7, .6); material('char', (.02, .017, .015), .9, .5, 18, .9); material('book', rgb('#6a2f2a'), .8); material('book2', rgb('#2f4a4a'), .8); material('string', rgb('#3a7ca8'), .8)
def cloth(name, colour, through=.35, rough=1.0, image=None, glow=None):
    """light comes through it a little"""
    N, L, b = nodes(name, rgb(colour), rough); b.inputs['Sheen Weight'].default_value = .15; tr, mx, out = N.new('ShaderNodeBsdfTranslucent'), N.new('ShaderNodeMixShader'), N['Material Output']; mx.inputs[0].default_value = through; tr.inputs[0].default_value = (*rgb(colour), 1)
    if image is not None: t = N.new('ShaderNodeTexImage'); u = N.new('ShaderNodeUVMap'); u.uv_map = 'pattern'; L.new(u.outputs[0], t.inputs[0]); t.image = image; t.interpolation = 'Closest'; t.extension = 'REPEAT'; L.new(t.outputs[0], b.inputs['Base Color']); L.new(t.outputs[0], tr.inputs[0])
    L.new(b.outputs[0], mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs[0]); return M[name]
def woven(name, a):
    """a: rows × columns of colours ('#...' numbers in a palette), a knot each"""
    h, w = a.shape[:2]; i = bpy.data.images.new(name, w, h); i.colorspace_settings.name = 'sRGB'; o = np.ones((h, w, 4), np.float32); o[..., :3] = a; i.pixels.foreach_set(o[::-1].ravel()); i.pack(); return i
hexes = lambda *c: np.array([[int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)] for h in c])
def carpet(seed, w, h, palette, medal=1.0):
    """a border in bands, a field that mirrors itself, a medallion: made of knots"""
    q = np.random.default_rng(seed); P = hexes(*palette); y, x = np.mgrid[0:h, 0:w]; ax, ay = np.abs(x - (w - 1) / 2), np.abs(y - (h - 1) / 2); edge = np.minimum(w / 2 - ax, h / 2 - ay); f = np.zeros((h, w))
    for _ in range(7): a, b, c = q.uniform(.1, .5, 2).tolist() + [q.uniform(0, 6)]; f += np.cos(np.round(ax) * a + c) * np.cos(np.round(ay) * b + c)
    k = np.digitize(f, [-1.5, -.3, .9, 1.9]); i = np.choose(k, [0, 1, 0, 2, 3]); d = ax / w * 2 + ay / h * 2; i = np.where(d < .62 * medal, np.choose(np.digitize(np.cos(d * 26) + .5 * np.cos(ax * .9) * np.cos(ay * .9), [-.5, .4]), [2, 3, 1]), i)
    along = np.where(h / 2 - ay < w / 2 - ax, x, y); band = lambda a, b: (edge >= a) & (edge < b); i = np.where(band(0, 2), 3, i); i = np.where(band(2, 12), np.where((np.abs((along % 12) - 6) + np.abs(edge - 7)) < 4.5, np.where((np.abs((along % 12) - 6) + np.abs(edge - 7)) < 2, 3, 2), 1), i); i = np.where(band(12, 14), 3, i); return woven(f'carpet{seed}', P[i] * q.uniform(.86, 1.08, (h, w, 1)))
def tartan(name, ground, stripes, n=64):
    c = np.tile(hexes(ground), (n, 1)); 
    for at, wide, col in stripes: c[at:at + wide] = hexes(col)
    a = np.repeat(c[None], n, 0); b = np.repeat(c[:, None], n, 1); y, x = np.mgrid[0:n, 0:n]; return woven(name, np.where((((x + y) // 2) % 2 == 0)[..., None], a, b))
cloth('night cloth', '#3a3f66', .05); cloth('saffron', '#c9781c', .45); cloth('indigo', '#26315f', .3); cloth('canvas', '#8b7a58', .35); cloth('tarp', '#48584a', .3); cloth('felt', '#d6ccb6', .15); cloth('wine cloth', '#6a1f2a', .3); cloth('khadag', '#2f78b8', .4)
cloth('rug', '#ffffff', .05, image=carpet(3, 170, 264, ('#5a1517', '#1a2340', '#a8742e', '#cdb98e'))); cloth('rug2', '#ffffff', .05, image=carpet(8, 264, 180, ('#1c2746', '#661c1a', '#a97c3c', '#cbb88e'), .8)); cloth('rug3', '#ffffff', .05, image=carpet(12, 260, 190, ('#6e2c14', '#30121c', '#b0813a', '#cfbd92'), 1.1)); cloth('plaid', '#ffffff', .12, image=tartan('plaid', '#3c2634', [(8, 10, '#5b4152'), (30, 3, '#b9c86a'), (42, 12, '#20242a'), (47, 2, '#c9b7c0')]))
def glowing(name, colour, strength): m = material(name, colour); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (*colour, 1); b.inputs['Emission Strength'].default_value = strength
glowing('bulb', (1, .62, .28), 26); glowing('inner', (1, .5, .16), 14); glowing('paper', (1, .4, .06), .95); glowing('wick', (1, .66, .28), 90); glowing('ember', (1, .17, .02), 7); glowing('torch glass', (1, .93, .78), 50)
def clear(name, colour, rough=.03): N, L, b = nodes(name, colour, rough); b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = 1.3
clear('glass', (.9, .97, .94)); clear('green glass', (.25, .5, .28))

# ---------- shapes ----------
FRAME = Matrix(); SPOTS = []; HANGS = []; WHO, HANG = '', 0; ASIDE = bpy.data.scenes.new('aside')
def A(me, x=0, y=0, z=0, rz=0, rx=0, ry=0, s=1, bevel=0):
    """puts a shape into the stall that is being built"""
    o = put('market', me); o['who'] = WHO; o['hang'] = HANG; o.visible_shadow = not any(m and m.name in ('wick', 'bulb') for m in me.materials)          # a flame doesn't stand in its own light
    o.matrix_world = FRAME @ T((x, y, z)) @ RZ(rz) @ RX(rx) @ RY(ry) @ (Matrix.Diagonal((*s, 1)) if isinstance(s, tuple) else Matrix.Scale(s, 4))
    if bevel: q = o.modifiers.new('edge', 'BEVEL'); q.width = bevel; q.segments = 2; q.limit_method = 'ANGLE'
    return o
def B(a, b, mat, bevel=.005, **k): return A(box('board', a, b, mat), bevel=bevel, **k)
def hang(x, y, z, long):
    """what is built from here on swings from this place (and `long` below it is its weight), until hang_off()"""
    global HANG
    p = FRAME @ Vector((x, y, z)); HANGS.append([p.x, p.y, p.z, long]); HANG = len(HANGS)
def hang_off():
    global HANG
    HANG = 0
def rod(a, b, r, mat, r1=None, n=12, rough=0): return A(tube('rod', a, b, r, r if r1 is None else r1, mat, n, rough))
def boards(a, b, along, n, mat, gap=.006, wob=.004):
    """a wall or floor of single boards; along: the way they run"""
    k = {'x': (1, 2), 'y': (0, 2), 'z': (0, 1)}[along]; k = max(k, key=lambda i: b[i] - a[i]); w = (b[k] - a[k]) / n
    for i in range(n):
        p, q = list(a), list(b); p[k] = a[k] + w * i + gap / 2; q[k] = p[k] + w - gap; e = 'xyz'.index(along); p[e] += R.uniform(-.015, .015); q[e] += R.uniform(-.02, .02); t = ({0, 1, 2} - {k, e}).pop(); d = R.uniform(-wob, wob); p[t] += d; q[t] += d; B(p, q, f'{mat} {along}', .004)
def sheet(name, at, nu, nv, mat, rep=(1, 1)):
    """a cloth: at(u, v) → place, u and v from 0 to 1"""
    v = [at(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; f = [(k, k + 1, k + nu + 2, k + nu + 1) for j in range(nv) for i in range(nu) for k in [j * (nu + 1) + i]]; me = mesh(name, v, f, mat, True); uv = me.uv_layers.new(name='pattern'); w = nu + 1
    for l in me.loops: uv.data[l.index].uv = ((l.vertex_index % w) / nu * rep[0], (l.vertex_index // w) / nv * rep[1])
    return me
def wavy(x0, x1, y0, y1, z0, z1, mat, waves=.02, ridge=.16):
    """corrugated iron, as a roof: y0 is the front edge"""
    n = round((x1 - x0) / ridge * 8); return A(sheet('iron', lambda u, v: (x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z0 + (z1 - z0) * v + waves * math.sin(u * (x1 - x0) / ridge * 2 * math.pi)), n, 3, mat))
def sag(a, b, drop, n=24): a, b = Vector(a), Vector(b); return [a.lerp(b, i / n) - Vector((0, 0, drop * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)]
def line(pts, r, mat, n=8):
    """a rope, a wire, a branch: along a list of places"""
    v, f = [], []; pts = [Vector(p) for p in pts]
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); s = d.cross(Vector((.3, .2, 1))).normalized(); t = d.cross(s); q = r(i / (len(pts) - 1)) if callable(r) else r; v += [p + (s * math.cos(2 * math.pi * k / n) + t * math.sin(2 * math.pi * k / n)) * q for k in range(n)]
    f = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(pts) - 1) for k in range(n)]; return mesh('line', v, f, mat, True)
def ball(r, mat, n=32, tall=1): return lathe('ball', [(r * math.sin(math.pi * i / n * 2), -r * tall * math.cos(math.pi * i / n * 2)) for i in range(n // 2 + 1)], mat, n)
def pierced(profile, n, mat, pattern, name='pierced'):
    """turned metal with holes: pattern(i, j) says whether a small square of it is there"""
    v = [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for r, z in profile for i in range(n)]; return mesh(name, v, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(profile) - 1) for i in range(n) if pattern(i, j)], mat, True)
def light(at, power, colour=(1, .58, .26), soft=.03): d = bpy.data.lights.new('lamp', 'POINT'); d.energy = power; d.color = colour; d.shadow_soft_size = soft; o = bpy.data.objects.new('lamp', d); o.matrix_world = FRAME @ T(at); scene.collection.objects.link(o); return o
def beam(at, to, power, colour, wide=40, soft=.02): d = bpy.data.lights.new('beam', 'SPOT'); d.energy = power; d.color = colour; d.spot_size = math.radians(wide); d.spot_blend = .5; d.shadow_soft_size = soft; o = bpy.data.objects.new('beam', d); o.matrix_world = FRAME @ T(at) @ (Vector(at) - Vector(to)).to_track_quat('Z', 'Y').to_matrix().to_4x4(); scene.collection.objects.link(o); return o
def flat(groups, depth, mat):
    """outlines as a plate lying in x y, its face up"""
    cu = bpy.data.curves.new('flat', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    for q in groups:
        s = cu.splines.new('POLY'); s.points.add(len(q) - 1); s.use_cyclic_u = True
        for pt, (x, y) in zip(s.points, q): pt.co = (x, y, 0, 1)
    cu.extrude = depth / 2; o = bpy.data.objects.new('flat', cu); ASIDE.collection.objects.link(o)
    with bpy.context.temp_override(scene=ASIDE, view_layer=ASIDE.view_layers[0]): me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o); me.materials.clear(); me.materials.append(M[mat]); return me
def holed(polys):
    """outlines with the holes that lie in them (a letter that is cut in two has two)"""
    gs = [[q] for q in polys if lettering.area(q) >= 0]; box_ = lambda q: (min(x for x, _ in q), max(x for x, _ in q), min(y for _, y in q), max(y for _, y in q))
    for h in (q for q in polys if lettering.area(q) < 0):
        a = box_(h); fits = [g for g in gs if (lambda b: b[0] <= a[0] + 1e-6 and b[1] >= a[1] - 1e-6 and b[2] <= a[2] + 1e-6 and b[3] >= a[3] - 1e-6)(box_(g[0]))]; (min(fits, key=lambda g: lettering.area(g[0])) if fits else gs[-1]).append(h)
    return gs
def write(text, cap, mat, at, maker, style='display', lean=0, tilt=0, wide=None, depth=.008):
    """a maker's lettering, standing at `at` (its middle), its face to the fire"""
    polys = lettering.text(text, MAKERS[maker][style], 100)[0]; xs = [x for p in polys for x, _ in p]; mid, w = (min(xs) + max(xs)) / 2, max(xs) - min(xs); k = min(cap / 100, wide / w if wide else 9); gs = holed([[((x - mid) * k, (y - 50) * k) for x, y in p] for p in polys])
    for i, g in enumerate(gs): o = A(flat(g, depth * (1 + .05 * i), mat)); o.matrix_world = FRAME @ T(at) @ RY(tilt) @ RX(math.pi / 2 - lean)
COLS = {}
def goods(kind):
    if kind not in COLS:
        with bpy.data.libraries.load(str(OUT / 'modules' / f'{kind}.blend')) as (src, dst): dst.collections = list(src.collections)
        COLS[kind] = dst.collections[0]
    return COLS[kind]
def size(kind): return [v / 1000 * K for v in next(o for o in goods(kind).objects if o.type == 'EMPTY')['size']]
def module(kind, x, y, z, lean=.14, turn=0, tilt=0):
    """stands with its lower edge at this place, looking at the fire"""
    w, h, d = size(kind); o = bpy.data.objects.new(kind, None); o.instance_type = 'COLLECTION'; o.instance_collection = goods(kind); scene.collection.objects.link(o)
    o.matrix_world = FRAME @ T((x, y, z)) @ RZ(turn) @ RY(tilt) @ RX(math.pi / 2 - lean) @ T((0, h / 2, 0)) @ Matrix.Scale(.1 * K, 4); SPOTS.append((kind, WHO, (x, y, z), o)); return o
def wheel(r, x, y, mat, across=True, spokes=10, rim=.035):
    """across: it looks at the fire; else it is seen from the side of the stall"""
    f = RZ(0) @ RX(math.pi / 2) if across else RY(math.pi / 2); m = T((x, y, r)) @ f
    def on(me, k=Matrix()): o = A(me); o.matrix_world = FRAME @ m @ k
    w = .03; on(lathe('rim', [(r - rim * 1.6, -w), (r - .008, -w), (r - .008, w), (r - rim * 1.6, w), (r - rim * 1.6, -w)], mat, 48)); on(lathe('tyre', [(r - .008, -w - .002), (r, -w - .002), (r, w + .002), (r - .008, w + .002)], 'iron', 48)); on(lathe('hub', [(0, -.07), (.045, -.07), (.06, -.03), (.06, .03), (.045, .07), (0, .07)], mat, 24)); on(lathe('cap', [(0, -.085), (.028, -.085), (.03, -.07), (.03, .07), (.028, .085), (0, .085)], 'iron', 16))
    for i in range(spokes): a = 2 * math.pi * i / spokes; on(tube('spoke', (.05 * math.cos(a), .05 * math.sin(a), 0), ((r - rim) * math.cos(a), (r - rim) * math.sin(a), 0), .016, .012, mat, 8))
def crate(x, y, z, w, d, h, turn=0):
    global FRAME
    keep = FRAME; FRAME = keep @ T((x, y, z)) @ RZ(turn)
    for s in (-1, 1): boards((-w / 2, s * d / 2 - .008, .01), (w / 2, s * d / 2 + .008, h), 'x', 3, 'crate', .012, .002); boards((s * w / 2 - .008, -d / 2, .01), (s * w / 2 + .008, d / 2, h), 'y', 3, 'crate', .012, .002)
    for a, b in ((-1, -1), (1, -1), (-1, 1), (1, 1)): B((a * (w / 2 - .025) - .018, b * (d / 2 - .025) - .018, 0), (a * (w / 2 - .025) + .018, b * (d / 2 - .025) + .018, h), 'crate z')
    B((-w / 2, -d / 2, .012), (w / 2, d / 2, .026), 'crate x'); B((-w / 2 + .01, -d / 2 + .01, h - .012), (w / 2 - .01, d / 2 - .01, h - .002), 'crate x'); FRAME = keep
def bottle(x, y, z, k=1, mat='green glass'): A(lathe('bottle', [(0, 0), (.036, 0), (.038, .01), (.038, .15), (.03, .18), (.013, .205), (.012, .26), (.016, .262), (.016, .275), (.01, .275), (.01, .2), (.033, .15), (.033, .012), (0, .01)], mat, 28), x, y, z, s=k)
def candle(x, y, z, h=.1, power=5): A(lathe('candle', [(0, 0), (.02, 0), (.021, h - .004), (.018, h), (.006, h - .006), (0, h - .006)], 'wax', 20), x, y, z); A(lathe('flame', [(0, 0), (.006, .008), (.0075, .018), (.004, .034), (0, .046)], 'wick', 14), x, y, z + h); light((x, y, z + h + .025), power, (1, .56, .22), .012)
def jar(x, y, z, power=1.6): A(lathe('jar', [(0, 0), (.038, 0), (.042, .008), (.042, .085), (.032, .1), (.032, .115), (.029, .115), (.029, .1), (.038, .083), (.038, .01), (0, .006)], 'glass', 24), x, y, z); A(lathe('wax', [(0, .008), (.018, .008), (.018, .035), (0, .035)], 'wax', 14), x, y, z); A(lathe('flame', [(0, 0), (.005, .008), (.006, .016), (.003, .028), (0, .036)], 'wick', 12), x, y, z + .036); light((x, y, z + .06), power, (1, .55, .2), .01)

# ---------- the ground, trodden and wet ----------
q_ = np.random.default_rng(4); WAVES = [(q_.uniform(.25, 2.6), q_.uniform(0, 6.28), q_.uniform(0, 6.28)) for _ in range(26)]
def land(x, y):
    """how high the ground is: bumps with puddles in the hollows, even under the fire and the stalls"""
    d = np.hypot(x, y); z = sum(np.sin((x * np.cos(a) + y * np.sin(a)) * f + p) / (1 + f * 1.5) for f, a, p in WAVES) * .022; flat_ = smooth(1.2, 2.2, d) * (1 - .75 * smooth(ROUND - .9, ROUND - .2, d) * (1 - smooth(ROUND + 1.8, ROUND + 3, d))); return z * flat_ + .024
def ground():
    n = 420; s = np.linspace(-1, 1, n + 1); s = 17 * (s * .45 + s ** 3 * .55); x, y = np.meshgrid(s, s); z = land(x, y) + q_.normal(0, .0022, x.shape); me = bpy.data.meshes.new('ground'); me.from_pydata(np.stack([x, y, z], -1).reshape(-1, 3).tolist(), [], [(k, k + 1, k + n + 2, k + n + 1) for j in range(n) for i in range(n) for k in [j * (n + 1) + i]]); N, L, b = nodes('mud', rough=.5); c, h = cloudy(N, L, '#1e1610', '#4e3c2b', (1, 1, 1), 1.7, .3, .7); L.new(c, b.inputs['Base Color'])
    r, _ = cloudy(N, L, '#3a3a3a', '#ffffff', (1, 1, 1), .8, .35, .6); g = N.new('ShaderNodeTexNoise'); g.inputs['Scale'].default_value = 26; g.inputs['Detail'].default_value = 8; co = N.new('ShaderNodeNewGeometry'); L.new(co.outputs['Position'], g.inputs['Vector']); bumpy(N, L, b, g.outputs[0], .9); L.new(r, b.inputs['Roughness']); me.materials.append(M['mud']); me.shade_smooth(); put('market', me)
    N, L, b = nodes('water', rgb('#0b0a09'), .02); b.inputs['IOR'].default_value = 1.33; b.inputs['Specular IOR Level'].default_value = .9; put('market', mesh('water', [(-17, -17, 0), (17, -17, 0), (17, 17, 0), (-17, 17, 0)], [(0, 1, 2, 3)], 'water'))
ground()
def tuft(i):
    v, f = [], []
    for _ in range(42):
        x, y = R.gauss(0, .2), R.gauss(0, .2); h = R.uniform(.05, .2); a = R.uniform(0, 6.28); lean = R.uniform(.02, .12); w = .004; s, d = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0)); p = Vector((x, y, -.02)); k = len(v); v += [p - s * w, p + s * w, p + d * lean * .4 + Vector((0, 0, h * .6)) + s * w * .7, p + d * lean * .4 + Vector((0, 0, h * .6)) - s * w * .7, p + d * lean + Vector((0, 0, h))]; f += [(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4)]
    return mesh(f'tuft{i}', v, f, 'grass')
tufts, stones = [tuft(i) for i in range(6)], [rock(i) for i in range(6)]
def pebble(i):
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)
    for q in bm.verts: q.co *= R.uniform(.8, 1.15)
    me = bpy.data.meshes.new(f'pebble{i}'); bm.to_mesh(me); bm.free(); me.materials.append(M['stone']); me.shade_smooth(); return me
pebbles = [pebble(i) for i in range(6)]
for _ in range(1500):
    a, d = R.uniform(0, 6.28), R.uniform(3, 13); x, y = d * math.cos(a), d * math.sin(a)
    if R.random() > smooth(6.6, 9, d) + (.25 if y < -4 and abs(x) > 1.6 else .02): continue
    put('market', R.choice(tufts), (x, y, float(land(x, y))), (0, 0, R.uniform(0, 6.28)), R.uniform(.5, 1.5))
for _ in range(160): a, d = R.uniform(0, 6.28), R.uniform(1.3, 9); put('market', R.choice(pebbles), (d * math.cos(a), d * math.sin(a), float(land(d * math.cos(a), d * math.sin(a)))), (R.random() * 6, R.random() * 6, 0), R.uniform(.012, .05))

# ---------- the fire, and what stands round it ----------
for i in range(13): a = 2 * math.pi * i / 13 + R.uniform(-.08, .08); r = .62 + R.uniform(-.03, .05); s = R.uniform(.11, .16); put('market', R.choice(stones), (r * math.cos(a), r * math.sin(a), s * .45), (R.random() * 6, R.random() * 6, R.random() * 6), (s, s * 1.1, s * .85))
for i in range(8): a = 2 * math.pi * i / 8 + R.uniform(-.2, .2); out = Vector((math.cos(a), math.sin(a), 0)); put('market', tube(f'fuel{i}', out * .46 + Vector((0, 0, .05)), out * -.08 + Vector((R.uniform(-.05, .05), 0, R.uniform(.34, .48))), .052, .04, 'char', 12, .12))
for i in range(110): a, r = R.uniform(0, 6.28), .42 * math.sqrt(R.random()); me = pebbles[i % 6].copy(); me.materials.clear(); me.materials.append(M['ember']); put('market', me, (r * math.cos(a), r * math.sin(a), .03 + R.random() * .05), (R.random() * 6, R.random() * 6, 0), R.uniform(.018, .05))
def flames():
    """tongues that are bright below and thin above, soft at their edges; on the page they will be alive"""
    m = bpy.data.materials.new('flame'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); co, sep, ramp, e, tr, mx, out, lw, pw, mu = (N.new('ShaderNode' + k) for k in ('TexCoord', 'SeparateXYZ', 'ValToRGB', 'Emission', 'BsdfTransparent', 'MixShader', 'OutputMaterial', 'LayerWeight', 'Math', 'Math'))
    c = ramp.color_ramp; c.elements[0].color = (1, .72, .16, 1); c.elements[1].color = (1, .17, .0, 1); c.elements.new(.35).color = (1, .34, .015, 1); L.new(co.outputs['Generated'], sep.inputs[0]); L.new(sep.outputs[2], ramp.inputs[0]); L.new(ramp.outputs[0], e.inputs[0]); e.inputs[1].default_value = 1.9
    lw.inputs[0].default_value = .5; pw.operation = 'POWER'; pw.inputs[1].default_value = 1.1; inv = N.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; L.new(lw.outputs['Facing'], inv.inputs[1]); L.new(inv.outputs[0], pw.inputs[0]); up = N.new('ShaderNodeMapRange'); up.inputs['From Min'].default_value = .25; up.inputs['To Min'].default_value = .62; up.inputs['To Max'].default_value = .0; L.new(sep.outputs[2], up.inputs[0]); mu.operation = 'MULTIPLY'; L.new(pw.outputs[0], mu.inputs[0]); L.new(up.outputs[0], mu.inputs[1]); L.new(mu.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(e.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs[0]); M['flame'] = m
    for i in range(22):
        a, r = 2.4 * i, .3 * math.sqrt(i / 22); h, w, p = R.uniform(.5, 1.05) * (1 - r * 1.2), R.uniform(.07, .13), R.uniform(0, 6); pts = [Vector((r * math.cos(a) * (1 - t * .8) + .06 * t * math.sin(t * 7 + p), r * math.sin(a) * (1 - t * .8) + .06 * t * math.cos(t * 6 + p), .1 + h * t)) for t in [k / 18 for k in range(19)]]; o = put('market', line(pts, lambda t, w=w: max(.001, w * math.sin(math.pi * min(1, t ** .62 * .98 + .02)) ** .9), 'flame', 16)); o.visible_shadow = False
flames(); light((0, 0, .55), 210, (1, .42, .12), .28); light((.1, -.05, 1.0), 90, (1, .46, .15), .2)
# a kettle over it, on three legs
for i in range(3): a = 2.1 * i + .5; A(tube('leg', (.78 * math.cos(a), .78 * math.sin(a), 0), (-.05 * math.cos(a), -.05 * math.sin(a), 1.72), .02, .015, 'bark', 9, .1))
rod((0, 0, 1.62), (0, 0, 1.28), .005, 'iron'); A(lathe('kettle', [(0, 0), (.1, .005), (.14, .05), (.145, .1), (.11, .17), (.05, .195), (.05, .205), (.015, .21), (.018, .235), (0, .24)], 'iron', 36), 0, 0, 1.02); A(line([(-.11, 0, 1.17), (-.1, 0, 1.25), (0, 0, 1.3), (.1, 0, 1.25), (.11, 0, 1.17)], .006, 'iron')); rod((.12, 0, 1.1), (.22, 0, 1.2), .02, 'iron', .012)
def log(r, a, half, thick): p, s = Vector((r * math.cos(a), r * math.sin(a), thick)), Vector((-math.sin(a), math.cos(a), 0)); put('market', tube('log', p - s * half, p + s * half, thick, thick * .95, 'bark', 22, .05, 'cut'))
log(1.95, math.radians(28), .7, .2); log(2.0, math.radians(95), .62, .18); log(1.95, math.radians(160), .72, .2); log(2.15, math.radians(222), .5, .17)
for a, r in ((-32, 2.0), (-8, 2.25), (196, 2.5)): a = math.radians(a); A(tube('stump', (0, 0, 0), (0, 0, .36), .17, .16, 'bark', 20, .06, 'cut'), r * math.cos(a), r * math.sin(a), 0)
mug = lambda x, y, z: (A(lathe('mug', [(0, 0), (.036, 0), (.038, .08), (.034, .08), (.033, .006), (0, .006)], 'enamel', 24), x, y, z), A(lathe('tea', [(0, .066), (.034, .066)], 'leather', 20), x, y, z))
mug(1.72, .75, .395); mug(-.1, 2.02, .36); mug(2.0 * math.cos(math.radians(-32)), 2.0 * math.sin(math.radians(-32)), .36)
for i in range(11): k = i if i < 5 else i - 5 if i < 9 else i - 9; lvl = 0 if i < 5 else 1 if i < 9 else 2; A(tube('wood', (-.3, 0, 0), (.3, 0, 0), .085, .08, 'bark', 14, .08, 'cut'), 2.75, -1.7 + .18 * k + .09 * lvl, .09 + .15 * lvl, .1)      # wood for everybody

# ---------- the stalls ----------
def levee():
    boards((-1.5, 0, .3), (1.5, 1.5, .34), 'y', 20, 'blue'); B((-1.5, .04, .2), (1.5, .1, .3), 'old x'); B((-1.5, 1.4, .2), (1.5, 1.46, .3), 'old x'); boards((-1.5, 1.44, .34), (1.5, 1.48, 2.5), 'z', 18, 'blue'); [wheel(.33, s * 1.57, .78, 'old x', False, 10) for s in (-1, 1)]; boards((-.45, -.36, .15), (.45, -.06, .18), 'x', 2, 'old'); [B((x - .02, -.34, 0), (x + .02, -.08, .15), 'old z') for x in (-.4, .4)]
    for s in (-1, 1): B((s * 1.44 - .045, .02, .34), (s * 1.44 + .045, .11, 2.36), 'blue z', .01); B((s * 1.44 - .035, .1, 1.0), (s * 1.44 + .035, 1.44, 1.05), 'blue y'); [rod((s * 1.44, .28 + .19 * i, .34), (s * 1.44, .28 + .19 * i, 1.0), .014, 'blue z', n=8) for i in range(6)]; rod((s * 1.42, .06, 2.0), (s * 1.08, .06, 2.3), .02, 'blue z')
    wavy(-1.72, 1.72, -.42, 1.6, 2.36, 2.72, 'dark tin'); B((-1.55, .03, 2.28), (1.55, .1, 2.36), 'old x'); boards((-1.12, -.02, 2.0), (1.12, .02, 2.27), 'x', 2, 'blue'); write('LEVEE & DAUGHTERS', .125, 'cream', (0, -.03, 2.115), 'levee', wide=2.05)
    B((-1.12, .72, .78), (.82, 1.2, .82), 'old x'); [B((x - .03, .76, .34), (x + .03, 1.16, .78), 'old z') for x in (-1.02, -.1, .72)]; module('delta', -.56, .92, .822, .2); module('crowd', .38, .95, .822, .2, -.1); module('upright', 1.14, 1.12, .342, .2, -.12); module('guitar', -.6, 1.39, 1.44, .04); module('banjo', .3, 1.39, 1.46, .04, tilt=.03); module('fiddle', .98, 1.39, 1.44, .04, tilt=-.04)
    wire = sag((-1.6, -.34, 2.37), (1.6, -.34, 2.37), .05, 28); A(line(wire, .005, 'iron'))
    for i in (2, 6, 10, 14, 18, 22, 26): p = wire[i]; A(lathe('socket', [(0, 0), (.014, 0), (.014, -.045), (0, -.045)], 'iron', 12), *p); A(ball(.026, 'bulb', 24, 1.15), p.x, p.y, p.z - .08); light((p.x, p.y, p.z - .13), 8, (1, .6, .28), .03)
    for x in (-.7, .55): rod((x, .55, 2.5), (x, .55, 2.16), .003, 'iron', n=5); A(lathe('shade', [(.02, .05), (.03, .04), (.11, 0), (.108, -.003), (.028, .036)], 'dark tin', 30), x, .55, 2.12); A(ball(.026, 'bulb', 24, 1.15), x, .55, 2.1); light((x, .5, 2.05), 15, (1, .62, .3), .03)
    rod((1.38, 1.38, 1.62), (1.38, 1.28, 1.64), .012, 'old z'); A(line([(-1.5, -.1, .75), (-1.62, -.14, .6), (-1.66, -.1, .42), (-1.58, -.06, .32)], .012, 'rope'))
    chair(-2.15, .25, .5)
def chair(x, y, turn):
    global FRAME
    keep = FRAME; FRAME = keep @ T((x, y, 0)) @ RZ(turn) @ RX(-.06)
    for s in (-.25, .25): A(line([(s, -.42 + .84 * i / 14, .02 + .1 * ((i - 7) / 7) ** 2) for i in range(15)], .018, 'old y')); rod((s, -.22, .05), (s, -.24, .62), .018, 'old z'); rod((s, .2, .05), (s, .34, 1.12), .018, 'old z'); rod((s, -.28, .62), (s, .27, .64), .02, 'old y')
    boards((-.25, -.24, .38), (.25, .23, .4), 'x', 6, 'old'); [rod((i * .083, .225, .4), (i * .083, .33, 1.06), .01, 'old z', n=8) for i in range(-2, 3)]; B((-.28, .31, 1.03), (.28, .345, 1.16), 'old x', .01); 
    A(sheet('coat', lambda u, v: (-.3 + .6 * u + .02 * math.sin(v * 9), .34 + (.05 if v < .5 else -.05) + .018 * math.sin(u * 19 + v * 4), 1.17 - abs(v - .45) * 1.15), 30, 24, 'coat')); FRAME = keep
def rattle():
    B((-1, .06, .62), (1, .94, .88), 'teal tin', .02); boards((-1.06, 0, .88), (1.06, 1, .91), 'x', 6, 'old'); B((.35, .05, .66), (.85, .058, .84), 'tin', .002); B((-.8, .052, .68), (-.45, .06, .86), 'dark tin', .002, ry=.05); [wheel(.42, s * 1.1, .5, 'old x', False, 12, .025) for s in (-1, 1)]; [rod((s * .85, .12, 0), (s * .88, .14, .62), .025, 'old z') for s in (-1, 1)]; [rod((s * .8, 1, .74), (s * .8, 1.7, .6), .024, 'old y') for s in (-1, 1)]
    P = ((-1.0, .06, 2.02), (1.0, .04, 2.26), (-.98, .95, 2.12), (1.0, .96, 2.3)); [rod((p[0] * .96, p[1], .9), p, .022, 'tin' if i % 2 else 'old z') for i, p in enumerate(P)]; n = 120
    for i, (a, b, mat) in enumerate(((0, .4, 'tin'), (.36, .72, 'dark tin'), (.68, 1, 'teal tin'))): A(sheet('roof', lambda u, v: (lambda t: (-1.25 + 2.5 * t, -.32 + 1.5 * v + .05 * math.sin(i * 2), 2.0 + .25 * t + .1 * v + .016 * math.sin(t * 100) + .012 * i + .03 * math.sin(t * 5 + v * 3)))(a + (b - a) * u), n // 2, 6, mat))
    boards((-.98, .93, .91), (.98, .95, 2.0), 'x', 7, 'old'); B((-.1, .915, 1.35), (.3, .93, 1.7), 'dark tin', .002, ry=-.03); module('pinball', .56, .6, .912, .26, -.1); module('puff', -.72, .48, .912, .25, .12); module('chance', -.24, .42, .912, .25, -.06); module('sprout', -.56, .88, 1.42, .06, 0, .05)
    k = FRAME; globals()['FRAME'] = FRAME @ T((.05, -.34, 2.42)) @ RY(-.075); B((-.85, -.012, -.13), (.85, .012, .13), 'old x', .008); write('RATTLE & SON', .15, 'cream', (0, -.016, .01), 'rattle', wide=1.5); [rod((x, .02, -.3), (x, .02, .05), .012, 'iron') for x in (-.6, .6)]; globals()['FRAME'] = k
    for x, d, pw in ((-.95, .3, 15), (.08, .42, 20), (.98, .34, 15)):      # oil lamps in tins full of nail holes
        top = 2.02 + .1 * x; z = top - d; hang(x, -.22, top, d); A(line([(x, -.22, top), (x, -.22, z + .15)], .002, 'iron', 5)); prof = [(.052, .15 * i / 30) for i in range(31)]; A(pierced(prof, 60, 'tin', lambda i, j, x=x: not (3 < j < 27 and j % 4 < 2 and (i + (j // 4) * 3) % 6 < 2)), x, -.22, z, .3); A(lathe('bottom', [(0, 0), (.052, 0)], 'tin', 30), x, -.22, z); A(ball(.018, 'wick', 16, 1.6), x, -.22, z + .07); light((x, -.22, z + .08), pw, (1, .52, .2), .006); hang_off()
    for x, l, me in ((-.62, .3, lathe('funnel', [(.07, 0), (.072, .006), (.012, .07), (.01, .13)], 'tin', 24)), (-.35, .22, lathe('pan', [(0, 0), (.08, 0), (.095, .03), (.098, .03), (.083, -.004), (0, -.004)], 'dark tin', 30)), (.42, .26, lathe('gear', [(.03, 0), (.075, 0), (.075, .012), (.03, .012), (.03, 0)], 'brass', 12)), (.66, .34, lathe('bell', [(.05, 0), (.045, .01), (.03, .05), (.014, .07), (0, .072)], 'brass', 24))): top = 2.1 + .1 * x; rod((x, -.18, top), (x, -.18, top - l), .0018, 'iron', n=5); A(me, x, -.18, top - l - .02, .4, 1.2 if me.name.startswith(('pan', 'gear')) else 0)
    bottle(-1.0, .2, .91, .8, 'glass'); crate(-1.5, .5, 0, .45, .4, .34, .3); crate(-1.45, .55, .35, .36, .32, .26, -.15); A(lathe('bucket', [(0, 0), (.12, 0), (.16, .28), (.165, .28), (.125, -.004), (0, -.004)], 'tin', 30), 1.45, .15, 0)
def saaz():
    B((-1.4, .02, 0), (1.4, 1.5, .5), 'rose x', .01); B((-1.4, .82, .5), (1.4, 1.5, .84), 'rose x', .01); A(sheet('rug', lambda u, v: (-1.33 + 2.66 * u, *((-.012 - .006 * math.sin(u * 30), .02 + .5 * v / .36) if v < .36 else (-.012 + .83 * (v - .36) / .64, .512))), 60, 50, 'rug2', (1, 1)))
    A(sheet('rug up', lambda u, v: (-1.2 + 2.4 * u, *((.808 - .004 * math.sin(u * 26), .52 + .335 * v / .36) if v < .36 else (.808 + .66 * (v - .36) / .64, .852))), 60, 40, 'rug3', (1, 1))); A(sheet('wall', lambda u, v: (-1.36 + 2.72 * u, 1.47 + .02 * math.sin(u * 24), 2.3 - 1.5 * v), 60, 20, 'rug', (1, 1)))
    A(sheet('runner', lambda u, v: (-1.18 + 2.36 * u, .06 + .7 * v, .52 + .003 * math.sin(u * 40 + v * 9)), 50, 16, 'night cloth')); A(sheet('runner', lambda u, v: (-1.1 + 2.2 * u, .88 + .5 * v, .861 + .003 * math.sin(u * 37 + v * 9)), 50, 16, 'night cloth'))
    for x in (-1.36, 1.36):
        for y in (.03, 1.46): A(lathe('post', [(.045, 0), (.045, .1), (.03, .14), (.034, .5), (.05, .56), (.034, .62), (.028, 1.6), (.045, 1.66), (.03, 1.72), (.03, 2.3), (.045, 2.34), (.03, 2.4), (0, 2.46)], 'rose z', 24), x, y, 0)
    top = lambda u, v: (-1.5 + 3 * u, -.25 + 1.85 * v, 2.34 + .42 * math.sin(math.pi * min(1, max(0, v * .96 + .02))) ** .8 - .07 * math.sin(math.pi * u) * (1 - v) - .03 * abs(math.sin(u * math.pi * 3))); A(sheet('canopy', top, 60, 30, 'saffron'))
    A(sheet('valance', lambda u, v: (lambda p: (p[0], p[1] - .01 - .012 * math.sin(u * 42) * v, p[2] - v * (.15 + .09 * abs(math.sin(u * math.pi * 9)))))(top(u, 0)), 180, 8, 'indigo')); A(line([tuple(Vector(top(i / 180, 0)) - Vector((0, .022, .15 + .09 * abs(math.sin(i / 180 * math.pi * 9))))) for i in range(181)], .006, 'brass', 6))
    B((-.72, -.33, 1.98), (.72, -.3, 2.17), 'rose x', .01); write('SAAZ GHAR', .115, 'bone', (0, -.335, 2.075), 'saaz', wide=1.25); [A(line([(x, -.3, 2.16), (x, -.28, 2.34)], .004, 'brass', 6)) for x in (-.6, .6)]
    module('tabla', -.5, .42, .515, .3, .08); module('bansuri', .42, .36, .515, .32, -.03); module('sitar', -.52, 1.12, .855, .2, .05); module('tanpura', .5, 1.12, .855, .2, -.05)
    for x, y, z, r, pw in ((-1.0, .3, 1.66, .13, 210), (.02, .62, 1.94, .1, 60), (1.0, .26, 1.56, .155, 230)):      # brass full of holes: they throw their pattern on everything
        hang(x, y, 2.5, 2.5 - z); nz, n = 48, 72; prof = [(max(.004, r * math.sin(math.pi * i / nz)) * (1 + .06 * math.sin(3 * math.pi * i / nz)), -r * 1.15 * math.cos(math.pi * i / nz)) for i in range(nz + 1)]
        def there(i, j): a, b = i % 12 - 5.5, (j + (6 if (i // 12) % 2 else 0)) % 12 - 5.5; d = abs(a) + abs(b); return not (3 < j < 44 and d < 2.9)
        A(pierced(prof, n, 'brass', there), x, y, z); A(ball(.022, 'wick', 16, 1.4), x, y, z); light((x, y, z), pw, (1, .55, .2), .003); A(lathe('crown', [(.03, 0), (.045, .01), (.02, .05), (.006, .08), (0, .08)], 'brass', 20), x, y, z + r * 1.1); A(line([(x, y, z + r * 1.1 + .07), (x, y, 2.5)], .003, 'brass', 5)); hang_off()
    A(lathe('tray', [(0, 0), (.15, 0), (.16, .012), (.155, .012), (.148, .004), (0, .004)], 'brass', 40), 1.1, .3, .515); [A(lathe('tea', [(0, 0), (.02, 0), (.017, .03), (.024, .065), (.022, .065), (.015, .03), (.018, .004), (0, .004)], 'glass', 20), 1.1 + a, .3 + b, .52) for a, b in ((-.05, .02), (.05, -.03))]; A(lathe('pot', [(0, 0), (.04, 0), (.055, .04), (.045, .09), (.02, .11), (.022, .12), (.006, .135), (0, .15)], 'brass', 30), 1.09, .39, .52)
    for x, y, t, m in ((-1.12, .3, .3, 'wine cloth'), (1.95, -.1, .6, 'indigo'), (-1.9, .0, -.4, 'wine cloth')): z = .515 if abs(x) < 1.4 else .02; A(ball(.2, m, 40, .36), x, y, z + .07, t, s=(1, 1, 1))
    A(sheet('floor rug', lambda u, v: (-1.1 + 2.2 * u, -1.15 + 1.05 * v, .032 + .006 * math.sin(u * 9 + v * 5)), 40, 30, 'rug3', (1, 1)))
def key(x0, x1, z, h, y, mat, d=.012, t=None):
    """a band of the hammer pattern: one line that turns in on itself, over and over"""
    t = t or h / 7; n = max(1, round((x1 - x0) / (h * 1.15))); w = (x1 - x0) / n; r = lambda a, b, c, e: B((a, y - d, b), (c, y, e), mat, .001)
    for i in range(n): a = x0 + w * i; r(a, z, a + t, z + h); r(a, z + h - t, a + w * .78, z + h); r(a + w * .78 - t, z + t * 2, a + w * .78, z + h); r(a + w * .3, z + t * 2, a + w * .78, z + t * 3); r(a + w * .3, z + t * 2, a + w * .3 + t, z + h - 2 * t); r(a, z, a + w, z + t)
def tenger():
    F, Tp = .74, 1.96; [wheel(.44, x, .18, 'orange x', True, 12) for x in (-.92, .92)]; [wheel(.44, x, 1.5, 'orange x', True, 12) for x in (-.92, .92)]; B((-1.45, .3, .52), (1.45, 1.55, .62), 'old x'); B((-1.5, .24, .62), (1.5, 1.62, F), 'orange x', .01)
    boards((-1.45, 1.56, F), (1.45, 1.6, Tp), 'x', 7, 'orange'); [boards((s * 1.43 - .02, .28, F), (s * 1.43 + .02, 1.58, Tp), 'y', 7, 'orange') for s in (-1, 1)]; B((-1.45, .26, F), (1.45, .3, .98), 'orange x'); [B((s * 1.3 - .15, .26, .98), (s * 1.3 + .15, .3, Tp), 'orange z') for s in (-1, 1)]; B((-1.5, .22, Tp - .1), (1.5, .32, Tp + .04), 'orange x', .01)
    key(-1.36, 1.36, .79, .14, .258, 'brass'); key(-1.4, 1.4, Tp - .075, .09, .218, 'bone'); [B((s * 1.3 - .1, .245, 1.05), (s * 1.3 + .1, .262, 1.78), 'sky z', .004) for s in (-1, 1)]; [A(lathe('boss', [(0, -.014), (.045, -.008), (.052, 0)], 'brass', 30), s * 1.3, .245, z, rx=math.pi / 2 * -1 + math.pi) for s in (-1, 1) for z in (1.16, 1.415, 1.67)]
    B((-1.15, -.06, .945), (1.15, .32, .98), 'orange x', .008); B((-1.2, .28, .96), (1.2, 1.3, .98), 'old x'); A(sheet('mat', lambda u, v: (-1.1 + 2.2 * u, *((-.07, .9 + .09 * v / .1) if v < .1 else (-.07 + .6 * (v - .1) / .9, .986))), 40, 20, 'felt')); [B((-1.08 + .06 * i, .0, .986), (-1.05 + .06 * i, .006, .989), 'string', 0) for i in range(37)]
    bow = lambda a, r=1.52, h=.62: (-r * math.cos(a), Tp + .03 + h * math.sin(a)); A(sheet('roof', lambda u, v: (bow(math.pi * u)[0], .05 + 1.75 * v, bow(math.pi * u)[1]), 60, 16, 'felt')); g = [(-1.46, 0), (1.46, 0)] + [(1.46 * math.cos(math.pi * i / 40), .59 * math.sin(math.pi * i / 40)) for i in range(1, 40)]; o = A(flat([g], .03, 'sky x')); o.matrix_world = FRAME @ T((0, .27, Tp + .04)) @ RX(math.pi / 2)
    o = A(flat([g], .03, 'sky x')); o.matrix_world = FRAME @ T((0, 1.6, Tp + .04)) @ RX(math.pi / 2); A(line([(bow(math.pi * i / 60)[0], .05, bow(math.pi * i / 60)[1]) for i in range(61)], .024, 'orange x')); write('TENGER', .24, 'bone', (0, .245, Tp + .27), 'tenger', wide=1.55)
    for s in (-1, 1): A(line([(s * (1.0 + .125 * (1 - k / 70) * math.cos(.2 + k / 60 * 12)), .245, Tp + .2 + .125 * (1 - k / 70) * math.sin(.2 + k / 60 * 12)) for k in range(61)], .009, 'brass', 8))
    module('band', -.64, .5, .99, .18, .04); module('loom', .24, .52, .99, .18); module('khuur', .89, .48, .99, .18, -.06); light((-.3, .32, 1.78), 7, (1, .6, .3), .05); light((.65, .32, 1.78), 6, (1, .6, .3), .05)
    pole = [(1.95, -.35, 0), (1.97, -.35, 1.0), (1.96, -.36, 2.0), (1.86, -.38, 2.55), (1.62, -.4, 2.76), (1.4, -.42, 2.72)]; A(line(pole, .022, 'old z')); hang(1.4, -.42, 2.72, .6); A(line([(1.4, -.42, 2.72), (1.4, -.42, 2.44)], .004, 'rope', 5)); r = .29      # one large lantern of paper
    A(lathe('lantern', [(.1 + 0 * i, 0) if i == 0 else (max(.1, r * math.sin(math.pi * (.06 + .88 * i / 64)) ** .8 * (1 + .022 * abs(math.sin(i * math.pi / 5.3)))), .62 * i / 64) for i in range(65)], 'paper', 48), 1.4, -.42, 1.8); [A(lathe('ring', [(.085, 0), (.108, 0), (.108, .03), (.085, .03), (.085, 0)], 'black x', 32), 1.4, -.42, z) for z in (1.785, 2.405)]; hang_off(); light((1.4, -.42, 1.66), 26, (1, .5, .2), .2); light((1.1, -.75, 2.1), 8, (1, .5, .2), .25); [A(sheet('ribbon', lambda u, v, k=k: (1.9 + .05 * k + .028 * u + (.03 + .015 * k) * math.sin(v * 6 + k), -.37 - .03 * k - .06 * v, 2.0 - .7 * v - .1 * k), 3, 24, 'khadag')) for k in range(3)]; [B((-.3, -.4 - .02 + .26 * i, 0), (.3, -.18 + .26 * i, .2 + .2 * i), 'orange x', .008) for i in range(0)]
def blackthorn():
    W_, H_ = .62, 2.1; [B((s * W_ - .05, y - .05, 0), (s * W_ + .05, y + .05, H_), 'black z', .008) for s in (-1, 1) for y in (.05, 1.05)]; boards((-W_, 1.05, 0), (W_, 1.08, H_), 'z', 6, 'black'); [boards((s * W_ - .015, .08, 0), (s * W_ + .015, 1.05, H_), 'z', 5, 'black') for s in (-1, 1)]; B((-.5, .3, 0), (.5, .8, .92), 'black z', .01); B((-.56, .24, .92), (.56, .86, .96), 'black x', .008)
    for s in (-1, 1): A(mesh('roof', [(0, -.12, 2.95), (0, 1.2, 2.95), (s * .8, 1.2, 1.98), (s * .8, -.12, 1.98), (0, -.12, 2.9), (0, 1.2, 2.9), (s * .78, 1.2, 1.94), (s * .78, -.12, 1.94)], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 3, 7, 4), (3, 2, 6, 7)], 'black y')); B((-.01, -.14, -.05), (.03, -.1, 1.27), 'black z', x=0, y=0, z=2.94, ry=s * 2.455, s=1)
    A(flat([[(-.62, 0), (.62, 0), (0, .78)]], .02, 'black x')).matrix_world = FRAME @ T((0, .04, 2.08)) @ RX(math.pi / 2); B((-.66, -.02, 1.98), (.66, .03, 2.14), 'black x', .006); write('BLACKTHORN', .085, 'bone', (0, -.025, 2.06), 'blackthorn', wide=1.1)
    for s in (-1, 1): A(sheet('curtain', lambda u, v, s=s: (lambda g: (s * (.58 - (.34 * g) * u), .06 + .03 * math.sin(u * 22) * (1 - .3 * v), 1.97 - 1.9 * v))(1 - .55 * math.sin(math.pi * min(1, v * 1.25)) if v < .8 else 1 - .4 * (1 - v)), 48, 40, 'plaid', (2, 4)))
    A(sheet('cover', lambda u, v: (-.5 + u, *((.235, .7 + .265 * v / .4) if v < .4 else (.235 + .6 * (v - .4) / .6, .967))), 30, 20, 'plaid', (4, 3))); module('pipes', -.06, .5, .97, .2, .05); bottle(.37, .36, .97, .55); candle(.37, .36, .97 + .15, .09, 15); A(lathe('drips', [(.014, 0), (.02, -.03), (.016, -.05)], 'wax', 12), .37, .36, 1.125)
    for s in (-1, 1):
        for k in range(26):
            p = Vector((s * R.uniform(.75, 1.05), R.uniform(0, 1.1), 0)); d = Vector((R.uniform(-.5, .5) + s * .15, R.uniform(-.5, .4), R.uniform(.5, 1.1))).normalized(); pts = [p.copy()]
            for j in range(R.randint(7, 13)): d = (d + Vector((R.uniform(-.5, .5), R.uniform(-.5, .5), R.uniform(-.38, .3)))).normalized(); p = p + d * R.uniform(.07, .12); pts.append(p.copy()); e = d.cross(Vector((R.random(), R.random(), R.random()))).normalized(); A(tube('spike', p, p + e * .05, .0035, .0004, 'thorn', 4)) if j % 1 == 0 else None
            A(line(pts, lambda t: .009 * (1 - t * .75), 'thorn', 5))
def picker():
    boards((-1.15, .08, .76), (1.15, .88, .79), 'x', 5, 'old'); [(rod((x - .2, .12, 0), (x + .12, .2, .76), .02, 'old z'), rod((x + .2, .12, 0), (x - .12, .2, .76), .02, 'old z'), rod((x - .2, .84, 0), (x + .12, .78, .76), .02, 'old z'), rod((x + .2, .84, 0), (x - .12, .78, .76), .02, 'old z')) for x in (-.8, .8)]; A(sheet('cloth', lambda u, v: (-1.2 + 2.4 * u, *((.065 - .02 * math.sin(u * 31) * (1 - v / .25), .55 + .245 * v / .25) if v < .25 else (.065 + .8 * (v - .25) / .75, .797))), 80, 24, 'wine cloth'))
    top = lambda u, v: (-1.5 + 3 * u + .1 * v, -.35 + 2.0 * v, (2.22 - .25 * u) * (1 - v) + (1.15 + .1 * u) * v + .12 * math.sin(math.pi * v) - .1 * math.sin(math.pi * u) * (1 - v) + .015 * math.sin(u * 17 + v * 9)); A(sheet('tarp', top, 50, 40, 'tarp')); rod((-1.48, -.33, 0), (-1.5, -.35, 2.26), .024, 'bark', rough=.1); rod((1.46, -.3, 0), (1.5, -.35, 2.0), .024, 'bark', rough=.1); [A(line(sag((s * 1.5, -.35, 2.2 if s < 0 else 1.97), (s * 2.1, -1.0, .02), .03), .005, 'rope', 6)) for s in (-1, 1)]; [A(line(sag((s * 1.45, 1.65, 1.2), (s * 1.6, 2.3, .02), .03), .005, 'rope', 6)) for s in (-1, 1)]
    z = .8; crate(.72, .62, z, .5, .34, .2, .06); crate(-.1, .68, z, .42, .28, .15, -.08); module('tapper', -.98, .42, z, .3, .15); module('lfo', -.62, .5, z, .28, .04); module('follow', -.1, .6, z + .155, .25, -.03); module('combine', .58, .56, z + .205, .25, .1); module('split', .87, .55, z + .205, .25, -.1); module('scaler', .36, .34, z, .32, -.1)
    for x, y, zz, t, a, b in ((-.8, .17, z, .05, 'THEY KEEP', 'TIME'), (-.12, .3, z, -.04, 'IT', 'LISTENS'), (.82, .3, z, .06, 'THEY', 'SHARE'), (.3, .14, z, -.1, 'IT KNOWS', 'BETTER')):
        k = FRAME; globals()['FRAME'] = FRAME @ T((x, y, zz)) @ RZ(t) @ RX(-.3); B((-.095, -.002, 0), (.095, .002, .1), 'card', 0); write(a, .022, 'ink', (0, -.004, .07), 'rattle', 'label', wide=.16, depth=.001); write(b, .022, 'ink', (0, -.004, .032), 'rattle', 'label', wide=.16, depth=.001); globals()['FRAME'] = k
    # a torch somebody left on, standing on books
    for i, (m, w) in enumerate((('book', .2), ('book2', .18), ('leather', .19))): B((1.0 - w / 2, .18, z + .035 * i), (1.0 + w / 2, .33, z + .035 * i + .032), m, .003, rz=0)
    a, b = Vector((1.06, .24, z + .135)), Vector((.0, .55, z + .18)); d = (b - a).normalized(); rod(a - d * .02, a + d * .14, .016, 'silver'); rod(a + d * .14, a + d * .19, .017, 'silver', .03); A(lathe('glass', [(0, 0), (.027, 0)], 'torch glass', 24)).matrix_world = FRAME @ T(a + d * .191) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); beam(a + d * .2, b, 30, (1, .86, .62), 62); light((-.5, .0, 1.25), 1.6, (1, .8, .55), .1)
    bottle(-.38, .74, z, 1); bottle(-.46, .68, z, .8, 'glass'); A(lathe('horn', [(.01, 0), (.014, .12), (.03, .2), (.075, .26), (.078, .26), (.032, .195), (.016, .12), (.012, 0)], 'brass', 30), 1.02, .72, z); A(line([(.05 * math.cos(t * .5) + .1, .1 + .05 * math.sin(t * .5), z + .006 + t * .0006) for t in range(60)], .004, 'iron', 6))
    crate(-1.7, .3, 0, .5, .42, .36, .2); crate(-1.66, .34, .37, .42, .36, .28, -.25); B((-.3, -.1, 0), (.3, .3, .14), 'leather', .02, x=.5, y=-.45, rz=.3); B((-.3, .28, .1), (.3, .31, .48), 'leather', .02, x=.5, y=-.45, rz=.3); [B((-.25 + .1 * i, -.05, .14), (-.18 + .1 * i, .22, .17 + .02 * (i % 3)), ('book', 'book2', 'card')[i % 3], .004, x=.5, y=-.45, rz=.3) for i in range(5)]
def way():
    """the road the wagons came by: it goes out between two stalls, into the mist"""
    rod((-.72, .5, 0), (-.7, .5, 2.2), .035, 'bark', .03, 10, .1); B((-.72, .47, 1.98), (-.2, .51, 2.02), 'old x'); hang(-.28, .49, 1.98, .2); A(line([(-.28, .49, 1.98), (-.28, .49, 1.86)], .003, 'iron', 5)); jar(-.28, .49, 1.74, 3.5); hang_off()
STALLS = [(levee, 3.7), (rattle, 2.75), (saaz, 3.25), (way, 1.3), (tenger, 3.5), (blackthorn, 2.2), (picker, 3.2)]; PLACES = {}; total = sum(w for _, w in STALLS); angle = math.pi / 2 + total / 2 / ROUND + .03
for build, w in STALLS:
    angle -= w / 2 / ROUND; r = ROUND + {'rattle': -.15, 'blackthorn': .15, 'picker': -.2}.get(build.__name__, 0); turn = {'rattle': .06, 'picker': -.07, 'levee': -.05}.get(build.__name__, 0); FRAME = T((r * math.cos(angle), r * math.sin(angle), 0)) @ RZ(angle - math.pi / 2 + turn); PLACES[build.__name__] = FRAME.copy(); WHO = build.__name__; build(); angle -= w / 2 / ROUND
FRAME = Matrix(); WHO = ''
def tent(w=1.3, h=1.6, d=2.4, mat='tent cloth', power=16, seed=0):
    for s in (-1, 1): A(sheet('tent', lambda u, v, s=s: (s * w * u, d * v, h * (1 - u) - .1 * math.sin(math.pi * v) * (1 - u) - .07 * math.sin(math.pi * u) * math.sin(math.pi * v)), 20, 20, mat)); A(sheet('flap', lambda u, v, s=s: (s * (w * (1 - v) * (.98 - .5 * u * (1 - .8 * v))), -.02 - .05 * math.sin(u * 9) * (1 - v), h * v), 16, 16, mat)); A(line(sag((0, 0 if s < 0 else d, h), (0, -1.1 if s < 0 else d + 1.1, 0), .02), .006, 'rope', 6))
    for s in (-1, 1): [A(line([(s * w, d * v, 0), (s * (w + .35), d * v, -.02)], .004, 'rope', 5)) for v in (.1, .5, .9)]
    A(sheet('back', lambda u, v: ((2 * u - 1) * w * (1 - v), d, h * v), 10, 10, mat)); rod((0, .02, 0), (0, .02, h + .06), .02, 'old z'); jar(-.25, 1.0, .05, power * 2.6); A(tube('bedroll', (-.1, 1.5, .13), (.75, 1.5, .13), .13, .13, 'wine cloth' if seed % 2 else 'indigo', 20, .03)); boots(.95 * w, -.3, .4 + seed)
def boots(x, y, turn=0):
    global FRAME
    keep = FRAME
    for k in (0, 1): FRAME = keep @ T((x, y, 0)) @ RZ(turn + .18 * k) @ T((.14 * k, .03 * k, 0)); A(lathe('boot', [(.05, .05), (.055, .1), (.06, .27), (.064, .28), (.055, .28), (.05, .12), (0, .1)], 'leather', 18)); A(ball(.055, 'leather', 20, .75), 0, -.07, .045, s=(.9, 1.9, 1)); B((-.05, -.17, 0), (.05, .055, .018), 'iron', .004)
    FRAME = keep
def bell():
    """a round tent with somebody in it: only their shadow shows, on the cloth"""
    R0, H0, top, n = 1.75, .75, 2.75, 12; rr = lambda a, k=1: 1 + .022 * abs(math.cos(a * n / 2)) ** .5 * k
    A(sheet('tent', lambda u, v: (lambda a: (R0 * rr(a) * math.cos(a), R0 * rr(a) * math.sin(a), H0 * v))(-math.pi / 2 + .2 + (2 * math.pi - .4) * u), 120, 6, 'bell cloth'))
    A(sheet('tent', lambda u, v: (lambda a, q: ((R0 * 1.05 * q + .03) * rr(a) * math.cos(a), (R0 * 1.05 * q + .03) * rr(a) * math.sin(a), H0 - .03 + (top - H0) * (1 - q) - .16 * math.sin(math.pi * q)))(-math.pi / 2 + (.2 - .17 * v) + (2 * math.pi - (.4 - .34 * v)) * u, 1 - v), 120, 20, 'bell cloth')); rod((0, 0, 0), (0, 0, top + .18), .028, 'old z'); A(ball(.05, 'brass', 20), 0, 0, top + .2)
    for i in range(n): a = 2 * math.pi * (i + .5) / n; A(line(sag((R0 * 1.06 * math.cos(a), R0 * 1.06 * math.sin(a), H0), (2.5 * math.cos(a), 2.5 * math.sin(a), .0), .02, 8), .005, 'rope', 5))
    light((.45, .6, .95), 110, (1, .58, .26), .03)
    x, y = -.62, -.72      # sitting on a box, a mug in the hand
    for q, rad, tall in (((0, 0, .72), .17, 1.5), ((0, -.02, 1.12), .095, 1.25), ((0, .0, .98), .06, 1.2)): A(ball(rad, 'coat', 24, tall), x + q[0], y + q[1], q[2])
    for a, b, r0, r1 in (((.1, 0, .9), (.27, -.02, .66), .05, .042), ((.27, -.02, .66), (.3, -.08, .92), .04, .03), ((-.12, 0, .9), (-.24, -.05, .66), .05, .042), ((-.24, -.05, .66), (-.02, -.14, .62), .04, .03), ((.05, 0, .48), (.36, -.05, .52), .08, .06), ((.36, -.05, .52), (.36, -.05, .05), .055, .04)): A(tube('limb', Vector((x, y, 0)) + Vector(a), Vector((x, y, 0)) + Vector(b), r0, r1, 'coat', 12))
    A(lathe('mug', [(0, 0), (.036, 0), (.038, .08), (0, .08)], 'enamel', 20), x + .32, y - .08, .92); crate(x, y, 0, .4, .4, .42)
    boots(.45, -1.95, .3)
def ger():
    """Tenger's own home: felt on a frame, bands round it, a painted door, a pipe with a little smoke"""
    R0, H0 = 1.75, 1.35; A(sheet('tent', lambda u, v: (lambda a: (R0 * (1 + .006 * math.sin(a * 9)) * math.cos(a), R0 * (1 + .006 * math.sin(a * 9)) * math.sin(a), H0 * v))(-math.pi / 2 + .24 + (2 * math.pi - .48) * u), 96, 6, 'ger felt')); A(sheet('tent', lambda u, v: (lambda a, q: (q * math.cos(a), q * math.sin(a), H0 - .04 + .75 * (1 - q / 1.83) ** .85))(2 * math.pi * u, 1.83 - 1.53 * v), 96, 10, 'ger felt'))
    for z in (.35, .8, 1.22): A(line([(1.765 * math.cos(a), 1.765 * math.sin(a), z) for a in [-math.pi / 2 + .25 + (2 * math.pi - .5) * i / 70 for i in range(71)]], .012, 'rope', 6))
    A(line([(.33 * math.cos(a), .33 * math.sin(a), 2.0) for a in [2 * math.pi * i / 30 for i in range(31)]], .025, 'orange x', 8)); rod((.12, .1, 1.7), (.12, .1, 2.55), .05, 'iron', n=14); B((-.44, -1.82, 0), (.44, -1.7, 1.42), 'orange z', .01); B((-.36, -1.835, .08), (-.01, -1.81, 1.32), 'sky z', .006); B((.01, -1.835, .08), (.36, -1.81, 1.32), 'sky z', .006); [A(ball(.022, 'brass', 14), x, -1.845, .72) for x in (-.05, .05)]; [A(line([(x + .1 * math.cos(t), -1.84, .95 + .1 * math.sin(t)) for t in [2 * math.pi * i / 20 for i in range(21)]], .006, 'brass', 6)) for x in (-.185, .185)]
    light((0, 0, 1.15), 110, (1, .55, .24), .12); light((.62, -2.0, 1.25), 5, (1, .55, .22), .02); rod((.62, -1.72, 1.45), (.62, -2.0, 1.45), .01, 'iron'); hang(.62, -2.0, 1.45, .2); jar(.62, -2.0, 1.24, 5); hang_off(); boots(-.75, -1.95, -.3)
def washing():
    rod((-1.3, 0, 0), (-1.34, 0, 1.95), .025, 'bark', rough=.1); rod((1.3, 0, 0), (1.32, 0, 1.9), .025, 'bark', rough=.1); L_ = sag((-1.34, 0, 1.9), (1.32, 0, 1.86), .12, 24); A(line(L_, .005, 'rope', 5))
    for i, w, h, m in ((3, .5, .7, 'bell cloth'), (9, .34, .5, 'saffron'), (13, .12, .3, 'wine cloth'), (15, .12, .3, 'wine cloth'), (19, .55, .6, 'indigo')): p = L_[i]; A(sheet('wash', lambda u, v: (p.x + w * u, .03 * math.sin(u * 9 + v * 3) * v, p.z - .004 - h * v - .02 * math.sin(u * math.pi)), 14, 10, m))
cloth('tent cloth', '#a06a2c', .5); cloth('green cloth', '#5d6b3c', .45); cloth('bell cloth', '#d2c09a', .5); cloth('ger felt', '#cfc4aa', .3); CAMP = []
def pitch(what, x, y, face, r, **k):
    """a tent at this place, its door turned to `face` (x, y)"""
    global FRAME, WHO
    WHO = 'camp'; FRAME = T((x, y, 0)) @ RZ(math.atan2(y - face[1], x - face[0]) - math.pi / 2); what(**k); FRAME = Matrix(); WHO = ''; CAMP.append((x, y, r))
at = lambda deg, r: (r * math.cos(math.radians(deg)), r * math.sin(math.radians(deg)))
pitch(tent, 5.9, -3.9, (1.5, -2.5), 1.5); CAMP[-1] = (6.9, -4.3, 1.55); pitch(bell, -6.3, -4.1, (-1, -3), 1.95); pitch(ger, *at(47, 9.5), (1.5, 1.5), 1.95); pitch(tent, *at(96, 8.9), (.6, 2), 1.4, w=1.15, h=1.4, d=2.1, mat='green cloth', power=13, seed=1); CAMP[-1] = (*at(97, 9.9), 1.35); pitch(tent, *at(126, 8.3), (-1, 0), 1.4, w=1.2, h=1.5, d=2.2, mat='bell cloth', power=13, seed=2); CAMP[-1] = (*at(127, 9.3), 1.35); pitch(washing, *at(76, 8.9), (1, 0), .0); CAMP.pop(); pitch(tent, *at(203, 8.6), (-2, -3), 1.4, w=1.1, h=1.35, d=2.0, mat='green cloth', power=11, seed=3); CAMP[-1] = (*at(200, 9.5), 1.3)
# one rope from stall to stall, with flags and candles in jam jars: everybody's
corner = {'levee': (1.44, .06, 2.36), 'rattle0': (-.96, .06, 2.02), 'rattle': (.96, .04, 2.26), 'saaz0': (-1.36, .03, 2.44), 'saaz': (1.36, .03, 2.44), 'way0': (-.7, .5, 2.15), 'tenger0': (-1.5, .1, 2.0), 'tenger': (1.5, .1, 2.0), 'blackthorn0': (-.7, 0, 2.1), 'blackthorn': (.7, 0, 2.1), 'picker0': (-1.5, -.35, 2.24)}
for a, b in (('levee', 'rattle0'), ('rattle', 'saaz0'), ('saaz', 'way0'), ('way0', 'tenger0'), ('tenger', 'blackthorn0'), ('blackthorn', 'picker0')):
    p, q = (PLACES[k.rstrip('0')] @ Vector(corner[k]) for k in (a, b)); pts = sag(p, q, .16, 20); A(line(pts, .006, 'rope', 6)); d = (q - p).normalized(); mid = pts[10]
    for i in range(1, 20):
        if i == 10 or i % 2: continue
        o = pts[i]; c = ('wine cloth', 'saffron', 'indigo', 'canvas')[(i // 2) % 4]; A(mesh('flag', [o - d * .05, o + d * .05, o - Vector((R.uniform(-.02, .02), R.uniform(-.02, .02), .14))], [(0, 1, 2)], c))
    hang(*mid, .17); A(line([mid, mid - Vector((0, 0, .1))], .002, 'iron', 5)); jar(mid.x, mid.y, mid.z - .21, 3); hang_off()

# ---------- mist, stars, the little light there is ----------
def mist():
    m = bpy.data.materials.new('mist'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); g, sep, ln, n1, out, v = (N.new('ShaderNode' + k) for k in ('NewGeometry', 'SeparateXYZ', 'VectorMath', 'TexNoise', 'OutputMaterial', 'VolumeScatter')); L.new(g.outputs['Position'], sep.inputs[0])
    flat_ = N.new('ShaderNodeVectorMath'); flat_.operation = 'MULTIPLY'; flat_.inputs[1].default_value = (1, 1, 0); L.new(g.outputs['Position'], flat_.inputs[0]); ln.operation = 'LENGTH'; L.new(flat_.outputs[0], ln.inputs[0]); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.34, .34, .8); L.new(g.outputs['Position'], mp.inputs[0]); n1.inputs['Detail'].default_value = 4; n1.inputs['Scale'].default_value = 1.2; n1.inputs['Distortion'].default_value = .6; L.new(mp.outputs[0], n1.inputs['Vector'])
    def ramp(src, a, b, c, d, kind='SMOOTHSTEP'): r = N.new('ShaderNodeMapRange'); r.interpolation_type = kind; [setattr(r.inputs[k], 'default_value', q) for k, q in (('From Min', a), ('From Max', b), ('To Min', c), ('To Max', d))]; L.new(src, r.inputs['Value']); return r.outputs[0]
    def times(a, b, op='MULTIPLY'): k = N.new('ShaderNodeMath'); k.operation = op; L.new(a, k.inputs[0]); L.new(b, k.inputs[1]); return k.outputs[0]
    far = ramp(ln.outputs['Value'], 5.2, 9.5, .008, .55); high = ramp(sep.outputs[2], .2, 3.9, 1, .0); wisps = ramp(n1.outputs[0], .38, .62, .1, 1.7); L.new(times(times(far, high), wisps), v.inputs['Density']); v.inputs['Color'].default_value = (.86, .92, 1, 1); v.inputs['Anisotropy'].default_value = .35; L.new(v.outputs[0], out.inputs['Volume']); M['mist'] = m; put('market', box('mist', (-16, -16, -.3), (16, 16, 5.2), 'mist'))
mist()
# what the mist catches: every stall keeps a lantern at its back, and the moon is somewhere behind it all
for name, (x, y, z, pw, c) in {'levee': (1.9, 2.1, 1.0, 60, (1, .55, .24)), 'rattle': (-.4, 2.0, .8, 45, (1, .5, .2)), 'saaz': (1.5, 2.3, 1.4, 70, (1, .5, .18)), 'way': (.1, 3.6, 1.1, 60, (1, .6, .3)), 'tenger': (1.7, 2.5, 1.1, 75, (1, .42, .14)), 'blackthorn': (.9, 2.1, .7, 35, (1, .58, .3)), 'picker': (.2, 2.6, .9, 45, (1, .75, .5))}.items(): FRAME = PLACES[name]; light((x, y, z), pw * .3, c, .12)
FRAME = Matrix()
for at, pw in (((7.5, 9, 5.6), 60), ((-10, 4, 5.6), 45)): light(at, pw, (.42, .6, 1), 1.5).visible_glossy = False
def heaven():
    w = bpy.data.worlds.new('night'); scene.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; bg = N['Background']; co = N.new('ShaderNodeTexCoord'); last = None
    def add(a, b): k = N.new('ShaderNodeVectorMath'); k.operation = 'ADD'; L.new(a, k.inputs[0]); L.new(b, k.inputs[1]); return k.outputs[0]
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 3.2; n.inputs['Detail'].default_value = 9; L.new(co.outputs['Generated'], n.inputs['Vector']); d = N.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; d.inputs[1].default_value = Vector((.75, -.35, .42)).normalized(); L.new(co.outputs['Generated'], d.inputs[0]); ab = N.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; L.new(d.outputs['Value'], ab.inputs[0]); mr = N.new('ShaderNodeMapRange'); mr.interpolation_type = 'SMOOTHERSTEP'; mr.inputs['From Max'].default_value = .34; mr.inputs['To Min'].default_value = 1; mr.inputs['To Max'].default_value = 0; L.new(ab.outputs[0], mr.inputs['Value']); pw = N.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 3; L.new(n.outputs[0], pw.inputs[0]); mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L.new(pw.outputs[0], mu.inputs[0]); L.new(mr.outputs[0], mu.inputs[1]); ve = N.new('ShaderNodeVectorMath'); ve.operation = 'SCALE'; ve.inputs[0].default_value = (.17, .17, .24); L.new(mu.outputs[0], ve.inputs['Scale']); last = ve.outputs[0]
    for size_, share, power in ((170, .04, 1.5), (80, .02, 5), (34, .009, 13)):
        vo = N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = size_; L.new(co.outputs['Generated'], vo.inputs['Vector']); r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = 0; r.inputs['From Max'].default_value = share * 1.6; r.inputs['To Min'].default_value = power; r.inputs['To Max'].default_value = 0; L.new(vo.outputs['Distance'], r.inputs['Value']); c = N.new('ShaderNodeVectorMath'); c.operation = 'SCALE'; c.inputs[0].default_value = (.9, .95, 1.1); L.new(r.outputs[0], c.inputs['Scale']); last = add(last, c.outputs[0])
    b = N.new('ShaderNodeVectorMath'); b.operation = 'ADD'; b.inputs[1].default_value = (.0016, .0028, .0075); L.new(last, b.inputs[0]); L.new(b.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1
heaven(); sun('moon', .022, (.55, .72, 1), (-.5, -.3, .8), .05)

# ---------- stills ----------
camera(1.5, 0, 24, 4, 8); cam = scene.camera; W, H = round(1920 * SCALE), round(1080 * SCALE); scene.render.resolution_x, scene.render.resolution_y = W, H; scene.render.film_transparent = False; scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Medium High Contrast'; scene.view_settings.exposure = float(opt('exposure', .6))
scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_mode = 'RGB'; scene.render.image_settings.color_depth = '8'; cy = scene.cycles; cy.samples = SAMPLES; cy.max_bounces = 8; cy.volume_bounces = 1; cy.transparent_max_bounces = 24; cy.sample_clamp_indirect = 3; cy.sample_clamp_direct = 20
for k, v in (('volume_step_rate', 3), ('volume_max_steps', 128), ('use_light_tree', True)):
    if hasattr(cy, k): setattr(cy, k, v)
def look(at, to, lens, stop=8): cam.location = at; cam.rotation_euler = (Vector(at) - Vector(to)).to_track_quat('Z', 'Y').to_euler(); cam.data.lens = lens; cam.data.dof.aperture_fstop = stop; cam.data.dof.focus_distance = (Vector(at) - Vector(to)).length
def before(stall, x, y, z, tx, ty, tz, lens, stop=8): m = PLACES[stall]; look(m @ Vector((x, y, z)), m @ Vector((tx, ty, tz)), lens, stop)
VIEWS = {'arrive': lambda: look((.75, -7.2, 1.56), (.1, 2, 1.85), 21, 11), 'levee': lambda: before('levee', .5, -2.7, 1.5, -.1, .8, 1.3, 23), 'rattle': lambda: before('rattle', -.5, -2.1, 1.5, .0, .5, 1.35, 23), 'saaz': lambda: before('saaz', .55, -2.3, 1.5, -.02, .8, 1.25, 23), 'tenger': lambda: before('tenger', -.7, -2.9, 1.5, .15, .5, 1.4, 22), 'blackthorn': lambda: before('blackthorn', .3, -2.0, 1.5, -.05, .5, 1.3, 24), 'picker': lambda: before('picker', -.5, -1.6, 1.5, .0, .5, 1.0, 24), 'stars': lambda: look((-1.2, -2.6, 1.5), (1.2, 4.5, 4.3), 17, 11), 'camp': lambda: look((-1.5, -6.3, 1.56), (-7, -3.2, 1.3), 22, 11), 'back': lambda: look((.3, 6.6, 1.56), (1.2, 12, 1.2), 20, 11), 'mist': lambda: look((-.6, 3.6, 1.5), (1.4, 11, 1.7), 20, 11), 'seat': lambda: look((-2.7, -1.5, 1.25), (2.6, 2.2, 1.4), 21, 8)}
if opt('page', ''): exec(compile((Path(__file__).parent / 'page.py').read_text(encoding='utf-8'), 'page.py', 'exec')); sys.exit(0)
for name in opt('only', ','.join(VIEWS)).split(','): VIEWS[name](); scene.render.filepath = str(OUT / f'market-{name}.png'); bpy.ops.render.render(write_still=True); say(name)
