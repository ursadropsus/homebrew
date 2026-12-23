# OVERTONE ORGAN: twelve spun brass hollows with their mouths towards you, a glass window with a burner over each, the desk below. Runs inside ../make.py
exec(compile((HERE.parent / 'institut.py').read_text(encoding='utf-8'), 'institut.py', 'exec'))
s = L['screen']
M['spun'] = material('spun', COL['brass'], .2, 1); M['inner'] = material('inner', '#1a0f06', .7, .3); M['wood'] = material('wood', '#4a2c1c', .4, 0, .5); M['felt'] = material('felt', '#5c1f1c', .95)
part('window', frame('windowframe', s['w'] + 14, s['h'] + 14, 6, 6, 11, 3, M['spun']), box('windowback', -s['w']/2 - 2, s['w']/2 + 2, -s['h']/2 - 2, s['h']/2 + 2, 0, .8, M['black']))
part('rail', loft('railwood', plate(L['size'][0] - 44, 84, 8, 0, 5, 2.5), M['wood']))
def hollow(i, r):       # half a ball, a short neck, the mouth a dark hole
    z0, steps, neck = 4, 22, r * .42
    rings = [(circle(r + 3, 120), 1), (circle(r + 3, 120), z0), (circle(r + .6, 120), z0 + 1)]
    for k in range(steps + 1):
        a = math.pi / 2 * k / steps; q = r * math.cos(a)
        if q < neck + 1.2: break
        rings.append((circle(q, 120), z0 + 1 + r * .86 * math.sin(a)))
    top = rings[-1][1]
    rings += [(circle(neck + .4, 120), top + .8), (circle(neck, 120), top + 2), (circle(neck, 120), top + r * .2 + 2), (circle(neck + 1.8, 120), top + r * .2 + 3), (circle(neck + 1.6, 120), top + r * .2 + 4.2), (circle(neck - .6, 120), top + r * .2 + 4.2), (circle(neck - 1.4, 120), top + r * .2 + 3)]
    part(f'ball{i}', loft(f'brass{i}', rings, M['spun'], 50, cap=False), loft(f'hole{i}', [(circle(neck - 1.2, 96), top + r * .2 + 3.2), (circle(neck - 1.6, 96), top)], M['inner']), loft(f'ring{i}', edge(lambda j: circle(r + 5 - j, 120), 0, 2, .8, 3), M['felt']))
    return top
for i, b in enumerate(L['balls']):
    hollow(i, b['r'])
    part(f'burner{i}', loft(f'tip{i}', [(circle(5, 48), 0), (circle(5, 48), 4), (circle(3, 48), 6), (circle(2.6, 48), 9), (circle(1.6, 48), 9)], M['spun'], 40))
def assemble():
    stand(); wear(M['wood'], '#5a2f1a', None, .7, 1.5, (L['size'][0] - 44, 84, 5), ('#2b140a', 0)); put('rail', 'rail', L['size'][0] / 2, 206); put('window', 'window', s['x'] + s['w'] / 2, s['y'] + s['h'] / 2)
    for i, b in enumerate(L['balls']): put(f'ball{i}', f'ball{i}', b['x'], b['y'], 5); put(f'burner{i}', f'burner{i}', b['x'], s['y'] + s['h'] - 4)
