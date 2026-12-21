# JAR: a glass jar with a brass lid on a walnut base by Casa Lumen; moss on the bottom, fireflies (live, in HTML) inside.
# Runs inside ../make.py. The front (z = 0) is the base's face; the jar stands on the base, behind it.
exec(compile((HERE.parent / 'lumen.py').read_text(encoding='utf-8'), 'lumen.py', 'exec'))
B, J, LID = L['base'], L['jar'], L['lid']
R, NECK, T, HJ = J['r'], J['neck'], J['glass'], J['bottom'] - J['top']

def glassy(name, tint, rough=0.015):
    m = material(name, tint, rough); b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = 1.47; b.inputs['Coat Weight'].default_value = 0
    return m
M['glass'] = glassy('glass', '#eef7f0')
M['moss'] = material('moss', '#3d5a26', 0.85)
M['soil'] = material('soil', '#2a1c12', 0.9)

def bumpy(m, scale, strength, dark=None, light=None):
    """a lumpy surface; with dark and light also a mottled colour"""
    nt = m.node_tree; N, K = nt.nodes, nt.links; co = N.new('ShaderNodeTexCoord')
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 10; n.inputs['Roughness'].default_value = .7
    K.new(co.outputs['Object'], n.inputs['Vector'])
    bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = strength; K.new(n.outputs[0], bump.inputs['Height']); K.new(bump.outputs[0], N['Principled BSDF'].inputs['Normal'])
    if dark:
        r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .38; r.color_ramp.elements[1].position = .7
        r.color_ramp.elements[0].color = linear(dark); r.color_ramp.elements[1].color = linear(light)
        K.new(n.outputs[0], r.inputs[0]); K.new(r.outputs[0], N['Principled BSDF'].inputs['Base Color'])
bumpy(M['moss'], 180, .9, '#22361a', '#6f8f3a'); bumpy(M['soil'], 90, .5)

def arc(cr, ch, rad, a0, a1, steps=8):
    """points on a quarter (or any) circle around (cr, ch), angles in degrees, 0 = outwards"""
    return [(cr + rad * math.cos(math.radians(a0 + (a1 - a0) * i / steps)), ch + rad * math.sin(math.radians(a0 + (a1 - a0) * i / steps))) for i in range(steps + 1)]
def revolve(name, prof, mat, n=144, smooth=50, ribs=None, cap=False):
    """turned around the upright axis: prof = [(radius, height)] in px, bottom to top for an outside (normals face out).
    ribs(row, angle) → a factor on the radius, for grooves"""
    verts, faces = [], []
    for k, (r, h) in enumerate(prof):
        for i in range(n):
            a = 2 * math.pi * i / n; q = max(r, .01) * (ribs(k, a) if ribs else 1)
            verts.append((q * math.cos(a) * U, h * U, q * math.sin(a) * U))
    for k in range(len(prof) - 1):
        for i in range(n):
            j = (i + 1) % n
            faces.append((k * n + i, (k + 1) * n + i, (k + 1) * n + j, k * n + j))
    return mesh(name, verts, faces, mat, smooth)

# the base: a walnut block as deep as the jar, a lacquered front with brass round it, brass letters
part('base', loft('base', soft(W, B['h'], L['corner'], -D, -2, 5), M['wood'], 60))
part('plate', loft('plate', soft(W - 16, B['h'] - 16, 6, -5, 0, 2), M['paint'], 60),
     loft('platetrim', [(rounded(W - 16 + 2 * q, B['h'] - 16 + 2 * q, 6 + q, 0, 12), z) for q, z in ((3, -3), (3, -.6), (2, .4), (.4, .4), (-.5, -1))], M['brass'], 60, cap=False))

# the jar: thick glass, round at the bottom, a shoulder up to the neck, a lip for the lid
SH = HJ - 66                                  # where the shoulder starts
outer = [(0, 0)] + arc(R - 12, 12, 12, -90, 0) + [(R, SH)] + arc(NECK, SH, R - NECK, 0, 70, 10)[1:] + [(NECK, HJ - 24), (NECK + 2.5, HJ - 21), (NECK + 2.5, HJ - 17), (NECK, HJ - 14), (NECK, HJ - 10)]
inner = [(NECK - T, HJ - 10), (NECK - T, HJ - 26)] + arc(NECK, SH, R - NECK - T, 70, 0, 10)[1:] + [(R - T, SH - 1)] + arc(R - 12, 12 + T * 1.2, 12 - T, 0, -90) + [(0, T * 2.2)]
part('jar', revolve('jar', outer + inner, M['glass']))
# inside: earth and a mound of moss, a little off the middle
part('moss', revolve('soil', [(R - T - .5, T * 2.2 + .2), (R - T - .5, T * 2.2 + 7), (R - 20, 11), (0, 12)], M['soil'], 96),
     revolve('moss', [(R - T - 1, 9)] + [(math.cos(math.radians(a)) * (R - T - 1), 9 + math.sin(math.radians(a)) * 20) for a in range(10, 91, 10)], M['moss'], 128))

# the lid: brass, grooved round its side, a ring of air holes on top (they're fireflies)
LH, LR = LID['h'], LID['r']
grooves = lambda k, a: 1 - .014 * (.5 + .5 * math.cos(64 * a)) if 2 <= k <= 5 else 1
lid = revolve('lid', [(NECK + 1, 0), (LR - 1.5, 0), (LR, 1.5), (LR, 4), (LR, LH * .5), (LR, LH - 4), (LR - 1.2, LH - 1.2), (LR - 4, LH), (LR - 10, LH + .6), (0, LH + .8)], M['brass'], 192, 40, grooves)
holes = []
for i, (hx, hz) in enumerate([(0, 0)] + [(34 * math.cos(math.tau * k / 7), 34 * math.sin(math.tau * k / 7)) for k in range(7)]):
    ring = [(hx + 2.6 * math.cos(math.tau * q / 20), hz + 2.6 * math.sin(math.tau * q / 20)) for q in range(20)]
    holes.append(mesh(f'hole{i}', [(x * U, (LH + .9) * U, z * U) for x, z in ring], [tuple(range(19, -1, -1))], M['pit'], 10))
part('lid', lid, *holes)

def assemble():
    pb = M['paint'].node_tree.nodes['Principled BSDF']; pb.inputs['Roughness'].default_value = .22; pb.inputs['Coat Weight'].default_value = 1
    scene.cycles.film_transparent_glass = True          # what is seen through the glass is the page behind it
    scene.cycles.film_transparent_roughness = .1
    put('base', 'base', W / 2, B['y'] + B['h'] / 2); put('plate', 'plate', W / 2, B['y'] + B['h'] / 2)
    put('title', 'title', *L['title']['at'])
    put('jar', 'jar', J['x'], J['bottom'], J['z']); put('moss', 'moss', J['x'] - 6, J['bottom'], J['z'])
    put('lid', 'lid', J['x'], J['bottom'] - (HJ - 20), J['z'])
