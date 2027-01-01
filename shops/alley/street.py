# The alley between the pockets, what hangs over it, the city at its end, and the air. Run by make.py after places.py

# ---------- the ground: patched asphalt, a gutter down the middle, water where it sinks ----------
FRAME, WHO = Matrix(), ''; g_ = np.random.default_rng(8)
def road():
    nx, ny = 180, 900; x, y = np.meshgrid(np.linspace(-1.7, 1.7, nx + 1), np.linspace(-5, 17, ny + 1)); z = .022 * (np.abs(x) / 1.6) ** 1.3 + .012
    for _ in range(18): f, a, p = g_.uniform(.5, 4), g_.uniform(0, 6.28), g_.uniform(0, 6.28); z = z + .012 * np.sin((x * np.cos(a) + y * np.sin(a)) * f + p) / (1 + f * .5)
    for _ in range(9): cx, cy, r = g_.uniform(-1.2, 1.2), g_.uniform(-2, 14), g_.uniform(.25, .6); z = z - .02 * np.exp(-((x - cx) ** 2 + (y - cy) ** 2 * .5) / r ** 2 * 2)
    z = np.minimum(z + g_.normal(0, .0016, x.shape), .046); me = bpy.data.meshes.new('road'); me.from_pydata(np.stack([x, y, z], -1).reshape(-1, 3).tolist(), [], [(k, k + 1, k + nx + 2, k + nx + 1) for j in range(ny) for i in range(nx) for k in [j * (nx + 1) + i]])
    N, L, b = nodes('asphalt', rough=.5); c, h = cloudy(N, L, '#101113', '#2b2b2b', (1, 1, 1), 1.9, .3, .72); L.new(c, b.inputs['Base Color']); r, _ = cloudy(N, L, '#585858', '#e0e0e0', (1, 1, 1), .9, .36, .62); L.new(r, b.inputs['Roughness']); g, k = cloudy(N, L, '#000000', '#ffffff', (1, 1, 1), 60); bumpy(N, L, b, k, .8); me.materials.append(M['asphalt']); me.shade_smooth(); put('market', me)
    N, L, b = nodes('water', rgb('#08090a'), .05); b.inputs['IOR'].default_value = 1.33; n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 9; n.inputs['Detail'].default_value = 3; co = N.new('ShaderNodeNewGeometry'); L.new(co.outputs['Position'], n.inputs['Vector']); bumpy(N, L, b, n.outputs[0], .25); put('market', mesh('water', [(-1.7, -5, .0055), (1.7, -5, .0055), (1.7, 17, .0055), (-1.7, 17, .0055)], [(0, 1, 2, 3)], 'water'))
road(); B((-7, -5, -.12), (6, 17, -.06), 'concrete', 0)
A(lathe('manhole', [(0, .0), (.3, .0), (.3, .012), (.27, .012), (.27, .006), (0, .006)], 'iron', 48), .35, 5.9, .025); [B((.35 - .2, 5.9 - .2 + .08 * i, .03), (.35 + .2, 5.9 - .18 + .08 * i, .04), 'iron', .002) for i in range(6)]

# ---------- walls ----------
LEFT, RIGHT = T((-WIDE, 0, 0)) @ RZ(TURN), T((WIDE, 0, 0)) @ RZ(-TURN)
def wall_(side, y0, y1, z0, z1, mat='plaster'):
    global FRAME
    FRAME = side; a, b = (y0, y1) if side is LEFT else (-y1, -y0); B((a, 0, z0), (b, .3, z1), mat, 0); FRAME = Matrix()
TOP = 9.5
wall_(LEFT, -5, 4.07, 0, TOP, 'tile wall'); wall_(LEFT, 4.07, 10.33, 3.9, TOP); wall_(LEFT, 10.33, 15.2, 0, TOP, 'concrete'); wall_(RIGHT, -5, 2.65, 0, TOP, 'concrete'); wall_(RIGHT, 2.65, 5.35, 2.75, TOP, 'tile wall'); wall_(RIGHT, 5.35, 6.8, 0, TOP, 'plaster'); wall_(RIGHT, 6.8, 11.0, 3.3, TOP, 'concrete'); wall_(RIGHT, 11.0, 15.2, 0, TOP)
def on(side, y, z, fn, *a, out=0, **k):
    """builds on a wall at this place: x right as one faces it, its front at y = 0, towards us is negative"""
    global FRAME
    FRAME = side @ T((y if side is LEFT else -y, -out, z)); fn(*a, **k); FRAME = Matrix()
