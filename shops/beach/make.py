"""FIRST LIGHT on the BEACH: the sixth shop one walks about in (docs/career.md). A small settlement on an east coast, the sun just coming
out of the sea: a surf club with the light cutting under its half-open doors, a milk bar with its tubes still on from the night,
a sound system on the back of an old ute, and a pool in the rocks. Norfolk pines stand black against all of it.

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P shops\\beach\\make.py -- [options]
      --samples 160    render quality      --scale 1    0.5 = a quick look      --only arrive,club,...    which stills (see the end)

Space: metres. One arrives at y = 0 on the grass and looks along +y, east, out to sea. The grass lies at z = 0, the sea at SEA.
Each place is built in a space of its own: x right as one stands before it, y away, z up. Tools are the back alley's and the cathedral's.
"""
from pathlib import Path
SHOPS_ = Path(__file__).resolve().parents[1]
exec(compile((SHOPS_ / 'alley' / 'make.py').read_text(encoding='utf-8').split('for part_ in (')[0], 'alley/make.py', 'exec'))
SEA, SHORE = -2.5, 33.0; WHO = 'beach'
CLUB, MILK, UTE, POOL = T((-7.2, 4.2, 0)), T((4.6, 6.0, 0)) @ RZ(-TURN), T((6.9, 13.1, 0)) @ RZ(-.55), T((-9.6, 27.2, 0))
SUN_A, SUN_UP = math.radians(1.2), math.radians(2.7); SUN = Vector((math.sin(SUN_A) * math.cos(SUN_UP), math.cos(SUN_A) * math.cos(SUN_UP), math.sin(SUN_UP)))

# ---------- materials ----------
def area(at, to, power, colour, w, h=None): d = bpy.data.lights.new('broad', 'AREA'); d.energy = power; d.color = colour; d.shape = 'RECTANGLE'; d.size, d.size_y = w, h or w; o = bpy.data.objects.new('broad', d); o.matrix_world = FRAME @ T(at) @ (Vector(at) - Vector(to)).to_track_quat('Z', 'Y').to_matrix().to_4x4(); o.visible_camera = o.visible_glossy = False; scene.collection.objects.link(o); return o
painted('cream', ('#d8cfb4', '#e6dec6'), ('#6d5d48', '#94836a'), .70, .74); painted('teal', ('#1d5e62', '#2a7377'), ('#4a3a2a', '#8a7055'), .66, .70, .4); painted('mintwood', ('#8fc4ae', '#a6d3bf'), ('#6b5a45', '#a08a6c'), .70, .74, .45); painted('red', ('#a8281c', '#c23a28'), ('#5a4030', '#8a6a50'), .70, .74, .4); painted('bottle', ('#1a4a3e', '#22594a'), ('#3a2c20', '#7a6248'), .70, .74, .4); painted('mustard', ('#d89a22', '#e6ac34'), ('#4a3826', '#8a6c48'), .72, .76, .4); wood('grey', '#4a4640', '#8d877c', .85); wood('honey', '#6e4320', '#b27a42', .3); wood('bark', '#2a221c', '#4a3d33', .95)
stained('slab', '#7b776e', '#8b877d', '#625d54', .8, .7, .25); stained('render', '#dcd8c8', '#e6e2d4', '#c2b9a4', .8, .6, .1); tin('zinc', '#8f9593', '#7a5236', .45, .6); tin('door tin', '#c9c5b6', '#a89a84', .5, .25); material('white', rgb('#e8e5dc'), .5); material('chrome', rgb('#c9ccd0'), .14, metal=1); material('surf red', rgb('#c8281c'), .35); material('surf yellow', rgb('#f2b81c'), .35); material('foamie', rgb('#e9e2cc'), .3); material('navy', rgb('#1b2f4e'), .35); material('ute', rgb('#c9a06a'), .3, .15, 3); material('cushion', rgb('#3a2a20'), .7); material('plastic', rgb('#e4e2da'), .35); material('esky', rgb('#b8302a'), .35); material('feather', rgb('#f4f1ea'), .8); material('crest', rgb('#f0c832'), .7); material('fur', rgb('#4a3a2e'), .95); material('skin', rgb('#2a1c16'), .6); material('sock', rgb('#1a1a1e'), .5); material('gold paint', rgb('#c8a040'), .35, metal=.6); material('frost', rgb('#dfe8ea'), .3)
N, L, b = nodes('pine', rgb('#1e3320'), .75); b.inputs['Sheen Weight'].default_value = .1; material('pine bark', rgb('#4a3a30'), .95, .3, 4, .6); material('blade', rgb('#5d6a34'), .8, .35, .6); material('spinifex', rgb('#a59a62'), .8, .3, 1); material('leaf', rgb('#3d4a30'), .6, .3, 3); material('cone', rgb('#9a7a3a'), .8)
for n_, c_, s_ in (('tube cold', '#dff2e6', 15), ('fridge', '#d8ecff', 3.2), ('pie', '#ffa04a', 7), ('globe', '#ffc27a', 30), ('buoy', '#ff3a20', 20)): glow(n_, c_, s_)
M['wetfoot'] = material('wetfoot', rgb('#2c2924'), .08)
def layered(name, grounds, rough, bump=.6, scale=3.0):
    """ground whose look goes by what is stored at its corners ('kind': red = sand, green = wet)"""
    N, L, b = nodes(name); at = N.new('ShaderNodeAttribute'); at.attribute_name = 'kind'; sp = N.new('ShaderNodeSeparateColor'); L.new(at.outputs['Color'], sp.inputs[0]); cs = [cloudy(N, L, *g, (1, 1, 1), scale * k)[0] for g, k in zip(grounds, (1, .5, .5))]
    def mix(a, b_, f): x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; p, q = [s for s in x.inputs if s.type == 'RGBA'][:2]; L.new(f, x.inputs[0]); L.new(a, p); L.new(b_, q); return [s for s in x.outputs if s.type == 'RGBA'][0]
    L.new(mix(mix(cs[0], cs[1], sp.outputs[0]), cs[2], sp.outputs[1]), b.inputs['Base Color']); r = N.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = rough; L.new(sp.outputs[1], r.inputs['Value']); L.new(r.outputs[0], b.inputs['Roughness'])
    g, co = N.new('ShaderNodeTexNoise'), N.new('ShaderNodeNewGeometry'); g.inputs['Scale'].default_value = 9; g.inputs['Detail'].default_value = 9; L.new(co.outputs['Position'], g.inputs['Vector']); k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; iv = N.new('ShaderNodeMath'); iv.operation = 'SUBTRACT'; iv.inputs[0].default_value = 1; L.new(sp.outputs[1], iv.inputs[1]); L.new(g.outputs[0], k.inputs[0]); L.new(iv.outputs[0], k.inputs[1]); bumpy(N, L, b, k.outputs[0], bump);
