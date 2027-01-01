# Part of shops/foundry/make.py (run from there): the three makers in the aisles and the chapel on the gallery.
def gear(r, n, mat, x, y, z, hole=.3, t=.05, tilt=0):
    """a wooden pattern for a wheel that was cast long ago"""
    p = [(k * r * math.cos(a), k * r * math.sin(a)) for i in range(n) for d, k in ((0, .86), (.22, .88), (.34, 1), (.62, 1), (.74, .88)) for a in [(i + d) * 2 * math.pi / n]]; m = len(p); c = [(hole * r * math.cos(math.atan2(b, a)), hole * r * math.sin(math.atan2(b, a))) for a, b in p]; A(mesh('gear', [(a, yy, b) for yy in (0, t) for q in (p, c) for a, b in q], [f for k in range(m) for l in [(k + 1) % m] for f in ((k, l, m + l, m + k), (2 * m + l, 2 * m + k, 3 * m + k, 3 * m + l), (l, k, 2 * m + k, 2 * m + l), (m + k, m + l, 3 * m + l, 3 * m + k))], mat), x, y - t, z, 0, 0, -tilt, bevel=.004); [rod((x, y - t * .5, z), (x + r * (hole + .05) * math.cos(a), y - t * .5, z + r * (hole + .05) * math.sin(a)), r * .05, mat, n=6) for a in np.arange(5) * 1.2566 + tilt]
def tongs(x, y, z, l, open_=.05): [A(line([(x + s * open_ * .9, y, z - l), (x + s * open_ * .5, y, z - l * .5), (x - s * .004, y, z - l * .2), (x - s * open_ * .6, y, z - l * .1), (x - s * open_ * .25, y, z)], .009, 'cast', 6)) for s in (-1, 1)]
def anvil(x, y, z=0, turn=0, k=1, top='scorched'):
    def go():
        prof = [(-.26, 0), (.26, 0), (.26, .07), (.15, .13), (.11, .22), (.16, .3), (.24, .33), (.24, .43), (-.24, .43), (-.24, .33), (-.16, .3), (-.11, .22), (-.15, .13), (-.26, .07)]; n = len(prof); A(mesh('anvil', [(px, py, pz) for py in (-.11, .11) for px, pz in prof], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], top), bevel=.012); A(tube('horn', (.22, 0, .385), (.55, 0, .41), .055, .008, top, 18)); A(ball(.055, top, 16), .22, 0, .385)
    inner(T((x, y, z)) @ RZ(turn) @ Matrix.Scale(k, 4), go)
def stump(x, y, h, r=.3): A(lathe('stump', [(0, 0), (r * 1.06, 0), (r, .05), (r * .97, h), (0, h)], 'crate z', 22), x, y); [A(line([(x + r * 1.0 * math.cos(a), y + r * 1.0 * math.sin(a), zz) for a in np.linspace(0, 6.283, 30)], .012, 'rusty', 6)) for zz in (.12, h - .08)]
def chair(x, y, turn=0, mat='cast', seat='old x', lean=0):
    def go(): B((-.2, -.2, .43), (.2, .2, .455), seat, .008); [rod((a * .17, -.17, .43), (a * .19, -.2, 0), .012, mat, n=6) for a in (-1, 1)]; [rod((a * .17, .18, 0), (a * .18, .25, .92), .012, mat, n=6) for a in (-1, 1)]; [A(line([(.18 * u, .195 + .05 * (zz - .43) / .49 * 1.2 + .03 * (1 - u * u), zz + .012 * (1 - u * u)) for u in np.linspace(-1, 1, 11)], .012, mat, 8)) for zz in (.62, .75, .9)]
    inner(T((x, y, 0)) @ RZ(turn) @ RX(lean), go)
def candle(x, y, z, h, r=.022, power=1.1): A(lathe('candle', [(0, 0), (r * 1.7, 0), (r * 1.2, .008), (r, .02), (r * .96, h), (r * .5, h - .006), (0, h - .008)], 'wax', 16), x, y, z); A(lathe('flame', [(0, 0), (.0055, .008), (.0065, .016), (.003, .034), (0, .046)], 'wick', 10), x, y, z + h + .004); light((x, y, z + h + .03), power, (1, .56, .22), .012)

