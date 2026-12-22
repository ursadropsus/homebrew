# SINGER: a typed strip of paper in a steel frame, an X-ray plate, a red key. Runs inside ../make.py
exec(compile((HERE.parent / 'institut.py').read_text(encoding='utf-8'), 'institut.py', 'exec'))
s, x, k = L['paper'], L['xray'], L['speak']; M['sheet'] = material('sheet', '#f1ead6', 0.8)
part('window', frame('windowframe', s['w'] + 16, s['h'] + 16, 6, 5, 6, 2, M['satin']), box('sheet', -s['w']/2 - 3, s['w']/2 + 3, -s['h']/2 - 3, s['h']/2 + 3, 0, .8, M['sheet']))
part('plate', frame('plateframe', x['w'] + 18, x['h'] + 18, 8, 6, 8, 2, M['grey']), box('plateback', -x['w']/2 - 3, x['w']/2 + 3, -x['h']/2 - 3, x['h']/2 + 3, 0, .8, M['black']))
part('well', loft('well', plate(k['w'] + 8, k['h'] + 8, 7, 0, 1.6, 0.8), M['black']))
part('speak', loft('speakkey', plate(k['w'], k['h'], 5, 1, 10, 2.5), M['red'] if 'red' in M else material('keyred', COL['red'], 0.32, 0, 1)))

def assemble():
    stand(); mid = lambda q: (q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
    put('window', 'window', *mid(s)); put('plate', 'plate', *mid(x)); put('well', 'well', *mid(k)); put('speak', 'speak', *mid(k))
