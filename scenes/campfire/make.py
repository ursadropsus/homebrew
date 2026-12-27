"""Builds the pictures of the CAMPFIRE scene in Blender: a clearing at night, in layers that shift apart as the rack scrolls.

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P scenes\\campfire\\make.py -- [options]
      --samples 128    render quality      --scale 1    0.5 = a quick look      --only sky,far,trees,ground,near

Each layer is rendered three times: by moonlight (<layer>.webp, see-through), and by the fire burning a little to the
left and to the right (<layer>-a.webp, <layer>-b.webp: light to add). look.js mixes those two, so shadows dance.
Flames, sparks and stars are drawn live. place.json says where the fire is.
"""
import sys
from pathlib import Path
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from blend import *

FIRE = Vector((1.08, 6.5, 0))
EVERY = 'sky,far,trees,ground,near'

# ---------- painted: sky glow and mountains ----------
def sky():
    w, h = W // 2, H // 2
    y, x = np.mgrid[0:h, 0:w]; u, v = x / w, y / w
    low = smooth(0.0, 0.36, v)[..., None]
    c = np.array([0.0035, 0.0055, 0.016]) * (1 - low) + np.array([0.013, 0.026, 0.045]) * low
    c = c + np.array([0.030, 0.020, 0.014]) * smooth(0.24, 0.40, v)[..., None] * 0.5       # the last of the day
    d = (u - 0.60) * 0.80 + (v - 0.16) * 0.60 + (noise(w, h, 4) - 0.5) * 0.10               # distance to the Milky Way
    band, core = np.exp(-(d / 0.115) ** 2), np.exp(-(d / 0.045) ** 2)
    dust = smooth(0.50, 0.66, noise(w, h, 9, 6)) * np.exp(-((d + 0.012) / 0.05) ** 2)
    cloud = noise(w, h, 12, 6) ** 1.6
    milk = (band * 0.45 + core * 0.9) * cloud * (1 - 0.85 * dust)
    c = c + milk[..., None] * (np.array([0.050, 0.052, 0.078]) * (1 - core[..., None]) + np.array([0.085, 0.066, 0.068]) * core[..., None])
    save('sky', c)
def far():
    light, alpha = np.zeros((H, W, 3)), np.zeros((H, W))
    y = np.arange(H)[:, None] / W
    for base, tall, cells, col, haze in ((0.315, 0.12, 3, (0.0075, 0.0135, 0.026), 0.022), (0.335, 0.06, 6, (0.0035, 0.0065, 0.012), 0.010)):
        n = noise(W, 4, cells, 8, 0.48)[0]; n = 1 - np.abs(n - 0.5) * 4.2                  # sharp ridges
        ridge = base - tall * np.clip(n, -0.2, 1)
        a = np.clip((y - ridge) * W, 0, 1)
        g = smooth(0, 0.13, y - ridge)[..., None]
        c = np.array(col) * (1 - g) + np.array([0.6, 1, 1.5]) * haze * g
        light = light * (1 - a[..., None]) + c * a[..., None]; alpha = alpha * (1 - a) + a
    save('far', light, alpha)
if only('sky', EVERY): sky()
if only('far', EVERY): far()

# ---------- things ----------
material('earth', (0.13, 0.095, 0.06), vary=0.5, scale=5, bump=0.7)
material('grass', (0.11, 0.15, 0.045), vary=0.4, scale=1.5)
material('needles', (0.05, 0.095, 0.045), vary=0.4, scale=1.2)
material('bark', (0.12, 0.075, 0.045), vary=0.5, scale=9, bump=0.9)
material('cut', (0.45, 0.30, 0.16), vary=0.2, scale=20)
material('stone', (0.22, 0.21, 0.20), vary=0.4, scale=7, bump=0.6)
material('tent', (0.50, 0.30, 0.10), 0.8, vary=0.08, scale=3)
material('inside', (0.05, 0.035, 0.03))
material('rope', (0.6, 0.55, 0.45))
material('char', (0.02, 0.017, 0.015), vary=0.5, scale=18, bump=0.9)
material('enamel', (0.07, 0.16, 0.22), 0.25)
shining('ember', (1, .16, .02), 5, 'embers')
def lump(x, y): return 0.07 * math.sin(x * 0.9 + 1) * math.cos(y * 0.7) + 0.03 * math.sin(x * 2.3 + y * 1.7)
def ground_z(x, y):
    d = math.hypot(x - FIRE.x, y - FIRE.y)
    return lump(x, y) * min(1, d / 2.5) + 0.02 * max(0, y - 9)
