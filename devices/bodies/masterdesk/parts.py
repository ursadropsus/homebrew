# The MASTERING DESK in layers (see layout.json), a sister of the MIXING DESK in warmer metal: tray, sunken deck of black glass, housing, a plate per stage, a brass ring for the sun.
# Runs inside ../make.py
import random
T = -L['view']['top']; Z = L['levels']; DECK = Z['deck']; down = lambda z: T * z       # how far up a part is seen per px of height
INK = '#2b2622', '#2e2925', '#574a3c'
METAL = {'tone': '#3a2b18', 'glue': '#4c2816', 'width': '#193731', 'loud': '#54431f'}; SHELF = '#0e0b0a'       # bronze, copper, verdigris, pale gold
M['glass'] = material('glass', '#0d0b0b', .16, 0, .3); M['tray'] = material('tray', '#6d6150', .34, 1)
M['plate'] = material('plate', INK[0], .4, .55); M['house'] = material('house', INK[1], .36, .6)
for n, c in METAL.items(): M['m_' + n] = material('m_' + n, c, .36, .62)
M['shelf'] = material('shelf', SHELF, .42, .5)
M['pane'] = material('pane', '#080605', .25); M['gap'] = material('gap', '#050403', .7)
for n, c, rough, metal in (('dark', '#57504a', .3, 1), ('steel', '#b9b0a2', .24, 1), ('chrome', '#d6c9b4', .16, 1), ('brass', '#c8964a', .2, 1), ('bezel', '#211c19', .22, .8), ('inlay', '#15110e', .45, .6), ('inlaid', '#6e5430', .3, 1), ('tick', '#cdb892', .4, .3), ('planet', '#3a2f25', .12, .2),
    ('keycap', '#443d37', .34, 0), ('keylit', '#d69a2c', .28, 0), ('keyback', '#b93a22', .3, 0), ('keybrass', '#a87a35', .24, .7)): M[n] = material(n, c, rough, metal, .4 if not metal else 0)
for n, k in (('keylit', .3), ('keyback', .18)): b = M[n].node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = b.inputs['Base Color'].default_value; b.inputs['Emission Strength'].default_value = k
(SX, SY), SR, SO = L['sun']['at'], L['sun']['r'], L['sun']['ring']
def at(w, h, r, x0, y0, z, n=6): return [(px + x0 + w / 2 - W / 2, py + H / 2 - y0 - h / 2 - down(z)) for px, py in rounded(w, h, r, 0, n)]
def plate(name, x0, y0, x1, y1, top, mat, holes=(), r=5, cut=1.8, base=DECK):
    ms = raised(name, [at(x1 - x0, y1 - y0, r, x0, y0, top)] + [at(w, h, q, x, y, top)[::-1] for x, y, w, h, q in holes], top - base - 2 * cut, cut, M[mat])
    for me in ms: me.transform(Matrix.Translation((0, 0, (base + cut - .04) * U)))
    part(name, *ms)
R, P = 11, L['plates']
part('tray', box('traybed', -W/2, W/2, -H/2, H/2, -D, DECK - 4, M['tray']), box('deck', -W/2 + 4, W/2 - 4, -H/2 + 4, H/2 - 4, DECK - 5, DECK, M['glass'])); plate('rim', 0, 0, W, H, 7, 'tray', [(9, 9, W - 18, H - 18, 5)], L['corner'], 2.5, -D)
plate('house', *P['house'], Z['house'], 'house', [(x - R, y - R, w + 2 * R, h + 2 * R, 7) for x, y, w, h in L['screens'].values()], 7, 3); plate('row', *P['row'], 0, 'plate')
for n, (x0, x1) in L['stages'].items(): plate('st_' + n, x0, 525, x1, 918, 0, 'm_' + n, r=6, cut=2.2); y0, y1 = L['rows']['shelf']; plate('sh_' + n, x0 + 8, y0, x1 - 8, y1, 1.8, 'shelf', r=7, cut=.9, base=-1)
def slope(name, x, y, w, h, top):                                # from the front of the housing down to the glass
    rings = [(at(w + 2 * i, h + 2 * i, q, x - i, y - i, z), z) for i, q, z in ((R + 1, 8, top - .6), (R - 2, 7, top - 1.2), (2, 4, 2), (0, 3, .6))]
    part(name, loft(name, rings, M['bezel'], 30, cap=False), mesh(name + 'line', [(px * U, py * U, 1.4 * U) for i in (3.4, 2) for px, py in at(w + 2 * i, h + 2 * i, 4, x - i, y - i, 1.4)], [(k, (k + 1) % 28, 28 + (k + 1) % 28, 28 + k) for k in range(28)], M['brass']), box(name + 'pane', x - 2 - W/2, x + w + 2 - W/2, H/2 - y - h - 2, H/2 - y + 2, 0, .4, M['pane']))
