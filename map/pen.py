"""The pen of the map (run by make.py, in its names): what the camera sees as plain facts (who is where, which way it faces, where it is), turned into
lines. Everything is worked out at twice the size and then made smaller. Hatching is laid out in the world, not on the picture, so it lies on
what it shades; its lines keep their width whatever the distance (`ruled`)."""
def fact(name, build):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); e = N.new('ShaderNodeEmission'); L.new(e.outputs[0], N.new('ShaderNodeOutputMaterial').inputs[0]); L.new(build(N, L), e.inputs['Color']); return m
def vec(N, L, a, mul, add): v = N.new('ShaderNodeVectorMath'); v.operation = 'MULTIPLY_ADD'; L.new(a, v.inputs[0]); v.inputs[1].default_value = (mul,) * 3; v.inputs[2].default_value = (add,) * 3; return v.outputs[0]
FACTS = {'ids': fact('ids', lambda N, L: N.new('ShaderNodeObjectInfo').outputs['Color']), 'pos': fact('pos', lambda N, L: vec(N, L, N.new('ShaderNodeNewGeometry').outputs['Position'], 1, 60)), 'nor': fact('nor', lambda N, L: vec(N, L, N.new('ShaderNodeNewGeometry').outputs['Normal'], .5, .5))}

def blur(a, r):
    k = np.exp(-.5 * (np.arange(-int(r * 2.5) - 1, int(r * 2.5) + 2) / r) ** 2).astype(np.float32); k /= k.sum(); n = len(k) // 2
    for ax in (0, 1):
        p = np.pad(a, [(n, n) if i == ax else (0, 0) for i in range(a.ndim)], 'edge'); out = np.zeros(a.shape, np.float32)
        for i, w in enumerate(k): out += w * p[(slice(None),) * ax + (slice(i, i + a.shape[ax]),)]
        a = out
    return a
def wide(a, r):
    """a broad blur, worked out small"""
    q = max(1, int(r / 3)); h, w = a.shape[0] // q, a.shape[1] // q; b = blur(a[:h * q, :w * q].reshape(h, q, w, q, -1).mean((1, 3)).astype(np.float32), r / q); y, x = np.clip((np.arange(a.shape[0]) + .5) / q - .5, 0, h - 1.001), np.clip((np.arange(a.shape[1]) + .5) / q - .5, 0, w - 1.001); yi, xi = y.astype(int), x.astype(int); fy, fx = (y - yi)[:, None, None].astype(np.float32), (x - xi)[None, :, None].astype(np.float32)
    b = b[yi] * (1 - fy) + b[yi + 1] * fy; return b[:, xi] * (1 - fx) + b[:, xi + 1] * fx
def cloud(h, w, size, seed):
    """soft noise, -1 to 1"""
    q = np.random.default_rng(seed); gh, gw = int(h / size) + 3, int(w / size) + 3; g = q.uniform(-1, 1, (gh, gw)).astype(np.float32); y, x = np.linspace(0, h / size, h, dtype=np.float32), np.linspace(0, w / size, w, dtype=np.float32); yi, xi = y.astype(int), x.astype(int); fy, fx = y - yi, x - xi; fy, fx = (fy * fy * (3 - 2 * fy))[:, None], (fx * fx * (3 - 2 * fx))[None]
    return (g[yi][:, xi] * (1 - fx) + g[yi][:, xi + 1] * fx) * (1 - fy) + (g[yi + 1][:, xi] * (1 - fx) + g[yi + 1][:, xi + 1] * fx) * fy
