"""Builds the pictures of the PINES scene in Blender: a clearing in deep snow at the blue hour, a cabin, a tree full of lights, three boxes under it.

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P scenes\\pines\\make.py -- [options]
      --samples 128    render quality      --scale 1    0.5 = a quick look      --only sky,far,trees,ground,near,boxes,close

The ground is rendered by the sky's light and twice more by the tree's lights (every second lamp each): look.js lets them take turns.
Each box is a cut-out of its own (wrapped and opened), so it can move: place.json says where they are. `close` = the same boxes from
near by for the page (instruments/studio/tree.js): the paper, the ribbon, the box without its lid, and the lid, all seen by the same camera.
"""
import sys
from pathlib import Path
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from blend import *

EVERY = 'sky,far,trees,ground,near,boxes'
CLOSE = 'close' in opt('only', '').split(',')
SECOND = opt('set', '1') == '2'                             # the second set of presents (d, e, f): goes with --only boxes or --only close, and leaves the first one's pictures alone
TREE = Vector((2.15, 7.0, 0)); UP = Vector((0, 0, 1))
V = lambda *a: Vector(a)

# ---------- painted: the last light, mountains ----------
def sky():
    w, h = W // 2, H // 2; y, x = np.mgrid[0:h, 0:w]; u, v = x / w, y / w
    k = smooth(.02, .33, v)[..., None]; c = np.array([.0045, .0085, .030]) * (1 - k) + np.array([.030, .050, .105]) * k
    glow = np.exp(-((v - .335) / .075) ** 2) * (.55 + .45 * np.exp(-((u - .36) / .30) ** 2)); c = c + np.array([.23, .105, .095]) * glow[..., None]
    veil = smooth(.50, .78, noise(w, h, 5, 6)) * smooth(.05, .30, v); c = c * (1 - .25 * veil[..., None]) + np.array([.075, .060, .085]) * (veil * .6)[..., None]
    save('sky', c)
def far():
    light, alpha = np.zeros((H, W, 3)), np.zeros((H, W)); y = np.arange(H)[:, None] / W; x = np.arange(W) / W
    for base, tall, cells, dark, bright in ((.315, .135, 3, (.030, .045, .090), (.130, .125, .190)), (.332, .070, 6, (.018, .030, .062), (.070, .080, .135))):
        n = noise(W, 4, cells, 8, .5)[0]; n = 1 - np.abs(n - .5) * 4.0; ridge = base - tall * np.clip(n, -.2, 1); a = np.clip((y - ridge) * W, 0, 1)
        slope = np.gradient(ridge) * W; rough = noise(W, H, 34, 5); face = smooth(-.25, .35, slope + (rough - .5) * 1.5)[..., :]; rock_ = smooth(.60, .68, noise(W, H, 60, 5)) * smooth(0, .05, y - ridge)
        c = np.array(dark) * (1 - face[..., None]) + np.array(bright) * face[..., None]; c = c * (1 - .55 * rock_[..., None]); haze = smooth(0, .12, y - ridge)[..., None]; c = c * (1 - .75 * haze) + np.array([.085, .080, .125]) * .75 * haze
        light = light * (1 - a[..., None]) + c * a[..., None]; alpha = alpha * (1 - a) + a
    save('far', light, alpha)
if not CLOSE:
    if only('sky', EVERY): sky()
    if only('far', EVERY): far()

