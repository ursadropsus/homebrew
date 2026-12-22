# CHANCE: a felt tray in a tin frame for the dice (drawn live), a slot for the last throws, one tin key. Runs inside ../make.py
exec(compile((HERE.parent / 'rattle.py').read_text(encoding='utf-8'), 'rattle.py', 'exec'))
t, s = L['tray'], L['screen']
M['felt'] = material('felt', COL['felt'], 0.98); M['wood'] = material('wood', '#8a5a34', 0.5, 0, 0.3)
b = M['felt'].node_tree.nodes['Principled BSDF']; b.inputs['Sheen Weight'].default_value = .6
nt = M['felt'].node_tree; n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 90; u = nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .5; u.inputs['Distance'].default_value = .01
nt.links.new(n.outputs[0], u.inputs['Height']); nt.links.new(u.outputs[0], b.inputs['Normal'])
part('tray', frame('trayframe', t['w'] + 18, t['h'] + 18, 16, 9, 13, 3, M['wood']), loft('feltfloor', [(rounded(t['w'] + 2, t['h'] + 2, 8), 0), (rounded(t['w'] + 2, t['h'] + 2, 8), .5)], M['felt'], 20))
part('screen', frame('slotrim', s['w'] + 8, s['h'] + 8, 4, 4, 3, .8, M['tin']), box('slotback', -s['w']/2, s['w']/2, -s['h']/2, s['h']/2, 0, .4, M['pit']))
for q in L['buttons']:
    M['b_' + q['id']] = material('b_' + q['id'], COL[q['color']], 0.5, 0, 0.25)
    part('b_' + q['id'], frame('keyframe', q['w'] + 6, q['h'] + 6, 5, 3, 2, .6, M['tin']), loft('key', edge(lambda i, q=q: rounded(q['w'], q['h'], 4, i, 6), 0, 6, 2.2, 5), M['b_' + q['id']], 50))
# dice for the pictures only: on the page they are alive
M['die'] = material('die', '#e9dfc6', 0.3, 0, 0.6); M['die2'] = material('die2', '#c0392b', 0.3, 0, 0.6)
PIPS = {5: ((-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)), 3: ((-1, -1), (0, 0), (1, 1))}
def die(mat, dots, face):
    S = 34
    return loft('die', [(rounded(S - 5, S - 5, 5, 0, 8), 0), (rounded(S, S, 6, 0, 8), 3)] + edge(lambda i: rounded(S, S, 6, i, 8), 3, S, 4, 6), mat, 60), *[loft('pip', [([(px + x * 9, py + y * 9) for px, py in circle(3, 32)], z) for z in (S - .4, S + .4)], dots, 20) for x, y in PIPS[face]]
part('dieA', *die(M['die'], M['markdark'], 5)); part('dieB', *die(M['die2'], M['mark'], 3))
def assemble():
    stand(); put('tray', 'tray', t['x'] + t['w'] / 2, t['y'] + t['h'] / 2); put('screen', 'screen', s['x'] + s['w'] / 2, s['y'] + s['h'] / 2)
    for q in L['buttons']: put('b_' + q['id'], 'b_' + q['id'], q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
    if ONLY & {'thumb', 'sketch'}:
        put('dieA', 'dieA', t['x'] + t['w'] * .3, t['y'] + t['h'] * .52, .5); turned('dieA', 17); put('dieB', 'dieB', t['x'] + t['w'] * .68, t['y'] + t['h'] * .46, .5); turned('dieB', -24)
