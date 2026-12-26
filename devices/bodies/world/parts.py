# TRACK WORLD: a window in the lid, and behind it the canyon as a diorama: rows of basalt columns on both sides of black water, smaller the further back.
# What mirrors in the water is the same columns once more, upside down and darker. Two pictures of it: by moonlight, and with all of its light on. Runs inside ../make.py
exec(compile((HERE.parent / 'kleinkram.py').read_text(encoding='utf-8'), 'kleinkram.py', 'exec'))
import random
WI, KE = L['window'], L['keys'][0]; mx, my = WI['x'] + WI['w'] / 2 - W / 2, H / 2 - WI['y'] - WI['h'] / 2
hole = lambda i: [(x + mx, y + my) for x, y in rounded(WI['w'], WI['h'], WI['r'], i, 14)]
round_ = lambda i: rounded(W, H, L['corner'], i, 14)
part('tub', loft('tub', soft(W, H, L['corner'], -D, -13, 3), M['paint'], 60, cap=False)); part('seam', loft('seam', soft(W - 3, H - 3, L['corner'] - 1, -13.6, -11, .4, 2), M['pit'], 60, cap=False))
part('lid', loft('lid', soft(W, H, L['corner'], -11.6, 0, 4.5, 8) + [(hole(0), 0), (hole(0), -4)], M['paint'], 40, cap=False))
part('rim', loft('rim', [(hole(-q), z) for q, z in ((3.4, 0), (3.4, 1.2), (2.6, 2), (.8, 2), (0, 1.2), (0, -5))], M['metal'], 40, cap=False))
part('key', *lampkey(KE['w'], KE['h'], L['keylift']))

def shine(name, color, power):
    m = material(name, '#000000', .8); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = linear(color); b.inputs['Emission Strength'].default_value = power; return m
def fading(name, stops):                # a colour that changes with the height, shining by itself: stops = [(y on the front, colour)]
    m = shine(name, '#000000', 1); N, K = m.node_tree.nodes, m.node_tree.links; geo, xyz, far, ramp = (N.new('ShaderNode' + k) for k in ('NewGeometry', 'SeparateXYZ', 'MapRange', 'ValToRGB'))
    top, low = stops[0][0], stops[-1][0]; far.inputs['From Min'].default_value = (H / 2 - top) * U; far.inputs['From Max'].default_value = (H / 2 - low) * U
    K.new(geo.outputs['Position'], xyz.inputs[0]); K.new(xyz.outputs[1], far.inputs[0]); K.new(far.outputs[0], ramp.inputs[0]); e = ramp.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for q, (y, c) in zip(e, sorted(stops)): q.position = (y - top) / (low - top); q.color = linear(c)
    K.new(ramp.outputs[0], N['Principled BSDF'].inputs['Emission Color']); return m
P = lambda x, y, z: ((x - W / 2) * U, (H / 2 - y) * U, z * U)
def flat(name, x0, y0, x1, y1, z, mat): return mesh(name, [P(x0, y1, z), P(x1, y1, z), P(x1, y0, z), P(x0, y0, z)], [(0, 1, 2, 3)], mat)
def disc(x, y, r, z, mat, n=40): return mesh('disc', [P(x + r * a, y - r * b, z) for a, b in circle(1, n)], [tuple(range(n))], mat)
class Heap:                             # many small shapes in one mesh
    def __init__(self, name, mat): self.name, self.mat, self.v, self.f = name, mat, [], []
    def column(self, x, z, r, y0, y1, turn):      # six-sided, standing: from y0 (its foot) to y1 (its top)
        k = len(self.v); ring = [(r * math.cos(turn + math.tau * i / 6), -r * math.sin(turn + math.tau * i / 6)) for i in range(6)]
        self.v += [P(x + a, y, z + b) for y in (y0, y1) for a, b in ring]
        self.f += [(k + i, k + 6 + i, k + 6 + (i + 1) % 6, k + (i + 1) % 6) for i in range(6)] + [tuple(k + 6 + i for i in range(6))]
    def done(self): return mesh(self.name, self.v, self.f, self.mat, 10)
