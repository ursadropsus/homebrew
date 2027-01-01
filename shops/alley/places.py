# The alley's pockets and the alley itself. Run by make.py

# ---------- Pokko: 6 m wide, 5 m deep, 3 m high ----------
FRAME, WHO = POKKO, 'pokko'; PW, PD, PH = 3.0, 4.9, 3.05
A(sheet('floor', lambda u, v: (-PW + 2 * PW * u, -.02 + (PD + .02) * v, .05), 1, 1, 'vinyl', (1.25, 1))); B((-PW, -.06, 0), (PW, 0, .05), 'steel', .004)
B((-PW - .12, 0, 0), (-PW, PD, PH), 'inside', 0); B((PW, 0, 0), (PW + .12, PD, PH), 'inside', 0); B((-PW, PD, 0), (PW, PD + .12, PH), 'inside', 0); B((-PW - .12, 0, PH), (PW + .12, PD + .12, PH + .12), 'concrete', 0)
# the wall of sets: each shows its piece of one large smile, a few don't keep to it
def wall():
    nx, ny, w, h = 8, 5, .56, .49; pw, ph = 20, 17; y, x = np.mgrid[0:ny * ph, 0:nx * pw]; u, v = (x - nx * pw / 2 + .5) / (ny * ph), (y - ny * ph / 2 + .5) / (ny * ph); big = np.broadcast_to(hexes('#1d6fa8'), (ny * ph, nx * pw, 3)).copy()
    big[np.hypot(u, v) < .49] = hexes(BUTTER); eye = lambda s: (np.abs((u - s * .155) / .062) ** 2.3 + np.abs((v + .12) / .125) ** 2.3) < 1; big[eye(-1) | eye(1) | ((np.abs(np.hypot(u, v - .0) - .31) < .042) & (v > .1))] = hexes('#3a0f24'); big[(np.hypot(np.abs(u) - .34, v - .05) < .055)] = hexes(CORAL)
    q = np.random.default_rng(3); own = {(0, 4): 2, (7, 0): 1, (7, 3): 3, (0, 1): 6, (1, 4): 4, (6, 4): 5, (0, 2): 9, (7, 1): 7}
    B((-2.3, 3.95, .05), (2.3, 4.5, .5), 'plum', .01); leds(-2.2, 2.2, 3.94, .42, 60, 5, .009)
    for i in range(nx):
        for j in range(ny):
            m = screen(own[i, j]) if (i, j) in own else shown(f'piece{i}{j}', big[(ny - 1 - j) * ph:(ny - j) * ph, i * pw:(i + 1) * pw] * q.uniform(.8, 1.1), 1.5); tv((i - nx / 2 + .5) * w, 4.0 + q.uniform(-.05, .05), .5 + j * h, w * .985, m, q.uniform(-.03, .03), 0, None, i * 9 + j, False, h * .985)
    for x, z, p, c in ((-.7, 1.8, 13, (1, .62, .2)), (.7, 1.8, 13, (1, .62, .2)), (-1.9, 1.7, 9, (.2, .6, 1)), (1.9, 1.7, 9, (.2, .6, 1))): light((x, 3.7, z), p, c, .4)
wall()
# left and right: counters with what is for sale, shelves to the ceiling above and junk below
def side(s):
    """s = -1 left, 1 right; here x runs along the wall as one faces it"""
    m = T((s * PW, 2.35, 0)) @ RZ(-s * TURN)
    def go():
        B((-1.55, -.62, .86), (1.55, 0, .9), 'creamy', .012); B((-1.55, -.6, .05), (1.55, -.56, .86), 'coral' if s < 0 else 'mint', .01); [puff(.44, .5, .03, .1, 'creamy', .01, (-1.12 + .75 * i, -.63, .2)) for i in range(4)]; [pane(.3, .3, inked(f'panel{s}{i}', face(20, 20, CREAM, (CORAL, '#1f8f66')[s > 0], i == 2)), (-1.12 + .75 * i, -.634, .45)) for i in range(4)]
        neon([(-1.5, -.635, .83), (1.5, -.635, .83)], 'coral' if s < 0 else 'mint', .009, 9); shelf(-1.55, 1.55, -.36, [1.62, 2.02, 2.42], .34, 40 + 60 * (s > 0), 'steel', .5); tangle(.9 * s, -.42, 1.62, .18, 10, 5 + s, .3)
    inner(m, go)