# ---------- materials ----------
material('snow', (.80, .84, .92), .75, vary=.04, scale=2, bump=.10); material('powder', (.84, .88, .95), .8)
material('needles', (.035, .075, .045), vary=.4, scale=1.2); material('fir', (.045, .105, .05), .7, vary=.35, scale=3)
material('bark', (.10, .065, .045), vary=.5, scale=9, bump=.9); material('plank', (.22, .11, .055), .8, vary=.35, scale=6, bump=.5); material('cut', (.45, .30, .16), vary=.2, scale=20)
material('coal', (.02, .02, .022), .5); material('carrot', (.75, .25, .05), .6, vary=.15, scale=30); material('wool', (.55, .06, .07), .95, vary=.2, scale=60); material('cup', (.05, .05, .06), .35)
material('gold', (.95, .62, .22), .18, metal=1); material('red', (.62, .025, .03), .12); material('blue', (.05, .16, .42), .12); material('silver', (.85, .87, .9), .15, metal=1)
material('card', (.46, .31, .18), .85, vary=.10, scale=40, bump=.08); material('inside', (.30, .20, .115), .9); material('lampiron', (.03, .03, .035), .4)
shining('window', (1, .50, .15), 5.5, 'sky'); shining('flame', (1, .52, .16), 30, 'sky')
shining('bulb-a', (1, .52, .16), 30, 'a'); shining('bulb-b', (1, .30, .12), 26, 'b'); shining('star', (1, .60, .20), 2.6, 'a'); lit['b'].append((M['star'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], 2.6))
def paper(name, base, ink, kind, size):
    """wrapping paper: dots, stripes or little crosses, printed through the paper's own directions"""
    m = material(name, base, .38); t = m.node_tree; b = t.nodes['Principled BSDF']; N_ = t.nodes.new; at = N_('ShaderNodeTexCoord'); sep = N_('ShaderNodeSeparateXYZ'); geo = N_('ShaderNodeNewGeometry'); L_ = t.links.new
    def calc(op, a, b_=0.0, c=0.0):
        n = N_('ShaderNodeMath'); n.operation = op
        for i, v in enumerate((a, b_, c)):
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L_(v, n.inputs[i])
        return n.outputs[0]
    L_(at.outputs['Object'], sep.inputs[0]); x, y, z = sep.outputs; nrm = N_('ShaderNodeSeparateXYZ'); L_(at.outputs['Normal'], nrm.inputs[0]); side = calc('GREATER_THAN', calc('ABSOLUTE', nrm.outputs[0]), .7); top = calc('GREATER_THAN', calc('ABSOLUTE', nrm.outputs[2]), .7)
    mix = lambda k, p, q: calc('ADD', calc('MULTIPLY', p, calc('SUBTRACT', 1.0, k)), calc('MULTIPLY', q, k)); u = mix(side, x, y); v = mix(top, z, y)
    cell = lambda q, off=0.0: calc('SUBTRACT', calc('FRACT', calc('ADD', calc('DIVIDE', q, size), 100 + off)), .5)
    if kind == 'stripes': k = calc('GREATER_THAN', calc('ABSOLUTE', cell(calc('ADD', u, v))), .33); k = calc('MAXIMUM', k, calc('LESS_THAN', calc('ABSOLUTE', cell(calc('ADD', u, v))), .035))
    else:
        out = []
        for off in (0.0, .5):
            p, q = cell(u, off), cell(v, off)
            if kind == 'dots': out.append(calc('LESS_THAN', calc('SQRT', calc('ADD', calc('MULTIPLY', p, p), calc('MULTIPLY', q, q))), .17 if off else .09))
            else:                                      # a snowflake: three thin strokes
                r = calc('SQRT', calc('ADD', calc('MULTIPLY', p, p), calc('MULTIPLY', q, q))); a = calc('ARCTAN2', q, p); arm = calc('ABSOLUTE', calc('SINE', calc('MULTIPLY', a, 3.0))); wide = calc('MULTIPLY', arm, r)
                out.append(calc('MULTIPLY', calc('LESS_THAN', wide, .030), calc('LESS_THAN', r, .30 if off else .19)))
        k = calc('MAXIMUM', *out)
    ramp = N_('ShaderNodeMix'); ramp.data_type = 'RGBA'; ramp.inputs[6].default_value = (*base, 1); ramp.inputs[7].default_value = (*ink, 1); L_(k, ramp.inputs[0]); L_(ramp.outputs[2], b.inputs['Base Color']); return m
paper('paper-a', (.50, .022, .030), (.92, .80, .62), 'dots', .13); paper('paper-b', (.03, .19, .09), (.86, .84, .74), 'stripes', .16); paper('paper-c', (.030, .075, .23), (.75, .84, .98), 'flakes', .20)
material('ribbon-a', (.90, .55, .16), .25, metal=.6); material('ribbon-b', (.60, .02, .03), .3); material('ribbon-c', (.80, .83, .90), .22, metal=.7)

# ---------- the boxes ----------
if SECOND:
    paper('paper-d', (.74, .72, .67), (.50, .025, .035), 'flakes', .19); paper('paper-e', (.30, .165, .075) if CLOSE else (.62, .36, .17), (.80, .74, .62) if CLOSE else (.95, .90, .78), 'dots', .15); paper('paper-f', (.60, .33, .06) if CLOSE else (.95, .60, .13), (.36, .016, .024) if CLOSE else (.60, .02, .03), 'stripes', .085)      # in the snow they would look too dark
    material('ribbon-d', (.58, .02, .03), .3); material('ribbon-e', (.03, .24, .10), .3); material('ribbon-f', (.42, .016, .03), .3)
BOXES = {'d': (.70, .68, .74), 'e': (.96, .60, .50), 'f': (.36, .30, .20)} if SECOND else {'a': (.56, .54, .80), 'b': (.92, .66, .46), 'c': (.66, .62, .62)}
NEAR = {'f': 1.75}                                         # held close, the little one is closer still
def slab(name, w, d, z0, z1, mat, r=.012, x=0, y=0):       # a box with soft edges
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(q, 'co', V(q.co.x * w + x, q.co.y * d + y, (q.co.z + .5) * (z1 - z0) + z0)) for q in bm.verts]; bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, (z1 - z0) * .45), segments=3, affect='EDGES', profile=.6)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(M[mat]); me.shade_smooth()
    try: me.set_sharp_from_angle(angle=.6)
    except Exception: pass
    return me
def band(name, pts, wide, side, mat, thick=.004):          # a ribbon along points; side = the direction of its width at each point
    v, f = [], []; n = len(pts)
    for i, p in enumerate(pts):
        s = (side(i / (n - 1)) if callable(side) else side).normalized() * wide / 2; d = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized(); q = s.cross(d).normalized() * thick / 2; v += [p - s - q, p + s - q, p + s + q, p - s + q]
    for i in range(n - 1):
        for j in range(4): f.append((i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j))
    return mesh(name, v, f, mat, True)
