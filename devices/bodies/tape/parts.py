# VOICE RECORDER: a glass disc on a turned steel ring, a red key of glass, six small windows for the takes. The disc itself turns on the page. Runs inside ../make.py
exec(compile((HERE.parent / 'vantis.py').read_text(encoding='utf-8'), 'vantis.py', 'exec'))
d, q, k = L['disc'], L['pads'], L['rec']
M['ringsteel'] = material('ringsteel', '#aab2c2', 0.22, 1); M['redglass'] = material('redglass', COL['red'], 0.16, 0, 0.9)
def turned(name, rings, mat): return loft(name, [(circle(r, 128), z) for r, z in rings], mat, 40, cap=False)
R = d['r']
part('disc', loft('discback', [(circle(R, 128), 0), (circle(R, 128), .5)], M['black'], 20),
     turned('discring', [(R + 4, 0), (R + 4, 5), (R + 3, 6.4), (R + 1, 6.4), (R, 5), (R, 0)], M['ringsteel']))
part('pad', frame('padframe', q['w'] + 5, q['h'] + 5, 3, 2.5, 3, 0.8, M['black']), box('padback', -q['w']/2, q['w']/2, -q['h']/2, q['h']/2, 0, 0.5, M['black']))
part('rec', frame('recframe', k['w'] + 8, k['h'] + 8, 7, 4, 2.4, 0.8, M['ringsteel']),
     loft('reckey', edge(lambda i: rounded(k['w'] - 2, k['h'] - 2, 5, i, 8), 0, 9, 2.4, 5), M['redglass'], 40))
def assemble():
    stand(); put('disc', 'disc', d['x'], d['y']); put('rec', 'rec', k['x'] + k['w'] / 2, k['y'] + k['h'] / 2)
    for i in range(6): put(f'pad{i}', 'pad', q['x'] + i * q['step'] + q['w'] / 2, q['y'] + q['h'] / 2)
