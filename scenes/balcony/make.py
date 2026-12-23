"""Builds the pictures of the BALCONY scene in Blender: high up over a city at night, looking down an avenue.

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P scenes\\balcony\\make.py -- [options]
      --samples 128    render quality      --scale 1    0.5 = a quick look      --only far,city,near

The eye is on the railing, so the city is out of focus and every lamp in it becomes a disc. Windows come in two halves:
-a is always lit, in -b look.js switches lights on and off. Signs have a picture of their own (city-s), so they can flicker.
The sky, the traffic, its lights, aeroplanes and the steam of the mug are drawn live.
"""
import sys
from pathlib import Path
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from blend import *

EVERY = 'far,city,near'
EYE = 46.0                                             # metres above the street
SPLIT = 520                                            # from here on buildings belong to the far layer

# ---------- the city ----------
WALLS = ['brick', 'plaster', 'concrete', 'dark']
material('brick', (.20, .09, .06), vary=.25, scale=.3); material('plaster', (.30, .25, .19), vary=.2, scale=.2)
material('concrete', (.18, .18, .19), vary=.25, scale=.2); material('dark', (.05, .06, .08), .35)
material('roof', (.06, .06, .065), vary=.4, scale=.4); material('pavement', (.16, .155, .15), vary=.2, scale=1)
material('asphalt', (.035, .036, .04), .22, vary=.4, scale=.25, bump=.15)          # it rained: lamps shine in it
material('paint', (.6, .6, .55), .5); material('steel', (.10, .10, .11), .5)
TINTS = [(1, .56, .22), (1, .68, .36), (1, .80, .56), (.75, .88, 1), (1, .46, .16)]
for g in 'ab':
    for i, c in enumerate(TINTS): shining(f'win{g}{i}', c, [1.5, 1.2, 1.0, .8, 1.7][i], g, (.02, .02, .025))
material('pane', (.02, .025, .035), .12)
WINDOW = ['pane'] + [f'win{g}{i}' for g in 'ab' for i in range(5)]
shining('streetlamp', (1, .58, .24), 60, 'a')
SIGNS = [(1, .10, .32), (.08, .75, 1), (1, .42, .05), (.25, 1, .45), (.75, .25, 1)]
for i, c in enumerate(SIGNS): shining(f'sign{i}', c, 5, 's')

def building(layer, x0, x1, y0, y1, h, lively=.36):
    """a block with windows on the sides we can see: towards us and towards the avenue"""
    wall = R.choice(WALLS); put(layer, box('house', (x0, y0, 0), (x1, y1, h), wall))
    put(layer, box('roof', (x0 + .3, y0 + .3, h), (x1 - .3, y1 - .3, h + .12), 'roof'))
    v, f = [], []; fl, step = R.choice((3.1, 3.4, 3.8)), R.choice((2.4, 3.0, 3.6)); ww, wh = step * R.uniform(.42, .72), fl * R.uniform(.45, .62)
    office = R.random() < .28; inner = x1 if x1 < 0 else x0; out = .04 if x1 < 0 else -.04
    def pane(a, b, c, d, lot):
        k = len(v); v.extend((a, b, c, d)); f.append(((k, k + 1, k + 2, k + 3), lot))
    def lot():
        if R.random() > (lively * (1.5 if office else 1)): return 0
        return 1 + (R.choice((2, 3)) if office else R.choice((0, 0, 1, 1, 2, 3, 4))) + (5 if R.random() < .4 else 0)
    z = 4.6
    while z + wh < h - 1:
        row = lot() if office and R.random() < .5 else None            # offices leave whole floors lit
        n = int((x1 - x0 - 1) / step); off = (x1 - x0 - n * step) / 2
        for i in range(n):
            a = x0 + off + i * step + (step - ww) / 2
            pane((a, y0 - .04, z), (a + ww, y0 - .04, z), (a + ww, y0 - .04, z + wh), (a, y0 - .04, z + wh), lot() if row is None else row)
        n = int((y1 - y0 - 1) / step); off = (y1 - y0 - n * step) / 2
        for i in range(n):
            a = y0 + off + i * step + (step - ww) / 2; s = inner + out
            pane((s, a, z), (s, a + ww, z), (s, a + ww, z + wh), (s, a, z + wh), lot() if row is None else row)
        z += fl
    s = inner + out
    for i in range(int((y1 - y0 - 2) / 6)):                             # shops along the avenue
        a = y0 + 1 + i * 6
        if R.random() < .7: pane((s, a, .6), (s, a + 4.6, .6), (s, a + 4.6, 3.3), (s, a, 3.3), R.choice((1, 2, 3, 3, 4)))
    put(layer, mesh('windows', v, f, WINDOW))
    if h < 48 and R.random() < .6:                                      # things on the roof
        x, y = R.uniform(x0 + 3, x1 - 3), R.uniform(y0 + 3, y1 - 3)
        if R.random() < .45:
            put(layer, lathe('tank', [(0, h + 2), (1.5, h + 2), (1.5, h + 4.6), (0, h + 5.8)], 'brick', 14), (x, y, 0))
            for q in (-1, 1): put(layer, box('leg', (x + q - .08, y - .08, h), (x + q + .08, y + .08, h + 2), 'steel'))
        else: put(layer, box('hut', (x - 1.6, y - 1.6, h), (x + 1.6, y + 1.6, h + 2.4), 'concrete'))
    return s