layered('ground', (('#2c3318', '#55602c'), ('#a39a84', '#c9c0aa'), ('#4a3a28', '#5f4b34')), (.92, .07)); layered('rock', (('#6d5a42', '#a08660'), ('#3c342a', '#5a4c3a'), ('#241e18', '#3c3024')), (.85, .1), .9, 2.2)
def sea_material():
    N, L, b = nodes('sea', rgb('#06222b'), .06); b.inputs['IOR'].default_value = 1.33; at = N.new('ShaderNodeAttribute'); at.attribute_name = 'kind'; sp = N.new('ShaderNodeSeparateColor'); L.new(at.outputs['Color'], sp.inputs[0]); g = N.new('ShaderNodeNewGeometry'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.5, 1.4, 1); L.new(g.outputs['Position'], mp.inputs[0])
    f = N.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = 2.1; f.inputs['Detail'].default_value = 10; f.inputs['Distortion'].default_value = 1.4; L.new(mp.outputs[0], f.inputs['Vector']); ad = N.new('ShaderNodeMath'); ad.operation = 'ADD'; L.new(f.outputs[0], ad.inputs[0]); L.new(sp.outputs[0], ad.inputs[1]); r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value, r.inputs['From Max'].default_value = .80, 1.02; L.new(ad.outputs[0], r.inputs['Value'])
    fo = N.new('ShaderNodeBsdfDiffuse'); fo.inputs[0].default_value = (.78, .8, .82, 1); mx = N.new('ShaderNodeMixShader'); L.new(r.outputs[0], mx.inputs[0]); L.new(b.outputs[0], mx.inputs[1]); L.new(fo.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], N['Material Output'].inputs[0]); w = N.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = 1.3; w.inputs['Detail'].default_value = 9; w.inputs['Roughness'].default_value = .62; L.new(mp.outputs[0], w.inputs['Vector']); k = N.new('ShaderNodeBump'); k.inputs['Strength'].default_value = .55; k.inputs['Distance'].default_value = .16; L.new(w.outputs[0], k.inputs['Height']); L.new(k.outputs[0], b.inputs['Normal']); L.new(k.outputs[0], fo.inputs['Normal'])
sea_material(); N, L, b = nodes('still water', rgb('#071a1c'), .015); b.inputs['IOR'].default_value = 1.33; b.inputs['Specular IOR Level'].default_value = .8