def bow(k, h, size):
    mat = 'ribbon-' + k; out = []
    for turn, long, fat in ((.35, 1, 1), (math.pi + .35, 1, 1), (1.75, .72, .8), (math.pi + 1.75, .72, .8), (-.45, .55, .65), (math.pi - .45, .55, .65)):
        d = V(math.cos(turn), math.sin(turn), 0); pts = []
        for i in range(25): a = i / 24 * math.pi * 2; pts.append(V(0, 0, h + .012) + d * size * long * (.5 - .5 * math.cos(a)) + UP * size * .52 * fat * (math.sin(a) * .72 + (.5 - .5 * math.cos(a)) * .62))
        out.append(band('loop', pts, size * .34 * fat, d.cross(UP), mat, .003))
    out.append(lathe('knot', [(0, h + size * .34), (size * .12, h + size * .30), (size * .17, h + size * .17), (size * .12, h + .01)], mat, 20))
    for turn, long in ((-1.25, 1.35), (-1.9, 1.15)):
        d = V(math.cos(turn), math.sin(turn), 0); out.append(band('tail', [V(0, 0, h + .02) + d * size * long * i / 14 + UP * size * .16 * math.sin(i / 14 * math.pi * 2.2) * (1 - i / 20) for i in range(15)], size * .30, d.cross(UP), mat, .003))
    return out
def wrapped(k): return papered(k) + tied(k)
def papered(k):
    w, d, h = BOXES[k]; P = 'paper-' + k; g = .0035; out = [slab('wrap', w, d, 0, h, P, .010)]
    for s in (-1, 1):                                      # the folded ends: a big flap from below, two from the sides
        x = s * (w / 2 + g); out.append(mesh('fold', [(x, -d / 2 + .01, .01), (x, d / 2 - .01, .01), (x, d * .10, h * .60), (x, -d * .10, h * .60)], [(0, 1, 2, 3)], P))
    y = -d / 2 - g; out.append(mesh('seam', [(-w * .5 + .01, y, h * .02), (w * .5 - .01, y, h * .02), (w * .5 - .01, y - .001, h * .055), (-w * .5 + .01, y - .001, h * .055)], [(0, 1, 2, 3)], P)); return out
def tied(k):
    w, d, h = BOXES[k]; e = .006; rw = .042 if k == 'f' else .085; out = []
    out.append(band('r1', [V(0, -d / 2 - e, 0), V(0, -d / 2 - e, h * .5), V(0, -d / 2 - e, h - .004), V(0, -d / 2 + .006, h + e), V(0, 0, h + e), V(0, d / 2, h + e), V(0, d / 2 + e, h), V(0, d / 2 + e, 0)], rw, V(1, 0, 0), 'ribbon-' + k))
    out.append(band('r2', [V(-w / 2 - e, 0, 0), V(-w / 2 - e, 0, h * .5), V(-w / 2 - e, 0, h - .004), V(-w / 2 + .006, 0, h + e * 1.5), V(0, 0, h + e * 1.5), V(w / 2 - .006, 0, h + e * 1.5), V(w / 2 + e, 0, h - .004), V(w / 2 + e, 0, 0)], rw, V(0, 1, 0), 'ribbon-' + k))
    return out + bow(k, h, .15 if k == 'f' else .26)
def bare(k):
    w, d, h = BOXES[k]; w, d, h = w - .02, d - .02, h - .02; t = .016
    return [slab('b', w, d, 0, .02, 'inside', .004), slab('b', w, t, 0, h, 'card', .003, 0, -d / 2 + t / 2), slab('b', w, t, 0, h, 'card', .003, 0, d / 2 - t / 2), slab('b', t, d - .004, 0, h, 'card', .003, -w / 2 + t / 2), slab('b', t, d - .004, 0, h, 'card', .003, w / 2 - t / 2)]
def lid(k):
    w, d, h = BOXES[k]; t = .014; q = .06 if k == 'f' else .11
    return [slab('l', w, d, h - .016, h, 'card', .005), slab('l', w, t, h - q, h - .008, 'card', .003, 0, -d / 2 + t / 2), slab('l', w, t, h - q, h - .008, 'card', .003, 0, d / 2 - t / 2), slab('l', t, d - .004, h - q, h - .008, 'card', .003, -w / 2 + t / 2), slab('l', t, d - .004, h - q, h - .008, 'card', .003, w / 2 - t / 2)]
def scraps(k, n=9):                                        # torn paper lying about
    w, d, _ = BOXES[k]; out = []
    for i in range(n):
        a = R.uniform(-2.9, -.2); r = R.uniform(.62, 1.0); s = R.uniform(.07, .16); c = V(math.cos(a) * w * r, math.sin(a) * d * r, .012); m = 9; v = [c + UP * R.uniform(.02, .07)]
        for j in range(m): b = math.tau * j / m; v.append(c + V(math.cos(b), math.sin(b), 0) * s * R.uniform(.6, 1.2) + UP * R.uniform(-.006, .035))
        out.append(mesh('scrap', v, [(0, 1 + j, 1 + (j + 1) % m) for j in range(m)], 'paper-' + k))
    return out + [band('off', [V(-w * .6 + .05 * i, -d * .72 + .05 * math.sin(i * .9), .02 + .025 * abs(math.sin(i * .7))) for i in range(16)], .075, V(.2, 1, .2), 'ribbon-' + k)]

