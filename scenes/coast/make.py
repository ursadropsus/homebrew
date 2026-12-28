"""Builds the pictures of the NEON COAST scene in Blender: the pool deck on the roof of an old hotel by the sea, just
after sunset. Palms, loungers, a hotel tower in pink and white with neon on its edges, a pool whose floor is a grid of light.

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P scenes\\coast\\make.py -- [options]
      --samples 128    render quality      --scale 1    0.5 = a quick look      --only deck,palms

The sky, the striped sun, the sea far below, the mountains, the water in the pool and the fireworks are drawn live by
look.js through the same camera. deck-n / palms-n: the neon and the pool lights, deck-w: lit windows.
"""
import sys
from pathlib import Path
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from blend import *

EVERY = 'deck,palms'
EYE = 2.8                                                # on the bar's terrace, a step above the deck
SUN = Vector((.12, 1, .055)).normalized()              # just over the sea, a little right; look.js draws it
place['sun'] = [round(x, 5) for x in SUN]
POOL = (-2.8, 3.6, 7.5, 12.8, -.12)                     # x0, x1, y0, y1, the water's height
EDGE = 15.5                                             # where the roof ends; the sea is 30 m below
place['pool'] = list(POOL); place['drop'] = 30.0; place['edge'] = EDGE

material('deck', (.55, .42, .40), .55, vary=.08, scale=1.5, bump=.02)
material('coping', (.80, .76, .70), .4, vary=.05, scale=3)
material('stucco', (.78, .55, .55), .8, vary=.06, scale=.6)
material('white', (.80, .78, .74), .7, vary=.04, scale=.6)
material('chrome', (.8, .8, .82), .15, metal=1)
material('cushion', (.70, .68, .62), .9); material('stripe', (.05, .45, .50), .9)
material('trunk', (.20, .14, .10), .85, vary=.3, scale=8, bump=.6); material('frond', (.05, .11, .05), .55, vary=.3, scale=5)
material('pane', (.04, .05, .07), .1); material('glass', (.6, .2, .3), .05)
for name, c in (('pink', (1, .12, .55)), ('teal', (.05, .95, .90)), ('violet', (.55, .20, 1))): shining('neon' + name, c, 40, 'n', (.05, .03, .04))
shining('poollamp', (.35, .85, 1), 25, 'n')
for i, c in enumerate(((1, .60, .30), (1, .72, .45), (1, .45, .55))): shining(f'win{i}', c, 3, 'w', (.03, .02, .02))
# the pool's floor: dark tiles and a grid of light between them
pool = bpy.data.materials.new('poolfloor'); pool.use_nodes = True; t = pool.node_tree; b = t.nodes['Principled BSDF']
b.inputs['Base Color'].default_value = (.02, .03, .07, 1); b.inputs['Roughness'].default_value = .3
geo = t.nodes.new('ShaderNodeNewGeometry'); sep = t.nodes.new('ShaderNodeSeparateXYZ'); t.links.new(geo.outputs['Position'], sep.inputs[0])
def line(axis):
    m = t.nodes.new('ShaderNodeMath'); m.operation = 'PINGPONG'; m.inputs[1].default_value = .25; t.links.new(sep.outputs[axis], m.inputs[0])
    s = t.nodes.new('ShaderNodeMath'); s.operation = 'LESS_THAN'; s.inputs[1].default_value = .022; t.links.new(m.outputs[0], s.inputs[0]); return s
mx = t.nodes.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; t.links.new(line(0).outputs[0], mx.inputs[0]); t.links.new(line(1).outputs[0], mx.inputs[1])
k = t.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; t.links.new(mx.outputs[0], k.inputs[0]); t.links.new(k.outputs[0], b.inputs['Emission Strength'])
b.inputs['Emission Color'].default_value = (1, .15, .75, 1); M['poolfloor'] = pool; lit['n'].append((k.inputs[1], 9))

