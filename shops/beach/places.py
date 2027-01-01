# Part of shops/beach/make.py (run from there): the surf club, the milk bar, the ute, the pool, and who else is about.
def slide(w, h, text, mat, ink, maker, at_, turn=0, cap=.3):
    """a board somebody has painted words on"""
    inner(T(at_) @ RZ(turn), lambda: (B((-w / 2, 0, -h / 2), (w / 2, .03, h / 2), mat, .006), write(text, cap, ink, (0, -.002, 0), maker, wide=w * .9, depth=.004)))
def board(x, y, z, long, c, turn=0, lean=.12, stripe=None, flatly=False):
    """a surfboard, standing on its tail"""
    def go():
        half = lambda t: .27 * math.sin(math.pi * min(1, (t * .93 + .05))) ** .55; pts = [(half(t), long * t) for t in np.linspace(0, 1, 22)]; o = [(a, b_) for a, b_ in pts] + [(-a, b_) for a, b_ in pts[::-1]]; A(flat([o], .055, c), rx=0, bevel=.02)
        if stripe: A(flat([[(-.02, .05), (.02, .05), (.02, long * .96), (-.02, long * .96)]], .003, stripe), 0, 0, .0295)
    inner(T((x, y, z)) @ RZ(turn) @ (Matrix() if flatly else RX(TURN - lean)), go)
def caged(x, y, z, power=40, colour=(1, .66, .34)): A(lathe('shade', [(.02, .12), (.05, .1), (.17, .0), (.165, 0), (.045, .09)], 'zinc', 28), x, y, z); A(ball(.035, 'globe', 14), x, y, z + .01); rod((x, y, z + .1), (x, y, z + .5), .006, 'iron', n=6); light((x, y, z - .03), power, colour, .04)

# ---------- Sundvakt: the surf club ----------
FRAME, WHO = CLUB, 'sundvakt'; HI, DEEP = 3.25, 7.8
def club():
    up = lambda outline, holes, y, m_='render': A(flat([outline, *holes], .2, m_), 0, y, 0, 0, TURN); r = lambda a, b_, c, d: [(a, c), (b_, c), (b_, d), (a, d)]
    up([(-4, 0), (-1.95, 0), (-1.95, 2.7), (1.95, 2.7), (1.95, 0), (4, 0), (4, HI), (-4, HI)], [r(2.5, 3.5, 1.1, 2.1)], .1); up([(-4, 0), (-3.5, 0), (-3.5, 2.6), (-.35, 2.6), (-.35, 0), (.35, 0), (.35, 2.6), (3.5, 2.6), (3.5, 0), (4, 0), (4, HI), (-4, HI)], [], DEEP)
    for s, holes in ((-1, []), (1, [r(1.0, 2.2, 1.55, 2.35), r(5.4, 6.6, 1.55, 2.35)])): A(flat([r(0, DEEP, 0, HI), *holes], .2, 'render'), s * 3.95, 0, 0, TURN, TURN)
    B((-4, 0, -.1), (4, DEEP, .03), 'slab', 0); wavy(-4.35, 4.35, -.55, DEEP + .6, HI + .02, HI + .3, 'zinc'); [B((-4, y, HI - .22), (4, y + .07, HI - .02), 'honey x') for y in np.arange(.9, 7.6, 1.1)]
    for x0, x1, low in ((-3.5, -.35, 1.25), (.35, 3.5, 1.95)):                         # the roller doors to the sea: not all the way up
        n = int((2.62 - low) / .075); [A(tube('slat', (x0, DEEP + .02, low + .04 + .075 * i), (x1, DEEP + .02, low + .04 + .075 * i), .036, .036, 'door tin', 10)) for i in range(n)]; B((x0, DEEP - .01, low - .03), (x1, DEEP + .05, low + .03), 'iron'); A(tube('roll', (x0, DEEP - .22, 2.78), (x1, DEEP - .22, 2.78), .17, .17, 'door tin', 20))
    A(tube('roll', (-1.95, .36, 2.9), (1.95, .36, 2.9), .2, .2, 'door tin', 20)); B((-1.95, -.02, 2.62), (1.95, .03, 2.7), 'iron')
    for s in (-1, 1): B((min(s * 4.0, s * 1.95), -.012, .0), (max(s * 4.0, s * 1.95), .0, .55), 'teal x', .002)
    slide(5.4, .5, 'SUNDVAKT', 'teal x', 'white', 'sundvakt', (0, -.05, 2.99), cap=.27); caged(-2.6, -.3, 2.55, 22); caged(2.7, -.3, 2.55, 26); [rod((s, .0, 2.95), (s, -.3, 2.95), .012, 'iron', n=6) for s in (-2.6, 2.7)]
    def tower():
        B((-1.5, 1.2, 0), (1.5, 3.9, .9), 'cream x'); [B((a, b_, .9), (a + .09, b_ + .09, 2.0), 'cream z') for a in (-1.5, -.45, .45, 1.41) for b_ in (1.2, 3.81)]; [B((a, 2.5, .9), (a + .09, 2.59, 2.0), 'cream z') for a in (-1.5, 1.41)]; B((-1.75, .9, 2.0), (1.75, 4.2, 2.12), 'zinc', .01); B((-1.46, 1.24, .92), (1.46, 3.86, 1.98), 'dark pane', 0); rod((0, 2.5, 2.1), (0, 2.5, 4.9), .025, 'white'); A(sheet('flag', lambda u, v: (.02 + .95 * u, 2.5 + .1 * u * math.sin(u * 7 + v), 4.2 + .6 * v - .12 * u), 24, 4, 'flag'))
    inner(T((-2.0, 1.6, HI + .1)), tower)