def floor(name, x0, x1, y0, y1, n, wavy=0):
    nx, ny = n, round(n * (y1 - y0) / (x1 - x0)); v = []
    for j in range(ny + 1):
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx; y = y0 + (y1 + wavy * math.sin(x * 1.1) - y0) * j / ny
            v.append((x, y, ground_z(x, y) + R.uniform(-.012, .012)))
    return mesh(name, v, [(k, k + 1, k + nx + 2, k + nx + 1) for j in range(ny) for i in range(nx) for k in [j * (nx + 1) + i]], 'earth', True)
def sprigs(v, f, p, along, side, up, length, count, R_=R):
    """needles on both sides of a twig, as slim triangles"""
    for i in range(count):
        t = (i + R_.random()) / count; q = p + along * (length * t)
        for sgn in (-1, 1):
            d = (along * 0.7 + side * sgn * R_.uniform(.6, 1.1) + up * R_.uniform(-.35, .25)).normalized() * (length * 0.34 * (1.1 - t * 0.7) * R_.uniform(.7, 1.2))
            w = along * (length * 0.05); k = len(v); v += [q - w, q + w, q + d]; f.append((k, k + 1, k + 2))
def pine(i):
    """a spruce one unit tall"""
    v, f = [], []; whorls = 38
    for j in range(whorls):
        t = j / whorls; z = 0.06 + 0.92 * t; reach = 0.23 * (1 - t) ** 0.85 + 0.012
        for k in range(11 if t < .8 else 6):
            a = 2.399 * (j * 8 + k) + R.uniform(-.3, .3); L = reach * R.uniform(.65, 1.15)
            out = Vector((math.cos(a), math.sin(a), 0)); p = Vector((0, 0, z + R.uniform(-.012, .012))); side = Vector((-math.sin(a), math.cos(a), 0))
            droop = 0.10 - 0.65 * (1 - t)
            for s in range(3):                        # the branch bends down, its tip up again
                along = (out + Vector((0, 0, droop + s * 0.28))).normalized(); sprigs(v, f, p, along, side, Vector((0, 0, 1)), L / 3 * 1.6, 13); p = p + along * (L / 3)
    return mesh(f'pine{i}', v, f, 'needles')
pines = [pine(i) for i in range(5)]
trunk = tube('trunk', (0, 0, -0.02), (0, 0, 0.97), 0.013, 0.002, 'bark', 8, 0.1)
def tree(layer, x, y, h):
    z = ground_z(x, y) - 0.05; turn = (R.uniform(-.03, .03), R.uniform(-.03, .03), R.uniform(0, 6.28)); fat = h * R.uniform(.85, 1.25)
    put(layer, R.choice(pines), (x, y, z), turn, (fat, fat, h)); put(layer, trunk, (x, y, z), turn, (h, h, h))
def tuft(i):
    v, f = [], []
    for _ in range(70):
        x, y = R.gauss(0, .28), R.gauss(0, .28); h = R.uniform(.06, .20); a = R.uniform(0, 6.28); lean = R.uniform(.02, .11); w = .006
        s, d = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0)); p = Vector((x, y, -.01)); k = len(v)
        v += [p - s * w, p + s * w, p + d * lean * .4 + Vector((0, 0, h * .6)) + s * w * .7, p + d * lean * .4 + Vector((0, 0, h * .6)) - s * w * .7, p + d * lean + Vector((0, 0, h))]
        f += [(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4)]
    return mesh(f'tuft{i}', v, f, 'grass')
tufts = [tuft(i) for i in range(6)]
stones = [rock(i) for i in range(6)]