half = lambda a: (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4
step = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def ruled(phase, wide, most=2.5):
    """lines where phase is a whole number, `wide` pixels across"""
    gy, gx = np.gradient(phase); g = np.hypot(gx, gy); d = np.abs(phase - np.round(phase)) / np.maximum(g, 1e-5); return np.clip(wide / 2 - d + .5, 0, 1) * (g < .45) * np.clip(1.6 - g * 4, 0, 1)

Q = .56         # how much smaller things are than in the first corner: what is ruled in the world gets so much wider
def draw():
    k = 2; h, w = H * k, W * k; U = h / 3000          # U: a pixel at full size
    layer = scene.view_layers[0]; SKY.inputs[1].default_value = 0; got = {}
    for o in NAMES: o.hide_render = True
    for n, m in FACTS.items(): layer.material_override = m; got[n] = shoot(n, 1, k=k)
    for o in NAMES: o.hide_render = False
    # the names by themselves: nothing ever stands before them
    others = [o for o in scene.objects if o not in NAMES and o.type == 'MESH' and not o.hide_render]; layer.material_override = FACTS['ids']
    for o in others: o.hide_render = True
    word = np.round(shoot('words', 1, k=k)[..., 2] * 16) == NAME
    for o in others: o.hide_render = False
    for o in NAMES: o.hide_render = True
    grey = bpy.data.materials.new('grey'); grey.use_nodes = True; grey.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.7, .7, .7, 1); grey.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1; layer.material_override = grey
    SKY.inputs[0].default_value = (1, 1, 1, 1); SKY.inputs[1].default_value = .42; s = sun((-.75, -.35, .62), 2.6, (1, 1, 1), .03); glows(False); CABLE.visible_shadow = False; t = shoot('tone', 48).mean(-1); CABLE.visible_shadow = True; bpy.data.objects.remove(s); layer.material_override = None
    tone = np.repeat(np.repeat(t, k, 0), k, 1); ids, pos, nor = got['ids'], got['pos'] - 60, got['nor'] * 2 - 1; kind = np.round(ids[..., 2] * 16).astype(np.int8); there = kind > 0
    eye = np.array(cam.location, np.float32); far = np.linalg.norm(pos - eye, axis=-1); far[~there] = 200
    # a hand isn't a ruler: everything is looked up a little beside itself
    Y, X = np.mgrid[0:h, 0:w].astype(np.int32); wob = lambda s: (np.clip(Y + (cloud(h, w, 46 * U, s) * 2.6 * U + cloud(h, w, 190 * U, s + 1) * 3 * U), 0, h - 1).astype(np.int32), np.clip(X + (cloud(h, w, 46 * U, s + 2) * 2.6 * U + cloud(h, w, 190 * U, s + 3) * 3 * U), 0, w - 1).astype(np.int32))
    # lines: another thing, a jump in depth, a fold
    edge, heavy = np.zeros((h, w), np.float32), np.zeros((h, w), np.float32); still = (kind == GROUND) | (kind == SEA)
    for ax in (0, 1):
        a, b = [(slice(None, -1), slice(1, None))[i] for i in (0, 1)]; A, B_ = ((a,), (b,)) if ax == 0 else ((slice(None), a), (slice(None), b))
        other = np.abs(ids[A][..., :2] - ids[B_][..., :2]).sum(-1) > .002; jump = np.abs(far[A] - far[B_]); deep = jump > .16; fold = ((nor[A] * nor[B_]).sum(-1) < .72) & ~(still[A] & still[B_]) ; leaf = (kind[A] == LEAF) & (kind[B_] == LEAF)
        fold &= ~leaf; over = deep & still[A] & still[B_] & (kind[A] == GROUND)
        e = np.where(other, np.where(leaf & ~deep, .45, 1.0), np.where(deep & ~still[A] | over, .9, np.where(fold, .55, 0))); edge[A] = np.maximum(edge[A], e); heavy[A] = np.maximum(heavy[A], (jump > .7) * 1.0)
    y1, x1 = wob(11); press = .75 + .35 * cloud(h, w, 130 * U, 5) + .5 * step(.5, .15, tone); line = blur(edge[y1, x1], 1.15 * U + .25) * 2.9 * U ** .3 * press; line = step(.34, .72, line); big = step(.2, .42, blur(heavy[y1, x1], 2.3 * U + .2) * 2.2 * press); lines = np.maximum(line, big)
    # the sea: lines along every shore, closer together near it, breaking up further out
    gx, gy = np.linspace(-40, 42, 560), np.linspace(-22, 24, 314); mx, my = np.meshgrid(gx, gy); dry = land(mx, my) > 0; c, s_ = math.cos(.2), math.sin(.2); mu = WHERE['museum']; u, v = (mx - mu[0]) * c + (my - mu[1]) * s_, -(mx - mu[0]) * s_ + (my - mu[1]) * c; dry |= (np.abs(u) < 1.95) & (np.abs(v) < 1.2)
    for x0, y0, r in ((3.9, -9.0, .47), (14.6, -5.6, .46), (-17.8, -3.6, .46)): dry |= np.hypot(mx - x0, my - y0) < r
    rim = dry & ~(np.roll(dry, 1, 0) & np.roll(dry, -1, 0) & np.roll(dry, 1, 1) & np.roll(dry, -1, 1)); pts = np.stack([mx[rim], my[rim]], -1).astype(np.float32); q = np.stack([mx, my], -1).reshape(-1, 2).astype(np.float32); d = np.concatenate([np.sqrt(((c_[:, None] - pts[None]) ** 2).sum(-1).min(1)) for c_ in np.array_split(q, 400)]).reshape(mx.shape).astype(np.float32); d = blur(d, 1.6) * Q
    px, py = np.clip((pos[..., 0] + 40) / 82 * 559, 0, 558.9), np.clip((pos[..., 1] + 22) / 46 * 313, 0, 312.9); xi, yi = px.astype(int), py.astype(int); fx, fy = px - xi, py - yi; dist = (d[yi, xi] * (1 - fx) + d[yi, xi + 1] * fx) * (1 - fy) + (d[yi + 1, xi] * (1 - fx) + d[yi + 1, xi + 1] * fx) * fy
    wave = .035 * np.sin(pos[..., 0] * 2.9 + 2 * np.sin(pos[..., 1] * 1.1)) * np.clip(dist, 0, 1); ph = (np.maximum(dist + wave, 0) * 62) ** .62; out = np.round(ph); g = np.sin(out * 12.9898) * 43758.5; broken = cloud(h, w, 120 * U, 21) + .55 * cloud(h, w, 34 * U, 22) + .25 * np.sin(g)
    sea_ = ruled(ph, (2.7 - 1.5 * np.clip(dist / 5, 0, 1)) * U) * step(-.05, .12, broken + 1.05 - dist * .27); ink = np.where(kind == SEA, sea_, 0)
    shade = np.where(kind == SEA, step(.36, .2, tone), 0); ink = np.maximum(ink, ruled(pos[..., 1] * 11 * Q + .1 * np.sin(pos[..., 0] * 7), 2.6 * U) * (shade > .3))
    # shade: lines lying on the surface, a second set across it where it's darker, then nearly black
    t_ = pos[..., 1] - shore(pos[..., 0]); px_, py_, pz_ = pos[..., 0], pos[..., 1], pos[..., 2]; X_, Y_, Zz = px_ * Q, py_ * Q, pz_ * Q; nx, ny, nz = np.abs(nor[..., 0]), np.abs(nor[..., 1]), np.abs(nor[..., 2]); wb = .05 * cloud(h, w, 210 * U, 31) + .012 * cloud(h, w, 60 * U, 32)
    flat = nz > .75; one = np.where(flat, X_ * .8 + Y_ * .62 + wb, np.where(ny > nx, X_ * .62 + Zz * .9, Y_ * .62 + Zz * .9) + wb) * 15; two = np.where(flat, X_ * .9 - Y_ * .45 - wb, np.where(ny > nx, X_ * .75 - Zz * .8, Y_ * .75 - Zz * .8) + wb) * 15
    cliff = (kind == GROUND) & (nz < .86) & (np.abs(px_ + 1.1) < 2.6) & (py_ < 3); one = np.where(cliff, np.arctan2(py_ + 1.2, px_ + 1.1) * 15 + 2 * wb, one); two = np.where(cliff, Zz * 9 + wb * 3, two)          # a cliff: strokes that fall down it
    dark = np.clip((.50 - tone) / .34 + cliff * .3, 0, 1) + .12 * cloud(h, w, 90 * U, 33) * (tone < .55); solidish = (kind != SEA) & there & (kind != LEAF)
    a = ruled(one, (1.0 + 3.4 * np.clip(dark, 0, 1)) * U) * (dark > .1); b = ruled(two, (.8 + 3.2 * np.clip(dark - .38, 0, 1)) * U) * (dark > .5); ink = np.where(solidish, np.maximum(ink, np.maximum(a, b)), ink)
    # hills: lines of equal height, where the land is open
    hill = ruled(Zz * 4.6 + .1 * cloud(h, w, 100 * U, 41), 1.5 * U) * (kind == GROUND) * step(.7, 1.1, pz_) * step(-.25, .15, cloud(h, w, 150 * U, 42)) * .9; ink = np.maximum(ink, hill)
    # sand in dots, grass in ticks
    cell = lambda s, seed: (lambda q, i, j: (q[i % 251, j % 257], i, j))(np.random.default_rng(seed).random((251, 257, 4)).astype(np.float32), np.floor(Y_ * s).astype(int), np.floor(X_ * s).astype(int))
    def marks(s, seed, much, rx, ry): r, i, j = cell(s, seed); u_, v_ = X_ * s - j - .25 - .5 * r[..., 0], Y_ * s - i - .25 - .5 * r[..., 1]; return (r[..., 2] < much) * np.clip(1.5 - np.hypot(u_ / rx, v_ / ry), 0, 1) ** .5 * (np.hypot(u_ / rx, v_ / ry) < 1)
    storm = kind == CLOUD; ink = np.where(storm, np.maximum(ruled(pz_ * 7 + .5 * px_ + .25 * cloud(h, w, 80 * U, 45), (1.0 + 4.2 * np.clip((.8 - tone) / .5, 0, 1)) * U), 0), ink)          # clouds: lines drawn right through
    sand = (kind == GROUND) & (px_ < .8) & (pz_ < .42) & (t_ > .05) & (py_ > -5); snow = (pz_ > 3) & (px_ < 5); town = np.hypot(px_ - 13.2, (py_ - 11.2) * 1.1) < 6; grass = (kind == GROUND) & ((px_ < .9) | (py_ > 5)) & (py_ > -5) & ~snow & ~town & ~sand & (nz > .9); ink = np.maximum(ink, sand * marks(13, 51, .5 * np.clip(1.3 - t_ * .25, .2, 1), .16, .2)); ink = np.maximum(ink, grass * marks(6, 52, .32, .045, .3)); ink = np.maximum(ink, grass * marks(6.7, 53, .25, .04, .24))
    # leaves: short strokes that follow no rule, dense on the side away from the light
    ld = np.clip((.52 - tone) / .36, 0, 1); ang = (X * .8 + Y * .6) / (7.2 * U) + 1.5 * cloud(h, w, 26 * U, 61); ink = np.where(kind == LEAF, np.maximum(ruled(ang, (1 + 4.6 * ld) * U), (ld > .82) * .95) * (ld > .12), ink)
    # what is dark by nature
    ink = np.where(kind == DARK, np.maximum(ink, .0) * .3 + .93 * step(-.9, -.55, cloud(h, w, 22 * U, 71)), ink)
    y2, x2 = wob(81); ink = np.maximum(ink[y2, x2], lines); halo = np.clip(blur(word.astype(np.float32), 5.5 * U) * 14, 0, 1); ink = ink * (1 - .94 * halo); cord = kind == CORD; white = (blur(np.where(cord, 1.0, 0).astype(np.float32), 3.2 * U) > .06) & ~cord; ink = np.where(white, ink * .12, ink); ink = np.where(cord[y2, x2], np.maximum(lines, np.maximum((tone < .5) * 1.0, .0)), ink); ink = np.where(word, 1, ink)
    dry_ = .9 + .1 * cloud(h, w, 9 * U, 91); ink = half(np.clip(ink * dry_, 0, 1)); got['word'] = half(word.astype(np.float32)); return ink, half(far), got

