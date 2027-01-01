# Veloura's club, an hour after closing. Run by make.py
FRAME, WHO = CLUB, 'veloura'; HALF, DEEP, HIGH, TILE = 5.2, 14.2, 4.5, .8; BALL = (0, 6.6, 3.45)
material('night wall', rgb('#4a3868'), .6, .1, 2); material('night ceiling', rgb('#2a2040'), .7)
def shell():
    B((-HALF, 0, -.1), (HALF, DEEP, 0), 'dark terrazzo', 0); B((-HALF, 0, HIGH), (HALF, DEEP, HIGH + .2), 'night ceiling', 0); [B((s * HALF - .0 if s > 0 else -HALF - .2, 0, 0), (s * HALF + .2 if s > 0 else -HALF, DEEP, HIGH), 'night wall', 0) for s in (-1, 1)]
    inner(T((0, 0, 0)), lambda: pierce(box_out(HALF, HIGH), [[(-1.15, 0), (1.15, 0), (1.15, 2.6), (-1.15, 2.6)]], .22, 'night wall'))
    B((-1.15, -.24, -.05), (1.15, .24, .007), 'brassy', 0)                                   # a threshold, over what the opening leaves lying on the floor
    fan_ = lambda r, cx=0, cz=1.15: [(cx - r, .75), (cx + r, .75)] + [(cx + r * math.cos(math.pi * i / 40), cz + .55 + r * math.sin(math.pi * i / 40)) for i in range(41)]
    pierce(box_out(HALF, HIGH), [fan_(2.45)], .3, 'night wall', DEEP); A(line([(x, DEEP - .02, z) for x, z in fan_(2.5)[1:] + [fan_(2.5)[0], fan_(2.5)[1]]], .035, 'chrome', 10)); [rod((0, DEEP + .1, 1.7), (2.45 * math.cos(a), DEEP + .1, 1.7 + 2.45 * math.sin(a)), .016, 'chrome', n=8) for a in np.linspace(0, math.pi, 9)]; [A(line(arc(0, 1.7, r, 0, 180, 40, DEEP + .1), .016, 'chrome', 8)) for r in (.8, 1.65)]; [rod((x, DEEP + .1, .75), (x, DEEP + .1, 1.7), .016, 'chrome', n=8) for x in (-1.65, -.8, 0, .8, 1.65)]
    for s in (-1, 1):                                                                    # stepped ceiling with a tube hidden in it, chrome lines along the walls
        B((min(s * 2.9, s * HALF), .2, HIGH - .34), (max(s * 2.9, s * HALF), DEEP, HIGH - .22), 'night ceiling', .01); [B((min(s * (HALF - .02), s * HALF), .2, z), (max(s * (HALF - .02), s * HALF), DEEP - .0, z + .018), 'chrome', 0) for z in (1.32, 1.38, 1.44)]
    unlit(rod((-2.86, 3, HIGH - .17), (-2.86, 10.4, HIGH - .17), .013, 'neon violet', n=8)); [light((-2.7, y, HIGH - .13), 16, (.42, .16, 1), .15) for y in (4.2, 6.7, 9.2)]
def folds(x0, x1, z0, z1, y, mat, n=9, deep=.06, pinch=None, side=1):
    """a curtain; pinch = how high it is tied back"""
    def at(u, v):
        t = 0 if pinch is None else math.exp(-((z0 + (z1 - z0) * v - pinch) / .42) ** 2) * .62; x = x0 + (x1 - x0) * u; x = (x0 if side > 0 else x1) + (x - (x0 if side > 0 else x1)) * (1 - t); return x, y + deep * (1 - .35 * t) * math.sin(u * n * 2 * math.pi + 1.3 * math.sin(v * 2)) , z0 + (z1 - z0) * v
    return A(sheet('folds', at, n * 14, 26, mat))
