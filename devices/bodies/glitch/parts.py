# GLITCHER: a toy cut out of pixels. Shell and screen have stepped corners, the button is a pixel heart (a picture of its own, so it can go down). Runs inside ../make.py
exec(compile((HERE.parent / 'pokko.py').read_text(encoding='utf-8'), 'pokko.py', 'exec'))
def inwards(pts):                           # an outline of upright and level edges (anticlockwise), as a function of how far it is drawn in
    n, sign = len(pts), lambda v: (v > 0) - (v < 0)
    way = [(sign(pts[(i + 1) % n][0] - pts[i][0]), sign(pts[(i + 1) % n][1] - pts[i][1])) for i in range(n)]
    pull = [(-way[i - 1][1] - way[i][1], way[i - 1][0] + way[i][0]) for i in range(n)]
    return lambda i: [(x + i * a, y + i * b) for (x, y), (a, b) in zip(pts, pull)]
def stepped(w, h, r):                       # a rectangle whose corners go round in four steps
    a, b = r * .24, r * .54; c = [(0, r), (a, r), (a, b), (b, b), (b, a), (r, a), (r, 0)]; x, y = w / 2, h / 2
    return inwards([(x - p, y - q) for p, q in c] + [(-x + p, y - q) for p, q in reversed(c)] + [(-x + p, -y + q) for p, q in c] + [(x - p, -y + q) for p, q in reversed(c)])
def traced(rows, cell):                     # the outline round the filled cells of a little picture
    on = lambda i, j: 0 <= j < len(rows) and 0 <= i < len(rows[j]) and rows[j][i] == '#'; go = {}
    for j, row in enumerate(rows):
        for i in range(len(row)):
            if not on(i, j): continue
            for a, b, there in (((i, j + 1), (i + 1, j + 1), on(i, j + 1)), ((i + 1, j + 1), (i + 1, j), on(i + 1, j)), ((i + 1, j), (i, j), on(i, j - 1)), ((i, j), (i, j + 1), on(i - 1, j))):
                if not there: go[a] = b
    first = p = next(iter(go)); path = []
    while True:
        path.append(p); p = go[p]
        if p == first: break
    n = len(path); path = [q for k, q in enumerate(path) if not (path[k - 1][0] == q[0] == path[(k + 1) % n][0] or path[k - 1][1] == q[1] == path[(k + 1) % n][1])]
    return inwards([((x - len(rows[0]) / 2) * cell, (len(rows) / 2 - y) * cell) for x, y in path])
part('tray', loft('tray', edge(stepped(W, H, L['corner'] + 3), -D, -13, 6, 10), M['tray'], 50))
part('shell', loft('shell', edge(stepped(W - 6, H - 6, L['corner']), -18, 0, 7, 9), M['paint'], 50))
q = L['screen']; rim = stepped(q['w'] + 14, q['h'] + 14, 17); hole = stepped(q['w'] + 2, q['h'] + 2, 12)
part('screen', loft('screenback', [(hole(0), 0), (hole(0), .5)], M['dark'], 20), loft('screenrim', [(rim(i), z) for i, z in ((0, 0), (0, 2.4), (.6, 3.8), (1.8, 4.8), (3.5, 5.2), (5.2, 4.8), (6.4, 3.8), (7, 2.4), (7, 0))], M['white'], 50, cap=False))
HT = L['heart']; HEART = ['.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....']
heart = traced(HEART, HT['cell'])
M['heart'] = material('heart', COL['heart'], 0.24, 0, 0.8); wide = lambda i: heart(-i)
part('heartrim', loft('heartpit', [(wide(2.4), .1), (wide(2.4), .5)], M['dark'], 20), loft('heartrim', [(wide(i), z) for i, z in ((7, 0), (7, 2), (6.4, 3.6), (5.2, 4.6), (4, 4.6), (2.8, 3.6), (2.4, 2), (2.4, .4))], M['white'], 50, cap=False))
part('heart', loft('heart', edge(heart, 1, HT['h'], 3.4, 8), M['heart'], 50))
for b in L['buttons']:
    M['b_' + b['id']] = material('b_' + b['id'], COL[b['color']], 0.4, 0, 0.5); part('b_' + b['id'], loft('button', edge(stepped(b['w'], b['h'], 9), 0, 7, 2.2, 6), M['b_' + b['id']], 50))
def assemble():
    stand(); place('screen', q); put('heartrim', 'heartrim', HT['x'], HT['y']); put('heart', 'heart', HT['x'], HT['y'])
    for b in L['buttons']: place('b_' + b['id'], b)