def paper():
    """cotton paper, a little darker towards its edges"""
    f = .5 * cloud(H, W, 2.2 * SCALE + .4, 1) + .5 * cloud(H, W, 7 * SCALE, 2) + .8 * cloud(H, W, 420 * SCALE, 3); y, x = np.mgrid[-1:1:H * 1j, -1:1:W * 1j].astype(np.float32); v = np.clip(np.abs(x) ** 3.5 + np.abs(y) ** 3.5, 0, 1.6); c = np.array([.945, .905, .825], np.float32) * (1 + .014 * f - .075 * v)[..., None]; c[..., 2] -= .03 * v; return c
INK = np.array([.105, .095, .125], np.float32)
def onto(p, ink): return p * (1 - ink[..., None]) + INK * ink[..., None]
def edge_of(ink):
    """the drawing stops where the pen stopped"""
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); d = np.minimum(np.minimum(x, W - x), np.minimum(y, H - y)) / H + .025 * cloud(H, W, 60 * SCALE, 8) + .012 * cloud(H, W, 14 * SCALE, 9); return ink * step(.03, .075, d)
def bloom(c, k=.10): b = np.maximum(c - .9, 0); b = np.minimum(b, 12); return c + k * (wide(b, 7 * SCALE) * 1.2 + wide(b, 26 * SCALE))
def dusk(c, e):
    """film for the night: what is bright keeps its colour (each colour by itself, a fire would turn yellow)"""
    a = film(c, e); top = c.max(-1, keepdims=True) * e; whole = film(np.repeat(top, 3, -1), 1) * np.clip(c * e / np.maximum(top, 1e-5), 0, 1) ** .62; return a * .3 + whole * .7
