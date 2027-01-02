# The MIXING DESK: a steel tray, a sheet of black glass in it, wells for keys, slots for faders. Runs inside ../make.py
M['glass'] = material('glass', COL['paint'], .2, 0, .12); M['glass'].node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .16
M['tray'] = material('tray', '#5d6577', .34, 1)
for n, c, rough, metal in (('dark', '#2c303b', .22, 0), ('hue', '#1fb4d6', .3, 0), ('steel', '#8b94a8', .28, 1), ('keycap', '#2a2f3b', .3, 0), ('keylit', '#2f4452', .3, 0)): M[n] = material(n, c, rough, metal, .4)
def slab(w, h, r, z0, z1, cut): return edge(lambda i: rounded(w, h, r, i, 4), z0, z1, cut, 2)
part('tray', loft('tray', slab(W, H, L['corner'], -D, -8, 3), M['tray'], 25)); part('glass', loft('glass', slab(W - 5, H - 5, 5, -8, 0, 1.6), M['glass'], 25))
S, F = L['strip'], L['fader']
def window(name, w, h, t=5): part(name, frame(name, w + 2 * t, h + 2 * t, 4, t, 2, .7, M['tray']), box(name + 'floor', -w/2, w/2, -h/2, h/2, 0, .3, M['black']))
def well(name, w, h): part(name, frame(name, w + 7, h + 7, 4, 3, 2.2, .8, M['black']), box(name + 'floor', -w/2 - .6, w/2 + .6, -h/2 - .6, h/2 + .6, 0, .3, M['black']))
for n, (x, y, w, h) in L['screens'].items(): window('scr_' + n, w, h)
window('scr_name', *S['name'][2:]); window('scr_meter', *S['meter'][2:], 2.5); well('well_small', *S['mute'][2:])
for n, (x, m) in L['busses'].items(): window('scr_' + n, *m[2:], 2.5)
for k in L['keys']: well('well_' + k[0], k[4], 30)
part('slot', frame('slotframe', 9, F['travel'] + 42, 4, 2.5, 1.6, .6, M['tray']), box('slothole', -2.4, 2.4, -F['travel']/2 - 18, F['travel']/2 + 18, 0, .4, M['black']))
# what moves: turned caps without their line (the page draws that), the fader's cap, a key up and a key that is on
Q = L['sprites']
part('dark', *knob('small', 'dark')[:2]); part('hue', *knob('small', 'hue')[:2]); part('fader', *knob('fader', 'steel')[1:])
for n in ('key', 'keylit'): part(n, loft(n, edge(lambda i: rounded(Q[n][2], Q[n][3], 2.5, i, 6), -6, 0, 2, 4), M['keycap' if n == 'key' else 'keylit'], 40))
def assemble():
    wear(M['tray'], '#5d6577', None, .05, 5, (W, H, -8)); wear(M['glass'], COL['paint'], printed(), .015, 3, (W - 5, H - 5, 0), ('#465066', 1))
    put('tray', 'tray'); put('glass', 'glass'); mid = F['low'] - F['travel'] / 2
    for n, (x, y, w, h) in L['screens'].items(): put('scr_' + n, 'scr_' + n, x + w / 2, y + h / 2)
    for k in L['keys']: put('well_' + k[0], 'well_' + k[0], k[2], k[3])
    for n, (x, m) in L['busses'].items(): put('slot_' + n, 'slot', x, mid); put('scr_' + n, 'scr_' + n, m[0] + m[2] / 2, m[1] + m[3] / 2)
    if VARIANT != 1:
        for i in range(S['n']):
            x = S['x'] + i * S['w']; put(f'slot{i}', 'slot', x + S['fader'], mid)
            for n in ('name', 'meter'): a = S[n]; put(f'scr_{n}{i}', 'scr_' + n, x + a[0] + a[2] / 2, a[1] + a[3] / 2)
            for n in ('mute', 'solo'): put(f'well_{n}{i}', 'well_small', x + S[n][0], S[n][1])
    for n in Q: put('s_' + n, n, Q[n][0], Q[n][1], {'key': 8, 'keylit': 3.5}.get(n, 0))
