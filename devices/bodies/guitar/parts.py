# ACOUSTIC GUITAR: two guitars that take turns on a porch board (each a picture of its own, the strings are drawn live) and two sheets of tin with the knobs. Runs inside ../make.py
exec(compile((HERE.parent / 'levee.py').read_text(encoding='utf-8'), 'levee.py', 'exec'))
M['ebony'] = material('ebony', '#17120f', .35, 0, .4); M['ivory'] = material('ivory', '#efe3c2', .35, 0, .4); M['pear'] = material('pear', '#8a4a22', .4, 0, .4)
M['rosewood'] = material('rosewood', '#3a1a10', .38, 0, .4); mixed(M['rosewood'], ('#241009', '#5a2c18'), (2, 24, 2), 2.4)
M['cedar'] = material('cedar', '#b8692c', .32, 0, .7); mixed(M['cedar'], ('#a4561f', '#c98142'), (.7, 34, 1), 3, 5)
M['spruce'] = material('spruce', '#dfb774', .26, 0, .9); mixed(M['spruce'], ('#d3a560', '#ecca8d'), (.6, 40, 1), 3, 5)
M['maho'] = material('maho', '#5a2a16', .35, 0, .5); mixed(M['maho'], ('#45200f', '#74391f'), (2, 22, 2), 2.2)
M['shell'] = material('shell', '#3a1a0d', .16, 0, 1); mixed(M['shell'], ('#1c0b06', '#7a3a14'), (1, 1, 1), 9, 4, spots=(.45, .7)); M['pearl'] = material('pearl', '#e6e4da', .2, .2, .8)

NK = L['neck']; GX = L['guitar']['x']; NUT = NK['nut'] - GX; fretx = lambda f: NUT + NK['scale'] * (1 - 2 ** (-f / 12)); END = fretx(NK['frets']) + 5; BR = NUT + NK['scale']; HOLE = -66
closed = lambda half: curve(half + [(x, -y) for x, y in half[-2:0:-1]], 10)
def neck(tag, wood, board, wide, dots):
    w = END - NUT; out = [moved(block(f'neck{tag}', w, wide + 2, 3, 12, wood, 2, 1.6), NUT + w / 2, 0), moved(block(f'board{tag}', w, wide - 1, 11, 13.6, board, 1.5, .8), NUT + w / 2, 0), box(f'nut{tag}', NUT - 4, NUT, -23, 23, 9, 17, M['ivory'])]
    out += [box(f'fret{tag}{f}', fretx(f) - .8, fretx(f) + .8, -wide / 2 + 1, wide / 2 - 1, 13, 14.8, M['nickel']) for f in range(1, NK['frets'] + 1)]
    for f in dots:
        for y in ((-10, 10) if f == 12 else (0,)): out.append(moved(disc(f'dot{tag}{f}{y}', 3, 13.9, M['pearl'], 32), (fretx(f) + fretx(f - 1)) / 2, y))
    return out
def keys(tag, hx, at, reach, knob, stem):          # three tuners on each side
    out = []
    for s in (-1, 1):
        for k in range(3): x = hx - 19 + k * 17; out += [box(f'stem{tag}{s}{k}', x - 1.4, x + 1.4, min(s * at, s * reach), max(s * at, s * reach), 5, 8, stem), moved(block(f'key{tag}{s}{k}', 10, 8, 3, 9, knob, 3.4, 2), x, s * (reach + 2))]
    return out
def rose(tag, rings): return [moved(turned(f'rose{tag}{k}', [(a, 9.8), (a, 10.4), (b, 10.4), (b, 9.8)], M[m]), HOLE, 0) for k, (a, b, m) in enumerate(rings)] + [moved(disc(f'hole{tag}', 32, 10.2, M['pit'], 96), HOLE, 0)]
def nylon():
    shape = closed([((x - 182) * 1.137 + 182, y) for x, y in ((182, 0), (174, 48), (142, 85), (90, 99), (36, 90), (-8, 68), (-48, 59), (-88, 65), (-128, 71), (-164, 58), (-184, 30), (-189, 0))])
    out = [plank('ring_n', shape, 0, 9.4, 1.6, M['rosewood']), plank('line_n', inward(shape, 2.6), 8, 9.7, .5, M['ivory']), plank('top_n', inward(shape, 4), 8, 10, .8, M['cedar'])] + rose('n', ((45, 43.6, 'ebony'), (43.4, 36.6, 'pear'), (36.4, 35, 'ebony')))
    for k in range(40):                            # the mosaic round the hole
        a = math.tau * k / 40; me = box(f'tile{k}', -1.5, 1.5, -1.5, 1.5, 10.3, 10.7, M['ivory' if k % 2 else 'rosewood']); me.transform(Matrix.Rotation(a + math.pi / 4, 4, 'Z')); out.append(moved(me, HOLE + 40 * math.cos(a), 40 * math.sin(a)))
    out += [moved(block('tie', 17, 104, 9.6, 12, M['rosewood'], 3, 1.2), BR + 5, 0), moved(block('tieblock', 13, 52, 11, 15.6, M['rosewood'], 2, 1), BR + 8, 0), box('tieline', BR + 6, BR + 10, -24, 24, 15.4, 16, M['ivory']), box('saddle_n', BR - 1.4, BR + 1.4, -24, 24, 11, 17, M['ivory'])]
    hx = NUT - 38; out.append(moved(plank('head_n', curve([(36, -24), (36, 24), (24, 28), (-22, 30), (-35, 27), (-31, 11), (-37, 0), (-31, -11), (-35, -27), (-22, -30), (24, -28)], 8), 3, 11, 1.6, M['rosewood'], 4), hx, 0))
    for y in (-13, 13):
        out.append(moved(block(f'slot{y}', 48, 11, 10.4, 11.3, M['pit'], 5, .2), hx - 2, y))
        for k in range(3): x = hx - 19 + k * 17; out.append(box(f'post{y}{k}', x - 2.6, x + 2.6, y - 5.5, y + 5.5, 11, 14, M['bone']))
    return out + keys('n', hx, 27, 35, M['ivory'], M['nickel']) + neck('n', M['maho'], M['ebony'], 50, ())