# each place: where its light lies (middle, half its width, how tall for its width), the sky over it and how much, the low sun (colour, how much), and the colour that runs into the paper (as what is taken away)
LIGHT = {'coast': ((7.3, .6, 1.6), 7.0, .62, (.20, .16, .50), .46, (1, .42, .55), .5, (.24, .64, .22)), 'foundry': ((.5, 15.4, 3.2), 5.8, 1.02, (.20, .22, .42), .4, (.6, .6, 1), .5, (.12, .44, .74)), 'campfire': ((-11.0, 11.2, .9), 6.3, .78, (.10, .16, .34), .34, (.5, .6, 1), .5, (.08, .40, .78)),
         'balcony': ((13.2, 9.6, 1.9), 6.9, .8, (.14, .22, .44), .42, (.7, .6, 1), .5, (.56, .22, .30)), 'pines': ((-13.3, 21.3, 4.9), 4.6, .8, (.20, .30, .60), .5, (.6, .7, 1), .5, (.50, .26, .12)), 'steppe': ((22.2, 20.0, 1.2), 7.2, .5, (.12, .16, .40), .42, (.6, .6, 1), .5, (.44, .40, .16)),
         'beach': ((-7.4, 1.2, .9), 6.0, .62, (.62, .42, .50), .5, (1, .52, .26), 1.7, (.06, .36, .50)), 'museum': ((6.2, -8.2, .5), 4.7, .6, (.24, .52, .56), .6, (.7, 1, .95), 1.0, (.58, .18, .22)), 'paris': ((-11.0, -7.9, 1.2), 7.0, .58, (.32, .24, .46), .5, (1, .55, .5), .6, (.22, .36, .18)), 'orbit': ((15.8, 32, 2.6), 9.0, .5, (.012, .016, .05), 1, (1, .93, .8), 3.0, (.58, .50, .22)), 'cabin': ((-19.2, 22.6, 3.5), 2.8, .9, (.20, .30, .60), .5, (.6, .7, 1), .5, (.10, .36, .62))}