def door():
    """padded leaves, folded back; over them the name, in one bent tube"""
    B((-1.45, -.05, 2.6), (1.45, .0, ROOF), 'lacquer', .01); [B((min(s * 1.15, s * WIDE), -.05, 0), (max(s * 1.15, s * WIDE), .0, ROOF), 'lacquer', .01) for s in (-1, 1)]; A(line([(-1.17, -.06, 0), (-1.17, -.06, 2.62), (1.17, -.06, 2.62), (1.17, -.06, 0)], .022, 'chrome', 8)); neon_text('VELOURA', .34, 'pink', (0, -.11, 3.03), 'veloura', .0115, 12)
    def leaf(s):
        puff(1.12, 2.55, .07, .02, 'leatherette', .012, (s * .56, 0, .02)); nx, nz = 5, 11
        for i in range(nx):
            for j in range(nz): x, z = s * (.56 + (i - 2 + (j % 2) * .5 - .25) * .205), .2 + j * .215; A(ball(.014, 'brassy', 10), x, -.004, z); [A(line([(x, -.003, z), (x + a * .1025, -.0015, z + .2150)], .004, 'bakelite', 4)) for a in (-1, 1) if j < nz - 1 and abs(x + a * .1025 - s * .56) < .53]; A(ball(.014, 'brassy', 10), x, .074, z); [A(line([(x, .073, z), (x + a * .1025, .0715, z + .2150)], .004, 'bakelite', 4)) for a in (-1, 1) if j < nz - 1 and abs(x + a * .1025 - s * .56) < .53]
        A(lathe('port', [(.19, 0), (.19, -.03), (.155, -.03), (.15, 0)], 'chrome', 40), s * .56, 0, 1.6, rx=TURN); A(lathe('dark', [(0, -.005), (.155, -.005)], 'bakelite', 32), s * .56, 0, 1.6, rx=TURN); A(line([(s * .98, -.02, .9), (s * .98, -.09, .95), (s * .98, -.09, 1.35), (s * .98, -.02, 1.4)], .014, 'chrome', 8))
    for s in (-1, 1): inner(T((s * 1.15, .06, 0)) @ RZ(s * math.radians(-98 if s < 0 else -98) + (math.pi if s < 0 else math.pi)) if 0 else T((s * 1.13, .22, 0)) @ RZ(-s * math.radians(-84)) @ Matrix.Diagonal((1, 1, 1, 1)), lambda: leaf(-s))
    folds(-1.9, -.62, .02, 2.9, 1.5, 'rose velvet', 7, .06, 1.15, 1); folds(.62, 1.9, .02, 2.9, 1.5, 'rose velvet', 7, .06, 1.15, -1); rod((-2.0, 1.5, 2.92), (2.0, 1.5, 2.92), .02, 'chrome')
TINT['pink'] = (1, .18, .48); glow('neon pink', '#ff3a90', 9)
LIT = {(0, 1): 'a', (3, 2): 'b', (1, 4): 'a', (4, 5): 'a', (2, 6): 'b', (0, 7): 'b', (3, 8): 'a', (2, 3): 'c', (4, 1): 'c', (1, 8): 'c', (3, 6): 'c'}
def floor_():
    """the floor lights up by tile, and hasn't been told that everybody is gone"""
    y, x = np.mgrid[0:48, 0:48]; r = np.maximum(np.abs(x - 23.5), np.abs(y - 23.5)) / 24; k = (.42 + .58 * np.exp(-(np.hypot(x - 23.5, y - 23.5) / 17) ** 2)) * (r < .97); n = np.random.default_rng(3).uniform(.94, 1.06, (48, 48)); pic = lambda c: (k * n)[..., None] * hexes(c)
    for m, c, s in (('a', '#ff3f9c', 2.6), ('b', '#8b45ff', 2.9), ('c', '#ff3f9c', .22), ('off', '#6a4aa8', .035)): shown(f'tile {m}', pic(c), s, True); b = M[f'tile {m}'].node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.03, .025, .04, 1); b.inputs['Roughness'].default_value = .07; M[f'tile {m}'].cycles.emission_sampling = 'AUTO' if m in 'ab' else 'NONE'
    nx, ny = 5, 9; x0, y0 = -nx * TILE / 2, 3.0; B((x0 - .07, y0 - .07, 0), (x0 + nx * TILE + .07, y0 + ny * TILE + .07, .035), 'chrome', .008)
    for i in range(nx):
        for j in range(ny): cx, cy = x0 + TILE * (i + .5), y0 + TILE * (j + .5); e = LIT.get((i, j), 'off'); MODE[:] = [4, (i * 7 + j * 3) % 16 / 16]; unlit(A(sheet('tile', lambda u, v: ((u - .5) * (TILE - .03), (v - .5) * (TILE - .03), 0), 1, 1, f'tile {e}'), cx, cy, .0375)); MODE[:] = [0, 0.0]
    for (i, j), e in LIT.items():
        if e in 'ab': d = bpy.data.lights.new('tile', 'AREA'); d.shape = 'SQUARE'; d.size = TILE * .9; d.energy = 7; d.color = (1, .16, .42) if e == 'a' else (.36, .14, 1); o = bpy.data.objects.new('tile', d); o.matrix_world = FRAME @ T((x0 + TILE * (i + .5), y0 + TILE * (j + .5), .05)) @ RX(math.pi); scene.collection.objects.link(o); o.visible_glossy = False
    q = np.random.default_rng(8)
    for _ in range(420): a = q.uniform(0, 6.28); r = abs(q.normal(0, 2.3)); x, y = r * math.cos(a), 6.6 + 1.5 * r * math.sin(a); A(box('confetti', (-.008, -.005, 0), (.008, .005, .0006), str(q.choice(['pinky', 'lilac', 'creamy', 'chrome', 'brassy']))), x, y, .0385 if abs(x) < 2.05 and 2.95 < y < 10.25 else .001, a * 3) if abs(x) < 4.9 and .4 < y < 11 else None
