# BEAT REPEAT: a round porthole, and the big key comes from make.py (switch). Runs inside ../make.py
exec(compile((HERE.parent / 'sundvakt.py').read_text(encoding='utf-8'), 'sundvakt.py', 'exec'))
s = L['screen']; R = s['w'] / 2
part('flange', loft('flange', edge(lambda i: circle(R + 14 - i, 128), 0, 2.4, 1, 3), M['satin']))
part('porthole', rim(lambda i: circle(R + 8 - i, 128)), flat(circle(R + 1, 128), z=2.6))
def assemble():
    wear(M['paint'], COL['paint'], printed()); put('body', 'body')
    x, y = s['x'] + R, s['y'] + R
    put('flange', 'flange', x, y); put('porthole', 'porthole', x, y); rivets('rivet', x, y, R + 11, 12, 2.2)
