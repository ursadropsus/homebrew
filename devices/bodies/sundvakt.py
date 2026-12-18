# What the bigger modules by Sundvakt share: an enamelled steel box and brass fittings from a ship. Run by their parts.py
M['brass'] = material('brass', '#c2924a', 0.27, 1); M['pit'] = material('pit', '#0c1113', 0.6)
part('body', loft('body', edge(lambda i: rounded(W, H, L['corner'], i), -D, 0, 7, 7), M['paint']))
RIM = ((0, 0), (0, 3), (.8, 5), (2.4, 6.4), (4.5, 6.6), (7, 4.6), (8, 1.4), (8, 0))      # how far in, how high
def rim(outline, mat='brass'): return loft('rim', [(outline(i), z) for i, z in RIM], M[mat], 60, cap=False)
def flat(outline, mat='pit', z=.5): return loft('flat', [(outline, 0), (outline, z)], M[mat], 20)
part('rivet', loft('rivet', [(circle(2.6 * math.cos(a), 24), .4 + 1.8 * math.sin(a)) for a in [math.radians(88 * i / 6) for i in range(7)]], M['brass'], 80))
def rivets(key, x, y, r, n, z=0):
    for i in range(n): a = math.tau * (i + .5) / n; put(f'{key}{i}', 'rivet', x + r * math.cos(a), y + r * math.sin(a), z)
