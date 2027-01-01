"""THE BACK ALLEY under the CITY BALCONY: the third shop one walks about in (docs/career.md). A narrow wet alley, dark, with one
place in it that glows: Pokko's junk shop. Across from it Depot 44's cage, a noodle counter, and shut doors other makers can move into.

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P shops\\alley\\make.py -- [options]
      --samples 160    render quality      --scale 1    0.5 = a quick look      --only arrive,pokko,...    which stills (see the end)

      --page light         what the page needs: shapes and light (page.py). To try something out: --samples 8 --map 1024; only where the modules stand: --spots 1

Space: metres. One arrives at y = 0 and looks along +y; the alley is 3.2 m wide, Pokko is on the left, the Depot on the right.
Every pocket is built in a space of its own (FRAME): x right as one stands before it, y away from the alley, z up, its front at y = 0.
Tools and materials are the night market's (the first half of shops/market/make.py).
"""
from pathlib import Path
exec(compile((Path(__file__).resolve().parents[1] / 'market' / 'make.py').read_text(encoding='utf-8').split('# ---------- the ground, trodden')[0], 'market/make.py', 'exec'))
TURN = math.pi / 2; WIDE = 1.6; POKKO = T((-WIDE, 7.2, 0)) @ RZ(TURN); DEPOT = T((WIDE, 8.9, 0)) @ RZ(-TURN); NOODLE = T((WIDE, 4.0, 0)) @ RZ(-TURN)
CORAL, BUTTER, MINT, SKY, CREAM, PLUM, PINK, LILAC = '#ff6f5c', '#ffc928', '#38c98b', '#5cc0ee', '#fff0d8', '#4a2440', '#ff5c8a', '#a98cf0'

# ---------- materials ----------
for n, c, r in (('coral', CORAL, .3), ('butter', BUTTER, .3), ('mint', MINT, .3), ('skyblue', SKY, .3), ('creamy', CREAM, .32), ('plum', PLUM, .35), ('pinky', PINK, .3), ('lilac', LILAC, .3), ('putty', '#b9ae94', .5), ('grey', '#77787a', .5), ('black plastic', '#131214', .35), ('rubber', '#1a1918', .8), ('army', '#4d5236', .6), ('army2', '#2e3a36', .55), ('hazard', '#d9591c', .5), ('steel', '#8b8f92', .35)): material(n, rgb(c), r, .12, 5, 0, .8 if n == 'steel' else 0)
def stained(name, a, b_, c='#0c0d0e', rough=.8, scale=1.1, bump=.5):
    """a wall with the rain of many years on it: dark runs down"""
    N, L, b = nodes(name, rough=rough); p, h = cloudy(N, L, a, b_, (1, 1, 1), scale); r, _ = cloudy(N, L, '#000000', '#ffffff', (3.4, 3.4, .22), 1.3, .5, .78, .3); x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; i, j = [s for s in x.inputs if s.type == 'RGBA'][:2]; L.new(r, x.inputs[0]); L.new(p, i); j.default_value = (*rgb(c), 1); L.new([s for s in x.outputs if s.type == 'RGBA'][0], b.inputs['Base Color']); g, k = cloudy(N, L, '#000000', '#ffffff', (1, 1, 1), 14); bumpy(N, L, b, k, bump)
def tiled(name):
    """small glazed tiles, a few gone dull, dirt in the joints"""
    N, L, b = nodes(name, rough=.3); co, sp, cm, k, r, mx = (N.new('ShaderNode' + q) for q in ('TexCoord', 'SeparateXYZ', 'CombineXYZ', 'TexBrick', 'MapRange', 'Mix')); L.new(co.outputs['Object'], sp.inputs[0]); ad = N.new('ShaderNodeMath'); L.new(sp.outputs[0], ad.inputs[0]); L.new(sp.outputs[1], ad.inputs[1]); L.new(ad.outputs[0], cm.inputs[0]); L.new(sp.outputs[2], cm.inputs[1]); L.new(cm.outputs[0], k.inputs['Vector'])
    for q, v in (('Scale', 1), ('Brick Width', .2), ('Row Height', .1), ('Mortar Size', .004), ('Mortar Smooth', .2)): k.inputs[q].default_value = v
    k.inputs['Color1'].default_value = (*rgb('#2f5052'), 1); k.inputs['Color2'].default_value = (*rgb('#46625c'), 1); k.inputs['Mortar'].default_value = (*rgb('#141716'), 1); d, _ = cloudy(N, L, '#3a3632', '#ffffff', (2.4, 2.4, .3), 1.4, .3, .6, .3); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; p, q = [s for s in mx.inputs if s.type == 'RGBA'][:2]; L.new(k.outputs['Color'], p); L.new(d, q); L.new([s for s in mx.outputs if s.type == 'RGBA'][0], b.inputs['Base Color']); r.inputs['To Min'].default_value = 1; r.inputs['To Max'].default_value = 0; L.new(k.outputs['Fac'], r.inputs['Value']); bumpy(N, L, b, r.outputs[0], .5)
