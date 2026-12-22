# What all modules by Levee & Daughters share: porch boards in flaking paint, black tin, nickel. Run by their parts.py
M['pit'] = material('pit', '#0d0b0a', .85); M['nickel'] = material('nickel', '#cfcabd', .24, 1); M['oldsteel'] = material('oldsteel', '#8f8c84', .42, 1); M['bone'] = material('bone', '#eadfc4', .4, 0, .3)
for c in ('amber', 'blue'): M[c] = material(c, COL[c], .4, 0, .3)
def mixed(mat, colors, scale=(1, 1, 1), size=6, detail=6, rough=None, spots=(.35, .65)):      # cloudy or, stretched, grained
    nt = mat.node_tree; b = nt.nodes['Principled BSDF']; co = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale; no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = size; no.inputs['Detail'].default_value = detail; r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[1].position = spots; e[0].color, e[1].color = linear(colors[0]), linear(colors[1])
    nt.links.new(co.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], no.inputs['Vector']); nt.links.new(no.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
M['tin'] = material('tin', '#26231f', .5, .5); mixed(M['tin'], ('#1f1d1b', '#4a2c1b'), (1, 1, 1), 5, 9, spots=(.5, .74))
def moved(me, x, y, turn=0):
    if turn: me.transform(Matrix.Rotation(turn, 4, 'Z'))
    me.transform(Matrix.Translation((x * U, y * U, 0))); return me
def turned(name, rings, mat, n=96): return loft(name, [(circle(r, n), z) for r, z in rings], mat, 50, cap=False)
def disc(name, r, z, mat, n=64): return loft(name, [(circle(r, n), z - .3), (circle(r, n), z)], mat, 30)
def dome(name, r, z, h, mat, n=48): return loft(name, [(circle(r * math.cos(math.radians(9 * i)), n), z + h * math.sin(math.radians(9 * i))) for i in range(10)], mat, 80)
def block(name, w, h, z0, z1, mat, r=3, b=1.2): return loft(name, edge(lambda i: rounded(w, h, r, i, 5), z0, z1, b, 3), mat, 50)
def curve(pts, n=10):
    out = []
    for i in range(len(pts)):
        a, b, c, d = (pts[(i + k) % len(pts)] for k in (-1, 0, 1, 2))
        for k in range(n): t = k / n; out.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
    return out
def inward(pts, by):
    out = []
    for i in range(len(pts)):
        (ax, ay), (bx, by2) = pts[i - 1], pts[(i + 1) % len(pts)]; dx, dy = bx - ax, by2 - ay; q = math.hypot(dx, dy) or 1; out.append((pts[i][0] - dy / q * by, pts[i][1] + dx / q * by))
    return out
def plank(name, pts, z0, z1, b, mat, steps=5): return loft(name, edge(lambda i: inward(pts, i), z0, z1, b, steps), mat, 45)
BOARDS = 6; bh = H / BOARDS
part('case', loft('under', edge(lambda i: rounded(W - 2, H - 2, L['corner'], i, 6), -D, -2, 1, 2), M['pit'], 40), *[moved(block(f'board{i}', W, bh - 1.6, -9, 0, M['paint'], 2.5, 1.6), 0, H / 2 - bh * (i + .5)) for i in range(BOARDS)])
part('nail', dome('nail', 2.6, -.4, 1.3, M['oldsteel'], 24)); part('side', *[moved(block(f'end{i}', W - 3, bh - 1.4, -D, -8, M['paint'], 2, 1), 0, H / 2 - bh * (i + .5)) for i in range(BOARDS)])
def stand():
    wear(M['paint'], COL['paint'], printed(), 0.09, 7, (W, H, 0), (COL['under'], 0)); put('case', 'case'); put('side', 'side')
    for i in range(BOARDS):
        for x in (9, W - 9):
            for d in (-.3, .3): put(f'nail{i}{x}{d}', 'nail', x, bh * (i + .5 + d))
