# What all modules by Rattle & Son share: a tin box painted twice, a riveted patch, masking tape, odd screws. Run by their parts.py
M['tape'] = material('tape', '#e2d3a4', 0.85); M['tin'] = material('tin', '#a7a598', 0.42, 1); M['pit'] = material('pit', '#15120f', 0.6)
part('body', loft('body', edge(lambda i: rounded(W, H, L['corner'], i), -D, 0, 5, 6), M['paint']))
part('rivet', loft('rivet', [(circle(2.8 * math.cos(a), 24), 1.4 + 1.8 * math.sin(a)) for a in [math.radians(88 * i / 6) for i in range(7)]], M['tin'], 80))
def torn(w, h):                        # a strip of tape, torn off at both ends
    side = lambda x, way: [(x + way * (2.2 if i % 2 else 0) + way * math.sin(i * 2.3), h / 2 * way - way * h * i / 7) for i in range(8)]
    return side(w / 2, 1) + side(-w / 2, -1)
for i, t in enumerate(L.get('tapes', [])): part(f'tape{i}', loft('tape', [(torn(*t['size'])[::-1], 0), (torn(*t['size'])[::-1], .7)], M['tape'], 20))
for i, q in enumerate(L.get('patches', [])): part(f'patch{i}', loft('patch', edge(lambda k: rounded(q['w'], q['h'], 3, k, 2), 0, 1.5, .6, 2), M['tin'], 25))
def turned(key, deg):
    for o in objs[key]: o.rotation_euler.z = math.radians(deg)
def stand():
    wear(M['paint'], COL['paint'], printed(), 0.12, 0, None, (COL['under'], 0)); put('body', 'body')
    for i, t in enumerate(L.get('tapes', [])): put(f'tape{i}', f'tape{i}', *t['at']); turned(f'tape{i}', t['turn'])
    for i, q in enumerate(L.get('patches', [])):
        put(f'patch{i}', f'patch{i}', q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
        for j, (a, b) in enumerate(((7, 7), (q['w'] - 7, 7), (7, q['h'] - 7), (q['w'] - 7, q['h'] - 7))): put(f'rivet{i}{j}', 'rivet', q['x'] + a, q['y'] + b)
