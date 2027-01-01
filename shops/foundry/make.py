"""THE IRON CATHEDRAL in the FOUNDRY: the fifth shop one walks about in (docs/career.md). A hall built like a church, at night in a storm:
a great furnace at the far end, its metal running down the nave in a channel, makers in the side aisles, and above the furnace,
under the rose window, a gallery with a chapel. Orange from below, cold from above, hardly anything between.

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P shops\\foundry\\make.py -- [options]
      --page light     what the page needs: shapes and light (page.py). To try something out: --samples 8 --map 1024
      --samples 160    render quality      --scale 1    0.5 = a quick look      --only arrive,grundwerk,...    which stills (see the end)

Space: metres. One arrives at y = 0 and looks along +y; the nave is 2 * NAVE wide, its columns stand every 5 m from y = 2.5, the gallery
begins at y = LOFT, UP metres high. Each maker's place is built in a space of its own: x right as one stands before it, y away from
the nave, z up. Tools are the night market's and the back alley's.
"""
from pathlib import Path
exec(compile((Path(__file__).resolve().parents[1] / 'alley' / 'make.py').read_text(encoding='utf-8').split('for part_ in (')[0], 'alley/make.py', 'exec'))
NAVE, LOFT, UP, END, SPRING, APEX, AISLE = 3.6, 21.5, 3.4, 29.5, 8.6, 14.1, 4.3; COLUMNS = (2.5, 7.5, 12.5, 17.5, 22.5, 27.5)
GRUNDWERK, DEADSHIFT, ENTOTO, CHAPEL = T((-NAVE, 7.5, 0)) @ RZ(TURN), T((NAVE, 10, 0)) @ RZ(-TURN), T((NAVE, 5, 0)) @ RZ(-TURN), T((0, LOFT, UP)); WHO = 'hall'
LADLE = (-1.85, 15.4, 5.75); CRANE = 8.06; PIVOTS = {1: (LADLE[0], LADLE[1], CRANE - .1), 2: (-7.5 + .0, 3.6, AISLE)}      # what moves on the page (`hang` of a shape): 1 the ladle on its chain, 2 the chain in the forge, 3 the crane, which only travels

