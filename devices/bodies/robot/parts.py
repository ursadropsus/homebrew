# ROBOT VOICE: a steel jaw in a riveted frame, set in concrete. Its two halves are pictures of their own (the lower one moves). Runs inside ../make.py
exec(compile((HERE.parent / 'deadshift.py').read_text(encoding='utf-8'), 'deadshift.py', 'exec'))
MAW, UP, LOW, CD, PLT, T = L['maw'], L['upper'], L['lower'], L['card'], L['plate'], L['tooth']; mw, mh = MAW['w'], MAW['h']
M['ivory'] = material('ivory', '#e4d8ba', .34, 0, .35); clouded(M['ivory'], ('#b39a68', '#efe6cc'), 5, 8, (.3, .6)); M['ember'] = material('ember', '#34120a', .3, 0, .6)
def slab(name, pts, z0, z1, mat, b=2.4):
    """a flat piece with this outline and a bevelled front"""
    cx, cy = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts); wide = max(abs(p[0] - cx) for p in pts); s = 1 - b / wide
    return loft(name, [(pts, z0), (pts, z1 - b * .7), ([(cx + (x - cx) * s, cy + (y - cy) * s) for x, y in pts], z1)], mat, 25)
part('maw', frame('mawframe', mw, mh, 5, 14, 14, 2.6, M['scorched']), box('mawpit', -mw/2 + 8, mw/2 - 8, -mh/2 + 8, mh/2 - 8, -3, .2, M['pit']),
     *[moved(bolt(f'mb{k}', 4.8, 13.4, M['steel']), x, y) for k, (x, y) in enumerate([(sx * (mw/2 - 7), sy) for sx in (-1, 1) for sy in (-mh/2 + 8, -mh/6, mh/6, mh/2 - 8)] + [(sx, sy * (mh/2 - 7)) for sy in (-1, 1) for sx in (-mw/4, 0, mw/4)])])
def tooth(name, x, root, way, w): return moved(slab(name, [(-w/2, 0), (w/2, 0), (w/2 - 2, way * T * .5), (w * .2, way * T), (-w * .2, way * T), (-w/2 + 2, way * T * .5)][::way], 3, 13, M['ivory'], 3.4), x, root)
uw, uh, lw, lh = UP['w'], UP['h'], LOW['w'], LOW['h']; step = uw / 6
def eye(k, x, y): return [moved(turned(f'er{k}', [(L['eye'] + 5, 13), (L['eye'] + 5, 17), (L['eye'] + 3.6, 18.2), (L['eye'], 17.4), (L['eye'] - .6, 13.2)], M['bright'], 72), x, y), moved(disc(f'eg{k}', L['eye'], 13.9, M['ember'], 64), x, y)]
part('upper', *[tooth(f'ut{k}', -uw/2 + (k + .5) * step, -uh/2 + 3, -1, step - 7) for k in range(6)], moved(block('uplate', uw, uh, 4, 15, M['steel'], 3, 2.2), 0, 0), moved(block('ulip', uw - 6, 11, 14, 18, M['scorched'], 2, 1.2), 0, -uh/2 + 9),
     *[moved(bolt(f'ub{k}', 3.6, 17.6, M['bright']), -uw/2 + (k + .5) * step, -uh/2 + 9) for k in range(6)], *[q for k, (x, y) in enumerate(L['eyes']) for q in eye(k, x - UP['x'] - uw/2, UP['y'] + uh/2 - y)],
     *[moved(block(f'vent{k}', 5, 26, 14.6, 15.4, M['pit'], 1.5, .2), (k - 1.5) * 13, 8) for k in range(4)])
part('lower', *[tooth(f'lt{k}', -lw/2 + (k + 1) * step, lh/2 - 3, 1, step - 7) for k in range(5)], moved(block('lplate', lw, lh, 4, 15, M['steel'], 3, 2.2), 0, 0), moved(block('llip', lw - 6, 11, 14, 18, M['scorched'], 2, 1.2), 0, lh/2 - 9),
     *[moved(bolt(f'lb{k}', 3.6, 17.6, M['bright']), -lw/2 + (k + .5) * step, lh/2 - 9) for k in range(6)], moved(box('lh', -lw/2 + 12, lw/2 - 12, -5, 5, 14.6, 15.3, M['amber']), 0, -6),
     *[moved(slab(f'ls{k}', [(0, -5), (11, -5), (18, 5), (7, 5)], 15, 15.8, M['coal'], .3), -lw/2 + 16 + k * 23.4, -6) for k in range(10)])
part('plate', block('plate', PLT['w'], PLT['h'], 0, 3, M['blued'], 3, 1), *[moved(bolt(f'pb{x}{y}', 5, 2.8, M['steel']), x * (PLT['w']/2 - 11), y * (PLT['h']/2 - 11)) for x in (-1, 1) for y in (-1, 1)])
part('card', frame('cardframe', CD['w'] + 12, CD['h'] + 12, 3, 6, 5, 1.2, M['scorched']), box('cardback', -CD['w']/2, CD['w']/2, -CD['h']/2, CD['h']/2, 0, .4, M['pit']))
for q in L['buttons']: part('b_' + q['id'], frame('ring', q['w'] + 8, q['h'] + 8, 6, 4, 5, 1.2, M['steel']), block('cap', q['w'], q['h'], 0, q['lift'], M[q['color']], 6, 3))
def assemble():
    stand(); mid = lambda q: (q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
    put('maw', 'maw', *mid(MAW)); put('upper', 'upper', *mid(UP)); put('lower', 'lower', *mid(LOW)); put('plate', 'plate', *mid(PLT)); put('card', 'card', *mid(CD))
    for x, y in ((10, 12), (W - 10, 12), (10, H - 12)): put(f'tie{x}{y}', 'tie', x, y)
    for q in L['buttons']: put('b_' + q['id'], 'b_' + q['id'], *mid(q), 2)
