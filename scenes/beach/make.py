"""Builds the pictures of the BEACH scene in Blender: sand at sunset, and what somebody brought along.

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P scenes\\beach\\make.py -- [options]
      --samples 128    render quality      --scale 1    0.5 = a quick look      --only far,sand,things,near

Sky, sea, waves and wet sand are drawn live by look.js, which looks through the same camera (place.json). The sand is
without its things, only with their shadows; the things are a layer of their own, so that water can run between them.
"""
import sys
from pathlib import Path
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from blend import *

EVERY = 'far,sand,things,near'
SUN = Vector((.10, 1, .075)).normalized()              # low, a little to the right; look.js has it from place.json
place['sun'] = [round(x, 5) for x in SUN]

# ---------- painted: a headland with a lighthouse ----------
def far():
    light, alpha = np.zeros((H, W, 3)), np.zeros((H, W)); x = np.arange(W) / W; y = np.arange(H)[:, None] / W
    sea = place['horizon'] * H / W
    def lay(a, c):
        nonlocal light, alpha
        light = light * (1 - a[..., None]) + c * a[..., None]; alpha = alpha * (1 - a) + a
    for reach, tall, cells, col in ((.47, .046, 5, (.105, .050, .075)), (.355, .050, 7, (.040, .020, .036))):
        n = noise(W, 4, cells, 8, .5)[0]
        edge = 1 - smooth(reach - .16, reach, x + .02 * (n - .5)); ridge = sea - tall * edge ** .7 * (.55 + .8 * n)
        lay(np.clip((y - ridge) * W, 0, 1) * np.clip((sea + .0015 - y) * W, 0, 1) * (x < reach), np.array(col) * (1 + .8 * smooth(0, .04, y - ridge)[..., None]))
    cx = .292; base = float(ridge[round(cx * W)]) + .001; top = base - .036
    tower = .0030 - .0010 * np.clip((base - y) / (base - top), 0, 1)
    for half, y0, y1, col in ((tower, top, base, (.20, .11, .10)), (.0034, top - .0012, top, (.03, .015, .025)), (.0018, top - .0075, top - .0012, (.10, .05, .05)), (.0026, top - .0098, top - .0072, (.03, .015, .025))):
        lay(np.clip((half - np.abs(x - cx)) * W + .5, 0, 1) * np.clip((y - y0) * W, 0, 1) * np.clip((y1 - y) * W, 0, 1), np.array(col))
    place['lamp'] = [cx, round((top - .0044) * W / H, 5)]
    save('far', light, alpha)

# ---------- sand ----------
material('sand', (.50, .33, .20), .95, vary=.10, scale=3, bump=.10)
material('wood', (.30, .22, .16), .8, vary=.35, scale=10, bump=.5); material('frame', (.36, .19, .09), .55, vary=.25, scale=16)
material('cloth1', (.72, .20, .12), .9); material('cloth2', (.80, .70, .52), .9); material('towel1', (.10, .33, .40), .95); material('towel2', (.75, .66, .50), .95)
material('stone', (.25, .21, .19), vary=.4, scale=9, bump=.5); material('shell', (.75, .60, .50), .5, vary=.15, scale=30)
material('tin', (.16, .36, .38), .35); material('grille', (.03, .03, .03)); material('chrome', (.7, .7, .7), .2, metal=1); material('board', (.78, .70, .55), .25); material('stripe', (.70, .16, .10), .25)
material('glass', (.30, .12, .03), .1); material('palm', (.06, .10, .03), .5, vary=.3, scale=5); material('grass', (.20, .19, .08), .8, vary=.3, scale=4); material('straw', (.55, .40, .20), .9, vary=.2, scale=40)
STEPS = []                                             # somebody walked to the water
p, a = Vector((.35, 1.6)), 1.35
for i in range(17):
    s = 1 if i % 2 else -1; a += R.uniform(-.08, .07); d = Vector((math.cos(a), math.sin(a))); STEPS.append((p + Vector((-d.y, d.x)) * s * .11, d)); p = p + d * .62
