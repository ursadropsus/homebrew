# ORCHESTRA: a stage with steps, and the wooden players that stand on it. Runs inside ../make.py
exec(compile((HERE.parent / 'lumen.py').read_text(encoding='utf-8'), 'lumen.py', 'exec'))
g, hall = L['stage'], L['hall']; MID = (g['x'] + g['w'] / 2, g['y'] + g['h'] / 2)
for name, *look in (('floor', '#c58a4a', .42, 0, .5), ('birch', '#e6c18e', .4, 0, .5), ('velvet', '#7d1630', .95), ('gold', '#e0ac4c', .22, 1), ('varnish', '#b4501c', .2, 0, 1), ('amber', '#8e3510', .2, 0, 1), ('ebony', '#17100f', .3, 0, .6), ('cheek', '#e58d7a', .6),
                    ('violin', '#b22c46', .35, 0, .6), ('viola', '#cf7030', .35, 0, .6), ('cello', '#23767a', .35, 0, .6), ('bass', '#2c477c', .35, 0, .6), ('coat', '#1b1a22', .3, 0, .7), ('shirt', '#f4ecd8', .5),
                    ('skin0', '#efcfa2', .4, 0, .5), ('skin1', '#8d5a34', .4, 0, .5), ('skin2', '#d09a64', .4, 0, .5), ('hair0', '#4a2414', .5), ('hair1', '#15100f', .5), ('hair2', '#e0a03c', .5), ('hair3', '#cfc8bd', .5)): M[name] = material(name, *look)
grain(M['floor'], '#a2642c', '#dca662'); next(n for n in M['floor'].node_tree.nodes if n.type == 'MAPPING').inputs['Scale'].default_value = (.35, 4, 3)

part('stage', rim(lambda i: rounded(g['w'] + 14, g['h'] + 14, 12, i, 12)), flat(rounded(g['w'] + 1, g['h'] + 1, 6)))
for w in {k['w'] for k in L['keys']}: part(f'plate{w}', loft('plate', edge(lambda i: rounded(w, 20, 4, i, 8), -1, 6, 2, 4), M['ivory'], 40))
part('join', loft('join', edge(lambda i: rounded(16, 20, 4, i, 8), -1, 5, 1.6, 4), M['dark'], 40))
for i, (_, _, w, h) in enumerate(L['covers']): part(f'cover{i}', loft('cover', edge(lambda i: rounded(w, h, 6, i, 8), -1, 2.4, 1, 3), M['satin'], 40), *[loft('rivet', [([(x + s * 53, y) for x, y in circle(3.2 * math.cos(a), 24)], 2.4 + 2 * math.sin(a)) for a in (0, .5, 1, 1.4)], M['brass'], 60) for s in (-1, 1)])
s = L['slots'][0]; part('slot', frame('slot', s['w'] + 5, s['h'] + 5, 4, 2.5, 3, 1, M['brass']), flat(rounded(s['w'] + 1, s['h'] + 1, 2)))
for s in L['windows']: part('win_' + s['id'], frame('win', s['w'] + 5, s['h'] + 5, 4, 2.5, 3, 1, M['brass']), flat(rounded(s['w'] + 1, s['h'] + 1, 2)))
s = L['like']; part('like', frame('like', s['w'] + 5, s['h'] + 5, 4, 2.5, 3, 1, M['brass']), flat(rounded(s['w'] + 1, s['h'] + 1, 2)))

# ---------- the hall: things have a place (across, deep, up), seen from a little above ----------
T = math.radians(hall['tilt']); S, C = math.sin(T), math.cos(T); side, top = L['view']['side'], L['view']['top']
# the body is seen a little from the side; the stage should be seen straight from the front, so it leans against that
SEEN = Matrix(((1, -side * C, side * S, 0), (0, S - top * C, C + top * S, 0), (0, -C, S, 0), (0, 0, 0, 1)))
def seen(me, x=0, y=0, z=0): me.transform(Matrix.Translation((x * U, y * U, z * U)) @ SEEN); return me
def lathe(name, path, mat, n=40, smooth=60):            # path: (radius, up)
    return loft(name, [(circle(r, n), h) for r, h in path], mat, smooth)
def orb(name, r, mat, at=(0, 0, 0), fat=(1, 1, 1), a0=-88, a1=88, n=32):
    me = loft(name, [(circle(r * math.cos(b), n), r * math.sin(b)) for b in [math.radians(a0 + (a1 - a0) * i / 14) for i in range(15)]], mat, 80)
    me.transform(Matrix.Translation([v * U for v in at]) @ Matrix.Diagonal((*fat, 1))); return me