# ---------- Grundwerk: the forge ----------
FRAME, WHO = GRUNDWERK, 'grundwerk'; DEEP = 4.4
B((-5, DEEP, 0), (5, DEEP + .3, AISLE), 'brick', 0); B((-5, 0, AISLE), (5, DEEP + .3, AISLE + .15), 'soot', 0); [B((s * 5 - .15, 0, 0), (s * 5 + .15, DEEP, AISLE), 'brick', 0) for s in (-1, 1)]; B((-5, -.1, -.05), (5, DEEP, .002), 'sand', 0)
for x in (-2.5, 2.5): A(line([(x + 2.35 * math.cos(a), .0, 2.5 + 1.3 * math.sin(a)) for a in np.linspace(0, math.pi, 24)], .06, 'cast', 6)); rod((x * 1.94, 0, 0), (x * 1.94, 0, 2.52), .06, 'cast'); [rod((x + 2.35 * math.cos(a), 0, 2.5 + 1.3 * math.sin(a)), (x + 2.35 * math.cos(a), 0, AISLE), .02, 'cast', n=6) for a in np.linspace(.3, 2.84, 9)]
rod((-.17, 0, 2.5), (.17, 0, 2.5), .075, 'cast'); rod((0, 0, 2.36), (0, 0, AISLE), .05, 'cast'); A(ball(.1, 'cast', 20), 0, 0, 2.36)          # the two arches meet over nothing: nobody has to walk round a post
def hearth(x, y):
    """the smith's fire, its hood, and the bellows that feed it"""
    B((x - .95, y - .55, 0), (x + .95, y + .6, .78), 'brick', .02); B((x - 1.0, y - .6, .78), (x + 1.0, y + .6, .86), 'cast', .012); q = np.random.default_rng(3)
    for _ in range(230): a, r_ = q.uniform(0, 6.283), abs(q.normal(0, .24)); hot = r_ < .25 and q.random() < .8; A(rock_(q, .035), x + r_ * 1.5 * math.cos(a), y - .05 + r_ * .8 * math.sin(a), .87 + max(0, .16 - r_ * .35) * q.random(), q.uniform(0, 6)).data.materials[0] = M['coal' if hot else 'soot']
    v = [(x + a * 1.0, y + b, 1.75) for a, b in ((-1, -.6), (1, -.6), (1, .7), (-1, .7))] + [(x + a * .3, y + b, 2.9) for a, b in ((-1, .0), (1, .0), (1, .6), (-1, .6))]; A(mesh('hood', v, [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)], 'rusty')); B((x - .3, y, 2.9), (x + .3, y + .6, AISLE), 'rusty', .01); A(line([(x - 1, y - .6, 1.75), (x + 1, y - .6, 1.75)], .03, 'cast', 6)); light((x, y - .1, 1.12), 75, (1, .36, .09), .16); [rod((x + s * .93, y - .5, .86), (x + s * .93, y - .5, 1.75), .025, 'cast') for s in (-1, 1)]