def sand_z(x, y):
    flat = 1 - float(smooth(7.5, 10, y))               # smooth where the water comes
    z = flat * (.035 * math.sin(x * .8 + y * .35) * math.sin(y * .9 + 1) + .016 * math.sin(x * 2.9 + 1.3 * math.sin(y * 1.1)) + .006 * math.sin(y * 16 + 2.2 * math.sin(x * 1.3) + x * 2))
    for q, d in STEPS:
        dx, dy = x - q.x, y - q.y
        if abs(dx) < .3 and abs(dy) < .3 and y < 10:
            u, w = dx * d.x + dy * d.y, -dx * d.y + dy * d.x; r = (u / .15) ** 2 + (w / (.058 + .012 * u / .15)) ** 2
            z += -.030 * math.exp(-r * r * 1.1) + .011 * math.exp(-(r - 1.9) ** 2 * 1.6)
    return z
def floor(x0, x1, y0, y1, step):
    nx, ny = round((x1 - x0) / step), round((y1 - y0) / step)
    v = [(x0 + i * step, y0 + j * step, sand_z(x0 + i * step, y0 + j * step)) for j in range(ny + 1) for i in range(nx + 1)]
    return mesh('sand', v, [(k, k + 1, k + nx + 2, k + nx + 1) for j in range(ny) for i in range(nx) for k in [j * (nx + 1) + i]], 'sand', True)
quad = lambda x0, x1, y0, y1: mesh('flat', [(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)], [(0, 1, 2, 3)], 'sand')
put('sand', floor(-9, 9, .8, 10, .03))
for q in ((-60, 60, 10, 40), (-40, -9, .8, 10), (9, 40, .8, 10)): put('sand', quad(*q))
stones = [rock(i) for i in range(5)]
for _ in range(90):
    x, y = R.uniform(-7, 7), R.uniform(1.6, 9); s = R.uniform(.006, .022); put('sand', R.choice(stones), (x, y, sand_z(x, y)), (R.random() * 6, R.random() * 6, 0), s)

# ---------- what stands on it ----------
def T(*at): return Vector(at)
thing = lambda me, *a: put('things', me, *a)
def chair(at, turn):
    """a deck chair seen from behind, looking at the sea"""
    g = lambda me: thing(me, at, (0, 0, turn)); w = .30
    for s in (-w, w):
        g(tube('leg', (s, -.42, .98), (s, .52, .02), .020, .020, 'frame', 10)); g(tube('leg', (s * .9, -.40, .02), (s * .9, .48, .46), .020, .020, 'frame', 10))
        g(tube('stay', (s * 1.06, -.52, .02), (s * 1.06, -.10, .62), .015, .015, 'frame', 8))
    for y, z in ((-.42, .98), (.48, .46), (.52, .03), (-.40, .03)): g(tube('bar', (-w, y, z), (w, y, z), .018, .018, 'frame', 10))
    v, f, n, m = [], [], 24, 10
    for j in range(n + 1):
        t = j / n; y = -.42 + .90 * t; z = .98 + (.46 - .98) * t - .30 * math.sin(math.pi * t) ** 1.1
        for i in range(m + 1): v.append(((i / m - .5) * .54, y, z - .02 * math.sin(math.pi * i / m)))
    for j in range(n):
        for i in range(m): k = j * (m + 1) + i; f.append(((k, k + 1, k + m + 2, k + m + 1), i % 2))
    g(mesh('canvas', v, f, ['cloth1', 'cloth2']))
