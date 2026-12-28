# HARMONIZER: a stage microphone from the fifties stands in the front: a pill of violet velvet behind chrome ribs, three bars down its middle. Beside it a wide smoked window,
# where the page draws the voices. The light in the velvet (it listens) is drawn live too. Runs inside ../make.py
exec(compile((HERE.parent / 'veloura.py').read_text(encoding='utf-8'), 'veloura.py', 'exec'))
Q, T = L['mic'], L['window']; mw, mh, HI = Q['w'], Q['h'], Q['up']; R0 = mw / 2
part('glass', frame('glassrim', T['w'] + 12, T['h'] + 12, 8, 5, 2.6, 1, M['chrome']), box('glasspit', -T['w'] / 2 - 2, T['w'] / 2 + 2, -T['h'] / 2 - 2, T['h'] / 2 + 2, -.5, .2, M['black']))
def inside(x, y):                        # how far a place is from the pill's edge, 0 at the edge .. 1 in the middle
    e = max(0, abs(y) - (mh / 2 - R0)); return max(0, 1 - math.hypot(x, e) / R0)
def high(x, y): k = 1 - inside(x, y); return HI * math.sqrt(max(0, 1 - k ** 2.6))
def pill(d, n=20): return rounded(mw - 2 * d, mh - 2 * d, R0 - d, 0, n)
# the velvet behind: the same swelling, a little lower
part('velvet', loft('velvet', [(pill(R0 * (1 - math.cos(a)) * .985), (HI - 6) * math.sin(a) ** .9 if a else 0) for a in [math.pi / 2 * i / 16 for i in range(17)]], M['velvet'], 70))
def bar(name, pts, r, flat=1, n=10):     # a rod along points (px, z up), its cross-section turned across the way it goes
    v, f = [], []
    for i, p in enumerate(pts):
        a, b = Vector(pts[max(0, i - 1)]), Vector(pts[min(len(pts) - 1, i + 1)]); d = (b - a).normalized(); s = d.cross(Vector((0, 0, 1))); s = s.normalized() if s.length > 1e-4 else Vector((1, 0, 0)); u = s.cross(d)
        for k in range(n): t = math.tau * k / n; q = Vector(p) + s * (r * math.cos(t)) + u * (r * flat * math.sin(t)); v.append((q.x * U, q.y * U, q.z * U))
    for i in range(len(pts) - 1):
        for k in range(n): f.append((i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k))
    return mesh(name, v, f, M['chrome'], 70)
ribs = []
for i in range(Q['ribs']):
    y = (mh / 2 - 13) * (1 - 2 * i / (Q['ribs'] - 1)); e = max(0, abs(y) - (mh / 2 - R0)); w = math.sqrt(max(1, R0 ** 2 - e ** 2)) - 3
    ribs.append(bar(f'rib{i}', [(w * math.sin(a), y, high(w * math.sin(a), y) - 1) for a in [math.pi / 2 * (k / 14 - 1) for k in range(29)]], 2.3, 1.1))
part('ribs', *ribs)
part('bars', *[bar(f'bar{x}', [(x, (mh / 2 - 7) * math.sin(a), high(x, (mh / 2 - 7) * math.sin(a)) + 1.6) for a in [math.pi / 2 * (k / 20 - 1) for k in range(41)]], r, .8) for x, r in ((-13, 2.6), (0, 4.6), (13, 2.6))])
ring = [(0, 0), (0, 7), (1, 9.5), (3, 10.6), (6, 10.4), (8, 8.5), (8.5, 0)]
part('collar', loft('collar', [(rounded(mw + 12 - 2 * i, mh + 12 - 2 * i, R0 + 6 - i, 0, 24), z) for i, z in ring], M['chrome'], 60, cap=False))
part('foot', loft('foot', edge(lambda i: rounded(46, 20, 6, i, 8), 0, 9, 2.5, 5), M['chrome'], 60), *[box(f'groove{x}', x - .7, x + .7, -7, 7, 8.6, 9.3, M['black']) for x in (-12, -6, 0, 6, 12)])
part('sill', frame('sill', L['holdkey']['w'] + 8, L['holdkey']['h'] + 8, 5, 3.5, 2, .8, M['black']))
M['frost'] = material('frost', '#e8e2f2', 0.42, 0, 0.5)
part('holdkey', loft('holdkey', edge(lambda i: rounded(L['holdkey']['w'], L['holdkey']['h'], 4, i, 8), 0, 4, 1.8, 4), M['frost'], 40))
def assemble():
    stand(); put('glass', 'glass', T['x'] + T['w'] / 2, T['y'] + T['h'] / 2)
    for name in ('collar', 'velvet', 'ribs', 'bars'): put(name, name, Q['x'], Q['y'])
    put('foot', 'foot', Q['x'], Q['y'] + mh / 2 + 17); K_ = L['holdkey']; put('sill', 'sill', K_['x'], K_['y']); put('holdkey', 'holdkey', K_['x'], K_['y'])
