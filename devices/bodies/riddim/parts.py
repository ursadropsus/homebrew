# RIDDIM SECTION: four speaker boxes, one per player, stacked on a mixing desk. Runs inside ../make.py
exec(compile((HERE.parent / 'nightjar.py').read_text(encoding='utf-8'), 'nightjar.py', 'exec'))
b = L['boxes'][0]; M['board'] = material('board', '#17211e', .7)
part('box', frame('box', b['w'], b['h'], 6, 7, 13, 2, M['mustard']), loft('board', [(rounded(b['w'] - 4, b['h'] - 4, 5), 0), (rounded(b['w'] - 4, b['h'] - 4, 5), .8)], M['board'], 20))
for r in sorted({c['r'] for c in L['cones'] if c['kind'] == 'cone'}): cone(f'cone{r}', r)
for i, c in enumerate(L['cones']):
    if c['kind'] == 'dome':
        r = c['r']; part('dome', turned('plate', [(r + 3, 0), (r + 3, 5), (r + 2, 6), (r * .72, 6), (r * .62, 2)], M['satin']), loft('silk', [(circle(r * .6 * math.cos(math.radians(9 * k)), 64), 2 + r * .4 * math.sin(math.radians(9 * k))) for k in range(10)], M['dust'], 80))
    if c['kind'] == 'horn':
        w, h = c['w'], c['h']; part('horn', loft('horn', [(rounded(w, h, 7), 0), (rounded(w, h, 7), 11), (rounded(w, h, 7, 1.5), 12.5), (rounded(w, h, 6, 6), 12.5)] + [(rounded((w - 12) * (1 - .82 * (k / 9) ** .8), (h - 12) * (1 - .72 * (k / 9) ** .8), 5), 12.5 - 11.5 * (k / 9) ** .7) for k in range(1, 10)], M['red'], 50, cap=False), box('throat', -14, 14, -9, 9, .85, 1.1, M['pit']))
s = L['screen']; part('screen', frame('rim', s['w'] + 8, s['h'] + 8, 5, 4, 3, 1, M['satin']), box('back', -s['w']/2, s['w']/2, -s['h']/2, s['h']/2, 0, .4, M['pit']))
for q in L['buttons']: M['b_' + q['id']] = material('b_' + q['id'], COL[q['color']], .4, 0, .4); part('b_' + q['id'], key(q['w'], q['h'], q['lift'], M['b_' + q['id']]))
def assemble():
    stand(); put('screen', 'screen', s['x'] + s['w'] / 2, s['y'] + s['h'] / 2)
    for i, q in enumerate(L['boxes']): put(f'box{i}', 'box', q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
    for i, c in enumerate(L['cones']):
        put(f'c{i}', f"cone{c['r']}" if c['kind'] == 'cone' else c['kind'], c['x'], c['y'])
        if c['kind'] == 'cone':
            for k in range(6): a = math.radians(60 * k + 30); put(f'bolt{i}{k}', 'bolt', c['x'] + (c['r'] + .5) * math.cos(a), c['y'] + (c['r'] + .5) * math.sin(a))
    for i, (x, y) in enumerate(((12, 12), (W - 12, 12), (12, H - 12), (W - 12, H - 12))): put(f'corner{i}', 'corner', x, y)
    for q in L['buttons']: put('b_' + q['id'], 'b_' + q['id'], q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