for n, q in L['screens'].items(): slope('scr_' + n, *q, Z['house'])
def sunk(name, w, h, t=2.2, lip='plate'): part(name, frame(name, w + 2 * t + 2, h + 2 * t + 2, 4, 1.4, .9, .5, M[lip]), loft(name + 'gap', [(rounded(w + 2 * t, h + 2 * t, 3.4), .1), (rounded(w + 2 * t - .1, h + 2 * t - .1, 3.4), .3)], M['gap']))
for k in L['keys']: sunk('well_' + k[0], k[4], k[5], 2, 'house' if k[3] < 100 else 'plate')
sunk('scr_needle', *L['needle'][2:], 2.5, 'brass'); part('needlerim', frame('needlerim', L['needle'][2] + 18, L['needle'][3] + 18, 9, 6, 4, 1.8, M['dark']), frame('needleline', L['needle'][2] + 8, L['needle'][3] + 8, 6, 1.6, 4.4, .6, M['brass']))
part('backrim', frame('backrim', [k for k in L['keys'] if k[0] == 'back'][0][4] + 17, 42 + 17, 6, 5, 3.5, 1.6, M['brass']))
for n, r in (('mid', 33), ('small', 22.5)):
    part('collar_' + n, loft('collar' + n, [(circle(q, 96), z) for q, z in ((r + 2.6, 0), (r + 1.8, 1.2), (r + .6, 1.4), (r - .4, .2))], M['brass'] if n == 'mid' else M['dark'], 30, cap=False), loft('pit' + n, [(circle(r - .4, 64), .1), (circle(r - .5, 64), .2)], M['gap']))
# the large dials: a stepped brass collar, a groove in which the page lights how far it is turned, and a fine lip round it
part('collar_hero', loft('hcollar', [(circle(q, 160), z) for q, z in ((58.5, .2), (58, 2.6), (56.5, 3.4), (53.4, 3.4), (52.4, 2.2), (50.6, 2), (49.6, .2))], M['brass'], 30, cap=False), loft('hpit', [(circle(49.8, 96), .1), (circle(49.7, 96), .2)], M['gap']),
     loft('hgroove', [(circle(66, 160), .1), (circle(65.8, 160), .15)], M['gap'], 30), loft('hlip', [(circle(q, 160), z) for q, z in ((68, 0), (67.6, 1.4), (66.4, 1.6), (65.6, .2))], M['brass'], 30, cap=False))
FK = L['kinds']['fader']; sunk('slot', 7, FK['travel'] + 30, 2, 'brass')
part('bolt', loft('bolt', edge(lambda i: circle(4.6 - i, 40), 0, 2.4, 1.2, 3), M['steel']), loft('bolthole', [(hexagon(2.3, 1), 2.3), (hexagon(2.2, 1), 2.6)], M['gap']))
# the planets, one per stage, each in a brass socket: TONE has bands from dark to bright, GLUE is held by rings, WIDTH has a moon on either side, LOUDNESS is a small hot one with craters
def ball(name, r, mat, x=0, y=0, h=1, squash=.8): return loft(name, [([(px + x, py + y) for px, py in circle(r * math.cos(a), 72)], h + r * squash * math.sin(a)) for a in [math.pi / 2 * i / 14 for i in range(14)]] + [([(px + x, py + y) for px, py in circle(.2, 72)], h + r * squash)], M[mat], 60)
def socket(name, r, x=0): return loft(name, [([(px + x, py) for px, py in circle(q, 72)], z) for q, z in ((r + 4, 0), (r + 3.5, 2.2), (r + 2, 2.6), (r, .8))], M['brass'], 30, cap=False)
for n, c, rough in (('p_tone', '#5a4022', .14), ('p_glue', '#542a1e', .14), ('p_width', '#1f4740', .14), ('p_loud', '#6a5530', .3), ('band1', '#2a1c0e', .3), ('band2', '#a88346', .3)): M[n] = material(n, c, rough, .1, .6)
def hoop(name, r, t, h, tilt, mat):      # a ring round a planet, seen at a slant
    o, i = ([(a * math.cos(u), a * tilt * math.sin(u)) for u in [math.tau * k / 120 for k in range(120)]] for a in (r + t, r)); return loft(name, [(i, h), (i, h + 1), (o, h + 1), (o, h)], M[mat], 30, cap=False)