# ---------- materials ----------
def masonry(name, a, b_, mortar, w, h, joint, rough=.85, bump=.5):
    """courses of stone or brick, laid out in the world (so walls meet), with soot and rain running down"""
    N, L, b = nodes(name, rough=rough); g, sp, ad, cm, k, mx = (N.new('ShaderNode' + q) for q in ('NewGeometry', 'SeparateXYZ', 'Math', 'CombineXYZ', 'TexBrick', 'Mix')); L.new(g.outputs['Position'], sp.inputs[0]); L.new(sp.outputs[0], ad.inputs[0]); L.new(sp.outputs[1], ad.inputs[1]); L.new(ad.outputs[0], cm.inputs[0]); L.new(sp.outputs[2], cm.inputs[1]); L.new(cm.outputs[0], k.inputs['Vector'])
    for q, v in (('Scale', 1), ('Brick Width', w), ('Row Height', h), ('Mortar Size', joint), ('Mortar Smooth', .3), ('Bias', -.2)): k.inputs[q].default_value = v
    for q, v in (('Color1', a), ('Color2', b_), ('Mortar', mortar)): k.inputs[q].default_value = (*rgb(v), 1)
    n, rp = N.new('ShaderNodeTexNoise'), N.new('ShaderNodeValToRGB'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.3, 1.3, .35); L.new(g.outputs['Position'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs['Vector']); n.inputs['Scale'].default_value = 1.1; n.inputs['Detail'].default_value = 8; L.new(n.outputs[0], rp.inputs[0]); e = rp.color_ramp.elements; e[0].position, e[1].position = .36, .66; e[0].color = (.16, .15, .15, 1)
    mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; p, q = [t for t in mx.inputs if t.type == 'RGBA'][:2]; L.new(k.outputs['Color'], p); L.new(rp.outputs[0], q); L.new([t for t in mx.outputs if t.type == 'RGBA'][0], b.inputs['Base Color']); iv = N.new('ShaderNodeMath'); iv.operation = 'MULTIPLY_ADD'; iv.inputs[1].default_value = -1; L.new(k.outputs['Fac'], iv.inputs[0]); L.new(n.outputs[0], iv.inputs[2]); bumpy(N, L, b, iv.outputs[0], bump)
masonry('brick', '#5e3426', '#7c4a36', '#17110f', .25, .08, .006); masonry('ashlar', '#4b4a48', '#67625a', '#1a1a1b', .78, .36, .008); stained('soot', '#1b1a1a', '#2c2826', '#08080a', .9, .8, .5); stained('raw', '#6b6a66', '#85827a', '#33312e', .75, 1.0, .5)
tin('cast', '#2a2b2d', '#3c2e27', .42, .75); tin('rusty', '#4c2a1a', '#7a4426', .7, .5); tin('scorched', '#55585c', '#5a3a2a', .34, .85); material('sand', rgb('#3a3028'), .95, .4, 30, .8); material('grip', rgb('#a82a0c'), .4); material('number', rgb('#d9d5c8'), .6); material('yellow', rgb('#d8a41d'), .5, .2, 6)
material('void', rgb('#060608'), .5); material('edge', rgb('#b9b4c6'), .25, metal=.9); material('clay', rgb('#1d1614'), .35); material('china', rgb('#ece4d2'), .2); material('coffee', rgb('#1c0c05'), .05); material('burgundy', rgb('#6d2136'), .22); material('green', rgb('#2f8f63'), .35); cloth('velvet', '#5a1526', .1); cloth('basket', '#b98a4a', .45); cloth('moth', '#2b2a30', .1)
def wet(name, a, b_, metal=.3):
    """iron plates with water standing on them here and there"""
    N, L, b = nodes(name, rough=.5, metal=metal); c, h = cloudy(N, L, a, b_, (1, 1, 1), 1.2); w, _ = cloudy(N, L, '#101010', '#8f8f8f', (1, 1, 1), .55, .42, .6, .6); L.new(c, b.inputs['Base Color']); L.new(w, b.inputs['Roughness']); g, k = cloudy(N, L, '#000000', '#ffffff', (1, 1, 1), 16); bumpy(N, L, b, k, .12)
wet('plates', '#2a2a2d', '#3e3833'); wet('flags', '#55565a', '#77767a', 0)
def molten(name, hot, cold, strength, size=2.2, lo=.35, hi=.6):
    """metal that runs: a dark skin that keeps tearing open"""
    N, L, b = nodes(name, (.02, .01, .008), .5); c, h = cloudy(N, L, cold, hot, (1, .45, 1), size, lo, hi, 2.5); L.new(c, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = strength
molten('melt', '#ffb000', '#701600', 2.8, 3.2, .36, .72); molten('cooling', '#ff8a00', '#6a1400', 1.7, 7); molten('furnace', '#ffa400', '#641200', 2.4, 1.1, .34, .74); glow('coal', '#ff7c00', 1.1); glow('sodium', '#ffb060', 18); glow('cold tube', '#dfe9ff', 9); glow('warn', '#ff2a14', 14); glow('storm', '#9fb6d8', .55); glow('bulbs', '#ffc07a', 34)

# ---------- shapes of this hall ----------
def lancet(cx, z0, w, h, n=8):
    """a pointed window"""
    s = z0 + h - .866 * w; r = [(cx - w / 2 + w * math.cos(a), s + w * math.sin(a)) for a in np.linspace(0, math.pi / 3, n)]; return [(cx - w / 2, z0), (cx + w / 2, z0), *r, *[(2 * cx - x, z) for x, z in r[-2::-1]]]
def circle(cx, cz, r, n=48): return [(cx + r * math.cos(a), cz + r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)]
def pierce(outline, holes, depth, mat, x=0, y=0, turn=0): return A(flat([outline, *holes], depth, mat), x, y, 0, turn, TURN)          # a wall with openings, standing
def chain(a, b, size=.05, mat='cast'):
    a, b = Vector(a), Vector(b); d = b - a; n = max(1, round(d.length / (size * 1.5))); q = d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); oval = [(size * .5 * math.cos(t), 0, size * math.sin(t)) for t in np.linspace(0, 6.283, 13)]; me = line(oval, size * .14, mat, 6)
    for i in range(n): o = A(me); o.matrix_world = FRAME @ T(a + d * ((i + .5) / n)) @ q @ RZ(i % 2 * TURN)
def area(at, to, power, colour, w, h=None): d = bpy.data.lights.new('broad', 'AREA'); d.energy = power; d.color = colour; d.shape = 'RECTANGLE'; d.size, d.size_y = w, h or w; o = bpy.data.objects.new('broad', d); o.matrix_world = FRAME @ T(at) @ (Vector(at) - Vector(to)).to_track_quat('Z', 'Y').to_matrix().to_4x4(); o.visible_camera = o.visible_glossy = False; scene.collection.objects.link(o); return o
def girder(a, b, h=.34, w=.2, mat='cast'):
    """an I of cast iron, upright"""
    a, b = Vector(a), Vector(b); d = b - a; k = T(a) @ RZ(math.atan2(d.y, d.x)); l = d.xy.length
    def go(): B((0, -w / 2, h / 2 - .03), (l, w / 2, h / 2), mat); B((0, -w / 2, -h / 2), (l, w / 2, -h / 2 + .03), mat); B((0, -.02, -h / 2), (l, .02, h / 2), mat, 0)
    inner(k, go)
def trace(c, back, f, w=96, h=36):
    a = np.zeros((h, w, 3)) + hexes(back)[0]; a[::6] += .03; x = np.arange(w); y = h / 2 + h * .36 * np.sin(x / w * 6.283 * f) * np.sin(x / w * math.pi); [a.__setitem__((slice(int(min(y[i], y[i - 1])), int(max(y[i], y[i - 1])) + 1), i), hexes(c)[0]) for i in range(1, w)]; return np.clip(a, 0, 1)
OWN = {'entoto': ('#ffc46a', '#1a0a08'), 'deadshift': ('#ff6a3a', '#120604')}
def screen(i): c, b_ = OWN.get(WHO, ('#dfe6ff', '#050508')); return shown(f'{WHO}{i % 5}', trace(c, b_, (3, 7, 2, 11, 5)[i % 5]), 1.6)

# ---------- the nave ----------
def column(x, y, top=SPRING):
    A(lathe('column', [(0, 0), (.42, 0), (.42, .18), (.34, .26), (.3, .5), (.2, .62), (.17, .9), (.155, 3.4), (.16, top - 1.1), (.2, top - .9), (.17, top - .8), (.2, top - .6), (.36, top - .1), (.4, top)], 'cast', 20), x, y); [A(line([(x + r * math.cos(a), y + r * math.sin(a), z) for a in np.linspace(0, 6.283, 22)], .03, 'cast', 8)) for r, z in ((.19, 1.3), (.18, 4.0))]
def floor():
    q = np.random.default_rng(4); n = 1.02
    for i in range(7):
        for j in range(24):
            x, y = -3.6 + i * n + .005, -1 + j * n; 
            if abs(x + n / 2) < .6 and y > 7: continue                                    # the channel
            B((x, y, -.06), (x + n - .012, y + n - .012, q.uniform(-.004, .004)), 'plates', .006)
    for s in (-1, 1): B((min(s * .5, s * .27), 7.6, -.1), (max(s * .5, s * .27), LOFT, .07), 'brick', .015)
    B((-NAVE - 5, -2, -.14), (NAVE + 6, END, -.08), 'sand', 0)
    A(sheet('melt', lambda u, v: ((u - .5) * .56, 8.3 + (LOFT - 8.3) * v, -.01 + .006 * math.sin(v * 50)), 2, 60, 'melt')); q_ = [(-.0, 8.3), (-.35, 7.95), (-.9, 7.7), (-1.9, 7.55), (-3.4, 7.5)]          # and a bend into the forge
    def along(u, v): p = q_[min(int(v * 4), 3)], q_[min(int(v * 4), 3) + 1]; t = v * 4 - min(int(v * 4), 3); a, b = Vector(p[0]), Vector(p[1]); d = (b - a).normalized(); c = a.lerp(b, t) + Vector((d.y, -d.x)) * (u - .5) * .3; return (c.x, c.y, .012)
    A(sheet('melt', along, 2, 32, 'melt'))
    for s in (-1, 1): A(line([Vector((*(Vector(along(.5 + s * .68, v))[:2]), .03)) for v in np.linspace(.03, 1, 26)], .05, 'brick', 6))
    for y in (10.4, 15.3):                                                              # a grating to step across on
        [B((-.62, y + .07 * i, .075), (.62, y + .07 * i + .022, .11), 'cast', 0) for i in range(14)]; [B((s * .6 - .03, y - .02, .07), (s * .6 + .03, y + .95, .12), 'cast') for s in (-1, 1)]
    [B((-2.72 + .07 * i, 7.27, .075), (-2.698 + .07 * i, 7.79, .1), 'cast', 0) for i in range(11)]; [B((-2.74, y - .025, .05), (-1.98, y + .025, .105), 'cast') for y in (7.28, 7.78)]          # and one over what runs into the forge
def walls():
    for s in (-1, 1):
        holes = [lancet(y + d, 5.1, .95, 3.3) for y in (0, 5, 10, 15, 20, 25) for d in (-.95, .95) if 0 < y + d < END - .6]; pierce([(-.3, AISLE), (END, AISLE), (END, 9.4), (-.3, 9.4)], holes, .34, 'ashlar', s * (NAVE + .1), 0, TURN)
        for h in holes: cx = (h[0][0] + h[1][0]) / 2; rod((s * (NAVE + .1), cx, 5.1), (s * (NAVE + .1), cx, 8.3), .022, 'cast', n=6); [rod((s * (NAVE + .1), cx - .47, z), (s * (NAVE + .1), cx + .47, z), .014, 'cast', n=6) for z in (5.9, 6.7, 7.5)]
        B((min(s * NAVE - .12, s * NAVE + .12), -.3, AISLE - .1), (max(s * NAVE - .12, s * NAVE + .12), END, AISLE + .32), 'cast', .02); girder((s * (NAVE - .22), -.3, AISLE + .1), (s * (NAVE - .22), LOFT, AISLE + .1), .26, .3, 'rusty')
        for y in COLUMNS:
            if (s, y) != (-1, 7.5): column(s * NAVE, y)          # the forge is two bays wide: nothing stands in its middle
    c = (APEX - SPRING) ** 2 / (2 * NAVE) - NAVE / 2; r_ = NAVE + c; top = math.atan2(APEX - SPRING, c); arch = lambda s, t: (s * (r_ * math.cos(t * top) - c), SPRING + r_ * math.sin(t * top))
    for s in (-1, 1): A(sheet('vault', lambda u, v: (arch(s, v)[0] * 1.04, -.3 + (END + .3) * u, arch(s, v)[1] + .18), 1, 14, 'soot'))
    for y in COLUMNS:
        A(line([(*(lambda p: (p[0], y, p[1]))(arch(s, t)),) for s, ts in ((-1, np.linspace(0, 1, 14)), (1, np.linspace(1, 0, 14)[1:])) for t in ts], .15, 'cast', 6)); rod((-NAVE, y, SPRING), (NAVE, y, SPRING), .035, 'cast', n=8); rod((0, y, SPRING), (0, y, APEX), .025, 'cast', n=8); [A(line([(arch(s, t)[0] + s * .0 - s * .55 - .42 * math.cos(a) * 1, y, arch(s, t)[1] - .55 + .42 * math.sin(a)) for a in np.linspace(0, 6.283, 22)], .03, 'cast', 6)) for s in (-1, 1) for t in (.12, .3)]
    rod((0, -.3, APEX), (0, END, APEX), .09, 'cast')
    gable = [(-NAVE - .4, UP - .4), (NAVE + .4, UP - .4), (NAVE + .4, SPRING)] + [(x * 1.06, z + .2) for x, z in [arch(1, t) for t in np.linspace(0, 1, 12)] + [arch(-1, t) for t in np.linspace(1, 0, 12)[1:]]] + [(-NAVE - .4, SPRING)]; pierce(gable, [circle(0, ROSE, RR, 64)], .5, 'ashlar', 0, END)
    front = [(-NAVE - .4, 0), (-1.35, 0), *[(x, z) for x, z in lancet(0, 0, 2.7, 4.4)[:1:-1]], (1.35, 0), (NAVE + .4, 0), *gable[2:]]; pierce(front, [], .5, 'ashlar', 0, -.3)
    for s, a in ((-1, .0), (1, .5)):                                                    # the way in: two iron doors, one left open a little
        def door():
            pts = [(0, 0), (1.34, 0)] + [(1.34 - x * .992, z) for x, z in lancet(0, 0, 2.7, 4.4)[9:1:-1]]; A(flat([pts], .07, 'rusty'), 0, 0, 0, 0, TURN); [B((.05, -.06, z), (1.28, -.03, z + .09), 'cast') for z in (.3, 1.3, 2.2)]; [A(ball(.024, 'cast', 8), x, -.07, z + .045) for x in (.15, .45, .75, 1.05) for z in (.3, 1.3, 2.2)]
        inner(T((s * 1.35, -.3, 0)) @ RZ(a if s > 0 else 0) @ Matrix.Diagonal((-s, 1, 1, 1)), door)
ROSE, RR = 8.6, 2.75
def rose():
    """the great window: twelve lights round a thirteenth. One of them has gone out"""
    y = END - .02; ring = lambda cx, cz, r, t: A(line([(cx + r * math.cos(a), y, cz + r * math.sin(a)) for a in np.linspace(0, 6.2832, 60)], t, 'cast', 6)); [ring(0, ROSE, r, t) for r, t in ((RR, .1), (.62, .05), (.5, .025), (1.28, .045), (RR - .16, .03))]; out_ = 5
    for i in range(12):
        a = i * math.pi / 6 + math.pi / 12; ring(1.98 * math.cos(a), ROSE + 1.98 * math.sin(a), .5, .032); b = i * math.pi / 6; rod((.62 * math.cos(b), y, ROSE + .62 * math.sin(b)), (RR * math.cos(b), y, ROSE + RR * math.sin(b)), .03, 'cast', n=6)
        if i == out_: A(flat([circle(1.98 * math.cos(a), ROSE + 1.98 * math.sin(a), .5)], .02, 'void'), 0, y + .02, 0, 0, TURN)
FRAME = Matrix(); floor(); walls(); rose(); say('nave', len(scene.objects))
inner(T((-NAVE, 7.5, AISLE)), lambda: A(lathe('half', [(0, 0), (.36, 0), (.36, .12), (.2, .3), (.16, .6), (.16, 3.2), (.2, 3.4), (.36, 4.2), (.4, 4.3)], 'cast', 20)))

# ---------- the furnace, the gallery over it, two stairs ----------
def furnace():
    """the great mouth under the chapel: everything that runs here comes out of it"""
    mouth = lancet(0, .1, 2.3, 2.75, 12); pierce([(-NAVE - .3, 0), (NAVE + .3, 0), (NAVE + .3, UP - .2), (-NAVE - .3, UP - .2)], [mouth], .5, 'brick', 0, LOFT + .3)
    for k, t_ in ((1.05, .07), (1.17, .05)): A(line([(x * k, LOFT + .02, .1 + (z - .1) * (1 + (k - 1) * .85)) for x, z in mouth[1:] + mouth[:1]], t_, 'cast', 8))
    for s in (-1, 1): B((s * 1.95 - .16, LOFT - .12, 0), (s * 1.95 + .16, LOFT + .1, UP - .2), 'cast', .02); [A(ball(.035, 'cast', 10), s * 1.95, LOFT - .13, z) for z in np.arange(.3, 3.1, .35)]
    A(sheet('inside', lambda u, v: ((u - .5) * 2.5, LOFT + 1.5 - .5 * math.sin(u * math.pi), 3.2 * v), 8, 8, 'furnace')); A(sheet('melt', lambda u, v: ((u - .5) * (.56 + 1.9 * v), LOFT + 1.4 * v, .02), 4, 6, 'melt')); [B((s * 1.2 - .1, LOFT + .5, 0), (s * 1.2 + .1, LOFT + 1.5, 3), 'brick', 0) for s in (-1, 1)]
    for i in range(7): x = -.99 + .33 * i; rod((x, LOFT + .0, .95), (x, LOFT + .0, 2.0 + .7 * math.cos(x * 1.25)), .022, 'cast', n=8)          # a grille, half let down
    rod((-1.1, LOFT, .95), (1.1, LOFT, .95), .03, 'cast'); rod((-1.1, LOFT, 1.6), (1.1, LOFT, 1.6), .025, 'cast')
def rail(a, b, lean=0):
    """a parapet of small pointed arches"""
    a, b = Vector(a), Vector(b); n = max(1, round((b - a).length / .42)); up = Vector((0, 0, 1)); [rod(a.lerp(b, i / n), a.lerp(b, i / n) + up, .018, 'cast', n=8) for i in range(n + 1)]; [rod(a + up * z, b + up * z, t, 'cast', n=8) for z, t in ((1.0, .034), (.1, .016))]
    for i in range(n): p, q = a.lerp(b, i / n), a.lerp(b, (i + 1) / n); A(line([p + up * .62, p.lerp(q, .12) + up * .78, p.lerp(q, .5) + up * .95, p.lerp(q, .88) + up * .78, q + up * .62], .01, 'cast', 5))
def lantern(x, y, z):
    """a small iron lamp on a post"""
    A(lathe('lantern', [(0, 0), (.07, 0), (.07, .02), (.045, .03), (0, .03)], 'cast', 12), x, y, z); A(lathe('roof', [(.085, .2), (.02, .26), (0, .3)], 'cast', 12), x, y, z); [rod((x + .06 * math.cos(a), y + .06 * math.sin(a), z + .02), (x + .06 * math.cos(a), y + .06 * math.sin(a), z + .2), .005, 'cast', n=6) for a in np.arange(6) * 1.0472]; A(lathe('flame', [(0, 0), (.009, .014), (.011, .028), (.005, .06), (0, .08)], 'wick', 10), x, y, z + .05); light((x, y, z + .1), 7, (1, .56, .22), .02)
def loft():
    B((-NAVE - .3, LOFT - .1, UP - .28), (NAVE + .3, LOFT + .12, UP + .02), 'cast', .02); q = np.random.default_rng(9)
    for i in range(7):
        for j in range(8): B((-3.64 + i * 1.04, LOFT + .1 + j * 1.0, UP - .12), (-3.64 + i * 1.04 + 1.03, LOFT + .1 + j + .99, UP + q.uniform(-.002, .002)), 'flags', .006)
    rail((-2.3, LOFT, UP), (2.3, LOFT, UP))
    for s in (-1, 1):
        n = 17; y0, y1 = 14.6, LOFT; x0, x1 = s * 2.35, s * 3.35
        for i in range(n): y, z = y0 + (y1 - y0) * i / n, UP * (i + 1) / n; B((min(x0, x1), y, z - .035), (max(x0, x1), y + (y1 - y0) / n + .03, z), 'plates', .006); B((min(x0, x1), y + .36, z - .2), (max(x0, x1), y + .37, z), 'cast', 0)
        for x in (x0, x1): A(mesh('string', [(x + d, y, z) for d in (-.03, .03) for y, z in ((y0 - .05, 0), (y0 + .35, 0), (y1, UP - .3), (y1, UP + .02), (y0 - .05, .12))], [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)] + [(i, (i + 1) % 5, 5 + (i + 1) % 5, 5 + i) for i in range(5)], 'cast'))
        rail((x0, y0, .2), (x0, y1, UP)); A(lathe('newel', [(0, 0), (.1, 0), (.07, .1), (.05, 1.15), (.09, 1.2), (.07, 1.32), (0, 1.38)], 'cast', 16), x0, y0 - .08); lantern(x0, y0 - .08, 1.38)
