# Part of shops/orbit/make.py (run from there): the three makers' pockets, and what people who live up here have left about.
FW, BW, DP, HI = 2.18, 1.72, 3.2, 2.95          # a pocket: half its width in front and behind, how deep, how high
def room(floor, side, back, top, hi=HI):
    """four walls that come together a little towards the back"""
    Q_ = lambda n, v, m_: A(mesh(n, v, [(0, 1, 2, 3)], m_)); Q_('floor', [(-FW, -.06, .006), (FW, -.06, .006), (BW, DP, .006), (-BW, DP, .006)], floor); Q_('back', [(-BW, DP, 0), (BW, DP, 0), (BW, DP, hi), (-BW, DP, hi)], back); Q_('top', [(-FW, 0, hi), (-BW, DP, hi), (BW, DP, hi), (FW, 0, hi)], top); [Q_('side', [(s * FW, 0, 0), (s * BW, DP, 0), (s * BW, DP, hi), (s * FW, 0, hi)], side) for s in (-1, 1)]
def lip(mat, y=-.03): [B((s * FW - .05, y - .05, 0), (s * FW + .05, .05, HI), mat, .012) for s in (-1, 1)]; B((-FW - .05, y - .05, HI - .05), (FW + .05, .05, HI + .05), mat, .012)
at_wall = lambda s, y, z=0: T((s * (FW + (BW - FW) * y / DP), y, z)) @ RZ(-s * (TURN - math.atan((FW - BW) / DP)))          # stands at a side wall, looking into the pocket; s: -1 left, 1 right

def trace(c, back, f, w=96, h=48, n=1, filled=False):
    """what stands on an instrument's screen: a fine grid and a line or two"""
    a = np.zeros((h, w, 3)) + hexes(back)[0]; a[::8] += .035; a[:, ::8] += .035; x = np.arange(w)
    for k in range(n):
        y = h / 2 + h * .36 * np.sin(x / w * 6.283 * f * (1 + k * .5) + k) * np.sin(x / w * math.pi) ** (1 + k); [a.__setitem__((slice(int(min(y[i], h / 2 if filled else y[i - 1])), int(max(y[i], h / 2 if filled else y[i - 1])) + 1), i), hexes(c)[0] * (1 - .45 * k)) for i in range(1, w) if not filled or i % 2]
    return np.clip(a, 0, 1)
OWN = {'vantis': ('#7fe0ff', '#04090e'), 'perigee': ('#ffab4a', '#120a04'), 'institut': ('#a8ffcf', '#04120c')}
def screen(i): c, b_ = OWN.get(WHO, OWN['vantis']); k = i % 5; return shown(f'{WHO}{k}', trace(c, b_, (3, 7, 2, 12, 5)[k], n=(2, 1, 3, 1, 2)[k], filled=k in (1, 3)), 1.7)