def mirrorball():
    """small mirrors in rows; the dots on the walls are a lamp that sends its light in as many pieces"""
    x, y, z = BALL; r, rows = .34, 22; v, f, w = [], [], []; q = np.random.default_rng(4)
    for j in range(rows):
        e0, e1 = (math.pi * (j + k) / rows - TURN for k in (.04, .96)); n = max(4, round(2 * math.pi * math.cos((e0 + e1) / 2) * r / (math.pi * r / rows)))
        for i in range(n): a0, a1 = (2 * math.pi * (i + k) / n for k in (.03, .97)); m = len(v); v += [Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))) * r for a, e in ((a0, e0), (a1, e0), (a1, e1), (a0, e1))]; (w if q.random() < .045 else f).append((m, m + 1, m + 2, m + 3))
    A(ball(r * .985, 'lacquer', 40), x, y, z); A(mesh('mirrors', v, f, 'chrome'), x, y, z); unlit(A(mesh('glints', v, w, 'glint'), x, y, z)); rod((x, y, z + r - .01), (x, y, HIGH), .008, 'chrome', n=8); A(lathe('motor', [(0, 0), (.07, 0), (.07, .1), (0, .1)], 'bakelite', 24), x, y, HIGH - .1)
    d = bpy.data.lights.new('dots', 'POINT'); d.energy = float(opt('dots', 2600)); d.color = (1, .86, .95); d.shadow_soft_size = .0; d.use_nodes = True; N, L = d.node_tree.nodes, d.node_tree.links; em = N['Emission']; co, sp = N.new('ShaderNodeTexCoord'), N.new('ShaderNodeSeparateXYZ'); L.new(co.outputs['Normal'], sp.inputs[0])
    def mt(op, a, b=None, c=None):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, k in enumerate((a, b, c)):
            if k is None: continue
            if isinstance(k, (int, float)): n.inputs[i].default_value = k
            else: L.new(k, n.inputs[i])
        return n.outputs[0]
    X, Y, Z = sp.outputs; el = mt('MULTIPLY', mt('ARCSINE', Z), 15 / math.pi); row = mt('FLOOR', el); dv = mt('SUBTRACT', mt('FRACT', el), .5); c = mt('COSINE', mt('MULTIPLY', mt('ADD', row, .5), math.pi / 15)); num = mt('MAXIMUM', mt('ROUND', mt('MULTIPLY', c, 30)), 1); ph = mt('MULTIPLY', mt('ADD', mt('DIVIDE', mt('ARCTAN2', Y, X), 2 * math.pi), mt('FRACT', mt('MULTIPLY', row, .377))), num); du = mt('SUBTRACT', mt('FRACT', ph), .5); kept = mt('GREATER_THAN', mt('FRACT', mt('MULTIPLY', mt('SINE', mt('ADD', mt('MULTIPLY', row, 12.99), mt('MULTIPLY', mt('FLOOR', ph), 7.23))), 437.5)), .3); far_ = mt('MAXIMUM', mt('MULTIPLY', mt('ABSOLUTE', du), 1.15), mt('ABSOLUTE', dv)); on_ = mt('MULTIPLY', mt('SMOOTH_MIN', 1, mt('MAXIMUM', mt('MULTIPLY', mt('SUBTRACT', .115, far_), 30), 0), .0), kept); L.new(on_, em.inputs['Strength'])
    o = bpy.data.objects.new('dots', d); o.matrix_world = FRAME @ T((x, y, z)); scene.collection.objects.link(o); bpy.data.objects['dots'].visible_volume_scatter = False
    for n in ('mirrors', 'glints', 'ball'): [setattr(k, 'visible_shadow', False) for k in scene.objects if k.type == 'MESH' and k.matrix_world.translation == (FRAME @ Vector(BALL))]
    beam((-2.6, 2.6, 4.0), BALL, 420, (1, .8, .9), 12, .02)
