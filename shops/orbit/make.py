"""THE TRADING POST in ORBIT: the fourth shop one walks about in (docs/career.md). A piece of a station's ring: a curved deck, glass on
its outer side from the sill to overhead with the ringed planet in it, and three makers' pockets on the inner side. Nearly dark; the
station turns, so one hard beam of sun wanders through it.

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P shops\\orbit\\make.py -- [options]
      --page light     what the page needs: shapes and light (page.py). To try something out: --samples 8 --map 1024
      --samples 160    render quality      --scale 1    0.5 = a quick look      --only arrive,vantis,...    which stills (see the end)

Space: metres, the middle of the ring at 0. A place is an angle (degrees, 0 = +y, to the right is clockwise) and a distance: the pockets'
fronts are at INNER, the glass at OUTER. Each pocket is built in a space of its own (`pocket`): x right as one stands before it, y away
from the deck, z up; `glass(angle)` is the same for somebody who looks out. Tools are the night market's and the back alley's.
"""
from pathlib import Path
exec(compile((Path(__file__).resolve().parents[1] / 'alley' / 'make.py').read_text(encoding='utf-8').split('for part_ in (')[0], 'alley/make.py', 'exec'))
INNER, OUTER, END = 12.0, 16.5, 44
def P(r, a, z=0): a = math.radians(a); return Vector((r * math.sin(a), r * math.cos(a), z))
def pocket(a): return T(P(INNER, a)) @ RZ(math.pi - math.radians(a))
def glass(a, r=OUTER): return T(P(r, a)) @ RZ(-math.radians(a))
PERIGEE, VANTIS, INSTITUT = pocket(-24), pocket(0), pocket(24); WHO = 'deck'

# ---------- materials ----------
material('hull', rgb('#34383f'), .5, .16, 2.5, .05); material('panel', rgb('#6f7478'), .45, .1, 3, .03); material('pale', rgb('#c9cbc4'), .42, .08, 3, .03); material('deck', rgb('#25282d'), .36, .25, 3, .05, .3); material('trim', rgb('#9a9ea3'), .28, metal=.9); material('dark', rgb('#0e1013'), .6)
material('gloss', rgb('#050608'), .07); material('obsidian', rgb('#0b0d12'), .24); material('enamel pale', rgb('#cfd6ce'), .3, .05, 4); material('enamel deep', rgb('#8fa097'), .35, .08, 4); material('red ink', rgb('#c22834'), .4); material('ink green', rgb('#1d2b2a'), .5)
material('cargo', rgb('#4f666c'), .45, .18, 4, .06); material('cargo dark', rgb('#26343a'), .5, .15, 4, .05); material('orange', rgb('#e8772a'), .45); material('ivory', rgb('#f0e7cd'), .4); material('gold', rgb('#e0a43a'), .2, metal=1); material('suit', rgb('#dcd9cf'), .8, .08, 8, .15); material('visor', rgb('#d79a2e'), .06, metal=1)
material('soil', rgb('#20160f'), .95); material('leaf', rgb('#3f7a35'), .45, .35, 9); material('terracotta', rgb('#a9553a'), .7); material('mug', rgb('#c8402f'), .25); material('tea', rgb('#5a2a10'), .05)
cloth('blanket', '#a5452f', .1); cloth('linen', '#cfc7b4', .2); cloth('curtain', '#35506a', .25); cloth('strap', '#d9691f', .1); cloth('netting', '#b9ae8e', .1); cloth('seat', '#3a4a5c', .05)
glow('hair', '#8fe6ff', 7); glow('hair soft', '#9fe4ff', 2.2); glow('foot', '#ff9c4a', 3.5); glow('lab tube', '#e9fff2', 9); glow('warm lamp', '#ffc27a', 26); glow('grow lamp', '#ff8fd0', 7)
m = bpy.data.materials.new('pane'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); o_, x_, t_, g_, f_ = (N.new('ShaderNode' + k) for k in ('OutputMaterial', 'MixShader', 'BsdfTransparent', 'BsdfGlossy', 'Fresnel')); f_.inputs[0].default_value = 1.14; g_.inputs['Roughness'].default_value = .0; L.new(f_.outputs[0], x_.inputs[0]); L.new(t_.outputs[0], x_.inputs[1]); L.new(g_.outputs[0], x_.inputs[2]); L.new(x_.outputs[0], o_.inputs[0]); M['pane'] = m

