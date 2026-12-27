"""Builds the pictures of the FOUNDRY scene in Blender: a cast-iron hall built like a cathedral, at night in a storm.
A catwalk high up, looking down the nave: pointed windows, a rose window at the end, iron ribs under the roof,
furnaces along the left wall, a ladle hanging from the crane, moulds on the floor. The hall is full of haze.

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P scenes\\foundry\\make.py -- [options]
      --samples 128    render quality      --scale 1    0.5 = a quick look      --only hall,near

hall: lit by the moon through the windows · hall-f: by the furnaces and the hot metal · hall-l: by lightning.
The windows are left open: look.js draws the storm behind them, the rain, the stream of metal, smoke and sparks.
"""
import sys
from pathlib import Path
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from blend import *

EVERY = 'hall,near'
WIDE, L, TOP, BAY = 26.0, 72.0, 21.0, 8.0                       # width, length, wall height, one bay
EYE, CAMX = 9.2, -3.0

material('stone', (.16, .145, .13), .85, vary=.3, scale=.9, bump=.25)
material('brick', (.18, .075, .05), .8, vary=.35, scale=2.5, bump=.3)
material('iron', (.045, .045, .05), .5, vary=.25, scale=3, metal=.6)
material('rust', (.16, .07, .035), .7, vary=.4, scale=6, bump=.2, metal=.3)
material('floor', (.05, .048, .045), .22, vary=.5, scale=.5, bump=.05)
material('wood', (.07, .05, .035), .8, vary=.3, scale=2)
material('lead', (.02, .02, .022), .5, metal=.5)
shining('glow', (1, .42, .10), 30, 'f', (.02, .01, .005))
shining('hot', (1, .22, .04), 6, 'f', (.03, .015, .01))
shining('bulb', (1, .62, .30), 14, 'moon')

hall = lambda me, *a: put('hall', me, *a)
def arch(a, z0, r, n=14):
    """a pointed arch over a span of 2a springing at z0, its sides arcs of radius r: points (x, z) from left to right"""
    cx = r - a; top = math.acos(-cx / r); left = [(cx + r * math.cos(math.pi - (math.pi - top) * i / n), z0 + r * math.sin(math.pi - (math.pi - top) * i / n)) for i in range(n + 1)]
    return left + [(-x, z) for x, z in reversed(left[:-1])]
def polyline(name, pts, r, mat, n=8):
    for i in range(len(pts) - 1): hall(tube(name, pts[i], pts[i + 1], r, r, mat, n))

# ---------- the side walls, with a tall pointed window in every bay ----------
SPRING, SILL, HALF, ARC = 13.0, 4.5, 1.8, 4.6
for side in (-1, 1):
    X = side * WIDE / 2; v, f = [], []
    def quad(a, b, c, d):
        k = len(v); v.extend((a, b, c, d)); f.append((k, k + 1, k + 2, k + 3))
    y = 0
    for b in range(int(L / BAY)):
        yc = b * BAY + BAY / 2
        quad((X, y, 0), (X, yc - HALF, 0), (X, yc - HALF, TOP), (X, y, TOP))                     # the pier
        quad((X, yc - HALF, 0), (X, yc + HALF, 0), (X, yc + HALF, SILL), (X, yc - HALF, SILL))  # under the window
        pts = arch(HALF, SPRING, ARC)
        for (u0, z0), (u1, z1) in zip(pts, pts[1:]):                                             # above the arch
            quad((X, yc + u0, z0), (X, yc + u1, z1), (X, yc + u1, TOP), (X, yc + u0, TOP))
            quad((X, yc + u0, z0), (X, yc + u1, z1), (X + side * .9, yc + u1, z1), (X + side * .9, yc + u0, z0))     # the thickness
        for u in (-HALF, HALF): quad((X, yc + u, SILL), (X, yc + u, SPRING), (X + side * .9, yc + u, SPRING), (X + side * .9, yc + u, SILL))
        quad((X, yc - HALF, SILL), (X, yc + HALF, SILL), (X + side * .9, yc + HALF, SILL), (X + side * .9, yc - HALF, SILL))
        y = yc + HALF
        # tracery: a mullion, two small arches and a ring
        m = X + side * .45
        hall(tube('mullion', (m, yc, SILL), (m, yc, SPRING + 1.4), .11, .11, 'stone', 8))
        for s in (-1, 1): polyline('tracery', [(m, yc + s * HALF / 2 + u * .5, SPRING + z - SPRING) for u, z in arch(HALF / 2 - .05, SPRING, 2.0, 6)], .07, 'stone', 6)
        ring = [(m, yc + 1.0 * math.cos(a), SPRING + 2.6 + 1.0 * math.sin(a)) for a in [i * math.pi / 8 for i in range(17)]]; polyline('ring', ring, .08, 'stone', 6)
        for z in (6.5, 8.5, 10.5): hall(tube('bar', (m, yc - HALF, z), (m, yc + HALF, z), .025, .025, 'lead', 5))       # iron glazing bars
    quad((X, y, 0), (X, L, 0), (X, L, TOP), (X, y, TOP))
    hall(mesh('wall', v, f, 'stone'))
    hall(box('cornice', (X - .6 * (side < 0) - .2, 0, TOP - .5), (X + .6 * (side > 0) + .2, L, TOP), 'stone'))
