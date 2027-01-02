"""The small pictures in the module list: a close-up of the one thing you know a module by. Runs inside make.py
(--only icon → icon.webp, 192 px square, see-through round the body: the tile's tint shows there).

Unlike every other picture the camera is free here, and screens are lit: what the page draws live is modelled as glowing lines.
    icon(at, span, ...)   at = the place on the front that is in the middle (px, y down), span = how many px fit across
      side, top           from where it is seen, in degrees: right of and above the middle; roll turns the picture
    glow(points, r, color)     a lit line along places on the front (px, y down)
"""
ICON_PX = 192
_lit = {}
def lit(color, power=1.0):
    if (color, power) not in _lit:
        m = material(f'lit{len(_lit)}', '#000000', 1); b = m.node_tree.nodes['Principled BSDF']
        b.inputs['Emission Color'].default_value = linear(color); b.inputs['Emission Strength'].default_value = power; b.inputs['Specular IOR Level'].default_value = 0
        _lit[color, power] = m
    return _lit[color, power]
def _add(me):
    o = bpy.data.objects.new('icon.' + me.name, me); scene.collection.objects.link(o); objs.setdefault('icon', []).append(o); return o
def _front(x, y, z): return ((x - W / 2) * U, (H / 2 - y) * U, z * U)
def dot(x, y, r, color, z=3, power=1.2): _add(mesh('dot', [_front(x, y, z)] + [_front(x + r * a, y + r * b, z) for a, b in circle(1, 40)], [(0, 1 + (i + 1) % 40, 1 + i) for i in range(40)], lit(color, power)))
def fill(pts, color, z=2, power=1.0): _add(mesh('fill', [_front(x, y, z) for x, y in pts], [tuple(range(len(pts)))[::-1]], lit(color, power)))
def glow(pts, r, color, z=3, power=1.2):
    """flat, with round corners: a strip per piece and a disc at every place"""
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        d = math.hypot(x1 - x0, y1 - y0) or 1; nx, ny = (y1 - y0) / d * r, -(x1 - x0) / d * r
        _add(mesh('strip', [_front(*q, z) for q in ((x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny))], [(0, 1, 2, 3)], lit(color, power)))
    for x, y in pts: dot(x, y, r, color, z, power)
curve = lambda f, a, b, n=60: [(a + (b - a) * i / n, f(i / n)) for i in range(n + 1)]
def tube(a, b, r, mat):                 # a solid rod between two places (x, y, z)
    p, q = Vector(_front(*a)), Vector(_front(*b)); me = loft('rod', [(circle(r, 24), 0), (circle(r, 24), (q - p).length / U)], mat, 40)
    me.transform(Matrix.Translation(p) @ (q - p).to_track_quat('Z', 'Y').to_matrix().to_4x4()); _add(me)

def haze(x, y, r, color, power=1.5, z=5):
    """light that fades outwards and lets through what lies under it"""
    m = bpy.data.materials.new('haze'); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; N.clear()
    co, sc, g, sq, up, em, tr, ad, to = (N.new('ShaderNode' + k) for k in ('TexCoord', 'Mapping', 'TexGradient', 'Math', 'Math', 'Emission', 'BsdfTransparent', 'AddShader', 'OutputMaterial'))
    sc.inputs['Scale'].default_value = (1 / (r * U),) * 3; g.gradient_type = 'SPHERICAL'; sq.operation = 'POWER'; sq.inputs[1].default_value = 2; up.operation = 'MULTIPLY'; up.inputs[1].default_value = power * 1.6; em.inputs[0].default_value = linear(color)
    K.new(co.outputs['Object'], sc.inputs[0]); K.new(sc.outputs[0], g.inputs[0]); K.new(g.outputs[1], sq.inputs[0]); K.new(sq.outputs[0], up.inputs[0]); K.new(up.outputs[0], em.inputs[1]); K.new(em.outputs[0], ad.inputs[0]); K.new(tr.outputs[0], ad.inputs[1]); K.new(ad.outputs[0], to.inputs[0])
    o = _add(mesh('haze', [(r * U * a, r * U * b, 0) for a, b in circle(1, 48)], [tuple(range(48))], m)); o.location = _front(x, y, z); o.visible_shadow = False
def rect(x0, y0, x1, y1, color, z=2, power=1.0): fill([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], color, z, power)
def screen(q, color, z=1.2): rect(q['x'], q['y'], q['x'] + q['w'], q['y'] + q['h'], color, z)
def pixels(rows, x, y, cell, colors, z=3, power=1.1, gap=.8):
    """a little picture of squares with its middle at x, y"""
    w, h = max(map(len, rows)) * cell, len(rows) * cell
    for j, row in enumerate(rows):
        for i, c in enumerate(row):
            if c in colors: a, b = x - w / 2 + i * cell, y - h / 2 + j * cell; rect(a, b, a + cell - gap, b + cell - gap, colors[c], z, power)
def wire(pts, r, color):                # a patch cable through places (x, y, z)
    m = material('wire' + color, color, .45, 0, .4); fine = []
    for k in range(len(pts) - 1):
        p = [Vector(pts[max(0, min(len(pts) - 1, k + d))]) for d in (-1, 0, 1, 2)]
        for i in range(10): t = i / 10; fine.append(.5 * (2 * p[1] + (p[2] - p[0]) * t + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * t * t + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * t ** 3))
    fine.append(Vector(pts[-1]))
    for a, b in zip(fine, fine[1:]): tube(a, b, r, m)
    for a in fine[1:-1]: ball_(a, r, m)
def ball_(at, r, mat, n=16):
    _add(loft('ball', [([(at[0] - W / 2 + r * math.cos(b) * a, H / 2 - at[1] + r * math.cos(b) * c) for a, c in circle(1, n)], at[2] + r * math.sin(b)) for b in [math.radians(-85 + 17 * i) for i in range(11)]], mat, 80))
def plug_(x, y, color, to): tube((x, y, 2), (x, y, 26), 8.5, M['black']); wire([(x, y, 26), (x, y, 38), *to], 5.5, color)
def lamps_():                           # the lamp keys of a gadget, on
    for q in L['keys']: x, y = q['x'] + q['w'] / 2, q['y'] + q['h'] / 2; rect(x - q['w'] / 2 + 4, y - q['h'] / 2 + 4, x + q['w'] / 2 - 4, y + q['h'] / 2 - 4, '#ffd23f', 6, 1.5); haze(x, y, 20, '#ffc030', 1, 8)
