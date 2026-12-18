# VIDEO: one slab of black glass on a thin metal tray; the screen lies under it. Runs inside ../make.py
s, q = L['screen'], L['pads']
M['glass'] = material('glass', COL['paint'], 0.2, 0, 0.12); M['glass'].node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0.16     # dark: it must not mirror the light room
M['tray'] = material('tray', '#5d6577', 0.34, 1)
def slab(w, h, r, z0, z1, cut): return edge(lambda i: rounded(w, h, r, i, 4), z0, z1, cut, 2)
part('tray', loft('tray', slab(W, H, L['corner'], -D, -8, 3), M['tray'], 25))
part('glass', loft('glass', slab(W - 5, H - 5, 4, -8, 0, 1.6), M['glass'], 25))
part('screen', frame('screenframe', s['w'] + 8, s['h'] + 8, 4, 4, 1.6, 0.6, M['tray']), box('screenback', -s['w']/2, s['w']/2, -s['h']/2, s['h']/2, 0, 0.3, M['black']))
part('pad', frame('padframe', q['w'] + 5, q['h'] + 5, 3, 2.5, 3, 0.8, M['black']), box('padback', -q['w']/2, q['w']/2, -q['h']/2, q['h']/2, 0, 0.5, M['black']))

def assemble():
    wear(M['tray'], '#5d6577', None, 0.05, 5, (W, H, -8))
    wear(M['glass'], COL['paint'], printed(), 0.015, 5, (W - 5, H - 5, 0))
    put('tray', 'tray'); put('glass', 'glass')
    put('screen', 'screen', s['x'] + s['w'] / 2, s['y'] + s['h'] / 2)
    for i in range(8): put(f'pad{i}', 'pad', q['x'] + i * q['step'] + q['w'] / 2, q['y'] + q['h'] / 2)