D_ = random.Random(11); SHORE = 105     # where the water ends, far away
rock, deep = Heap('rock', material('basalt', '#4a4d63', .5, 0, .2)), Heap('deep', material('sunk', '#171a2a', .4))
TINTS = ['#ff8a35', '#ff6a3c', '#ffb14a', '#38c9b0', '#8a7bff']
seams = [(Heap(f'seam{i}', shine(f'seam{i}', c, 1.25)), Heap(f'sunk{i}', shine(f'sunk{i}', c, .32)), Heap(f'glow{i}', shine(f'glow{i}', c, .1)), Heap(f'top{i}', shine(f'top{i}', c, .75))) for i, c in enumerate(TINTS)]
ROWS = 9
for k in range(ROWS):
    t = k / (ROWS - 1); size = 1 - .68 * t; z = -11 - 28 * t; shore = 129 - (129 - SHORE - 1.5) * t ** .72; mid = 104 + 22 * math.sin(t * 2.6) * t; gap = 34 * (1 - t) ** 1.25 + 5; r = 6.2 * size
    for side in (-1, 1):
        x, i = mid + side * (gap + r), 0
        while 0 < x < W:
            out_ = abs(x - mid) / 100; tall = (4 + 50 * out_ ** 1.05 * (.5 + .5 * abs(math.sin(x * .061 + k * 1.3))) + 15 * D_.random() ** 2) * (1 - .42 * t); zz = z + D_.uniform(-1.4, 1.4); turn = D_.uniform(-.25, .25); rr = r * D_.uniform(.9, 1.02)
            top = max(56, shore - tall); rock.column(x, zz, rr, shore, top, turn); deep.column(x, zz, rr, shore, min(150, shore + tall * .9), turn)
            lit_, sunk, skin, cap = seams[min(4, int(D_.choice([0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 4])))]; skin.column(x, zz, rr * 1.012, shore, top - .05, turn); cap.column(x, zz, rr * 1.03, top + .7 * size, top - .12, turn)
            for q in range(6):          # light in the edges that face you
                a = turn + math.tau * q / 6; ex, ez = x + rr * math.cos(a), zz - rr * math.sin(a)
                if ez > zz - rr * .2: lit_.column(ex, ez, .3 * size + .1, shore, top, 0); sunk.column(ex, ez, .4 * size + .1, shore, min(150, shore + tall * .9), 0)
            x += side * r * 1.78; i += 1
stars = Heap('stars', shine('star', '#dfe6ff', 1))
for i in range(70): x, y, s = D_.uniform(0, W), 58 + 42 * D_.random() ** 1.3, D_.choice([.22, .28, .45]); stars.column(x, -42, s, y + s, y - s, 0)
MX = 111                                # the moon, and its light on the water
part('canyon', rock.done(), deep.done(), stars.done(), flat('sky', -6, 46, W + 6, SHORE, -43, fading('night', [(50, '#0b1030'), (84, '#26336b'), (SHORE, '#6d6f9c')])),
    flat('lake', -6, SHORE, W + 6, 158, -42.6, fading('lake', [(SHORE, '#4d5384'), (112, '#141c3c'), (140, '#070b1a')])), disc(MX, 84, 5.4, -42, shine('moon', '#fff4d8', .95)), *[disc(MX, 84, 6 + i * 1.6, -42.1 - i * .05, shine(f'haze{i}', c, 1)) for i, c in enumerate(('#6470a6', '#505d95', '#414e85', '#364378', '#2d3a6e'))],
    *[flat(f'streak{i}', MX - w + d, y, MX + w + d, y + .9, -42.2 + i * .1, shine(f'streak{i}', '#cfd4f2', p)) for i, (y, w, d, p) in enumerate(((106, 5, 0, .8), (108.3, 6.5, .8, .65), (111, 5, -1, .55), (114, 6, .6, .42), (117.6, 4, -.4, .32), (121.5, 5, .7, .22), (126, 3, 0, .16)))])
part('lit', *[h.done() for group in seams for h in group if h.v])
def assemble():
    stand(); put('rim', 'rim'); put('canyon', 'canyon'); put('lit', 'lit'); put('key_walk', 'key', KE['x'] + KE['w'] / 2, KE['y'] + KE['h'] / 2)
