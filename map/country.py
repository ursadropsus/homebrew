"""The rest of the country (run by make.py, in its names): everything inland, PARIS across the water and ORBIT above it all. One function per place,
roughly modelled: each has to be known by its outline at the size of a thumb."""
for a in (('snowy', '#cfdde0', .9), ('smoke', '#b9b4b0', 1), ('storm', '#5f6474', 1), ('iron', '#4d4a4c', .6, .4), ('stone', '#d8cdb6', .9), ('slate', '#59677c', .6), ('felt', '#efe3cc', .95), ('orange', '#d8742c', .7), ('dust', '#c9ab7a', 1), ('green', '#2f6a4a', .5), ('gold', '#d9a441', .3, .8)): mat(*a)
for a in (('molten', '#ff7a1e', .5, 0, 12, 1.0), ('flame', '#ff9a30', .5, 0, 34, 2), ('moon', '#dff0ff', .4, 0, 5, .6), ('bolt', '#dfe6ff', .4, 0, 30, 2), ('mintglow', '#7dffc8', .4, 0, 6, .4), ('sheet', '#ffe2b0', .6, 0, 1.6, .2)): mat(*a)
mat('violetcloth', '#6d4a8c')
mat('planet', '#c98a6a', .8)
def merged(parts):
    """several (v, f) as one"""
    v, f = [], []
    for a, b in parts: k = len(v); v += [tuple(p) for p in a]; f += [tuple(i + k for i in q) for q in b]
    return v, f
def moved(vf, m): return [m @ Vector(p) for p in vf[0]], vf[1]
def fir_mesh(seed, mt):
    q = np.random.default_rng(seed); n = 7; parts = []
    for i in range(n): k = i / n; r = .27 * (1 - k) ** .9 + .03; v, f = spray(r, 9, -.02, seed * 9 + i, .07); v = [Vector(p) for p in v]; v[0].z += .17; parts.append(moved((v, f), T((0, 0, .16 + .78 * k)) @ RZ(q.uniform(0, 6))))
    parts.append(([(.03 * math.cos(a), .03 * math.sin(a), z) for z in (-.1, .25) for a in (0, 2.1, 4.2)], [(0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)])); v, f = merged(parts); me = bpy.data.meshes.new('fir'); me.from_pydata(v, [], f); me.materials.append(M[mt]); return me
FIRS, SNOWS = [fir_mesh(i, 'pine') for i in range(4)], [fir_mesh(i + 4, 'snowy') for i in range(4)]
def fir(x, y, tall, i, snow=False): put((SNOWS if snow else FIRS)[i % 4], None, 'pine', LEAF, T((x, y, Z(x, y))) @ RZ(i * 1.7) @ SZ(tall * (1.05 + .2 * (i % 3) / 2), tall * (1.05 + .2 * (i % 3) / 2), tall))
def tree(x, y, r, i):
    """a round one, on a trunk"""
    z = Z(x, y); tube([(x, y, z - .05), (x, y, z + r * 1.1)], r * .13, 'bark', THING, 5); put(BLOBS[i % 5], None, 'bush', LEAF, T((x, y, z + r * .75)) @ RZ(i * 2.1) @ SZ(r, r, r * 1.05))
def windows(w, h, nx, nz, mt, share, seed, at, size=(.5, .55)):
    """lit or dark ones on a wall, as one thing: the wall is x across, z up, facing -y"""
    v, f = [], []
    for i in range(nx):
        for j in range(nz):
            if ((i * 7919 + j * 104729 + seed * 31) % 97) / 97 < share: a, b = (i + .5 - size[0] / 2) * w / nx, (i + .5 + size[0] / 2) * w / nx; c, d = (j + .5 - size[1] / 2) * h / nz, (j + .5 + size[1] / 2) * h / nz; k = len(v); v += [(a, 0, c), (b, 0, c), (b, 0, d), (a, 0, d)]; f.append((k, k + 1, k + 2, k + 3))
    if v: put(v, f, mt, DARK, at)
def block(x0, y0, x1, y1, h, mt, seed, nx=None, lit='warm', own=None):
    """a tall house with windows on the two sides one sees"""
    B((x0, y0, -.4), (x1, y1, h), mt, own=own); w, d = x1 - x0, y1 - y0; nz = max(2, int(h / .24)); nx = nx or max(2, int(w / .24)); ny = max(2, int(d / .24)); front, side = T((x0, y0 - .008, .12)), T((x0 - .008, y1, .12)) @ RZ(-math.pi / 2)
    for mt_, s, k in (('window', 1.1, 0), (lit, .5, 3)): windows(w, h - .2, nx, nz, mt_, s, seed + k, front @ T((0, -.004 * k, 0))); windows(d, h - .2, ny, nz, mt_, s, seed + k + 1, side @ T((0, -.004 * k, 0)))