# ---------- the hull ----------
def sweep(prof, a0, a1, mat, step=1.0, closed=False, soft_=False):
    """an outline (distance, height) carried round the ring"""
    n = max(1, round(abs(a1 - a0) / step)); v = [P(r, a0 + (a1 - a0) * i / n, z) for i in range(n + 1) for r, z in prof]; k = len(prof); m_ = k if closed else k - 1; f = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(n) for j in range(m_)]
    if closed: f += [tuple(range(k)), tuple(range(n * k, n * k + k))[::-1]]
    return A(mesh('sweep', v, f, mat, soft_))
GLASS = [(16.42, .62), (16.62, 2.1), (16.2, 3.1), (15.25, 3.85), (13.95, 4.2)]
def deck():
    for i in range(22):                                                                # plates, each a hair away from the next
        for j in range(4): a, r, g = -44 + 4 * i, INNER + 1.06 * j, .12 / (INNER + j) * 10; sweep([(r + .012, -.03), (r + .012, -.004), (r + .02, 0), (r + 1.04, 0), (r + 1.048, -.004), (r + 1.048, -.03)], a + g * .5, a + 4 - g * .5, 'deck', 1)
    sweep([(INNER - .1, -.035), (16.5, -.035)], -END, END, 'dark')
    sweep([(16.24, 0), (16.24, .07), (16.3, .1)], -END, END, 'dark'); sweep([(16.3, .1), (16.3, .5), (16.18, .54), (16.16, .6), (16.18, .63), (16.5, .63)], -END, END, 'hull'); unlit(sweep([(16.255, .03), (16.255, .05)], -END, END, 'foot'))
    for a in range(-42, 43, 6): light(P(16.15, a, .07), .5, TINT['amber'], .03)
    for a in range(-40, 44, 8): sweep([(16.29, .14), (16.28, .46), (16.3, .47), (16.3, .13)], a - 3.4, a + 3.4, 'panel' if a % 16 else 'pale')
    rail = [P(16.02, a, .98) for a in np.linspace(-END, END, 90)]; A(line(rail, .02, 'trim', 10)); [rod(P(16.26, a, .55), P(16.02, a, .98), .013, 'trim', n=8) for a in range(-44, 45, 8)]
def window():
    for a in range(-44, 45, 8):                                                        # ribs
        q = [P(r, a, z) for r, z in GLASS]; s = (P(1, a + 90, 0)) * .055; v, f = [], []
        for i, p in enumerate(q):
            d = (q[min(i + 1, 4)] - q[max(i - 1, 0)]).normalized(); n = d.cross(s.normalized()); n = n if n.dot(P(1, a)) < 0 else -n; v += [p - s - n * .05, p + s - n * .05, p + s * .7 + n * .13, p - s * .7 + n * .13]
        for i in range(4): f += [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for j in range(4)]
        A(mesh('rib', v, f, 'hull'), bevel=.01)
        for i in (1, 2, 3): A(ball(.016, 'trim', 10), *(q[i] + Vector((0, 0, 0)) - P(.14, a)))
    for r, z in (GLASS[0], GLASS[2], GLASS[4]): A(line([P(r, a, z) for a in np.linspace(-END, END, 90)], .04, 'hull', 8))
    o = sweep(GLASS, -END, END, 'pane', 8); o.visible_shadow = False
def above():
    sweep([(13.95, 4.28), (13.95, 3.62), (13.75, 3.5), (13.5, 3.5), (13.42, 3.58), (INNER, 3.4)], -END, END, 'hull'); sweep([(13.95, 4.28), (16.5, 4.9)], -END, -END + .01, 'hull')
    for r, z, t_, m_ in ((13.2, 3.42, .05, 'panel'), (13.05, 3.4, .03, 'orange'), (12.9, 3.36, .045, 'trim'), (12.72, 3.33, .022, 'rubber'), (12.65, 3.33, .022, 'pale')): A(line([P(r, a, z) for a in np.linspace(-END, END, 70)], t_, m_, 10))
    for a in range(-40, 41, 8): sweep([(13.34, 3.54), (13.34, 3.3), (12.55, 3.2), (12.55, 3.5)], a - .25, a + .25, 'hull', .5, True)
    for a in range(-36, 40, 24): unlit(sweep([(13.62, 3.495), (13.66, 3.495)], a - 2, a + 2, 'hair soft')); light(P(13.64, a, 3.4), 3, (.7, .88, 1), .1)
    for a in (-30, 2, 30): A(line([P(13.0, a - 5 + 10 * t, 3.3 - .28 * math.sin(t * math.pi)) for t in np.linspace(0, 1, 20)], .012, 'rubber', 7))