def booth(x, y, turn=0, lit=True):
    """a round bench in velvet channels"""
    def go():
        prof = [(.93, 0), (.93, .36), (.95, .41), (1.0, .435), (1.28, .44), (1.33, .47), (1.40, .75), (1.47, 1.02), (1.52, 1.1), (1.58, 1.11), (1.62, 1.05), (1.62, 0)]; n = 26
        def at(u, v): i = min(int(v * (len(prof) - 1)), len(prof) - 2); t = v * (len(prof) - 1) - i; r = prof[i][0] * (1 - t) + prof[i + 1][0] * t; z = prof[i][1] * (1 - t) + prof[i + 1][1] * t; a = math.radians(62 + 236 * u); k = abs(math.sin(u * n * math.pi)) ** .5; back = float(smooth(.44, .6, np.array(z))) * float(smooth(1.6, 1.5, np.array(r))); r -= .035 * k * back; return r * math.cos(a), r * math.sin(a), z + .018 * k * (.44 > z > .41)
        A(sheet('bench', at, n * 8, 33, 'velvet')); A(line([(1.57 * math.cos(a), 1.57 * math.sin(a), 1.115) for a in np.linspace(math.radians(62), math.radians(298), 60)], .012, 'chrome', 8)); B((0, 0, 0), (0, 0, 0), 'chrome') if 0 else None
        for a in (62, 298): inner(RZ(math.radians(a)), lambda: A(mesh('end', [(r, 0, z) for r, z in prof], [tuple(range(len(prof)))], 'lacquer')))
        A(line([(.935 * math.cos(a), .935 * math.sin(a), .05) for a in np.linspace(math.radians(62), math.radians(298), 50)], .02, 'chrome', 6)); A(lathe('table', [(0, 0), (.24, 0), (.24, .012), (.05, .03), (.035, .06), (.035, .64), (.1, .67), (.5, .675), (.515, .685), (.515, .705), (.5, .715), (0, .715)], 'chrome', 56)); A(lathe('top', [(0, .7155), (.495, .7155)], 'lacquer', 56))
        if lit: A(lathe('foot', [(0, 0), (.055, 0), (.055, .01), (.012, .02), (.012, .12), (0, .12)], 'chrome', 24), -.33, .27, .716); unlit(A(lathe('shade', [(.03, .24), (.085, .11)], 'shade', 28), -.33, .27, .716)); light((-.33, .27, .716 + .16), 15, (1, .36, .46), .05)
    inner(T((x, y, 0)) @ RZ(turn), go)
def coupe(x, y, z, full=None, k=1.0):
    A(lathe('coupe', [(0, 0), (.032, 0), (.032, .003), (.005, .006), (.004, .075), (.012, .082), (.04, .1), (.046, .125), (.044, .125), (.037, .102), (.01, .086), (0, .086)], 'tumbler', 26), x, y, z, s=k)
    if full: A(lathe('drink', [(0, .088), (.012, .089), (.037, .104), (0, .104)], full, 20), x, y, z, s=k)
def tumbler(x, y, z, full=None): A(lathe('tumbler', [(0, 0), (.032, 0), (.036, .085), (.033, .085), (.029, .01), (0, .01)], 'tumbler', 24), x, y, z); A(lathe('drink', [(0, .011), (.029, .011), (.0305, .035), (0, .035)], full, 20), x, y, z) if full else None
def shoe(x, y, z, turn, flat_=False):
    """a heel, taken off at last"""
    def go():
        A(sheet('sole', lambda u, v: ((v - .5) * (.03 + .045 * math.sin(math.pi * min(u * .9 + .07, 1)) ** .7), .24 * u - .12, .085 * (1 - float(smooth(.0, .62, np.array(u)))) + .004), 16, 4, 'pinky')); A(sheet('toe', lambda u, v: ((.036 * math.sqrt(max(0, 1 - (u * .96) ** 2))) * math.cos(math.pi * v), .035 + .085 * u, .006 + .036 * (1 - u * .8) * math.sin(math.pi * v)), 8, 10, 'pinky')); rod((0, -.105, .08), (0, -.1, 0), .011, 'pinky', .005, 10); A(line([(-.026, -.1, .09), (-.022, -.13, .125), (.022, -.13, .125), (.026, -.1, .09)], .0035, 'pinky', 5))
    inner(T((x, y, z)) @ RZ(turn) @ (RY(1.45) if flat_ else Matrix()), go)