cloth('flag', '#ffffff', .4, image=woven('flag', np.where((np.arange(16) < 8)[:, None, None], hexes('#f2b81c')[0], hexes('#c8281c')[0]) * np.ones((16, 16, 1)))); material('dark pane', rgb('#0d1418'), .06); club()
def boat(x, y, z, k=1):
    """a surf boat on its trolley: both ends high, four oars laid in it"""
    def go():
        L_, W_ = 3.35, .78; wide = lambda u: W_ * (1 - abs(u) ** 2.6) ** .75 + .012; sheer = lambda u: .62 + .42 * abs(u) ** 2.3; keel = lambda u: .04 + .34 * abs(u) ** 4
        def hull(u, v): u = u * 2 - 1; a = (v * 2 - 1) * TURN; w, t, b_ = wide(u), sheer(u), keel(u); return (w * math.copysign(abs(math.sin(a)) ** .75, a), u * L_, t - (t - b_) * abs(math.cos(a)) ** .8)
        A(sheet('hull', hull, 60, 26, 'foamie')); A(sheet('hull', lambda u, v: tuple(Vector(hull(u, v)) * .975 + Vector((0, 0, .025))), 60, 26, 'honey y')); [A(line([(s * wide(u) * 1.0, u * L_, sheer(u)) for u in np.linspace(-1, 1, 50)], .026, 'surf red', 8)) for s in (-1, 1)]; [A(line([(s * (wide(u) + .004), u * L_, sheer(u) - .13) for u in np.linspace(-.97, .97, 50)], .03, 'navy', 6)) for s in (-1, 1)]
        [B((-wide(u) + .03, u * L_ - .11, sheer(u) - .2), (wide(u) - .03, u * L_ + .11, sheer(u) - .165), 'honey x') for u in (-.52, -.26, 0, .26, .52)]; [rod((.34 * s, -2.5, .72 + .02 * i), (.18 * s, 2.3, .82 + .02 * i), .022, 'honey y') for i, s in enumerate((-1, -.3, .4, 1))]; [A(box('blade', (-.075, 0, -.008), (.075, .6, .008), 'surf yellow'), .34 * s, -3.05, .71 + .02 * i) for i, s in enumerate((-1, -.3, .4, 1))]
    for yy in (-1.5, 1.4): B((x - .6, y + yy - .05, .3), (x + .6, y + yy + .05, .42), 'grey x'); [A(lathe('tyre', [(0, -.07), (.16, -.07), (.2, -.03), (.2, .03), (.16, .07), (0, .07)], 'rubber', 24), x + s * .66, y + yy, .2, ry=TURN) for s in (-1, 1)]
    inner(T((x, y, z)) @ Matrix.Scale(k, 4), go)
boat(-2.45, 3.95, .36)
for i, (c, s) in enumerate((('foamie', 'surf red'), ('surf yellow', 'navy'), ('foamie', 'navy'))): inner(T((-3.66 + .0, 1.0, 1.95 + .32 * i)) @ RY(.25), lambda: board(0, 0, 0, 3.1, c, 0, 0, s, True)); [B((-3.86, y, 1.9 + .32 * i), (-3.3, y + .04, 1.93 + .32 * i), 'iron') for y in (1.6, 3.3)]
def bench(x0, x1, y0, y1, h=.86):
    boards((x0, y0, h - .045), (x1, y1, h), 'x' if x1 - x0 > y1 - y0 else 'y', 4, 'honey', .008, .002); [B((x - .035, y - .035, 0), (x + .035, y + .035, h - .045), 'honey z') for x in (x0 + .08, x1 - .08) for y in (y0 + .08, y1 - .08)]; B((x0 + .05, y0 + .05, .2), (x1 - .05, y1 - .05, .23), 'grey x')
bench(-.75, 2.35, 4.35, 5.0); bench(3.15, 3.82, 1.5, 5.0, .9)
good('nebula', .0, 4.62, .87, .22, .10, 1, (1, .88, .7), 30); good('blip', .92, 4.62, .87, .18, 0, 2, (1, .88, .7), 34); good('delay', 1.8, 4.62, .87, .22, -.12, 3, (1, .88, .7), 30); good('repeat', 3.45, 2.1, .91, .22, -TURN + .1, 4, (1, .88, .7), 26, (.1, -.7, .9)); good('trem', 3.45, 3.3, .91, .22, -TURN, 5, (1, .88, .7), 24, (.1, -.7, .9))
def honours(x, y, z, turn, seed):
    """the names of everybody who rowed: gold on dark wood"""
    q = np.random.default_rng(seed)
    def go():
        B((-.55, 0, -.72), (.55, .05, .72), 'honey z', .012); B((-.49, -.006, -.64), (.49, 0, .64), 'black z', 0); write('SUNDVAKT', .07, 'gold paint', (0, -.008, .52), 'sundvakt', depth=.003); [B((sx + .02, -.009, .38 - .052 * i), (sx + q.uniform(.2, .36), -.006, .394 - .052 * i), 'gold paint', 0) for sx in (-.44, .02) for i in range(19) if q.random() < .93]
    inner(T((x, y, z)) @ RZ(turn), go)
honours(3.84, 1.95, 2.25, -TURN, 1); honours(3.84, 3.25, 2.25, -TURN, 2)
for i, (z, c) in enumerate(((1.1, 'gold paint'), (1.0, 'chrome'), (1.14, 'gold paint'))): A(lathe('cup', [(0, 0), (.05, 0), (.045, .015), (.012, .04), (.012, .07), (.05, .11), (.062, .17), (.066, .2), (.06, .2), (.045, .12), (0, .09)], c, 24), 3.55, 4.35 + .2 * i, .9, s=.9 + .25 * (i % 2))
def reel(x, y, turn=0):
    """the old life line on its drum, a belt at the end of it"""
    def go():
        for s in (-1, 1): rod((s * .42, -.42, 0), (s * .42, 0, .95), .03, 'honey z'); rod((s * .42, .42, 0), (s * .42, 0, .95), .03, 'honey z'); rod((s * .42, -.3, .28), (s * .42, .3, .28), .02, 'honey y'); A(lathe('side', [(0, -.012), (.43, -.012), (.43, .012), (0, .012)], 'surf red', 40), s * .33, 0, .78, ry=TURN); A(lathe('ring', [(.3, -.014), (.35, -.014), (.35, .014), (.3, .014)], 'surf yellow', 40), s * .33, 0, .78, ry=TURN)
        A(lathe('line', [(0, -.31)] + [(.3 + .012 * (i % 2), -.31 + .0125 * i) for i in range(50)] + [(0, .31)], 'rope', 36), 0, 0, .78, ry=TURN); rod((-.5, 0, .78), (.5, 0, .78), .018, 'iron'); A(line([(0, -.3, .7), (.05, -.5, .35), (.1, -.62, .03), (.3, -.75, .02), (.2, -.95, .02), (-.05, -.8, .02)], .012, 'rope', 6))
    inner(T((x, y, .02)) @ RZ(turn), go)
