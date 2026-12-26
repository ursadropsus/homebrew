"""Builds the pictures of the STEPPE scene in Blender: a camp at night on the open plain, a fire under a cauldron, a horse at its stall, and nothing between it and the horizon.

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P scenes\\steppe\\make.py -- [options]
      --samples 128    render quality      --scale 1    0.5 = a quick look      --only sky,far,plain,camp,ground,horse,near,riders

plain = the land out to the hills, which the riders cross; camp = the felt tents; ground = here; horse = the one that is tied up (look.js moves its head, ears and tail). What the fire lights is rendered twice,
burning a little to the left and to the right (-a, -b), as in CAMPFIRE. riders.webp = one stride of the gallop in 12 steps, for three riders: red holds their light from behind, green that from torches.
Flames, stars, dust and riders are drawn live (look.js). Horses and riders are made in beast.py.
"""
import sys
from pathlib import Path
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).resolve().parent)); sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import blend
from blend import *
from beast import *

FIRE = V(.62, 6.3, 0); HORSE, TURN = V(3.02, 7.55, 0), math.pi + .30
EVERY = 'sky,far,plain,camp,ground,horse,near,riders'
SKYLINE = .5 + math.tan(math.radians(3)) / (36 / 26) * 2048 / 1296          # where the horizon is, 0..1 from the top

def sky():
    w, h = W // 2, H // 2; y, x = np.mgrid[0:h, 0:w]; u, v = x / w, y / h
    low = smooth(.10, SKYLINE, v)[..., None]; c = np.array([.0022, .0034, .0120]) * (1 - low) + np.array([.0085, .0200, .0330]) * low
    c = c + np.array([.040, .045, .038]) * (np.exp(-((SKYLINE + .01 - v) / .050) ** 2) * (.35 + .65 * np.exp(-((u - .60) / .30) ** 2)))[..., None]      # where the moon will come up
    c = c + np.array([.060, .036, .016]) * (np.exp(-((SKYLINE + .02 - v) / .024) ** 2) * np.exp(-((u - .60) / .22) ** 2))[..., None]
    v2 = v * H / W; d = (u - .43) * .60 - (v2 - .20) * .80 + (noise(w, h, 4) - .5) * .11                              # the Milky Way, standing over the plain
    band, core = np.exp(-(d / .105) ** 2), np.exp(-(d / .040) ** 2); dust = smooth(.48, .64, noise(w, h, 9, 6)) * np.exp(-((d - .010) / .046) ** 2); cloud = noise(w, h, 12, 6) ** 1.6
    milk = (band * .50 + core * 1.05) * cloud * (1 - .88 * dust) * (1 - .75 * smooth(SKYLINE - .22, SKYLINE, v))
    save('sky', c + milk[..., None] * (np.array([.052, .058, .090]) * (1 - core[..., None]) + np.array([.098, .076, .080]) * core[..., None]))
def far():
    light, alpha = np.zeros((H, W, 3)), np.zeros((H, W)); y = np.arange(H)[:, None] / W; s = SKYLINE * H / W
    for base, tall, cells, col, haze in ((s + .004, .046, 4, (.0070, .0140, .0215), .016), (s + .006, .020, 3, (.0042, .0082, .0125), .010)):
        n = noise(W, 4, cells, 6, .42)[0]; ridge = base - tall * np.clip((n - .28) * 1.9, .02, 1); a = np.clip((y - ridge) * W, 0, 1); g = smooth(0, .05, y - ridge)[..., None]
        c = np.array(col) * (1 - g) + np.array([.9, 1, 1.05]) * haze * g; light = light * (1 - a[..., None]) + c * a[..., None]; alpha = alpha * (1 - a) + a
    save('far', light, alpha)
if only('sky', EVERY): sky()
if only('far', EVERY): far()

