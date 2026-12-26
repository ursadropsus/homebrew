# BROKEN BEAT: a glass clock in a brass ring, its edge one round of the beat, and a pair of wings on the big knob (the lamb's, from PIANO ROLL). The hits are drawn by the page; here are some for the list's picture and the drawing. Runs inside ../make.py
exec(compile((HERE.parent / 'lumen.py').read_text(encoding='utf-8'), 'lumen.py', 'exec'))
M['gold'] = material('gold', COL['gold'], .3, 0, .5); M['glass'] = material('glass', COL['glass'], .12, 0, 1); M['cream'] = material('cream', '#f6ead0', .5); M['amber'] = material('amber', '#ffb43c', .4); M['blue'] = material('blue', '#7fb2ff', .4); M['rose'] = material('rose', '#ff7d8e', .4)
d = L['dial']; R = d['w'] / 2; mid = lambda q: (q['x'] + q['w'] / 2, q['y'] + q['h'] / 2); disc = lambda r, x=0, y=0, n=96: [(x + r * a, y + r * c) for a, c in circle(1, n)]
part('ring', loft('ring', [(disc(R + r), z) for r, z in ((11, 0), (11, 3), (9.5, 5.4), (7, 6.6), (4, 6.4), (1.5, 4), (.5, 1), (.5, 0))], M['brass'], 60, cap=False), loft('floor', [(disc(R + 1), 0), (disc(R + 1), .4)], M['glass'], 20),
     *[loft('mark', [([(math.cos(a) * u - math.sin(a) * v, math.sin(a) * u + math.cos(a) * v) for u, v in ((R + 3.4, -.8), (R + 9.2, -.8), (R + 9.2, .8), (R + 3.4, .8))], z) for z in (5, 7)], M['pit'], 20) for a in [math.tau / 4 - math.tau * i / 9 for i in range(9)]])
for q in L['buttons']: part('b_' + q['id'], loft('well', soft(q['w'] + 5, q['h'] + 5, 7, 0, 1.4, .6), M['pit'], 40), loft('key', soft(q['w'], q['h'], 6, .5, q['lift'], 2.8, 5), M[q['color']], 60))
def feather(x, y, l, w, a, z):
    c, s_ = math.cos(a), math.sin(a); return loft('feather', [([(x + l * math.cos(b) * u * c - w * math.cos(b) * v * s_, y + l * math.cos(b) * u * s_ + w * math.cos(b) * v * c) for u, v in circle(1, 28)], z + 2.2 * math.sin(b)) for b in [math.radians(k) for k in range(-10, 90, 10)]], M['brass'], 60)
for side in (-1, 1): part(f'wing{side}', *[feather(side * (37 + dx), dy, l, 3.4, (math.pi - a) if side < 0 else a, 1 + i * .8) for i, (dx, dy, l, a) in enumerate(((6, 7, 11.5, .72), (6.5, 1.5, 10, .42), (5, -3.4, 7.6, .14)))])
def face():      # a round of the beat: outside the kicks, then snares, and what stands in for them
    at = lambda s, r: (math.sin(math.tau * s / 36) * r, math.cos(math.tau * s / 36) * r); dot = lambda s, r, k, m: loft('dot', [(disc(k, *at(s, r), 24), .4), (disc(k, *at(s, r), 24), 1.2)], M[m], 20)
    return [dot(s, 98, 6.5, 'cream') for s in (0, 5, 12, 17)] + [dot(s, 98, 4, 'cream') for s in (2, 18)] + [dot(s, 78, 6.5, 'amber') for s in (4, 16)] + [dot(s, 78, 3, 'amber') for s in (10, 11, 14)] + [dot(s, 78, 6, m) for s, m in ((7, 'blue'), (20, 'rose'), (20.67, 'rose'), (21.33, 'rose'))] + [
        loft('arc', [([(math.sin(math.tau * u / 36) * r, math.cos(math.tau * u / 36) * r) for r, us in ((103, [a + (b - a) * i / 12 for i in range(13)]), (70, [b - (b - a) * i / 12 for i in range(13)])) for u in us], z) for z in (.4, 1.2)], M['blue'], 20) for a, b in ((24.1, 24.5), (24.8, 25.3), (25.7, 26.4), (26.9, 28), (28.6, 30.2), (31, 35.6))]
part('face', *face())
def assemble():
    stand(); put('ring', 'ring', *mid(d))
    for q in L['buttons']: put('b_' + q['id'], 'b_' + q['id'], *mid(q))
    for side in (-1, 1): put(f'wing{side}', f'wing{side}', *L['wings'])
    if ONLY & {'thumb', 'sketch', 'icon'}: put('face', 'face', *mid(d))
