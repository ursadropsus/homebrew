"""Builds the pictures of the MUSEUM scene in Blender: a drowned hall of natural history under a broken glass roof.
Iron columns and galleries left and right, a whale's bones hanging in the air, knee-deep water, and on the end wall a tree
of life cut in stone with a row of holes climbing it. A walking tank of our own stands in the middle, and somebody
hides from it behind a pillar. A bow to a famous film
of 1995: hall, tree and machine are drawn anew, nothing is traced.

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P scenes\\museum\\make.py -- [options]
      --samples 128    render quality      --scale 1    0.5 = a quick look      --only hall,figures

hall: the light from all around · hall-s: the sun through the roof · hall-f: the tank's guns · mirror, mirror-s, mirror-f: the same in the water, which is quite still here.
figures.bin: the tank and the runner (figures.py), drawn live by actors.js.
"""
import sys
from pathlib import Path
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).resolve().parents[1])); sys.path.insert(0, str(Path(__file__).resolve().parent))
from blend import *

WIDE, L, TOP, BAY = 25.0, 40.0, 17.0, 6.6
EYE, CAMX = 2.7, -3.2
TANK, SUN, EVERY = (1.0, 25.5), (-.50, -.46, .92), 'hall,figures'

material('brick', (.075, .072, .07), .9, vary=.45, scale=1.1, bump=.35)
material('stone', (.155, .165, .15), .85, vary=.55, scale=.8, bump=.35); material('raw', (.085, .058, .045), .95, vary=.5, scale=7, bump=.6)
material('carved', (.36, .34, .29), .8, vary=.28, scale=.7, bump=.12)
material('iron', (.055, .085, .08), .55, vary=.4, scale=3, metal=.35, bump=.1)
material('rust', (.15, .075, .04), .8, vary=.45, scale=5, bump=.25, metal=.2)
material('bone', (.46, .42, .33), .7, vary=.2, scale=3, bump=.15)
material('seam', (.035, .034, .028), .7)
material('joint', (.06, .062, .066), .4, vary=.2, metal=.6)
material('wood', (.10, .07, .045), .75, vary=.3, scale=3, bump=.2)
glass = material('glass', (.30, .38, .40), .35); glass.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .38
water = material('water', (.004, .010, .011), .025)      # still: what stirs it is drawn live (look.js)

hall = lambda me, *a: put('hall', me, *a)
def polyline(name, pts, r, mat, n=8, layer='hall'):
    for a, b in zip(pts, pts[1:]): put(layer, tube(name, a, b, r, r, mat, n))

# ---------- side walls: brick, columns of iron blocks, two galleries ----------
for s in (-1, 1):
    X = s * WIDE / 2
    hall(box('wall', (min(X, X + s), -8, -1), (max(X, X + s), L + 1, TOP), 'brick'))
    for b in range(-1, int(L / BAY) + 1):
        y = b * BAY + 3; x = X - s * .55; z = -.6
        while z < TOP - .3:                                              # a column built of blocks, no two quite the same
            h = R.uniform(.7, 1.1); w = .42 + R.uniform(-.015, .015)
            hall(box('block', (x - w, y - w, z), (x + w, y + w, min(z + h - .03, TOP)), 'iron')); z += h
        for z in (5.6, 11.6): hall(box('collar', (x - .62, y - .62, z - .22), (x + .62, y + .62, z + .3), 'iron'))
        g = [(X - s * 1.0, y, TOP - 3.0), (X - s * 2.2, y, TOP - 1.1), (X - s * 3.6, y, TOP + .15)]; polyline('bracket', g, .16, 'iron')
        for z in (.8, 6.6):                                              # blind arches with dark doorways between the columns
            hall(box('recess', (min(X, X - s * .16), y + 1.5, z), (max(X, X - s * .16), y + 1.75, z + 3.9), 'stone')); hall(box('recess', (min(X, X - s * .16), y + 4.85, z), (max(X, X - s * .16), y + 5.1, z + 3.9), 'stone'))
            hall(box('lintel', (min(X, X - s * .22), y + 1.3, z + 3.9), (max(X, X - s * .22), y + 5.3, z + 4.2), 'stone'))
    for z in (5.6, 11.6):
        a, b = sorted((X, X - s * 1.9)); hall(box('gallery', (a, -8, z - .16), (b, L, z), 'iron')); xr = X - s * 1.86
        for zz in (z + .12, z + 1.05): hall(tube('rail', (xr, -8, zz), (xr, L, zz), .045, .045, 'iron', 6))
        y = -2.0
        while y < L:
            if R.random() > .05: hall(box('bar', (xr - .02, y - .02, z), (xr + .02, y + .02, z + 1.05), 'iron'))
            y += .34
    hall(box('cornice', (min(X, X - s * .9), -8, TOP - .5), (max(X, X - s * .9), L, TOP), 'iron'))

