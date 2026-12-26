# HORSEHEAD FIDDLE: a box that is wider at the bottom, a long neck, two pegs like ears. Its front (skin with studs, or lacquered wood with two sound holes), the carved head and the bow are extras.
# Runs inside ../make.py
exec(compile((HERE.parent / 'tenger.py').read_text(encoding='utf-8'), 'tenger.py', 'exec'))
F, S, B = L['fiddle'], L['string'], L['bow']; X, T, E, Z = F['x'], -F['top'], -F['bottom'], F['h']; w0, w1 = F['wide']
M['skin'] = material('skin', '#e0c79c', .62, 0, .12); M['lacquer'] = material('lacquer', '#1f6b52', .22, 0, .9); M['walnut'] = material('walnut', '#4a2413', .36, 0, .5); M['carved'] = material('carved', '#b4733a', .38, 0, .55); M['mane'] = material('mane', '#1c0f0b', .5, 0, .3); M['redink'] = material('redink', '#a5301b', .6); M['gold'] = material('gold', '#e0b04a', .3, .8)
def trap(i, up=0):             # the box's outline, i in from its edge, corners cut round
    a, b, t, e = w0 - i, w1 - i, T - i, E + i; c = 7; k = (b - a) / (t - e)
    return [(b - c, e), (b - c * .3, e + c * .3), (b - k * c, e + c), (a + k * c, t - c), (a - c * .3, t - c * .3), (a - c, t), (-a + c, t), (-a + c * .3, t - c * .3), (-a - k * c, t - c), (-b + k * c, e + c), (-b + c * .3, e + c * .3), (-b + c, e)]
def slab(name, i, z0, z1, mat, cut=1.5): return loft(name, [(trap(i), z0), (trap(i), z1 - cut), (trap(i + cut * .35), z1 - cut * .3), (trap(i + cut), z1)], mat, 35)
def solid(name, pts, z0, z1, mat, cut=2, r=None):       # any outline, its upper edge rounded: every corner moves in along its own two sides
    n = len(pts); area = sum(pts[k][0] * pts[(k + 1) % n][1] - pts[(k + 1) % n][0] * pts[k][1] for k in range(n)); q = pts if area > 0 else pts[::-1]
    def inset(d):
        out = []
        for k in range(n):
            (ax, ay), (bx, by), (cx, cy) = q[k - 1], q[k], q[(k + 1) % n]; u = (bx - ax, by - ay); v_ = (cx - bx, cy - by); lu, lv = math.hypot(*u), math.hypot(*v_)
            nx, ny = -u[1] / lu - v_[1] / lv, u[0] / lu + v_[0] / lv; l = max(.6, (nx * nx + ny * ny) / 2); out.append((bx + nx / l * d, by + ny / l * d))
        return out
    return loft(name, [(q, z0), (q, z1 - cut)] + [(inset(cut * (1 - math.cos(a))), z1 - cut + cut * math.sin(a)) for a in [math.radians(18 * k) for k in range(1, 6)]], mat, 42)