def see_(*p): a = world_to_camera_view(scene, cam, Vector(p)); return a.x * W, (1 - a.y) * H
from bpy_extras.object_utils import world_to_camera_view
def paint(place, page, ink, got):
    """the picture with one place alight, and how far that reaches"""
    global AT; AT = place; mid, rx, tall, air, much, low, sunny, taken = LIGHT[place]; glows(True); SKY.inputs[0].default_value = (*air, 1); SKY.inputs[1].default_value = much; s = sun((.5, .55, .35) if sunny < .9 else (.45, -.5, .42), sunny, low, .1); c = bloom(shoot('night', SAMPLES), .22); bpy.data.objects.remove(s); night = dusk(c, 1.3)
    cx, cy = see_(*mid); rw = see_(mid[0] + rx, *mid[1:])[0] - cx; y, x = np.mgrid[0:H, 0:W].astype(np.float32); d = (np.abs((x - cx) / rw) ** 2.3 + np.abs((y - cy) / (rw * tall)) ** 2.3) ** (1 / 2.3) + .15 * cloud(H, W, 110 * SCALE, 15) + .05 * cloud(H, W, 30 * SCALE, 16)
    lum = night.mean(-1, keepdims=True); night = night + (1 - step(.0, .5, lum)) * np.array([.15, .07, .22], np.float32); green = np.clip(night[..., 1:2] - np.maximum(night[..., :1], night[..., 2:] * .8), 0, 1) * step(.5, .3, lum); night = night - green * np.array([-.4, .8, -.9], np.float32)
    mask = lambda n: half((np.round(got['ids'][..., 2] * 16) == n).astype(np.float32))[..., None]; cord, word = mask(CORD), got['word'][..., None]; m = step(1.06, .80, d)[..., None] * (1 - .8 * np.clip(blur(word[..., 0], 7 * SCALE) * 3, 0, 1)[..., None])          # round a name the paper stays
    # around it the colour has run into the paper: a wash, darker where it dried
    rim_ = got['bare']; m = m * (1 - rim_[..., None]); run = step(1.30, 1.06, d + .05 * cloud(H, W, 20 * SCALE, 17))[..., None]; rim = np.exp(-((d - 1.25) / .03) ** 2)[..., None]; tint = 1 - (run * .55 + rim * .18) * np.array(taken, np.float32); p = onto(page * tint, ink); p = p * (1 - rim_[..., None]) + onto(page, ink) * rim_[..., None]
    neon = step(.55, .9, night.max(-1) - .5 * night.min(-1))[..., None]; neon = np.maximum(neon, step(.8, .98, night.mean(-1))[..., None]); inked = night * (1 - .6 * ink[..., None] * (1 - .85 * neon));          # what shines is not inked over
    inked = inked * (1 - word) + INK * word; red = film(np.broadcast_to(np.array(lin('#e0502e')[:3], np.float32), night.shape), 1.1) * (1 - .9 * ink[..., None]); out = p * (1 - m) + inked * m; return out * (1 - cord * (1 - m)) + red * cord * (1 - m), step(1.40, 1.30, d)