def gable(x0, y0, x1, y1, z, up, mt, over=.08, along='y', kind=WALL):
    a, b, c, d = x0 - over, x1 + over, y0 - over, y1 + over
    if along == 'y': m = (a + b) / 2; v = [(a, c, z), (b, c, z), (b, d, z), (a, d, z), (m, c, z + up), (m, d, z + up)]; f = [(0, 4, 5, 3), (1, 2, 5, 4), (0, 1, 4), (2, 3, 5)]
    else: m = (c + d) / 2; v = [(a, c, z), (b, c, z), (b, d, z), (a, d, z), (a, m, z + up), (b, m, z + up)]; f = [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)]
    return put(v, f, mt, kind)
def puff(x, y, z, r, i, mt='smoke', kind=THING): put(BLOBS[i % 5], None, mt, kind, T((x, y, z)) @ RZ(i) @ SZ(r * 1.25, r, r * .8), own=900 + int(x * 3) % 40)

def spot(p): x, y = WHERE[p]; return T((x, y, Z(x, y)))
# ---------- CITY BALCONY: towers, and at their feet the alley ----------
def city():
    q = np.random.default_rng(11); n = 0
    for i in range(7):
        for j in range(3):
            x, y = -4.9 + i * 1.42 + q.uniform(-.1, .1), 1.9 + j * 1.35; h = (1.5 + 1.0 * q.random() + .8 * j * (.5 + q.random())) * (1 - .05 * abs(i - 3) ** 1.2); w, d = q.uniform(.8, 1.1), q.uniform(.75, .95); m = ('concrete', 'slate', 'white', 'lilac', 'concrete')[n % 5]
            inside(T((x, y, 0)), lambda: block(0, 0, w, d, h, m, n)); n += 1
            if n % 3 == 0: B((x + .2, y + .2, h), (x + w - .25, y + d - .2, h + .3), m); tube([(x + w * .5, y + d * .5, h + .3), (x + w * .5, y + d * .5, h + 1.0)], .02, 'dark', n=4)
            elif n % 3 == 1: cyl(.18, h + .12, h + .46, 'wood', THING, (x + w * .6, y + d * .5, 0), 12); lathe([(.2, h + .46), (0, h + .62)], 'dark', THING, (x + w * .6, y + d * .5, 0), 12)
    for x, w, h, m in ((-4.7, 1.1, .9, 'mint'), (3.5, 1.2, 1.0, 'coral')): inside(T((x, .2, 0)), lambda: block(0, 0, w, 1, h, m, 60 + int(x), lit='p1'))
    # what this place is about: an old house with a great balcony round its corner, and beside it the alley, full of signs
    x0, x1 = -2.9, -.5; block(x0, -.9, x1, .9, 3.0, 'terracotta', 71, nx=5); B((x0 - .1, -1.0, 3.0), (x1 + .1, 1.0, 3.14), 'cream'); B((x0 + .3, -.3, 3.14), (x0 + 1.0, .5, 3.6), 'concrete')
    B((x0 - .55, -1.65, 1.9), (x1 + .05, -.85, 2.02), 'white', WALL); B((x0 - .55, -1.65, 1.9), (x0 + .05, .5, 2.02), 'white', WALL)
    for z in (2.2, 2.38): B((x0 - .56, -1.67, z), (x1 + .06, -1.62, z + .035), 'dark', THING, own=410)
    [B((x, -1.66, 2.02), (x + .035, -1.63, 2.38), 'dark', THING, own=410) for x in np.arange(x0 - .55, x1 + .05, .155)]; palm(x0 - .2, -1.3, .85, 91, 2.02); palm(x1 - .3, -1.3, .7, 92, 2.02); B((x0 + .7, -1.35, 2.02), (x0 + 1.35, -1.15, 2.32), 'wood', THING); B((x0 + .9, -.93, 2.05), (x0 + 1.5, -.9, 2.75), 'warm', DARK)
    for x in (x0 - .3, x1 - .3): tube([(x, -1.5, 1.9), (x, -.9, 1.45)], .04, 'dark', n=5)
    block(.45, -.9, 2.5, .9, 2.5, 'teal', 75, nx=4); B((-.5, .85, -.2), (.45, .95, 2.3), 'dark', DARK); B((-.48, -.85, -.1), (.43, .9, .03), 'mintglow', DARK)
    for i, (x, z, w, h, m) in enumerate(((-.5, .5, .42, .5, 'neon pink'), (.06, .85, .38, .3, 'mintglow'), (-.5, 1.2, .34, .62, 'neon cyan'), (.0, 1.35, .44, .5, 'p1'), (-.5, 1.98, .5, .3, 'p3'), (.12, 2.0, .32, .42, 'p2'))): B((x, -1.06 + .03 * i, z), (x + w, -.96 + .03 * i, z + h), m, THING)
    [tube([(-.5, -.7 + .3 * k, 2.25 - .2 * k), (0, -.7 + .3 * k, 2.05 - .2 * k), (.45, -.7 + .3 * k, 2.25 - .2 * k)], .014, 'dark', n=4) for k in range(3)]; B((.7, -1.0, .1), (2.2, -.88, .75), 'p1', DARK); [B((.65 + .28 * i, -1.3, .8), (.93 + .28 * i, -.88, .86), ('coral', 'cream')[i % 2], THING) for i in range(6)]
    for y in (-2.25, -2.02): B((-5.0, y, .0), (5.0, y + .03, .05), 'cream', THING)
    for i, x in enumerate((-4.2, -2.4, 2.0, 3.7)): inside(T((x, -2.4 + .36 * (i % 2), .0)) @ RZ(0 if i % 2 else math.pi) @ SZ(1.15), lambda: (B((-.25, -.1, .04), (.25, .1, .16), ('yellow', 'red', 'blue')[i % 3], THING), B((-.1, -.09, .16), (.14, .09, .25), 'window', DARK), B((.25, -.08, .07), (.27, .08, .12), 'lamp', THING)))
    night('balcony', (0, -1.3, .7), 60, (.35, 1, .75)); night('balcony', (-1.7, -2.2, 2.6), 70, (1, .4, .6)); night('balcony', (1.6, -1.8, .8), 60, (1, .6, .25)); night('balcony', (-1.8, -1.2, 2.6), 14, (1, .7, .4)); socket(-.05, -3.05, .38, 0)