def smooth(pts, n=6):          # a soft closed line through these points
    out = []; m = len(pts)
    for k in range(m):
        p0, p1, p2, p3 = pts[k - 1], pts[k], pts[(k + 1) % m], pts[(k + 2) % m]
        for j in range(n): t = j / n; out.append(tuple(.5 * (2 * p1[i] + (p2[i] - p0[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t * t + (3 * p1[i] - p0[i] - 3 * p2[i] + p3[i]) * t ** 3) for i in (0, 1)))
    return out
def lying(name, x0, x1, y, r, z, mat, cut=1.5, n=28, r1=None):      # a round bar from left to right
    r1 = r if r1 is None else r1; ring = lambda x, q: [(x * U, (y + q * math.cos(math.tau * i / n)) * U, (z + q * math.sin(math.tau * i / n)) * U) for i in range(n)]
    v = [p for x, q in ((x0, r - cut), (x0 + cut, r), (x1 - cut, r1), (x1, r1 - cut)) for p in ring(x, q)]
    return mesh(name, v, [(k * n + i, (k + 1) * n + i, (k + 1) * n + (i + 1) % n, k * n + (i + 1) % n) for k in range(3) for i in range(n)] + [tuple(range(n)), tuple(reversed(range(3 * n, 4 * n)))], mat, 40)
# the box, the neck that goes over it, pegs, tail
part('box', slab('sides', 0, 0, Z - 3, M['walnut'], 2), slab('line', 2.5, Z - 5, Z - 1.6, M['gold'], .6))
nb = -S['nut']
part('neck', box('neck', -6.5, 6.5, T - 16, nb + 8, 14, Z + 6, M['walnut']), solid('fingerboard', [(-6, T - 14), (6, T - 14), (5, nb), (-5, nb)], Z + 5, Z + 9, M['mane'], 1.2), box('nut', -7, 7, nb - 2, nb + 1.5, Z + 6, S['z'], M['bone']))
part('pegs', *[g for i, (s, y) in enumerate(((-1, nb + 5), (1, nb - 9))) for g in (lying(f'shaft{i}', *sorted((s * 4, s * 24)), y, 3, Z - 2, M['walnut'], .6), lying(f'collar{i}', *sorted((s * 10, s * 13)), y, 4.8, Z - 2, M['gold'], .8), solid(f'grip{i}', smooth([(s * 21, y - 3), (s * 30, y - 8), (s * 43, y - 6), (s * 45, y), (s * 43, y + 6), (s * 30, y + 8), (s * 21, y + 3)], 4), Z - 7, Z + 3, M['carved'], 3))])
part('tail', solid('tailpiece', [(-8, E + 4), (8, E + 4), (6, E + 13), (-6, E + 13)], Z - 1, Z + 6, M['walnut'], 1.5), disc('button', 0, E - 1, 5, 4, Z - 4, M['bone'], 2))
# the bridge: two feet and a waist
def bridge(z): y = -S['bridge']; return [solid('bridge' + str(z), [(-19, y - 3), (-9, y - 2), (9, y - 2), (19, y - 3), (19, y + 3), (9, y + 2.4), (-9, y + 2.4), (-19, y + 3)], z, z + 4, M['bone'], 1), solid('saddle' + str(z), [(-11, y - 1.6), (11, y - 1.6), (11, y + 1.8), (-11, y + 1.8)], z + 2, S['z'], M['bone'], 1)]
m = (T + E) / 2; edgeat = lambda y, i: w0 + (w1 - w0) * (T - y) / (T - E) - i
# HERDER's front: skin, tacked on with brass studs, a red knot of luck painted on it
studs = [(s * edgeat(T - 9 - k * (T - E - 18) / 7, 6), T - 9 - k * (T - E - 18) / 7) for s in (-1, 1) for k in range(8)] + [(-w1 + 18 + k * (2 * w1 - 36) / 5, E + 6) for k in range(6)] + [(s * 24, T - 6) for s in (-1, 1)]
def ring(name, x, y, r, t, z, mat): return loft(name, [([(x + a, y + b) for a, b in circle(q, 40)], h) for q, h in ((r, z - .2), (r, z + .5), (r - t, z + .5), (r - t, z - .2))], mat, 20, cap=False)
knot = [ring(f'k{i}', x, y, 9, 2, Z + .8, M['redink']) for i, (x, y) in enumerate([(s * 27 + a, m - 2 + b) for s in (-1, 1) for a, b in ((-6, 0), (6, 0), (0, 8), (0, -8))])]
part('skin', slab('hide', 3.5, Z - 4, Z + .8, M['skin'], 2.4), *[disc(f'stud{i}', x, y, 2.6, Z, Z + 2.6, M['brass'], 1.6) for i, (x, y) in enumerate(studs)], *knot, *bridge(Z + .8))
# CONCERT's front: green lacquer, a gold line, two sound holes, horn curls in the corners
def fhole(s): y = m + 4; c = [(26, 25), (30, 23), (29, 15), (30, 0), (31, -15), (36, -23), (32, -26), (27, -21), (26, -6), (25, 8), (24, 18)]; return solid(f'hole{s}', smooth([(s * a, y + b) for a, b in c], 5), Z + .6, Z + 1.3, M['mane'], .1)
dots = [disc(f'eye{s}{b}', s * (22.5 if b > 0 else 35.5), m + 4 + b, 4, Z + .6, Z + 1.3, M['mane'], .1) for s in (-1, 1) for b in (24, -24)]
curl = [ring(f'curl{s}{e}{r}', s * (edgeat(y, 15)), y, r, 1.4, Z + 1, M['gold']) for s in (-1, 1) for e, y in ((0, T - 15), (1, E + 15)) for r in (6.5, 3)]
part('wood', slab('belly', 3.5, Z - 4, Z + 1, M['lacquer'], 2.4), loft('gilt', [(trap(6.4), Z + .4), (trap(6.4), Z + 1.4), (trap(7.6), Z + 1.4), (trap(7.6), Z + .4)], M['gold'], 20, cap=False), fhole(-1), fhole(1), *dots, *curl, *bridge(Z + 1))
# the head, looking right: a neck that bends, jaw, muzzle, two ears, a mane in locks, a bridle
y0 = nb + 6; P = lambda pts: [(x, y0 + y) for x, y in pts]
face = smooth([(-9, 0), (9, 0), (10, 10), (13, 20), (18, 24), (23, 22), (30, 17), (38, 13), (44, 15), (46, 21), (43, 28), (35, 36), (28, 45), (22, 53), (13, 57), (3, 55), (-7, 47), (-13, 34), (-13, 18)], 5)
ear = lambda n, dx, z: solid(n, smooth([(12 + dx, 52), (20 + dx, 53), (22 + dx, 62), (18 + dx, 73), (12 + dx, 64)], 4), 12, z, M['carved'], 2.5)
locks = [solid(f'lock{i}', smooth([(x, y), (x - 9, y + 5), (x - 17, y - 1), (x - 21, y - 11), (x - 12, y - 8), (x - 3, y - 9)], 4), 11 + i % 2 * 1.5, 26 + i % 2 * 2, M['mane'], 3) for i, (x, y) in enumerate([(9, 60), (1, 56), (-4, 47), (-7, 37), (-8, 26), (-7, 15)])]
def shifted(gs): 
    for me in gs: me.transform(Matrix.Translation((0, y0 * U, 0)))
    return gs
part('head', *shifted([ear('ear2', -8, 17), solid('face', face, 8, 28, M['carved'], 6), ear('ear1', 1, 29), *locks, solid('cheek', smooth([(10, 27), (18, 25), (25, 30), (24, 40), (15, 44), (8, 37)], 5), 24, 31, M['carved'], 4),
     disc('lid', 22.6, 40.8, 5, 26, 30.4, M['carved'], 2), disc('eye', 22.8, 40.4, 3.8, 29, 32.4, M['mane'], 2.2), disc('glint', 23.8, 41.8, 1.1, 32, 32.9, M['bone'], .4), disc('nostril', 41, 21.5, 2, 24, 28.6, M['mane'], .4), solid('mouth', [(33, 17.2), (44, 18.4), (44, 19.4), (33, 18.4)], 24, 28.5, M['mane'], .2),
     solid('noseband', [(29.5, 18), (33, 16.6), (38.5, 31.5), (35, 35)], 25, 29.6, M['blue'], 1), solid('cheekstrap', [(31, 23), (32.4, 26.4), (13.4, 36.6), (9, 54), (5.6, 53), (10.6, 34)], 26, 31.4, M['blue'], 1), disc('ring', 32, 24.6, 2.8, 28, 33, M['gold'], 1.2), disc('ring2', 12, 35.6, 2.4, 28, 32.8, M['gold'], 1),
     solid('forelock', smooth([(5, 60), (14, 61), (24, 55), (27, 49), (19, 52), (9, 53)], 4), 26, 32, M['mane'], 2.6)]))
# the bow: a stick of willow, bent away from its hair, a wrapped grip
half = B['long'] / 2; arch = [(-half + B['long'] * t, 9 + 13 * math.sin(math.pi * min(1, t * 1.02)) ** .8) for t in [i / 40 for i in range(41)]]
def rodalong(name, pts, r, z, mat, n=14):
    v, f = [], []
    for k, (x, y) in enumerate(pts):
        (ax, ay), (bx, by) = pts[max(0, k - 1)], pts[min(len(pts) - 1, k + 1)]; l = math.hypot(bx - ax, by - ay); nx, ny = -(by - ay) / l, (bx - ax) / l
        v += [((x + nx * r * math.cos(a)) * U, (y + ny * r * math.cos(a)) * U, (z + r * math.sin(a)) * U) for a in [math.tau * i / n for i in range(n)]]
    m_ = len(pts); f = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(m_ - 1) for i in range(n)] + [tuple(range(n)), tuple(reversed(range((m_ - 1) * n, m_ * n)))]
    return mesh(name, v, f, mat, 50)
bz = B['z']
part('bow', rodalong('stick', arch, 2.6, bz + 3, M['walnut']), *[box(f'hair{i}', -half + 5, half - 5, -1.6 + i * 1.1, -1 + i * 1.1, bz - 1, bz + .6, M['hair']) for i in range(4)], solid('tip', [(-half - 1, -4), (-half + 7, -3), (-half + 6, 11), (-half - 2, 12)], bz - 3, bz + 5, M['bone'], 1.5),
     solid('frog', [(half - 20, -4), (half - 3, -4), (half - 1, 11), (half - 16, 14)], bz - 3, bz + 5.6, M['mane'], 1.5), rodalong('wrap', arch[31:39], 3.6, bz + 3, M['blue']), *[disc(f'end{i}', half + 1, 10, 4, bz - 1, bz + 7, M['gold'], 1.6) for i in (0,)])
def assemble():
    stand()
    for k in ('box', 'neck', 'pegs', 'tail', 'skin', 'wood', 'head'): put(k, k, X, 0)
    put('bow', 'bow', X, B['y'])
    for b in L['buttons']: put('b_' + b['id'], 'b_' + b['id'], b['x'] + b['w'] / 2, b['y'] + b['h'] / 2)
for b in L['buttons']: part('b_' + b['id'], loft('keywell', plate(b['w'] + 6, b['h'] + 6, 8, 0, 1.6, .7), M['dark']), loft('key', plate(b['w'], b['h'], 6, 1, b['lift'], 2.6), M['blue']))
