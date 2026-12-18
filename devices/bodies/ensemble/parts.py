# CHORUS: a small cabinet with an oval window. Runs inside ../make.py
exec(compile((HERE.parent / 'lumen.py').read_text(encoding='utf-8'), 'lumen.py', 'exec'))
s = L['screen']
part('screen', rim(lambda i: rounded(s['w'] + 12, s['h'] + 12, s['h'] / 2 + 5.4, i, 24)), flat(rounded(s['w'] + 2, s['h'] + 2, s['h'] / 2 + .4, 0, 24)))
def assemble(): stand(); put('screen', 'screen', s['x'] + s['w'] / 2, s['y'] + s['h'] / 2)
