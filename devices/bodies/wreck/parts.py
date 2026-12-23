# WRECKER: a press in a riveted window, an anvil, and on it a small boombox with its last day. The ram and the boombox are pictures of their own. Runs inside ../make.py
exec(compile((HERE.parent / 'deadshift.py').read_text(encoding='utf-8'), 'deadshift.py', 'exec'))
BAY, RAD, RAM, PLT = L['bay'], L['radio'], L['ram'], L['plate']; bw, bh = BAY['w'], BAY['h']
M['shell'] = material('shell', '#2f8f8c', .38, 0, .35); M['cone'] = material('cone', '#1b1a1c', .7); M['cream'] = material('cream', '#efe2c4', .45, 0, .2); M['tape'] = material('tape', '#d9502e', .5)
def slab(name, pts, z0, z1, mat): return loft(name, [(pts, z0), (pts, z1)], mat, 30)
def hazard(name, w, h, z, wide=13):
    """black and yellow, slanted, as wide as w"""
    out = [box(name + 'a', -w/2, w/2, -h/2, h/2, z - .6, z, M['amber'])]; n = int(w / wide / 2) + 1
    for k in range(n):
        x = -w/2 + k * wide * 2; pts = [(max(-w/2, min(w/2, px)), py) for px, py in ((x, -h/2), (x + wide, -h/2), (x + wide + h * .7, h/2), (x + h * .7, h/2))]
        if pts[1][0] - pts[0][0] > 1 and pts[2][0] - pts[3][0] > 1: out.append(slab(f'{name}{k}', pts, z - .2, z + .25, M['coal']))
    return out
# the window: a back wall of plates, two guide rails, an anvil
part('bay', frame('bayframe', bw, bh, 4, 13, 13, 2.4, M['scorched']), box('baypit', -bw/2 + 8, bw/2 - 8, -bh/2 + 8, bh/2 - 8, 0, .4, M['blued']), *[box(f'seam{k}', -bw/2 + 9, bw/2 - 9, y - .8, y + .8, .3, .7, M['pit']) for k, y in enumerate((-40, 46))],
     *[moved(block(f'rail{s}', 9, bh - 26, 0, 5, M['steel'], 1.5, 1), s * (bw/2 - 19), 0) for s in (-1, 1)],
     *[moved(bolt(f'bb{k}', 4.6, 12.6, M['steel']), x, y) for k, (x, y) in enumerate([(sx * (bw/2 - 6.5), sy) for sx in (-1, 1) for sy in (-bh/2 + 7, -bh/4, 0, bh/4, bh/2 - 7)] + [(sx, sy * (bh/2 - 6.5)) for sy in (-1, 1) for sx in (-bw/4, 0, bw/4)])])
