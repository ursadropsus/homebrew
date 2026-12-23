"""Builds the pictures of the model house in Blender: a dark house on a workbench, its front open on the parlour.

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P instruments\\terror\\make.py -- [options]
      --samples 160    render quality      --scale 1    0.5 = a quick look      --only main,roof,cap

Pictures of light, added up by view.js:   main.webp (the lamp far off), main-fire (only the hearth), main-open (the light that is let out
when the roof is off) · roof.webp: the roof alone, see-through elsewhere, so it can be lifted · cap.webp: the
slider's brass cap, cut out · card.webp for the opening screen. place.json says how bright each one is and where hearth, roof, sliders and rooms are in the picture.
"""
import sys
from pathlib import Path
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'scenes'))
import blend
from blend import *
blend.W, blend.H = round(2048 * SCALE), round(1152 * SCALE); place['size'] = [2048, 1152]
EVERY = 'main,roof,cap'
WARM, PALE, COLD = (1, .42, .13), (1, .86, .62), (.55, .72, 1)

material('bench', (.115, .066, .036), .55, vary=.45, scale=9, bump=.12)
material('wall far', (.05, .052, .055), .95, vary=.3, scale=3)
material('ply', (.52, .36, .2), .75, vary=.18, scale=30, bump=.05)
material('siding', (.17, .185, .175), .7, vary=.25, scale=22, bump=.1)
material('trim', (.36, .34, .29), .6, vary=.15, scale=30)
material('shingle', (.05, .046, .045), .85, vary=.5, scale=40, bump=.2); material('shingle2', (.075, .062, .055), .85, vary=.4, scale=40, bump=.2)
material('brick', (.2, .075, .05), .9, vary=.4, scale=60, bump=.3); material('soot', (.012, .01, .009), .95)
material('paper', (.17, .2, .15), .85, vary=.12, scale=50); material('stripe', (.23, .245, .18), .85)
material('plaster', (.4, .37, .32), .9, vary=.1, scale=20)
material('boards', (.17, .09, .045), .45, vary=.4, scale=25, bump=.05)
material('dark wood', (.055, .026, .014), .35, vary=.3, scale=30)
material('cloth', (.13, .035, .03), .95, vary=.3, scale=60); material('rug', (.16, .05, .04), .95, vary=.4, scale=70); material('rug2', (.3, .24, .15), .95)
material('brass', (.62, .42, .16), .28, metal=1); material('iron', (.05, .05, .055), .5, metal=.8); material('steel', (.5, .5, .5), .3, metal=1)
material('bone', (.74, .68, .54), .6); material('slot', (.008, .007, .006), .7); material('rail', (.07, .036, .02), .38, vary=.35, scale=14, bump=.04)
material('glue', (.7, .66, .5), .3); material('white', (.62, .6, .55), .8); material('log', (.07, .04, .025), .95, bump=.4, scale=60)
g = material('glass', (.02, .025, .03), .08); g.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .35
shining('ember', WARM, 14, 'fire', (.03, .01, .005))

main = lambda me, *a: put('main', me, *a); roof = lambda me, *a: put('roof', me, *a)
def slab(L, name, x0, x1, y0, y1, z0, z1, mat): return put(L, box(name, (x0, y0, z0), (x1, y1, z1), mat))
m = lambda *a: slab('main', 'part', *a)