def rod(name, pts, r, mat, n=12):
    verts, faces = [], []; rs = r if isinstance(r, (list, tuple)) else [r] * len(pts)
    for k, p in enumerate(pts):
        d = (Vector(pts[min(len(pts) - 1, k + 1)]) - Vector(pts[max(0, k - 1)])).normalized(); s = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized(); t = s.cross(d)
        verts += [tuple((Vector(p) + s * rs[k] * math.cos(math.tau * i / n) + t * rs[k] * math.sin(math.tau * i / n)) * U) for i in range(n)]
    for k in range(len(pts) - 1): faces += [(k*n + i, k*n + (i+1) % n, (k+1)*n + (i+1) % n, (k+1)*n + i) for i in range(n)]
    faces += [tuple(range(n))[::-1], tuple((len(pts) - 1) * n + i for i in range(n))]
    return mesh(name, verts, faces, mat, 60)
def shoe(r, n=72):                                      # the edge of a step: straight in from the front, then half an ellipse
    a = r * hall['wide']; return [(a, -260)] + [(a * math.cos(math.pi * i / n), hall['centre'] + r * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(-a, -260)]
def band(name, a, ha, b, hb, mat, smooth=30):
    n = len(a); v = [(x * U, y * U, ha * U) for x, y in a] + [(x * U, y * U, hb * U) for x, y in b]
    return mesh(name, v, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], mat, smooth)
def steps():
    out, up = [], 0; tiers = hall['tiers'] + [[430, 48]]
    out.append(mesh('floor', [(x * U, y * U, 0) for x, y in ((-700, -60), (700, -60), (700, 700), (-700, 700))], [(0, 1, 2, 3)], M['floor'], 30))
    for i, (r, h) in enumerate(hall['tiers']):
        out += [band('riser', shoe(r + .8), up, shoe(r + .8), h - 1.5, M['paint']), band('tread', shoe(r), h, shoe(900 if i == 2 else tiers[i + 1][0] + 1.2), h, M['floor'])]
        out.append(rod('nosing', [(x, y, h - .6) for x, y in shoe(r)], 1.7, M['gold'], 10)); up = h
    # velvet at the back, in folds
    fold = [(x * 1.02, y + 5 * math.sin(i * .16) + 2.5 * math.sin(i * .41)) for i, (x, y) in enumerate(shoe(386, 1400))]
    out += [band('velvet', fold, 40, fold, 330, M['velvet'], 80), rod('hem', [(x, y - 1.5, 52) for x, y in fold[::3]], 1.6, M['gold'], 8)]
    # the podium
    c = hall['centre']; pod = lambda i: [(x, y + c) for x, y in rounded(58, 38, 8, i, 8)]
    out += [loft('podium', edge(pod, 0, 11, 1.5, 4), M['paint'], 40), loft('podiumtop', [([(x * .93, (y - c) * .9 + c) for x, y in pod(0)], z) for z in (10.6, 11.3)], M['velvet'], 30)]
    # chairs for those who are still to come
    for r, a in L['empty']:
        a = math.radians(a); x, y = r * hall['wide'] * math.cos(a), hall['centre'] + r * math.sin(a); h = max([0] + [k for q, k in hall['tiers'] if q < r])
        bits = [lathe('seat', [(8.5, 13), (9, 14), (9, 15.5), (8, 16.5), (.2, 16.6)], M['velvet'], 32), *[rod('leg', [(dx * 5, dy * 5, 13), (dx * 7.5, dy * 7.5, 0)], 1, M['ebony'], 8) for dx, dy in ((1, 1), (-1, 1), (1, -1), (-1, -1))]]
        for b in bits: b.transform(Matrix.Translation((x * U, y * U, h * U)))
        out += bits
    return out
FRONT = (0, g['h'] / 2 - hall['front'], 0)              # where the front edge of the floor is, from the middle of the stage
part('hall', *[seen(m, *FRONT) for m in steps()])

# ---------- the players: turned pegs with painted coats ----------
def waist(w, l, tilt=0):                               # the outline of a fiddle, l long and w wide, standing on its lower end
    t = np.array([0, .04, .12, .25, .4, .5, .58, .68, .8, .9, .97, 1]); v = np.array([0, .26, .43, .5, .41, .31, .30, .38, .41, .36, .2, 0]); q = (1 - np.cos(np.linspace(0, math.pi, 34))) / 2
    right = [(w * float(np.interp(k, t, v)), l * float(k)) for k in q]; return right + [(-x, y) for x, y in right[-2:0:-1]]
