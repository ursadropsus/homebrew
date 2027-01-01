"""What the page needs of the trading post in ORBIT (run by make.py --page light, in its space). As in the back alley: light and colour together, worked out once. But the sun moves in here,
so it is left out, and everything's own colour goes along (`col0`, `col1`; `rough` at the corners of small things): the page lights that by the beam (shops/orbit.js).
map0 = Perigee and Institut K, map1 = all else. Left to the page: what shines (`neon`), the meters' needles (`dials`), planet, rings and stars. `prints` = cards and photos, a picture of their own.
Every corner has a `hang`: [what it swings with (PIVOTS), how it behaves, where in its turn, how much it gleams].
"""
HERE_ = Path(__file__).resolve().parent; import tempfile
import json
TMP = Path(tempfile.mkdtemp()); SIZE, LOUD = int(opt('map', 4096)), 2.0; MANY = int(opt('samples', 64)); bake.gpu(scene, MANY)
LINES = ('rod', 'line', 'flag', 'ball', 'wire', 'knob', 'blade', 'limb', 'board', 'fan'); METAL, GLASS = ('steel', 'brass', 'silver', 'gold', 'visor', 'trim'), ('glass', 'green glass', 'pane')
def glossy(m): b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None); r = b.inputs['Roughness'].default_value if b and not b.inputs['Roughness'].is_linked else .7; return max(0., min(1., 1 - r))
GLOSS = {m.name: glossy(m) for m in M.values()}
SHINE = {'hair': 170, 'hair soft': 62, 'foot': 70, 'lab tube': 235, 'warm lamp': 255, 'grow lamp': 130}
def kind_of(n): return 'neon' if n in SHINE or n.startswith(('neon ', 'led ')) else 'dials' if n == 'dial face' else 'prints' if n.startswith(('label', 'photo', 'patch')) else None
groups = {k: [] for k in ('map0', 'map1', 'small', 'metal', 'glass', 'neon', 'dials', 'prints')}
for o in layers['market']:
    me = o.data; n, kind = me.materials[0].name, me.name.split('.')[0].rstrip('0123456789'); big = max(o.dimensions)
    if kind in ('lit', 'wing') or n in ('air', 'planet', 'rings') or o.get('needle'): o.hide_render = True; continue
    k = kind_of(n) or ('metal' if n in METAL else 'glass' if n in GLASS else None)
    if not k: k = ('map0' if o.get('who') in ('perigee', 'institut') else 'map1') if not o.get('hang') and (n == 'vinyl grey' or (big > .65 and kind not in LINES) or (kind == 'board' and big > .65 and sorted(o.dimensions)[1] > .05)) else 'small'
    groups[k].append(o)
for o in scene.objects: o.hide_render |= o.type == 'LIGHT' and o.data.energy > 1e4          # the beam: it is the page's
for m in list(M.values()):
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if b: b.inputs['Metallic'].default_value = 0
    for n in [n for n in m.node_tree.nodes if n.type == 'TEX_COORD']:
        a = m.node_tree.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'own'
        for l in list(n.outputs['Object'].links): m.node_tree.links.new(a.outputs['Vector'], l.to_socket)
for *_, o in SPOTS: o.hide_render = True
bpy.context.view_layer.update(); TAGS = {}
get = lambda c, k, w, t=np.float32: (lambda a: (c.foreach_get(k, a), a.reshape(-1, w) if w > 1 else a)[1])(np.empty(len(c) * w, t))
TURNED = {}
def faced(o):
    """light is baked on the side a face looks to: what is closed looks outwards, an open sheet to whoever stands there. Several things may share one shape"""
    me = o.data
    if me.name not in TURNED:
        me.calc_loop_triangles(); t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', t); q = get(me.vertices, 'co', 3)[t].reshape(-1, 3, 3).astype(np.float64); n = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]) / 2; a = np.linalg.norm(n, axis=1).sum(); mid = q.mean(1); c = (mid * np.linalg.norm(n, axis=1)[:, None]).sum(0) / max(a, 1e-12); flat_ = n.sum(0) / max(a, 1e-12)
        if np.linalg.norm(flat_) > .5:                                                # whoever looks stands in the pocket, or on the deck right before it
            W_ = np.array(o.matrix_world); mw = mid @ W_[:3, :3].T + W_[:3, 3]; nw = n @ W_[:3, :3].T; who = {'perigee': PERIGEE, 'vantis': VANTIS, 'institut': INSTITUT}.get(o.get('who')); h = np.hypot(mw[:, 0], mw[:, 1])[:, None]
            to = np.array(who @ Vector((0, 1.2, 1.5)))[None] if who and me.name.split('.')[0] != 'flat' else np.concatenate([mw[:, :2] / h * 14.2, np.full((len(mw), 1), 1.7)], 1); wrong = ((to - mw) * nw).sum() < 0
        else: wrong = ((mid - c) * n).sum() < 0
        TURNED[me.name] = bool(wrong)
        if wrong: me.flip_normals()