# ---------- the bench and what lies on it ----------
for i in range(7): m(-2.2, 2.2, .7 + i * .24, .7 + i * .24 + .236, -.05, -R.uniform(0, .0015), 'bench')
m(-4, 4, 3.1, 3.2, -1, 3, 'wall far')
def rod(a, b, r, mat, L='main', r2=None): return put(L, tube('rod', a, b, r, r2 or r, mat, 16))
# glue, a brush in a jar, a steel rule, offcuts, a tiny unpainted door leaning on the house
put('main', lathe('pot', [(0, .001), (.03, .001), (.032, .05), (.024, .056), (.024, .07), (0, .07)], 'glue'), (.66, 1.62, 0)); put('main', lathe('lid', [(.026, .066), (.026, .085), (.012, .088), (.008, .12), (0, .12)], 'cloth'), (.66, 1.62, 0))
put('main', lathe('jar', [(0, .002), (.032, .002), (.034, .08), (.031, .08), (.029, .006), (0, .006)], 'glass'), (-.69, 1.68, 0))
for a, b in ((.02, .012), (-.018, .02), (.004, -.022)): rod((-.69 - a * .5, 1.68 - b * .5, .008), (-.69 + a * 1.9, 1.68 + b * 1.6, .2 + a), .0028, 'ply'); rod((-.69 + a * 1.9, 1.68 + b * 1.6, .2 + a), (-.69 + a * 2.15, 1.68 + b * 1.8, .225 + a), .0045, 'dark wood', r2=.001)
o = m(-.18, .18, -.012, .012, 0, .0014, 'steel'); o.location = (.74, 1.8, 0); o.rotation_euler = (0, 0, 1.15)
for x, y, t, s in ((-.6, 1.52, .5, .05), (-.74, 1.5, -.3, .08), (.6, 1.5, .9, .035), (-.62, 1.86, .2, .06)): o = m(-s, s, -.008, .008, 0, .007, 'ply'); o.location = (x, y, 0); o.rotation_euler = (0, 0, t)
for k in range(26): o = m(-.004, .004, -.0012, .0012, 0, .0008, 'ply'); o.location = (R.uniform(-.62, .62), R.uniform(1.47, 1.56), 0); o.rotation_euler = (0, R.uniform(-.3, .3), R.uniform(0, 3))
o = m(-.03, .03, -.002, .002, 0, .13, 'white'); o.location = (-.505, 1.6, 0); o.rotation_euler = (-.16, 0, -.5)

# ---------- the house: ground floor open, the floor above closed ----------
X, Y0, Y1, F1, F2, TOP = .45, 1.62, 2.04, .02, .27, .45       # half as wide, front and back, floors, where the roof sits
T = .009                                                      # plywood
m(-X - .03, X + .03, Y0 - .05, Y1 + .02, 0, F1, 'ply')         # base board
m(-X, X, Y0, Y1, F1, F1 + .002, 'boards')
for i in range(30): m(-X, X, Y0 + i * .014, Y0 + i * .014 + .0007, F1 + .002, F1 + .0024, 'soot')
for s in (-1, 1): m(*sorted((s * X, s * (X - T))), Y0, Y1, F1, TOP, 'ply'); m(*sorted((s * X, s * (X + .003))), Y0, Y1, F1, TOP, 'siding')
m(-X, X, Y1 - T, Y1, F1, TOP, 'ply')
m(-X, X, Y0, Y1, F2 - T, F2, 'ply'); m(-X + T, X - T, Y0 + .001, Y1 - T, F2 - T - .002, F2 - T, 'plaster')
W0 = -.12                                                     # the wall between hall and parlour
m(W0 - T, W0, Y0, Y0 + .1, F1, F2 - T, 'ply'); m(W0 - T, W0, Y0 + .22, Y1, F1, F2 - T, 'ply'); m(W0 - T, W0, Y0 + .1, Y0 + .22, F1 + .185, F2 - T, 'ply')
# upper front: clapboards, three windows, one of them not quite like the others
WIN = [(-.29, .085), (-.005, .085), (.28, .072)]
def front(z0, z1):
    xs = [-X] + [v for c, w in WIN for v in (c - w / 2, c + w / 2)] + [X]; a, b = F2 + .035, F2 + .145
    m(-X, X, Y0, Y0 + T, z0, a, 'siding'); m(-X, X, Y0, Y0 + T, b, z1, 'siding')
    for i in range(0, len(xs), 2): m(xs[i], xs[i + 1], Y0, Y0 + T, a, b, 'siding')
    n = 13
    for k in range(n):
        z = z0 + (z1 - z0) * k / n; h = (z1 - z0) / n
        for i in ([0, 2, 4, 6] if a - h * .5 < z < b - h * .5 else [None]):
            x0, x1 = (-X - .003, X + .003) if i is None else (xs[i], xs[i + 1])
            o = m(x0, x1, -.0032, 0, 0, h * .96, 'siding'); o.location = (0, Y0, z); o.rotation_euler = (.12, 0, 0)
    for c, w in WIN:
        for x0, x1, q0, q1 in ((c - w / 2 - .009, c + w / 2 + .009, b, b + .011), (c - w / 2 - .011, c + w / 2 + .011, a - .009, a), (c - w / 2 - .008, c - w / 2, a, b), (c + w / 2, c + w / 2 + .008, a, b), (c - .0018, c + .0018, a, b), (c - w / 2, c + w / 2, (a + b) / 2 - .0018, (a + b) / 2 + .0018)): m(x0, x1, Y0 - .008, Y0 + .004, q0, q1, 'trim')
        m(c - w / 2, c + w / 2, Y0 + .003, Y0 + .0035, a, b, 'glass')
