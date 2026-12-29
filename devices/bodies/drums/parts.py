# DRUMS: gum step keys in a dark window, a round pad per drum, a face, a small window for the picked drum. Runs inside ../make.py
exec(compile((HERE.parent / 'pokko.py').read_text(encoding='utf-8'), 'pokko.py', 'exec'))
g, s = L['grid'], L['screen']
part('grid', *window({'w': g['w'], 'h': g['h']}, 6, 16)); part('screen', *window(s, 5, 18)); part('edit', *window(L['edit'], 5, 14))
for name, c in (('key', COL['key']), ('beat', COL['beat'])):
    M[name] = material(name, c, 0.5, 0, 0.25)
    part(name, loft(name, soft(g['step'] - 5, g['row'] - 5, 7, 0, g['lift'], 2.4, 5), M[name], 70))
for i, c in enumerate(L['rows']):
    M[f'pad{i}'] = material(f'pad{i}', c, 0.35, 0, 0.5)
    part(f'pad{i}', loft(f'pad{i}', edge(lambda k: circle(g['pad'] - k, 64), 0, 8, 6, 8), M[f'pad{i}'], 70))
# a small socket per drum, its ring in the drum's colour
for i in range(len(L['rows'])):
    part(f'way{i}', loft('waynut', edge(lambda k: hexagon(12.4 - k), 0, 3.4, 1.1, 3), M['satin'], 30), loft('wayring', edge(lambda k: circle(10.2 - k, 48), 2.6, 8, 1.6, 5), M[f'pad{i}'], 70), loft('wayhole', [(circle(6, 48), 7.9), (circle(5.9, 48), 8.3)], M['black']))
for q in L['buttons']:
    M['b_' + q['id']] = material('b_' + q['id'], COL[q['color']], 0.4, 0, 0.5)
    part('b_' + q['id'], loft('button', soft(q['w'], q['h'], q['h'] / 2 - .5, 0, 7, 4.5, 7), M['b_' + q['id']], 70))

def assemble():
    stand(); place('grid', g); place('screen', s); place('edit', L['edit'])
    for r in range(6):
        y = g['top'] + r * g['row']
        put(f'p{r}', f'pad{r}', g['padx'], y)
        for c in range(16): put(f'k{r}_{c}', 'beat' if c % 4 == 0 else 'key', g['left'] + (c + .5) * g['step'], y)
    for q in L['buttons']: place('b_' + q['id'], q)
