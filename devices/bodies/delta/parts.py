# DELTA BLUES: a porch with two guitars that take turns (each a picture of its own), a boot that taps, a harmonica and a sheet of tin with the knobs. Runs inside ../make.py
exec(compile((HERE.parent / 'levee.py').read_text(encoding='utf-8'), 'levee.py', 'exec'))
M['body_n'] = material('body_n', '#cfcabd', .2, 1); mixed(M['body_n'], ('#b9b3a2', '#e0dccf'), (1, 1, 1), 3, 8); M['cover'] = material('cover', '#dedacd', .14, 1); M['ebony'] = material('ebony', '#17120f', .35, 0, .4); M['maho'] = material('maho', '#4a2010', .35, 0, .5); mixed(M['maho'], ('#35150a', '#6b3218'), (2, 22, 2), 2.2)
M['ivory'] = material('ivory', '#efe3c2', .35, 0, .4); M['leather'] = material('leather', '#4d2a17', .5, 0, .25); mixed(M['leather'], ('#331a0d', '#74441f'), (1, 1, 1), 7, 8); M['sole'] = material('sole', '#1b1411', .8); M['lace'] = material('lace', '#c9a96a', .8); M['pear'] = material('pear', '#7a3d1c', .4, 0, .4)
# a spruce top, burnt dark towards its edge
M['burst'] = material('burst', '#c9822c', .28, 0, .8); nt = M['burst'].node_tree; b = nt.nodes['Principled BSDF']; co = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / (205 * U), 1 / (104 * U), 0); le = nt.nodes.new('ShaderNodeVectorMath'); le.operation = 'LENGTH'; no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 3; m2 = nt.nodes.new('ShaderNodeMapping'); m2.inputs['Scale'].default_value = (.6, 30, 1); ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .22; r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .28; e[0].color = linear('#e09a3a'); e[1].position = 1.02; e[1].color = linear('#170a05'); q = e.new(.72); q.color = linear('#8a3a12')
nt.links.new(co.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], le.inputs[0]); nt.links.new(co.outputs['Object'], m2.inputs[0]); nt.links.new(m2.outputs[0], no.inputs['Vector']); nt.links.new(no.outputs[0], ad.inputs[0]); nt.links.new(le.outputs['Value'], ad.inputs[2]); nt.links.new(ad.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])

NK = L['neck']; GX = L['guitar']['x']; NUT = NK['nut'] - GX; fretx = lambda f: NUT + NK['scale'] * (1 - 2 ** (-f / 12)); END = fretx(NK['frets']) + 5; BR = NUT + NK['scale']
half = [(182, 0), (173, 46), (140, 81), (88, 96), (36, 87), (-8, 66), (-48, 57), (-88, 63), (-128, 70), (-164, 58), (-184, 30), (-189, 0)]; shape = curve(half + [(x, -y) for x, y in half[-2:0:-1]], 10)
def neck(tag, wood, head, dots):
    w = END - NUT; out = [moved(block(f'neck{tag}', w, 49, 3, 12, wood, 2, 1.6), NUT + w / 2, 0), moved(block(f'board{tag}', w, 46, 11, 13.6, M['ebony'], 1.5, .8), NUT + w / 2, 0), box(f'nut{tag}', NUT - 4, NUT, -23, 23, 9, 17, M['ivory'])]
    out += [box(f'fret{tag}{f}', fretx(f) - .8, fretx(f) + .8, -22.4, 22.4, 13, 14.8, M['nickel']) for f in range(1, NK['frets'] + 1)]
    for f in (3, 5, 7, 9, 12, 15, 17):
        for y in ((-10, 10) if f == 12 else (0,)): out.append(moved(disc(f'dot{tag}{f}{y}', 3.2, 13.9, dots, 32), (fretx(f) + fretx(f - 1)) / 2, y))
    hx = NUT - 38; out.append(moved(plank(f'head{tag}', curve([(36, -23), (36, 23), (26, 27), (-20, 29), (-34, 25), (-29, 9), (-34, 0), (-29, -9), (-34, -25), (-20, -29), (26, -27)], 8), 3, 11, 1.6, head, 4), hx, 0))
    for y in (-13, 13):
        out.append(moved(block(f'slot{tag}{y}', 46, 11, 10.4, 11.3, M['pit'], 5, .2), hx - 2, y))
        for k in range(3): x = hx - 18 + k * 16; s = 1 if y > 0 else -1; out += [box(f'post{tag}{y}{k}', x - 2, x + 2, y - 5.5, y + 5.5, 11, 14, M['bone']), box(f'stem{tag}{y}{k}', x - 1.4, x + 1.4, min(s * 26, s * 36), max(s * 26, s * 36), 5, 8, M['nickel']), moved(block(f'key{tag}{y}{k}', 9, 8, 3, 9, M['ivory'], 3, 2), x, s * 38)]
    return out