# ---------- Vantis Orbital: black glass, hairlines, things that hover ----------
FRAME, WHO = VANTIS, 'vantis'; room('gloss', 'obsidian', 'obsidian', 'dark'); lip('gloss')
hair = lambda *p, r=.0035, c=False, m_='hair': unlit(A(line([*p, p[0]] if c else p, r, m_, 6)))
tri = lambda x, z, r, y, up=1: [(x + r * math.sin(a), y, z + up * r * math.cos(a)) for a in (0, 2 * math.pi / 3, 4 * math.pi / 3)]
for i, r in enumerate((1.25, 1.17, .62)): hair(*tri(0, 1.5, r, DP - .03 - .01 * i), c=True, r=.006 if i == 0 else .003, m_='hair' if i != 1 else 'hair soft')
light((0, DP - .5, 1.5), 13, (.25, .66, 1), .4)
for s in (-1, 1): hair((s * (BW - .03), DP - .02, 0.02), (s * (BW - .03), DP - .02, HI - .02)); hair((s * (FW - .02), .05, .02), (s * (BW - .03), DP - .02, .02), m_='hair soft'); hair((s * (FW - .02), .05, HI - .02), (s * (BW - .03), DP - .02, HI - .02), m_='hair soft'); [hair((s * (FW + (BW - FW) * y / DP - .012), y, .4), (s * (FW + (BW - FW) * y / DP - .012), y, .4 + h), r=.002, m_='hair soft') for y, h in ((.8, 1.9), (1.0, 1.2), (1.1, .5), (2.3, 1.5), (2.4, 2.1))]
write('VANTIS ORBITAL', .17, 'hair soft', (0, -.085, 3.19), 'vantis', depth=.004)
def hovers(kind, x, y, z, turn=0, lean=.25, seed=0, power=40):
    """nothing holds it: a three-sided stone under it, and a line of light between"""
    w, h, d = size(kind); r = w * .36 + .08
    def go():
        p = [(r * math.sin(a), .05 - r * .8 * math.cos(a)) for a in (0, 2 * math.pi / 3, 4 * math.pi / 3)]; top = .42; A(mesh('stone', [(a * k_, b_ * k_, zz) for zz, k_ in ((0, .8), (top, 1)) for a, b_ in p], [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], 'gloss')); hair(*((a, b_, top + .003) for a, b_ in p), c=True, r=.003); hair((0, .05, top), (0, .05, z - .06), r=.0025, m_='hair soft'); [hair(*((a * k_, .05 + (b_ - .05) * k_, top + (z - .06 - top) * t) for a, b_ in p), c=True, r=.0016, m_='hair soft') for t, k_ in ((.35, .6), (.66, .32))]; light((0, -.05, top + .08), .5, (.4, .85, 1), .05)
    inner(T((x, y, 0)) @ RZ(turn), go); f = T((x, y, z + h / 2)) @ RZ(turn); d_ = bpy.data.lights.new('sky', 'AREA'); d_.energy = power * .22; d_.color = (.72, .9, 1); d_.shape = 'RECTANGLE'; d_.size, d_.size_y = w * 1.1, .3; q_ = bpy.data.objects.new('sky', d_); a_ = Vector((0, -.62, .78)); q_.matrix_world = FRAME @ f @ T(a_) @ a_.to_track_quat('Z', 'Y').to_matrix().to_4x4(); q_.visible_camera = False; scene.collection.objects.link(q_); return good(kind, x, y, z, lean, turn, seed, (.86, .95, 1), power, (.1, -.7, h / 2 + .8), 34)
hovers('tape', 0, 2.25, 1.12, 0, .16, 1, 52); hovers('video', -1.02, 1.6, 1.1, .55, .2, 2); hovers('drawpad', 1.05, 1.6, 1.0, -.55, .3, 3); hovers('pitch', -1.5, .55, 1.12, 1.0, .2, 4, 30); hovers('zap', 1.5, .55, 1.12, -1.0, .2, 5, 30); hovers('freeze', 0, .95, .84, 0, .75, 6, 30)

# ---------- Perigee: what the moon programme left behind ----------
FRAME, WHO = PERIGEE, 'perigee'; room('cargo dark', 'cargo', 'cargo dark', 'hull'); lip('cargo'); write('PERIGEE', .2, 'ivory', (0, -.085, 3.19), 'perigee')
def foil(w, h, at_, seed, rough=.045, mat='gold', **k):
    """gold foil, crumpled: small flat faces"""
    q = np.random.default_rng(seed); nx, ny = round(w / .055), round(h / .055); dz, dx, dy = q.uniform(-rough, 0, (nx + 1, ny + 1)), q.uniform(-.018, .018, (nx + 1, ny + 1)), q.uniform(-.018, .018, (nx + 1, ny + 1)); g = lambda i, j: (round(i * nx), round(j * ny)); me = sheet('foil', lambda u, v: ((u - .5) * w + dx[g(u, v)], dz[g(u, v)] + .05 * math.sin(u * 9 + v * 4 + seed), v * h + dy[g(u, v)]), nx, ny, mat); me.shade_flat(); return A(me, *at_, **k)
foil(2 * BW - .05, 2.5, (0, DP - .09, .35), 1); inner(at_wall(1, 1.75), foil, 2.3, 2.5, (0, -.04, .3), 2)
def strap(pts, w=.045, mat='strap'): pts = [Vector(p) for p in pts]; A(sheet('strap', lambda u, v: tuple(pts[min(round(v * (len(pts) - 1)), len(pts) - 1)] + Vector(((u - .5) * w, 0, 0))), 1, len(pts) - 1, mat))
def case(x, y, z, w, d, h, mat='cargo', turn=0, n=None, straps=2):
    """a cargo case with corners, ribs and straps round it"""
    def go():
        B((-w / 2, 0, 0), (w / 2, d, h), mat, .015); [B((s * w / 2 - .035 * (s > 0) - .005, -.008, zz), (s * w / 2 + .035 * (s < 0) + .005, .03, zz + .07), 'trim', .004) for s in (-1, 1) for zz in (-.0, h - .07)]; B((-w / 2 - .006, -.006, h * .72), (w / 2 + .006, d + .006, h * .74), 'dark', .001)
        for i in range(straps): x_ = (-.5 + (i + 1) / (straps + 1)) * w * 1.15; strap([(x_, d + .006, .0), (x_, d + .006, h + .006), (x_, -.008, h + .006), (x_, -.008, 0)]); B((x_ - .03, -.02, h * .5), (x_ + .03, -.006, h * .5 + .06), 'trim', .003)
        if n: write(n, min(.1, h * .24), 'ivory', (0, -.007, h * .36), 'perigee', depth=.003)
    inner(T((x, y, z)) @ RZ(turn), go)
