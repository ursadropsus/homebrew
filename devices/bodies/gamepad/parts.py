# GAMEPAD: a controller of our own, twice (0: touchpad, left stick low; 1: none, left stick high), and the little box between its grips. Runs inside ../make.py
exec(compile((HERE.parent / 'kleinkram.py').read_text(encoding='utf-8'), 'kleinkram.py', 'exec'))
V = VARIANT or 0; B, DK, PAD = L['bases'][V], L['dock'], L['pad']; MID = W / 2
if V: COL.update(k1='#5fae5a', k2='#4f8fd0', k3='#e9b93a', k4='#d9513f')      # the four keys from the bottom clockwise, as people know them from either controller
for n in ('dock', 'trim', 'cap', 'glasspad', 'k1', 'k2', 'k3', 'k4'): M[n] = material(n, COL[n], *{'dock': (.4, 0, .4), 'trim': (.5, 0, .15), 'glasspad': (.3, 0, .3)}.get(n, (.32, 0, .5)))
if V: M['cap'] = material('capdark', '#1f2227', .35, 0, .5)
M['paint'].node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .5
EDGE = [[(347, 62), (430, 60), (500, 62), (560, 66), (612, 78), (642, 112), (662, 180), (676, 270), (682, 360), (676, 428), (650, 462), (618, 462), (592, 430), (566, 384), (534, 342), (490, 326), (420, 330), (347, 330)],
        [(347, 66), (430, 64), (500, 62), (560, 66), (610, 82), (640, 120), (664, 190), (682, 280), (686, 360), (674, 422), (646, 450), (612, 444), (584, 410), (556, 368), (520, 342), (470, 334), (410, 332), (347, 332)]][V]
def closed(p, n=520):
    """a smooth line through all these points, even steps, as px round the middle with y up, anticlockwise"""
    p = p + [(2 * MID - x, y) for x, y in p[-2:0:-1]]; k, out = len(p), []
    for i in range(k):
        a, b, c, d = (np.array(p[(i + j - 1) % k], float) for j in range(4))
        for t in np.linspace(0, 1, 40, endpoint=False): out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    q = np.array(out); far = np.r_[0, np.cumsum(np.hypot(*(np.roll(q, -1, 0) - q).T))]; q = np.vstack([q, q[:1]]); at = np.linspace(0, far[-1], n, endpoint=False)
    q = np.c_[np.interp(at, far, q[:, 0]) - MID, H / 2 - np.interp(at, far, q[:, 1])]
    return q if lettering.area([tuple(v) for v in q]) > 0 else q[::-1]
def inset(q, i, soft=5):
    t = np.roll(q, -3, 0) - np.roll(q, 3, 0); n = np.c_[-t[:, 1], t[:, 0]] / np.hypot(*t.T)[:, None]
    for _ in range(soft): n = (np.roll(n, 1, 0) + n * 2 + np.roll(n, -1, 0)) / 4
    return [tuple(v) for v in q + n * i]