# ---------- the land ----------
q_ = np.random.default_rng(7); BUMPS = [(q_.uniform(.15, 1.6), q_.uniform(0, 6.28), q_.uniform(0, 6.28)) for _ in range(30)]
bumps = lambda x, y, k=1.0: sum(np.sin((x * np.cos(a) + y * np.sin(a)) * f * k + p) / (1 + f * 1.6) for f, a, p in BUMPS) / 6
def shore(x): return SHORE + 1.1 * np.sin(x * .09 + 1) + .018 * np.maximum(0, x - 12) ** 2 * (x < 70) + 60.0 * (x >= 70) + .03 * np.maximum(0, -x - 16) ** 2          # the bay goes round: the sand comes forward on both sides
def land(x, y):
    """grass, then a dune, then the beach down to the water"""
    s = shore(x); g = s - 17.5; gap = smooth(1.0, 2.6, np.abs(x)); dune = .42 * np.exp(-((y - g) / 2.2) ** 2) * gap * (1 + .5 * bumps(x, y, 1.3)); t = np.clip((y - g - .2) / (s - g), -.0, 1.6); z = -2.45 * (1 - (1 - np.minimum(t, 1)) ** 1.35) - 1.1 * np.maximum(0, t - 1) + dune; rough = .05 * bumps(x, y, 2.5) * smooth(g - 1, g + 2, y); return z + rough + .02 * bumps(x, y) * (1 - smooth(1.5, 3, 4 - np.abs(x)))
