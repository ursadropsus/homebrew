# BANSURI: a bamboo flute on a board by Saaz Ghar: one long tube with its nodes, a mouth hole, six finger holes and
# silk bindings near the ends. Fingers and breath are drawn live, not here. Runs inside ../make.py
exec(compile((HERE.parent / 'saaz.py').read_text(encoding='utf-8'), 'saaz.py', 'exec'))
F, MO = L['flute'], L['mouth']
M['bamboo'] = material('bamboo', '#d6b06a', 0.38, 0, 0.45); grain(M['bamboo'], '#b98d48', '#e6c886', (0.6, 14, 14))
M['hole'] = material('hole', '#1a0d07', 0.8, 0, 0.2); M['silk'] = material('silk', '#8e1f1b', 0.55, 0, 0.5)
along = lambda me: me.transform(Matrix.Rotation(math.pi / 2, 4, 'Y'))      # a tube made upright, laid along x
R, LEN = F['r'], F['x1'] - F['x0']

def tube(name, r, z0, z1, mat, n=48, ends=True):
    me = loft(name, [(circle(r, n), z0), (circle(r, n), z1)], mat, 60, cap=ends); along(me); return me
# the tube: closed at the mouth end with a little cork, open at the far end (a dark ring inside)
body = loft('tube', [(circle(R - .6, 64), 0), (circle(R, 64), .8)] + [(circle(R, 64), z) for z in (LEN / 2, LEN - .8)] + [(circle(R - .6, 64), LEN)], M['bamboo'], 60); along(body)
inner = loft('inner', [(circle(R - 2, 48), LEN - 6), (circle(R - 2, 48), LEN + .05)], M['hole'], 30); along(inner)
part('tube', body, inner)
# nodes: the slight swelling where the bamboo grows a joint; bindings: rings of red silk
part('node', tube('node', R + .7, -1.6, 1.6, M['bamboo']))
part('band', *[tube(f'band{k}', R + .45, -8 + k * 2.1, -6.3 + k * 2.1, M['silk'] if k % 3 else M['rose'], 40) for k in range(8)])
# holes: dark ovals let into the top of the tube (made upright, they sit on the tube's crest)
part('mouth', loft('mouth', [([(MO['rx'] * math.cos(t), MO['ry'] * math.sin(t)) for t in [i * math.tau / 32 for i in range(32)]], z) for z in (-1.5, .35)], M['hole'], 20))
part('hole', loft('hole', [(circle(4.2, 28), -1.5), (circle(4.2, 28), .35)], M['hole'], 20))

def assemble():
    stand()
    z = R + 1
    put('tube', 'tube', F['x0'], F['y'], z)
    for i, x in enumerate(F['nodes']): put(f'node{i}', 'node', x, F['y'], z)
    for i, (a, b) in enumerate(F['bands']): put(f'band{i}', 'band', a + 8, F['y'], z)
    put('mouth', 'mouth', MO['x'], F['y'], z + R - .2)
    for i, x in enumerate(L['holes']): put(f'hole{i}', 'hole', x, F['y'], z + R - .2)
