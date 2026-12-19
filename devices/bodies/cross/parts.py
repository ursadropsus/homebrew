# CROSSFADER: one long slot, and a square key with an iron letter at each end. Runs inside ../make.py
exec(compile((HERE.parent / 'grundwerk.py').read_text(encoding='utf-8'), 'grundwerk.py', 'exec'))
F, Z = L['kinds']['fader'], L['keylift']; slot = F['travel'] + 20
M['key'] = material('key', COL['key'], .45, 0, .2); M['letter'] = material('letter', '#e9dfc0', .5)
part('slot', frame('slotframe', slot + 8, 14, 4, 3.5, 2.2, .8, M['satin']), box('slothole', -slot / 2, slot / 2, -4, 4, 0, .4, M['black']))
for q in L['keys']:
    part('key' + q['side'], frame('keyframe', q['w'] + 6, q['h'] + 6, 5, 3, 2.4, .8, M['satin']), loft('key', slab(q['w'] - 2, q['h'] - 2, 4, 0, Z, 2), M['key'], 25))
    polys, q['long'] = lettering.text(q['side'], MAKER['display'], 20)[:2]
    part('letter' + q['side'], *raised('letter' + q['side'], polys, 2, .5, M['letter']))
def assemble():
    stand(); f = next(k for k in L['knobs'] if k['id'] == 'fade'); put('slot', 'slot', f['x'], f['y'])
    for q in L['keys']:
        x, y = q['x'] + q['w'] / 2, q['y'] + q['h'] / 2
        put('key' + q['side'], 'key' + q['side'], x, y); put('letter' + q['side'], 'letter' + q['side'], x - q['long'] / 2, y + 10, Z)