# ---------- the place ----------
put('ground', floor('clearing', -15, 15, 0.2, 13, 170, 0.5))
put('trees', floor('forest floor', -60, 60, 12, 70, 90))
for _ in range(1500):
    x, y = R.uniform(-9, 10), R.uniform(1.2, 13)
    d = math.hypot(x - FIRE.x, y - FIRE.y)
    if d < 1.5 + R.random() * 1.6 or abs(x) > 1.2 + y * 0.85: continue
    put('ground', R.choice(tufts), (x, y, ground_z(x, y)), (0, 0, R.uniform(0, 6.28)), R.uniform(.5, 1.25))
for _ in range(60):
    x, y = R.uniform(-7, 8), R.uniform(2, 12)
    if math.hypot(x - FIRE.x, y - FIRE.y) > 1: put('ground', R.choice(stones), (x, y, ground_z(x, y)), (R.random() * 6, R.random() * 6, 0), R.uniform(.02, .07))
# the fire place: stones, charred logs leaning together, embers
for i in range(13):
    a = 2 * math.pi * i / 13 + R.uniform(-.08, .08); r = .62 + R.uniform(-.03, .05); s = R.uniform(.11, .16)
    put('ground', R.choice(stones), FIRE + Vector((r * math.cos(a), r * math.sin(a), s * .45)), (R.random() * 6, R.random() * 6, R.random() * 6), (s, s * 1.1, s * .85))
for i in range(7):
    a = 2 * math.pi * i / 7 + R.uniform(-.2, .2); out = Vector((math.cos(a), math.sin(a), 0))
    put('ground', tube(f'fuel{i}', FIRE + out * .46 + Vector((0, 0, .05)), FIRE - out * .08 + Vector((R.uniform(-.05, .05), 0, R.uniform(.34, .48))), .052, .040, 'char', 12, .12))
for i in range(90):
    a, r = R.uniform(0, 6.28), .42 * math.sqrt(R.random()); s = R.uniform(.018, .05)
    me = stones[i % 6].copy(); me.materials.clear(); me.materials.append(M['ember']); put('ground', me, FIRE + Vector((r * math.cos(a), r * math.sin(a), .03 + R.random() * .05)), (R.random() * 6, R.random() * 6, 0), s)
# places to sit, wood for later, a mug
def log(a, b, r): put('ground', tube('log', a, b, r, r * .95, 'bark', 22, .05, 'cut'))
log((-1.35, 6.0, .16), (-.75, 7.9, .18), .19)
log((2.75, 7.6, .17), (3.75, 6.1, .17), .18)
for x, y, z in ((4.35, 8.1, .1), (4.62, 8.1, .1), (4.89, 8.1, .1), (4.48, 8.1, .31), (4.75, 8.1, .31), (4.62, 8.1, .52)): log((x - .25, y - .45, z), (x + .25, y + .4, z), .115)
put('ground', tube('mug', (-.42, 5.75, .01), (-.42, 5.75, .12), .05, .052, 'enamel', 24))
# the tent: two slopes, an open front that looks at the fire
def tent(at, turn, w=1.25, h=1.55, d=2.3):
    v, f = [], []; nx, ny = 14, 16
    for side in (-1, 1):
        k = len(v)
        for j in range(ny + 1):
            for i in range(nx + 1):
                t, u = i / nx, j / ny; sag = .07 * math.sin(math.pi * t) + .05 * math.sin(math.pi * u) * t
                v.append((side * (w * (1 - t)) * (1 - sag * .8), (u - .5) * d, h * t - sag * h * .5 - .04 * math.sin(math.pi * u) * t))
        f += [(a, a + 1, a + nx + 2, a + nx + 1) for j in range(ny) for i in range(nx) for a in [k + j * (nx + 1) + i]]
    put('ground', mesh('tent', v, f, 'tent', True), at, (0, 0, turn))
    put('ground', mesh('back', [(-w, d / 2 - .02, 0), (w, d / 2 - .02, 0), (0, d / 2 - .02, h)], [(0, 1, 2)], 'tent'), at, (0, 0, turn))
    for s in (-1, 1):                                  # the front flaps, tied half open
        put('ground', mesh('flap', [(s * w, -d / 2, 0), (s * w * .42, -d / 2 - .12, 0), (s * w * .30, -d / 2 - .05, h * .45), (0, -d / 2, h * .98)], [(0, 1, 2, 3)], 'tent'), at, (0, 0, turn))
    m = put('ground', tube('pole', (0, -d / 2 - .02, 0), (0, -d / 2 - .02, h * 1.06), .018, .018, 'cut', 10), at, (0, 0, turn))
    for s in (-1, 1): put('ground', tube('rope', (0, -d / 2, h), (s * w * .9, -d / 2 - 1.1, 0), .006, .006, 'rope', 6), at, (0, 0, turn))