def fiddle(w, l, thick, neck, wood, strings=True):      # lies on its back: x across, y along, z up; its lower end at 0
    small = lambda k: [(x * k, l / 2 + (y - l / 2) * k) for x, y in waist(w, l)]; top = thick
    return [loft('belly', [(small(.96), 0), (small(1), thick * .2), (small(1), thick * .8), (small(.95), thick)], M[wood], 50), box('neck', -w * .065, w * .065, l * .42, l + neck, top, top + w * .09, M['ebony']),
            box('bridge', -w * .16, w * .16, l * .34, l * .37, top, top + w * .13, M['birch']), box('tail', -w * .08, w * .08, l * .04, l * .24, top, top + w * .07, M['ebony']), orb('scroll', w * .12, M[wood], (0, l + neck, top)),
            *[box('hole', s * w * .2 - .35, s * w * .2 + .35, l * .3, l * .46, top, top + .3, M['ebony']) for s in (-1, 1)]]
def person(coat, skin, hair, style):
    out = [lathe('coat', [(11.5, 0), (12.2, 1), (12.2, 3), (11.2, 12), (9.6, 24), (8.4, 31), (6.4, 35), (3.6, 37), (3.4, 39)], M[coat]), orb('head', 10, M[skin], (0, 0, 47)),
           box('shirt', -2.4, 2.4, -9.9, -7, 23, 33, M['shirt']) if coat == 'coat' else orb('button', 1.1, M['gold'], (0, -9.6, 26)),
           *[orb('eye', 1.25, M['ebony'], (s * 3.5, -9.2, 47), (1, .6, 1.25)) for s in (-1, 1)], *[orb('cheek', 1.7, M['cheek'], (s * 6, -7.7, 44), (1, .5, .75)) for s in (-1, 1)]]
    cap = orb('hair', 10.7, M[hair], (0, 0, 0), a0=8); cap.transform(Matrix.Translation((0, .8 * U, 47.5 * U)) @ Matrix.Rotation(math.radians(-24), 4, 'X')); out.append(cap)
    if style == 1: out.append(orb('bun', 4.6, M[hair], (0, 3, 59)))
    if style == 2: out += [orb('lock', 4, M[hair], (s * 9.6, 1.5, 44), (.6, 1, 1.5)) for s in (-1, 1)]
    return out
def move(ms, m):
    for me in ms: me.transform(m)
    return ms
def place3(x, y, z, *turns):
    m = Matrix.Translation((x * U, y * U, z * U))
    for axis, deg in turns: m = m @ Matrix.Rotation(math.radians(deg), 4, axis)
    return m
def arm(coat, skin, pts): return [rod('arm', pts, [3, 3, 2.6][:len(pts)], M[coat]), orb('hand', 2.9, M[skin], pts[-1])]
LOOKS = [('skin0', 'hair0', 0), ('skin1', 'hair1', 1), ('skin2', 'hair2', 2)]
def player(kind, look):
    skin, hair, style = LOOKS[look]; out = person(kind, skin, hair, style)
    if kind in ('violin', 'viola'):                    # under the chin, out to the left hand
        k = 1 if kind == 'violin' else 1.16
        out += move(fiddle(11.5 * k, 18 * k, 3, 10 * k, 'varnish' if kind == 'violin' else 'amber'), place3(2.5, -7, 34.5, ('Z', -142), ('X', 10), ('Y', 24)))
        out += arm(kind, skin, [(8, -1, 31), (14, -9, 26), (17.5 * k ** .5, -23 * k ** .5, 36)]) + arm(kind, skin, [(-8, -1, 31), (-15, -8, 25), (-8, -17, 34)])
    if kind == 'cello':
        out += [rod('pin', [(0, -15, 8), (0, -18, 0)], .7, M['metal'])] + move(fiddle(19, 28, 6, 21, 'varnish'), place3(0, -11.5, 7, ('X', 80)))
        out += arm(kind, skin, [(8, -1, 31), (14, -8, 33), (3.5, -12, 42)]) + arm(kind, skin, [(-8, -1, 31), (-16, -8, 24), (-12, -18, 19)])
    if kind == 'bass':
        out += [rod('pin', [(0, -15, 6), (0, -17, 0)], .8, M['metal'])] + move(fiddle(26, 38, 8, 26, 'amber'), place3(3, -11.5, 4, ('X', 83), ('Z', -4)))
        out += arm(kind, skin, [(8, -1, 31), (15, -8, 38), (7, -14, 52)]) + arm(kind, skin, [(-8, -1, 31), (-18, -9, 24), (-14, -20, 18)])
    return move(out, Matrix.Rotation(math.radians({'violin': 38, 'viola': 12, 'cello': -24, 'bass': -34}[kind]), 4, 'Z'))