def window_(w, h, glass, seed=0, bars=False):
    B((-w / 2 - .05, -.05, -.05), (w / 2 + .05, .02, h + .05), 'dark tin', .004); pane(w, h, glass, (0, -.055, h / 2)); B((-.015, -.07, 0), (.015, -.05, h), 'dark tin', 0); B((-w / 2, -.07, h * .6), (w / 2, -.05, h * .6 + .025), 'dark tin', 0); B((-w / 2 - .1, -.14, -.1), (w / 2 + .1, 0, -.05), 'concrete', .004)
    if bars: [rod((-w / 2 + w * i / 7, -.1, 0), (-w / 2 + w * i / 7, -.1, h), .008, 'iron', n=6) for i in range(8)]
def blinds(w, h, c, strength=.9, who=None, seed=0):
    n = 60; y, x = np.mgrid[0:n, 0:n]; a = np.where((y % 5 < 4)[..., None], hexes(c), hexes('#120c0a')) * (.55 + .45 * np.exp(-((x - n * .6) ** 2 + (y - n * .4) ** 2) / 500))[..., None]
    if who: k = (np.hypot(x - n * who, (y - n * .45)) < n * .11) | ((np.abs(x - n * who) < n * .2 - (y < n * .66) * n * .05) & (y > n * .58)); a = np.where(k[..., None], a * .1, a)
    return shown(f'blinds{c}{who}{seed}', a, strength, True)
def aircon(c='putty'):
    puff(.82, .58, .3, .03, c, .012, (0, -.34, 0)); A(lathe('grille', [(0, 0), (.23, 0), (.23, .012), (0, .012)], 'black plastic', 40), -.14, -.35, .29, rx=TURN); [A(line(arc(-.14, .29, .03 + .032 * i, 0, 360, 30, -.366), .003, 'steel', 5)) for i in range(7)]; [B((.18, -.347, .1 + .05 * i), (.36, -.34, .12 + .05 * i), 'black plastic', 0) for i in range(8)]; [rod((s * .3, -.34, -.03), (s * .3, 0, -.03), .012, 'iron', n=6) for s in (-1, 1)]; A(line([(.41, -.2, .15), (.5, -.15, .1), (.52, -.04, -.1), (.5, -.03, -1.2)], .016, 'rubber', 8))
def roller(w, h, mat, paint=None, seed=0):
    B((-w / 2 - .08, -.06, 0), (-w / 2, .0, h + .1), 'dark tin', .003); B((w / 2, -.06, 0), (w / 2 + .08, .0, h + .1), 'dark tin', .003); B((-w / 2 - .1, -.16, h), (w / 2 + .1, .0, h + .28), 'dark tin', .01); A(sheet('slats', lambda u, v: (-w / 2 + w * u, -.03 + .016 * abs(math.sin(v * h / .09 * math.pi)), h * v), 1, round(h / .09 * 8), mat)); B((-.08, -.06, .12), (.08, -.04, .16), 'steel', .004)
