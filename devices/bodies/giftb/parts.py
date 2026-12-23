# TYPEWRITER: an enamelled case with a roller and its paper, a dark basket with the type bars lying in a fan, round glass keys on a sunken deck. Runs inside ../make.py
exec(compile((HERE.parent / 'sundvakt.py').read_text(encoding='utf-8'), 'sundvakt.py', 'exec'))
p, r, b, sp = L['paper'], L['roller'], L['basket'], L['space']
M['ink'] = material('keyink', COL['ink'], .3, 0, .8)
M['rubber'] = material('rubber', '#1b1a1e', .75, 0, .1); M['sheet'] = material('sheet', '#efe7d2', .85); M['chrome'] = material('chrome', '#d8dadd', .16, 1); M['deck'] = material('deck', '#16201f', .55, 0, .3); M['type'] = material('type', '#8d9299', .3, 1); M['ribbonred'] = material('ribbonred', '#7c1f1c', .9)
def lying(name, rad, length, mat, ribs=0):      # a roller along x, its middle at 0
    me = loft(name, edge(lambda i: fluted(rad - i, rad * .07, ribs, ribs * 8) if ribs else circle(rad - i, 72), 0, length, 1.2, 3), mat, 30)
    me.transform(Matrix.Translation((-length / 2 * U, 0, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')); return me
part('paper', box('sheetflat', -p['w'] / 2, p['w'] / 2, -p['h'] / 2 - 8, p['h'] / 2, 6, 7, M['sheet']))
part('paperrest', loft('restplate', edge(lambda i: rounded(p['w'] + 26, p['h'] + 6, 8, i), 0, 5, 1.5, 3), M['deck']))
part('roller', lying('platen', r['r'], r['w'], M['rubber'])); part('rollerknob', lying('platenknob', r['r'] + 3, 18, M['ink'], 24), lying('axle', 5, 44, M['chrome']))
part('bail', lying('bailrod', 2.6, r['w'] - 30, M['chrome'])); part('bailwheel', lying('bailrubber', 5.5, 14, M['rubber']))
def fan(rad, a0, a1, n=48): return [(rad * math.cos(a0 + (a1 - a0) * i / n), rad * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
def basket(i): return fan(b['r'] + 12 - i, 0, math.pi) + [(-b['r'] - 12 + i, -14 + i), (b['r'] + 12 - i, -14 + i)]
part('well', loft('welledge', [(basket(0), .2), (basket(0), 3), (basket(2.5), 4.4), (basket(5), 3), (basket(5), .6)], M['chrome'], 30, cap=False), loft('wellfloor', [(basket(4), 0), (basket(4), .8)], M['pit'], 20))
for i in range(L['bars']):       # the bars lie side by side, their type at the outer end
    a = math.pi * (i + .5) / L['bars']; c, s_ = math.cos(a), math.sin(a); q = lambda d, w: (c * d - s_ * w, s_ * d + c * w)
    R = b['r']
    part(f'bar{i}', loft(f'arm{i}', [([q(12, -1), q(R - 6, -1), q(R - 6, 1), q(12, 1)], 1), ([q(12, -1), q(R - 6, -1), q(R - 6, 1), q(12, 1)], 5 + (i % 2) * .6)], M['type'], 20), loft(f'slug{i}', [([q(R - 8, -2.6), q(R + 2, -2.6), q(R + 2, 2.6), q(R - 8, 2.6)], 2), ([q(R - 8, -2.6), q(R + 2, -2.6), q(R + 2, 2.6), q(R - 8, 2.6)], 8)], M['chrome'], 20))
part('hub', loft('hubdisc', edge(lambda i: circle(13 - i, 64), 0, 8, 1.5, 3), M['chrome']))
for side in (-1, 1): part(f'spool{side}', loft(f'spooldisc{side}', edge(lambda i: circle(20 - i, 80), 0, 5, 1, 3), M['chrome']), loft(f'spoolribbon{side}', edge(lambda i: circle((16 if side < 0 else 12) - i, 80), 5, 6.5, .6, 2), M['ribbonred']), loft(f'spoolpin{side}', edge(lambda i: circle(4 - i, 32), 6, 11, 1, 3), M['chrome']))
part('deckplate', rim(lambda i: rounded(474, 172, 24, i), 'chrome'), flat(rounded(460, 158, 18), 'deck', 1.2))
for col in {k['color'] for k in L['keys']}:
    part('key_' + col, loft('keystem' + col, edge(lambda i: circle(5 - i, 24), 0, 8, .5, 2), M['type']), loft('keyring' + col, [(circle(17, 80), 8), (circle(17, 80), 12), (circle(16, 80), 13.4), (circle(14.6, 80), 13.4), (circle(14, 80), 12.4)], M['chrome'], 40, cap=False), loft('keyglass' + col, [(circle(14.8, 80), 10), (circle(14.4, 80), 12.4), (circle(10, 80), 11.6), (circle(5, 80), 11.2)], M[col], 60))
part('spacebar', loft('spacetop', edge(lambda i: rounded(sp['w'] - 2 * i, sp['h'] - 2 * i, 12 - i), 2, 12, 3, 4), M['ink']))
def assemble():
    wear(M['paint'], COL['paint'], printed(), .1, 6, (W, H, 0)); put('body', 'body')
    put('paperrest', 'paperrest', p['x'] + p['w'] / 2, p['y'] + p['h'] / 2 + 4); put('paper', 'paper', p['x'] + p['w'] / 2, p['y'] + p['h'] / 2)
    mid = r['x'] + r['w'] / 2; put('roller', 'roller', mid, r['y'] + r['r'], 9)
    for i, x in enumerate((r['x'] - 14, r['x'] + r['w'] + 14)): put(f'rollerknob{i}', 'rollerknob', x, r['y'] + r['r'], 9)
    put('bail', 'bail', mid, r['y'] - 6, 13)
    for i in range(3): put(f'bailwheel{i}', 'bailwheel', mid + (i - 1) * 150, r['y'] - 6, 13)
    put('well', 'well', b['x'], b['y']); put('hub', 'hub', b['x'], b['y'])
    for i in range(L['bars']): put(f'bar{i}', f'bar{i}', b['x'], b['y'], 1)
    for side in (-1, 1): put(f'spool{side}', f'spool{side}', b['x'] + side * 142, b['y'] - 46)
    put('deckplate', 'deckplate', 458, 368)
    for i, k in enumerate(L['keys']): put(f'key{i}', 'key_' + k['color'], k['x'], k['y'])
    put('spacebar', 'spacebar', sp['x'] + sp['w'] / 2, sp['y'] + sp['h'] / 2)