# ---------- the roof: a barrel of iron and glass, many panes gone ----------
RISE = 6.4; ring = lambda a: (-(WIDE / 2) * math.cos(a), TOP + RISE * math.sin(a)); SEG = 16
for b in range(-1, int(L / BAY) + 2):
    y = min(b * BAY + 3, L); polyline('rib', [(x, y, z) for x, z in (ring(math.pi * i / 24) for i in range(25))], .19, 'iron')
for i in range(1, SEG):
    x, z = ring(math.pi * i / SEG); hall(tube('purlin', (x, -8, z), (x, L, z), .06, .06, 'iron', 6))
y = -8
while y < L:
    polyline('glazing', [(x, y, z) for x, z in (ring(math.pi * i / SEG) for i in range(SEG + 1))], .035, 'iron', 5)
    for i in range(SEG):
        if R.random() < .60:
            (x0, z0), (x1, z1) = ring(math.pi * i / SEG), ring(math.pi * (i + 1) / SEG); hall(mesh('pane', [(x0, y, z0), (x1, y, z1), (x1, y + 1.62, z1), (x0, y + 1.62, z0)], [(0, 1, 2, 3)], 'glass'))
    y += 1.65

# ---------- the end wall and its tree ----------
hall(box('endwall', (-WIDE / 2 - 1, L, -1), (WIDE / 2 + 1, L + 1, TOP + 7), 'brick'))
TW, TH, TZ = 14.6, 18.2, 2.1                                            # the carved panel: width, height, foot
gw, gh = 760, 950; rnd = random.Random(23); segs, tips = [], []
def grow(x, z, a, r, long, depth):
    """a limb: walks on, wavering, gets thinner, and lets others go left and right"""
    n = max(3, int(long / .34)); side = rnd.choice((-1, 1))
    for i in range(n):
        a += rnd.uniform(-.22, .22) + (-.06 * a if depth else -.34 * a - .05 * x)
        nx, nz = x + math.sin(a) * .36, z + math.cos(a) * .36; r1 = r * (1 - (.50 if depth else .80) / n)
        if abs(nx) > TW / 2 - .7 or nz > TH - 1.9: break
        segs.append((x, z, nx, nz, r, r1)); x, z, r = nx, nz, r1
        if depth < 3 and i > (6 if not depth else 2) and rnd.random() < (.50 if not depth else .21):
            side = -side; grow(x, z, a + side * rnd.uniform(.65, 1.15), r * rnd.uniform(.5, .68), (6.6 if not depth else long * .62) * rnd.uniform(.7, 1.05), depth + 1)
    if r > .02: tips.append((x, z, a, depth))
