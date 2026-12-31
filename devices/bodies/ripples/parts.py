# RIPPLES: a tray with a brass rim (the water is drawn live), a small dish for new stones, and the stones and buoy. Runs inside ../make.py
exec(compile((HERE.parent / 'sundvakt.py').read_text(encoding='utf-8'), 'sundvakt.py', 'exec'))
g, t, s = L['board'], L['nest'], L['sheet']
M['deep'] = material('deep', '#0d2c36', 0.35, 0, 0.5); M['buoy'] = material('buoy', COL['buoy'], 0.35, 0, 0.5)
def dish(q, r): return rim(lambda i: rounded(q['w'] + 16 - 2 * i + 2 * i, q['h'] + 16, r + 8, i, 16)), flat(rounded(q['w'] + 2, q['h'] + 2, r), 'deep')
part('tray', *dish(g, 12)); part('nest', *dish(t, 18))
def pebble(n, k):                       # round, but not quite: three soft waves around the edge
    a = math.tau * n / 72; return 15 * (1 + .10 * math.sin(2 * a + k * 1.7) + .06 * math.sin(3 * a + k * 2.9) + .025 * math.sin(5 * a + k))
for k, c in enumerate(('#7d8a90', '#a89f8e', '#5f6f78', '#b7b4aa', '#8a7a6c', '#6f8385', '#979c9c', '#53616b')):
    M[f'stone{k}'] = material(f'stone{k}', c, 0.42, 0, 0.35)
    ring = lambda f, k=k: [(pebble(n, k) * f * math.cos(math.tau * n / 72), pebble(n, k) * f * math.sin(math.tau * n / 72) * .92) for n in range(72)]
    part(f'stone{k}', loft(f'stone{k}', [(ring(.9), 0)] + [(ring(math.cos(a) ** .55), 1.5 + 8 * math.sin(a)) for a in [math.radians(8 * j) for j in range(11)]], M[f'stone{k}'], 80))
part('buoy0', loft('float', edge(lambda i: circle(13 - i, 64), 0, 7, 3.5, 7), M['buoy'], 70), loft('band', [(circle(9.8, 64), 6.6), (circle(9.2, 64), 8.4), (circle(6.4, 64), 8.6)], M['white'], 60), loft('mast', edge(lambda i: circle(4.4 - i, 40), 7, 15, 2.6, 6), M['buoy'], 70))
def assemble():
    wear(M['paint'], COL['paint'], printed()); put('body', 'body')
    put('tray', 'tray', g['x'] + g['w'] / 2, g['y'] + g['h'] / 2); put('nest', 'nest', t['x'] + t['w'] / 2, t['y'] + t['h'] / 2)
    if ONLY & {'thumb', 'sketch'}:      # in the list's picture and the drawing they lie about in the water
        for i, (x, y) in enumerate(((.24, .3), (.7, .22), (.84, .7), (.36, .8), (.12, .62), (.5, .16), (.64, .84), (.9, .3))): put(f'stone{i}', f'stone{i}', g['x'] + x * g['w'], g['y'] + y * g['h'])
        put('buoy0', 'buoy0', g['x'] + .5 * g['w'], g['y'] + .55 * g['h'])
    else:
        for i, (x, y) in enumerate(s['stone']): put(f'stone{i}', f'stone{i}', x, y)
        put('buoy0', 'buoy0', *s['buoy'][0])