reel(-3.05, -.95, .35); [rod((-.28 + .09 * i, DEEP - .2, .03), (-.2 + .05 * i, DEEP - .13, 2.5), .014, 'honey z') for i in range(5)]
for i, c in enumerate(('surf red', 'surf yellow', 'surf red')): A(line([(-.24 + .09 * i + .012 * math.sin(k * 3), DEEP - .2, 1.5 + .1 * k) for k in range(8)], lambda t: .05 - .02 * t, c, 10))
A(lathe('clock', [(0, 0), (.19, 0), (.2, .02), (.2, .05)], 'white', 40), 0, DEEP - .115, 2.72, rx=TURN); [rod((0, DEEP - .17, 2.72), (a, DEEP - .17, 2.72 + b_), .007, 'ink', n=6) for a, b_ in ((-.05, -.09), (.13, .06))]
for i in range(4): c = ('surf red', 'navy', 'rubber', 'surf yellow')[i]; [inner(T((-1.72 + .0, .55 + .32 * i + .12 * s, .033)) @ RZ(TURN + .2 * math.sin(i * 5 + s)), lambda: (A(flat([[(.045 * math.sin(a) * (1 + .15 * math.cos(a)), .13 * math.cos(a)) for a in np.linspace(0, 6.283, 20)[:-1]]], .018, c), 0, 0, .01), A(line([(-.04, .0, .02), (-.01, .05, .045), (0, .075, .02)], .006, 'rubber', 5)), A(line([(.04, .0, .02), (.01, .05, .045), (0, .075, .02)], .006, 'rubber', 5)))) for s in (0, 1)]
caged(-2.3, 3.0, 2.45, 34); caged(2.6, 2.4, 2.45, 18); [B((min(s * 3.84, s * 3.85), .3, .03), (max(s * 3.84, s * 3.85), DEEP - .1, 1.05), 'teal y', 0) for s in (-1, 1)]
inner(T((-3.55, .75, .03)), lambda: [crate(0, 0, .3 * i, .5, .38, .28, .1 * i) for i in range(2)])

# ---------- Kleinkram and Platinchen: the milk bar ----------
FRAME, WHO = MILK, 'kleinkram'; WIDE_, BACK, TOP = 3.3, 4.5, 2.9
glow('tubes', '#e2f3e6', 11)
def tube_light(x0, x1, y, z, power): unlit(A(tube('tube', (x0, y, z), (x1, y, z), .014, .014, 'tubes', 10))); B((x0 - .03, y - .05, z + .02), (x1 + .03, y + .05, z + .06), 'white'); area(((x0 + x1) / 2, y, z - .03), ((x0 + x1) / 2, y, 0), power, (.84, 1, .9), x1 - x0, .06)
def milkbar():
    r = lambda a, b_, c, d: [(a, c), (b_, c), (b_, d), (a, d)]; W_ = WIDE_
    for z in np.arange(0, .84, .14): [B((a, -.02 - .0, z), (b_, .1, z + .136), 'mintwood x', .004) for a, b_ in ((-W_, -.5), (.5, W_))]
    for z in np.arange(2.24, TOP, .14): B((-W_, -.02, z), (W_, .1, z + .136), 'mintwood x', .004)
    [B((x - .05, -.04, 0), (x + .05, .12, TOP), 'white') for x in (-W_ + .03, -.52, .52, W_ - .03)]; [B((a, -.05, z), (b_, .14, z + .06), 'white') for a, b_ in ((-W_, -.5), (.5, W_)) for z in (.84, 2.2)]; [B((x - .02, 0, .9), (x + .02, .05, 2.2), 'white') for x in (-1.9, 1.9)]
    [B((min(s * W_, s * (W_ - .12)), 0, 0), (max(s * W_, s * (W_ - .12)), BACK, TOP), 'cream y' if s < 0 else 'mintwood y', 0) for s in (-1, 1)]; B((-W_, BACK, 0), (W_, BACK + .12, TOP), 'cream x', 0); B((-W_ - .1, -.1, TOP), (W_ + .1, BACK + .3, TOP + .08), 'cream x', 0); wavy(-W_ - .2, W_ + .2, -.2, BACK + .4, TOP + .5, TOP + .12, 'zinc'); B((-W_, .1, -.05), (W_, BACK, .03), 'vinyl', 0); A(sheet('lino', lambda u, v: (-W_ + 2 * W_ * u, .05 + BACK * v, .034), 1, 1, 'vinyl', (3.3, 2.3)))
    wavy(-W_ - .15, W_ + .15, -2.0, 0, 2.62, 2.86, 'zinc'); [rod((x, -1.9, 0), (x, -1.9, 2.62), .035, 'white') for x in (-W_, -1.1, 1.1, W_)]; B((-W_ - .15, -2.04, 2.5), (W_ + .15, -1.99, 2.92), 'cream x'); write('KLEINKRAM', .2, 'surf red', (-1.35, -2.045, 2.71), 'kleinkram'); write('MILK BAR', .17, 'teal x', (1.75, -2.045, 2.71), 'nightjar')
    q = np.random.default_rng(4); cs = ('strip red', 'strip white', 'strip blue', 'strip yellow')
    for i in range(24):
        x = -.46 + .04 * i; 
        if 9 < i < 14: continue                                                          # somebody's just gone through
        sway = .05 * math.sin(i * 1.7) + (.12 if i in (9, 14) else 0) * (1 if i > 11 else -1); A(sheet('strip', lambda u, v: (x + .034 * u + sway * v * v, .06 + .03 * math.sin(v * 4 + i) * v, 2.18 - 2.05 * v), 1, 12, cs[i % 4]))
for n_, c_ in (('red', '#c8332a'), ('white', '#e8e4d8'), ('blue', '#2a6fa8'), ('yellow', '#e6b52a')): cloth('strip ' + n_, c_, .55, .4)
milkbar(); tube_light(-2.0, -.6, 2.6, 2.72, 13); tube_light(-1.2, 1.2, -1.0, 2.58, 7)
def drinks(x, y):
    """the fridge that hums all night"""
    B((x - .45, y, 0), (x + .45, y + .62, .2), 'white'); B((x - .45, y + .58, .2), (x + .45, y + .62, 2.0), 'frost'); [B((x + s * .45 - .03, y, .2), (x + s * .45 + .03, y + .62, 2.0), 'white') for s in (-1, 1)]; B((x - .48, y - .02, 1.95), (x + .48, y + .62, 2.25), 'surf red', .02); write('ICE COLD', .1, 'white', (x, y - .024, 2.1), 'nightjar'); pane(.8, 1.7, 'fridge', (x, y + .57, 1.07)); area((x, y + .1, 1.9), (x, y + .3, 0), 9, (.8, .93, 1), .7, .1); q = np.random.default_rng(6); light((x, y - .25, 1.1), 7, (.75, .9, 1), .3)
    for z in (.24, .6, .96, 1.32, 1.66):
        B((x - .42, y + .08, z - .012), (x + .42, y + .55, z), 'chrome', 0); c = ('drink red', 'drink green', 'drink gold', 'drink brown', 'drink white')[int(q.integers(5))]
        for i in range(10):
            if q.random() < .9: bottle(x - .38 + .084 * i, y + .14, z, .95, c if i < 5 else ('drink gold', 'drink red', 'drink green')[int(z * 10) % 3])
