"""Builds the pictures of the CABIN scene in Blender: inside the cabin that stands in the SNOWY CLEARING, at night. A fire in a stone hearth, a cat asleep before it,
and through the window the clearing with its lit tree. Comes with a present (CLAUDE.md, PRESENTS).

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P scenes\\cabin\\make.py -- [options]
      --samples 128    render quality      --scale 1    0.5 = a quick look      --only out,room,cat,near      --only key = the picture of its key (key.webp)

room: lit from outside, by the snow · room-f: by the fire · room-l: by the small lamps and candles. The same for the cat, which breathes, and for the chair near by.
The window and the fire's place are left for look.js: it lays `out` behind the panes, lets it snow there, and draws the fire.
"""
import sys
from pathlib import Path
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from blend import *
import bmesh
from mathutils.bvhtree import BVHTree

EVERY = 'out,room,cat,near'; V = lambda x, y, z=0: Vector((x, y, z)); UP = V(0, 0, 1)
BACK, SIDE, TOP = 5.7, 3.85, 2.75; WX, WZ, WW, WH = .22, 1.58, 1.50, 1.30; FX, FY = 2.35, 5.08      # the back wall; the window's middle and size; the hearth
material('log', (.30, .155, .072), .62, vary=.42, scale=3.2, bump=.35); material('moss', (.10, .085, .06), .95, vary=.4, scale=20); material('plank', (.26, .135, .065), .42, vary=.35, scale=1.6, bump=.10); material('beam', (.15, .078, .038), .7, vary=.35, scale=3, bump=.3); material('gap', (.02, .012, .008), .95)
material('stone', (.25, .225, .20), .85, vary=.38, scale=3.5, bump=.45); material('mortar', (.13, .115, .10), .95, vary=.2, scale=9); material('soot', (.022, .019, .018), .95, vary=.4, scale=5, bump=.4); material('bark', (.10, .062, .040), .95, vary=.45, scale=14, bump=.7); material('cut', (.55, .38, .21), .8, vary=.2, scale=20); material('iron', (.03, .03, .032), .5, metal=.7)
material('white', (.62, .58, .50), .5, vary=.1, scale=8); material('snow', (.85, .88, .95), .8, vary=.05, scale=6, bump=.3); material('red', (.42, .035, .035), .9, vary=.12, scale=30, bump=.2); material('green', (.035, .17, .075), .9, vary=.15, scale=30, bump=.2); material('blue', (.045, .10, .30), .9, vary=.15, scale=30, bump=.2); material('wool', (.78, .71, .58), .95, vary=.14, scale=40, bump=.5)
material('needles', (.022, .085, .040), .8, vary=.5, scale=9); material('ember', (.06, .02, .01), .9); material('wax', (.75, .66, .48), .5); material('brass', (.80, .52, .20), .28, metal=1); material('china', (.72, .70, .64), .25); material('cocoa', (.09, .035, .015), .2); material('chair', (.10, .15, .125), .85, vary=.2, scale=25, bump=.3)
material('fur', (.50, .235, .085), .9, vary=.30, scale=7); material('furpale', (.80, .62, .42), .9); material('furdark', (.27, .105, .035), .9); material('pink', (.60, .26, .22), .6); material('line', (.03, .012, .008), .7)
for i, c in enumerate([(.33, .05, .04), (.08, .14, .22), (.42, .27, .09), (.12, .20, .11), (.30, .17, .10), (.45, .40, .32)]): material(f'book{i}', c, .7, vary=.2, scale=20)
shining('bulb', (1, .60, .24), 26, 'l', (.5, .3, .15)); shining('flame', (1, .55, .18), 40, 'l', (.5, .3, .1)); shining('coal', (1, .22, .035), 9, 'f', (.03, .012, .008)); shining('star', (1, .72, .34), 5, 'o'); shining('lamps', (1, .55, .22), 7, 'o'); shining('pane', (1, .5, .18), 5, 'o')
room = lambda me, *a: put('room', me, *a)
def slab(name, a, b, mat, r=.02, seg=3):               # a box with soft edges
    a, b = Vector(a), Vector(b); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); s = b - a; m = (a + b) / 2
    for q in bm.verts: q.co = V(q.co.x * s.x, q.co.y * s.y, q.co.z * s.z) + m
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, min(s) * .45), segments=seg, affect='EDGES', profile=.6); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(M[mat]); me.shade_smooth()
    try: me.set_sharp_from_angle(angle=.6)
    except Exception: pass
    return me
def ball(at, r, mat, layer='room'): put(layer, lathe('ball', [(0, -1), *[(math.cos(a), math.sin(a)) for a in [math.radians(q) for q in range(-75, 76, 15)]], (0, 1)], mat, 20), at, (0, 0, 0), r)

