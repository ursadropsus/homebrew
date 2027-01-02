# The MIXING DESK in layers (see layout.json): tray, deck of black glass, housing, plates; in the deck and, darker, across the plates an engraving: a planet, its moon, orbits, and a V
# written as a constellation. Runs inside ../make.py
import random
T = -L['view']['top']; Z = L['levels']; DECK = Z['deck']       # how far up a part is seen per px of height: down(z) sets it right again
down = lambda z: T * z
M['glass'] = material('glass', '#0b0d13', .16, 0, .3); M['tray'] = material('tray', '#5d6577', .34, 1)
M['plate'] = material('plate', '#2a303c', .4, .55); M['house'] = material('house', '#2c3240', .36, .6); M['steelplate'] = material('steelplate', '#4a5364', .36, .75)
M['pane'] = material('pane', '#05070b', .25); M['gap'] = material('gap', '#030405', .7)
for n, c, rough, metal in (('dark', '#4b5364', .3, 1), ('hue', '#0fa3cf', .28, 1), ('steel', '#aab4c6', .24, 1), ('chrome', '#c3ccdb', .16, 1), ('bezel', '#1b2029', .22, .8), ('inlay', '#3a4a5e', .4, .8), ('letter', '#b9c6d8', .22, 1), ('keycap', '#39414f', .34, 0), ('keylit', '#1d7f9c', .26, 0), ('keyback', '#e0832a', .3, 0), ('keyred', '#d8433f', .3, 0)): M[n] = material(n, c, rough, metal, .4 if not metal else 0)
for n, k in (('keylit', .32), ('keyback', .22), ('keyred', .3)): b = M[n].node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = b.inputs['Base Color'].default_value; b.inputs['Emission Strength'].default_value = k
if not VARIANT: M['inlay'] = material('inlay', '#1b222d', .5, .6)
S, F, B = L['strip'], L['fader'], L['bus']
def at(w, h, r, x0, y0, z, n=6): return [(px + x0 + w / 2 - W / 2, py + H / 2 - y0 - h / 2 - down(z)) for px, py in rounded(w, h, r, 0, n)]
def plate(name, x0, y0, x1, y1, top, mat, holes=(), r=5, cut=1.8, base=DECK):
    ms = raised(name, [at(x1 - x0, y1 - y0, r, x0, y0, top)] + [at(w, h, q, x, y, top)[::-1] for x, y, w, h, q in holes], top - base - 2 * cut, cut, M[mat])      # raised() puts the cut on both sides
    for me in ms: me.transform(Matrix.Translation((0, 0, (base + cut - .04) * U)))
    part(name, *ms)
R, P = 11, L['plates']                                          # R = how wide the slope round a screen is
part('tray', box('traybed', -W/2, W/2, -H/2, H/2, -D, DECK - 4, M['tray']), box('deck', -W/2 + 4, W/2 - 4, -H/2 + 4, H/2 - 4, DECK - 5, DECK, M['glass'])); plate('rim', 0, 0, W, H, 7, 'tray', [(9, 9, W - 18, H - 18, 5)], L['corner'], 2.5, -D)
plate('house', *P['house'], Z['house'], 'house', [(x - R, y - R, w + 2 * R, h + 2 * R, 7) for x, y, w, h in L['screens'].values()], 7, 3)
plate('row', *P['row'], 0, 'plate'); plate('side', *P['side'], 0, 'plate'); plate('bus', *P['bus'], Z['bus'], 'steelplate', cut=2.4)
def slope(name, x, y, w, h, top):                                # from the front of the housing down to the glass
    rings = [(at(w + 2 * i, h + 2 * i, q, x - i, y - i, z), z) for i, q, z in ((R + 1, 8, top - .6), (R - 2, 7, top - 1.2), (2, 4, 2), (0, 3, .6))]
    part(name, loft(name, [(pts, z) for pts, z in rings], M['bezel'], 30, cap=False), mesh(name + 'line', [(px * U, py * U, 1.4 * U) for i in (3.4, 2) for px, py in at(w + 2 * i, h + 2 * i, 4, x - i, y - i, 1.4)], [(k, (k + 1) % 28, 28 + (k + 1) % 28, 28 + k) for k in range(28)], M['chrome']), box(name + 'pane', x - 2 - W/2, x + w + 2 - W/2, H/2 - y - h - 2, H/2 - y + 2, 0, .4, M['pane']))
