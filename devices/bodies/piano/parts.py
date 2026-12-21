# FELT PIANO: a lacquered upright front by Casa Lumen. An open window with a brass rim onto the gilded cast plate (strings, felt strip,
# dampers and hammers are drawn live, not here) and a keyboard of ivory and ebony in a dark well. Runs inside ../make.py
exec(compile((HERE.parent / 'lumen.py').read_text(encoding='utf-8'), 'lumen.py', 'exec'))
K, WN = L['keys'], L['window']
M['ebony'] = material('ebony', '#17100d', 0.22, 0, 0.7); M['plate'] = material('plate', '#b48a43', 0.42, 1); M['felt'] = material('felt', '#3a1418', 0.9)
NW = 7 * K['octaves'] + 1; ww = K['w'] / NW
# the window: a brass rim, a dark pit, and in it the cast plate with its round holes and the pin block at the top
part('window', rim(lambda i: rounded(WN['w'] + 14, WN['h'] + 14, 8, i, 12)), flat(rounded(WN['w'] + 1, WN['h'] + 1, 4)))
part('plate', loft('plate', soft(WN['w'] - 8, WN['h'] - 8, 5, 0, 2.2, 1, 3), M['plate'], 60))
part('hole', loft('hole', [(circle(9, 48), 2.3), (circle(9, 48), 2.6)], M['pit'], 20), loft('holerim', edge(lambda i: circle(10.5 - i, 48), 2, 3.2, .8, 2), M['plate'], 30, cap=False))
part('block', loft('block', soft(WN['w'] - 20, 12, 3, 0, 3.4, 1, 3), M['wood'], 60))
part('pin', loft('pin', edge(lambda i: circle(1.4 - i * .3, 16), 0, 2.6, .5, 2), M['satin'], 20))
# the keyboard: a well with a felt strip along its back, ivory keys, ebony sharps standing higher
part('well', rim(lambda i: rounded(K['w'] + 18, K['h'] + 18, 8, i, 12)), flat(rounded(K['w'] + 6, K['h'] + 6, 4)))
part('strip', box('strip', -K['w'] / 2, K['w'] / 2, -2.5, 2.5, 0, 1.2, M['felt']))
part('white', loft('white', soft(ww - 2, K['h'] - 2, 2.5, 0, K['lift'], 1.6, 4), M['ivory'], 60))
part('black', loft('black', soft(ww * .58, K['bh'], 2, 0, K['lift'] + 6, 1.8, 4), M['ebony'], 60))
def assemble():
    stand()
    cx, cy = WN['x'] + WN['w'] / 2, WN['y'] + WN['h'] / 2
    put('window', 'window', cx, cy); put('plate', 'plate', cx, cy, .4); put('block', 'block', cx, WN['y'] + 12, 2.6)
    for i in range(5): put(f'hole{i}', 'hole', WN['x'] + 60 + i * (WN['w'] - 120) / 4, WN['y'] + WN['h'] * .56, .4)
    for i in range(44): put(f'pin{i}', 'pin', WN['x'] + 16 + i * (WN['w'] - 32) / 43, WN['y'] + 10 + (i % 2) * 4, 6)
    put('well', 'well', K['x'] + K['w'] / 2, K['y'] + K['h'] / 2); put('strip', 'strip', K['x'] + K['w'] / 2, K['y'] - 1, .4)
    for i in range(NW): put(f'white{i}', 'white', K['x'] + (i + .5) * ww, K['y'] + K['h'] / 2, .4)
    for o in range(K['octaves']):
        for j in (0, 1, 3, 4, 5): put(f'black{o}_{j}', 'black', K['x'] + (o * 7 + j + 1) * ww, K['y'] + K['bh'] / 2, .4)
