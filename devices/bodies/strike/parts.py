# STRIKE: a stage lined with felt, the six things that hang in it, and what they are hit with. Runs inside ../make.py
exec(compile((HERE.parent / 'lumen.py').read_text(encoding='utf-8'), 'lumen.py', 'exec'))
g = L['stage']; MID = (g['x'] + g['w'] / 2, g['y'] + g['h'] / 2)
def rough(m, scale, strength, stretch=(1, 1, 1)):       # dents, grain, weave
    nt = m.node_tree; N, K = nt.nodes, nt.links; co = N.new('ShaderNodeTexCoord'); sc = N.new('ShaderNodeMapping'); sc.inputs['Scale'].default_value = stretch
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 3
    b = N.new('ShaderNodeBump'); b.inputs['Strength'].default_value = strength; b.inputs['Distance'].default_value = .01
    K.new(co.outputs['Object'], sc.inputs[0]); K.new(sc.outputs[0], n.inputs['Vector']); K.new(n.outputs[0], b.inputs['Height']); K.new(b.outputs[0], N['Principled BSDF'].inputs['Normal'])
for name, *look in (('felt', '#2b0d16', .95), ('bronze', '#c08a3e', .3, 1), ('gold', '#e0ac4c', .22, 1), ('steel', '#cfd6dc', .18, 1), ('rose', '#6a2c1c', .34, 0, .6), ('hide', '#e9d8b4', .6), ('cord', '#d8c7a0', .8), ('wool', '#b5302f', .95), ('birch', '#d9b27a', .45, 0, .3), ('shell', '#1f8f79', .2, 0, 1), ('hair', '#f3ead6', .7)): M[name] = material(name, *look)
rough(M['felt'], 70, .5); rough(M['bronze'], 9, .55); rough(M['hide'], 14, .15); rough(M['wool'], 40, .9, (1, 4, 1)); rough(M['gold'], 5, .06)
grain(M['rose'], '#3d140c', '#9a4a2a'); grain(M['birch'], '#b98d55', '#ecca95')

part('stage', rim(lambda i: rounded(g['w'] + 14, g['h'] + 14, 12, i, 12)), loft('felt', [(rounded(g['w'] + 1, g['h'] + 1, 6), 0), (rounded(g['w'] + 1, g['h'] + 1, 6), .4)], M['felt'], 20))

# ---------- shapes that lie in the plane of the picture ----------
def spin(name, path, mat, n=96, smooth=60):             # turned around the upright axis: path = [(radius, y)]; z = 24 is its middle
    verts = [(r * math.cos(math.tau * i / n) * U, y * U, (24 + r * math.sin(math.tau * i / n) * .55) * U) for r, y in path for i in range(n)]
    return mesh(name, verts, [(k * n + i, (k + 1) * n + i, (k + 1) * n + (i + 1) % n, k * n + (i + 1) % n) for k in range(len(path) - 1) for i in range(n)], mat, smooth)
def line(name, pts, r, mat, n=14, flat=1):              # a round rod along points (x, y, z); r may change along it
    verts, faces = [], []; rs = r if isinstance(r, list) else [r] * len(pts)
    for k, p in enumerate(pts):
        d = (Vector(pts[min(len(pts) - 1, k + 1)]) - Vector(pts[max(0, k - 1)])).normalized(); s = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized(); t = s.cross(d)
        verts += [tuple((Vector(p) + s * rs[k] * math.cos(math.tau * i / n) + t * rs[k] * flat * math.sin(math.tau * i / n)) * U) for i in range(n)]
    for k in range(len(pts) - 1): faces += [(k*n + i, k*n + (i+1) % n, (k+1)*n + (i+1) % n, (k+1)*n + i) for i in range(n)]
    faces += [tuple(range(n))[::-1], tuple((len(pts) - 1) * n + i for i in range(n))]
    return mesh(name, verts, faces, mat, 50)
def ball(name, x, y, z, r, mat, n=40, tall=1):
    rings = [([(x + r * math.cos(b) * px, y + r * math.cos(b) * tall * py) for px, py in circle(1, n)], z + r * math.sin(b)) for b in [math.radians(-84 + 14 * i) for i in range(13)]]
    return loft(name, rings, mat, 80)
along = lambda a, b, n: [tuple(p + (q - p) * i / n for p, q in zip(a, b)) for i in range(n + 1)]

