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

def draw():
    k = 2; h, w = H * k, W * k; U = h / 3000          # U: a pixel at full size
    layer = scene.view_layers[0]; SKY.inputs[1].default_value = 0; got = {}
    for n, m in FACTS.items(): layer.material_override = m; got[n] = shoot(n, 1, k=k)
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
    gx, gy = np.linspace(-20, 22, 840), np.linspace(-19, 9, 560); mx, my = np.meshgrid(gx, gy); dry = land(mx, my) > 0; c, s_ = math.cos(.3), math.sin(.3); u, v = (mx + 1.6) * c + (my + 8.1) * s_, -(mx + 1.6) * s_ + (my + 8.1) * c; dry |= (np.abs(u) < 1.95) & (np.abs(v) < 1.2)
    for x0, y0, r in ((.85, -8.35, .47), (8.2, -6.6, .4)): dry |= np.hypot(mx - x0, my - y0) < r
    rim = dry & ~(np.roll(dry, 1, 0) & np.roll(dry, -1, 0) & np.roll(dry, 1, 1) & np.roll(dry, -1, 1)); pts = np.stack([mx[rim], my[rim]], -1).astype(np.float32); q = np.stack([mx, my], -1).reshape(-1, 2).astype(np.float32); d = np.concatenate([np.sqrt(((c_[:, None] - pts[None]) ** 2).sum(-1).min(1)) for c_ in np.array_split(q, 400)]).reshape(mx.shape).astype(np.float32); d = blur(d, 2.2)
    px, py = np.clip((pos[..., 0] + 20) / 42 * 839, 0, 838.9), np.clip((pos[..., 1] + 19) / 28 * 559, 0, 558.9); xi, yi = px.astype(int), py.astype(int); fx, fy = px - xi, py - yi; dist = (d[yi, xi] * (1 - fx) + d[yi, xi + 1] * fx) * (1 - fy) + (d[yi + 1, xi] * (1 - fx) + d[yi + 1, xi + 1] * fx) * fy
    wave = .035 * np.sin(pos[..., 0] * 5.1 + 2 * np.sin(pos[..., 1] * 2)) * np.clip(dist, 0, 1); ph = (np.maximum(dist + wave, 0) * 62) ** .62; out = np.round(ph); g = np.sin(out * 12.9898) * 43758.5; broken = cloud(h, w, 120 * U, 21) + .55 * cloud(h, w, 34 * U, 22) + .25 * np.sin(g)
    sea_ = ruled(ph, (2.7 - 1.5 * np.clip(dist / 5, 0, 1)) * U) * step(-.05, .12, broken + 1.05 - dist * .27); ink = np.where(kind == SEA, sea_, 0)
    shade = np.where(kind == SEA, step(.36, .2, tone), 0); ink = np.maximum(ink, ruled(pos[..., 1] * 11 + .1 * np.sin(pos[..., 0] * 7), 2.6 * U) * (shade > .3))
    # shade: lines lying on the surface, a second set across it where it's darker, then nearly black
    X_, Y_, Zz = pos[..., 0], pos[..., 1], pos[..., 2]; nx, ny, nz = np.abs(nor[..., 0]), np.abs(nor[..., 1]), np.abs(nor[..., 2]); wb = .05 * cloud(h, w, 210 * U, 31) + .012 * cloud(h, w, 60 * U, 32)
    flat = nz > .75; one = np.where(flat, X_ * .8 + Y_ * .62 + wb, np.where(ny > nx, X_ * .62 + Zz * .9, Y_ * .62 + Zz * .9) + wb) * 15; two = np.where(flat, X_ * .9 - Y_ * .45 - wb, np.where(ny > nx, X_ * .75 - Zz * .8, Y_ * .75 - Zz * .8) + wb) * 15
    cliff = (kind == GROUND) & (nz < .86) & (np.abs(X_ + 1.1) < 2.6) & (Y_ < 3); one = np.where(cliff, np.arctan2(Y_ + 1.2, X_ + 1.1) * 24 + 2 * wb, one); two = np.where(cliff, Zz * 9 + wb * 3, two)          # a cliff: strokes that fall down it
    dark = np.clip((.50 - tone) / .34 + cliff * .3, 0, 1) + .12 * cloud(h, w, 90 * U, 33) * (tone < .55); solidish = (kind != SEA) & there & (kind != LEAF)
    a = ruled(one, (1.0 + 3.4 * np.clip(dark, 0, 1)) * U) * (dark > .1); b = ruled(two, (.8 + 3.2 * np.clip(dark - .38, 0, 1)) * U) * (dark > .5); ink = np.where(solidish, np.maximum(ink, np.maximum(a, b)), ink)
    # hills: lines of equal height, where the land is open
    hill = ruled(Zz * 4.2 + .1 * cloud(h, w, 100 * U, 41), 1.5 * U) * (kind == GROUND) * step(.55, .8, Zz) * step(-.25, .15, cloud(h, w, 150 * U, 42)) * .9; ink = np.maximum(ink, hill)
    # sand in dots, grass in ticks
    cell = lambda s, seed: (lambda q, i, j: (q[i % 251, j % 257], i, j))(np.random.default_rng(seed).random((251, 257, 4)).astype(np.float32), np.floor(Y_ * s).astype(int), np.floor(X_ * s).astype(int))
    def marks(s, seed, much, rx, ry): r, i, j = cell(s, seed); u_, v_ = X_ * s - j - .25 - .5 * r[..., 0], Y_ * s - i - .25 - .5 * r[..., 1]; return (r[..., 2] < much) * np.clip(1.5 - np.hypot(u_ / rx, v_ / ry), 0, 1) ** .5 * (np.hypot(u_ / rx, v_ / ry) < 1)
    t_ = Y_ - shore(X_); sand = (kind == GROUND) & (X_ < .8) & (Zz < .42) & (t_ > .05); grass = (kind == GROUND) & ((X_ < .9) | (Y_ > 5)) & ~sand & (nz > .9); ink = np.maximum(ink, sand * marks(13, 51, .5 * np.clip(1.3 - t_ * .25, .2, 1), .16, .2)); ink = np.maximum(ink, grass * marks(6, 52, .32, .045, .3)); ink = np.maximum(ink, grass * marks(6.7, 53, .25, .04, .24))
    # leaves: short strokes that follow no rule, dense on the side away from the light
    ld = np.clip((.52 - tone) / .36, 0, 1); ang = (X * .8 + Y * .6) / (7.2 * U) + 1.5 * cloud(h, w, 26 * U, 61); ink = np.where(kind == LEAF, np.maximum(ruled(ang, (1 + 4.6 * ld) * U), (ld > .82) * .95) * (ld > .12), ink)
    # what is dark by nature
    ink = np.where(kind == DARK, np.maximum(ink, .0) * .3 + .93 * step(-.9, -.55, cloud(h, w, 22 * U, 71)), ink)
    y2, x2 = wob(81); ink = np.maximum(ink[y2, x2], lines); cord = kind == CORD; word = kind == NAME; white = (blur(np.where(cord, 1.0, 0).astype(np.float32), 3.2 * U) > .06) & ~cord | (blur(word.astype(np.float32), 5.5 * U) > .05); ink = np.where(white, ink * .12, ink); ink = np.where(word, 1, ink); ink = np.where(cord[y2, x2], np.maximum(lines, np.maximum((tone < .5) * 1.0, .0)), ink)
    dry_ = .9 + .1 * cloud(h, w, 9 * U, 91); ink = half(np.clip(ink * dry_, 0, 1)); return ink, half(far), got