deck = lambda me, *a: put('deck', me, *a)
x0, x1, y0, y1, wz = POOL
# the deck round the pool, the pool's walls and floor, the coping
for a, b in (((-9, 0), (x0 - .35, EDGE)), ((x1 + .35, 0), (9, EDGE)), ((x0 - .35, 0), (x1 + .35, y0 - .35)), ((x0 - .35, y1 + .35), (x1 + .35, EDGE))):
    deck(box('deck', (*a, -.05), (*b, 0), 'deck'))
for a, b in (((x0 - .35, y0 - .35), (x0, y1 + .35)), ((x1, y0 - .35), (x1 + .35, y1 + .35)), ((x0, y0 - .35), (x1, y0)), ((x0, y1), (x1, y1 + .35))):
    deck(box('coping', (*a, 0), (*b, .06), 'coping'))
DEEP = 1.0
deck(box('floor', (x0, y0, -DEEP - .05), (x1, y1, -DEEP), 'poolfloor'))
for a, b in (((x0 - .05, y0), (x0, y1)), ((x1, y0), (x1 + .05, y1)), ((x0, y0 - .05), (x1, y0)), ((x0, y1), (x1, y1 + .05))): deck(box('wall', (*a, -DEEP), (*b, 0), 'poolfloor'))
LAMPS = [(x0 + .02, y0 + 1.6 + 2.2 * i) for i in range(3)] + [(x1 - .02, y0 + 1.6 + 2.2 * i) for i in range(3)]
for x, y in LAMPS: deck(tube('lamp', (x, y, -.55), (x + (.03 if x < 0 else -.03), y, -.55), .12, .12, 'poollamp', 16)); lamp('n', (x + (.3 if x < 0 else -.3), y, -.6), 25, (.35, .85, 1), .2)
for x in (x1 - .6, x1 - 1.1): deck(tube('ladder', (x, y0 + .25, .9), (x, y0 - .02, .9), .025, .025, 'chrome', 10)); deck(tube('ladder', (x, y0 - .02, .9), (x, y0 - .02, -.8), .025, .025, 'chrome', 10))
# the rail where the roof ends
for z in (.45, 1.0): deck(tube('rail', (-9, EDGE - .1, z), (9, EDGE - .1, z), .025, .025, 'chrome', 10))
for x in range(-9, 10, 2): deck(tube('post', (x, EDGE - .1, 0), (x, EDGE - .1, 1.0), .03, .03, 'chrome', 10))
deck(tube('neon', (-9, EDGE - .05, .03), (9, EDGE - .05, .03), .02, .02, 'neonteal', 8))
# loungers and a towel, a little table with a glass
def lounger(at, turn):
    g = lambda me: deck(me, at, (0, 0, turn))
    g(box('base', (-.33, -.95, .28), (.33, .55, .36), 'white')); g(box('cushion', (-.30, -.92, .36), (.30, .52, .42), 'cushion'))
    v = [(-.30, .52, .40), (.30, .52, .40), (.30, 1.20, .95), (-.30, 1.20, .95)]; g(mesh('back', v, [(0, 1, 2, 3)], 'cushion'))
    for x in (-.3, .3):
        for y in (-.85, .45): g(tube('leg', (x, y, 0), (x, y, .3), .02, .02, 'chrome', 8))
    for i in range(5): g(box('stripe', (-.31, -.9 + i * .3, .42), (.31, -.78 + i * .3, .425), 'stripe'))