grow(0, 0, 0, 1.25, 16.2, 0)
for a in (-1.25, -.85, .8, 1.3): grow(0, .9, a + math.pi * (0 if abs(a) > 1 else 0), .42, 2.6, 3)              # the lowest limbs
gx, gz = np.meshgrid(np.linspace(-TW / 2, TW / 2, gw, dtype=np.float32), np.linspace(0, TH, gh, dtype=np.float32)); high = np.zeros((gh, gw), np.float32)
warp = (noise(gw, gh, 26, 3) - .5).astype(np.float32) * .16
for x0, z0, x1, z1, r0, r1 in segs:
    m = r0 + .35; i0, i1 = (np.clip(int((v + TW / 2) / TW * gw), 0, gw) for v in (min(x0, x1) - m, max(x0, x1) + m)); j0, j1 = (np.clip(int(v / TH * gh), 0, gh) for v in (min(z0, z1) - m, max(z0, z1) + m))
    X_, Z_ = gx[j0:j1, i0:i1] + warp[j0:j1, i0:i1], gz[j0:j1, i0:i1]; dx, dz = x1 - x0, z1 - z0; u = np.clip(((X_ - x0) * dx + (Z_ - z0) * dz) / (dx * dx + dz * dz), 0, 1)
    side = ((X_ - x0) * dz - (Z_ - z0) * dx) / math.hypot(dx, dz); d = np.hypot(X_ - x0 - u * dx, Z_ - z0 - u * dz); r = r0 + (r1 - r0) * u
    h = np.sqrt(np.clip(r * r - d * d, 0, None)) * .78 + (d < r) * .05
    h -= (d < r) * np.minimum(r * .16, .07) * (.5 + .5 * np.sin(side / np.maximum(r, .05) * 9 + Z_ * 1.1)) # bark: grooves along the limb
    part = high[j0:j1, i0:i1]; np.maximum(part, h, out=part)
high += (noise(gw, gh, 60, 3) - .5) * .035
HOLES = []                                                              # the burst: up the trunk, and it stops short of the crown
for i in range(46):
    v = i / 45; HOLES.append((-2.7 + 2.9 * v + 1.0 * math.sin(v * 7.5) * (1 - v * .6) + rnd.uniform(-.20, .20), 1.0 + 12.4 * v + rnd.uniform(-.14, .14), rnd.uniform(.12, .23)))
for x, z, r in HOLES:
    ang = np.arctan2(gz - z, gx - x); d = np.hypot(gx - x, gz - z) / (r * (1 + .22 * np.sin(ang * 5 + x * 9) + .12 * np.sin(ang * 9 + z)))
    high -= .30 * np.clip(1 - d * .8, 0, 1) ** .6 + .055 * np.exp(-((d - 1.5) / .55) ** 2) * (np.sin(ang * 7 + z * 5) > .1)
v = np.stack([gx, np.full_like(gx, 0) - high, gz], -1).reshape(-1, 3); idx = np.arange(gw * gh).reshape(gh, gw)
me = bpy.data.meshes.new('tree'); q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
me.vertices.add(len(v)); me.vertices.foreach_set('co', v.astype(np.float32).ravel()); me.loops.add(q.size); me.loops.foreach_set('vertex_index', q.ravel().astype(np.int32))
me.polygons.add(len(q)); me.polygons.foreach_set('loop_start', np.arange(0, q.size, 4, dtype=np.int32)); me.update(calc_edges=True); me.materials.append(M['carved']); me.shade_smooth()
hall(me, (0, L - .45, TZ))
# the names on its limbs: a family tree of everything that makes a sound
def words(text, x, z, size, turn=0):
    c = bpy.data.curves.new('name', 'FONT'); c.body = text; c.size = size; c.extrude = .012; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.space_character = 1.15; c.materials.append(M['seam'])
    o = bpy.data.objects.new('name', c); o.location = (x, L - .475, TZ + z); o.rotation_euler = (math.radians(90), turn, 0); scene.collection.objects.link(o); layers['hall'].append(o)
NAMES = 'LITHOPHONA MEMBRANA TYMPANUM CAMPANA CROTALUM FISTULA TIBIA CORNU ORGANUM CHORDA LYRA CITHARA VIELLA CICADA GRILLUS RANA AVES CETACEA LUPUS UNDA CIRCUITUS OSCILLATOR RESONATOR MACHINA AUTOMATON SIMULACRUM'.split()
taken = []
for x, z, a, depth in sorted(tips, key=lambda p: p[1]):
    if not NAMES or z > TH - 1.3: continue
    x2, z2 = x + math.sin(a) * .35, z + math.cos(a) * .30 + .16
    for x2, z2 in ((x2, z2), (x2 + .7, z2 - .5), (x2 - .7, z2 - .5), (x2, z2 + .35), (x2 + .5, z2 - 1), (x2 - .5, z2 - 1)):
        i0, i1, j0, j1 = int((x2 - 1.35 + TW / 2) / TW * gw), int((x2 + 1.35 + TW / 2) / TW * gw), int((z2 - .28) / TH * gh), int((z2 + .28) / TH * gh)
        if abs(x2) < TW / 2 - 2.0 and j0 > 5 and z2 < TH - 1.75 and high[j0:j1, i0:i1].max() < .16 and not any(abs(x2 - p) < 2.9 and abs(z2 - q) < .62 for p, q in taken): break
    else: continue
    taken.append((x2, z2)); words(NAMES.pop(0), x2, z2, .40)
