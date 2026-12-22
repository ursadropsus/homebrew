# What all modules by Dead Shift share: cast concrete, scorched steel, bolts. Run by their parts.py
M['pit'] = material('pit', '#0b0908', .95); M['steel'] = material('steel', '#6d6964', .42, 1); M['scorched'] = material('scorched', '#3a3532', .5, .85); M['bright'] = material('bright', '#b9b4aa', .26, 1); M['bone'] = material('bone', '#d9cfb8', .45, 0, .2)
M['amber'] = material('amber', COL['amber'], .42, 0, .3)      # red is a knob's colour, so make.py has it already: a second one would get another name, which the page doesn't know
def clouded(mat, colors, size=6, detail=8, spots=(.35, .65), scale=(1, 1, 1)):
    nt = mat.node_tree; b = nt.nodes['Principled BSDF']; co = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale; no = nt.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = size; no.inputs['Detail'].default_value = detail; r = nt.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[1].position = spots; e[0].color, e[1].color = linear(colors[0]), linear(colors[1])
    nt.links.new(co.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], no.inputs['Vector']); nt.links.new(no.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
clouded(M['scorched'], ('#242120', '#5a3a28'), 4, 10, (.46, .76))
M['blued'] = material('blued', '#2b2a2b', .38, .9); clouded(M['blued'], ('#262629', '#443630'), 5, 9, (.4, .8), (.35, 5, 1))      # rolled plate, streaked by water
def moved(me, x, y, turn=0):
    if turn: me.transform(Matrix.Rotation(turn, 4, 'Z'))
    me.transform(Matrix.Translation((x * U, y * U, 0))); return me
def turned(name, rings, mat, n=96): return loft(name, [(circle(r, n), z) for r, z in rings], mat, 50, cap=False)
def disc(name, r, z, mat, n=64): return loft(name, [(circle(r, n), z - .3), (circle(r, n), z)], mat, 30)
def block(name, w, h, z0, z1, mat, r=3, b=1.2): return loft(name, edge(lambda i: rounded(w, h, r, i, 5), z0, z1, b, 3), mat, 50)
def bolt(name, r, z, mat): return loft(name, edge(lambda i: hexagon(r - i), z, z + r * .7, .8, 2), mat, 30)
part('case', loft('case', edge(lambda i: rounded(W, H, L['corner'], i, 6), -D, 0, 2.2, 3), M['paint'], 40))
part('tie', turned('tierim', [(7.5, -.5), (7.5, .5), (6.6, .6), (5.8, -.2)], M['steel'], 48), disc('tiehole', 5.9, .25, M['pit']))      # where the formwork was held
def stand(): wear(M['paint'], COL['paint'], printed(), 0.05, 7, (W, H, 0), (COL['under'], 0)); put('case', 'case')
