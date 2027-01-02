# The MIXING DESK: a steel tray, a sheet of black glass in it, wells for keys, slots for faders; and inlaid in the glass, in fine metal ridges that catch the light of the
# place, a planet, its moon, orbits, and names written as constellations. Runs inside ../make.py
import random
M['glass'] = material('glass', COL['paint'], .2, 0, .12); M['glass'].node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .16
M['tray'] = material('tray', '#5d6577', .34, 1)
for n, c, rough, metal in (('dark', '#4b5364', .3, 1), ('hue', '#0fa3cf', .28, 1), ('steel', '#aab4c6', .24, 1), ('chrome', '#c3ccdb', .16, 1), ('inlay', '#96aecb', .28, 1), ('keycap', '#2b313f', .28, 0), ('keylit', '#1d7f9c', .26, 0), ('keyback', '#e0832a', .3, 0), ('keyred', '#d8433f', .3, 0)): M[n] = material(n, c, rough, metal, .5 if not metal else 0)
for n, k in (('keylit', .32), ('keyback', .3), ('keyred', .3)): b = M[n].node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = b.inputs['Base Color'].default_value; b.inputs['Emission Strength'].default_value = k
if not VARIANT: M['inlay'] = material('inlay', '#1d2634', .5, .6)      # under the strips only a dark engraving, which the page lights round the mouse (desklight.js): bright lines there fought with the controls
def slab(w, h, r, z0, z1, cut): return edge(lambda i: rounded(w, h, r, i, 4), z0, z1, cut, 2)
part('tray', loft('tray', slab(W, H, L['corner'], -D, -5, 4), M['tray'], 25)); part('glass', loft('glass', slab(W - 9, H - 9, 5, -8, 0, 2.4), M['glass'], 25))
S, F = L['strip'], L['fader']
def window(name, w, h, t=5, z=2, mat='tray'): part(name, frame(name, w + 2 * t, h + 2 * t, 4, t, z, min(.45 * t, .35 * z), M[mat]), box(name + 'floor', -w/2, w/2, -h/2, h/2, 0, .3, M['black']))
def well(name, w, h, t=3.5, z=2.2, mat='tray'): part(name, frame(name, w + 2 * t, h + 2 * t, 4, t - .5, z, .8, M[mat]), box(name + 'floor', -w/2 - .6, w/2 + .6, -h/2 - .6, h/2 + .6, 0, .3, M['black']))
for n, (x, y, w, h) in L['screens'].items(): window('scr_' + n, w, h, 8, 9, 'chrome')
window('scr_name', *S['name'][2:], 4, 4); window('scr_meter', *S['meter'][2:], 2.5); well('well_small', *S['mute'][2:], 2.5)
for n, (x, m) in L['busses'].items(): window('scr_' + n, *m[2:], 2.5)
for k in L['keys']: well('well_' + k[0], k[4], k[5], *((7, 6, 'chrome') if k[0] == 'back' else ()))
part('slot', frame('slotframe', 9, F['travel'] + 42, 4, 2.5, 2.2, .7, M['chrome']), box('slothole', -2.4, 2.4, -F['travel']/2 - 18, F['travel']/2 + 18, 0, .4, M['black']))
part('collar', loft('collar', [(circle(r, 72), z) for r, z in ((18.4, 0), (18, 1.6), (17.2, 2.2), (16.2, 2.2), (15.6, 1.4), (15.6, .2))], M['chrome'], 30, cap=False), loft('pit', [(circle(15.6, 48), .1), (circle(15.5, 48), .2)], M['black']))
part('rod', loft('rod', edge(lambda i: rounded(1.6, 416, .7, i, 3), 0, 1.7, .6, 2), M['chrome'], 30))
# a steel triangle on each corner, held by a screw
c = 34
part('bracket', loft('bracket', edge(lambda i: [(i * 1.2, -i * 1.2), (i * 1.2, -c + i * 2.6), (c - i * 2.6, -i * 1.2)], 0, 3.2, 1.2, 3), M['steel'], 25), *[(lambda me: (me.transform(Matrix.Translation((9.5 * U, -9.5 * U, 3 * U))), me)[1])(loft(n, r, M[m])) for n, r, m in (('bolt', edge(lambda i: circle(4.2 - i, 40), 0, 2, 1.2, 3), 'chrome'), ('bolthole', [(hexagon(2.1, 1), 1.9), (hexagon(2, 1), 2.2)], 'black'))])
# what moves: turned caps without their line (the page draws that), the fader's cap, keys: up, on, the way back, muted
Q = L['sprites']
for n in ('dark', 'hue', 'steel'): part(n, *knob('small', n)[:3])
part('fader', *knob('fader', 'steel')[1:])
for n, m in (('key', 'keycap'), ('keylit', 'keylit'), ('keyback', 'keyback'), ('keyred', 'keyred')): part(n, loft(n, edge(lambda i: rounded(Q[n][2], Q[n][3], 3, i, 6), -6, 0, 3, 5), M[m], 40))