def conductor():                                        # seen from behind: turned around, with tails; its arms are separate
    return move(person('coat', 'skin0', 'hair3', 2), Matrix.Rotation(math.radians(176), 4, 'Z')) + [box('tails', -4.6, -.6, -13.2, -11, 0, 16, M['coat']), box('tails', .6, 4.6, -13.2, -11, 0, 16, M['coat']), box('collar', -5, 5, -8.2, -5, 34, 36.4, M['shirt'])]
def conductorarm():                                     # an arm that lies straight to the right, from the shoulder at 0
    return [rod('sleeve', [(0, 0, 0), (11, 0, 0), (20, 0, 0)], [3.2, 3, 2.7], M['coat']), rod('cuff', [(19.5, 0, 0), (22, 0, 0)], 2.8, M['shirt']), orb('hand', 3, M['skin0'], (24, 0, 0)), rod('baton', [(24, 0, 0), (46, 0, 0)], [.9, .5], M['shirt'], 8)]
q = L['sheet']; cw, ch = q['cell']; fx, fy = q['foot']
def stand_at(i, ms, up=0): return [seen(m, i * cw + fx, -fy + up, 0) for m in ms]
cast = [m for a, kind in enumerate(q['players']) for b in range(q['looks']) for m in stand_at(a * q['looks'] + b, player(kind, b))] + stand_at(12, conductor()) + stand_at(13, conductorarm(), 46)
part('cast', *cast)
# ---------- percussion, harp and keys: everyone stands behind what they play ----------
def ring_(r, t, mat, at, *turns, n=56):                # a hoop
    return move([rod('hoop', [(r * math.cos(math.tau * i / n), r * math.sin(math.tau * i / n), 0) for i in range(n + 1)], t, mat, 10)], place3(*at, *turns))