side(-1); side(1)
turned = lambda s, x, y: (s * PW + (y if s > 0 else -y), 2.35 - s * x)
for s, k, x, sd in ((-1, 'melody', -.72, 1), (-1, 'arp', .72, 2), (1, 'chords', -.72, 4), (1, 'glitch', .75, 3)): w_ = turned(s, x, -.5); good(k, w_[0], w_[1], .91, .3, -s * TURN, sd, (1, .93, .82), 15, (.05, -.62, .55), 62)
# the island: two steps of round plastic, a ring of light over it
for r, z0, z1, c in ((1.02, .05, .32, 'creamy'), (.99, .32, .37, 'coral')): A(lathe('step', [(0, z0), (r - .03, z0), (r, z0 + .03), (r, z1 - .03), (r - .03, z1), (0, z1)], c, 72), 0, 1.75, 0)
A(lathe('step', [(0, .37), (.56, .37), (.6, .4), (.6, .5), (.57, .53), (0, .53)], 'creamy', 64), 0, 2.1, 0); ring_ = lambda r, y, z, n=60: [(r * math.cos(6.2832 * i / n), y + r * math.sin(6.2832 * i / n), z) for i in range(n + 1)]
neon(ring_(1.01, 1.75, .335), 'butter', .01, 8); neon(ring_(.8, 1.6, 2.82), 'coral', .016, 14); neon(ring_(.6, 1.6, 2.88), 'sky', .016, 14); [rod((.7 * math.cos(a), 1.6 + .7 * math.sin(a), 2.84), (.7 * math.cos(a), 1.6 + .7 * math.sin(a), PH), .004, 'steel', n=6) for a in (.5, 2.6, 4.7)]
good('drums', -.28, 1.12, .375, .62, 0, 4, (1, .92, .8), 34, (.3, -.9, 1.35), 44); good('marbles', .34, 1.9, .535, .5, -.12, 5, (1, .94, .84), 30, (-.45, -.9, 1.1), 44)
toybot(-.72, 1.75, .37, .9, 'mint', 'creamy', .4); toybot(.66, 1.2, .37, .75, 'lilac', 'butter', -.5); boxed(-.6, 2.2, .37, .22, .22, .18, 'skyblue', .3); boxed(-.35, 2.35, .53, .18, .18, .15, 'butter', -.1)
# a claw machine full of smiles, and a row of capsule machines outside
def claw():
    puff(.84, .82, .8, .08, 'coral', .03); puff(.84, .26, .8, .08, 'coral', .03, (0, 0, 1.72)); [rod((a * .385, .4 + b * .365, .8), (a * .385, .4 + b * .365, 1.74), .022, 'creamy') for a in (-1, 1) for b in (-1, 1)]; pane(.72, .9, 'clear pane', (0, .03, 1.27)); [pane(.72, .9, 'clear pane', (s * .39, .4, 1.27), rz=TURN) for s in (-1, 1)]; B((-.4, .75, .8), (.4, .77, 1.74), 'lilac', 0)
    q = np.random.default_rng(6)
    for _ in range(46):
        c = str(q.choice(['butter', 'mint', 'skyblue', 'creamy', 'pinky', 'coral'])); x, y = q.uniform(-.3, .3), q.uniform(.12, .68); z = .87 + .16 * (1 - abs(x) * 1.5) * q.random(); r = q.uniform(.065, .085); a = q.uniform(-1, 1)
        inner(T((x, y, z)) @ RZ(a) @ RX(q.uniform(-.7, .3)), lambda: (A(ball(r, c, 20, .9)), [A(ball(r * .12, 'black plastic', 8, 1.7), s * r * .36, -r * .92, r * .22) for s in (-1, 1)], A(line([(r * .5 * math.cos(t), -r * (.99 - .16 * abs(math.cos(t))), r * .02 + r * .5 * math.sin(t)) for t in np.linspace(3.6, 5.8, 9)], r * .07, 'black plastic', 5))))
    rod((.1, .38, 1.74), (.1, .38, 1.42), .01, 'steel'); A(lathe('hub', [(0, 0), (.04, 0), (.05, .03), (.02, .07), (0, .07)], 'steel', 20), .1, .38, 1.36); [A(line([(.1 + .03 * math.cos(a), .38 + .03 * math.sin(a), 1.37), (.1 + .12 * math.cos(a), .38 + .12 * math.sin(a), 1.3), (.1 + .1 * math.cos(a), .38 + .1 * math.sin(a), 1.2), (.1 + .03 * math.cos(a), .38 + .03 * math.sin(a), 1.17)], .009, 'steel', 6)) for a in (.3, 2.4, 4.5)]
    neon([(-.37, -.008, .83), (-.37, -.008, 1.73), (.37, -.008, 1.73), (.37, -.008, .83)], 'butter', .01, 7, True); light((0, .35, 1.68), 9, (1, .86, .7), .1); smile(0, -.02, 1.85, .09, ('butter', 'white', 'white'), 0, .007); puff(.5, .12, .14, .03, 'creamy', .015, (0, -.12, .66)); rod((-.12, -.05, .78), (-.12, -.06, .87), .008, 'steel'); A(ball(.026, 'butter', 18), -.12, -.06, .88); [A(lathe('b', [(0, 0), (.025, 0), (.023, .015), (0, .018)], 'led coral' if i else 'led mint', 18), .06 + .09 * i, -.05, .78) for i in range(2)]; B((-.3, -.006, .18), (-.02, .0, .44), 'black plastic', .01)
