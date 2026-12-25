# PIANO: a piano you look into, once in walnut (variant 0, an old upright: pins at the top) and once in black lacquer (variant 1, a concert grand: pins at
# the keyboard, a curved side). Built in its real place on the front: iron frame, soundboard, bridge and every string at rest. What moves is drawn live, and the
# lids are extras. Runs inside ../make.py
exec(compile((HERE.parent / 'lumen.py').read_text(encoding='utf-8'), 'lumen.py', 'exec'))
I, K, ST, FT = L['inside'], L['keys'], L['strip'], L['foot']; GRAND = VARIANT == 1; S = L['strings']['grand' if GRAND else 'upright']; Z = L['strings']['z']; DEEP = I['deep']
at = lambda x, y: (x - W / 2, H / 2 - y)
M['wood'].node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 1; M['wood'].node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .3
grain(M['wood'], '#4a2010', '#8e4a22'); [setattr(n.inputs['Scale'], 'default_value', (5, .22, 1)) for n in M['wood'].node_tree.nodes if n.type == 'MAPPING']      # a calmer figure than the shared one
for n in M['wood'].node_tree.nodes:
    if n.type == 'VALTORGB': n.color_ramp.elements[0].position, n.color_ramp.elements[1].position = .2, .8
M['walnut'] = M['wood']; M['lacquer'] = material('lacquer', '#0a090c', .12, 0, 1); BODY = M['lacquer' if GRAND else 'walnut']
M['iron'] = material('iron', '#d09a3c' if GRAND else '#9a6a34', .34 if GRAND else .46, 1); M['ebony'] = material('ebony', '#121013', .2, 0, .8); M['felt'] = material('felt', '#8e1626', .95); M['green'] = material('green', '#3c5a3a', .95)
M['spruce'] = material('spruce', '#c98f4c', .4, 0, .6); grain(M['spruce'], '#a9682c', '#d39a55') if not GRAND else grain(M['spruce'], '#c08a48', '#e5bb7c')
M['maple'] = material('maple', '#7a4a26', .4, 0, .5); M['copper'] = material('copper', '#c8703a', .3, 1); M['wire'] = material('wire', '#e6e4de', .2, 1)
def bez(p, t): return tuple((1 - t) ** 2 * p[0][i] + 2 * t * (1 - t) * (2 * p[1][i] - (p[0][i] + p[2][i]) / 2) + t * t * p[2][i] for i in (0, 1))      # through its middle point
def string(i):                          # key → pin, far end, section
    for n, s in enumerate(S['sections']):
        a, b = s['keys']
        if a <= i <= b: t = (i - a) / (b - a); return (s['pins'][0] + (s['pins'][1] - s['pins'][0]) * t, S['pin_y']), bez(s['far'], t), n
def slab(name, pts, z0, z1, b, mat, sharp=40):      # any outline (px, y down); it is turned the right way round
    q = [at(*p) for p in pts]
    if sum(a[0] * c[1] - c[0] * a[1] for a, c in zip(q, q[1:] + q[:1])) < 0: q = q[::-1]
    def inner(d):
        out = []
        for k in range(len(q)):
            (ax, ay), (x, y), (bx, by) = q[k - 1], q[k], q[(k + 1) % len(q)]; n = []
            for (px, py), (rx, ry) in (((ax, ay), (x, y)), ((x, y), (bx, by))): l = math.hypot(rx - px, ry - py) or 1; n.append((-(ry - py) / l, (rx - px) / l))
            mx, my = n[0][0] + n[1][0], n[0][1] + n[1][1]; k2 = max(.5, (mx * mx + my * my) / 2); out.append((x + mx / k2 * d, y + my / k2 * d))
        return out
    return loft(name, [(q, z0), (q, z1 - b), (inner(b * .3), z1 - b * .3), (inner(b), z1)], mat, sharp)