case(-.1, 2.1, 0, 1.3, .7, .82, 'cargo', 0, '11'); good('space', -.08, 2.2, .83, .3, 0, 2, (1, .86, .62), 70)
case(-1.32, 1.05, 0, .95, .62, .84, 'panel', .75, '04'); good('chatter', -1.3, 1.12, .85, .3, .75, 5, (1, .86, .62), 55)
case(-1.25, 2.45, 0, .8, .6, .6, 'cargo dark', .2, '17', 1); case(-1.22, 2.5, .6, .66, .5, .45, 'pale', .05, '2', 1); case(-1.28, 2.5, 1.05, .5, .4, .34, 'orange', .35, None, 1)
case(1.3, 2.6, 0, .6, .5, .55, 'panel', -.2, '8', 1); case(1.66, .32, 0, .6, .6, .5, 'cargo', -1.2, '23', 2); case(1.7, .36, .5, .46, .46, .3, 'pale', -1.4, None, 1)
def net(x0, x1, z0, z1, y, seed=0):
    """a cargo net over what lies behind it"""
    q = np.random.default_rng(seed); bulge = lambda u, v: y - .16 * math.sin(u * math.pi) * math.sin(v * math.pi) ** .7 + .02 * math.sin(u * 11 + v * 7); pt = lambda u, v: (x0 + (x1 - x0) * u, bulge(u, v), z0 + (z1 - z0) * v); n = 9
    for i in range(-n, n + 1):
        for s in (1, -1):
            p = [(i / n + t, t if s > 0 else 1 - t) for t in np.linspace(0, 1, 26)]; p = [pt(*k) for k in p if 0 <= k[0] <= 1]
            if len(p) > 1: A(line(p, .005, 'netting', 5))
    for v in (0, 1): A(line([pt(u, v) for u in np.linspace(0, 1, 20)], .011, 'strap', 6))
net(-1.72, -.8, .05, 1.5, 2.36)
def bell(x, y, z, k=.5):
    """a rocket's nozzle, hung up as a lamp"""
    prof = [(.16, .62), (.12, .5), (.13, .44), (.24, .3), (.36, .14), (.43, 0)]; A(lathe('bell', [(r, zz) for r, zz in prof] + [(r - .012, zz) for r, zz in prof[::-1]], 'cargo dark', 48), x, y, z, s=k * 1.4); [A(line([(math.cos(a) * r, math.sin(a) * r, zz) for a in np.linspace(0, 6.283, 40)], .012, 'trim', 6), x, y, z, s=k * 1.4) for r, zz in ((.15, .47), (.3, .22), (.4, .06))]; rod((x, y, z + .6 * k * 1.4), (x, y, HI), .012, 'rubber'); unlit(A(ball(.05, 'warm lamp', 16), x, y, z + .2)); beam((x, y, z + .16), (x, y + .2, 0), 210, (1, .72, .38), 110, .05); light((x, y, z + .1), 9, (1, .68, .34), .1)