def clearing(name, colour, rough=.02):
    N, L, b = nodes(name, colour, rough); t, m, o = N.new('ShaderNodeBsdfTransparent'), N.new('ShaderNodeMixShader'), N['Material Output']; f = N.new('ShaderNodeFresnel'); f.inputs[0].default_value = 1.35; b.inputs['Base Color'].default_value = (.01, .01, .01, 1); L.new(f.outputs[0], m.inputs[0]); L.new(t.outputs[0], m.inputs[1]); L.new(b.outputs[0], m.inputs[2]); L.new(m.outputs[0], o.inputs[0])
clearing('clear pane', (.01, .01, .01))
inner(T((2.3, .1, .05)) @ RZ(-.12), claw)
def capsules(c, seed):
    puff(.36, .5, .34, .05, c, .02); puff(.36, .1, .34, .04, 'creamy', .02, (0, 0, .97)); B((-.16, .3, .5), (.16, .32, .97), 'creamy', 0); pane(.33, .47, 'clear pane', (0, .015, .735)); [pane(.3, .47, 'clear pane', (s * .165, .17, .735), rz=TURN) for s in (-1, 1)]; q = np.random.default_rng(abs(seed))
    for i in range(44): a = str(q.choice(['coral', 'butter', 'mint', 'skyblue', 'lilac', 'pinky'])); x, y = q.uniform(-.125, .125), q.uniform(.05, .27); z = .535 + .3 * (i / 44) + q.uniform(-.02, .02); inner(T((x, y, z)) @ RZ(q.uniform(0, 6)) @ RX(q.uniform(0, 3)), lambda: (A(lathe('half', [(.033 * math.cos(t), .033 * math.sin(t)) for t in np.linspace(0, TURN, 8)], a, 16)), A(lathe('half', [(.033 * math.cos(t), -.033 * math.sin(t)) for t in np.linspace(0, TURN, 8)], 'creamy', 16))))
    A(lathe('dial', [(0, 0), (.065, 0), (.06, .02), (0, .022)], 'steel', 30), 0, .0, .34, rx=TURN); B((-.055, -.035, .332), (.055, -.018, .348), 'steel', .004, ry=.5) if False else B((-.055, -.035, .332), (.055, -.018, .348), 'steel', .004); puff(.13, .11, .02, .02, 'black plastic', .005, (0, -.012, .09)); pane(.24, .07, shown(f'cap{seed}', script(3, PLUM, CREAM, seed, False), .9), (0, -.002, 1.02)); light((0, .12, .93), 1.6, (1, .88, .72), .05)