# ---------- FOUNDRY: an iron cathedral under its own storm ----------
def pointed(w, h, mt, at, kind=DARK): n = 8; a = [(w / 2 - w + w * math.cos(t), h * .55 + w * math.sin(t) * .9) for t in np.linspace(0, math.acos(.5), n)]; r = [(x, z) for x, z in a]; l = [(-x, z) for x, z in a[::-1]]; v = [(w / 2, 0, 0)] + [(x, 0, z) for x, z in r] + [(x, 0, z) for x, z in l] + [(-w / 2, 0, 0)]; put(v, [tuple(range(len(v)))], mt, kind, at)
def foundry():
    B((-1.15, 0, -.6), (1.15, 4.2, 1.7), 'iron', own=420); gable(-1.15, 0, 1.15, 4.2, 1.7, 1.35, 'slate'); put([(-1.15, -.01, 1.7), (1.15, -.01, 1.7), (0, -.01, 3.0)], [(0, 1, 2)], 'iron', own=420)
    for s in (-1, 1): B((s * 1.55 - .42, .3, -.6), (s * 1.55 + .42, 4, .95), 'iron'); gable(s * 1.55 - .42, .3, s * 1.55 + .42, 4, .95, .45, 'slate')
    for i in range(5): pointed(.34, .62, 'molten', T((-1.98, .75 + i * .75, .15)) @ RZ(-math.pi / 2)); pointed(.3, .5, 'molten', T((-1.16, .75 + i * .75, 1.02)) @ RZ(-math.pi / 2)); B((-2.12, .33 + i * .75, -.4), (-1.95, .45 + i * .75, .85), 'iron')
    pointed(.8, 1.15, 'flame', T((0, -.03, 0))); c = T((0, -.03, 1.95)) @ RX(math.pi / 2); lathe([(0, 0), (.48, 0)], 'moon', DARK, c, 28); [tube([tuple(c @ Vector((r * math.cos(a), r * math.sin(a), .02))) for a in np.linspace(0, math.tau, 25)], .03, 'iron', n=5) for r in (.5, .2)]; [tube([tuple(c @ Vector((.2 * math.cos(a), .2 * math.sin(a), .02))), tuple(c @ Vector((.5 * math.cos(a), .5 * math.sin(a), .02)))], .016, 'iron', n=4) for a in np.linspace(0, math.tau, 9)[:-1]]
    for s in (-1, 1): B((s * 1.15 - .17, -.2, -.5), (s * 1.15 + .17, .15, 2.4), 'iron'); lathe([(.24, 2.4), (0, 3.3)], 'slate', WALL, (s * 1.15, -.02, 0), 4, False)
    for i, (x, y, h) in enumerate(((2.7, 1.6, 3.6), (3.35, 2.6, 4.1), (2.75, 3.6, 3.3))):
        lathe([(.27, -.6), (.17, h), (.22, h), (.22, h + .12), (.13, h + .12)], 'terracotta', WALL, (x, y, 0), 18); (tube([(x + .1 * k + .03 * k * k + .1 * math.sin(k * 1.3), y, h + .1 + .2 * k) for k in range(9)], lambda t: .05 + .16 * t, 'smoke', CLOUD) if i < 2 else None)
    put([(-.13, -.1, .03), (.13, -.1, .03), (.2, -1.3, .03), (-.05, -2.2, .03), (-.4, -2.3, .03), (-.1, -1.3, .03)], [(0, 1, 2, 5), (5, 2, 3, 4)], 'molten', THING, (0, 0, .02)); q = np.random.default_rng(2)
    for i in range(24): a = i * 2.4; r = 1.6 * (i / 24) ** .5; puff(-1.6 + r * 1.9 * math.cos(a), 3.2 + r * .5 * math.sin(a), 7.0 + .35 * math.sin(i * 1.3), q.uniform(.55, .95), i, 'storm', CLOUD); tube([(-3.9 + .24 * i, 3.1, 6.4 - .2 * (i % 3)), (-4.3 + .24 * i, 3.1, 4.3 + .3 * (i % 4))], .02, 'storm', n=4)
    put([(0, 0, 0), (.22, 0, .05), (.02, 0, -.75), (.25, 0, -.7), (-.2, 0, -1.9), (-.04, 0, -.98), (-.24, 0, -1.02)], [(0, 1, 2), (2, 1, 3), (2, 3, 5), (6, 2, 5), (6, 5, 4)], 'bolt', THING, T((-2.5, 2.5, 6.5)) @ SZ(1.7)); night('foundry', (0, -.9, .7), 120, (1, .27, .04)); night('foundry', (-2.7, 2, 4), 200, (.55, .65, 1)); night('foundry', (2.2, -1, 1.5), 35, (1, .4, .12))
    socket(-1.5, -1.7, .42, 0)
