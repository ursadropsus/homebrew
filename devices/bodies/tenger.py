# What all instruments by Tenger share: a chest of orange lacquered wood with a painted band of fretwork, white felt with blue stitches, horsehair, brass.
# Run by their parts.py
M['felt'] = material('felt', '#ddd6c6', 1); M['stitch'] = material('stitch', '#1f6f9c', .8); M['brass'] = material('brass', '#c9a04e', .28, 1); M['pale'] = material('pale', '#c99a5e', .45, 0, .4)
M['dark'] = material('dark', '#160c09', .5); M['blue'] = material('blue', '#1b6a94', .35, 0, .5); M['hair'] = material('hair', '#efe6d2', .5); M['steel'] = material('steel', '#8d9298', .25, 1); M['green'] = material('green', '#2f7a55', .35, 0, .5)
def plate(w, h, r, z0, z1, cut): return edge(lambda i: rounded(w, h, r, i), z0, z1, cut, 4)
def prism(name, pts, z0, z1, mat, cut=1): return loft(name, [(pts, z0), (pts, z1 - cut), ([(x * .97, y * .97) for x, y in pts], z1)], mat, 25)      # pts run against the clock
def disc(name, x, y, r, z0, z1, mat, cut=1): return loft(name, [([(px + x, py + y) for px, py in q], z) for q, z in edge(lambda i: circle(r - i, 48), z0, z1, cut, 3)], mat, 40)
def turn(me, a, x=0, y=0): me.transform(Matrix.Translation((x * U, y * U, 0)) @ Matrix.Rotation(a, 4, 'Z')); return me
def felt(w, h):          # a mat with a stitched edge
    out = [loft('felt', plate(w, h, 12, 0, 3, 2), M['felt'])]; nx, ny = round((w - 24) / 12), round((h - 24) / 12)
    for s in (-1, 1):
        out += [box(f'sx{s}{i}', -w/2 + 14 + i * 12, -w/2 + 20 + i * 12, s * (h/2 - 7) - .8, s * (h/2 - 7) + .8, 2, 3.7, M['stitch']) for i in range(nx)]
        out += [box(f'sy{s}{i}', s * (w/2 - 7) - .8, s * (w/2 - 7) + .8, -h/2 + 14 + i * 12, -h/2 + 20 + i * 12, 2, 3.7, M['stitch']) for i in range(ny)]
    return out
part('chest', loft('chest', plate(W, H, L['corner'], -D, 0, 5), M['paint'], 50))
part('corner', loft('cornerplate', plate(26, 26, 4, 0, 1.6, .8), M['brass']), disc('stud', 0, 0, 4, 1, 4.5, M['brass'], 2.5))
def stand():
    wear(M['paint'], COL['paint'], printed(), .06, 4, (W, H, 0), ('#6d3a1c', 0)); put('chest', 'chest')
    for i, (x, y) in enumerate(((17, 17), (W - 17, 17), (17, H - 17), (W - 17, H - 17))): put(f'c{i}', 'corner', x, y)