front(F2, TOP)
for z in (F2 - T - .003, TOP - .008): m(-X - .006, X + .006, Y0 - .01, Y0 + .004, z, z + .013, 'trim')
for x in (-X, X): m(x - .008, x + .008, Y0 - .009, Y0 + .006, F1, TOP, 'trim')
# rooms upstairs, seen from above when the roof is off
for x in (-.15, .15): m(x - T / 2, x + T / 2, Y0 + T, Y1 - T, F2, TOP - .01, 'ply')
for i in range(9): x = -X + .05 + i * .1; m(x, x + .008, Y0, Y1, TOP - .012, TOP, 'ply')
# a curtain upstairs on the right, drawn a hand's width
m(.255, .276, Y0 + .02, Y0 + .023, F2 + .03, F2 + .15, 'white')

# ---------- the parlour ----------
P0, P1, Z1 = W0, X - T, F2 - T - .002
m(P0, P1, Y1 - T - .002, Y1 - T, F1, Z1, 'paper')
for i in range(29): x = P0 + .008 + i * .0195; m(x, x + .0045, Y1 - T - .0025, Y1 - T - .002, F1 + .05, Z1, 'stripe')
m(P0, P0 + .002, Y0 + .22, Y1 - T, F1, Z1, 'paper'); m(P1 - .002, P1, Y0 + .02, Y1 - T, F1, Z1, 'paper')
m(P0, P1, Y1 - T - .006, Y1 - T, F1, F1 + .045, 'dark wood'); m(P0, P1, Y1 - T - .008, Y1 - T, F1 + .045, F1 + .05, 'dark wood'); m(P0, P1, Y1 - T - .008, Y1 - T, Z1 - .012, Z1, 'trim')
HX, HY = .165, Y1 - T - .055                                   # the hearth
w, h = .052, .078
m(HX - .1, HX - w, HY, Y1 - T, F1, F1 + .125, 'brick'); m(HX + w, HX + .1, HY, Y1 - T, F1, F1 + .125, 'brick'); m(HX - w, HX + w, HY, Y1 - T, F1 + h, F1 + .125, 'brick')
m(HX - .075, HX + .075, HY + .012, Y1 - T, F1 + .135, Z1, 'plaster')
m(HX - .115, HX + .115, HY - .016, Y1 - T, F1 + .125, F1 + .136, 'dark wood'); m(HX - .1, HX + .1, HY - .05, HY, F1 + .002, F1 + .007, 'brick')
m(HX - w, HX + w, Y1 - T - .003, Y1 - T - .001, F1, F1 + h, 'soot')
for s in (-1, 1): rod((HX + s * .03, HY - .004, F1 + .007), (HX + s * .03, HY - .004, F1 + .03), .0022, 'iron'); put('main', lathe('knob', [(0, 0), (.004, .003), (0, .008)], 'brass'), (HX + s * .03, HY - .004, F1 + .03)); rod((HX + s * .025, HY + .0, F1 + .012), (HX + s * .025, HY + .04, F1 + .012), .0016, 'iron')
for a, b in (((-.034, .012, .02), (.032, .02, .018)), ((-.03, .03, .019), (.036, .026, .021)), ((-.024, .014, .032), (.026, .032, .028))): rod((HX + a[0], HY + a[1], F1 + a[2]), (HX + b[0], HY + b[1], F1 + b[2]), .0068, 'log')
for k in range(34): o = put('main', box('bit', (-.003, -.003, 0), (.003, .003, .003), 'ember'), (HX + R.uniform(-.034, .034), HY + R.uniform(.008, .04), F1 + .003 + R.uniform(0, .004)), (R.uniform(0, 1), R.uniform(0, 1), R.uniform(0, 3)))
lamp('fire', (HX, HY + .012, F1 + .04), .55, WARM, .02); lamp('fire', (HX, HY - .012, F1 + .045), .22, WARM, .02)
# on the mantel: a clock without hands, two candlesticks (no candles yet)
put('main', lathe('clock', [(0, -.006), (.016, -.006), (.018, 0), (.016, .004), (0, .004)], 'dark wood'), (HX, HY + .0, F1 + .156), (math.pi / 2, 0, 0)); put('main', lathe('face', [(0, .0045), (.0135, .0045)], 'bone'), (HX, HY, F1 + .156), (math.pi / 2, 0, 0))
for s in (-1, 1): put('main', lathe('stick', [(.008, 0), (.007, .002), (.002, .005), (.0015, .024), (.004, .028), (.004, .032), (0, .032)], 'brass'), (HX + s * .07, HY - .002, F1 + .136))
# three portraits that show nobody, one hangs a little off
for x, z, a, b, t in ((-.045, .155, .03, .04, 0), (.015, .15, .02, .027, .05), (.335, .16, .036, .028, 0)): o = m(-a, a, -.003, 0, -b, b, 'dark wood'); o.location = (x, Y1 - T - .003, F1 + z); o.rotation_euler = (0, t, 0); o = m(-a * .8, a * .8, -.0038, -.002, -b * .84, b * .84, 'soot'); o.location = (x, Y1 - T - .003, F1 + z); o.rotation_euler = (0, t, 0)
m(-.04, .36, Y0 + .1, Y1 - .12, F1 + .002, F1 + .004, 'rug'); m(-.03, .35, Y0 + .11, Y1 - .13, F1 + .004, F1 + .0043, 'rug2'); m(-.02, .34, Y0 + .12, Y1 - .14, F1 + .0043, F1 + .0046, 'rug')
# a round table waiting in the middle; chairs: two at the table, one facing the corner
put('main', lathe('table', [(.03, 0), (.028, .004), (.006, .01), (.005, .06), (.012, .068), (.062, .07), (.062, .075), (0, .075)], 'dark wood', 48), (.005, Y0 + .165, F1 + .004))
def chair(x, y, turn):
    for a, b in ((-.016, -.016), (.016, -.016)): o = m(a - .002, a + .002, b - .002, b + .002, 0, .042, 'dark wood'); o.location = (x, y, F1 + .004); o.rotation_euler = (0, 0, turn)
    for a in (-.016, .016): o = m(a - .002, a + .002, .014, .018, 0, .1, 'dark wood'); o.location = (x, y, F1 + .004); o.rotation_euler = (0, 0, turn)
    for q in ((-.019, .019, -.019, .019, .042, .047, 'cloth'), (-.016, .016, .0145, .0175, .09, .1, 'dark wood'), (-.016, .016, .0145, .0175, .066, .073, 'dark wood')): o = m(*q); o.location = (x, y, F1 + .004); o.rotation_euler = (0, 0, turn)