furnace(); loft()
for s in (-1, 1): B((min(s * 3.42, s * 3.2), 12.47, 2.32), (max(s * 3.42, s * 3.2), 12.53, 2.36), 'cast', .004); lantern(s * 3.24, 12.5, 2.36)
def ladle(x, y, z, tilt, k=.5):
    global HANG
    HANG = 1
    def go():
        A(lathe('ladle', [(0, 0), (.8, 0), (1.25, .2), (1.55, .7), (1.7, 1.5), (1.76, 2.35), (1.98, 2.45), (2.0, 2.75), (1.6, 2.78), (1.55, 2.6), (1.5, 1.5), (1.2, .45), (0, .4)], 'rusty', 40), rx=0); A(lathe('full', [(0, 2.2), (1.54, 2.2)], 'melt', 40)); [A(line([(r * math.cos(a), r * math.sin(a), zz) for a in np.linspace(0, 6.283, 50)], .06, 'cast', 6)) for r, zz in ((1.68, 1.1), (1.77, 1.9))]; [A(ball(.07, 'cast', 8), 1.79 * math.cos(a), 1.79 * math.sin(a), 1.9) for a in np.linspace(0, 6.283, 20)]
        over = [(1.58, 2.8), (1.98, 2.79), (2.04, 2.72), (2.03, 2.45), (1.82, 2.34), (1.8, 2.0), (1.78, 1.6), (1.73, 1.2), (1.66, .9), (1.58, .68)]          # what ran over its edge
        for a, n in ((-2.25, 7), (-1.8, 5), (-1.5, 10), (-1.05, 6), (-.35, 8), (1.0, 9), (1.7, 6), (2.3, 8)): A(line([(r * math.cos(a + .012 * i), r * math.sin(a + .012 * i), zz) for i, (r, zz) in enumerate(over[:n])], lambda t: .07 - .03 * t, 'cooling', 8))
    inner(T((x, y, z)) @ RX(tilt) @ T((0, 0, -1.5 * k)) @ Matrix.Scale(k, 4), go); [rod((x + s * .98, y, z), (x + s * .98, y, z + 1.5), .05, 'rusty') for s in (-1, 1)]; B((x - 1.05, y - .09, z + 1.45), (x + 1.05, y + .09, z + 1.65), 'rusty', .01); chain((x, y, z + 1.65), (x, y, CRANE - .1), .09); HANG = 3
    for s in (-1, 1): girder((-3.3, y + s * .5, CRANE), (3.3, y + s * .5, CRANE), .3, .2, 'rusty'); B((min(s * 3.02, s * 3.3), y - .75, CRANE - .2), (max(s * 3.02, s * 3.3), y + .75, CRANE + .14), 'cast', .02)
    B((x - .45, y - .62, CRANE + .05), (x + .45, y + .62, CRANE + .5), 'cast', .03); HANG = 0
    for s in (-1, 1):                                                                   # what it runs on: under the ties of the roof
        girder((s * 3.16, .2, CRANE - .33), (s * 3.16, LOFT + .2, CRANE - .33), .24, .16, 'rusty'); [B((min(s * 3.1, s * NAVE), yy - .05, CRANE - .6), (max(s * 3.1, s * NAVE), yy + .05, CRANE - .45), 'cast', .01) for yy in COLUMNS[:-1]]
    for o in (light((x, y, z + 1.1), 130, (1, .42, .12), .35), beam((x, y + .3, z + .9), (x, y + 2, z + 8), 160, (1, .4, .1), 90, .4)): o['live'] = 1          # the page's own: they travel