if CLOSE:                                                  # near by, one at a time: 1000 x 1000
    W = H = round(1000 * SCALE); import blend; blend.W = blend.H = W
    for k in BOXES:
        for name, parts in (('paper', papered(k)), ('ribbon', tied(k)), ('bare', bare(k)), ('lid', lid(k))):
            for me in parts: put(f'{name}-{k}', me, (0, 0, 0), (0, 0, .42), NEAR.get(k, 1))
    def area(group, at, power, color, size):
        d = bpy.data.lights.new('area', 'AREA'); d.energy = power; d.color = color; d.size = size; o = bpy.data.objects.new('area', d); o.location = at; o.rotation_euler = (V(0, 0, .35) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); scene.collection.objects.link(o); lit[group].append(o)
    area('near', (-1.6, -1.8, 2.2), 62, (1, .74, .48), .8); area('near', (2.2, -.6, 1.5), 26, (.55, .70, 1), 1.2); area('near', (.4, 2.2, 2.4), 34, (1, .70, .45), 1.0); air('near', (.5, .6, .9), .22)
    keep = dict(place); camera(1.0, 0, 74, 3, 32); cam = scene.camera; cam.data.dof.use_dof = False; cam.location = (0, -3.15, 1.72); cam.rotation_euler = (V(0, 0, .40) - cam.location).to_track_quat('-Z', 'Y').to_euler(); bpy.context.view_layer.update()
    place.clear(); place.update(keep); tops = dict(place.get('near', {}))
    for k, size in BOXES.items():
        w, d, h = (q * NEAR.get(k, 1) for q in size)
        for name in ('paper', 'ribbon', 'bare', 'lid'):
            for kk, group in layers.items():
                for o in group: o.is_holdout = name == 'ribbon' and kk == f'paper-{k}'; o.hide_render = kk != f'{name}-{k}' and not o.is_holdout
            for w_, st in lit['sky'] + lit['a'] + lit['b']: w_.default_value = 0
            f = TMP / 'c.png'; scene.render.film_transparent = True; scene.render.image_settings.file_format = 'WEBP'; scene.render.image_settings.quality = 88; scene.render.image_settings.color_mode = 'RGBA'; scene.view_settings.view_transform = 'Standard'; scene.view_settings.exposure = .1
            scene.render.filepath = str(HERE / f'{name}-{k}.webp'); bpy.ops.render.render(write_still=True); say(f'{name}-{k}')
        turn = lambda x, y, z: V(x * math.cos(.42) - y * math.sin(.42), x * math.sin(.42) + y * math.cos(.42), z); q = lambda *p: spot(turn(*p))
        tops[k] = {'top': q(0, 0, h), 'corners': [q(s * w / 2, t * d / 2, z) for z in (0, h) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]}
    place['near'] = tops; finish(); sys.exit()

# ---------- the clearing ----------
STEPS = []; p, a = V(.62, 15.2), -math.pi / 2 + .12        # somebody walked from the cabin to the tree and back
for i in range(26):
    goal = math.atan2(6.35 - p.y, 1.25 - p.x); a += (goal - a) * .25 + R.uniform(-.06, .06); d = V(math.cos(a), math.sin(a)); s = 1 if i % 2 else -1
    if p.y < 6.6: break
    STEPS.append((p + V(-d.y, d.x) * s * .13, d)); p = p + d * .40
def snow_z(x, y):
    z = .10 * math.sin(x * .55 + 1.2) * math.cos(y * .42) + .05 * math.sin(x * 1.3 + y * .9) + .018 * math.sin(x * 3.1 - y * 1.7 + math.sin(y)); z *= min(1, math.hypot(x - TREE.x, y - TREE.y) / 3)
    z += .16 * math.exp(-((x - TREE.x) ** 2 + (y - TREE.y) ** 2) / 1.7) + .025 * max(0, y - 11)
    for q, d in STEPS:
        dx, dy = x - q.x, y - q.y
        if abs(dx) < .35 and abs(dy) < .35:
            u, w = dx * d.x + dy * d.y, -dx * d.y + dy * d.x; r = (u / .17) ** 2 + (w / .085) ** 2; z += -.085 * math.exp(-r * r * 1.1) + .018 * math.exp(-(r - 1.9) ** 2 * 1.6)
    return z
def field(name, x0, x1, y0, y1, step):
    nx, ny = round((x1 - x0) / step), round((y1 - y0) / step)
    return mesh(name, [(x0 + i * step, y0 + j * step, snow_z(x0 + i * step, y0 + j * step)) for j in range(ny + 1) for i in range(nx + 1)], [(q, q + 1, q + nx + 2, q + nx + 1) for j in range(ny) for i in range(nx) for q in [j * (nx + 1) + i]], 'snow', True)