if 'key' in opt('only', '').split(','):                    # what was in the box: an old key with a wooden tag on a red ribbon
    material('oldbrass', (.40, .24, .085), .30, vary=.35, scale=9, bump=.06, metal=1); material('ribbonred', (.52, .02, .03), .35); material('tagwood', (.62, .42, .23), .6, vary=.22, scale=5, bump=.05); material('burnt', (.07, .032, .014), .9); key = lambda me, *a: put('key', me, *a)
    def ring(c, r, t, mat='oldbrass', n=96, m=20):
        v = [((c[0] + math.cos(math.tau * i / n) * (r + t * math.cos(math.tau * j / m))), t * math.sin(math.tau * j / m), c[1] + math.sin(math.tau * i / n) * (r + t * math.cos(math.tau * j / m))) for i in range(n) for j in range(m)]
        key(mesh('ring', v, [(i * m + j, i * m + (j + 1) % m, (i + 1) % n * m + (j + 1) % m, (i + 1) % n * m + j) for i in range(n) for j in range(m)], mat, True))
    for a in (90, 210, 330): ring((-.62 + .125 * math.cos(math.radians(a + 90)), .125 * math.sin(math.radians(a + 90))), .118, .030)
    ring((-.62, 0), .040, .026)
    prof = [(0, 0), (.036, 0), (.060, .012), (.060, .030), (.036, .046), (.050, .062), (.050, .078), (.033, .092), (.033, .84), (.046, .85), (.046, .872), (.033, .884), (.033, 1.02), (.022, 1.045), (0, 1.05)]; key(lathe('shaft', prof, 'oldbrass', 40), (-.475, 0, 0), (0, math.pi / 2, 0))
    for a, b in (((.40, -.020, -.20), (.47, .020, -.02)), ((.47, -.020, -.13), (.51, .020, -.02)), ((.51, -.020, -.20), (.58, .020, -.02)), ((.40, -.020, -.20), (.44, .020, -.155)), ((.535, -.020, -.235), (.58, .020, -.19))): key(slab('bit', a, b, 'oldbrass', .008))
    path = [V(-.708 - .034 * math.sin(u * 2.2) + .010 * math.sin(u * 9), .055 - .105 * min(1, u * 4) - .010 * math.sin(u * 6), .045 - .395 * u + .03 * math.sin(min(1, u * 4) * math.pi)) for u in [i / 60 for i in range(61)]]
    v, f = [], []
    for i, q in enumerate(path): w = V(.034, .016 * math.sin(i * .13), .006 * math.sin(i * .16)); v += [q - w, q + w]
    for i in range(len(path) - 1): f.append((i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2))
    key(mesh('ribbon', v, f, 'ribbonred', True)); T = V(-.74, -.03, -.46); key(slab('tag', (-.23, -.022, -.13), (.23, .022, .13), 'tagwood', .03, 5), T, (0, .10, 0)); ring_ = lathe('eye', [(.020, -.004), (.034, -.004), (.034, .004), (.020, .004), (.020, -.004)], 'oldbrass', 30); key(ring_, T + V(.012, -.024, .098), (math.pi / 2, 0, 0))
    font = bpy.data.fonts.load(str(HERE.parents[1] / 'instruments' / 'studio' / 'fonts' / 'Bainsley_Bold.otf')); cu = bpy.data.curves.new('word', 'FONT'); cu.body = 'CABIN'; cu.font = font; cu.size = .15; cu.extrude = .002; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; word = bpy.data.objects.new('word', cu); scene.collection.objects.link(word); cu.materials.append(M['burnt']); word.rotation_euler = (math.pi / 2, .10, 0); word.location = T + V(-.004, -.0245, -.020); layers['key'].append(word)
    for at, power, color, size in (((-1.8, -2.4, 2.4), 95, (1, .80, .56), 1.0), ((2.4, -1.4, .6), 34, (.62, .76, 1), 1.4), ((.3, 1.2, 2.2), 60, (1, .78, .5), 1.2), ((0, -3, -1.6), 12, (1, .9, .8), 2)):
        d = bpy.data.lights.new('area', 'AREA'); d.energy = power; d.color = color; d.size = size; o = bpy.data.objects.new('area', d); o.location = at; o.rotation_euler = (V(0, 0, -.1) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); scene.collection.objects.link(o)
    air('key', (.6, .62, .7), .5); W = 1400; H = 860; import blend; blend.W, blend.H = W, H; scene.render.resolution_x, scene.render.resolution_y = W, H; keep = dict(place); camera(1.0, 0, 60, 3, 32); cam = scene.camera; cam.data.dof.use_dof = False; cam.location = (-.55, -3.4, .62); cam.rotation_euler = (V(-.16, 0, -.16) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.shift_x = cam.data.shift_y = 0; place.clear(); place.update(keep)
    scene.render.film_transparent = True; q = scene.render.image_settings; q.file_format = 'WEBP'; q.quality = 90; q.color_mode = 'RGBA'; scene.view_settings.view_transform = 'Standard'; scene.render.filepath = str(HERE / 'key.webp'); bpy.ops.render.render(write_still=True); say('key'); sys.exit()

# ---------- the walls: round logs with moss between them, a hole where the window is ----------
D = .235
for k in range(13):
    z = D * (k + .5); r = D * .53
    parts = [(-SIDE - .3, SIDE + .3)] if z + r < WZ - WH / 2 + .02 or z - r > WZ + WH / 2 - .02 else [(-SIDE - .3, WX - WW / 2 - .02), (WX + WW / 2 + .02, SIDE + .3)]
    for a, b in parts: room(tube('log', (a, BACK + r, z), (b, BACK + r, z), r * R.uniform(.97, 1.03), r * R.uniform(.97, 1.03), 'log', 22, .02))
    for s in (-1, 1): room(tube('log', (s * (SIDE + r), -1, z + D / 2), (s * (SIDE + r), BACK + .3, z + D / 2), r, r, 'log', 20, .02))
for a, b, c, d in ((-SIDE - .4, WX - WW / 2, 0, 3.2), (WX + WW / 2, SIDE + .4, 0, 3.2), (WX - WW / 2, WX + WW / 2, 0, WZ - WH / 2), (WX - WW / 2, WX + WW / 2, WZ + WH / 2, 3.2)): room(box('chink', (a, BACK + .10, c), (b, BACK + .22, d), 'moss'))
for s in (-1, 1): room(box('chink', (s * (SIDE + .10), -1, 0), (s * (SIDE + .2), BACK, 3.2), 'moss') if s > 0 else box('chink', (-SIDE - .2, -1, 0), (-SIDE - .10, BACK, 3.2), 'moss'))
x = -SIDE - .2
while x < SIDE + .2: w = R.uniform(.15, .21); room(slab('plank', (x + .004, -.5, -.05), (x + w - .004, BACK + .2, R.uniform(-.003, .003)), 'plank', .006, 2)); x += w
room(box('under', (-SIDE - .3, -.5, -.09), (SIDE + .3, BACK + .2, -.045), 'gap')); room(box('roof', (-SIDE - .3, -1, TOP + .16), (SIDE + .3, BACK + .3, TOP + .2), 'beam'))
for y in (1.2, 2.7, 4.2, 5.55): room(slab('beam', (-SIDE - .2, y - .10, TOP - .06), (SIDE + .2, y + .10, TOP + .17), 'beam', .025))
for i in range(24): room(slab('ceiling', (-SIDE + i * .33, -1, TOP + .12), (-SIDE + i * .33 + .322, BACK + .2, TOP + .165), 'plank', .006, 2))

# ---------- the window, its curtains, snow on its bars ----------
x0, x1, z0, z1 = WX - WW / 2, WX + WW / 2, WZ - WH / 2, WZ + WH / 2; F = .075
for a, b in (((x0 - .10, BACK - .05, z0 - .10), (x0 + .02, BACK + .2, z1 + .10)), ((x1 - .02, BACK - .05, z0 - .10), (x1 + .10, BACK + .2, z1 + .10)), ((x0 - .16, BACK - .06, z1 - .02), (x1 + .16, BACK + .2, z1 + .11)), ((x0 - .20, BACK - .20, z0 - .09), (x1 + .20, BACK + .2, z0 + .01))): room(slab('frame', a, b, 'beam', .015))
for k in (1, 2): x = x0 + WW * k / 3; room(slab('bar', (x - .018, BACK + .05, z0), (x + .018, BACK + .10, z1), 'white', .006))
room(slab('bar', (x0, BACK + .05, WZ + .10 - .018), (x1, BACK + .10, WZ + .10 + .018), 'white', .006))
for a, b in ((x0, x0 + .035), (x1 - .035, x1)): room(slab('bar', (a, BACK + .05, z0), (b, BACK + .1, z1), 'white', .006))
def drift(xa, xb, z, h, y=BACK + .12):                 # snow that has blown into the corners of a pane
    n = 18; v = []
    for i in range(n + 1): u = i / n; v += [(xa + (xb - xa) * u, y, z - .01), (xa + (xb - xa) * u, y, z + h * (.25 + .75 * abs(2 * u - 1) ** 2.2) * (1 + .15 * math.sin(i * 2.1)))]
    return mesh('drift', v, [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(n)], 'snow', True)
for k in range(3):
    a, b = x0 + WW * k / 3 + .02, x0 + WW * (k + 1) / 3 - .02
    for z, h in ((z0, .13), (WZ + .118, .07)): room(drift(a, b, z, h * R.uniform(.7, 1.1)))
def curtain(xa, xb, z_top, z_low, pinch):
    v, f, n, m = [], [], 60, 24
    for j in range(m + 1):
        w = j / m; z = z_top + (z_low - z_top) * w; tie = math.exp(-((w - .62) / .16) ** 2) * pinch; outer = xa
        for i in range(n + 1): u = i / n; x = xa + (xb - xa) * u * (1 - tie); v.append((x, BACK - .13 + .032 * math.sin(u * 34 + math.sin(w * 3) * .6) * (1 - tie * .5), z))
    return mesh('curtain', v, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(m) for i in range(n)], 'red', True)