CX = BR; mesh_at = []
def steel():
    out = [plank('ring_s', shape, 0, 9, 2.4, M['nickel']), plank('top_s', inward(shape, 5), 8, 10, 1.4, M['body_n'])]; c = 86
    out += [moved(turned('cover', [(70, 9), (70, 11.6), (68, 12.8), (62, 12.8), (59, 11.4), (54, 11.2), (30, 14), (27, 15.4), (20, 15.6), (0.5, 15.6)], M['cover'], 128), c, 0)]
    for k in range(10):
        a = math.tau * (k + .5) / 10
        for i, (rr, t) in enumerate([(34, 0), (39.5, -.075), (39.5, .075), (45, -.13), (45, 0), (45, .13), (50.5, -.06), (50.5, .06), (55, 0)]): out.append(moved(disc(f'hole{k}{i}', 2.05, 11.2 + (54 - min(54, rr)) * .117 + .35, M['pit'], 14), c + rr * math.cos(a + t), rr * math.sin(a + t)))
    for k in range(9): a = math.tau * k / 9; out.append(moved(dome(f'screw{k}', 2, 12.6, 1.2, M['oldsteel'], 20), c + 65 * math.cos(a), 65 * math.sin(a)))
    out += [moved(block('rest', 15, 62, 14, 16.6, M['cover'], 5, 2), CX, 0), moved(block('biscuit', 5, 44, 16, 17, M['maho'], 1, .4), CX, 0), moved(block('tail', 22, 40, 9, 15, M['nickel'], 3, 1.6), 168, 0)]
    for s in (-1, 1):                    # two round windows with wire in them
        out += [moved(disc(f'win{s}', 15, 10.3, M['pit']), -124, s * 43), moved(turned(f'winrim{s}', [(17.5, 9.6), (17.5, 11.6), (15, 11.8), (14, 10.2)], M['nickel']), -124, s * 43)] + [moved(box(f'wire{s}{k}{v}', *((k * 4 - .5, k * 4 + .5, -h, h) if v else (-h, h, k * 4 - .5, k * 4 + .5)), 10.4, 11, M['oldsteel']), -124, s * 43) for k in (-3, -2, -1, 0, 1, 2, 3) for h in [math.sqrt(196 - 16 * k * k)] for v in (0, 1)]
    return out + neck('s', M['maho'], M['ebony'], M['ivory'])
def wood():
    out = [plank('ring_w', shape, 0, 9.4, 1.6, M['ivory']), plank('top_w', inward(shape, 3.4), 8, 10, .8, M['burst'])]; hx = -66
    out += [moved(turned(f'rose{k}', [(rr, 9.8), (rr, 10.4), (rr - 1.3, 10.4), (rr - 1.3, 9.8)], m), hx, 0) for k, (rr, m) in enumerate(((41, M['ivory']), (39, M['ebony']), (37, M['ivory'])))] + [moved(disc('hole', 32, 10.2, M['pit'], 96), hx, 0)]
    guard = curve([(-30, -38), (-24, -50), (10, -62), (44, -72), (62, -62), (48, -42), (12, -34), (-20, -34)], 8); out.append(plank('guard', guard, 9.8, 10.9, .5, M['ebony'], 2))
    out += [moved(plank('bridge', curve([(-9, -44), (0, -48), (9, -44), (13, -26), (14, 0), (13, 26), (9, 44), (0, 48), (-9, 44), (-10, 26), (-10, 0), (-10, -26)], 6), 9.6, 14.6, 1.6, M['ebony'], 3), CX + 3, 0), box('saddle', CX - 1.6, CX + 1.6, -23, 23, 14, 17, M['ivory'])] + [moved(dome(f'pin{k}', 2.5, 14.4, 2, M['ivory'], 24), CX + 9, -18.5 + 7.4 * k) for k in range(6)] + [moved(dome('button', 4, 6, 3, M['ivory'], 24), 184, 0)]
    return out + neck('w', M['maho'], M['maho'], M['ivory'])