def belt(name, r, at, wide, mat):      # a stripe across a ball, a hair above it
    vs, fs = [], []; n = 40
    for k in range(n + 1):
        for e in (at - wide / 2, at + wide / 2): y = r * e; x = math.sqrt(max(0, r * r - y * y)) * (-.97 + 1.94 * k / n); vs.append((x * U, y * U, (1.3 + .8 * math.sqrt(max(0, r * r - x * x - y * y))) * U))
    return mesh(name, vs, [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(n)], M[mat], 60)
part('planet_tone', socket('sk1', 15), ball('b1', 15, 'p_tone'), *[belt(f'bl{i}', 15, a, w, m) for i, (a, w, m) in enumerate(((-.62, .22, 'band1'), (-.22, .2, 'band1'), (.16, .12, 'band2'), (.5, .2, 'band2')))])
part('planet_glue', socket('sk2', 15), ball('b2', 10.5, 'p_glue'), hoop('h1', 13, 2.6, 5, .5, 'brass'))
part('planet_width', socket('sk3', 11), ball('b3', 11, 'p_width'), ball('b3l', 3.6, 'chrome', -20, 0), ball('b3r', 3.6, 'chrome', 20, 0))
part('planet_loud', socket('sk4', 15), ball('b4', 15, 'p_loud'), *[loft(f'cr{i}', [([(px + x, py + y) for px, py in circle(q, 32)], 1 + .8 * math.sqrt(225 - x * x - y * y) + z) for q, z in ((r, -.9), (r * .8, .7), (r * .6, .1))], M['band1'], 30) for i, (x, y, r) in enumerate(((-4, 4, 3.4), (5, -2, 2.6), (-2, -7, 2)))])
# the sun's ring: turned brass in steps, with a knurled band; inside it slopes down to the glass
def tooth(r, d, n=180): return [((r + (d if i % 4 < 2 else 0)) * math.cos(math.tau * i / (n * 4)), (r + (d if i % 4 < 2 else 0)) * math.sin(math.tau * i / (n * 4))) for i in range(n * 4)]
part('sunring', loft('sunouter', [(circle(r, 720), z) for r, z in ((SO, 0), (SO, 7), (SO - 1.6, 8.6), (SO - 7, 8.6), (SO - 8, 7.6))], M['dark'], 25, cap=False), loft('sunband', [(tooth(SO - 8, -1.2), 7.6), (tooth(SO - 9.5, -1.2), 12), (circle(SO - 12, 720), 13.5), (circle(SO - 15, 720), 13.5)], M['brass'], 20, cap=False),
     loft('suninner', [(circle(r, 720), z) for r, z in ((SO - 15, 13.5), (SO - 16, 12), (SO - 36, 7), (SR + 5, 2.6), (SR + 3, 3.4), (SR + 1, 3.2), (SR, .4))], M['brass'], 25, cap=False), loft('sunpane', [(circle(SR + .5, 360), .2), (circle(SR, 360), .5)], M['pane']))
# what moves: turned caps without their line (the page draws that), keys: up, on, the way back, and the blue one for what it was before
Q = L['sprites']
part('hero', *knob('hero', 'steel')[:3], loft('crown', [(circle(q, 120), z) for q, z in ((35.5, 30), (35.2, 31.6), (34, 32), (32.4, 31.8), (31.8, 30.6))], M['brass'], 30, cap=False)); part('mid', *knob('mid', 'steel')[:3]); part('small', *knob('small', 'dark')[:3]); part('fader', *knob('fader', 'steel')[1:])
for n, m in (('key', 'keycap'), ('keylit', 'keylit'), ('keyback', 'keyback'), ('keybrass', 'keybrass')): part(n, loft(n, edge(lambda i: rounded(Q[n][2], Q[n][3], 3, i, 6), -13, 0, 2.2, 5), M[m], 40))
for q in L['print'][:2]: q['at'][1] += down(Z['house'])