for n_, c_ in (('red', '#b8281e'), ('green', '#2f8a4a'), ('gold', '#d88a1e'), ('brown', '#4a2410'), ('white', '#e6ded0')): material('drink ' + n_, rgb(c_), .12)
drinks(2.55, 3.8); [B((1.2 + .0, 4.15, z), (2.0, 4.47, z + .025), 'white') for z in (1.15, 1.5, 1.85, 2.2)]
def sweets(x, y, z, c, k=1.0, seed=0):
    """a jar of them"""
    q = np.random.default_rng(seed); A(lathe('jar', [(0, 0), (.07, 0), (.078, .012), (.078, .17), (.06, .2), (.06, .21), (.055, .21), (.055, .198), (.073, .168), (.073, .014), (0, .008)], 'glass', 24), x, y, z, s=k); A(lathe('lid', [(0, .235), (.03, .235), (.066, .222), (.068, .205), (0, .205)], c if c != 'creamy' else 'coral', 24), x, y, z, s=k); [A(ball(.0125, c, 8), x + k * r_ * math.cos(a), y + k * r_ * math.sin(a), z + k * h_) for r_, a, h_ in zip(.06 * q.random(64) ** .5, q.uniform(0, 6.28, 64), np.sort(q.uniform(.02, .155, 64)))]
SWEET = ['coral', 'butter', 'mint', 'skyblue', 'creamy', 'pinky', 'lilac']
for j, z in enumerate((1.175, 1.525, 1.875)): [sweets(1.31 + .19 * i, 4.3, z, SWEET[(i + 2 * j) % 7], .95, i + 7 * j) for i in range(4)]
def counter(x0, x1, y):
    """a glass case to lean on, what's in it lit from inside"""
    B((x0, y, 0), (x1, y + .66, .42), 'mintwood x'); B((x0 - .02, y - .02, .42), (x1 + .02, y + .68, .46), 'chrome', .004); [B((x - .012, yy - .012, .46), (x + .012, yy + .012, 1.0), 'chrome', 0) for x in (x0, x1) for yy in (y, y + .66)]; [B((x0, yy - .012, .985), (x1, yy + .012, 1.005), 'chrome', 0) for yy in (y, y + .66)]; B((x0, y, 1.0), (x1, y + .66, 1.008), 'case glass', 0); B((x0, y + .64, .46), (x1, y + .66, 1.0), 'creamy', 0); unlit(A(tube('tube', (x0 + .05, y + .05, .965), (x1 - .05, y + .05, .965), .008, .008, 'tubes', 8))); area(((x0 + x1) / 2, y + .06, .95), ((x0 + x1) / 2, y + .4, .5), 15, (1, .97, .88), x1 - x0 - .1, .03)
N, L, b = nodes('case glass', (.95, 1, .98), .02); b.inputs['Alpha'].default_value = .12; b.inputs['Specular IOR Level'].default_value = .9
WHO = 'platinchen'; counter(-1.35, 1.35, 1.75)
for i, t in enumerate(('tinydrums', 'tinytune', 'tinybass', 'tinynoise', 'tinyfx')): good(t, -1.04 + .52 * i, 2.02, .475, .62, 0, i, (1, .95, .85), 9, (.0, -.5, .5), 60)
q = np.random.default_rng(9)
for i in range(150): c = SWEET[int(q.integers(7))]; A(ball(q.uniform(.011, .018), c, 8, q.choice([1, .6])), q.uniform(-1.28, 1.28), 1.80 + q.uniform(0, .15), .472 + q.uniform(0, .012))
write('PLATINCHEN', .1, 'gold paint', (0, 1.745, .22), 'platinchen'); WHO = 'kleinkram'
def pies(x, y, z):
    B((x - .22, y, z), (x + .22, y + .3, z + .04), 'chrome'); B((x - .22, y, z + .38), (x + .22, y + .3, z + .44), 'chrome'); [B((x + s * .215 - .008, yy, z), (x + s * .215 + .008, yy + .02, z + .4), 'chrome', 0) for s in (-1, 1) for yy in (y, y + .28)]; B((x - .2, y + .28, z + .04), (x + .2, y + .29, z + .38), 'pie', 0); light((x, y + .12, z + .32), 5, (1, .5, .18), .05); [A(lathe('pie', [(0, 0), (.045, 0), (.055, .03), (.05, .038), (0, .045)], 'crust', 20), x - .12 + .12 * i, y + .1 + .08 * (j % 2), z + .045 + .17 * j) for i in range(3) for j in range(2)]; B((x - .2, y + .02, z + .2), (x + .2, y + .28, z + .206), 'chrome', 0); write('PIES', .045, 'surf red', (x, y - .002, z + .41), 'nightjar', depth=.003)
material('crust', rgb('#b8742e'), .6); pies(1.05, 2.0, 1.01); sweets(.62, 2.1, 1.01, 'pinky', 1.1, 91); sweets(.42, 2.13, 1.01, 'mint', 1.1, 92); A(box('till', (-.19, 0, 0), (.19, .34, .2), 'putty'), -1.0, 2.0, 1.01, bevel=.02); inner(T((-1.0, 2.0, 1.2)) @ RX(.5), lambda: (B((-.17, .0, .0), (.17, .2, .03), 'creamy'), [B((-.14 + .05 * i, .02 + .045 * j, .03), (-.1 + .05 * i, .055 + .045 * j, .045), 'black plastic' if i < 5 else 'coral') for i in range(6) for j in range(4)]))
def pegs(x0, x1, z0, z1, y):
    """a board of hooks: where the tackle used to hang, and some of it still does"""
    B((x0, y - .02, z0), (x1, y, z1), 'pegboard', 0); [B((a - .02, y - .04, z0 - .03), (a + .02, y, z1 + .03), 'honey z') for a in (x0, x1)]; q = np.random.default_rng(3)
    for i in range(26):
        x, z = q.uniform(x0 + .1, x1 - .1), (z0 + .16 if i % 2 else z1 - .12) + q.uniform(-.06, .06); c = str(q.choice(['coral', 'butter', 'mint', 'skyblue', 'chrome', 'chrome'])); B((x - .045, y - .03, z - .1), (x + .045, y - .025, z + .06), 'card' if i % 3 else 'creamy', 0); A(ball(.014, c, 10, 2.0), x, y - .045, z - .02); A(line([(x, y - .045, z - .05), (x + .008, y - .045, z - .075), (x - .008, y - .045, z - .075)], .0016, 'chrome', 4))