def rod(name, a, b, r, mat, n=6):
    p, q = Vector((*at(*a[:2]), a[2])), Vector((*at(*b[:2]), b[2])); me = loft(name, [(circle(r, n), 0), (circle(r, n), (q - p).length)], mat, 80); me.transform(Matrix.Translation(p * U) @ (q - p).to_track_quat('Z', 'Y').to_matrix().to_4x4()); return me
def bar(name, a, b, w, z0, z1, mat, cut=1.4):
    dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy); nx, ny = -dy / l * w / 2, dx / l * w / 2
    return slab(name, [(a[0] + nx, a[1] + ny), (b[0] + nx, b[1] + ny), (b[0] - nx, b[1] - ny), (a[0] - nx, a[1] - ny)], z0, z1, cut, mat)
def band(name, pts, up, down, z0, z1, mat, cut=1.2): return slab(name, [(x, y + up) for x, y in pts] + [(x, y + down) for x, y in pts[::-1]], z0, z1, cut, mat)
def moved(me, x, y, z=0): a, b = at(x, y); me.transform(Matrix.Translation((a * U, b * U, z * U))); return me

# the case: a solid lower half, walls round the opening
x0, y0, x1, y1 = I['x'], I['y'], I['x'] + I['w'], I['y'] + I['h']; ix, iy = at((x0 + x1) / 2, (y0 + y1) / 2)
hole = lambda grow, z: ([(x + ix, y + iy) for x, y in rounded(I['w'] + 2 * grow, I['h'] + 2 * grow, 7 + grow, 0, 12)], z)
part('case', loft('floor', [(rounded(W, H, L['corner'], 0, 12), -D), (rounded(W, H, L['corner'], 0, 12), -DEEP)], BODY, 50), loft('walls', [(rounded(W, H, L['corner'], 0, 12), -DEEP - 1), (rounded(W, H, L['corner'], 0, 12), -6)] + [(rounded(W, H, L['corner'], 5 * (1 - math.cos(a)), 12), -6 + 5 * math.sin(a)) for a in [math.radians(15 * k) for k in range(1, 7)]] + [hole(2, -1), hole(.6, -1.6), hole(0, -3), hole(0, -DEEP)], BODY, 50, cap=False))
part('trim', loft('trim', [(hole(5, 0)[0], -1.2), (hole(5, 0)[0], .2), (hole(4, 0)[0], .8), (hole(3, 0)[0], .2), (hole(3, 0)[0], -1.2)], M['brass'], 50, cap=False))
part('strip', slab('strip', [(ST['x'], ST['y']), (ST['x'] + ST['w'], ST['y']), (ST['x'] + ST['w'], ST['y'] + ST['h']), (ST['x'], ST['y'] + ST['h'])], -4, 0, 1.2, M['paint']))

# the inside: soundboard, frame, bridge
FL = -DEEP; inside = [box('board', *(v - W / 2 for v in (x0, x1)), H / 2 - y1, H / 2 - y0, FL, FL + 3, M['spruce'])]
far = [bez(s['far'], k / 10) for s in S['sections'] for k in range(11)]; away = 1 if not GRAND else -1      # which way the far ends lie from the pins
steel = [p for s in S['sections'][1:] for p in [bez(s['far'], k / 10) for k in range(11)]]; low = [bez(S['sections'][0]['far'], k / 10) for k in range(11)]
if GRAND:                                # the curved side of the case and the frame's edge along it
    side = [(446, y0 - 2)] + [(478, 72), (520, 88), (584, 110), (650, 134), (706, 154), (770, 174), (830, 190), (x1 + 2, 198)]; inside.append(slab('bentside', side + [(x1 + 2, y0 - 2)], FL, -2.4, 2, M['lacquer']))
    inside.append(band('hitch', [(x0, 66), (446, 66)] + [(x, y + 1) for x, y in side[1:]], -1, 15, FL + 2, -20, M['iron']))
    inside.append(band('hitchlow', [(x0, y0), (440, y0)], 0, 20, FL + 2, -18, M['iron']))
    pin = band('block', [(x0, 266), (x1, 266)], 0, 26, FL + 2, -20, M['iron'])