bell(-.35, 1.15, 2.05)
def suit(x, y, turn=0):
    """an old moon suit on its hook, a little slumped"""
    def go():
        rod((0, .16, 2.1), (0, -.02, 2.0), .014, 'trim'); A(lathe('ring', [(.15, 0), (.17, .02), (.17, .05), (.14, .06)], 'red ink', 32), 0, 0, 1.58); A(ball(.19, 'suit', 32, 1), 0, 0, 1.78); A(ball(.17, 'visor', 28, .86), 0, -.055, 1.78); puff(.56, .66, .3, .12, 'suit', .06, (0, -.15, .94)); puff(.3, .2, .05, .02, 'panel', .01, (0, -.19, 1.2)); [A(lathe('tap', [(0, 0), (.022, 0), (.02, .03), (0, .03)], c, 16), x_, -.19, 1.3, rx=TURN) for x_, c in ((-.08, 'red ink'), (0, 'trim'), (.08, 'orange'))]
        for s in (-1, 1): A(line([(s * .27, 0, 1.5), (s * .37, 0, 1.3), (s * .38, -.03, 1.08), (s * .34, -.07, .9)], lambda t: .1 - .03 * t + .008 * math.sin(t * 34), 'suit', 18)); A(lathe('cuff', [(.07, 0), (.078, .01), (.078, .04), (.07, .05)], 'red ink', 20), s * .34, -.07, .87); A(ball(.07, 'panel', 16, 1.2), s * .335, -.08, .8); A(line([(s * .14, 0, 1.0), (s * .17, -.02, .7), (s * .16, 0, .4), (s * .17, -.01, .16)], lambda t: .135 - .03 * t + .009 * math.sin(t * 40), 'suit', 18)); puff(.17, .13, .32, .05, 'panel', .025, (s * .17, -.16, .03))
        A(line([(.1, -.18, 1.24), (.3, -.32, 1.1), (.28, -.25, .8), (.12, -.17, .98)], .016, 'rubber', 8)); pane(.12, .08, inked('patch', np.where(((np.indices((8, 12)) - np.array([[[3.5]], [[5.5]]])) ** 2).sum(0)[..., None] < 11, hexes('#e8772a'), hexes('#26343a'))), (-.17, -.158, 1.42))
    inner(at_wall(1, 1.55) @ T((0, -.3, .02)) @ RZ(.6), go); beam((1.1, .3, 2.7), (1.6, 1.5, 1.3), 14, (1, .84, .62), 44)
suit(0, 0)
def desk_keys(x, y, z, turn):
    def go():
        B((-.3, 0, 0), (.3, .3, .05), 'cargo', .01); [B((-.26 + .075 * i, .04 + .08 * j, .05), (-.2 + .075 * i, .1 + .08 * j, .075), 'orange' if (i, j) == (6, 0) else 'ivory', .008) for i in range(7) for j in range(3)]
    inner(T((x, y, z)) @ RZ(turn) @ RX(.2), go)
desk_keys(1.6, .22, .8, -1.2)
for i, (x, c) in enumerate(((-.9, 'visor'), (.0, 'pale'), (.85, 'orange'))): A(ball(.15, c, 28, .95), x, DP - .4, 2.47); i or None
B((-1.3, DP - .6, 2.28), (1.3, DP - .1, 2.31), 'trim', .004); leds(-1.2, 1.2, DP - .605, 2.295, 15, 4, .007)
coil(1.0, .3, .01, .17, 'orange', 7, 3); A(line([(.95, .2, .02), (.5, -.3, .015), (-.1, -.5, .015), (-.6, -.2, .015), (-1.0, .7, .02)], .013, 'rubber', 7))

# ---------- Institut K: a laboratory too small for all it measures ----------
FRAME, WHO = INSTITUT, 'institut'; room('vinyl grey', 'enamel deep', 'enamel deep', 'hull') if 'vinyl grey' in M else (cloth('vinyl grey', '#ffffff', 0, .3, checks('vinyl grey', '#6f7c76', '#9aa59d')), room('vinyl grey', 'enamel deep', 'enamel deep', 'hull')); lip('enamel pale'); write('INSTITUT K', .2, 'red ink', (0, -.085, 3.19), 'institut'); B((-1.1, -.07, 3.04), (1.1, -.02, 3.34), 'enamel pale', .01)
beam((0, -.75, 3.05), (0, -.06, 3.19), 8, (.92, 1, .95), 100)
for o_ in [o for o in scene.objects if o.type == 'MESH' and o.name.startswith('floor') and o.get('who') == 'institut']: uv = o_.data.uv_layers.new(name='pattern') if 'pattern' not in o_.data.uv_layers else o_.data.uv_layers['pattern']; [setattr(uv.data[l.index], 'uv', (o_.data.vertices[l.vertex_index].co.x / 1.6, o_.data.vertices[l.vertex_index].co.y / 1.6)) for l in o_.data.loops]
LABELS = [inked(f'label{i}', np.pad(script(3, '#23302f', '#efe9d6', 40 + i, False), ((1, 1), (2, 2), (0, 0)), constant_values=.9)) for i in range(7)]
def drawers(x, y, z, w, h, d, nx, nz, seed=0, turn=0):
    """small drawers, each with a card in somebody's hand"""
    q = np.random.default_rng(seed)
    def go():
        B((-w / 2, .01, 0), (w / 2, d, h), 'enamel pale', .01); a, b_ = w / nx, h / nz
        for i in range(nx):
            for j in range(nz): pull = .09 * (q.random() < .05); x_, z_ = -w / 2 + a * (i + .5), b_ * (j + .5); B((x_ - a * .46, -pull - .006, z_ - b_ * .44), (x_ + a * .46, .02, z_ + b_ * .44), 'enamel pale', .004); pane(a * .5, b_ * .3, LABELS[int(q.integers(7))], (x_, -pull - .008, z_ + b_ * .14)); A(ball(min(a, b_) * .07, 'trim', 12), x_, -pull - .014, z_ - b_ * .2)
    inner(T((x, y, z)) @ RZ(turn), go)