# ---------- one stride, three riders ----------
STEPS, KINDS, CELL, SPAN = 12, 3, 160, 4.1
def riders():
    for n, c in dict(coat=.30, mane=.12, hoof=.2, cloth=.42, skin=.5, metal=.65, hide=.25, wood=.35).items(): material(n, (c, c, c), .45 if n == 'metal' else .8)
    cam = bpy.data.objects.new('side', bpy.data.cameras.new('side')); scene.collection.objects.link(cam); camera(1, 0, 26, 9, 8); scene.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = SPAN; cam.location = (.08, -9, SPAN / 2 - .16); cam.rotation_euler = (math.pi / 2, 0, 0)
    blend.W = blend.H = scene.render.resolution_x = scene.render.resolution_y = CELL
    for at, p in (((-3, 6, 5), 4), ((5, 5, 2.4), 4)): o = sun('all', p, (1, 0, 0), at)
    sun('all', 4.0, (0, 1, 0), (.4, -2.2, 5)); scene.cycles.samples = 48; light, alpha = np.zeros((KINDS * CELL, STEPS * CELL, 3), np.float32), np.zeros((KINDS * CELL, STEPS * CELL), np.float32)
    for i in range(STEPS):
        ms, at = horse(gallop(i / STEPS), detail=.35, seed=4)
        for k in range(KINDS):
            things = [put('r', m) for m in ms + rider(at['B'], k)]; a = blend.shoot(); light[k * CELL:(k + 1) * CELL, i * CELL:(i + 1) * CELL] = a[..., :3]; alpha[k * CELL:(k + 1) * CELL, i * CELL:(i + 1) * CELL] = a[..., 3]
            for o in things: bpy.data.objects.remove(o)
            layers['r'].clear()
    save('riders', light, alpha, 99.5, 86); place['riders'] = {'steps': STEPS, 'kinds': KINDS, 'span': SPAN, 'foot': .16}
if opt('only', '') == 'riders': riders(); finish(); sys.exit()

# ---------- things ----------
material('earth', (.115, .092, .055), vary=.45, scale=4, bump=.6); material('grass', (.21, .185, .080), vary=.45, scale=1.1); material('bark', (.13, .085, .05), vary=.5, scale=9, bump=.8); material('wood', (.24, .15, .08), .8, vary=.45, scale=8, bump=.5); material('cut', (.45, .30, .16), vary=.2, scale=20)
material('stone', (.21, .20, .19), vary=.4, scale=7, bump=.6); material('char', (.02, .017, .015), vary=.5, scale=18, bump=.9); material('iron', (.045, .042, .040), .42, vary=.4, scale=14, bump=.4, metal=.7); material('feltw', (.52, .47, .38), .95, vary=.18, scale=3, bump=.25); material('band', (.30, .055, .035), .9, vary=.2, scale=8)
material('rope', (.42, .33, .20)); material('coat', (.235, .120, .048), .55, vary=.22, scale=3); material('mane', (.022, .014, .010), .42); material('hoof', (.05, .04, .03), .5); material('black', (.012, .010, .010), .5); material('hay', (.48, .36, .14), .9, vary=.3, scale=12); material('red', (.36, .040, .030), .8, vary=.2, scale=10); material('blue', (.030, .095, .22), .8, vary=.2, scale=10)
material('gold', (.62, .40, .12), .35, metal=.9); material('hide', (.13, .060, .028), .5, vary=.3, scale=9, bump=.3); material('eye', (.004, .003, .003), .08); material('metal', (.45, .43, .40), .35, metal=.9)
shining('ember', (1, .16, .02), 5, 'embers'); shining('inside', (1, .42, .12), 1.6, 'tents')
def ground_z(x, y):
    d = math.hypot(x - FIRE.x, y - FIRE.y); return (.05 * math.sin(x * .7 + 1) * math.cos(y * .6) + .02 * math.sin(x * 2.1 + y * 1.5)) * min(1, d / 2.5) * min(1, 30 / max(30, y)) + .55 * math.sin(x * .021 + 1.3) * math.sin(y * .024) * smooth(20, 60, y)
def floor(name, x0, x1, y0, y1, nx, ny, bend=1):
    v = [(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * (j / ny) ** bend) for j in range(ny + 1) for i in range(nx + 1)]
    return mesh(name, [(x, y, float(ground_z(x, y)) + R.uniform(-.010, .010) * (y < 30)) for x, y in v], [(k, k + 1, k + nx + 2, k + nx + 1) for j in range(ny) for i in range(nx) for k in [j * (nx + 1) + i]], 'earth', True)