put('ground', field('snow', -7, 8.6, .8, 13, .045)); put('ground', field('snow side', -20, -6.96, .8, 13, .2)); put('ground', field('snow side', 8.56, 22, .8, 13, .2))
for o in layers['ground']: o.visible_shadow = o.visible_diffuse = False      # the far snow goes on under its edge, and mustn't lie in the dark there
far_ = field('snow far', -70, 70, 10.4, 80, .8); put('trees', far_, (0, 0, -.05))

def pine(name, needles, whorls, snowy, reach=.23, twigs=3, per=11, count=12):
    """a fir one unit tall, snow lying on its branches: two meshes"""
    v, f, sv, sf = [], [], [], []
    for j in range(whorls):
        t = j / whorls; z = .07 + .90 * t; far_ = reach * (1 - t) ** .85 + .012
        for k in range(per if t < .8 else 6):
            a = 2.399 * (j * 8 + k) + R.uniform(-.3, .3); L = far_ * R.uniform(.65, 1.15); out = V(math.cos(a), math.sin(a), 0); p = V(0, 0, z + R.uniform(-.012, .012)); side = V(-math.sin(a), math.cos(a), 0); droop = .06 - .62 * (1 - t); path = [p.copy()]
            for s in range(twigs):
                along = (out + UP * (droop + s * .28)).normalized(); n = L / twigs
                for i in range(count):
                    q = p + along * (n * 1.6 * (i + R.random()) / count)
                    for g in (-1, 1):
                        e = (along * .7 + side * g * R.uniform(.6, 1.1) + UP * R.uniform(-.35, .2)).normalized() * (n * .55 * R.uniform(.7, 1.2)); w = along * (n * .08); m = len(v); v += [q - w, q + w, q + e]; f.append((m, m + 1, m + 2))
                p = p + along * n; path.append(p.copy())
            if R.random() < snowy:                         # a soft roll of snow along the outer part
                rings = 6; m = len(sv); c0 = R.uniform(.25, .45)
                for i in range(rings + 1):
                    u = c0 + (1.04 - c0) * i / rings; q = path[min(twigs - 1, int(u * twigs))].lerp(path[min(twigs, int(u * twigs) + 1)], (u * twigs) % 1 if u < 1 else 1); fat = math.sin(math.pi * min(1, .06 + .90 * i / rings)) ** .6 * L * .26 * R.uniform(.8, 1.2)
                    for b in range(8): ang = math.tau * b / 8; sv.append(q + side * math.cos(ang) * fat + UP * (max(-.25, math.sin(ang)) * fat * .55 + fat * .22))
                for i in range(rings):
                    for b in range(8): sf.append((m + i * 8 + b, m + i * 8 + (b + 1) % 8, m + i * 8 + 8 + (b + 1) % 8, m + i * 8 + 8 + b))
                sf += [tuple(range(m, m + 8))[::-1], tuple(range(m + rings * 8, m + rings * 8 + 8))]
    return mesh(name, v, f, needles), mesh(name + ' snow', sv, sf, 'powder', True)
wood = [pine(f'pine{i}', 'needles', 30, .85, per=9, count=8) for i in range(4)]; trunk = tube('trunk', (0, 0, -.02), (0, 0, .97), .014, .002, 'bark', 8, .1)
def tree(layer, x, y, h):
    z = snow_z(x, y) - .05; turn = (R.uniform(-.02, .02), R.uniform(-.02, .02), R.uniform(0, 6.28)); fat = h * R.uniform(.85, 1.2)
    for me in R.choice(wood): put(layer, me, (x, y, z), turn, (fat, fat, h))
    put(layer, trunk, (x, y, z), turn, (h, h, h))
for x, y, h in ((-6.6, 10.4, 6.2), (-8.6, 11.8, 8.5), (-5.0, 12.4, 5.0), (7.0, 11.2, 6.8), (8.9, 11.8, 9), (5.4, 12.6, 5.2)): tree('ground', x, y, h)
for _ in range(170):
    y = 17 + 42 * R.random() ** 1.5; x = R.uniform(-1, 1) * (y * .95 + 3); u = x / y
    if -.12 < u < .22 and y < 26: continue
    tree('trees', x, y, R.uniform(2, 3.6) if abs(u - .02) < .16 else R.uniform(4.5, 8) + min(3, abs(x) * .16))