for n, q in L['screens'].items(): slope('scr_' + n, *q, Z['house'])
def sunk(name, w, h, t=2.2, lip='plate'): part(name, frame(name, w + 2 * t + 2, h + 2 * t + 2, 4, 1.4, .9, .5, M[lip]), loft(name + 'gap', [(rounded(w + 2 * t, h + 2 * t, 3.4), .1), (rounded(w + 2 * t - .1, h + 2 * t - .1, 3.4), .3)], M['gap']))
sunk('scr_name', *S['name'][2:], 1.5); sunk('scr_meter', *S['meter'][2:], 1.2); sunk('well_small', *S['mute'][2:], 1.6)
for n, (x, m) in L['busses'].items(): sunk('scr_' + n, *m[2:], 2, 'steelplate')
for k in L['keys']: sunk('well_' + k[0], k[4], k[5], 2, 'house' if k[3] < 100 else 'plate')
part('backrim', frame('backrim', [k for k in L['keys'] if k[0] == 'back'][0][4] + 17, 42 + 17, 6, 5, 3.5, 1.6, M['chrome']))
for n, q in (('slot', F), ('busslot', B)): part(n, frame(n + 'frame', 10, q['travel'] + 42, 5, 2.4, 1.2, .6, M['dark']), loft(n + 'hole', [(rounded(5.6, q['travel'] + 37, 2.6), .1), (rounded(5.5, q['travel'] + 36.9, 2.6), .4)], M['gap']))
part('collar', loft('collar', [(circle(r, 72), z) for r, z in ((18, 0), (17.4, 1), (16.4, 1.2), (15.6, .2))], M['dark'], 30, cap=False), loft('pit', [(circle(15.6, 48), .1), (circle(15.5, 48), .2)], M['gap']))
part('bolt', loft('bolt', edge(lambda i: circle(4.6 - i, 40), 0, 2.4, 1.2, 3), M['steel']), loft('bolthole', [(hexagon(2.3, 1), 2.3), (hexagon(2.2, 1), 2.6)], M['gap']))
part('rail', box('rail', -737, 737, -7, 7, 0, 3, M['dark']), *[(lambda me: (me.transform(Matrix.Translation(((i * 46 - 713) * U, 0, 0))), me)[1])(loft(f'railhole{i}', [(circle(2.6, 20), 3), (circle(2.5, 20), 3.2)], M['gap'])) for i in range(32)])
if not VARIANT:
    for i in range(S['n']): plate(f'strip{i}', S['x'] + i * S['w'] + 1, 477, S['x'] + (i + 1) * S['w'] - 1, 918, 0, 'plate', r=3, cut=1.6)
# what moves: turned caps without their line (the page draws that), the fader's cap, keys: up, on, the way back, muted. Keys are tall, so one sees their front
Q = L['sprites']
for n in ('dark', 'hue', 'steel'): part(n, *knob('small', n)[:3])
part('fader', *knob('fader', 'steel')[1:])
for n, m in (('key', 'keycap'), ('keylit', 'keylit'), ('keyback', 'keyback'), ('keyred', 'keyred')): part(n, loft(n, edge(lambda i: rounded(Q[n][2], Q[n][3], 3, i, 6), -13, 0, 2.2, 5), M[m], 40))
# lines beside the faders, printed
mid = F['low'] - F['travel'] / 2; x = lambda i: S['x'] + i * S['w'] + S['fader']
L['print'].append({'ink': 'ink', 'rects': [(x(i) - 17, F['low'] - F['travel'] * n / 8 - .5, 9 if n % 2 == 0 else 5, 1) for i in range(S['n'] if not VARIANT else 0) for n in range(9)] + [(q[0] - 20, B['low'] - B['travel'] * n / 12 - .5 + down(Z['bus']), 11 if n % 3 == 0 else 6, 1.2) for q in L['busses'].values() for n in range(13)]})
for q in [q for q in L['print'] if 'at' in q]: q['at'][1] += down(Z['house'])
if VARIANT != 2 and 'letters' in L:                              # the rest of the name, standing on the deck
    word, lx, ly, cap = L['letters']; ms = raised('letters', [[(lx + a - W / 2, H / 2 - ly + b - down(DECK + 7)) for a, b in q] for q in lettering.text(word, MAKER['display'], cap)[0]], 7, 1.2, M['letter'])
    for me in ms: me.transform(Matrix.Translation((0, 0, DECK * U)))
    part('letters', *ms)