# ---------- CAMPFIRE: a clearing, a half ring of stalls ----------
def campfire():
    for a in np.linspace(0, 6.28, 9)[:-1]: put(BLOBS[1], None, 'rock', THING, T((.3 * math.cos(a), .3 * math.sin(a), 0)) @ SZ(.1, .08, .08))
    for a in (0, 1.05, 2.1): tube([(-.26 * math.cos(a), -.26 * math.sin(a), .05), (.2 * math.cos(a), .2 * math.sin(a), .2)], .035, 'bark', n=6)
    for i, (x, y, h) in enumerate(((0, 0, .85), (.12, .05, .55), (-.12, -.03, .6), (.02, -.1, .45))): lathe([(0, .1), (.11, .22), (.085, .22 + h * .35), (0, .1 + h)], 'flame', THING, (x, y, 0), 9)
    [puff(.1 * k, .05 * k, 1.1 + .42 * k, .09 + .05 * k, k) for k in range(5)]
    for i, a in enumerate(np.linspace(-.25, math.pi + .25, 5)):
        def stall(): B((-.5, 0, -.1), (.5, .5, .38), ('wood', 'red', 'cream', 'orange', 'dark')[i]); [tube([(x, y, 0), (x, y, z)], .022, 'bark', n=5) for x in (-.55, .55) for y, z in ((-.1, .85), (.6, 1.0))]; n = 8; [put([(-.62 + 1.24 * k / n, -.22, .82), (-.62 + 1.24 * (k + 1) / n, -.22, .82), (-.62 + 1.24 * (k + 1) / n, .7, 1.06), (-.62 + 1.24 * k / n, .7, 1.06)], [(0, 1, 2, 3)], 'felt' if k % 2 else ('teal', 'red', 'violetcloth', 'orange', 'green')[i], THING) for k in range(n)]; put(BLOBS[0], None, 'lamp', THING, T((.3, -.15, .66)) @ SZ(.06))
        inside(T((2.15 * math.cos(a), 1.75 * math.sin(a), 0)) @ RZ(a - math.pi / 2), stall)
    for x, y, r in ((-3.4, .2, 1), (-3.2, 1.5, .8), (3.5, 1.3, .9), (.9, 3.3, .8)): lathe([(.52 * r, -.05), (.45 * r, .12 * r), (.04, .95 * r), (0, 1.0 * r)], 'sheet', WALL, (x, y, 0), 7, False); tube([(x, y, .9 * r), (x, y, 1.1 * r)], .015, 'bark', n=4)
    [tube([(x, -1.5, 0), (x, -1.5, 1.2)], .025, 'bark', n=5) for x in (-2.6, -1.3)]
    night('campfire', (0, -.1, .75), 230, (1, .2, .03)); night('campfire', (-3, .6, .9), 30, (1, .5, .2)); night('campfire', (2.6, .3, .8), 40, (1, .42, .15)); socket(.55, -1.75, .4, 0)