def drinks():
    """a machine with drinks nobody knows"""
    puff(1.0, 1.85, .55, .05, 'creamy', .02, (0, -.58, .04)); B((-.44, -.585, .78), (.44, -.56, 1.74), 'black plastic', .005); q = np.random.default_rng(2)
    for j in range(3):
        unlit(B((-.42, -.58, .8 + .31 * j), (.42, -.44, .81 + .31 * j), 'led white', 0))
        for i in range(8): c = str(q.choice(['coral', 'butter', 'mint', 'skyblue', 'creamy', 'lilac', 'pinky'])); x = -.37 + .106 * i; A(lathe('can', [(0, 0), (.03, 0), (.034, .008), (.034, .145), (.028, .155), (0, .155)], c, 20), x, -.62, .83 + .31 * j); A(lathe('band', [(.0345, .05), (.0345, .1)], 'creamy' if c != 'creamy' else 'coral', 20), x, -.62, .83 + .31 * j); unlit(B((x - .018, -.69, .805 + .31 * j), (x + .018, -.68, .82 + .31 * j), f'led {"red" if q.random() < .2 else "sky"}', 0))
    pane(.9, 1.0, 'clear pane', (0, -.7, 1.27)); B((-.44, -.7, .77), (.44, -.57, .79), 'creamy', .004); pane(.9, .17, shown('drinks', script(7, CREAM, '#1f6fb0', 9, False), 1.2), (0, -.588, 1.83)) if False else None; puff(.5, .2, .05, .03, 'black plastic', .008, (-.1, -.6, .18)); B((.28, -.6, .45), (.4, -.57, .68), 'steel', .004); light((0, -.95, 1.25), 32, (.7, .9, 1), .3)
def scooter():
    for x in (-.55, .55): A(lathe('tyre', [(.13, -.05), (.2, -.05), (.225, 0), (.2, .05), (.13, .05), (.13, -.05)], 'rubber', 36), x, 0, .225, rx=TURN); A(lathe('rim', [(0, -.03), (.13, -.03), (.13, .03), (0, .03)], 'steel', 30), x, 0, .225, rx=TURN)
    o = puff(.72, .34, .26, .12, 'mint', .05, (.33, -.13, .32)); puff(.62, .1, .24, .05, 'black plastic', .04, (.3, -.12, .68)); puff(.5, .06, .26, .025, 'black plastic', .02, (-.16, -.13, .24)); A(tube('neck', (-.53, 0, .25), (-.38, 0, .95), .05, .035, 'mint', 16)); A(sheet('shield', lambda u, v: (-.5 + .13 * v + .05 * (2 * u - 1) ** 2, -.19 + .38 * u, .36 + .5 * v), 10, 8, 'mint')); rod((-.37, -.3, .98), (-.37, .3, .98), .014, 'rubber'); puff(.12, .12, .12, .05, 'creamy', .03, (-.43, -.06, .88)); A(sheet('fender', lambda u, v: (-.55 + .25 * math.cos(.3 + 2.4 * u), -.07 + .14 * v, .225 + .25 * math.sin(.3 + 2.4 * u)), 14, 2, 'mint')); puff(.36, .3, .34, .04, 'coral', .02, (.62, -.17, .8)); unlit(A(ball(.025, 'led red', 12), .71, -.0, .58))
def bags(n, seed): q = np.random.default_rng(abs(seed)); [A(ball(.2 * q.uniform(.8, 1.2), 'rubber', 20, .85), q.uniform(-.35, .35), -.25 + q.uniform(-.1, .1), .16, q.uniform(0, 6), q.uniform(-.2, .2)) for _ in range(n)]
def pipes(h, xs, m='dark tin'): [(rod((x, -.07, 0), (x, -.07, h), r, m, n=12), [A(lathe('clip', [(r, -.03), (r + .012, -.03), (r + .012, .03), (r, .03)], 'iron', 14), x, -.07, z) for z in np.arange(.8, h, 1.7)]) for x, r in xs]
def standing(w, n, ink, back, seed, strength, tint, power):
    """a lit box that stands out from the wall, written on both sides"""
    h = w * n; B((-.06, -w - .2, 0), (.06, -.2, h), 'black plastic', .006); m = shown(f'sign{seed}', script(n, ink, back, seed), strength); [A(sheet('pane', lambda u, v: (s * .063, -.2 - w * (.03 + .94 * (u if s > 0 else 1 - u)) , h * (.01 + .98 * v)), 1, 1, m)) for s in (-1, 1)]; [rod((0, -.2, z), (0, 0, z), .012, 'steel', n=8) for z in (h * .15, h * .85)]; [light((s * .3, -w / 2 - .2, h / 2), power, tint, .2) for s in (-1, 1)]
