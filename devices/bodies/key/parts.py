# A key: a block with soft edges. Runs inside ../make.py
part('key', loft('key', edge(lambda i: rounded(W, H, 4, i, 8), -D, 0, 2, 5), M['paint'], 40))
def assemble(): put('key', 'key')
