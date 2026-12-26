# PIANO ROLL: a window with two brass-ended spools and the reading bar, a slot per key; the paper itself is drawn by the page. For the list's picture and the drawing there is a sheet of it here. Runs inside ../make.py
exec(compile((HERE.parent / 'lumen.py').read_text(encoding='utf-8'), 'lumen.py', 'exec'))
import random
M['gold'] = material('gold', COL['gold'], .3, 0, .5); M['felt'] = material('felt', COL['felt'], .95); M['sheet'] = material('sheet', COL['sheet'], .85); M['slot'] = material('slot', '#0c0605', .8)
w, p, s, b, m_ = L['window'], L['paper'], L['spools'], L['bar'], L['map']; mid = lambda q: (q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
def lying(name, path, z, mat, n=48):      # something turned, lying along x: path = [(x, radius)]
    v = [(x * U, r * math.cos(math.tau * i / n) * U, (z + r * math.sin(math.tau * i / n)) * U) for x, r in path for i in range(n)]
    f = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(path) - 1) for i in range(n)]
    return mesh(name, v, f + [tuple(range(n)), tuple((len(path) - 1) * n + i for i in range(n))[::-1]], mat, 40)
part('glass', rim(lambda i: rounded(w['w'] + 14, w['h'] + 14, 10, i, 12)), loft('back', [(rounded(w['w'] + 1, w['h'] + 1, 4), 0), (rounded(w['w'] + 1, w['h'] + 1, 4), .4)], M['felt'], 20))
half = p['w'] / 2; R = s['r']; end = lambda a: [(a * x, r) for x, r in ((half + 3, R + 3), (half + 4, R + 5), (half + 7, R + 5), (half + 8, R + 3.5), (half + 8, 7), (half + 14, 7), (half + 15, 5), (half + 22, 5))][::a]
part('spool', lying('wood', [(-half - 3, R - 1.5), (half + 3, R - 1.5)], s['z'], M['wood']), lying('right', end(1), s['z'], M['brass']), lying('left', end(-1), s['z'], M['brass']))
part('bar', loft('bar', soft(p['w'] + 22, b['h'], 5, 0, 4, 1.4), M['brass'], 50)); pitch = p['w'] / p['keys']
part('slots', *[box(f'slot{i}', -half + (i + .5) * pitch - 1.35, -half + (i + .5) * pitch + 1.35, -5, 5, 4, 4.15, M['slot']) for i in range(p['keys'])])
part('groove', loft('well', soft(m_['w'] + 6, m_['h'] + 6, 6, 0, 1.4, .6), M['brass'], 40), loft('floor', soft(m_['w'], m_['h'], 4, 0, 1.6, .2), M['pit'], 40))
for q in L['buttons']: part('b_' + q['id'], loft('well', soft(q['w'] + 5, q['h'] + 5, 7, 0, 1.4, .6), M['pit'], 40), loft('key', soft(q['w'], q['h'], 6, .5, q['lift'], 2.8, 5), M[q['color']], 60))
def sheet():      # paper from spool to spool, with the holes of some made-up bars
    rnd = random.Random(5); top, low = s['top'], s['bottom']; out = [box('paper', -half, half, -(low - w['y'] - w['h'] / 2), w['y'] + w['h'] / 2 - top, 5.4, 5.8, M['sheet'])]
    y = top + 34
    while y < low - 30:
        for k in rnd.sample((8, 15, 20, 27, 31, 36, 43, 48, 51, 55, 60, 67), 4): x = -half + (k + .5) * pitch; n = rnd.choice((8, 14, 26)); out.append(box('hole', x - 2.1, x + 2.1, mid(w)[1] - min(y + n, low - 24), mid(w)[1] - y, 5.8, 5.95, M['slot']))
        y += rnd.choice((13, 20, 27))
    for y in (top, low): me = lying('wrap', [(-half, R + .4), (half, R + .4)], s['z'], M['sheet']); v = [(a.co.x, a.co.y + (mid(w)[1] - y) * U, a.co.z) for a in me.vertices]; out.append(mesh('wrapped', v, [tuple(q.vertices) for q in me.polygons], M['sheet'], 40))
    return out
part('sheet', *sheet())
def assemble():
    stand(); put('glass', 'glass', *mid(w)); x = p['x'] + half; put('spool1', 'spool', x, s['top']); put('spool2', 'spool', x, s['bottom']); put('bar', 'bar', x, b['y']); put('slots', 'slots', x, b['y']); put('groove', 'groove', *mid(m_))
    for q in L['buttons']: put('b_' + q['id'], 'b_' + q['id'], *mid(q))
    if 'thumb' in ONLY or 'sketch' in ONLY or 'icon' in ONLY: put('sheet', 'sheet', *mid(w))
