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
# the charm at bar 27: a lamb with a wing and a halo, on a pin from the line of phrases. For Lamb, whose "Angelica" lives in that bar; ours, not taken from their pictures
M['fleece'] = material('fleece', '#f6ecd6', .5, 0, .35); M['enamel'] = material('enamel', '#2c1610', .25, 0, .8)
def egg(at, r, mat, turn=0, n=28):
    c, s_ = math.cos(turn), math.sin(turn); return loft('egg', [([(at[0] + r[0] * math.cos(b) * a * c - r[1] * math.cos(b) * q * s_, at[1] + r[0] * math.cos(b) * a * s_ + r[1] * math.cos(b) * q * c) for a, q in circle(1, n)], at[2] + r[2] * math.sin(b)) for b in [math.radians(d) for d in range(-85, 90, 10)]], mat, 60)
def ring(at, r, thick, mat, flat=1, n=40, m=10):
    v = [((at[0] + (r + thick * math.cos(b)) * math.cos(a)) * U, (at[1] + (r + thick * math.cos(b)) * math.sin(a) * flat) * U, (at[2] + thick * math.sin(b)) * U) for a in [math.tau * i / n for i in range(n)] for b in [math.tau * j / m for j in range(m)]]
    return mesh('ring', v, [(i * m + j, (i + 1) % n * m + j, (i + 1) % n * m + (j + 1) % m, i * m + (j + 1) % m) for i in range(n) for j in range(m)], mat, 60)
part('lamb', box('pin', -.9, .9, 14, 37, 1.5, 3.3, M['brass']), ring((0, 13, 3), 2.6, .8, M['brass']),
     *[egg((x, y, 5), (r, r, r * .8), M['fleece']) for x, y, r in ((0, 0, 8.4), (-7, 1.5, 6), (6.5, 1, 6.2), (-3.5, 5, 5.6), (3.5, 5.4, 5.4), (-10.5, -1.5, 4.4), (-5, -4, 5.4), (4, -4.4, 5.6))],
     *[box('leg', x - 1.25, x + 1.25, -14.5, -5, 3, 6, M['enamel']) for x in (-8, -4.2, 3.2, 7)],
     egg((14, 4.6, 7), (5.4, 4.2, 4), M['enamel'], -.45), egg((10.6, 8, 8), (3.6, 1.6, 1.6), M['enamel'], 2.7), egg((9.6, 6.6, 9), (3.4, 2.6, 2.6), M['fleece']), egg((15.2, 5.8, 10.7), (.8, .8, .5), M['fleece']),
     *[egg((-3 + dx, 5 + dy, 12 + i * .7), (l, 2.5, 1.5), M['brass'], a) for i, (dx, dy, l, a) in enumerate(((-7.5, 7.6, 9.6, 2.36), (-7.4, 4.2, 8.4, 2.62), (-6, 1.2, 6.8, 2.9)))],
     ring((13.4, 12.8, 8), 4.6, .75, M['brass'], .38))
def assemble():
    stand(); put('glass', 'glass', *mid(w)); x = p['x'] + half; put('spool1', 'spool', x, s['top']); put('spool2', 'spool', x, s['bottom']); put('bar', 'bar', x, b['y']); put('slots', 'slots', x, b['y']); put('groove', 'groove', *mid(m_))
    put('lamb', 'lamb', L['charm']['x'], L['charm']['y'])
    for q in L['buttons']: put('b_' + q['id'], 'b_' + q['id'], *mid(q))
    if 'thumb' in ONLY or 'sketch' in ONLY or 'icon' in ONLY: put('sheet', 'sheet', *mid(w))
