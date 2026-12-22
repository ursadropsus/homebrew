# CAPTIVE: a cell with bars (a picture of their own: the head stands behind them), a card in a clip, a combination dial. Runs inside ../make.py
exec(compile((HERE.parent / 'deadshift.py').read_text(encoding='utf-8'), 'deadshift.py', 'exec'))
M['blood'] = material('blood', COL['blood'], .42, 0, .3); CG, CD, PLT = L['cage'], L['card'], L['plate']; cw, ch = CG['w'], CG['h']
def rail(name, pts, r, mat, n=20):
    """a round bar along points (x, y, z), in CSS px, y up"""
    v, f = [], []; P3 = [Vector(p) for p in pts]
    for i, p in enumerate(P3):
        d = (P3[min(i + 1, len(P3) - 1)] - P3[max(i - 1, 0)]).normalized(); a = d.cross(Vector((0, 0, 1))).normalized(); b = d.cross(a)
        v += [tuple((p + (a * math.cos(math.tau * k / n) + b * math.sin(math.tau * k / n)) * r) * U) for k in range(n)]
    for i in range(len(P3) - 1): f += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    return mesh(name, v, f, mat, 60)
part('cell', frame('cellframe', cw, ch, 4, 13, 13, 2.4, M['scorched']), box('cellpit', -cw/2 + 8, cw/2 - 8, -ch/2 + 8, ch/2 - 8, 0, .4, M['pit']), *[moved(bolt(f'cl{k}', 4.6, 12.6, M['steel']), x, y) for k, (x, y) in enumerate([(sx * (cw/2 - 6.5), sy) for sx in (-1, 1) for sy in (-ch/2 + 7, -ch/4, 0, ch/4, ch/2 - 7)] + [(sx, sy * (ch/2 - 6.5)) for sy in (-1, 1) for sx in (-cw/4, 0, cw/4)])])
# six bars; two in the middle were pushed apart from the inside
gap = (cw - 20) / 6; bars = []
for k in range(6):
    x = -cw/2 + 10 + (k + .5) * gap; push = {2: -11, 3: 14}.get(k, 0); out = 6 if push else 0
    bars.append(rail(f'bar{k}', [(x + push * math.exp(-((y - 8) / 62) ** 2), y, 14 + out * math.exp(-((y - 8) / 62) ** 2)) for y in np.linspace(-ch/2 + 5, ch/2 - 5, 41)], 5.2, M['scorched']))
for s in (-1, 1): bars += [moved(block(f'flat{s}', cw - 6, 13, 17, 21, M['scorched'], 2, 1.2), 0, s * 104)] + [moved(bolt(f'fb{s}{k}', 4, 20.6, M['steel']), -cw/2 + 10 + (k + .5) * gap, s * 104) for k in range(6)]
part('bars', *bars)
# the padlock on the frame
part('lock', rail('shackle', [(-11, -6, 20), (-11, 10, 20), *[(-11 * math.cos(a), 10 + 12 * math.sin(a), 20) for a in np.linspace(.2, math.pi - .2, 12)], (11, 10, 20), (11, -6, 20)], 3.2, M['bright']), moved(block('lockbody', 38, 32, 12, 27, M['amber'], 5, 2.6), 0, -16), moved(disc('keyhole', 4, 27.4, M['pit'], 24), 0, -13), moved(block('keyslot', 3, 9, 27, 27.4, M['pit'], .6, .1), 0, -19))
part('card', frame('cardrim', CD['w'] + 12, CD['h'] + 12, 3, 6, 5, 1.2, M['scorched']), box('cardback', -CD['w']/2, CD['w']/2, -CD['h']/2, CD['h']/2, 0, .4, M['pit']), *[moved(bolt(f'cdb{sx}{sy}', 3.2, 5, M['steel']), sx * (CD['w']/2 + 3), sy * (CD['h']/2 + 3)) for sx in (-1, 1) for sy in (-1, 1)])
part('plate', block('plate', PLT['w'], PLT['h'], 0, 3, M['blued'], 3, 1), *[moved(bolt(f'pb{x}{y}', 5, 2.8, M['steel']), x * (PLT['w']/2 - 11), y * (PLT['h']/2 - 11)) for x in (-1, 1) for y in (-1, 1)])
for q in L['buttons']: part('b_' + q['id'], frame('ring', q['w'] + 7, q['h'] + 7, 5, 3.6, 4.5, 1.2, M['steel']), block('cap', q['w'], q['h'], 0, q['lift'], M[q['color']], 5, 3))
# RESTLESS is a combination dial: a wide black skirt, a ribbed grip, one white line
r = L['kinds']['big']['r']; hh = L['kinds']['big']['h']; grip = lambda i: [((r * .56 - i + (1.3 if k % 6 < 3 else 0)) * math.cos(math.tau * k / 144), (r * .56 - i + (1.3 if k % 6 < 3 else 0)) * math.sin(math.tau * k / 144)) for k in range(144)]
part('knob_big_coal', loft('d_skirt', [(circle(r, 128), 0), (circle(r, 128), 5), (circle(r - 1.2, 128), 6.4), (circle(r * .62, 128), 10), (circle(.5, 128), 10)], M['coal'], 40), loft('d_grip', edge(grip, 9, hh, 2, 3), M['coal'], 30), *[moved(box(f'd_t{k}', -.6, .6, r - (9 if k % 5 else 13), r - 2.4, 6.2, 8.6 if k % 5 else 9.4, M['mark']), 0, 0, math.tau * k / 40) for k in range(40) if k], box('d_mark', -2, 2, r * .3, r * .56, hh - .4, hh + .3, M['mark']), box('d_zero', -1.7, 1.7, r - 15, r - 1.6, 6, 10.4, M['mark']))
def assemble():
    stand(); put('cell', 'cell', CG['x'] + cw / 2, CG['y'] + ch / 2); put('bars', 'bars', CG['x'] + cw / 2, CG['y'] + ch / 2); put('lock', 'lock', CG['x'] + cw - 4, CG['y'] + ch / 2 + 4); objs['bars'] += objs.pop('lock')      # it rattles with them
    put('card', 'card', CD['x'] + CD['w'] / 2, CD['y'] + CD['h'] / 2); put('plate', 'plate', PLT['x'] + PLT['w'] / 2, PLT['y'] + PLT['h'] / 2)
    for x, y in ((10, 12), (W - 10, 12), (10, H - 12)): put(f'tie{x}{y}', 'tie', x, y)
    for q in L['buttons']: put('b_' + q['id'], 'b_' + q['id'], q['x'] + q['w'] / 2, q['y'] + q['h'] / 2, 2)
