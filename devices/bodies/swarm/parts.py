# SWARM: a black box with a pane of glass for a window. The cracks are the page's; the ones here (an extra) are of a pane that has been hit once: rays, and rings between them.
# Runs inside ../make.py
exec(compile((HERE.parent / 'antistar.py').read_text(encoding='utf-8'), 'antistar.py', 'exec'))
import random
T, R = L['town'], random.Random(6)
def shine(name, power):
    m = material(name, '#000000', .6); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = linear('#c9dcf5'); b.inputs['Emission Strength'].default_value = power; return m
v, f, x0, y0, x1, y1 = [], [], T['x'] + 1, T['y'] + 1, T['x'] + T['w'] - 1, T['y'] + T['h'] - 1
def strip(a, b, wa, wb):                 # from a to b, wa wide there and wb at its end; what leaves the window is cut off
    if not (x0 < a[0] < x1 and y0 < a[1] < y1 and x0 < b[0] < x1 and y0 < b[1] < y1): return False
    d = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; n = (-(b[1] - a[1]) / d, (b[0] - a[0]) / d); k = len(v)
    for p, w in ((a, wa), (b, wb)): v.extend(((p[0] + s * n[0] * w - W / 2) * U, (H / 2 - p[1] - s * n[1] * w) * U, -8 * U) for s in (-1, 1))
    f.append((k, k + 1, k + 3, k + 2)); return True
rays = []
for i in range(17):
    a = math.tau * (i + R.uniform(-.3, .3)) / 17; p, line, far = tuple(L['hit']), [], R.uniform(60, 330)
    line.append(p); gone = 0
    while gone < far:
        s = R.uniform(9, 26); a += R.gauss(0, .13); q = (p[0] + math.cos(a) * s, p[1] + math.sin(a) * s); w = 1.15 * (1 - gone / far) + .25
        if not strip(p, q, w, w * .85): break
        gone += s; p = q; line.append(q)
        if R.random() < .16: b = a + R.choice((-1, 1)) * R.uniform(.4, .9); t = R.uniform(18, 60); strip(q, (q[0] + math.cos(b) * t, q[1] + math.sin(b) * t), .5, .15)
    rays.append(line)
for ring in (1, 2, 3, 5):
    for a, b in zip(rays, rays[1:] + rays[:1]):
        if len(a) > ring and len(b) > ring and R.random() < .72: strip(a[ring], b[ring], .5, .45)
part('cracks', mesh('cracks', v, f, shine('crackle', 1.5), 0)); part('back', box('dark', x0 - 1 - W / 2, x1 + 1 - W / 2, H / 2 - y1 - 1, H / 2 - y0 + 1, -61.5, -61, M['pitch']))
def assemble():
    stand(); put('pit', 'pit', T['x'] + T['w'] / 2, T['y'] + T['h'] / 2); put('back', 'back'); put('cracks', 'cracks')
    for q in L['buttons']: put('b_' + q['id'], 'b_' + q['id'], q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
