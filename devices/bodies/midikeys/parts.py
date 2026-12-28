# MIDI KEYBOARD: a white controller keyboard with wooden ends: keys, wheels, pads, buttons, knobs over sliders. Runs inside ../make.py
exec(compile((HERE.parent / 'kleinkram.py').read_text(encoding='utf-8'), 'kleinkram.py', 'exec'))
B = L['board']; KEY = B['keys']
for n, a in dict(wood=(.55, 0, .2), ivory=(.28, 0, .5), ebony=(.3, 0, .5), pad=(.6, 0, .15), trim=(.5, 0, .15), cap=(.32, 0, .5)).items(): M[n] = material(n, COL[n], *a)
M['notes'] = material('notes', '#e0a02c', .24, 1); S = .62
part('jack', loft('jacknut', edge(lambda i: hexagon((15 - i) * S), 0, 4, 1, 3), M['satin'], 30), loft('jackring', edge(lambda i: circle(9.8 * S - i, 48), 3, 6.6, 1, 4), M['metal']), loft('jackhole', [(circle(4.7, 48), 6.5), (circle(4.6, 48), 6.8)], M['black']))
part('jacknote', loft('notenut', edge(lambda i: circle(14.6 * S - i, 64), 0, 4.6, 1.4, 4), M['notes'], 50), loft('notering', edge(lambda i: circle(10.4 * S - i, 48), 3, 6.6, 1, 4), M['notes'], 50), loft('notehole', [(circle(4.7, 48), 6.5), (circle(4.6, 48), 6.8)], M['black']))
part('end', loft('end', edge(lambda i: rounded(11, H - 2, 5, i, 8), -D, 7, 3, 6), M['wood'], 50))
# the keys: a dark bed, 36 white ones, 25 black ones
wide = KEY['w'] / 36; BK = [1, 3, 6, 8, 10]; whites = [n for n in range(KEY['n']) if n % 12 not in BK]
part('bed', loft('bed', edge(lambda i: rounded(KEY['w'] + 8, KEY['h'] + 6, 4, i, 6), -1, 1.2, .8, 3), M['pit'], 40))
part('white', loft('white', edge(lambda i: rounded(wide - 1.6, KEY['h'], 2.6, i, 6), 0, 6, 1.6, 5), M['ivory'], 50))
part('dark', loft('dark', edge(lambda i: rounded(wide * .56, KEY['h'] * .62, 2, i, 6), 4, 14, 2.4, 5), M['ebony'], 50))
part('pad', loft('padrim', edge(lambda i: rounded(B['pw'] + 5, B['ph'] + 5, 6, i, 8), -1, 1.4, .8, 3), M['trim'], 40), loft('padtop', edge(lambda i: rounded(B['pw'], B['ph'], 4, i, 8), 0, 6, 2.4, 6), M['pad'], 50))
part('button', loft('buttonrim', edge(lambda i: rounded(B['bw'] + 4, B['bh'] + 4, 5, i, 8), -1, 1.2, .8, 3), M['trim'], 40), loft('buttontop', edge(lambda i: rounded(B['bw'], B['bh'], 3.4, i, 8), 0, 5, 1.6, 4), M['cap'], 50))
def turner(name, r, h, mat): part(name, loft(name + 'skirt', edge(lambda i: circle(r + 3 - i, 64), -1, 1.6, .8, 3), M['trim'], 40), loft(name + 'top', edge(lambda i: circle(r - i, 72), 0, h, 2.2, 6), mat, 60))
turner('turn', 12, 12, M['cap']); turner('big', 17, 14, M['metal'])
a, b = B['slot']; part('slot', loft('slotrim', edge(lambda i: rounded(13, b - a + 12, 5, i, 8), -1, 1.1, .7, 3), M['trim'], 40), loft('slotpit', edge(lambda i: rounded(5, b - a + 4, 2.4, i, 6), 1, 1.6, .3, 2), M['pit'], 40))
part('fcap', loft('fcap', edge(lambda i: rounded(22, 14, 3, i, 6), 1.6, 12, 2.4, 5), M['cap'], 50), box('fline', -10, 10, -1, 1, 11.4, 12.5, M['white']))
a, b = B['slotw']; part('wheel', loft('wheelrim', edge(lambda i: rounded(28, b - a + 10, 6, i, 8), -1, 1.4, .8, 3), M['trim'], 40), loft('wheel', edge(lambda i: rounded(18, b - a, 4, i, 8), 0, 9, 7, 9), M['pad'], 60))
for i, (w, h) in enumerate(SIZES := sorted({(q['w'], q['h']) for q in L['keys']})): part(f'key{i}', *lampkey(w, h, L['keylift']))
def assemble():
    stand(); put('endl', 'end', 6.5, H / 2); put('endr', 'end', W - 6.5, H / 2); mid = KEY['y'] + KEY['h'] / 2; put('bed', 'bed', KEY['x'] + KEY['w'] / 2, mid)
    for i, n in enumerate(whites): put(f'white{i}', 'white', KEY['x'] + wide * (i + .5), mid)
    for n in range(KEY['n']):
        if n % 12 in BK: put(f'dark{n}', 'dark', KEY['x'] + wide * sum(q < n for q in whites), KEY['y'] + KEY['h'] * .31 + 1)
    for i, p in enumerate(B['pads']): put(f'pad{i}', 'pad', *p)
    for i, p in enumerate(B['buttons']): put(f'button{i}', 'button', *p)
    for i, p in enumerate(B['knobs']): put(f'turn{i}', 'turn', *p)
    for i, p in enumerate(B['sliders']): put(f'slot{i}', 'slot', *p); put(f'cap{i}', 'fcap', *p)
    for i, p in enumerate(B['wheels']): put(f'wheel{i}', 'wheel', *p)
    put('big', 'big', *B['dial'])
    for q in L['keys']: put('key_' + q['id'], f"key{SIZES.index((q['w'], q['h']))}", q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