drawers(0, 2.3, 0, 2.9, .84, .85, 9, 5, 1); B((-1.5, 2.22, .84), (1.5, 3.18, .88), 'ink green', .006); good('cassette', -.1, 2.5, .885, .3, 0, 2, (.95, 1, .94), 30)
good('env', -1.02, 2.5, .885, .3, .25, 7, (.95, 1, .94), 14, wide=40)
inner(at_wall(1, 1.25), lambda: (drawers(0, -.62, 0, 1.5, .84, .6, 5, 5, 2), B((-.78, -.68, .84), (.78, -.02, .88), 'ink green', .006), good('singer', 0, -.5, .885, .3, 0, 1, (.95, 1, .94), 24)))
inner(at_wall(-1, 1.15), lambda: (drawers(0, -.6, 0, 1.4, .84, .58, 5, 5, 3), B((-.73, -.66, .84), (.73, -.02, .88), 'ink green', .006), good('lfo', -.32, -.48, .885, .3, .1, 3, (.95, 1, .94), 13, wide=40), good('follow', .32, -.48, .885, .3, -.1, 8, (.95, 1, .94), 13, wide=40)))
def dial(x, z, r, at, y=-.02, lit=True):
    """a needle meter, its scale drawn with a ruler"""
    A(lathe('dial', [(0, .0), (r, .0), (r, .05), (r * .93, .06), (r * .9, .03), (0, .03)], 'ink green', 40), x, y, z, rx=TURN); A(lathe('scale', [(0, .032), (r * .88, .032)], 'dial face' if lit else 'ivory', 40), x, y, z, rx=TURN); a = lambda t: math.radians(140 - 100 * t); [rod((x + r * .62 * math.cos(a(i / 10)), y - .035, z - r * .2 + r * .9 * math.sin(a(i / 10)) * .9), (x + r * (.72 + .06 * (i % 5 == 0)) * math.cos(a(i / 10)), y - .035, z - r * .2 + r * (1.0 + .07 * (i % 5 == 0)) * math.sin(a(i / 10)) * .9), .0022, 'ink green', n=5) for i in range(11)]
    rod((x, y - .04, z - r * .3), (x + r * .66 * math.cos(a(at)), y - .04, z - r * .2 + r * .85 * math.sin(a(at))), .003, 'red ink', .0015, 6)['needle'] = 1; A(ball(r * .08, 'ink green', 12), x, y - .04, z - r * .3)
