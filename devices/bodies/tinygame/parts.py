# TINY GAME: a handheld put together from pieces of all five TINY boxes. Every piece is a part of its own (the page puts them together, bodies/tinygame.build.js): tray, shell, four grips, shoulders, bezel, window, gems, cartridge. Runs inside ../make.py
import random
R = random.Random(5)
for name, colour, *how in (('tray', '#24242c', .5, 0, .2), ('pit', '#08080c', .6), ('bezel', '#1d1d27', .22, 0, .8), ('gold', '#e2b04a', .24, 1), ('tin', '#c9ccca', .28, 1), ('plastic', '#17181d', .4, 0, .3), ('pcb', '#175a3c', .45, 0, .4), ('lead', '#c9a050', .3, 1), ('tan', '#b98a4e', .5), ('label', '#f3ecd8', .55), ('inkdark', '#2f2b45', .5)): M[name] = material(name, colour, *how)
for c in ('purple', 'teal', 'green', 'red', 'orange'): M[c] = material('c_' + c, COL[c], .36, 0, .45)
def corners(w, h, r, inset=0, n=12):        # a rectangle whose corners differ: r = top right, top left, bottom left, bottom right
    x, y = w / 2 - inset, h / 2 - inset; out = []
    for (sx, sy, a0), q in zip(((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)), r):
        q = max(.6, q - inset)
        for i in range(n + 1): a = math.radians(a0 + 90 * i / n); out.append((sx * (x - q) + q * math.cos(a), sy * (y - q) + q * math.sin(a)))
    return out
