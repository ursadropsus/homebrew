# What all modules by Entoto Electric share: burgundy lacquer, brass, dark felt. Run by their parts.py
M['felt'] = material('felt', '#1d1210', .95); M['pit'] = material('pit', '#0d0908', .8); M['brass'] = material('brass', '#d9a441', .2, 1); M['oldbrass'] = material('oldbrass', '#a8762c', .36, 1); M['steel'] = material('steel', '#c9ccd0', .22, 1)
M['hide'] = material('hide', '#e6cfa4', .6); M['worn'] = material('worn', '#c9a876', .7); M['wood'] = material('wood', '#5a2c14', .35, 0, .6); M['ivory'] = material('ivory', '#f3e6c8', .3, 0, .5); M['ebony'] = material('ebony', '#17110f', .3, 0, .5); M['red'] = material('red', '#a92a22', .35, 0, .5)
part('case', loft('case', edge(lambda i: rounded(W, H, L['corner'], i, 8), -D, 0, 4, 5), M['paint'], 40))
def turned(name, rings, mat, n=96): return loft(name, [(circle(r, n), z) for r, z in rings], mat, 50, cap=False)
def dome(name, r, z, h, mat, n=64): return loft(name, [(circle(r * math.cos(math.radians(9 * i)), n), z + h * math.sin(math.radians(9 * i))) for i in range(10)], mat, 80)
def block(name, w, h, z0, z1, mat, r=3, b=1.2): return loft(name, edge(lambda i: rounded(w, h, r, i, 5), z0, z1, b, 3), mat, 50)
def stage(w, h): return frame('rim', w, h, 10, 5, 11, 2, M['brass']), loft('felt', [(rounded(w - 4, h - 4, 8), 0), (rounded(w - 4, h - 4, 8), .7)], M['felt'], 20)
def skin(r):                            # a hand drum from above: brass hoop, hide, a worn middle, six hooks
    hooks = [box(f'hook{k}', (r - 1) * math.cos(a) - 2.2, (r - 1) * math.cos(a) + 2.2, (r - 1) * math.sin(a) - 2.2, (r - 1) * math.sin(a) + 2.2, 4, 12, M['oldbrass']) for k in range(6) for a in [math.tau * k / 6 + .3]]
    return turned('hoop', [(r + 1, 0), (r + 1, 9), (r, 10.5), (r - 2.5, 10.5), (r - 3.5, 8)], M['brass']), loft('hide', [(circle(r - 3, 96), 8), (circle((r - 3) * .5, 96), 8.2)], M['hide'], 80), loft('worn', [(circle((r - 3) * .5, 96), 8.2), (circle((r - 3) * .3, 96), 8.25)], M['worn'], 80), *hooks
def cymbal(r): return turned('plate', [(r, 13), (r, 13.6)] + [(r * (1 - .72 * i / 14), 13.6 + 3 * (i / 14) + (.22 if i % 2 else 0)) for i in range(1, 15)], M['brass']), dome('bell', r * .28, 16.4, 4, M['brass']), dome('nut', 3, 20, 3, M['steel'])
def bell(r):                            # a horn looked into: a rolled rim, a flare, the dark throat
    return turned('flare', [(r - 2, 6), (r, 9), (r, 11), (r - 1.4, 12.4), (r - 3, 12)] + [((r - 3) * (1 - .8 * (i / 14)) ** 1.0, 12 - 11 * (i / 14) ** .45) for i in range(1, 15)], M['brass']), loft('throat', [(circle((r - 3) * .22, 48), 1.1), (circle(1, 48), 1.1)], M['pit'], 30)
def stand():
    wear(M['paint'], COL['paint'], printed(), 0.05, 4, (W, H, 0), (COL['under'], 0)); put('case', 'case')