# the cabin: logs, a thick roof of snow, warm windows, a chimney
C = V(.75, 17.6, snow_z(.75, 17.6)); home = lambda me, *a: put('trees', me, C, (0, 0, -.16))
for i in range(9): z = .12 + i * .23; home(tube('log', (-2.3, 0, z), (2.3, 0, z), .125, .125, 'plank', 12, .03, 'cut')); [home(tube('log', (s * 2.1, -.2, z + .11), (s * 2.1, 3.6, z + .11), .125, .125, 'plank', 12, .03, 'cut')) for s in (-1, 1)]
home(mesh('gable', [(-2.2, .02, 2.1), (2.2, .02, 2.1), (0, .02, 3.6)], [(0, 1, 2)], 'plank'))
for s in (-1, 1):
    v = []; n = 14
    for i in range(n + 1):
        for j in range(9): t = i / n; y = -.65 + 4.7 * j / 8; x = s * 2.75 * t; z = 3.78 - 1.90 * t; v += [(x, y, z - .10), (x, y, z + .16 + .10 * math.sin(math.pi * min(1, t * .9 + .1)) + .03 * math.sin(j * 1.7 + i))]
    f = [(a, a + 2, a + 20, a + 18) for i in range(n) for j in range(8) for a in [(i * 9 + j) * 2 + 1]] + [(a, a + 18, a + 20, a + 2) for i in range(n) for j in range(8) for a in [(i * 9 + j) * 2]] + [(i * 18, i * 18 + 1, i * 18 + 19, i * 18 + 18) for i in range(n)] + [(n * 18 + j * 2, n * 18 + j * 2 + 1, n * 18 + j * 2 + 3, n * 18 + j * 2 + 2) for j in range(8)]
    home(mesh('roof', v, f, 'powder', True)); home(tube('eave', (0, -.62, 3.66), (s * 2.75, -.62, 1.80), .07, .07, 'plank', 8))
for x, w, z0, z1 in ((-1.35, .42, .85, 1.62), (1.35, .42, .85, 1.62), (0, .26, 2.55, 3.0)):
    home(box('pane', (x - w, -.15, z0), (x + w, -.13, z1), 'window')); home(box('bar', (x - .025, -.18, z0), (x + .025, -.14, z1), 'plank')); home(box('bar', (x - w, -.18, (z0 + z1) / 2 - .025), (x + w, -.14, (z0 + z1) / 2 + .025), 'plank')); home(box('sill', (x - w - .1, -.26, z0 - .09), (x + w + .1, -.1, z0 - .01), 'powder'))
home(box('door', (-.42, -.16, .05), (.42, -.12, 1.75), 'bark')); home(box('chimney', (1.0, 1.6, 2.6), (1.6, 2.2, 4.4), 'bark')); home(box('cap', (.94, 1.54, 4.4), (1.66, 2.26, 4.56), 'powder'))
for x in (-1.35, 1.35): lamp('sky', C + V(x, -.75, 1.2), 46, (1, .48, .15), .2)
place['chimney'] = spot  # filled in once there is a camera
# a post with a lantern by the path
post = V(-1.75, 10.2, snow_z(-1.75, 10.2)); put('ground', tube('post', (0, 0, -.2), (0, 0, 1.75), .045, .04, 'plank', 10, .05), post); put('ground', tube('arm', (0, 0, 1.62), (.34, 0, 1.70), .022, .02, 'plank', 8), post); put('ground', lathe('post snow', [(0, 1.87), (.06, 1.84), (.08, 1.77), (.05, 1.74)], 'powder', 16), post)
for r0, z0 in ((.075, 1.30), (.075, 1.53)): put('ground', lathe('ring', [(0, z0 + .02), (r0, z0 + .02), (r0, z0), (0, z0)], 'lampiron', 16), post + V(.33, 0, 0))
put('ground', lathe('light', [(0, 1.32), (.035, 1.34), (.04, 1.42), (0, 1.50)], 'flame', 12), post + V(.33, 0, 0)); put('ground', tube('hook', (.33, 0, 1.54), (.33, 0, 1.69), .006, .006, 'lampiron', 6), post); lamp('sky', post + V(.33, -.05, 1.42), 34, (1, .5, .16), .05)
# somebody made of snow, listening to something
S = V(5.05, 9.1, snow_z(5.05, 9.1)); snowy = lambda me, at=(0, 0, 0), turn=(0, 0, 0): put('ground', me, S + V(*at), turn)
def ball(r, mat='powder', n=28, lump=.03):
    v = []; m = n // 2
    for j in range(m + 1):
        for i in range(n): a, b = math.tau * i / n, math.pi * j / m; q = r * (1 + lump * math.sin(a * 3 + b * 4) * math.sin(b)); v.append((q * math.sin(b) * math.cos(a), q * math.sin(b) * math.sin(a), q * math.cos(b)))
    return mesh('ball', v, [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(m) for i in range(n)], mat, True)
