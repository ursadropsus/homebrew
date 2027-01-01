"""What a mapmaker adds when the map is done (run by make.py, in its names): a border ruled like a dial, a compass rose that is a knob, a scale counted in
beats, the title on a plate held by a cable. Flat shapes in the picture's own pixels (2400 x 1500, from the top left), drawn with the same shaky hand.
Only ever a handful of these, or the map turns into wallpaper."""
FLAT = bpy.data.scenes.new('flat'); FLAT_N = [0]
for n_, c_ in (('f ink', (1, 0, 0, 1)), ('f bare', (0, 1, 0, 1))):
    m_ = bpy.data.materials.new(n_); m_.use_nodes = True; N_, L_ = m_.node_tree.nodes, m_.node_tree.links; N_.clear(); e_ = N_.new('ShaderNodeEmission'); e_.inputs[0].default_value = c_; L_.new(e_.outputs[0], N_.new('ShaderNodeOutputMaterial').inputs[0]); M[n_] = m_
def flat(v, f, bare=False):
    """later ones lie on earlier ones; bare = the paper, scraped clean"""
    FLAT_N[0] += 1; z = FLAT_N[0] * .01; me = bpy.data.meshes.new('f'); me.from_pydata([(x, -y, z) for x, y in v], [], f); me.materials.append(M['f bare' if bare else 'f ink']); FLAT.collection.objects.link(bpy.data.objects.new('f', me))
def shape(p, bare=False): flat(p, [tuple(range(len(p)))], bare)
def stroke(p, w, bare=False, closed=False):
    p = [Vector(q) for q in p]; n = len(p); v = []
    for i, q in enumerate(p): a, b = (p[i - 1], p[(i + 1) % n]) if closed else (p[max(i - 1, 0)], p[min(i + 1, n - 1)]); d = (b - a).normalized(); t = w(i / (n - 1)) if callable(w) else w; s = Vector((-d.y, d.x)) * t / 2; v += [q + s, q - s]
    flat(v, [(2 * i, 2 * i + 1, (2 * i + 3) % (2 * n), (2 * i + 2) % (2 * n)) for i in range(n if closed else n - 1)], bare)
ringed = lambda x, y, r, a=0, b=math.tau, n=72: [(x + r * math.cos(t), y + r * math.sin(t)) for t in np.linspace(a, b, n)]
def letters(s, x, y, size, font='Bold', gap=1.0):
    FLAT_N[0] += 1; c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.font = bpy.data.fonts.load(str(ROOT / f'instruments/studio/fonts/Bainsley_{font}.otf'), check_existing=True); c.size = size; c.space_character = gap; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.materials.append(M['f ink']); o = bpy.data.objects.new('t', c); o.location = (x, -y, FLAT_N[0] * .01); FLAT.collection.objects.link(o)
def jack(x, y, r):
    shape([(x + 1.32 * r * math.cos(a), y + 1.32 * r * math.sin(a)) for a in np.linspace(0, math.tau, 7)[:-1]], True); stroke([(x + 1.32 * r * math.cos(a), y + 1.32 * r * math.sin(a)) for a in np.linspace(0, math.tau, 7)], 2.4); stroke(ringed(x, y, r * .86), 2.2); shape(ringed(x, y, r * .45)[:-1])
def border():
    a, b = 24, 40
    for i, w in ((a, 2.2), (b, 3.6)): stroke([(i, i), (2400 - i, i), (2400 - i, 1500 - i), (i, 1500 - i)], w, closed=True)
    for lo, hi, across in ((a, 2400 - a, True), (a, 1500 - a, False)):
        n = round((hi - lo) / 48); k = (hi - lo) / n
        for i in range(0, n, 2):
            for s in (a, (1500 if across else 2400) - b): q = [(lo + i * k, s + 5), (lo + (i + 1) * k, s + 5), (lo + (i + 1) * k, s + b - a - 6), (lo + i * k, s + b - a - 6)]; shape(q if across else [(y, x) for x, y in q])
    for x in (32, 2368):
        for y in (32, 1468): shape([(x - 20, y - 20), (x + 20, y - 20), (x + 20, y + 20), (x - 20, y + 20)], True); jack(x, y, 13)
