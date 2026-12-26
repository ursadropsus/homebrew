"""the paint seller's stall (SHOP in PARIS): a green box as on the banks of the Seine, on a trestle, with its keeper, seen by the street's own camera;
and what is sold there, each thing for itself (GOODS: the names are those of instruments/studio/colours.js). paint/stallpaint.py paints both"""
import sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
import blend
from blend import *
OUT = Path(opt('out', '.')); GOODS = ['metal', 'glow', 'runny', 'comb', 'star', 'flower', 'bird', 'wave']; PX = 500; CELL = (.8, .8)
for n, c in dict(green=(.030, .115, .070), green2=(.045, .165, .10), inside=(.17, .10, .055), cloth=(.40, .07, .06), wood=(.30, .16, .07), pale=(.62, .42, .22), iron=(.04, .04, .05), smock=(.10, .17, .38), scarf=(.62, .09, .06), skin=(.72, .43, .31), beard=(.72, .70, .68), beret=(.10, .11, .22),
                 white=(.80, .76, .68), red=(.70, .07, .05), blue=(.07, .18, .60), yellow=(.90, .56, .08), mint=(.10, .60, .42), violet=(.38, .18, .60), paper=(.85, .78, .62), orange=(.85, .30, .05), sea=(.04, .38, .50), pink=(.90, .32, .48)).items(): material(n, c, .55, vary=.12, scale=5)
material('tin', (.62, .63, .66), .28, metal=.9); material('goldy', (1.0, .62, .14), .20, metal=1.0); material('wet', (.72, .05, .16), .06)
shining('lampglass', (1, .66, .28), 16, 'a'); shining('glowing', (.16, 1.0, .62), 1.9, 'a', (.05, .5, .3))
Q = lambda me, at=(0, 0, 0), turn=(0, 0, 0), size=1: put('s', me, at, turn, size)
X0, X1, Y0, Y1, Z = -4.75, 3.95, 8.25, 9.15, .93
def extrude(name, pts, y0, y1, mat):      # an outline in x and z, given thickness
    n = len(pts); v = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]
    return mesh(name, v, [tuple(range(n)), tuple(range(n, 2 * n))[::-1]] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], mat)