snowy(ball(.46), (0, 0, .36)); snowy(ball(.33), (0, 0, .98)); snowy(ball(.235), (0, -.02, 1.44)); snowy(tube('nose', (-.05, -.22, 1.43), (-.17, -.48, 1.40), .030, .004, 'carrot', 10))
for x, z in ((-.115, 1.50), (.045, 1.51)): snowy(ball(.022, 'coal', 10, 0), (x, -.232, z))
for i in range(5): snowy(ball(.013, 'coal', 8, 0), (-.105 + .036 * i, -.232, 1.355 - .018 * math.sin(i / 4 * math.pi)))
for z in (.90, 1.04): snowy(ball(.024, 'coal', 10, 0), (-.06, -.33, z))
snowy(lathe('scarf', [(.20, 1.20), (.245, 1.22), (.245, 1.27), (.20, 1.29)], 'wool', 28)); snowy(band('scarf end', [V(.10, -.24, 1.24), V(.13, -.34, 1.12), V(.15, -.36, .98), V(.17, -.36, .84)], .10, V(1, .2, 0), 'wool', .02))
snowy(band('headband', [V(-.255 * math.cos(b), -.02, 1.45 + .262 * math.sin(b)) for b in [math.pi * i / 18 for i in range(19)]], .035, V(0, 1, 0), 'cup', .014))
for s in (-1, 1): snowy(tube('ear', (s * .215, -.02, 1.45), (s * .285, -.02, 1.45), .078, .070, 'cup', 24)); snowy(tube('ear', (s * .285, -.02, 1.45), (s * .292, -.02, 1.45), .045, .045, 'red', 20))
for s, z in ((-1, 1.36), (1, 1.52)): snowy(tube('arm', (s * .28, -.02, 1.02), (s * .72, -.08, z), .016, .009, 'bark', 7, .1)); snowy(tube('finger', (s * .62, -.07, z - .05), (s * .72, -.12, z + .13), .008, .005, 'bark', 5, .1))
# a sledge leaning at the big trees
SL = V(-3.4, 8.3, snow_z(-3.4, 8.3)); sl = lambda me: put('ground', me, SL, (math.radians(-6), 0, .5))
for s in (-.24, .24): sl(tube('runner', (s, -.65, .03), (s, .55, .03), .022, .022, 'cut', 8)); sl(band('curl', [V(s, .55 + .22 * math.sin(b), .25 - .22 * math.cos(b)) for b in [math.pi * i / 12 for i in range(11)]], .035, V(1, 0, 0), 'cut', .02)); [sl(tube('strut', (s, y, .03), (s, y, .24), .018, .018, 'cut', 6)) for y in (-.5, 0, .45)]
for i in range(5): sl(box('slat', (-.28 + i * .115, -.66, .24), (-.19 + i * .115, .60, .265), 'plank'))

# ---------- the tree ----------
T_ = 3.35; tz = snow_z(TREE.x, TREE.y) - .06; TB = V(TREE.x, TREE.y, tz)
fir = pine('christmas tree', 'fir', 40, .20, reach=.30, per=13, count=16)
for me in fir: put('ground', me, TB, (0, 0, .7), (T_, T_, T_))
put('ground', trunk, TB, (0, 0, 0), (T_ * 1.3, T_ * 1.3, T_ * .98))
def on_tree(t, a, out=1.0): r = (.30 * (1 - t) ** .85 + .012) * T_ * .86 * out; return TB + V(math.cos(a) * r, math.sin(a) * r, (.07 + .90 * t) * T_ - r * .42)
bulb = ball(.026, 'bulb-a', 10, 0); bulb_b = ball(.026, 'bulb-b', 10, 0); n = 230
for i in range(n):
    t = (i / n) ** 1.0 * .95; a = i * .335 - t * 2; put('ground', bulb if i % 2 else bulb_b, on_tree(1 - (1 - t) ** .72 if t < 1 else t, a, R.uniform(.92, 1.06)))
for i in range(64):
    t = R.random() ** 1.3 * .86; a = R.uniform(0, math.tau); mat = R.choice(['red', 'red', 'gold', 'gold', 'blue', 'silver']); r = R.uniform(.040, .062); at = on_tree(t, a, .98); put('ground', ball(r, mat, 24, 0), at - UP * r); put('ground', lathe('cap', [(0, .018), (.012, .016), (.014, 0)], 'gold', 10), at - UP * .004)
star = []; 
for i in range(10): r = .19 if i % 2 == 0 else .078; b = math.pi / 2 + math.tau * i / 10; star.append((math.cos(b) * r, 0, math.sin(b) * r))
put('ground', mesh('star', [(0, -.05, 0), (0, .05, 0)] + star, [(0, 2 + i, 2 + (i + 1) % 10) for i in range(10)] + [(1, 2 + (i + 1) % 10, 2 + i) for i in range(10)], 'star'), TB + V(0, 0, T_ * .985 + .12))
for i in range(12):                                        # what the little lamps throw on the snow
    t = (i + .5) / 12 * .8; a = i * 2.4; lamp('ab'[i % 2], on_tree(t, a, 1.12), 15 * (1 - t * .6), (1, .55, .20), .12)
lamp('a', TB + V(-.5, -1.5, .7), 16, (1, .55, .2), .3); lamp('b', TB + V(.6, -1.5, .7), 16, (1, .5, .17), .3)

