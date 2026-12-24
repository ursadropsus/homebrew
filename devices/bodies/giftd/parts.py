# SNOW GLOBE: a glass globe in a brass ring on a walnut stand by Casa Lumen; in it a hill of snow, a cabin with its lights on and a tree. Runs inside ../make.py
exec(compile((HERE.parent / 'lumen.py').read_text(encoding='utf-8'), 'lumen.py', 'exec'))
exec(compile((HERE.parent / 'vessels.py').read_text(encoding='utf-8'), 'vessels.py', 'exec'))
import random
G = L['globe']; R, RING = G['r'], G['ring']; MID = G['h'] - 4 + math.sqrt(R * R - RING * RING); GROUND = MID + G['ground']; rnd = random.Random(4)
def glowing(name, color, power):
    m = material(name, '#201008', .5); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = linear(color); b.inputs['Emission Strength'].default_value = power; return m
M['glass'] = glassy('glass', '#f2f8fb')
if ONLY & {'thumb', 'icon'}:            # small pictures of all of it: no lamps mirrored in front of the cabin
    for q in M['glass'].node_tree.nodes:
        if 'IOR' in q.inputs: q.inputs['IOR'].default_value = 1.10
M['powder'] = material('powder', '#eef3fb', .85); lumpy(M['powder'], 26, .18)
M['log'] = material('log', '#7a4527', .7); M['fir'] = material('fir', '#1f5a38', .8); M['stone'] = material('stone', '#6d6a70', .8); M['pane'] = glowing('pane', '#ffb04a', 3.2); M['bulb'] = glowing('bulb', '#ffcf6a', 4.5); M['bulb2'] = glowing('bulb2', '#ff5a3a', 3.5); M['starry'] = glowing('starry', '#ffe08a', 5)
def solid(name, pts, faces, mat, smooth=20): return mesh(name, [(x * U, y * U, z * U) for x, y, z in pts], faces, mat, smooth)      # x right, y up, z towards you
def block(name, x0, x1, y0, y1, z0, z1, mat): return box(name, x0, x1, y0, y1, z0, z1, mat)

# the globe, thick at its foot, in a turned brass ring
import_ring = [(RING + 13, 0), (RING + 14, 2), (RING + 14, 5), (RING + 10, 7), (RING + 9, 11), (RING + 11, 13), (RING + 10, 16), (RING + 5, 18), (RING + 1, 17), (RING - 2, 13), (RING - 4, 4)]
a0 = -math.degrees(math.acos(RING / R)); outer = [(R * math.cos(math.radians(a)), MID + R * math.sin(math.radians(a))) for a in np.linspace(a0, 90, 64)]
inner = [(max(.01, (R - 3) * math.cos(math.radians(a))), MID + (R - 3) * math.sin(math.radians(a))) for a in np.linspace(90, a0, 64)]
part('globe', revolve('globe', outer + inner + outer[:1], M['glass'], 192, 80), revolve('ring', import_ring, M['brass'], 192, 40))

# the ground: a hill of snow up to the glass
gr = math.sqrt((R - 3) ** 2 - G['ground'] ** 2)
def hill(r, a): return GROUND + 13 * math.cos(min(1, r / gr) * math.pi / 2) + 3.2 * math.sin(a * 2 + r * .05) * (r / gr) * (1 - r / gr) * 2
v, f, n, rows = [], [], 120, 26
for k in range(rows + 1):
    for i in range(n): a = math.tau * i / n; r = gr * (1 - k / rows) + .01; v.append((r * math.cos(a), hill(r, a), r * math.sin(a)))
for k in range(rows):
    for i in range(n): j = (i + 1) % n; f.append((k * n + i, (k + 1) * n + i, (k + 1) * n + j, k * n + j))
under = [(math.sqrt(max(1, (R - 3) ** 2 - (h - MID) ** 2)), h) for h in np.linspace(G['h'] + 1, GROUND, 12)]
part('snow', solid('hill', v, f, M['powder'], 80), revolve('bank', under, M['powder'], 120, 80))