else:
    inside.append(band('hitch', [(x0, y1)] + [(200, y1), (440, 279), (500, 266), (600, 252), (684, 222), (790, 190), (x1, 174)], -6, 60, FL + 2, -20, M['iron']) if False else slab('hitch', [(x0, 268), (452, 268), (506, 258), (600, 244), (684, 214), (790, 182), (x1, 167), (x1, y1), (x0, y1)], FL + 2, -20, 1.6, M['iron']))
    pin = band('block', [(x0, y0), (x1, y0)], 0, 34, FL + 2, -20, M['iron'])
inside += [pin, slab('left', [(x0, y0), (x0 + 11, y0), (x0 + 11, y1), (x0, y1)], FL + 2, -18, 1.6, M['iron']), slab('right', [(x1 - 9, y0), (x1, y0), (x1, y1), (x1 - 9, y1)], FL + 2, -18, 1.6, M['iron'])]
for n in range(3):                       # struts between the sections
    a, b = S['sections'][n], S['sections'][n + 1]; top = ((a['pins'][1] + b['pins'][0]) / 2, S['pin_y'] - 8 * away); end = ((a['far'][2][0] + b['far'][0][0]) / 2, (a['far'][2][1] + b['far'][0][1]) / 2 + 6 * away)
    if n == 0: end = (b['far'][0][0] - 12, b['far'][0][1] + 6 * away)
    inside.append(bar(f'strut{n}', top, end, 8, FL + 4, -8 if n else -19, M['iron'], 2))
B1 = [(x + 2, y - 13 * away) for x, y in steel]; inside.append(band('bridge', B1, -3, 3, FL + 2, -18.5, M['maple']))
B0 = [(x - 3, y - 17 * away) for x, y in low]; inside.append(band('bassbridge', B0, -3.5, 3.5, FL + 2, -13, M['maple']))
part('inside', *inside)
for k, (x, y, r) in enumerate(((560, 272, 9), (640, 262, 11), (724, 246, 14), (806, 232, 17)) if not GRAND else ()): part(f'eye{k}', moved(loft(f'eye{k}', [(circle(r, 48), 0), (circle(r, 48), .5)], M['spruce'], 30), x, y, -20.2), moved(loft(f'lip{k}', [(circle(r + 2.4, 48), 0), (circle(r + 2, 48), 1.6), (circle(r, 48), 1.6), (circle(r, 48), 0)], M['iron'], 40, cap=False), x, y, -20.4))
wires, pins = [], []
for i in range(88):
    (px, py), (fx, fy), n = string(i); z = Z['bass'] if n == 0 else Z['steel']; many = 1 if i < 12 else 2 if i < 50 else 3; r = 1.5 - i * .025 if n == 0 else .5 - (i - 28) * .003
    for k in range(many):
        dx = (k - (many - 1) / 2) * (2.9 if n == 0 else 1.9); wires.append(rod(f'w{i}{k}', (px + dx, py, z), (fx + dx, fy, z), r, M['copper'] if n == 0 else M['wire']))
        q = py - away * (3 + (k * 4 if many > 1 else 2) + (i % 2) * 2); pins += [rod(f'p{i}{k}', (px + dx, q, -21), (px + dx, q, z + 5), 1.05, M['wire'], 10), rod(f'l{i}{k}', (px + dx, q, z), (px + dx, py, z), r, M['wire'])]
        pins.append(rod(f'h{i}{k}', (fx + dx, fy, -21), (fx + dx, fy, z + 2), .9, M['wire'], 8))
part('wires', *wires); part('pins', *pins)
part('press', band('pressbar', [(x0 + 12, S['pin_y'] + 7 * away), (x1 - 10, S['pin_y'] + 7 * away)], -1.6, 1.6, -13, -8.5, M['brass'], .8), band('red', [(x0 + 12, S['pin_y'] + 13 * away), (x1 - 10, S['pin_y'] + 13 * away)], -2.4, 2.4, -20, -16.6, M['felt'], .5))

