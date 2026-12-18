# DELAY: a folded steel pedal with round corners and a screen. Runs inside ../make.py
s = L['screen']
part('body', loft('body', edge(lambda i: rounded(W, H, L['corner'], i), -D, 0, 7, 7), M['paint']))
part('screen', loft('bezel', edge(lambda i: rounded(s['w'] + 14, s['h'] + 14, 11, i), 0, 3, 2), M['black']))

def assemble():
    wear(M['paint'], COL['paint'], printed())
    put('body', 'body')
    put('screen', 'screen', s['x'] + s['w'] / 2, s['y'] + s['h'] / 2)