# the left wall: a machine with drinks, a shut door for somebody yet to come, a small window that is lit
on(LEFT, 2.75, 0, drinks); on(LEFT, .6, 0, roller, 1.9, 2.4, 'shutter2'); on(LEFT, 1.72, 0, pipes, 9, [(0, .05), (.13, .03)]); on(LEFT, 3.75, 0, pipes, 9, [(0, .06)]); on(LEFT, 11.7, 0, roller, 1.7, 2.3, 'shutter'); on(LEFT, 10.65, 0, pipes, 9, [(0, .05), (.16, .035), (-.1, .025)])
on(LEFT, 13.3, 1.0, window_, .7, .9, blinds(.7, .9, '#8a5cff', 1.3, None if opt('page', '') else .58), bars=True); light((-1.2, 13.3, 1.5), 7, TINT['violet'], .2); on(LEFT, 13.3, 2.15, lambda: (B((-.5, -.5, 0), (.5, 0, .03), 'dark tin', .004), tangle(0, -.5, .0, .4, 3, 1, .1)))
on(LEFT, 1.6, 3.0, standing, .5, 4, CREAM, '#17627a', 101, .9, (.2, .75, 1), 9); on(LEFT, 11.0, 3.1, standing, .42, 5, '#0e2a22', '#5fe0a8', 102, .8, (.2, 1, .6), 5)
# behind whoever arrives: a steel door with a cold lamp over it, the way down from the balcony
B((-WIDE, -3.5, 0), (WIDE, -3.2, TOP), 'concrete', 0); B((-.55, -3.22, .02), (.55, -3.15, 2.15), 'army2', .01); B((-.42, -3.155, 1.3), (.42, -3.145, 1.95), 'dark tin', .004); rod((.38, -3.1, 1.0), (.38, -3.1, 1.2), .012, 'steel'); B((-.5, -3.2, 2.35), (.5, -3.08, 2.42), 'dark tin', .004); unlit(rod((-.42, -3.1, 2.33), (.42, -3.1, 2.33), .014, 'tube')); [light((x, -3.0, 2.28), 5, (.4, .8, 1), .1) for x in (-.3, .3)]
# the right wall
on(RIGHT, .9, 0, roller, 1.8, 2.35, 'shutter'); on(RIGHT, 6.05, 0, pipes, 9, [(0, .06), (.15, .03), (-.15, .045)]); on(RIGHT, 2.3, 0, pipes, 9, [(0, .04)]); on(RIGHT, 12.1, 0, roller, 1.5, 2.3, 'green shutter'); on(RIGHT, 5.95, 3.3, standing, .46, 3, '#2a1206', '#ffb84a', 103, .8, (1, .6, .2), 4); on(RIGHT, 13.9, 2.6, standing, .5, 4, CREAM, '#3a3fb8', 104, .9, (.35, .4, 1), 5)
on(RIGHT, 6.05, .25, lambda: (B((-.25, -.2, .8), (.25, 0, 1.5), 'grey', .01), B((-.2, -.21, 1.25), (-.05, -.2, 1.4), 'hazard', 0), leds(-.02, .18, -.206, 1.32, 5, 3, .007)))
q_ = np.random.default_rng(77); ROWS = (4.55, 6.9)
for side, ys in ((LEFT, (-.8, .7, 2.6, 5.0, 6.6, 8.2, 9.7, 11.6, 13.2)), (RIGHT, (-.6, 1.0, 3.2, 4.8, 7.5, 9.2, 10.6, 12.4, 14.0))):
    for z in ROWS:
        for y in ys:
            if side is LEFT and z > 6 and 7.5 < y < 11: continue
            k = q_.random(); glass = blinds(1, 1, '#ffb060', .5, [None, .4][int(q_.random() < .4)], int(q_.integers(3))) if k < .24 else blinds(1, 1, '#9fc4ff', .22, None, 7) if k < .34 else 'dark glass'; on(side, y + q_.uniform(-.15, .15), z, window_, .85, 1.15, glass, 0, q_.random() < .3)
            if q_.random() < .45: on(side, y + .7, z - .75, aircon, str(q_.choice(['putty', 'grey', 'creamy'])))