def dial(q, at, red=.72):               # a needle meter
    x, y, w, h = q['x'], q['y'], q['w'], q['h']; cx, cy, R = x + w / 2, y + h * 1.12, h * .82; P = lambda t, r: (cx + r * math.sin((t - .5) * 1.75), cy - r * math.cos((t - .5) * 1.75))
    glow([P(red * i / 20, R) for i in range(21)], 1.5, '#23201c', 2, 1); glow([P(red + (1 - red) * i / 8, R) for i in range(9)], 2.6, '#d8342a', 2, 1)
    for i in range(9): glow([P(i / 8, R), P(i / 8, R + 7)], 1.1, '#23201c', 2, 1)
    glow([P(at, h * .16), P(at, R + 3)], 1.9, '#16130f', 3, 1)
def head(x, y, k, z0, deep, dark, light, others):
    """the face that is drawn live in SINGER and CAPTIVE, from its head.json: every facet has one colour, by how it lies to the light, as on the page"""
    J = json.loads((HERE / 'head.json').read_text(encoding='utf-8')); v, f = J['v'], J['f']; pts = [(x + v[i] * k, y - (v[i + 1] + .12) * k, z0 + (v[i + 2] + 1) / 2 * deep) for i in range(0, len(v), 5)]; groups = {}
    for i in range(0, len(f), 4):
        A, B, C = (Vector(v[q * 5:q * 5 + 3]) for q in f[i:i + 3]); n = (B - A).cross(C - A).normalized(); n = -n if n.z < 0 else n
        lit_ = max(0, min(1, -.5 * n.x + .5 * n.y + .55 * n.z)); groups.setdefault(others.get(f[i + 3]) or tuple(round(lit_ * 9) / 9 * (q - p) + p for p, q in zip(dark, light)), []).append(tuple(f[i:i + 3]))
    for c, faces in groups.items(): _add(mesh('head', [_front(*p) for p in pts], faces, lit(c if isinstance(c, str) else '#%02x%02x%02x' % tuple(int(q) for q in c), 1), 1))
def shining(name, color, glow_, power, rough=.5):
    m = material(name, color, rough); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = linear(glow_); b.inputs['Emission Strength'].default_value = power; return m
def dice(seed):
    import random; return random.Random(seed)

def bigger(k, *names):                  # small loose pieces, so they can still be told apart
    for key, group in objs.items():
        if key.startswith(names):
            for o in group: o.scale = (k,) * 3

def icon(at, span, side=-14, top=16, roll=0, z=0, hide=(), show=(), bright=1.0, name='icon'):
    out(*show, *L.get('thumb', []))
    for key, group in objs.items():
        for o in group:
            if key.startswith(tuple(hide) or ('\0',)): o.hide_render = True
    see(*objs)
    cam.data.type = 'PERSP'; cam.data.angle = math.radians(24); far = span / 2 / math.tan(math.radians(12)) * U
    a, b = math.radians(side), math.radians(top); w = Vector((math.sin(a) * math.cos(b), math.sin(b), math.cos(a) * math.cos(b)))
    aim = Vector(_front(*at, z)); right = Vector((0, 1, 0)).cross(w).normalized()
    cam.matrix_world = Matrix.Translation(aim + w * far) @ Matrix((right, w.cross(right), w)).transposed().to_4x4() @ Matrix.Rotation(math.radians(roll), 4, 'Z')
    cam.data.clip_start = .1; cam.data.clip_end = 100
    room.inputs[1].default_value = .42 * bright * 1.25
    scene.render.resolution_x = scene.render.resolution_y = ICON_PX * 2; scene.render.resolution_percentage = 100
    scene.render.filepath = str(TMP / 'icon.png'); bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(scene.render.filepath); img.colorspace_settings.name = 'Non-Color'; img.alpha_mode = 'CHANNEL_PACKED'
    n = ICON_PX * 2; src = np.empty(n * n * 4, np.float32); img.pixels.foreach_get(src); src = src.reshape(n, n, 4)[::-1].copy(); src[..., :3] *= src[..., 3:]
    save(name, src.reshape(ICON_PX, 2, ICON_PX, 2, 4).mean((1, 3)))

def lfo():
    t = L['tube']; x, y, r = t['x'], t['y'], t['r']; dot(x, y, r - 1, '#07251a', 1.2, 1)
    for i in (-1, 0, 1): glow([(x - 56, y + i * 24), (x + 56, y + i * 24)] if i else [(x - 60, y), (x + 60, y)], .8, '#1d5a3d', 1.6); glow([(x + i * 24, y - 56), (x + i * 24, y + 56)], .8, '#1d5a3d', 1.6)
    f = lambda q: y - 27 * math.sin(q * math.tau * 1.25)
    glow(curve(f, x - 50, x + 50), 5, '#4dff96'); dot(x + 50, f(1), 9, '#eafff2', 4, 1.6)
    icon((x - 8, y - 10), 206, -16, 14)
def env():
    s = L['screen']; x, y, w, h = s['x'], s['y'], s['w'], s['h']; b = y + h - 9
    pts = [(x + 14, b), (x + 58, y + 11), (x + 96, y + 44), (x + 146, y + 44), (x + 196, b)]
    fill(pts, '#5a3208', 1.6); glow(pts, 4.5, '#ffb02e')
    for p in pts[1:4]: dot(*p, 8, '#fff3d6', 4, 1.4)
    icon((x + 90, y + 36), 236, -14, 20, 5)
def follow():
    q = L['paper']; x, y, w, h = q['x'], q['y'], q['w'], q['h']
    fill([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], '#f0e7cf', 1.2, .85)
    f = lambda t: y + h - 14 - 62 * abs(math.sin(t * 7.2)) ** 1.6 * (.45 + .55 * t)
    for i in range(1, 13): glow([(x + i * 15, y + 5), (x + i * 15, y + h - 5)], .5, '#9fc0b2', 1.6, .9)
    glow(curve(f, x + 4, x + 142, 90), 4, '#d0202f', 2.2, 1)
    tube((x + 142, f(1), 8), (x + w + 14, y + h / 2 + 8, 14), 4.2, M['black']); dot(x + 142, f(1), 8, '#d0202f', 12, 1)
    icon((x + 122, y + 36), 214, -14, 24, -6)
def pitch():
    s = L['screen']; x, y, w, h = s['x'], s['y'], s['w'], s['h']
    glow(curve(lambda t: y + h - 17 - 7 * math.sin(t * math.tau * 2), x + 6, x + 150, 70), 4, '#8f8aff')
    glow(curve(lambda t: y + 17 - 7 * math.sin(t * math.tau * 5), x + 6, x + 150, 110), 4, '#ff8a3d')
    icon((x + 60, y + 48), 226, -20, 18, 0, bright=1.3)