def tuft(i, blades=60, tall=(.10, .34), spread=.24):
    """dry feather grass, all leaning a little one way"""
    v, f = [], []
    for _ in range(blades):
        x, y = R.gauss(0, spread), R.gauss(0, spread); h = R.uniform(*tall); a = R.gauss(.2, .9); lean = h * R.uniform(.15, .75); w = .0045; s, d = V(math.sin(a), -math.cos(a), 0), V(math.cos(a), math.sin(a), 0); p = V(x, y, -.02); k = len(v)
        q = p + d * lean * .35 + V(0, 0, h * .62); v += [p - s * w, p + s * w, q + s * w * .8, q - s * w * .8, p + d * lean + V(0, 0, h * .96)]; f += [(k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4)]
    return mesh(f'tuft{i}', v, f, 'grass')
tufts = [tuft(i) for i in range(8)]; stones = [rock(i) for i in range(6)]
put('ground', floor('here', -13, 13, .2, 14, 150, 110)); put('plain', floor('plain', -900, 900, 13.5, 1100, 160, 150, 2.6))
trampled = lambda x, y: math.hypot(x - FIRE.x, y - FIRE.y) < 1.25 + R.random() * 1.3 or (1.7 < x < 4.9 and 6.8 < y < 9.2 and R.random() < .8)
for _ in range(3600):
    y = R.uniform(1.3, 14); x = R.uniform(-1, 1) * (1.1 + y * .82)
    if not trampled(x, y): put('ground', R.choice(tufts), (x, y, ground_z(x, y)), (0, 0, R.uniform(-.5, .5)), R.uniform(.55, 1.25))
for _ in range(4200):
    y = 13.5 + 46 * R.random() ** 1.5; x = R.uniform(-1, 1) * (1 + y * .80); s = R.uniform(1.1, 2.1); put('plain', R.choice(tufts), (x, y, float(ground_z(x, y))), (0, 0, R.uniform(-.5, .5)), (s, s, s * .8))
for _ in range(50):
    x, y = R.uniform(-6, 7), R.uniform(2, 13)
    if math.hypot(x - FIRE.x, y - FIRE.y) > 1: put('ground', R.choice(stones), (x, y, ground_z(x, y)), (R.random() * 6, R.random() * 6, 0), R.uniform(.02, .08))
# the fire: a ring of stones, a low fire of dung and brushwood, a cauldron on three poles over it
for i in range(12):
    a = 2 * math.pi * i / 12 + R.uniform(-.1, .1); r = .56 + R.uniform(-.03, .05); s = R.uniform(.09, .14); put('ground', R.choice(stones), FIRE + V(r * math.cos(a), r * math.sin(a), s * .4), (R.random() * 6, R.random() * 6, R.random() * 6), (s, s * 1.1, s * .8))
for i in range(9):
    a = 2 * math.pi * i / 9 + R.uniform(-.2, .2); out = V(math.cos(a), math.sin(a), 0); put('ground', tube(f'fuel{i}', FIRE + out * .46 + V(0, 0, .04), FIRE - out * .06 + V(0, 0, R.uniform(.12, .22)), .036, .026, 'char', 10, .12))
for i in range(90):
    a, r = R.uniform(0, 6.28), .40 * math.sqrt(R.random()); me = stones[i % 6].copy(); me.materials.clear(); me.materials.append(M['ember']); put('ground', me, FIRE + V(r * math.cos(a), r * math.sin(a), .03 + R.random() * .04), (R.random() * 6, R.random() * 6, 0), R.uniform(.016, .046))
