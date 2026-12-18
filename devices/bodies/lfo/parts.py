# LFO: the ring around a round oscilloscope tube. Runs inside ../make.py
exec(compile((HERE.parent / 'institut.py').read_text(encoding='utf-8'), 'institut.py', 'exec'))
t = L['tube']; r = t['r']
ring = lambda a, b, z, c: [(circle(a, 128), 0), (circle(a, 128), z - c), (circle(a - c, 128), z), (circle(b + c, 128), z), (circle(b, 128), z - c), (circle(b, 128), 0)]
part('tube', loft('tubering', ring(r + 13, r + 4, 7, 2), M['grey'], 30, cap=False), loft('tubechrome', ring(r + 5, r - 1, 10, 1.6), M['metal'], 30, cap=False), loft('tubeback', [(circle(r, 128), 0), (circle(r, 128), .4)], M['black']))

def assemble(): stand(); put('tube', 'tube', t['x'], t['y'])