glow('dial face', '#ffe9b8', .55)
def shelf_of(z, x0, x1, y, seed, what):
    q = np.random.default_rng(seed); B((x0, y, z - .02), (x1, y + .3, z), 'enamel pale', .003); x = x0 + .08
    while x < x1 - .1:
        k = str(q.choice(what))
        if k == 'flask': r = q.uniform(.04, .07); c = str(q.choice(['glass', 'green glass'])); A(lathe('flask', [(0, 0), (r, 0), (r * 1.02, .01), (r * .35, r * 2), (r * .3, r * 3), (r * .36, r * 3.05)], c, 24), x + r, y + .14, z); A(lathe('in', [(0, .004), (r * .93, .006), (r * .6, r * .95), (0, r * .95)], str(q.choice(['orange', 'tea', 'leaf', 'red ink'])), 20), x + r, y + .14, z); w = 2 * r
        elif k == 'reel': r = .11; [A(lathe('reel', [(.02, -.008), (r, -.008), (r, -.004), (.02, -.004)], 'trim', 36), x + .05 + s, y + .14, z + r, ry=TURN) for s in (0, .028)]; A(lathe('tape', [(.02, -.0), (r * .8, -.0), (r * .8, .018), (.02, .018)], 'tea', 30), x + .05, y + .14, z + r, ry=TURN); w = .09
        elif k == 'books':
            w = 0
            for _ in range(int(q.integers(4, 9))): t = q.uniform(.02, .045); h = q.uniform(.17, .25); B((x + w, y + .06, z), (x + w + t - .002, y + .24, z + h), str(q.choice(['red ink', 'ink green', 'ivory', 'enamel deep', 'curtain', 'tea'])), .002); w += t
        elif k == 'box': w = q.uniform(.14, .2); h = q.uniform(.13, .2); B((x, y + .05, z), (x + w, y + .25, z + h), 'ivory', .003); pane(w * .6, h * .3, LABELS[int(q.integers(7))], (x + w / 2, y + .048, z + h * .6))
        else: w = .24; B((x, y + .05, z), (x + w, y + .26, z + .2), 'enamel pale', .008); inner(T((x + w / 2, y + .05, z + .11)), dial, 0, 0, .075, q.uniform(.2, .8), -.0)
        x += w + q.uniform(.02, .07)
for i, z in enumerate((1.72, 2.1, 2.48)): shelf_of(z, -1.5, 1.5, DP - .34, 21 + i, ['flask', 'reel', 'books', 'box', 'meter', 'meter', 'reel'])
unlit(A(box('tube', (-1.2, DP - .4, 1.672), (1.2, DP - .375, 1.69), 'lab tube'))); [light((x, DP - .46, 1.63), 2.6, (.88, 1, .93), .1) for x in (-.9, 0, .9)]
for i, (y, z, r) in enumerate(((.55, 1.9, .16), (.55, 2.35, .16), (1.0, 2.12, .22), (1.5, 1.9, .16), (1.5, 2.35, .16), (1.95, 2.12, .2))): [inner(at_wall(s, y), dial, 0, z, r, (.3 + .17 * i + .3 * (s > 0)) % 1) for s in (-1, 1)]
def anglepoise(x, y, z, turn=0):
    def go(): A(lathe('foot', [(0, 0), (.1, 0), (.1, .02), (.03, .035), (0, .035)], 'red ink', 32), 0, 0, 0); rod((0, 0, .03), (-.2, .0, .42), .009, 'trim'); rod((-.2, 0, .42), (.16, -.05, .68), .009, 'trim'); A(ball(.02, 'red ink', 12), -.2, 0, .42); A(lathe('shade', [(.02, .1), (.035, .08), (.095, -.02), (.09, -.02), (.03, .075)], 'red ink', 32), .2, -.06, .62, ry=-.5); unlit(A(ball(.026, 'warm lamp', 14), .2, -.06, .63)); beam((.21, -.06, .6), (.34, -.1, 0), 15, (1, .8, .52), 100, .03)
    inner(T((x, y, z)) @ RZ(turn), go)
anglepoise(.78, 2.75, .88); [pane(.13, .18, LABELS[i], (.95 + .1 * i, 2.52 + .1 * i, .884 + .001 * i), rx=-TURN, rz=.3 * i - .2) for i in range(3)]; A(lathe('cup', [(0, 0), (.035, 0), (.038, .09), (.034, .09), (.032, .01), (0, .008)], 'ivory', 24), .62, 2.48, .88)
A(lathe('stool', [(0, .55), (.17, .55), (.18, .57), (.17, .6), (0, .605)], 'red ink', 36), .75, 1.35, 0); [rod((.75 + .05 * math.cos(a), 1.35 + .05 * math.sin(a), .55), (.75 + .22 * math.cos(a), 1.35 + .22 * math.sin(a), 0), .012, 'trim') for a in (.4, 1.97, 3.54, 5.1)]