def wall(a0, a1, mat='hull', ribs=True):
    """the inner wall between two pockets"""
    sweep([(INNER, 0), (INNER, 3.42)], a0, a1, mat)
    if ribs:
        for z0, z1 in ((.12, 1.0), (1.05, 2.1), (2.15, 3.05)): sweep([(INNER, z0), (INNER + .035, z0 + .03), (INNER + .035, z1 - .03), (INNER, z1)], a0 + .3, a1 - .3, 'panel' if R.random() < .6 else 'pale')
def hatch(at_, mat='cargo', number='7', lit='led red'):
    """a round door that is shut: room for another maker"""
    def go():
        A(lathe('frame', [(1.02, 0), (1.02, .1), (.94, .13), (.88, .1), (.88, 0)], 'panel', 56), 0, 0, 1.25, rx=TURN); A(lathe('door', [(0, .05), (.3, .05), (.34, .075), (.5, .075), (.54, .05), (.86, .04), (.87, 0)], mat, 56), 0, 0, 1.25, rx=TURN); [A(box('rib', (-.03, -.075, .36), (.03, -.04, .84), 'panel'), 0, 0, 1.25, ry=i * math.pi / 4, bevel=.006) for i in range(8)]
        A(lathe('wheel', [(.17, .1), (.19, .12), (.21, .1), (.19, .08), (.17, .1)], 'orange', 36), 0, 0, 1.25, rx=TURN); [rod((0, -.1, 1.25), (.19 * math.cos(a), -.1, 1.25 + .19 * math.sin(a)), .012, 'orange', n=8) for a in (.5, 2.6, 4.7)]; A(ball(.04, 'trim', 14), 0, -.1, 1.25)
        for i in range(16): A(lathe('bolt', [(0, .125), (.018, .125), (.022, .11), (.022, .09)], 'trim', 6), .98 * math.cos(i * math.pi / 8), 0, 1.25 + .98 * math.sin(i * math.pi / 8), rx=TURN)
        write(number, .2, 'ivory', (0, -.082, 1.68), 'perigee', depth=.006); B((1.12, -.06, 1.2), (1.24, 0, 1.45), 'dark', .01); unlit(A(ball(.016, lit, 12), 1.18, -.06, 1.38)); light((1.18, -.14, 1.38), .25, TINT[lit[4:]], .02)
    inner(at_, go)
FRAME = Matrix(); deck(); window(); above()
for a0, a1 in ((-END, -34.6), (-13.4, -10.6), (10.6, 13.4), (34.6, 35.2)): wall(a0, a1)
sweep([(INNER, 2.95), (INNER + .02, 2.97), (INNER + .02, 3.42)], -END, END, 'hull')
for a in (-END, END):                                                                   # the ends of this piece of the ring
    v = [P(INNER, a, 0), P(16.3, a, 0), P(16.3, a, .6), *(P(r, a, z) for r, z in GLASS), P(13.9, a, 3.5), P(INNER, a, 3.42)]; A(mesh('end', v, [tuple(range(len(v)))], 'hull')); inner(T(P(14.1, a)) @ RZ(math.pi / 2 - math.radians(a) if a < 0 else -math.pi / 2 - math.radians(a)), hatch, Matrix(), 'panel' if a < 0 else 'cargo', '1' if a < 0 else '9', 'led mint' if a < 0 else 'led amber')
inner(glass(-39.4, INNER) @ RZ(math.pi), hatch, Matrix.Scale(.86, 4), 'cargo dark', '3')
say('hull', len(scene.objects))