room(curtain(x0 - .34, x0 + .14, z1 + .16, z0 - .24, .55)); room(curtain(x1 + .34, x1 - .14, z1 + .16, z0 - .24, .55)); room(tube('rod', (x0 - .42, BACK - .13, z1 + .18), (x1 + .42, BACK - .13, z1 + .18), .014, .014, 'brass', 12))
for x in (x0 - .42, x1 + .42): ball((x, BACK - .13, z1 + .18), .032, 'brass')
def candle(at, h, r=.022):
    at = Vector(at); room(lathe('wax', [(0, 0), (r * 1.1, 0), (r, h * .5), (r * .95, h), (r * .6, h - .006), (0, h - .008)], 'wax', 18), at); room(lathe('dish', [(0, .002), (r * 2.4, .004), (r * 2.7, .016), (r * 2.6, .017), (r * 2.2, .008), (0, .007)], 'brass', 26), at)
    room(lathe('flame', [(0, 0), (.0075, .010), (.0085, .018), (.005, .034), (0, .050)], 'flame', 12), at + V(0, 0, h + .006)); lamp('l', at + V(0, -.02, h + .05), 1.6, (1, .52, .18), .02); return spot(at + V(0, 0, h + .025))
CANDLES = [(x0 + .10, BACK - .10, z0 + .01, .12), (x1 - .16, BACK - .11, z0 + .01, .17), (FX - .66, FY - .06, 1.44, .15), (FX - .54, FY - .09, 1.44, .10), (FX + .68, FY - .07, 1.44, .13)]

