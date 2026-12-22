# ETHIO JAZZ BAND: a small bandstand. Hand drums and a cymbal, a bass, an organ, three horns; in front of them the bars of a vibraphone. Runs inside ../make.py
exec(compile((HERE.parent / 'entoto.py').read_text(encoding='utf-8'), 'entoto.py', 'exec'))
for q in L['boxes']: part('stage_' + q['id'], *stage(q['w'], q['h']))
MAKE = {'skin': skin, 'cymbal': cymbal, 'bell': bell}
for q in L['moves']: part(f"{q['kind']}{q['r']}", *MAKE[q['kind']](q['r']))
S = L['strings']; w, h = S['w'], S['h']
part('bass', block('neck', w - 8, h, 1, 5, M['wood'], 4), *[box(f'fret{i}', -w/2 + 16 + i * 17, -w/2 + 17.4 + i * 17, -h/2 + 1, h/2 - 1, 5, 6, M['brass']) for i in range(6)])
part('magnet', block('magnet', 17, h + 8, 1, 6.6, M['ebony'], 4)); part('tail', block('tail', 9, h + 6, 1, 9, M['brass'], 3))
for i in range(4): part(f'string{i}', loft(f'string{i}', [(rounded(w - 10, 1.1 + .45 * i, .4, 0, 2), 7.4), (rounded(w - 10, .5 + .3 * i, .2, 0, 2), 8.2 + .2 * i)], M['steel'], 60))
o = L['organ']; kw = o['w'] / o['keys']
part('key', block('key', kw - 1.6, o['h'], 1, 7, M['ivory'], 2)); part('sharp', block('sharp', kw * .56, o['h'] * .58, 6, 12, M['ebony'], 2))
for i, c in enumerate(('wood', 'wood', 'ivory', 'ivory', 'ebony', 'ivory', 'red')): part(f'draw{i}', block('stem', 3, 26, 1, 4, M['steel'], 1, .5), block('cap', 13, 13, 4, 10, M[c], 3))
M['brassbar'] = material('brassbar', '#f2d488', .34, .55, .3)
for i, q in enumerate(L['bars']): part(f'bar{i}', block('bar', q['w'], q['h'], 7, 13.5, M['brassbar'], 4, 1.8))
x0 = L['bars'][0]['x']; x1 = L['bars'][-1]['x'] + 44
part('rail', block('rail', x1 - x0 + 8, 7, 0, 7, M['wood'], 3)); part('pit', loft('pit', [(rounded(x1 - x0 + 12, 94, 10), 0), (rounded(x1 - x0 + 12, 94, 10), .7)], M['felt'], 20)); part('nail', dome('nail', 2.4, 13.3, 1.8, M['steel'], 24))
s = L['screen']; part('screen', frame('rim', s['w'] + 8, s['h'] + 8, 7, 4, 3, 1, M['brass']), box('back', -s['w']/2, s['w']/2, -s['h']/2, s['h']/2, 0, .4, M['pit']))
for q in L['buttons']: M['b_' + q['id']] = material('b_' + q['id'], COL[q['color']], .35, 0, .5); part('b_' + q['id'], frame('ring', q['w'] + 5, q['h'] + 5, 10, 2.2, 3, .8, M['brass']), block('cap', q['w'], q['h'], 0, q['lift'], M['b_' + q['id']], 8, 2.2))
def assemble():
    stand(); put('screen', 'screen', s['x'] + s['w'] / 2, s['y'] + s['h'] / 2)
    for q in L['boxes']: put('stage_' + q['id'], 'stage_' + q['id'], q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
    for i, q in enumerate(L['moves']): put(f'move{i}', f"{q['kind']}{q['r']}", q['x'], q['y'])
    cx, cy = S['x'] + w / 2, S['y'] + h / 2; put('bass', 'bass', cx, cy); put('magnet', 'magnet', cx + 36, cy); put('tail', 'tail', cx + w / 2 - 8, cy)
    for i in range(4): put(f'string{i}', f'string{i}', cx, S['y'] + 7 + i * (h - 14) / 3)
    for i in range(o['keys']): put(f'key{i}', 'key', o['x'] + kw * (i + .5), o['y'] + o['h'] / 2)
    for i in (0, 1, 3, 4, 5, 7, 8): put(f'sharp{i}', 'sharp', o['x'] + kw * (i + 1), o['y'] + o['h'] * .29)
    for i in range(7): put(f'draw{i}', f'draw{i}', o['x'] + 24 + i * 22, o['y'] - 34 + (6, 0, 9, 3, 11, 5, 8)[i])
    put('pit', 'pit', (x0 + x1) / 2, 270)
    for d in (-24, 24): put(f'rail{d}', 'rail', (x0 + x1) / 2, 270 + d)
    for i, q in enumerate(L['bars']):
        put(f'bar{i}', f'bar{i}', q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
        for d in (-1, 1): put(f'nail{i}{d}', 'nail', q['x'] + q['w'] / 2, 270 + d * q['h'] * .34)
    for q in L['buttons']: put('b_' + q['id'], 'b_' + q['id'], q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