def paper():
    """cotton paper, a little darker towards its edges"""
    f = .5 * cloud(H, W, 2.2 * SCALE + .4, 1) + .5 * cloud(H, W, 7 * SCALE, 2) + .8 * cloud(H, W, 420 * SCALE, 3); y, x = np.mgrid[-1:1:H * 1j, -1:1:W * 1j].astype(np.float32); v = np.clip(np.abs(x) ** 3.5 + np.abs(y) ** 3.5, 0, 1.6); c = np.array([.945, .905, .825], np.float32) * (1 + .014 * f - .075 * v)[..., None]; c[..., 2] -= .03 * v; return c
INK = np.array([.105, .095, .125], np.float32)
def onto(p, ink): return p * (1 - ink[..., None]) + INK * ink[..., None]
def edge_of(ink):
    """the drawing stops where the pen stopped"""
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); d = np.minimum(np.minimum(x, W - x), np.minimum(y, H - y)) / H + .025 * cloud(H, W, 60 * SCALE, 8) + .012 * cloud(H, W, 14 * SCALE, 9); return ink * step(.03, .075, d)
if 'ink' in LOOKS or 'lit' in LOOKS:
    ink, far_, got = draw(); ink = edge_of(ink); page = paper(); save('ink', onto(page, ink))
def bloom(c, k=.10): b = np.maximum(c - .9, 0); b = np.minimum(b, 12); return c + k * (wide(b, 7 * SCALE) * 1.2 + wide(b, 26 * SCALE))
if 'lit' in LOOKS:
    glows(True); SKY.inputs[0].default_value = (.20, .16, .50, 1); SKY.inputs[1].default_value = .46; s = sun((.5, .55, .35), .55, (1, .42, .55), .1); c = bloom(shoot('night', SAMPLES), .22); bpy.data.objects.remove(s); night = film(c, 1.25)
    from bpy_extras.object_utils import world_to_camera_view as see
    at = lambda *p: (lambda a: (a.x * W, (1 - a.y) * H))(see(scene, cam, Vector(p))); (x0, y0), (x1, y1) = at(1.9, -1.2, .4), at(12.6, .6, .4); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2 - .06 * H; y, x = np.mgrid[0:H, 0:W].astype(np.float32); d = (np.abs((x - cx) / ((x1 - x0) * .56)) ** 2.6 + np.abs((y - cy) / (H * .275)) ** 2.6) ** (1 / 2.6) + .16 * cloud(H, W, 150 * SCALE, 15) + .05 * cloud(H, W, 36 * SCALE, 16)
    lum = night.mean(-1, keepdims=True); night = night + (1 - step(.0, .5, lum)) * np.array([.085, .03, .15], np.float32); green = np.clip(night[..., 1:2] - np.maximum(night[..., :1], night[..., 2:] * .8), 0, 1) * step(.5, .3, lum); night = night - green * np.array([-.4, .8, -.9], np.float32)
    mask = lambda n: half((np.round(got['ids'][..., 2] * 16) == n).astype(np.float32))[..., None]; cord, word = mask(CORD), mask(NAME); m = step(1.06, .80, d)[..., None]
    # around it the colour has run into the paper: a wash, darker where it dried
    run = step(1.30, 1.06, d + .05 * cloud(H, W, 20 * SCALE, 17))[..., None]; rim = np.exp(-((d - 1.25) / .03) ** 2)[..., None]; tint = 1 - (run * .55 + rim * .18) * np.array([.24, .64, .22], np.float32); p = onto(page * tint, ink)
    neon = step(.55, .9, night.max(-1) - .5 * night.min(-1))[..., None]; inked = night * (1 - .6 * ink[..., None] * (1 - .85 * neon));          # what shines is not inked over
    inked = inked * (1 - word) + np.array([1, .80, .86], np.float32) * word; red = film(np.broadcast_to(np.array(lin('#e0502e')[:3], np.float32), night.shape), 1.1) * (1 - .9 * ink[..., None]); out = p * (1 - m) + inked * m; save('lit', out * (1 - cord * (1 - m)) + red * cord * (1 - m))
if 'model' in LOOKS:
    for o in NAMES: o.hide_render = True
    glows(False); SKY.inputs[0].default_value = (.62, .74, 1, 1); SKY.inputs[1].default_value = .55; s = sun((-.8, -.25, .5), 4.2, (1, .83, .62), .05); cam.data.dof.use_dof = True; cam.data.dof.focus_distance = (Vector((1, -.5, .5)) - cam.location).length; cam.data.dof.aperture_fstop = .1; c = bloom(shoot('model', SAMPLES), .06); save('model', film(c, .95)); bpy.data.objects.remove(s)
