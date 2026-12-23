# What all modules by Perigee share: grey-blue console panels, gold foil round the windows, hexagon bolts, keys in little wells. Run by their parts.py
import random
M['pit'] = material('pit', '#070b0f', .5); M['foil'] = material('foil', '#e0a640', .2, 1); M['steel'] = material('steel', '#c5c9c6', .26, 1); M['well'] = material('well', '#1b2529', .6); M['dishpaint'] = material('dishpaint', '#ece8da', .45, 0, .3)
def block(name, w, h, z0, z1, mat, r=3, b=1.2): return loft(name, edge(lambda i: rounded(w, h, r, i, 6), z0, z1, b, 4), mat, 50)
def foil(name, w, h, hw, hh, seed=1, step=5.5):      # foil laid round a window and pressed flat by hand: every facet catches the light its own way
    r = random.Random(seed); nx, ny = round(w / step), round(h / step); v = []; f = []
    for j in range(ny + 1):
        for i in range(nx + 1):
            rim = i in (0, nx) or j in (0, ny); x, y = -w/2 + w * i / nx, -h/2 + h * j / ny
            v.append(((x + (0 if rim else r.uniform(-1.6, 1.6))) * U, (y + (0 if rim else r.uniform(-1.6, 1.6))) * U, (.3 if rim else r.uniform(.8, 2.9)) * U))
    for j in range(ny):
        for i in range(nx):
            x, y = abs(-w/2 + w * (i + .5) / nx), abs(-h/2 + h * (j + .5) / ny)
            if x < hw/2 - step and y < hh/2 - step: continue
            a = j * (nx + 1) + i; b, c, d = a + 1, a + nx + 2, a + nx + 1; f += [(a, b, c), (a, c, d)] if r.random() < .5 else [(a, b, d), (b, c, d)]
    return mesh(name, v, f, M['foil'], 1)
s = L['screen']
part('case', loft('case', edge(lambda i: rounded(W, H, L['corner'], i, 8), -D, 0, 4, 5), M['paint'], 40))
part('screen', foil('foil', s['w'] + 24, s['h'] + 24, s['w'], s['h']), frame('rim', s['w'] + 8, s['h'] + 8, 8, 4, 7, 1.6, M['steel']), box('back', -s['w']/2, s['w']/2, -s['h']/2, s['h']/2, 0, .5, M['pit']))
part('bolt', loft('washer', [(circle(6.4, 48), 0), (circle(6.4, 48), .8), (circle(5.8, 48), 1.2)], M['steel'], 30), loft('head', edge(lambda i: hexagon(4.6 - i), 1, 4.4, .8, 3), M['steel'], 30))
for q in L['keys']:
    M['k_' + q['id']] = material('k_' + q['id'], COL[q['color']], .38, 0, .5)
    part('k_' + q['id'], frame('ring', q['w'] + 7, q['h'] + 7, 8, 2, 2.4, .7, M['steel']), loft('well', [(rounded(q['w'] + 4, q['h'] + 4, 6), 0), (rounded(q['w'] + 4, q['h'] + 4, 6), .5)], M['well'], 20), block('cap', q['w'], q['h'], 0, q['lift'], M['k_' + q['id']], 5, 2))
def console():
    wear(M['paint'], COL['paint'], printed(), .07, 5, (W, H, 0), (COL['under'], 1)); put('case', 'case'); put('screen', 'screen', s['x'] + s['w'] / 2, s['y'] + s['h'] / 2)
    for i, (x, y) in enumerate(L['bolts']): put(f'bolt{i}', 'bolt', x, y)
    for q in L['keys']: put('k_' + q['id'], 'k_' + q['id'], q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