STREET, WALK = 13, 4.5                                   # half the avenue; pavement
y = 84
while y < 1500:
    blockend = y + 72
    for side in (-1, 1):
        yy = y
        while yy < blockend - 12:
            d = min(R.uniform(16, 30), blockend - yy); w = R.uniform(18, 30)
            top = R.uniform(16, 34) if yy < 190 else R.uniform(18, 52) if yy < 500 else R.uniform(24, 80)
            x0 = side * (STREET + WALK); a, b = sorted((x0, x0 + side * w)); L = 'city' if yy < SPLIT else 'far'
            face = building(L, a, b, yy, yy + d - .4, top)
            if yy < 620 and R.random() < .42:                           # a sign standing out over the pavement
                z = R.uniform(6, 12); tall = R.uniform(3, 8); s0, s1 = sorted((face, face - side * 1.6)); yc = yy + R.uniform(2, d - 2)
                put(L, box('sign', (s0, yc, z), (s1, yc + .3, z + tall), f'sign{R.randrange(5)}'))
            bx = x0 + side * (w + 2)                                    # the rows behind, seen over the roofs
            for _ in range(5 if yy < 900 else 2):
                w2 = R.uniform(20, 34); a, b = sorted((bx, bx + side * w2))
                building(L, a, b, yy, yy + d, R.uniform(14, 40) if yy < 260 else R.uniform(18, 66), .30); bx += side * (w2 + (14 if R.random() < .4 else 1))
            yy += d
    y = blockend + 15
place['tops'] = []
for x, y, w, h in ((-150, 900, 44, 190), (-78, 1080, 38, 235), (-215, 1150, 52, 165), (72, 1250, 46, 260), (150, 980, 40, 178), (238, 1120, 56, 205),
                   (330, 1020, 44, 140), (-330, 1060, 60, 150), (26, 1650, 40, 300), (-420, 900, 40, 120), (430, 1200, 60, 175)):
    building('far', x - w / 2, x + w / 2, y, y + w, h, .24)
    put('far', box('mast', (x - .5, y, h), (x + .5, y + 1, h * 1.16), 'steel'))
    if h > 170: place['tops'].append((x, y, round(h * 1.16, 1)))
bulb = lathe('bulb', [(0, -.22), (.2, -.12), (.26, 0), (.2, .12), (0, .22)], 'streetlamp', 12)
for layer, a, b in (('city', 20, SPLIT + 6), ('far', SPLIT - 30, 4000)):
    put(layer, mesh('avenue', [(-STREET, a, 0), (STREET, a, 0), (STREET, b, 0), (-STREET, b, 0)], [(0, 1, 2, 3)], 'asphalt'))
    for s in (-1, 1): put(layer, box('walk', (min(s * STREET, s * 700), a, -.2), (max(s * STREET, s * 700), b, .14), 'pavement'))
    def stripe(x, a, b): put(layer, mesh('line', [(x - .08, a, .01), (x + .08, a, .01), (x + .08, b, .01), (x - .08, b, .01)], [(0, 1, 2, 3)], 'paint'))
    for x in (-.25, .25): stripe(x, a, b)
    for x in (-6.5, 6.5):
        for i in range(int((min(b, 900) - a) / 9)): stripe(x, a + i * 9, a + i * 9 + 3.5)
for i in range(44):
    for s in (-1, 1):
        y = 66 + i * 31 + (15 if s > 0 else 0); L = 'city' if y < SPLIT else 'far'; x = s * (STREET - 1.2)
        put(L, tube('post', (s * (STREET + .6), y, 0), (s * (STREET + .6), y, 8.2), .1, .07, 'steel', 6))
        put(L, tube('arm', (s * (STREET + .6), y, 8.2), (x, y, 8.5), .06, .05, 'steel', 6)); put(L, bulb, (x, y, 8.35))
        if y < 900: lamp('a', (x, y, 8.0), 420, (1, .56, .24), .3)

