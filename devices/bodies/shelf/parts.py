# The jar shelf: a plank, two brackets, and a small jar like the one of JAR. Runs inside ../make.py (--only extras)
exec(compile((HERE.parent / 'lumen.py').read_text(encoding='utf-8'), 'lumen.py', 'exec'))
B = {'h': 40, 'y': 40}
src = (HERE.parent / 'vessels.py').read_text(encoding='utf-8').split('# the stand:')[0].replace("B = L['base']", '')
exec(compile(src, 'vessels.py', 'exec'))
P, J = L['plank'], L['jar']
next(n for n in M['wood'].node_tree.nodes if n.type == 'MAPPING').inputs['Scale'].default_value = (.4, 7, 7)      # the grain runs along the plank
R, NECK, T, HJ = J['r'], J['neck'], J['glass'], J['high']
M['glass'] = glassy('glass', '#eef7f0'); M['moss'] = material('moss', '#4d6a2c', 0.85); lumpy(M['moss'], 240, .8)

part('plank', loft('plank', soft(W, P['h'], 4, -P['deep'], 0, 3), M['wood'], 60),
     loft('inlay', [(rounded(W - 40, 2.2, 1, 0, 4), -.4), (rounded(W - 40, 2.2, 1, 0, 4), .25)], M['brass'], 30))
# a brass strap round the plank near each end, with a screw
def strap(x):
    s = loft('strap', soft(16, P['h'] + 4, 3, -P['deep'] - 2, 2, 1.2), M['brass'], 50); s.transform(Matrix.Translation(((x - W / 2) * U, 0, 0)))
    k = loft('screw', edge(lambda i: circle(4 - i, 32), 1.5, 3.6, 1, 3), M['brass'], 40); k.transform(Matrix.Translation(((x - W / 2) * U, 0, 0)))
    c = box('slot', x - W / 2 - 3, x - W / 2 + 3, -.6, .6, 3.4, 3.75, M['pit']); return [s, k, c]
part('brackets', *strap(28), *strap(W - 28))

SH = HJ - 24
outer = [(0, 0)] + arc(R - 7, 7, 7, -90, 0) + [(R, SH)] + arc(NECK, SH, R - NECK, 0, 70, 10)[1:] + [(NECK, HJ - 9), (NECK, HJ)]
inner = [(NECK - T, HJ), (NECK - T, HJ - 10)] + arc(NECK, SH, R - NECK - T, 70, 0, 10)[1:] + [(R - T, SH - 1)] + arc(R - 7, 7 + T, 7 - T, 0, -90) + [(0, T * 2)]
part('glass', revolve('glass', outer + inner, M['glass']))
part('moss', revolve('moss', [(R - T - 1, 4)] + [(math.cos(math.radians(a)) * (R - T - 1), 4 + math.sin(math.radians(a)) * 8) for a in range(10, 91, 10)], M['moss'], 96))
LR, LH = NECK + 3, 12
part('lid', revolve('lid', [(NECK + .5, 0), (LR - 1, 0), (LR, 1), (LR, 3), (LR, LH * .5), (LR, LH - 2.5), (LR - 1, LH - .8), (LR - 3, LH), (0, LH + .4)], M['brass'], 160, 40, lambda k, a: 1 - .02 * (.5 + .5 * math.cos(48 * a)) if 2 <= k <= 5 else 1))
def assemble():
    scene.cycles.film_transparent_glass = True; scene.cycles.film_transparent_roughness = .1
    y = P['y'] + P['h'] / 2
    put('plank', 'plank', W / 2, y); put('brackets', 'brackets', W / 2, y)
    put('glass', 'glass', J['x'], J['y'], J['z']); put('moss', 'moss', J['x'], J['y'], J['z']); put('lid', 'lid', J['x'], J['y'] - HJ + 6, J['z'])