part('ham', loft('hamfelt', soft(6, 15, 2.8, 0, 6, 1.6, 4), M['ivory'], 60), box('hamred', -2.8, 2.8, -5, -2.6, 5.6, 6.5, M['felt']), box('shank', -.9, .9, -46, -7, 1, 4, M['maple']))      # only for the small picture in the list: on the page they are drawn live

# keyboard, cheeks, pedal
ww = K['w'] / 52; WHITES = [i for i in range(88) if (i + 9) % 12 in (0, 2, 4, 5, 7, 9, 11)]
part('well', slab('well', [(K['x'] - 2, K['y'] - 5), (K['x'] + K['w'] + 2, K['y'] - 5), (K['x'] + K['w'] + 2, K['y'] + K['h'] + 1), (K['x'] - 2, K['y'] + K['h'] + 1)], -1.6, -.6, .2, M['pit']), slab('redfelt', [(K['x'], K['y'] - 4), (K['x'] + K['w'], K['y'] - 4), (K['x'] + K['w'], K['y'] + 1), (K['x'], K['y'] + 1)], -1, K['lift'] - 1, .8, M['felt']))
part('white', loft('white', soft(ww - 1, K['h'] - 1, 1.6, 0, K['lift'], 1.3, 4), M['ivory'], 60))
part('black', loft('black', [(rounded(ww * .58, K['bh'], 1.4, 0, 12), 0), (rounded(ww * .58, K['bh'], 1.4, .4, 12), K['lift'] + 4), (rounded(ww * .58, K['bh'], 1.4, 1.4, 12), K['lift'] + 6)], M['ebony'], 50))
for n, x in enumerate((4, K['x'] + K['w'] + 3)): part(f'cheek{n}', slab(f'cheek{n}', [(x, K['y'] - 6), (x + 16, K['y'] - 6), (x + 16, K['y'] + K['h'] + 2), (x, K['y'] + K['h'] + 2)], -4, 13, 3, BODY))
part('foot', loft('neck', [(rounded(FT['w'] * .42, 12, 3), -3), (rounded(FT['w'] * .42, 12, 3), 3)], M['brass'], 40), loft('sole', soft(FT['w'], FT['h'], 10, 2, FT['lift'], 2.4, 5), M['brass'], 60))
for n, m in enumerate(('walnut', 'lacquer')):
    LW, LH = I['w'] + 14, I['h'] + 8; m = M[m]
    part(f'lid{n}', loft(f'lid{n}', soft(LW, LH, 7, 0, 5, 2.2, 5), m, 60), *([frame(f'mould{n}', LW - 60, LH - 60, 8, 5, 6.6, 1.4, m)] if n == 0 else [frame(f'mould{n}', LW - 16, LH - 16, 5, 1.2, 5.3, .3, M['brass'])]), *[box(f'hinge{n}{k}', k * LW / 3 - 26, k * LW / 3 + 26, LH / 2 - 7, LH / 2 - 1, 4, 6, M['brass']) for k in (-1, 0, 1)])
def assemble():
    M['paint'].node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .18; M['paint'].node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 1
    wear(M['paint'], COL['paint'], printed(), 0.008, 3, (W, H, 0), (COL['paint'], 0))      # polished: nothing has rubbed off
    for k in ('case', 'trim', 'strip', 'inside', 'wires', 'pins', 'press', 'well', 'cheek0', 'cheek1'): put(k, k)
    for k in list(PARTS):
        if k.startswith('eye'): put(k, k)
    put('title', 'title', *L['title']['at']); put('foot', 'foot', FT['x'] + FT['w'] / 2, FT['y'] + FT['h'] / 2)
    for n, i in enumerate(WHITES):
        put(f'white{n}', 'white', K['x'] + (n + .5) * ww, K['y'] + K['h'] / 2, -.4)
        if n < 51 and WHITES[n + 1] == i + 2: put(f'black{n}', 'black', K['x'] + (n + 1) * ww, K['y'] + K['bh'] / 2, -.4)
    for n in (0, 1): put(f'lid{n}', f'lid{n}', (x0 + x1) / 2, (y0 + y1) / 2 - 1)