chair(-.075, Y0 + .16, math.pi / 2 + .15); chair(.09, Y0 + .175, -math.pi / 2 - .2); chair(P1 - .045, Y1 - .055, math.pi + .62 - 1.4)
# an armchair by the fire, its back half to us
ax, ay = .315, Y0 + .27
for q in ((-.035, .035, -.03, .03, .012, .04, 'cloth'), (-.037, .037, -.038, -.026, .012, .105, 'cloth'), (-.042, -.03, -.034, .03, .012, .062, 'cloth'), (.03, .042, -.034, .03, .012, .062, 'cloth')): o = m(*q); o.location = (ax, ay, F1 + .004); o.rotation_euler = (0, 0, .75)
# a window on the parlour's right wall lets a little of the lamp in; hall with stairs going up into the dark
for k in range(11): m(-X + T, -X + .115, Y0 + .1 + k * .024, Y0 + .1 + k * .024 + .027, F1 + k * .0215, F1 + (k + 1) * .0215, 'dark wood')
m(-X + T, W0 - T, Y1 - T - .002, Y1 - T, F1, Z1, 'plaster')
for k in range(6): rod((-X + .117, Y0 + .112 + k * .048, F1 + .02 + k * .043), (-X + .117, Y0 + .112 + k * .048, F1 + .075 + k * .043), .0014, 'dark wood')
rod((-X + .117, Y0 + .1, F1 + .073), (-X + .117, Y0 + .355, F1 + .298 - .045), .003, 'dark wood')

