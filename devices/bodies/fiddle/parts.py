# FIDDLE: an old varnished fiddle, scroll up, on a porch board; its bow is a picture of its own. The strings are drawn live. Runs inside ../make.py
exec(compile((HERE.parent / 'levee.py').read_text(encoding='utf-8'), 'levee.py', 'exec'))
F, S, B = L['fiddle'], L['string'], L['bow']; X, T, E = F['x'], F['top'], F['bottom']; N = E - T
M['ebony'] = material('ebony', '#15110f', .3, 0, .5); M['maple'] = material('maple', '#7c3a16', .24, 0, .9); mixed(M['maple'], ('#5a240c', '#94501f'), (1, 16, 1), 2.6)
M['belly'] = material('belly', '#a8541f', .2, 0, 1); mixed(M['belly'], ('#8a3c12', '#c8752c'), (26, .6, 1), 3, 5); M['line'] = material('line', '#1d0f08', .5); M['pale'] = material('pale', '#d9b27a', .42, 0, .3); M['mother'] = material('mother', '#e6e4da', .2, .2, .8); M['silver'] = material('silver', '#d6d3cb', .22, 1); M['hair'] = material('hair', '#e9e2cf', .6)
half = [(0, 0), (22, 1), (42, 12), (55, 33), (56, 52), (49, 68), (45, 77), (53, 85), (52, 88), (42, 98), (37, 113), (37, 128), (43, 143), (55, 154), (56, 157), (56, 162), (66, 180), (69, 200), (61, 224), (38, 239), (0, 242)]      # half its outline, from the neck down
half = [(x, -y * N / 242) for x, y in half]; mid = -N * .52; shape = curve(half + [(-x, y) for x, y in half[-2:0:-1]], 8)
small = lambda k: [(x * k, mid + (y - mid) * k) for x, y in shape]
arch = lambda k: 11 + 9 * (1 - ((k - .06) / .94) ** 2) ** .8 if k > .06 else 20      # how high the belly is, by how far out
body = [plank('ribs', small(.965), 0, 9, .6, M['maple'], 2), plank('edge', shape, 7.6, 12, 1.8, M['maple']), loft('belly', [(small(.965), 11)] + [(small(k), arch(k)) for k in (.95, .9, .84, .76, .66, .54, .4, .24, .08)], M['belly'], 60)]
def rim(name, k0, k1, z, mat): return loft(name, [(small(k0), z), (small(k0), z + .5), (small(k1), z + .5), (small(k1), z)], mat, 30, cap=False)
body += [rim('purfling', .955, .938, 12.1, M['line'])]
def fhole(s):
    c = [(-3, 25), (2.5, 23.5), (4.2, 17), (2.6, 4), (1.8, -8), (3.6, -17), (8, -23), (13, -20.5), (13.5, -26), (7, -28), (.4, -23), (-2.2, -13), (-1.6, 1), (.2, 14), (-1, 19), (-5, 20.5)]; y0 = T - S['bridge'] + 4
    return [plank(f'f{s}', curve([(s * (a * -1 + 27), b + y0) for a, b in (c if s < 0 else c[::-1])], 5), 10, 19.4, .1, M['pit'], 1)] + [moved(disc(f'eye{s}{d}', 3.6, 19.5, M['pit'], 24), s * (27 + a), y0 + b) for d, a, b in ((0, 4.2, 21.5), (1, -11.6, -22.6))]
