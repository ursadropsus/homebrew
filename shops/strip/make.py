"""THE LATE SHIFT at NEON COAST: the seventh shop one walks about in (docs/career.md). The hotel's arcade at street level, four in the
morning: one comes down in its lift, the sea on the right through arches, on the left Fosforo's print shop with its inks under black
light, and at the end, behind padded doors, Veloura's club, just closed.

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P shops\\strip\\make.py -- [options]
      --samples 160    render quality      --scale 1    0.5 = a quick look      --only arrive,club,...    which stills (see the end)

Space: metres. One arrives at y = -3 and looks along +y; the arcade is 2 * WIDE wide and ends at the club's door (y = DOOR). Each place is
built in a space of its own: x right as one stands before it, y away from whoever comes in, z up. Tools are the night market's and the back alley's.
"""
from pathlib import Path
HERE = Path(__file__).resolve().parent; exec(compile((HERE.parent / 'alley' / 'make.py').read_text(encoding='utf-8').split('for part_ in (')[0], 'alley/make.py', 'exec'))
WIDE, DOOR, ROOF, SEA = 1.75, 5.4, 3.5, -3.4; FOSFORO, CLUB = T((-WIDE, 2.1, 0)) @ RZ(TURN), T((0, DOOR, 0)); q_ = np.random.default_rng(31)
LIME, ROSA, NARANJA, AMARILLO, VERDE, CIAN, NOCHE = '#c8ff2e', '#ff2f8e', '#ff7a1c', '#fff04a', '#38f0a0', '#2ec8ff', '#0d0a12'

# ---------- materials ----------
for n, c, r, k in (('lacquer', '#0c0a10', .09, 0), ('chrome', '#d6d6de', .12, 1), ('brassy', '#c79a4c', .24, 1), ('stucco', '#b98289', .85, 0), ('cornice', '#d8b9a8', .7, 0), ('trunk', '#5a4536', .9, 0), ('frond', '#1f3a22', .55, 0), ('road', '#1c1a22', .45, 0), ('kerb', '#6a6068', .8, 0), ('skin paper', '#e9dfc8', .8, 0), ('black wall', '#17131d', .75, 0), ('press', '#2a5a50', .4, .2), ('bakelite', '#160f10', .2, 0), ('coffee', '#1c0d06', .15, 0), ('china', '#efe9df', .25, 0), ('felt black', '#0b0a0d', .95, 0), ('sunburst', '#b4561a', .2, 0), ('skin drum', '#e6dcc6', .55, 0), ('gourd', '#9a6a2c', .5, 0), ('mopgrey', '#8d8a84', .95, 0), ('yellow bucket', '#d9a916', .4, 0)): material(n, rgb(c), r, .1, 4, 0, k)
def velvet(name, colour, sheen):
    N, L, b = nodes(name, rgb(colour), .9); b.inputs['Sheen Weight'].default_value = 1; b.inputs['Sheen Roughness'].default_value = .32; b.inputs['Sheen Tint'].default_value = (*rgb(sheen), 1); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 7; r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[1].position = .35, .7; c = rgb(colour); e[0].color, e[1].color = (*(x * .6 for x in c), 1), (*(x * 1.35 for x in c), 1); L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color'])
velvet('velvet', '#4a1f86', '#c9a0ff'); velvet('rose velvet', '#8a1f58', '#ffa0d0'); velvet('drape', '#2f1457', '#a880ff')
clear('tumbler', (.93, .95, 1), .02); clear('bottle a', (.75, .35, .12)); clear('bottle b', (.15, .5, .35)); clear('bottle c', (.85, .2, .45)); clear('soda', (1, .78, .08)); glow('moon', '#fff1d8', 26); glow('shade', '#ff8ab4', 2.6); glow('globe', '#ffd8a8', 7); glow('uv', '#6a2cff', 11); glow('under', '#9a3cff', 5); glow('glint', '#fff0ff', 9, False); glow('back bar', '#ff9a5c', 1.5); glow('tube warm', '#ffc890', 9); glow('ruby', '#ff2030', 10, False)
def terrazzo(name, ground, chips, rough=.16):
    """poured floor, polished: chips of stone in two sizes"""
    N, L, b = nodes(name, rough=rough); co = N.new('ShaderNodeNewGeometry'); last = None
    for i, (c, s) in enumerate(chips):
        v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = s; L.new(co.outputs['Position'], v.inputs['Vector']); g = N.new('ShaderNodeMath'); g.operation = 'LESS_THAN'; g.inputs[1].default_value = .24; L.new(v.outputs['Distance'], g.inputs[0]); m = N.new('ShaderNodeMix'); m.data_type = 'RGBA'; p, q = [x for x in m.inputs if x.type == 'RGBA'][:2]; p.default_value = (*rgb(ground), 1); q.default_value = (*rgb(c), 1); L.new(g.outputs[0], m.inputs[0])
        if last: L.new(last, p)
        last = [x for x in m.outputs if x.type == 'RGBA'][0]
    L.new(last, b.inputs['Base Color'])