def jacket(at_, fn): A(sheet('jacket', fn, 24, 20, 'felt black'), *at_)
def booths():
    booth(-3.5, 4.7); booth(-3.5, 8.5); good('bass', -3.42, 4.62, .716, .32, TURN - .25, 1, (1, .86, .92), 330, (.25, -.9, 1.6), 34)
    for x, y, f in ((-3.75, 4.35, 'bottle c'), (-3.2, 8.3, 'bottle c'), (-3.62, 8.72, None), (-3.72, 8.2, 'bottle a')): coupe(x, y, .716, f)
    tumbler(-3.3, 8.75, .716, 'bottle a'); A(lathe('tray', [(0, .002), (.06, .002), (.065, .02), (.07, .02), (.066, 0), (0, 0)], 'chrome', 30), -3.48, 8.42, .716); [B((-3.5 + .01 * i, 8.4 + .006 * i, .722), (-3.47 + .01 * i, 8.405 + .006 * i, .726), 'creamy', 0) for i in range(3)]; shoe(-2.72, 7.95, 0, 2.5); shoe(-2.6, 8.12, .036, 1.1, True)
    A(sheet('jacket', lambda u, v: (-4.93 + .46 * v + .02 * math.sin(u * 9), 8.15 + .62 * u + .05 * math.sin(v * 5), 1.13 - .02 * v + (-.62 * max(0, v - .12) + .018 * math.sin(u * 14 + v * 4)) - .25 * max(0, .05 - v) if v > .12 else 1.13 + .012 * math.sin(u * 11)), 26, 22, 'rose velvet'))
    for y in (6.6, 10.3): inner(T((-HALF + .02, y, 2.35)) @ RZ(TURN), lambda: [unlit(A(lathe('sconce', [(.05 + .03 * i, .0), (.06 + .03 * i, .05)], 'shade', 24), 0, -.06, -.06 * i)) for i in range(3)]); light((-HALF + .25, y, 2.4), 20, (1, .36, .46), .08)
def stool(x, y, z=0, up=False, turn=0):
    def go(): A(lathe('foot', [(0, 0), (.19, 0), (.19, .012), (.03, .035), (.022, .06), (.022, .68), (0, .68)], 'chrome', 32)); A(lathe('ring', [(.14, .28), (.15, .29), (.16, .28), (.15, .27), (.14, .28)], 'chrome', 28)); rod((-.145, 0, .28), (.145, 0, .28), .006, 'chrome', n=6); A(lathe('seat', [(0, .68), (.17, .68), (.185, .7), (.185, .74), (.165, .765), (0, .775)], 'rose velvet', 36)); A(lathe('band', [(.187, .69), (.187, .712)], 'chrome', 36))
    inner(T((x, y, z + (.775 if up else 0))) @ (RX(math.pi) if up else Matrix()) @ RZ(turn), go)
