"""Builds the pictures of the ORBIT scene in Blender: the observation window of a station, high over a ringed planet.

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P scenes\\orbit\\make.py -- [options]
      --samples 128    render quality      --scale 1    0.5 = a quick look

Only the room is a picture: the planet, its rings, the moon, the stars and every ship are drawn live by look.js, which
knows the sun from place.json. The glass is left out (see-through), so the room picture has a hole where space is.
near-a: the light strips round the window, near-b: the small lights of the console (look.js lets them blink).
"""
import sys
from pathlib import Path
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from blend import *

EVERY = 'near'
EYE = 1.42
SUN = Vector((.85, -.15, .50)).normalized()              # where the sun is: right, high, a little behind us; look.js lights the planet from here
place['sun'] = [round(x, 5) for x in SUN]

material('hull', (.055, .058, .065), .55, vary=.18, scale=2.5, bump=.04)
material('panel', (.045, .05, .06), .42, vary=.12, scale=4, bump=.03)
material('trim', (.30, .31, .33), .32, metal=.7)
material('dark', (.012, .013, .016), .6)
material('rubber', (.008, .008, .009), .85)
material('hazard', (.55, .36, .03), .5); material('hazard2', (.015, .015, .015), .5)
material('desk', (.07, .072, .08), .3, vary=.1, scale=8)
material('clay', (.50, .22, .12), .75, vary=.15, scale=20); material('soil', (.03, .02, .015))
material('leaf', (.05, .14, .045), .45, vary=.4, scale=9); material('leaf2', (.10, .20, .07), .45, vary=.35, scale=9)
material('mug', (.55, .06, .04), .3); material('tea', (.08, .03, .01), .1)
material('cloth', (.12, .16, .22), .9)
shining('strip', (.55, .82, 1), 3, 'a', (.04, .05, .06))
shining('screen', (.30, .75, 1), 1.0, 'a', (.01, .02, .03))
for i, c in enumerate(((1, .25, .12), (.2, 1, .45), (1, .65, .12), (.35, .7, 1))): shining(f'led{i}', c, 9, 'b', (.02, .02, .02))

near = lambda me, *a: put('near', me, *a)
WALL, X0, X1, Z0, Z1, CUT = 2.55, -1.62, 1.62, .98, 2.22, .32    # the window: wall depth, sides, sill, top, cut corners
DEEP = .24                                                      # how thick the hull is

def outline(x0, x1, z0, z1, c):
    return [(x0 + c, z0), (x1 - c, z0), (x1, z0 + c), (x1, z1 - c), (x1 - c, z1), (x0 + c, z1), (x0, z1 - c), (x0, z0 + c)]
def frame(name, inner, outer, y, mat):
    """a flat ring between two outlines of 8 corners, standing at depth y"""
    v = [(x, y, z) for x, z in inner] + [(x, y, z) for x, z in outer]
    near(mesh(name, v, [(i, (i + 1) % 8, 8 + (i + 1) % 8, 8 + i) for i in range(8)], mat))
def sleeve(name, a, b, y0, y1, mat):
    """the inside of the opening: from outline a at y0 to outline b at y1"""
    v = [(x, y0, z) for x, z in a] + [(x, y1, z) for x, z in b]
    near(mesh(name, v, [(i, 8 + i, 8 + (i + 1) % 8, (i + 1) % 8) for i in range(8)], mat))

hole = outline(X0, X1, Z0, Z1, CUT)
lip = outline(X0 - .14, X1 + .14, Z0 - .12, Z1 + .14, CUT + .08)
far_ = outline(X0 + .05, X1 - .05, Z0 + .04, Z1 - .04, CUT - .015)
frame('wall', lip, outline(-9, 9, -3, 7, 0), WALL, 'hull')                 # the wall around it
frame('rim', hole, lip, WALL - .05, 'trim')                                # a raised metal rim
sleeve('rimside', lip, lip, WALL - .05, WALL, 'trim')
sleeve('sleeve', hole, far_, WALL - .05, WALL + DEEP, 'panel')             # the thickness of the hull, narrowing outwards
frame('stop', far_, outline(X0 - .4, X1 + .4, Z0 - .4, Z1 + .4, CUT), WALL + DEEP, 'dark')
# light strips along the rim, a little in front of it
for i in range(8):
    a, b = Vector((hole[i][0], 0, hole[i][1])), Vector((hole[(i + 1) % 8][0], 0, hole[(i + 1) % 8][1])); d = (b - a).normalized(); a, b = a + d * .05, b - d * .05
    n = Vector((-d.z, 0, d.x)) * -.035                       # outwards from the hole
    near(tube('strip', (a.x + n.x, WALL - .07, a.z + n.z), (b.x + n.x, WALL - .07, b.z + n.z), .009, .009, 'strip', 8))
