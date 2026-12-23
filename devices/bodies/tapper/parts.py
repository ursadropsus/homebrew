# TAPPER: a display, one fat button in a steel ring, four small keys. The button's cap is a picture of its own, so it can go down. Runs inside ../make.py
exec(compile((HERE.parent / 'kleinkram.py').read_text(encoding='utf-8'), 'kleinkram.py', 'exec'))
BT, SC = L['button'], L['screen']; R = BT['r']
part('key', *lampkey(L['keys'][0]['w'], L['keys'][0]['h'], L['keylift']))
part('screen', frame('scrim', SC['w'] + 10, SC['h'] + 10, 5, 5, 4, 1.4, M['metal']), box('scrback', -SC['w']/2 - 1, SC['w']/2 + 1, -SC['h']/2 - 1, SC['h']/2 + 1, 0, .5, M['pit']))
part('collar', loft('collar', [(circle(r, 96), z) for r, z in ((R + 8, -.4), (R + 8, 3), (R + 6.4, 5), (R + 3.6, 5), (R + 2, 3), (R + 2, .4))], M['metal'], 50, cap=False), loft('well', [(circle(R + 2.4, 96), .2), (circle(R + 2.3, 96), .6)], M['pit']))
dome = [(R, 1), (R, BT['h'] - 5)] + [(R - 5 + 5 * math.cos(a), BT['h'] - 5 + 5 * math.sin(a)) for a in [math.radians(15 * k) for k in range(1, 7)]] + [(R * .7, BT['h'] - .5), (R * .4, BT['h'] - 1.3), (2, BT['h'] - 1.6)]
part('cap', loft('cap', [(circle(r, 128), z) for r, z in dome], M['button'], 60))
def assemble():
    stand(); put('screen', 'screen', SC['x'] + SC['w'] / 2, SC['y'] + SC['h'] / 2); put('collar', 'collar', BT['x'], BT['y']); put('cap', 'cap', BT['x'], BT['y'])
    for q in L['keys']: put('key_' + q['id'], 'key', q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