# ---------- the boxes under it ----------
AT = {'d': (1.02, 5.75, .24), 'e': (2.22, 5.45, -.16), 'f': (3.10, 5.25, -.50)} if SECOND else {'a': (1.00, 5.75, .30), 'b': (2.12, 5.35, -.12), 'c': (3.22, 5.85, -.42)}
for k, (x, y, turn) in AT.items():
    at = (x, y, snow_z(x, y) - .02)
    for me in wrapped(k): put('full-' + k, me, at, (0, 0, turn))
    for me in bare(k) + scraps(k): put('open-' + k, me, at, (0, 0, turn))
    w, d, h = BOXES[k]
    for me in lid(k):                                      # the lid leans against its side
        o = put('open-' + k, me, at, (0, 0, 0)); o.matrix_world = __import__('mathutils').Matrix.Translation(Vector(at)) @ __import__('mathutils').Matrix.Rotation(turn, 4, 'Z') @ __import__('mathutils').Matrix.Translation(V(w / 2 + .20, -.05, h * .02)) @ __import__('mathutils').Matrix.Rotation(math.radians(-72), 4, 'Y') @ __import__('mathutils').Matrix.Translation(V(w / 2, 0, -h))
        if k == 'e': MX = __import__('mathutils').Matrix; o.matrix_world = MX.Translation(Vector(at)) @ MX.Rotation(turn, 4, 'Z') @ MX.Translation(V(.10, d / 2 + .20, .02)) @ MX.Rotation(math.radians(108), 4, 'X') @ MX.Translation(V(0, d / 2, -h))      # behind it: at its side it would hide the little one
def show(*what):
    for k in AT:
        for s in ('full', 'open'):
            for o in layers[f'{s}-{k}']: o.hide_render = f'{s}-{k}' not in what
ALL = [f'full-{k}' for k in AT]; show(*ALL)

# close by and out of focus: boughs with snow reaching in from above
def bough(at, aim, length):
    v, f, sv, sf = [], [], [], []; p = Vector(at); d = Vector(aim).normalized(); side = d.cross(V(0, 1, 0)).normalized(); n = 9
    for i in range(n):
        d = (d + UP * -.06).normalized(); step = length / n
        for s in (-1, 0, 1):
            a = (d * .8 + side * s * .8 + V(0, R.uniform(-.3, .3), 0)).normalized(); L = length * .34 * (1 - i / n * .7) if s else step * 1.3; b = a.cross(V(0, 1, 0)).normalized()
            for j in range(20):
                q = p + a * L * (j + R.random()) / 20
                for g in (-1, 1): e = (a * .7 + b * g * R.uniform(.6, 1.1)).normalized() * L * .30; w = a * L * .03; m = len(v); v += [q - w, q + w, q + e]; f.append((m, m + 1, m + 2))
            if s and R.random() < .9: put('near', ball(1, 'powder', 14, .1), p + a * L * .5 + UP * .012, (0, R.uniform(-.3, .3), math.atan2(a.y, a.x)), (L * .42, .03, .022))
        p = p + d * step
    put('near', mesh('bough', v, f, 'needles'))
for at, aim, n in (((-1.40, 1.5, 2.20), (1, 0, -.20), .80), ((-1.45, 1.7, 2.02), (1, .1, -.42), .55), ((1.50, 1.6, 2.30), (-1, 0, -.26), .66)): bough(at, aim, n)

# ---------- light and pictures ----------
sun('sky', 1.0, (.52, .68, 1), (-5, 1.2, 3.6), .06); sun('sky', .42, (1, .52, .42), (-3, 9, 1.6), .3); air('sky', (.30, .45, 1), .085)
camera(1.5, 1.0, 26, 6.6, .9)
place['chimney'] = spot(C + V(1.05, 2.1, 4.6)); place['tree'] = {'at': spot(TB + V(0, 0, .3)), 'top': spot(TB + V(0, 0, T_ + .13)), 'mid': spot(TB + V(0, -.3, T_ * .40))}; place['lantern'] = spot(post + V(.33, 0, 1.42)); place['windows'] = [spot(C + V(x, -.15, 1.25)) for x in (-1.35, 1.35)]
place['branches'] = [spot(on_tree(t, -math.pi / 2 + s * 1.2, 1)) for t, s in ((.1, -1), (.15, 1), (.35, -.8), (.4, .9), (.6, -.7), (.7, .6))]
for layer, shots in (('trees', {'': ['sky']}), ('ground', {'': ['sky'], 'a': ['a'], 'b': ['b']}), ('near', {'': ['sky', 'a', 'b']})):
    if only(layer, EVERY): render(layer, shots, 98.2 if layer == 'ground' else 99.6)
if only('boxes', EVERY):
    place['boxes'] = {**place.get('boxes', {})}
    for k in AT:
        for s in ('full', 'open'):
            show(f'{s}-{k}', *[q for q in ALL if q[-1] != k])
            for kk, group in layers.items():
                for o in group: o.visible_camera = kk == f'{s}-{k}'
            for group, what in lit.items():
                for w in what:
                    if isinstance(w, tuple): w[0].default_value = w[1]
                    else: w.hide_render = False
            a = shoot(); ys, xs = np.where(a[..., 3] > .02); x0, x1, y0, y1 = max(0, xs.min() - 8), min(W, xs.max() + 9), max(0, ys.min() - 8), min(H, ys.max() + 9)
            save(f'{s}-{k}', a[y0:y1, x0:x1, :3], a[y0:y1, x0:x1, 3]); place['boxes'][f'{s}-{k}'] = [round(float(q), 5) for q in (x0 / W, y0 / H, x1 / W, y1 / H)]
finish()