# ---------- the roof, on its own so it can be lifted ----------
EX, RZ = X + .035, .165; FY, BY, MY = Y0 - .035, Y1 + .035, (Y0 + Y1) / 2
def slope(sign):
    d = MY - FY; n = 15; ang = math.atan2(RZ, d); long = math.hypot(d, RZ)
    turn = (ang if sign < 0 else -ang, 0, 0); y0 = FY if sign < 0 else BY
    o = slab('roof', 'deck', -EX, EX, 0 if sign < 0 else -long, long if sign < 0 else 0, -.006, 0, 'ply'); o.location = (0, y0, TOP); o.rotation_euler = turn
    if sign > 0: return
    for k in range(n):
        x = -EX - R.uniform(0, .02)
        while x < EX:
            wd = R.uniform(.018, .03); a, b = max(x, -EX), min(x + wd - .0012, EX)
            if b > a: o = slab('roof', 'shingle', a, b, 0, long / n * 1.25, 0, .0022, 'shingle' if R.random() < .7 else 'shingle2'); c, s = math.cos(ang), math.sin(ang); u = k * long / n - .004 + R.uniform(-.0012, .0012); o.location = (0, FY + u * c - s * .002, TOP + u * s + c * .0025); o.rotation_euler = (ang - .035, 0, R.uniform(-.004, .004))
            x += wd
slope(-1); slope(1)
for s in (-1, 1): put('roof', mesh('gable', [(s * (X - .002), Y0, TOP), (s * (X - .002), Y1, TOP), (s * (X - .002), MY, TOP + RZ - .012), (s * (X - .012), Y0, TOP), (s * (X - .012), Y1, TOP), (s * (X - .012), MY, TOP + RZ - .012)], [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], 'siding'))
slab('roof', 'ridge', -EX, EX, MY - .008, MY + .008, TOP + RZ - .004, TOP + RZ + .004, 'shingle'); slab('roof', 'eave', -EX, EX, FY - .004, FY + .002, TOP - .012, TOP + .002, 'trim')
slab('roof', 'chimney', HX - .038, HX + .038, MY + .02, MY + .08, TOP + .06, TOP + RZ + .075, 'brick'); slab('roof', 'cope', HX - .044, HX + .044, MY + .014, MY + .086, TOP + RZ + .075, TOP + RZ + .084, 'brick'); slab('roof', 'flue', HX - .02, HX + .02, MY + .035, MY + .065, TOP + RZ + .08, TOP + RZ + .1, 'soot')
# a small round window under the roof's edge can't be seen from here; its light can: it goes with the rest