# ---------- the hearth ----------
OW, OH = .52, .70                                       # half its width, its height
room(box('core', (FX - .84, FY + .06, 0), (FX - OW, BACK + .1, 1.3), 'mortar')); room(box('core', (FX + OW, FY + .06, 0), (FX + .84, BACK + .1, 1.3), 'mortar')); room(box('core', (FX - .84, FY + .06, OH + .06), (FX + .84, BACK + .1, 1.32), 'mortar')); room(box('stack', (FX - .60, FY + .20, 1.3), (FX + .60, BACK + .1, 3.0), 'mortar'))
room(box('firewall', (FX - OW - .02, BACK - .06, 0), (FX + OW + .02, BACK - .03, OH + .2), 'soot')); room(box('firefloor', (FX - OW, FY, .0), (FX + OW, BACK + .05, .075), 'soot'))
for s in (-1, 1): room(mesh('cheek', [(FX + s * OW, FY + .06, 0), (FX + s * (OW - .10), BACK - .05, 0), (FX + s * (OW - .10), BACK - .05, OH + .2), (FX + s * OW, FY + .06, OH + .2)], [(0, 1, 2, 3)], 'soot'))
def masonry(xa, xb, za, zb, y, skip):
    z = za
    while z < zb - .04:
        h = min(R.uniform(.11, .19), zb - z); x = xa
        while x < xb - .03:
            w = min(R.uniform(.15, .34), xb - x); w = xb - x if xb - x - w < .10 else w; mx, mz = x + w / 2, z + h / 2
            if not skip(mx, mz, w): room(rock(R.randrange(99)), (mx, y + .05 + R.uniform(-.012, .012), mz), (R.uniform(-.12, .12), R.uniform(-.2, .2), R.uniform(-.12, .12)), (w * .53, .095, h * .54))
            x += w
        z += h
masonry(FX - .84, FX + .84, 0, 1.30, FY, lambda x, z, w: abs(x - FX) < OW + w * .30 and z < OH + .04); masonry(FX - .62, FX + .62, 1.52, 2.95, FY + .16, lambda *a: False)
for i in range(9): a = math.radians(158 - 17 * i); room(slab('arch', (-.062, -.10, -.10), (.062, .10, .10), 'stone', .02), (FX + math.cos(a) * (OW + .06), FY + .03, OH - .12 + math.sin(a) * .20), (0, math.pi / 2 - a, 0))
room(slab('hearth', (FX - 1.02, FY - .56, 0), (FX + 1.02, FY + .1, .07), 'stone', .03)); room(slab('mantel', (FX - 1.0, FY - .17, 1.32), (FX + 1.0, FY + .22, 1.44), 'beam', .03))
FIRE = V(FX, FY + .26, .13)
for a, b, r in (((-.36, .10, .10), (.34, .20, .11), .055), ((-.33, .30, .11), (.36, .28, .10), .060), ((-.26, .10, .19), (.22, .33, .23), .050), ((.28, .08, .18), (-.12, .34, .27), .045)): room(tube('burning', V(FX, FY) + Vector(a), V(FX, FY) + Vector(b), r, r * .9, 'bark', 14, .10, 'coal'))
for i in range(150): room(rock(i % 9), (FX + R.gauss(0, .19), FY + .21 + R.gauss(0, .07), .085 + abs(R.gauss(0, .012))), (R.uniform(0, 6), R.uniform(0, 6), 0), R.uniform(.010, .026)); layers['room'][-1].data.materials[0] = M['coal' if R.random() < .62 else 'soot']
for s in (-1, 1): room(tube('dog', (FX + s * .27, FY - .03, .07), (FX + s * .27, FY - .03, .34), .014, .010, 'iron', 10)); ball((FX + s * .27, FY - .03, .355), .026, 'brass'); room(tube('dog', (FX + s * .27, FY - .03, .11), (FX + s * .27, FY + .4, .11), .011, .011, 'iron', 8))
lamp('f', V(FX - .05, FY - .16, .42), 40, (1, .40, .11), .15); lamp('f', V(-1.2, 2.3, 1.9), 5, (1, .42, .14), .6); lamp('f', FIRE + V(-.05, -.08, .30), 16, (1, .40, .11), .13); lamp('f', FIRE + V(.05, .05, .12), 14, (1, .30, .06), .10)
for i in range(17):                                     # wood for the night
    a = [5, 5, 4, 3]; row = 0; k = i
    while row < 3 and k >= a[row]: k -= a[row]; row += 1
    x = FX + 1.13 + k * .125 + row * .062; r = R.uniform(.052, .064); room(tube('store', (x, FY - .22 + R.uniform(-.03, .03), .062 + row * .106), (x + R.uniform(-.01, .01), FY + .22, .062 + row * .106), r, r, 'bark', 14, .08, 'cut'))
# on the mantel: fir with lamps in it, a clock, a small tree of brass; three stockings under it
def twigs(path, n, long, layer='room'):
    v, f = [], []
    for i in range(n):
        u = R.random() * (len(path) - 1); a, b = path[int(u)], path[min(len(path) - 1, int(u) + 1)]; p = a.lerp(b, u % 1); d = (b - a).normalized(); q = V(R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1)); e = (q - d * q.dot(d)).normalized() * .8 + d * R.uniform(-.2, .9); e = e.normalized() * long * R.uniform(.6, 1.2); s = d.cross(e).normalized() * .0022; k = len(v); v += [p - s, p + s, p + e]; f.append((k, k + 1, k + 2))
    put(layer, mesh('needles', v, f, 'needles'))