top = FIRE + V(0, 0, 1.62)
for a in (.5, 2.55, 4.5): d = V(math.cos(a), math.sin(a), 0); put('ground', tube('pole', FIRE + d * .86 + V(0, 0, -.03), top - d * .10 + V(0, 0, .12), .024, .018, 'bark', 9, .08))
put('ground', tube('lash', top + V(0, 0, -.06), top + V(0, 0, .03), .055, .050, 'rope', 12)); put('ground', tube('chain', top, FIRE + V(0, 0, 1.06), .008, .008, 'iron', 6))
pot = [(0, .56), (.10, .565), (.19, .60), (.245, .67), (.262, .75), (.25, .83), (.225, .87), (.245, .895), (.225, .90), (.205, .87), (.225, .80), (.20, .70), (0, .66)]; put('ground', lathe('cauldron', pot, 'iron', 40), FIRE)
for s in (-1, 1): put('ground', hair('handle', [[FIRE + V(s * .24 * math.cos(t), 0, .88 + .20 * math.sin(t)) for t in [i / 8 * math.pi / 2 for i in range(9)]]], 'iron', .011))
# a rug by the fire, a saddle on it, a shield against it
def rug(at, turn, w=1.5, d=.95):
    put('ground', box('rug', (-w / 2, -d / 2, .0), (w / 2, d / 2, .022), 'red'), at, (0, 0, turn))
    for i, (m, q) in enumerate((('blue', .07), ('red', .13), ('gold', .16), ('red', .175))): put('ground', box('r' + m, (-w / 2 + q, -d / 2 + q, .022 + i * .0015), (w / 2 - q, d / 2 - q, .0235 + i * .0015), m), at, (0, 0, turn))
    for i in range(3): put('ground', mesh('lozenge', [(-.17, 0, 0), (0, -.17, 0), (.17, 0, 0), (0, .17, 0)], [(0, 1, 2, 3)], 'gold' if i == 1 else 'blue'), Vector(at) + V((i - 1) * .38 * math.cos(turn), (i - 1) * .38 * math.sin(turn), .030), (0, 0, turn))
rug((-.98, 6.35, ground_z(-.98, 6.35) + .02), .18)
def saddle(at, turn):
    B = lambda x, y, z: V(x, y, z); q = [(B(-.20, 0, .325), B(.16, 0, .315), .055, .055, 2.4), (B(.18, 0, .33), B(.21, 0, .50), .060, .030, 2.3), (B(-.22, 0, .34), B(-.29, 0, .45), .060, .040, 3.0)]
    put('ground', melt('saddle', q, 'hide', .012, 4), at, (0, 0, turn));
    for m, w, l, z in (('red', .34, .30, .30), ('hide', .27, .25, .315)):      # what lies under it, bent over the log
        v = [V(-l + 2 * l * i / 12, .285 * math.sin(a) * (1 + .1 * abs(a)), z - .22 + .225 * math.cos(a) - max(0, abs(a) - 1.3) * .32) for a in [(j / 16 - .5) * 2 * (1.75 if m == 'red' else 1.45) for j in range(17)] for i in range(13)]
        put('ground', mesh('cloth', v, [(k, k + 1, k + 14, k + 13) for j in range(16) for i in range(12) for k in [j * 13 + i]], m, True), at, (0, 0, turn))
    put('ground', tube('log', V(-.62, 0, .115), V(.60, 0, .115), .15, .14, 'bark', 16, .06, 'cut'), at, (0, 0, turn))
saddle((-.86, 6.45, .05), .55)
def shield(at, turn): put('ground', lathe('shield', [(0, .085), (.05, .083), (.055, .060), (.20, .048), (.30, .012), (.325, .012), (.325, 0), (0, 0)], 'hide', 36), at, turn); put('ground', lathe('boss', [(0, .11), (.05, .095), (.075, .060), (.080, .055)], 'gold', 24), at, turn); put('ground', lathe('rim', [(.30, .020), (.315, .030), (.332, .015), (.330, -.004)], 'gold', 40), at, turn)
# the stall: open to us, posts and a roof of hides and brush; a rail, hay, a trough
SX, SY = 3.55, 8.95; put_ = lambda me, at=(0, 0, 0), t=(0, 0, 0), s=1: put('ground', me, at, t, s)
for x, y, h in ((-1.75, 0, 2.35), (1.75, .1, 2.40), (-1.65, 1.7, 2.0), (1.7, 1.8, 2.05), (.05, 1.75, 2.02)): put_(tube('post', (SX + x, SY + y, -.05), (SX + x + R.uniform(-.04, .04), SY + y, h), .068, .055, 'bark', 12, .08))
put_(tube('beam', (SX - 2.1, SY - .02, 2.36), (SX + 2.1, SY + .08, 2.43), .062, .055, 'bark', 12, .08)); put_(tube('beam', (SX - 2.0, SY + 1.72, 2.02), (SX + 2.05, SY + 1.82, 2.07), .055, .05, 'bark', 12, .08))
for i in range(15): x = SX - 2.0 + i * .287; put_(tube('rafter', (x, SY - .42, 2.50 + R.uniform(-.03, .03)), (x + R.uniform(-.06, .06), SY + 2.1, 2.05), .036, .026, 'wood', 8, .12))
v, f = [], []; nx, ny = 40, 14
for j in range(ny + 1):
    for i in range(nx + 1): a, b = i / nx, j / ny; v.append((SX - 2.15 + 4.35 * a, SY - .50 + 2.7 * b + .05 * math.sin(a * 17), 2.60 - .46 * b + .035 * math.sin(a * math.pi * 15) * (.4 + .6 * b) - .12 * (b < .04) - .05 * (i in (0, nx))))
