# What all toys by Pokko share: a puffy coloured shell on a white tray, windows, ball switches. Run by their parts.py
WHITE = '#fff4e4'
M['tray'] = material('tray', WHITE, 0.4, 0, 0.4); M['white'] = material('white', WHITE, 0.32, 0, 0.5)
M['dark'] = material('dark', COL['window'], 0.5)
soft = lambda w, h, r, z0, z1, cut, n=8: edge(lambda i: rounded(w, h, r, i, 20), z0, z1, cut, n)
part('tray', loft('tray', soft(W, H, L['corner'] + 3, -D, -13, 9), M['tray'], 70))
part('shell', loft('shell', soft(W - 6, H - 6, L['corner'], -18, 0, 11, 10), M['paint'], 70))
M['title'] = material('title', WHITE, 0.3, 0, 0.6)
part('title', *raised('title', lettering.text(L['title']['text'], {**MAKER['display'], **L['title'].get('style', {})}, L['title']['cap'])[0], 5, 1.5, M['title']))
def window(q, rim=6, r=14):                 # a dark opening with a soft white rim around it
    w, h = q['w'], q['h']
    return (loft('windowback', [(rounded(w + 2, h + 2, r, 0), 0), (rounded(w + 2, h + 2, r, 0), .5)], M['dark'], 20),
            loft('windowrim', [(rounded(w + 2 * rim, h + 2 * rim, r + rim, i, 16), z) for i, z in ((0, 0), (0, 2), (.6, 3.6), (1.8, 4.7), (rim / 2, 5.2), (rim - 1.8, 4.7), (rim - .6, 3.6), (rim, 2), (rim, 0))], M['white'], 70, cap=False))
# switches: a ball on a short stick in a white collar
if L.get('toggles'):
    part('togglenut', loft('togglering', [(circle(r, 64), z) for r, z in ((14, 0), (14, 2), (13, 4), (11, 5), (9, 4), (8, 1))], M['white'], 70, cap=False), loft('togglehole', [(circle(8.4, 48), .6), (circle(8.3, 48), 1)], M['dark']))
    ball = [(circle(7.6 * math.cos(a), 48), 17 + 7.6 * math.sin(a)) for a in [math.radians(-62 + 15 * k) for k in range(11)]]
    part('lever', loft('stick', [(circle(2.6, 32), -2), (circle(2.6, 32), 12)], M['metal']), loft('ball', ball, M[L['toggles'][0]['color']], 80))
def stand():
    wear(M['tray'], WHITE, None, 0.02, 5, (W, H, -13), ('#cbb79d', 0))
    wear(M['paint'], COL['paint'], printed(), 0.03, 11, (W - 6, H - 6, 0), (WHITE, 0))
    put('tray', 'tray'); put('shell', 'shell'); put('title', 'title', *L['title']['at'])
def place(key, q): put(key, key, q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
