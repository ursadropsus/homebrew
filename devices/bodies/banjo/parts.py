# BANJO: an open-backed five-string banjo of the 1920s on a porch board: a skin in a nickel hoop with hooks all round, a long neck, a peg halfway for the short fifth string. The strings are drawn live. Runs inside ../make.py
exec(compile((HERE.parent / 'levee.py').read_text(encoding='utf-8'), 'levee.py', 'exec'))
K, P = L['neck'], L['pot']; GX, R = P['x'], P['r']; NUT = K['nut'] - GX; BR = NUT + K['scale']; Z = K['top']; fretx = lambda f: NUT + K['scale'] * (1 - 2 ** (-f / 12)); END = -R + 5; g = K['gap']
M['ebony'] = material('ebony', '#17120f', .35, 0, .4); M['walnut'] = material('walnut', '#4e2814', .3, 0, .6); mixed(M['walnut'], ('#381a0c', '#6a381c'), (2, 20, 2), 2.4); M['ivory'] = material('ivory', '#efe3c2', .35, 0, .4); M['pearl'] = material('pearl', '#e6e4da', .2, .2, .8); M['pale'] = material('pale', '#cfa468', .42, 0, .3)
M['skin'] = material('skin', '#e8dcc0', .55, 0, .15); mixed(M['skin'], ('#cdb88e', '#efe6cf'), (1, 1, 1), 2.6, 8, spots=(.3, .62))
pot = [turned('rim', [(R - 5, 0), (R - 5, 11), (R - 9, 12), (R - 9, 0)], M['walnut']), turned('hoop', [(R - 6, 10), (R - 4.4, 11), (R - 4.4, 18), (R - 6, 20), (R - 8.6, 20), (R - 10, 18.4), (R - 10, 14)], M['nickel']), loft('skin', [(circle(r, 96), z) for r, z in ((R - 9.4, 13), (R - 14, 14.4), (R - 30, 15), (R - 60, 15.2), (6, 15.2))], M['skin'], 60)]
for k in range(18):            # hooks that pull the hoop down, and their nuts
    a = math.tau * (k + .5) / 18
    if abs(math.sin(a)) < .3 and math.cos(a) < 0: continue
    for me in (box(f'hook{k}', R - 9, R + .6, -1.5, 1.5, 18.6, 21.4, M['nickel']), box(f'bolt{k}', R - 2, R + 1.4, -1.5, 1.5, 3, 20.6, M['nickel']), block(f'nut{k}', 7, 6, 0, 6, M['nickel'], 2, 1)):
        if me.name.startswith('nut'): me.transform(Matrix.Translation(((R + .4) * U, 0, 0)))
        me.transform(Matrix.Rotation(a, 4, 'Z')); pot.append(me)
pot += [box('bridgetop', BR - 1.3, BR + 1.3, -21, 21, 19.6, Z - .4, M['ebony']), box('bridge', BR - 1.6, BR + 1.6, -21, 21, 17.6, 20.6, M['pale'])] + [box(f'foot{k}', BR - 1.8, BR + 1.8, y - 3, y + 3, 14.8, 18, M['pale']) for k, y in enumerate((-17, 0, 17))]
pot += [plank('tail', curve([(BR + 30, -10), (BR + 30, 10), (R - 4, 7), (R + 2, 5), (R + 2, -5), (R - 4, -7)], 6)[::-1], 17, 24, 1.6, M['nickel'], 3), box('tailbar', BR + 27, BR + 31, -13, 13, 18, 23.6, M['nickel'])] + [moved(dome(f'hold{k}', 1.7, 23.4, 1.6, M['oldsteel'], 16), BR + 34, (k - 2) * 4) for k in range(5)]
five = fretx(K['fifth']) - 9; up, low = 2.5 * g + 1.5, -(1.5 * g + 3)      # the neck is narrower above the fifth string's peg, which sits on its lower side (string 5 = the lowest line)
side = [(END, up), (NUT, up - 3), (NUT, low), (five - 12, low), (five + 2, -up), (END, -up)]
neck = [plank('neck', side, 2, 14, 2.4, M['walnut'], 4), plank('board', inward(side, 1), 13, 18.4, 1, M['ebony'], 3), box('nut', NUT - 3.6, NUT, low + 1, up - 4, 12, 22, M['ivory'])]
for f in range(1, K['frets'] + 1):
    if fretx(f) < END - 2: neck.append(box(f'fret{f}', fretx(f) - .8, fretx(f) + .8, (low if f < K['fifth'] else -up) + 2, up - 3.4, 18, 19.8, M['nickel']))
for f in (3, 5, 7, 10, 12, 15):
    for y in ((-9, 9) if f == 12 else (0,)): neck.append(moved(disc(f'dot{f}{y}', 3.2, 18.8, M['pearl'], 4), (fretx(f) + fretx(f - 1)) / 2, y))
neck += [moved(dome('fifthnut', 1.8, 18.4, 3, M['ivory'], 16), five + 13, -2 * g), box('fifthstem', five - 6, five - 3, -up - 12, -up + 4, 8, 11, M['nickel']), moved(block('fifthkey', 12, 9, 5, 13, M['ivory'], 3.6, 2.4), five - 4.5, -up - 13)]
hx = NUT - 40; head = plank('head', curve([(38, -14), (38, 13), (26, 17), (6, 23), (-18, 24), (-34, 17), (-30, 6), (-39, 0), (-30, -7), (-34, -18), (-18, -25), (6, -24), (26, -18)], 7), 3, 13, 1.8, M['walnut'], 4)
neck += [moved(head, hx, 0), moved(plank('veneer', curve([(36, -12), (36, 11), (26, 14.6), (6, 20.4), (-18, 21.4), (-30, 15.6), (-27, 5), (-35, 0), (-27, -6), (-30, -16), (-18, -22.4), (6, -21.4), (26, -15.6)], 7), 12.6, 14, .4, M['ebony'], 2), hx, 0), moved(disc('star', 6, 14.4, M['pearl'], 5), hx + 14, 0), moved(disc('moon', 3.4, 14.4, M['pearl'], 4), hx - 24, 0)]
for s in (-1, 1):
    for k in range(2): x = hx - 14 + k * 20; neck += [moved(dome(f'post{s}{k}', 3.2, 14, 5, M['nickel'], 24), x, s * 11), box(f'stem{s}{k}', x - 1.4, x + 1.4, min(s * 20, s * 31), max(s * 20, s * 31), 5, 8, M['nickel']), moved(block(f'key{s}{k}', 12, 9, 3, 10, M['ivory'], 3.6, 2.2), x, s * 32)]
part('pot', *pot); part('neck', *neck)
for i, q in enumerate(L['plates']): part(f'plate{i}', block(f'sheet{i}', q['w'], q['h'], 0, 2.4, M['tin'], 5, .8))
part('tack', dome('tack', 4, 2.2, 2, M['oldsteel'], 32))
def assemble():
    stand(); put('pot', 'pot', GX, K['y'], 1); put('neck', 'neck', GX, K['y'], 1)
    for i, q in enumerate(L['plates']):
        put(f'plate{i}', f'plate{i}', q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
        for k, (x, y) in enumerate(((9, 9), (q['w'] - 9, 9), (9, q['h'] - 9), (q['w'] - 9, q['h'] - 9))): put(f'tack{i}{k}', 'tack', q['x'] + x, q['y'] + y)