# ---------- the things ----------
wound = [(x, 0, 18) for x in np.arange(-202, 202.1, 1.1)]
part('string', line('string', wound, [2.1 if i % 2 else 2.9 for i in range(len(wound))], M['gold'], 12))
part('hold_string', *[m for s in (-1, 1) for m in (box('bridge', *sorted((s * 204, s * 214)), -44, 44, 0, 17, M['wood']), line('nut', [(s * 204, -40, 18), (s * 204, 40, 18)], 2.6, M['brass']), ball('peg', s * 209, 0, 19, 5.5, M['brass']))])
part('bar', loft('bar', edge(lambda i: rounded(380, 46, 7, i, 8), 14, 30, 4, 5), M['rose'], 50))
part('hold_bar', *[m for s in (-1, 1) for m in (line('cord', [(s * 105, -90, 8), (s * 105, -26, 26), (s * 105, -20, 33), (s * 105, 20, 33), (s * 105, 26, 26), (s * 105, 90, 8)], 1.5, M['cord'], 10),)])
gong = [(circle(80, 128), 12), (circle(80.6, 128), 14), (circle(79.6, 128), 16)] + [(circle(r, 128), 16 + 6 * (1 - (r / 78) ** 2) + .35 * math.sin(r * 1.5)) for r in np.arange(78, 1, -1.05)]
part('plate', loft('gong', gong, M['bronze'], 50))
part('hold_plate', *[m for s in (-1, 1) for m in (line('cord', [(s * 52, 96, 10), (s * 42, 70, 19)], 1.6, M['cord'], 10), ball('knot', s * 42, 68, 20, 3.4, M['cord']))])
bell = [(66, -72), (72, -73), (76, -71), (76.5, -68), (70, -60), (63, -50), (58, -38), (58.8, -36.5), (58.8, -34), (57, -32.5), (53, -16), (50, 4), (47.5, 22), (48.4, 23.4), (48.4, 26), (47, 27.4), (45.6, 36), (42, 46), (34, 53), (22, 57), (10, 59), (.2, 59.5)]
part('bell', spin('bell', bell, M['gold'], 128))
part('hold_bell', line('loop', [(10 * math.cos(a), 69 + 10 * math.sin(a), 24) for a in [math.tau * i / 40 for i in range(41)]], 2.8, M['gold'], 12), line('hook', [(0, 98, 22), (0, 80, 25)], 2.2, M['steel']))
part('skin', loft('skin', [(circle(79, 128), 20)] + [(circle(r, 128), 21 + .6 * (1 - r / 80)) for r in range(77, 0, -6)], M['hide'], 60))
part('hold_skin', loft('hoop', [(circle(q, 128), z) for q, z in ((85, 0), (85, 22), (84, 24.5), (82, 25.5), (80, 25), (78.5, 23), (78.5, 20))], M['rose'], 60, cap=False), *[ball('lug', 82 * math.cos(a), 82 * math.sin(a), 25, 3.2, M['brass'], 20) for a in [math.tau * (i + .5) / 10 for i in range(10)]])
part('tube', line('pipe', [(x, 0, 20) for x in (-200, -199, 199, 200)], [10.4, 11.6, 11.6, 10.4], M['steel'], 48), *[line('cap', [(s * 186, 0, 20), (s * 192, 0, 20)], 12.2, M['brass'], 48) for s in (-1, 1)])
part('hold_tube', *[m for s in (-1, 1) for m in (line('cord', [(s * 112, 96, 12), (s * 112, 12, 26)], 1.5, M['cord'], 10), line('loop', [(s * 112, 12.5 * math.cos(a), 20 + 12.5 * math.sin(a)) for a in [math.pi * i / 16 for i in range(17)]], 1.5, M['cord'], 10))])

# ---------- what hits them: the tip is at the middle of the stage, 34 px in front of it ----------
way = lambda q, side=0: (q * .62 + side, q * .78, 34 + q * .2)
part('tool0', line('stick', along(way(6), way(150), 8), 2.5, M['birch']), ball('wool', 0, 0, 34, 12, M['wool'], 48, .92))
part('tool1', line('stick', [way(q) for q in (0, 1.5, 4, 8, 12, 16, 40, 80, 150)], [1.2, 3, 3.9, 3.7, 2.6, 2.4, 3.6, 4.6, 5], M['birch'], 20))
def pick(i): return [(q * math.cos(a) * 1.0 + 11, q * math.sin(a) + 14) for a in [math.tau * n / 90 for n in range(90)] for q in [12 - i + 8 * math.exp(-((math.atan2(math.sin(a - math.radians(232)), math.cos(a - math.radians(232)))) / .42) ** 2)]]
part('tool2', loft('pick', edge(pick, 32, 35.5, 1.4, 4), M['shell'], 60))
part('tool3', box('hair', -1.6, 1.6, -90, 90, 33, 34, M['hair']), line('bow', [(9 + 5 * math.cos(math.pi * y / 190), y, 38) for y in range(-94, 95, 6)], 2.4, M['rose']), box('tip', -2.5, 14, 89, 94, 32, 40, M['rose']), box('frog', -3, 15, -94, -78, 32, 41, M['black']), ball('eye', 6, -86, 41, 2.4, M['brass'], 20))
part('tool4', line('rod', [way(q) for q in np.arange(0, 110, 1)], [3.1 if i % 3 else 2.2 for i in range(110)], M['steel'], 16), line('grip', along(way(105), way(150), 4), 6, M['wood']))

def assemble():
    stand(); put('stage', 'stage', *MID)
    for name in ('string', 'bar', 'plate', 'bell', 'skin', 'tube'): put(name, name, *MID); put('hold_' + name, 'hold_' + name, *MID)
    for i in range(5): put(f'tool{i}', f'tool{i}', *MID)