def coloured(me, r, g):
    c = np.ones((len(me.vertices), 4), np.float32); c[:, 0] = r.ravel(); c[:, 1] = g.ravel(); c[:, 2] = 0; me.color_attributes.new('kind', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', c.ravel()); return me
def field(name, xs, ys, z, mat, r, g):
    n, m_ = len(xs), len(ys); x, y = np.meshgrid(xs, ys); me = bpy.data.meshes.new(name); i = np.arange(n * (m_ - 1)).reshape(m_ - 1, n)[:, :-1].ravel(); me.from_pydata(np.stack([x, y, z], -1).reshape(-1, 3).tolist(), [], np.stack([i, i + 1, i + n + 1, i + n], -1).tolist()); me.materials.append(M[mat]); me.shade_smooth(); return coloured(me, r, g)
spread = lambda lo, hi, n, p=2.4: (lambda s: np.where(s < 0, -np.abs(s) ** p * abs(lo), np.abs(s) ** p * hi))(np.linspace(-1, 1, n))
def dell(x, y, z):
    """the sand makes room for the shelf of rock: the same outline as in rocks(), a little smaller"""
    rim = (np.abs((x + 10.4) / 6.5) ** 3 + np.abs((y - 28.2) / 6.3) ** 3) + .25 * bumps(x, y, 1.5); return z - (z + 2.9) * smooth(.98, .8, rim)
def ground():
    xs, ys = spread(-95, 120, 620, 2), np.concatenate([np.linspace(-40, -4, 40)[:-1], np.linspace(-4, 42, 460), np.linspace(42, 130, 120)[1:]]); x, y = np.meshgrid(xs, ys); z = land(x, y); s = shore(x); z = dell(x, y, z); g = s - 17.5
    sand = np.clip(smooth(g - 1.6, g + .6, y + .8 * bumps(x, y, 2.2)) + smooth(1.7, 1.1, np.abs(x)) * smooth(g - 3, g - 2, y), 0, 1); wet = smooth(s - 4.6, s - 2.4, y + .9 * bumps(x, y * .3, 1.4)); put('market', field('ground', xs, ys, z + q_.normal(0, .0035, z.shape) * (1 - wet), 'ground', sand, wet))
ground()
def rocks():
    """a shelf of sandstone in steps, and a pool the sea has left in it"""
    xs, ys = np.linspace(-17.4, -3.6, 520), np.linspace(21.6, 35.5, 520); x, y = np.meshgrid(xs, ys); q = np.random.default_rng(3); pts = np.stack([q.uniform(-18, -3, 90), q.uniform(21, 36, 90)], -1); d = np.full(x.shape, 9.0); e = d.copy(); own = np.zeros(x.shape, int)
    for i, (a, b_) in enumerate(pts): k = np.hypot((x - a) * .8 + .25 * bumps(x, y, 2), (y - b_) * 1.3 + .25 * bumps(y, x, 2)); near = k < d; e = np.where(near, d, np.minimum(e, k)); own = np.where(near, i, own); d = np.where(near, k, d)
    step = q.choice([0, .09, .18, .27, .4], 90, p=[.3, .25, .2, .15, .1])[own]; joint = smooth(.16, .0, e - d); rim = (np.abs((x + 10.4) / 6.5) ** 3 + np.abs((y - 28.2) / 6.3) ** 3) + .25 * bumps(x, y, 1.5); z = -1.94 + step + .04 * bumps(x, y, 3) - .07 * joint * (.4 + .6 * smooth(-.3, .4, bumps(y, x, 2.6))) - 1.6 * smooth(.72, 1.12, rim)
    u, v = (x + 10.1) / 3.9, (y - 27.9) / 2.15; p = (np.abs(u) ** 2.6 + np.abs(v) ** 2.6) + .3 * bumps(x, y, 1.9); z = np.where(p < 1.15, np.minimum(z, -2.0 - 1.1 * smooth(1.1, .7, p)), z); z += .006 * np.sin(z * 75)          # the thin beds of the stone
    wet = np.clip(smooth(-1.86, -1.98, z) + smooth(31, 33, y + bumps(x, y)) + .8 * smooth(1.6, 1.1, p), 0, 1); put('market', field('rock', xs, ys, z, 'rock', np.clip(joint + .6 * (step < .05), 0, 1), wet)); put('market', mesh('pool', [(-15, 24.8, -2.1), (-5.4, 24.8, -2.1), (-5.4, 31, -2.1), (-15, 31, -2.1)], [(0, 1, 2, 3)], 'still water'))
rocks()
def waves():
    xs, ys = spread(-210, 260, 640, 1.9), np.concatenate([np.linspace(28, 75, 620), 75 + np.linspace(0, 1, 260)[1:] ** 2 * 700]); x, y = np.meshgrid(xs, ys); off = y - (shore(x) - SHORE) * (1 - smooth(45, 120, y)) * .8; z = np.full(x.shape, SEA); foam = np.zeros(x.shape); q = np.random.default_rng(12)
    for yc, a, w, f in ((34.6, .05, .8, .62), (38.4, .42, 1.1, .55), (44.5, .95, 1.5, .34), (53, .85, 2.3, .0), (63, .7, 2.6, 0), (75, .6, 3, 0), (90, .5, 3.4, 0), (108, .5, 4, 0), (130, .5, 5, 0), (160, .5, 6, 0)):
        c = yc + .9 * np.sin(x * .05 + yc) + .5 * np.sin(x * .17 + yc * 2); t = off - c; much = .55 + .45 * np.sin(x * .045 + yc * 1.7); shape = np.where(t < 0, np.exp(-(t / (w * .5)) ** 2), np.exp(-(t / (w * 1.3)) ** 2)); z += a * much * shape
        if f: k = smooth(-w * 2.6, -w * .2, t) * smooth(w * .25, -.05, t); foam = np.maximum(foam, f * k * (.45 + .55 * smooth(.35, .7, much)))
    z += .05 * bumps(x, y, 1.1) * smooth(36, 46, y); lap = smooth(.9, .0, np.abs(z - land(x, y)) * 6) * (y < 36); foam = np.maximum(foam, .6 * lap); rx = smooth(5.2, 1.2, np.hypot((x + 10) * .55, y - 34.6)); foam = np.maximum(foam, .55 * rx); put('market', field('sea', xs, ys, z, 'sea', foam, foam * 0)); put('market', mesh('far sea', [(-3000, 700, SEA), (3000, 700, SEA), (3000, 5000, SEA), (-3000, 5000, SEA)], [(0, 1, 2, 3)], 'far sea'))
material('far sea', rgb('#0a2026'), .22); waves()
def headland(cx, cy, long, wide, tall, seed, turn=0):
    """a point of land running out into the sea: cliffs, and scrub on top"""
    u, v = np.meshgrid(np.linspace(-1, 1, 240), np.linspace(-1, 1, 110)); q = bumps(u * 12 + seed, v * 9, 1.4); r = np.abs(u) ** 2.4 + np.abs(v) ** 2.2 + .16 * q; z = SEA - 1 + (tall + 2) * (.55 * smooth(1.02, .86, r + .12 * bumps(u * 30, v * 20 + seed)) + .45 * smooth(.95, .1, r)) * (.38 + .62 * smooth(1.0, -.5, u + .22 * np.sin(u * 7 + seed))) + 1.5 * q * smooth(.95, .6, r); z = z + .35 * np.sin(z * 2.1) * smooth(1.05, .9, r); c, s = math.cos(turn), math.sin(turn); X, Y = u * long, v * wide; me = bpy.data.meshes.new('headland'); n = 240; i = np.arange(n * 109).reshape(109, n)[:, :-1].ravel(); me.from_pydata(np.stack([cx + X * c - Y * s, cy + X * s + Y * c, z], -1).reshape(-1, 3).tolist(), [], np.stack([i, i + 1, i + n + 1, i + n], -1).tolist()); me.materials.append(M['rock']); me.shade_smooth(); put('market', coloured(me, smooth(.5, .9, r), np.zeros(r.shape))); return lambda a, b_: (cx + a * long * c - b_ * wide * s, cy + a * long * s + b_ * wide * c, z[int((b_ + 1) / 2 * 109), int((a + 1) / 2 * 239)])
LEFT = headland(-92, 128, 62, 24, 17, 2, .22); x_, y_, z_ = LEFT(.62, 0)
inner(T((x_, y_, z_ - .5)), lambda: (A(lathe('light', [(0, 0), (2.3, 0), (1.5, 9.6), (2.0, 9.7), (2.0, 10), (1.1, 10), (1.1, 12), (1.5, 12), (.3, 13.1), (0, 13.6)], 'white', 28)), A(lathe('lens', [(0, 10.3), (.8, 10.4), (.8, 11.8), (0, 11.9)], 'globe', 16)), light((0, 0, 11), 900, (1, .8, .5), .4)))

# ---------- what grows here ----------
def bough(seed):
    """one branch of a Norfolk pine, 1 m long: a cord with cords in two rows, all of them turning up at their ends"""
    q = np.random.default_rng(seed); v, f = [], []
    def cord(pts, r0, r1):
        pts = [Vector(p) for p in pts]; b0 = len(v); n = 4
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); s = d.cross(Vector((0, 0, 1))).normalized(); t = d.cross(s); r = r0 + (r1 - r0) * i / (len(pts) - 1); v.extend(p + (s * math.cos(a) + t * math.sin(a)) * r for a in (0, 1.571, 3.142, 4.712))
        f.extend((b0 + i * n + k, b0 + i * n + (k + 1) % n, b0 + (i + 1) * n + (k + 1) % n, b0 + (i + 1) * n + k) for i in range(len(pts) - 1) for k in range(n))
    spine = lambda t: Vector((t, .02 * math.sin(t * 5 + seed), -.05 * math.sin(t * 3.1) + .15 * t ** 3)); cord([spine(t) for t in np.linspace(0, 1, 9)], .012, .006)
    for i in range(96):
        t = .12 + .87 * i / 95; s = 1 if i % 2 else -1; l = (.30 * (1 - .72 * t) + .03) * q.uniform(.7, 1.2); p = spine(t); cord([p + Vector((l * .62 * k, s * l * k, l * .5 * k * k - .02 * k)) for k in (0, .35, .7, 1)], .0085, .004)
    return mesh('bough', v, f, 'pine')
