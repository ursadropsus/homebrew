# What the creatures' containers share (docs/creatures.md): glass, shapes turned round an upright axis, the walnut stand of
# Casa Lumen with its lacquered plate. Run by a creature's parts.py after lumen.py. The creature itself is drawn live on the page;
# its glass is a picture of its own over it ("extras" in the layout), and a still of it (a model made here) stands in when it can't be drawn.
B = L['base']

def glassy(name, tint, rough=0.015, ior=1.47):
    m = material(name, tint, rough); b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = ior; b.inputs['Coat Weight'].default_value = 0
    return m
def arc(cr, ch, rad, a0, a1, steps=8):
    """points on an arc around (cr, ch), angles in degrees, 0 = outwards"""
    return [(cr + rad * math.cos(math.radians(a0 + (a1 - a0) * i / steps)), ch + rad * math.sin(math.radians(a0 + (a1 - a0) * i / steps))) for i in range(steps + 1)]
def revolve(name, prof, mat, n=144, smooth=50, ribs=None):
    """turned around the upright axis: prof = [(radius, height)] in px, bottom to top for an outside (normals face out).
    ribs(row, angle) → a factor on the radius"""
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
def lumpy(m, scale, strength):
    """a surface with small lumps in it"""
    nt = m.node_tree; N, K = nt.nodes, nt.links; co = N.new('ShaderNodeTexCoord')
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 6
    K.new(co.outputs['Object'], n.inputs['Vector'])
    bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = strength; K.new(n.outputs[0], bump.inputs['Height']); K.new(bump.outputs[0], N['Principled BSDF'].inputs['Normal'])
def flesh(name, color, under, sss=1.0, rough=0.25):
    """soft, wet and lit from inside: subsurface, a clear coat"""
    m = material(name, color, rough, 0, 1); b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = linear(under)[:3]; b.inputs['Subsurface Scale'].default_value = .08
    return m

# the stand: a walnut block as deep as the container, a lacquered plate with brass round it, brass letters
part('base', loft('base', soft(W, B['h'], L['corner'], -D, -2, 5), M['wood'], 60))
part('plate', loft('plate', soft(W - 16, B['h'] - 16, 6, -5, 0, 2), M['paint'], 60),
     loft('platetrim', [(rounded(W - 16 + 2 * q, B['h'] - 16 + 2 * q, 6 + q, 0, 12), z) for q, z in ((3, -3), (3, -.6), (2, .4), (.4, .4), (-.5, -1))], M['brass'], 60, cap=False))
def stand_up():
    pb = M['paint'].node_tree.nodes['Principled BSDF']; pb.inputs['Roughness'].default_value = .22; pb.inputs['Coat Weight'].default_value = 1
    scene.cycles.film_transparent_glass = True          # what is seen through the glass is what lies behind it: the creature, the page
    scene.cycles.film_transparent_roughness = .1
    put('base', 'base', W / 2, B['y'] + B['h'] / 2); put('plate', 'plate', W / 2, B['y'] + B['h'] / 2)
    put('title', 'title', *L['title']['at'])