# ---------- the inlay: lines as fine ridges with two sloping sides, stars as small pyramids ----------
taken = []
if not VARIANT:
    for i in range(S['n']):
        x = S['x'] + i * S['w']; taken += [(x + a[0] - d, a[1] - d, x + a[0] + a[2] + d, a[1] + a[3] + d) for a, d in ((S['name'], 5), (S['meter'], 3))] + [(x + S['fader'] - 5, mid - F['travel'] / 2 - 22, x + S['fader'] + 5, mid + F['travel'] / 2 + 22)]
        taken += [(x + S[n][0] - S[n][2] / 2 - 3, S[n][1] - S[n][3] / 2 - 3, x + S[n][0] + S[n][2] / 2 + 3, S[n][1] + S[n][3] / 2 + 3) for n in ('mute', 'solo')] + [(x + S['w'] / 2 - 18, y - 18, x + S['w'] / 2 + 18, y + 18) for y in S['knobs'].values()]
free = lambda x, y: 10 < x < W - 10 and 10 < y < H - 10 and not any(a < x < c and b < y < d for a, b, c, d in taken)
LOW = DECK if VARIANT else 0      # it lies on the deck, or on the plates
verts, faces = [], []
THIN = 1 if VARIANT else .8
names = (900, 500, 1540, 604)
def ridge(points, r, apart=False):
    """a line along points ((x, y), close together), left out wherever something else is"""
    r *= THIN
    run = []
    for p in [*points, None]:
        if p and free(*p) and not (apart and names[0] < p[0] < names[2] and names[1] < p[1] < names[3]): run.append(p); continue
        if len(run) > 1:
            base = len(verts)
            for i, (x, y) in enumerate(run):
                (ax, ay), (bx, by) = run[max(0, i - 1)], run[min(len(run) - 1, i + 1)]; d = math.hypot(bx - ax, by - ay) or 1; nx, ny = -(by - ay) / d * r, (bx - ax) / d * r
                verts.extend(((x + nx, y + ny, .02), (x, y, r * .75), (x - nx, y - ny, .02)))
            for i in range(len(run) - 1): q = base + 3 * i; faces.extend(((q, q + 1, q + 4, q + 3), (q + 1, q + 2, q + 5, q + 4)))
        run = []
def straight(a, b, step=3): n = max(1, math.ceil(math.dist(a, b) / step)); return [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]
def star(x, y, r, long=1.7):
    if not free(x, y): return
    q = len(verts); ring = [(math.cos(math.pi * i / 4) * (r * long if i % 2 == 0 else r * .42), math.sin(math.pi * i / 4) * (r * long if i % 2 == 0 else r * .42)) for i in range(8)]
    verts.extend([(x + a, y + b, .02) for a, b in ring] + [(x, y, r * .4)]); faces.extend((q + i, q + (i + 1) % 8, q + 8) for i in range(8))
def ball(o, lines, step, r):
    (cx, cy), R, lean, nod = o['at'], o['r'], math.radians(o['lean']), math.radians(o['nod'])
    def at(lon, lat):
        x, y, z = math.cos(lat) * math.sin(lon), math.sin(lat), math.cos(lat) * math.cos(lon)
        y, z = y * math.cos(nod) + z * math.sin(nod), z * math.cos(nod) - y * math.sin(nod)
        return (cx + R * (x * math.cos(lean) - y * math.sin(lean)), cy - R * (x * math.sin(lean) + y * math.cos(lean))) if z > 0 else None
    def draw(points, r):
        run = []
        for p in [*points, None]:
            if p: run.append(p)
            elif run: ridge(run, r); run = []
    fine = [i * step for i in range(int(360 / step) + 1)]
    for a in range(0, 360, lines): draw([at(math.radians(a), math.radians(b)) for b in fine if b <= 75] , r); draw([at(math.radians(a), -math.radians(b)) for b in fine if b <= 75], r)
    for b in range(-75, 76, lines): draw([at(math.radians(a), math.radians(b)) for a in fine], r * (1.9 if b == 0 else 1))
    ridge([(cx + R * math.cos(math.radians(a)), cy + R * math.sin(math.radians(a))) for a in fine], r * 2.1)
ball(L['planet'], 15, .5, .62); ball(L['moon'], 30, 2, .55)
(cx, cy), R = L['planet']['at'], L['planet']['r']
for i, (a, b, turn) in enumerate(L['orbits']):       # the far half goes behind the planet
    t, run = math.radians(turn), []
    for k in range(2401):
        u = math.tau * k / 2400; px, py = a * math.cos(u), b * math.sin(u); x, y = cx + px * math.cos(t) - py * math.sin(t), cy - 330 + px * math.sin(t) + py * math.cos(t)
        if py < 0 and math.hypot(x - cx, y - cy) < R + 3: ridge(run, .8, True); run = []
        else: run.append((x, y))
    ridge(run, .8, True)