BOUGHS = [bough(i) for i in range(4)]
def pine(x, y, tall, seed, z=None, first=.16):
    """rings of four to six level branches round one straight trunk, each ring shorter than the one below"""
    q = np.random.default_rng(seed); z = float(land(np.array(x), np.array(y))) if z is None else z; lean = q.uniform(-.012, .012, 2); at = lambda h: Vector((x + lean[0] * h, y + lean[1] * h, z + h)); put('market', line([at(h) for h in np.linspace(-.3, tall, 14)], lambda t: (.022 * tall + .03) * (1 - t) ** .85 + .015, 'pine bark', 12)); h = tall * first; turn = q.uniform(0, 6)
    while h < tall - .15:
        k = h / tall; l = tall * .215 * (1 - k) ** .78 * q.uniform(.86, 1.1) + .12; n = int(q.choice([4, 5, 5, 5, 6])); turn += q.uniform(.3, .9)
        for i in range(n):
            if k < .3 and q.random() < .16: continue
            o = put('market', BOUGHS[int(q.integers(4))]); s = l * q.uniform(.86, 1.1); o.matrix_world = T(at(h + q.uniform(-.05, .05))) @ RZ(turn + 6.283 * i / n + q.uniform(-.14, .14)) @ RY(.10 - .32 * k + q.uniform(-.05, .05)) @ Matrix.Diagonal((s, s * (1.0 + .25 * k), s, 1))
        h += (.052 * tall * (1 - k) ** .7 + .16) * q.uniform(.85, 1.15)
TREES = ((5.2, 17.0, 16), (-12.6, 13.4, 19), (12.6, 14.2, 21), (-17.5, 10.8, 17), (18, 15.6, 18), (24, 18.5, 22), (30.5, 21.5, 19), (37, 26.5, 23), (43, 32, 18), (49, 39, 22), (54, 46, 20), (59, 54, 23), (-24, 14, 21), (13.5, -2, 20), (-15, -3, 22))
for i, (x, y, t) in enumerate(TREES): pine(x, y, t, i + 20)
def tuft(mat, n, tall, wide, seed, droop=.5):
    q = np.random.default_rng(seed); v, f = [], []
    for _ in range(n):
        a, r, h, l = q.uniform(0, 6.283), wide * q.uniform(0, 1) ** .5, tall * q.uniform(.55, 1.1), q.uniform(.1, 1) * droop; c, s = math.cos(a), math.sin(a); w = .0022 + tall * .006; b0 = len(v)
        for t in (0, .5, 1): px = r + h * l * t * t; zz = h * (t - .35 * l * t * t); ww = w * (1 - t * .9); v += [(px * c - ww * s, px * s + ww * c, zz), (px * c + ww * s, px * s - ww * c, zz)]
        f += [(b0, b0 + 1, b0 + 3, b0 + 2), (b0 + 2, b0 + 3, b0 + 5, b0 + 4)]
    return mesh('tuft', v, f, mat)