# the end wall: a rose window high up
ROSE, RR = TOP + 1.0, 6.2
v, f = [], []; n = 48; S = 7.2
for i in range(n):
    a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
    c0, c1 = (RR * math.cos(a0), ROSE + RR * math.sin(a0)), (RR * math.cos(a1), ROSE + RR * math.sin(a1))
    sq = lambda a: (S * math.cos(a) / max(abs(math.cos(a)), abs(math.sin(a))), ROSE + S * math.sin(a) / max(abs(math.cos(a)), abs(math.sin(a))))
    s0, s1 = sq(a0), sq(a1); k = len(v)
    v.extend(((c0[0], L, c0[1]), (c1[0], L, c1[1]), (s1[0], L, s1[1]), (s0[0], L, s0[1]))); f.append((k, k + 1, k + 2, k + 3))
    k = len(v); v.extend(((c0[0], L, c0[1]), (c1[0], L, c1[1]), (c1[0], L + .8, c1[1]), (c0[0], L + .8, c0[1]))); f.append((k, k + 1, k + 2, k + 3))
hall(mesh('rosewall', v, f, 'stone'))
for a, b in (((-WIDE / 2 - 1, L, 0), (WIDE / 2 + 1, L + .5, ROSE - S)), ((-WIDE / 2 - 1, L, ROSE - S), (-S, L + .5, ROSE + S)), ((S, L, ROSE - S), (WIDE / 2 + 1, L + .5, ROSE + S)),
             ((-WIDE / 2 - 1, L, ROSE + S), (WIDE / 2 + 1, L + .5, TOP + 17))): hall(box('endwall', a, b, 'stone'))
Y = L + .4
for i in range(12):                                     # spokes, petals, rings
    a = 2 * math.pi * i / 12
    hall(tube('spoke', (1.4 * math.cos(a), Y, ROSE + 1.4 * math.sin(a)), (RR * math.cos(a), Y, ROSE + RR * math.sin(a)), .10, .10, 'stone', 8))
    c = (3.9 * math.cos(a + math.pi / 12), ROSE + 3.9 * math.sin(a + math.pi / 12))
    polyline('petal', [(c[0] + 1.05 * math.cos(b), Y, c[1] + 1.05 * math.sin(b)) for b in [j * math.pi / 8 for j in range(17)]], .07, 'stone', 6)
for r in (1.4, 2.5, RR - .15): polyline('ring', [(r * math.cos(b), Y, ROSE + r * math.sin(b)) for b in [j * math.pi / 24 for j in range(49)]], .12, 'stone', 6)
# the doorway under it, shut, with light round its edges from the yard
hall(box('door', (-3, L - .1, 0), (3, L, 7), 'wood'))
# ---------- roof: iron ribs, purlins and boards over them ----------
rib = arch(WIDE / 2, TOP, WIDE * .6, 18)
for b in range(int(L / BAY) + 1):
    y = b * BAY
    polyline('rib', [(x, y, z) for x, z in rib], .22, 'iron', 8)
    inner = [(x * .86, y, TOP - 2.5 + (z - TOP) * .9) for x, z in rib]                 # a second, lower arch, and struts between them
    polyline('rib2', inner, .12, 'iron', 6)
    for i in range(0, len(rib), 3): hall(tube('strut', (rib[i][0], y, rib[i][1]), inner[i], .06, .06, 'iron', 6))