GAR = [V(FX - 1.0 + 2.0 * i / 40, FY - .17 - .02 * math.sin(i * 1.1), 1.435 - .075 * abs(math.sin(i / 40 * math.pi * 3))) for i in range(41)]; twigs(GAR, 9000, .060)
LAMPS = []
for i in range(1, 40, 3): p = GAR[i] + V(0, -.045, R.uniform(-.02, .02)); ball(p, .0105, 'bulb'); LAMPS.append(p)
for i in range(4): lamp('l', V(FX - .75 + i * .5, FY - .32, 1.38), 1.1, (1, .55, .22), .05)
def sock(x, mat):
    o = [(-.050, 0), (.050, 0), (.052, -.17), (.060, -.215), (.120, -.245), (.135, -.285), (.105, -.315), (.0, -.315), (-.045, -.285), (-.055, -.22)]; pts = []
    for i in range(len(o)): a, b = Vector((*o[i], 0)), Vector((*o[(i + 1) % len(o)], 0)); pts += [a.lerp(b, k / 5) for k in range(5)]
    c = Vector((0, -.16, 0)); v, f, n = [], [], len(pts)
    for s, y in ((.80, -.032), (.95, -.022), (1, 0), (.95, .022)): v += [(c.x + (p.x - c.x) * s, y, c.y + (p.y - c.y) * s) for p in pts]
    for j in range(3): f += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    f.append(tuple(range(n))); at = (x, FY - .20, 1.30); t = (0, R.uniform(-.05, .05), 0); room(mesh('sock', v, f, mat, True), at, t); room(slab('cuff', (-.062, -.042, -.062), (.062, .030, .012), 'wool', .02), at, t)
for x, m in ((-.42, 'red'), (0, 'green'), (.42, 'blue')): sock(FX + x, m)
room(slab('clock', (FX + .12, FY - .04, 1.44), (FX + .40, FY + .08, 1.70), 'beam', .05)); room(lathe('face', [(0, 0), (.095, 0), (.100, .006), (.108, .006), (.108, 0)], 'china', 40), (FX + .26, FY - .043, 1.58), (math.pi / 2, 0, 0))
for a, l in ((2.05, .055), (.0, .078)): room(tube('hand', (FX + .26, FY - .048, 1.58), (FX + .26 + math.sin(a) * l, FY - .048, 1.58 + math.cos(a) * l), .003, .002, 'line', 6))
for x, h in ((-.24, .24), (-.08, .16)): room(lathe('cone', [(0, 0), *[(.045 * (h / .2) * (1 - i / 8) * (1.0 if i % 2 else .74), .02 + h * i / 8) for i in range(9)]], 'brass', 20), (FX + x, FY - .02, 1.44))

# ---------- on the walls and along them ----------
for z in (1.72, 2.10): room(slab('shelf', (-3.55, BACK - .24, z - .03), (-1.35, BACK, z), 'beam', .008))
for z, a, b in ((1.72, -3.5, -2.35), (2.10, -2.75, -1.5)):
    x = a
    while x < b: w, h = R.uniform(.022, .055), R.uniform(.19, .28); room(slab('book', (x, BACK - .19, z), (x + w - .002, BACK - .02, z + h), f'book{R.randrange(6)}', .004, 2)); x += w + (.05 if R.random() < .06 else 0)
for x, z, h in ((-2.15, 1.72, .16), (-1.92, 1.72, .20), (-1.70, 1.72, .14), (-3.25, 2.10, .19), (-3.0, 2.10, .14)): room(lathe('jar', [(0, 0), (.055, 0), (.066, .02), (.070, h * .6), (.045, h * .85), (.050, h), (.040, h), (.036, h * .86)], R.choice(['china', 'book2', 'book3', 'brass']), 24), (x, BACK - .12, z))
SW = [V(-3.7 + 7.4 * i / 72, 5.32 - .0 * i, TOP - .10 - .15 * abs(math.sin(i / 72 * math.pi * 6))) for i in range(73)]      # lamps on a wire along the beam
for i in range(72): room(tube('wire', SW[i], SW[i + 1], .003, .003, 'line', 5))
for i in range(2, 72, 4): ball(SW[i] - UP * .022, .0155, 'bulb'); LAMPS.append(SW[i] - UP * .022)
for i in range(7): lamp('l', V(-3.1 + i * 1.03, 5.05, TOP - .32), 2.3, (1, .54, .22), .10)
room(slab('chest', (-3.75, BACK - .55, 0), (-2.75, BACK - .06, .50), 'beam', .02)); room(slab('lid', (-3.78, BACK - .58, .50), (-2.72, BACK - .04, .56), 'beam', .02))
for i, (mat, h) in enumerate((('blue', .07), ('wool', .06), ('red', .07))): z = .56 + sum((.07, .06, .07)[:i]); room(slab('fold', (-3.55 + i * .02, BACK - .48, z), (-2.95 - i * .02, BACK - .13, z + h), mat, .03, 4))