Q = closed(EDGE); R = 24; rows = [(inset(Q, 22), -D), (inset(Q, 9), -D + 7), (inset(Q, 2), -D + 17), (inset(Q, 0), -R)] + [(inset(Q, R * (1 - math.cos(a))), -R + R * math.sin(a)) for a in [math.pi / 2 * k / 12 for k in range(1, 13)]]
part('shell', loft('shell', rows, M['paint'], 70))
def capsule(w, r, n=48): return [(w / 2 + r * math.cos(a), r * math.sin(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, n)] + [(-w / 2 + r * math.cos(a), r * math.sin(a)) for a in np.linspace(math.pi / 2, 3 * math.pi / 2, n)]
soft2 = lambda f, z, b=2.2, n=5: edge(f, -2, z, b, n)
part('saddle', loft('saddle', soft2(lambda i: capsule(202, 47 - i), 2), M['trim'], 60))
part('well', loft('wellring', [(circle(43, 96), 0), (circle(43, 96), 4), (circle(41, 96), 5.6), (circle(37.5, 96), 5.6), (circle(35, 96), 3.4), (circle(34, 96), 2.2)], M['cap'], 60, cap=False), loft('wellpit', [(circle(36, 96), 1.6), (circle(35, 96), 2.3)], M['pit']))
part('stick', loft('stem', [(circle(12, 48), 2), (circle(11, 48), 14)], M['pit']), loft('cap', [(circle(17, 96), 12), (circle(25, 96), 15), (circle(27, 96), 18), (circle(27, 96), 20), (circle(25.6, 96), 22.4), (circle(23, 96), 23), (circle(20, 96), 21.6), (circle(14, 96), 19.8), (circle(6, 96), 19)], M['cap'], 70))
# a key of the cross: straight outside, pointed towards the socket in the middle
def key(i):
    s = [(-19, 38), (-19, 8), (0, -8), (19, 8), (19, 38)]; t = np.array(s, float); c = t.mean(0); return [tuple(v) for v in smooth_in(t, i)]
def smooth_in(t, i, r=5):
    """a polygon with round corners, i px smaller"""
    k, out = len(t), []
    for j in range(k):
        a, b, c = t[j - 1], t[j], t[(j + 1) % k]; u, v = (a - b) / np.hypot(*(a - b)), (c - b) / np.hypot(*(c - b))
        for s in np.linspace(0, 1, 9): out.append((1 - s) ** 2 * (b + u * r) + 2 * s * (1 - s) * b + s * s * (b + v * r))
    out = np.array(out)[::-1] if lettering.area([tuple(v) for v in out]) < 0 else np.array(out); m = np.array([0, 17.]); d = m - out; return out + d / np.maximum(np.hypot(*d.T), 1)[:, None] * i
if V: part('cross', loft('crossdisc', soft2(lambda i: circle(58 - i, 96), 2.4), M['trim'], 60))
part('dkey', loft('dkey', edge(key, -1, 9, 3, 5), M['cap'], 50))
for n in ('k1', 'k2', 'k3', 'k4'): part('b' + n, loft('rim' + n, soft2(lambda i: circle(26 - i, 64), 1.6, 1, 3), M['trim'], 50), loft('dome' + n, edge(lambda i: circle(22.5 - i, 64), 0, 9, 3, 7), M[n], 70))
def shoulder(w, h, r, z0): return edge(lambda i: rounded(w, h, r, i, 12), z0, 0, 6, 7)
part('trigger', loft('trigger', shoulder(120, 34, 15, -40), M['trim'], 60)); part('bumper', loft('bumper', shoulder(128, 34, 10, -34), M['cap'], 60))
part('touch', loft('gap', soft2(lambda i: rounded(PAD['w'] + 5, PAD['h'] + 5, 20, i, 14), .8, .6, 2), M['pit'], 50), loft('touch', edge(lambda i: rounded(PAD['w'], PAD['h'], 18, i, 14), 0, 2.6, 1.8, 4), M['glasspad'], 50))
part('small', loft('small', edge(lambda i: rounded(11, 22, 5, i, 8), 0, 4, 1.8, 4), M['cap'], 60)); part('round', loft('round', edge(lambda i: circle(9 - i, 48), 0, 4, 1.8, 4), M['cap'], 60))
part('neck', box('neck', -46, 46, -14, 14, -D + 8, -8, M['trim']))
# two sockets side by side on every part: brass and round = its notes, steel and six-sided = its dial
M['notes'] = material('notes', '#e0a02c', .24, 1); S = .62
part('jack', loft('jacknut', edge(lambda i: hexagon((15 - i) * S), 0, 4, 1, 3), M['satin'], 30), loft('jackring', edge(lambda i: circle(9.8 * S - i, 48), 3, 6.6, 1, 4), M['metal']), loft('jackhole', [(circle(4.7, 48), 6.5), (circle(4.6, 48), 6.8)], M['black']))
part('jacknote', loft('notenut', edge(lambda i: circle(14.6 * S - i, 64), 0, 4.6, 1.4, 4), M['notes'], 50), loft('notering', edge(lambda i: circle(10.4 * S - i, 48), 3, 6.6, 1, 4), M['notes'], 50), loft('notehole', [(circle(4.7, 48), 6.5), (circle(4.6, 48), 6.8)], M['black']))
part('box', loft('boxtub', edge(lambda i: rounded(DK['w'], DK['h'], 14, i, 12), -D, 0, 4.5, 8), M['dock'], 60))
for i, (w, h) in enumerate(SIZES := sorted({(q['w'], q['h']) for q in L['keys']})): part(f'key{i}', *lampkey(w, h, L['keylift']))
def turned(key, deg):
    for o in objs[key]: o.rotation_euler.z = math.radians(deg)
def assemble():
    put('shell', 'shell'); put('neck', 'neck', MID, 338); put('box', 'box', DK['x'] + DK['w'] / 2, DK['y'] + DK['h'] / 2); put('title', 'title', *T['at'])
    for i, (x, y) in enumerate(((144, 24), (550, 24))): put(f'trigger{i}', 'trigger', x, y)
    for i, (x, y) in enumerate(((144, 56), (550, 56))): put(f'bumper{i}', 'bumper', x, y, -1)
    if not V: put('saddle', 'saddle', MID, 258); put('touch', 'touch', PAD['x'] + PAD['w'] / 2, PAD['y'] + PAD['h'] / 2)
    else: put('cross', 'cross', *B['dpad']); put('guide', 'round', MID, 88)
    for i, (x, y) in enumerate(L['small'][V]): put(f'small{i}', 'round' if V else 'small', x, y)
    if not V: turned('small0', 12); turned('small1', -12)
    for side in ('left', 'right'): put('well_' + side, 'well', *B[side], 1.4 if not V else 0); put('stick_' + side, 'stick', *B[side])
    for i in range(4): put(f'dkey{i}', 'dkey', *(B['dpad'][0] + 28 * (0, 1, 0, -1)[i], B['dpad'][1] - 28 * (1, 0, -1, 0)[i])); turned(f'dkey{i}', -90 * i)
    for (dx, dy), n in zip(((0, 47), (-47, 0), (0, -47), (47, 0)), ('k1', 'k2', 'k3', 'k4')): put('face_' + n, 'b' + n, B['face'][0] + dx, B['face'][1] + dy)
    for q in L['keys']: put('key_' + q['id'], f"key{SIZES.index((q['w'], q['h']))}", q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
