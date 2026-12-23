# GAMELAN: red lacquer with carved gold leaves, a big gong with its boss hanging on cords, small ones beside it, a row of bronze kettles, ten bronze keys over their pipes, five low ones, two drums, cymbals. Runs inside ../make.py
M['bronze'] = material('bronze', '#b8823c', .24, 1); M['old'] = material('old', '#7d5526', .42, 1); M['leaf'] = material('leaf', '#d9a63e', .3, 1); M['pit'] = material('pit', '#120605', .8); M['lacquer'] = material('lacquer', '#8a1f16', .3, 0, .8); M['cord'] = material('cord', '#d8c08a', .9); M['hide'] = material('hide', '#ead7ae', .6); M['worn'] = material('worn', '#b99a6a', .7); M['bamboo'] = material('bamboo', '#c9a867', .5, 0, .2)
part('case', loft('case', edge(lambda i: rounded(W, H, L['corner'], i, 8), -D, 0, 5, 6), M['paint'], 40))
def turned(name, rings, mat, n=112): return loft(name, [(circle(r, n), z) for r, z in rings], mat, 50, cap=False)
def block(name, w, h, z0, z1, mat, r=3, b=1.2): return loft(name, edge(lambda i: rounded(w, h, r, i, 5), z0, z1, b, 3), mat, 50)
def petal(w, h, n=16):       # a pointed leaf standing on its foot
    side = [(w / 2 * math.sin(math.pi * (t / n) ** .72) ** .9, h * t / n) for t in range(n + 1)]
    return [(x, y) for x, y in side] + [(-x, y) for x, y in reversed(side[1:-1])]
def leafs(name, spots, w, h):    # a row of carved leaves: a gold edge, a red heart
    out_, gold, red = [], [], []
    for x, y, a in spots:
        c, s = math.cos(a), math.sin(a); put_ = lambda pts: [(x + c * u - s * v, y + s * u + c * v) for u, v in pts]
        gold.append(put_(petal(w, h))); red.append(put_([(u * .55, h * .14 + v * .62) for u, v in petal(w, h)]))
    for i, (g, r) in enumerate(zip(gold, red)):
        out_ += [loft(f'{name}g{i}', [(g, 0), (g, 2.4), ([(sum(q[0] for q in g) / len(g) * .14 + px * .86, sum(q[1] for q in g) / len(g) * .14 + py * .86) for px, py in g], 3.6)], M['leaf'], 40), loft(f'{name}r{i}', [(r, 3), (r, 4.6)], M['lacquer'], 40)]
    return out_
for i, g in enumerate(L['gongs']):       # a gong from the front: a turned rim, a shoulder, a flat face, the boss in the middle
    r = g['r']; z = 16
    part(f'gong{i}', turned(f'gongrim{i}', [(r - 1, 3), (r, 8), (r, z - 3), (r - 1.5, z), (r - 4, z + .6)], M['old']),
         turned(f'gongface{i}', [(r - 4, z + .6), (r * .9, z + .2), (r * .82, z + 1.2), (r * .66, z + 1.6), (r * .5, z + 1), (r * .42, z + 1.4)], M['bronze']),
         turned(f'gongring{i}', [(r * .42, z + 1.4), (r * .37, z + 1), (r * .32, z + 1.6)], M['old']), turned(f'gongmid{i}', [(r * .32, z + 1.6)] + [(r * .27 * math.cos(math.radians(7.5 * k)), z + 2 + r * .15 * math.sin(math.radians(7.5 * k))) for k in range(12)] + [(.4, z + 2 + r * .15)], M['bronze']))
    part(f'nest{i}', *leafs(f'nest{i}', [(math.cos(a) * (r + 2), math.sin(a) * (r + 2), a - math.pi / 2) for k in range(26 if i == 0 else 16 if i == 1 else 12) for a in [math.tau * (k + .5) / (26 if i == 0 else 16 if i == 1 else 12)]], (r + 6) * math.tau / (26 if i == 0 else 16 if i == 1 else 12) * .92, 11 if i == 0 else 9), loft(f'nestback{i}', [(circle(r + 3, 112), 0), (circle(r + 3, 112), 1)], M['pit'], 20))
for i, k in enumerate(L['kettles']):
    r = k['r']; part(f'kettle{i}', turned(f'pot{i}', [(r - 1, 2), (r, 8), (r - .6, 14), (r - 3, 17), (r * .7, 18.4), (r * .5, 17.6), (r * .42, 18)], M['bronze']), turned(f'potboss{i}', [(r * .42, 18)] + [(r * .38 * math.cos(math.radians(9 * q)), 18.4 + r * .24 * math.sin(math.radians(9 * q))) for q in range(10)] + [(.3, 18.4 + r * .24)], M['bronze']), turned(f'potcord{i}', [(r + 3, 0), (r + 3, 2.5), (r, 4)], M['cord']))