def disc(path, mat, at, *turns): return move([lathe('disc', path, mat, 56)], place3(*at, *turns))
def mallets(coat, skin, y=-15, up=32, wide=9): return arm(coat, skin, [(8, -1, 31), (14, -7, 27), (wide, y, up)]) + arm(coat, skin, [(-8, -1, 31), (-14, -7, 27), (-wide, y, up)])
def back(ms, y): return move(ms, Matrix.Translation((0, y * U, 0)))
for name, *look in (('copper', '#c8733c', .25, 1), ('hide', '#f0e2c2', .5), ('bronze', '#b98a3c', .32, 1), ('steel', '#dfe5ea', .16, 1), ('perc', '#6d4a9a', .35, 0, .6), ('keys', '#2f7d55', .35, 0, .6), ('rose', '#7a3320', .3, 0, .7), ('white', '#f6f0e2', .3, 0, .4)): M[name] = material(name, *look)
def band_(kind):
    if kind == 'timpani':
        out = back(person('perc', 'skin2', 'hair0', 0) + mallets('perc', 'skin2', -16, 33, 12), 14)
        for x, r in ((-19, 17.5), (20, 15.5)):
            out += disc([(2, 5), (r * .5, 7), (r * .85, 13), (r, 22), (r, 27)], M['copper'], (x, -12, 0)) + disc([(r - .3, 27), (r - 1, 28), (.2, 28.2)], M['hide'], (x, -12, 0)) + ring_(r + .5, 1.3, M['brass'], (x, -12, 27))
            out += [rod('leg', [(x + dx * r * .75, -12 + dy * 9, 15), (x + dx * r * .9, -12 + dy * 11, 0)], 1, M['metal'], 8) for dx, dy in ((1, 1), (-1, 1), (1, -1), (-1, -1))]
    if kind == 'bells':
        out = move(person('perc', 'skin0', 'hair2', 2), place3(40, -2, 0, ('Z', -30))) + [rod('post', [(s * 26, -6, 0), (s * 26, -6, 78)], 1.7, M['rose']) for s in (-1, 1)] + [rod('beam', [(-28, -6, 77), (28, -6, 77)], 2.4, M['rose']), rod('low', [(-26, -6, 9), (26, -6, 9)], 1.4, M['rose'])]
        out += [box('foot', s * 26 - 3, s * 26 + 3, -14, 3, 0, 2.5, M['rose']) for s in (-1, 1)]
        for i in range(9): x = -21 + i * 5.25; out += [rod('tube', [(x, -8, 74), (x, -8, 18 + i * 3.2)], 1.75, M['gold'], 14), rod('cap', [(x, -8, 74), (x, -8, 71)], 2.1, M['brass'], 14)]
        out += arm('perc', 'skin0', [(32, -5, 31), (25, -14, 38), (20, -14, 50)])
    if kind == 'bassdrum':
        out = move(person('perc', 'skin1', 'hair1', 1), place3(-24, 6, 0, ('Z', 35))) + arm('perc', 'skin1', [(-17, 3, 31), (-13, -14, 33), (-5, -21, 29)])
        tilt = (('Z', 16), ('X', 90))
        out += disc([(24, -9), (24.6, -8.6), (24.6, 8.6), (24, 9)], M['cello'], (8, -4, 29), *tilt) + disc([(24, 9), (23, 9.6), (.2, 9.8)], M['hide'], (8, -4, 29), *tilt)
        for z in (-8.5, 8.8): out += move(ring_(24.8, 1.5, M['rose'], (0, 0, z)), place3(8, -4, 29, *tilt))
        out += [rod('stand', [(8 + s * 20, -5, 14), (8 + s * 15, -5, 0)], 1.6, M['ebony']) for s in (-1, 1)]
    if kind == 'cymbals':
        out = move(person('perc', 'skin0', 'hair1', 0), Matrix.Rotation(math.radians(-22), 4, 'Z'))
        plate_ = [(17, 0), (16.6, .7), (9, 1.8), (5, 2.6), (4.4, 4), (2.6, 5.2), (.2, 5.4)]
        out += disc(plate_, M['gold'], (10, -20, 30), ('Z', -35), ('Y', 74)) + disc(plate_, M['gold'], (-7, -21, 34), ('Z', -5), ('Y', -74))
        out += arm('perc', 'skin0', [(8, -2, 31), (18, -10, 28), (16, -20, 31)]) + arm('perc', 'skin0', [(-8, -3, 31), (-18, -12, 29), (-13, -21, 35)])
    if kind == 'gong':
        out = move(person('perc', 'skin2', 'hair3', 2), place3(-27, 4, 0, ('Z', 20))) + arm('perc', 'skin2', [(-20, 1, 31), (-15, -12, 36), (-7, -20, 38)])
        out += [rod('post', [(8 + s * 28, 0, 0), (8 + s * 28, 0, 70)], 2, M['ebony']) for s in (-1, 1)] + [rod('beam', [(-22, 0, 69), (38, 0, 69)], 2.6, M['ebony'])] + [orb('knob', 3.2, M['gold'], (8 + s * 30, 0, 69)) for s in (-1, 1)]
        out += disc([(23, 0), (23.4, 1.5), (22.6, 3), (17, 3.4), (16.4, 4.2), (6.5, 4.8), (5.6, 6.4), (3, 7.6), (.2, 7.8)], M['bronze'], (8, 0, 37), ('X', 90)) + [rod('cord', [(8 + s * 12, 0, 57), (8 + s * 13, 0, 69)], .7, M['hide'], 8) for s in (-1, 1)]
    if kind == 'harp':
        out = move(person('keys', 'skin1', 'hair1', 1), place3(-18, 2, 0, ('Z', 40)))
        neck = [(-9 + 40 * k, -8, 62 + 14 * k - 13 * math.sin(math.pi * k) + 4 * math.sin(math.tau * k)) for k in [i / 20 for i in range(21)]]
        out += [rod('pillar', [(31, -8, 4), (31, -8, 78)], [2.6, 2.3], M['gold'], 20), orb('crown', 4, M['gold'], (31, -8, 80)), lathe('ring', [(3.4, 72), (4.4, 73.5), (3.4, 75)], M['gold']), rod('neck', neck, 2.8, M['gold'], 14),
                rod('box', [(-9, -8, 62), (4, -8, 34), (24, -8, 7)], [2.6, 4.6, 6.4], M['varnish'], 20), box('foot', 14, 37, -15, -1, 0, 5, M['gold'])]
        move([out[-4]], Matrix.Translation((31 * U, -8 * U, 0)))
        for i in range(13):
            k = .1 + .83 * i / 12; a = neck[round(k * 20)]; x = a[0]; y = float(np.interp(x, [-9, 4, 24, 31], [62, 34, 7, 6])); out.append(rod('string', [(x, -8, a[2]), (x, -8, y)], .38, M['shirt' if i % 4 else 'cheek'], 6))
        out += arm('keys', 'skin1', [(-11, 5, 31), (-4, -6, 36), (9, -12, 44)]) + arm('keys', 'skin1', [(-20, -6, 31), (-12, -16, 30), (6, -14, 33)])
    if kind == 'celesta':
        out = back(person('keys', 'skin2', 'hair2', 2), 10)
        out += [box('case', -27, 27, -14, 0, 4, 27, M['rose']), box('lid', -28.5, 28.5, -15.5, 1.5, 27, 29.5, M['rose']), box('panel', -22, 22, -14.6, -14, 8, 23, M['birch']), box('plinth', -28, 28, -15, 1, 0, 4, M['ebony'])]
        out += [box('key', -22 + i * 3.4, -19 + i * 3.4, 1, 8, 24, 26, M['white']) for i in range(13)] + [orb('foot', 1.6, M['gold'], (s * 18, -15, 15.5)) for s in (-1, 0, 1)] + arm('keys', 'skin2', [(8, 9, 31), (15, 5, 29), (9, 3, 30)]) + arm('keys', 'skin2', [(-8, 9, 31), (-15, 5, 29), (-9, 3, 30)])
    if kind == 'glockenspiel':
        out = back(person('keys', 'skin0', 'hair0', 0) + mallets('keys', 'skin0', -13, 33), 13)
        out += [mesh('tray', [(x * U, y * U, z * U) for z in (19, 22) for x, y in ((-27, -20), (27, -15), (27, -3), (-27, 2))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], M['rose'], 10)]
        for i in range(12): x = -24.5 + i * 4.2; h = 10.5 - i * .42; out.append(box('bar', x, x + 3.4, -9 - h, -9 + h, 23, 24.6, M['steel']))
        out += [rod('leg', [(s * 22, -9 + d * 5, 20), (s * 18, -9 - d * 7, 0)], 1.1, M['metal'], 8) for s in (-1, 1) for d in (-1, 1)]
    return out