for i, c in enumerate(('mint', 'butter', 'coral')): inner(T((-2.72 + .39 * i, -.42, .02)), capsules, c, 31 + i)
# at the back: a cabinet one could play, sets piled up, cables everywhere
def cabinet(c, show):
    prof = [(0, 0), (.0, .8), (-.12, .86), (-.12, .92), (.12, 1.0), (.24, 1.5), (.06, 1.56), (.06, 1.8), (.7, 1.8), (.7, 0)]; w = .31
    for s in (-1, 1): n = len(prof); A(mesh('cheek', [(x, y, z) for x in (s * w, s * (w + .03)) for y, z in prof], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], c), bevel=.004)
    A(mesh('front', [(x, y, z) for y, z in prof for x in (-w, w)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(prof) - 1)], 'black plastic')); A(sheet('glass', lambda u, v: ((u - .5) * .52, .12 + .1 * v, 1.06 + .4 * v), 1, 1, show)); pane(.56, .19, shown('marquee' + show, script(4, CREAM, '#c8382c', 17, False), 1.6), (0, .052, 1.68)); rod((-.14, -.02, .94), (-.14, -.04, 1.03), .008, 'steel'); A(ball(.024, 'coral', 16), -.14, -.04, 1.035); [A(lathe('b', [(0, 0), (.02, 0), (.018, .014), (0, .016)], ('butter', 'mint', 'skyblue')[i], 16), .03 + .07 * i, -.01 - .015 * (i % 2), .955) for i in range(3)]; light((0, -.1, 1.3), 3, (.4, .9, 1), .15)
inner(T((-2.45, .55, .05)) @ RZ(.5), cabinet, 'lilac', screen(6))
inner(T((2.35, 4.0, .05)) @ RZ(-.5), cabinet, 'skyblue', screen(7)); shelf(-2.95, -1.9, 4.45, [.5, .95, 1.4, 1.85, 2.3], .4, 300)
for i, (x, y, z, w, t, s) in enumerate(((-1.55, 3.55, .05, .44, .3, 3), (-1.5, 3.55, .41, .36, .1, 5), (1.45, 3.5, .05, .46, -.3, 8), (1.5, 3.55, .42, .34, -.1, None), (1.15, 3.25, .05, .3, -.5, 10))): tv(x, y, z, w, None if s is None else screen(s), t, seed=70 + i)
for i, (x, y) in enumerate(((-1.2, 3.2), (1.7, 3.1), (-1.9, 3.3), (.9, 3.4), (-2.1, 1.2))): coil(x, y, .05, .14, ('rubber', 'coral', 'butter', 'skyblue', 'rubber')[i], 8, i)
for i in range(7): y = .6 + .62 * i; tangle(-1.5 + (i % 3) * 1.4, y, PH - .02, .5, 7, 20 + i, .34); cable((-PW, y, PH - .1), (PW, y + .3, PH - .08), .22 + .08 * (i % 3), .007, ('rubber', 'coral', 'rubber', 'mint', 'rubber', 'butter', 'rubber')[i])
tv(-1.5, 1.05, 2.38, .44, screen(0), .25, seed=3); [rod((-1.5 + a, 1.2, 2.7), (-1.5 + a, 1.2, PH), .006, 'steel', n=6) for a in (-.16, .16)]; tv(1.35, .75, 2.4, .4, screen(4), -.25, seed=6, mat='coral'); [rod((1.35 + a, .9, 2.7), (1.35 + a, .9, PH), .006, 'steel', n=6) for a in (-.14, .14)]
# more than it can hold: shelves over the machines in front, piles on the floor, tables of bins that have got as far as the alley
for s_ in (-1, 1):
    inner(T((s_ * PW, .4, 0)) @ RZ(-s_ * TURN), lambda: [(B((-.38, -.32, z - .018), (.38, 0, z), 'steel', .002), junk(-.36, .37, -.3, z, .36, 700 + int(z * 10) + 50 * s_)) for z in (1.95, 2.33, 2.7)]); neon([(s_ * (PW - .03), .05, 2.98), (s_ * (PW - .03), 3.9, 2.98)], 'sky' if s_ < 0 else 'violet', .012, 16)
def pile(x, y, n, seed, turn=0):
    q = np.random.default_rng(seed); z = .05
    for i in range(n):
        w, h = q.uniform(.3, .46), q.uniform(.2, .32); c = str(q.choice(['coral', 'butter', 'mint', 'skyblue', 'creamy', 'lilac'])); (boxed(x, y, z, w, h, .3, c, turn + q.uniform(-.25, .25)) if q.random() < .6 else tv(x, y, z, w, screen(int(q.integers(12))) if q.random() < .8 else None, turn + q.uniform(-.25, .25), seed=seed + i, h=h)); z += h + .004
    [toybot, lambda x, y, z, k, a, b, t: fan(x, y + .1, z, .1, t, a)][seed % 2](x, y + .1, z, 1, 'butter', 'coral', turn)
