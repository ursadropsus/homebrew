# TSALAL MACHINE: a black box with one thin bright edge and one white key, and in its window a small crooked town at night, two streets of sixteen houses.
# The town is there twice: with its windows out and with them lit, so that their light falls on the snow and the walls next door. Runs inside ../make.py
exec(compile((HERE.parent / 'antistar.py').read_text(encoding='utf-8'), 'antistar.py', 'exec'))
import random
T, G = L['town'], L['grid']; D_ = random.Random(23)
P = lambda x, y, z: ((x - W / 2) * U, (H / 2 - y) * U, z * U)
def glowing(name, color, power):
    m = material(name, '#000000', .8); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = linear(color); b.inputs['Emission Strength'].default_value = power; return m
def fading(name, top, low, stops):      # a colour by height, shining by itself: stops = [(0 at the top .. 1, colour)]
    m = glowing(name, '#000000', 1); N, K = m.node_tree.nodes, m.node_tree.links; geo, xyz, far, ramp = (N.new('ShaderNode' + k) for k in ('NewGeometry', 'SeparateXYZ', 'MapRange', 'ValToRGB'))
    far.inputs['From Min'].default_value = (H / 2 - top) * U; far.inputs['From Max'].default_value = (H / 2 - low) * U; K.new(geo.outputs['Position'], xyz.inputs[0]); K.new(xyz.outputs[1], far.inputs[0]); K.new(far.outputs[0], ramp.inputs[0]); e = ramp.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for q, (at, c) in zip(e, stops): q.position = at; q.color = linear(c)
    K.new(ramp.outputs[0], N['Principled BSDF'].inputs['Emission Color']); return m
