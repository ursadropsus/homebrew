# What all modules by Grundwerk share: a heavy casting, a bolted plate, raised iron letters, a needle meter. Run by their parts.py
b = L['badge']
M['plate'] = material('plate', COL['paint'], 0.5); M['badge'] = material('badge', COL['paint'], 0.4); M['dial'] = material('dial', '#e9dfc0', 0.7)
def slab(w, h, r, z0, z1, cut):          # a block with straight-cut edges
    return edge(lambda i: rounded(w, h, r, i, 4), z0, z1, cut, 1)
part('casting', loft('casting', slab(W, H, L['corner'], -D, -9, 6), M['paint'], 25))
part('plate', loft('plate', slab(W - 10, H - 10, 5, -9, 0, 2.5), M['plate'], 25))
part('bolt', loft('boltwasher', edge(lambda i: circle(10.5 - i, 64), 0, 1.8, 0.7, 2), M['metal']), loft('bolthead', edge(lambda i: hexagon(8.4 - i), 1.6, 8, 1.4, 3), M['satin'], 25))
part('badge', *raised('badge', lettering.text(b['text'], MAKER['display'], b['cap'])[0], b['z'], 0.7, M['badge']))
if 'meter' in L:
    m = L['meter']
    part('meter', frame('meterframe', m['w'] + 14, m['h'] + 14, 6, 7, 8, 2, M['black']), box('dial', -m['w']/2 - 1, m['w']/2 + 1, -m['h']/2 - 1, m['h']/2 + 1, 0, 0.6, M['dial']))

def stand():
    wear(M['paint'], COL['paint'], None, 0.4, 13, (W, H, -9))
    wear(M['plate'], COL['paint'], printed(), 0.32, 11, (W - 10, H - 10, 0))
    wear(M['badge'], MAKER['colors']['accent'], None, 0.1, 0.9)
    put('casting', 'casting'); put('plate', 'plate')
    for i, (x, y) in enumerate(L['bolts']):
        put(f'bolt{i}', 'bolt', x, y)
        for o in objs[f'bolt{i}']: o.rotation_euler.z = [0.3, 1.0, 0.7, 0.1][i]
    if 'meter' in L: put('meter', 'meter', m['x'] + m['w'] / 2, m['y'] + m['h'] / 2)
    put('badge', 'badge', *b['at'])
