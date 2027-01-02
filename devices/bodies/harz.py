# What the boxes by Harz & Draht share: a green circuit board cast in a slab of clear resin, brass tracks, copper coils, light in tubes, steel rings for the wires. Run by their parts.py
def glowing(name, col, power): m = material(name, '#201a14', .25, 0, 1); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = linear(col); b.inputs['Emission Strength'].default_value = power; return m
def see_through(name, col, rough, ior): m = material(name, col, rough, 0, .4); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = ior; return m
M.update(pcb=material('pcb', COL['paint'], .45, 0, .4), resin=see_through('resin', '#f2fffb', .02, 1.12), on=glowing('on', COL['light'], 7), off=material('off', '#3a3f3a', .15, 0, 1), brass=material('brass', '#c99a4a', .24, 1),
         copper=material('copper', '#c8703f', .28, 1), steel_=material('steel_', COL['metal'], .25, 1), chip=material('chip', '#15151a', .5), white=material('white', '#f4fbf6', .5))
DRAWN = bool(ONLY & {'sketch'})      # the ink drawing knows no glass: without the slab one sees what is in it
def tube(name, path, r, mat, sides=12):
    """a round tube along places (x, y, z) in px, y up, from the middle of the front"""
    P = [Vector(p) for p in path]; T = [(P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized() for i in range(len(P))]; n = T[0].orthogonal().normalized(); v, f = [], []
    for i, p in enumerate(P):
        if i: n = (T[i - 1].rotation_difference(T[i]) @ n).normalized()
        b = T[i].cross(n); v += [tuple((p + (n * math.cos(a) + b * math.sin(a)) * r) * U) for a in [math.tau * k / sides for k in range(sides)]]
    for i in range(len(P) - 1): f += [(i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k) for k in range(sides)]
    f += [tuple(reversed(range(sides))), tuple((len(P) - 1) * sides + k for k in range(sides))]; return mesh(name, v, f, mat, 50)
here = lambda x, y: (x - W / 2, H / 2 - y)      # a place on the front (px, y down) as tube() wants it
def coil(name, x, y, turns=18, r=7): cx, cy = here(x, y); n = turns * 21; return tube(name, [(cx + r * math.cos(k * .3), cy + (k / n - .5) * turns * 2.65, -24 + r * math.sin(k * .3)) for k in range(n)], 1.1, M['copper'], 8)
def track(name, pts): return tube(name, [(*here(x, y), -35) for x, y in pts], 1, M['brass'], 8)
def chip(name, x, y, w=7, h=9): me = loft(name, edge(lambda i: rounded(w, h, 1, i, 3), -36, -30, .5, 2), M['chip'], 30); cx, cy = here(x, y); me.transform(Matrix.Translation((cx * U, cy * U, 0))); return me
part('board', loft('board', edge(lambda i: rounded(W - 8, H - 8, 13, i, 12), -44, -36, 1, 3), M['pcb'], 50))
part('slab', loft('slab', edge(lambda i: rounded(W, H, L['corner'], i, 14), -D, 0, 6, 8), M['resin'], 50))
part('wirejack', loft('wirering', [(circle(11, 96), -2), (circle(11, 96), 4), (circle(10, 96), 5), (circle(8, 96), 5), (circle(7, 96), 4), (circle(7, 96), -2)], M['steel_'], 40, cap=False), loft('wirehole', [(circle(7.2, 64), 0), (circle(7, 64), .6)], M['chip']))
T_ = L['title']; part('title', *raised('title', lettering.text(T_['text'], MAKER['display'], T_['cap'])[0], .6, .1, M['white']))
def key(w, h, lift): return (frame('keyrim', w + 5, h + 5, 5, 3, 2.2, .8, M['steel_']), loft('keytop', edge(lambda i: rounded(w, h, 4, i, 8), 0, lift, 1.6, 4), material('keytop', COL['key'], .35, 0, .5), 50))
def cast(inside):
    """inside = the names of what lies in the resin"""
    put('board', 'board'); put('title', 'title', *T_['at'])
    for k in inside: put(k, k)
    if not DRAWN: put('slab', 'slab')