# ---------- outside ----------
FRAME = Matrix(); OUT_ = bpy.data.collections.new('outside'); scene.collection.children.link(OUT_)
def out(o): OUT_.objects.link(o); return o
def planet(at_, r, tilt):
    """a ball with bands, and its rings: a picture each, worked out here"""
    w, h = 2048, 1024; lat = np.sin(np.linspace(-math.pi / 2, math.pi / 2, h))[:, None]; e = noise(w, h, 10, 6); e = (e - e.min()) / (e.max() - e.min()); e2 = noise(w, h, 40, 5); e2 = (e2 - e2.min()) / (e2.max() - e2.min()); e = e[:h, :w]; e2 = e2[:h, :w]; lon = np.linspace(0, 2 * math.pi, w)[None]
    b_ = lat + (e - .5) * .05 + .010 * np.sin(lon * 6 + lat * 40); s1, s2 = .5 + .5 * np.sin(b_ * 36), .5 + .5 * np.sin(b_ * 97 + 1); mix_ = lambda a, b, t: a * (1 - t[..., None]) + b * t[..., None]; c = mix_(np.array([.86, .68, .46]), np.array([.50, .31, .18]), s1 * .85); c = mix_(c, np.array([.95, .86, .70]), s2 * .4); c *= (.82 + .3 * e2)[..., None]; c = mix_(c, np.array([.42, .50, .58]), np.clip((np.abs(lat) - .66) / .25, 0, 1) * np.ones_like(e))
    sx, sy = (lon - 1.9) * 5, (lat + .30) * 24; c = mix_(c, np.array([.93, .86, .74]), .75 * np.clip((1.1 - np.hypot(sx, sy + (e - .5))) / .5, 0, 1)); i = bpy.data.images.new('planet', w, h); px = np.ones((h, w, 4), np.float32); px[..., :3] = np.clip(c, 0, 1) ** (1 / 1.25); i.pixels.foreach_set(px.ravel()); i.pack(); N, L, b = nodes('planet', rough=1); b.inputs['Specular IOR Level'].default_value = 0; t, u = N.new('ShaderNodeTexImage'), N.new('ShaderNodeUVMap'); u.uv_map = 'pattern'; t.image = i; L.new(u.outputs[0], t.inputs[0]); L.new(t.outputs[0], b.inputs['Base Color'])
    k = T(at_) @ tilt; o = A(sheet('planet', lambda u, v: (r * math.sin(v * math.pi) * math.cos(u * 2 * math.pi), r * math.sin(v * math.pi) * math.sin(u * 2 * math.pi), -r * math.cos(v * math.pi)), 160, 80, 'planet')); o.matrix_world = k; out(o)
    q = np.linspace(1.2, 2.3, 2048); st = lambda a, b: np.clip((q - a) / (b - a), 0, 1); d = st(1.23, 1.27) * (1 - st(2.24, 2.28)); d = d * ((.2 + .68 * st(1.51, 1.55)) * (1 - st(1.93, 1.96)) + (.05 + .55 * st(2.02, 2.05)) * st(1.93, 1.96)); d *= (.78 + .22 * np.sin(q * 61 + 2) * np.sin(q * 23)) * (.74 + .26 * np.sin(q * 420) * np.sin(q * 133 + 1)); i = bpy.data.images.new('rings', 2048, 1); px = np.ones((1, 2048, 4), np.float32); px[0, :, 0] = np.clip(d, 0, 1); px[0, :, 1] = .5 + .5 * np.sin(q * 30); i.colorspace_settings.name = 'Non-Color'; i.pixels.foreach_set(px.ravel()); i.pack()
    N, L, b = nodes('rings', rgb('#f2dcb8'), 1); t, u, sp, tr, df, tl, a_, mx, oo = N.new('ShaderNodeTexImage'), N.new('ShaderNodeUVMap'), N.new('ShaderNodeSeparateColor'), N.new('ShaderNodeBsdfTransparent'), N.new('ShaderNodeBsdfDiffuse'), N.new('ShaderNodeBsdfTranslucent'), N.new('ShaderNodeAddShader'), N.new('ShaderNodeMixShader'), N['Material Output']; u.uv_map = 'pattern'; t.image = i; L.new(u.outputs[0], t.inputs[0]); L.new(t.outputs[0], sp.inputs[0]); df.inputs[0].default_value = tl.inputs[0].default_value = (.62, .47, .32, 1); L.new(df.outputs[0], a_.inputs[0]); L.new(tl.outputs[0], a_.inputs[1]); L.new(sp.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(a_.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], oo.inputs[0])
    o = A(sheet('rings', lambda u, v: (r * (1.2 + 1.1 * u) * math.cos(v * 2 * math.pi), r * (1.2 + 1.1 * u) * math.sin(v * 2 * math.pi), 0), 1, 256, 'rings')); o.matrix_world = k; out(o)
