# LOOM: two posts and a roller over a dark window (the cloth and its threads are drawn live there), a felt mat with eight wooden pedals, and the shuttle, a boat with a spool of thread.
# Runs inside ../make.py
exec(compile((HERE.parent / 'tenger.py').read_text(encoding='utf-8'), 'tenger.py', 'exec'))
c, ro, g, tr = L['cloth'], L['roller'], L['grid'], L['treadles']; mid = lambda q: (q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
def rod(name, x0, x1, r, z, mat, cut=1.5, n=28):      # a round bar lying from left to right
    ring = lambda x, q: [(x * U, q * math.cos(math.tau * i / n) * U, (z + q * math.sin(math.tau * i / n)) * U) for i in range(n)]
    rows = [(x0, r - cut), (x0 + cut, r), (x1 - cut, r), (x1, r - cut)]; v = [p for x, q in rows for p in ring(x, q)]
    f = [(k * n + i, (k + 1) * n + i, (k + 1) * n + (i + 1) % n, k * n + (i + 1) % n) for k in range(3) for i in range(n)] + [tuple(range(n)), tuple(reversed(range(3 * n, 4 * n)))]
    return mesh(name, v, f, mat, 40)
def windowed(q, ink): return frame('rim', q['w'] + 14, q['h'] + 14, 6, 5, 7, 2.2, M['brass']), frame('rim2', q['w'] + 6, q['h'] + 6, 3, 3, 4.4, 1.2, ink), box('back', -q['w']/2 - 3, q['w']/2 + 3, -q['h']/2 - 3, q['h']/2 + 3, 0, .6, M['dark'])
part('window', *windowed(c, M['blue'])); part('gridrim', *windowed(g, M['green']))
h = c['h'] + 34
part('post', box('post', -8, 8, -h / 2, h / 2, 0, 15, M['pale']), box('postcut', -4.5, 4.5, -h / 2 + 34, h / 2 - 34, 14, 15.6, M['green']), *[disc(f'pin{i}', 0, y, 4, 14, 18, M['brass'], 1.8) for i, y in enumerate((-h / 2 + 14,))])
part('roller', rod('roller', -ro['w'] / 2, ro['w'] / 2, ro['r'], 13, M['pale']), *[rod(f'cap{i}', x - 7, x + 7, ro['r'] + 3, 13, M['blue'], 2.5) for i, x in enumerate((-ro['w'] / 2 + 2, ro['w'] / 2 - 2))],
     *[rod(f'ring{i}', x - 1.5, x + 1.5, ro['r'] + 1, 13, M['brass'], .6) for i, x in enumerate((-ro['w'] / 2 + 16, ro['w'] / 2 - 16))])
part('mat', *felt(8 * tr['step'] + 14, tr['h'] + 14))
part('treadle', loft('treadle', plate(tr['w'], tr['h'], 5, 2, tr['lift'], 2.4), M['pale']), *[box(f'groove{i}', -5, 5, y - .8, y + .8, tr['lift'] - .4, tr['lift'] + .25, M['dark']) for i, y in enumerate((-13, -8, -3))])
for b in L['buttons']: part('b_' + b['id'], loft('keywell', plate(b['w'] + 6, b['h'] + 6, 8, 0, 1.6, .7), M['dark']), loft('key', plate(b['w'], b['h'], 6, 1, b['lift'], 2.6), M['blue'] if b['lift'] > 8 else M['green']))
hull = lambda i: [(x * (1 - i / 42), y * (1 - i / 11)) for x, y in [(42, 0), (30, 7.5), (14, 10.5), (-14, 10.5), (-30, 7.5), (-42, 0), (-30, -7.5), (-14, -10.5), (14, -10.5), (30, -7.5)]]
part('shuttle', loft('hull', [(hull(3), 0), (hull(0), 3), (hull(0), 6), (hull(2.4), 9)], M['pale'], 30), loft('hold', [(rounded(40, 11, 5), 9), (rounded(40, 11, 5), 9.3)], M['dark']), rod('spool', -17, 17, 4.6, 9, M['hair'], 1), *[rod(f'spin{i}', x - 1.2, x + 1.2, 5.6, 9, M['brass'], .5) for i, x in enumerate((-17, 17))], *[disc(f'tip{i}', x, 0, 2.6, 4, 9.6, M['brass'], 1) for i, x in enumerate((-37, 37))])
def assemble():
    stand(); put('window', 'window', *mid(c)); put('gridrim', 'gridrim', *mid(g)); put('shuttle', 'shuttle', L['shuttle']['x'], L['shuttle']['y'], 12)
    for i, x in enumerate((c['x'] - 17, c['x'] + c['w'] + 17)): put(f'post{i}', 'post', x, mid(c)[1] - 4)
    put('roller', 'roller', ro['x'], ro['y']); put('mat', 'mat', tr['x'] + 4 * tr['step'], tr['y'] + tr['h'] / 2)
    for i in range(8): put(f't{i}', 'treadle', tr['x'] + tr['step'] * (i + .5), tr['y'] + tr['h'] / 2)
    for b in L['buttons']: put('b_' + b['id'], 'b_' + b['id'], *mid(b))