ladle(*LADLE, -.16)
say('furnace and gallery', len(scene.objects))

# ---------- the aisles ----------
def shut(y, s, n, mat):
    """a bay with its iron doors shut: room for another maker"""
    def go():
        pierce([(-2.5, 0), (2.5, 0), (2.5, AISLE), (-2.5, AISLE)], [lancet(0, 0.01, 2.6, 3.4)], .3, 'brick', 0, .2); A(flat([lancet(0, 0, 2.6, 3.4)], .06, mat), 0, .28, 0, 0, TURN); rod((0, .22, 0), (0, .22, 3.3), .03, 'cast'); [B((-1.25, .2, z), (1.25, .24, z + .1), 'cast') for z in (.5, 1.5)]; [A(ball(.022, 'cast', 8), x, .19, z + .05) for x in np.linspace(-1.15, 1.15, 9) for z in (.5, 1.5)]; write(n, .34, 'number', (-.62, .235, 2.05), 'grundwerk', depth=.01); A(line([(-.14, .16, 1.15), (.14, .16, 1.15), (.14, .16, 1.0), (0, .13, .92), (-.14, .16, 1.0), (-.14, .16, 1.15)], .018, 'cast', 6))
    inner(T((s * NAVE, y, 0)) @ RZ(-s * TURN), go)