def compass(x, y, r):
    shape(ringed(x, y, r * 1.62)[:-1], True)
    # the scale of a dial: from seven o'clock round to five
    for i in range(41): a = math.radians(135 + 270 * i / 40); l = 1.40 if i % 4 else 1.50; stroke([(x + r * 1.27 * math.cos(a), y + r * 1.27 * math.sin(a)), (x + r * l * math.cos(a), y + r * l * math.sin(a))], 4.2 if i % 4 == 0 else 2)
    stroke([(x + r * (1.13 + .035 * math.cos(i * math.pi)) * math.cos(a), y + r * (1.13 + .035 * math.cos(i * math.pi)) * math.sin(a)) for i, a in enumerate(np.linspace(0, math.tau, 121))], 3); stroke(ringed(x, y, r * 1.0), 2.2); stroke(ringed(x, y, r * .52), 1.6)
    for k in range(2):
        for i in range(4):
            a = math.pi / 2 * i + (math.pi / 4 if k == 0 else 0); l, w = (r * .74, .17) if k == 0 else (r * .97, .2); p = lambda t, q: (x + q * math.cos(t), y + q * math.sin(t)); tip, one, two = p(a, l), p(a - math.pi / 4, r * w), p(a + math.pi / 4, r * w); shape([(x, y), one, tip, two], True); shape([(x, y), tip, two]); stroke([(x, y), one, tip, two], 2, closed=True)
    shape(ringed(x, y, r * .09)[:-1], True); stroke(ringed(x, y, r * .09), 2.4); letters('N', x, y - r * 1.72, r * .44)
def beats(x, y, w, h=11):
    for i in range(4): q = [(x + w * i / 4, y), (x + w * (i + 1) / 4, y), (x + w * (i + 1) / 4, y + h), (x + w * i / 4, y + h)]; shape(q, i % 2 == 1); stroke(q, 2.2, closed=True); letters(str(i + 1), x + w * (i + .0) / 4, y - 17, 25)
    letters('one bar', x + w / 2, y + h + 20, 27, 'Italic')
def plate(x, y):
    """the title, and the cable that goes round it: one end in a socket, the other still in somebody's hand"""
    w, h = 210, 62; out = [(x + w * math.copysign(abs(math.cos(t)) ** .36, math.cos(t)), y + h * math.copysign(abs(math.sin(t)) ** .5, math.sin(t))) for t in np.linspace(-2.2, 3.72, 120)]; shape(out, True)
    curl = lambda p, s, turns, r, a0: [(p[0] + s * (r * (1 - k) * math.cos(a0 + turns * 6.283 * k) - r * math.cos(a0)), p[1] + r * (1 - k) * math.sin(a0 + turns * 6.283 * k) - r * math.sin(a0)) for k in np.linspace(0, .82, 40)]
    for p, s, a0 in ((out[0], 1, 1.3), (out[-1], 1, 2.2)): c = curl(p, s, 1.15, 30, a0); stroke(c, lambda t: 7 * (1 - .5 * t)); stroke(c, lambda t: 2.4 * (1 - .5 * t), True)
    stroke(out, 9); stroke(out, 3.4, True); stroke([(x + (px - x) * .945, y + (py - y) * .84) for px, py in out] + [], 1.6)
    letters('HOMEBREW', x, y - 11, 60, 'Bold', 1.12); letters('and the waters around it', x, y + 29, 26, 'Italic', 1.05)
border(); compass(2215, 1232, 70); beats(1985, 1408, 300); plate(300, 150)
def ornaments(k=2):
    """[ink, bare], twice the size"""
    c = bpy.data.objects.new('fc', bpy.data.cameras.new('fc')); FLAT.collection.objects.link(c); FLAT.camera = c; c.data.type = 'ORTHO'; c.data.ortho_scale = 2400; c.location = (1200, -750, 50); c.data.clip_end = 100; r = FLAT.render; r.engine = 'CYCLES'; FLAT.cycles.samples = 8; FLAT.cycles.use_denoising = False; r.resolution_x, r.resolution_y = W * k, H * k; FLAT.view_settings.view_transform = 'Standard'
    r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '32'; r.filepath = str(TMP / 'flat.exr'); bpy.ops.render.render(write_still=True, scene='flat'); im = bpy.data.images.load(r.filepath); im.colorspace_settings.name = 'Non-Color'; a = np.empty(W * H * k * k * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(H * k, W * k, 4)[::-1, :, :2].copy()