def rock_(q, r): n = 6; p = [Vector((q.normal(), q.normal(), q.normal())).normalized() * r * q.uniform(.7, 1.1) for _ in range(9)]; import bmesh; b = bmesh.new(); [b.verts.new(v) for v in p]; bmesh.ops.convex_hull(b, input=b.verts); me = bpy.data.meshes.new('bit'); b.to_mesh(me); b.free(); me.materials.append(M['soot']); return me
hearth(1.55, 3.6)
for x, z, r_, n_, m_, t_ in ((-2.9, 2.6, .62, 22, 'crate z', .2), (-1.75, 3.05, .4, 16, 'old z', .1), (-1.85, 2.15, .33, 14, 'crate x', .4), (-3.75, 1.75, .3, 12, 'old x', 0), (-.95, 2.55, .36, 18, 'crate z', .7), (-3.95, 3.15, .36, 15, 'rusty', .3), (-.75, 3.35, .24, 12, 'old z', 0)): gear(r_, n_, m_, x, DEEP - .06, z, tilt=t_)
B((-.35, DEEP - .07, 2.02), (.75, DEEP - .03, 2.08), 'old x'); [tongs(-.28 + .17 * i, DEEP - .09, 2.03, .62 + .1 * (i % 3), .05 + .01 * (i % 2)) for i in range(6)]; B((-4.6, DEEP - .5, .9), (-1.5, DEEP, .96), 'crate x'); [rod((x, DEEP - .42, 0), (x, DEEP - .42, .9), .035, 'rusty') for x in (-4.4, -3.0, -1.7)]
for i, (x, s_) in enumerate(((-4.2, .3), (-3.6, .22), (-3.1, .28), (-2.3, .2), (-1.8, .26))): A(lathe('crucible', [(0, 0), (.3, 0), (.42, .5), (.44, .9), (.48, .95), (.4, .95), (.37, .5), (.0, .1)], ('clay', 'rusty', 'clay', 'cast', 'clay')[i], 24), x, DEEP - .25, .96, s=s_)
# what has just been poured: the maker's own name, in the sand
def bed():
    [B(a, b, 'crate x' if b[0] - a[0] > 1 else 'crate y', .006) for a, b in (((-1.55, -.42, 0), (1.55, -.36, .16)), ((-1.55, .36, 0), (1.55, .42, .16)), ((-1.55, -.36, 0), (-1.49, .36, .16)), ((1.49, -.36, 0), (1.55, .36, .16)))]; B((-1.49, -.36, 0), (1.49, .36, .125), 'sand', 0)
    polys = lettering.text('GRUNDWERK', MAKERS['grundwerk']['display'], 100)[0]; xs = [p[0] for q in polys for p in q]; k = 2.6 / (max(xs) - min(xs)); mid = (min(xs) + max(xs)) / 2
    for g in holed([[((x - mid) * k, (y - 50) * k) for x, y in p] for p in polys]): A(flat(g, .012, 'cooling'), 0, 0, .127)
    light((0, -.1, .5), 9, (1, .25, .05), .5); [A(ball(.03, 'cooling', 10), x, .25, .125, s=(1, 1, .4)) for x in (-1.3, 1.36)]
inner(T((-.75, .8, 0)) @ RZ(.05), bed)
# the four for sale, each on the iron it was made with
stump(-2.25, 2.0, .55, .34); anvil(-2.25, 2.0, .55, .15, 1.05); good('drive', -2.25, 1.91, 1.0, .3, .28, 1, (1, .8, .58), 52)
B((-1.45, 2.2, 0), (-.15, 2.95, .52), 'cast', .03); B((-1.3, 2.3, .52), (-.3, 2.85, .82), 'scorched', .025); [A(ball(.03, 'cast', 10), x, 2.19, z) for x in (-1.35, -.25) for z in (.1, .42)]; good('cross', -.8, 2.45, .82, .3, .05, 2, (1, .82, .6), 70)
stump(.62, 1.75, .55, .32); anvil(.62, 1.75, .55, -.3, 1.0); good('comp', .62, 1.67, .98, .3, -.15, 3, (1, .8, .58), 52)
B((1.75, 1.2, 0), (2.6, 1.85, .34), 'old x', .01); B((1.83, 1.26, .34), (2.53, 1.8, .62), 'crate x', .01); B((1.9, 1.3, .62), (2.45, 1.76, .84), 'old x', .01); good('eq', 2.17, 1.4, .84, .3, -.35, 4, (1, .8, .58), 46)
for i, (x, y, t) in enumerate(((3.9, 2.9, .2), (4.2, 2.3, -.1), (-4.3, 1.0, .1), (-4.2, 1.75, .3))): B((-.3, -.25, 0), (.3, .25, .3), 'rusty', .01, x=x, y=y, rz=t); B((-.25, -.2, .3), (.25, .2, .31), 'sand', 0, x=x, y=y, rz=t)
rod((.05, 1.3, .02), (.24, 1.62, .78), .018, 'crate z'); B((-.03, 1.18, 0), (.13, 1.28, .1), 'scorched', .01, rz=.0); HANG = 2; chain((-3.9, 1.6, AISLE), (-3.9, 1.6, 1.9), .07); A(line([(-3.9, 1.6, 1.9), (-3.82, 1.6, 1.78), (-3.86, 1.6, 1.66), (-3.96, 1.6, 1.64), (-4.02, 1.6, 1.72)], .022, 'cast', 8)); HANG = 0
light((-2.6, 2.9, 3.45), 42, (1, .6, .3), .08); beam((-.4, 2.4, 3.9), (-.2, DEEP, 1.7), 75, (1, .62, .34), 76, .06); A(ball(.06, 'bulbs', 14), -2.6, 2.9, 3.5); rod((-2.6, 2.9, 3.56), (-2.6, 2.9, AISLE), .008, 'rubber', n=6); A(lathe('shade', [(.05, .09), (.26, 0), (.25, 0), (.04, .08)], 'cast', 28), -2.6, 2.9, 3.52)
for o in scene.objects:
    if o.get('who') == 'grundwerk' and o.type == 'MESH' and o.data.materials and o.data.materials[0] and o.data.materials[0].name == 'bulbs': unlit(o)