shut(15, -1, '3', 'rusty'); shut(15, 1, '4', 'cast')
for s in (-1, 1): B((min(s * NAVE, s * NAVE + s * .3), 17.5, 0), (max(s * NAVE, s * NAVE + s * .3), LOFT + 1, AISLE), 'brick', 0); B((min(s * NAVE, s * NAVE + s * .3), -.3, 0), (max(s * NAVE, s * NAVE + s * .3), 2.5, AISLE), 'brick', 0); B((min(s * NAVE, s * NAVE + s * .34), LOFT, UP), (max(s * NAVE, s * NAVE + s * .34), END, AISLE + .1), 'ashlar', 0)
exec(compile((Path(__file__).parent / 'places.py').read_text(encoding='utf-8'), 'places.py', 'exec')); say('places', len(scene.objects))

# ---------- the storm, and what light there is ----------
FRAME = Matrix(); w_ = bpy.data.worlds.new('storm'); scene.world = w_; w_.use_nodes = True; N, L = w_.node_tree.nodes, w_.node_tree.links; bg = N['Background']; co = N.new('ShaderNodeTexCoord'); ns = N.new('ShaderNodeTexNoise'); rp = N.new('ShaderNodeValToRGB'); ns.inputs['Scale'].default_value = 5; ns.inputs['Detail'].default_value = 7; ns.inputs['Distortion'].default_value = .7; L.new(co.outputs['Generated'], ns.inputs['Vector']); L.new(ns.outputs[0], rp.inputs[0]); e = rp.color_ramp.elements; e[0].position, e[1].position = .35, .68; e[0].color, e[1].color = (.02, .03, .05, 1), (.34, .46, .66, 1); L.new(rp.outputs[0], bg.inputs[0]); STORM = bg.inputs[1]; STORM.default_value = .55; w_.cycles_visibility.diffuse = w_.cycles_visibility.scatter = False
def far(to, a, up, power, colour, angle=.02):
    """the moon, or a flash: from `a` degrees (0 = behind the rose) and that high"""
    d = bpy.data.lights.new('moon', 'SUN'); d.energy = power; d.color = colour; d.angle = angle; o = bpy.data.objects.new('moon', d); a, up = math.radians(a), math.radians(up); o.matrix_world = Vector((math.sin(a) * math.cos(up), math.cos(a) * math.cos(up), math.sin(up))).to_track_quat('Z', 'Y').to_matrix().to_4x4(); scene.collection.objects.link(o); return o