# one slim upright that holds the glass, and panels on the wall with bolts
near(box('mullion', (-.80, WALL + .10, Z0), (-.765, WALL + .16, Z1), 'dark'))
for x0, x1 in ((-4, X0 - .30), (X1 + .30, 4)):
    for z0, z1 in ((-.5, .75), (.80, 1.95), (2.0, 3.6)):
        near(box('plate', (x0 + .03, WALL - .025, z0), (x1 - .03, WALL - .005, z1 - .03), 'panel'))
        for x in (x0 + .09, x1 - .09):
            for z in (z0 + .07, z1 - .10): near(tube('bolt', (x, WALL - .03, z), (x, WALL - .045, z), .012, .010, 'trim', 10))
# overhead: a duct and cables, close and out of focus
near(box('duct', (-3, .9, 2.36), (3, 1.45, 2.66), 'panel'))
for x in (-2.2, -1.1, 0, 1.1, 2.2): near(box('band', (x - .03, .88, 2.34), (x + .03, 1.47, 2.68), 'trim'))
for k in range(3):
    p = [Vector((-3 + 6 * i / 30, 1.55 + .05 * k, 2.33 - .025 * k - .12 * math.sin(math.pi * i / 30) * (1 + .3 * k))) for i in range(31)]
    for i in range(30): near(tube('cable', p[i], p[i + 1], .016, .016, 'rubber', 8))

# the console under the window: a desk, a sloping panel with lights, a stripe on its edge
DESK = Z0 - .10
near(box('desk', (-3, 1.55, DESK - .05), (3, WALL + .02, DESK), 'desk'))
near(box('front', (-3, 1.50, DESK - .9), (3, 1.56, DESK), 'panel'))
for i in range(40):
    x = -2.4 + i * .12; near(box('stripe', (x, 1.495, DESK - .06), (x + .06, 1.505, DESK - .01), 'hazard' if i % 2 else 'hazard2'))
near(box('stripe', (-3, 1.494, DESK - .06), (3, 1.4945, DESK - .01), 'hazard'))
SLOPE = math.radians(28)
def on_panel(u, v, h=0):
    """a point on the sloping panel at the back of the desk: u along, v up the slope"""
    return Vector((u, WALL - .30 + v * math.cos(SLOPE) - h * math.sin(SLOPE), DESK + v * math.sin(SLOPE) + h * math.cos(SLOPE)))
pv = [on_panel(u, v) for v in (0, .22) for u in (-3, 3)]
near(mesh('slope', [pv[0], pv[1], pv[3], pv[2]], [(0, 1, 2, 3)], 'panel'))
LEDS = []
for row in range(3):
    for i in range(46):
        u = -2.3 + i * .1 + (row % 2) * .05
        if abs(u + .77) < .08 or R.random() < .25: continue
        c = on_panel(u, .05 + row * .055, .004); k = R.randrange(4)
        near(box('led', (c.x - .012, c.y - .006, c.z - .006), (c.x + .012, c.y + .006, c.z + .006), f'led{k}'))
        LEDS.append(c)