terrazzo('terrazzo', '#57434e', (('#a77f84', 26), ('#241c28', 34), ('#d2b6a0', 47))); terrazzo('dark terrazzo', '#131019', (('#3a2c4c', 30), ('#58506a', 52)), .13); stained('ink floor', '#26232a', '#3a353c', '#121016', .6)
def quilted(name, colour):
    N, L, b = nodes(name, rgb(colour), .35); co, mp, k = N.new('ShaderNodeTexCoord'), N.new('ShaderNodeMapping'), N.new('ShaderNodeTexBrick'); return name
quilted('leatherette', '#5a1040')
def paper(name, a, shine=.0):
    """a print in ink that glows by itself under black light: shine = how much"""
    if name in M: return name
    N, L, b = nodes(name, rough=.6); t, u = N.new('ShaderNodeTexImage'), N.new('ShaderNodeUVMap'); u.uv_map = 'pattern'; L.new(u.outputs[0], t.inputs[0]); t.image = woven(name, np.asarray(a, np.float32)); t.extension = 'EXTEND'; L.new(t.outputs[0], b.inputs['Base Color']); L.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = shine; M[name].cycles.emission_sampling = 'NONE'; return name

MAKERS['fosforo']['display'].update(weight=.25, thin=.17); MAKERS['fosforo']['display']['swap'] = {'T': [[(-.42, 1), (1.42, 1)], [(.5, 0), (.5, 1)]]}      # as wide as the other letters are: on a poster one has to read it from across the road
# ---------- Fosforo's prints: knives, zigzags and ink that runs from one colour into the next ----------
def raster(text, maker, w, h, style='display'):
    """lettering as a mask, filling w × h (as wide as it must be)"""
    ps = lettering.text(text, MAKERS[maker][style], 100)[0]; xs = [x for p in ps for x, _ in p]; ys = [y for p in ps for _, y in p]; x0, y0 = min(xs), min(ys); kx, ky = w / (max(xs) - x0), h / (max(ys) - y0); wind = np.zeros((h, w), int); cx = np.arange(w) + .5
    for p in ps:
        for (ax, ay), (bx, by) in zip(p, p[1:] + p[:1]):
            ax, bx, ay, by = (ax - x0) * kx, (bx - x0) * kx, h - (ay - y0) * ky, h - (by - y0) * ky
            if ay == by: continue
            s = 1 if by > ay else -1
            for r in range(max(0, math.ceil(min(ay, by) - .5)), min(h, math.ceil(max(ay, by) - .5))): wind[r] += s * (cx > ax + (r + .5 - ay) * (bx - ax) / (by - ay))
    return wind != 0
def fat(m, n):
    for _ in range(n): k = m.copy(); k[1:] |= m[:-1]; k[:-1] |= m[1:]; k[:, 1:] |= m[:, :-1]; k[:, :-1] |= m[:, 1:]; m = k
    return m
