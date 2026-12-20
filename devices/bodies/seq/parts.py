# SEQUENCER: a board of rubber keys, one row per note. Runs inside ../make.py
exec(compile((HERE.parent / 'depot.py').read_text(encoding='utf-8'), 'depot.py', 'exec'))
part('window', *opening(L['window'], 3, 3)); g = L['grid']; part('grid', *opening(g))
for n, c in (('step', COL['key']), ('beat', COL['beat'])): M[n] = material(n, c, .55); part(n, key(g['step'] - 4, g['row'] - 4, g['lift'], M[n], 3.5))
for q in L['buttons']: M['b_' + q['id']] = material('b_' + q['id'], COL[q['color']], .42, 0, .3); part('b_' + q['id'], key(q['w'], q['h'], q['lift'], M['b_' + q['id']], 5))
def assemble():
    stand(); place('grid', g); place('window', L['window'])
    for r in range(g['rows']):
        for c in range(16): put(f'k{r}_{c}', 'beat' if c % 4 == 0 else 'step', g['left'] + (c + .5) * g['step'], g['top'] + (r + .5) * g['row'])
    for q in L['buttons']: place('b_' + q['id'], q)