put_(mesh('hides', v, [(k, k + 1, k + nx + 2, k + nx + 1) for j in range(ny) for i in range(nx) for k in [j * (nx + 1) + i]], 'feltw', True))
for i in range(150): x, y = SX + R.uniform(-2.1, 2.1), SY + R.uniform(-.45, 1.9); put_(R.choice(tufts), (x, y, 2.58 - .46 * (y - SY + .5) / 2.7), (R.uniform(-.8, .8), R.uniform(-.8, .8), R.random() * 6), R.uniform(.5, .9))
for x in range(9): put_(tube('board', (SX - 1.65 + x * .41, SY + 1.72, .02), (SX - 1.65 + x * .41 + R.uniform(-.03, .03), SY + 1.70, R.uniform(1.0, 1.25)), .085, .080, 'wood', 7, .15))
put_(tube('rail', (1.02, 7.72, .98), (2.06, 9.05, 1.02), .042, .038, 'bark', 10, .08)); put_(tube('stake', (1.05, 7.70, -.05), (1.04, 7.72, 1.18), .052, .046, 'bark', 12, .1))
def straw(at, n, w, h, layer='ground'):
    locks = []
    for _ in range(n): a = R.uniform(0, 6.28); r = w * math.sqrt(R.random()); z = h * (1 - (r / w) ** 2) * R.random(); p = Vector(at) + V(r * math.cos(a), r * .7 * math.sin(a), z); d = V(R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-.25, .5)).normalized(); locks.append([p, p + d * R.uniform(.08, .2), p + d * R.uniform(.2, .3) + V(0, 0, -.02)])
    put(layer, hair('hay', locks, 'hay', .0040))
straw((4.75, 8.55, 0), 2600, .72, .62); straw((3.0, 8.0, 0), 700, 1.2, .03)
shield((5.15, 8.62, .36), (math.radians(72), 0, -.35))
# spirit banners: black horsehair in a ring under a trident, and lances leaning together
def banner(x, y, h, big=1.0, mat='mane'):
    z = float(ground_z(x, y)); put_(tube('staff', (x, y, z - .05), (x + .03, y, z + h), .026, .020, 'wood', 10)); ring = V(x + .03, y, z + h - .10); put_(lathe('crown', [(0, .05), (.080 * big, .035), (.095 * big, .0), (.080 * big, -.03), (0, -.02)], 'gold', 28), ring)
    put_(hair('horsehair', [fall(ring + V(.085 * big * math.cos(a), .085 * big * math.sin(a), 0), V(math.cos(a) * .32 + .10, math.sin(a) * .32, -.55), R.uniform(.45, 1.0) * big, 10, .42, .06) for a in [R.uniform(0, 6.28) for _ in range(620)]], mat, .0045))
    for s in (-1, 0, 1): put_(tube('prong', ring + V(s * .07, 0, .03), ring + V(s * .12 * (1 if s else 0), 0, .34 if not s else .27), .013, .003, 'gold', 6))