# ---------- the rug and who sleeps on it ----------
RUG = V(1.02, 3.95); cols = ['red', 'wool', 'green', 'wool', 'red', 'blue', 'wool', 'red', 'green', 'wool', 'red', 'blue', 'red']
for i, c in enumerate(cols):
    r = .055 + i * .076; prof = [(r + .036 * math.cos(q), .010 + .013 * math.sin(q)) for q in [math.pi * k / 6 for k in range(7)]]; room(lathe('braid', prof if i else prof + [(0, .02)], c, 110), RUG, (0, 0, 0), (1.32, .80, 1))
CAT = RUG + V(.10, -.05, .024)
room(lathe('cushion', [(0, .015), (.26, .0), (.335, .03), (.350, .062), (.325, .098), (.24, .108), (.12, .094), (0, .088)], 'wool', 60), CAT, (0, 0, 0), (1.30, 1.02, 1.05)); PAD = CAT + V(0, 0, .092); CS = 1.36
def fur(me, n, long, face=False):
    """short hair all over: three-cornered blades that lie down along the body"""
    me.calc_loop_triangles(); tri = [t for t in me.loop_triangles]; area = np.array([t.area for t in tri]); pick = N.choice(len(tri), n, p=area / area.sum()); v, f = [], []; vs = me.vertices; mats = []
    for i in pick:
        t = tri[i]; a, b = sorted((R.random(), R.random())); w = (a, b - a, 1 - b); p = sum((vs[q].co * k for q, k in zip(t.vertices, w)), V(0, 0, 0)); nr = sum((vs[q].normal * k for q, k in zip(t.vertices, w)), V(0, 0, 0)).normalized(); flow = V(-p.y, p.x, -.25 * abs(p.x)); flow = (flow - nr * flow.dot(nr)); flow = flow.normalized() if flow.length > 1e-4 else V(1, 0, 0)
        e = (nr * .55 + flow * .9 + V(R.gauss(0, .22), R.gauss(0, .22), R.gauss(0, .22))).normalized() * long * R.uniform(.6, 1.25); s = nr.cross(flow).normalized() * .0011; k = len(v); v += [p - s, p + s, p + e]; ang = math.atan2(p.y, p.x); stripe = math.sin(ang * 15 + 3 * math.sin(p.z * 22 + ang)) ; mats.append(((k, k + 1, k + 2), 1 if face and ((p.x - HEAD.x) / .034) ** 2 + ((p.z - HEAD.z + .040) / .030) ** 2 < 1 and p.y < HEAD.y else 2 if face and p.z > HEAD.z + .030 and math.sin((p.x - HEAD.x) * 260) > .5 else 0 if face else 2 if stripe > .62 and p.z > .055 else 1 if p.z < .028 or R.random() < .08 else 0))
    return mesh('fur', v, mats, ['fur', 'furpale', 'furdark'])
def blob(balls, res=.011):
    """balls that run into each other: (x, y, z, radius)"""
    mb = bpy.data.metaballs.new('cat'); mb.resolution = res; mb.render_resolution = res; mb.threshold = .35
    for x, y, z, r in balls: e = mb.elements.new(); e.co = (x, y, z); e.radius = r * 1.62; e.stiffness = 2.2
    o = bpy.data.objects.new('cat', mb); scene.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me.materials.clear(); me.materials.append(M['fur']); me.shade_smooth(); return me
# curled up: from the hips round the back to the shoulders, the head laid down on the paws at the front, the tail round in front of them
HEAD = V(-.088, -.176, .100); spine = [(math.radians(a), r, z, s) for a, r, z, s in ((-34, .165, .070, .074), (-8, .172, .082, .090), (18, .168, .090, .098), (44, .160, .092, .100), (70, .152, .088, .095), (96, .150, .082, .088), (122, .154, .076, .080), (148, .160, .070, .074), (172, .165, .066, .066), (196, .160, .062, .058))]
body = [(math.cos(a) * r * 1.12, math.sin(a) * r * .86, z, s) for a, r, z, s in spine] + [(HEAD.x - .02, HEAD.y + .075, .070, .062), (.02, -.01, .055, .085), (-.05, .0, .06, .075), (.08, -.04, .05, .07)]
head = [(HEAD.x, HEAD.y, HEAD.z, .084), (HEAD.x + .036, HEAD.y - .014, HEAD.z - .012, .056), (HEAD.x - .034, HEAD.y - .010, HEAD.z - .012, .056), (HEAD.x + .013, HEAD.y - .060, HEAD.z - .026, .026), (HEAD.x - .009, HEAD.y - .060, HEAD.z - .026, .026)]
tail = [(math.cos(a) * r * 1.12, math.sin(a) * r * .86, .034 + .004 * math.sin(k), .034 - k * .0011) for k in range(15) for a, r in [(math.radians(-34 - k * 7.6), .205 + .012 * math.sin(k * .5))]]; paws = [(HEAD.x + .070, HEAD.y - .036, .036, .030), (HEAD.x + .105, HEAD.y - .040, .034, .028)]
cat = lambda me, *a: put('cat', me, PAD, (0, 0, .10), CS)
for q, n, l in ((blob(body), 60000, .019), (blob(head, .008), 17000, .011), (blob(tail, .009), 17000, .020), (blob(paws, .008), 4000, .009)): cat(q); cat(fur(q, n, l, n == 17000 and l == .011))
HM = blob(head, .008); HT = BVHTree.FromPolygons([v.co for v in HM.vertices], [tuple(q.vertices) for q in HM.polygons])
def skin(x, z): p, n, *_ = HT.ray_cast(V(x, -1, z), V(0, 1, 0)); return (p, n) if p else (V(x, HEAD.y - .06, z), V(0, -1, 0))      # the face at this place
def crown(x, y): p, n, *_ = HT.ray_cast(V(x, y, 1), V(0, 0, -1)); return p or HEAD
def ear(s):
    b = crown(HEAD.x + s * .047, HEAD.y + .002) - V(0, 0, .010); tip = b + V(s * .019, .006, .090); w = V(.038, 0, -s * .022); v = [b - w, b + w, tip, b + V(0, .022, 0), b - w * .60 + V(0, -.004, .008), b + w * .60 + V(0, -.004, .008), b + (tip - b) * .80 + V(0, -.004, 0)]
    cat(mesh('ear', v, [((0, 1, 2), 0), ((0, 2, 3), 0), ((1, 3, 2), 0), ((4, 5, 6), 1)], ['fur', 'pink'])); return tip