body += fhole(-1) + fhole(1)
br = T - S['bridge']      # the bridge: feet, waist, a rounded top
body += [box('foot1', -17, -8, br - 1.6, br + 1.6, 17, 23, M['pale']), box('foot2', 8, 17, br - 1.6, br + 1.6, 17, 23, M['pale']), box('waist', -13, 13, br - 1.4, br + 1.4, 22, 27, M['pale']), box('top', -16.5, 16.5, br - 1.2, br + 1.2, 26.5, S['z'] - .6, M['pale'])]
tail = T - S['tail']
body += [plank('tailpiece', curve([(-13, tail + 2), (13, tail + 2), (12, tail - 10), (7, tail - 40), (4, -N + 8), (-4, -N + 8), (-7, tail - 40), (-12, tail - 10)], 5), 20, 28, 2.4, M['ebony']), box('fret', -12.5, 12.5, tail - 2, tail, 27, 30.5, M['bone'])] + [moved(dome(f'tuner{k}', 2.3, 29, 3.4, M['silver'], 20), -9.6 + 6.4 * k, tail - 7) for k in range(4)] + [moved(dome('button', 5, 6, 4, M['ebony'], 24), 0, -N - 3)]
body += [plank('chin', curve([(-56, -N + 48), (-36, -N + 58), (-17, -N + 46), (-14, -N + 22), (-26, -N + 5), (-48, -N + 16)], 8), 18, 27, 4, M['ebony'], 6), box('clamp', -30, -22, -N - 3, -N + 8, 4, 22, M['silver'])]
nb = T - S['nut']; fe = T - S['board']                                     # neck and fingerboard, then the pegbox and the scroll
neck = [plank('neck', [(-11, -4), (11, -4), (8.6, nb), (-8.6, nb)], 3, 18, 2, M['maple'], 3), plank('board', [(-17.5, fe), (17.5, fe), (11, nb), (-11, nb)], 21, 28.5, 2.6, M['ebony'], 5), box('nut', -11, 11, nb - 1.5, nb + 2.5, 18, 31, M['bone'])]
neck += [plank('pegbox', [(-9.4, nb + 2), (9.4, nb + 2), (7.4, nb + 50), (-7.4, nb + 50)], 4, 19, 1.8, M['maple'], 3), plank('slot', [(-5, nb + 5), (5, nb + 5), (3.6, nb + 45), (-3.6, nb + 45)], 18.4, 19.3, .1, M['pit'], 1)]
neck += [moved(dome('curl', 9.6, 12, 13, M['maple'], 48), 0, nb + 58), moved(turned('turn', [(7.2, 21), (6.6, 23.4), (5.2, 23.4), (4.8, 21)], M['line'], 40), 0, nb + 58), moved(dome('eye', 3.4, 23, 3, M['maple'], 24), 0, nb + 58)] + [moved(block(f'ear{s}', 6, 11, 11, 18, M['maple'], 2.8, 2), s * 11.4, nb + 58) for s in (-1, 1)]
def lying(name, x0, x1, y, r, z, mat, n=24):
    ring = lambda x, q: [(x * U, (y + q * math.cos(math.tau * i / n)) * U, (z + q * math.sin(math.tau * i / n)) * U) for i in range(n)]; v = [p for x, q in ((x0, r - .7), (x0 + .7, r), (x1 - .7, r), (x1, r - .7)) for p in ring(x, q)]
    return mesh(name, v, [(k * n + i, (k + 1) * n + i, (k + 1) * n + (i + 1) % n, k * n + (i + 1) % n) for k in range(3) for i in range(n)] + [tuple(range(n)), tuple(reversed(range(3 * n, 4 * n)))], mat, 40)
for k, (s, y) in enumerate(((-1, 10), (1, 19), (-1, 29), (1, 39))): neck += [lying(f'peg{k}', *sorted((-s * 9, s * 22)), nb + y, 1.9, 13, M['ebony']), moved(block(f'grip{k}', 13, 9, 9, 17, M['ebony'], 4.2, 2.6), s * 27, nb + y), moved(dome(f'dot{k}', 1.3, 16.6, .8, M['mother'], 16), s * 27, nb + y)]
part('body', *body); part('neck', *neck)
q = B['long'] / 2; z = B['z']; stick = [(-q + B['long'] * t, 8.5 - 3.6 * math.sin(math.pi * t)) for t in [i / 40 for i in range(41)]]
def rod(name, pts, r, z, mat, n=14):
    v = []
    for k, (x, y) in enumerate(pts):
        (ax, ay), (bx, by) = pts[max(0, k - 1)], pts[min(len(pts) - 1, k + 1)]; l = math.hypot(bx - ax, by - ay); nx, ny = -(by - ay) / l, (bx - ax) / l; v += [((x + nx * r * math.cos(a)) * U, (y + ny * r * math.cos(a)) * U, (z + r * math.sin(a)) * U) for a in [math.tau * i / n for i in range(n)]]
    m = len(pts); return mesh(name, v, [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(m - 1) for i in range(n)] + [tuple(range(n)), tuple(reversed(range((m - 1) * n, m * n)))], mat, 50)
part('bow', rod('stick', stick, 2.2, z + 3, M['maple']), *[box(f'hair{i}', -q + 4, q - 16, -2.4 + i * 1.1, -1.7 + i * 1.1, z - 1, z + .6, M['hair']) for i in range(5)], plank('tip', [(-q - 2, 11), (-q - 1, -4), (-q + 5, -3), (-q + 9, 9)][::-1], z - 2, z + 5, 1.2, M['maple'], 3), box('ivory', -q - 1.6, -q + 5, -4.8, -3, z - 2, z + 4.6, M['bone']),
     plank('frog', [(q - 20, 7), (q - 18, -4), (q - 3, -4), (q - 2, 7)][::-1], z - 2.5, z + 5.5, 1.2, M['ebony'], 3), moved(dome('pearl', 2.4, z + 5.2, .8, M['mother'], 20), q - 11, 1.4), rod('wrap', stick[32:37], 3, z + 3, M['silver']), moved(block('screw', 5, 5.6, z, z + 6, M['silver'], 1.4, 1), q + 2, 8.4))
for i, q_ in enumerate(L['plates']): part(f'plate{i}', block(f'sheet{i}', q_['w'], q_['h'], 0, 2.4, M['tin'], 5, .8))
part('tack', dome('tack', 4, 2.2, 2, M['oldsteel'], 32))
def assemble():
    stand(); put('body', 'body', X, T); put('neck', 'neck', X, T); put('bow', 'bow', X, B['y'])
    for i, q in enumerate(L['plates']):
        put(f'plate{i}', f'plate{i}', q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
        for k, (x, y) in enumerate(((9, 9), (q['w'] - 9, 9), (9, q['h'] - 9), (q['w'] - 9, q['h'] - 9))): put(f'tack{i}{k}', 'tack', q['x'] + x, q['y'] + y)