for x, z in rib[2:-2:3]: hall(tube('purlin', (x, 0, z + .3), (x, L, z + .3), .12, .12, 'iron', 6))
v, f = [], []
for i, (x, z) in enumerate(rib): v.extend(((x, -2, z + .55), (x, L + 1, z + .55)))
for i in range(len(rib) - 1): f.append((i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2))
hall(mesh('roof', v, f, 'wood'))
# ---------- columns, crane, ladle ----------
CX = WIDE / 2 - 2.6
for b in range(int(L / BAY) + 1):
    for s in (-1, 1):
        x = s * CX; y = b * BAY
        hall(lathe('column', [(.55, 0), (.55, .5), (.38, .7), (.30, 1.2), (.28, 14), (.40, 14.6), (.60, 15.2), (.60, 15.5)], 'iron', 16), (x, y, 0))
for s in (-1, 1): hall(box('rail', (s * CX - .45, 0, 15.5), (s * CX + .45, L, 16.7), 'rust'))
CRANE = 27.0
hall(box('bridge', (-CX, CRANE - .7, 16.7), (CX, CRANE + .7, 18.0), 'rust'))
for s in (-1, 1): hall(box('truck', (s * CX - .8, CRANE - 1.6, 16.7), (s * CX + .8, CRANE + 1.6, 17.6), 'iron'))
TROLLEY = Vector((-1.5, CRANE, 18.0))
hall(box('trolley', (TROLLEY.x - 1.4, CRANE - 1.1, 18.0), (TROLLEY.x + 1.4, CRANE + 1.1, 19.4), 'iron'))
def chain(name, a, b, size=.18, layer='hall'):
    """links one after another, each turned a quarter from the last"""
    a, b = Vector(a), Vector(b); d = (b - a); n = int(d.length / (size * 1.5)); d.normalize(); s = d.orthogonal().normalized(); t = d.cross(s)
    for i in range(n):
        c = a + d * (i + .5) * size * 1.5; u, w = (s, t) if i % 2 else (t, s); pts = []
        for j in range(13):
            q = j / 12 * 2 * math.pi; pts.append(c + d * math.cos(q) * size * .9 + u * math.sin(q) * size * .45)
        for j in range(12): put(layer, tube(name, pts[j], pts[j + 1], size * .13, size * .13, 'iron', 6))