EARS = [ear(-1), ear(1)]; FZ = HEAD.z - .006
def line(pts, r):
    q = [p + n * .008 for p, n in (skin(*a) for a in pts)]
    for a, b in zip(q, q[1:]): cat(tube('line', a, b, r, r, 'line', 6))
for s in (-1, 1): line([(HEAD.x + s * .034 + .017 * math.cos(q), FZ + .006 - .009 * math.sin(q)) for q in [math.pi * i / 10 for i in range(11)]], .0024)      # its eyes are shut
line([(HEAD.x - .012, FZ - .034), (HEAD.x - .006, FZ - .037), (HEAD.x, FZ - .030), (HEAD.x + .006, FZ - .037), (HEAD.x + .012, FZ - .034)], .0015)
p, n = skin(HEAD.x, FZ - .020); cat(mesh('nose', [p + n * .012 + V(-.0085, 0, .005), p + n * .012 + V(.0085, 0, .005), p + n * .012 + V(0, 0, -.006), p], [(0, 1, 2), (0, 2, 3), (1, 3, 2), (0, 3, 1)], 'pink', True))
for s in (-1, 1):
    for i in range(3): p, n = skin(HEAD.x + s * .018, FZ - .026); a = p + n * .008; cat(tube('whisker', a, a + V(s * .060, -.012, .006 - i * .011), .0008, .0003, 'furpale', 5))

# ---------- outside: the clearing with its tree ----------
def fir(h, seed, n=9000, wide=.24):
    rr = random.Random(seed); v, f, sv, sf = [], [], [], []
    for i in range(n):
        t = rr.random() ** 1.5; lay = (t * 13) % 1; a = rr.uniform(0, 6.283); r = wide * (1 - t) * (.55 + .45 * lay) + .01; z = .10 + .9 * t - (1 - lay) * 0 - r * .30; d = V(math.cos(a), math.sin(a), -.35); p = d * (r * rr.uniform(.55, 1)); p.z = z; e = p + V(d.x, d.y, rr.uniform(-.7, .1)) * (.008 + .058 * (1 - t)); s = V(-d.y, d.x, 0) * .010; k = len(v)
        if rr.random() < .30 and lay > .5: k = len(sv); up = V(0, 0, .010); sv += [p - s * 1.4 + up, p + s * 1.4 + up, e + up]; sf.append((k, k + 1, k + 2))
        else: v += [p - s, p + s, e]; f.append((k, k + 1, k + 2))
    return [mesh('fir', [tuple(Vector(q) * h) for q in v], f, 'needles'), mesh('firsnow', [tuple(Vector(q) * h) for q in sv], sf, 'snow')]
out = lambda me, *a: put('out', me, *a)
out(mesh('field', [(-60, 6.2, -.35), (60, 6.2, -.35), (60, 90, 1.6), (-60, 90, 1.6)], [(0, 1, 2, 3)], 'snow')); hill = [(x, 80, 6 + 4 * math.sin(x * .09) + 2 * math.sin(x * .23 + 1)) for x in range(-60, 61, 3)]; out(mesh('hill', hill + [(x, 80, -2) for x in range(-60, 61, 3)], [(i, i + 1, i + 42, i + 41) for i in range(40)], 'snow'))
for i in range(34):
    y = R.uniform(17, 46); x = R.uniform(-.42, .5) * y
    if abs(x - .9) < 1.9 and y < 26: continue
    for me in fir(R.uniform(3.4, 6.2), i, 3500): out(me, (x, y, -.35 + (y - 6) * .023), (0, 0, R.uniform(0, 6)))
TREE = V(.86, 13.2, -.20); TH = 3.35
for me in fir(TH, 77, 26000, .27): out(me, TREE)
rr = random.Random(4)
for i in range(120): t = rr.random() ** 1.3 * .93; a = rr.uniform(math.pi, 2 * math.pi); r = (.27 * (1 - t) + .012) * TH; p = TREE + V(math.cos(a) * r, math.sin(a) * r, (.10 + .9 * t) * TH - r * .34); ball(p, .030, 'lamps', 'out')
for i in range(6): a = -.5 - i * .43; lamp('o', TREE + V(math.cos(a) * 1.25, math.sin(a) * 1.25, .5 + (i % 3) * .55), 26, (1, .55, .22), .2)
STAR = TREE + V(0, -.05, TH + .10); pts = [(math.sin(math.pi * i / 5) * (.17 if i % 2 == 0 else .075), 0, math.cos(math.pi * i / 5) * (.17 if i % 2 == 0 else .075)) for i in range(10)]; out(mesh('star', [(0, -.05, 0), *pts], [(0, i + 1, (i + 1) % 10 + 1) for i in range(10)], 'star'), STAR)
for x, y, s, m in ((-.55, -.75, .30, 'red'), (.10, -.95, .22, 'green'), (.62, -.70, .26, 'blue')): out(slab('gift', (-s, -s * .8, 0), (s, s * .8, s * 1.4), m, .02), TREE + V(x, y, 0), (0, 0, x)); out(slab('tie', (-.03, -s * .81, 0), (.03, s * .81, s * 1.42), 'wool', .01), TREE + V(x, y, 0), (0, 0, x))
air('o', (.10, .17, .42), .34)
for o in layers['out']: o.visible_shadow = False

