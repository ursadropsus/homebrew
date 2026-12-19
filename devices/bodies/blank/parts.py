# The cover over an unused place in the mixer: a bare strip, screwed on. Runs inside ../make.py
part('strip', loft('strip', edge(lambda i: rounded(W, H, L['corner'], i, 4), -D, 0, 2, 2), M['paint'], 25))
def assemble(): wear(M['paint'], COL['paint'], printed(), .3, 7, (W, H, 0)); put('strip', 'strip')