on(LEFT, 3.3, 3.55, aircon); on(RIGHT, 5.9, 2.2, aircon, 'grey'); on(RIGHT, 11.6, 2.75, aircon)
on(RIGHT, 12.75, 2.9, lambda: (rod((0, 0, .1), (0, -.5, .2), .014, 'iron', n=8), A(lathe('shade', [(.03, .1), (.07, .08), (.17, 0), (.175, 0), (.075, .09), (.03, .11)], 'enamel', 30), 0, -.5, .08), unlit(A(ball(.04, 'bulb', 14), 0, -.5, .1)), light((0, -.5, .05), 34, (1, .62, .3), .04)))
# what stands about
on(RIGHT, 1.95, 0, bags, 5, 3); inner(T((1.22, 12.6, .02)) @ RZ(1.5), scooter); crate(-1.3, 4.0 - .15, .02, .42, .36, .3, .1); crate(-1.3, 3.84, .32, .4, .34, .28, -.15); [B((1.15, 6.2 + .0, .02 + .16 * i), (1.55, 6.62, .16 + .16 * i), 'card', .004) for i in range(3)]; tv(-1.27, 10.75, .03, .5, None, TURN + .3, seed=4); tv(-1.3, 10.72, .44, .4, None, TURN - .2, seed=9)
on(LEFT, 10.45, 0, lambda: (A(lathe('can', [(.1, 0), (.12, .5), (.125, .5), (.105, 0)], 'dark tin', 24), 0, -.35, .02), [A(tube('brolly', (.03 * i - .03, -.35, .1), (.06 * i - .06 + .03, -.37 + .03 * i, .95), .03, .012, m, 12)) for i, m in enumerate(('coral', 'glass', 'skyblue'))]))

# ---------- what hangs over it ----------
for i in range(26):
    y0 = -1 + 15.5 * (i + q_.random()) / 26; low = 6.4 if 6.5 < y0 < 11.5 else 4.3; z0, z1 = q_.uniform(low, 8.8, 2); cable((-WIDE, y0, z0), (WIDE, y0 + q_.uniform(-1.6, 1.6), z1), q_.uniform(.2, .7), q_.uniform(.006, .016))