pile(-1.75, 2.75, 3, 4, .5); pile(1.72, 2.5, 4, 7, -.5); pile(-1.25, 3.3, 2, 9, .2); pile(1.2, 3.35, 2, 12, -.3); pile(1.62, .95, 3, 17, -.3); pile(-1.95, .75, 2, 20, .4)
def table(w, seed):
    boards((-w / 2, 0, .56), (w / 2, .42, .585), 'x', 3, 'crate'); [rod((a * (w / 2 - .05), b, .02), (a * (w / 2 - .05), b, .56), .018, 'crate z', n=8) for a in (-1, 1) for b in (.05, .37)]; q = np.random.default_rng(seed); n = int(w / .21)
    for i in range(n): x = -w / 2 + .11 + i * w / n; bin_(x, .02, .585, .19, str(q.choice(['butter', 'mint', 'skyblue', 'coral', 'creamy'])), 'balls' if i % 3 == 0 else 'bits', seed + i); junk(x - .1, x + .1, .24, .585, .3, seed * 3 + i)
    junk(-w / 2 + .04, w / 2 - .05, .05, .03, .5, seed + 9)
inner(T((-1.1, -.5, 0)), table, .85, 41); inner(T((1.3, -.52, 0)), table, .84, 52)
# its front: a rolled-up shutter, the name in tubes, a great head that sees everybody who comes
A(tube('roll', (-PW, .12, PH - .1), (PW, .12, PH - .1), .1, .1, 'shutter', 20)); B((-PW - .12, -.16, PH + .02), (PW + .12, .02, PH + .82), 'plum', .02); [leds(-PW, PW, -.17, z, 44, 7 + int(z * 9), .011) for z in (PH + .07, PH + .77)]
def name_(x, y, z, h, colour, r, grow=1.0):
    """the name as somebody bends it: one tube a stroke, the last O smiles"""
    w, e = h * .72, h * 1.02
    for k, c in enumerate('POKKO'):
        MODE[0] = int(k == 3)
        cx = x + (k - 2) * e; b, t = z - h / 2 * grow, z + h / 2 * grow; l, q = cx - w / 2 * grow, cx + w / 2 * grow
        if c == 'O': neon(arc(cx, z, h / 2 * grow, 0, 360, 40, y), colour, r, 0)
        elif c == 'P': m = z - h * .02; neon([(l, y, b), (l, y, t), (cx, y, t)] + [(cx + (t - m) / 2 * math.cos(a), y, (t + m) / 2 + (t - m) / 2 * math.sin(a)) for a in np.linspace(1.57, -1.57, 14)] + [(l + .03, y, m)], colour, r)
        else: neon([(l, y, b), (l, y, t)], colour, r); neon([(q, y, t), (l + .05, y, z), (q, y, b)], colour, r)
    if grow == 1: cx = x + 2 * e; [neon(arc(cx + s_ * h * .16, z + h * .1, h * .05, 0, 360, 12, y, 1.9), 'butter', r * .8) for s_ in (-1, 1)]; neon(arc(cx, z, h * .28, 205, 335, 14, y), 'butter', r * .8)
name_(.0, -.2, PH + .42, .5, 'coral', .017); name_(.0, -.19, PH + .42, .5, 'butter', .007, 1.14); MODE[0] = 0; [light((x, -.42, PH + .42), 17, TINT['coral'], .15) for x in (-.9, 0, .9)]
glow('warm skin', '#ffcf6a', .55)
def head():
    r = .62; A(ball(r, 'warm skin', 48, .94)); [A(ball(.062, 'black plastic', 20, 1.9), s * .22, -.545, .13) for s in (-1, 1)]; A(line([(.33 * math.cos(t), -(r * .955) + .1 * abs(math.cos(t)) + .0, .02 + .33 * math.sin(t)) for t in np.linspace(3.5, 5.92, 22)], .028, 'black plastic', 10)); [A(ball(.07, 'pinky', 18, .7), s * .38, -.42, -.04) for s in (-1, 1)]; rod((0, 0, .55), (.03, 0, .82), .014, 'steel'); unlit(A(ball(.05, 'neon coral', 18), .03, 0, .85)); light((.03, -.1, .9), 6, TINT['coral'], .05)