ah = BAY['y'] + bh - 13 - L['anvil']; part('anvil', moved(block('anvilb', bw - 30, ah, 1, 15, M['scorched'], 2, 1.6), 0, 0), *[moved(q, 0, -2) for q in hazard('ahz', bw - 46, 9, 15.6, 9)])
# the ram: a thick plate that hangs on two rods (the page draws those when it comes down)
rw, rh = RAM['w'], RAM['h']; part('ram', moved(block('ramplate', rw, rh, 6, 19, M['steel'], 2.5, 2), 0, 0), *[moved(q, 0, -8) for q in hazard('rhz', rw - 16, 12, 19.6, 11)], *[moved(bolt(f'rb{k}', 4.4, 18.6, M['bright']), x, 9.5) for k, x in enumerate((-84, -42, 0, 42, 84))])
# the boombox
w, h = RAD['w'], RAD['h']; body = h - 22; lo = -h/2 + body/2
def grill(name, x, y, r): return [moved(turned(name + 'r', [(r, 13), (r, 15.6), (r - 1.4, 16.4), (r - 4.4, 16), (r - 5, 13.4)], M['bright'], 72), x, y), moved(disc(name + 'c', r - 4.6, 13.9, M['cone'], 64), x, y), moved(turned(name + 'm', [(r * .62, 13.9), (r * .58, 14.8), (r * .4, 14.2)], M['steel'], 64), x, y), moved(loft(name + 'd', [(circle(r * .34, 48), 13.9), (circle(r * .3, 48), 15.6), (circle(r * .12, 48), 16.6)], M['cream'], 60), x, y)]
part('radio', moved(block('case', w, body, 0, 13.6, M['shell'], 9, 3.4), 0, lo),
     *[moved(block(f'h{s}', 9, 22, 2, 9, M['cone'], 2, 1.2), s * (w/2 - 24), h/2 - 14) for s in (-1, 1)], moved(block('hbar', w - 36, 9, 2, 11, M['cone'], 4, 2), 0, h/2 - 5),
     moved(block('strip', w - 14, 17, 13, 14.8, M['cream'], 3, .8), 0, lo + body/2 - 15), moved(box('dial', -w/2 + 14, w/2 - 58, -3.6, 3.6, 14.7, 15.1, M['cone']), 0, lo + body/2 - 15), moved(box('dialmark', -1, 1, -4, 4, 15.1, 15.5, M['tape']), -12, lo + body/2 - 15), *[moved(disc(f'rk{k}', 5, 18, M['tape'] if k else M['cone'], 40), w/2 - 38 + k * 17, lo + body/2 - 15) for k in (0, 1)],
     *grill('sl', -w/2 + 33, lo - 13, 27), *grill('sr', w/2 - 33, lo - 13, 27),
     moved(block('door', 38, 30, 13, 15, M['cone'], 3, 1), 0, lo - 8), moved(block('cass', 28, 17, 14.8, 15.8, M['tape'], 2, .6), 0, lo - 6), *[moved(turned(f'reel{s}', [(4, 15.8), (4, 16.4), (2, 16.5), (1.6, 15.9)], M['cream'], 32), s * 7, lo - 6) for s in (-1, 1)],
     *[moved(block(f'key{k}', 6, 7, 13, 16.4, M['cream'] if k else M['tape'], 1, .8), -15.5 + k * 7.8, lo - 31) for k in range(5)])
part('plate', block('plate', PLT['w'], PLT['h'], 0, 3, M['blued'], 3, 1), *[moved(bolt(f'pb{x}{y}', 5, 2.8, M['steel']), x * (PLT['w']/2 - 11), y * (PLT['h']/2 - 11)) for x in (-1, 1) for y in (-1, 1)])
SC = L['screen']; part('screen', frame('scr', SC['w'] + 10, SC['h'] + 8, 3, 5, 4, 1.2, M['scorched']), box('scrback', -SC['w']/2, SC['w']/2, -SC['h']/2, SC['h']/2, 0, .4, M['pit']))
for q in L['buttons']: part('b_' + q['id'], frame('ring', q['w'] + 8, q['h'] + 8, 6, 4, 5, 1.2, M['steel']), block('cap', q['w'], q['h'], 0, q['lift'], M[q['color']], 6, 3))
# DAMAGE: a hexagon nut on a warning ring
r, hh = L['kinds']['big']['r'], L['kinds']['big']['h']; six = lambda i: hexagon(r * .66 - i)
wedge = lambda k: [((a * math.cos(t)), (a * math.sin(t))) for a, t in ((r - 11, k), (r - 2, k), (r - 2, k + .26), (r - 11, k + .26))]
part('knob_big_coal', loft('k_ring', [(circle(r, 128), 0), (circle(r, 128), 5), (circle(r - 1.4, 128), 6.4), (circle(.5, 128), 6.4)], M['amber'], 40), *[slab(f'k_w{k}', wedge(math.tau * k / 12), 6.2, 6.8, M['coal']) for k in range(12)], loft('k_nut', edge(six, 6, hh, 2.6, 3), M['coal'], 30), moved(disc('k_top', r * .36, hh + .5, M['satin'], 64), 0, 0), box('k_mark', -2.2, 2.2, r * .36, r * .57, hh - .3, hh + .5, M['mark']))
def assemble():
    stand(); mid = lambda q: (q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
    put('bay', 'bay', *mid(BAY)); put('anvil', 'anvil', BAY['x'] + bw / 2, L['anvil'] + ah / 2); put('ram', 'ram', *mid(RAM)); put('radio', 'radio', *mid(RAD)); put('plate', 'plate', *mid(PLT)); put('screen', 'screen', *mid(SC))
    for x, y in ((10, 12), (W - 10, 12), (10, H - 12)): put(f'tie{x}{y}', 'tie', x, y)
    for q in L['buttons']: put('b_' + q['id'], 'b_' + q['id'], *mid(q), 2)