stained('plaster', '#3a3d3e', '#5b5a52'); stained('concrete', '#2f3133', '#4c4c48'); tiled('tile wall'); stained('inside', '#2c3350', '#463a5e', '#120e1c', .6); stained('shutter', '#464b4e', '#666a68', '#2a1a12', .5); stained('shutter2', '#5b3a3a', '#704845', '#1c1210', .5); stained('green shutter', '#3c4430', '#555c40', '#2a1a12', .55)
def checks(name, a, b_, n=8):
    y, x = np.mgrid[0:n * 16, 0:n * 16]; q = np.random.default_rng(5); k = ((x // 16 + y // 16) % 2)[..., None]; c = np.where(k, hexes(a), hexes(b_)) * (q.uniform(.72, 1, (n, n, 1)).repeat(16, 0).repeat(16, 1)); joint = ((x % 16 == 0) | (y % 16 == 0))[..., None]; return woven(name, np.where(joint, .08, c))
cloth('vinyl', '#ffffff', 0, .28, checks('vinyl', '#b9604f', '#cdbd9f')); cloth('noren', '#7a2a1a', .5); cloth('net', '#3c4630', .25)
def glow(name, colour, strength, count=True):
    m = material(name, (.02, .02, .02), .3); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (*(rgb(colour) if isinstance(colour, str) else colour), 1); b.inputs['Emission Strength'].default_value = strength
    if not count: m.cycles.emission_sampling = 'NONE'
for n, c in (('coral', '#ff4a32'), ('butter', '#ffb420'), ('mint', '#2cf0a0'), ('sky', '#3ab8ff'), ('white', '#ffe6c8'), ('violet', '#8a4cff'), ('amber', '#ff8a24'), ('red', '#ff2418')): glow(f'neon {n}', c, 9); glow(f'led {n}', c, 14, False)
glow('tube', '#d8ffe4', 16); glow('warm pane', '#ff9a48', 1.1); glow('cold pane', '#8fb8ff', .5); glow('violet pane', '#7038e0', 1.6)
TINT = {'coral': (1, .2, .1), 'butter': (1, .6, .12), 'mint': (.15, 1, .6), 'sky': (.2, .6, 1), 'white': (1, .85, .66), 'violet': (.45, .2, 1), 'amber': (1, .5, .14), 'red': (1, .1, .06)}
def shown(name, a, strength, smooth_=False):
    """a picture that gives light: a screen, a lit sign. a: rows × columns × 3, 0..1"""
    if name in M: return name
    N, L, b = nodes(name, (.01, .01, .012), .12); t, u = N.new('ShaderNodeTexImage'), N.new('ShaderNodeUVMap'); u.uv_map = 'pattern'; L.new(u.outputs[0], t.inputs[0]); t.image = woven(name, np.asarray(a, np.float32)); t.interpolation = 'Linear' if smooth_ else 'Closest'; t.extension = 'EXTEND'; L.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = strength; M[name].cycles.emission_sampling = 'NONE'; return name

def inked(name, a):
    """a printed picture: it gives no light of its own"""
    if name not in M: cloth(name, '#ffffff', 0, .5, woven(name, np.asarray(a, np.float32)))
    return name

# ---------- pictures on screens, made of pixels ----------
Q = np.random.default_rng(11)
def face(w, h, back, ink, wink=False):
    """Pokko's smile"""
    y, x = np.mgrid[0:h, 0:w]; u, v = (x + .5) / h - w / h / 2, (y + .5) / h - .5; a = np.broadcast_to(hexes(back), (h, w, 3)).copy(); eye = lambda s: (np.abs((u - s * .17) / .055) ** 2.4 + np.abs((v + .1) / .105) ** 2.4) < 1
    on = eye(-1) | ((np.abs(v + .09) < .025) & (np.abs(u - .17) < .08) if wink else eye(1)); r = np.hypot(u, v - .02); on |= (np.abs(r - .29) < .034) & (v > .1) ; a[on] = hexes(ink); return a
def bars(w=28, h=21): c = hexes(CREAM, BUTTER, SKY, MINT, PINK, CORAL, PLUM); return np.repeat(c[np.arange(w) * 7 // w][None], h, 0)
def static(w=40, h=30): return np.repeat(Q.random((h, w, 1)) ** 2 * .7, 3, 2) * np.array([.8, .9, 1])
def scope(w=40, h=30, c=MINT, f=2.0):
    a = np.zeros((h, w, 3)) + hexes('#04140e')[0]; a[::6] += .03; a[:, ::8] += .03; x = np.arange(w); y = (h / 2 + h * .32 * np.sin(x / w * 6.28 * f) * np.cos(x / w * 2.1)).astype(int); [a.__setitem__((slice(min(y[i], y[i - 1]), max(y[i], y[i - 1]) + 1), i), hexes(c)[0]) for i in range(1, w)]; return a
def levels(w=32, h=24):
    a = np.zeros((h, w, 3)) + hexes('#140a18')[0]
    for i in range(0, w, 4):
        for j in range(0, int(Q.integers(4, h)), 2): a[h - 1 - j, i:i + 3] = hexes(MINT if j < h * .5 else BUTTER if j < h * .78 else CORAL)[0]
    return a
def critter(c, back, seed):
    q = np.random.default_rng(abs(seed)); m = q.random((8, 4)) < .55; m = np.concatenate([m, m[:, ::-1]], 1); a = np.zeros((12, 16, 3)) + hexes(back)[0]; a[2:10, 4:12][m] = hexes(c)[0]; return a.repeat(2, 0).repeat(2, 1)
def rings(w=40, h=30, a_=CORAL, b_=CREAM): y, x = np.mgrid[0:h, 0:w]; k = (np.hypot(x - w / 2, y - h / 2) // 3).astype(int) % 2; return hexes(b_, a_)[k]
def script(n, ink, back, seed, tall=True):
    """a sign in nobody's writing: strokes on a small grid"""
    q = np.random.default_rng(abs(seed)); cells = []
    for _ in range(n):
        g = np.zeros((9, 9), bool); g[1 + 2 * q.integers(0, 2), 1:8] = True
        for _ in range(3):
            if q.random() < .5: r, a = 1 + 2 * q.integers(0, 4), q.integers(0, 3); g[r, 1 + a:8 - q.integers(0, 3)] = True
            else: c, a = 1 + 2 * q.integers(0, 4), q.integers(0, 4); g[1 + a:8 - q.integers(0, 2), c] = True
        if q.random() < .5: g[7, 1:8] = True
        cells.append(np.pad(g, 1))
    m = np.concatenate(cells, 0 if tall else 1); return np.where(m[..., None], hexes(ink), hexes(back))
SHOWS = [lambda: face(24, 18, BUTTER, PLUM), bars, static, scope, levels, lambda: critter(MINT, '#10242a', 3), lambda: critter(PINK, '#1c1030', 8), lambda: critter(BUTTER, '#2a1030', 21), rings, lambda: face(24, 18, MINT, PLUM, True), lambda: scope(c=BUTTER, f=3.3), lambda: script(3, CREAM, '#28408a', 4, False)]
def screen(i): return shown(f'show{i % len(SHOWS)}', SHOWS[i % len(SHOWS)](), 1.5)

# ---------- things ----------
def inner(at_, fn, *a, **k):
    """builds something in a space of its own inside this one"""
    global FRAME
    keep = FRAME; FRAME = keep @ at_; r = fn(*a, **k); FRAME = keep; return r
def soft(w, h, r, n=5): return [(sx * (w / 2 - r) + r * math.cos(a), sy * (h / 2 - r) + r * math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)) for i in range(n + 1) for a in [(a0 + i / n) * math.pi / 2]]
def puff(w, h, d, r, mat, cut=.02, at_=(0, 0, 0), **k):
    """a pillowy block, as Pokko makes everything: w × h its front (to the alley), d deep; at = the middle of its lower front edge"""
    prof = [(cut, 0), (cut * .3, cut * .3), (0, cut), (0, d - cut), (cut * .3, d - cut * .3), (cut, d)]; v, f = [], []; n = None
    for i, y in prof: p = soft(w - 2 * i, h - 2 * i, max(r - i, .002)); n = len(p); v += [(x, y, z + h / 2) for x, z in p]
    for j in range(len(prof) - 1): f += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    f += [tuple(range(n)), tuple(range((len(prof) - 1) * n, len(prof) * n))[::-1]]; me = mesh('puff', v, f, mat); me.shade_smooth(); me.set_sharp_from_angle(angle=.9); return A(me, *at_, **k)
def pane(w, h, mat, at_, bulge=0, **k): return A(sheet('pane', lambda u, v: ((u - .5) * w, -bulge * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2), (v - .5) * h), 10 if bulge else 1, 8 if bulge else 1, mat), *at_, **k)
MODE = [0, 0.0]; LAMPS = []      # how what shines now behaves on the page (0 steady, 1 a tube that stutters now and then, 2 on and off in turn, 3 a small lamp), and where in its turn it is
def unlit(o): o.visible_shadow = False; o['mode'], o['phase'] = MODE; return o
def neon(pts, colour, r=.011, power=0, closed=False, dead=False):
    """a bent glass tube; power = the light it throws, from a few places along it"""
    pts = [Vector(p) for p in pts]; pts = pts + [pts[0]] if closed else pts; o = unlit(A(line(pts, r, 'glass' if dead else f'neon {colour}', 8)))
    if power:
        n = max(1, min(3, round(sum((b - a).length for a, b in zip(pts, pts[1:])) / 1.2))); [setattr(light(pts[int((i + .5) / n * (len(pts) - 1))] + Vector((0, -.05, 0)), power / n, TINT[colour], .09).data, 'use_shadow', True) for i in range(n)]
    return o
def arc(cx, cz, r, a, b, n=20, y=0, k=1): return [(cx + r * math.cos(math.radians(a + (b - a) * i / n)), y, cz + r * k * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]
def smile(x, y, z, r, colours=('butter', 'coral', 'coral'), power=0, t=.014):
    """the maker's face in neon"""
    neon(arc(x, z, r, 0, 360, 44, y), colours[0], t, power); [neon(arc(x + s * r * .36, z + r * .2, r * .11, 0, 360, 16, y, 1.9), colours[1], t * .85) for s in (-1, 1)]; neon(arc(x, z + r * .02, r * .6, 200, 340, 20, y), colours[2], t)
def neon_text(text, cap, colour, at_, maker, r=.01, power=0, style='display'):
    polys = lettering.text(text, MAKERS[maker][style], 100)[0]; xs = [x for p in polys for x, _ in p]; mid, w = (min(xs) + max(xs)) / 2, max(xs) - min(xs); k = cap / 100
    for p in polys: neon([(at_[0] + (x - mid) * k, at_[1], at_[2] + (y - 50) * k) for x, y in p], colour, r, 0, True)
    if power: [light((at_[0] + (i - 1) * w * k / 3, at_[1] - .12, at_[2]), power / 3, TINT[colour], .12) for i in range(3)]
def leds(x0, x1, y, z, n, seed=0, r=.006): q = np.random.default_rng(abs(seed)); MODE[0] = 3; [(MODE.__setitem__(1, float(q.random())), unlit(A(ball(r, 'led ' + str(q.choice(['coral', 'butter', 'mint', 'mint', 'sky'])), 10), x0 + (x1 - x0) * i / max(n - 1, 1), y, z))) for i in range(n) if q.random() < .8]; MODE[:] = [0, 0.0]
CASES = ['putty', 'black plastic', 'creamy', 'grey', 'coral', 'mint', 'skyblue', 'putty', 'black plastic']
def tv(x, y, z, w, show, turn=0, tilt=0, mat=None, seed=0, antenna=False, h=None):
    """an old set: `show` = the material on its glass, None = it's off"""
    q = np.random.default_rng(seed + 50); h = h or w * .8; d = w * .75; m = mat or str(q.choice(CASES))
    def go():
        puff(w, h, d * .55, w * .07, m, w * .03); puff(w * .72, h * .74, d * .45, w * .06, 'black plastic', w * .03, (0, d * .53, h * .13)); gw, gh = w * .76, h * .78; cx = -w * .08
        puff(gw + w * .05, gh + w * .05, .012, w * .07, 'black plastic', .005, (cx, -.006, h / 2 - gh / 2 - w * .025)); pane(gw, gh, show or 'dark glass', (cx, -.008, h / 2), w * .035)
        [A(lathe('knob', [(0, 0), (w * .035, 0), (w * .03, w * .035), (0, w * .035)], 'steel' if m != 'grey' else 'black plastic', 18), w * .41, 0, h * (.74 - .17 * i), rx=TURN) for i in range(2)]; [B((w * .375, -.004, h * (.2 + .05 * i)), (w * .45, .002, h * (.2 + .05 * i) + h * .02), 'black plastic', 0) for i in range(4)]; unlit(A(ball(w * .011, 'led red' if not show else 'led mint', 8), w * .41, -.004, h * .42))
        if antenna: [rod((s * .02, d * .3, h), (s * w * .5, d * .35, h + w * .75), .004, 'steel', .002, 6) for s in (-1, 1)]; A(ball(.03, 'black plastic', 16, .6), 0, d * .3, h)
    inner(T((x, y, z)) @ RZ(turn) @ RY(tilt), go)
material('dark glass', rgb('#0c1012'), .08)
def toybot(x, y, z, k, a, b, turn=0):
    def go():
        puff(.13, .14, .09, .025, a, .012, (0, 0, .07)); puff(.1, .08, .08, .025, b, .012, (0, .005, .225)); [A(ball(.016, 'led butter', 12), s * .024, -.002, .268) for s in (-1, 1)]; [puff(.045, .075, .07, .015, b, .01, (s * .035, .01, 0)) for s in (-1, 1)]; [rod((s * .065, .045, .19), (s * .105, .0, .1), .016, a, n=12) for s in (-1, 1)]; rod((0, .04, .3), (0, .04, .35), .003, 'steel', n=6); A(ball(.011, 'led coral', 10), 0, .04, .355); puff(.07, .05, .006, .01, 'black plastic', .002, (0, -.004, .12)); leds(-.022, .022, -.006, .145, 3, int(x * 99), .005)
    inner(T((x, y, z)) @ RZ(turn) @ Matrix.Scale(k, 4), go)
def boxed(x, y, z, w, h, d, c, turn=0, seed=0):
    """goods in their box, a face on the front"""
    def go(): B((-w / 2, 0, 0), (w / 2, d, h), c, .004); s = min(w, h) * .72; pane(s, s, inked(f'print {c}', face(20, 20, CREAM if c != 'creamy' else BUTTER, PLUM)), (0, -.0015, h * .5))
    inner(T((x, y, z)) @ RZ(turn), go)
def speaker(x, y, z, w, h, m='black plastic', turn=0):
    def go(): puff(w, h, w * .8, w * .08, m, .008); [(A(lathe('cone', [(0, -.01), (r * .3, -.006), (r * .34, -.03), (r * .86, .0), (r, .006), (r * 1.06, 0), (r * 1.06, -.01)], 'rubber' if m != 'black plastic' else 'grey', 30), 0, -.002, zz, rx=TURN)) for r, zz in ((w * .38, h * .34), (w * .2, h * .76))]
    inner(T((x, y, z)) @ RZ(turn), go)
def keyset(x, y, z, turn=0, m='putty', lean=.25):
    def go(): B((-.21, -.0, 0), (.21, .15, .025), m, .006); [B((-.195 + .0265 * i, .012 + .026 * j, .025), (-.172 + .0265 * i, .034 + .026 * j, .036), 'creamy' if (i * 7 + j * 3) % 11 else 'coral', .003) for i in range(15) for j in range(5)]
    inner(T((x, y, z)) @ RZ(turn) @ RX(lean), go)
def tapes(x, y, z, n, seed=0): q = np.random.default_rng(abs(seed)); [B((x - .055 + q.uniform(-.008, .008), y, z + .018 * i), (x + .055, y + .07, z + .018 * i + .016), str(q.choice(['black plastic', 'creamy', 'coral', 'skyblue', 'lilac', 'butter'])), .001) for i in range(n)]
def coil(x, y, z, r, m, turns=6, seed=0): q = np.random.default_rng(abs(seed)); A(line([(x + (r + q.uniform(-.01, .01)) * math.cos(a), y + (r + q.uniform(-.01, .01)) * math.sin(a), z + .012 + .005 * a / 6.28 * 1.6 + q.uniform(0, .004)) for a in np.linspace(0, 6.28 * turns, turns * 26)], .006, m, 6))
def bin_(x, y, z, w, m, fill, seed=0):
    def go():
        B((-w / 2, 0, 0), (w / 2, .2, .008), m, 0); B((-w / 2, 0, 0), (w / 2, .008, .07), m, .002); B((-w / 2, .192, 0), (w / 2, .2, .13), m, .002); [A(mesh('side', [(s * w / 2, 0, 0), (s * w / 2, .2, 0), (s * w / 2, .2, .13), (s * w / 2, 0, .07)], [(0, 1, 2, 3)], m)) for s in (-1, 1)]; q = np.random.default_rng(abs(seed))
        for _ in range(34): c = str(q.choice(['coral', 'butter', 'mint', 'skyblue', 'creamy', 'pinky'])) if fill == 'balls' else str(q.choice(['steel', 'brass', 'black plastic', 'coral'])); px, py = q.uniform(-w * .42, w * .42), q.uniform(.02, .18); A(ball(.014, c, 10) if fill == 'balls' else box('bit', (-.014, -.006, -.005), (.014, .006, .005), c), px, py, .03 + .05 * py / .2 + q.uniform(0, .03), q.uniform(0, 6), q.uniform(0, 1))
    inner(T((x, y, z)), go)
def fan(x, y, z, r, turn=0, m='skyblue'):
    def go(): A(lathe('foot', [(0, 0), (r * .6, 0), (r * .55, .02), (0, .03)], m, 24), 0, .03, 0); rod((0, .03, .02), (0, .03, r + .06), .012, 'steel'); [A(line(arc(0, r + .1, r * k, 0, 360, 30, yy), .003, 'steel', 5)) for k, yy in ((1, 0), (.75, -.035), (.5, -.045), (.25, -.05))]; [A(line([(0, -.05, r + .1), (r * .7 * math.cos(a), -.038, r + .1 + r * .7 * math.sin(a)), (r * math.cos(a), 0, r + .1 + r * math.sin(a))], .002, 'steel', 4)) for a in [i * math.pi / 8 for i in range(16)]]; [A(mesh('blade', [(0, 0, 0), (r * .85 * math.cos(a), -.02, r * .85 * math.sin(a)), (r * .85 * math.cos(a + .9), .015, r * .85 * math.sin(a + .9))], [(0, 1, 2)], 'creamy'), 0, -.01, r + .1) for a in (0, 2.09, 4.19)]; A(ball(.03, m, 16), 0, .0, r + .1)
    inner(T((x, y, z)) @ RZ(turn), go)
def junk(x0, x1, y, z, room, seed, deep=.3):
    """fills a shelf from x0 to x1 with whatever fits under `room`"""
    q = np.random.default_rng(abs(seed)); x = x0
    while x < x1 - .08:
        k = int(q.integers(0, 12)); c = str(q.choice(['coral', 'butter', 'mint', 'skyblue', 'creamy', 'lilac', 'pinky'])); yy = y + q.uniform(0, .05); t = q.uniform(-.15, .15); left = x1 - x
        if k < 3 and left > .3: w = min(q.uniform(.26, .42), room * 1.2, left); tv(x + w / 2, yy, z, w, screen(int(q.integers(0, 12))) if q.random() < .72 else None, t, seed=int(q.integers(99)))
        elif k < 5: w = q.uniform(.12, .2); h = min(room * .9, w * q.uniform(1, 1.5)); n = max(1, int(room * .92 / h)); [boxed(x + w / 2 + q.uniform(-.01, .01), yy, z + h * i, w, h * .99, .16, c if i % 2 == 0 else 'creamy', t * .4) for i in range(min(n, 3))]
        elif k == 5: w = .2; toybot(x + .1, yy + .05, z, min(1.1, room / .38), c, 'creamy' if c != 'creamy' else 'coral', t * 3)
        elif k == 6: w = .18; speaker(x + w / 2, yy, z, w, min(.3, room * .9), str(q.choice(['black plastic', 'putty', 'coral'])), t)
        elif k == 7: w = .13; [tapes(x + w / 2, yy + .08 * j, z, int(min(room * .85 / .018, q.integers(5, 15))), int(q.integers(999))) for j in range(2)]
        elif k == 8: w = .2; bin_(x + w / 2, yy, z, .18, str(q.choice(['butter', 'mint', 'skyblue', 'coral'])), 'balls' if q.random() < .4 else 'bits', int(q.integers(99)))
        elif k == 9: w = .24; coil(x + .12, yy + .12, z, .09, str(q.choice(['coral', 'rubber', 'butter', 'skyblue', 'mint'])), 7, int(q.integers(99)))
        elif k == 10 and room > .32: w = .28; fan(x + .14, yy + .08, z, min(.11, room * .32), t, c)
        else: w = .24; puff(.22, min(.15, room * .8), .14, .03, c, .012, (x + .12, yy, z)); pane(.07, .05, screen(int(q.integers(3, 8))), (x + .07, yy - .002, z + .09)); leds(x + .13, x + .2, yy - .002, z + .1, 4, int(q.integers(99)), .005); [A(lathe('k', [(0, 0), (.012, 0), (.01, .014), (0, .014)], 'creamy', 14), x + .14 + .03 * i, yy, z + .05, rx=TURN) for i in range(3)]
        x += w + q.uniform(.01, .05)
def shelf(x0, x1, y, zs, deep, seed, mat='steel', top=.38):
    """steel uprights and boards, and things on all of them"""
    for x in (x0, x1): [rod((x, yy, 0), (x, yy, zs[-1] + .05), .012, 'steel', n=8) for yy in (y + .01, y + deep - .02)]
    for i, z in enumerate(zs): B((x0, y, z - .018), (x1, y + deep, z), mat, .002); junk(x0 + .03, x1 - .02, y + .02, z, (zs[i + 1] - z if i + 1 < len(zs) else top) - .03, seed + i * 7)
def cable(a, b, drop, r=.008, m='rubber'): A(line(sag(a, b, drop, 26), r, m, 6))
def tangle(x, y, z, w, n, seed, long=.5):
    """cables hung over a bar"""
    q = np.random.default_rng(abs(seed))
    for _ in range(n): a = x + q.uniform(-w, w); l = long * q.uniform(.6, 1.25); b = a + q.uniform(-.1, .1); m = str(q.choice(['rubber', 'coral', 'butter', 'skyblue', 'rubber', 'grey', 'mint'])); yy = y + q.uniform(-.05, .05); A(line([(a + (b - a) * t + .05 * math.sin(t * 3.14) * (1 if b > a else -1), yy + .03 * math.sin(t * 6), z - l * math.sin(t * math.pi) ** .55) for t in np.linspace(0, 1, 24)], .005, m, 5))
def lively(kind, o, seed=0):
    """its screens on, as on the rack"""
    L_ = json.loads((ROOT / 'devices' / 'bodies' / kind / 'layout.json').read_text(encoding='utf-8')); W_, H_ = L_['size']; s = L_.get('screen'); q = [s] if isinstance(s, dict) else (s or [])
    for i, r in enumerate(q):
        if 'x' not in r or kind == 'marbles': continue
        me = sheet('lit', lambda u, v: ((r['x'] + 5 + (r['w'] - 10) * u - W_ / 2) / 100, (H_ / 2 - r['y'] - r['h'] + 5 + (r['h'] - 10) * v) / 100, .035), 1, 1, screen((seed + i) * 3 + 3)); p = put('market', me); p.matrix_world = o.matrix_world
def good(kind, x, y, z, lean=.2, turn=0, seed=0, lit=(1, .9, .78), power=26, at_=None, wide=48):
    """a module for sale, its screen on, and a small lamp that is its own"""
    o = module(kind, x, y, z, lean, turn); lively(kind, o, seed); w, h, d = size(kind); f = Matrix.Rotation(turn, 4, 'Z'); m = Vector((x, y, z + h / 2)); a = m + f @ Vector(at_ or (.12, -.75, h / 2 + .75)); beam(a, m, power, lit, wide, .03); LAMPS.append((o, FRAME @ a, lit, (a - m).length, WHO)); return o
for part_ in ('places.py', 'street.py'): exec(compile((Path(__file__).parent / part_).read_text(encoding='utf-8'), part_, 'exec')); say(part_, len(scene.objects))

# ---------- stills ----------
camera(1.5, 0, 24, 4, 8); cam = scene.camera; W, H = round(1920 * SCALE), round(1080 * SCALE); scene.render.resolution_x, scene.render.resolution_y = W, H; scene.render.film_transparent = False; scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Medium High Contrast'; scene.view_settings.exposure = float(opt('exposure', .3))
scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_mode = 'RGB'; scene.render.image_settings.color_depth = '8'; cy = scene.cycles; cy.samples = SAMPLES; cy.max_bounces = 8; cy.volume_bounces = 0; cy.transparent_max_bounces = 24; cy.sample_clamp_indirect = 3; cy.sample_clamp_direct = 20
for k, v in (('volume_step_rate', 4), ('volume_max_steps', 64), ('use_light_tree', True)):
    if hasattr(cy, k): setattr(cy, k, v)
def look(at, to, lens, stop=8): cam.location = at; cam.rotation_euler = (Vector(at) - Vector(to)).to_track_quat('Z', 'Y').to_euler(); cam.data.lens = lens; cam.data.dof.aperture_fstop = stop; cam.data.dof.focus_distance = (Vector(at) - Vector(to)).length; cam.data.clip_end = 400
def before(m, x, y, z, tx, ty, tz, lens, stop=8): look(m @ Vector((x, y, z)), m @ Vector((tx, ty, tz)), lens, stop)
if opt('page', ''): exec(compile((Path(__file__).parent / 'page.py').read_text(encoding='utf-8'), 'page.py', 'exec')); sys.exit(0)
VIEWS = {'arrive': lambda: look((.35, -.6, 1.6), (-.25, 7, 2.15), 20, 11), 'pokko': lambda: before(POKKO, .5, -2.9, 1.6, -.05, 2, 1.75, 17, 11), 'inside': lambda: before(POKKO, .35, -.55, 1.72, -.05, 3.4, 1.3, 19, 8), 'leads': lambda: before(POKKO, -.7, 1.6, 1.5, -2.9, 2.6, 1.2, 22, 8), 'chords': lambda: before(POKKO, .8, 1.5, 1.5, 2.95, 2.6, 1.2, 22, 8), 'claw': lambda: before(POKKO, 1.5, -1.5, 1.5, 2.3, .4, 1.25, 26, 5), 'depot': lambda: before(DEPOT, .2, -2.3, 1.6, .0, 1.5, 1.35, 20, 9), 'noodle': lambda: before(NOODLE, -1.0, -2.0, 1.62, .15, .7, 1.35, 21, 6), 'up': lambda: look((1.15, 4.6, 1.5), (-.9, 9.6, 5.3), 19, 11), 'end': lambda: look((-.35, 9.6, 1.6), (.25, 15, 1.75), 24, 2.2), 'back': lambda: look((-.5, 13.6, 1.6), (.15, 6, 2.1), 20, 11)}
for name in opt('only', ','.join(VIEWS)).split(','): VIEWS[name](); scene.render.filepath = str(OUT / f'alley-{name}.png'); bpy.ops.render.render(write_still=True); say(name)
