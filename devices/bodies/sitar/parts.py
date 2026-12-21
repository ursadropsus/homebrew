# SITAR: a gourd, a long neck with curved brass frets, a small second gourd under the neck near the head, pegs at the head,
# chikari pegs on the upper side and a row of small pegs for the sympathetic strings along the lower side, on a board by Saaz Ghar.
# The strings are drawn live, not here. Runs inside ../make.py
exec(compile((HERE.parent / 'saaz.py').read_text(encoding='utf-8'), 'saaz.py', 'exec'))
G, TU, NK, HD, BR, TB = L['gourd'], L['tumba'], L['neck'], L['head'], L['bridge'], L['tbridge']
M['tabli'] = material('tabli', '#c08a52', 0.4, 0, 0.5); grain(M['tabli'], '#9a6532', '#d8a66c', (9, 1.2, 1))
M['brass'] = material('brass', '#c9a25a', 0.28, 1, 0); M['thread'] = material('thread', '#8e1f1b', 0.6, 0, 0.2)
NW = NK['x1'] - NK['x0']

# the gourd: round, its face (the tabli) a lighter wooden lid with a bone rim, as on TANPURA
dome = [(circle(G['r'] * math.cos(math.radians(a)), 128), G['h'] * math.sin(math.radians(a)) * .85) for a in range(0, 71, 7)]
part('gourd', loft('gourd', dome, M['gourd'], 70, cap=False))
top = G['r'] * math.cos(math.radians(70)) + 40; lid_z = G['h'] * math.sin(math.radians(70)) * .85
part('tabli', loft('tabli', [(circle(top + 4, 128), -6), (circle(top + 4, 128), 0)] + [(circle(top * math.cos(math.radians(a)), 128), 3 * math.sin(math.radians(a))) for a in range(10, 91, 10)], M['tabli'], 60),
     loft('rim', edge(lambda i: circle(top + 6 - i, 128), -2, 1.6, .8, 2), M['bone'], 40, cap=False))
# a ring of little bone rosettes round the lid
part('rosettes', *[loft(f'ros{k}', [([(top * .78 * math.cos(k * math.tau / 16) + 2.4 * math.cos(t), top * .78 * math.sin(k * math.tau / 16) + 2.4 * math.sin(t)) for t in [j * math.tau / 12 for j in range(12)]], z) for z in (0, .7)], M['bone'], 10) for k in range(16)])
# the second gourd, smaller, under the neck: only its sides show
part('tumba', loft('tumba', [(circle(TU['r'] * math.cos(math.radians(a)), 96), TU['h'] * math.sin(math.radians(a))) for a in range(0, 81, 10)], M['gourd'], 70))
# the neck: rosewood with bone edges; the head
part('neck', loft('neck', edge(lambda i: rounded(NW, NK['w'], 10, i, 8), 0, NK['h'], 5, 5), M['rose'], 50),
     box('edgeT', -NW / 2 + 12, NW / 2 - 4, NK['w'] / 2 - 2.2, NK['w'] / 2 - .8, NK['h'] - 3, NK['h'] + .2, M['bone']),
     box('edgeB', -NW / 2 + 12, NW / 2 - 4, -NK['w'] / 2 + .8, -NK['w'] / 2 + 2.2, NK['h'] - 3, NK['h'] + .2, M['bone']))
part('head', loft('head', edge(lambda i: rounded(HD['x1'] - HD['x0'], HD['w'], 8, i, 8), 0, HD['h'], 5, 5), M['rose'], 50))
# frets: curved brass bars standing over the neck, tied on with red thread at both edges
def fret():
    pts, n = [], 16
    me = loft('fret', [([(1.1 * math.cos(t), 1.1 * math.sin(t)) for t in [j * math.tau / 12 for j in range(12)]], z) for z in (-NK['w'] / 2 + 1, NK['w'] / 2 - 1)], M['brass'], 40)
    me.transform(Matrix.Rotation(math.pi / 2, 4, 'X'))                         # along y, across the neck
    for v in me.vertices: v.co.z += (5.2 - 2.4 * (v.co.y / (NK['w'] / 2 * U)) ** 2) * U      # arched: highest in the middle
    ties = [box(f'tie{s}', -1.8, 1.8, s * (NK['w'] / 2 - 4.5) - 1.5, s * (NK['w'] / 2 - 4.5) + 1.5, -.3, 3.6, M['thread']) for s in (-1, 1)]
    return (me, *ties)