# ---------- people live here ----------
WHO = 'deck'; FRAME = Matrix()
def plant(k=1, seed=0):
    q = np.random.default_rng(seed); A(lathe('pot', [(0, 0), (.08, 0), (.105, .15), (.115, .15), (.115, .175), (.095, .175), (.09, .14), (0, .14)], 'terracotta', 32)); A(lathe('soil', [(0, .15), (.095, .15)], 'soil', 24))
    for i in range(26):
        a, l, up = i * 2.4, q.uniform(.16, .36), q.uniform(.25, 1.1); w = l * .17; d, s = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0)); c = lambda t: d * (l * t * .8 + .01) + Vector((0, 0, .15 + l * up * math.sin(t * 2.0) * .9)); A(sheet('leaf', lambda u, v: tuple(c(v) + s * (u - .5) * 2 * w * math.sin(min(v * 1.05 + .04, 1) * math.pi) ** .8 + Vector((0, 0, -abs(u - .5) * w * .5))), 4, 9, 'leaf'), s=k)
def growing():
    plant(1.0, 3); inner(T((.36, .02, 0)), plant, .7, 5); rod((-.2, .06, 0), (-.2, .06, .74), .01, 'trim'); rod((-.2, .06, .74), (.45, .02, .74), .01, 'trim'); B((-.12, -.03, .7), (.5, .07, .73), 'hull', .008); unlit(B((-.1, -.02, .695), (.48, .06, .7), 'grow lamp', 0)); [light((x, .02, .66), 1.6, (1, .6, .82), .06) for x in (0, .36)]
inner(glass(-22.6, 16.3) @ T((0, 0, .635)), growing)
def mug():
    """weightless by a hair: it pulls at its string"""
    def go(): A(lathe('mug', [(0, 0), (.04, 0), (.043, .005), (.043, .1), (.038, .1), (.038, .012), (0, .01)], 'mug', 32)); A(line([(.042, 0, .08), (.075, 0, .075), (.078, 0, .04), (.042, 0, .025)], .006, 'mug', 8))
    inner(T((0, -.16, .62)) @ RY(.55) @ RX(-.3), go); A(line([(.06, -.16, .62), (.11, -.12, .45), (.05, -.05, .25), (.1, .0, .02), (.1, .0, 0)], .0035, 'strap', 6)); A(ball(.013, 'trim', 12), .1, 0, 0); [A(ball(r, 'tea', 20), *p) for r, p in ((.022, (.13, -.2, .78)), (.011, (.17, -.22, .84)), (.007, (.1, -.18, .87)))]
HANG = 1; inner(glass(-18.4, 16.3) @ T((0, 0, .635)), mug); HANG = 0; PIVOTS[1] = glass(-18.4, 16.3) @ Vector((.1, 0, .635)); beam(P(15.5, -18.6, 2.5), P(16.15, -18.4, 1.3), 16, (1, .85, .65), 30)
def telescope():
    [rod((0, 0, 1.2), (.42 * math.cos(a), .42 * math.sin(a), 0), .016, 'brass', .012) for a in (.5, 2.6, 4.7)]; A(ball(.05, 'brass', 16), 0, 0, 1.22); rod((-.02, -.42, 1.13), (.02, .1, 1.33), .038, 'brass', .045, 24); rod((.02, .1, 1.33), (.05, .5, 1.48), .055, 'pale', .06, 28); rod((.05, .5, 1.48), (.055, .54, 1.495), .068, 'brass', .068, 28); rod((-.025, -.5, 1.1), (-.02, -.42, 1.13), .022, 'dark', n=16)
inner(glass(9, 15.35), telescope)
def seat(w=2.2):
    B((-w / 2, -.5, .3), (w / 2, -.06, .36), 'hull', .01); [puff(w / 3 - .02, .11, .46, .04, 'seat', .025, ((i - 1) * w / 3, -.52, .36)) for i in range(3)]; [B((s * w * .4 - .03, -.45, 0), (s * w * .4 + .03, -.1, .3), 'trim', .006) for s in (-1, 1)]; B((.5, -.4, .472), (.68, -.2, .495), 'red ink', .003, rz=0); inner(T((.62, -.32, .495)) @ RZ(.4), B, (-.08, -.1, 0), (.08, .1, .02), 'ivory', .002)
    A(sheet('throw', lambda u, v: (-.85 + .5 * u + .02 * math.sin(v * 9), -.06 - .5 * min(v * 1.5, 1) - .012 * (v > .66), .482 + .008 * math.sin(u * 14) - .38 * max(v - .667, 0) * 1.1), 20, 24, 'blanket'))