planet(P(620, 19, 20), 262, RZ(math.radians(-8)) @ RY(math.radians(19)) @ RX(math.radians(15)))
def sunlight(a, up, power, colour=(1, .93, .82)):
    d = bpy.data.lights.new('sun', 'SUN'); d.energy = power; d.color = colour; d.angle = .004; o = bpy.data.objects.new('sun', d); s = Vector((*P(1, a).xy, math.tan(math.radians(up)))).normalized(); o.matrix_world = s.to_track_quat('Z', 'Y').to_matrix().to_4x4(); scene.collection.objects.link(o); return o
sunlight(94, 20, 4.2).light_linking.receiver_collection = OUT_
o = sunlight(16, 9, .5, (1, .74, .5)); o.data.angle = .9          # what the planet itself throws in, from a third of the sky
def beam_in(to, a, up, wide=.95, tall=5, power=6.5):
    """the sun where it gets into the shop: one slit of it, between two solar wings that nobody sees"""
    s = Vector((*P(1, a).xy, math.tan(math.radians(up)))).normalized(); at_ = Vector(to) + s * 70; d = bpy.data.lights.new('beam', 'SPOT'); d.energy = power * 4 * math.pi * 70 ** 2; d.color = (1, .88, .7); d.spot_size = math.radians(6); d.spot_blend = .05; d.shadow_soft_size = .12; o = bpy.data.objects.new('beam', d); o.matrix_world = T(at_) @ s.to_track_quat('Z', 'Y').to_matrix().to_4x4(); scene.collection.objects.link(o)
    k = T(Vector(to) + s * 13) @ s.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    for q in (((-9, -9, 0), (-wide / 2, 9, .01)), ((wide / 2, -9, 0), (9, 9, .01)), ((-wide / 2, tall / 2, 0), (wide / 2, 9, .01)), ((-wide / 2, -9, 0), (wide / 2, -tall / 2, .01))): w = A(box('wing', *q, 'dark')); w.matrix_world = k; w.visible_camera = w.visible_glossy = w.visible_diffuse = w.visible_transmission = w.visible_volume_scatter = False
def truss(a, b, wide, n, mat='trim'):
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); s = d.cross(Vector((0, 0, 1))).normalized() * wide / 2; u = s.cross(d).normalized() * wide / 2; c = [s + u, -s + u, -s - u, s - u]; [out(rod(a + q, b + q, .035, mat, n=8)) for q in c]
    for i in range(n + 1):
        p, e = a.lerp(b, i / n), a.lerp(b, min(i + 1, n) / n)
        for j in range(4): out(rod(p + c[j], p + c[(j + 1) % 4], .018, mat, n=6)); i < n and out(rod(p + c[j], e + c[(j + 1) % 4], .014, mat, n=6))
def wing(at_, turn, n=4):
    for i in range(n): o = A(sheet('cells', lambda u, v: (.2 + i * 2.5 + 2.35 * u, 0, (v - .5) * 3.4), 1, 1, shown('cells', np.where((np.indices((34, 24)) % 4 == 0).any(0)[..., None], hexes('#8f8a78'), hexes('#141f4a')), .0))); o.matrix_world = T(at_) @ turn; out(o)
