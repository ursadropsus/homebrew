exec(compile((HERE.parent / 'harz.py').read_text(encoding='utf-8'), 'harz.py', 'exec'))
S_ = L['spiral']; cx, cy = here(S_['x'], S_['y'])
def wound(a=0, b=1, n=340): return [(cx + (S_['from'] + (S_['to'] - S_['from']) * t) * math.cos(math.pi / 2 - math.tau * S_['turns'] * t), cy + (S_['from'] + (S_['to'] - S_['from']) * t) * math.sin(math.pi / 2 - math.tau * S_['turns'] * t), S_['z']) for t in [a + (b - a) * k / n for k in range(n + 1)]]
part('spiral_off', tube('spiral_off', wound(), S_['r'], M['off'])); part('spiral_on', tube('spiral_on', wound(), S_['r'], M['on']))
part('tracks', *[track(f'track{k}', [(20 + k * 7, 262), (20 + k * 7, 190 - k * 5), (50 + k * 12, 160 - k * 9), (50 + k * 12, 46)]) for k in range(7)], *[chip(f'chip{k}', 118 + k * 11, 48) for k in range(5)], *[chip(f'chop{k}', 158, 172 + k * 12, 9, 7) for k in range(3)])
part('coils', coil('coil0', 24, 158, 15), coil('coil1', 161, 90, 15))
s = L['screen']; x, y = here(s['x'] + s['w'] / 2, s['y'] + s['h'] / 2)
pane = loft('pane', edge(lambda i: rounded(s['w'], s['h'], 4, i, 6), -8, .3, .4, 2), M['chip'], 40); rim = frame('panerim', s['w'] + 5, s['h'] + 5, 6, 2.6, 1.6, .6, M['steel_'])
for me in (pane, rim): me.transform(Matrix.Translation((x * U, y * U, 0)))
part('bar', pane, rim)
q = L['keys'][0]; part('key', *key(q['w'], q['h'], L['keylift']))
def assemble():
    cast(['tracks', 'coils', 'spiral_off', 'bar'])
    for q in L['keys']: put('key_' + q['id'], 'key', q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
    for k, name in (('l_board', 'board'), ('l_tracks', 'tracks'), ('l_coils', 'coils'), ('l_bar', 'bar'), ('spiral_on', 'spiral_on'), ('l_slab', 'slab')): put(k, name)      # once more, with its light on: a picture of its own (the page lets through as much of it as is left)
    if ONLY & {'thumb'}:
        for o in objs.pop('spiral_off'): bpy.data.objects.remove(o)