# names (the large one only on the empty slab: strips would cut it to pieces, and variant 2 is a patch for when they stand there): each stroke of a letter is a line between stars
for text, x, y, cap, size in L['names'][(0 if VARIANT == 1 else 1):]:
    s = MAKER['display']
    for ch in text:
        strokes = [] if ch == ' ' else s.get('swap', {}).get(ch) or lettering.STROKES[ch]; seen, wide = set(), s['w'] * lettering.WIDTH.get(ch, 1)
        for q in strokes:
            closed = q[0] == 'o'; pts = [(x + o[0] * cap * wide, y - o[1] * cap) for o in (q[1:] if closed else q)]
            for p, n in zip(pts, pts[1:] + (pts[:1] if closed else [])): ridge(straight(p, n), size * .36)
            for p in pts:
                if p not in seen: seen.add(p); star(*p, size)
        x += cap * ((wide if ch != ' ' else s['w'] * .6) + s['space'])
rnd = random.Random(5); sky = []
while len(sky) < 330:
    p = (rnd.uniform(14, W - 14), rnd.uniform(14, H - 14))
    if math.hypot(p[0] - cx, p[1] - cy) > R + 12 and math.hypot(p[0] - L['moon']['at'][0], p[1] - L['moon']['at'][1]) > 78 and all(math.dist(p, o) > 16 for o in sky) and not (900 < p[0] < 1560 and 500 < p[1] < 596): sky.append(p)
for p in sky: star(*p, .8 + 2.2 * rnd.random() ** 4)
for start in range(9):                               # and a few small figures among them
    at = sky[start * 31]; seen = {at}
    for _ in range(4):
        near = sorted((q for q in sky if q not in seen and 26 < math.dist(at, q) < 120), key=lambda q: math.dist(at, q))
        if not near: break
        to = near[0]; d = math.dist(at, to); u = ((to[0] - at[0]) / d, (to[1] - at[1]) / d); ridge(straight((at[0] + u[0] * 5, at[1] + u[1] * 5), (to[0] - u[0] * 5, to[1] - u[1] * 5)), .42); seen.add(to); at = to
part('inlay', mesh('inlay', [((x - W / 2) * U, (H / 2 - y - down(LOW)) * U, (z + LOW) * U) for x, y, z in verts], faces, M['inlay'], 20))

def assemble():
    inks = printed(); wear(M['tray'], '#5d6577', None, .05, 5, (W, H, 7))
    for n, c in (('plate', '#2a303c'), ('house', '#2c3240'), ('steelplate', '#4a5364')): wear(M[n], c, inks, .03, 0, (W * 9, H * 9, 900), knocks=0)
    for n in ('tray', 'rim', 'house', 'row', 'side', 'bus', 'inlay', *(['letters'] if 'letters' in PARTS else []), *('scr_' + n for n in L['screens'])): put(n, n)
    def on(key, name, x, y, z=0): put(key, name, x, y + down(z), z)
    for i, (x, y, z) in enumerate([(x, y, Z['house']) for x, y in ((27, 26), (1340, 250), (1340, 90), (1340, 402))] + [(x, y, Z['bus']) for x in (1604, 1832) for y in (489, 906)] + [(x, 906, 0) for x in (24, 97)] + [(x, 456, 0) for x in (24, 1834)]): on(f'bolt{i}', 'bolt', x, y, z)
    for i, y in enumerate((490, 906)): on(f'rail{i}', 'rail', 849, y, DECK)
    for k in L['keys']: on('well_' + k[0], 'well_' + k[0], k[2], k[3], Z['house'] if k[3] < 100 else 0)
    k = [k for k in L['keys'] if k[0] == 'back'][0]; on('backrim', 'backrim', k[2], k[3], Z['house'])
    for n, (x, m) in L['busses'].items(): on('slot_' + n, 'busslot', x, B['low'] - B['travel'] / 2, Z['bus']); on('mtr_' + n, 'scr_' + n, m[0] + m[2] / 2, m[1] + m[3] / 2, Z['bus'])
    if not VARIANT:
        for i in range(S['n']):
            x = S['x'] + i * S['w']; put(f'strip{i}', f'strip{i}'); put(f'slot{i}', 'slot', x + S['fader'], mid)
            for n in ('name', 'meter'): a = S[n]; put(f'scr_{n}{i}', 'scr_' + n, x + a[0] + a[2] / 2, a[1] + a[3] / 2)
            for n in ('mute', 'solo'): put(f'well_{n}{i}', 'well_small', x + S[n][0], S[n][1])
            for n, y in S['knobs'].items(): put(f'collar_{n}{i}', 'collar', x + S['w'] / 2, y)
    for n in Q: put('s_' + n, n, Q[n][0], Q[n][1], 0 if len(Q[n]) < 4 else 6 if n in ('keylit', 'keyred') else 13)