# ---------- the balcony: a railing with a wide shelf on it ----------
material('wood', (.20, .105, .05), .5, vary=.35, scale=14, bump=.15); material('iron', (.025, .027, .03), .45, metal=.6)
material('clay', (.42, .17, .09), .8, vary=.15, scale=20); material('soil', (.03, .02, .015)); material('mug', (.55, .60, .58), .25); material('tea', (.10, .035, .01), .1)
material('leaf', (.045, .13, .035), .45, vary=.4, scale=9); material('leaf2', (.09, .17, .06), .45, vary=.4, scale=9); material('cord', (.02, .02, .02))
material('cover1', (.45, .10, .08), .6); material('cover2', (.10, .20, .30), .6); material('paper', (.75, .70, .58))
material('tin', (.62, .56, .42), .4); material('grille', (.03, .03, .03)); material('chrome', (.7, .7, .7), .2, metal=1)
shining('filament', (1, .62, .28), 9, 'b'); shining('dial', (1, .55, .18), 1.6, 'b')
RAIL = EYE - .50; Y0 = 1.5
near = lambda me, *a: put('near', me, *a)
near(box('shelf', (-3, Y0, RAIL - .045), (3, Y0 + .26, RAIL), 'wood')); near(box('rail', (-3, Y0 + .08, RAIL - .09), (3, Y0 + .14, RAIL - .045), 'iron'))
for i in range(-22, 23): near(tube('bar', (i * .125, Y0 + .11, RAIL - 1.1), (i * .125, Y0 + .11, RAIL - .08), .008, .008, 'iron', 10))
def leaf(v, f, at, aim, up, long, wide, droop=.5):
    """a blade that bends over along its length"""
    p, d, s = Vector(at), Vector(aim).normalized(), Vector(aim).cross(Vector(up)).normalized(); n = 7; k = len(v)
    for i in range(n + 1):
        t = i / n; w = wide * math.sin(math.pi * min(1, t * .93 + .07)) ** .7; nrm = s.cross(d)
        v.extend((p - s * w + nrm * w * .25, p, p + s * w + nrm * w * .25)); p = p + d * long / n; d = (d + Vector((0, 0, -droop / n))).normalized()
    for i in range(n):
        for j in (0, 1): a = k + i * 3 + j; f.append((a, a + 1, a + 4, a + 3))
def pot(x, r, h, y=Y0 + .13, z=RAIL):
    near(lathe('pot', [(0, 0), (r * .72, 0), (r * .95, h * .78), (r * 1.08, h * .78), (r * 1.1, h), (r * .95, h), (r * .92, h * .86)], 'clay', 36), (x, y, z))
    near(lathe('soil', [(0, h * .87), (r * .95, h * .86)], 'soil', 24), (x, y, z)); return Vector((x, y, z + h * .86))
def plant(at, n, long, wide, mat, spread, droop, low=.2):
    v, f = [], []
    for i in range(n):
        a = i * 2.4 + R.uniform(-.3, .3); out = Vector((math.cos(a) * spread, math.sin(a) * spread * .8, R.uniform(low, 1)))
        leaf(v, f, at + Vector((math.cos(a), math.sin(a), 0)) * .015, out, (0, 0, 1), long * R.uniform(.6, 1.1), wide * R.uniform(.7, 1.1), droop)
    near(mesh('plant', v, f, mat, True))
plant(pot(-1.02, .085, .14), 34, .34, .020, 'leaf2', .8, 1.5)              # a spider plant
plant(pot(-.74, .060, .10), 20, .13, .026, 'leaf', .8, .6)
plant(pot(1.16, .075, .12), 26, .24, .034, 'leaf', .7, .9, .5)
plant(pot(-1.62, .16, .30, Y0 - .10, RAIL - .42), 26, .72, .065, 'leaf', .55, .9, .7)     # a tall one on the floor
def trail(x, n, long):                                # ivy hanging down from the shelf
    v, f = [], []
    for _ in range(n):
        p = Vector((x + R.uniform(-.06, .06), Y0 + R.uniform(.02, .06), RAIL + .08)); d = Vector((R.uniform(-.5, .5), -.8, .3)).normalized()
        for i in range(int(long / .035)):
            p = p + d * .035; d = (d + Vector((R.uniform(-.15, .15), .10 if p.y < Y0 - .03 else 0, -.45))).normalized(); a = R.uniform(0, 6.28)
            leaf(v, f, p, (math.cos(a), -.5, math.sin(a) * .5 - .2), (0, 0, 1), .042, .017, .3)
    near(mesh('ivy', v, f, 'leaf', True))