def stall():
    Q(box('body', (X0, Y0, .42), (X1, Y1, Z), 'green')); Q(box('ledge', (X0 - .05, Y0 - .07, Z - .05), (X1 + .05, Y1, Z), 'green2')); Q(box('foot', (X0 - .03, Y0 - .04, .40), (X1 + .03, Y1, .48), 'green2'))
    n = 9
    for i in range(n):
        a = X0 + .08 + i * (X1 - X0 - .16) / n; b = a + (X1 - X0 - .16) / n - .08
        for p, q in (((a, .54), (b, .57)), ((a, .80), (b, .83)), ((a, .54), (a + .03, .83)), ((b - .03, .54), (b, .83))): Q(box('mould', (p[0], Y0 - .03, p[1]), (q[0], Y0, q[1]), 'green2'))
    for x in (X0 + .5, -2.0, 1.2, X1 - .5):
        for q in (-.3, .3): Q(tube('leg', (x + q, Y0 + .25, 0), (x, Y0 + .25, .45), .045, .04, 'wood', 8))
    Q(box('clothtop', (X0 + .1, Y0 + .02, Z), (X1 - .1, Y1 - .04, Z + .012), 'cloth'))
    # the lids, propped up behind on both sides of him, with prints and colour cards pinned inside
    for a, b in ((X0, -1.15), (.35, X1)):
        Q(box('lid', (a, Y1, Z), (b, Y1 + .06, Z + .40), 'inside')); Q(box('rim', (a - .03, Y1 - .02, Z + .40), (b + .03, Y1 + .09, Z + .46), 'green2'))
        x = a + .2
        while x < b - .45:
            w = R.uniform(.26, .42); h = R.uniform(.2, .3); z = Z + .06; Q(box('card', (x, Y1 - .015, z), (x + w, Y1 - .005, z + h), 'paper')); c = [R.choice(('red', 'blue', 'yellow', 'mint', 'violet', 'orange', 'sea')) for _ in range(3)]
            for k in range(3): Q(box('patch', (x + .03 + k * (w - .06) / 3, Y1 - .025, z + .04), (x + .01 + (k + 1) * (w - .06) / 3, Y1 - .012, z + h - .05), c[k]))
            x += w + R.uniform(.06, .14)
    for x in (X0 + .12, X1 - .12):      # a lamp at either end
        Q(tube('post', (x, Y1 + .05, .4), (x, Y1 + .05, Z + 1.02), .035, .03, 'iron', 8)); Q(lathe('glass', [(0, 0), (.10, .02), (.14, .22), (.05, .30), (0, .3)], 'lampglass', 12), (x, Y1 + .05, Z + 1.02)); Q(lathe('cap', [(.17, .27), (.05, .40), (0, .46)], 'iron', 10), (x, Y1 + .05, Z + 1.02))
        lamp('a', (x + (.35 if x < 0 else -.35), Y0 - .5, Z + 1.35), 55, (1, .66, .32), .3)
    # the keeper, in the gap: blue smock, red scarf, beret, white beard, hands on the edge of the box
    c = -.4, Y1 + .32; k0 = len(layers['s'])
    Q(lathe('smock', [(.36, .5), (.35, 1.0), (.30, 1.2), (.27, 1.36), (.12, 1.50), (.06, 1.52)], 'smock', 22), (*c, 0), size=(1.08, .8, 1)); Q(lathe('scarf', [(.10, 1.45), (.155, 1.48), (.155, 1.55), (.09, 1.58)], 'scarf', 16), (*c, 0)); Q(box('end', (c[0] + .03, c[1] - .24, 1.22), (c[0] + .13, c[1] - .20, 1.48), 'scarf'), turn=(0, 0, 0))
    Q(lathe('head', [(0, 1.53), (.085, 1.57), (.115, 1.67), (.11, 1.76), (.06, 1.83), (0, 1.85)], 'skin', 18), (*c, 0)); Q(lathe('beard', [(0, 1.45), (.07, 1.49), (.105, 1.58), (.10, 1.655), (.02, 1.66)], 'beard', 16), (c[0], c[1] - .045, 0)); Q(tube('moustache', (c[0] - .075, c[1] - .125, 1.655), (c[0] + .075, c[1] - .125, 1.655), .02, .02, 'white', 8))
    Q(tube('nose', (c[0], c[1] - .10, 1.72), (c[0], c[1] - .145, 1.685), .018, .024, 'skin', 8)); Q(lathe('beret', [(.112, 1.77), (.12, 1.80), (.20, 1.835), (.17, 1.88), (0, 1.90)], 'beret', 20), (c[0] + .02, c[1], 0), (0, .10 * 0, 0))
    for q in (-1, 1): Q(lathe('eye', [(0, -.012), (.012, 0), (0, .012)], 'beret', 8), (c[0] + q * .042, c[1] - .105, 1.735)); Q(tube('arm', (c[0] + q * .27, c[1], 1.36), (c[0] + q * .42, c[1] - .12, 1.12), .085, .075, 'smock', 10)); Q(tube('fore', (c[0] + q * .42, c[1] - .12, 1.12), (c[0] + q * .30, c[1] - .46, 1.00), .07, .05, 'smock', 10)); Q(lathe('hand', [(0, -.03), (.055, 0), (0, .04)], 'skin', 10), (c[0] + q * .29, c[1] - .50, .985))
    for o in layers['s'][k0:]: o.location.z = o.location.z * 1.12 + .10; o.location.x = c[0] + (o.location.x - c[0]) * 1.12; o.scale = o.scale * 1.12
    lamp('a', (c[0] - .75, c[1] - 1.3, 2.35), 26, (1, .74, .46), .2)      # his own light, from the left
    for x, m in ((-1.02, 'blue'), (.22, 'yellow')):      # jars of brushes either side of him
        Q(lathe('jar', [(0, 0), (.07, 0), (.08, .17), (.07, .18), (.06, .1), (0, .1)], 'white', 14), (x, Y1 - .1, Z + .012))
        for _ in range(6): a = R.uniform(-.11, .11); Q(tube('brush', (x, Y1 - .1, Z + .06), (x + a, Y1 - .1 + R.uniform(-.05, .05), Z + R.uniform(.34, .44)), .009, .011, 'pale', 6)); Q(tube('hair', (x + a * .93, Y1 - .1, Z + .36), (x + a * 1.15, Y1 - .1, Z + .47), .016, .004, R.choice(('iron', m, 'red')), 6))