tent((-3.3, 9.2, ground_z(-3.3, 9.2)), math.radians(38))
# trees: a few beside the clearing belong to its layer, the wood stands behind
for x, y, h in ((-7.2, 9.8, 6.5), (-6.0, 11.8, 5), (-9.5, 11.8, 9), (7.6, 10.6, 7), (9.4, 11.9, 9.5), (6.3, 12.3, 4.6)): tree('ground', x, y, h)
for _ in range(150):
    y = 14 + 40 * R.random() ** 1.5; x = R.uniform(-1, 1) * (y * .95 + 3)
    gap = abs(x / y - 0.02) < .17                       # a view out to the mountains
    tree('trees', x, y, R.uniform(1.5, 3) if gap else R.uniform(3.5, 6.5) + min(3, abs(x) * .18))
# close by and out of focus: branches reaching in from above, grass below
def bough(at, aim, length):
    v, f = [], []; p = Vector(at); d = Vector(aim).normalized(); side = d.cross(Vector((0, 1, 0))).normalized(); n = 9
    for i in range(n):
        d = (d + Vector((0, 0, -.06))).normalized(); step = length / n
        sprigs(v, f, p, d, side, Vector((0, 1, 0)), step * 1.3, 10)
        for s in (-1, 1):
            a = (d * .8 + side * s * .8 + Vector((0, R.uniform(-.3, .3), 0))).normalized(); sprigs(v, f, p, a, a.cross(Vector((0, 1, 0))).normalized(), Vector((0, 1, 0)), length * .34 * (1 - i / n * .7), 22)
        p = p + d * step
    put('near', mesh('bough', v, f, 'needles'))
for at, aim, n in (((-1.35, 1.5, 2.12), (1, 0, -.22), .75), ((-1.4, 1.7, 1.95), (1, .1, -.45), .55), ((1.45, 1.6, 2.22), (-1, 0, -.30), .62)): bough(at, aim, n)
for i in range(70):
    x = R.uniform(-1.4, 1.4); put('near', R.choice(tufts), (x, 1.25 + R.random() * .3, .52 + .10 * abs(x) + R.uniform(-.04, .03)), (0, 0, R.uniform(0, 6.28)), R.uniform(.8, 1.5))

# ---------- light and pictures ----------
sun('moon', .16, (.55, .72, 1), (-5, 6, 7))
air('moon', (.35, .55, 1), .010)
for side, at in (('a', (-.20, -.12, .62)), ('b', (.20, .06, .92))): lamp(side, FIRE + Vector(at), 260, (1, .40, .11))
camera(1.35, 1.5, 26, 6.8, .55)
if only('shop', ''): shop([[.36, .9, 1], [.8, .93, 1], [.21, .97, 1.05], [.49, .99, 1.1], [.92, .86, .9], [.09, .89, .95], [.67, .99, 1.15], [.225, .865, .9], [.862, .985, 1.05], [.418, .862, .85], [.733, .862, .82], [.35, 1, 1.05], [.065, 1, 1.05], [.575, .875, .85], [.945, .95, .9], [.578, 1, .74], [.762, 1, .8], [.285, .872, .85]], 'stump', ['moon', 'a', 'embers'], 2.6, skip=('near',))
place['fire'] = {'at': spot(FIRE + Vector((0, 0, .10))), 'top': spot(FIRE + Vector((0, 0, 1.10)))}
for layer in ('trees', 'ground', 'near'):
    if only(layer, EVERY): render(layer, {'': ['moon'], 'a': ['a', 'embers'], 'b': ['b', 'embers']})
finish()