inner(T((2.1, -.5, PH + 1.0)) @ RZ(-.75) @ RX(.2), head)
# hung out over the alley, so one sees it from the street
FRAME = T((-.98, 3.7, 3.2)); puff(1.02, 1.02, .1, .5, 'plum', .03, (0, .0, -.51)); rod((-.62, .05, .3), (-.3, .05, .3), .014, 'steel'); rod((-.62, .05, -.3), (-.3, .05, -.3), .014, 'steel'); smile(0, -.03, 0, .42, ('butter', 'coral', 'coral'), 12, .016); inner(RZ(math.pi) @ T((0, -.1, 0)), smile, 0, -.03, 0, .42, ('butter', 'coral', 'coral'), 4, .016)

# ---------- Depot 44: 4.4 m wide, 3.4 m deep: one tube, one lamp, the rest in the dark ----------
FRAME, WHO = DEPOT, 'depot'; DW, DD = 2.0, 3.3
B((-DW, 0, 0), (DW, DD, .04), 'concrete', 0); B((-DW - .1, 0, 0), (-DW, DD, 2.9), 'concrete', 0); B((DW, 0, 0), (DW + .1, DD, 2.9), 'concrete', 0); B((-DW, DD, 0), (DW, DD + .1, 2.9), 'concrete', 0); B((-DW - .1, 0, 2.75), (DW + .1, DD, 2.9), 'concrete', 0)
slats = lambda x0, x1, z0, z1, mat, y=0: A(sheet('slats', lambda u, v: (x0 + (x1 - x0) * u, y + .018 * abs(math.sin(v * (z1 - z0) / .09 * math.pi)), z0 + (z1 - z0) * v), 1, round((z1 - z0) / .09 * 8), mat))
slats(-DW, DW, 2.18, 2.8, 'green shutter', .06); B((-DW - .1, -.1, 2.78), (DW + .1, .1, 3.3), 'army', .01); write('DEPOT 44', .26, 'bone', (-.1, -.105, 3.04), 'depot'); [B((-DW + .1 + .09 * i, -.104, 2.8), (-DW + .14 + .09 * i, -.1, 2.84), 'hazard', 0) for i in range(44)]
for x in (-1.25, 1.25):                                                                  # a cage across half the front
    x0, x1 = (x - .7, x + .2) if x < 0 else (x - .2, x + .7); [rod((q, .1, .04), (q, .1, 2.2), .018, 'army', n=8) for q in (x0, x1)]; n = 11
    for i in range(-22, n): a, b = (i / n, 0), (i / n + 2.2 / (x1 - x0) * .42, 1); ca, cb = max(0, a[0]), min(1, b[0]); [A(tube('wire', ((x0 + (x1 - x0) * (1 - t0 if f else t0)), .1, .04 + 2.16 * (t0 - a[0]) / (b[0] - a[0])), ((x0 + (x1 - x0) * (1 - t1 if f else t1)), .1, .04 + 2.16 * (t1 - a[0]) / (b[0] - a[0])), .0035, .0035, 'steel', 5)) for f in (0, 1) for t0, t1 in [(ca, cb)] if cb > ca]
def rack_(x0, x1, y, zs): [rod((x, yy, 0), (x, yy, 2.4), .016, 'army2', n=6) for x in (x0, x1) for yy in (y, y + .5)]; [B((x0, y, z - .025), (x1, y + .5, z), 'army2', .003) for z in zs]
def ammo(x, y, z, w, d, h, m='army', turn=0, n=0):
    def go(): B((-w / 2, 0, 0), (w / 2, d, h), m, .008); B((-w / 2 - .006, -.006, h * .78), (w / 2 + .006, d + .006, h * .82), 'dark tin', .002); B((-.03, -.018, h * .58), (.03, 0, h * .86), 'steel', .003); rod((-w * .25, d / 2, h + .03), (w * .25, d / 2, h + .03), .007, 'dark tin', n=8); write(str(n), min(h * .3, .07), 'bone', (-w * .28, -.002, h * .35), 'depot', depth=.002)
    inner(T((x, y, z)) @ RZ(turn), go)
