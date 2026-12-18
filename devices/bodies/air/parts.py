# NOISE: a pocket weather radio, its aerial folded along the side. Runs inside ../make.py
exec(compile((HERE.parent / 'depot.py').read_text(encoding='utf-8'), 'depot.py', 'exec'))
s, a = L['screen'], L['aerial']; part('screen', *opening(s))
tube = lambda r, y0, y1: mesh('tube', [(r * math.cos(math.tau * i / 24) * U, y * U, (5 + r * math.sin(math.tau * i / 24)) * U) for y in (y0, y1) for i in range(24)], [(i, (i + 1) % 24, 24 + (i + 1) % 24, 24 + i) for i in range(24)], M['metal'], 60)
n = a['long'] / 2
part('aerial', tube(3.4, -n, -n * .2), tube(2.5, -n * .2, n * .4), tube(1.6, n * .4, n - 4), loft('tip', [([(x, y + n - 3) for x, y in circle(3.6 * math.cos(t), 32)], 5 + 3.6 * math.sin(t)) for t in [math.radians(-80 + 16 * i) for i in range(11)]], M['metal'], 80),
     loft('hinge', [([(x, y - n) for x, y in circle(6 - i, 32)], z) for i, z in ((0, 0), (0, 9), (1.5, 10.5))], M['satin'], 40))
def assemble(): stand(); place('screen', s); put('aerial', 'aerial', a['x'], a['y'])