def zap():
    s = L['screen']; x, y = s['x'] + 88, s['y'] + s['h'] / 2 + 1; r = 23
    ring = lambda a0, a1: [(x + 50 * math.cos(a), y - 4 + 14 * math.sin(a)) for a in [a0 + (a1 - a0) * i / 40 for i in range(41)]]
    glow(ring(math.pi, math.tau), 3, '#1d7f9a', 2); dot(x, y, r, '#c48cff', 3, 1)
    for s_ in (-1, 1): dot(x + s_ * 8, y - 8, 3.2, '#1a1a22', 4, 1); dot(x + s_ * 14, y - 1, 3.4, '#ff8fc7', 4, 1)
    glow(ring(0, math.pi), 3.4, '#39d7ff', 5)
    for a, b in ((-66, -20), (66, 18), (58, -22), (-58, 22)): dot(x + a, y + b, 2.6, '#ffffff', 3, 1.4)
    icon((x, y - 8), 176, 14, 14, 8, bright=1.2)
def freeze():
    q = L['ice']; x, y = q['x'] + q['w'] / 2, q['y'] + q['h'] / 2
    b = M['ice'].node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = linear('#4fb4e6'); b.inputs['Emission Strength'].default_value = .35
    for i in range(6):                  # the frost on it: a snow crystal
        a = i * math.pi / 3 + .26; e = (x + 27 * math.cos(a), y + 27 * math.sin(a)); glow([(x, y), e], 2.2, '#ffffff', q['lift'] + .6)
        for t in (-1, 1): m = (x + 16 * math.cos(a), y + 16 * math.sin(a)); glow([m, (m[0] + 11 * math.cos(a + t * .9), m[1] + 11 * math.sin(a + t * .9))], 1.8, '#ffffff', q['lift'] + .6)
    icon((x + 4, y - 18), 158, -20, 24, 10, bright=1.2)
def strings(xs0, xs1, ys0, ys1, z0, z1):
    for a, b in zip(ys0, ys1): tube((xs0, a, z0), (xs1, b, z1), 1.3, M['brass'] if 'brass' in M else M['metal'])
def tanpura():
    G = L['gourd']; s = L['strings']; strings(L['bridge']['x'], L['nut']['x'], s['bridge'], s['nut'], 66, 30); strings(L['tail']['x'], L['bridge']['x'], [112] * 4, s['bridge'], 34, 66)
    icon((G['x'] + 22, G['y'] + 4), 236, -8, 30, 24, z=30)
def sitar():
    ys = [L['main']['bridge'] + i * 5 for i in range(4)]; strings(L['bridge']['x'], L['nut']['x'], ys, [L['main']['nut'] + i * 3 for i in range(4)], 66, 34)
    icon((312, 116), 470, -10, 22, 40, z=10, hide=('knob_', 'jack_'), bright=1.2)
def khuur():                            # the horse's head over its strings
    icon((130, 62), 146, -14, 16, 0, z=20, hide=('skin',), bright=1.1)
def pipes():                            # a tartan bag and its drones
    icon((122, 128), 236, -12, 18, 8, z=30, bright=1.15)
def strike():
    g = L['stage']; icon((g['x'] + g['w'] / 2 + 14, g['y'] + g['h'] / 2 - 6), 186, -12, 8, 0, z=24, bright=1.5)

# ---------- drones and textures, keys and synths ----------
def blip():                             # the cat on its screen
    s = L['screen']; screen(s, '#06201f')
    pixels(['.k......k.', 'kBk....kBk', 'kBBkkkkBBk', 'kBBBBBBBBk', 'kBeBBBBeBk', 'kBBBqqBBBk', 'kBBBBBBBBk', '.kBBBBBBk.'], 77, 99, 5.6, {'B': '#ff8a4a', 'e': '#fff6dc', 'q': '#5a1d10', 'k': '#b34a22'}, gap=.6)
    icon((77, 106), 156, -16, 14, -5)
def sprout():
    s = L['screen']; screen(s, '#06180a', 5); d = dice(4)
    for i in range(26): x, y = s['x'] + 8 + d.random() * (s['w'] - 20), s['y'] + 6 + d.random() * (s['h'] - 14); rect(x, y, x + 9, y + 5, ('#7dffa8', '#38b868', '#c8ffd8')[i % 3], 6, 1.2)
    q = L['reels']
    for x in q['x']:
        dot(x, q['y'], 15, '#efe6cf', 5, .95); dot(x, q['y'], 6, '#1a1412', 6, 1)
        for i in range(6): a = i * math.tau / 6 + .3; glow([(x + 6 * math.cos(a), q['y'] + 6 * math.sin(a)), (x + 10 * math.cos(a), q['y'] + 10 * math.sin(a))], 1.6, '#1a1412', 6, 1)
    icon((126, 92), 232, -14, 18, 5)
def air():
    s = L['screen']; screen(s, '#1a1206'); d = dice(2)
    for i in range(60): x, y = s['x'] + 2 + int(d.random() * 14) * 5.1, s['y'] + 2 + int(d.random() * 9) * 4.8; rect(x, y, x + 4.4, y + 4, ('#ffcf7a', '#c98a2b', '#6a4512', '#fff2d0')[i % 4], 3, 1.1)
    icon((64, 112), 172, -18, 16, 5)
def melody():
    s = L['screen']; screen(s, '#2a0a20'); pixels(['..wwwww..', '.wwwwwww.', 'wwkwwwkww', 'wwwwwwwww', 'wpwkkkwpw', '.wwwwwww.', '.w.w.w.w.'], 84, 163, 9, {'w': '#ffe9f4', 'p': '#ff6fae', 'k': '#2a0a20'}, gap=1)
    r = L['ribbon']; screen(r, '#2a0a20')
    for i in range(6): glow([(r['x'] + 16 + i * 32, r['y'] + 8), (r['x'] + 16 + i * 32, r['y'] + r['h'] - 8)], 2.4 if i != 1 else 6, '#ff6fae' if i != 1 else '#ffe0ee')
    icon((112, 140), 222, -14, 18, -6)
def bass():
    f = lambda t: 198 + 24 * math.sin(t * 5.2 + .5)
    for x, y in curve(f, 100, 330, 26): haze(x, y, 40, '#e040d0', .5, 5)
    glow(curve(f, 100, 330, 60), 5, '#ffb8f4', 6, 1.2); icon((218, 150), 210, -16, 22, 6)
def poly():
    q = L['keys']; w = q['w'] / q['n']
    for i in (2, 4, 6): x = q['x'] + i * w; rect(x + 5, q['y'] + 5, x + w - 5, q['y'] + q['h'] - 6, '#ffb02e', q['lift'] + .8, 1.25); haze(x + w / 2, q['y'] + q['h'] / 2, 60, '#ff9a20', .5, q['lift'] + 3)
    icon((q['x'] + w * 4.4, 276), 250, -14, 28, -8)
def piano():
    q = L['window']
    for i in range(48): x = q['x'] + 6 + i * 10; tube((x, q['y'] + 4, 5), (x, q['y'] + q['h'] - 4, 5), 1, M['brass'] if 'brass' in M else M['metal'])
    rect(q['x'] + 2, q['y'] + 58, q['x'] + q['w'] - 2, q['y'] + 74, '#b3262e', 7, .8); icon((250, 200), 226, -14, 28, -8)