BAR = T((2.95, 6.4, 0)) @ RZ(-TURN)
def bar():
    w = 2.9; A(flat([[(-w, 0), (w - .4, 0), *[(w - .4 + .4 * math.sin(a), .4 - .4 * math.cos(a)) for a in np.linspace(0, TURN, 9)], (w, .62), (-w, .62)]], 1.02, 'lacquer'), 0, 0, .55); A(flat([[(-w - .05, -.08), (w - .36, -.08), *[(w - .36 + .46 * math.sin(a), .38 - .46 * math.cos(a)) for a in np.linspace(0, TURN, 9)], (w + .1, .68), (-w - .05, .68)]], .045, 'lacquer'), 0, 0, 1.085); A(line([(-w - .05, -.085, 1.085), (w - .36, -.085, 1.085), *[(w - .36 + .465 * math.sin(a), .38 - .465 * math.cos(a), 1.085) for a in np.linspace(0, TURN, 9)], (w + .105, .68, 1.085)], .02, 'chrome', 8))
    [B((x - .006, -.012, .1), (x + .006, .004, 1.02), 'chrome', 0) for x in np.linspace(-w + .2, w - .5, 19)]; rod((-w, -.14, .2), (w - .4, -.14, .2), .022, 'chrome'); [rod((x, -.14, .2), (x, .0, .2), .012, 'chrome', n=8) for x in np.linspace(-w + .2, w - .6, 5)]; unlit(rod((-w + .1, -.045, 1.035), (w - .45, -.045, 1.035), .008, 'under', n=8)); [light((x, -.16, .96), 2.4, (.45, .18, 1), .1) for x in (-2, -.6, .8, 2)]
    back = 2.18; B((-w, back - .42, 0), (w, back, .95), 'lacquer', .01); gy, gx = np.mgrid[0:96, 0:160]; f_ = (.16 + .84 * (1 - ((95 - gy) % 32) / 32) ** 1.6) * (.55 + .45 * np.cos((gx / 160 - .5) * 2.6)); unlit(pane(3.6, 1.45, shown('back bar glow', hexes('#ff9a5c') * f_[..., None], 1.5, True), (-.3, back - .025, 1.825))); [light((x, back - .5, 1.9), 9, (1, .46, .24), .3) for x in (-1.5, -.3, .9)]; q = np.random.default_rng(6)
    for j, z in enumerate((1.08, 1.56, 2.04)):
        B((-2.15, back - .3, z), (1.55, back - .02, z + .014), 'tumbler', 0); x = -2.05
        while x < 1.42:
            k = int(q.integers(5)); h = q.uniform(.85, 1.15)
            if k < 4: m = ('bottle a', 'bottle b', 'bottle c', 'tumbler')[k]; r = q.uniform(.032, .046); t = .3 * h; A(lathe('flask', [(0, 0), (r, 0), (r, t * .55), (r * .8, t * .66), (.013, t * .76), (.013, t), (0, t)], m, 18), x, back - .16 + q.uniform(-.04, .04), z + .015); A(lathe('cap', [(0, 0), (.015, 0), (.015, .03), (0, .03)], 'brassy', 12), x, back - .16, z + .015 + t) if 0 else None; B((x - r * .7, back - .16 - r - .05, z + .05), (x + r * .7, back - .16 - r - .049, z + .12), str(q.choice(['creamy', 'pinky', 'lilac', 'brassy'])), 0) if 0 else None
            else: [coupe(x, back - .2 + .1 * i, z + .015) for i in range(2)]
            x += q.uniform(.1, .15)
    B((-2.2, back - .32, 2.56), (1.6, back, 2.64), 'lacquer', .01); [B((x - .03, back - .32, .95), (x + .03, back, 2.6), 'lacquer', .006) for x in (-2.18, 1.58)]
    def kitchen():                                                                       # a swing door to the back, and somebody still washing up
        y, x = np.mgrid[0:64, 0:64]; a = np.zeros((64, 64, 3)) + hexes('#ffd9a0') * (.55 + .45 * np.exp(-((x - 44) ** 2 + (y - 10) ** 2) / 700))[..., None]; k = (np.hypot(x - 27, (y - 27) * .9) < 8.5) | ((np.abs(x - 27) < 17 - np.maximum(0, 44 - y) * 1.1) & (y > 36)); a[k] *= .05
        B((-.48, -.02, 0), (.48, .02, 2.1), 'leatherette', .01); A(lathe('port', [(.2, .0), (.2, -.03), (.165, -.03), (.16, .0)], 'chrome', 40), 0, -.02, 1.58, rx=TURN); A(mesh_round(.165, shown('kitchen', a, .7, True)), 0, -.026, 1.58); light((0, -.3, 1.55), 2.5, (1, .7, .4), .15); B((-.4, -.03, .02), (.4, -.018, .3), 'chrome', .002)
    inner(T((2.25, back - .02, 0)), kitchen)
    [stool(x, -.42, 0, False, x) for x in (-2.35, .55)]; [stool(x, .28, 1.108, True, x * 2) for x in (-1.75, -1.15, 1.35)]
    A(lathe('saucer', [(0, 0), (.04, 0), (.075, .012), (.072, .015), (.04, .004), (0, .004)], 'china', 32), .45, .14, 1.108); A(lathe('cup', [(0, .005), (.024, .005), (.04, .055), (.037, .055), (.022, .01), (0, .01)], 'china', 28), .45, .14, 1.108); A(lathe('coffee', [(0, .046), (.0355, .046)], 'coffee', 24), .45, .14, 1.108); B((.6, .08, 1.108), (.82, .22, 1.112), 'creamy', 0, rz=0); A(line([(.72, .1, 1.114), (.66, .2, 1.116)], .0035, 'bakelite', 6)); [tumbler(x, y_, 1.108, f) for x, y_, f in ((-.35, .1, 'bottle a'), (-.22, .2, None), (-.5, .24, None))]
    A(lathe('shade', [(.02, .18), (.05, .17), (.16, .0), (.155, 0), (.045, .16)], 'brassy', 32), .55, .2, 1.95); rod((.55, .2, 2.12), (.55, .2, HIGH), .004, 'bakelite', n=6); unlit(A(ball(.035, 'globe', 14), .55, .2, 1.98)); beam((.55, .2, 1.96), (.55, .2, 1.1), 150, (1, .68, .4), 95, .03)
    def till(): puff(.34, .24, .3, .03, 'lacquer', .012); B((-.15, .05, .2), (.15, .2, .36), 'brassy', .02); pane(.24, .09, shown('sum', script(5, '#ff9a40', '#1a0a06', 8, False), 1.2), (0, .045, .29)); [A(lathe('key', [(0, 0), (.012, 0), (.012, .012), (0, .012)], 'creamy', 12), -.11 + .036 * i, -.002, .06 + .04 * j, rx=TURN) for i in range(7) for j in range(3)]
    inner(T((-2.45, back - .36, .95)), till)