def melt(objs, name):
    """all of them as one mesh in the alley's space. What has flat faces gets corners of its own for each, so light doesn't run round an edge"""
    co, own, tag, loops, starts, mats, smooth_, uvs, MATS, nv, nl = [], [], [], [], [], [], [], [], [], 0, 0
    for o in objs:
        faced(o); me = o.data; W_ = np.array(o.matrix_world); c = get(me.vertices, 'co', 3); vi = get(me.loops, 'vertex_index', 1, np.int32); s_ = np.empty(len(me.polygons), bool); me.polygons.foreach_get('use_smooth', s_)
        if np.linalg.det(W_[:3, :3]) < 0: say('turned inside out:', o.name)
        if name in ('small', 'metal') and not s_.any(): c = c[vi]; vi = np.arange(len(vi), dtype=np.int32)
        own.append(c); co.append(c @ W_[:3, :3].T + W_[:3, 3]); tag.append(np.tile([o.get('mode', 0), o.get('phase', len(tag) * .618 % 1) * 255, o.get('hang', 0), float(np.abs(c[:, :2]).max())], (len(c), 1))); loops.append(vi + nv); starts.append(get(me.polygons, 'loop_start', 1, np.int32) + nl); look_ = []
        for m in me.materials:
            if m not in MATS: MATS.append(m)
            look_.append(MATS.index(m))
        mats.append(np.array(look_)[np.minimum(get(me.polygons, 'material_index', 1, np.int32), len(look_) - 1)]); smooth_.append(s_); u = me.uv_layers.get('pattern'); uvs.append(get(u.data, 'uv', 2) if u else np.zeros((len(me.loops), 2), np.float32)); nv += len(c); nl += len(me.loops); o.hide_render = True
    me = bpy.data.meshes.new(name); me.vertices.add(nv); me.loops.add(nl); me.polygons.add(sum(map(len, starts))); me.vertices.foreach_set('co', np.concatenate(co).ravel().astype(np.float32)); me.loops.foreach_set('vertex_index', np.concatenate(loops)); me.polygons.foreach_set('loop_start', np.concatenate(starts))
    for m in MATS: me.materials.append(m)
    me.polygons.foreach_set('material_index', np.concatenate(mats).astype(np.int32)); me.polygons.foreach_set('use_smooth', np.concatenate(smooth_)); me.update(calc_edges=True)
    me.attributes.new('own', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.concatenate(own).ravel().astype(np.float32)); me.uv_layers.new(name='pattern').data.foreach_set('uv', np.concatenate(uvs).ravel().astype(np.float32)); TAGS[name] = np.concatenate(tag)
    o = bpy.data.objects.new(name, me); scene.collection.objects.link(o); return o
BIG = {k: melt(v, k) for k, v in groups.items()}; say('turned round', sum(TURNED.values()), 'of', len(TURNED)); say('melted', {k: len(o.data.polygons) for k, o in BIG.items()}); BIG['glass'].hide_render = True; BIG['neon'].visible_shadow = False
def only_this(o):
    for q in bpy.context.selected_objects: q.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
