# What all modules by Fosforo share: a black box, floors in fluorescent colours, chrome. Run by their parts.py
M['pit'] = material('pit', '#0c0b10', .8); M['chrome'] = material('chrome', '#d5d8de', .16, 1); M['steel'] = material('steel', '#a9adb6', .34, 1); M['rubber'] = material('rubber', '#1a181f', .7)
for c in ('pink', 'lime', 'orange', 'blue', 'yellow', 'cream'): M[c] = material(c, COL[c], .38, 0, .4)
part('case', loft('case', edge(lambda i: rounded(W, H, L['corner'], i, 8), -D, 0, 4, 5), M['paint'], 40))
def turned(name, rings, mat, n=96): return loft(name, [(circle(r, n), z) for r, z in rings], mat, 50, cap=False)
def disc(name, r, z, mat, n=96): return loft(name, [(circle(r, n), z - .3), (circle(r, n), z)], mat, 30)
def dome(name, r, z, h, mat, n=64): return loft(name, [(circle(r * math.cos(math.radians(9 * i)), n), z + h * math.sin(math.radians(9 * i))) for i in range(10)], mat, 80)
def block(name, w, h, z0, z1, mat, r=3, b=1.2): return loft(name, edge(lambda i: rounded(w, h, r, i, 5), z0, z1, b, 3), mat, 50)
def moved(me, x, y, turn=0):
    if turn: me.transform(Matrix.Rotation(turn, 4, 'Z'))
    me.transform(Matrix.Translation((x * U, y * U, 0))); return me
def curve(pts, n=10):                   # a soft closed line through points
    out = []
    for i in range(len(pts)):
        a, b, c, d = (pts[(i + k) % len(pts)] for k in (-1, 0, 1, 2))
        for k in range(n):
            t = k / n; out.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
    return out
def inward(pts, by):                    # the same outline, this much further in (points run counterclockwise)
    out = []
    for i in range(len(pts)):
        (ax, ay), (bx, by2) = pts[i - 1], pts[(i + 1) % len(pts)]; dx, dy = bx - ax, by2 - ay; q = math.hypot(dx, dy) or 1; out.append((pts[i][0] - dy / q * by, pts[i][1] + dx / q * by))
    return out
def plank(name, pts, z0, z1, b, mat, steps=5): return loft(name, edge(lambda i: inward(pts, i), z0, z1, b, steps), mat, 45)
def floor(w, h, color): return frame('rim', w, h, 8, 4, 8, 1.6, M['chrome']), loft('floor', [(rounded(w - 4, h - 4, 7), 0), (rounded(w - 4, h - 4, 7), .7)], M[color], 20)
def stand():
    wear(M['paint'], COL['paint'], printed(), 0.05, 4, (W, H, 0), (COL['under'], 0)); put('case', 'case')