# ---------- SNOWY CLEARING: the tree with lights on ----------
def snowy():
    n = 9
    for i in range(n): k = i / n; v, f = spray(1.0 * (1 - k) ** .9 + .08, 13, -.05, 300 + i, .22); v = [Vector(p) for p in v]; v[0].z += .5; put(v, f, 'pine', LEAF, T((0, 0, .35 + 2.5 * k)) @ RZ(i * .7))
    for i in range(46): k = (i + .5) / 46; r = .98 * (1 - k) ** .9 + .04; a = i * 2.4; put(BLOBS[0], None, ('lamp', 'neon pink', 'moon', 'p1')[i % 4] if i % 2 else 'lamp', THING, T((r * math.cos(a), r * math.sin(a), .3 + 2.55 * k)) @ SZ(.045), own=700)
    s = [(r * math.sin(a), 0, r * math.cos(a)) for a, r in ((math.pi * j / 5, .3 if j % 2 == 0 else .12) for j in range(10))]; put(s, [tuple(range(10))], 'lamp', THING, (0, -.02, 3.15)); tube([(0, 0, -.1), (0, 0, .6)], .09, 'bark', n=7)
    night('pines', (0, -1.3, 1.1), 130, (1, .72, .36)); night('pines', (1, 1.0, 1.6), 70, (1, .7, .4)); socket(1.35, -1.3, .36, 0)
# ---------- STEPPE: felt tents, and riders far out ----------
def horse(rider, p):
    q = lambda a: .16 * math.sin(p + a); tube([(-.2, 0, .32), (0, 0, .33), (.2, 0, .34)], lambda t: .085 + .015 * math.cos(t * 6), 'bark', THING, 8, own=720); tube([(.18, 0, .36), (.3, 0, .52), (.36, 0, .56)], lambda t: .055 - .012 * t, 'bark', THING, 7, own=720); tube([(.33, 0, .57), (.47, 0, .49)], .035, 'bark', THING, 6, own=720); tube([(-.22, 0, .36), (-.36, 0, .36), (-.46, 0, .28)], lambda t: .03 - .015 * t, 'dark', THING, 5)
    [tube([(x, s, .3), (x + q(a) * .6, s, .15), (x + q(a) * 1.3, s, .02)], .022, 'bark', THING, 5, own=720) for x, s, a in ((.18, .04, 0), (.16, -.04, .8), (-.18, .04, 3), (-.16, -.04, 3.8))]
    if rider: tube([(0, 0, .38), (.03, 0, .6)], .06, 'red', THING, 7); put(BLOBS[0], None, 'felt', THING, T((.04, 0, .63)) @ SZ(.05)); tube([(.05, -.05, .5), (.2, -.07, .95)], .01, 'dark', n=4); put(BLOBS[0], None, 'flame', THING, T((.21, -.07, .97)) @ SZ(.05))
def steppe():
    for x, y, r in ((0, .4, 1.05), (-1.9, 1.3, .85), (1.7, 1.7, .8)): lathe([(.78 * r, -.1), (.8 * r, .5 * r), (.3 * r, .88 * r), (.16 * r, .93 * r), (0, .93 * r)], 'felt', WALL, (x, y, 0), 26); [tube([(x + .815 * r * math.cos(a), y + .815 * r * math.sin(a), z * r) for a in np.linspace(0, 6.283, 30)], .022, 'orange', n=5) for z in (.16, .42)]; B((x - .15 * r, y - .84 * r, 0), (x + .15 * r, y - .76 * r, .44 * r), 'orange', DARK)
    for i, (x, y) in enumerate(((5.5, -1.5), (4.6, -.7), (3.9, -1.6), (3.0, -.9))): inside(T((x, y, (Z(x * 1.35 + WHERE['steppe'][0], y * 1.35 + WHERE['steppe'][1]) - Z(*WHERE['steppe'])) / 1.35)) @ RZ(.1) @ SZ(1.3), lambda: horse(True, i * 1.9)); [puff(x - .55 - .22 * k, y + .05, .05, .07 + .02 * k, i + k, 'dust') for k in range(2)]
    inside(T((1.5, -.35, 0)) @ RZ(2.6) @ SZ(1.15), lambda: horse(False, 0)); lathe([(0, .05), (.12, .12), (0, .5)], 'flame', THING, (-1.05, -.6, 0), 9); night('steppe', (-1.05, -.8, .5), 110, (1, .5, .2)); socket(.3, -1.9, .38, 0)
