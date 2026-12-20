# ORCHESTRA: a stage with steps, and the wooden players that stand on it. Runs inside ../make.py
exec(compile((HERE.parent / 'lumen.py').read_text(encoding='utf-8'), 'lumen.py', 'exec'))
g, hall = L['stage'], L['hall']; MID = (g['x'] + g['w'] / 2, g['y'] + g['h'] / 2)
for name, *look in (('floor', '#c58a4a', .42, 0, .5), ('birch', '#e6c18e', .4, 0, .5), ('velvet', '#7d1630', .95), ('gold', '#e0ac4c', .22, 1), ('varnish', '#b4501c', .2, 0, 1), ('amber', '#8e3510', .2, 0, 1), ('ebony', '#17100f', .3, 0, .6), ('cheek', '#e58d7a', .6),
                    ('violin', '#b22c46', .35, 0, .6), ('viola', '#cf7030', .35, 0, .6), ('cello', '#23767a', .35, 0, .6), ('bass', '#2c477c', .35, 0, .6), ('coat', '#1b1a22', .3, 0, .7), ('shirt', '#f4ecd8', .5),
                    ('skin0', '#efcfa2', .4, 0, .5), ('skin1', '#8d5a34', .4, 0, .5), ('skin2', '#d09a64', .4, 0, .5), ('hair0', '#4a2414', .5), ('hair1', '#15100f', .5), ('hair2', '#e0a03c', .5), ('hair3', '#cfc8bd', .5)): M[name] = material(name, *look)
grain(M['floor'], '#a2642c', '#dca662'); next(n for n in M['floor'].node_tree.nodes if n.type == 'MAPPING').inputs['Scale'].default_value = (.35, 4, 3)

part('stage', rim(lambda i: rounded(g['w'] + 14, g['h'] + 14, 12, i, 12)), flat(rounded(g['w'] + 1, g['h'] + 1, 6)))
part('plate', loft('plate', edge(lambda i: rounded(120, 20, 4, i, 8), -1, 6, 2, 4), M['ivory'], 40))
part('cover', loft('cover', edge(lambda i: rounded(124, 58, 6, i, 8), -1, 2.4, 1, 3), M['satin'], 40), *[loft('rivet', [([(x + s * 53, y) for x, y in circle(3.2 * math.cos(a), 24)], 2.4 + 2 * math.sin(a)) for a in (0, .5, 1, 1.4)], M['brass'], 60) for s in (-1, 1)])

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
# for the small picture in the module list: a few of them, large
def poster():
    out = []
    for kind, look, x, y in (('violin', 0, -330, -120), ('violin', 1, -170, -135), ('bass', 2, 340, -120), ('cello', 1, 185, -135)):
        ms = move(player(kind, look), Matrix.Scale(3.3, 4)); out += [seen(m, x, y, 120) for m in ms]
    return out
if 'thumb' in ONLY: part('poster', *poster())
else: part('poster', box('nothing', 0, 1, 0, 1, 0, 1, M['ivory']))

def assemble():
    stand(); put('stage', 'stage', *MID); put('hall', 'hall', *MID); put('cast', 'cast', 0, 0); put('poster', 'poster', *MID)
    for k in L['keys']: put(f"plate{k['id']}", 'plate', k['x'] + k['w'] / 2, k['y'] + k['h'] / 2)
    for i, (x, y) in enumerate(L['covers']): put(f'cover{i}', 'cover', x, y)