material('pegboard', rgb('#9a7a50'), .8); pegs(-3.05, -1.5, 1.0, 2.5, BACK - .01)
for t, x, z in (('combine', -2.68, 1.78), ('split', -1.9, 1.78), ('scaler', -2.68, 1.3), ('tapper', -1.9, 1.3), ('world', -2.29, 1.57)): good(t, x, BACK - .16, z, .05, 0, 3, (1, .96, .86), 20, (.05, -.75, .6))
def freezer(x, y):
    B((x - .55, y, 0), (x + .55, y + .6, .82), 'white', .03); [B((x + a, y + .03, .82), (x + a + .52, y + .57, .845), 'frost', .006) for a in (-.53, .01)]; A(sheet('print', lambda u, v: (x - .45 + .9 * u, y - .004, .15 + .5 * v), 1, 1, inked('ices', ices())))
def ices(w=54, h=30):
    """a sign for ice creams, faded by many summers"""
    a = np.zeros((h, w, 3)) + hexes('#bfe0e0')[0]; yy, xx = np.mgrid[0:h, 0:w]
    for i, (c, d) in enumerate((('#e88a94', '#c9a070'), ('#f0d890', '#c9a070'), ('#b8d8a0', '#d8b080'), ('#8a5a48', '#c9a070'))): cx = 8 + 13 * i; k = (np.hypot(xx - cx, (yy - 10) * 1.05) < 4.6); a[k] = hexes(c)[0]; k = (np.abs(xx - cx) < (26 - yy) * .32) & (yy > 13) & (yy < 26); a[k] = hexes(d)[0]
    return a
def mural():
    """what the end wall has said for forty years"""
    write('MILK BAR', .46, 'faded', (0, -.001, 1.75), 'nightjar', depth=.002, wide=3.6); write('PIES   ICE   BAIT', .2, 'faded red', (0, -.001, 1.15), 'nightjar', depth=.002, wide=3.3)
material('faded', rgb('#3f8a86'), .8, .3, 3); material('faded red', rgb('#b06a58'), .8, .3, 3); inner(T((WIDE_, 2.25, 0)) @ RZ(TURN), mural)
freezer(-2.2, .25)
def chalk(x, z):
    """what it all costs, rubbed out and written over"""
    q = np.random.default_rng(21); B((x - .52, BACK - .05, z - .42), (x + .52, BACK - .01, z + .42), 'honey x'); B((x - .48, BACK - .058, z - .38), (x + .48, BACK - .05, z + .38), 'slate', 0); write('TODAY', .07, 'creamy', (x, BACK - .06, z + .29), 'nightjar', depth=.002)
    for i in range(6): zz = z + .16 - .09 * i; c = ('creamy', 'butter', 'pinky')[i % 3]; A(line([(x - .42 + .02 * k, BACK - .061, zz + q.uniform(-.014, .018)) for k in range(int(q.integers(14, 26)))], .003, c, 4)); A(line([(x + .28 + .02 * k, BACK - .061, zz + q.uniform(-.014, .018)) for k in range(6)], .003, 'creamy', 4))
material('slate', rgb('#1d2422'), .8); chalk(-.45, 1.95); B((-.95, 4.18, 1.2), (.1, 4.47, 1.225), 'white'); [A(box('packet', (-.045, 0, 0), (.045, .05, .15), SWEET[(i * 3) % 7]), -.88 + .1 * i, 4.28, 1.225, .1 * math.sin(i * 4)) for i in range(10)]
def outside():
    board(2.45, -.28, .03, 2.35, 'foamie', 0, .1, 'surf red'); board(2.95, -.3, .03, 2.0, 'skyblue', .05, .12); B((-2.9, -.62, .42), (-1.2, -.24, .46), 'honey x'); [B((x - .03, -.58, .03), (x + .03, -.28, .42), 'iron') for x in (-2.7, -1.4)]
    inner(T((-.95, -1.35, .02)) @ RZ(.35), lambda: ([inner(RX(s * .2) @ T((0, s * .0, 0)), lambda: B((-.3, s * .16 - .012, 0), (.3, s * .16 + .012, .95), 'black z')) for s in (-1, 1)], write('BAIT', .15, 'creamy', (0, -.042, .72), 'nightjar', lean=.2, wide=.5), write('ICE', .15, 'skyblue', (0, -.088, .49), 'nightjar', lean=.2, wide=.5), write('PIES', .15, 'butter', (0, -.134, .26), 'nightjar', lean=.2, wide=.5)))
    [B((1.0 + .01 * (i % 2), -.62, .03 + .035 * i), (1.38 + .01 * (i % 3), -.34, .06 + .035 * i), 'creamy' if i % 3 else 'card', .004) for i in range(9)]; A(line([(1.19, -.63, .03), (1.19, -.63, .36), (1.19, -.33, .36), (1.19, -.33, .03)], .004, 'rope', 5))
    bike(-2.2, -1.1, .12)
def bike(x, y, turn):
    def go():
        for xx in (-.52, .52): A(line([(xx + .33 * math.cos(a), 0, .34 + .33 * math.sin(a)) for a in np.linspace(0, 6.283, 40)], .014, 'rubber', 6)); [rod((xx, 0, .34), (xx + .32 * math.cos(a), 0, .34 + .32 * math.sin(a)), .0016, 'chrome', n=4) for a in np.arange(18) * .349]
        P = dict(a=(-.52, 0, .34), b=(-.06, 0, .32), c=(-.2, 0, .78), d=(.32, 0, .8), e=(.52, 0, .34), f=(.28, 0, .98)); [rod(P[i], P[j], .016, 'surf red') for i, j in ('ab', 'ac', 'bc', 'bd', 'cd', 'de', 'df')]; rod(P['c'], (-.23, 0, .9), .012, 'chrome'); A(ball(.11, 'leather', 14, .35), -.24, 0, .93); A(line([(.16, -.28, 1.0), (.26, -.2, 1.04), (.3, 0, 1.02), (.26, .2, 1.04), (.16, .28, 1.0)], .012, 'chrome', 8)); crate(.52, -.16, .78, .34, .3, .22)
    inner(T((x, y, .03)) @ RZ(turn) @ RX(-.16), go)