light((2.9, 2.5, 3.2), 20, (1, .6, .3), .08)
say('Grundwerk', len(scene.objects))

# ---------- Dead Shift: behind the shutter ----------
FRAME, WHO = DEADSHIFT, 'deadshift'; HW, DEEP, HI = 2.45, 5.0, 3.1
pierce([(-2.5, 0), (2.5, 0), (2.5, AISLE), (-2.5, AISLE)], [[(-2.0, .01), (2.0, .01), (2.0, 2.95), (-2.0, 2.95)]], .34, 'raw', 0, .17); [B((s * 2.04 - .06, -.06, 0), (s * 2.04 + .06, .05, 3.0), 'scorched', .008) for s in (-1, 1)]
B((-HW, .3, -.05), (HW, DEEP, .004), 'raw', 0); B((-HW, DEEP, 0), (HW, DEEP + .2, HI), 'raw', 0); B((-HW, .3, HI), (HW, DEEP, HI + .2), 'raw', 0); [B((s * HW - .1, .3, 0), (s * HW + .1, DEEP, HI), 'raw', 0) for s in (-1, 1)]
[A(lathe('hole', [(0, 0), (.03, 0), (.034, .003), (0, .003)], 'dark glass', 12), x, DEEP - .002, z, rx=TURN) for x in np.arange(-2, 2.1, 1.0) for z in (.7, 1.9, 2.8)]; [B((-HW, DEEP - .006, z), (HW, DEEP, z + .012), 'dark glass', 0) for z in (1.3, 2.4)]
A(sheet('shutter', lambda u, v: (-1.98 + 3.96 * u, -.005 + .016 * math.sin(v * 9 * 6.283), 2.28 + .72 * v), 1, 72, 'scorched')); B((-2.0, -.05, 2.2), (2.0, .04, 2.3), 'yellow', .006); [A(mesh('stripe', [(x, -.052, 2.2), (x + .1, -.052, 2.2), (x + .17, -.052, 2.3), (x + .07, -.052, 2.3)], [(0, 1, 2, 3)], 'dark glass')) for x in np.arange(-1.95, 1.9, .2)]
write('DEAD SHIFT', .42, 'number', (0, -.03, 3.52), 'deadshift', depth=.02); beam((0, -1.1, 2.9), (0, 0, 3.55), 16, (1, .75, .5), 110, .1); unlit(A(ball(.05, 'warn', 16), 2.25, -.05, 2.5)); light((2.25, -.2, 2.5), 3.5, TINT['red'], .05); A(line([(2.25 + .075 * math.cos(a), -.06, 2.5 + .075 * math.sin(a)) for a in np.linspace(0, 6.283, 20)], .008, 'cast', 5))
# the machine at the back never stopped
B((-1.3, 4.0, 0), (1.3, DEEP, .8), 'scorched', .015); B((-1.38, 3.94, .8), (1.38, DEEP, .88), 'cast', .01); [B((x, 3.985, .12), (x + .52, 4.0, .68), 'rusty', .008) for x in (-1.2, -.58, .06, .68)]; good('industrial', 0, 4.15, .88, .22, 0, 1, (1, .86, .7), 62)
for s in (-1, 1): [A(line([(s * (1.55 + .2 * i), DEEP - .15, 0), (s * (1.55 + .2 * i), DEEP - .15, 2.3 + .15 * i), (s * (1.3 + .2 * i), DEEP - .15, 2.65 + .1 * i), (s * .2, DEEP - .15, 2.7 + .1 * i)], .055 - .01 * i, ('rusty', 'cast', 'scorched')[i], 10)) for i in range(3)]; A(lathe('wheel', [(.15, 0), (.165, .015), (.18, 0), (.165, -.015), (.15, 0)], 'grip', 26), s * 1.75, DEEP - .24, 1.3, rx=TURN); [rod((s * 1.75, DEEP - .24, 1.3), (s * 1.75 + .16 * math.cos(a), DEEP - .24, 1.3 + .16 * math.sin(a)), .01, 'grip', n=6) for a in (.4, 2.5, 4.6)]
B((-.32, DEEP - .32, 2.5), (.32, DEEP - .02, 2.98), 'scorched', .012); [A(ball(.016, 'cast', 8), a, DEEP - .325, z) for a in (-.28, .28) for z in (2.54, 2.94)]; write('3', .22, 'grip', (0, DEEP - .33, 2.74), 'deadshift', depth=.006)          # where the pipes meet
def cage(x, y, z, r=.56, h=1.05):
    """it asked to be let out, so somebody put a lock on it"""
    [rod((x + r * math.cos(a), y + r * math.sin(a), z), (x + r * math.cos(a), y + r * math.sin(a), z + h), .012, 'cast', n=8) for a in np.linspace(0, 6.283, 19)[:-1]]; A(lathe('foot', [(0, -.03), (r + .03, -.03), (r + .03, .0), (0, .0)], 'scorched', 40), x, y, z); [A(line([(x + r * math.cos(a), y + r * math.sin(a), zz) for a in np.linspace(0, 6.283, 40)], .018, 'cast', 6)) for zz in (z + .32, z + h)]; [A(line([(x + r * math.cos(a) * math.cos(t), y + r * math.sin(a) * math.cos(t), z + h + .34 * math.sin(t)) for t in np.linspace(0, TURN, 10)], .011, 'cast', 6)) for a in np.linspace(0, 6.283, 10)[:-1]]
    chain((x, y, z + h + .34), (x, y, HI), .055); inner(T((x, y, z)) @ RZ(-.95), lambda: (B((-.05, -r - .05, .2), (.05, -r - .01, .3), 'brass', .008), A(line([(-.03, -r - .03, .3), (-.03, -r - .03, .36), (.03, -r - .03, .36), (.03, -r - .03, .3)], .007, 'steel', 6))))