def webp(name, c, a=None, box=None, q=88):
    """a picture for the page, or a piece of it: [left, top, width, height]"""
    x0, y0, w, h = box or (0, 0, W, H); p = np.ones((h, w, 4), np.float32); p[..., :3] = np.clip(c[y0:y0 + h, x0:x0 + w], 0, 1)
    if a is not None: p[..., 3] = a[y0:y0 + h, x0:x0 + w]
    im = bpy.data.images.new('w', w, h, alpha=a is not None); im.pixels.foreach_set(p[::-1].ravel()); im.update(); im.file_format = 'WEBP'; PAGE.mkdir(exist_ok=True); im.filepath_raw = str(PAGE / (name + '.webp')); im.save(quality=q); bpy.data.images.remove(im); return [x0 / W, y0 / H, w / W, h / H]
PAGE = HERE / 'page' if opt('out', '') == '' else OUT
def for_page(ink, got, page):
    import json; here = ATS[0] == 'cabin'; whole = onto(page, ink); f = PAGE / ('map-' + opt('part', '0') + '.json'); sheet = {}
    if not here and opt('part', '0') == '0': webp('ink', whole)
    for p in ATS:
        out, a = paint(p, page, ink, got); ys, xs = np.where(a > 0); box = (int(xs.min()), int(ys.min()), int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)); name = 'pines-cabin' if here and p == 'pines' else p
        x, y, r = SOCKETS[p][:3]; z = (SOCKETS[p] + (None,))[3]; z = Z(x, y) if z is None or len(SOCKETS[p]) < 4 else z; (sx, sy), (ex, _), (mx, my) = see_(x, y, z + r), see_(x + r, y, z + r), see_(*LIGHT[p][0]); rx = see_(LIGHT[p][0][0] + LIGHT[p][1], *LIGHT[p][0][1:])[0] - mx
        sheet[name] = dict(box=webp(name, out, a, box), at=[sx / W, sy / H], r=(ex - sx) / W, mid=[mx / W, my / H], wide=rx / W, tall=rx * LIGHT[p][2] / H)
        if name == 'cabin': sheet['cabin']['ink'] = webp('cabin-ink', whole, a, box)
    f.parent.mkdir(exist_ok=True); f.write_text(json.dumps({k: {n: ([round(float(q), 5) for q in v] if isinstance(v, list) else round(float(v), 5)) for n, v in s.items()} for k, s in sheet.items()}), encoding='utf-8')
