# FOOD: a steel bowl of pellets, one colour per kind of point. Runs inside ../make.py
exec(compile((HERE.parent / 'kleinkram.py').read_text(encoding='utf-8'), 'kleinkram.py', 'exec'))
B = L['bowl']; R = B['r']
part('key', *lampkey(L['keys'][0]['w'], L['keys'][0]['h'], L['keylift']))
part('bowl', loft('bowl', [(circle(r, 96), z) for r, z in ((R + 7, -.4), (R + 7, 4), (R + 5.4, 6), (R + 2.6, 6), (R + 1, 4), (R + 1, .4))], M['metal'], 50, cap=False), loft('well', [(circle(R + 1.6, 96), .2), (circle(R + 1.5, 96), .6)], M['pit']))
KINDS = 'abcd'
for k in KINDS: M['pellet_' + k] = material('pellet_' + k, COL['pellet_' + k], .35, 0, .5)
P = 5.6; ball = [(P * math.cos(a), P * math.sin(a)) for a in [math.radians(9 * k) for k in range(10)]] + [(.2, P)]
for k in KINDS: part('pellet_' + k, loft('pellet_' + k, [(circle(r, 40), z) for r, z in ball], M['pellet_' + k], 60))
# rings of them, then a few on top: always the same heap
HEAP = [(0, 0, 1)] + [(11.2 * math.cos(a), 11.2 * math.sin(a), 1) for a in [math.radians(60 * k + 8) for k in range(6)]] + [(19.6 * math.cos(a), 19.6 * math.sin(a), .6) for a in [math.radians(36 * k) for k in range(10)]] + [(6.4 * math.cos(a), 6.4 * math.sin(a), 8) for a in [math.radians(120 * k + 40) for k in range(3)]]
def assemble():
    stand(); put('bowl', 'bowl', B['x'], B['y'])
    for i, (x, y, z) in enumerate(HEAP):
        put(f'food{i}', 'pellet_' + KINDS[(i * 3 + i // 4) % 4], B['x'] + x, B['y'] + y)
        for o in objs[f'food{i}']: o.location.z += z * U
    for q in L['keys']: put('key_' + q['id'], 'key', q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
