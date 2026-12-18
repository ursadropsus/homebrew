# What the modules by Vantis Orbital share: a slab of black glass on a thin metal tray, screens under it. Run by their parts.py (VIDEO is older and has its own)
M['glass'] = material('glass', COL['paint'], 0.2, 0, 0.12); M['glass'].node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0.16     # dark: it must not mirror the light room
M['tray'] = material('tray', '#5d6577', 0.34, 1)
def slab(w, h, r, z0, z1, cut): return edge(lambda i: rounded(w, h, r, i, 4), z0, z1, cut, 2)
part('tray', loft('tray', slab(W, H, L['corner'], -D, -8, 3), M['tray'], 25))
part('glass', loft('glass', slab(W - 5, H - 5, 4, -8, 0, 1.6), M['glass'], 25))
s = L['screen']
part('screen', frame('screenframe', s['w'] + 8, s['h'] + 8, 4, 4, 1.6, 0.6, M['tray']), box('screenback', -s['w']/2, s['w']/2, -s['h']/2, s['h']/2, 0, 0.3, M['black']))
def stand():
    wear(M['tray'], '#5d6577', None, 0.05, 5, (W, H, -8))
    wear(M['glass'], COL['paint'], printed(), 0.015, 3, (W - 5, H - 5, 0), ('#465066', 1))
    put('tray', 'tray'); put('glass', 'glass'); put('screen', 'screen', s['x'] + s['w'] / 2, s['y'] + s['h'] / 2)
