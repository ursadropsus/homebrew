# ACCOMPANIST: a dark window for the overtones (drawn live) and the four players on felt: a horsehead fiddle, a jaw harp, a box of strings, a shaman's drum.
# Runs inside ../make.py
exec(compile((HERE.parent / 'tenger.py').read_text(encoding='utf-8'), 'tenger.py', 'exec'))
w, f, k = L['hairs'], L['felt'], L['mic']; mid = lambda q: (q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
part('window', frame('rim', w['w'] + 18, w['h'] + 18, 7, 6, 8, 2.5, M['brass']), frame('rim2', w['w'] + 8, w['h'] + 8, 4, 4, 5, 1.5, M['blue']), box('back', -w['w']/2 - 3, w['w']/2 + 3, -w['h']/2 - 3, w['h']/2 + 3, 0, .6, M['dark']))
part('felt', *felt(f['w'], f['h']))
part('mic', loft('micwell', plate(k['w'] + 8, k['h'] + 8, 9, 0, 2, .8), M['dark']), loft('mickey', plate(k['w'], k['h'], 7, 1, 10, 3), M['blue']))
# the fiddle: a box narrower at the top, painted green, a long neck, two strings of horsehair and the carved head of a horse
trap = [(-19, -14), (-23, -56), (23, -56), (19, -14)]
horse = [(-4, 26), (5, 26), (8, 34), (13, 38), (21, 33), (24, 36), (22, 42), (13, 50), (8, 56), (6, 52), (1, 53), (-4, 47), (-6, 38)]
part('fiddle', prism('fbox', trap, 0, 13, M['pale']), prism('ftop', [(x * .88, y * .93 - 2.5) for x, y in trap], 12, 14, M['green']), box('neck', -3, 3, -18, 28, 10, 17, M['dark']),
     prism('horse', horse, 9, 18, M['pale']), box('mane', -7, -3, 30, 50, 9, 20, M['dark']), *[box(f'hair{i}', x - .7, x + .7, -52, 27, 18.4, 19.4, M['hair']) for i, x in enumerate((-1.9, 1.9))],
     box('fbridge', -8, 8, -43, -40, 13, 18.4, M['hair']), *[box(f'peg{i}', *((-18, -4) if i else (5, 19)), 21 + 4 * i, 24 + 4 * i, 11, 14, M['dark']) for i in (0, 1)], *[disc(f'hole{i}', x, -29, 3.2, 13, 14.4, M['dark'], .2) for i, x in enumerate((-9, 9))])
# the jaw harp: a bent iron frame, and the thin tongue that swings between its arms
cy, R1, R2, a0 = -24, 25, 16, math.radians(72); arc = lambda r, a, b, n=40: [(r * math.cos(a + (b - a) * i / n), cy + r * math.sin(a + (b - a) * i / n)) for i in range(n + 1)]
part('harp', *raised('iron', [[(8.4, 52), (3.4, 52)] + arc(R2, a0, math.pi - a0 - math.tau, 60) + [(-3.4, 52), (-8.4, 52)] + arc(R1, math.pi - a0 - math.tau, a0, 60)], 9, 1.4, M['steel']),
     box('tongue', -1.1, 1.1, cy - R1 + 1, 55, 6, 8, M['brass']), disc('hook', 0, 57, 3.6, 5, 13, M['brass'], 1.5), box('clamp', -5, 5, cy - R1 - 1, cy - R2 + 1, 3, 13, M['brass']))
# the box of strings nobody plays
part('zither', prism('zbox', [(-31, 52), (-31, -54), (31, -54), (31, 18)], 0, 12, M['blue']), prism('ztop', [(-27, 45), (-27, -50), (27, -50), (27, 15)], 11, 13, M['pale']),
     *[box(f'zs{i}', -23 + 4.2 * i - .45, -23 + 4.2 * i + .45, -47, 40 - 2.35 * i, 16, 16.9, M['hair']) for i in range(12)], box('zb', -26, 26, -42, -39, 12, 16.4, M['dark']), *[disc(f'zp{i}', -23 + 4.2 * i, 40 - 2.35 * i, 1.7, 12, 19, M['brass'], .7) for i in range(12)])
# the drum: a wooden hoop, a skin with a sun painted on it, jingles, and the beater
ray = lambda i: turn(box(f'ray{i}', -1.2, 1.2, 14, 23, 13.6, 14.3, M['red']), math.tau * i / 12)
M['red'] = material('red2', '#a5301b', .7); M['skin'] = material('skin', '#dcc39a', .7, 0, .1)
part('drum', disc('hoop', 0, 0, 41, 0, 13, M['dark'], 2), disc('skin', 0, 0, 37, 12, 13.8, M['skin'], 1.4), loft('sun', [(rounded(22, 22, 11), 13.6), (rounded(22, 22, 11), 14.3)], M['red']), *[ray(i) for i in range(12)],
     *[disc(f'jing{i}', 41 * math.cos(math.tau * (i + .5) / 9), 41 * math.sin(math.tau * (i + .5) / 9), 5, 6, 9 + i % 2, M['brass'], 1) for i in range(9)],
     turn(box('stick', -2.4, 2.4, -34, 22, 16, 20, M['pale']), -.7, 14, -20), disc('mallet', 28.4, -2.8, 9, 14, 25, M['felt'], 4))
def assemble():
    stand(); put('window', 'window', *mid(w)); put('felt', 'felt', *mid(f)); put('mic', 'mic', *mid(k))
    for q, name in zip(L['players'], ('fiddle', 'harp', 'zither', 'drum')): put(name, name, q['x'], q['y'], 3)