LAWN, WILD = [tuft('blade', 46, .07, .11, i, .9) for i in range(4)], [tuft('spinifex', 60, .62, .09, i + 9, .9) for i in range(4)]
def paved(x, y): return abs(x) < 1.75 and y < 15.5 or -11.6 < x < -2.7 and 1.3 < y < 13.4 or 1.5 < x < 10.4 and 1.9 < y < 10
def grow():
    q = np.random.default_rng(8)
    r, a = 30 * q.random(15000) ** .72, q.uniform(0, 6.283, 15000); X, Y = r * np.cos(a), 5 + r * np.sin(a) * .8; Z, S_ = land(X, Y), shore(X)
    for x, y, z, s in zip(X, Y, Z, S_):
        if paved(x, y) or y > s - 18.6 or -8 < y < -3: continue
        o = put('market', LAWN[int(q.integers(4))]); o.location = (x, y, z); o.rotation_euler = (0, 0, q.uniform(0, 6)); o.scale = (q.uniform(.8, 1.5),) * 3
    for _ in range(1500):
        x = q.uniform(-30, 34); y = float(shore(np.array(x))) - 17.4 + q.normal(0, 1.5)
        if abs(x) < 1.35: continue
        o = put('market', WILD[int(q.integers(4))]); o.location = (x, y, float(land(np.array(x), np.array(y))) - .02); o.rotation_euler = (0, 0, q.uniform(0, 6)); o.scale = (q.uniform(.4, .95) * (.6 if -11.5 < x < -2.6 else 1),) * 3
def banksia(x, y, k, seed):
    """a crooked small tree of the dunes, its flowers like bottle brushes"""
    q = np.random.default_rng(seed); z = float(land(np.array(x), np.array(y))); leaf = mesh('leaf', [(0, -.011, 0), (.05, -.016, .004), (.11, 0, 0), (.05, .016, .004), (0, .011, 0)], [(0, 1, 2, 3, 4)], 'leaf')
    def limb(p, d, l, r, deep):
        pts = [Vector(p)]
        for _ in range(5): d = (d + Vector(q.normal(0, .22, 3)) + Vector((-.03, -.05, .05))).normalized(); pts.append(pts[-1] + d * l / 5)
        put('market', line(pts, lambda t: r * (1 - .5 * t), 'pine bark', 7))
        if deep: [limb(pts[int(q.integers(3, 6))], (d + Vector(q.normal(0, .65, 3))).normalized(), l * q.uniform(.55, .8), r * .55, deep - 1) for _ in range(3)]
        else:
            tip = pts[-1]
            for _ in range(46): o = put('market', leaf); a = Vector(q.normal(0, 1, 3)).normalized(); a.z = a.z * .6 + .25; o.location = tip - d * q.uniform(0, l * .5) + a * .03; o.rotation_euler = a.to_track_quat('X', 'Z').to_euler(); o.scale = (q.uniform(.8, 1.5) * k,) * 3
            if q.random() < .4: put('market', lathe('flower', [(0, 0), (.028, .005), (.034, .05), (.032, .1), (0, .13)], 'cone', 12), tip)
    for _ in range(3): limb((x, y, z - .05), Vector((q.normal(0, .5), q.normal(-.1, .4), 1)).normalized(), 1.15 * k, .05 * k, 2)
say('land', len(scene.objects))

# ---------- paths ----------
def paths():
    q = np.random.default_rng(2)
    for i in range(12): [B((x0 + .006, -4 + 1.5 * i + .006, -.08), (x0 + 1.5 - .006, -4 + 1.5 * i + 1.494, .025 + q.uniform(-.004, .004)), 'slab', .008) for x0 in (-1.5, 0)]
    for i in range(6): [B((-11.4 + 1.48 * i + .006, y0 + .006, -.08), (-11.4 + 1.48 * i + 1.474, y0 + 1.42, .022 + q.uniform(-.004, .004)), 'slab', .008) for y0 in (1.35, 2.78)]
    for i in range(5): [B((x0 + .006, 2.2 + 1.5 * i, -.08), (x0 + 1.49, 2.2 + 1.5 * i + 1.49, .022 + q.uniform(-.004, .004)), 'slab', .008) for x0 in (1.52, 3.02)]
    n = 46; z = lambda y: .03 + min(0.0, float(land(np.array(0.), np.array(y))) + .06) if y > 15 else .03
    for i in range(n): y = 14.0 + i * .145; B((-.82, y, z(y) - .035), (.82, y + .132, z(y) + q.uniform(0, .006)), 'grey x', .006)
    for s in (-1, 1):
        ys = np.linspace(14.1, 20.5, 5); [rod((s * .88, y, z(y) - .5), (s * .88, y, z(y) + .95), .045, 'grey z') for y in ys]; A(line([(s * .88, y, z(y) + .92) for y in ys], .035, 'grey y', 8)); [A(line([(s * .88, y, z(y) + h) for y in np.linspace(14.1, 20.5, 14)], .006, 'rope', 5)) for h in (.35, .63)]