rack_(-1.9, 1.9, DD - .56, [.45, 1.0, 1.55, 2.1]); q_ = np.random.default_rng(14)
for z, room in ((.04, .36), (.45, .5), (1.0, .5), (1.55, .5), (2.1, .5)):
    x = -1.85
    while x < 1.6:
        w = q_.uniform(.24, .46); h = min(room * .85, q_.uniform(.18, .4)); ammo(x + w / 2, DD - .52 + q_.uniform(0, .1), z, w, .34, h, str(q_.choice(['army', 'army2', 'army', 'dark tin'])), q_.uniform(-.08, .08), int(q_.integers(2, 99))); x += w + q_.uniform(.02, .12)
B((-1.15, 1.25, .78), (1.2, 1.95, .82), 'army2', .008); [rod((x, y, .04), (x, y, .78), .02, 'army2', n=8) for x in (-1.1, 1.15) for y in (1.3, 1.9)]; ammo(-.8, 1.35, .04, .5, .4, .36, n=7); ammo(.5, 1.35, .04, .6, .4, .44, 'army2', .1, 31)
good('dub', -.35, 1.42, .825, .32, .08, 3, (1, .8, .5), 60, (.25, -.5, 1.1), 54); good('air', .62, 1.5, .825, .12, -.15, 1, (1, .8, .5), 16, (.1, -.5, .8), 34); ammo(1.55, .75, .04, .6, .45, .62, n=44, turn=-.35); good('sampler', 1.5, .78, .665, .3, -.35, 6, (.8, 1, .88), 34, (-.1, -.5, 1.0), 48); ammo(-1.5, .8, .04, .62, .45, .7, 'army2', .35, 12); good('seq', -1.5, .83, .745, .3, .35, 4, (.8, 1, .88), 34, (.1, -.5, 1.0), 48)
MODE[:] = [1, .4]; unlit(rod((-.65, 1.1, 2.45), (.65, 1.1, 2.45), .016, 'tube')); MODE[:] = [0, 0.0]; B((-.7, 1.06, 2.47), (.7, 1.14, 2.52), 'army', .004); [light((x, 1.1, 2.4), 8, (.72, 1, .82), .1) for x in (-.4, .4)]; [rod((x, 1.1, 2.5), (x, 1.1, 2.75), .004, 'steel', n=5) for x in (-.5, .5)]
A(sheet('net', lambda u, v: (-2 + 4 * u, .15 + 3 * v, 2.68 - .28 * math.sin(u * 9.4) ** 2 * math.sin(v * 3.1) - .05 * math.sin(u * 40 + v * 31)), 60, 30, 'net')); A(lathe('beacon', [(0, 0), (.06, 0), (.06, .09), (.03, .13), (0, .14)], 'neon amber', 24), 1.85, -.02, 3.32).visible_shadow = False; light((1.85, -.05, 3.55), 15, TINT['amber'], .06)
[rod((-1.95 + .13 * i, .3, 0.04), (-1.95 + .13 * i, .3, 1.0 + .1 * (i % 3)), .03, ('dark tin', 'army', 'hazard')[i % 3], n=12) for i in range(0)]

[(rod((x, 0, 3.42), (x, -.38, 3.5), .01, 'iron', n=6), A(lathe('shade', [(.02, .05), (.09, 0), (.092, 0), (.025, .055)], 'army', 20), x, -.38, 3.45), beam((x, -.38, 3.45), (x * .9, -.1, 3.0), 20, (1, .84, .6), 95, .03)) for x in (-.9, .7)]

