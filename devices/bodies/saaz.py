# What all instruments by Saaz Ghar share: a board of seasoned tun wood with a bone inlay line, bone letters, dark rosewood
# and dried gourd. Run by their parts.py
M['tun'] = material('tun', '#9a5a2f', 0.42, 0, 0.35); M['rose'] = material('rose', '#3a1d12', 0.34, 0, 0.6)
M['bone'] = material('bone', '#efe4c8', 0.32, 0, 0.3); M['gourd'] = material('gourd', '#5a2c14', 0.26, 0, 0.8)
def grain(m, dark, light, scale=(9, .55, 1)):
    nt = m.node_tree; N, K = nt.nodes, nt.links; co = N.new('ShaderNodeTexCoord'); sc = N.new('ShaderNodeMapping'); sc.inputs['Scale'].default_value = scale
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 5; n.inputs['Detail'].default_value = 8; n.inputs['Distortion'].default_value = 1.4
    r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .7
    r.color_ramp.elements[0].color = linear(dark); r.color_ramp.elements[1].color = linear(light)
    K.new(co.outputs['Object'], sc.inputs[0]); K.new(sc.outputs[0], n.inputs['Vector']); K.new(n.outputs[0], r.inputs[0]); K.new(r.outputs[0], N['Principled BSDF'].inputs['Base Color'])
grain(M['tun'], '#6e3b1c', '#b9763f', (1.2, 9, 1)); grain(M['rose'], '#21100a', '#4c2617', (1.2, 12, 1)); grain(M['gourd'], '#3b1a0b', '#7a3e1c', (4, 4, 4))
soft = lambda w, h, r, z0, z1, cut, n=5: edge(lambda i: rounded(w, h, r, i, 12), z0, z1, cut, n)
part('board', loft('board', soft(W, H, L['corner'], -D, 0, 4), M['tun'], 60))
part('inlay', loft('inlay', [(rounded(W - 20 + 2 * q, H - 20 + 2 * q, 9 + q, 0, 12), z) for q, z in ((1.6, -.4), (1.6, .5), (0, .5), (0, -.4))], M['bone'], 30, cap=False))
part('title', *raised('title', lettering.text(L['title']['text'], MAKER['display'], L['title']['cap'])[0], 2.2, .25, M['bone']))
part('maker', *raised('maker', lettering.text(MAKER['name'], MAKER['label'], L['maker_at'][2])[0], 1.2, .15, M['bone']))
def stand():
    put('board', 'board'); put('inlay', 'inlay'); put('title', 'title', *L['title']['at']); put('maker', 'maker', *L['maker_at'][:2])