N, L, b = nodes('cells', rough=.25); t, u = N.new('ShaderNodeTexImage'), N.new('ShaderNodeUVMap'); u.uv_map = 'pattern'; L.new(u.outputs[0], t.inputs[0]); t.image = woven('cells', np.where((np.indices((34, 24)) % 4 == 0).any(0)[..., None], hexes('#a39c86'), hexes('#1a2a66')).astype(np.float32)); t.interpolation = 'Closest'; L.new(t.outputs[0], b.inputs['Base Color'])
PIVOTS = {}      # what moves on the page, and round what: 1 the mug on its string, 2 the one outside, 3 their arms (`hang` of a shape)
def worker(at_, turn, k=1):
    """somebody out there, mending something"""
    def go():
        global HANG
        arm = lambda o: o.__setitem__('hang', 3); HANG = 2; S = lambda *q, **w: out(A(*q, **w)); S(ball(.2, 'suit', 28, .98), 0, 0, 1.62); S(ball(.165, 'visor', 24, .8), 0, -.07, 1.62); out(puff(.52, .62, .3, .1, 'suit', .05, (0, -.15, .88))); out(puff(.46, .66, .24, .05, 'panel', .03, (0, .15, .92))); [arm(out(rod((s * .27, 0, 1.38), (s * .4, -.22, 1.14), .085, 'suit', .075, 14, .01))) for s in (-1, 1)]; [arm(out(rod((s * .4, -.22, 1.14), (s * .2, -.5, 1.2), .075, 'suit', .06, 14, .01))) for s in (-1, 1)]; [arm(S(ball(.075, 'panel', 14), s * .2, -.53, 1.21)) for s in (-1, 1)]
        [out(rod((s * .13, 0, .9), (s * .17, -.12, .48), .11, 'suit', .09, 14, .01)) for s in (-1, 1)]; [out(rod((s * .17, -.12, .48), (s * .16, .05, .08), .09, 'suit', .08, 14, .01)) for s in (-1, 1)]; [out(puff(.14, .1, .26, .04, 'panel', .02, (s * .16, -.1, -.02))) for s in (-1, 1)]; [S(ball(.028, 'warm lamp', 10), s * .17, -.1, 1.76) for s in (-1, 1)]; beam((0, -.2, 1.76), (0, -1.1, 1.0), 60, (1, .9, .75), 50); out(B((-.3, -.16, 1.2), (.3, -.155, 1.24), 'red ink', 0)); HANG = 0
    m_ = T(at_) @ turn @ Matrix.Scale(k, 4); PIVOTS.update({2: m_ @ Vector((0, 0, 0)), 3: m_ @ Vector((0, -.05, 1.36))}); inner(T(at_) @ turn @ Matrix.Scale(k, 4), go)
truss(P(17.2, -17, -.6), P(34, -25, 1.4), .9, 12); truss(P(34, -25, 1.4), P(46, -8, 6), .9, 10); wing(P(34.5, -26, 1.6), RZ(.9) @ RX(.5)); wing(P(34.5, -26, 1.6), RZ(.9 + math.pi) @ RX(-.5))
worker(P(22.6, -18.2, .1), RZ(.55) @ RY(.2), 1.15); out(A(line([P(22.9, -18.4, 1.3), P(21.9, -16.6, 1.9), P(20.4, -15.9, 1.1), P(18.6, -17.0, .1)], .014, 'orange', 6)))
light(P(21.6, -20.5, 1.6), 260, (1, .86, .66), .1)                                 # a work lamp on the truss
for p, c in ((P(34, -25, 2.1), 'led red'), (P(46, -8, 6.7), 'led white')): out(unlit(A(ball(.09, c, 12), *p)))
w_ = bpy.data.worlds.new('space'); scene.world = w_; w_.use_nodes = True; N, L = w_.node_tree.nodes, w_.node_tree.links; bg = N['Background']; co = N.new('ShaderNodeTexCoord'); tot = None
for scale_, size_, k_ in ((170, .065, 9), (60, .03, 30)):
    v_, c_, p_, ml = N.new('ShaderNodeTexVoronoi'), N.new('ShaderNodeMapRange'), N.new('ShaderNodeMath'), N.new('ShaderNodeMath'); v_.inputs['Scale'].default_value = scale_; L.new(co.outputs['Generated'], v_.inputs['Vector']); c_.inputs['From Min'].default_value = size_ * 1.8; c_.inputs['From Max'].default_value = size_; sp = N.new('ShaderNodeSeparateColor'); L.new(v_.outputs['Color'], sp.inputs[0]); p_.operation = 'POWER'; L.new(sp.outputs[0], p_.inputs[0]); p_.inputs[1].default_value = 13; L.new(v_.outputs['Distance'], c_.inputs['Value']); ml.operation = 'MULTIPLY_ADD'; L.new(c_.outputs[0], ml.inputs[0]); q_ = N.new('ShaderNodeMath'); q_.operation = 'MULTIPLY'; L.new(p_.outputs[0], q_.inputs[0]); q_.inputs[1].default_value = k_; L.new(q_.outputs[0], ml.inputs[1]); ml.inputs[2].default_value = .0012
    if tot: L.new(tot.outputs[0], ml.inputs[2])
    tot = ml