class Heap:                             # many small shapes in one mesh
    def __init__(self, name, mat): self.name, self.mat, self.v, self.f = name, mat, [], []
    def add(self, pts, faces): k = len(self.v); self.v += [P(*p) for p in pts]; self.f += [tuple(k + i for i in f) for f in faces]
    def solid(self, front, z0, z1):     # an outline (x, y; the way round doesn't matter), as deep as from z0 (back) to z1 (front)
        n = len(front); a = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(front, front[1:] + front[:1])); front = front if a < 0 else front[::-1]
        self.add([(x, y, z) for z in (z0, z1) for x, y in front], [tuple(range(n, 2 * n)), tuple(range(n))[::-1]] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
    def done(self): return mesh(self.name, self.v, self.f, self.mat, 12)
walls = [Heap(f'wall{i}', material(f'wall{i}', c, .85)) for i, c in enumerate(('#2b2e3a', '#20242f', '#35323a', '#1c1f28', '#292630'))]
roof, wood, snow, dark, panes = Heap('roof', material('slate', '#0e0f14', .7)), Heap('wood', material('wood', '#0f0e11', .8)), Heap('snow', material('snow', '#3d4359', .95)), Heap('dark', material('pane', '#0a0b10', .25, 0, .4)), Heap('panes', glowing('lamplight', '#ff9d42', 11))
def house(x, ground, z, tall, wide, kind, beat):
    """one house, a little out of true. x: its middle, ground: y of its foot"""
    w, eave, lean = wide / 2, ground - tall, D_.uniform(-.09, .09); at = lambda dx, y: (x + dx + (ground - y) * lean, y); wall = D_.choice(walls); z0, z1 = z - 17, z
    peak = tall * D_.uniform(.34, .5) if kind != 'flat' else 5; off = D_.uniform(-.22, .22) * wide
    if kind == 'gable': wall.solid([at(-w, ground), at(w, ground), at(w, eave), at(off, eave - peak), at(-w, eave)], z0, z1)
    else: wall.solid([at(-w, ground), at(w, ground), at(w, eave), at(-w, eave)], z0, z1)
    if kind == 'gable':
        for s in (-1, 1): a, b = at(s * (w + 2.2), eave + 2.4), at(off, eave - peak - .6); roof.solid([a, b, (b[0], b[1] - 2.4), (a[0], a[1] - 2.2)], z0 - 1, z1 + 2)
    elif kind == 'hip':                 # its roof falls towards you
        a, b, c, d = at(-w - 2, eave + 1), at(w + 2, eave + 1), at(w * .62 + off * .4, eave - peak), at(-w * .62 + off * .4, eave - peak); roof.add([(*a, z1 + 2), (*b, z1 + 2), (*c, z - 8), (*d, z - 8), (*a, z0), (*b, z0)], [(0, 1, 2, 3), (1, 5, 2), (4, 0, 3)])
    else: roof.solid([at(-w - 1.6, eave), at(w + 1.6, eave), at(w + 1.6, eave - 3), at(-w - 1.6, eave - 3)], z0, z1 + 1.5)
    if beat:                            # the first of every four has a little tower
        t = w * .34; c = at(off, eave - peak * .55)[0]; y = eave - peak * .55; up = 13; wall.solid([(c - t, y), (c + t, y), (c + t, y - up), (c - t, y - up)], z - 12, z - 5); roof.add([(c - t - 1.4, y - up, z - 3), (c + t + 1.4, y - up, z - 3), (c + t + 1.4, y - up, z - 14), (c - t - 1.4, y - up, z - 14), (c + 1.2, y - up - 15, z - 8.5)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)]); hole((c, y - up * .62), 2.6, 4.4, z - 5)
    else: c = at(w * D_.choice((-.5, .55)), eave - peak * .3); wood.solid([(c[0] - 2, c[1] + 6), (c[0] + 2, c[1] + 6), (c[0] + 2.3, c[1] - 9), (c[0] - 1.6, c[1] - 9)], z - 13, z - 9)
    rows = max(1, int((tall - 8) // 12)); cols = 2 if wide > 24 else 1
    for r in range(rows):
        for q in range(cols):
            if rows * cols > 2 and D_.random() < .16: continue      # nobody lives there
            hole(at((q - (cols - 1) / 2) * wide * .42 + D_.uniform(-.8, .8), eave + 7.5 + r * 12), 5.4, 6.6, z1)
    if kind == 'gable' and peak > 15: hole(at(off * .8, eave - peak * .34), 3.6, 4.6, z1)
    d = at(D_.uniform(-.25, .25) * wide, ground); wood.solid([(d[0] - 2.8, d[1]), (d[0] + 2.8, d[1]), (d[0] + 2.8, d[1] - 8), (d[0] - 2.8, d[1] - 8)], z1 - 1, z1 + .5)
def hole(at, w, h, z):                  # a window of four panes, in a frame
    x, y = at; wood.solid([(x - w / 2 - .8, y - h / 2 - .8), (x + w / 2 + .8, y - h / 2 - .8), (x + w / 2 + .8, y + h / 2 + 1), (x - w / 2 - .8, y + h / 2 + 1)], z - 1, z + .35)
    for sx in (-1, 1):
        for sy in (-1, 1): a, b = x + sx * w * .27, y + sy * h * .27; quad = [(a - w * .22, b - h * .22), (a + w * .22, b - h * .22), (a + w * .22, b + h * .22), (a - w * .22, b + h * .22)]; dark.solid(quad, z, z + .6); panes.solid(quad, z, z + .6)
for row, ground in enumerate(G['ground']):
    base = -15 if row else -40          # the upper street lies further back
    for i in range(16):
        beat = i % 4 == 0; kind = 'gable' if beat else D_.choice(('gable', 'gable', 'hip', 'hip', 'flat')); house(G['x'] + (i + .5) * G['pitch'] - .26 * -base, ground + D_.uniform(-1.5, 1.5) + .17 * -base, base + D_.uniform(-2, 2), (D_.uniform(30, 47) if row else D_.uniform(25, 42)) + 6 * beat, D_.uniform(23, 30), kind, beat)
    # the ground: snow that slopes towards you, with a dip here and there, down to the next street's roofs
    n = 90; ys = [ground - 1 + .17 * -base + 1.2 * math.sin(k * .5 + row) for k in range(n + 1)]; xs = [T['x'] - 10 + (T['w'] + 30) * k / n for k in range(n + 1)]
    pts = [(x, y, base - 26) for x, y in zip(xs, ys)] + [(x, y + 5 + 1.6 * math.sin(x * .09 + row * 2), base + 6) for x, y in zip(xs, ys)] + [(x, y + 110, base + 6.5) for x, y in zip(xs, ys)]; m = n + 1; snow.add(pts, [(q * m + k, (q + 1) * m + k, (q + 1) * m + k + 1, q * m + k + 1) for q in (0, 1) for k in range(n)])
    for i in range(1, 4):               # a bare tree between two beats
        x = G['x'] + i * 4 * G['pitch'] + 2 - .26 * -base; y = ground + 5 + .17 * -base; wood.solid([(x - 1, y), (x + 1, y), (x + .4, y - 30), (x - .1, y - 30)], base + 3, base + 4.2)
        for k in range(7): s = 1 if k % 2 else -1; h = 11 + k * 2.7; l = 9 - k * .8; wood.solid([(x, y - h), (x + .2, y - h - 1), (x + s * l, y - h - l * .9 - D_.uniform(0, 3)), (x + s * l - .3, y - h - l * .9)], base + 3, base + 3.8)
hill = Heap('hill', material('hill', '#191c28', 1)); m = 60; ridge = [(T['x'] - 12 + (T['w'] + 30) * k / m, 104 - 15 * math.sin(k * .11 + .6) - 5 * math.sin(k * .37)) for k in range(m + 1)]; hill.solid(ridge + [(T['x'] + T['w'] + 20, 220), (T['x'] - 12, 220)], -60, -59.4)
x0, y0, x1, y1 = T['x'] - 30, T['y'] - 30, T['x'] + T['w'] + 40, T['y'] + T['h'] + 30; sky = mesh('sky', [P(x0, y1, -61), P(x1, y1, -61), P(x1, y0, -61), P(x0, y0, -61)], [(0, 1, 2, 3)], fading('night', T['y'] - 10, 122, [(0, '#07080e'), (.55, '#10131f'), (1, '#2b3046')]))
part('town', sky, hill.done(), snow.done(), roof.done(), wood.done(), *[h.done() for h in walls if h.v]); part('out', dark.done()); part('lit', panes.done())
def assemble():
    stand(); put('pit', 'pit', T['x'] + T['w'] / 2, T['y'] + T['h'] / 2); put('town', 'town'); put('out', 'out'); put('lit', 'lit')
    for q in L['buttons']: put('b_' + q['id'], 'b_' + q['id'], q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
