# DISC PLAYER: a round window over the disc (the disc itself spins on the page), a screen, and two round keys. Runs inside ../make.py
exec(compile((HERE.parent / 'pokko.py').read_text(encoding='utf-8'), 'pokko.py', 'exec'))
q = L['disc']
part('disc', *window(q, 7, q['w'] / 2))
part('screen', *window(L['screen'], 6, 14))
M['key'] = material('key', COL['key'], 0.3, 0, 0.5)
for k in L['keys']:                 # a round key that stands a little proud, domed on top
    r = k['r']
    part('key_' + k['id'], loft('keywell', [(circle(r + 4, 64), z) for z in (0, 2)], M['dark'], 40),
         loft('key', [(circle(r, 64), 2), (circle(r, 64), 6)] + [(circle(r * (0.55 + 0.45 * math.cos(a)), 64), 6 + 3.5 * math.sin(a)) for a in [math.radians(9 * i) for i in range(1, 11)]], M['key'], 70))
def assemble():
    stand(); place('disc', q); place('screen', L['screen'])
    for k in L['keys']: put('key_' + k['id'], 'key_' + k['id'], k['x'], k['y'])
