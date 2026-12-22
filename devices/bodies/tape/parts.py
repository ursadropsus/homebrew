# VOICE RECORDER: slabs of black glass docked on one metal tray, joined by gold contacts. The deck has a glass disc on a turned steel ring
# (the disc itself turns on the page) and a red key of glass; the editor a wide screen and six small windows. Runs inside ../make.py
exec(compile((HERE.parent / 'vantis.py').read_text(encoding='utf-8'), 'vantis.py', 'exec'))
d, q, k = L['disc'], L['pads'], L['rec']
M['ringsteel'] = material('ringsteel', '#aab2c2', 0.22, 1); M['redglass'] = material('redglass', COL['red'], 0.16, 0, 0.9)
M['gold'] = material('gold', '#e2b04a', 0.24, 1)
# each slab in its own glass: the effects a little bluer, the name plate the darkest
TINT = {'fx': '#121a2b', 'io': '#17181d', 'name': '#0c0d12'}
for n in L['slabs']:
    M['glass_' + n] = material('glass_' + n, TINT.get(n, COL['paint']), 0.2, 0, 0.12)
    M['glass_' + n].node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0.16
def docked(n, s):
    cx, cy = s['x'] + s['w'] / 2 - W / 2, H / 2 - s['y'] - s['h'] / 2
    return loft('slab_' + n, [([(x + cx, y + cy) for x, y in ring], z) for ring, z in slab(s['w'], s['h'], 5, -8, 0, 1.6)], M['glass_' + n], 25)
part('slabs', *[docked(n, s) for n, s in L['slabs'].items()])
part('contacts', *[box(f'contact{i}', x - w/2 - W/2, x + w/2 - W/2, H/2 - y - h/2, H/2 - y + h/2, -8, -3.4, M['gold']) for i, (x, y, w, h) in enumerate(L['contacts'])])
def turned(name, rings, mat): return loft(name, [(circle(r, 128), z) for r, z in rings], mat, 40, cap=False)
R = d['r']
part('disc', loft('discback', [(circle(R, 128), 0), (circle(R, 128), .5)], M['black'], 20),
     turned('discring', [(R + 4, 0), (R + 4, 5), (R + 3, 6.4), (R + 1, 6.4), (R, 5), (R, 0)], M['ringsteel']))
part('pad', frame('padframe', q['w'] + 5, q['h'] + 5, 3, 2.5, 3, 0.8, M['black']), box('padback', -q['w']/2, q['w']/2, -q['h']/2, q['h']/2, 0, 0.5, M['black']))
part('rec', frame('recframe', k['w'] + 6, k['h'] + 6, 6, 3, 2.4, 0.8, M['ringsteel']),
     loft('reckey', edge(lambda i: rounded(k['w'] - 2, k['h'] - 2, 4, i, 8), 0, 8, 2.2, 5), M['redglass'], 40))
def assemble():
    ink = printed()
    wear(M['tray'], '#5d6577', None, 0.05, 5, (W, H, -8))
    for n in L['slabs']: wear(M['glass_' + n], TINT.get(n, COL['paint']), ink, 0.015, 3, (W - 5, H - 5, 0), ('#465066', 1))
    put('tray', 'tray'); put('slabs', 'slabs'); put('contacts', 'contacts'); put('screen', 'screen', s['x'] + s['w'] / 2, s['y'] + s['h'] / 2)
    put('disc', 'disc', d['x'], d['y']); put('rec', 'rec', k['x'] + k['w'] / 2, k['y'] + k['h'] / 2)
    for i in range(6): put(f'pad{i}', 'pad', q['x'] + i * q['step'] + q['w'] / 2, q['y'] + q['h'] / 2)