words('VOX HOMINIS', 0, TH - .92, .74)
# its frame: pilasters, an arch over it, a step below
for s in (-1, 1):
    hall(box('pilaster', (s * (TW / 2 + .55) - .5, L - .9, 0), (s * (TW / 2 + .55) + .5, L, TZ + TH - .6), 'stone')); hall(box('capital', (s * (TW / 2 + .55) - .75, L - 1.15, TZ + TH - .6), (s * (TW / 2 + .55) + .75, L, TZ + TH + .1), 'stone'))
hall(box('beam', (-TW / 2 - 1.4, L - .58, TZ + TH + .1), (TW / 2 + 1.4, L, TZ + TH + .8), 'stone'))          # shallow, or its shadow falls on the name at the top
for i in range(7): hall(box('step', (-8.6 - (6 - i) * .32, L - 1.2 - (6 - i) * .55, -.6), (8.6 + (6 - i) * .32, L, i * .30 + .02), 'stone'))

# ---------- pillars to hide behind: stone on a brick core, bitten into ----------
PILLARS = [(s * 6.9, 9.6 + BAY * i) for s in (-1, 1) for i in range(5) if s > 0 or i]
def bitten(name, w, z0, z1, bites, seed):
    """a square pillar with chunks shot out of it: a fine grid all round, pushed in"""
    q = random.Random(seed); n, m = 40, int((z1 - z0) / .075); v = []; f = []
    spots = [(q.uniform(0, 4), q.uniform(z0 + .8, 6.5), q.uniform(.16, .55)) for _ in range(bites)]
    for j in range(m + 1):
        z = z0 + (z1 - z0) * j / m
        for i in range(n * 4):
            e = i / n; k, t_ = int(e), e % 1; c = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; x = c[k][0] * (1 - t_) + c[(k + 1) % 4][0] * t_; y = c[k][1] * (1 - t_) + c[(k + 1) % 4][1] * t_; deep = 0
            for e0, z_, r in spots:
                de = min(abs(e - e0), 4 - abs(e - e0)) * 2 * w; d = math.hypot(de, z - z_) / (r * (1 + .20 * math.sin(e * 23 + z * 5 + z_) + .16 * math.sin(z * 17 - e * 11 + e0 * 9)))
                if d < 1: deep = max(deep, .17 * (1 - d * d) ** .4 + .02 * math.sin(e * 47 + z * 19) * math.sin(z * 31))
            course = .022 if (z / .62) % 1 < .05 else 0; g = 1 - (deep + course) / w; v.append((x * w * g, y * w * g, z))
    for j in range(m):
        for i in range(n * 4): a_, b_ = j * n * 4 + i, j * n * 4 + (i + 1) % (n * 4); f.append((a_, b_, b_ + n * 4, a_ + n * 4))
    far = [max(abs(a_[0]), abs(a_[1])) for a_ in v]
    return mesh(name, v, [(q_, int(sum(far[k] for k in q_) / 4 < w - .075)) for q_ in f], ['stone', 'raw'])