# ---------- near by: the wing of a chair with a blanket over it, a cup on a stool ----------
near = lambda me, *a: put('near', me, *a)
CH = V(1.78, 2.0); T = (0, 0, -.42)
for a, b, r in (((-.40, -.38, .12), (.40, .38, .44), .08), ((-.46, -.46, .20), (.46, -.27, 1.12), .10), ((-.50, -.40, .20), (-.32, .38, .66), .085), ((.32, -.40, .20), (.50, .38, .66), .085), ((-.50, -.42, .60), (-.36, -.10, 1.08), .065), ((.36, -.42, .60), (.50, -.10, 1.08), .065)): near(slab('chair', a, b, 'chair', r, 5), CH, T)
def blanket():
    v, f, n, m = [], [], 40, 30
    for j in range(m + 1):
        w = j / m
        for i in range(n + 1):
            u = i / n; y, z = (-.485 - .012 * math.sin(u * 19) , .52 + w * 1.6 * .39) if w < .62 else (-.485 + (w - .62) * .75, 1.135 + .02 * math.sin((w - .62) * 8)); v.append((-.28 + u * .42 + .02 * math.sin(w * 6), y, z))
    return mesh('blanket', v, [((j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i), 0 if (i // 5 + j // 4) % 2 else (1 if i // 5 % 2 else 2)) for j in range(m) for i in range(n)], ['red', 'wool', 'green'], True)
near(blanket(), CH, T)
CUP = V(-1.14, 1.95, .52)
near(lathe('stool', [(0, .52), (.21, .52), (.225, .505), (.225, .475), (.20, .46), (0, .46)], 'beam', 48), (CUP.x, CUP.y, 0))
for i in range(3): a = i * 2.094 + .4; near(tube('leg', (CUP.x + math.cos(a) * .13, CUP.y + math.sin(a) * .13, .47), (CUP.x + math.cos(a) * .22, CUP.y + math.sin(a) * .22, 0), .018, .014, 'beam', 10))
near(lathe('cup', [(0, .004), (.034, 0), (.040, .012), (.044, .085), (.041, .086), (.037, .070), (0, .070)], 'red', 40), CUP); near(lathe('milk', [(0, .073), (.038, .073)], 'cocoa', 30), CUP)
for i in range(10): a = math.pi * (i / 9) - math.pi / 2; b = a + math.pi / 9; near(tube('ear', CUP + V(-.042 - .026 * math.cos(a), 0, .045 + .026 * math.sin(a)), CUP + V(-.042 - .026 * math.cos(b), 0, .045 + .026 * math.sin(b)), .0065, .0065, 'red', 8)) if i < 9 else None
for x, y in ((.012, .006), (-.014, -.004), (.002, -.017)): near(slab('mallow', (-.009, -.009, 0), (.009, .009, .012), 'wool', .004), CUP + V(x, y, .070), (0, 0, x * 90))

# ---------- light and pictures ----------
sun('m', 1.5, (.42, .58, 1), (-.32, 1, .52), .05); air('m', (.16, .20, .36), .030)
lamp('cf', V(.10, 2.5, 1.0), 7, (1, .52, .22), .25); lamp('cf', V(2.3, 3.6, .7), 5, (1, .42, .14), .15)      # the cat gets more of the fire than it would, or it is only an outline
camera(1.32, -4.0, 24, 4.6, 5.6)
CL = [candle(c[:3], c[3]) for c in CANDLES]
bpy.context.view_layer.update()
place['fire'] = {'at': spot(FIRE), 'top': spot(FIRE + UP * .5)}; place['candles'] = CL; place['window'] = [*spot((x0, BACK, z1)), *spot((x1, BACK, z0))]; place['tree'] = spot(TREE + UP * TH * .45); place['star'] = spot(STAR)
place['cat'] = {'foot': spot(PAD + V(0, -.1, 0)), 'box': [*spot(PAD + V(-.42, 0, .38)), *spot(PAD + V(.42, -.26, -.05))], 'head': spot(PAD + HEAD * CS), 'ears': [spot(PAD + e * CS) for e in EARS], 'back': spot(PAD + V(.03, .1, .17) * CS)}; place['cup'] = spot(CUP + UP * .085); place['lamps'] = [spot(p) for p in LAMPS]
if only('out', EVERY): render('out', {'': ['o']}, 99.95)
if only('room', EVERY): render('room', {'': ['m'], 'f': ['f'], 'l': ['l']}, 99.9)
if only('cat', EVERY):
    render('cat', {'': ['m'], 'f': ['f', 'cf'], 'l': ['l']}, 99.9)
if only('near', EVERY): render('near', {'': ['m'], 'f': ['f']}, 99.9)
finish()