# ---------- PARIS, across the water ----------
def paris():
    def house(w, d, h, s, mt='stone'):
        block(0, 0, w, d, h, mt, s); e = .05; u = .16; put([(-e, -e, h), (w + e, -e, h), (w + e, d + e, h), (-e, d + e, h), (u, u, h + .42), (w - u, u, h + .42), (w - u, d - u, h + .42), (u, d - u, h + .42)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], 'slate', WALL); [B((x, -.03, h + .05), (x + .14, .1, h + .27), 'stone', DARK) for x in np.arange(.16, w - .2, .32)]; [B((x, d * .4, h + .4), (x + .1, d * .7, h + .62), 'terracotta', THING) for x in (.25, w - .4)]
    for i, (x, y, a, w, h) in enumerate(((-3.3, .75, .05, 1.35, 1.0), (-1.85, .85, .0, 1.3, 1.15), (.95, .95, -.05, 1.35, 1.1), (2.35, .7, -.12, 1.3, .95), (-2.7, 2.0, .05, 1.5, 1.15), (1.5, 2.05, -.06, 1.5, 1.2), (-4.2, -.55, .35, .95, .9))): inside(T((x, y, 0)) @ RZ(a), lambda: house(w, .95, h, 500 + i))
    # the tower of 1889: four legs that become one
    R_at = lambda t: .78 * (1 - t) ** 2.1 + .035; c = Vector((.25, 2.5, 0)); tall = 4.6
    for sx in (-1, 1):
        for sy in (-1, 1): tube([c + Vector((sx * R_at(t), sy * R_at(t), tall * t)) for t in np.linspace(0, 1, 16)], lambda t: .085 * (1 - t) + .028, 'iron', THING, 5, own=730)
    for t in (.17, .36): r = R_at(t) + .07; B((c.x - r, c.y - r, tall * t), (c.x + r, c.y + r, tall * t + .12), 'iron', THING, own=731)
    for i in range(9):
        t, u = .02 + i * .09, .02 + (i + 1) * .09
        for s in (-1, 1): tube([c + Vector((s * R_at(t), -R_at(t), tall * t)), c + Vector((-s * R_at(u), -R_at(u), tall * u))], .016, 'iron', THING, 4, own=730); tube([c + Vector((-R_at(t), s * R_at(t), tall * t)), c + Vector((-R_at(u), -s * R_at(u), tall * u))], .016, 'iron', THING, 4, own=730)
    put(BLOBS[0], None, 'lamp', THING, T(c + Vector((0, 0, tall + .02))) @ SZ(.08))
    for i, x in enumerate(np.arange(-3.6, 4.0, .72)): tree(x + WHERE['paris'][0], -.2 + .05 * (i % 2) + WHERE['paris'][1], .2, i) if False else (tube([(x, -.25, 0), (x, -.25, .3)], .025, 'bark', n=5), put(BLOBS[i % 5], None, 'bush', LEAF, T((x, -.25, .22)) @ SZ(.2)))
    for i, x in enumerate(np.arange(-3.2, 4, 1.44)): tube([(x, -.62, 0), (x, -.62, .5)], .014, 'dark', n=4); put(BLOBS[0], None, 'lamp', THING, T((x, -.62, .5)) @ SZ(.05))
    B((-1.5, -.78, 0), (-1.05, -.55, .2), 'green', WALL); put([(-1.5, -.55, .2), (-1.05, -.55, .2), (-1.05, -.48, .45), (-1.5, -.48, .45)], [(0, 1, 2, 3)], 'green', THING); inside(T((1.7, -.75, 0)), lambda: (B((-.18, -.09, .1), (.18, .09, .3), 'dark', DARK), [cyl(.09, -.11, .11, 'wood', THING, T((x, 0, .09)) @ RX(math.pi / 2), 14) for x in (-.15, .15)]))
    for i in range(3): night('paris', (-2.4 + 2.3 * i, -.9, .7), 55, (1, .68, .34))
    night('paris', (.25, 1.4, 1), 60, (1, .6, .3)); socket(.25, -.85, .36, 0)