b = L['band']
part('band', *[seen(m, i * b['cell'][0] + b['foot'][0], -b['foot'][1], 0) for i, k in enumerate(b['players']) for m in band_(k)])
# ---------- brass: turned a little, so that you see what they hold ----------
M['woodcoat'] = material('woodcoat', '#f0e6cf', .35, 0, .6); M['brasscoat'] = material('brasscoat', '#4a8ad2', .35, 0, .6); M['horngold'] = material('horngold', '#e8b548', .18, 1)
def flare(r, long, *at_turns):                          # a bell that opens upwards from a place
    path = [(1.3, 0), (1.5, long * .4), (2.2, long * .66), (r * .5, long * .84), (r * .84, long * .96), (r, long), (r * .97, long + .5), (r * .8, long * .95), (r * .42, long * .82), (1, long * .6)]
    return move([loft('flare', [(circle(q, 48), h) for q, h in path], M["horngold"], 70)], place3(*at_turns[0], *at_turns[1:]))
def tube(pts, r=1.1): return rod('tube', pts, r, M['horngold'], 14)
def bow_(y, z0, z1, way, n=10): c, r = (z0 + z1) / 2, (z1 - z0) / 2; return [(0, y + way * r * math.sin(math.pi * i / n), c + r * math.cos(math.pi * i / n)) for i in range(n + 1)]      # half a ring at the end of a loop
def wind(kind, look):
    skin, hair, style = LOOKS[look]; coat = 'woodcoat' if kind in ('flute', 'oboe', 'clarinet', 'bassoon') else 'brasscoat'; out = person(coat, skin, hair, style)
    if kind == 'trumpet':
        out += [orb('mouthpiece', 1.7, M['horngold'], (0, -11.4, 43)), tube([(0, -11, 43), (0, -25, 43)])] + flare(6, 12, (0, -24, 43), ('X', 90))
        out += [tube([(0, -15, 43)] + bow_(-27, 37.5, 43, -1) + [(0, -15, 37.5)] + bow_(-15, 37.5, 43, 1)[::-1])] + [rod('valve', [(0, y, 35.5), (0, y, 46)], 1.5, M['metal'], 12) for y in (-18, -21, -24)]
        out += arm(coat, skin, [(8, -1, 31), (13, -9, 31), (3, -20, 38)]) + arm(coat, skin, [(-8, -1, 31), (-13, -9, 30), (-3, -21, 37)]); turn = 52
    if kind == 'horn':
        out += [tube([(0, -11, 43), (3, -15, 40), (6, -17, 36)], .9)] + [move(ring_(r, t, M['horngold'], (0, 0, 0)), place3(6, -14.5 - d, 28, ('X', 80))) [0] for r, t, d in ((9.5, 1.3, 0), (7.4, 1.1, 1), (4.6, 1, 1.6))]
        out += flare(10, 17, (4, -11, 34), ('Y', -118), ('X', 14)) + [orb('rotor', 1.8, M['metal'], (5 + d, -17, 28)) for d in (-2.5, 1, 4.5)]
        out += arm(coat, skin, [(8, -1, 31), (17, -7, 29), (12, -16, 30)]) + arm(coat, skin, [(-8, -1, 31), (-15, -5, 27), (-10, -11, 27)]); turn = 14
    if kind == 'trombone':
        out += [orb('mouthpiece', 1.8, M['horngold'], (0, -11.4, 43)), tube([(0, -11, 43), (0, -43, 39)], .9), tube([(0, -18, 37), (0, -43, 34.5)], .9), tube([(x, y, z - 4.2 + (y + 43) * 0) for x, y, z in bow_(-43, 38.7, 43.2, -1)], .9), rod('grip', [(0, -17, 43), (0, -17, 36)], .9, M['metal'], 10)]
        out += [tube([(-3.5, 6, 44), (-3.5, -14, 42)], 1.1), tube([(-3.5, 6, 44), (-2.5, 9, 41), (-1, 6, 38), (0, -16, 37)], 1.1)] + flare(7.4, 17, (-3.5, -13, 42), ('X', 93))
        out += arm(coat, skin, [(8, -1, 31), (14, -14, 32), (2, -31, 36)]) + arm(coat, skin, [(-8, -1, 31), (-13, -9, 31), (-3, -16, 38)]); turn = 58
    if kind == 'tuba':
        out += [tube([(0, -11, 43), (5, -14, 42), (9, -15, 34)], 1)] + [move(ring_(r, t, M['horngold'], (0, 0, 0)), place3(1, -15.5 - d, 20, ('X', 86)))[0] for r, t, d in ((11.5, 2.3, 0), (8, 1.7, 1.2), (5, 1.4, 2))]
        out += [rod('cone', [(11, -14, 20), (12, -13, 34), (12.5, -12, 46)], [2.6, 3.2, 3.8], M['horngold'], 24)] + [move([loft('flare', [(circle(q, 56), h) for q, h in ((3.7, 0), (4.6, 5), (7.4, 10), (12, 13.5), (14.4, 14.5), (14, 15.2), (11, 13.6), (6, 9), (2, 4))], M['horngold'], 70)], place3(12.5, -12, 45, ('X', 22), ('Y', 8)))[0]]
        out += [rod('valve', [(x, -17.5, 22), (x, -17.5, 31)], 1.5, M['metal'], 12) for x in (-4, -.8, 2.4)]
        out += arm(coat, skin, [(8, -1, 31), (17, -6, 26), (9, -16, 21)]) + arm(coat, skin, [(-8, -1, 31), (-14, -8, 27), (-3, -18, 32)]); turn = -12
    if kind == 'flute':                                 # held out to the side
        pipe = lambda k: (6 - 36 * k, -12.5 - 1.5 * k, 43.4 - 3 * k)
        out += [rod('flute', [pipe(0), pipe(1)], 1.35, M['steel'], 16), orb('lip', 1.9, M['steel'], pipe(.17))] + [orb('key', 1.5, M['metal'], tuple(a + b for a, b in zip(pipe(k), (0, -.8, 1)))) for k in (.4, .48, .56, .68, .76, .84)]
        out += arm(coat, skin, [(8, -1, 31), (12, -10, 33), (-7, -14.5, 41)]) + arm(coat, skin, [(-8, -1, 31), (-18, -7, 31), (-20, -14.5, 39.5)]); turn = 16
    if kind in ('oboe', 'clarinet'):                    # down and forward, a thin one of red wood or a black one with a bell
        big = kind == 'clarinet'; end = (0, -31, 18) if big else (0, -27, 22); pipe = lambda k: tuple(a + (b - a) * k for a, b in zip((0, -11, 43), end)); wood = M['ebony' if big else 'rose']
        out += [rod('reed', [pipe(0), pipe(.14)], .7, M['birch'], 10), rod('pipe', [pipe(.12), pipe(.5), pipe(.84)], [1.5, 1.8, 2] if big else [1.2, 1.5, 1.7], wood, 18), rod('bell', [pipe(.82), pipe(.92), pipe(1)], [2, 2.7, 4.3] if big else [1.7, 2.9, 2.3], wood, 24)]
        out += [rod('ring', [pipe(k), pipe(k + .025)], 2.25 if big else 1.9, M['steel'], 18) for k in (.16, .48, .8)] + [orb('key', 1.2, M['steel'], tuple(a + b for a, b in zip(pipe(k), (x, -1.5, 1)))) for k in (.26, .34, .42, .56, .64, .72) for x in (-.8, .9)]
        out += arm(coat, skin, [(8, -1, 31), (14, -9, 31), (2.4, *pipe(.36)[1:])]) + arm(coat, skin, [(-8, -1, 31), (-14, -10, 28), (-2.4, *pipe(.64)[1:])]); turn = -24 if big else 26
    if kind == 'bassoon':                               # a tall one, across the body
        pipe = lambda k: (-13 + 26 * k, -13.5, 7 + 66 * k)
        out += [rod('bassoon', [pipe(0), pipe(.5), pipe(1)], [3.1, 2.7, 1.9], M['varnish'], 22), rod('wing', [(x + 3.6, y, z - 1) for x, y, z in (pipe(.06), pipe(.52))], [2, 1.7], M['varnish'], 18), rod('top', [pipe(.97), pipe(1.03)], 2.6, M['white'], 20), rod('foot', [pipe(-.03), pipe(.03)], 3.6, M['metal'], 20)]
        out += [tube([(2.6, -13.5, 40), (4.5, -15.5, 45.5), (3, -15.5, 46.5), (0, -11, 43.4)], .7)] + [orb('key', 1.4, M['steel'], (pipe(k)[0] + x, -16, pipe(k)[2])) for k in (.16, .24, .32, .46, .56, .66) for x in (0,)]
        out += arm(coat, skin, [(8, -1, 31), (16, -8, 33), (6, -15.5, 46)][:2] + [(4.5, -16, 38)]) + arm(coat, skin, [(-8, -1, 31), (-17, -8, 25), (-7.5, -16, 23)]); turn = -8
    return move(out, Matrix.Rotation(math.radians(turn), 4, 'Z'))
