# The keys to the two desks (see layout.json). Runs inside ../make.py
MIX = VARIANT == 0
M['tray'] = material('tray', '#6b7488' if MIX else '#8a6a3c', .3, 1); M['face'] = material('face', COL['paint'], .3 if MIX else .34, .35 if MIX else .65, .25)
M['trim'] = material('trim', '#aab6cc' if MIX else '#d29a48', .2, 1); M['letters'] = material('letters', '#dbe6f7' if MIX else '#f0c37a', .3, .55)
M['pane'] = material('pane', '#04060a' if MIX else '#080503', .25); M['cut'] = material('cut', '#10141c' if MIX else '#1f140a', .6)
M['ray'] = material('ray', '#a67a3a', .35, .5); M['ball'] = material('ball', '#3f6fa8', .2, .1, .6); M['gem'] = material('gem', '#2a1a0c', .12, 0, 1)
b = M['letters'].node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = b.inputs['Base Color'].default_value; b.inputs['Emission Strength'].default_value = .22
part('tray', loft('tray', edge(lambda i: rounded(W, H, L['corner'], i, 8), -D, -5, 2.4, 4), M['tray'], 30))
part('face', loft('face', edge(lambda i: rounded(W - 5, H - 5, L['corner'] - 1, i, 8), -6, 0, 2, 4), M['face'], 30))
def word(key, text, x, y, cap):
    part(key, *raised(key, lettering.text(text, MAKER['display'], cap)[0], 1.5, .25, M['letters'])); PLACED.append((key, x, y))
def ring(name, steps, mat, smooth=30): return loft(name, [(circle(r, 128), z) for r, z in steps], M[mat], smooth, cap=False)
def ball(name, r, mat, n=12): return loft(name, [(circle(r * math.cos(math.pi / 2 * i / n), 48), .5 + r * .75 * math.sin(math.pi / 2 * i / n)) for i in range(n)] + [(circle(.1, 48), .5 + r * .75)], M[mat], 60)
def groove(name, points, wide, mat='cut'):      # a line cut into the face
    vs = []
    for i, (x, y) in enumerate(points):
        (ax, ay), (bx, by) = points[max(0, i - 1)], points[min(len(points) - 1, i + 1)]; d = math.hypot(bx - ax, by - ay) or 1
        for s in (1, -1): vs.append(((x - s * (by - ay) / d * wide / 2 - W / 2) * U, (H / 2 - y - s * (bx - ax) / d * wide / 2) * U, .06 * U))
    return mesh(name, vs, [(2 * i + 1, 2 * i + 3, 2 * i + 2, 2 * i) for i in range(len(points) - 1)], M[mat])
PLACED = []
if MIX:
    x, y, w, h = L['window']
    part('window', frame('windowframe', w + 8, h + 8, 5, 3, 2, .8, M['trim']), box('windowpane', -w / 2 - 2, w / 2 + 2, -h / 2 - 2, h / 2 + 2, 0, .3, M['pane'])); PLACED.append(('window', x + w / 2, y + h / 2))
    word('name', 'MIXING DESK', 13, 72, 10.5)
    X, Y = 191, 66.5; oval = lambda r, k, a: [(r * math.cos(t) * math.cos(a) - r * k * math.sin(t) * math.sin(a), r * math.cos(t) * math.sin(a) + r * k * math.sin(t) * math.cos(a)) for t in [math.tau * i / 96 for i in range(96)]]
    part('planet', ball('planetball', 5.6, 'ball'), loft('planetring', [(oval(r, .34, .4), z) for r, z in ((7.6, 2.2), (7.8, 3), (9.8, 3), (10, 2.2))], M['trim'], 30, cap=False)); PLACED.append(('planet', X, Y))
else:
    X, Y, R = L['sun']
    part('sun', ring('sunouter', ((R + 9, 0), (R + 8.4, 3), (R + 6.6, 3.8), (R + 4.6, 3.8)), 'tray'), ring('suninner', ((R + 5, 3.6), (R + 4, 4.6), (R + 2.6, 4.6), (R + .6, 2), (R, .4)), 'trim'), loft('sunpane', [(circle(R + .6, 96), .2), (circle(R + .5, 96), .4)], M['pane'])); PLACED.append(('sun', X, Y))
    word('name', 'MASTERING', 13, 27, 9.3); word('name2', 'DESK', 13, 44, 9.3)
    rays = []
    for i in range(36):
        a = math.tau * (i + .5) / 36; r0, r1 = R + 11, R + (17 if i % 2 else 22); p, q = (X + r0 * math.cos(a), Y + r0 * math.sin(a)), (X + r1 * math.cos(a), Y + r1 * math.sin(a))
        if all(5 < u < W - 5 and 5 < v < H - 5 for u, v in (p, q)) and not (p[0] < 138 and 12 < p[1] < 30): rays.append(groove(f'ray{i}', [p, q], 1.1, 'ray'))
    part('rays', *rays); PLACED.append(('rays', W / 2, H / 2))
    part('socket', ring('socketring', ((7.4, 0), (7, 1.8), (5.8, 2.2), (5, .6)), 'trim'), ball('gem', 5, 'gem'))
def assemble():
    put('tray', 'tray'); put('face', 'face')
    for key, x, y in PLACED: put(key, key, x, y)
    if not MIX:
        for i, (x, y, c) in enumerate(L['gems']): put(f'socket{i}', 'socket', x, y)