if 'ink' in LOOKS or 'lit' in LOOKS or 'page' in LOOKS:
    for o in CABIN: o.hide_render = ATS[0] != 'cabin'
    ink, far_, got = draw(); ink = edge_of(ink); orn = ornaments(); yy, xx = np.mgrid[0:H * 2, 0:W * 2]; o_ = lambda s: np.round(2.2 * SCALE * (cloud(H * 2, W * 2, 90 * SCALE, s) + .5 * cloud(H * 2, W * 2, 30 * SCALE, s + 1))).astype(int); orn = orn[np.clip(yy + o_(61), 0, H * 2 - 1), np.clip(xx + o_(63), 0, W * 2 - 1)]; lines_, bare = half(orn[..., 0]), half(orn[..., 1])
    got['bare'] = np.clip(np.maximum(bare, lines_), 0, 1); ink = np.maximum(ink * (1 - np.clip(bare + lines_, 0, 1)), lines_ * (.92 + .08 * cloud(H, W, 5 * SCALE, 65))); page = paper(); save('ink', onto(page, ink))
    if 'page' in LOOKS: for_page(ink, got, page)
    if 'lit' in LOOKS:
        for p_ in ATS: save('lit-' + p_, paint(p_, page, ink, got)[0])
if 'model' in LOOKS:
    for o in NAMES: o.hide_render = True
    glows(False); SKY.inputs[0].default_value = (.62, .74, 1, 1); SKY.inputs[1].default_value = .55; s = sun((-.8, -.25, .5), 4.2, (1, .83, .62), .05); cam.data.dof.use_dof = True; cam.data.dof.focus_distance = (Vector((1, 6, .5)) - cam.location).length; cam.data.dof.aperture_fstop = .25; c = bloom(shoot('model', SAMPLES), .06); save('model', film(c, .95)); bpy.data.objects.remove(s)
