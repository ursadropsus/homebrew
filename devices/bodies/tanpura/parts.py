# TANPURA: a gourd, a long neck and four pegs on a board by Saaz Ghar. The strings are drawn live, not here.
# Runs inside ../make.py
exec(compile((HERE.parent / 'saaz.py').read_text(encoding='utf-8'), 'saaz.py', 'exec'))
G, NK, HD, BR = L['gourd'], L['neck'], L['head'], L['bridge']
M['tabli'] = material('tabli', '#c08a52', 0.4, 0, 0.5); grain(M['tabli'], '#9a6532', '#d8a66c', (9, 1.2, 1))

# the gourd: round, its face (the tabli) a lighter wooden lid, a ring of bone round the edge
dome = [(circle(G['r'] * math.cos(math.radians(a)), 128), G['h'] * math.sin(math.radians(a)) * .85) for a in range(0, 71, 7)]
part('gourd', loft('gourd', dome, M['gourd'], 70, cap=False))
top = G['r'] * math.cos(math.radians(70)) + 40; lid_z = G['h'] * math.sin(math.radians(70)) * .85
part('tabli', loft('tabli', [(circle(top + 4, 128), -6), (circle(top + 4, 128), 0)] + [(circle(top * math.cos(math.radians(a)), 128), 3 * math.sin(math.radians(a))) for a in range(10, 91, 10)], M['tabli'], 60),
     loft('rim', edge(lambda i: circle(top + 6 - i, 128), -2, 1.6, .8, 2), M['bone'], 40, cap=False))
# the neck, with a thin bone line along each edge; the head where the pegs sit
part('neck', loft('neck', edge(lambda i: rounded(NK['x1'] - NK['x0'], NK['w'], 10, i, 8), 0, NK['h'], 5, 5), M['rose'], 50),
     box('edgeT', -(NK['x1'] - NK['x0']) / 2 + 12, (NK['x1'] - NK['x0']) / 2 - 4, NK['w'] / 2 - 2.2, NK['w'] / 2 - .8, NK['h'] - 3, NK['h'] + .2, M['bone']),
     box('edgeB', -(NK['x1'] - NK['x0']) / 2 + 12, (NK['x1'] - NK['x0']) / 2 - 4, -NK['w'] / 2 + .8, -NK['w'] / 2 + 2.2, NK['h'] - 3, NK['h'] + .2, M['bone']))
# bone inlays along the neck: little diamonds, as on the real ones
part('dots', *[loft(f'dot{k}', [([(x + (k - 3) * 68, y) for x, y in [(0, 5), (4, 0), (0, -5), (-4, 0)]], 0), ([(x + (k - 3) * 68, y) for x, y in [(0, 5), (4, 0), (0, -5), (-4, 0)]], .5)], M['bone'], 10) for k in range(7)])
part('head', loft('head', edge(lambda i: rounded(HD['x1'] - HD['x0'], HD['w'], 8, i, 8), 0, HD['h'], 5, 5), M['rose'], 50))
# bone bits the strings touch: the tail at the far end of the gourd, the wide flat bridge (the jawari), the nut
part('bridge', loft('bridge', edge(lambda i: rounded(BR['w'], BR['h'], 2, i, 4), 0, 5, 1.6, 3), M['bone'], 30))
part('tail', loft('tail', edge(lambda i: rounded(10, 34, 3, i, 4), 0, 6, 2, 3), M['bone'], 30))
part('nut', loft('nut', edge(lambda i: rounded(5, NK['w'] - 6, 1.5, i, 4), 0, 3, 1, 2), M['bone'], 30))
# pegs: turned rosewood, a bone collar, a flat grip
def peg(name):
    return (loft(name + 'shaft', [(circle(3.6, 32), 0), (circle(3.2, 32), 14)], M['rose'], 40, cap=False),
            loft(name + 'collar', edge(lambda i: circle(5.2 - i, 32), 12, 16, 1.2, 2), M['bone'], 40),
            loft(name + 'grip', edge(lambda i: rounded(14, 5.5, 2.6, i, 6), 15, 27, 2.6, 4), M['rose'], 40))
part('peg', *peg('peg'))
up = peg('pegup')
for me in up: me.transform(Matrix.Rotation(-math.pi / 2, 4, 'X'))
part('pegup', *up)

def assemble():
    stand()
    put('gourd', 'gourd', G['x'], G['y']); put('tabli', 'tabli', G['x'], G['y'], lid_z)
    put('neck', 'neck', (NK['x0'] + NK['x1']) / 2, NK['y']); put('dots', 'dots', (NK['x0'] + NK['x1']) / 2 + 10, NK['y'], NK['h']); put('head', 'head', (HD['x0'] + HD['x1']) / 2, NK['y'])
    put('bridge', 'bridge', BR['x'], G['y'], lid_z + 3); put('tail', 'tail', L['tail']['x'], G['y'], 26); put('nut', 'nut', L['nut']['x'], NK['y'], NK['h'])
    for i, q in enumerate(L['pegs']):
        if q['up']: put(f'peg{i}', 'pegup', q['x'], q['y'] + 2, HD['h'] / 2)
        else: put(f'peg{i}', 'peg', q['x'], q['y'], HD['h'])
