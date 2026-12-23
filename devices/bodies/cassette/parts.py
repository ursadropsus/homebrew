# TAPE PLAYER: a dished aluminium reel in a dark well, a card in a steel frame, a window on the tape, and a shelf with the spines of the tapes. Runs inside ../make.py
exec(compile((HERE.parent / 'institut.py').read_text(encoding='utf-8'), 'institut.py', 'exec'))
c, s, f, q = L['card'], L['screen'], L['shelf'], L['reel']
M['sheet'] = material('sheet', '#f1ead6', 0.8); M['alu'] = material('alu', '#dfe1de', 0.3, 0.75); M['pale'] = material('pale', '#f0f1ec', 0.35, 0, 0.6)
part('card', frame('cardframe', c['w'] + 14, c['h'] + 14, 6, 5, 6, 2, M['satin']), box('cardsheet', -c['w']/2 - 3, c['w']/2 + 3, -c['h']/2 - 3, c['h']/2 + 3, 0, .8, M['sheet']))
part('screen', frame('screenframe', s['w'] + 14, s['h'] + 14, 6, 6, 9, 3, M['grey']), box('screenback', -s['w']/2 - 2, s['w']/2 + 2, -s['h']/2 - 2, s['h']/2 + 2, 0, .8, M['black']))
part('shelf', frame('shelfframe', f['w'] + 16, f['h'] + 14, 6, 6, 13, 3, M['grey']), box('shelfback', -f['w']/2 - 3, f['w']/2 + 3, -f['h']/2 - 3, f['h']/2 + 3, 0, .8, M['black']))
for i, hexcol in enumerate(L['spines']):       # a cassette in its case, seen from the side: the colour is its label
    M[f'spine{i}'] = material(f'spine{i}', hexcol, .5, 0, .5)
    part(f'spine{i}', loft(f'spinecase{i}', plate(f['w'] - 2, f['tall'], 2.4, 0, f['lift'], 1.2), M['black']), loft(f'spinelabel{i}', plate(f['w'] - 7, f['tall'] - 4, 1.4, 1, f['lift'] + .5, .4), M[f'spine{i}']))
r, h = q['r'], q['h']
part('reel', loft('reelwell', [(circle(r + 9, 160), 0), (circle(r + 9, 160), 1.5), (circle(r + 7, 160), 2.6), (circle(r + 3, 160), 2.6), (circle(r + 2, 160), .4)], M['grey'], 30),
     loft('reelrim', [(fluted(r, 1.1, 90, 720), 1), (fluted(r, 1.1, 90, 720), h - 2), (circle(r - 2, 720), h)], M['alu'], 25, cap=False),
     loft('reeltop', [(circle(r - 2, 160), h), (circle(r - 7, 160), h + .4), (circle(r - 12, 160), h - .8), (circle(r * .45, 160), h - 3.2), (circle(r * .3, 160), h - 3.4)], M['alu'], 60),
     loft('reelcap', [(circle(17, 96), h - 3.4), (circle(17, 96), h - .5), (circle(15.6, 96), h + .6), (circle(6, 96), h + .6)], M['grey'], 30), loft('reelbolt', edge(lambda i: hexagon(6 - i), h, h + 3, .8, 3), M['metal'], 30))
KEYS = {'red': material('keyred', COL['red'], 0.32, 0, 1), 'grey': M['grey'], 'pale': M['pale']}
for k in L['keys']: part('key_' + k['id'], loft('keywell', plate(k['w'] + 7, k['h'] + 7, 7, 0, 1.6, .8), M['black']), loft('key', plate(k['w'], k['h'], 5, 1, 10, 2.5), KEYS[k['color']]))
def assemble():
    stand(); mid = lambda o: (o['x'] + o['w'] / 2, o['y'] + o['h'] / 2)
    for name, o in (('card', c), ('screen', s), ('shelf', f)): put(name, name, *mid(o))
    for i in range(len(L['spines'])): put(f'spine{i}', f'spine{i}', f['x'] + f['w'] / 2, f['y'] + f['step'] * (i + .5))
    put('reel', 'reel', q['x'], q['y'])
    for k in L['keys']: put('key_' + k['id'], 'key_' + k['id'], *mid(k))