trail(-.74, 7, .42); trail(1.16, 5, .30)
MUG = Vector((.42, Y0 + .12, RAIL))
near(lathe('mug', [(0, .004), (.036, 0), (.040, .01), (.041, .092), (.037, .094), (.036, .012)], 'mug', 40), MUG); near(lathe('tea', [(0, .08), (.037, .08)], 'tea'), MUG)
ear = lambda i: MUG + Vector((.040 + .026 * math.cos(math.radians(-85 + 170 * i / 12)), 0, .048 + .030 * math.sin(math.radians(-85 + 170 * i / 12))))
for i in range(12): near(tube('ear', ear(i), ear(i + 1), .0055, .0055, 'mug', 10))
for k, (w, t, mat, turn) in enumerate(((.20, .026, 'cover1', .12), (.18, .022, 'cover2', -.10))):       # two books
    at = (.66, Y0 + .13, RAIL + k * .027), (0, 0, turn)
    near(box('cover', (-w / 2, -.065, 0), (w / 2, .065, t), mat), *at); near(box('pages', (-w / 2 + .004, -.0665, .003), (w / 2 + .002, .060, t - .003), 'paper'), *at)
RADIO = (-.36, Y0 + .13, RAIL), (0, 0, .15)            # a little radio
near(box('radio', (-.11, -.03, 0), (.11, .03, .13), 'tin'), *RADIO); near(box('speaker', (-.095, -.032, .015), (.012, -.028, .115), 'grille'), *RADIO)
for i in range(8): near(box('slat', (-.095, -.034, .019 + i * .0125), (.012, -.031, .024 + i * .0125), 'tin'), *RADIO)
near(box('dial', (.028, -.033, .075), (.098, -.029, .110), 'dial'), *RADIO)
for x in (.044, .082): near(tube('knob', (x, -.030, .042), (x, -.046, .042), .013, .012, 'chrome', 20), *RADIO)
near(tube('aerial', (-.09, .01, .13), (-.24, .05, .50), .0028, .0016, 'chrome', 8), *RADIO)
# bulbs on a cord overhead
globe = lathe('globe', [(0, -.034), (.016, -.030), (.026, -.016), (.028, 0), (.022, .016), (.012, .028), (.011, .032)], 'filament', 20); cap = lathe('cap', [(.0125, .028), (.013, .055), (0, .058)], 'cord', 14)
BULBS = []
def string(a, b, sag, n):
    a, b = Vector(a), Vector(b); p = [a.lerp(b, i / 40) - Vector((0, 0, sag * 4 * (i / 40) * (1 - i / 40))) for i in range(41)]
    for i in range(40): near(tube('cord', p[i], p[i + 1], .004, .004, 'cord', 6))
    for i in range(n):
        q = p[round((i + .5) / n * 40)] - Vector((0, 0, .06)); BULBS.append(q); near(cap, q); near(globe, q); lamp('b', q + Vector((0, .06, -.01)), 1.1, (1, .60, .28), .03)
string((-2.1, 2.05, EYE + .74), (.35, 2.25, EYE + .56), .24, 9); string((.35, 2.25, EYE + .56), (2.3, 2.0, EYE + .78), .22, 7)

# ---------- light and pictures ----------
air('night', (.42, .40, .75), .016)
sun('night', .05, (.6, .72, 1), (-4, -3, 6))
lamp('room', (1.6, -1.2, EYE + .5), 20, (1, .66, .36), .5)                  # the lit room behind us
camera(EYE, -5.5, 30, 1.66, 1.3)
if only('shop', ''): shop([[.388, .835, .72], [.446, .835, .72], [.2, .835, .8], [.524, .835, .72], [.84, .765, .75], [.95, .835, .8], [.68, .835, .72], [.305, .744, .8], [.602, .835, .72], [.752, .84, .78]], 'riser', ['night', 'room'], 2.3)
place['mug'] = spot(MUG + Vector((0, 0, .10))); place['street'] = STREET; place['bulbs'] = [spot(q) for q in BULBS]
if only('far', EVERY): render('far', {'': ['night'], 'a': ['a'], 'b': ['b']}, 99.7)
if only('city', EVERY): render('city', {'': ['night'], 'a': ['a'], 'b': ['b'], 's': ['s']}, 99.7)
if only('near', EVERY): render('near', {'': ['night', 'room'], 'b': ['b']})
finish()
