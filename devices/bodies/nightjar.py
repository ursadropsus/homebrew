# What all modules by Nightjar Hi-Fi share: painted plywood with worn edges, steel corners, black cones. Run by their parts.py
M['pit'] = material('pit', '#0c0c0b', 0.7); M['paper'] = material('paper', '#1a1a19', 0.75); M['rubber'] = material('rubber', '#0f0f0f', 0.4, 0, .3); M['dust'] = material('dust', '#232321', 0.35, 0, .4)
part('case', loft('case', edge(lambda i: rounded(W, H, L['corner'], i, 5), -D, 0, 3, 4), M['paint'], 30))
def turned(name, rings, mat, n=96): return loft(name, [(circle(r, n), z) for r, z in rings], mat, 50, cap=False)
def cone(key, r):                       # a steel ring, a rubber roll, a paper cone going in, a cap in the middle. It stands on the board: nothing is cut out of it
    wide = min(6, r * .14); a = r - wide; e = a * .86; q = a * .34
    ring = turned(key + 'ring', [(r + 3, 0), (r + 3, 9), (r + 2, 10.5), (r - wide * .4, 10.5), (a, 9), (a, 0)], M['satin'])
    roll = turned(key + 'roll', [(a, 7)] + [(a + (e - a) * i / 8, 7 + 4 * math.sin(math.pi * i / 8)) for i in range(1, 9)], M['rubber'])
    paper = turned(key + 'paper', [(e, 7)] + [(e + (q - e) * i / 10, 7 - 6.4 * (i / 10) ** 1.2 + (.35 if i % 2 else 0)) for i in range(1, 11)], M['paper'])
    cap = loft(key + 'cap', [(circle(q * math.cos(math.radians(9 * i)), 64), .8 + q * .42 * math.sin(math.radians(9 * i))) for i in range(10)], M['dust'], 80)
    part(key, ring, roll, paper, cap)
part('bolt', loft('bolt', edge(lambda i: circle(2.2 - i, 6), 10, 12, .5, 2), M['metal'], 30))
def corner(): return loft('corner', edge(lambda i: rounded(22, 22, 4, i, 4), 0, 2.2, 1, 3), M['satin'], 30)
part('corner', corner())
def key(w, h, lift, mat, r=6): return loft('key', edge(lambda i: rounded(w, h, r, i, 6), 0, lift, 2, 4), mat, 50)
def stand():
    wear(M['paint'], COL['paint'], printed(), 0.2, 6, (W, H, 0), (COL['under'], 0)); put('case', 'case')