kx0, kx1 = L['kettles'][0]['x'] - 36, L['kettles'][-1]['x'] + 30
part('kettlebed', block('kettlewood', kx1 - kx0, 50, 0, 4, M['lacquer'], 8, 1.5))
part('bed', block('bedwood', 574, 170, 0, 5, M['lacquer'], 8, 2), block('bedpit', 556, 152, 4, 5.6, M['pit'], 5, .4))
for i, b in enumerate(L['bars']):        # a bronze key, thicker in the middle, on two cords; the mouth of its bamboo pipe under it
    w, h = b['w'], b['h']
    part(f'bar{i}', loft(f'barmetal{i}', [(rounded(w, h, 5), 9), (rounded(w, h, 5), 12), (rounded(w - 3, h - 3, 4), 13.6), (rounded(w * .62, h - 10, 4), 15), (rounded(w * .5, h - 14, 4), 15.2)], M['bronze'], 45))
    part(f'pipe{i}', loft(f'bamboo{i}', edge(lambda q: circle(w * .42 - q, 48), 1, 7, .8, 2), M['bamboo']), loft(f'mouth{i}', [(circle(w * .34, 48), 7.2), (circle(w * .34, 48), 7.3)], M['pit']))
    part(f'pin{i}', loft(f'pinhead{i}', edge(lambda q: circle(2.6 - q, 20), 12, 17.6, .8, 2), M['old'], 40))
part('cords', *[box(f'cord{s}', -284, 284, s * 58 - 1.2, s * 58 + 1.2, 6.5, 8.6, M['cord']) for s in (-1, 1)])
part('lowbed', block('lowwood', 574, 40, 0, 4, M['lacquer'], 7, 1.6))
part('lowbar', loft('lowmetal', [(rounded(L['low'][0]['w'], 26, 5), 5), (rounded(L['low'][0]['w'], 26, 5), 9), (rounded(L['low'][0]['w'] - 4, 22, 4), 11), (rounded(L['low'][0]['w'] - 14, 12, 4), 12)], M['old'], 45))
for i, s in enumerate(L['skins']):
    r = s['r']; part(f'skin{i}', turned(f'shell{i}', [(r + 2, 0), (r + 2, 9), (r + .5, 11.5), (r - 2, 11.5), (r - 3, 9)], M['lacquer']), loft(f'head{i}', [(circle(r - 2.6, 96), 9.4), (circle((r - 3) * .5, 96), 9.8)], M['hide'], 80), loft(f'spot{i}', [(circle((r - 3) * .45, 96), 9.8), (circle((r - 3) * .3, 96), 9.9)], M['worn'], 80), *[box(f'lace{i}{k}', math.cos(a) * (r + 1) - 1.8, math.cos(a) * (r + 1) + 1.8, math.sin(a) * (r + 1) - 1.8, math.sin(a) * (r + 1) + 1.8, 6, 13, M['leaf']) for k in range(10) for a in [math.tau * k / 10]])
for i, c in enumerate(L['cymbals']):
    r = c['r']; part(f'cymbal{i}', turned(f'dish{i}', [(r, 8 + i * 4), (r, 9 + i * 4)] + [(r * (1 - .62 * q / 10), 9 + i * 4 + 2.4 * q / 10 + (.2 if q & 1 else 0)) for q in range(1, 11)], M['bronze']), turned(f'dishbell{i}', [(r * .38 * math.cos(math.radians(9 * q)), 11.4 + i * 4 + 5 * math.sin(math.radians(9 * q))) for q in range(10)] + [(.3, 16.4 + i * 4)], M['bronze']), loft(f'tassel{i}', edge(lambda q: circle(3.4 - q, 24), 15 + i * 4, 19 + i * 4, 1, 3), M['lacquer']))
b0 = L['buttons'][0]
part('breakkey', block('breakwell', b0['w'] + 6, b0['h'] + 6, 0, 1.6, M['pit'], 8, .6), block('breakcap', b0['w'], b0['h'], 1, 9, M['leaf'], 7, 2.4))
part('crown', *leafs('crown', [(-W / 2 + 22 + (W - 44) * (i + .5) / 46, H / 2 - 5, math.pi) for i in range(46)], 17, 7))
s0 = L['screen']; part('screen', frame('screenframe', s0['w'] + 12, s0['h'] + 12, 6, 5, 9, 2, M['leaf']), box('screenback', -s0['w'] / 2 - 2, s0['w'] / 2 + 2, -s0['h'] / 2 - 2, s0['h'] / 2 + 2, 0, .8, M['black']))
def assemble():
    wear(M['paint'], COL['paint'], printed(), .06, 4, (W, H, 0), (COL['under'], 0)); put('case', 'case'); put('crown', 'crown', W / 2, H / 2); mid = lambda o: (o['x'] + o['w'] / 2, o['y'] + o['h'] / 2); put('screen', 'screen', *mid(s0))
    for i, g in enumerate(L['gongs']): put(f'nest{i}', f'nest{i}', g['x'], g['y']); put(f'gong{i}', f'gong{i}', g['x'], g['y'])
    put('kettlebed', 'kettlebed', (kx0 + kx1) / 2, 108)
    for i, k in enumerate(L['kettles']): put(f'kettle{i}', f'kettle{i}', k['x'], k['y'], 3)
    put('bed', 'bed', 580, 225); put('cords', 'cords', 580, 225)
    for i, b in enumerate(L['bars']): put(f'pipe{i}', f'pipe{i}', *mid(b), 5); put(f'bar{i}', f'bar{i}', *mid(b)); put(f'pinA{i}', f'pin{i}', b['x'] + b['w'] / 2, b['y'] + 12); put(f'pinB{i}', f'pin{i}', b['x'] + b['w'] / 2, b['y'] + b['h'] - 12)
    put('lowbed', 'lowbed', 580, 331)
    for i, b in enumerate(L['low']): put(f'low{i}', 'lowbar', *mid(b))
    for i, s in enumerate(L['skins']): put(f'skin{i}', f'skin{i}', s['x'], s['y'])
    for i, c in enumerate(L['cymbals']): put(f'cymbal{i}', f'cymbal{i}', c['x'], c['y'])
    put('breakkey', 'breakkey', *mid(b0))