MOON, SIDE, FLASH = far(0, 4, 33, 8, (.55, .72, 1)), far(0, 99, 54, 8.0, (.5, .68, 1)), far(0, 8, 24, 0, (.75, .85, 1), .004)
area((0, LOFT - .1, 1.3), (0, 10, 1.5), 230, (1, .38, .1), 1.9, 2.2)
for o in scene.objects:
    if o.type == 'LIGHT' and o.data.type != 'AREA': o.visible_glossy = False
if opt('page', ''): exec(compile((Path(__file__).parent / 'page.py').read_text(encoding='utf-8'), 'page.py', 'exec')); sys.exit(0)
m = bpy.data.materials.new('air'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); v_, o_ = N.new('ShaderNodeVolumeScatter'), N.new('ShaderNodeOutputMaterial'); v_.inputs['Density'].default_value = float(opt('air', .009)); v_.inputs['Anisotropy'].default_value = .45; L.new(v_.outputs[0], o_.inputs['Volume']); M['air'] = m; put('market', box('air', (-NAVE, -.2, .001), (NAVE, END - .3, 14), 'air'))

# ---------- stills ----------
camera(1.5, 0, 24, 4, 8); cam = scene.camera; W, H = round(1920 * SCALE), round(1080 * SCALE); scene.render.resolution_x, scene.render.resolution_y = W, H; scene.render.film_transparent = False; scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Medium High Contrast'; scene.view_settings.exposure = float(opt('exposure', .5))
scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_mode = 'RGB'; scene.render.image_settings.color_depth = '8'; cy = scene.cycles; cy.samples = SAMPLES; cy.max_bounces = 8; cy.volume_bounces = 0; cy.transparent_max_bounces = 24; cy.sample_clamp_indirect = 3; cy.sample_clamp_direct = 20
for k, v in (('volume_step_rate', 4), ('volume_max_steps', 64), ('use_light_tree', True)):
    if hasattr(cy, k): setattr(cy, k, v)