def mesh_round(r, mat, n=40):
    me = mesh('round', [(r * math.cos(2 * math.pi * i / n), 0, r * math.sin(2 * math.pi * i / n)) for i in range(n)], [tuple(range(n))], mat); uv = me.uv_layers.new(name='pattern')
    for l in me.loops: p = me.vertices[l.vertex_index].co; uv.data[l.index].uv = (p.x / r / 2 + .5, p.z / r / 2 + .5)
    return me
def stack(x, y, turn):
    """what it is all about: a wall of sound, switched off"""
    def go():
        for z, h, rs in ((0, .95, (.36,)), (.97, .95, (.36,)), (1.94, .5, (.15, .15))):
            puff(1.0, h, .7, .04, 'lacquer', .012, (0, 0, z)); A(line([(-.5, -.004, z + h), (.5, -.004, z + h)], .007, 'chrome', 6))
            for i, r in enumerate(rs): cx = 0 if len(rs) == 1 else (i - .5) * .44; A(lathe('cone', [(0, -.02), (r * .28, -.03), (r * .32, -.06), (r * .86, .005), (r * .93, .016), (r, .0)], 'felt black', 48), cx, -.004, z + h / 2, rx=TURN); A(lathe('ring', [(r, 0), (r * 1.0, .018), (r * 1.1, .018), (r * 1.12, 0)], 'chrome', 48), cx, -.002, z + h / 2, rx=TURN); A(ball(r * .22, 'lacquer', 24, .5), cx, -.01, z + h / 2)
    inner(T((x, y, .35)) @ RZ(turn), go)
def deck_(x, y, z):
    def go(): puff(.44, .09, .36, .02, 'lacquer', .008); A(lathe('platter', [(0, 0), (.15, 0), (.152, .012), (.148, .018), (0, .018)], 'chrome', 56), -.04, .18, .09); A(lathe('disc', [(0, .019), (.146, .019)], 'bakelite', 56), -.04, .18, .0905); A(lathe('label', [(0, .0195), (.05, .0195)], 'pinky', 32), -.04, .18, .0905); A(line([(.17, .29, .14), (.17, .16, .145), (.1, .08, .115)], .005, 'chrome', 8)); A(lathe('post', [(0, 0), (.025, 0), (.022, .05), (0, .05)], 'chrome', 20), .17, .29, .09); unlit(A(ball(.006, 'led red', 8), -.19, .02, .095))
    inner(T((x, y, z)), go)
def stage():
    B((-HALF, 11, 0), (HALF, DEEP, .35), 'lacquer', .01); A(line([(-HALF, 10.995, .345), (HALF, 10.995, .345)], .012, 'chrome', 6)); B((-.75, 10.65, 0), (.75, 11, .175), 'lacquer', .01); A(line([(-.75, 10.645, .17), (.75, 10.645, .17)], .01, 'chrome', 6)); unlit(rod((-HALF + .1, 10.985, .28), (-.9, 10.985, .28), .006, 'neon pink', n=8)); unlit(rod((.9, 10.985, .28), (HALF - .1, 10.985, .28), .006, 'neon pink', n=8)); [light((x, 10.8, .3), 1.6, TINT['pink'], .1) for x in (-3.4, -1.8, 1.8, 3.4)]
    def desk():
        n = 21; [B((-1.15 + 2.3 * i / n, -.035 * math.sin(math.pi * (i + .5) / n) * 4, 0), (-1.15 + 2.3 * (i + .82) / n, .02, .98), 'lacquer' if i % 3 else 'chrome', .006) for i in range(n)]; A(flat([[(-1.25, .6), (-1.25, -.03)] + [(-1.25 + 2.5 * i / 20, -.03 - .17 * math.sin(math.pi * i / 20)) for i in range(1, 20)] + [(1.25, -.03), (1.25, .6)]], .04, 'lacquer'), 0, 0, 1.0); deck_(-.82, .1, 1.02); deck_(.82, .1, 1.02); good('house', 0, .1, 1.02, .3, 0, 2, (1, .9, .96), 360, (.1, -1.0, 1.8), 32)
        A(line([(1.12, -.02, 1.02), (1.16, -.06, 1.06), (1.2, -.03, .9)], .008, 'bakelite', 6)); inner(T((1.1, -.1, .84)) @ RY(.1), lambda: (A(line(arc(0, .0, .085, 10, 170, 20), .009, 'lacquer', 8)), [A(lathe('ear', [(0, -.02), (.042, -.02), (.045, 0), (.042, .02), (0, .02)], 'rose velvet', 24), s * .085, 0, -.01, ry=TURN) for s in (-1, 1)])); crate(-1.65, .1, 0, .42, .36, .34, .15); [B((-1.82 + .028 * i, -.03, .05), (-1.808 + .028 * i, .26, .36), str(c), .001) for i, c in enumerate(['pinky', 'lilac', 'creamy', 'plum', 'skyblue', 'butter', 'bakelite', 'coral', 'creamy', 'lilac', 'pinky'])]
    inner(T((0, 11.85, .35)), desk); stack(-2.35, 13.1, .0) if 0 else None; stack(3.9, 12.4, -.32); stack(2.75, 12.95, -.12)