part('fret', *fret())
# bone bits the strings touch: the tail, the main bridge, the low bridge of the tarafs, the nut, pins on the neck
part('bridge', loft('bridge', edge(lambda i: rounded(BR['w'], BR['h'], 2, i, 4), 0, 5, 1.6, 3), M['bone'], 30))
part('tbridge', loft('tbridge', edge(lambda i: rounded(TB['w'], TB['h'], 1.5, i, 4), 0, 3, 1, 2), M['bone'], 30))
part('tail', loft('tail', edge(lambda i: rounded(10, 34, 3, i, 4), 0, 6, 2, 3), M['bone'], 30))
part('nut', loft('nut', edge(lambda i: rounded(5, NK['w'] - 6, 1.5, i, 4), 0, 3, 1, 2), M['bone'], 30))
part('pin', loft('pin', edge(lambda i: circle(1.8 - i * .5, 16), 0, 2.2, .6, 2), M['bone'], 20))
# pegs: turned rosewood, a bone collar, a flat grip. Small ones for the tarafs and chikari
def peg(name, s=1):
    return (loft(name + 'shaft', [(circle(3.6 * s, 32), 0), (circle(3.2 * s, 32), 14 * s)], M['rose'], 40, cap=False),
            loft(name + 'collar', edge(lambda i: circle(5.2 * s - i, 32), 12 * s, 16 * s, 1.2 * s, 2), M['bone'], 40),
            loft(name + 'grip', edge(lambda i: rounded(14 * s, 5.5 * s, 2.6 * s, i, 6), 15 * s, 27 * s, 2.6 * s, 4), M['rose'], 40))
part('peg', *peg('peg'))
def turned(name, s, angle):
    out = peg(name, s)
    for me in out: me.transform(Matrix.Rotation(angle, 4, 'X'))
    return out
part('pegup', *turned('pegup', .7, -math.pi / 2))
part('pegdown', *turned('pegdown', .55, math.pi / 2))

def assemble():
    stand()
    put('gourd', 'gourd', G['x'], G['y']); put('tabli', 'tabli', G['x'], G['y'], lid_z); put('rosettes', 'rosettes', G['x'], G['y'], lid_z + 2.4)
    put('tumba', 'tumba', TU['x'], TU['y'])
    put('neck', 'neck', (NK['x0'] + NK['x1']) / 2, NK['y']); put('head', 'head', (HD['x0'] + HD['x1']) / 2, NK['y'])
    for i, x in enumerate(L['fret_x']): put(f'fret{i}', 'fret', x, NK['y'], NK['h'])
    put('bridge', 'bridge', BR['x'], G['y'], lid_z + 3); put('tbridge', 'tbridge', TB['x'], G['y'] + 10, lid_z + 3)
    put('tail', 'tail', L['tail']['x'], G['y'], 26); put('nut', 'nut', L['nut']['x'], NK['y'], NK['h'])
    T = L['tarafs']
    for i, x in enumerate(T['pins']):
        put(f'tpin{i}', 'pin', x, T['pin_y'], NK['h'])
        put(f'tpeg{i}', 'pegdown', x, NK['y'] + NK['w'] / 2 - 2, NK['h'] / 2)
    for i, c in enumerate(L['chikari']): put(f'cpin{i}', 'pin', *c['pin'], NK['h'])
    for i, q in enumerate(L['pegs']):
        if q['up']: put(f'peg{i}', 'pegup', q['x'], NK['y'] - NK['w'] / 2 + 2, NK['h'] / 2)
        else: put(f'peg{i}', 'peg', q['x'], q['y'], HD['h'])
