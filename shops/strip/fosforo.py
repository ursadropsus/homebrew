# Fosforo's print shop: black walls, black light, ink that glows, one warm lamp over the work. Run by make.py
FRAME, WHO = FOSFORO, 'fosforo'; FW, FD, FH = 2.6, 6.4, 3.2
for n, c in (('rosa', ROSA), ('lime', LIME), ('naranja', NARANJA), ('amarillo', AMARILLO), ('verde', VERDE), ('cian', CIAN)): m = material(f'ink {n}', rgb(c), .3); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (*rgb(c), 1); b.inputs['Emission Strength'].default_value = .5; m.cycles.emission_sampling = 'NONE'
INKS = ['rosa', 'lime', 'naranja', 'amarillo', 'verde', 'cian']
def woven_cloth():
    """a carrying cloth from the mountains: stripes, and narrow bands of small diamonds"""
    q = np.random.default_rng(5); n, h = 220, 220; a = np.zeros((h, n, 3)); x = 0; cols = ['#d81e6e', '#1d1230', '#f0871c', '#2a8f5a', '#e8c02a', '#7a1f8c', '#c41f2c', '#1f5fb0', '#1d1230']
    while x < n:
        w = int(q.integers(3, 16)); c = hexes(str(q.choice(cols)))[0]; a[:, x:x + w] = c
        if w > 9: y, k = np.mgrid[0:h, 0:min(w, n - x)]; d = np.abs((y % 12) - 6) + np.abs(k - w / 2) * 1.1; a[:, x:x + w][d < 4] = hexes(str(q.choice(['#fff0d8', '#f0c02a', '#ff5ca0'])))[0]
        x += w
    return a * (.85 + .15 * ((np.arange(h) % 2)[:, None, None]))
cloth('manta', '#ffffff', .05, image=woven('manta', woven_cloth()))
def splat(x, y, z, r, c, seed, up=False):
    q = np.random.default_rng(seed); p = [(r * (1 + .28 * math.sin(3 * a + seed) + .18 * math.sin(7 * a + seed * 2)) * math.cos(a), r * (1 + .28 * math.sin(3 * a + seed) + .18 * math.sin(7 * a + seed * 2)) * math.sin(a)) for a in np.linspace(0, 6.283, 30)[:-1]]; A(flat([p], .0012, f'ink {c}'), x, y, z); [A(lathe('drop', [(0, .0012), (r * k, .0008), (r * k, 0)], f'ink {c}', 10), x + r * q.uniform(1.3, 2.6) * math.cos(a), y + r * q.uniform(1.3, 2.6) * math.sin(a), z) for a, k in [(q.uniform(0, 6.28), q.uniform(.06, .18)) for _ in range(7)]]
def front():
    """the shutter is up; the name was painted by whoever paints the posters"""
    for s in (-1, 1): B((min(s * 2.0, s * FW), 0, 0), (max(s * 2.0, s * FW), .25, ROOF), 'black wall', 0); pasted(min(s * 2.02, s * (FW - .01)), max(s * 2.02, s * (FW - .01)), .25, 2.6, -.004, 40 + s, .1, .8)
    B((-2.0, 0, 2.72), (2.0, .25, ROOF), 'black wall', 0); A(tube('roll', (-2.0, .32, 2.86), (2.0, .32, 2.86), .15, .15, 'shutter', 28)); w, h = 560, 92; a = np.zeros((h * 4, w * 4, 3)) + hexes(NOCHE)[0]; yi, x = np.mgrid[0:h * 4, 0:w * 4]; x, y = (x + .5) / 4, (yi + .5) / 4; z = np.abs(((x % 40) / 20) - 1) * 20; r1, r2 = roll(h * 4, ROSA, NARANJA, AMARILLO), roll(h * 4, LIME, VERDE, CIAN); k = ((y + z) % 36 < 9) & ((x < 78) | (x > w - 79)); a[k] = r2[yi[k]]; m = np.zeros((h * 4, w * 4), bool); m[64:h * 4 - 64, 384:w * 4 - 384] = raster('FOSFORO', 'fosforo', w * 4 - 768, h * 4 - 128); a[fat(m, 28)] = hexes(LIME)[0]; a[fat(m, 12)] = hexes(NOCHE)[0]; a[m] = r1[yi[m]]; a = halved(a)
    B((-1.95, -.05, 2.78), (1.95, .0, 3.42), 'old x', .006); A(sheet('sign', lambda u, v: ((u - .5) * 3.84, -.053, 3.1 + (v - .5) * .6), 24, 4, paper('sign', a, .75))); unlit(rod((-1.5, -.16, 2.74), (1.5, -.16, 2.74), .009, 'uv', n=8)); [light((x, -.22, 2.78), 3.5, (.32, .1, 1), .12) for x in (-1, 0, 1)]