def pianos():                           # hammers in front of the strings, where copper crosses steel
    up = not GRAND
    for i in range(88):
        (px, py), (fx, fy), n = string(i); y = S['strike'] + (0 if up else -4); x = px + (fx - px) * (y - py) / (fy - py); up_ = 8 if i in (5, 9, 12) else 0
        if up: put(f'ham{i}', 'ham', x, y + 7 - up_, -6)
    icon((104, 112), 190, -14, 24, -10)
def singer():
    q = L['holo']; x, y = q['x'] + q['w'] / 2, q['y'] + q['h'] / 2; screen(q, '#052028'); haze(x, y, 100, '#2fc8ea', .35, 2)
    head(x, y + 6, 66, 3, 46, (8, 52, 82), (150, 244, 255), {1: '#e4ffff', 2: '#f0ffff', 3: '#f0ffff', 4: '#ff7a80'}); icon((x + 6, y + 4), 206, -18, 12)
def captive():
    q = L['cage']; x, y = q['x'] + q['w'] / 2, q['y'] + q['h'] / 2
    head(x, y + 4, 112, 1.5, 11, (34, 16, 8), (226, 140, 74), {1: '#ffe08a', 2: '#fff0b0', 3: '#fff0b0'}); icon((x + 24, y - 6), 292, 12, 10, 0, bright=1.4)

# ---------- bands in a box ----------
def riddim(): icon((282, 162), 226, -18, 14, 5, bright=1.3)
def ethio(): icon((754, 160), 222, 14, 20, -5)
def chicha():
    n = L['neck']
    for i in range(6): y = n['y'] + 5 + i * (n['h'] - 10) / 5; tube((n['nut'], y, 18), (n['bridge'], y, 18), .9, M['chrome'])
    icon((704, 246), 300, -12, 22, 16)
def delta():
    n = L['neck']
    for i in range(6): y = n['y'] + (i - 2.5) * n['gap']; tube((n['nut'], y, 20), (n['nut'] + n['scale'], y, 24), .9, M['nickel'])
    icon((690, 186), 276, -12, 18, 16)
def guitar():                           # the hole with its mosaic, strings across it
    n = L['neck']
    for i in range(6): y = n['y'] + (i - 2.5) * n['gap']; tube((n['nut'], y, 19), (n['nut'] + n['scale'], y, 21), .7 + i * .1, M['ivory'] if i < 3 else M['nickel'])
    icon((632, 152), 262, -12, 20, -24, hide=('steel',))
def fiddle():                           # the f-holes, the bridge and the bow across the strings
    s = L['string']; X = L['fiddle']['x']
    for i in range(4): tube((X + (i - 1.5) * s['gap'][0], s['nut'], 34), (X + (i - 1.5) * s['gap'][1], s['bridge'], s['z']), 1.1 - i * .15, M['silver'])
    icon((100, 296), 190, -14, 18, 18, bright=1.15)
def upright():                          # the waist of the bass, its bridge and strings
    s = L['string']; X = L['bass']['x']
    for i in range(4): tube((X + (i - 1.5) * s['gap'][0], s['nut'], 33), (X + (i - 1.5) * s['gap'][1], s['bridge'], s['z']), 1.9 - i * .25, M['steel'])
    icon((116, 452), 250, 14, 18, 12, bright=1.2)
def crowd():                            # two mugs, close enough to clink
    icon((346, 154), 170, 0, 14, 0, bright=1.1)
def banjo():                            # the skin in its hoop, five strings over the bridge
    n = L['neck']
    for i in range(5): y = n['y'] + (i - 2) * n['gap']; tube((n['nut'], y, 23), (n['nut'] + n['scale'], y, n['top']), 1, M['nickel'])
    icon((500, 134), 252, -12, 20, -16)
def industrial():
    q = L['gauge']; x, y, R = q['x'], q['y'], q['r'] - 6; P = lambda t, r: (x + r * math.sin((t - .5) * 4.6), y - r * math.cos((t - .5) * 4.6))
    for i in range(13): glow([P(i / 12, R - 14), P(i / 12, R - 4)], 1.8, '#23201c' if i < 9 else '#d8342a', 10, 1)
    glow([(x, y), P(.78, R - 10)], 2.8, '#d8342a', 11, 1); dot(x, y, 7, '#23201c', 12, 1); icon((168, 398), 262, -14, 24, 8, bright=1.4)
def space():
    s = L['screen']; screen(s, '#050a1c'); d = dice(5)
    for i in range(90): x, y = 250 + d.random() * 310, s['y'] + 4 + d.random() * 90; dot(x, y, .8 + 1.2 * d.random(), '#e8f0ff', 1.6, 1.1)
    for k, (c, up, tall) in enumerate((('#1a6a5c', 44, 40), ('#2fd09a', 56, 22), ('#a6ffd8', 66, 6))):
        f = lambda t, up=up: s['y'] + up + 12 * math.sin(t * 7 + 1) + 7 * math.sin(t * 15); top = curve(f, 240, 570); fill(top + [(x, y + tall) for x, y in reversed(top)], c, 2 + k * .3, .95)
    e = lambda t: s['y'] + 104 + 60 * (t - .5) ** 2 * 2; top = curve(e, 240, 570); fill(top + [(570, s['y'] + s['h']), (240, s['y'] + s['h'])], '#1b62b8', 3.2); glow(top, 2.6, '#a8e4ff', 3.6, 1.4); haze(405, s['y'] + 104, 46, '#c8f0ff', 1, 4)
    icon((405, 126), 212, -12, 14, 0)
def band(): icon((476, 88), 196, -12, 16, -5)

# ---------- played by hand, drums ----------
def bansuri(): icon((420, 74), 216, -14, 30, -30, z=8)
def orchestra():                        # its stage is a view of its own already, so straight on
    global SCALE, SS
    SCALE, SS, scene.cycles.samples = ICON_PX / 196, 2, 64; out(*L['thumb']); see(*objs); save('icon', shoot(274, 192, 470, 388))
def drums():
    g = L['grid']; rows = L['rows']; on = {0: (0, 4, 8), 1: (2, 6), 2: (4,), 3: (0, 2, 4, 6), 4: (3, 7), 5: (1, 5)}
    for r, cs in on.items():
        for c in cs: x, y = g['left'] + (c + .5) * g['step'], g['top'] + (r + .5) * g['row'] - 10; rect(x - 13, y - 10, x + 13, y + 10, rows[r], g['lift'] + 1, 1.15); haze(x, y, 30, rows[r], .4, g['lift'] + 3)
    icon((146, 112), 216, -14, 24, -8)
