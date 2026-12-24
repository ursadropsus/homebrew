# PHRASING: a wide window in brass where the page draws the tune as arcs, over two rows of knobs. For the pictures without a page the arcs are inlaid. Runs inside ../make.py
exec(compile((HERE.parent / 'lumen.py').read_text(encoding='utf-8'), 'lumen.py', 'exec'))
s = L['screen']; mid = lambda q: (q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
part('window', rim(lambda i: rounded(s['w'] + 14, s['h'] + 14, 12, i, 12)), flat(rounded(s['w'] + 1, s['h'] + 1, 6)))
# three phrases as the page draws them: [x, y] of every note, from the middle of the window
PHRASES = (((-126, 24), (-106, 14), (-86, 2), (-66, -6)), ((-36, -4), (-16, -20), (4, -6), (24, 4)), ((58, 14), (78, 4), (98, 24), (126, 16)))
def bow(pts, lift=26, n=28):
    (x0, y0), (x1, y1) = pts[0], pts[-1]; top = min(y for _, y in pts) - lift; return [((1-t)**2*x0 + 2*t*(1-t)*(x0+x1)/2 + t*t*x1, (1-t)**2*(y0-9) + 2*t*(1-t)*top + t*t*(y1-9)) for t in [i/n for i in range(n+1)]]
def strip(name, pts, r, mat, z):
    out = []
    for (a, b), (c, d) in zip(pts, pts[1:]):
        k = math.hypot(c-a, d-b) or 1; u, v = (d-b)/k*r, -(c-a)/k*r; out.append(loft(name, [([(a+u, -(b+v)), (c+u, -(d+v)), (c-u, -(d-v)), (a-u, -(b-v))][::-1], h) for h in (z, z+.6)], mat, 30))
    return out
part('tune', *[m for k, q in enumerate(PHRASES) for m in strip(f'bow{k}', bow(q), 1.3, M['brass'], .5)], *[loft('note', [([(x + a, -y + b) for a, b in rounded(15, 7, 3.4)], h) for h in (.5, 1.4)], M['ivory'], 30) for q in PHRASES for x, y in q])
def assemble():
    stand(); put('window', 'window', *mid(s))
    if ONLY & {'thumb', 'sketch'}: put('tune', 'tune', *mid(s))
