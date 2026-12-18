# ENVELOPE: a deep hood around a monitor. Runs inside ../make.py
exec(compile((HERE.parent / 'institut.py').read_text(encoding='utf-8'), 'institut.py', 'exec'))
s = L['screen']
part('screen', frame('hood', s['w'] + 24, s['h'] + 24, 12, 9, 11, 3, M['grey']), frame('rim', s['w'] + 8, s['h'] + 8, 6, 5, 4, 1.5, M['black']), box('screenback', -s['w']/2, s['w']/2, -s['h']/2, s['h']/2, 0, .4, M['black']))

def assemble(): stand(); put('screen', 'screen', s['x'] + s['w'] / 2, s['y'] + s['h'] / 2)