moved_ring = lambda w, h, r, i: [(x, y + 8.5) for x, y in rounded(w, h, r, i, 4)]
soft = lambda w, h, r, z0, z1, cut, n=6: edge(lambda i: rounded(w, h, r, i, 12), z0, z1, cut, n)
moved = lambda me, x, y: (me.transform(Matrix.Translation((x * U, y * U, 0))), me)[1]
at = lambda q: (q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
PIX = 2.6
def pixels(name, rows, cell, z0, z1, mat):  # a little picture as raised blocks, one per dot, with a hair of a gap
    w, h = len(rows[0]), len(rows)
    return [moved(loft(f'{name}{i}_{j}', edge(lambda k: rounded(cell - .3, cell - .3, .5, k, 2), z0, z1, .5, 2), mat, 30), (i - w / 2 + .5) * cell, (h / 2 - j - .5) * cell) for j, row in enumerate(rows) for i, c in enumerate(row) if c == '#']

part('tray', loft('tray', edge(lambda i: rounded(W - 4, H - 4, 34, i, 14), -D, -13, 8, 6), M['tray'], 50))
part('shell', loft('shell', soft(W - 114, H, 8, -20, 0, 4), M['paint'], 50))
BOLTS = {}
part('bolt', loft('bolt', edge(lambda i: circle(7.2 - i, 48), 8, 11.6, 1.6, 4), M['tin'], 50), loft('hex', [(hexagon(3.8), 11.62), (hexagon(3.7), 11.7)], M['pit']))
for g in L['grips']:                        # rubber over plastic: a high soft block, ribs under the thumbs, a bolt at its outer end
    w, h = g['w'], g['h']; up = g['y'] < 100; side = -1 if g['x'] < 100 else 1; cy = g['y'] + h / 2; bolt = (side * 9, (1 if up else -1) * (h / 2 - 24))
    shapes = [loft('grip', edge(lambda i: corners(w, h, g['r'], i), -26, 9, 8, 9), M[g['color']], 60)]
    lo, hi = g['ribs']; n = 7
    for k in range(n):
        y = cy - (lo + (hi - lo) * k / (n - 1)); wide = 36 - abs(k - 3) * 2.4
        shapes += [moved(loft(f'pit{k}', [(rounded(wide + 3, 7.6, 3.8, 0, 8), 9.02), (rounded(wide + 3, 7.6, 3.8, .2, 8), 9.1)], M['pit']), side * 1, y), moved(loft(f'rib{k}', edge(lambda i: rounded(wide, 5, 2.5, i, 8), 8, 12.4, 2, 5), M[g['color']], 60), side * 1, y)]
    shapes += [moved(loft('boltpit', [(circle(8.6, 48), 9.02), (circle(8.5, 48), 9.1)], M['pit']), *bolt)]; BOLTS[g['id']] = (g['x'] + w / 2 + bolt[0], g['y'] + h / 2 - bolt[1])
    part('grip_' + g['id'], *shapes)
for name, c, s in (('l', 'purple', -1), ('r', 'red', 1)):      # shoulder keys look out over the top edge
    part('shoulder_' + name, loft('shoulder', edge(lambda i: corners(104, 26, (9, 9, 3, 3), i), -26, -9, 5, 6), M['plastic'], 60), *[moved(loft(f'ridge{k}', edge(lambda i: rounded(3, 9, 1.5, i, 5), -10, -7.6, 1, 3), M['plastic'], 60), (k - 3) * 9, 7) for k in range(7)])
S = L['screen']; sw_, sh_ = S['w'], S['h']
part('bezel', loft('lip', [(rounded(sw_ + 18, sh_ + 18, 15, i, 12), z) for i, z in ((0, -.5), (0, 2.2), (1, 3.4), (2.4, 3.4), (3.4, 2))], M['gold'], 40, cap=False),
     loft('frame', [(rounded(sw_ + 13, sh_ + 13, 12.5, i, 12), z) for i, z in ((0, 0), (0, 5), (.8, 6.6), (2, 7.2), (3.4, 6.8), (6, 2.4), (6.6, .4))], M['bezel'], 60, cap=False), box('back', -sw_ / 2 - 1, sw_ / 2 + 1, -sh_ / 2 - 1, sh_ / 2 + 1, 0, .4, M['pit']))
# the open window: the board with its chip, a crystal, a coil and gold tracks
Q = L['window']; w, h = Q['w'], Q['h']; bits = [loft('rim', [(rounded(w + 8, h + 8, 9, i, 8), z) for i, z in ((0, -14), (0, 1.6), (1, 3.2), (2.6, 3.6), (4, 2.4), (4, -11))], M['tin'], 40, cap=False), box('board', -w / 2, w / 2, -h / 2, h / 2, -12, -11, M['pcb'])]
def bar(name, x0, y0, x1, y1, mat, z=-10.8): bits.append(box(name, x0, x1, y0, y1, -11, z, mat))
for k, (x, y0, y1) in enumerate(((-17, -40, 22), (-13.5, -40, 6), (-10, -40, -18), (17, -20, 42), (13.5, -4, 42), (10, 30, 42), (0, 24, 42), (-4, 30, 42))): bar(f'track{k}', x, y0, x + 1.3, y1, M['gold']); bits.append(moved(loft(f'pad{k}', [(circle(2, 20), -11), (circle(2, 20), -10.6)], M['gold']), x + .6, y1 if y1 < 40 else y0))
for k, (y, x0, x1) in enumerate(((22, -17, -9), (6, -13.5, -9), (-18, -10, 10), (-20, 10, 18), (-4, 9, 14))): bar(f'cross{k}', x0, y, x1, y + 1.3, M['gold'])
bits += [moved(loft('chip', edge(lambda i: rounded(19, 25, 1, i, 3), -10, -5.5, .7, 2), M['plastic'], 30), 0, 5), moved(loft('dot', [(circle(1.4, 20), -5.5), (circle(1.3, 20), -5.3)], M['tin']), -6, 14)]
for k in range(6):
    for j in (-1, 1): bits.append(box(f'leg{k}{j}', j * 10.8 - 1.7, j * 10.8 + 1.7, 5 + (k - 2.5) * 4 - .8, 5 + (k - 2.5) * 4 + .8, -11, -9, M['tin']))
bits += [moved(loft('crystal', edge(lambda i: rounded(17, 8, 4, i, 8), -11, -5, 1.4, 4), M['tin'], 50), 1, 33), moved(loft('coil', edge(lambda i: circle(7.4 - i, 48), -11, -4, 1.5, 4), M['plastic'], 50), -6, -31), moved(loft('coiltop', [(circle(4.6, 40), -4), (circle(4.5, 40), -3.7)], M['lead'], 50), -6, -31), moved(loft('cap', edge(lambda i: circle(5 - i, 40), -11, -1, 1, 3), M['orange'], 50), 11, -32)]
part('window', *bits)
# five gems in collars on a dark strip
G = L['gems']; r = L['gem']['r']; tall = G[-1]['y'] - G[0]['y'] + 24
part('strip', loft('striprim', [(rounded(32, tall + 6, 16, i, 12), z) for i, z in ((0, -14), (0, 1.6), (1, 3.2), (2.6, 3.6), (4, 2.4), (4, .2))], M['tin'], 40, cap=False), loft('stripfloor', [(rounded(25, tall - 1, 12.5, 0, 12), 0), (rounded(25, tall - 1, 12.5, 0, 12), .6)], M['bezel']))
for g in G:
    m = material('gem_' + g['id'], COL['gem_' + g['id']], .1, 0, 1); part('gem_' + g['id'], loft('collar', [(circle(q, 48), z) for q, z in ((r + 1.8, .4), (r + 1.8, 2.4), (r + .9, 3.2), (r, 2.4))], M['gold'], 40, cap=False), loft('gem', [(circle(r * math.cos(a), 48), 1.4 + 4.6 * math.sin(a)) for a in [math.radians(9 * i) for i in range(10)]], m, 70))
# the cartridge stands in its slot at the top: grip lines, a paper label with the dog
DOG = ['......##.', '#....####', '#.#######', '.#######.', '.######..', '.#.#.#.#.']
C = L['cart']; w, h = C['w'], C['h']
letters = lambda text, cut, cap: lettering.text(text, MAKER[cut], cap)
def word(name, text, cut, cap, x, y, z0, z, mat):
    out = raised(name, [[(px + x, py + y) for px, py in q] for q in letters(text, cut, cap)[0]], z, .3, mat)
    for me in out: me.transform(Matrix.Translation((0, 0, z0 * U)))
    return out
# one per game: green with the dog for SAND, black with a road for RIDE. The page changes them (extras)
ROAD = ['....##....', '...#..#...', '...#..#...', '..#.##.#..', '..#....#..', '.#..##..#.', '#...##...#']
for key, paint, icon, ink, k, dy, text in (('cart', 'green', DOG, 'red', 1.9, 8.5, 'SAND'), ('cart_ride', 'bezel', ROAD, 'teal', 1.6, 8.5, 'RIDE')):
    part(key, loft(key, edge(lambda i: corners(w, h, (8, 8, 1, 1), i), -22, -7, 3, 5), M[paint], 50), *[box(f'line{k_}', s * (w / 2 - 6 - k_ * 4) - .9, s * (w / 2 - 6 - k_ * 4) + .9, -h / 2, h / 2 - 7, -7.2, -5.4, M[paint]) for k_ in range(3) for s in (-1, 1)],
         loft('paper', edge(lambda i: moved_ring(w - 40, 17, 2.5, i), -7.2, -6.4, .3, 2), M['label']), *[moved(q, -30, dy) for q in pixels('icon', icon, k, -6.6, -5.6, M[ink])], *word('five', text, 'display', 9, -15, 4, -6.5, 1, M['inkdark']))
# five stripes run from the name to the other end, and below the screen the five marks of the sands, both in the boxes' colours
FIVE = ['purple', 'teal', 'green', 'red', 'orange']
part('stripes', *[loft(f'stripe{k}', [([(x, y) for x, y in ((-w / 2 + k * 3.2, 6.6 - k * 3.2 - 1.15), (w / 2, 6.6 - k * 3.2 - 1.15), (w / 2, 6.6 - k * 3.2 + 1.15), (-w / 2 + k * 3.2 - 2.3, 6.6 - k * 3.2 + 1.15))], z) for z in (0, .9)], M[c], 20) for w in (L['stripes']['w'],) for k, c in enumerate(FIVE)])
MARKS = [['.###.', '#...#', '#####', '#...#', '.###.'], ['..##.', '..#.#', '..#..', '###..', '###..'], ['#...#', '##.##', '#.#.#', '#...#', '#...#'], ['..#..', '.##..', '#####', '..##.', '..#..'], ['#.#.#', '.###.', '##.##', '.###.', '#.#.#']]
for c, rows in zip(FIVE, MARKS): part('mark_' + c, *pixels('mark_' + c, rows, 2.6, 0, 2.6, M[c]))
# the name: every letter in the colour of another box
T = L['title']; x = 0; LETTERS = []
for k, ch in enumerate(T['text']):
    if ch != ' ': LETTERS.append(f'title{k}'); part(f'title{k}', *word(f'title{k}', ch, 'display', T['cap'], x, 0, 0, 3.4, M[['purple', 'teal', 'green', 'red', 'orange'][k % 5]]))
    polys = letters(ch + 'I', 'display', T['cap'])[0]; x += (min(px for q in polys[-1:] for px, _ in q) if ch != ' ' else 11)
part('hole', loft('hole', [(circle(2.5, 28), .02), (circle(2.4, 28), .1)], M['pit']), loft('holerim', [(circle(q, 28), z) for q, z in ((3.4, 0), (3.2, .7), (2.5, .5), (2.4, 0))], M['paint'], 60, cap=False))
part('stud', loft('stud', edge(lambda i: circle(4.4 - i, 40), 0, 1.8, 1.2, 4), M['tin']), box('studslot', -3.2, 3.2, -.6, .6, 1.5, 2, M['pit']))
def assemble():
    wear(M['paint'], COL['paint'], printed(), .03, 0, (W - 114, H, 0), ('#cbbd98', 0))
    put('tray', 'tray'); put('shoulder_l', 'shoulder_l', 136, 4); put('shoulder_r', 'shoulder_r', 558, 4); put('cart', 'cart', *at(C)); put('cart_ride', 'cart_ride', *at(C)); put('shell', 'shell')
    for g in L['grips']: put('grip_' + g['id'], 'grip_' + g['id'], *at(g))
    put('bezel', 'bezel', *at(S)); put('window', 'window', *at(Q)); put('strip', 'strip', G[0]['x'], (G[0]['y'] + G[-1]['y']) / 2)
    for g in G: put('gem_' + g['id'], 'gem_' + g['id'], g['x'], g['y'])
    for id, q in BOLTS.items(): put('bolt_' + id, 'bolt', *q)
    for k in LETTERS: put(k, k, *T['at'])
    put('stripes', 'stripes', L['stripes']['x'] + L['stripes']['w'] / 2, 14.5)
    for k, c in enumerate(FIVE): put('mark_' + c, 'mark_' + c, 299 + k * 24, 378.5)
    for j in range(2):                      # the loudspeaker: two rows of holes
        for k in range(11): put(f'hole{j}{k}', 'hole', 160 + k * 9.5 + j * 4.75, 373.5 + j * 8)
    for i, (x, y) in enumerate(((56, 197), (640, 150), (640, 244), (482, 377), (56, 150), (56, 244))[3:4]):
        put(f'stud{i}', 'stud', x, y)