def soles():
    """somebody has just been in"""
    for i in range(15):
        y = 15.4 - i * .62; x = -.25 - .012 * i * i + (.09 if i % 2 else -.09); k = max(.25, 1 - i * .05); turn = math.atan2(.024 * i, 1) + .0
        def go(): A(flat([[(x_ * k ** .4, y_) for x_, y_ in [(.0, -.125), (.033, -.11), (.036, -.07), (.026, -.02), (.041, .04), (.046, .075), (.03, .1), (-.02, .105), (-.045, .08), (-.046, .04), (-.03, -.03), (-.034, -.08), (-.027, -.112)]]], .0012, 'wetfoot')); [A(lathe('toe', [(0, 0), (.011 - .0012 * j, 0)], 'wetfoot', 10), -.033 + .018 * j, .125 - .002 * j * j, .0008) for j in range(5)]
        inner(T((x, y, .031)) @ RZ(turn + math.pi) @ Matrix.Diagonal((1 if i % 2 else -1, 1, 1, 1)), go)
LOGS = [(x, -6.2) for x in np.arange(-18.4, 30, 1.6) if abs(x) > 1] + [(s, y) for s in (-18.9, 29.7) for y in np.arange(-4.8, 14.5, 1.6)]      # low posts of pine round the grass: this far and no further
paths(); soles(); [rod((x, y, float(land(np.array(x), np.array(y))) - .2), (x, y, float(land(np.array(x), np.array(y))) + .62 + .03 * math.sin(x * 9 + y * 5)), .09, 'grey z') for x, y in LOGS]
for part_ in ('places.py',): exec(compile((Path(__file__).parent / part_).read_text(encoding='utf-8'), part_, 'exec')); say(part_, len(scene.objects))

# ---------- first light ----------
def sky():
    """a picture all round: night above, a seam of fire where the sun is, thin cloud lit from below"""
    w, h = 3072, 1536; u, v = (np.arange(w) + .5) / w, (np.arange(h) + .5) / h; a = -(u - .5) * 2 * math.pi; e = (v - .5) * math.pi; A_, E = np.meshgrid(a, e); d = np.stack([np.cos(E) * np.cos(A_), np.cos(E) * np.sin(A_), np.sin(E)], -1); s = np.clip(d @ np.array(SUN), -1, 1); el = np.maximum(np.degrees(E), 0); az = np.degrees(np.arccos(np.clip((d[..., 0] * SUN.x + d[..., 1] * SUN.y) / np.maximum(np.hypot(d[..., 0], d[..., 1]), 1e-6) / math.hypot(SUN.x, SUN.y), -1, 1)))
    c = lambda *k: np.array(k); near = np.exp(-(az / 46) ** 2)[..., None]; wide = np.exp(-(az / 95) ** 2)[..., None]; f = lambda k: np.exp(-el / k)[..., None]; out_ = c(.0085, .017, .046) + c(.018, .040, .075) * f(22) * (.45 + .55 * wide) + c(.10, .062, .075) * f(11) * (.35 + .65 * wide) + c(.52, .165, .060) * f(5.0) * near + c(1.35, .42, .07) * f(1.9) * near ** 1.6 + c(.06, .032, .05) * np.exp(-((el - 9) / 6) ** 2)[..., None] * (1 - wide)
    out_ += c(3.2, 1.15, .24) * (np.exp(-(1 - s) * 900) * .8)[..., None]; px = d[..., 0] / (d[..., 2] + .06), d[..., 1] / (d[..., 2] + .06); rng = np.random.default_rng(5); n = np.zeros(out_.shape[:2]); amp = 1.0
    for o in range(6):
        for _ in range(4): k = .55 * 1.9 ** o * rng.uniform(.7, 1.3); t = rng.normal(0, .42); n += amp * np.sin((px[0] * math.sin(t) * .55 + px[1] * math.cos(t)) * k + rng.uniform(0, 6.28) + 1.3 * np.sin(px[0] * k * .31 + rng.uniform(0, 6))) / 4
        amp *= .62
    global CLOUD; CLOUD = cloud = smooth(.12, .95, n) * smooth(.8, 5, el) * smooth(60, 24, el); lit_ = np.exp(-el / 13)[..., None] * (near * .9 + .1 * wide); col = c(.020, .022, .040) + c(1.25, .34, .15) * lit_ * .62 + c(.16, .07, .10) * f(16) * wide; out_ = out_ * (1 - .82 * cloud[..., None]) + col * cloud[..., None]; bank = smooth(.9, .25, el + .10 * np.sin(A_ * 21) + .07 * np.sin(A_ * 53 + 1))[..., None] * .55; out_ = out_ * (1 - bank) + c(.16, .055, .05) * bank
    st = rng.random((h, w)) > .99982; out_ += (st * smooth(18, 50, el) * (1 - cloud) * rng.random((h, w)) ** 2 * .9)[..., None]; im = bpy.data.images.new('sky', w, h, float_buffer=True); im.colorspace_settings.name = 'Linear Rec.709'; o = np.ones((h, w, 4), np.float32); o[..., :3] = out_; im.pixels.foreach_set(o.ravel()); im.pack(); return im