def tubeof(x, body, band, out, runs=0):      # a tube of paint, standing on its fold, open at the top
    n, v, f = 26, [], []; prof = [(0, .150, .012), (.05, .150, .014), (.10, .148, .05), (.30, .135, .115), (.44, .130, .130), (.475, .10, .10), (.49, .05, .05), (.545, .048, .048)]
    for z, a, b in prof:
        for i in range(n): t = 2 * math.pi * i / n; v.append((math.cos(t) * a, math.sin(t) * b, z))
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)]
    faces = [(q, 1 if .1 <= prof[k // n][0] < .44 and .1 <= prof[k // n + 1][0] <= .44 and prof[k // n][0] >= .3 else 0) for k, q in enumerate(f)]; Q(mesh('tube', v, faces, [body, band], True), (x, 0, .0)); Q(box('fold', (x - .16, -.02, 0), (x + .16, .02, .035), body))
    Q(lathe('worm', [(.046, .53), (.055, .56), (.05, .60), (.03, .635), (0, .65)], out, 14), (x, 0, 0))
    for k in range(runs): a = (-2.35, -1.75, -1.0)[k]; r = .137; z1 = (.27, .07, .19)[k]; Q(tube('run', (x + .06 * math.cos(a), .06 * math.sin(a), .56), (x + r * math.cos(a), r * math.sin(a), .47), .03, .024, out, 8)); Q(tube('run', (x + r * math.cos(a), r * math.sin(a), .475), (x + r * 1.06 * math.cos(a), r * .95 * math.sin(a), z1), .022, .017, out, 8)); Q(lathe('drop', [(0, -.035), (.028, -.012), (.022, .015), (0, .035)], out, 10), (x + r * 1.06 * math.cos(a), r * .95 * math.sin(a), z1))
    if runs: Q(lathe('pool', [(.11, 0), (.10, .012), (0, .016)], out, 20), (x - .02, -.13, 0), size=(1.05, .7, 1))
def stamp(x, pts, ink):      # a block with its picture towards you, and a turned handle on top
    Q(box('block', (x - .235, -.05, 0), (x + .235, .07, .47), 'pale')); Q(lathe('knob', [(.045, .47), (.035, .52), (.075, .57), (.080, .62), (.05, .665), (0, .675)], 'wood', 18), (x, .01, 0))
    for p in pts: Q(extrude('cut', [(x + a * .20, .235 + b * .20) for a, b in p], -.085, -.05, ink))
def goods():
    c = [i * CELL[0] for i in range(8)]; ring = lambda n, r, a0=0, x=0, z=0: [(x + r * math.cos(a0 + 2 * math.pi * i / n), z + r * math.sin(a0 + 2 * math.pi * i / n)) for i in range(n)]
    tubeof(c[0], 'goldy', 'red', 'goldy'); tubeof(c[1], 'tin', 'glowing', 'glowing'); tubeof(c[2], 'tin', 'white', 'wet', 3)
    Q(tube('grip', (c[3], 0, .0), (c[3], 0, .24), .05, .062, 'wood', 14)); Q(box('back', (c[3] - .20, -.035, .22), (c[3] + .20, .035, .34), 'pale'))
    for k in range(5): Q(box('tooth', (c[3] - .19 + k * .083, -.022, .34), (c[3] - .142 + k * .083, .022, .56), 'pale')); Q(box('dip', (c[3] - .194 + k * .083, -.027, .56), (c[3] - .138 + k * .083, .027, .65), 'blue'))
    stamp(c[4], [[(math.sin(i * math.pi / 5) * (1 if i % 2 == 0 else .42), math.cos(i * math.pi / 5) * (1 if i % 2 == 0 else .42)) for i in range(10)]], 'yellow')
    stamp(c[5], [ring(18, .33, 0, .62 * math.cos(a), .62 * math.sin(a)) for a in (math.pi / 2 + k * 2 * math.pi / 5 for k in range(5))] + [ring(18, .24)], 'violet')
    stamp(c[6], [[(-1.0, .28), (-.72, .42), (-.52, .40), (-.30, .16), (.10, .12), (.45, .85), (.52, .20), (.62, -.02), (1.0, -.02), (.98, -.26), (.55, -.34), (.10, -.52), (-.35, -.42), (-.62, -.10), (-.72, .20)], [(-.02, -.50), (.05, -.50), (.05, -.92), (-.02, -.92)], [(.16, -.48), (.23, -.48), (.23, -.92), (.16, -.92)]], 'pink')
    top = [(-1 + i / 12, .32 * math.sin(i / 12 * math.pi * 2)) for i in range(25)]; stamp(c[7], [[(a, b + o + .13) for a, b in top] + [(a, b + o - .13) for a, b in top[::-1]] for o in (.42, -.0, -.42)], 'sea')
stall(); air('a', (.30, .38, .66), .85); sun('a', .28, (1, .62, .45), (.25, .9, .16), .3); camera(2.75, 3.2, 27, 9, 16, x=-.4)
for w in lit['a']:
    if isinstance(w, tuple): w[0].default_value = w[1]
np.save(str(OUT / 'stall.npy'), shoot().astype(np.float32)); say('stall')
# where each thing stands, for the page: its foot, and how high a thing is there
xs = [X0 + .62 + i * (X1 - X0 - 1.24) / 7 for i in range(8)]; spots = []
for x in xs: a, b = spot((x, Y0 + .34, Z + .012)), spot((x, Y0 + .34, Z + .012 + .98)); spots.append({'at': a, 'tall': round(a[1] - b[1], 4)})
(OUT / 'stall.json').write_text(json.dumps({'camera': place['camera'], 'spots': spots}, indent=1) + '\n', newline='\n')
for o in list(scene.objects):
    if o.type in ('MESH', 'LIGHT'): bpy.data.objects.remove(o)
layers.clear(); goods(); cam = scene.camera; n = len(GOODS); wide = CELL[0] * n; blend.W, blend.H = round(wide * PX), round(CELL[1] * PX); scene.render.resolution_x, scene.render.resolution_y = blend.W, blend.H
cam.data.type = 'ORTHO'; cam.data.ortho_scale = wide; cam.data.dof.use_dof = False; up = math.radians(-13); cam.rotation_euler = (math.pi / 2 + up, 0, 0); mid = Vector((wide / 2 - CELL[0] / 2, 0, CELL[1] / 2 - .055)); cam.location = mid - Vector((0, math.cos(up), math.sin(up))) * 6
for x in range(n): lamp('b', (x * CELL[0] - .8, -1.5, 1.3), 34 / 2.4, (1, .70, .40), .3)
sun('b', 1.0, (.55, .66, 1), (.8, -.5, .6), .2); np.save(str(OUT / 'goods.npy'), shoot().astype(np.float32)); say('goods')