def house():
    q = L['floor']; c = ['#ff4fae', '#ffd23f', '#3a2f4a', '#ff8a3d', '#5fd0ff', '#b46bff', '#ff4fae', '#3a2f4a', '#3a2f4a', '#4dff96', '#5fd0ff', '#ffd23f']
    for i, col in enumerate(c):
        x, y = q['x'] + (i % 4) * (q['tile'] + q['gap']), q['y'] + (i // 4) * (q['tile'] + q['gap']); rect(x + 3, y + 3, x + q['tile'] - 3, y + q['tile'] - 3, col, q['h'] + .8, 1.1)
        if col != '#3a2f4a': haze(x + 23, y + 23, 44, col, .45, 6)
    icon((136, 146), 238, -16, 30, -12)
def tabla(): icon((206, 114), 272, -8, 30, 0)
def pinball(): bigger(1.45, 'cap', 'ball'); icon((212, 296), 400, -10, 18, 0, bright=1.3)

# ---------- samples and film ----------
def tape():
    q = L['disc']; x, y = q['x'], q['y']
    for i in range(72): a = i * math.tau / 72; h = 6 + 26 * abs(math.sin(i * .37) * math.cos(i * .11 + .4)); glow([(x + (68 - h / 2) * math.cos(a), y + (68 - h / 2) * math.sin(a)), (x + (68 + h / 2) * math.cos(a), y + (68 + h / 2) * math.sin(a))], 1.8, '#39d7ff' if i > 14 else '#ff4a4a', 6, 1.25)
    glow([(x, y - 22), (x, y - 98)], 2, '#ffffff', 7); icon((168, 196), 268, -14, 20, 0, bright=1.2)
def cassette(): icon((694, 170), 232, 16, 18, -14)
def chatter():
    s = L['screen']; screen(s, '#050a1c'); d = dice(8)
    for i in range(40): dot(420 + d.random() * 180, s['y'] + 5 + d.random() * 90, .8 + d.random(), '#e8f0ff', 1.6)
    p = curve(lambda t: 146 - 62 * math.sin(t * 2.2), 430, 558, 9)
    for a in p[:-1]: dot(*a, 2.2, '#ffb02e', 2.4)
    x, y = 570, 104; fill([(x - 7, y - 20), (x + 7, y - 20), (x + 19, y + 12), (x - 19, y + 12)], '#f4f1e6', 3); fill([(x - 19, y + 12), (x + 19, y + 12), (x + 13, y + 20), (x - 13, y + 20)], '#c9772e', 3); dot(x, y - 3, 5, '#1c3a5c', 4, 1)
    icon((634, 122), 214, -14, 16, 6)
def dub():
    q = L['tank']                       # the springs of its reverb
    for k in (0, 1): y = q['y'] + 18 + k * 24; glow([(q['x'] + 10 + i * 4, y + (8 if i % 2 else -8)) for i in range(52)], 1.5, '#d8dde2', 4, .9)
    q = L['buttons'][0]; haze(q['x'] + q['w'] / 2, q['y'] + q['h'] / 2, 70, '#ff5040', .35, 12); icon((668, 142), 250, 14, 18, -6)
def wave_(q, a, b, colors, n, power=1.2, seed=1):
    for i in range(n): x = a + (b - a) * (i + .5) / n; h = (q['h'] / 2 - 7) * (.12 + .88 * abs(math.sin(i * .62 + seed) * math.cos(i * .21))); rect(x - (b - a) / n * .33, q['y'] + q['h'] / 2 - h, x + (b - a) / n * .33, q['y'] + q['h'] / 2 + h, colors[i * len(colors) // n], 3, power)
def sampler(): q = L['screen']; screen(q, '#1a1006'); wave_(q, 250, 430, ['#ffb02e'], 20); icon((430, 128), 246, -14, 18, -5)
def video():
    q = L['screen']; screen(q, '#0c2a30'); c = 12; cx, cy = q['x'] + q['w'] / 2, q['y'] + q['h'] / 2 - 4
    for j in range(17):
        for i in range(26):
            x, y = q['x'] + 4 + i * c, q['y'] + 1 + j * c; u, v_ = x + 6 - cx, y + 6 - cy; r, a = math.hypot(u, v_), math.atan2(v_, u); edge_ = 48 + 34 * math.cos(6 * a)
            col = '#ffd23f' if r < 22 else '#ff6fa8' if r < edge_ * .72 else '#ffb3d0' if r < edge_ else '#2f8a4a' if abs(u) < 7 and v_ > 0 else None
            if col: rect(x, y, x + c - 1, y + c - 1, col, 3, 1.05)
    icon((cx - 6, cy + 6), 268, -14, 14, 0, bright=1.2)
def disc():
    import colorsys; q = L['disc']; x, y, R = q['x'] + q['w'] / 2, q['y'] + q['h'] / 2, q['w'] / 2 - 3; n = 72
    for i in range(n):
        a, b = i * math.tau / n, (i + 1) * math.tau / n; k = (.5 + .5 * math.cos(2 * a + .9)) ** 2; col = '#%02x%02x%02x' % tuple(int(255 * c) for c in colorsys.hsv_to_rgb((i * 2 / n) % 1, .12 + .5 * k, .72 + .26 * k)); fill([(x + r * math.cos(t), y + r * math.sin(t)) for r, t in ((26, a), (R, a), (R, b), (26, b))], col, 3, 1)
    dot(x, y, 27, '#e9ecf2', 3.4, 1); dot(x, y, 20, '#ff6fae', 3.8, 1); dot(x, y, 7, '#20242c', 4.2, 1); icon((x + 8, y + 2), 226, -14, 20, 0)

# ---------- play and move by itself ----------
def seq():
    g = L['grid']
    for c, r in enumerate((8, 6, 7, 4, 5, 2, 3, 1, 4, 6)): x, y = g['left'] + (c + .5) * g['step'], g['top'] + (r + .5) * g['row']; rect(x - 12, y - 7, x + 12, y + 7, '#ff8a2e', g['lift'] + 1, 1.25); haze(x, y, 30, '#ff7a20', .5, g['lift'] + 3)
    icon((186, 118), 218, -14, 24, -6)
def chords(): icon((196, 252), 252, -12, 26, -12)
def arp():
    q = L['screen']; screen(q, '#2a0a20')
    for i, k in enumerate((0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1)): x, y = q['x'] + 16 + i * 26, q['y'] + q['h'] - 14 - k * 16; rect(x, y - 6, x + 21, y + 6, ('#5fd0ff', '#7be59f', '#ffd23f', '#ff6fae')[k], 3, 1.2)
    icon((128, 92), 222, -14, 18, -6)
def phrase():                           # one phrase under its arc
    q = L['screen']; x0, y0 = q['x'] + 82, q['y'] + 78; pts = ((0, 0), (32, -14), (64, -34), (100, -20))
    screen(q, '#0d1326')
    for k, (x, y) in enumerate(pts): glow([(x0 + x, y0 + y), (x0 + x + (30 if k == 3 else 19), y0 + y)], 5.5 if k < 3 else 6.5, '#ffe2a0' if k < 3 else '#ffb83a', 4, 1.3)
    glow([((1-t)**2*x0 + 2*t*(1-t)*(x0+60) + t*t*(x0+122), (1-t)**2*(y0-14) + 2*t*(1-t)*(y0-104) + t*t*(y0-34)) for t in [i/40 for i in range(41)]], 3.4, '#ffc54a', 4, 1.6)
    icon((q['x'] + 142, q['y'] + 50), 176, -12, 18, -5)
def chance(): t = L['tray']; icon((t['x'] + t['w'] / 2, t['y'] + t['h'] / 2), 172, -16, 20, 5)
def marbles(): bigger(1.75, 'peg', 'bar', 'ball'); icon((156, 236), 254, -14, 18, 6, bright=1.4)
def loom():
    q = L['cloth']; c, n = 13, 23; x0 = q['x'] + (q['w'] - n * c) / 2
    for j in range(11):
        for i in range(n): k = (abs(i - 11) + j) % 8; rect(x0 + i * c, q['y'] + 8 + j * c, x0 + (i + 1) * c - 1.2, q['y'] + 8 + (j + 1) * c - 1.2, '#f4ead2' if k in (0, 1, 4) else '#2a55b8' if k != 6 else '#ffb02e', 4, .9)
    for i in range(n): tube((x0 + (i + .5) * c, q['y'] + 150, 4), (x0 + (i + .5) * c, q['y'] + q['h'] - 6, 4), 1.1, M['pale'] if 'pale' in M else M['metal'])
    icon((214, 158), 272, -10, 16, 0)
def broken():                            # the clock of hits, its turn slowing down
    icon((L['dial']['x'] + 122, L['dial']['y'] + 122), 268, -14, 20, 6, bright=1.35)
def roll():                             # paper with its holes, coming off a brass-ended spool
    icon((L['paper']['x'] + 74, L['spools']['top'] + 62), 172, -16, 24, -8)
def ants():
    ink = material('ant', '#1a0f0c', .3, 0, .6)
    def ant(x, y, a, k):
        P = lambda u, v_: (x + k * (u * math.cos(a) - v_ * math.sin(a)), y + k * (u * math.sin(a) + v_ * math.cos(a)))
        for u, r in ((-15, 9), (0, 5.5), (12, 6.5)): ball_((*P(u, 0), 5 * k), r * k, ink)
        for u, w_ in ((-3, -9), (1, 1), (5, 10)):
            for t in (-1, 1): m = P(u + w_ * .5, t * 11); tube((*P(u, 0), 5 * k), (*m, 8 * k), 1.1 * k, ink); tube((*m, 8 * k), (*P(u + w_, t * 19), 1), 1.1 * k, ink)
        for t in (-1, 1): tube((*P(16, t * 3), 6 * k), (*P(27, t * 10), 7 * k), .9 * k, ink)
    ant(214, 176, -.5, 1.7); ant(296, 128, -.5, 1.45); ant(134, 222, -.45, 1.45); icon((222, 174), 224, -12, 22, 0)
def drawpad():
    q = L['screen']; x, y = q['x'] + q['w'] / 2, q['y'] + q['h'] / 2; p = [(x + (18 + 108 * t) * math.cos(t * 8.6 + 3.4), y + (18 + 100 * t) * math.sin(t * 8.6 + 3.4)) for t in [i / 90 for i in range(91)]]
    for k in range(0, 90, 6): f = .25 + .75 * k / 90; glow(p[k:k + 7], 3 + 5 * f, '#%02x%02x%02x' % (int(40 * f + 60 * f ** 3), int(215 * f), int(255 * f)), 3, 1.1)
    haze(*p[-1], 64, '#80f0ff', 1.3, 5); dot(*p[-1], 11, '#ffffff', 6, 1.6); icon((x + 4, y - 4), 352, -14, 16, 0, bright=1.2)

# ---------- effects and mixing tools ----------
def nebula():
    s = L['screen']; x, y = s['x'] + s['w'] / 2, s['y'] + s['h'] / 2; d = dice(3); dot(x, y, 64, '#0a0820', 1.4, 1); haze(x, y, 60, '#8a5cff', 1.1, 2.5); haze(x, y, 24, '#ffe6ff', 1.6, 3)
    for i in range(230): t = d.random(); a = t * 5.2 + (i % 2) * math.pi + d.gauss(0, .22); r = 8 + 52 * t; dot(x + r * math.cos(a), y + r * .82 * math.sin(a), .8 + 1.8 * d.random() * (1.2 - t * .6), ('#ffffff', '#b79bff', '#6fd8ff', '#ff9ad8')[i % 4], 3.4, 1.2)
    icon((x + 8, y + 6), 194, -16, 16, 0)
def delay():
    s = L['screen']; screen(s, '#1a0f05', 3.4)
    for i in range(6): f = .74 ** i; x = s['x'] + 18 + i * 30; h = 23 * f; rect(x - 8, 87 - h, x + 8, 87 + h, '#%02x%02x%02x' % (int(255 * f), int(168 * f), int(50 * f)), 4, 1.2)
    icon((112, 118), 206, -16, 16, 5)
def ripples():
    b = L['board']; x, y = 262, 168
    for k, r in enumerate((16, 40, 68, 100, 136)): f = 1 - k * .1; glow([(x + r * math.cos(a), y + r * math.sin(a)) for a in [i * math.tau / 80 for i in range(81)] if b['y'] + 4 < y + r * math.sin(a) < b['y'] + b['h'] - 4], 4.2 * f, '#%02x%02x%02x' % (int(190 * f), int(245 * f), int(250 * f)), 3, 1)
    dot(x, y, 7, '#ffffff', 4); icon((x + 6, y - 6), 274, -14, 22, 0)
def repeat():
    s = L['screen']; x, y = s['x'] + s['w'] / 2, s['y'] + s['h'] / 2; dot(x, y, 66, '#1a0d05', 1.4, 1)
    for i in range(8):                  # the same piece again and again, a little weaker each time
        a, b = -math.pi / 2 + i * math.tau / 8 + .07, -math.pi / 2 + (i + 1) * math.tau / 8 - .07; f = 1 - i * .115; arc_ = [a + (b - a) * k / 8 for k in range(9)]
        fill([(x + 58 * math.cos(t), y + 58 * math.sin(t)) for t in arc_] + [(x + 27 * math.cos(t), y + 27 * math.sin(t)) for t in reversed(arc_)], '#%02x%02x%02x' % (int(255 * f), int(176 * f ** 1.5), int(46 * f)), 3, 1.25)
    icon((x + 10, y + 4), 194, -16, 16, 0)
def puff():
    s = L['screen']; screen(s, '#04140c'); cut = lambda t: 1 / (1 + math.exp((t - .52) * 16)) + .28 * math.exp(-((t - .46) / .07) ** 2)
    for i in range(24): t = i / 23; x = s['x'] + 14 + t * 220; h = 40 * min(1, cut(t)) * (.55 + .45 * abs(math.sin(i * 1.7))); rect(x - 3.6, s['y'] + s['h'] - 5 - h, x + 3.6, s['y'] + s['h'] - 5, '#2fb87a', 3, 1)
    glow(curve(lambda t: s['y'] + s['h'] - 7 - 38 * cut(t), s['x'] + 10, s['x'] + 240), 3.4, '#ffb02e', 4); icon((134, 128), 232, -14, 18, -5)
def ensemble():
    s = L['screen']; screen(s, '#1c0f05')
    for k, c in enumerate(('#ff6f4a', '#ffb02e', '#fff0c8')): glow(curve(lambda t: s['y'] + 21 + 13 * math.sin(t * 9 + k * 1.1), s['x'] + 5, s['x'] + s['w'] - 5), 2.4, c, 3 + k * .4)
    icon((78, 104), 152, -18, 16, 6)
def trem():
    q = L['lens']
    for o in objs['lens']: b = o.data.materials[0].node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = linear('#ffc860'); b.inputs['Emission Strength'].default_value = .8
    haze(q['x'], q['y'], 96, '#ffc040', .55, 34); icon((q['x'], q['y'] + 8), 206, -12, 18, 0)
def drive(): dial(L['meter'], .86); icon((108, 128), 240, -14, 20, 5)
def robot():
    for x, y in L['eyes']: dot(x, y, L['eye'] - 1, '#ff7a30', 19, 2.2); haze(x, y, 46, '#ff5a20', .8, 20)
    haze(176, 178, 120, '#ff5a28', 1.2, 2); icon((176, 172), 262, -14, 12, -4, bright=1.4)
def wreck(): icon((146, 214), 252, -12, 10, 0, bright=1.5)
def tsalal(): icon((84, 122), 136, -14, 12, -4, bright=1.7)      # a few houses with their lights on
def harmonizer(): q = L['mic']; icon((q['x'], q['y'] - 6), 150, -16, 10, -6, bright=1.35)
def swarm():
    haze(L['hit'][0], L['hit'][1], 60, '#9fc4ff', .35, 4); icon((L['hit'][0], L['hit'][1]), 150, -14, 12, -4, bright=1.5)      # where it was hit
def choir(): q = L['faces'][4]; haze(q['x'], q['y'] + 40, 70, '#ffb070', .5, 4); icon((q['x'] - 6, q['y'] - 4), 128, -14, 10, -3, bright=1.5)
def glitch():
    s = L['screen']; screen(s, '#180820'); d = dice(6); cs = ('#5fd0ff', '#ff6fae', '#ffd23f', '#7be59f', '#b99bff')
    for j in range(8):
        for i in range(15):
            if d.random() < .62 - .06 * abs(i - 7): x, y = s['x'] + 8 + i * 13.6 + (9 if j in (2, 5) else 0), s['y'] + 8 + j * 13.6; rect(x, y, x + 12, y + 12, cs[int(d.random() * 5)], 3, 1.1)
    icon((104, 176), 224, -14, 18, -5)
def cross():
    q = L['keys'][0]; haze(q['x'] + q['w'] / 2, q['y'] + q['h'] / 2, 62, '#ffa030', .9, 14); icon((186, 122), 330, -14, 24, -20)
def eq(): [(dot(k['x'], L['bulbs'], 5, '#fff0c0', 8, 1.4), haze(k['x'], L['bulbs'], 24, '#ffb030', 1.1, 9)) for k in L['knobs'] if k['kind'] == 'fader']; icon((130, 108), 214, -16, 24, 7)
def comp(): dial(L['meter'], .38); icon((128, 62), 184, -14, 20, -5)

# ---------- tiny boxes: one framing for all, a picture of its own on each ----------
LCD = {'#': '#16241a', '+': '#5d7050'}
def tiny(rows, cell=7.4): s = L['screen']; screen(s, '#c3d392', 1.4); pixels(rows, s['x'] + s['w'] / 2, s['y'] + s['h'] / 2, cell, LCD, 3, 1, .9); icon((107, 116), 222, -14, 18, -6)
def tinydrums(): tiny(['##.........##', '.#..#...#..#.', '.#.#######.#.', '.#..#####..#.', '.#.#######.#.', '.#.###+###.#.', '.#.##+++##.#.', '.#.###+###.#.', '###.#####.###'])
def tinybass(): tiny(['..#####......', '.##...##..##.', '##.....##.##.', '###....##....', '###....##.##.', '.#.....##.##.', '......##.....', '.....##......', '...###.......', '###..........'], 7.4)
def tinytune(): tiny(['....#######', '....#######', '....#.....#', '....#.....#', '....#.....#', '.####..####', '#####.#####', '#####.#####', '.###...###.'], 7.8)
def tinynoise(): tiny(['.....#....#.', '#....##..#..', '.##.####.#..', '..########..', '.####++###..', '####++++####', '..##+++###..', '.########.#.', '#..#.###...#', '...#..#.....'], 7.4)
def tinyfx(): tiny(['.....##.....', '.....##.....', '############', '#..........#', '#.##....##.#', '#.##....##.#', '#..........#', '#..######..#', '############'], 7.6)

# ---------- gadgets and creatures ----------
CORDS = ('#ff5a4a', '#ffb02e', '#38c98b', '#3fa0ff')
def gamepad():                          # the round keys and a stick, a key lit
    haze(566, 116, 34, '#fff3c4', .5, 14); icon((512, 206), 226, -14, 20, -8)
def midikeys():                         # the end of the keys, one lit, and the sliders above them
    haze(1000, 380, 30, '#ffd23f', .5, 14); icon((936, 262), 250, -14, 20, -8)
def combine():
    lamps_(); J = {j['id']: j for j in L['jacks']}
    for i, k in enumerate(('in', 'b', 'c', 'd')): plug_(J[k]['x'], J[k]['y'], CORDS[i], [(J[k]['x'] + (i - 1.5) * 6, 30, 44), (J[k]['x'] + (i - 1.5) * 22, -40, 20), (J[k]['x'] + (i - 1.5) * 34, -90, 0)])
    plug_(J['out']['x'], J['out']['y'], '#f4f1e6', [(250, 262, 44), (290, 330, 10)]); icon((126, 120), 292, -10, 18, 0)
def split():
    lamps_(); J = {j['id']: j for j in L['jacks']}; plug_(J['in']['x'], J['in']['y'], '#f4f1e6', [(10, 40, 46), (-50, -20, 10), (-90, -40, 0)])
    for i, k in enumerate(('out', 'out:b', 'out:c', 'out:d')): y = J[k]['y']; plug_(J[k]['x'], y, CORDS[i], [(170, y + (i - 1.5) * 8, 42), (220, y + (i - 1.5) * 26, 14), (280, y + (i - 1.5) * 40, 0)])
    icon((92, 158), 306, -10, 18, 0)
def scaler():                           # the stairs of the blues scale
    s = L['screen']; screen(s, '#1a1006')
    for i in range(12): has = i in (0, 3, 5, 6, 7, 10); x = s['x'] + 9 + i * 13.8; y = s['y'] + s['h'] - 5; fill([(x - 5, y), (x - 5, y - (34 if has else 6)), (x + 5, y - (34 if has else 6)), (x + 5, y)], '#8fd0ff' if i == 0 else '#ffb02e' if has else '#5a4312', 4, 1.3 if has else .5)
    icon((106, 122), 216, -14, 22, -6)
def tapper():
    s = L['screen']; screen(s, '#1a1006'); pixels(['.#..###.###', '##....#.#.#', '.#..###.#.#', '.#..#...#.#', '###.###.###'], s['x'] + s['w'] / 2, s['y'] + s['h'] / 2, 7, {'#': '#ffb02e'}); icon((78, 138), 172, -16, 24, -7)
def timer():                            # the tube of light round its knob
    for o in objs.get('spiral_on', []): o.hide_render = False
    icon((90, 112), 138, -14, 20, -6)
def sugar(): icon((73, 78), 236, -12, 16, 0, z=-60, bright=1.25)
def track():                            # TRACK WORLD: into its canyon, all of it lit
    x, y = L['window']['x'] + L['window']['w'] / 2, L['window']['y'] + L['window']['h'] / 2; icon((x - 2, y + 2), 118, 14, 9, -4, z=-12, bright=1.2)
def slime():                            # its face is drawn live: two eyes and a mouth
    for o in objs['blob']: o.scale = (1.16, 1.5, 1.16)
    dark = material('eye', '#0c1a10', .15, 0, 1); z = -106 + 60
    for t in (-1, 1): ball_((147 + t * 19, 160, z), 7.5, dark); ball_((145 + t * 19, 157, z + 7), 2.4, lit('#ffffff', 1.4))
    for i in range(9): a = math.pi * (i / 8); ball_((147 + 8 * math.cos(a), 171 + 5 * math.sin(a), z + 2), 1.6, dark, 8)
    icon((147, 128), 262, -10, 12, 0, z=-106, bright=1.3)
def fireflies():
    d = dice(9)
    for i in range(13): a, b, z = 188 + (d.random() - .5) * 90, 84 + d.random() * 110, -100 + (d.random() - .5) * 60; ball_((a, b, z), 3.4, lit('#fff6b0', 3)); haze(a, b, 26, '#d8ff60', 1.5, z + 6)
    icon((188, 112), 262, -10, 10, 0, z=-100, bright=1.1)
def polyp():
    b = M['flesh'].node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = linear('#ff6a8a'); b.inputs['Emission Strength'].default_value = .55; haze(158, 150, 60, '#ff7aa0', .5, -120)
    icon((158, 112), 246, -10, 10, 0, z=-82, bright=1.4)
def food(): b = L['bowl']; icon((b['x'], b['y'] + 6), 124, -16, 26, 0)

# ---------- the presents ----------
def gifta():
    s = L['screen']; screen(s, '#100a06')
    for i, b in enumerate(L['balls']): h = (52, 30, 62, 24, 44, 70, 20, 36, 28, 40, 22, 30)[i]; fill([(b['x'] - 8, s['y'] + s['h'] - 12), (b['x'], s['y'] + s['h'] - 12 - h), (b['x'] + 9, s['y'] + s['h'] - 12)], '#ff9a2e', 4, 1.3); haze(b['x'], s['y'] + s['h'] - 12 - h / 2, 34, '#ff8a20', .6, 6)
    icon((150, 166), 232, -14, 22, -6)
def giftb(): icon((456, 300), 338, -12, 30, -8)
def giftc(): icon((152, 166), 236, -16, 22, 0)

def giftd():
    d = dice(5)
    for i in range(46): a, h, z = d.random() * math.tau, d.random(), -132 + (d.random() - .5) * 150; r = 98 * math.sqrt(1 - (h * 1.1 - .45) ** 2) * d.random() ** .5; ball_((182 + r * math.cos(a), 212 - h * 170, z), 2.4 + 2 * d.random(), lit('#ffffff', 1.5), 8)
    icon((182, 140), 270, -10, 8, 0, z=-132, bright=1.1)
def gifte(): icon((232, 196), 226, -20, 24, -10, bright=1.1)
ICONS = dict(timer=timer, scaler=scaler, harmonizer=harmonizer, gamepad=gamepad, midikeys=midikeys, choir=choir, swarm=swarm, tsalal=tsalal, sugar=sugar, upright=upright, crowd=crowd, fiddle=fiddle, banjo=banjo, broken=broken, roll=roll, lfo=lfo, env=env, follow=follow, pitch=pitch, zap=zap, freeze=freeze, tanpura=tanpura, sitar=sitar, khuur=khuur, pipes=pipes, strike=strike, blip=blip, sprout=sprout, air=air, melody=melody, bass=bass, poly=poly, piano=piano, pianos=pianos, singer=singer, captive=captive, robot=robot, riddim=riddim, ethio=ethio, chicha=chicha, delta=delta, guitar=guitar, industrial=industrial, space=space, band=band, bansuri=bansuri, orchestra=orchestra, drums=drums, house=house, tabla=tabla, pinball=pinball, tape=tape, cassette=cassette, chatter=chatter, dub=dub, sampler=sampler, video=video, disc=disc, seq=seq, chords=chords, arp=arp, chance=chance, phrase=phrase, marbles=marbles, loom=loom, ants=ants, drawpad=drawpad, nebula=nebula, delay=delay, ripples=ripples, repeat=repeat, puff=puff, ensemble=ensemble, trem=trem, drive=drive, wreck=wreck, glitch=glitch, cross=cross, eq=eq, comp=comp, tinydrums=tinydrums, tinybass=tinybass, tinytune=tinytune, tinynoise=tinynoise, tinyfx=tinyfx, combine=combine, split=split, tapper=tapper, world=track, slime=slime, fireflies=fireflies, polyp=polyp, food=food, gifta=gifta, giftb=giftb, giftc=giftc, giftd=giftd, gifte=gifte)
ICONS[HERE.name]()
