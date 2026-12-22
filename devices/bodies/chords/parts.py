# CHORDS: seven big jelly domes in white collars along a smile, a wide window, one pill key. Runs inside ../make.py
exec(compile((HERE.parent / 'pokko.py').read_text(encoding='utf-8'), 'pokko.py', 'exec'))
part('screen', *window(L['screen'], 6, 14))
R = L['domes']['r']; T = L['domes']['h']
part('collar', loft('well', [(circle(R + 3, 96), 0), (circle(R + 3, 96), .5)], M['dark'], 20),
     loft('collar', [(circle(r, 128), z) for r, z in ((R + 6.5, 0), (R + 6.5, 2), (R + 5.8, 4), (R + 4.2, 5.2), (R + 2.6, 4.6), (R + 1.6, 3), (R + 1.4, 0))], M['white'], 70, cap=False))
for i, q in enumerate(L['domes']['keys']):
    M[f'dome{i}'] = material(f'dome{i}', q['color'], 0.26, 0, 0.8)
    # a soft straight side, then a shallow dish on top where the finger goes
    side = [(circle(R - 1.2, 128), 0), (circle(R, 128), 3), (circle(R, 128), T * .5)]
    top = [(circle(R - 9 * (1 - math.cos(a)), 128), T * .5 + T * .5 * math.sin(a)) for a in [math.radians(9 * k) for k in range(1, 11)]]
    dish = [(circle((R - 9) * f, 128), T - 2.4 * (1 - f * f)) for f in (.92, .8, .65, .48, .3, .12)]
    part(f'dome{i}', loft('dome', side + top + dish, M[f'dome{i}'], 80))
for q in L['buttons']:
    M['b_' + q['id']] = material('b_' + q['id'], COL[q['color']], 0.4, 0, 0.5)
    part('b_' + q['id'], loft('button', soft(q['w'], q['h'], q['h'] / 2 - .5, 0, 7, 4.5, 7), M['b_' + q['id']], 70))
def assemble():
    stand(); place('screen', L['screen'])
    for i, q in enumerate(L['domes']['keys']): put(f'collar{i}', 'collar', q['x'], q['y']); put(f'dome{i}', f'dome{i}', q['x'], q['y'])
    for q in L['buttons']: place('b_' + q['id'], q)
