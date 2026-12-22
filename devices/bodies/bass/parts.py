# BASS: a wide bed of violet velvet in a chrome frame, a little hollow like a worn seat. The pile's shading where it is stroked, the
# names of the notes and the light under it are drawn live, not here.
# Runs inside ../make.py
exec(compile((HERE.parent / 'veloura.py').read_text(encoding='utf-8'), 'veloura.py', 'exec'))
B = L['ribbon']
# the pile: fine lumps for the threads, broad ones where it lies this way and that
nt = M['velvet'].node_tree; N, K = nt.nodes, nt.links; b = N['Principled BSDF']; co = N.new('ShaderNodeTexCoord')
def noise(scale, detail, stretch=(1, 1, 1)):
    m, t = N.new('ShaderNodeMapping'), N.new('ShaderNodeTexNoise'); m.inputs['Scale'].default_value = stretch
    t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = detail
    K.new(co.outputs['Object'], m.inputs['Vector']); K.new(m.outputs[0], t.inputs['Vector']); return t.outputs[0]
fine = N.new('ShaderNodeBump'); fine.inputs['Strength'].default_value = .8; fine.inputs['Distance'].default_value = .006; K.new(noise(150, 2, (1, .35, 1)), fine.inputs['Height'])
K.new(fine.outputs[0], b.inputs['Normal'])
shade = N.new('ShaderNodeValToRGB'); shade.color_ramp.elements[0].position, shade.color_ramp.elements[1].position = .25, .8
shade.color_ramp.elements[0].color, shade.color_ramp.elements[1].color = linear('#2c1244'), linear('#43206a')
K.new(noise(2.2, 1, (.5, 1.6, 1)), shade.inputs['Fac']); K.new(shade.outputs[0], b.inputs['Base Color'])
part('bed', frame('bedrim', B['w'] + 14, B['h'] + 14, 9, 7, 3, 1.2, M['chrome']), frame('bedlip', B['w'] + 2, B['h'] + 2, 4, 2.5, 1.2, .5, M['black']))

def assemble():
    stand()
    put('bed', 'bed', B['x'] + B['w'] / 2, B['y'] + B['h'] / 2)
