# DUB VOICE: a window for words and tape, a slot with the springs behind it, one red key to talk and three to mix with. Runs inside ../make.py
exec(compile((HERE.parent / 'depot.py').read_text(encoding='utf-8'), 'depot.py', 'exec'))
s, t = L['screen'], L['tank']; part('screen', *opening(s)); part('tank', *opening(t, 6, 9))
for q in L['buttons']: M['b_' + q['id']] = material('b_' + q['id'], COL[q['color']], .42, 0, .3); part('b_' + q['id'], key(q['w'], q['h'], q['lift'], M['b_' + q['id']], 7))
def assemble():
    stand(); place('screen', s); place('tank', t)
    for q in L['buttons']: place('b_' + q['id'], q)