def look(at, to, lens, stop=8): cam.location = at; cam.rotation_euler = (Vector(at) - Vector(to)).to_track_quat('Z', 'Y').to_euler(); cam.data.lens = lens; cam.data.dof.aperture_fstop = stop; cam.data.dof.focus_distance = (Vector(at) - Vector(to)).length; cam.data.clip_end = 500
def before(m, x, y, z, tx, ty, tz, lens, stop=8): look(m @ Vector((x, y, z)), m @ Vector((tx, ty, tz)), lens, stop)
def flash(on): FLASH.data.energy = 17 if on else 0; STORM.default_value = 2.2 if on else .55
VIEWS = {'arrive': lambda: look((.95, .5, 1.62), (-.15, 21, 5.3), 16, 11), 'grundwerk': lambda: before(GRUNDWERK, .5, -1.75, 1.66, -.1, 2.6, 1.1, 18, 9), 'deadshift': lambda: before(DEADSHIFT, -.5, -2.3, 1.6, .05, 2.6, 1.35, 20, 9), 'entoto': lambda: before(ENTOTO, .5, -1.6, 1.6, -.1, 2.2, 1.15, 20, 8),
         'chapel': lambda: before(CHAPEL, .9, .25, 1.72, -.2, 7.0, 2.35, 16, 9), 'altar': lambda: before(CHAPEL, 1.35, 3.3, 1.45, -.75, 6.1, 1.12, 21, 6), 'back': lambda: look((-.5, LOFT + .16, UP + 1.72), (.25, 4, .9), 17, 11), 'channel': lambda: look((1.5, 8.6, 1.5), (-.3, 20, 2.7), 19, 9), 'flash': lambda: (look((-1.3, 5.2, 1.6), (.35, 22, 5.6), 16, 11), flash(True))}
for name in opt('only', ','.join(VIEWS)).split(','): flash(False); VIEWS[name](); scene.render.filepath = str(OUT / f'foundry-{name}.png'); bpy.ops.render.render(write_still=True); say(name)