# ---------- the noodle counter: somebody has just got up ----------
FRAME, WHO = NOODLE, 'noodle'; B((-1.3, -.03, 0), (1.3, 2.4, .035), 'concrete', 0); [B((s * 1.3 - .05, 0, 0), (s * 1.3 + .05, 2.4, 2.7), 'tile wall', 0) for s in (-1, 1)]; B((-1.3, 2.35, 0), (1.3, 2.45, 2.7), 'tile wall', 0); B((-1.35, 0, 2.6), (1.35, 2.45, 2.75), 'concrete', 0)
boards((-1.25, .35, .0), (1.25, .39, .98), 'z', 20, 'old'); boards((-1.28, .02, .98), (1.28, .5, 1.02), 'x', 3, 'rose'); boards((-1.25, .5, 1.02), (1.25, .7, 1.24), 'x', 2, 'rose')
for i in range(5): x0 = -1.24 + .5 * i; A(sheet('noren', lambda u, v: (x0 + .475 * u, .03 + .05 * math.sin(u * 5 + i) * (1 - v) + .03 * (1 - v), 1.93 + .62 * v), 12, 8, 'noren')); g = script(1, CREAM, '#7a2a1a', 60 + i) ; pane(.24, .24, inked(f'noren{i}', g), (x0 + .24, -.035, 2.2))
rod((-1.3, .03, 2.55), (1.3, .03, 2.55), .016, 'old x'); [(A(lathe('seat', [(0, 0), (.15, 0), (.16, .03), (.14, .06), (0, .065)], 'coral' if i != 2 else 'wine cloth', 30), x, -.3, .62), rod((x, -.3, 0), (x, -.3, .62), .02, 'steel'), A(lathe('foot', [(0, 0), (.15, 0), (.14, .015), (0, .025)], 'steel', 28), x, -.3, .0)) for i, x in enumerate((-.8, -.1, .65))]
bowl = [(0, 0), (.04, 0), (.045, .012), (.085, .05), (.1, .085), (.095, .085), (.08, .052), (.03, .02), (0, .018)]; A(lathe('bowl', bowl, 'creamy', 36), -.1, .2, 1.022); A(lathe('soup', [(0, .06), (.084, .06)], 'amber soup' if 'amber soup' in M else 'brass', 30), -.1, .2, 1.022); [rod((-.06 + .02 * i, .1, 1.1), (.1 + .02 * i, .34, 1.115), .003, 'old x', n=6) for i in range(2)]; [A(lathe('bowl', bowl, c, 32), .75, .6, 1.245 + .035 * i) for i, c in enumerate(('creamy', 'skyblue', 'creamy', 'coral', 'creamy'))]; [bottle(1.05 + .09 * i, .58, 1.24, .9, m) for i, m in enumerate(('green glass', 'glass'))]; A(lathe('cup', [(0, 0), (.03, 0), (.034, .07), (.03, .07), (.027, .006), (0, .006)], 'enamel', 24), .12, .22, 1.022)
for x, r, h in ((-.7, .24, .42), (-.1, .2, .5), (.5, .24, .34)): A(lathe('pot', [(0, 0), (r, 0), (r, h), (r + .012, h + .01), (r - .008, h + .006), (r - .01, h - .06), (0, h - .07)], 'steel', 40), x, 1.55, .9)
light((-.1, 1.5, 2.2), 22, (1, .7, .4), .2); B((-1.2, 1.25, .04), (1.0, 1.95, .9), 'steel', .01); [B((-1.15 + .2 * i, 2.335, 1.62), (-1.0 + .2 * i, 2.345, 2.1 - .05 * (i % 3)), 'card', 0) for i in range(11)]; [pane(.11, .36, inked(f'menu{i}', script(3, '#3a1810', '#e8d8a8', 80 + i)), (-1.075 + .2 * i, 2.33, 1.87)) for i in range(11)]
for x in (-.75, .0, .75): rod((x, .62, 2.6), (x, .62, 2.12), .004, 'rubber', n=5); unlit(A(ball(.045, 'bulb', 20, 1.2), x, .62, 2.05)); A(lathe('shade', [(.03, .07), (.05, .06), (.15, -.0), (.155, -.0), (.055, .068), (.03, .08)], 'enamel', 32), x, .62, 2.06); light((x, .62, 1.98), 16, (1, .58, .24), .04)
neon(arc(0, 0, .3, 180, 360, 20), 'amber', .013) if False else None
def sign_bowl(): neon(arc(0, 0, .27, 180, 360, 22), 'amber', .012, 5); neon([(-.3, 0, .0), (.3, 0, .0)], 'amber', .012); [(MODE.__setitem__(slice(0, 2), [2, i / 3]), neon([(x + .03 * math.sin(t * 6), 0, .06 + .2 * t) for t in np.linspace(0, 1, 14)], 'white', .008)) for i, x in enumerate((-.13, 0, .13))]; MODE[:] = [0, 0.0]; neon([(.05, -.01, .02), (.34, -.01, .22)], 'coral', .008)
FRAME = T((1.1, 2.55, 2.95)); B((-.38, .02, -.34), (.38, .06, .34), 'black plastic', .02); rod((.38, .04, .2), (.52, .04, .2), .012, 'steel'); sign_bowl()
