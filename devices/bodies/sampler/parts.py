# SAMPLER: rubber keys, a red button that records, carrying handles. Runs inside ../make.py
exec(compile((HERE.parent / 'depot.py').read_text(encoding='utf-8'), 'depot.py', 'exec'))
s, k = L['screen'], L['keys']; part('screen', *opening(s)); part('key', key(k['w'] / k['n'] - 5, k['h'], k['lift'], M['rubber'], 6))
for q in L['buttons']: M['b_' + q['id']] = material('b_' + q['id'], COL[q['color']], .42, 0, .3); part('b_' + q['id'], key(q['w'], q['h'], q['lift'], M['b_' + q['id']], 5))
part('handle', rod('handle', 4, L['handle']['long'], 22, M['satin']))
def assemble():
    stand(); place('screen', s)
    for i in range(k['n']): put(f'key{i}', 'key', k['x'] + (i + .5) * k['w'] / k['n'], k['y'] + k['h'] / 2)
    for q in L['buttons']: place('b_' + q['id'], q)
    for i, x in enumerate(L['handle']['x']): put(f'handle{i}', 'handle', x, L['handle']['y'])