inner(glass(25, 16.2), seat)
def bunk():
    """a bed in the wall, its curtain half drawn"""
    w, h = 2.0, 1.25; z = .55; Q_ = lambda v, m_: A(mesh('wall', v, [(0, 1, 2, 3)], m_)); x0, x1 = -w / 2, w / 2
    Q_([(x0, .95, z), (x1, .95, z), (x1, .95, z + h), (x0, .95, z + h)], 'pale'); Q_([(x0, 0, z), (x1, 0, z), (x1, .95, z), (x0, .95, z)], 'hull'); Q_([(x0, 0, z + h), (x0, .95, z + h), (x1, .95, z + h), (x1, 0, z + h)], 'hull'); [Q_([(x, 0, z), (x, .95, z), (x, .95, z + h), (x, 0, z + h)], 'pale') for x in (x0, x1)]
    B((-1.15, -.05, 0), (1.15, .0, z), 'hull', .01); B((-1.15, -.05, z + h), (1.15, 0, 3.0), 'hull', .01); [B((s * 1.15 - .15 * (s > 0), -.05, z), (s * 1.15 + .15 * (s < 0), 0, z + h), 'hull', .01) for s in (-1, 1)]; [B((-.95 + .98 * i, -.065, .1), (-.03 + .98 * i, -.045, z - .08), 'panel', .01) for i in range(2)]; [rod((-.6 + .98 * i, -.08, .36), (-.38 + .98 * i, -.08, .36), .01, 'trim') for i in range(2)]
    puff(w - .04, .14, .9, .05, 'linen', .03, (0, .03, z)); puff(.42, .13, .55, .06, 'linen', .045, (x0 + .3, .2, z + .13)); A(sheet('blanket', lambda u, v: (x0 + .62 + (w - .7) * u, .04 + .87 * v, z + .17 + .05 * math.sin(u * 7 + 1.5 * math.sin(v * 5)) * math.sin(v * 3.1) + .05 * math.sin(v * 3.1) + .02 * math.sin(u * 23 + v * 9)), 50, 30, 'blanket')); A(sheet('over', lambda u, v: (x0 + .66 + .58 * u, .005 - .03 * math.sin(v * 3), z + .18 - (.3 + .05 * math.sin(u * 8)) * v + .012 * math.sin(u * 20)), 40, 10, 'blanket'))
    rod((-1.0, -.02, z + h - .04), (1.0, -.02, z + h - .04), .01, 'trim'); A(sheet('curtain', lambda u, v: (.28 + .74 * u, -.06 + .04 * math.sin(u * 40) * (.5 + .5 * v), z + h - .05 - (h + .04) * v), 90, 6, 'curtain')); unlit(A(ball(.03, 'warm lamp', 14), x0 + .14, .7, z + .88)); A(lathe('shade', [(.03, .08), (.08, -.02), (.075, -.02), (.025, .075)], 'orange', 28), x0 + .14, .7, z + .88); light((x0 + .2, .6, z + .8), 14, (1, .62, .3), .05); beam((.3, -1.0, 2.9), (.25, 0, 1.2), 16, (1, .74, .5), 75)
    for i, (x, zz, c) in enumerate(((-.5, 1.3, '#4f7f9a'), (-.28, 1.36, '#c98a4a'), (-.06, 1.28, '#5f8a4f'))): g = np.broadcast_to(hexes('#efe9d6'), (12, 10, 3)).copy(); g[1:9, 1:9] = hexes(c); g[5:9, 1:9] = hexes('#3a3f46'); g[3:6, 3 + i:5 + i] = hexes('#f0d9a8'); pane(.14, .17, inked(f'photo{i}', g), (x, .945, zz), ry=.08 * (i - 1))
    [puff(.1, .06, .25, .03, 'mug', .015, (x, -.42, .0), rz=r) for x, r in ((-.35, .15), (-.2, -.1))]
    for i in range(4): x = -.75 + .2 * i; A(sheet('sock', lambda u, v: (x + .06 * (u - .5) + (.07 * max(v - .6, 0) * 2.4), -.32 + .02 * math.cos(u * 6.28), 2.36 - .05 * math.sin((x + 1) * 1.57) - .2 * min(v, .8) - .03 * max(v - .8, 0)), 10, 10, ('mug', 'linen', 'seat', 'orange')[i]))
    A(line(sag((-1.15, -.32, 2.4), (1.1, -.32, 2.45), .08), .004, 'strap', 5))
FRAME = Matrix(); inner(glass(39.6, INNER) @ RZ(math.pi), bunk)
