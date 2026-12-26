# UPRIGHT BASS: a double bass, blond in the middle and dark at the edge, sloping shoulders, brass machines, a spike. The strings are drawn live. Runs inside ../make.py
exec(compile((HERE.parent / 'levee.py').read_text(encoding='utf-8'), 'levee.py', 'exec'))
F, S = L['bass'], L['string']; X, T, E = F['x'], F['top'], F['bottom']; N = E - T; Q = N / 242
M['ebony'] = material('ebony', '#15110f', .3, 0, .5); M['maple'] = material('maple', '#52230e', .24, 0, .9); mixed(M['maple'], ('#36140a', '#6d3315'), (1, 16, 1), 2.2); M['line'] = material('line', '#1d0f08', .5); M['pale'] = material('pale', '#d9b27a', .42, 0, .3); M['brass'] = material('brass', '#c79a48', .26, 1); M['steel'] = material('steel', '#c9c6be', .25, 1)
# spruce: grain along the strings, burnt dark towards the edge
M['belly'] = material('belly', '#c07a30', .2, 0, 1); nt = M['belly'].node_tree; b = nt.nodes['Principled BSDF']; co = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (0, .52 * N / (188 * Q / 1.32), 0); mp.inputs['Scale'].default_value = (1 / (74 * Q * U), 1 / (142 * Q * U), 0); le = nt.nodes.new('ShaderNodeVectorMath'); le.operation = 'LENGTH'; m2 = nt.nodes.new('ShaderNodeMapping'); m2.inputs['Scale'].default_value = (34, .5, 1); no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.4; no.inputs['Detail'].default_value = 5; ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .3; r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .32; e[0].color = linear('#d48f3e'); e[1].position = 1.12; e[1].color = linear('#32130a'); q = e.new(.8); q.color = linear('#96481a')
mp.inputs['Location'].default_value = (0, .54 * N / (142 * Q), 0)
nt.links.new(co.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], le.inputs[0]); nt.links.new(co.outputs['Object'], m2.inputs[0]); nt.links.new(m2.outputs[0], no.inputs['Vector']); nt.links.new(no.outputs[0], ad.inputs[0]); nt.links.new(le.outputs['Value'], ad.inputs[2]); nt.links.new(ad.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
half = [(0, 0), (12, 0), (16, 9), (26, 22), (42, 38), (53, 55), (55, 70), (50, 83), (47, 90), (53, 97), (51, 101), (42, 110), (37, 123), (37, 137), (43, 151), (54, 161), (55, 165), (56, 171), (67, 189), (70, 209), (62, 229), (38, 240), (0, 242)]      # half its outline, from the neck down
half = [(x * Q, -y * Q) for x, y in half]; mid = -N * .54; shape = curve(half + [(-x, y) for x, y in half[-2:0:-1]], 8)
small = lambda k: [(x * k, mid + (y - mid) * k) for x, y in shape]
arch = lambda k: 13 + 9 * (1 - ((k - .06) / .94) ** 2) ** .8 if k > .06 else 22
body = [plank('ribs', small(.97), 0, 11, .8, M['maple'], 2), plank('edge', shape, 9.6, 14, 2, M['maple']), loft('belly', [(small(.97), 13)] + [(small(k), arch(k)) for k in (.95, .9, .84, .76, .66, .54, .4, .24, .08)], M['belly'], 60)]
def rim(name, k0, k1, z, mat): return loft(name, [(small(k0), z), (small(k0), z + .5), (small(k1), z + .5), (small(k1), z)], mat, 30, cap=False)
body += [rim('purfling', .958, .946, 14.1, M['line'])]
br = T - S['bridge']
def fhole(s):
    c = [(-3, 25), (2.5, 23.5), (4.2, 17), (2.6, 4), (1.8, -8), (3.6, -17), (8, -23), (13, -20.5), (13.5, -26), (7, -28), (.4, -23), (-2.2, -13), (-1.6, 1), (.2, 14), (-1, 19), (-5, 20.5)]; y0 = br + 6; w = 1.3
    return [plank(f'f{s}', curve([(s * (-a * w + 37), b * w + y0) for a, b in (c if s < 0 else c[::-1])], 5), 12, 21.2, .1, M['pit'], 1)] + [moved(disc(f'eye{s}{d}', 4.8, 21.4, M['pit'], 24), s * (37 + a * w), y0 + b * w) for d, a, b in ((0, 4.2, 21.5), (1, -11.6, -22.6))]
body += fhole(-1) + fhole(1)
body += [box('foot1', -24, -12, br - 2.2, br + 2.2, 18, 25, M['pale']), box('foot2', 12, 24, br - 2.2, br + 2.2, 18, 25, M['pale']), box('waist', -18, 18, br - 1.8, br + 1.8, 24, 30, M['pale']), box('top', -22, 22, br - 1.6, br + 1.6, 28, S['z'] - .8, M['pale'])]
tail = T - S['tail']
body += [plank('tailpiece', curve([(-17, tail + 3), (17, tail + 3), (16, tail - 12), (10, tail - 48), (5, -N + 9), (-5, -N + 9), (-10, tail - 48), (-16, tail - 12)], 5), 22, 31, 2.8, M['ebony']), box('fret', -16.5, 16.5, tail - 2, tail, 30, 34, M['bone'])]
nb = T - S['nut']; fe = T - S['board']
neck = [plank('neck', [(-13, -6), (13, -6), (10, nb), (-10, nb)], 3, 20, 2.4, M['maple'], 3), plank('heel', [(-15, -10), (15, -10), (13, 12), (-13, 12)], 3, 22, 3, M['maple'], 3), plank('board', [(-22, fe), (22, fe), (12.5, nb), (-12.5, nb)], 23, 30.5, 3, M['ebony'], 5), box('nut', -12.5, 12.5, nb - 1.6, nb + 2.6, 20, 33, M['bone'])]
neck += [plank('pegbox', [(-11, nb + 2), (11, nb + 2), (8.5, nb + 50), (-8.5, nb + 50)], 4, 21, 2, M['maple'], 3), plank('slot', [(-6, nb + 5), (6, nb + 5), (4.4, nb + 45), (-4.4, nb + 45)], 20.4, 21.3, .1, M['pit'], 1)]
neck += [moved(dome('curl', 11, 13, 14, M['maple'], 48), 0, nb + 58), moved(turned('turn', [(8.2, 23), (7.4, 25.6), (6, 25.6), (5.4, 23)], M['line'], 40), 0, nb + 58), moved(dome('eye', 3.8, 25, 3, M['maple'], 24), 0, nb + 58)] + [moved(block(f'ear{s}', 7, 12, 12, 20, M['maple'], 3.2, 2), s * 13, nb + 58) for s in (-1, 1)]
def lying(name, x0, x1, y, r, z, mat, n=24):
    ring = lambda x, q: [(x * U, (y + q * math.cos(math.tau * i / n)) * U, (z + q * math.sin(math.tau * i / n)) * U) for i in range(n)]; v = [p for x, q in ((x0, r - .7), (x0 + .7, r), (x1 - .7, r), (x1, r - .7)) for p in ring(x, q)]
    return mesh(name, v, [(k * n + i, (k + 1) * n + i, (k + 1) * n + (i + 1) % n, k * n + (i + 1) % n) for k in range(3) for i in range(n)] + [tuple(range(n)), tuple(reversed(range(3 * n, 4 * n)))], mat, 40)
for s in (-1, 1): neck.append(plank(f'machine{s}', [(s * 9, nb + 4), (s * 14, nb + 4), (s * 12.5, nb + 46), (s * 8, nb + 46)][::s], 8, 19, .6, M['brass'], 2))
for k, (s, y) in enumerate(((-1, 11), (1, 11), (-1, 34), (1, 34))): neck += [lying(f'stem{k}', *sorted((s * 11, s * 25)), nb + y, 1.8, 13, M['brass']), moved(block(f'key{k}', 14, 13, 9.5, 16.5, M['brass'], 6, 2.6), s * 31, nb + y), moved(turned(f'wheel{k}', [(6.4, 18), (6.4, 20.5), (5.4, 21.4), (1.8, 21.4), (1.6, 22.6), (.1, 22.6)], M['brass'], 32), s * 9.4, nb + y)]
part('body', *body); part('neck', *neck); part('spike', moved(block('collar', 13, 9, 3, 15, M['ebony'], 3, 2), 0, -4), moved(block('rod', 4, 26, 6, 10, M['steel'], 1.8, 1.4), 0, -16), moved(dome('foot', 4.6, 5, 6, M['ebony'], 24), 0, -26))
for i, q_ in enumerate(L['plates']): part(f'plate{i}', block(f'sheet{i}', q_['w'], q_['h'], 0, 2.4, M['tin'], 5, .8))
part('tack', dome('tack', 4, 2.2, 2, M['oldsteel'], 32))
def assemble():
    stand(); put('spike', 'spike', X, E); put('body', 'body', X, T); put('neck', 'neck', X, T)
    for i, q in enumerate(L['plates']):
        put(f'plate{i}', f'plate{i}', q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
        for k, (x, y) in enumerate(((9, 9), (q['w'] - 9, 9), (9, q['h'] - 9), (q['w'] - 9, q['h'] - 9))): put(f'tack{i}{k}', 'tack', q['x'] + x, q['y'] + y)
