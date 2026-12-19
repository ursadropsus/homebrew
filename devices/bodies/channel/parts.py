# One channel of the mixer: a narrow steel strip, a slot, a small upright meter, white tape for the names. Runs inside ../make.py
M['dial'] = material('dial', '#e9dfc0', 0.7); M['tape'] = material('tape', '#d9d2bd', 0.75)
m, t, F = L['meter'], L['tape'], L['kinds']['fader']; slot = F['travel'] + 16
part('strip', loft('strip', edge(lambda i: rounded(W, H, L['corner'], i, 4), -D, 0, 2, 2), M['paint'], 25))
part('slot', frame('slotframe', 11, slot + 6, 4, 3, 2, .7, M['satin']), box('slothole', -3, 3, -slot / 2, slot / 2, 0, .4, M['black']))
part('meter', frame('meterframe', m['w'] + 6, m['h'] + 6, 3, 3, 4, 1.2, M['black']), box('dial', -m['w']/2 - .5, m['w']/2 + .5, -m['h']/2 - .5, m['h']/2 + .5, 0, .5, M['dial']))
part('tape', loft('tape', edge(lambda i: rounded(t['w'], t['h'], 1, i, 2), 0, .7, .3, 1), M['tape'], 20))
def assemble():
    wear(M['paint'], COL['paint'], printed(), .3, 7, (W, H, 0)); wear(M['tape'], '#d9d2bd', None, .2)
    put('strip', 'strip'); f = next(k for k in L['knobs'] if k['id'] == 'level'); put('slot', 'slot', f['x'], f['y'])
    for key, q in (('meter', m), ('tape', t)): put(key, key, q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