# lines: round every knob a scale; engraved across everything the orbits round the sun, with stars between them
verts, faces = [], []
# an engraved line that is only a short piece between two words looks like a scratch: those are left out (75)
def ridge(points, r, up=.75):
    base = len(verts)
    for i, (x, y) in enumerate(points):
        (ax, ay), (bx, by) = points[max(0, i - 1)], points[min(len(points) - 1, i + 1)]; d = math.hypot(bx - ax, by - ay) or 1; nx, ny = -(by - ay) / d * r, (bx - ax) / d * r
        verts.extend(((x + nx, y + ny, .02), (x, y, r * up), (x - nx, y - ny, .02)))
    for i in range(len(points) - 1): q = base + 3 * i; faces.extend(((q, q + 1, q + 4, q + 3), (q + 1, q + 2, q + 5, q + 4)))
def star(x, y, r, long=1.7):
    q = len(verts); ring = [(math.cos(math.pi * i / 4) * (r * long if i % 2 == 0 else r * .42), math.sin(math.pi * i / 4) * (r * long if i % 2 == 0 else r * .42)) for i in range(8)]
    verts.extend([(x + a, y + b, .02) for a, b in ring] + [(x, y, r * .4)]); faces.extend((q + i, q + (i + 1) % 8, q + 8) for i in range(8))
def made(name, mat, low):
    global verts, faces
    part(name, mesh(name, [((x - W / 2) * U, (H / 2 - y - down(low)) * U, (z + low) * U) for x, y, z in verts], faces, M[mat], 20)); verts, faces = [], []
R_ = L['rows']; FT = FK['travel']
for lot in (0, 1):
  for _, x, y, kind in L['dials']:
    if (kind == 'small') != lot: continue
    r, n, big = {'hero': (72, 40, 8), 'mid': (41, 10, 5), 'small': (29, 10, 5)}[kind]
    for i in range(n + 1):
        a = math.radians(-225 + 270 / n * i); p, q = ((8, 1.1) if i % big == 0 else (4, .6)) if kind == 'hero' else ((6, .8) if i % big == 0 else (3.5, .6))
        ridge([(x + k * math.cos(a), y + k * math.sin(a)) for k in (r, r + p)], q)
  if lot: made('ticks2', 'tick', 2.1); break
  for _, x in L['faders']:
    for i in range(7):
        y = R_['main'] + FT / 2 - FT * i / 6; n, q = (11, 1.1) if i == 3 else (7, .7)
        for sx in (-1, 1): ridge([(x + sx * k, y) for k in (19, 19 + n)], q)
  made('ticks', 'tick', .4)
# each plate has an engraving that says what it does: TONE waves from long to short, GLUE rings that hold, WIDTH arcs that open to both sides, LOUDNESS rays; the sunken deck the orbits round the sun
deck = lambda x, y: 1306 < x < 1842 and 527 < y < 916 and math.hypot(x - SX, y - SY) > SO + 6 and not (x > 1690 and y < 675)
FAR = {'hero': 84, 'mid': 50, 'small': 99}
def free(x, y):      # no line through what one reads or turns
    if not 574 < y < R_['shelf'][0] - 3: return False
    if any(math.hypot(x - dx, y - dy) < FAR[k] or k != 'small' and abs(x - dx) < 62 and (abs(y - R_['name']) < 12 or abs(y - R_['value']) < 14) for _, dx, dy, k in L['dials']): return False
    if any(abs(x - fx) < 34 and (604 < y < 756 or abs(y - R_['name']) < 12 or abs(y - R_['value']) < 12) for _, fx in L['faders']): return False
    nx, ny, nw, nh = L['needle']; return not (nx - 9 < x < nx + nw + 9 and ny - 30 < y)
def engrave(points, where, r=.7, least=26):
    run = []
    for p in points:
        if where(*p): run.append(p); continue
        if run and math.dist(run[0], run[-1]) > least: ridge(run, r)
        run = []
    if run and math.dist(run[0], run[-1]) > least: ridge(run, r)
within = lambda n: (lambda x, y: L['stages'][n][0] + 5 < x < L['stages'][n][1] - 5 and free(x, y))
hero = lambda p: next((x, y) for q, x, y, k in L['dials'] if q == p)
for k in range(3):      # a wave in TONE's head: long in the bass, short in the air
    engrave([(x, R_['head'] + 9 * (1 - .28 * k) * math.sin(5.2 * (1.0062 ** (x - 130) - 1) + .35 * k)) for x in range(134, 392)], lambda x, y: True, (1, .7, .5)[k], 16)
