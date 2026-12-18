# What all modules by Depot 44 share: a pressed steel case painted over red primer, stencils, rubber keys. Run by their parts.py
M['rubber'] = material('rubber', '#24251f', 0.62); M['pit'] = material('pit', '#101210', 0.6)
part('case', loft('case', edge(lambda i: rounded(W, H, L['corner'], i, 5), -D, -5, 4, 3), M['paint'], 30))
part('front', loft('front', edge(lambda i: rounded(W - 12, H - 12, max(3, L['corner'] - 4), i, 5), -6, 0, 2.6, 4), M['paint'], 40))
def opening(q, t=5, r=5): return frame('rim', q['w'] + 2 * t, q['h'] + 2 * t, r, t, 4, 1.3, M['rubber']), box('back', -q['w']/2, q['w']/2, -q['h']/2, q['h']/2, 0, .4, M['pit'])
def key(w, h, lift, mat, r=4): return loft('key', edge(lambda i: rounded(w, h, r, i, 6), 0, lift, 2, 4), mat, 50)
def rod(name, r, long, lift, mat):     # a round bar lying along y, its ends bent down to the front
    path = [(-long / 2, 0), (-long / 2, lift * .6)] + [(-long / 2 + 6 * (1 - math.cos(a)), lift * .6 + lift * .4 * math.sin(a)) for a in [math.radians(15 * k) for k in range(1, 7)]]
    path += [(-y, z) for y, z in path[::-1]]; n, verts, faces = 20, [], []
    for k, (y, z) in enumerate(path):
        (ya, za), (yb, zb) = path[max(0, k - 1)], path[min(len(path) - 1, k + 1)]; d = math.hypot(yb - ya, zb - za); ny, nz = -(zb - za) / d, (yb - ya) / d
        verts += [(r * math.cos(math.tau * i / n) * U, (y + ny * r * math.sin(math.tau * i / n)) * U, (z + nz * r * math.sin(math.tau * i / n)) * U) for i in range(n)]
    for k in range(len(path) - 1): faces += [(k*n + i, (k+1)*n + i, (k+1)*n + (i+1) % n, k*n + (i+1) % n) for i in range(n)]
    return mesh(name, verts, faces, mat, 60)
def stand():
    wear(M['paint'], COL['paint'], printed(), 0.22, 8, (W - 12, H - 12, 0), (COL['under'], 0)); put('case', 'case'); put('front', 'front')
def place(key, q): put(key, key, q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