w = L['winds']
part('winds', *[seen(m, (a * w['looks'] + b) * w['cell'][0] + w['foot'][0], -w['foot'][1], 0) for a, kind in enumerate(w['players']) for b in range(w['looks']) for m in wind(kind, b)])
# for the small picture in the module list: a few of them, large
def poster():
    out = []
    for kind, look, x, y in (('violin', 0, -330, -120), ('violin', 1, -170, -135), ('bass', 2, 340, -120), ('cello', 1, 185, -135)):
        ms = move(player(kind, look), Matrix.Scale(3.3, 4)); out += [seen(m, x, y, 120) for m in ms]
    return out
# for the drawing in the manual: a dozen of them in three rows, larger than on the stage, and the conductor. Without the hall: from straight above it stands in the way of everybody
def tutti():
    out = []
    for who, look, x, y, z, k in (('horn', 1, -250, 25, 10, 1.75), ('trumpet', 0, -115, 32, 10, 1.75), ('flute', 0, 20, 32, 10, 1.75), ('clarinet', 1, 140, 30, 10, 1.75), ('timpani', 0, 300, 15, 10, 1.75),
                                  ('harp', 0, -400, -60, 60, 1.9), ('violin', 0, -265, -80, 60, 2), ('viola', 1, -130, -70, 60, 2), ('cello', 2, 165, -75, 60, 2), ('bass', 1, 390, -70, 60, 2),
                                  ('violin', 1, -330, -152, 110, 2.1), ('cello', 0, 290, -152, 110, 2.1), ('conductor', 0, 0, -152, 110, 2.1)):
        ms = conductor() + move(conductorarm(), place3(8, 0, 31, ('Y', -28))) + move(conductorarm(), place3(-8, 0, 31, ('Y', 208))) if who == 'conductor' else band_(who) if who in b['players'] else wind(who, look) if who in w['players'] else player(who, look)
        out += [seen(m, x, y, z) for m in move(ms, Matrix.Scale(k, 4))]
    return out