# the cabin: logs, a roof thick with snow, two lit windows, a door, a chimney
C = []; w, d, h = 27, 20, 25
for i in range(5):
    y = 2.6 + i * 5
    for z in (-d, d): C.append(loft('log', [(circle(2.7, 14), 0), (circle(2.7, 14), 2 * w + 6)], M['log'], 60)); C[-1].transform(Matrix.Translation(((-w - 3) * U, y * U, z * U)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
    for x in (-w, w): C.append(loft('log', [(circle(2.7, 14), 0), (circle(2.7, 14), 2 * d + 6)], M['log'], 60)); C[-1].transform(Matrix.Translation((x * U, (y + 1) * U, (-d - 3) * U)))
C.append(solid('gables', [(-w, h, d), (w, h, d), (0, h + 19, d), (-w, h, -d), (w, h, -d), (0, h + 19, -d)], [(0, 1, 2), (4, 3, 5)], M['log']))
for s in (-1, 1):
    steps = 10; pts = []; fc = []
    for i in range(steps + 1):
        t = i / steps; x = s * (w + 8) * t; y = h + 21 - (24.5) * t; th = 6.5 + 2.2 * math.sin(math.pi * t) + (1.4 if .1 < t < .9 else 0)
        for z in (-d - 7, -d - 5, d + 5, d + 7): e = 0 if abs(z) > d + 6 else 1; pts += [(x, y, z), (x, y + th * (e * .55 + .45), z)]
    for i in range(steps):
        for j in range(3): a = i * 8 + j * 2; fc += [(a + 1, a + 9, a + 11, a + 3), (a, a + 2, a + 10, a + 8)]
        a = i * 8 + 6; fc += [(a, a + 1, a + 9, a + 8), (i * 8, i * 8 + 8, i * 8 + 9, i * 8 + 1)]
    a = steps * 8; fc += [(a + j * 2, a + j * 2 + 2, a + j * 2 + 3, a + j * 2 + 1) for j in range(3)]
    C.append(solid('roof', pts, fc, M['powder'], 50))
for x in (-15, 13): C += [block('pane', x - 5, x + 5, 9, 19, d + 2.4, d + 3.2, M['pane']), block('bar', x - .6, x + .6, 9, 19, d + 3, d + 3.8, M['log']), block('bar', x - 5, x + 5, 13.4, 14.6, d + 3, d + 3.8, M['log']), block('sill', x - 7, x + 7, 7, 9.4, d + 1, d + 5.5, M['powder'])]
C += [block('door', -5.5, 4.5, 0, 17, d + 2.2, d + 3, M['black']), block('pane', w + 2.4, w + 3.2, 9, 19, -6, 6, M['pane']), block('chimney', 10, 18, h + 4, h + 31, -8, 0, M['stone']), block('cap', 8.8, 19.2, h + 31, h + 35, -9.2, 1.2, M['powder'])]
part('cabin', *C)
# the tree: five skirts of needles with snow on them, small lamps, a star
T = []
for k in range(5):
    r = 25 - k * 4.4; y = 9 + k * 14.5; zig = lambda row, a, q=r: 1 + (.10 if row < 2 else .03) * math.sin(a * 13 + k * 2)
    T.append(revolve('fir', [(r * .5, y + 1), (r, y - 2), (r * .97, y), (r * .52, y + 12), (r * .20, y + 20)], M['fir'], 104, 40, zig)); T.append(revolve('on it', [(r * .93, y + 1.4), (r * .93, y + 3.2), (r * .55, y + 13), (r * .12, y + 21.5)], M['powder'], 104, 60, lambda row, a, q=k: 1 + (.13 if row < 2 else .05) * math.sin(a * 13 + q * 2) - (.12 if row < 2 else 0) * (math.sin(a * 5 + q) > .2)))
    for i in range(9 - k):
        a = i * 2.399 + k; q = r * 1.0; b = revolve('bulb', [(0, -1.7), (1.5, -.8), (1.7, 0), (1.5, .8), (0, 1.7)], M['bulb' if (i + k) % 3 else 'bulb2'], 14, 80); b.transform(Matrix.Translation((q * math.cos(a) * U, (y + .5) * U, q * math.sin(a) * U))); T.append(b)
T.append(revolve('trunk', [(4, -2), (3.4, 10)], M['log'], 24)); st = [((7 if i % 2 == 0 else 3) * math.sin(math.tau * i / 10), 90 + (7 if i % 2 == 0 else 3) * math.cos(math.tau * i / 10), 0) for i in range(10)]
T.append(solid('star', [(0, 90, 2.2), (0, 90, -2.2)] + st, [(0, 2 + (i + 1) % 10, 2 + i) for i in range(10)] + [(1, 2 + i, 2 + (i + 1) % 10) for i in range(10)], M['starry']))
part('tree', *T)
P = [revolve('post', [(1.3, -2), (1.1, 26)], M['black'], 16), revolve('lantern', [(0, 26), (3, 26), (3.4, 27), (2.6, 34), (0, 36)], M['bulb'], 16, 30), revolve('hat', [(4.6, 34), (2, 37.5), (0, 38)], M['powder'], 20)]
for i, (x, z, s, m) in enumerate(((-30, 26, 5.2, 'red_'), (-20, 32, 4, 'blue_'), (-37, 34, 3.6, 'green_'))): M[m] = material(m, ('#b02a28', '#2f5fa8', '#2f7a45')[i], .4, 0, .4); P += [block('present', 34 + x - s, 34 + x + s, -2, s * 1.6, z - s, z + s, M[m]), block('ribbon', 34 + x - .8, 34 + x + .8, -2, s * 1.6 + .5, z - s - .4, z + s + .4, M['brass'])]
part('post', *P)

def assemble():
    stand_up(); X, Y, Z = G['x'], B['y'], G['z']
    put('globe', 'globe', X, Y, Z); put('snow', 'snow', X, Y, Z)
    put('cabin', 'cabin', X - 34, Y - GROUND - 8, Z - 22); put('tree', 'tree', X + 45, Y - GROUND - 7, Z - 4); put('post', 'post', X - 4, Y - GROUND - 9, Z + 34)
    for o in objs['cabin']: o.rotation_euler.y = .32
    for a, at in ((16, (X - 30, Y - GROUND - 14, Z + 24)), (9, (X + 24, Y - GROUND - 20, Z + 30))):      # the light that falls out of the windows, and round the tree
        l = bpy.data.lights.new('warm', 'POINT'); l.energy = a; l.color = (1, .58, .22); l.shadow_soft_size = 0; o = bpy.data.objects.new('warm', l); o.location = ((at[0] - W / 2) * U, (H / 2 - at[1]) * U, at[2] * U); scene.collection.objects.link(o); objs['post'].append(o)