outside()

# ---------- Nightjar Hi-Fi: what stands on the back of the ute ----------
FRAME, WHO = UTE, 'nightjar'
def ute():
    body = [(-.25, .42), (-.25, 1.0), (1.28, 1.02), (2.3, .94), (2.42, .8), (2.44, .45), (2.16, .42)] + [(1.78 + .38 * math.cos(a), .38 + .38 * math.sin(a)) for a in np.linspace(.1, math.pi - .1, 12)] + [(1.34, .36), (-.25, .36)]; A(flat([body], 1.66, 'ute'), 0, .88, 0, 0, TURN, bevel=.035)
    lo, up = [(-.25, .08), (1.22, .08), (1.22, 1.68), (-.25, 1.68)], [(-.12, .2), (.78, .2), (.78, 1.56), (-.12, 1.56)]; A(mesh('cab', [(x, y, 1.0) for x, y in lo] + [(x, y, 1.5) for x, y in up], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'dark pane')); A(mesh('roof', [(x, y, z) for z, k in ((1.49, 0), (1.56, .03)) for x, y in up], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], 'ute'), bevel=.03); [rod((*lo[i], .99), (*up[i], 1.52), .032, 'ute') for i in range(4)]; rod((.42, .08, .99), (.38, .2, 1.52), .028, 'ute')
    boards((-2.5, .02, .74), (-.3, 1.74, .79), 'x', 9, 'grey'); [B((-2.5, y, .58), (-.3, y + .08, .74), 'iron') for y in (.5, 1.2)]; [B((-2.52, y - .02, .74), (-.3, y + .02, 1.0), 'ute', .006) for y in (1.76,)]; B((-2.54, 0, .64), (-2.5, 1.76, .8), 'iron')
    for x in (-1.5, 1.78): [A(lathe('tyre', [(0, -.09), (.19, -.09), (.2, -.07), (.31, -.09), (.335, -.06), (.335, .06), (.31, .09), (.2, .07), (0, .07)], 'rubber', 36), x, y, .335, rx=TURN) for y in (.13, 1.62)]; A(lathe('cap', [(0, .1), (.1, .095), (.17, .08), (.18, .06)], 'chrome', 30), x, .13, .335, rx=TURN)
    B((2.38, .0, .42), (2.52, 1.76, .54), 'chrome', .02); [A(lathe('lamp', [(0, .05), (.07, .03), (.085, 0), (.085, -.05)], 'frost', 24), 2.43, y, .72, ry=TURN) for y in (.28, 1.48)]; B((.05, .03, .72), (.18, .05, .74), 'chrome'); [A(line([(2.3 - .0, .05 + .0, .5), (1.25, .045, .52), (-.24, .045, .52)], .01, 'chrome', 6))]