lounger((-4.5, 9.4, 0), math.radians(185)); lounger((-5.9, 9.6, 0), math.radians(178)); lounger((5.2, 10.6, 0), math.radians(172))
deck(lathe('table', [(0, 0), (.22, 0), (.22, .02), (.03, .03), (.03, .55), (.28, .56), (.28, .58), (0, .58)], 'white', 24), (-5.2, 8.3, 0))
deck(lathe('cocktail', [(0, 0), (.035, 0), (.005, .01), (.004, .09), (.05, .17), (0, .155)], 'glass', 20), (-5.13, 8.32, .58))
# the hotel tower on the right: setbacks, fins, rounded corners, neon along every edge, a sign
TX, TY, BASE = 30.0, 70.0, -30.0
STEPS = [(9.0, 7.0, BASE, 15), (7.2, 5.6, 15, 23), (5.4, 4.3, 23, 28), (3.0, 2.4, 28, 32)]
WIN = ['pane'] + [f'win{i}' for i in range(3)]
for i, (w, d, z0, z1) in enumerate(STEPS):
    deck(box('block', (TX - w / 2, TY - d / 2, z0), (TX + w / 2, TY + d / 2, z1), 'stucco' if i % 2 == 0 else 'white'))
    for x in (TX - w / 2 - .04, TX + w / 2 + .04):
        deck(tube('neon', (x, TY - d / 2 - .04, z0 + .2), (x, TY - d / 2 - .04, z1), .05, .05, 'neonpink', 8))
    deck(tube('neon', (TX - w / 2, TY - d / 2 - .04, z1 + .02), (TX + w / 2, TY - d / 2 - .04, z1 + .02), .05, .05, 'neonteal' if i % 2 else 'neonpink', 8))
    deck(tube('neon', (TX - w / 2 - .04, TY - d / 2, z1 + .02), (TX - w / 2 - .04, TY + d / 2, z1 + .02), .05, .05, 'neonteal' if i % 2 else 'neonpink', 8))
    v, f = [], []
    for z in [z0 + 1.2 + 3.1 * k for k in range(int((z1 - z0 - 1.6) / 3.1))]:
        for x in [TX - w / 2 + .6 + 1.2 * k for k in range(int((w - .8) / 1.2))]:
            kk = len(v); v.extend(((x, TY - d / 2 - .03, z), (x + .7, TY - d / 2 - .03, z), (x + .7, TY - d / 2 - .03, z + 1.6), (x, TY - d / 2 - .03, z + 1.6)))
            f.append(((kk, kk + 1, kk + 2, kk + 3), 0 if R.random() < .45 else R.randrange(1, 4)))
        for y in [TY - d / 2 + .6 + 1.2 * k for k in range(int((d - .8) / 1.2))]:
            kk = len(v); xs = TX - w / 2 - .03; v.extend(((xs, y + .7, z), (xs, y, z), (xs, y, z + 1.6), (xs, y + .7, z + 1.6)))
            f.append(((kk, kk + 1, kk + 2, kk + 3), 0 if R.random() < .5 else R.randrange(1, 4)))
    if v: deck(mesh('windows', v, f, WIN))
for x in (-1, 0, 1): deck(box('fin', (TX + x * .9 - .14, TY - 1.2 - .5, 28), (TX + x * .9 + .14, TY - 1.2, 35), 'white'))
deck(tube('spire', (TX, TY - .6, 32), (TX, TY - .6, 40), .16, .04, 'white', 10)); deck(tube('neon', (TX + .2, TY - .8, 32), (TX + .2, TY - .8, 38.5), .06, .04, 'neonviolet', 8))
cu = bpy.data.curves.new('sign', 'FONT'); cu.body = 'H\nO\nT\nE\nL'; cu.size = 2.0; cu.space_line = .78; cu.extrude = .05; cu.align_x = 'CENTER'
cu.materials.append(M['neonpink']); sign = bpy.data.objects.new('sign', cu); sign.rotation_euler = (math.radians(90), 0, 0)
sign.location = (TX - 5.6, TY - 4.3, 12.6); scene.collection.objects.link(sign); layers['deck'].append(sign)
deck(box('signboard', (TX - 6.5, TY - 4.2, 3.4), (TX - 4.7, TY - 3.85, 14.6), 'white'))
deck(box('arm', (TX - 4.7, TY - 4.1, 13.8), (TX - 4.5, TY - 3.9, 14.1), 'white')); deck(box('arm', (TX - 4.7, TY - 4.1, 4.0), (TX - 4.5, TY - 3.9, 4.3), 'white'))
# a planter on the left
deck(box('planter', (-9, 13.0, 0), (-5.6, 15.0, .6), 'white')); deck(box('planter', (5.4, 13.6, 0), (9, 15.0, .6), 'white'))
# ---------- palms, which the wind moves (look.js) ----------
palms = lambda me, *a: put('palms', me, *a)
def palm(x, y, h, lean, turn):
    pts = []; p = Vector((x, y, .6)); d = Vector((math.sin(lean) * math.cos(turn), math.sin(lean) * math.sin(turn), math.cos(lean)))
    for i in range(16): pts.append(p.copy()); p = p + d * h / 15; d = (d + Vector((0, 0, .02))).normalized()
    for i in range(15): palms(tube('trunk', pts[i], pts[i + 1], .21 - .007 * i, .21 - .007 * (i + 1), 'trunk', 12, .06))
    top = pts[-1]
    for i in range(13):
        a = i * 2.4 + R.uniform(-.2, .2); out = Vector((math.cos(a), math.sin(a), 0)); frond(top, out * .9 + Vector((0, 0, R.uniform(.15, .55))), R.uniform(2.6, 3.6))
    return top
