# The black ring a knob of the top bar stands on. Runs inside ../make.py
part('ring', loft('ring', edge(lambda i: circle(18.5 - i, 96), 0, 1.6, .7, 3), M['black']))
def assemble(): put('ring', 'ring', 22, 22)