bg.inputs[0].default_value = (.85, .92, 1, 1); L.new(tot.outputs[0], bg.inputs[1]); w_.cycles_visibility.diffuse = w_.cycles_visibility.scatter = False
say('outside', len(scene.objects))
exec(compile((Path(__file__).parent / 'places.py').read_text(encoding='utf-8'), 'places.py', 'exec')); say('places', len(scene.objects))
FRAME = Matrix(); beam_in(PERIGEE @ Vector((1.5, 1.45, 1.3)), 25, 12)

for o in scene.objects:                                                                # a lamp is no ball in the glass; Vantis' broad ones are there to be mirrored
    if o.type == 'LIGHT' and o.data.type != 'AREA': o.visible_glossy = False

# ---------- the air: hardly any dust, enough to see the beam ----------
m = bpy.data.materials.new('air'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); v_, o_ = N.new('ShaderNodeVolumeScatter'), N.new('ShaderNodeOutputMaterial'); v_.inputs['Density'].default_value = .008; v_.inputs['Anisotropy'].default_value = .35; L.new(v_.outputs[0], o_.inputs['Volume']); M['air'] = m; put('market', box('air', (-13, 6.5, -.1), (13, 17, 4.6), 'air'))

if opt('page', ''): exec(compile((Path(__file__).parent / 'page.py').read_text(encoding='utf-8'), 'page.py', 'exec')); sys.exit(0)

# ---------- stills ----------
camera(1.5, 0, 24, 4, 8); cam = scene.camera; W, H = round(1920 * SCALE), round(1080 * SCALE); scene.render.resolution_x, scene.render.resolution_y = W, H; scene.render.film_transparent = False; scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Medium High Contrast'; scene.view_settings.exposure = float(opt('exposure', .5))
scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_mode = 'RGB'; scene.render.image_settings.color_depth = '8'; cy = scene.cycles; cy.samples = SAMPLES; cy.max_bounces = 8; cy.volume_bounces = 0; cy.transparent_max_bounces = 24; cy.sample_clamp_indirect = 3; cy.sample_clamp_direct = 20
for k, v in (('volume_step_rate', 4), ('volume_max_steps', 64), ('use_light_tree', True)):
    if hasattr(cy, k): setattr(cy, k, v)
def look(at, to, lens, stop=8): cam.location = at; cam.rotation_euler = (Vector(at) - Vector(to)).to_track_quat('Z', 'Y').to_euler(); cam.data.lens = lens; cam.data.dof.aperture_fstop = stop; cam.data.dof.focus_distance = (Vector(at) - Vector(to)).length; cam.data.clip_end = 3000
def before(m, x, y, z, tx, ty, tz, lens, stop=8): look(m @ Vector((x, y, z)), m @ Vector((tx, ty, tz)), lens, stop)
VIEWS = {'arrive': lambda: look(P(14.3, -41, 1.62), P(15.3, -14, 1.85), 17, 11), 'vantis': lambda: before(VANTIS, -.3, -2.6, 1.6, .05, 2, 1.45, 20, 9), 'perigee': lambda: before(PERIGEE, .3, -2.5, 1.6, -.05, 2, 1.4, 19, 9), 'institut': lambda: before(INSTITUT, -.3, -2.5, 1.6, .05, 2, 1.4, 19, 9),
         'out': lambda: before(VANTIS, .5, 2.3, 1.55, -.1, -4, 1.75, 18, 11), 'window': lambda: look(P(14.3, -14.5, 1.6), P(16.4, -19.3, 1.4), 22, 7), 'nook': lambda: look(P(14.7, 35, 1.6), P(12.0, 39.6, 1.3), 21, 6), 'back': lambda: look(P(14.6, 40, 1.65), P(14.2, 10, 1.7), 17, 11)}
for name in opt('only', ','.join(VIEWS)).split(','): VIEWS[name](); scene.render.filepath = str(OUT / f'orbit-{name}.png'); bpy.ops.render.render(write_still=True); say(name)