banner(-.62, 9.7, 3.35, 1.25); banner(-1.30, 10.4, 2.9); banner(.02, 10.5, 2.85)
for a in range(5): x, y = 5.65, 9.0; w = a * 1.256 + .3; put_(tube('lance', (x + .42 * math.cos(w), y + .42 * math.sin(w), 0), (x - .16 * math.cos(w), y - .16 * math.sin(w), 2.75), .016, .013, 'wood', 7)); put_(tube('point', (x - .16 * math.cos(w), y - .16 * math.sin(w), 2.74), (x - .21 * math.cos(w), y - .21 * math.sin(w), 3.0), .030, .002, 'metal', 5)); put_(hair('tuft', [fall((x - .155 * math.cos(w), y - .155 * math.sin(w), 2.72), (R.uniform(-1, 1), R.uniform(-1, 1), -.4), R.uniform(.18, .32), 6, .4, .04) for _ in range(70)], 'red', .005))
# felt tents, further off, a light inside
def ger(x, y, s=1.0, turn=0.0):
    z = float(ground_z(x, y)); at, t = (x, y, z), (0, 0, turn); P = lambda me: put('camp', me, at, t, s); n = 60
    P(lathe('wall', [(2.72, -.1), (2.80, .2), (2.80, 1.30), (2.74, 1.52), (2.62, 1.60)], 'feltw', n)); P(lathe('roof', [(2.92, 1.50), (2.60, 1.70), (1.6, 2.28), (.62, 2.72), (.52, 2.76)], 'feltw', n)); P(lathe('crownring', [(.56, 2.72), (.58, 2.84), (.44, 2.88), (.40, 2.74)], 'wood', 24)); P(lathe('glow', [(0, 2.74), (.42, 2.75)], 'inside', 24))
    for h in (.45, 1.0, 1.42): P(lathe('ropes', [(2.815, h), (2.84, h + .02), (2.815, h + .045)], 'rope', n))
    P(lathe('hem', [(2.94, 1.47), (2.95, 1.56), (2.80, 1.66)], 'band', n)); P(box('frame', (-.52, -2.98, 0), (.52, -2.70, 1.50), 'red')); P(box('door', (-.40, -3.00, .04), (.40, -2.96, 1.40), 'inside')); P(box('leaf', (-.42, -3.03, .04), (.10, -3.0, 1.40), 'band'))
    P(tube('pipe', (.2, 0, 2.7), (.2, 0, 3.35), .055, .055, 'iron', 10)); return [x + .2 * s, y, z + 3.4 * s]