cage(-1.15, 2.45, .74); good('captive', -1.15, 2.3, .745, .12, .22, 2, (1, .75, .55), 70, (.25, -1.5, .7), 40)
B((-.34, -.25, 0), (.34, .25, .62), 'raw', .03, x=1.25, y=2.75, rz=-.3); good('robot', 1.25, 2.68, .62, .25, -.34, 3, (.8, .9, 1), 42)
# WRECKER, in a ring of what it has already hit
B((-.4, -.28, 0), (.4, .28, .34), 'scorched', .02, x=.3, y=1.35, rz=.1); good('wreck', .3, 1.28, .34, .42, .05, 4, (1, .8, .6), 44); q = np.random.default_rng(12)
for i in range(120):
    a = q.uniform(0, 6.283); r_ = .72 + abs(q.normal(0, .12)); x, y = .3 + r_ * 1.15 * math.cos(a), 1.35 + r_ * .85 * math.sin(a); m_ = str(q.choice(['raw', 'raw', 'scorched', 'cast', 'rusty', 'black plastic', 'grip']))
    if y < .35: continue
    if q.random() < .7: o = A(rock_(q, q.uniform(.02, .06)), x, y, .03, q.uniform(0, 6)); o.data.materials[0] = M[m_]
    elif q.random() < .6: A(box('shard', (-.09, -.05, -.004), (.09, .05, .004), m_), x, y, .04, q.uniform(0, 6), q.uniform(-.5, .5), q.uniform(-.4, .4))
    else: A(line([(x, y, .01), (x + .05, y + .02, .05), (x + .09, y - .03, .02), (x + .15, y + .03, .03)], .006, 'rubber', 5))