def steel():
    shape = closed([(182, 0), (177, 50), (148, 88), (94, 101), (40, 94), (-8, 79), (-52, 73), (-92, 79), (-132, 83), (-168, 68), (-186, 34), (-189, 0)])
    out = [plank('ring_s', shape, 0, 9.4, 1.6, M['ebony']), plank('line_s', inward(shape, 2.4), 8, 9.7, .5, M['ivory']), plank('top_s', inward(shape, 4), 8, 10, .8, M['spruce'])] + rose('s', ((43, 41.4, 'ebony'), (41, 38.6, 'pearl'), (38.2, 36.6, 'ebony')))
    guard = curve([(-34, -36), (-28, -52), (0, -68), (40, -76), (56, -66), (42, -46), (6, -30), (-20, -36)], 8); out.append(plank('guard', guard, 9.8, 10.9, .5, M['shell'], 2))
    out += [moved(plank('bridge', curve([(-9, -46), (0, -52), (9, -46), (13, -26), (14, 0), (13, 26), (9, 46), (0, 52), (-9, 46), (-10, 26), (-10, 0), (-10, -26)], 6), 9.6, 14.4, 1.6, M['rosewood'], 3), BR + 3, 0), box('saddle_s', BR - 1.6, BR + 1.6, -23, 23, 14, 17, M['ivory'])] + [moved(dome(f'pin{k}', 2.5, 14.2, 2, M['ebony'], 24), BR + 9, -18.5 + 7.4 * k) for k in range(6)] + [moved(dome('button', 4, 6, 3, M['nickel'], 24), 184, 0)]
    hx = NUT - 38; out.append(moved(plank('head_s', curve([(36, -22), (36, 22), (28, 27), (-14, 30), (-36, 31), (-38, 12), (-38, -12), (-36, -31), (-14, -30), (28, -27)], 6), 3, 11, 1.2, M['ebony'], 4), hx, 0))
    out += [moved(dome(f'post_s{s}{k}', 3.6, 11, 4, M['nickel'], 28), hx - 19 + k * 17, s * 16) for s in (-1, 1) for k in range(3)] + [moved(disc('badge', 4.4, 11.4, M['pearl'], 4), hx - 6, 0)]
    return out + keys('s', hx, 27, 36, M['nickel'], M['nickel']) + neck('s', M['maho'], M['rosewood'], 47, (3, 5, 7, 9, 12, 15, 17))
part('nylon', *nylon()); part('steel', *steel())
for i, q in enumerate(L['plates']): part(f'plate{i}', block(f'sheet{i}', q['w'], q['h'], 0, 2.4, M['tin'], 5, .8))
part('tack', dome('tack', 4, 2.2, 2, M['oldsteel'], 32))
SC = L['screen']; part('screen', frame('rim', SC['w'] + 8, SC['h'] + 8, 4, 4, 4, 1, M['oldsteel']), box('back', -SC['w']/2, SC['w']/2, -SC['h']/2, SC['h']/2, 0, .4, M['pit']))
def assemble():
    stand(); put('screen', 'screen', SC['x'] + SC['w'] / 2, SC['y'] + SC['h'] / 2)
    for i, q in enumerate(L['plates']):
        put(f'plate{i}', f'plate{i}', q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
        for k, (x, y) in enumerate(((9, 9), (q['w'] - 9, 9), (9, q['h'] - 9), (q['w'] - 9, q['h'] - 9))): put(f'tack{i}{k}', 'tack', q['x'] + x, q['y'] + y)
    for g in ('nylon', 'steel'): put(g, g, GX, NK['y'], 1)