# ---------- ORBIT, above the edge of the map ----------
def orbit():
    lathe([(1.5 * math.sin(a), -1.5 * math.cos(a)) for a in np.linspace(0, math.pi, 25)], 'planet', WALL, (2.9, 1.2, .1), 44); tilt = T((2.9, 1.2, .1)) @ RX(.42) @ RY(-.38)
    for r0, r1, m in ((1.9, 2.25, 'cream'), (2.35, 2.75, 'stone')): lathe([(r0, 0), (r1, 0), (r1, .015), (r0, .015)], m, THING, tilt, 72, False)
    def ring():
        n = 48; v = [((1.25 + .2 * math.cos(b)) * math.cos(a), (1.25 + .2 * math.cos(b)) * math.sin(a), .2 * math.sin(b)) for a in np.linspace(0, math.tau, n, endpoint=False) for b in np.linspace(0, math.tau, 10, endpoint=False)]; put(v, [(i * 10 + k, i * 10 + (k + 1) % 10, ((i + 1) % n) * 10 + (k + 1) % 10, ((i + 1) % n) * 10 + k) for i in range(n) for k in range(10)], 'white', WALL, soft=True)
        for i in range(24): a = math.tau * i / 24; B((-.06, -.01, -.06), (.06, .01, .06), 'warm' if i % 3 else 'moon', DARK, RZ(a) @ T((0, -1.455, 0)))
        [tube([(0, 0, 0), (1.1 * math.cos(a), 1.1 * math.sin(a), 0)], .05, 'steel', n=7) for a in np.linspace(.4, .4 + math.tau, 5)[:-1]]; lathe([(0, -.45), (.2, -.4), (.24, .3), (.1, .45), (0, .75)], 'gold', THING, None, 20)
        for s in (-1, 1): B((s * 2.55 - .75, -.3, -.01), (s * 2.55 + .75, .3, .01), 'blue', DARK); tube([(s * 1.4, 0, 0), (s * 1.9, 0, 0)], .03, 'steel', n=5)
    inside(RX(.95) @ RY(.25), ring); q = np.random.default_rng(8)
    for i in range(26): x, y = q.uniform(-7, 8), q.uniform(-1.5, 3.5); s = q.uniform(.03, .07); (put([(0, 0, s * 2), (s * .35, 0, s * .35), (s * 2, 0, 0), (s * .35, 0, -s * .35), (0, 0, -s * 2), (-s * .35, 0, -s * .35), (-s * 2, 0, 0), (-s * .35, 0, s * .35)], [tuple(range(8))], 'moon', DARK, T((x, 0, y)) @ RX(-.6)) if math.hypot(x, y) > 2.9 and math.hypot(x - 3, y - 2) > 3 else None)
    night('orbit', (-1.5, -3, 1.2), 160, (.7, .8, 1)); night('orbit', (1, -2.5, 2), 120, (1, .85, .65)); inside(T((-1.1, -1.3, -1.35)) @ RX(.5), lambda: socket(0, 0, .36, 0))

for p_, f_ in (('balcony', city), ('foundry', foundry), ('campfire', campfire), ('pines', snowy), ('steppe', steppe), ('paris', paris)): inside(spot(p_) @ SZ(1.35 if p_ == 'steppe' else 1.25 if p_ == 'pines' else 1), f_)
inside(T((*WHERE['orbit'], HIGH)) @ SZ(1.5), orbit)

# ---------- a cabin that is a present: in the drawing only for whoever has unwrapped it ----------
def cabin():
    B((-.75, -.5, -.3), (.75, .5, .62), 'wood', own=760); [B((-.76, -.51, z), (.76, -.49, z + .02), 'bark', own=761) for z in (.12, .28, .44)]; gable(-.75, -.5, .75, .5, .62, .55, 'snowy', .16, 'x'); B((.3, .0, .7), (.52, .22, 1.5), 'rock'); B((-.5, -.53, .2), (-.15, -.5, .48), 'warm', DARK); B((.12, -.53, 0), (.4, -.5, .5), 'red', DARK); B((-.75, .0, .2), (-.77, .3, .48), 'warm', DARK); [puff(.42 + .12 * k, .1, 1.65 + .24 * k, .1 + .05 * k, k, 'smoke', CLOUD) for k in range(4)]
    night('cabin', (-.3, -1.1, .6), 45, (1, .55, .22)); socket(.9, -1.1, .3, 0)
n_ = len(scene.objects); inside(T((*WHERE['cabin'], Z(*WHERE['cabin']))) @ SZ(1.25), cabin); CABIN = [o for o in list(scene.objects)[n_:] if o.type == 'MESH']

# ---------- odd things in the empty land: nobody says what they are ----------
def horn():
    p = [(.05, 0), (.07, .6), (.12, 1.1), (.24, 1.55), (.5, 1.95), (.95, 2.2), (1.02, 2.2), (.55, 1.9)]; at = T((0, 0, .95)) @ RZ(-.5) @ RX(.75); lathe(p, 'gold', WALL, at, 22); [tube([tuple(at @ Vector((r * math.cos(a), r * math.sin(a), z))) for r, z in p[:6]], .018, 'bark', n=4) for a in np.linspace(0, math.tau, 12)[:-1]]
    lathe([(.3, 2.0), (0, 1.5)], 'dark', DARK, at, 20); tube([tuple(at @ Vector((0, 0, .05))), (0, .1, .6), (.05, .1, -.1)], .07, 'bark', n=7); B((-.45, -.3, -.2), (.5, .45, .42), 'wood'); tube([(.5, .1, .2), (.75, .1, .2), (.75, .1, .45)], .03, 'dark', n=5)
def stones():
    # a ring of them, each with a groove, and something in it that can be moved
    for i, a in enumerate(np.linspace(0, math.tau, 8)[:-1]):
        def one(): h = (1.5, 1.15, 1.35, 1.0, 1.45, 1.25, 1.1)[i]; B((-.22, -.1, -.2), (.22, .1, h), 'rock'); B((-.03, -.115, .15), (.03, -.1, h - .15), 'black', DARK); k = .3 + .6 * ((i * .37) % 1) * (h - .4); B((-.13, -.19, k), (.13, -.1, k + .13), 'cream', THING)
        inside(T((1.25 * math.cos(a), .95 * math.sin(a), 0)) @ RZ(.1 * math.sin(i * 5)) @ RX(.04 * math.cos(i * 3)), one)
