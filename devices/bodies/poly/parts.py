# POLY SYNTH: ivory keys in a dark well, drawbars. Runs inside ../make.py
exec(compile((HERE.parent / 'lumen.py').read_text(encoding='utf-8'), 'lumen.py', 'exec'))
s, k = L['screen'], L['keys']; F = L['kinds']['fader']; slot = F['travel'] + 16
part('screen', rim(lambda i: rounded(s['w'] + 14, s['h'] + 14, 10, i, 12)), flat(rounded(s['w'] + 1, s['h'] + 1, 4)))
part('well', rim(lambda i: rounded(k['w'] + 20, k['h'] + 20, 9, i, 12)), flat(rounded(k['w'] + 8, k['h'] + 8, 4)))
part('key', loft('key', soft(k['w'] / k['n'] - 3, k['h'], 5, 0, k['lift'], 2.6, 5), M['ivory'], 60))
part('slot', frame('slotframe', 12, slot + 6, 4, 2.5, 1.8, .6, M['brass']), box('slothole', -3.5, 3.5, -slot / 2, slot / 2, 0, .4, M['pit']))
def assemble():
    stand(); put('screen', 'screen', s['x'] + s['w'] / 2, s['y'] + s['h'] / 2); put('well', 'well', k['x'] + k['w'] / 2, k['y'] + k['h'] / 2)
    for i in range(k['n']): put(f'key{i}', 'key', k['x'] + (i + .5) * k['w'] / k['n'], k['y'] + k['h'] / 2)
    for q in L['knobs']:
        if q['kind'] == 'fader': put('slot_' + q['id'], 'slot', q['x'], q['y'])