for i, (x, y) in enumerate(PILLARS):
    hall(bitten('pillar', .62, -.6, TOP - .6, (7, 11, 9, 5, 3)[i % 5], i + 3), (x, y, 0)); hall(box('foot', (-.76, -.76, -.6), (.76, .76, .05), 'stone'), (x, y, 0)); hall(box('head', (-.9, -.9, TOP - .9), (.9, .9, TOP - .3), 'stone'), (x, y, 0))
    for _ in range(12):
        c = R.uniform(.05, .24); q = R.uniform(0, 6.3); d = R.uniform(.9, 2.0); hall(box('rubble', (-c, -c * .8, -c * .6), (c, c * .8, c * .6), 'stone'), (x + d * math.cos(q), y + d * math.sin(q), R.uniform(-.10, .06)), (R.uniform(0, 3), R.uniform(0, 3), R.uniform(0, 3)))
# one has fallen: its stump on the left, two pieces of it across the hall. LOW: middle and half of each, for whoever hides behind them
hall(bitten('stump', .62, -.6, 1.3, 14, 40), (-6.9, 9.6, 0)); LOW = [((-1.2, 13.5, .26), (1.75, .60, .62)), ((3.7, 14.9, .22), (1.35, .60, .62))]
for i, (c, h) in enumerate(LOW): hall(bitten('fallen', .61, -h[0], h[0], 7, 50 + i), c, (math.radians(4 * i), math.radians(90), 0))
for c, h in LOW:
    for _ in range(16): q = R.uniform(.05, .20); hall(box('rubble', (-q, -q * .8, -q * .6), (q, q * .8, q * .6), 'stone'), (c[0] + R.uniform(-1.5, 1.5) * h[0], c[1] + R.uniform(-.6, 1.3), R.uniform(-.08, .05)), (R.uniform(0, 3), R.uniform(0, 3), R.uniform(0, 3)))
for s in (-1, 1): hall(box('girder', (s * 6.9 - .35, -8, TOP - .3), (s * 6.9 + .35, L, TOP + .5), 'iron'))

# ---------- a whale's bones, hung along the hall ----------
spine = [Vector((-3.9 + 1.0 * math.sin(i / 30 * 2.2), 12.5 + i * .55, 15.6 + .8 * math.sin(i / 30 * 3.0))) for i in range(31)]
for i, p in enumerate(spine):
    r = .30 * (1 - .75 * max(0, i - 12) / 18); hall(tube('vertebra', p, p + Vector((0, .40, 0)), r, r * .9, 'bone', 10, .06)); hall(tube('spinous', p, p + Vector((0, .1, r * 2.6)), r * .22, r * .12, 'bone', 6))
    for s in (-1, 1): hall(tube('process', p, p + Vector((s * r * 2.6, .1, -.05)), r * .2, r * .1, 'bone', 6))
    if 1 < i < 15:
        big = 1.75 * math.sin((i + 2) / 18 * math.pi) + .35
        for s in (-1, 1): polyline('rib bone', [p + Vector((s * big * math.sin(a) * .92, .25 * a, -big * (1 - math.cos(a)) * .95)) for a in [j * .235 for j in range(12)]], .062, 'bone', 6)
head = spine[0]
for s in (-1, 1):
    polyline('jaw', [head + Vector((s * (.15 + 1.15 * math.sin(a * 1.35)), -4.6 * a / 2.2, -.9 - .35 * math.sin(a * 1.4))) for a in [j * .2 for j in range(12)]], .13, 'bone', 8)
    polyline('skull', [head + Vector((s * (.55 * (1 - j / 11) + .1), -4.4 * j / 11, .15 + .55 * math.sin(j / 11 * 3.0) - .5 * j / 11)) for j in range(12)], .24, 'bone', 10)
for i in (0, 9, 19, 28): hall(tube('wire', spine[i], spine[i] + Vector((0, 0, 9)), .018, .018, 'seam', 5))

