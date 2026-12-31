# PINBALL: a sunk table with tin walls, bottle caps for bumpers, two flippers, a ball and a plunger. Runs inside ../make.py
exec(compile((HERE.parent / 'rattle.py').read_text(encoding='utf-8'), 'rattle.py', 'exec'))
g, t, s = L['board'], L['tray'], L['sheet']
M['field'] = material('field', COL['field'], 0.5, 0, 0.35); M['ray'] = material('ray', COL['ray'], 0.5, 0, 0.35); M['wood'] = material('wood', '#c99a5b', 0.5, 0, 0.3)
M['steel'] = material('steel', '#59554c', 0.4, 1); M['chrome'] = material('chrome', '#e8eaee', 0.12, 1); M['rubber'] = material('rubber', '#c93a28', 0.55, 0, 0.2)
def local(q): return [(x - W / 2, H / 2 - y) for x, y in q]
def up(q): return q if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(q, q[1:] + q[:1])) > 0 else q[::-1]
hole = lambda w, h: frame('tableframe', w + 14, h + 14, 12, 7, 8, 2, M['steel'])
part('table', hole(g['w'], g['h']), box('floor', -g['w']/2, g['w']/2, -g['h']/2, g['h']/2, 0, .4, M['field']))
part('rays', *[loft('ray', [(up(local(q)), .3), (up(local(q)), .6)], M['ray'], 20) for q in L['field']['rays']], loft('star', [([(x + L['field']['star'][0] - W/2, y + H/2 - L['field']['star'][1]) for x, y in circle(L['field']['star'][2], 64)], z) for z in (.3, .6)], M['ray'], 20))
def strip(a, b, thick=2.2, high=11):    # one straight piece of a tin wall, rounded at its ends
    ax, ay, bx, by = a[0] + g['x'] - W/2, H/2 - a[1] - g['y'], b[0] + g['x'] - W/2, H/2 - b[1] - g['y']; d = math.atan2(by - ay, bx - ax)
    pts = lambda r: [(bx + r * math.cos(d - math.pi/2 + math.pi * k / 8), by + r * math.sin(d - math.pi/2 + math.pi * k / 8)) for k in range(9)] + [(ax + r * math.cos(d + math.pi/2 + math.pi * k / 8), ay + r * math.sin(d + math.pi/2 + math.pi * k / 8)) for k in range(9)]
    return loft('wall', [(pts(thick), 0), (pts(thick), high - 1), (pts(thick - .8), high)], M['tin'], 30)
part('walls', *[strip(a, b) for path in L['walls'] for a, b in zip(path, path[1:])])
part('groove', box('groove', 342 + g['x'] + 11 - W/2, 342 + g['x'] + 19 - W/2, H/2 - g['y'] - g['h'], H/2 - g['y'] - 200, .4, .7, M['pit']))
part('tray', frame('trayframe', t['w'] + 8, t['h'] + 8, 9, 4, 4, 1.2, M['steel']), box('trayback', -t['w']/2, t['w']/2, -t['h']/2, t['h']/2, 0, .4, M['pit']))
q = L['screen']; part('score', frame('scoreframe', q['w'] + 8, q['h'] + 8, 5, 4, 4, 1.2, M['steel']), box('scoreback', -q['w']/2, q['w']/2, -q['h']/2, q['h']/2, 0, .4, M['pit']))
for b in L['buttons']:
    M['b_' + b['id']] = material('b_' + b['id'], COL[b['color']], 0.5, 0, 0.25)
    part('b_' + b['id'], frame('keyframe', b['w'] + 6, b['h'] + 6, 5, 3, 2, .6, M['tin']), loft('key', edge(lambda i, b=b: rounded(b['w'], b['h'], 4, i, 6), 0, 6, 2.2, 5), M['b_' + b['id']], 50))
for i, c in enumerate(L['caps']):       # a bottle cap: a fluted skirt, a pressed ring, paint on top
    M[f'cap{i}'] = material(f'cap{i}', c, 0.32, 0.15 if i < 5 else 0.9, 0.5)
    part(f'cap{i}', loft('skirt', edge(lambda k: fluted(18 - k, 1.6, 21, 252), 0, 9, 3, 6), M['tin'], 40), loft('top', [(circle(15.2, 96), 7), (circle(15, 96), 10), (circle(13.6, 96), 11), (circle(12.4, 96), 10.2), (circle(11, 96), 10.2)], M[f'cap{i}'], 60))
def flipper(way):                       # its pivot is at 0, 0; it lies level
    def o(k): return [(way * (56 + (6 - k) * math.sin(a)), (6 - k) * math.cos(a)) for a in [math.pi * j / 10 for j in range(11)]] + [(way * (-(9 - k) * math.sin(a)), -(9 - k) * math.cos(a)) for a in [math.pi * j / 10 for j in range(11)]]
    fix = lambda k: up(o(k))
    return loft('rubber', edge(lambda k: fix(k), 1, 10, 2, 4), M['rubber'], 50), loft('flip', [(fix(2.2), 9.6), (fix(2.2), 11), (fix(3), 11.6)], M['white'], 50), loft('pin', edge(lambda k: circle(3.4 - k, 32), 11, 13.4, 1, 4), M['chrome'], 60)
part('left0', *flipper(1)); part('right0', *flipper(-1))
part('ball0', loft('ball', [(circle(8 * math.cos(a), 64), 8 + 8 * math.sin(a)) for a in [math.radians(-88 + 8 * k) for k in range(23)]], M['chrome'], 80))
part('plunger0', box('rod', -2.2, 2.2, -34, 4, 4, 7, M['chrome']), loft('tip', edge(lambda i: rounded(20, 7, 3, i, 6), 2, 11, 2, 4), M['rubber'], 40))
def assemble():
    stand(); mx, my = g['x'] + g['w'] / 2, g['y'] + g['h'] / 2
    put('table', 'table', mx, my); put('rays', 'rays'); put('groove', 'groove'); put('walls', 'walls')
    put('tray', 'tray', t['x'] + t['w'] / 2, t['y'] + t['h'] / 2); put('score', 'score', q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
    for b in L['buttons']: put('b_' + b['id'], 'b_' + b['id'], b['x'] + b['w'] / 2, b['y'] + b['h'] / 2)
    show = bool(ONLY & {'thumb', 'sketch'})      # in the list's picture and the drawing everything stands where it plays
    at = lambda x, y: (g['x'] + x, g['y'] + y)
    for i, p in enumerate(s['cap']): put(f'cap{i}', f'cap{i}', *(at(*((95, 225), (230, 300), (60, 130), (250, 170), (150, 110), (165, 200))[i]) if show else p))
    for name, p, spot, turn in (('left0', s['left'][0], (104, 462), -28), ('right0', s['right'][0], (238, 462), 28), ('ball0', s['ball'][0], (190, 375), 0), ('plunger0', s['plunger'][0], (357, 500), 0)):
        put(name, name, *(at(*spot) if show else p))
        if show: turned(name, turn)