LADLE = Vector((-1.5, CRANE, 7.2)); TILT = math.radians(34)
for s in (-1, 1): chain('chain', TROLLEY + Vector((0, s * .9, 0)), LADLE + Vector((0, s * 2.05, 4.6)), .26)
for s in (-1, 1): hall(tube('bail', LADLE + Vector((0, s * 2.05, 1.7)), LADLE + Vector((0, s * 2.05, 4.7)), .14, .14, 'iron', 8))
hall(tube('beam', LADLE + Vector((0, -2.2, 4.7)), LADLE + Vector((0, 2.2, 4.7)), .2, .2, 'iron', 8))
lad = lathe('ladle', [(0, 0), (.8, 0), (1.25, .2), (1.55, .7), (1.70, 1.5), (1.76, 2.35), (1.98, 2.45), (2.0, 2.75), (1.6, 2.78), (1.55, 2.6), (1.5, 1.5), (1.2, .45), (0, .4)], 'rust', 40)
hall(lad, LADLE, (0, TILT, 0))
hall(lathe('melt', [(0, 2.3), (1.56, 2.3)], 'glow', 24), LADLE, (0, TILT, 0))
for z in (.9, 1.9): hall(lathe('band', [(1.66 + z * .03, z - .12), (1.74 + z * .03, z - .1), (1.76 + z * .03, z + .1), (1.68 + z * .03, z + .12)], 'iron', 40), LADLE, (0, TILT, 0))
for s in (-1, 1): hall(tube('pin', LADLE + Vector((0, s * 1.7, 1.7)), LADLE + Vector((0, s * 2.05, 1.7)), .16, .16, 'iron', 10))
LIP = LADLE + Vector((1.72 * math.cos(TILT) + 2.7 * math.sin(TILT), 0, 2.7 * math.cos(TILT) - 1.72 * math.sin(TILT)))
# moulds on the floor, one being filled, and a channel of metal from the furnace
MOULDS = []
for i in range(7):
    x, y = .3 + 1.7 * (i % 4), 23.5 + 2.4 * (i // 4) + (1.2 if i % 2 else 0); MOULDS.append(Vector((x, y, 0)))
    hall(box('mould', (x - .65, y - .65, 0), (x + .65, y + .65, .9), 'iron'))
    if i: hall(box('cast', (x - .5, y - .5, .88), (x + .5, y + .5, .9), 'hot' if i < 4 else 'iron'))
FILL = Vector((LIP.x, CRANE, .9)); hall(box('mould', (FILL.x - .8, FILL.y - .8, 0), (FILL.x + .8, FILL.y + .8, .85), 'iron')); hall(box('cast', (FILL.x - .62, FILL.y - .62, .80), (FILL.x + .62, FILL.y + .62, .82), 'glow'))
def channel(pts, w):
    v, f = [], []
    for i, (x, y) in enumerate(pts):
        nx, ny = (pts[min(i + 1, len(pts) - 1)][1] - pts[max(i - 1, 0)][1], -(pts[min(i + 1, len(pts) - 1)][0] - pts[max(i - 1, 0)][0])); l = math.hypot(nx, ny); nx, ny = nx / l * w, ny / l * w
        v.extend(((x - nx, y - ny, .03), (x + nx, y + ny, .03), (x - nx * 1.8, y - ny * 1.8, .12), (x + nx * 1.8, y + ny * 1.8, .12)))
    for i in range(len(pts) - 1): k = i * 4; f.extend((((k, k + 1, k + 5, k + 4), 0), ((k + 2, k, k + 4, k + 6), 1), ((k + 1, k + 3, k + 7, k + 5), 1)))
    hall(mesh('channel', v, f, ['glow', 'iron']))
channel([(-WIDE / 2 + 5.0, 38.5), (-7, 37), (-4, 35.5), (-2.5, 33), (-1.8, 30.5)], .28)
# furnaces along the left wall: brick, with a glowing mouth, and chimneys up through the roof
for y in (14, 38, 54):
    x0 = -WIDE / 2 + .1
    hall(box('furnace', (x0, y - 2.6, 0), (x0 + 4.4, y + 2.6, 6.5), 'brick'))
    hall(box('hood', (x0, y - 3.0, 6.5), (x0 + 5.0, y + 3.0, 7.1), 'iron'))
    for z in (1.2, 3.4, 5.6): hall(box('band', (x0 - .05, y - 2.68, z), (x0 + 4.48, y + 2.68, z + .22), 'iron'))
    for u in (-2.3, 2.3): hall(box('post', (x0 + 4.3, y + u - .15, 0), (x0 + 4.55, y + u + .15, 6.5), 'iron'))
    hall(tube('stack', (x0 + 2.0, y, 7.1), (x0 + 2.0, y, TOP + 12), .9, .8, 'brick', 14))
    mouth = [(x0 + 4.42, y + u, z) for u, z in arch(1.1, 1.6, 1.6, 6)]
    hall(mesh('mouth', [(x0 + 4.42, y - 1.1, .6), (x0 + 4.42, y + 1.1, .6)] + mouth[::-1], [tuple(range(len(mouth) + 2))], 'glow'))
    lamp('f', (x0 + 5.6, y, 2.0), 3500, (1, .38, .09), .8)
lamp('f', FILL + Vector((0, 0, 1.0)), 1500, (1, .45, .12), .6)
lamp('f', LADLE + Vector((0, 0, 3.4)), 600, (1, .45, .12), .8)
for i in range(1, 4): lamp('f', MOULDS[i] + Vector((0, 0, 1.4)), 80, (1, .30, .06), .5)
lamp('f', (-4, 35.5, .8), 500, (1, .40, .10), .5)
# caged bulbs on some columns, weak
for b in (1, 3, 5, 7):
    for s in (-1, 1):
        p = (s * (CX - .45), b * BAY, 10.5); hall(lathe('bulb', [(0, -.18), (.14, -.1), (.17, .05), (.1, .17), (0, .2)], 'bulb', 10), p); lamp('moon', p, 40, (1, .6, .28), .2)
hall(mesh('floor', [(-WIDE, -5, 0), (WIDE, -5, 0), (WIDE, L + 5, 0), (-WIDE, L + 5, 0)], [(0, 1, 2, 3)], 'floor'))
for k in range(30):                                     # scrap and pigs lying about
    x, y = R.uniform(-WIDE / 2 + 6, WIDE / 2 - 4), R.uniform(8, 60)
    if abs(x + 2) < 4 and 20 < y < 40: continue
    hall(box('pig', (-.6, -.15, 0), (.6, .15, .25), 'rust'), (x, y, 0), (0, 0, R.uniform(0, 3)))

# ---------- haze in the hall ----------
fog = bpy.data.materials.new('haze'); fog.use_nodes = True; t = fog.node_tree; t.nodes.remove(t.nodes['Principled BSDF'])
vol = t.nodes.new('ShaderNodeVolumePrincipled'); vol.inputs['Density'].default_value = .008; vol.inputs['Anisotropy'].default_value = .45; vol.inputs['Color'].default_value = (.8, .78, .75, 1)
t.links.new(vol.outputs[0], t.nodes['Material Output'].inputs['Volume']); M['haze'] = fog
haze = put('hall', box('haze', (-WIDE / 2 + .05, -6, .02), (WIDE / 2 - .05, L - .05, TOP + 15.5), 'haze'))

# ---------- the catwalk we stand on, and chains hanging close by ----------
near = lambda me, *a: put('near', me, *a)
WALK = EYE - 1.50
near(box('grate', (-6, -.5, WALK - .08), (8, 1.25, WALK), 'iron'))
near(box('toe', (-6, 1.22, WALK), (8, 1.24, WALK + .14), 'rust'))
for z in (WALK + .50, WALK + 1.0): near(tube('rail', (-6, 1.23, z), (8, 1.23, z), .025, .025, 'iron', 10))
for x in range(-6, 9, 2): near(tube('post', (x, 1.23, WALK), (x, 1.23, WALK + 1.02), .028, .028, 'iron', 8))
HOOK = Vector((CAMX + 2.3, 4.2, EYE + .55))
for x, y, end in ((CAMX + 2.3, 4.2, HOOK.z + .25), (CAMX + 2.75, 4.6, EYE + 2.2), (CAMX - 2.2, 5.0, EYE - .2)): chain('near', (x, y, EYE + 7), (x, y, end), .11, 'near')
bend = [HOOK + Vector((.16 * math.sin(a), 0, -.16 + .16 * math.cos(a) - .05 * a)) for a in [i * .35 for i in range(14)]]
for i in range(13): near(tube('hook', bend[i], bend[i + 1], .035 - .0015 * i, .035 - .0015 * (i + 1), 'rust', 10))
near(tube('eye', HOOK + Vector((0, 0, .25)), HOOK, .045, .04, 'rust', 10))

# ---------- light and pictures ----------
sun('moon', 1.6, (.55, .68, 1), (1, .25, .55), .02)
air('moon', (.30, .38, .55), .003)
sun('l', 22, (.70, .80, 1), (.9, -.15, .7), .08)
camera(EYE, -7, 22, 28, 2.8, CAMX)
if only('shop', ''): shop([[.2, .86, 1], [.42, .81, .9], [.63, .83, .95], [.81, .83, .95], [.53, .95, 1.1], [.735, .95, 1.1], [.39, .96, 1.1], [.245, .96, 1.1], [.885, .955, 1.1], [.09, .955, 1.05], [.522, .8, .84]], 'iron', ['moon', 'f'], 2.2)
place['ladle'] = spot(LIP); place['fill'] = spot(FILL + Vector((0, 0, .85))); place['rose'] = spot((0, L, ROSE)); place['rose_r'] = round(spot((RR, L, ROSE))[0] - spot((0, L, ROSE))[0], 4)
place['furnaces'] = [spot((-WIDE / 2 + 4.6, y, 1.6)) for y in (14, 38, 54)]
place['stacks'] = [spot((-WIDE / 2 + 2.1, y, TOP + 1)) for y in (14, 38, 54)]
place['moulds'] = [spot(m + Vector((0, 0, .9))) for m in MOULDS[1:4]]
if only('hall', EVERY):
    scene.cycles.volume_bounces = 1
    render('hall', {'': ['moon'], 'f': ['f'], 'l': ['l']}, 99.7)
haze.hide_render = True
if only('near', EVERY): render('near', {'': ['moon'], 'f': ['f'], 'l': ['l']})
finish()