def roll(h, *c): """the colours of one pull, one running into the other"""; p = hexes(*c); t = np.linspace(0, len(c) - 1, h); i = np.minimum(t.astype(int), len(c) - 2); f = (t - i)[:, None]; f = f * f * (3 - 2 * f); return p[i] * (1 - f) + p[i + 1] * f
MIX = [(ROSA, NARANJA, AMARILLO), (LIME, VERDE, CIAN), (AMARILLO, NARANJA, ROSA), (CIAN, VERDE, AMARILLO), (ROSA, '#b43cff', CIAN), (NARANJA, AMARILLO, LIME)]
halved = lambda a: (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4          # drawn twice as large, so that edges come out smooth
def poster(lines, seed, w=420, h=600, back=NOCHE):
    q = np.random.default_rng(seed); a = np.zeros((h * 2, w * 2, 3)) + hexes(back)[0]; yi, xi = np.mgrid[0:h * 2, 0:w * 2]; x, y = (xi + .5) / 2, (yi + .5) / 2; A_, B_, C_ = (MIX[(seed + i * 2) % len(MIX)] for i in range(3)); g = lambda m, mix, y0=0, y1=h: a.__setitem__(m, np.concatenate([np.repeat(roll(2, *mix)[:1], y0 * 2, 0), roll((y1 - y0) * 2, *mix), np.repeat(roll(2, *mix)[-1:], (h - y1) * 2, 0)])[yi[m]])
    kind = seed % 4; cx, cy = w / 2, h * (.33 if kind != 2 else .5); r, t = np.hypot(x - cx, y - cy), np.arctan2(y - cy, x - cx)
    if kind == 0: g((r < w * (.36 + .1 * np.abs(((t / 6.283 * 18) % 1) * 2 - 1))) & (r > w * .25), A_, 10, int(h * .66)); g((r < w * .21), C_, int(cy - w * .2), int(cy + w * .2)); a[(r < w * .15) & ((r // 10) % 2 == 0)] = hexes(back)[0]
    elif kind == 1: z = np.abs(((x / w * 5) % 1) * 2 - 1) * 52; g(((y + z) % 92 < 30) & (y < h * .62), A_, 0, int(h * .62)); g(((y + z) % 92 > 48) & ((y + z) % 92 < 60) & (y < h * .62), C_, 0, int(h * .62))
    elif kind == 2: g(((t / 6.283 * 22) % 1 < .5) & (r > 40), A_); g(r < w * .2, B_, int(cy - w * .2), int(cy + w * .2))
    else: d = np.abs(x - cx) * .9 + np.abs(y - cy); g((d % 68 < 32) & (d < w * .62), A_, 0, int(h * .7)); g(d < 36, B_, int(cy) - 36, int(cy) + 36)
    bh = [int(h * k) for _, k in lines]; top = h - sum(bh) - 18 * len(lines) - 24 if kind != 2 else (h - sum(bh) - 18 * len(lines)) // 2
    for i, ((text, _), b) in enumerate(zip(lines, bh)):
        m = np.zeros((h * 2, w * 2), bool); m[top * 2:(top + b) * 2, 68:w * 2 - 68] = raster(text, 'fosforo', w * 2 - 136, b * 2); f = fat(m, 22); a[fat(f, 12)] = hexes(back)[0]; a[f] = hexes((B_, C_, A_)[i % 3][1])[0]; a[fat(m, 8)] = hexes(back)[0]; g(m, (C_, A_, B_)[i % 3], top, top + b); top += b + 18
    e = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)); a[e < 18] = hexes(back)[0]; zz = (np.abs((np.where((x < 18) | (x > w - 19), y, x) % 28) - 14)) > e; g(zz & (e < 16), B_); return halved(a) * q.uniform(.9, 1, (h, w, 1))
SAYS = [(('GRAN', .16), ('BAILE', .2)), (('TODA LA', .11), ('NOCHE', .2)), (('CUMBIA', .17), ('ELECTRICA', .1)), (('HASTA', .12), ('EL SOL', .17)), (('SABADO', .2), ('22 HORAS', .09)), (('SOLO', .12), ('HOY', .22)), (('FIESTA', .17), ('EN EL MAR', .1)), (('BAILA', .22),), (('LUNA', .13), ('LLENA', .2)), (('ORGANO', .13), ('Y GUITARRA', .12))]
def print_(i, shine=.35): return paper(f'poster{i % 20}-{round(shine * 100)}', poster(SAYS[i % len(SAYS)], i % 20), shine)
def pasted(x0, x1, z0, z1, y, seed, shine=.1, tall=.95):
    """a wall of many years of posters, one over the other, torn at the edges"""
    q = np.random.default_rng(seed); n = 0; h = tall; w = h * .7
    for layer in range(3):
        for j in range(math.ceil((z1 - z0) / h)):
            for i in range(math.ceil((x1 - x0) / w)):
                if q.random() < (.25, .35, .6)[layer]: continue
                x, z = min(x0 + w * (i + .5) + q.uniform(-.05, .05), x1 - w * .5), min(z0 + h * (j + .5) + q.uniform(-.05, .05), z1 - h * .5); rag = q.random() < .45; cut = q.uniform(.25, .9) if rag else 1; seed_ = float(q.uniform(0, 9)); n += 1; lift = q.uniform(0, .03) if q.random() < .3 else 0
                at_ = lambda u, v: ((u - .5) * w, -.0012 * n - lift * max(0, u * 2 - 1.4) * v, (v - .5) * h if not rag else (.5 - (1 - v) * (cut + .05 * math.sin(u * 17 + seed_) + .03 * math.sin(u * 41 + seed_))) * h)
                me = sheet('bill', at_, 16, 3, print_(int(q.integers(20)), shine)); 
                if rag:
                    for l in me.loops: p = me.vertices[l.vertex_index].co; me.uv_layers['pattern'].data[l.index].uv = (p.x / w + .5, p.z / h + .5)
                A(me, x, y, z, 0, 0, q.uniform(-.035, .035))

# ---------- the arcade ----------
def arch(x0, x1, spring, n=18): r = (x1 - x0) / 2; return [(x0, 0), (x1, 0)] + [((x0 + x1) / 2 + r * math.cos(math.pi * i / n), spring + r * math.sin(math.pi * i / n)) for i in range(n + 1)]
def pierce(outer, holes, deep, mat, y=0): me = flat([outer, *[h[::-1] for h in holes]], deep, mat); return A(me, 0, y + deep / 2, 0, 0, TURN)
def box_out(w, h): return [(-w, 0), (w, 0), (w, h), (-w, h)]
def lamp(x, y, z, power=26):
    """a stepped glass lamp, as hotels had them"""
    A(lathe('rose', [(0, .05), (.17, .05), (.17, .03), (.12, .015), (0, .015)], 'brassy', 32), x, y, z); unlit(A(lathe('steps', [(.13, .015), (.13, -.05), (.1, -.05), (.1, -.1), (.065, -.1), (.065, -.145), (0, -.145)], 'globe', 32), x, y, z)); light((x, y, z - .24), power, (1, .68, .4), .1)
def arcade():
    B((-WIDE, -3.6, -.1), (WIDE, DOOR, 0), 'terrazzo', 0); [B((-WIDE + .18 + (2 * WIDE - .4) * s, -3.6, -.001), (-WIDE + .22 + (2 * WIDE - .4) * s, DOOR, .0025), 'brassy', 0) for s in (0, 1)]; [B((-WIDE + .2, y, -.001), (WIDE - .2, y + .012, .0022), 'brassy', 0) for y in np.arange(-3, DOOR, 1.4)]
    B((-WIDE - .2, -3.8, ROOF), (WIDE + .5, DOOR, ROOF + .2), 'cornice', 0); [B((s * WIDE - .14 * (s > 0), -3.6, ROOF - .1 - .07 * i), (s * WIDE + .14 * (s < 0) - s * .045 * i, DOOR, ROOF - .07 * i), 'cornice', .01) for s in (-1, 1) for i in range(3)]; [lamp(0, y, ROOF - .05, p) for y, p in ((-1.9, 15), (1.5, 9))]
    FR = T((WIDE, 0, 0)) @ RZ(-TURN)                                                                            # the side to the sea: x = -y
    inner(FR, lambda: pierce([(-DOOR, 0), (3.8, 0), (3.8, ROOF), (-DOOR, ROOF)], [[(x, z) for x, z in arch(-c - 1.05, -c + 1.05, 1.75)] for c in (-1.85, .95, 3.75)], .42, 'stucco'))
    for c in (-1.85, .95, 3.75): inner(FR, lambda: (A(line([(x, -.012, z) for x, z in arch(-c - 1.1, -c + 1.1, 1.75)[2:]], .022, 'cornice', 8)), [B((-c + s * 1.05 - .08, -.05, 1.66), (-c + s * 1.05 + .08, .46, 1.76), 'cornice', .01) for s in (-1, 1)], [rod((-c - 1.05, .36, z), (-c + 1.05, .36, z), r, 'brassy', n=10) for z, r in ((.98, .02), (.55, .009), (.2, .009))], rod((-c, .36, 0), (-c, .36, .98), .014, 'brassy', n=10)))          # a rail: from here on there is only the promenade
    B((WIDE - .012, -3.6, -.1), (WIDE + .435, DOOR - .1, .014), 'cornice', 0);          # over the floor: a wall with an opening down to the ground (`pierce`) leaves two sides of itself lying there in one plane, and they flicker
    B((-WIDE - .25, -3.6, 0), (-WIDE, -.5, ROOF), 'black wall', 0); inner(T((-WIDE, 0, 0)) @ RZ(TURN), lambda: pasted(-3.5, -.52, .25, 3.1, -.004, 5, .05)); B((-WIDE, -3.6, 0), (-WIDE + .03, -.5, .22), 'lacquer', .004)
def lift():
    """how one came down from the roof: its doors just shut, the hand on the way back up"""
    B((-WIDE, -3.95, 0), (WIDE, -3.6, ROOF), 'stucco', 0)
    def go():
        B((-.95, -.06, 0), (.95, .0, 2.55), 'lacquer', .01); B((-.72, -.075, 0), (.72, -.05, 2.15), 'brassy', .004); [[B((min(s * (.03 + .1 * i), s * (.09 + .1 * i)), -.09, .06), (max(s * (.03 + .1 * i), s * (.09 + .1 * i)), -.07, 2.09 - .05 * i), 'chrome' if i % 2 else 'brassy', .004) for i in range(6)] for s in (-1, 1)]
        A(line([(.34 * math.cos(a), -.09, 2.24 + .3 * math.sin(a)) for a in np.linspace(0, math.pi, 30)], .012, 'brassy', 8)); rod((0, -.095, 2.24), (.2, -.095, 2.42), .007, 'ruby'); [B((.3 * math.cos(a) - .006, -.085, 2.24 + .27 * math.sin(a) - .006), (.3 * math.cos(a) + .006, -.08, 2.24 + .27 * math.sin(a) + .006), 'globe', 0) for a in np.linspace(.15, math.pi - .15, 9)]; B((1.05, -.02, 1.0), (1.17, .0, 1.3), 'brassy', .004); unlit(A(ball(.022, 'globe', 14), 1.11, -.02, 1.2)); A(ball(.022, 'bakelite', 14), 1.11, -.02, 1.1)
    inner(T((0, -3.6, 0)) @ RZ(math.pi), go)
    for s in (-1, 1): A(lathe('urn', [(0, 0), (.16, 0), (.2, .05), (.17, .12), (.2, .3), (.24, .42), (.2, .42), (0, .36)], 'brassy', 32), s * 1.42, -3.3, 0); inner(T((s * 1.42, -3.3, .38)), lambda: [A(line([(0, 0, 0), (.16 * math.cos(a), .16 * math.sin(a), .4), (l * math.cos(a), l * math.sin(a), .4 + k)], lambda u: .024 * math.sin(3.1 * min(u * .95 + .05, 1)) + .001, 'frond', 4)) for a, l, k in [(q_.uniform(0, 6.28), q_.uniform(.25, .5), q_.uniform(-.15, .45)) for _ in range(26)]])
arcade(); lift()

# ---------- outside: the promenade, palms, the sea, the town across the bay ----------
def palm(x, y, h, seed, lean=.06):
    q = np.random.default_rng(seed); a = q.uniform(0, 6.28); top = Vector((x + math.cos(a) * lean * h, y + math.sin(a) * lean * h, h)); A(line([(x, y, 0), (x + .2 * (top.x - x), y + .2 * (top.y - y), h * .4), (x + .6 * (top.x - x), y + .6 * (top.y - y), h * .78), top], lambda u: .17 - .06 * u + .03 * (1 - u) ** 6, 'trunk', 14))
    for i in range(19):
        a = i * 2.4 + q.uniform(-.2, .2); up = q.uniform(-.5, 1.0); L_ = q.uniform(2.0, 2.7); pts = [top + Vector((math.cos(a), math.sin(a), 0)) * (L_ * t * (1 - .12 * t)) + Vector((0, 0, up * L_ * t * .55 - 1.35 * t * t * (1.15 - .3 * up))) for t in np.linspace(0, 1, 9)]; A(line(pts, lambda u: .022 * (1 - u) + .004, 'frond', 5)); v, f = [], []
        for t in np.linspace(.1, .985, 40):
            k = min(int(t * 8), 7); p = pts[k].lerp(pts[k + 1], t * 8 - k); d = (pts[k + 1] - pts[k]).normalized(); side = d.cross(Vector((0, 0, 1))).normalized(); l = .62 * math.sin(math.pi * (t * .86 + .1)) ** .7
            for s in (-1, 1): e = p + side * s * l * .8 + d * l * .55 - Vector((0, 0, l * .5)); n = len(v); v += [p - d * .02, p + d * .03, e]; f.append((n, n + 1, n + 2))
        A(mesh('leaflets', v, f, 'frond'))
DEEP_ = 14.4
def blinds_(c): y, x = np.mgrid[0:60, 0:30]; return shown('night door', hexes(c) * (.35 + .65 * np.exp(-((x - 20) ** 2 + (y - 14) ** 2) / 420))[..., None], .9, True)
def outside():
    B((WIDE + .42, -30, -.2), (6.3, DOOR + 18, -.03), 'kerb', .01); B((6.3, -30, -.3), (10.9, DOOR + 24, -.14), 'road', 0); B((10.9, -30, -.25), (13.2, DOOR + 24, -.03), 'kerb', .01); B((13.0, -30, -6), (13.3, DOOR + 24, .32), 'stucco', .02); [B((8.55, y, -.139), (8.67, y + 1.5, -.137), 'china', 0) for y in range(-28, 28, 4)]
    [palm(x, y, h, i, .05 + .03 * (i % 3)) for i, (x, y, h) in enumerate(((3.9, -3.2, 6.2), (3.8, 2.6, 7.0), (12.0, -1.2, 7.6), (12.2, 4.0, 6.9), (11.9, 9.6, 7.9), (12.1, -7, 7), (3.9, -9, 6.5)))]
    for y in (-4.2, 1.7, 7.4): rod((11.3, y, -.05), (11.3, y, 4.2), .045, 'dark tin', .03); A(line([(11.3, y, 4.2), (11.3, y, 4.55), (10.95, y, 4.7), (10.6, y, 4.55)], .025, 'dark tin', 8)); unlit(A(ball(.15, 'globe', 20), 10.6, y, 4.4)); light((10.6, y, 4.15), 260, (1, .6, .32), .15)
    src = (HERE.parent / 'alley' / 'street.py').read_text(encoding='utf-8'); exec(compile('def scooter' + src.split('def scooter')[1].split('def bags')[0], 'scooter', 'exec'), globals()); inner(T((4.15, 1.0, -.03)) @ RZ(1.9), scooter)
    B((WIDE + .42, DOOR - .1, -.1), (5.7, DOOR - .004, 8), 'stucco', 0); B((5.4, DOOR - .1, -.1), (5.7, DOOR + DEEP_, 8), 'stucco', 0); [B((WIDE + .42, DOOR - .16, z), (5.76, DOOR - .1, z + .1), 'cornice', .01) for z in (3.55, 3.75, 3.95)]      # the hotel goes on: its night door, and a sign that has always been there
    def night(): B((-.62, -.05, 0), (.62, 0, 2.35), 'brassy', .01); pane(1.06, 2.2, blinds_('#ffb870'), (0, -.055, 1.17)); [B((x - .012, -.075, .07), (x + .012, -.055, 2.27), 'brassy', 0) for x in (-.27, 0, .27)]; A(line([(-.05, -.07, .95), (-.05, -.13, 1.0), (-.05, -.13, 1.3), (-.05, -.07, 1.35)], .01, 'chrome', 8)); light((0, -.5, 1.4), 14, (1, .6, .3), .3)
    inner(T((4.6, DOOR - .1, -.03)), night); [(MODE.__setitem__(slice(0, 2), [1 if c == 'E' else 0, .3]), neon_text(c, .25, 'sky', (3.3, DOOR - .16, 3.1 - .37 * i), 'lumen', .012, 5 if i % 2 == 0 else 0, 'label')) for i, c in enumerate('HOTEL')]; MODE[:] = [0, 0.0]; B((3.08, DOOR - .13, 1.42), (3.52, DOOR - .1, 3.3), 'lacquer', .01)
    N, L, b = nodes('sea', rgb('#05070d'), .16); b.inputs['IOR'].default_value = 1.33; g = N.new('ShaderNodeNewGeometry'); hs = []
    for s, st in ((.10, (1, 1, 1)), (.45, (1, 1.8, 1)), (1.7, (1, 1.5, 1))): mp, n = N.new('ShaderNodeMapping'), N.new('ShaderNodeTexNoise'); mp.inputs['Scale'].default_value = st; n.inputs['Scale'].default_value = s; n.inputs['Detail'].default_value = 5; L.new(g.outputs['Position'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs['Vector']); hs.append(n.outputs[0])
    last = None
    for h_, s, d in zip(hs, (.5, .45, .35), (3.0, .8, .25)):
        k = N.new('ShaderNodeBump'); k.inputs['Strength'].default_value = s; k.inputs['Distance'].default_value = d; L.new(h_, k.inputs['Height'])
        if last: L.new(last.outputs[0], k.inputs['Normal'])
        last = k
    L.new(last.outputs[0], b.inputs['Normal']); put('market', mesh('sea', [(-4000, -4000, SEA), (4000, -4000, SEA), (4000, 4000, SEA), (-4000, 4000, SEA)], [(0, 1, 2, 3)], 'sea'))
    glow('town warm', '#ffb060', 26, False); glow('town cool', '#a8d0ff', 16, False); glow('town pink', '#ff4a9a', 22, False); material('hills', (.004, .004, .009), 1); q = np.random.default_rng(12)
    ridge = lambda a: 16 + 26 * (.5 + .5 * math.sin(a * 5 + 1)) ** 2 + 9 * math.sin(a * 13) + 4 * math.sin(a * 31); edge = lambda a: float(smooth(.02, .2, np.array(a)) * (1 - smooth(1.6, 1.9, np.array(a))))
    A(sheet('hills', lambda u, v: ((1500) * math.sin(.0 + 2.1 * u), (1500) * math.cos(.0 + 2.1 * u), SEA - 1 + max(ridge(2.1 * u) * edge(2.1 * u), 0) * 1.6 * v), 200, 1, 'hills'))
    for _ in range(520):
        a = .1 + 1.7 * q.random(); up = q.random() ** 2.6; r = 1480; unlit(A(ball(q.uniform(.5, 1.15), 'town ' + str(q.choice(['warm', 'warm', 'warm', 'cool', 'pink'])), 6), r * math.sin(a), r * math.cos(a), SEA + 2 + up * max(ridge(a) * edge(a), 0) * 1.4))
def sky():
    w, h = 2048, 1024; u, v = (np.arange(w) + .5) / w, (np.arange(h) + .5) / h; A_, E = np.meshgrid(-(u - .5) * 2 * math.pi, (v - .5) * math.pi); d = np.stack([np.cos(E) * np.cos(A_), np.cos(E) * np.sin(A_), np.sin(E)], -1); el = np.maximum(np.degrees(E), 0); c = lambda *k: np.array(k); f = lambda k: np.exp(-el / k)[..., None]; out = c(.0035, .0035, .011) + c(.020, .011, .046) * f(26) + c(.085, .022, .070) * f(8) + c(.10, .030, .034) * f(2.6); s = np.clip(d @ np.array(MOON), -1, 1); out += c(.20, .15, .16) * (np.exp(-(1 - s) * 260))[..., None] + c(.05, .035, .06) * np.exp(-(1 - s) * 28)[..., None]
    p = d[..., 0] / (d[..., 2] + .09), d[..., 1] / (d[..., 2] + .09); rng = np.random.default_rng(6); n = np.zeros(el.shape); amp = 1.0
    for o in range(6):
        for _ in range(4): k = .5 * 1.9 ** o * rng.uniform(.7, 1.3); t = rng.normal(1.2, .4); n += amp * np.sin((p[0] * math.sin(t) * .5 + p[1] * math.cos(t)) * k + rng.uniform(0, 6.28) + 1.2 * np.sin(p[0] * k * .3 + rng.uniform(0, 6))) / 4
        amp *= .6
    cl = (smooth(.15, 1.0, n) * smooth(1, 6, el) * smooth(55, 20, el))[..., None]; out = out * (1 - .7 * cl) + cl * (c(.016, .010, .026) + c(.15, .10, .13) * np.exp(-(1 - s) * 22)[..., None] + c(.05, .012, .035) * f(10)); st = rng.random((h, w)) > .9994; out += (st * smooth(8, 30, el) * rng.random((h, w)) ** 3 * 1.5)[..., None] * (1 - cl)
    im = bpy.data.images.new('sky', w, h, float_buffer=True); im.colorspace_settings.name = 'Linear Rec.709'; o = np.ones((h, w, 4), np.float32); o[..., :3] = out; im.pixels.foreach_set(o.ravel()); im.pack(); return im
MOON = Vector((math.sin(math.radians(-3.5)) * math.cos(math.radians(7.6)), math.cos(math.radians(-3.5)) * math.cos(math.radians(7.6)), math.sin(math.radians(7.6)))); outside(); say('outside', len(scene.objects))
for part_ in ('veloura.py', 'fosforo.py'): exec(compile((HERE / part_).read_text(encoding='utf-8'), part_, 'exec')); say(part_, len(scene.objects))

# ---------- the night ----------
FRAME = Matrix(); w_ = bpy.data.worlds.new('night'); scene.world = w_; w_.use_nodes = True; N, L = w_.node_tree.nodes, w_.node_tree.links; tx = N.new('ShaderNodeTexEnvironment'); tx.image = sky(); L.new(tx.outputs[0], N['Background'].inputs[0]); N['Background'].inputs[1].default_value = float(opt('sky', 1))
d_ = bpy.data.lights.new('moonlight', 'SUN'); d_.energy = .55; d_.color = (.78, .80, 1); d_.angle = .012; o = bpy.data.objects.new('moonlight', d_); o.matrix_world = MOON.to_track_quat('Z', 'Y').to_matrix().to_4x4(); scene.collection.objects.link(o); o.visible_glossy = False
DISC = A(lathe('disc', [(0, 0), (1, 0)], 'moon', 64)); DISC.matrix_world = T(MOON * 2600) @ MOON.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Scale(2600 * math.tan(math.radians(.95)), 4); DISC.visible_diffuse = DISC.visible_shadow = False
for o in scene.objects:
    if o.type == 'LIGHT' and o.data.type in ('POINT', 'SPOT'): o.visible_glossy = False
if opt('page', ''): exec(compile((HERE / 'page.py').read_text(encoding='utf-8'), 'page.py', 'exec')); sys.exit(0)
m = bpy.data.materials.new('air'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); v_, o_ = N.new('ShaderNodeVolumeScatter'), N.new('ShaderNodeOutputMaterial'); v_.inputs['Density'].default_value = float(opt('air', .014)); v_.inputs['Anisotropy'].default_value = .4; L.new(v_.outputs[0], o_.inputs['Volume']); M['air'] = m; inner(CLUB, lambda: A(box('air', (-HALF + .01, .3, .06), (HALF - .01, DEEP - .1, HIGH - .05), 'air')))

# ---------- stills ----------
camera(1.5, 0, 24, 4, 8); cam = scene.camera; W, H = round(1920 * SCALE), round(1080 * SCALE); scene.render.resolution_x, scene.render.resolution_y = W, H; scene.render.film_transparent = False; scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Medium High Contrast'; scene.view_settings.exposure = float(opt('exposure', .5))
scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_mode = 'RGB'; scene.render.image_settings.color_depth = '8'; cy = scene.cycles; cy.samples = SAMPLES; cy.max_bounces = 8; cy.volume_bounces = 0; cy.transparent_max_bounces = 24; cy.sample_clamp_indirect = 3; cy.sample_clamp_direct = 20
for k, v in (('volume_step_rate', 4), ('volume_max_steps', 64), ('use_light_tree', True)):
    if hasattr(cy, k): setattr(cy, k, v)
def look(at, to, lens, stop=8): cam.location = at; cam.rotation_euler = (Vector(at) - Vector(to)).to_track_quat('Z', 'Y').to_euler(); cam.data.lens = lens; cam.data.dof.aperture_fstop = stop; cam.data.dof.focus_distance = (Vector(at) - Vector(to)).length; cam.data.clip_end = 6000
def before(m, x, y, z, tx, ty, tz, lens, stop=8): look(m @ Vector((x, y, z)), m @ Vector((tx, ty, tz)), lens, stop)
VIEWS = {'arrive': lambda: look((.55, -3.0, 1.62), (-.15, 5, 1.72), 18, 11), 'fosforo': lambda: before(FOSFORO, .35, -2.6, 1.6, -.05, 3, 1.5, 17, 9), 'press': lambda: before(FOSFORO, .95, 1.0, 1.62, -1.55, 3.5, 1.1, 20, 7), 'band': lambda: before(FOSFORO, -.1, 1.0, 1.6, .7, 3.1, 1.0, 22, 6), 'corner': lambda: before(FOSFORO, -.5, 2.6, 1.5, 2.1, 5.3, 1.05, 21, 7), 'door': lambda: look((-.35, 1.9, 1.6), (.1, 7.5, 1.85), 22, 9),
         'club': lambda: before(CLUB, .6, 1.75, 1.68, -.1, 9, 1.5, 16, 11), 'bass': lambda: before(CLUB, -1.55, 3.55, 1.5, -3.6, 5.0, .85, 24, 5), 'bar': lambda: before(CLUB, -.6, 4.0, 1.55, 4.3, 7.3, 1.2, 19, 8), 'groove': lambda: before(CLUB, .55, 10.0, 1.72, -.05, 12.2, 1.3, 20, 7), 'sing': lambda: before(CLUB, -2.1, 9.5, 1.5, -3.75, 12.0, 1.25, 24, 5), 'back': lambda: before(CLUB, -.9, 12.95, 1.95, .25, 4, .9, 17, 11), 'sea': lambda: look((-.9, -.35, 1.6), (8, 3.1, 2.0), 19, 9)}
for name in opt('only', ','.join(VIEWS)).split(','): VIEWS[name](); scene.render.filepath = str(OUT / f'strip-{name}.png'); bpy.ops.render.render(write_still=True); say(name)