inside(T((*WHERE['horn'], Z(*WHERE['horn']))) @ SZ(1.15), horn); inside(T((*WHERE['stones'], Z(*WHERE['stones']))) @ SZ(1.1), stones)
def serpent():
    """here be dragons: a cable that has been in the sea for too long"""
    x = 0
    for i, r in enumerate((.72, .6, .46)): tube([(x + r - r * math.cos(a), .1 * math.sin(a * 2 + i), 1.25 * r * math.sin(a) - .05) for a in np.linspace(0, math.pi, 22)], .2 - .035 * i, 'cord', WALL, 12); [tube([(x + r - r * math.cos(a) + (.215 - .035 * i) * math.cos(a) * math.cos(b) * -1, .1 * math.sin(a * 2 + i) + (.215 - .035 * i) * math.sin(b), 1.25 * r * math.sin(a) - .05 + (.215 - .035 * i) * math.sin(a) * math.cos(b)) for b in np.linspace(0, 6.283, 14)], .012, 'dark', THING, 4) for a in np.linspace(.4, 2.74, 7)]; x += 2 * r + .32
    neck = spline([(-.45, 0, -.1), (-.62, 0, .5), (-.85, 0, 1.05), (-1.3, 0, 1.32), (-1.62, 0, 1.28)], 8); tube(neck, .2, 'cord', WALL, 12); at = T((-1.55, 0, 1.3)) @ RY(-1.75); lathe([(.22, 0), (.3, .08), (.3, .62), (.24, .72), (.13, .74)], 'black', THING, at, 20); lathe([(.1, .72), (.1, 1.1), (.07, 1.14), (.1, 1.2), (.05, 1.34), (0, 1.38)], 'brass', THING, at, 16); [put(BLOBS[0], None, 'white', THING, T((-1.85, s * .27, 1.5)) @ SZ(.085)) for s in (-1, 1)]; [put(BLOBS[0], None, 'black', DARK, T((-1.88, s * .34 - .03, 1.52)) @ SZ(.04)) for s in (-1, 1)]
inside(T((14.2, -5.2, 0)) @ RZ(-.1) @ SZ(.85), serpent)

# ---------- woods, and the roads between ----------
ROADS = [spline(p) for p in ([(2.6, 3.6), (2.2, 6), (.6, 8.2), (.4, 10.2), (1.0, 12.4)], [(2.2, 6), (4.5, 7.3), (7.5, 7.2), (10.2, 7.6), (18.5, 7.4)], [(-4.2, 3.9), (-5.4, 5.8), (-8.0, 7.2), (-9.6, 8.6)], [(.5, 8.4), (-3.5, 9.0), (-7.6, 9.2)], [(-12.2, 13.0), (-12.6, 15.5), (-11.5, 17.5), (-12.6, 19.2)], [(18.5, 7.4), (21, 11), (20.4, 15), (19.6, 18.2)])]
for r in ROADS: way([tuple(p) for p in r], .16)
def woods():
    q = np.random.default_rng(3); rd = np.array([tuple(p) for r in ROADS for p in r]); taken = np.empty((0, 3)); n = 0
    for _ in range(9000):
        x, y = q.uniform(-25, 27), q.uniform(2.5, 30); dc, dp = math.hypot(x - WHERE['campfire'][0], y - WHERE['campfire'][1]), math.hypot(x - WHERE['pines'][0], y - WHERE['pines'][1]); deep = dc < 8.5 or dp < 7
        if not deep and (x > 13 and y > 12 or bumps(x, y, .8) < .12 or q.random() < .5): continue
        if y < shore(x) + 3.6 or any(math.hypot(x - a, (y - b) * 1.1) < r for a, b, r, _z in PADS) or (x > 1.2 and y < 5.4) or (-9.6 < x < -3.0 and y < 4.9) or np.hypot(rd[:, 0] - x, rd[:, 1] - y).min() < .5: continue
        if y + 1.1 * bumps(x, y, .9) > 23.6 + 5 * smooth(6, -2, x) or dp < 7 and q.random() < .8 or any(a < x < b and c < y < d for a, b, c, d in CLEAR): continue
        cold = Z(x, y) > 2.6 and x < -4; r = q.uniform(.26, .42) if deep or cold else q.uniform(.22, .34)
        if len(taken) and (np.hypot(taken[:, 0] - x, taken[:, 1] - y) < (taken[:, 2] + r) * (.95 if deep else .9)).any(): continue
        taken = np.vstack([taken, (x, y, r)]); n += 1; fir(x, y, r * 3.4, n, cold) if deep or cold else tree(x, y, r, n)
    print('trees', n, flush=True)
woods()