# ---------- the rail in front: two sliders cut into dark wood ----------
RY, RH, TILT = 1.4, .098, math.radians(-32)
def on(u, v, w=0): return (u, RY + v * math.sin(-TILT) - w * math.cos(TILT), .004 + v * math.cos(TILT) + w * math.sin(-TILT) * 1)
def strip(L, u0, u1, v0, v1, w0, w1, mat): o = put(L, box('strip', (u0, -w1, v0), (u1, -w0, v1), mat)); o.location = (0, RY, .004); o.rotation_euler = (TILT, 0, 0); return o
strip('main', -.62, .62, 0, RH, -.03, 0, 'rail'); strip('main', -.624, .624, -.002, .003, -.03, .003, 'brass'); strip('main', -.624, .624, RH - .003, RH + .002, -.03, .003, 'brass')
SL = {'road': (-.52, -.13), 'dread': (.03, .52)}; SV = .042
for a, b in SL.values(): strip('main', a - .012, b + .012, SV - .0045, SV + .0045, 0, .0004, 'slot'); strip('main', a - .015, b + .015, SV - .0062, SV - .0045, 0, .0012, 'brass'); strip('main', a - .015, b + .015, SV + .0045, SV + .0062, 0, .0012, 'brass'); [strip('main', a + (b - a) * k / 10 - .0004, a + (b - a) * k / 10 + .0004, SV + .0085, SV + (.0145 if k % 5 == 0 else .0115), 0, .0003, 'bone') for k in range(11)]
FONT = bpy.data.fonts.load(str(HERE.parent / 'studio/fonts/Bainsley_Bold.otf')); ITAL = bpy.data.fonts.load(str(HERE.parent / 'studio/fonts/Bainsley_Italic.otf'))
def words(text, u, v, size, align='CENTER', font=None, space=1.15):
    c = bpy.data.curves.new('words', 'FONT'); c.body = text; c.font = font or FONT; c.size = size; c.align_x = align; c.space_character = space; c.extrude = .0003; o = bpy.data.objects.new('words', c); scene.collection.objects.link(o)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); me.materials.clear(); me.materials.append(M['bone']); p = put('main', me, on(u, v, .0004)); p.rotation_euler = (math.pi / 2 + TILT, 0, 0)
for k, (a, b) in SL.items(): words(k.upper(), (a + b) / 2, .067, .021, space=1.4)
for t, u, al in (('reed', SL['road'][0] - .012, 'LEFT'), ('strings', SL['road'][1] + .012, 'RIGHT'), ('pure', SL['dread'][0] - .012, 'LEFT'), ('sour', SL['dread'][1] + .012, 'RIGHT')): words(t, u, .016, .0165, al, ITAL)
for x in (-.603, .603):
    for v in (.012, .086): o = put('main', lathe('screw', [(0, .0016), (.003, .0014), (.0042, 0)], 'brass'), on(x, v)); o.rotation_euler = (math.pi / 2 + TILT, 0, 0)
# the cap: turned brass with a finger groove and a bone line
CX = (SL['dread'][0] + SL['dread'][1]) / 2
c = put('cap', lathe('cap', [(0, .016), (.0085, .016), (.0125, .0185), (.0145, .018), (.0155, .0155), (.0155, .008), (.0125, .005), (.0095, .002), (.0095, 0)], 'brass', 64), on(CX, SV, .001)); c.rotation_euler = (math.pi / 2 + TILT, 0, 0)
strip('cap', CX - .0008, CX + .0008, SV - .0085, SV + .0085, .0165, .0175, 'soot')

# ---------- light ----------
def area(group, at, to, power, color, size):
    d = bpy.data.lights.new('area', 'AREA'); d.energy = power; d.color = color; d.size = size; o = bpy.data.objects.new('area', d); o.location = at; o.rotation_euler = (Vector(at) - Vector(to)).to_track_quat('Z', 'Y').to_euler(); scene.collection.objects.link(o); lit[group].append(o)
area('dim', (-1.5, .7, 1.7), (0, 1.7, .2), 9, (.72, .83, 1), .35); area('dim', (1.9, 2.5, 1.3), (0, 1.8, .4), 4, (.6, .74, 1), .5); area('dim', (0, .3, .9), (0, 1.4, 0), .7, (1, .86, .7), .5); air('dim', COLD, .006)
for x, p in ((-.3, 3), (0, 3.6), (.3, 3)): lamp('open', (x, MY, F2 + .1), p, PALE, .05)
lamp('open', (-.28, MY, F1 + .13), 1.4, PALE, .05); lamp('open', (.13, MY - .03, F1 + .2), 2.2, PALE, .05); lamp('open', (0, MY, TOP + .2), 26, PALE, .16); lamp('open', (0, 1.0, 1.5), 9, PALE, .3); air('open', PALE, .02)