# a small screen on the desk, a mug, a plant
SCREEN = (-.20, 2.05, DESK), (0, 0, .10)
near(box('tablet', (-.16, -.11, 0), (.16, .11, .012), 'dark'), *SCREEN); near(box('glass', (-.145, -.095, .012), (.145, .095, .0135), 'screen'), *SCREEN)
MUG = Vector((.62, 1.90, DESK))
near(lathe('mug', [(0, .004), (.038, 0), (.042, .01), (.043, .098), (.039, .10), (.038, .012)], 'mug', 40), MUG); near(lathe('tea', [(0, .085), (.039, .085)], 'tea'), MUG)
ear = lambda i: MUG + Vector((-.042 - .026 * math.cos(math.radians(-85 + 170 * i / 12)), 0, .05 + .030 * math.sin(math.radians(-85 + 170 * i / 12))))
for i in range(12): near(tube('ear', ear(i), ear(i + 1), .0058, .0058, 'mug', 10))
def leaf(v, f, at, aim, up, long, wide, droop=.5):
    p, d, s = Vector(at), Vector(aim).normalized(), Vector(aim).cross(Vector(up)).normalized(); n = 7; k = len(v)
    for i in range(n + 1):
        t = i / n; w = wide * math.sin(math.pi * min(1, t * .93 + .07)) ** .7; nrm = s.cross(d)
        v.extend((p - s * w + nrm * w * .25, p, p + s * w + nrm * w * .25)); p = p + d * long / n; d = (d + Vector((0, 0, -droop / n))).normalized()
    for i in range(n):
        for j in (0, 1): a = k + i * 3 + j; f.append((a, a + 1, a + 4, a + 3))
def plant(at, n, long, wide, mat, spread, droop, low=.2):
    v, f = [], []
    for i in range(n):
        a = i * 2.4 + R.uniform(-.3, .3); out = Vector((math.cos(a) * spread, math.sin(a) * spread * .8, R.uniform(low, 1)))
        leaf(v, f, at + Vector((math.cos(a), math.sin(a), 0)) * .015, out, (0, 0, 1), long * R.uniform(.6, 1.1), wide * R.uniform(.7, 1.1), droop)
    near(mesh('plant', v, f, mat, True))
POT = Vector((1.18, 2.12, DESK)); r, h = .09, .15
near(lathe('pot', [(0, 0), (r * .72, 0), (r * .95, h * .78), (r * 1.08, h * .78), (r * 1.1, h), (r * .95, h), (r * .92, h * .86)], 'clay', 36), POT)
near(lathe('soil', [(0, h * .87), (r * .95, h * .86)], 'soil', 24), POT)
plant(POT + Vector((0, 0, h * .86)), 30, .36, .024, 'leaf2', .8, 1.4)

# ---------- light and pictures ----------
sun('sun', 1.1, (1, .93, .84), SUN, .01)
d = bpy.data.lights.new('planet', 'AREA'); d.energy = 70; d.color = (1, .84, .62); d.size = 3.2; d.size_y = 1.4; d.shape = 'RECTANGLE'
o = bpy.data.objects.new('planet', d); o.location = (.4, WALL + .6, 1.4); o.rotation_euler = (math.radians(-90 - 20), 0, 0); scene.collection.objects.link(o); lit['sun'].append(o)
air('sun', (.30, .34, .45), .012)
for x in (-1.2, 0, 1.2): lamp('a', (x, WALL - .25, Z1 + .02), 4, (.55, .82, 1), .2)
for x in (-1.2, 0, 1.2): lamp('a', (x, WALL - .25, Z0 + .03), 2.5, (.55, .82, 1), .2)
lamp('a', (-.20, 2.05, DESK + .12), .12, (.30, .75, 1), .1)
camera(EYE, -4, 24, 2.7, 2.2)
if only('shop', ''): shop([[.1, .81, .85], [.24, .815, .85], [.4, .82, .85], [.16, .74, .7], [.38, .745, .7], [.8, .745, .7], [.68, .82, .85], [.88, .815, .85], [.96, .755, .7], [.57, .75, .7], [.275, .74, .65], [.47, .745, .65], [.69, .745, .65]], 'holo', ['sun'], 1.9, glow=(.35, .85, 1))
place['leds'] = [spot(c) for c in LEDS]
place['window'] = [spot((X0, WALL, Z1)), spot((X1, WALL, Z0))]
place['mug'] = spot(MUG + Vector((0, 0, .11)))
if only('near', EVERY): render('near', {'': ['sun'], 'a': ['a'], 'b': ['b']})
finish()
