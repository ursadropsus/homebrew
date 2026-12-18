# What all modules by Casa Lumen share: a walnut case, a lacquered front, brass letters and fittings. Run by their parts.py
M['brass'] = material('brass', '#d3a24c', 0.24, 1); M['pit'] = material('pit', '#120809', 0.6); M['ivory'] = material('ivory', '#efe4c8', 0.3, 0, 0.5)
M['wood'] = material('wood', '#5a3220', 0.38, 0, 0.5)
def grain(m, dark, light):
    nt = m.node_tree; N, K = nt.nodes, nt.links; co = N.new('ShaderNodeTexCoord'); sc = N.new('ShaderNodeMapping'); sc.inputs['Scale'].default_value = (9, .55, 1)
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 5; n.inputs['Detail'].default_value = 8; n.inputs['Distortion'].default_value = 1.2
    r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .34; r.color_ramp.elements[1].position = .66
    r.color_ramp.elements[0].color = linear(dark); r.color_ramp.elements[1].color = linear(light)
    K.new(co.outputs['Object'], sc.inputs[0]); K.new(sc.outputs[0], n.inputs['Vector']); K.new(n.outputs[0], r.inputs[0]); K.new(r.outputs[0], N['Principled BSDF'].inputs['Base Color'])
grain(M['wood'], '#341a10', '#8a5330')
soft = lambda w, h, r, z0, z1, cut, n=5: edge(lambda i: rounded(w, h, r, i, 12), z0, z1, cut, n)
part('case', loft('case', soft(W, H, L['corner'], -D, -2, 6), M['wood'], 60))
part('front', loft('front', soft(W - 20, H - 20, 8, -5, 0, 2), M['paint'], 60)); part('trim', loft('trim', [(rounded(W - 20 + 2 * q, H - 20 + 2 * q, 8 + q, 0, 12), z) for q, z in ((3, -3), (3, -.6), (2, .4), (.4, .4), (-.5, -1))], M['brass'], 60, cap=False))
part('title', *raised('title', lettering.text(L['title']['text'], {**MAKER['display'], 'thin': .12}, L['title']['cap'])[0], 2.6, .2, M['brass']))
RIM = ((0, 0), (0, 2), (.7, 3.4), (2, 4.4), (4, 4.5), (6, 3), (7, 1), (7, 0))
def rim(outline): return loft('rim', [(outline(i), z) for i, z in RIM], M['brass'], 60, cap=False)
def flat(outline, z=.4): return loft('flat', [(outline, 0), (outline, z)], M['pit'], 20)
def stand():
    M['paint'].node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .22; M['paint'].node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 1
    wear(M['paint'], COL['paint'], printed(), 0.012, 3, (W - 20, H - 20, 0), ('#8f5a36', 0))
    put('case', 'case'); put('front', 'front'); put('trim', 'trim'); put('title', 'title', *L['title']['at'])
