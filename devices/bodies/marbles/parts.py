# MARBLES: a dark board behind a soft white rim, a slot the chute runs in, a tray, and the pieces. Runs inside ../make.py
exec(compile((HERE.parent / 'pokko.py').read_text(encoding='utf-8'), 'pokko.py', 'exec'))
g, t, s = L['board'], L['tray'], L['sheet']
part('board', *window(g, 6, 16)); part('tray_', *window(t, 5, 18))
part('slot', loft('slot', [(rounded(g['w'] + 4, 7, 3.4), 0), (rounded(g['w'] + 4, 7, 3.4), .5)], M['dark'], 20))
for q in L['buttons']:
    M['b_' + q['id']] = material('b_' + q['id'], COL[q['color']], 0.4, 0, 0.5)
    part('b_' + q['id'], loft('button', soft(q['w'], q['h'], q['h'] / 2 - .5, 0, 7, 4.5, 7), M['b_' + q['id']], 70))
for i, c in enumerate(L['rows']):
    M[f'toy{i}'] = material(f'toy{i}', c, 0.3, 0, 0.6); M[f'glass{i}'] = material(f'glass{i}', c, 0.08, 0.25, 1)
    part(f'peg{i}', loft(f'stem{i}', edge(lambda k: circle(10 - k, 64), 0, 11, 4, 8), M[f'toy{i}'], 70), loft(f'cap{i}', edge(lambda k: circle(4.4 - k, 48), 10.6, 13, 1.6, 5), M['white'], 70))
    part(f'bar{i}', loft(f'bar{i}', soft(66, 10, 4.9, 0, 10, 3.4, 7), M[f'toy{i}'], 70), *[loft('pin', [([(px + x, py) for px, py in circle(1.7, 24)], z) for z in (9.6, 10.9)], M['white'], 40) for x in (-24, 24)])
    part(f'ball{i}', loft(f'ball{i}', [(circle(7 * math.cos(a), 64), 7 + 7 * math.sin(a)) for a in [math.radians(-88 + 8 * k) for k in range(23)]], M[f'glass{i}'], 80))
def assemble():
    stand(); place('board', g); put('tray_', 'tray_', t['x'] + t['w'] / 2, t['y'] + t['h'] / 2); put('slot', 'slot', g['x'] + g['w'] / 2, 38)
    for q in L['buttons']: place('b_' + q['id'], q)
    for name in ('peg', 'bar', 'ball') if not ONLY & {'thumb', 'sketch'} else ():
        for i, (x, y) in enumerate(s[name]): put(f'{name}{i}', f'{name}{i}', x, y, .6)
    if ONLY & {'thumb', 'sketch'}:        # in the list's picture and the drawing they stand as on a board, not in rows
        for name, spots in (('peg', ((.12, .62), (.26, .2), (.36, .72), (.63, .24), (.7, .42), (.9, .8))), ('bar', ((.14, .4, 20), (.22, .88, -20), (.44, .34, 25), (.6, .62, 20), (.78, .62, -20), (.88, .26, 20))), ('ball', ((.08, .1), (.3, .55), (.46, .2), (.52, .85), (.78, .85), (.9, .5)))):
            for i, (x, y, *turn) in enumerate(spots):
                put(f'{name}{i}', f'{name}{i}', g['x'] + x * g['w'], g['y'] + y * g['h'], .6)
                for o in objs[f'{name}{i}']: o.rotation_euler.z = -math.radians(turn[0] if turn else 0)
