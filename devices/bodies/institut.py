# What all instruments by Institut K share: a dark steel case with a pale enamel front. Run by their parts.py
M['case'] = material('case', COL['case'], 0.5); M['grey'] = material('grey', '#2b3233', 0.45, 0, 0.3)
def plate(w, h, r, z0, z1, cut): return edge(lambda i: rounded(w, h, r, i), z0, z1, cut, 4)
def pipe(name, r, length, mat, ribs=0):     # a roller lying along y, its middle at z = 0
    me = loft(name, edge(lambda i: fluted(r - i, r * 0.08, ribs, ribs * 8) if ribs else circle(r - i, 64), 0, length, 1, 3), mat, 30)
    me.transform(Matrix.Translation((0, length / 2 * U, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'X')); return me
part('case', loft('case', plate(W, H, L['corner'], -D, -5, 4), M['case']))
part('front', loft('front', plate(W - 8, H - 8, L['corner'] - 3, -6, 0, 2), M['paint']))
def stand():
    wear(M['case'], COL['case'], None, 0.3, 7, (W, H, -5))
    wear(M['paint'], COL['paint'], printed(), 0.05, 3.5, (W - 8, H - 8, 0))
    put('case', 'case'); put('front', 'front')