def parasol(at, lean, r=1.15, h=2.05):
    g = lambda me: thing(me, at, lean); g(tube('pole', (0, 0, -.3), (0, 0, h + .06), .020, .018, 'frame', 12)); v, f = [(0, 0, h)], []; n, m = 64, 8
    for j in range(1, m + 1):
        for i in range(n):
            a = 2 * math.pi * i / n; t = j / m; sc = .5 - .5 * math.cos(a * 8); v.append((r * t * math.cos(a) * (1 - .05 * sc * t), r * t * math.sin(a) * (1 - .05 * sc * t), h - .46 * t ** 1.7 + .035 * sc * t))
    for i in range(n): f.append(((0, 1 + i, 1 + (i + 1) % n), i * 8 // n % 2))
    for j in range(m - 1):
        for i in range(n): a = 1 + j * n; f.append(((a + i, a + n + i, a + n + (i + 1) % n, a + (i + 1) % n), i * 8 // n % 2))
    g(mesh('canopy', v, f, ['cloth1', 'cloth2']))
    for i in range(8): a = math.pi * i / 4; g(tube('rib', (0, 0, h - .02), (r * .97 * math.cos(a), r * .97 * math.sin(a), h - .47), .004, .004, 'frame', 5))
chair((1.45, 5.3, .01), -.22); parasol((2.25, 5.5, 0), (math.radians(7), math.radians(-9), .3))
v, f = [], []                                          # a towel beside it
for j in range(41):
    for i in range(17): x, y = -.36 + .72 * i / 16, -.8 + 1.6 * j / 40; v.append((x, y, .022 + .010 * math.sin(x * 11 + y * 5) + .008 * math.sin(y * 9)))
for j in range(40):
    for i in range(16): k = j * 17 + i; f.append(((k, k + 1, k + 18, k + 17), 1 if j % 8 in (3, 4) or j in (0, 39) else 0))
thing(mesh('towel', v, f, ['towel1', 'towel2']), (3.15, 6.0, .01), (0, 0, -.35))
RADIO = (2.95, 4.95, .02), (0, 0, .35)                 # a portable radio, a bottle and a hat
thing(box('radio', (-.17, -.045, 0), (.17, .045, .20), 'tin'), *RADIO); thing(tube('aerial', (.14, 0, .20), (.34, .05, .62), .004, .002, 'chrome', 8), *RADIO)
for x in (-.095, .095): thing(tube('ring', (x, -.044, .085), (x, -.048, .085), .068, .068, 'chrome', 28), *RADIO); thing(tube('cone', (x, -.044, .085), (x, -.050, .085), .062, .062, 'grille', 28), *RADIO)
thing(box('dial', (-.14, -.048, .160), (.14, -.044, .188), 'towel2'), *RADIO)
for x in (-.11, .11): thing(tube('handle', (x, 0, .19), (x, 0, .245), .006, .006, 'chrome', 8), *RADIO)
thing(tube('handle', (-.115, 0, .245), (.115, 0, .245), .008, .008, 'chrome', 8), *RADIO)
thing(lathe('bottle', [(0, 0), (.031, 0), (.032, .13), (.013, .18), (.012, .235), (.014, .238), (0, .24)], 'glass'), (2.58, 5.05, -.02), (.10, -.06, 0))
thing(lathe('hat', [(.0, .10), (.055, .095), (.085, .06), (.09, .012), (.17, .0), (.205, .012)], 'straw', 40), (3.2, 6.1, .045), (.12, .05, 0))
v, f, n = [], [], 40                                   # a surfboard stuck in the sand
for j in range(n + 1):
    t = j / n; w = .26 * math.sin(math.pi * min(1, t * .94 + .05)) ** .55; z = -.25 + 2.15 * t; by = .10 * t ** 3
    for x, y in ((-w, 0), (-w * .6, -.028), (-.022, -.034), (.022, -.034), (w * .6, -.028), (w, 0), (w * .6, .026), (-w * .6, .026)): v.append((x, by + y, z))
for j in range(n):
    for i in range(8): k = j * 8; f.append(((k + i, k + (i + 1) % 8, k + 8 + (i + 1) % 8, k + 8 + i), 1 if i == 2 or 27 < j < 30 else 0))
thing(mesh('board', v, f, ['board', 'stripe'], True), (-3.0, 7.0, 0), (math.radians(-9), math.radians(8), math.radians(-24)))
def trunk(pts, r0, r1):                                # what the sea brought
    n = len(pts) - 1
    for i in range(n): thing(tube('trunk', pts[i], pts[i + 1], r0 + (r1 - r0) * i / n, r0 + (r1 - r0) * (i + 1) / n, 'wood', 16, .10))
trunk([T(-3.5, 5.15, .05), T(-2.9, 5.40, .10), T(-2.25, 5.45, .11), T(-1.6, 5.65, .15), T(-1.05, 5.65, .26)], .15, .075)
trunk([T(-2.25, 5.45, .13), T(-2.05, 5.65, .40), T(-1.98, 5.67, .62), T(-1.80, 5.73, .80)], .065, .018)
trunk([T(-1.6, 5.65, .16), T(-1.42, 5.40, .28), T(-1.30, 5.27, .30)], .05, .02); trunk([T(-2.03, 5.65, .46), T(-2.22, 5.65, .62), T(-2.30, 5.65, .78)], .035, .012)
for i in range(16): thing(lathe('shell', [(0, .010), (.012, .009), (.021, .002), (.022, 0)], 'shell', 14), (R.uniform(-4, 4), R.uniform(2.4, 8.5), .008), (R.uniform(-.4, .4), R.uniform(-.4, .4), 0), R.uniform(.6, 1.6))
def tuft(x, y, n, h):
    v, f = [], []
    for _ in range(n):
        a = R.uniform(0, 6.28); q = T(x + R.gauss(0, .10), y + R.gauss(0, .10), -.02); d = T(math.cos(a) * .35, math.sin(a) * .35, 1).normalized(); s = T(-math.sin(a), math.cos(a), 0) * .0035; L = h * R.uniform(.5, 1.1); k = len(v)
        for i in range(6): w = s * (1 - i / 5.2); v.extend((q - w, q + w)); q = q + d * L / 5; d = (d + T(math.cos(a) * .10 + .06, math.sin(a) * .10, -.05)).normalized()
        f.extend((k + i * 2, k + i * 2 + 1, k + i * 2 + 3, k + i * 2 + 2) for i in range(5))
    thing(mesh('tuft', v, f, 'grass'))
for x, y, n, h in ((-4.0, 6.5, 130, .65), (-4.6, 7.0, 150, .85), (-4.9, 6.3, 150, .9), (4.35, 6.4, 130, .75), (4.8, 6.9, 150, .9), (3.95, 5.8, 60, .45), (-3.55, 5.9, 50, .40)): tuft(x, y, n, h)
def frond(at, aim, long):                              # palm leaves reaching in from above, close and out of focus
    v, f = [], []; p, d = Vector(at), Vector(aim).normalized(); n = 34
    for i in range(n):
        q = p + d * long / n; s = d.cross(T(0, 1, 0)).normalized(); t = i / n; L = long * .34 * math.sin(math.pi * (t * .86 + .12)) ** .8
        for g in (-1, 1):
            e = (s * g + d * .75 + T(0, R.uniform(-.25, .25), -.25)).normalized(); w = d * .011; k = len(v); mid = p + e * L * .55; tip = p + e * L + T(0, 0, -L * .20)
            v.extend((p - w, p + w, mid + w * .9, mid - w * .9, tip)); f.extend(((k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4)))
        k = len(v); v.extend((p - s * .006, p + s * .006, q + s * .006, q - s * .006)); f.append((k, k + 1, k + 2, k + 3)); p = q; d = (d + T(0, 0, -.034)).normalized()
    put('near', mesh('frond', v, f, 'palm'))
EYE = 1.9
for at, aim, n in (((-1.75, 1.9, EYE + .62), (1, .05, .10), 1.15), ((-1.8, 1.8, EYE + .55), (.8, .05, -.42), .95), ((-1.65, 2.1, EYE + .85), (1, .1, .02), 1.35), ((1.95, 2.0, EYE + .82), (-1, .05, -.02), .85)): frond(at, aim, n)

# ---------- light and pictures ----------
air('dusk', (.62, .40, .52), .42)
sun('dusk', 3.2, (1, .42, .16), SUN, .03)
sun('dusk', .55, (1, .50, .42), (.2, 1, .9), 1.2)      # the bright part of the sky
camera(EYE, -3.2, 26, 5.2, 1.0)
if only('shop', ''): shop([[.38, .895, 1.1, 3], [.935, .885, .95, 3], [.52, .96, 1.1], [.84, .95, 1.05], [.1, .93, 1.1], [.68, .99, 1.1], [.24, .985, 1.05], [.6, .885, .8]], 'drift', ['dusk'], 1.15)
place['horizon'] = spot((0, 19000, EYE))[1]
if only('far', EVERY): far()
for layer in ('sand', 'things', 'near'):
    if only(layer, EVERY): render(layer, {'': ['dusk']})
finish()