def frond(at, aim, long):
    v, f = [], []; p, d = Vector(at), Vector(aim).normalized(); n = 26
    for i in range(n):
        q = p + d * long / n; s = d.cross(Vector((0, 0, 1))).normalized(); t_ = i / n; L = long * .30 * math.sin(math.pi * (t_ * .86 + .12)) ** .8
        for g in (-1, 1):
            e = (s * g + d * .7 + Vector((0, 0, -.55))).normalized(); w = d * .025; k = len(v); mid = p + e * L * .55; tip = p + e * L + Vector((0, 0, -L * .3))
            v.extend((p - w, p + w, mid + w * .8, mid - w * .8, tip)); f.extend(((k, k + 1, k + 2, k + 3), (k + 3, k + 2, k + 4)))
        k = len(v); v.extend((p - s * .02, p + s * .02, q + s * .02, q - s * .02)); f.append((k, k + 1, k + 2, k + 3)); p = q; d = (d + Vector((0, 0, -.11))).normalized()
    palms(mesh('frond', v, f, 'frond'))
TOPS = [palm(-6.4, 14.0, 7.4, .12, 2.6), palm(-7.9, 14.5, 9.0, .06, 1.9), palm(6.8, 14.3, 6.6, .16, .4), palm(8.2, 14.0, 8.2, .05, 1.0)]

# ---------- light and pictures ----------
air('dusk', (.45, .26, .55), .45)
sun('dusk', 2.2, (1, .38, .30), SUN + Vector((0, 0, .05)), .06)       # the last of the sun, red, from the sea
sun('dusk', .25, (.5, .55, 1), (-.6, -.3, .9), .3)                   # the sky behind us, already blue
lamp('n', (TX - 5.6, TY - 6, 9), 2500, (1, .15, .55), 2)               # the sign's glow
camera(EYE, -1.0, 24, 14, 2.8)
if only('shop', ''): shop([[.08, .86, .9], [.22, .95, 1.05], [.89, .87, .95], [.76, .94, 1.05], [.27, .8, .8], [.95, .96, 1], [.8, .79, .8], [.05, .97, 1], [.385, .795, .78], [.615, .795, .78], [.5, .97, 1], [.36, .955, 1.02], [.63, .955, 1.02], [.5, .795, .78], [.155, .8, .78]], 'plinth', ['dusk', 'n'], 1.5, glow=(1, .25, .75))
place['tops'] = [spot(p) for p in TOPS]; place['roots'] = [spot((p.x, p.y, 0)) for p in TOPS]
place['tower'] = spot((TX - 5.6, TY - 4.3, 9))
place['horizon'] = spot((0, 1e5, EYE))[1]
for layer in ('deck', 'palms'):
    if only(layer, EVERY): render(layer, {'': ['dusk'], 'n': ['n'], 'w': ['w']} if layer == 'deck' else {'': ['dusk'], 'n': ['n']})
finish()