(hx, hy), (wx, wy), (px_, py_) = hero('above'), hero('width'), hero('push')
for k in range(12): engrave([(hx + (88 + 15 * k) * math.cos(a), hy + (88 + 15 * k) * math.sin(a)) for a in [math.tau * i / 720 for i in range(721)]], within('glue'), .9 if k % 3 == 1 else .6, 66)
for s_ in (-1, 1):
    for k in range(8): engrave([(wx + s_ * (18 + 11 * k + (84 + 9 * k) * math.cos(a)), wy + (88 + 9 * k) * math.sin(a)) for a in [-1.5 + 3 * i / 240 for i in range(241)]], within('width'), .9 if k % 3 == 1 else .6, 14)
for i in range(72):
    a = math.tau * i / 72; engrave([(px_ + k * math.cos(a), py_ + k * math.sin(a)) for k in range(86, 108 if i % 2 else 150, 2)], within('loud'), .9 if i % 4 == 0 else .6, 10)
made('inlay', 'inlay', 0)
for k, r in enumerate((204, 226, 252, 282, 316)): engrave([(SX + r * math.cos(a), SY + r * math.sin(a)) for a in [math.tau * i / 1440 for i in range(1441)]], deck, .9 if k % 2 else .6, 30)
rnd = random.Random(11)
for _ in range(60):
    p = (rnd.uniform(1310, 1840), rnd.uniform(530, 914))
    if deck(*p): star(*p, .8 + 2 * rnd.random() ** 4)
for i in range(96):
    a = math.tau * i / 96; engrave([(SX + k * math.cos(a), SY + k * math.sin(a)) for k in range(SO + 7, SO + (24 if i % 4 == 0 else 13), 2)], deck, .9 if i % 4 == 0 else .6, 2)
made('inlay2', 'inlay', DECK)

PL = lambda n: (L['stages'][n][1] - {'loud': 32, 'width': 89}.get(n, 82), R_['head'])
def assemble():
    inks = printed(); wear(M['tray'], '#6d6150', None, .05, 5, (W, H, 7))
    for n, c in (('plate', INK[0]), ('house', INK[1]), ('shelf', SHELF), *(('m_' + n, c) for n, c in METAL.items())): wear(M[n], c, inks, .03, 0, (W * 9, H * 9, 900), knocks=0)
    for n in ('tray', 'rim', 'house', 'row', 'ticks', 'ticks2', 'inlay', 'inlay2', *(k + n for n in L['stages'] for k in ('st_', 'sh_')), *('scr_' + n for n in L['screens'])): put(n, n)
    def on(key, name, x, y, z=0): put(key, name, x, y + down(z), z)
    for i, (x, y, z) in enumerate([(x, y, Z['house']) for x, y in ((27, 26), (1227, 92), (1227, 266), (1227, 440))] + [(x, 498, 0) for x in (23, 1837)] + [(x, 910, 0) for a, b in L['stages'].values() for x in (a + 9, b - 9)]): on(f'bolt{i}', 'bolt', x, y, z)
    for k in L['keys']: on('well_' + k[0], 'well_' + k[0], k[2], k[3], Z['house'] if k[3] < 100 else 0)
    k = [k for k in L['keys'] if k[0] == 'back'][0]; on('backrim', 'backrim', k[2], k[3], Z['house'])
    for n, x, y, kind in L['dials']: put('collar_' + n, 'collar_' + kind, x, y, 1.8 if kind == 'small' else 0)
    for n, x in L['faders']: put('slot_' + n, 'slot', x, L['rows']['main'])
    x, y, w, h = L['needle']; put('scr_needle', 'scr_needle', x + w / 2, y + h / 2); put('needlerim', 'needlerim', x + w / 2, y + h / 2)
    for n, (a, b) in L['stages'].items(): put('planet_' + n, 'planet_' + n, *PL(n))
    on('sunring', 'sunring', SX, SY, DECK + 8)
    for n in Q: put('s_' + n, n, Q[n][0], Q[n][1], 0 if len(Q[n]) < 4 else 6 if n == 'keylit' else 9 if n == 'keybrass' else 13)