# ---------- in the water: cases and plinths of the old exhibition, fallen iron ----------
put('mirror', mesh('water', [(-WIDE, -10, 0), (WIDE, -10, 0), (WIDE, L + 2, 0), (-WIDE, L + 2, 0)], [(0, 1, 2, 3)], 'water'))
for x, y, w, h, tilt in ((-9.3, 17, .9, 1.0, .03), (-8.9, 25, .9, .8, -.05), (7.8, 30, 1.0, .9, .04), (-4.6, 31, .8, .5, .10), (9.4, 13, .8, .7, -.08)):
    hall(box('plinth', (-w, -w * .7, -.6), (w, w * .7, h), 'stone'), (x, y, 0), (tilt, tilt * .6, tilt * 4))
    for a, b in ((-1, -1), (1, -1), (-1, 1), (1, 1)): hall(box('post', (a * w * .92 - .025, b * w * .62 - .025, h), (a * w * .92 + .025, b * w * .62 + .025, h + 1.5), 'iron'), (x, y, 0), (tilt, tilt * .6, tilt * 4))
    hall(box('lid', (-w, -w * .7, h + 1.5), (w, w * .7, h + 1.56), 'iron'), (x, y, 0), (tilt, tilt * .6, tilt * 4))
for i in range(26):
    x, y = R.uniform(-10, 10), R.uniform(8, 34)
    if 11 < y < 27 and abs(x) < 6.2: continue      # they run here
    hall(box('wreck', (-R.uniform(.3, 1.6), -.05, -.05), (R.uniform(.3, 1.6), .05, .05), R.choice(('rust', 'iron', 'wood'))), (x, y, R.uniform(-.02, .10)), (R.uniform(-.2, .2), R.uniform(-.25, .25), R.uniform(0, 3)))

# ---------- haze, light, camera ----------
fog = bpy.data.materials.new('haze'); fog.use_nodes = True; t = fog.node_tree; t.nodes.remove(t.nodes['Principled BSDF'])
vol = t.nodes.new('ShaderNodeVolumePrincipled'); vol.inputs['Density'].default_value = .0055; vol.inputs['Anisotropy'].default_value = .35; vol.inputs['Color'].default_value = (.80, .90, .95, 1)
t.links.new(vol.outputs[0], t.nodes['Material Output'].inputs['Volume']); M['haze'] = fog
haze = hall(box('haze', (-WIDE / 2 + .05, -7, .02), (WIDE / 2 - .05, L - .02, TOP + RISE + .5), 'haze'))
sun('sun', 17, (.90, .96, 1), SUN, .012)
air('air', (.30, .48, .66), .11)
# the glass roof is bright where the water mirrors it, though it lights the hall no more than `air`
t = world.node_tree; bright, mix, path = t.nodes.new('ShaderNodeBackground'), t.nodes.new('ShaderNodeMixShader'), t.nodes.new('ShaderNodeLightPath'); bright.inputs[0].default_value = (.42, .60, .78, 1); lit['air'].append((bright.inputs[1], .55))
t.links.new(path.outputs['Is Glossy Ray'], mix.inputs[0]); t.links.new(t.nodes['Background'].outputs[0], mix.inputs[1]); t.links.new(bright.outputs[0], mix.inputs[2]); t.links.new(mix.outputs[0], t.nodes['World Output'].inputs[0])
for s in (-1, 1): lamp('flash', (TANK[0] + s * 1.7, TANK[1] - 5.6, 2.3), 2600, (1, .62, .30), .25)
camera(EYE, 9, 23, 21, 5.6, CAMX)

if only('hall', EVERY):
    scene.cycles.volume_bounces = 1; water_ = layers['mirror'][0]; shots = {'': ['air'], 's': ['sun'], 'f': ['flash']}
    keep = layers.pop('mirror'); water_.is_holdout = True; render('hall', shots, 99.7); water_.is_holdout = False
    layers['mirror'] = keep; render('mirror', shots, 99.7)
if only('figures', EVERY):
    import figures; place['figures'] = figures.write(HERE / 'figures.bin'); say('figures.bin', (HERE / 'figures.bin').stat().st_size // 1024, 'KB', place['figures']['corners'], 'corners')
flat = lambda p: [round(c, 3) for c in p]
place['pillars'] = [flat(p) for p in PILLARS]; place['low'] = [[flat(c), flat(h)] for c, h in LOW]; place['tank'] = TANK; place['sun'] = SUN; place['hall'] = dict(wide=WIDE, long=L, top=TOP, rise=RISE, bay=BAY)
place['tree'] = dict(foot=TZ, wide=TW, high=TH, y=round(L - .45, 2), burst=[flat(h) for h in HOLES[::3]])
finish()
