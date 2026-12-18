# FILTER: a screen behind a tin frame, held by screws. Runs inside ../make.py
exec(compile((HERE.parent / 'rattle.py').read_text(encoding='utf-8'), 'rattle.py', 'exec'))
s = L['screen']
part('screen', frame('rim', s['w'] + 16, s['h'] + 16, 4, 8, 3, .8, M['tin']), box('back', -s['w']/2, s['w']/2, -s['h']/2, s['h']/2, 0, .4, M['pit']))
def assemble(): stand(); put('screen', 'screen', s['x'] + s['w'] / 2, s['y'] + s['h'] / 2)