vents = [ger(-13.8, 25, 1.1, -.45), ger(-24.5, 37, 1.1, -.35), ger(16.5, 31, 1.1, .42), ger(-14.0, 47, 1.0, -.1)]
# the horse, tied to the rail: a halter, a blanket and what is on its feet
def tied():
    pose = dict(STAND, neck=.30, head=.12, legs=[(.03, .02), (-.05, .0), (.05, .04), (-.13, .05)]); ms, at = horse(pose, detail=1.5, seed=7, side=1); H, N, B = at['H'], at['N'], at['B']; place_ = lambda me: put('horse', me, HORSE, (0, 0, TURN))
    for m in ms: place_(m)
    for s in (-1, 1): place_(melt('eye', [(H(1.105, 1.522, s * .078), H(1.112, 1.520, s * .078), .017, .017)], 'eye', .003, 1))
    def strap(pts, mat='red', r=.010): place_(hair('strap', [pts], mat, r))
    loop = lambda x, z, dx, dz, w, h: [H(x + dx * math.sin(t), z + dz * math.sin(t), w * math.cos(t)) for t in [i / 16 * 2 * math.pi for i in range(17)]]
    def band(cx, cz, ax, az, long, wide, mat='red'):                 # round the head: from (cx, cz), long along (ax, az)
        pts = [H(cx + ax * long * math.sin(t), cz + az * long * math.sin(t), wide * math.cos(t)) for t in [i / 24 * 2 * math.pi for i in range(25)]]; k = []; f = []
        for j, p in enumerate(pts): q = pts[(j + 1) % 24] - pts[(j - 1) % 24]; o = (p - H(cx, cz)).normalized() * .006; s = q.cross(o).normalized() * .013; k += [p - s, p + s, p + s + o, p - s + o]
        for j in range(24): f += [(j * 4 + i, j * 4 + (i + 1) % 4, j * 4 + 4 + (i + 1) % 4, j * 4 + 4 + i) for i in range(4)]
        place_(mesh('band', k, f, mat))
    band(1.215, 1.345, .64, .77, .098, .066); band(1.045, 1.48, .45, .89, .150, .088)
    for s in (-1, 1): strap([H(1.215 - .02, 1.345 + .01, s * .066), H(1.13, 1.42, s * .078), H(1.03, 1.52, s * .086), H(.965, 1.63, s * .066)], r=.011)
    # the blanket
    v, f = [], []; nx, ny = 22, 26
    for j in range(ny + 1):
        w = (j / ny - .5) * 2; a = w * 1.72
        for i in range(nx + 1):
            x = -.40 + .66 * i / nx; ry = .272; rz = .300; q = B(x, ry * 1.02 * math.sin(a) + (.02 if abs(a) > 1.5 else 0) * math.copysign(1, a), .955 + rz * 1.02 * math.cos(a) - max(0, abs(a) - 1.45) * .55); v.append(q + V(0, .006 * math.sin(i * 1.3) * w, .008 * math.sin(i * .9)))
    blanket = mesh('blanket', v, [((k, k + 1, k + nx + 2, k + nx + 1), 1 if i in (1, nx - 2) or j in (2, ny - 3) else 2 if i in (0, nx - 1) or j in (0, 1, ny - 1, ny - 2) else 0) for j in range(ny) for i in range(nx) for k in [j * (nx + 1) + i]], ['red', 'gold', 'blue'], True); place_(blanket)
    world_ = lambda p: HORSE + V(p.x * math.cos(TURN) - p.y * math.sin(TURN), p.x * math.sin(TURN) + p.y * math.cos(TURN), p.z)
    m, post = world_(H(1.235, 1.235)), V(1.06, 7.74, 1.00); put('horse', hair('rope', [[m.lerp(post, t) + V(0, 0, -.30 * math.sin(math.pi * t)) for t in [i / 14 for i in range(15)]] for _ in (0,)], 'rope', .012)); put('ground', tube('knot', post + V(0, 0, -.05), post + V(0, 0, .05), .066, .064, 'rope', 12))
    return {k: spot(world_(p)) for k, p in dict(neck=N(.52, 1.12), poll=H(.95, 1.62), ear=H(.945, 1.75, .06), ear2=H(.945, 1.75, -.06), nose=H(1.34, 1.21), tail=B(-.80, 0, 1.12), tip=V(-1.02, 0, .30), eye=H(1.105, 1.522, .078)).items()}
# close by and out of focus: long grass
for i in range(120): x = R.uniform(-1.5, 1.5); put('near', R.choice(tufts), (x, 1.25 + R.random() * .45, .44 + .10 * abs(x) + R.uniform(-.06, .03)), (0, 0, R.uniform(-.5, .5)), R.uniform(.9, 1.7))

# ---------- light and pictures ----------
sun('moon', .15, (.60, .78, 1), (5, 9, 4.2)); air('moon', (.34, .52, 1), .011)
for side, at in (('a', (-.20, -.30, .46)), ('b', (.22, -.16, .62))): lamp(side, FIRE + V(*at), 235, (1, .41, .12), .16)
lamp('tents', (-13.9, 21.0, 1.0), 30, (1, .45, .14), .3)
camera(1.35, 3, 26, 7.0, .55); place['horse'] = tied()
if only('shop', ''): sys.exit()
place['fire'] = {'at': spot(FIRE + V(0, 0, .06)), 'top': spot(FIRE + V(0, 0, 1.06))}; place['vents'] = [spot(p) for p in vents]; place['pot'] = spot(FIRE + V(0, 0, .90)); place['skyline'] = round(SKYLINE, 4)
if only('plain', EVERY): render('plain', {'': ['moon']})
if only('camp', EVERY): render('camp', {'': ['moon'], 'l': ['tents']}, 99.9)
for layer in ('ground', 'horse', 'near'):
    if only(layer, EVERY): render(layer, {'': ['moon'], 'a': ['a', 'embers'], 'b': ['b', 'embers']})
finish()