inner(T((-.72, .95, .09)) @ RZ(.5) @ RX(-1.0), speaker, 0, 0, 0, .28, .42, 'black plastic'); inner(T((1.2, 1.25, .02)) @ RZ(-.7) @ RY(1.3), speaker, 0, 0, 0, .22, .34, 'grey')
unlit(B((-.62, 3.2, 2.98), (.62, 3.25, 3.02), 'cold tube', 0)); B((-.68, 3.17, 3.02), (.68, 3.28, 3.06), 'cast'); area((0, 3.2, 2.94), (0, 3.2, 0), 20, (.82, .9, 1), 1.2, .1); light((0, 4.6, 2.9), 2.5, TINT['red'], .1)
say('Dead Shift', len(scene.objects))

# ---------- Entoto Electric: the canteen, a minute after the last tune ----------
FRAME, WHO = ENTOTO, 'entoto'; HW, DEEP, HI = 2.35, 3.5, 2.75
pierce([(-2.5, 0), (2.5, 0), (2.5, AISLE), (-2.5, AISLE)], [[(-2.05, .01), (2.05, .01), (2.05, 2.5), (1.7, 2.62), (-1.7, 2.62), (-2.05, 2.5)]], .3, 'brick', 0, .15); boards((-HW, .28, -.03), (HW, DEEP, .004), 'y', 24, 'old'); B((-HW, DEEP, 0), (HW, DEEP + .1, HI), 'plum', 0); B((-HW, .3, HI), (HW, DEEP, HI + .1), 'soot', 0); [B((s * HW - .05, .3, 0), (s * HW + .05, DEEP, HI), 'plum', 0) for s in (-1, 1)]
def zigzag(w, h, n=40):
    y, x = np.mgrid[0:n, 0:n * round(w / h)]; d = np.abs((x + n / 2) % n - n / 2) + 0.0; k = ((y + d) // (n / 5)).astype(int) % 5; return hexes('#edb23a', '#6d2136', '#2f8f63', '#f4e3c1', '#1d1411')[k]
def zig(x0, x1, y, z, h=.16, name='zig'): n_ = f'{name}{round((x1 - x0) * 100)}'; pane(x1 - x0, h, inked(n_, zigzag(x1 - x0, h)), ((x0 + x1) / 2, y, z))
zig(-HW, HW, DEEP - .004, 1.0); [inner(T((s * (HW - .054), 1.9, 0)) @ RZ(-s * TURN), zig, -1.55, 1.55, 0, 1.0) for s in (-1, 1)]; B((-HW, DEEP - .03, .0), (HW, DEEP, .9), 'rose x', .004); [B((min(s * HW, s * (HW - .07)), .3, 0), (max(s * HW, s * (HW - .07)), DEEP, .9), 'rose y', .004) for s in (-1, 1)]
write('ENTOTO ELECTRIC', .26, 'brass', (0, -.03, 3.28), 'entoto', depth=.03); beam((0, -1.0, 2.6), (0, 0, 3.3), 60, (1, .7, .4), 110, .2)
# the bandstand
B((-1.55, 1.95, 0), (1.55, DEEP, .24), 'burgundy', .02); zig(-1.5, 1.5, 1.945, .12, .13, 'front'); B((-1.58, 1.92, .235), (1.58, DEEP, .265), 'rose x', .008); A(line([(-1.58, 1.915, .25), (1.58, 1.915, .25)], .012, 'brass', 8))
for s in (-1, 1): A(sheet('curtain', lambda u, v: (s * (1.0 + .75 * u - .22 * math.sin(min(v * 1.35, 1) * math.pi) * (1 - u) * 1.2), DEEP - .16 + .045 * math.sin(u * 30 + v * 2), .27 + 2.3 * v), 60, 16, 'velvet'))
A(sheet('pelmet', lambda u, v: (-1.8 + 3.6 * u, DEEP - .24 + .03 * math.sin(u * 90), 2.32 + .36 * v - .1 * abs(math.sin(u * 5 * math.pi)) * (1 - v)), 180, 6, 'velvet')); A(line([(-1.8 + 3.6 * u, DEEP - .26, 2.31 - .1 * abs(math.sin(u * 5 * math.pi))) for u in np.linspace(0, 1, 100)], .012, 'brass', 6))
B((-.55, 2.45, .265), (.55, 2.95, .8), 'burgundy', .03); zig(-.5, .5, 2.443, .66, .1, 'desk'); [B((s * .56 - .012, 2.44, .28), (s * .56 + .012, 2.47, .79), 'brass', .004) for s in (-1, 1)]; good('ethio', 0, 2.55, .8, .2, 0, 1, (1, .84, .6), 62)
def vibes(x, y, z, turn):
    def go():
        for i in range(15): l = .42 - .016 * i; B((-.5 + .07 * i, -l / 2, .78), (-.445 + .07 * i, l / 2, .795), 'brass', .003); rod((-.472 + .07 * i, 0, .76), (-.472 + .07 * i, 0, .74 - l), .02, 'brass', n=12)
        [rod((-.56, s * .2, .76), (.56, s * .1, .76), .012, 'rose x', n=8) for s in (-1, 1)]; [rod((a * .54, s * (.17 if a < 0 else .09), .76), (a * .56, s * .2, 0), .014, 'black plastic', n=8) for a in (-1, 1) for s in (-1, 1)]; [rod((-.1 + .1 * i, -.05, .806), (.16 + .12 * i, .12, .81), .004, 'crate x', n=6) or A(ball(.02, 'velvet', 12), .16 + .12 * i, .12, .815) for i in range(2)]
    inner(T((x, y, z)) @ RZ(turn), go)
vibes(-1.05, 2.45, .265, .5); beam((-.9, 1.5, 2.6), (-1.05, 2.45, 1.0), 60, (1, .7, .4), 50, .05)
A(lathe('conga', [(0, 0), (.12, 0), (.13, .05), (.17, .4), (.155, .66), (.14, .68), (0, .68)], 'rose z', 30), 1.0, 2.3, .265); A(lathe('ring', [(.15, .6), (.165, .61), (.165, .66), (.15, .67)], 'brass', 30), 1.0, 2.3, .265); A(lathe('skin', [(0, .684), (.145, .684), (.15, .67)], 'bone', 30), 1.0, 2.3, .265); A(lathe('conga', [(0, 0), (.1, 0), (.11, .05), (.15, .33), (.135, .55), (.12, .57), (0, .57)], 'rose z', 30), 1.32, 2.55, .265); A(lathe('skin', [(0, .574), (.125, .574), (.13, .56)], 'bone', 30), 1.32, 2.55, .265)
# coffee, still warm
def coffee():
    B((-.36, -.25, .2), (.36, .25, .225), 'rose x', .01); [B((a * .33 - .02, b * .22 - .02, 0), (a * .33 + .02, b * .22 + .02, .2), 'rose z') for a in (-1, 1) for b in (-1, 1)]; [(A(lathe('cup', [(0, .003), (.018, 0), (.02, .006), (.034, .045), (.031, .045), (.018, .01), (0, .008)], 'china', 20), x, y, .226), A(lathe('coffee', [(0, .038), (.029, .038)], 'coffee', 16), x, y, .226)) for x, y in ((-.24, -.12), (-.13, -.15), (-.25, .02), (-.03, -.11), (-.14, .05))]
    A(lathe('pan', [(0, 0), (.13, 0), (.17, .12), (.18, .2), (.165, .2), (.15, .12), (0, .09)], 'clay', 26), .17, .03, .226, s=.8); q = np.random.default_rng(5)
    for _ in range(30): o = A(rock_(q, .02), .17 + q.uniform(-.09, .09), .03 + q.uniform(-.09, .09), .355, q.uniform(0, 6)); o.data.materials[0] = M['coal' if q.random() < .7 else 'soot']
    A(lathe('jebena', [(0, 0), (.05, 0), (.1, .04), (.118, .1), (.1, .16), (.045, .215), (.03, .25), (.028, .33), (.042, .36), (.03, .36), (0, .35)], 'clay', 30), .17, .03, .375); A(line([(.05 + .1, .0, .6), (.02, 0, .62), (-.02, .0, .54), (.06, .01, .46)], .012, 'clay', 8)); A(line([(.27, .03, .5), (.33, .03, .57), (.35, .03, .63)], lambda t: .018 - .009 * t, 'clay', 8)); light((.17, -.05, .46), 4, (1, .36, .1), .06)
inner(T((-1.35, 1.05, .004)) @ RZ(.35), coffee)
for x, y, t in ((-.55, .75, 2.2), (-2.0, 1.35, -1.9), (.75, 1.1, 3.5), (1.35, .8, 4.2), (1.8, 1.45, 4.6)): chair(x, y, t, 'crate z', 'velvet')
for i in range(9): u = (i + .5) / 9; p = Vector((-2.2 + 4.4 * u, .75, 2.66 - .28 * 4 * u * (1 - u))); unlit(A(ball(.026, 'bulbs', 12), *p)); i % 2 or light(p - Vector((0, 0, .05)), 7, (1, .62, .3), .03)
A(line(sag((-2.3, .75, 2.72), (2.3, .75, 2.72), .28, 40), .006, 'rubber', 5)); A(pierced([(.05 + .22 * math.sin(t), -.04 + .24 * math.cos(t)) for t in np.linspace(0, 1.62, 17)], 72, 'basket', lambda i, j: j in (0, 1, 8, 15) or (i + j) % 4 < 2 or (i - j) % 6 == 0), 0, 1.35, 2.35); unlit(A(ball(.045, 'bulbs', 14), 0, 1.35, 2.38)); rod((0, 1.35, 2.52), (0, 1.35, HI), .006, 'rubber', n=6); light((0, 1.35, 2.24), 46, (1, .64, .32), .05)
[beam((s * 1.0, 2.3, 2.6), (s * 1.35, DEEP - .15, 1.2), 22, (1, .55, .28), 60, .06) for s in (-1, 1)]; beam((-.9, .6, 2.6), (-1.35, 1.05, .3), 16, (1, .72, .44), 46, .05)
say('Entoto', len(scene.objects))

# ---------- AntiStar: the chapel ----------
FRAME, WHO = CHAPEL, 'antistar'
def slab(x, y, h, w=.95, d=.34): B((x - w / 2, y, 0), (x + w / 2, y + d, h), 'void', .004); A(line([(x - w / 2, y - .002, h), (x + w / 2, y - .002, h)], .004, 'edge', 4))
for kind, x, y, h, t in (('tsalal', -1.75, 5.35, .98, .22), ('choir', 0, 6.0, 1.12, 0), ('swarm', 1.75, 5.35, .98, -.22)):
    def go(): slab(0, 0, h); good(kind, 0, .1, h, .16, 0, 2, (.84, .88, 1), 110, (0, -1.1, 1.3), 30)
    inner(T((x, y, 0)) @ RZ(t), go)
write('ANTISTAR TECHLOGIQ', .07, 'edge', (0, 5.996, .9), 'antistar', wide=.8, depth=.003)
# the seats: nobody has turned them round
for j in range(5):
    for i in (-2.75, -2.2, -1.65, 1.65, 2.2, 2.75) if j else (-2.2, -1.65, 1.65, 2.2): 
        if (j, i) != (3, 1.65): chair(i + .01 * ((j * 7 + int(i * 9)) % 5 - 2), 1.25 + .68 * j, .02 * ((j * 3 + int(i * 10)) % 5 - 2), 'cast', 'black x')
chair(-.06, 4.45, .0, 'cast', 'black x')
for x, y, h in ((-.95, 5.75, .2), (-.86, 5.6, .11), (-1.02, 5.55, .15), (.93, 5.7, .17), (.84, 5.55, .07), (3.1, 6.6, .24), (3.2, 6.45, .13), (-3.15, 6.5, .16)): candle(x, y, 0, h, power=2.6)
say('chapel', len(scene.objects))