def singer():
    """a round stand of its own, one lamp, and nobody at the microphone"""
    x, y, z = -3.45, 12.35, .35; A(lathe('round', [(0, 0), (.95, 0), (.95, .17), (.93, .18), (0, .18)], 'lacquer', 64), x, y, z); A(line([(x + .953 * math.cos(a), y + .953 * math.sin(a), z + .165) for a in np.linspace(0, 6.2832, 60)], .01, 'chrome', 6)); z += .18
    folds(-HALF + .1, -2.25, .37, HIGH - .4, 13.75, 'drape', 13, .07); rod((x + .42, y - .25, z), (x + .42, y - .25, z + 1.38), .011, 'chrome', n=12); A(lathe('foot', [(0, 0), (.15, 0), (.15, .012), (.02, .03), (0, .03)], 'chrome', 32), x + .42, y - .25, z); inner(T((x + .42, y - .25, z + 1.38)) @ RX(.5), lambda: (A(lathe('mic', [(0, -.01), (.02, -.01), (.024, .05), (.04, .06), (.046, .09), (.046, .14), (.036, .165), (0, .175)], 'chrome', 28)), [A(line([(.047 * math.cos(a), .047 * math.sin(a), .065), (.049 * math.cos(a), .049 * math.sin(a), .12), (.03 * math.cos(a), .03 * math.sin(a), .17)], .003, 'bakelite', 5)) for a in np.linspace(0, 6.28, 9)[:-1]])); A(line([(x + .42, y - .22, z + 1.36), (x + .48, y - .1, z + .7), (x + .35, y + .05, z + .03), (x + .0, y + .35, z + .012), (x - .5, y + .1, z + .012), (x - .2, y - .5, z + .012)], .006, 'bakelite', 6))
    rod((x - .22, y, z), (x - .22, y, z + .82), .028, 'chrome'); A(lathe('foot', [(0, 0), (.22, 0), (.22, .014), (.04, .04), (0, .04)], 'chrome', 40), x - .22, y, z); B((x - .22 - .45, y - .1, z + .82), (x - .22 + .45, y + .2, z + .845), 'lacquer', .008); good('harmonizer', x - .22, y - .03, z + .846, .3, .28, 3, (1, .9, .94), 420, (.5, -1.3, 1.9), 26); beam((x + .9, y - 1.6, HIGH - .35), (x + .3, y - .1, z + .9), 1100, (1, .84, .88), 28, .03)
def mop():
    def go(): A(lathe('bucket', [(0, 0), (.13, 0), (.17, .3), (.18, .3), (.18, .315), (.16, .31), (.125, .012), (0, .012)], 'yellow bucket', 32)); A(line([(-.175, 0, .3), (-.12, 0, .44), (.12, 0, .44), (.175, 0, .3)], .004, 'steel', 6)); rod((.02, 0, .14), (-.35, .28, 1.5), .012, 'crate z'); [A(line([(.0, .02, .24), (.04 * math.cos(a), .04 * math.sin(a), .2), (.1 * math.cos(a), .1 * math.sin(a), .1)], .009, 'mopgrey', 5)) for a in np.linspace(0, 6.28, 18)]
    inner(T((3.9, 2.3, 0)), go)
shell(); door(); floor_(); mirrorball(); booths(); inner(BAR, bar); stage(); singer(); mop()
def soft_(at, to, w, h, power, colour):
    """a broad soft lamp: black lacquer shows only what it mirrors"""
    d = bpy.data.lights.new('soft', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y, d.energy, d.color = w, h, power, colour; o = bpy.data.objects.new('soft', d); o.matrix_world = FRAME @ T(at) @ (Vector(at) - Vector(to)).to_track_quat('Z', 'Y').to_matrix().to_4x4(); scene.collection.objects.link(o)
soft_((-2.2, 4.4, 2.5), (-3.4, 4.62, .85), .9, .35, 9, (1, .62, .8)); soft_((0, 10.9, 3.1), (0, 11.95, 1.5), 1.3, .35, 12, (1, .75, .9)); soft_((-3.0, 10.6, 2.9), (-3.67, 12.3, 1.5), .9, .3, 10, (1, .75, .88))