ute()
def cone(x, y, z, r, c='black plastic'): A(lathe('cone', [(0, -.02), (r * .28, -.05), (r * .3, -.02), (r * .82, .05), (r * .9, .075), (r * .98, .06), (r * 1.0, .03), (r * 1.1, .03), (r * 1.1, 0)], c, 40), x, y, z, rx=TURN); [A(ball(.01, 'chrome', 6), x + r * 1.05 * math.cos(a), y - .033, z + r * 1.05 * math.sin(a)) for a in np.arange(8) * .785]
def cabinet(x, y, z, w, h, d, mat, what, trim='mustard'):
    """plywood, painted by hand, steel at its corners"""
    def go():
        B((-w / 2, 0, 0), (w / 2, d, h), f'{mat} x', .01); [B((a * (w / 2 - .05) - .05, -.006, b_ * (h - .1)), (a * (w / 2 - .05) + .05, .05, b_ * (h - .1) + .1), 'steel', .01) for a in (-1, 1) for b_ in (0, 1)]; [B((a, -.004, b_), (c, 0, e_), f'{trim} x', 0) for a, b_, c, e_ in ((-w / 2 + .1, .03, w / 2 - .1, .05), (-w / 2 + .1, h - .05, w / 2 - .1, h - .03))]
        if what == 'bass': cone(0, 0, h / 2, min(w, h) * .39)
        elif what == 'mids': [cone(s * w * .24, 0, h / 2, min(w * .22, h * .38)) for s in (-1, 1)]
        elif what == 'horn': A(mesh('horn', [(-w * .42, -.012, h * .16), (w * .42, -.012, h * .16), (w * .42, -.012, h * .84), (-w * .42, -.012, h * .84), (-.05, .2, h * .42), (.05, .2, h * .42), (.05, .2, h * .58), (-.05, .2, h * .58)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'black plastic'), 0, -.002)
        elif what == 'tops': [cone(-w * .36 + w * .18 * i, 0, h / 2, h * .3, 'steel') for i in range(5)]
    inner(T((x, y, z)), go)
for x in (-1.93, -.84): cabinet(x, .25, .8, 1.06, .98, .9, 'bottle', 'bass')
for x in (-1.93, -.84): cabinet(x, .27, 1.79, 1.06, .52, .7, 'red', 'mids')
cabinet(-1.93, .29, 2.32, 1.0, .36, .6, 'mustard', 'horn', 'red'); cabinet(-.84, .29, 2.32, 1.0, .36, .6, 'mustard', 'horn', 'red'); cabinet(-1.38, .32, 2.69, 1.5, .24, .4, 'bottle', 'tops')
for z, k, m_ in ((0, 'bass', 'red'), (.99, 'bass', 'bottle')): cabinet(-3.25, .15, z + .02, 1.06, .98, .9, m_, k)
cabinet(-3.25, .17, 2.0, 1.06, .46, .7, 'mustard', 'mids', 'red'); write('NIGHTJAR', .2, 'cream x', (-1.38, .235, 1.775), 'nightjar', wide=1.9)
def deck():
    boards((.15, -1.35, .74), (2.05, -.7, .78), 'x', 4, 'honey'); [rod((x + s * .0, -1.03 + s * .28, .74), (x, -1.03 + s * .36, 0), .022, 'grey z') for x in (.35, 1.85) for s in (-1, 1)]; good('riddim', 1.05, -1.02, .79, .3, 0, 2, (1, .78, .5), 60); [crate(1.85 + .0, -1.0, .79 + 0, .0 + .32, .32, .3) for _ in range(1)]; [B((1.72 + .012 * i, -1.13, .82), (1.729 + .012 * i, -.83, 1.13), ('coral', 'creamy', 'black plastic', 'mint', 'butter')[i % 5], 0) for i in range(20)]
inner(T((-2.5, -.35, 0)), deck)
def plastic_chair(x, y, turn):
    """the white one everybody has"""
    def go():
        A(sheet('seat', lambda u, v: ((u - .5) * .44, (v - .5) * .42, .43 - .03 * math.sin(v * 3.1) * math.sin(u * 3.1)), 8, 8, 'plastic')); A(sheet('backrest', lambda u, v: ((u - .5) * (.44 + .04 * v), .2 + .1 * v + .03 * (1 - (2 * u - 1) ** 2), .44 + .4 * v + .03 * math.sin(u * 3.14)), 9, 6, 'plastic')).modifiers.new('thick', 'SOLIDIFY').thickness = .008; [A(tube('leg', (a * .2, b_ * .19, .43), (a * .25, b_ * .25, 0), .022, .016, 'plastic', 8)) for a in (-1, 1) for b_ in (-1, 1)]; [A(line([(a * .25, -.2, .42), (a * .27, -.18, .62), (a * .27, .1, .64), (a * .24, .24, .7)], .017, 'plastic', 7)) for a in (-1, 1)]
    inner(T((x, y, .03)) @ RZ(turn), go)
def seats():
    plastic_chair(-1.2, -1.6, 2.7); plastic_chair(-2.1, -1.35, 3.4); inner(T((-1.65, -2.0, .02)) @ RZ(.5), lambda: (B((-.3, -.19, 0), (.3, .19, .3), 'esky', .025), B((-.31, -.2, .3), (.31, .2, .38), 'white', .025), A(line([(-.31, 0, .28), (-.33, 0, .46), (.33, 0, .46), (.31, 0, .28)], .012, 'white', 7)))); [bottle(x, y, .03, .9, 'drink brown') for x, y in ((-1.1, -2.2), (-2.5, -1.7))]
inner(T((2.5, .25, 0)), seats)
def festoon(a, b_, drop, n):
    pts = sag(a, b_, drop, n * 3); A(line(pts, .006, 'rubber', 5))
    for i in range(1, n): p = pts[i * 3]; A(lathe('cap', [(0, 0), (.014, 0), (.016, -.03), (0, -.03)], 'black plastic', 10), *p); unlit(A(ball(.024, 'globe', 12), *(p - Vector((0, 0, .05))))); light(p - Vector((0, 0, .09)), 3.2, (1, .62, .28), .03)
rod((2.9, -1.9, 0), (2.9, -1.9, 2.9), .03, 'honey z'); rod((-4.4, -2.3, 0), (-4.4, -2.3, 2.8), .03, 'honey z'); festoon((-1.4, .4, 2.95), (2.9, -1.9, 2.85), .32, 9); festoon((-3.3, .4, 2.5), (-4.4, -2.3, 2.75), .22, 6); cable((-1.5, -1.05, .8), (-.6, .2, .85), .4); cable((-1.7, -1.05, .78), (-3.0, .15, .3), .5)

# ---------- the pool in the rocks, and RIPPLES beside it ----------
FRAME, WHO = POOL, 'sundvakt'
def block(x, y, z0, z1, w, d, turn, seed):
    q = np.random.default_rng(seed); me = sheet('block', lambda u, v: (0, 0, 0), 1, 1, 'rock'); import bmesh; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=14, use_grid_fill=True)
    for v in bm.verts: c = v.co; edge = (abs(2 * c.x) ** 8 + abs(2 * c.y) ** 8 + abs(2 * c.z) ** 8) ** .125; c /= max(1, edge) ** .35; c.x += .025 * math.sin(c.y * 7 + seed) + .012 * math.sin(c.z * 38); c.y += .03 * math.sin(c.x * 6 + c.z * 4) + .012 * math.sin(c.z * 38 + 1); c.x, c.y = c.x * w, c.y * d; c.z = (c.z + .5) * (z1 - z0) + .006 * math.sin(c.x * 22)
    me = bpy.data.meshes.new('block'); bm.to_mesh(me); bm.free(); me.materials.append(M['rock']); me.shade_smooth(); n = len(me.vertices); c = np.zeros((n, 1)); coloured(me, c, c); A(me, x, y, z0, turn)
block(4.55, -2.7, -2.05, -1.28, 1.15, .8, .45, 1); block(5.5, -1.7, -2.05, -1.72, 1.0, .9, .1, 2); block(3.6, -3.5, -2.05, -1.78, .9, .7, .8, 3); good('ripples', 4.55, -2.78, -1.27, .3, .5, 1, (1, .9, .74), 44)
for s in (0, .55): A(line([(3.1 + s, -2.3, -2.0), (3.05 + s, -2.25, -1.25), (2.75 + s, -1.9, -1.05), (2.35 + s, -1.45, -1.15), (2.2 + s, -1.25, -1.6), (2.15 + s, -1.2, -2.6)], .022, 'chrome', 10))
A(sheet('towel', lambda u, v: (5.1 + .75 * u, -2.15 + .85 * v, -1.70 + .02 * math.sin(u * 9 + v * 5)), 16, 12, 'khadag')); FRAME = Matrix()

# ---------- who else is about ----------
WHO = 'beach'
def surfer(x, y, z):
    """sits on a board beyond the waves and waits"""
    def go(): inner(RX(0) @ T((0, -1.1, 0)), lambda: board(0, 0, 0, 2.5, 'white', 0, 0, None, True)); A(ball(.17, 'sock', 16, 1.7), 0, 0, .33); A(ball(.105, 'skin', 14, 1.2), 0, .02, .75); [rod((s * .15, 0, .52), (s * .24, .2, .1), .045, 'sock', .035) for s in (-1, 1)]; [rod((s * .1, .05, .08), (s * .3, .25, -.25), .07, 'sock', .05) for s in (-1, 1)]
    inner(T((x, y, z)) @ RZ(.3), go)
surfer(3.9, 57.5, SEA + .12)
def soft(ps, *more):
    """like line(), but through its points in a curve"""
    P = [Vector(p) for p in ps]; P = [2 * P[0] - P[1], *P, 2 * P[-1] - P[-2]]; out = []
    for a, b_, c, d in zip(P, P[1:], P[2:], P[3:]): out += [.5 * (2 * b_ + (c - a) * t + (2 * a - 5 * b_ + 4 * c - d) * t * t + (3 * b_ - a - 3 * c + d) * t ** 3) for t in np.linspace(0, 1, 8, endpoint=False).tolist()]
    return line([*out, P[-2]], *more)