for y in (2.2, 12.0): [cable((-WIDE, y + .06 * i, 4.15 + .02 * i), (WIDE, y + .5 + .05 * i, 4.0), .3 + .05 * i, .012) for i in range(6)]
def flags(y, z, n=9):
    L_ = sag((-WIDE, y, z), (WIDE, y + .4, z + .2), .25, n * 2); A(line(L_, .005, 'rubber', 5))
    for i in range(1, n * 2, 2): c = ('coral', 'butter', 'mint', 'sky')[(i // 2) % 4]; p = L_[i]; unlit(A(ball(.028, f'neon {c}', 14, 1.25), p.x, p.y, p.z - .04))
flags(6.2, 3.75); flags(11.4, 3.7)
def home():
    """a balcony up there, with warm bulbs, a plant and a radio on its rail: the one the player has been sitting on"""
    B((-1.3, -.85, -.12), (1.3, 0, 0), 'concrete', .01); [rod((-1.3 + .13 * i, -.82, 0), (-1.3 + .13 * i, -.82, .9), .009, 'iron', n=6) for i in range(21)]; B((-1.34, -.92, .9), (1.34, -.72, .95), 'rose x', .006); w = sag((-1.3, -.8, 2.0), (1.3, -.8, 2.0), .22, 18); A(line(w, .005, 'rubber', 5)); [unlit(A(ball(.035, 'bulb', 14, 1.2), p.x, p.y, p.z - .05)) for p in w[1::3]]; [rod((s * 1.3, -.8, .9), (s * 1.3, -.8, 2.0), .012, 'iron', n=6) for s in (-1, 1)]; light((0, -.55, 1.6), 60, (1, .62, .3), .3); light((0, -1.1, 1.75), 22, (1, .62, .3), .2)
    puff(.3, .19, .1, .02, 'creamy', .01, (-.45, -.88, .95)); pane(.1, .05, 'led butter', (-.38, -.884, 1.08)); rod((-.55, -.82, 1.13), (-.75, -.82, 1.5), .003, 'steel', n=5); A(lathe('pot', [(0, 0), (.07, 0), (.1, .16), (.085, .16), (0, .14)], 'hazard', 20), .7, -.82, .95); q = np.random.default_rng(1)
    for i in range(38): a = q.uniform(0, 6.28); l = q.uniform(.2, .55); p = Vector((.7, -.82, 1.1)); t = p + Vector((l * math.cos(a) * .7, l * math.sin(a) * .5 - .05, l * q.uniform(-.7, .9))); A(line([p, p.lerp(t, .5) + Vector((0, 0, .09)), t], lambda u: .016 * math.sin(3.1 * min(u * .9 + .08, 1)) + .001, 'grass', 4))
    window_(.9, 1.7, blinds(1, 1, '#ffb060', .7, None, 9))
on(LEFT, 9.9, 5.6, home)

# ---------- the end: a rail, and below it the avenue one sees from the balcony ----------
[rod((-WIDE, 15, z), (WIDE, 15, z), .022, 'iron', n=10) for z in (.5, 1.05)]; [rod((-WIDE + .4 * i, 15, 0), (-WIDE + .4 * i, 15, 1.05), .016, 'iron', n=8) for i in range(9)]
def city():
    q = np.random.default_rng(21)
    for i in range(70):
        y = 70 + 330 * (i / 70) ** 1.15; side = -1 if i % 2 else 1; lane = 6 + .02 * y; w, h = q.uniform(9, 20), q.uniform(6, 34) + y * q.uniform(.02, .2); x = side * (lane + w / 2 + q.uniform(0, .5) * y * (.1 + .5 * q.random())); nx, ny = int(w * .8), int((h + 45) * .5); on_ = q.random((ny, nx)) < q.uniform(.12, .5); tint = np.where(q.random((ny, nx, 1)) < .78, hexes('#ffac5c'), hexes('#a8ccff')); haze = np.array([.030, .034, .052]) * min(1, y / 300) + .004; a = np.zeros((ny * 4, nx * 4, 3)) + haze; big = on_[..., None] * tint * q.uniform(.08, 1, (ny, nx, 1)) ** 1.6; [a.__setitem__((slice(1 + r, None, 4), slice(1 + c, None, 4)), big) for r in (0, 1) for c in (0, 1)]
        A(sheet('tower', lambda u, v: (x - w / 2 + w * u, y, -45 + (h + 45) * v), 1, 1, shown(f'tower{i}', a, 2.2)))
        if q.random() < .3: A(ball(.5, 'led red', 8), x, y, h + .6)
    for s, c in ((-1, '#ffdca8'), (1, '#ff3018')):                                        # the avenue: cars, coming and going
        glow(f'car{s}', c, 50, False)
        for _ in range(150): y = 45 + 330 * q.random() ** 1.3; A(ball(.3, f'car{s}', 8), s * q.uniform(1.0, 5.0), y, -17)
    for c, x, y, z, k in (('mint', -14, 95, 9, 3), ('coral', 12, 120, 15, 4), ('sky', -10, 150, 14, 4), ('violet', 15, 88, 3, 2.5)): unlit(B((x - k * .35, y, z - k), (x + k * .35, y + .2, z + k), f'led {c}', 0))
    A(sheet('sign', lambda u, v: (5.5 + 8 * u, 86, 5 + 9.5 * v), 1, 1, shown('farsign', face(40, 48, CORAL, CREAM), 1.6)))
city()

# ---------- the air ----------
def air_():
    m = bpy.data.materials.new('air'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); v, o = N.new('ShaderNodeVolumeScatter'), N.new('ShaderNodeOutputMaterial'); v.inputs['Density'].default_value = .035; v.inputs['Color'].default_value = (.9, .94, 1, 1); v.inputs['Anisotropy'].default_value = .5; L.new(v.outputs[0], o.inputs['Volume']); M['air'] = m; put('market', box('air', (-7, -5.5, -.2), (5.5, 15.5, 9.6), 'air'))
air_()
w_ = bpy.data.worlds.new('dusk'); scene.world = w_; w_.use_nodes = True; w_.node_tree.nodes['Background'].inputs[0].default_value = (.018, .032, .052, 1); w_.node_tree.nodes['Background'].inputs[1].default_value = 1.1