def room():
    B((-FW, 0, -.1), (FW, FD, .0), 'ink floor', 0); B((-FW, 0, FH), (FW, FD, FH + .2), 'black wall', 0); [B((min(s * FW, s * (FW + .2)), 0, 0), (max(s * FW, s * (FW + .2)), FD, FH), 'black wall', 0) for s in (-1, 1)]; B((-FW, FD, 0), (FW, FD + .2, FH), 'black wall', 0); q = np.random.default_rng(9)
    for i in range(30): splat(q.uniform(-2.3, 2.3), q.uniform(.5, 6.1), .0005 + .0001 * i, abs(q.normal(.025, .03)) + .012, INKS[int(q.integers(6))], i)
    yi, x = np.mgrid[0:1560, 0:2580]; x, y = (x + .5) / 6, (yi + .5) / 6; h, w = 260, 430; cx, cy = w / 2, h * .8; r, t = np.hypot(x - cx, y - cy), np.arctan2(cy - y, x - cx); rays = (r > 92 + 9 * np.abs(((t / math.pi * 19) % 1) * 2 - 1)) & ((t / math.pi * 19) % 1 < .55); a = np.zeros((1560, 2580, 3)) + hexes(NOCHE)[0]; c1, c2, c3 = roll(1560, ROSA, '#b43cff', CIAN), roll(1560, AMARILLO, NARANJA, ROSA), roll(1560, CIAN, VERDE, LIME); a[rays] = c1[yi[rays]]; d = r < 84; a[d] = c2[np.clip(((y[d] - cy + 84) * 1560 / 168).astype(int), 0, 1559)]; a[d & ((r // 11) % 2 == 0) & (r > 40)] = hexes(NOCHE)[0]
    for s in (-1, 1): e = (np.abs((x - cx - s * 30) / 10) ** 2 + ((y - cy + 26) / 6) ** 2) < 1; a[e] = hexes(NOCHE)[0]
    for k in range(3): z = h - 26 - 24 * k + 15 * np.abs(((x / 32) % 1) * 2 - 1); b = (y > z) & (y < z + 12); a[b] = (c3, c2, c1)[k][yi[b]]
    a = halved(a)
    A(sheet('mural', lambda u, v: (-2.5 + 5.0 * u, FD - .004, .12 + 3.0 * v), 30, 18, paper('mural', a, .34)))
    unlit(rod((-2.35, 1.1, FH - .1), (-2.35, 4.6, FH - .1), .014, 'uv', n=8)); unlit(rod((.2, FD - .5, FH - .08), (2.4, FD - .5, FH - .08), .014, 'uv', n=8)); [light(p, 34, (.3, .09, 1), .2) for p in ((-2.15, 1.9, FH - .2), (-2.15, 3.7, FH - .2), (1.3, FD - .65, FH - .2))]
def lines():
    """this night's run, hung up to dry"""
    q = np.random.default_rng(14)
    for j, (y, z, show) in enumerate(((1.25, 2.98, 7), (4.2, 2.86, 6), (5.15, 2.82, 4))):
        w = sag((-FW, y, z), (FW, y, z + .02), .16, 40); A(line(w, .003, 'rope', 5)); n = 6 if j else 5
        for i in range(n):
            if j == 0 and i in (2,): continue
            p = w[round(40 * (i + .6) / (n + .2))]; h = .78; b = q.uniform(-.1, .1); t = q.uniform(-.12, .12); m = print_(((0, 4, 9, 3, 7), (6, 11, 2, 15, 8, 13), (14, 1, 5, 10, 12, 17))[j][i], .42)
            inner(T(p) @ RZ(t), lambda: (A(sheet('wet', lambda u, v: ((u - .5) * h * .7, .05 * math.sin((1 - v) * 1.6) * b * 8 + .012 * math.sin(u * 3.1) * (1 - v), -h * (1 - v)), 8, 8, m)), [B((s * .2 - .006, -.008, -.03), (s * .2 + .006, .008, .02), 'crate z', .001) for s in (-1, 1)]))
def press():
    """the table: a screen tipped up on its hinge, ink on the blade, the last print half out"""
    def go():
        B((-.85, 0, .74), (.85, 1.1, .8), 'old x', .008); [B((sx * .78 - .04, sy - .04, 0), (sx * .78 + .04, sy + .04, .74), 'old z', .006) for sx in (-1, 1) for sy in (.08, 1.02)]; B((-.78, .05, .2), (.78, 1.05, .225), 'old x', .004); [B((-.6 + .01 * k, .2, .225 + .012 * k), (.1 + .01 * k, .9, .236 + .012 * k), 'skin paper', 0) for k in range(7)]
        pane(.63, .9, print_(4, .4), (-.2, .5, .803), rx=-TURN); [splat(x, y, .801, r, c, i) for i, (x, y, r, c) in enumerate(((.5, .2, .03, 'rosa'), (.62, .5, .02, 'lime'), (-.7, .2, .025, 'naranja'), (.42, .9, .04, 'amarillo')))]
        def frame():
            [B((s * .52 - .03, 0, 0), (s * .52 + .03, 1.06, .045), 'crate y', .004) for s in (-1, 1)]; [B((-.55, y_, 0), (.55, y_ + .06, .045), 'crate x', .004) for y_ in (0, 1.0)]; a = poster(SAYS[4], 4); k = a.sum(2) > .6; pic = np.where(k[..., None], hexes('#d8c070'), hexes('#3c5a46')); pane(.98, .94, inked('mesh', pic), (0, .53, .004), rx=-TURN); pane(.98, .94, 'mesh', (0, .53, .002), rx=TURN)
        inner(T((-.2, 1.04, .84)) @ RX(math.radians(-58)) @ T((0, -1.06, 0)) if 0 else T((-.2, 1.04, .84)) @ RX(math.radians(-52)) @ T((0, -1.06, 0)), frame); rod((.45, 1.0, .8), (.45, 1.05, 2.0), .008, 'steel', n=8) if 0 else None
        inner(T((.52, .42, .80)) @ RZ(.5), lambda: (B((-.24, -.014, .0), (.24, .014, .11), 'crate x', .008), B((-.235, -.005, -.0), (.235, .005, .025), 'ink rosa', .002)))
    inner(T((-1.35, 2.35, 0)) @ RZ(.0), go)
def tin(x, y, z, c, open_=True, k=1.0, stick=False):
    A(lathe('tin', [(0, 0), (.055, 0), (.055, .12), (.058, .122), (.058, .13), (.052, .13), (.052, .1), (0, .1)], 'tin', 28), x, y, z, s=k); A(lathe('label', [(.0556, .025), (.0556, .1)], f'ink {c}', 28), x, y, z, s=k); A(lathe('ink', [(0, .104), (.0518, .104)], f'ink {c}', 24), x, y, z, s=k) if open_ else A(lathe('lid', [(0, .127), (.053, .127), (.053, .131), (0, .131)], 'tin', 28), x, y, z, s=k)
    if open_: A(line([(x - .03 * k, y - .054 * k, z + .128 * k), (x - .03 * k, y - .0575 * k, z + .09 * k), (x - .028 * k, y - .058 * k, z + .05 * k)], .006 * k, f'ink {c}', 6))
    if stick: rod((x, y, z + .05), (x + .06, y + .02, z + .27), .007, 'crate z', n=8)
def shelves():
    q = np.random.default_rng(23); inner(T((-FW, 3.6, 0)) @ RZ(TURN), lambda: None)
    def go():
        for z in (.95, 1.35, 1.75, 2.15): B((-1.1, -.28, z - .03), (1.5, 0, z), 'old x', .004); [(tin(x, -.13 + q.uniform(-.03, .03), z, INKS[int(q.integers(6))], q.random() < .3, q.uniform(.85, 1.25), q.random() < .25)) for x in np.arange(-1.0, 1.45, .155) if q.random() < .9]
        [B((x - .02, -.28, .9), (x + .02, 0, 2.3), 'old z', .004) for x in (-1.1, .2, 1.5)]
    inner(T((-FW, 4.55, 0)) @ RZ(TURN), go)
    def rack():                                                                          # sheets lying flat to dry, two dozen trays high
        [rod((sx, sy, 0), (sx, sy, 1.75), .014, 'press', n=8) for sx in (-.42, .42) for sy in (-.62, -.02)]
        for j in range(22): z = .16 + .07 * j; [rod((-.42, sy, z), (.42, sy, z), .004, 'steel', n=5) for sy in (-.62, -.42, -.22, -.02)]; B((-.33, -.64 - q.uniform(0, .05), z + .004), (.33, -.04, z + .007), 'skin paper', 0) if q.random() < .75 else None
        pane(.62, .56, print_(5, .4), (0, -.33, .16 + .07 * 22), rx=-TURN)
    inner(T((-FW + .02, 1.25, 0)) @ RZ(TURN), rack)
def table():
    """their band in a box, on a cloth from home, under the only ordinary lamp"""
    def go():
        B((-.72, 0, .72), (.72, .78, .76), 'old x', .006); [B((sx * .66 - .03, sy - .03, 0), (sx * .66 + .03, sy + .03, .72), 'old z', .004) for sx in (-1, 1) for sy in (.06, .72)]
        A(sheet('manta', lambda u, v: (-.62 + 1.24 * u + .01 * math.sin(v * 9), (-.03 - .004 * math.sin(u * 22)) if v < .33 else -.03 + .74 * (v - .33) / .67, .765 - (.33 - v) * 1.05 - .0 if v < .33 else .764 + .002 * math.sin(u * 30)), 40, 30, 'manta', (1.0, .7))); good('chicha', 0, .2, .77, .34, 0, 1, (1, .88, .7), 130, (.15, -.62, 1.15), 62)
        A(lathe('shade', [(.02, .2), (.06, .19), (.2, .0), (.195, 0), (.055, .18)], 'ink naranja', 36), .12, -.2, 2.0); unlit(A(ball(.045, 'globe', 16), .12, -.2, 2.04)); rod((.12, -.2, 2.2), (.12, -.2, FH), .005, 'rubber', n=6); light((.12, -.2, 1.98), 46, (1, .68, .38), .05)
        bottle_ = [(0, 0), (.03, 0), (.032, .01), (.03, .06), (.033, .1), (.028, .15), (.013, .19), (.013, .225), (0, .225)]; A(lathe('soda', bottle_, 'soda', 28), .62, .12, .76); A(lathe('glassy', [(.0135, .19), (.0135, .24), (.016, .24), (.016, .245), (0, .245)], 'tumbler', 20), .62, .12, .76); tumbler(.54, .05, .76, 'soda')
    inner(T((.62, 2.35, 0)), go)
    crate(1.62, 1.1, 0, .42, .3, .26, .1); [A(lathe('soda', [(0, 0), (.03, 0), (.032, .01), (.03, .06), (.033, .1), (.028, .15), (.013, .19), (.013, .24), (.016, .245), (0, .245)], 'soda' if (i + j) % 3 else 'tumbler', 20), 1.5 + .085 * i, 1.03 + .085 * j, .03) for i in range(4) for j in range(3)]
def guitar(x, y, z, turn=0, c='sunburst', lean=.12):
    """our own shape, as on the module"""
    def go():
        k = [(.0, -.01), (.1, .0), (.165, .06), (.17, .14), (.135, .2), (.12, .26), (.15, .33), (.155, .4), (.11, .41), (.075, .36), (.03, .355), (-.03, .355), (-.06, .37), (-.105, .45), (-.15, .43), (-.14, .33), (-.115, .25), (-.145, .18), (-.17, .1), (-.14, .03), (-.08, -.0)]; n = len(k); pts = [tuple(.5 * (2 * k[i][a] + (k[(i + 1) % n][a] - k[i - 1][a]) * t + (2 * k[i - 1][a] - 5 * k[i][a] + 4 * k[(i + 1) % n][a] - k[(i + 2) % n][a]) * t * t + (3 * k[i][a] - k[i - 1][a] - 3 * k[(i + 1) % n][a] + k[(i + 2) % n][a]) * t ** 3) for a in (0, 1)) for i in range(n) for t in (0, .25, .5, .75)]
        A(flat([pts], .042, c), 0, 0, 0, 0, TURN, bevel=.006); A(flat([[(x_ * .62 + .015, z_ * .62 + .06) for x_, z_ in pts]], .004, 'creamy'), 0, -.024, 0, 0, TURN); B((-.027, -.034, .3), (.027, -.012, .98), 'rose z', .004); [B((-.027, -.0365, .98 - .62 * (1 - .9439 ** i)), (.027, -.034, .983 - .62 * (1 - .9439 ** i)), 'chrome', 0) for i in range(1, 20)]; A(flat([[(-.03, .97), (.03, .97), (.055, 1.06), (.05, 1.2), (.01, 1.23), (-.045, 1.17), (-.05, 1.05)]], .018, c), 0, -.01, 0, 0, TURN); [B((-.045, -.032, z_), (.045, -.024, z_ + .03), 'bakelite', .004) for z_ in (.16, .24)]; B((-.05, -.034, .1), (.05, -.024, .115), 'chrome', .002); [rod((s * .008 - .02 + .0, -.039, .108), (s * .0075 - .019, -.037, 1.0), .0011, 'chrome', n=4) for s in range(6)]; [A(lathe('peg', [(0, 0), (.008, 0), (.008, .02), (0, .02)], 'chrome', 10), (-.04 if i < 3 else .045), -.02, 1.05 + .045 * (i % 3), rx=TURN) for i in range(6)]
    inner(T((x, y, z)) @ RZ(turn) @ RX(-lean), go)
def corner():
    """where the posters' music is tried out"""
    inner(T((1.75, 5.95, 0)) @ RZ(-.28), lambda: (puff(.78, .6, .3, .03, 'black plastic', .012, (0, -.3, .05)), B((-.33, -.305, .1), (.33, -.3, .48), inked('grille', np.where((np.indices((40, 70)).sum(0) % 4 < 2)[..., None], hexes('#3a2a18'), hexes('#a88a50'))), 0), [A(lathe('k', [(0, 0), (.014, 0), (.012, .016), (0, .016)], 'creamy', 14), -.28 + .07 * i, -.302, .57, rx=TURN) for i in range(6)], unlit(A(ball(.009, 'ruby', 10), .3, -.305, .57)), light((.3, -.36, .57), .25, (1, .1, .06), .02)))
    guitar(1.14, 5.72, .03, .25, 'sunburst', .2)
    for i, (x, y, r, z) in enumerate(((2.02, 4.1, .18, .84), (2.06, 4.52, .165, .86))): A(lathe('shell', [(r, -.16), (r, 0), (r * 1.03, .004), (r * 1.03, -.012), (r * 1.005, -.02)], 'chrome', 40), x, y, z); A(lathe('head', [(0, .0), (r, .0)], 'skin drum', 40), x, y, z + .002); [rod((x + r * 1.03 * math.cos(a), y + r * 1.03 * math.sin(a), z), (x + r * 1.03 * math.cos(a), y + r * 1.03 * math.sin(a), z - .15), .004, 'chrome', n=6) for a in np.linspace(0, 6.28, 9)[:-1]]
    rod((2.06, 4.31, 0), (2.06, 4.31, .78), .014, 'chrome'); [rod((2.06, 4.31, .3), (2.06 + .26 * math.cos(a), 4.31 + .26 * math.sin(a), 0), .009, 'chrome', n=8) for a in (.4, 2.5, 4.6)]; A(line([(1.9, 4.2, 1.02), (1.88, 4.2, 1.07), (1.93, 4.24, 1.1), (2.02, 4.27, 1.06), (2.05, 4.28, 1.0), (2.0, 4.26, .96), (1.92, 4.22, .97), (1.9, 4.2, 1.02)], .005, 'brassy', 5)); [rod((1.86 + .05 * i, 4.0, .862), (2.13 + .04 * i, 4.33, .868), .0055, 'crate z', n=8) for i in range(2)]
    def organ(): B((-.56, 0, .78), (.56, .4, .9), 'ink naranja', .014); B((-.56, .22, .9), (.56, .4, 1.0), 'ink naranja', .014); [B((-.5 + 1.0 * i / 29, -.005, .9), (-.5 + 1.0 * (i + .92) / 29, .16, .914), 'china', .002) for i in range(29)]; [B((-.5 + 1.0 * (i + .68) / 29, .06, .914), (-.5 + 1.0 * (i + 1.22) / 29, .16, .927), 'bakelite', .002) for i in range(28) if i % 7 not in (2, 6)]; [B((-.45 + .07 * i, .205, .93), (-.41 + .07 * i, .222, .975), str(c), .003) for i, c in enumerate(['creamy', 'coral', 'creamy', 'butter', 'creamy', 'mint', 'creamy', 'coral', 'creamy', 'skyblue', 'creamy', 'butter', 'creamy'])]; [[rod((s * .48, .04 + .32 * k, .78), (s * .48, .36 - .32 * k, 0), .014, 'chrome', n=10) for k in (0, 1)] for s in (-1, 1)]
    inner(T((FW - .5, 3.15, 0)) @ RZ(-TURN), organ)
    inner(T((FW - .02, 4.9, 1.62)) @ RZ(-TURN), lambda: (A(line([(-.22, -.06, .03), (-.12, -.06, .0), (.05, -.06, -.02), (.2, -.06, .02), (.3, -.06, .09)], lambda u: .055 * math.sin(math.pi * min(u * .85 + .12, 1)) ** .6 + .004, 'gourd', 20)), [A(line([(-.14 + .018 * i, -.114, -.035 - .0), (-.14 + .018 * i, -.118, .02)], .0022, 'bakelite', 4)) for i in range(17)]))
    inner(T((FW - .01, 3.95, 1.72)) @ RZ(-TURN), lambda: pane(.56, .8, print_(13, .4), (0, -.006, 0), ry=-.03))
    def retablo():
        """a painted box with two doors and a small band of saints in it, as they carve them in the mountains"""
        B((-.16, 0, 0), (.16, .12, .4), 'creamy', .004); B((-.14, -.002, .02), (.14, .0, .38), 'ink cian', 0); A(mesh('gable', [(-.17, 0, .4), (.17, 0, .4), (0, 0, .52), (-.17, .12, .4), (.17, .12, .4), (0, .12, .52)], [(0, 1, 2), (3, 5, 4), (0, 2, 5, 3), (1, 4, 5, 2)], 'coral')); [inner(T((s * .16, 0, .0)) @ RZ(s * .9), lambda: (B((min(0, s * .16), -.008, .01), (max(0, s * .16), .0, .39), 'creamy', .002), [A(ball(.018, f'ink {c}', 10, .9), s * .08 + .03 * math.cos(a * 1.57), -.01, z + .03 * math.sin(a * 1.57)) for z, c in ((.1, 'rosa'), (.2, 'naranja'), (.3, 'rosa')) for a in range(4)])) for s in (-1, 1)]; B((-.14, -.09, .195), (.14, 0, .205), 'creamy', 0)
        for z in (.02, .205):
            for i in range(4): x = -.1 + .067 * i; c = ('coral', 'mint', 'butter', 'lilac')[(i + int(z * 9)) % 4]; A(lathe('robe', [(0, 0), (.022, 0), (.012, .07), (0, .072)], c, 14), x, -.045, z); A(ball(.012, 'gourd', 12), x, -.045, z + .082); A(lathe('hat', [(0, .03), (.008, .026), (.01, .006), (.021, .003), (.021, 0), (0, 0)], 'bakelite', 14), x, -.045, z + .09)
    B((1.75, FD - .28, 1.78), (2.45, FD, 1.81), 'old x', .004); inner(T((2.12, FD - .16, 1.81)), retablo); candle(1.86, FD - .15, 1.81, .07, 1.6)
def racks():
    """finished ones, rolled, in a bin by the door, and the price on a card"""
    q = np.random.default_rng(3); A(lathe('bin', [(.19, 0), (.21, .5), (.2, .5), (.18, .01), (0, .01)], 'press', 32), -1.62, .62, 0)
    for i in range(13): a, r = i * 2.4, .13 * math.sqrt((i + .5) / 13); x, y = -1.62 + r * math.cos(a), .62 + r * math.sin(a); l = q.uniform(.7, .92); t = (x + 1.3 * r * math.cos(a), y + 1.3 * r * math.sin(a), l); rod((x, y, .03), t, .024, 'skin paper', n=14); rod(Vector((x, y, .03)).lerp(Vector(t), .55), Vector((x, y, .03)).lerp(Vector(t), .59), .0248, f'ink {INKS[i % 6]}', n=14)
    w = sag((-FW, .5, 2.68), (FW, .5, 2.7), .2, 30); A(line(w, .005, 'rubber', 5)); [(MODE.__setitem__(slice(0, 2), [2, (i % 3) / 3]), unlit(A(ball(.026, ('led coral', 'led butter', 'led mint', 'led sky')[i % 4], 12, 1.25), p.x, p.y, p.z - .035))) for i, p in enumerate(w[2::3])]; MODE[:] = [0, 0.0]
    inner(T((FW - .01, 1.55, 1.55)) @ RZ(-TURN), lambda: [pane(.56, .8, print_(i, .4), (-.66 + .62 * k, -.01 - .004 * k, 0), ry=t) for k, (i, t) in enumerate(((7, .02), (2, -.03)))]); tv(-2.2, 5.85, .0, .01, None) if 0 else None
light((1.95, 4.7, 2.5), 26, (1, .30, .55), .25)                            # a red bulb in the corner where they play
front(); room(); lines(); press(); shelves(); table(); corner(); racks()