# ---------- the inlay: lines as ridges with two sloping sides, stars as small pyramids ----------
taken = [(x - 9, y - 9, x + w + 9, y + h + 9) for x, y, w, h in L['screens'].values()] + [(k[2] - k[4] / 2 - 9, k[3] - k[5] / 2 - 9, k[2] + k[4] / 2 + 9, k[3] + k[5] / 2 + 9) for k in L['keys']] + [(1358, 34, 1530, 50)]
mid = F['low'] - F['travel'] / 2
taken += [(1596, 640, 1850, 905), (16, 566, 110, 850)]      # the two faders at the right, and the words at the left, have a clear place of their own
if not VARIANT:
    for i in range(S['n']):
        x = S['x'] + i * S['w']; taken += [(x + a[0] - d, a[1] - d, x + a[0] + a[2] + d, a[1] + a[3] + d) for a, d in ((S['name'], 5), (S['meter'], 3))] + [(x + S['fader'] - 5, mid - F['travel'] / 2 - 22, x + S['fader'] + 5, mid + F['travel'] / 2 + 22)]
        taken += [(x + S[n][0] - S[n][2] / 2 - 3, S[n][1] - S[n][3] / 2 - 3, x + S[n][0] + S[n][2] / 2 + 3, S[n][1] + S[n][3] / 2 + 3) for n in ('mute', 'solo')] + [(x + S['w'] / 2 - 18, y - 18, x + S['w'] / 2 + 18, y + 18) for y in S['knobs'].values()]
free = lambda x, y: 10 < x < W - 10 and 10 < y < H - 10 and not any(a < x < c and b < y < d for a, b, c, d in taken)
verts, faces = [], []
THIN = 1 if VARIANT == 1 else .8
names = (900, 500, 1540, 596)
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
part('inlay', mesh('inlay', [((x - W / 2) * U, (H / 2 - y) * U, z * U) for x, y, z in verts], faces, M['inlay'], 20))

def assemble():
    wear(M['tray'], '#5d6577', None, .05, 5, (W, H, -5)); wear(M['glass'], COL['paint'], printed(), .015, 3, (W - 9, H - 9, 0), ('#465066', 1))
    put('tray', 'tray'); put('glass', 'glass'); put('inlay', 'inlay')
    for i, (x, y, a) in enumerate(((5, 5, 0), (W - 5, 5, -90), (W - 5, H - 5, 180), (5, H - 5, 90))):
        put(f'corner{i}', 'bracket', x, y)
        for o in objs[f'corner{i}']: o.rotation_euler.z = math.radians(a)
    for n, (x, y, w, h) in L['screens'].items(): put('scr_' + n, 'scr_' + n, x + w / 2, y + h / 2)
    for k in L['keys']: put('well_' + k[0], 'well_' + k[0], k[2], k[3])
    for n, (x, m) in L['busses'].items(): put('slot_' + n, 'slot', x, mid); put('scr_' + n, 'scr_' + n, m[0] + m[2] / 2, m[1] + m[3] / 2)
    if not VARIANT:
        for i in range(S['n']):
            x = S['x'] + i * S['w']; put(f'slot{i}', 'slot', x + S['fader'], mid); put(f'rod{i}', 'rod', x + 1, 690)
            for n in ('name', 'meter'): a = S[n]; put(f'scr_{n}{i}', 'scr_' + n, x + a[0] + a[2] / 2, a[1] + a[3] / 2)
            for n in ('mute', 'solo'): put(f'well_{n}{i}', 'well_small', x + S[n][0], S[n][1])
            for n, y in S['knobs'].items(): put(f'collar_{n}{i}', 'collar', x + S['w'] / 2, y)
    for n in Q: put('s_' + n, n, Q[n][0], Q[n][1], 0 if len(Q[n]) < 4 else 3.5 if n in ('keylit', 'keyred') else 8)
