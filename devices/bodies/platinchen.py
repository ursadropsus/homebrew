# What the TINY boxes by Platinchen share: a bare circuit board on standoffs over a battery box, chips and little parts, keys in frames, pin rows at both edges. Run by their parts.py
import random
M['pit'] = material('pit', '#0a0c0b', .5); M['plastic'] = material('plastic', '#16171b', .42, 0, .3); M['pcb'] = material('pcb', '#b59a5a', .7); M['pin'] = material('pin', '#e2b04a', .22, 1); M['tin'] = material('tin', '#c9ccca', .28, 1); M['chalk'] = material('chalk', '#e9e4d6', .5); M['tan'] = material('tan', '#b98a4e', .5)
soft = lambda w, h, r, z0, z1, cut, n=5: edge(lambda i: rounded(w, h, r, i, 8), z0, z1, cut, n)
part('board', loft('board', soft(W, H, L['corner'], -4, 0, .5, 2), M['paint'], 30), loft('core', soft(W - .6, H - .6, L['corner'], -5.4, -3.9, .3, 2), M['pcb'], 30))
part('battery', loft('battery', soft(W - 34, H - 60, 14, -D, -7, 6, 6), M['plastic'], 50))
part('post', loft('post', [(circle(4.4, 32), -D), (circle(4.4, 32), -5)], M['tin']), loft('head', edge(lambda i: circle(5 - i, 40), 0, 2.4, 1.2, 4), M['tin'], 50), box('slot', -3.8, 3.8, -.6, .6, 2, 2.6, M['pit']))
s = L['screen']
part('screen', frame('bezel', s['w'] + 8, s['h'] + 8, 4, 4, 5, 1, M['tin']), box('back', -s['w'] / 2, s['w'] / 2, -s['h'] / 2, s['h'] / 2, 0, .5, M['pit']))
part('chip', loft('chip', soft(17, 11, 1, .8, 4, .6, 2), M['plastic'], 30), *[box(f'leg{k}{j}', -7 + 3.6 * k, -5.4 + 3.6 * k, j * 7 - 1.6, j * 7 + 1.6, 0, 1.3, M['tin']) for k in range(5) for j in (-1, 1)])
part('smd', box('smd', -2.6, 2.6, -1.7, 1.7, 0, 2.2, M['tan']), box('smd0', -3.6, -2.4, -1.8, 1.8, 0, 2.4, M['tin']), box('smd1', 2.4, 3.6, -1.8, 1.8, 0, 2.4, M['tin']))
part('smd2', box('smdb', -2.6, 2.6, -1.7, 1.7, 0, 2.2, M['plastic']), box('smdb0', -3.6, -2.4, -1.8, 1.8, 0, 2.4, M['tin']), box('smdb1', 2.4, 3.6, -1.8, 1.8, 0, 2.4, M['tin']))
P = L['pins']; rows = 9
part('pins', loft('pinblock', soft(9, P['h'], 1.2, 0, 8, .8, 3), M['plastic'], 30), *[box(f'pin{k}{j}', j * 2.2 - .7, j * 2.2 + .7, (k - rows // 2) * 6 - .7, (k - rows // 2) * 6 + .7, 7, 13, M['pin']) for k in range(rows) for j in (-1, 1)])
for q in L['keys']:
    big = q['h'] > 20; M['k_' + q['color']] = M.get('k_' + q['color']) or material('k_' + q['color'], COL[q['color']], .45, 0, .25)
    part('k_' + q['id'], *([loft('switch', soft(q['w'] + 1, q['h'] + 1, 4, 0, 2.2, .6, 2), M['tin'], 30)] if big else []), loft('cap', soft(q['w'] - (1 if big else 0), q['h'] - (1 if big else 0), 5 if big else 3.5, 0, q['lift'], 1.8, 5), M['k_' + q['color']], 50))
if L.get('extras'):      # the ribbon that joins two boxes: ten strands in an arch between two plugs
    gap, n = 40, 10; strands = ['#d8342c', '#8d8f94', '#a5a7ab', '#8d8f94', '#a5a7ab', '#8d8f94', '#a5a7ab', '#8d8f94', '#a5a7ab', '#8d8f94']; shapes = []
    for k, c in enumerate(strands):
        m = material(f'strand{k}', c, .5, 0, .2); y = (n / 2 - .5 - k) * 5; arc = [(-gap / 2 + gap * i / 24, 15 + 9 * math.sin(math.pi * i / 24)) for i in range(25)]; v, f = [], []
        for x, z in arc: v += [(x * U, (y + 2.4 * math.cos(a)) * U, (z + 1.5 * math.sin(a)) * U) for a in [math.tau * j / 12 for j in range(12)]]
        for i in range(24):
            for j in range(12): a, b = i * 12 + j, i * 12 + (j + 1) % 12; f.append((a, a + 12, b + 12, b))
        shapes.append(mesh(f'strand{k}', v, f, m, 60))
    for j in (-1, 1):
        plug = loft(f'plug{j}', soft(11, 56, 1.6, 8, 20, 1, 3), M['plastic'], 30); plug.transform(Matrix.Translation((j * gap / 2 * U, 0, 0))); shapes.append(plug)
    part('ribbon', *shapes)
def board():
    wear(M['paint'], COL['paint'], printed(), .02, 0, (W, H, 0), (COL['under'], 1)); put('battery', 'battery'); put('board', 'board'); put('screen', 'screen', s['x'] + s['w'] / 2, s['y'] + s['h'] / 2)
    for i, (x, y) in enumerate(((7, 7), (W - 7, 7), (7, H - 7), (W - 7, H - 7))): put(f'post{i}', 'post', x, y)
    for i, x in enumerate((7, W - 7)): put(f'pins{i}', 'pins', x, P['y'])
    for q in L['keys']: put('k_' + q['id'], 'k_' + q['id'], q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
    r = random.Random(W + len(L['title'] if 'title' in L else L['about'])); put('chip0', 'chip', 158, 33)
    for i, (x, y) in enumerate(((148, 13), (159, 13), (170, 13), (8, 140), (8, 200), (206, 140), (206, 204), (8, 232), (206, 236), (107, 142), (8, 344), (206, 350), (60, 387), (120, 387), (150, 387))):
        put(f'smd{i}', 'smd' if r.random() < .5 else 'smd2', x, y)
        for o in objs[f'smd{i}']: o.rotation_euler.z = math.pi / 2 if x in (8, 206) else 0
    if L.get('extras'): put('ribbon', 'ribbon', W / 2, P['y'])