camera(.6, -7.4, 35.5, 1.72, 9)
# where things are, for the page
def rect(*pts): q = [spot(p) for p in pts]; return [min(a[0] for a in q), min(a[1] for a in q), max(a[0] for a in q), max(a[1] for a in q)]
place.update(hearth=rect((HX - w, HY, F1), (HX + w, HY, F1 + h)), roof=rect((-EX, FY, TOP), (EX, FY, TOP), (HX, MY, TOP + RZ + .1)), eave=[spot((-EX, FY, TOP)), spot((EX, FY, TOP))], parlour=rect((P0, Y0, F1), (P1, Y0, F2)),
             sliders={k: [spot(on(a, SV, .008)), spot(on(b, SV, .008))] for k, (a, b) in SL.items()}, rail=rect(on(-.62, 0), on(.62, RH)), glow=spot((0, MY, TOP + .05)))
roofs = layers['roof']
def lift(z):
    for o in roofs: o.location.z += z
    bpy.context.view_layer.update()
kept = {}
def keep(name, light, alpha=None, clip=99.8): kept[name] = (light.copy(), None if alpha is None else alpha.copy()); save(name, light, alpha, clip, 95)
blend.save = keep
def cap(there):
    for o in layers['cap']: o.hide_render = not there
if only('main', EVERY): cap(False); render('main', {'': ['dim'], 'fire': ['fire']}, 99.9); lift(.6); render('main', {'open': ['open']}, 97); lift(-.6); cap(True)
if only('roof', EVERY): render('roof', {'': ['dim']}, 99.9)
if only('cap', EVERY):
    for k, group in layers.items():
        for o in group: o.visible_camera = k == 'cap'
    for group, what in lit.items():
        for q in what:
            if isinstance(q, tuple): q[0].default_value = q[1] if group == 'dim' else 0
            else: q.hide_render = group != 'dim'
    a = shoot(); al = a[..., 3]; ys, xs = np.where(al > .01); y0, y1, x0, x1 = ys.min() - 2, ys.max() + 3, xs.min() - 2, xs.max() + 3
    c = spot(on(CX, SV, .008)); place['cap'] = {'at': [round(x0 / blend.W - c[0], 5), round(y0 / blend.H - c[1], 5)], 'size': [round((x1 - x0) / blend.W, 5), round((y1 - y0) / blend.H, 5)]}; save('cap', a[y0:y1, x0:x1, :3], al[y0:y1, x0:x1])
if 'main' in kept and 'roof' in kept:                         # the card for the opening screen: the house by its own fire, fading out into nothing
    c = kept['main'][0] * 1.0 + kept['main-fire'][0] * 3.2; ra = kept['roof'][1][..., None]; c = c * (1 - ra) + kept['roof'][0] * 1.0
    x0, x1, y0, y1 = (round(v) for v in (.13 * blend.W, .87 * blend.W, .2 * blend.H, .885 * blend.H)); c = c[y0:y1, x0:x1] * 9; c = np.clip(c * (1 + c * .12) / (1 + c), 0, 1) ** (1 / 2.1)
    h_, w_ = c.shape[:2]; yy, xx = np.mgrid[0:h_, 0:w_]; al = smooth(0, .16, np.minimum(xx, w_ - xx) / w_) * smooth(0, .22, yy / h_) * smooth(0, .1, (h_ - yy) / h_)
    img = bpy.data.images.new('card', w_, h_, alpha=True); img.colorspace_settings.name = 'Non-Color'; img.alpha_mode = 'STRAIGHT'; img.pixels.foreach_set(np.dstack([c, al]).astype(np.float32)[::-1].ravel()); img.scale(900, round(900 * h_ / w_)); img.filepath_raw = str(HERE / 'card.webp'); img.file_format = 'WEBP'; img.save(quality=86)
finish()