side = bpy.data.scenes.new('side'); pl = bpy.data.meshes.new('pl'); pl.from_pydata([(-.5, -.5, 0), (.5, -.5, 0), (.5, .5, 0), (-.5, .5, 0)], [], [(0, 1, 2, 3)]); uv_ = pl.uv_layers.new()
for l, c in zip(uv_.data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = c
side.collection.objects.link(bpy.data.objects.new('pl', pl)); c_ = bpy.data.objects.new('c', bpy.data.cameras.new('c')); c_.data.type = 'ORTHO'; c_.data.ortho_scale = 1; c_.location = (0, 0, 2); side.collection.objects.link(c_); side.camera = c_; bake.gpu(side, 1); side.cycles.use_denoising = True; side.cycles.filter_width = .01; side.view_settings.view_transform = 'Raw'
TOPS = {}; FILTER = {'DIRECT', 'INDIRECT', 'COLOR'}
def onto(o, size, name, what=FILTER):
    me = o.data; img = bpy.data.images.new(name, size, size, float_buffer=True, alpha=True); img.generated_color = (0, 0, 0, 0)
    for m in me.materials: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.nodes.active = t; t.select = True
    only_this(o); me.uv_layers['spot'].active = True; me.uv_layers['spot'].active_render = True; scene.cycles.samples = MANY if what == FILTER else 4; bpy.ops.object.bake(type='DIFFUSE', pass_filter=what, margin=8, use_clear=True); say('lit', name)
    for m in me.materials: m.node_tree.nodes.remove(m.node_tree.nodes.active)
    m = bpy.data.materials.new('map'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); t, e, out = N.new('ShaderNodeTexImage'), N.new('ShaderNodeEmission'), N.new('ShaderNodeOutputMaterial'); t.image = img; t.interpolation = 'Closest'; L.new(t.outputs[0], e.inputs[0]); L.new(e.outputs[0], out.inputs[0]); pl.materials.clear(); pl.materials.append(m); side.render.resolution_x = side.render.resolution_y = size
    with bpy.context.temp_override(scene=side, view_layer=side.view_layers[0]): a = np.nan_to_num(bake.shot(side, TMP / 'map.exr')[..., :3])
    top = TOPS[name] = min(float(np.percentile(a.max(-1)[a.max(-1) > 0], 99.7)), 1.2) if what == FILTER else 1; a *= np.minimum(1, top / np.maximum(a.max(-1, keepdims=True), 1e-9)); bake.picture(HERE_ / f'{name}.webp', bake.srgb(a / top), 92 if what == FILTER else 82); bpy.data.images.remove(img); say(name, 'up to', round(top, 3))
for k in ('map0', 'map1'): o = BIG[k]; only_this(o); o.data.uv_layers.new(name='spot'); o.data.uv_layers['spot'].active = True; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0004, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); say('laid out', k)
if opt('keep', ''): import gzip, struct; b = gzip.decompress((HERE_ / 'room.bin').read_bytes()); TOPS.update(json.loads(b[4:4 + struct.unpack('<I', b[:4])[0]])['tops'])
for k in ('map0', 'map1'):
    if k not in opt('keep', '').split(','): onto(BIG[k], SIZE, k); onto(BIG[k], SIZE // 2, k.replace('map', 'col'), {'COLOR'})
def by_corner(o, what=FILTER):
    me = o.data; n = 'lit' + str(len(me.color_attributes)); q = me.color_attributes.new(n, 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = q; only_this(o); scene.cycles.samples = MANY * 4 if 'DIRECT' in what else 4; bpy.ops.object.bake(type='DIFFUSE', pass_filter=what, target='VERTEX_COLORS'); return np.nan_to_num(get(me.color_attributes[n].data, 'color', 4))[:, :3]
byte = lambda v: np.round(np.clip(v, 0, 1) * 255).astype(np.uint8); four = lambda c, w=255: np.concatenate([c, np.broadcast_to(np.asarray(w, np.uint8).reshape(-1, 1), (len(c), 1))], 1); wide16 = lambda v: np.round(np.clip(v, 0, 1) * 65535).astype(np.uint16); parts = []
def tags(c, mode=None, bright=None, gloss=None, hang=None): n = len(c['at']); f = lambda v: np.zeros(n) if v is None else np.broadcast_to(v, (n,)); return np.stack([f(hang), f(mode), f(bright), f(gloss)], 1).round().clip(0, 255).astype(np.uint8)
only = lambda c, on: {k: v[on] for k, v in c.items()}; named = lambda o, c, f: np.array([f(m.name) for m in o.data.materials])[c['mat']]
for k in ('map0', 'map1'):
    c = bake.corners(BIG[k].data, bake.TURN, ('spot',)); gl = named(BIG[k], c, lambda n: GLOSS.get(n, .3) * 255); fl = np.repeat(((c['at'][:, 1] < .02) & (c['at'][:, 1] > -.01) & (c['n'][:, 1] > .9)).reshape(-1, 3).all(1), 3)
    for name, on_ in ((k, ~fl), ('floor' + k[3], fl)):
        if on_.any(): d = only(c, on_); parts.append(bake.part(name, d['at'], d['n'], spot=wide16(d['spot']), hang=tags(d, gloss=gl[on_])))
def own(m):
    """what a thing gives by itself (a paper head with a lamp in it): a bake only knows what falls on it"""
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None); i = b and b.inputs; return np.array(i['Emission Color'].default_value[:3]) * i['Emission Strength'].default_value if b and not i['Emission Color'].is_linked else np.zeros(3)
for k in ('small', 'metal'):
    v, w = by_corner(BIG[k]), by_corner(BIG[k], {'COLOR'}); c = bake.corners(BIG[k].data, bake.TURN); more = np.array([own(m) for m in BIG[k].data.materials])[c['mat']]; t = TAGS[k][c['vert']]
    parts.append(bake.part(k, c['at'], c['n'], ink=four(byte(bake.srgb((v[c['vert']] + more) / LOUD)), named(BIG[k], c, lambda n: 255 if n in ('brass', 'gold') else 128 if n == 'visor' else 0)), rough=four(byte(bake.srgb(w[c['vert']]))), hang=tags(c, gloss=named(BIG[k], c, lambda n: GLOSS.get(n, .3) * 255), hang=t[:, 2]))); say(k)
def shines(n): i = M[n].node_tree.nodes['Principled BSDF'].inputs; return [*i['Emission Color'].default_value[:3]]
c = bake.corners(BIG['neon'].data, bake.TURN); t = TAGS['neon'][c['vert']]; col = np.array([shines(m.name) for m in BIG['neon'].data.materials])[c['mat']]; parts.append(bake.part('neon', c['at'], c['n'], ink=four(byte(bake.srgb(col)), named(BIG['neon'], c, lambda n: SHINE.get(n, 255))), hang=tags(c, t[:, 0], t[:, 1], hang=t[:, 2])))
c = bake.corners(BIG['dials'].data, bake.TURN); t = TAGS['dials'][c['vert']]; at2 = get(BIG['dials'].data.attributes['own'].data, 'vector', 3)[c['vert'], :2] / t[:, 3:4]; parts.append(bake.part('dials', c['at'], c['n'], spot=wide16(at2 * .5 + .5), hang=tags(c, None, t[:, 1])))
# cards and photos: their pictures on one sheet, the light on them at their corners
v = by_corner(BIG['prints'], {'DIRECT', 'INDIRECT'}); c = bake.corners(BIG['prints'].data, bake.TURN, ('pattern',)); mats = BIG['prints'].data.materials; S = 512; sheet_ = np.zeros((S, S, 3), np.float32); x = y = row = 4; place_ = {}
for m in mats:
    im = next(n for n in m.node_tree.nodes if n.type == 'TEX_IMAGE').image; w, h = im.size; k = 4; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[..., :3].repeat(k, 0).repeat(k, 1); w, h = w * k, h * k
    if x + w + 4 > S: x, y, row = 4, y + row + 8, 0
    assert y + h < S, 'the sheet is full'; sheet_[y - 2:y + h + 2, x - 2:x + w + 2] = np.pad(a, ((2, 2), (2, 2), (0, 0)), 'edge'); place_[m.name] = (x / S, y / S, w / S, h / S); x += w + 8; row = max(row, h)
bake.picture(HERE_ / 'prints.webp', sheet_[::-1], 94); pos = np.array([place_[m.name] for m in mats])[c['mat']]; parts.append(bake.part('prints', c['at'], c['n'], spot=wide16(pos[:, :2] + np.clip(c['pattern'], .002, .998) * pos[:, 2:]), ink=four(byte(bake.srgb(v[c['vert']] / LOUD)))))
c = bake.corners(BIG['glass'].data, bake.TURN); parts.append(bake.part('glass', c['at'], c['n'], ink=four(np.zeros((len(c['at']), 3), np.uint8), named(BIG['glass'], c, lambda n: 255 if n == 'pane' else 0))))
# the modules, each with the lamp that is its own
spots = []; PANEL = lambda t: (lambda s: [s[k] for k in ('x', 'y', 'w', 'h')] if s else None)(json.loads((ROOT / 'devices/bodies' / t / 'layout.json').read_text(encoding='utf-8')).get('screen')); HUE = {'perigee': (1, .52, .16), 'vantis': (.34, .84, 1), 'institut': (.38, 1, .66)}
for o, a, lit, far, who in LAMPS: m = bake.TURN @ o.matrix_world; k = {'perigee': 3.0, 'vantis': 4.2, 'institut': 2.3}[who] * far * far; spots.append({'type': o.name.split('.')[0], 'm': [round(m[i][j], 5) for j in range(4) for i in range(4)], 'lamp': [round(a.x, 3), round(a.z, 3), round(-a.y, 3)], 'color': [round(v * k, 3) for v in lit], 'round': .8, 'hung': False, 'hover': who == 'vantis', 'hue': HUE[who], 'screen': PANEL(o.name.split('.')[0])})
# where one can walk: the deck (a piece of a ring), the pockets (they narrow), and what stands in the way, each in its own space
turned = []; rounds = []
def block(m, x, y, w, d, a=0): q = m @ T((x, y, 0)) @ RZ(a); turned.append([round(q.translation.x, 3), round(q.translation.y, 3), round(q.to_euler().z, 4), w, d])
def post(m, x, y, r): q = m @ Vector((x, y, 0)); rounds.append([round(q.x, 3), round(q.y, 3), r])
for b in ((-.1, 2.65, .65, .58), (-1.53, 1.28, .475, .31, .75), (-1.25, 2.8, .45, .55), (1.3, 2.9, .35, .35), (1.94, .43, .3, .3, -1.2), (-1.65, 2.0, .4, .35)): block(PERIGEE, *b)
post(PERIGEE, 1.66, 1.5, .28)
for x, y, r_ in ((0, 2.3, .38), (-1.02, 1.65, .28), (1.05, 1.65, .24), (-1.5, .6, .18), (1.5, .6, .18), (0, 1.0, .3)): post(VANTIS, x, y, r_)
block(INSTITUT, 0, 2.75, 1.5, .5); block(INSTITUT @ at_wall(1, 1.25), 0, -.33, .78, .33); block(INSTITUT @ at_wall(-1, 1.15), 0, -.33, .73, .31); post(INSTITUT, .75, 1.35, .17); post(glass(9, 15.35), 0, 0, .36); block(glass(25, 16.2), 0, -.28, 1.1, .25)
pc = lambda q: [round(q[0], 4), round(q[2], 4), round(-q[1], 4)]; sun_ = lambda a, up: pc(Vector((*P(1, a).xy, math.tan(math.radians(up)))).normalized()); glows = [[round(q.x, 2), round(q.z, 2), round(-q.y, 2), *[round(v * o.data.energy, 2) for v in o.data.color]] for o in scene.objects if o.type == 'LIGHT' and o.data.type == 'POINT' and o.data.energy >= 2.5 and not o.hide_render for q in [o.matrix_world.translation] if q.xy.length < 16.6]
start = P(14.2, -40.6); ways = [[round(v, 4) for v in (*m.translation.xy, m.to_euler().z)] for m in (PERIGEE, VANTIS, INSTITUT)]
bake.write(HERE_ / 'room.bin', parts, tops=TOPS, loud=LOUD, spots=spots, pivots=[pc(PIVOTS[i]) for i in (1, 2, 3)], glows=glows, pole=pc((RZ(math.radians(-8)) @ RY(math.radians(19)) @ RX(math.radians(15))) @ Vector((0, 0, 1))), sunout=sun_(94, 20), beam=[1.5, 1.45, 1.3, 49, 12], walk={'from': [round(start.x, 3), round(start.y, 3), -math.radians(57)], 'eyes': 1.6, 'ring': [INNER + .22, 15.74, 42.2], 'pockets': [[*w, FW - .3, BW - .26, -.4, DP - .28] for w in ways], 'rooms': [], 'boxes': [], 'turned': turned, 'round': rounds}); say('lights', len(glows))
# what shines back: on the deck, and in each pocket
p = bpy.data.objects.new('round', bpy.data.cameras.new('round')); scene.collection.objects.link(p); p.data.type = 'PANO'; p.data.panorama_type = 'EQUIRECTANGULAR'; p.rotation_euler = (math.pi / 2, 0, 0); p.data.clip_end = 3000; scene.camera = p; scene.cycles.samples = 48; scene.cycles.use_denoising = True; scene.render.film_transparent = False; scene.render.resolution_x, scene.render.resolution_y = 1024, 512; scene.view_settings.view_transform = 'Raw'
for o in layers['market']:
    if o.data.materials[0].name in ('planet', 'rings'): o.hide_render = False
for name, at in (('round', P(14.2, 0, 1.7)), ('round1', VANTIS @ Vector((0, .9, 1.6))), ('round2', PERIGEE @ Vector((0, .9, 1.6))), ('round3', INSTITUT @ Vector((0, .9, 1.6)))): p.location = at; bake.picture(HERE_ / f'{name}.webp', bake.srgb(bake.shot(scene, TMP / 'r.exr')[..., :3] / 4), 88)
say('done')
