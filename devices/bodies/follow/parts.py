# VOLUME FOLLOWER: a paper strip running between two rollers. Runs inside ../make.py
exec(compile((HERE.parent / 'institut.py').read_text(encoding='utf-8'), 'institut.py', 'exec'))
s = L['paper']; M['sheet'] = material('sheet', '#f1ead6', 0.8)
part('window', frame('windowframe', s['w'] + 42, s['h'] + 18, 7, 5, 7, 2, M['satin']), box('windowback', -s['w']/2 - 18, s['w']/2 + 18, -s['h']/2 - 6, s['h']/2 + 6, 0, .3, M['black']), box('sheet', -s['w']/2 - 8, s['w']/2 + 8, -s['h']/2, s['h']/2, .3, .8, M['sheet']))
part('roller', pipe('roller', 8, s['h'] + 6, M['grey'], 24)); part('cuff', pipe('cuff', 8.6, 7, M['metal']))

def assemble():
    stand(); cx, cy = s['x'] + s['w'] / 2, s['y'] + s['h'] / 2
    put('window', 'window', cx, cy)
    for i, side in enumerate((-1, 1)):
        x = cx + side * (s['w'] / 2 + 8)
        put(f'roller{i}', 'roller', x, cy, 1)
        for j, e in enumerate((-1, 1)): put(f'cuff{i}{j}', 'cuff', x, cy + e * (s['h'] / 2 - 4), 1)