if ONLY & {'sketch', 'whole'}: part('poster', *tutti())
elif 'thumb' in ONLY: part('poster', *poster())
else: part('poster', box('nothing', 0, 1, 0, 1, 0, 1, M['ivory']))

def assemble():
    stand(); put('stage', 'stage', *MID); put('hall', 'hall', *MID); put('cast', 'cast', 0, 0); put('band', 'band', 0, 0); put('poster', 'poster', *MID)
    for k in L['keys']:
        if 'join' in k: put(f"join{k['id']}", 'join', k['join'] + 3, k['y'] + k['h'] / 2)
        put(f"plate{k['id']}", f"plate{k['w']}", k['x'] + k['w'] / 2, k['y'] + k['h'] / 2)
    for i, (x, y, _, _) in enumerate(L['covers']): put(f'cover{i}', f'cover{i}', x, y)
    for s in L['slots']: put('slot_' + s['id'], 'slot', s['x'] + s['w'] / 2, s['y'] + s['h'] / 2)
    for s in L['windows']: put('win_' + s['id'], 'win_' + s['id'], s['x'] + s['w'] / 2, s['y'] + s['h'] / 2)
    s = L['like']; put('like', 'like', s['x'] + s['w'] / 2, s['y'] + s['h'] / 2); put('winds', 'winds', 0, 0)