part('steel', *steel()); part('wood', *wood())
part('boot', plank('leather', curve([(-44, -34), (-20, -35), (20, -35), (46, -34), (53, -27), (46, -17), (30, -10), (16, 0), (9, 14), (8, 30), (9, 42), (3, 49), (-13, 50), (-29, 49), (-36, 42), (-37, 26), (-37, 6), (-42, -14), (-46, -27)], 3), 0, 17, 3.6, M['leather'], 4), plank('sole', [(-45, -43), (-12, -43), (-10, -39), (4, -39), (8, -43), (50, -43), (55, -38), (54, -33), (-45, -33)], 0, 15, 1, M['sole'], 2), moved(block('cuff', 45, 7, 2, 18, M['sole'], 2, 1.4), -13, 46),
     *[moved(block(f'lace{k}', 17, 2.6, 15, 18.6, M['lace'], 1.2, .8), 1 - k * .4 + (6 if k < 1 else 0), 0 + k * 9, .32 if k % 2 else -.32) for k in range(5)], *[moved(dome(f'eye{k}{s}', 1.7, 16.4, 1, M['nickel'], 16), 1 + s * 8 + (6 if k < 1 else 0), k * 9) for k in range(5) for s in (-1, 1)])
A = L['harp']; aw, ah = A['w'], A['h']
part('harp', block('comb', aw, ah * .58, 0, 13, M['pear'], 5, 1.6), moved(block('lid', aw - 8, ah * .62, 6, 22, M['nickel'], 13, 7), 0, ah * .17), *[moved(box(f'mouth{k}', -5.6, 5.6, -5, 5, 12.4, 13.4, M['pit']), -aw / 2 + 19 + k * (aw - 38) / 9, -ah * .205) for k in range(10)], *[moved(dome(f'rivet{s}', 2.6, 13, 1.6, M['nickel'], 20), s * (aw / 2 - 7), -ah * .2) for s in (-1, 1)])
PL = L['plate']; part('plate', block('sheet', PL['w'], PL['h'], 0, 2.4, M['tin'], 5, .8)); part('tack', dome('tack', 4, 2.2, 2, M['oldsteel'], 32))
SC = L['screen']; part('screen', frame('rim', SC['w'] + 8, SC['h'] + 8, 4, 4, 4, 1, M['oldsteel']), box('back', -SC['w']/2, SC['w']/2, -SC['h']/2, SC['h']/2, 0, .4, M['pit']))
for q in L['buttons']: part('b_' + q['id'], frame('ring', q['w'] + 5, q['h'] + 5, 5, 2.2, 3, .8, M['oldsteel']), block('cap', q['w'], q['h'], 0, q['lift'], M[q['color']], 4, 1.8))
def assemble():
    stand(); put('screen', 'screen', SC['x'] + SC['w'] / 2, SC['y'] + SC['h'] / 2); put('plate', 'plate', PL['x'] + PL['w'] / 2, PL['y'] + PL['h'] / 2)
    for i, (x, y) in enumerate(((9, 9), (PL['w'] - 9, 9), (9, PL['h'] - 9), (PL['w'] - 9, PL['h'] - 9))): put(f'tack{i}', 'tack', PL['x'] + x, PL['y'] + y)
    put('harp', 'harp', A['x'] + aw / 2, A['y'] + ah / 2); put('steel', 'steel', GX, NK['y'], 1); put('wood', 'wood', GX, NK['y'], 1); put('boot', 'boot', L['boot']['x'], L['boot']['y'])
    for q in L['buttons']: put('b_' + q['id'], 'b_' + q['id'], q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
