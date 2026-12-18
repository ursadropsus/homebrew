# FREEZE: a block of ice to press. Runs inside ../make.py
exec(compile((HERE.parent / 'vantis.py').read_text(encoding='utf-8'), 'vantis.py', 'exec'))
q = L['ice']; M['ice'] = material('ice', '#8fc9e0', .12, 0, 1)
part('ice', frame('iceframe', q['w'] + 8, q['h'] + 8, 5, 4, 2, .6, M['tray']), loft('ice', edge(lambda i: rounded(q['w'] - 2, q['h'] - 2, 4, i, 4), 0, q['lift'], 4, 1), M['ice'], 12))
def assemble(): stand(); put('ice', 'ice', q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