FRAME = Matrix()
BUSHES = ((3.0, 16.4, .9), (-2.3, 16.1, .8), (10.5, 17.2, 1.2), (-12.6, 16.5, 1.2), (15.5, 17.8, 1.1))
for i, (x, y, k) in enumerate(BUSHES): banksia(x, y, k, i + 3)
FRAME = Matrix(); grow(); say('grass'); w_ = bpy.data.worlds.new('dawn'); scene.world = w_; w_.use_nodes = True; N, L = w_.node_tree.nodes, w_.node_tree.links; bg = N['Background']; tx = N.new('ShaderNodeTexEnvironment'); tx.image = sky(); L.new(tx.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = float(opt('sky', 1))
d_ = bpy.data.lights.new('sun', 'SUN'); d_.energy = float(opt('sun', 3.2)); d_.color = (1, .50, .23); d_.angle = .010; SUNLIGHT = bpy.data.objects.new('sun', d_); SUNLIGHT.matrix_world = SUN.to_track_quat('Z', 'Y').to_matrix().to_4x4(); scene.collection.objects.link(SUNLIGHT)
glow('sun disc', '#ffb35a', 260); DISC = A(lathe('disc', [(0, 0), (1, 0)], 'sun disc', 48)); DISC.matrix_world = T(SUN * 2600) @ SUN.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Scale(2600 * math.tan(math.radians(.34)), 4); DISC.visible_diffuse = DISC.visible_shadow = False
for o in scene.objects:
    if o.type == 'LIGHT' and o.data.type in ('POINT', 'SPOT'): o.visible_glossy = False
m = bpy.data.materials.new('air'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); v_, o_ = N.new('ShaderNodeVolumeScatter'), N.new('ShaderNodeOutputMaterial'); v_.inputs['Density'].default_value = float(opt('air', .009)); v_.inputs['Anisotropy'].default_value = .55; L.new(v_.outputs[0], o_.inputs['Volume']); M['air'] = m; inner(CLUB, lambda: A(box('air', (-3.95, .1, .04), (3.95, 7.7, 3.2), 'air')))

# ---------- stills ----------
camera(1.5, 0, 24, 4, 8); cam = scene.camera; W, H = round(1920 * SCALE), round(1080 * SCALE); scene.render.resolution_x, scene.render.resolution_y = W, H; scene.render.film_transparent = False; scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Medium High Contrast'; scene.view_settings.exposure = float(opt('exposure', .6))
scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_mode = 'RGB'; scene.render.image_settings.color_depth = '8'; cy = scene.cycles; cy.samples = SAMPLES; cy.max_bounces = 8; cy.volume_bounces = 0; cy.transparent_max_bounces = 24; cy.sample_clamp_indirect = 3; cy.sample_clamp_direct = 20
for k, v in (('volume_step_rate', 4), ('volume_max_steps', 64), ('use_light_tree', True)):
    if hasattr(cy, k): setattr(cy, k, v)
def look(at, to, lens, stop=8): cam.location = at; cam.rotation_euler = (Vector(at) - Vector(to)).to_track_quat('Z', 'Y').to_euler(); cam.data.lens = lens; cam.data.dof.aperture_fstop = stop; cam.data.dof.focus_distance = (Vector(at) - Vector(to)).length; cam.data.clip_end = 6000
def before(m, x, y, z, tx, ty, tz, lens, stop=8): look(m @ Vector((x, y, z)), m @ Vector((tx, ty, tz)), lens, stop)
if opt('page', ''): exec(compile((Path(__file__).parent / 'page.py').read_text(encoding='utf-8'), 'page.py', 'exec')); sys.exit(0)
VIEWS = {'arrive': lambda: look((.5, -5.6, 1.65), (-.05, 16, 3.4), 18, 11), 'club': lambda: before(CLUB, 1.0, -1.1, 1.65, -.35, 6, 1.25, 17, 9), 'bench': lambda: before(CLUB, .2, 1.1, 1.55, 1.9, 4.2, 1.0, 23, 6), 'milk': lambda: before(MILK, -.15, -3.9, 1.5, .2, 2, 1.2, 18, 9), 'counter': lambda: before(MILK, .2, .55, 1.62, .0, 2.6, 1.05, 20, 6), 'ute': lambda: look((1.3, 9.7, 1.55), (5.1, 13.4, 1.5), 20, 9), 'pool': lambda: look((-4.3, 22.4, .1), (-10, 30, -1.55), 20, 9), 'back': lambda: look((1.2, 25.6, .35), (-1.6, 8, 2.7), 18, 11), 'roos': lambda: look((26.0, 5.6, .62), (21.7, 15, 1.9), 26, 9), 'pines': lambda: look((7.5, 20.5, .9), (34, 42, 6), 24, 11)}
for name in opt('only', ','.join(VIEWS)).split(','): VIEWS[name](); scene.render.filepath = str(OUT / f'beach-{name}.png'); bpy.ops.render.render(write_still=True); say(name)
