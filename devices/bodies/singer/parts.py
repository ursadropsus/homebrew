# SINGER: a typed strip of paper in a steel frame, a deep box for the hologram (head.py makes the head), two keys. Runs inside ../make.py
exec(compile((HERE.parent / 'institut.py').read_text(encoding='utf-8'), 'institut.py', 'exec'))
s, x, k, l = L['paper'], L['holo'], L['speak'], L['loop']; M['sheet'] = material('sheet', '#f1ead6', 0.8)
part('window', frame('windowframe', s['w'] + 16, s['h'] + 16, 6, 5, 6, 2, M['satin']), box('sheet', -s['w']/2 - 3, s['w']/2 + 3, -s['h']/2 - 3, s['h']/2 + 3, 0, .8, M['sheet']))
bw, bh = x['w'] + 20, x['h'] + 20
part('box', frame('boxframe', bw, bh, 7, 11, 20, 3, M['grey']), frame('boxlip', x['w'] + 5, x['h'] + 5, 3, 3, 14, 1, M['satin']), box('boxback', -x['w']/2 - 3, x['w']/2 + 3, -x['h']/2 - 3, x['h']/2 + 3, 0, .8, M['black']))
part('post', loft('postcap', edge(lambda i: circle(5.4 - i, 6), 18, 22.5, 1.2, 2), M['metal']))
for name, q, mat in (('speak', k, 'red'), ('loop', l, 'grey')):
    part(name, loft(name + 'well', plate(q['w'] + 8, q['h'] + 8, 7, 0, 1.6, 0.8), M['black']), loft(name + 'key', plate(q['w'], q['h'], 5, 1, 10, 2.5), M[mat] if mat in M else material('keyred', COL['red'], 0.32, 0, 1)))

def assemble():
    stand(); mid = lambda q: (q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
    put('window', 'window', *mid(s)); put('box', 'box', *mid(x)); put('speak', 'speak', *mid(k)); put('loop', 'loop', *mid(l))
    for i, (dx, dy) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))): put(f'corner{i}', 'post', mid(x)[0] + dx * (bw / 2 - 6), mid(x)[1] + dy * (bh / 2 - 6))