def roo(x, y, turn, k=1, up=1):
    """a kangaroo; up = it has heard something, else it's eating"""
    def go():
        back = [(0, .0, .52), (0, .12, .72), (0, .2, .95), (0, .22, 1.15), (0, .25, 1.3)] if up else [(0, 0, .5), (0, .2, .62), (0, .42, .6), (0, .58, .45), (0, .68, .3)]; A(soft(back, lambda t: .13 * (1 - t) ** .75 + .062, 'fur', 14)); A(ball(.215, 'fur', 16, 1.1), 0, -.01, .5); A(soft([(0, -.12, .42), (0, -.4, .2), (0, -.75, .07), (0, -1.1, .05)], lambda t: .115 * (1 - t) ** 1.2 + .02, 'fur', 10)); h = Vector(back[-1]); A(soft([h + Vector((0, -.05, .03)), h + Vector((0, .06, .05)), h + Vector((0, .17, .0 if up else -.1))], lambda t: .07 - .035 * t, 'fur', 10)); [A(soft([h + Vector((s * .03, -.02, .07)), h + Vector((s * .06, -.05, .16)), h + Vector((s * .065, -.06, .24))], lambda t: .03 * math.sin(.4 + 2.6 * t), 'fur', 7)) for s in (-1, 1)]
        for s in (-1, 1): A(soft([(s * .13, .02, .48), (s * .16, .26, .36), (s * .15, -.02, .1)], lambda t: .11 * (1 - t) + .035, 'fur', 9)); A(soft([(s * .15, -.04, .06), (s * .15, .34, .03)], .032, 'fur', 7)); p = Vector(back[2]); A(soft([p + Vector((s * .1, .02, .05)), p + Vector((s * .12, .15, -.1)), p + Vector((s * .08, .26, -.08 if up else -.45))], .03, 'fur', 6))
    inner(T((x, y, float(land(np.array(x), np.array(y))))) @ RZ(turn) @ Matrix.Scale(k, 4), go)
roo(20.9, 12.6, 1.3, 1.05); roo(22.5, 11.9, -1.9, .95, 0); roo(19.3, 11.0, 1.7, .8, 0); roo(25.6, 15.6, 2.2, 1.0); roo(26.9, 13.4, -1.3, .7, 0)
def wires():
    """the power line along the road behind it all, and who sits on it"""
    at = lambda x: Vector((x, -11, 7.2)); ps = (-46, -22, 2, 26, 50)
    for x in ps: rod((x, -11, -.3), (x, -11, 8), .13, 'grey z', .1); B((x - .08, -12, 7.1), (x + .08, -10, 7.22), 'grey y')
    for y in (-.85, 0, .85):
        for a, b_ in zip(ps, ps[1:]): A(line([p + Vector((0, y, .1)) for p in sag(at(a), at(b_), .7, 30)], .012, 'rubber', 5))
    q = np.random.default_rng(3)
    for x in (-9.2, -8.8, -7.9, -5.2, -4.85, 5.6):
        a, b_ = next((a, b_) for a, b_ in zip(ps, ps[1:]) if a <= x < b_); t = (x - a) / (b_ - a); z = 7.3 - .7 * 4 * t * (1 - t); turn = q.uniform(-.5, .5) + math.pi
        inner(T((x, -10.15, z)) @ RZ(turn), lambda: (A(ball(.085, 'feather', 14, 1.9), 0, 0, .17, rx=.25), A(ball(.062, 'feather', 12), 0, -.05, .36), A(line([(0, -.05, .41), (0, .0, .47), (0, .05, .5)], lambda t: .016 * (1 - t) + .003, 'crest', 5)), A(line([(0, .05, .05), (0, .12, -.1)], .03, 'feather', 6)), A(ball(.02, 'black plastic', 8), 0, -.115, .355)))
wires()
def town():
    """a hill behind, a few houses on it, somebody already up"""
    xs, ys = np.linspace(-170, 150, 260), np.linspace(-130, -13, 120); x, y = np.meshgrid(xs, ys); rise = lambda a, b_: 13 * smooth(-16, -88, b_) * (.65 + .35 * np.sin(a * .021 + 1)) + .5 * bumps(a * .2, b_ * .2) * smooth(-14, -30, b_); put('market', field('hill', xs, ys, rise(x, y), 'ground', x * 0, x * 0)); TOP_ = lambda u, v: (150 * u, -34 - 62 * v, float(rise(np.array(150 * u), np.array(-34. - 62 * v)))); q = np.random.default_rng(14)
    for i in range(22):
        u, v = q.uniform(-.62, .62), q.uniform(0, .8); x, y, z = TOP_(u, v); w, d, h = q.uniform(7, 12), q.uniform(6, 9), q.uniform(3, 5.5)
        def go(): B((-w / 2, -d / 2, -3), (w / 2, d / 2, h), str(q.choice(['cream x', 'render', 'white', 'grey x'])), 0); A(mesh('roof', [(-w / 2 - .5, -d / 2 - .5, h), (w / 2 + .5, -d / 2 - .5, h), (w / 2 + .5, d / 2 + .5, h), (-w / 2 - .5, d / 2 + .5, h), (-w * .25, 0, h + 1.6), (w * .25, 0, h + 1.6)], [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)], 'rusty roof')); [B((a, d / 2, h - 2.2), (a + 1.3, d / 2 + .03, h - .9), 'warm pane' if q.random() < .3 else 'dark pane', 0) for a in np.arange(-w / 2 + .8, w / 2 - 1.5, 2.2)]
        inner(T((x, y, z - .5)) @ RZ(q.uniform(-.2, .2)), go)
    for i in range(70): u, v = q.uniform(-.75, .75), q.uniform(.1, .8); x, y, z = TOP_(u, v); k = q.uniform(2.2, 4.6); A(line([(x, y, z - 1), (x + q.normal(0, .4), y, z + k * 1.2)], .16, 'pine bark', 6)); [A(ball(k * q.uniform(.35, .6), 'leaf', 10, .7), x + q.normal(0, k * .4), y + q.normal(0, k * .3), z + k * q.uniform(1.0, 1.7)) for _ in range(5)]
tin('rusty roof', '#6a3a30', '#7a5040', .7, .2); town()
