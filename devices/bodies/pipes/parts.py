# BAGPIPES: a lacquered board with three sets of pipes that take turns: Highland (tartan, blackwood, silver and ivory), uilleann (velvet, brass, keys), gaida (a goat's skin, cornel wood, horn).
# Each is two extras: the bag, and everything of wood. Runs inside ../make.py
B, C = L['bag'], L['chanter']; rnd = np.random.default_rng(5)
M['wood'] = material('wood', '#1a1012', .24, 0, .8); M['plum'] = material('plum', '#5a2a18', .3, 0, .7); M['cornel'] = material('cornel', '#b9823f', .4, 0, .5); M['silver'] = material('silver', '#d9dcdf', .16, 1); M['brass'] = material('brass', '#d8a94a', .2, 1)
M['ivory'] = material('ivory', '#f1e7cf', .3, 0, .5); M['horn'] = material('horn', '#2a2018', .22, 0, .8); M['hole'] = material('hole', '#050304', .9); M['cord'] = material('cord', '#1f5a46', .8); M['tassel'] = material('tassel', '#d9b44e', .7); M['key'] = material('key', '#7c8f4a', .34, 0, .5); M['twine'] = material('twine', '#e4d3ab', .9); M['velvet'] = material('velvet', '#0f3f38', .9)
M['velvet'].node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = .22
def plate(w, h, r, z0, z1, cut): return edge(lambda i: rounded(w, h, r, i), z0, z1, cut, 4)
def smooth(pts, n=8):          # a soft closed line through these points
    out = []; m = len(pts)
    for k in range(m):
        p0, p1, p2, p3 = pts[k - 1], pts[k], pts[(k + 1) % m], pts[(k + 2) % m]
        for j in range(n): t = j / n; out.append(tuple(.5 * (2 * p1[i] + (p2[i] - p0[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t * t + (3 * p1[i] - p0[i] - 3 * p2[i] + p3[i]) * t ** 3) for i in (0, 1)))
    return out
# a cloth or a skin: its colours are a picture laid over the bag from the front
def cloth(name, rgb, rough=.95, size=64, turn=.5, lumps=.25):
    h, w = rgb.shape[:2]; img = bpy.data.images.new(name, w, h); px = np.ones((h, w, 4), np.float32); px[..., :3] = rgb; img.pixels.foreach_set(px.ravel()); img.update(); img.pack()
    m = material(name, '#ffffff', rough); N, K = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; b.inputs['Sheen Weight'].default_value = .25; co, mp, tx, bu = N.new('ShaderNodeTexCoord'), N.new('ShaderNodeMapping'), N.new('ShaderNodeTexImage'), N.new('ShaderNodeBump')
    mp.inputs['Scale'].default_value = (1 / (size * U),) * 3; mp.inputs['Rotation'].default_value = (0, 0, turn); tx.image = img; K.new(co.outputs['Object'], mp.inputs[0]); K.new(mp.outputs[0], tx.inputs[0]); K.new(tx.outputs[0], b.inputs['Base Color'])
    bu.inputs['Strength'].default_value = lumps; bu.inputs['Distance'].default_value = .012; K.new(tx.outputs[0], bu.inputs['Height']); K.new(bu.outputs[0], b.inputs['Normal']); return m
c8 = lambda h: [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
sett = [('#143a2e', 30), ('#1b2747', 26), ('#143a2e', 6), ('#8d1f2d', 8), ('#143a2e', 6), ('#1b2747', 26), ('#143a2e', 30), ('#d9b85a', 4), ('#143a2e', 30), ('#5a3a66', 30), ('#e9dfc6', 3), ('#5a3a66', 30)]      # our own
threads = np.array([c8(h) for h, n in sett for _ in range(n)], np.float32); n_ = len(threads); yy, xx = np.mgrid[0:n_, 0:n_]; over = ((xx + yy) // 2 % 2 == 0)[..., None]
M['tartan'] = cloth('tartan', np.where(over, threads[xx], threads[yy]) * (.94 + .06 * ((xx + yy) % 2))[..., None], size=78)
def cloud(n, cells, seed):
    g = np.random.default_rng(seed).random((cells, cells)); t = np.arange(n) / n * cells; i = t.astype(int); f = t - i; f = f * f * (3 - 2 * f); j = (i + 1) % cells; a = g[np.ix_(i, i)] * (1 - f)[None] + g[np.ix_(i, j)] * f[None]; b = g[np.ix_(j, i)] * (1 - f)[None] + g[np.ix_(j, j)] * f[None]; return a * (1 - f)[:, None] + b * f[:, None]
patch = cloud(512, 5, 9) * .7 + cloud(512, 14, 4) * .3; hairs = np.zeros((512, 512), np.float32); a_ = rnd.random((512, 512))
for k in range(14): hairs += np.roll(np.roll(a_, k, 0), k // 3, 1) / 14
hairs = (hairs - .5) * 2.4; brown = np.clip((patch - .52) / .05, 0, 1)[..., None]; M['goat'] = cloth('goat', np.clip(np.array(c8('#e8dcc3')) * (1 - brown) + np.array(c8('#6a4024')) * brown + hairs[..., None] * .34, 0, 1).astype(np.float32), 1, 210, 0, .7)

def blob(name, outline, z0, top, mat, n=13):      # a filled bag: the outline, rounded over
    cx, cy = [sum(p[i] for p in outline) / len(outline) for i in (0, 1)]; rings = []
    for k in range(n):
        a = math.pi / 2 * k / (n - 1); s = math.cos(a) ** .62 if k < n - 1 else .02; rings.append(([(cx + (x - cx) * s, cy + (y - cy) * s) for x, y in outline], z0 + (top - z0) * math.sin(a)))
    return loft(name, rings, mat, 80)
def turned(name, a, b, profile, mat, n=40, smooth_=35):      # turned on a lathe between two places (x, y, z); profile: [(how far along in px, radius)]
    p, q = Vector(a), Vector(b); w = (q - p).normalized(); u = Vector((-w.y, w.x, 0)).normalized(); t = w.cross(u); v = []
    for d, r in profile:
        for i in range(n): an = math.tau * i / n; g = p + w * d + (u * math.cos(an) + t * math.sin(an)) * r; v.append((g.x * U, g.y * U, g.z * U))
    m = len(profile); return mesh(name, v, [(k * n + i, (k + 1) * n + i, (k + 1) * n + (i + 1) % n, k * n + (i + 1) % n) for k in range(m - 1) for i in range(n)] + [tuple(range(n)), tuple(reversed(range((m - 1) * n, m * n)))], mat, smooth_)
def rope(name, pts, r, mat, n=10):      # through places in space
    v = []; m = len(pts)
    for k in range(m):
        d = (Vector(pts[min(m - 1, k + 1)]) - Vector(pts[max(0, k - 1)])).normalized(); u = d.cross(Vector((0, 0, 1))); u = (u if u.length > .01 else Vector((1, 0, 0))).normalized(); w = d.cross(u)
        for i in range(n): g = Vector(pts[k]) + (u * math.cos(math.tau * i / n) + w * math.sin(math.tau * i / n)) * r; v.append((g.x * U, g.y * U, g.z * U))
    return mesh(name, v, [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(m - 1) for i in range(n)] + [tuple(range(n)), tuple(reversed(range((m - 1) * n, m * n)))], mat, 60)
def arc(a, b, sag, z, n=16): return [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), z) for t in [i / n for i in range(n + 1)]]
def ring_(name, d, r, long, mat, a, b): return turned(name, a, b, [(d, r - .8), (d + .8, r), (d + long - .8, r), (d + long, r - .8)], mat)
def drone(tag, a, b, r, wood, metal, cap, joints=(.32, .64), bell=1.5):      # joints of wood with a bead of metal at each, a wider end
    L_ = (Vector(b) - Vector(a)).length; out = []; edges = [0, *[j * L_ for j in joints], L_]
    for k in range(len(edges) - 1):
        d0, d1 = edges[k], edges[k + 1]; g = r * (1 - .1 * k); out.append(turned(f'{tag}j{k}', a, b, [(d0, g * 1.12), (d0 + 5, g * 1.12), (d0 + 7, g * .84), (d0 + (d1 - d0) * .5, g * .74), (d1 - 8, g * .84), (d1 - 6, g * 1.0), (d1, g * 1.0)], wood)); out.append(ring_(f'{tag}m{k}', d0 - 1.5, g * 1.32, 6, metal, a, b))
        out += [turned(f'{tag}c{k}{i}', a, b, [(d1 - 13 - i * 3, g * .8), (d1 - 12.2 - i * 3, g * .98), (d1 - 11.4 - i * 3, g * .8)], wood) for i in range(3)]
    g = r * .8; out += [turned(tag + 'bell', a, b, [(L_ - 10, g), (L_ - 5, g * bell), (L_ + 5, g * (bell + .12)), (L_ + 9, g * bell * .9), (L_ + 10, g * .7)], wood), ring_(tag + 'cap', L_ + 6, g * (bell + .16), 5, cap, a, b), turned(tag + 'bore', a, b, [(L_ + 10.5, g * .62), (L_ + 11.2, g * .6)], M['hole'])]; return out
def stock(tag, x, y, z, wood, metal, r=10, to=(0, 1)):      # what a pipe stands in, tied into the bag
    l = math.hypot(*to); a, b = (x - to[0] / l * 13, y - to[1] / l * 13, z), (x + to[0] / l * 13, y + to[1] / l * 13, z); return [turned(tag, a, b, [(0, r * .9), (3, r), (22, r), (26, r * .92)], wood), ring_(tag + 'r', 20, r * 1.14, 5, metal, a, b), ring_(tag + 't', 1, r * 1.1, 4, M['twine'] if metal is not M['silver'] else metal, a, b)]
top, end, cz = -C['top'], -C['end'], C['z']
def chanter(v, wood, metal, sole, flare, keys=False, r=6.6):
    x = C['x'][v]; a, b = (x, top, cz - 6), (x, end, cz - 6); L_ = top - end; f = lambda d: r * (.92 + .28 * d / L_); tag = f'ch{v}'
    out = [turned(tag, a, b, [(0, r), (8, r * 1.1), (14, f(14)), *[(d, f(d)) for d in range(24, int(L_) - 16, 12)], (L_ - 12, f(L_ - 12))], wood), turned(tag + 'bell', a, b, [(L_ - 14, f(L_) * 1.0), (L_ - 9, f(L_) * (1 + (flare - 1) * .3)), (L_ - 4, f(L_) * flare), (L_ - 1, f(L_) * flare), (L_, f(L_) * flare * .9)], wood), ring_(tag + 's', L_ - 4, f(L_) * flare * 1.08, 4, sole, a, b), ring_(tag + 'top', 10, r * 1.3, 5, metal, a, b)]
    for i, y in enumerate(C['holes']): z = cz - 6 + f(top + y) - .5; out += [loft(f'{tag}h{i}', [([(x + px, -y + py) for px, py in circle(3.1, 24)], z + .1), ([(x + px, -y + py) for px, py in circle(2.9, 24)], z + .75)], M['hole'])]
    if keys: out += [me for i, y in enumerate((C['holes'][1] + 7.5, C['holes'][4] + 7.5, C['holes'][6] + 7.5)) for s in ((-1, 1)[i % 2],) for me in (rope(f'{tag}k{i}', [(x + s * 4, -y, cz + 1.5), (x + s * 11, -y + 2, cz + 1), (x + s * 13, -y + 10, cz)], 1.5, metal), loft(f'{tag}p{i}', [([(x + s * 13 + px, -y + 12 + py) for px, py in circle(3.4, 24)], z) for z in (cz - 2, cz + 2)], metal))]
    return out
def under(me): return me
bx, by = B['x'], -B['y']; hw, hh = B['w'] / 2, B['h'] / 2
pear = smooth([(bx - hw, by + 4), (bx - hw * .8, by + hh * .72), (bx - hw * .3, by + hh), (bx + hw * .35, by + hh * .92), (bx + hw * .8, by + hh * .6), (bx + hw, by), (bx + hw * .82, by - hh * .66), (bx + hw * .3, by - hh * .92), (bx - hw * .35, by - hh), (bx - hw * .82, by - hh * .7)])
def seam(outline, z, mat, r=1.3, i=0): cx, cy = bx, by; return rope('seam', [(cx + (x - cx) * (1 + i), cy + (y - cy) * (1 + i), z) for x, y in outline] + [(cx + (outline[0][0] - cx) * (1 + i), cy + (outline[0][1] - cy) * (1 + i), z)], r, mat)
Z = B['z']; sx = C['x']; low = [q for v in (0, 1) for q in [(sx[v], top + 2)]]
# ---------- HIGHLAND ----------
part('bag-highland', blob('bag', pear, 4, Z, M['tartan']), seam(pear, 6, M['cord'], 1.8), *[rope(f'fringe{i}', [(x, y, 7), (x + (x - bx) * .055, y + (y - by) * .09, 4)], 1.1, M['tassel']) for i, (x, y) in enumerate(pear[::2])])
hd = [((66, by + 46, 26), (34, -34, 32), 9.6, (.3, .62)), ((122, by + 54, 28), (112, -66, 32), 7.8, (.45,)), ((176, by + 50, 28), (190, -66, 32), 7.8, (.45,))]
rows = []
for i, (a, b, r, j) in enumerate(hd): rows += stock(f'st{i}', a[0], a[1], a[2], M['wood'], M['silver'], r + 2, (b[0] - a[0], b[1] - a[1])) + drone(f'd{i}', a, b, r, M['wood'], M['silver'], M['ivory'], j)
mid = lambda q, t: tuple(q[0][i] + (q[1][i] - q[0][i]) * t for i in (0, 1)); tie = [mid(hd[0], .5), mid(hd[1], .62), mid(hd[2], .62)]
rows += [rope('cord1', arc(tie[0], tie[1], 13, 40), 1.9, M['cord']), rope('cord2', arc(tie[1], tie[2], 13, 40), 1.9, M['cord'])] + [rope(f'loop{i}', [(x + 9 * math.cos(a), y + 3 * math.sin(a), 34 + 9 * math.sin(a)) for a in [math.tau * k / 16 for k in range(13)]], 1.9, M['cord']) for i, (x, y) in enumerate(tie)]
for i, (x, y) in enumerate([tie[2]]): rows += [rope('tl', [(x + 8, y, 40), (x + 15, y - 12, 41), (x + 16, y - 26, 40)], 1.6, M['cord']), turned('tassel', (x + 16, y - 24, 40), (x + 16, y - 46, 40), [(0, 2.4), (3, 4), (6, 2.8), (9, 4.4), (22, 6)], M['tassel'])]
bl = ((226, by + 30, 26), (264, by + 118, 30)); rows += stock('blst', *bl[0], M['wood'], M['silver'], 9.6, (38, 88)) + [turned('blow', *bl, [(8, 6.4), (14, 6), (52, 4.8), (54, 6.2), (58, 6.2), (60, 4.4), (84, 3.4), (90, 3.6)], M['wood']), ring_('blm', 50, 6.8, 6, M['silver'], *bl), turned('mouth', *bl, [(80, 4.2), (84, 4.4), (94, 3)], M['ivory'])]
for v in (0, 1): rows += stock(f'cs{v}', sx[v], top + 4, cz - 6, M['wood'], M['silver'], 9.6, (0, -1)) + chanter(v, M['wood'], M['silver'], M['ivory'], 2.3)
part('reeds-highland', *rows)
# ---------- UILLEANN ----------
part('bag-uilleann', blob('bag', pear, 4, Z - 2, M['velvet']), seam(pear, 6, M['tassel'], 1.9), rope('trim', [(bx + (x - bx) * .8, by + (y - by) * .8, 30.5) for x, y in pear] + [(bx + (pear[0][0] - bx) * .8, by + (pear[0][1] - by) * .8, 30.5)], 1.1, M['tassel']))
rows = stock('main', 74, by + 44, 28, M['plum'], M['brass'], 19, (-24, 90)); main = ((62, by + 88, 28), (54, by + 118, 28))
for i, (dx, y1, r, j) in enumerate(((-19, -40, 7.4, (.3, .66)), (-2, -76, 6, (.42,)), (13, -98, 5, (.42,)))):
    a, b = (72 + dx * .75, by + 58, 30 - abs(dx) * .2), (48 + dx * 1.5, y1, 32); rows += drone(f'd{i}', a, b, r, M['plum'], M['brass'], M['ivory'], j, 1.35)
for i, (x0, x1, y1) in enumerate(((112, 112, -72), (140, 150, -86), (168, 188, -100))):      # the regulators: closed pipes with rows of keys
    a, b = (x0, by + 50, 26), (x1, y1, 30); L_ = (Vector(b) - Vector(a)).length; w = (Vector(b) - Vector(a)).normalized(); rows += stock(f'rs{i}', x0, by + 46, 26, M['plum'], M['brass'], 9, (x1 - x0, y1 - by - 50)) + [turned(f'reg{i}', a, b, [(0, 7), (L_ - 4, 6.4), (L_, 5)], M['plum']), ring_(f'rc{i}', L_ - 3, 7.4, 6, M['brass'], a, b)]
    for k in range(3 if i else 4): p = Vector(a) + w * (26 + k * 17); rows += [rope(f'rk{i}{k}', [(p.x - 1, p.y - 5, 39), (p.x, p.y, 41), (p.x + 1, p.y + 8, 39)], 2.7, M['brass']), rope(f'rp{i}{k}', [(p.x - 5, p.y - 4, 34), (p.x + 5, p.y - 4, 34)], 1.3, M['brass'])]
bl = ((228, by + 16, 26), (276, by + 46, 26)); rows += stock('blst', *bl[0], M['plum'], M['brass'], 9, (48, 30)) + [turned('tube', *bl, [(10, 5), (36, 5), (40, 7), (50, 7), (52, 4)], M['horn'])]
for v in (0, 1): rows += stock(f'cs{v}', sx[v], top + 4, cz - 6, M['plum'], M['brass'], 9, (0, -1)) + chanter(v, M['plum'], M['brass'], M['brass'], 1.18, True, 6)
part('reeds-uilleann', *rows)
# ---------- GAIDA ----------
goat = smooth([(bx - hw, by + 2), (bx - hw * .86, by + hh * .62), (bx - hw * .5, by + hh * .8), (bx - hw * .2, by + hh * 1.02), (bx + hw * .3, by + hh * .84), (bx + hw * .72, by + hh * .8), (bx + hw * .98, by + hh * .2), (bx + hw * .9, by - hh * .5), (bx + hw * .4, by - hh * .8), (bx - hw * .1, by - hh * 1.0), (bx - hw * .6, by - hh * .82), (bx - hw * .92, by - hh * .5)])
leg = lambda n, x, y, dx, dy: [turned(n, (x, y, 20), (x + dx, y + dy, 16), [(0, 17), (math.hypot(dx, dy) * .55, 11), (math.hypot(dx, dy) * .8, 7), (math.hypot(dx, dy), 9)], M['goat'], 40, 70), turned(n + 't', (x, y, 20), (x + dx, y + dy, 16), [(math.hypot(dx, dy) * .72, 7.6), (math.hypot(dx, dy) * .76, 8.8), (math.hypot(dx, dy) * .84, 8.8), (math.hypot(dx, dy) * .88, 7.6)], M['twine'])]
part('bag-gaida', blob('skin', goat, 4, Z, M['goat']), *leg('leg1', bx + hw * .74, by + hh * .5, 34, 26), *leg('leg2', bx - hw * .8, by - hh * .4, -14, -24))
a, b = (96, by + 48, 28), (70, -30, 34); rows = stock('st', *a, M['cornel'], M['horn'], 13, (b[0] - a[0], b[1] - a[1])) + drone('d', a, b, 9.4, M['cornel'], M['horn'], M['horn'], (.3, .62), 1.7)
bl = ((168, by + 46, 28), (196, by + 122, 32)); rows += stock('blst', *bl[0], M['cornel'], M['horn'], 10.5, (28, 76)) + [turned('blow', *bl, [(8, 6.4), (40, 5), (46, 6.4), (52, 4.6), (72, 3.6), (82, 3.8)], M['cornel']), ring_('blm', 43, 7, 6, M['horn'], *bl)]
wool = [rope(f'wool{i}', [(a[0] + 15 * math.cos(g), a[1] + 6 + i * 3 + 3 * math.sin(g), 28 + 15 * math.sin(g)) for g in [math.tau * k / 24 for k in range(25)]], 1.7, m) for i, m in enumerate((material('woolred', '#b3262a', .9), M['twine'], M['cord']))]; rows += wool
for v in (0, 1): rows += stock(f'cs{v}', sx[v], top + 4, cz - 6, M['cornel'], M['horn'], 10, (0, -1)) + chanter(v, M['cornel'], M['horn'], M['horn'], 1.9)
part('reeds-gaida', *rows)
# the board
part('board', loft('board', plate(W, H, L['corner'], -D, 0, 5), M['paint'], 50))
part('stud', loft('stud', plate(11, 11, 5.4, 0, 3, 2.4), M['silver'], 60))
part('felt', loft('felt', plate(276, 214, 12, 0, 1.4, 1), material('dell', '#4a3040', 1), 40))
for b in L['buttons']: part('b_' + b['id'], loft('keywell', plate(b['w'] + 6, b['h'] + 6, 6, 0, 1.6, .7), M['dark']), loft('key', plate(b['w'], b['h'], 4, 1, b['lift'], 2.6), M['key']))
def assemble():
    wear(M['paint'], COL['paint'], printed(), .05, 4, (W, H, 0), ('#2c1a24', 0)); put('board', 'board')
    for i, (x, y) in enumerate(((13, 13), (W - 13, 13), (13, H - 13), (W - 13, H - 13))): put(f's{i}', 'stud', x, y)
    for k in ('highland', 'uilleann', 'gaida'): put('bag-' + k, 'bag-' + k, 0, 0); put('reeds-' + k, 'reeds-' + k, 0, 0)
    for b in L['buttons']: put('b_' + b['id'], 'b_' + b['id'], b['x'] + b['w'] / 2, b['y'] + b['h'] / 2)
