"""What the page needs of the back alley (run by make.py --page light, in its space). As at the night market: light and colour together, worked out once.
map0 = Pokko's large things, map1 = all the others', street = the asphalt; small things carry their light at their corners.
What shines is left dark here and lives on the page (shops/alley.js): tubes and lamps (`neon`), sets (`screens`: which programme, or which piece of the large face), lit signs and towers (`signs`, pictures in signs.webp).
Every corner has a `hang`: [0, how it behaves, where in its turn or how bright, how much it gleams].
"""
HERE_ = Path(__file__).resolve().parent; import tempfile
TMP = Path(tempfile.mkdtemp()); SIZE, LOUD = int(opt('map', 4096)), 2.0; MANY = int(opt('samples', 64)); bake.gpu(scene, MANY)
bpy.context.view_layer.update()
spots = []
for o, a, lit, far, who in LAMPS: m = bake.TURN @ o.matrix_world; k = (2.3 if who == 'pokko' else 2.5) * far * far; spots.append({'type': o.name.split('.')[0], 'm': [round(m[i][j], 5) for j in range(4) for i in range(4)], 'lamp': [round(a.x, 3), round(a.z, 3), round(-a.y, 3)], 'color': [round(v * k, 3) for v in lit], 'round': .8 if who == 'pokko' else .6, 'hung': False})
if opt('spots', ''): bake.moved(HERE_ / 'room.bin', spots); raise SystemExit      # only where the modules stand (--spots 1): nothing else in the file changes
LINES = ('rod', 'line', 'flag', 'ball', 'wire', 'knob', 'blade', 'limb', 'board'); METAL, GLASS = ('steel', 'brass', 'silver'), ('glass', 'green glass', 'clear pane')
def glossy(m): b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None); r = b.inputs['Roughness'].default_value if b and not b.inputs['Roughness'].is_linked else .7; return max(0., min(1., 1 - r))
GLOSS = {m.name: glossy(m) for m in M.values()}
def kind_of(n): return 'neon' if n.startswith(('neon ', 'led ')) or n in ('tube', 'bulb', 'car-1', 'car1') else 'screens' if n.startswith(('show', 'piece')) else 'signs' if n.startswith(('sign', 'blinds', 'marquee', 'cap', 'tower', 'farsign')) else None
PICTURED = ('print ', 'panel', 'noren', 'menu', 'vinyl', 'net'); groups = {k: [] for k in ('map0', 'map1', 'small', 'metal', 'glass', 'street', 'neon', 'screens', 'signs')}
for o in layers['market']:
    me = o.data; n, kind = me.materials[0].name, me.name.split('.')[0].rstrip('0123456789'); big = max((o.matrix_world.to_3x3() @ Vector(v.co)).length for v in me.vertices) if 0 else max(o.dimensions)
    if kind == 'lit' or n in ('air', 'water') or (n == 'concrete' and o.dimensions.x > 12): o.hide_render = n != 'concrete'; continue
    k = kind_of(n) or ('street' if n == 'asphalt' else 'metal' if n in METAL else 'glass' if n in GLASS else None)
    if not k: k = ('map0' if o.get('who') == 'pokko' else 'map1') if n.startswith(PICTURED) or (big > .65 and kind not in LINES) or (kind == 'board' and big > .65 and sorted(o.dimensions)[1] > .05) else 'small'
    groups[k].append(o)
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
        if np.linalg.norm(flat_) > .55:
            w = o.matrix_world @ Vector(c); to = (-3.2, 7.2, 1.5) if w.x < -1.62 else (1.9, 8.9, 1.5) if w.x > 1.62 and w.y > 6.5 else (1.0, 4.0, 1.5) if w.x > 1.62 else (0, min(w.y, 14), 1.6); wrong = (Vector(to) - w).dot(o.matrix_world.to_3x3() @ Vector(flat_)) < 0
        else: wrong = ((mid - c) * n).sum() < 0
        TURNED[me.name] = bool(wrong)
        if wrong: me.flip_normals()
def melt(objs, name):
    """all of them as one mesh in the alley's space. What has flat faces gets corners of its own for each, so light doesn't run round an edge"""
    co, own, tag, loops, starts, mats, smooth_, uvs, MATS, nv, nl = [], [], [], [], [], [], [], [], [], 0, 0
    for o in objs:
        faced(o); me = o.data; W_ = np.array(o.matrix_world); c = get(me.vertices, 'co', 3); vi = get(me.loops, 'vertex_index', 1, np.int32); s_ = np.empty(len(me.polygons), bool); me.polygons.foreach_get('use_smooth', s_)
        if np.linalg.det(W_[:3, :3]) < 0: say('turned inside out:', o.name)
        if name == 'small' and not s_.any(): c = c[vi]; vi = np.arange(len(vi), dtype=np.int32)
        own.append(c); co.append(c @ W_[:3, :3].T + W_[:3, 3]); tag.append(np.tile([o.get('mode', 0), o.get('phase', len(tag) * .618 % 1) * 255], (len(c), 1))); loops.append(vi + nv); starts.append(get(me.polygons, 'loop_start', 1, np.int32) + nl); look_ = []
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
def onto(o, size, name):
    me = o.data; img = bpy.data.images.new(name, size, size, float_buffer=True, alpha=True); img.generated_color = (0, 0, 0, 0)
    for m in me.materials: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.nodes.active = t; t.select = True
    only_this(o); me.uv_layers['spot'].active = True; me.uv_layers['spot'].active_render = True; bpy.ops.object.bake(type='DIFFUSE', pass_filter=FILTER, margin=8, use_clear=True); say('lit', name)
    for m in me.materials: m.node_tree.nodes.remove(m.node_tree.nodes.active)
    m = bpy.data.materials.new('map'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); t, e, out = N.new('ShaderNodeTexImage'), N.new('ShaderNodeEmission'), N.new('ShaderNodeOutputMaterial'); t.image = img; t.interpolation = 'Closest'; L.new(t.outputs[0], e.inputs[0]); L.new(e.outputs[0], out.inputs[0]); pl.materials.clear(); pl.materials.append(m); side.render.resolution_x = side.render.resolution_y = size
    with bpy.context.temp_override(scene=side, view_layer=side.view_layers[0]): a = np.nan_to_num(bake.shot(side, TMP / 'map.exr')[..., :3])
    top = TOPS[name] = min(float(np.percentile(a.max(-1)[a.max(-1) > 0], 99.7)), 1.2); a *= np.minimum(1, top / np.maximum(a.max(-1, keepdims=True), 1e-9)); bake.picture(HERE_ / f'{name}.webp', bake.srgb(a / top), 90); bpy.data.images.remove(img); say(name, 'up to', round(top, 3))
ROAD = (-1.7, -5, 3.4, 22); g = BIG['street'].data; u = g.uv_layers.new(name='spot'); vi = get(g.loops, 'vertex_index', 1, np.int32); u.data.foreach_set('uv', ((get(g.vertices, 'co', 3)[vi, :2] - ROAD[:2]) / ROAD[2:]).ravel().astype(np.float32))
for k in ('map0', 'map1'): o = BIG[k]; only_this(o); o.data.uv_layers.new(name='spot'); o.data.uv_layers['spot'].active = True; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0004, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); say('laid out', k)
if opt('keep', ''): import gzip, struct; b = gzip.decompress((HERE_ / 'room.bin').read_bytes()); TOPS.update(json.loads(b[4:4 + struct.unpack('<I', b[:4])[0]])['tops'])
for k, size in (('street', SIZE // 2), ('map0', SIZE), ('map1', SIZE)):
    if k not in opt('keep', '').split(','): onto(BIG[k], size, k)
def by_corner(o): me = o.data; q = me.color_attributes.new('lit', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = q; only_this(o); scene.cycles.samples = MANY * 4; bpy.ops.object.bake(type='DIFFUSE', pass_filter=FILTER, target='VERTEX_COLORS'); return np.nan_to_num(get(q.data, 'color', 4))[:, :3]
byte = lambda v: np.round(np.clip(v, 0, 1) * 255).astype(np.uint8); four = lambda c, w=255: np.concatenate([c, np.broadcast_to(np.asarray(w, np.uint8).reshape(-1, 1), (len(c), 1))], 1); wide16 = lambda v: np.round(np.clip(v, 0, 1) * 65535).astype(np.uint16); parts = []
def tags(c, mode=None, bright=None, gloss=None): n = len(c['at']); f = lambda v: np.zeros(n) if v is None else np.broadcast_to(v, (n,)); return np.stack([np.zeros(n), f(mode), f(bright), f(gloss)], 1).round().clip(0, 255).astype(np.uint8)
only = lambda c, on: {k: v[on] for k, v in c.items()}; named = lambda o, c, f: np.array([f(m.name) for m in o.data.materials])[c['mat']]
# the asphalt with fewer corners; what it looks like is in the picture
src = get(BIG['street'].data.vertices, 'co', 3).reshape(901, 181, 3)[::3, ::4]; ny, nx = src.shape[0] - 1, src.shape[1] - 1; low = bpy.data.meshes.new('low'); low.from_pydata(src.reshape(-1, 3).tolist(), [], [(k, k + 1, k + nx + 2, k + nx + 1) for j in range(ny) for i in range(nx) for k in [j * (nx + 1) + i]]); low.shade_smooth(); c = bake.corners(low, bake.TURN); parts.append(bake.part('street', c['at'], c['n']))
for k in ('map0', 'map1'):
    c = bake.corners(BIG[k].data, bake.TURN, ('spot',)); gl = named(BIG[k], c, lambda n: GLOSS.get(n, .3) * 255); fl = named(BIG[k], c, lambda n: n == 'vinyl')
    for name, on_ in ((k, ~fl), ('floor', fl)):
        if on_.any(): d = only(c, on_); parts.append(bake.part(name, d['at'], d['n'], spot=wide16(d['spot']), hang=tags(d, gloss=gl[on_])))
def own(m):
    """what a thing gives by itself (a paper head with a lamp in it): a bake only knows what falls on it"""
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None); i = b and b.inputs; return np.array(i['Emission Color'].default_value[:3]) * i['Emission Strength'].default_value if b and not i['Emission Color'].is_linked else np.zeros(3)
for k in ('map0', 'map1', 'small', 'metal'): say(k, 'gives light:', [(m.name, own(m).round(2).tolist()) for m in BIG[k].data.materials if own(m).max() > .001])
for k in ('small', 'metal'): v = by_corner(BIG[k]); c = bake.corners(BIG[k].data, bake.TURN); more = np.array([own(m) for m in BIG[k].data.materials])[c['mat']] * (.62 - .42 * c['n'][:, 1:2]).clip(.25, 1.05); parts.append(bake.part(k, c['at'], c['n'], ink=four(byte(bake.srgb((v[c['vert']] + more) / LOUD)), named(BIG[k], c, lambda n: 255 if n == 'brass' else 0)), hang=tags(c, gloss=named(BIG[k], c, lambda n: GLOSS.get(n, .3) * 255)))); say(k)
def shines(n): i = M[n].node_tree.nodes['Principled BSDF'].inputs; return [*i['Emission Color'].default_value[:3]]
c = bake.corners(BIG['neon'].data, bake.TURN); t = TAGS['neon'][c['vert']]; col = np.array([shines(m.name) for m in BIG['neon'].data.materials])[c['mat']]; car = named(BIG['neon'], c, lambda n: {'car-1': 5, 'car1': 6}.get(n, 0)); parts.append(bake.part('neon', c['at'], c['n'], ink=four(byte(bake.srgb(col)), named(BIG['neon'], c, lambda n: 255 if n.startswith('led') or n in ('bulb', 'tube') else 150)), hang=tags(c, np.where(car > 0, car, t[:, 0]), t[:, 1])))
c = bake.corners(BIG['screens'].data, bake.TURN, ('pattern',)); nm = [m.name for m in BIG['screens'].data.materials]; uv = c['pattern'].copy(); code = np.array([int(n[4:]) if n.startswith('show') else 12 for n in nm])[c['mat']]
for i, n in enumerate(nm):
    if n.startswith('piece'): on_ = c['mat'] == i; uv[on_] = (uv[on_] + [int(n[5]), int(n[6])]) / [8, 5]
parts.append(bake.part('screens', c['at'], c['n'], spot=wide16(uv), hang=tags(c, code, TAGS['screens'][c['vert']][:, 1])))
# lit signs, windows, towers: their pictures on one sheet
c = bake.corners(BIG['signs'].data, bake.TURN, ('pattern',)); mats = BIG['signs'].data.materials; S = 2048; sheet_ = np.zeros((S, S, 3), np.float32); x = y = row = 4; place_ = {}; imgs = {m.name: next(n for n in m.node_tree.nodes if n.type == 'TEX_IMAGE').image for m in mats}
for n, im in sorted(imgs.items(), key=lambda q: -q[1].size[1] * (1 if q[0].startswith(('tower', 'blinds')) else 5)):
    w, h = im.size; k = 1 if n.startswith(('tower', 'blinds')) else 5; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[..., :3].repeat(k, 0).repeat(k, 1); w, h = w * k, h * k
    if x + w + 4 > S: x, y, row = 4, y + row + 8, 0
    assert y + h < S, 'the sheet of signs is full'; sheet_[y - 2:y + h + 2, x - 2:x + w + 2] = np.pad(a, ((2, 2), (2, 2), (0, 0)), 'edge'); place_[n] = (x / S, y / S, w / S, h / S); x += w + 8; row = max(row, h)
bake.picture(HERE_ / 'signs.webp', sheet_[::-1], 92); pos = np.array([place_[m.name] for m in mats])[c['mat']]; bright = named(BIG['signs'], c, lambda n: M[n].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value / 4 * 255); mode = named(BIG['signs'], c, lambda n: 2 if n.startswith('blinds#8a5cff') else 3 if n.startswith('tower') else 1 if n == 'sign104' else 0); parts.append(bake.part('signs', c['at'], c['n'], spot=wide16(pos[:, :2] + np.clip(c['pattern'], .002, .998) * pos[:, 2:]), ink=four(byte(np.concatenate([c['pattern'], c['pattern'] * 0], 1)[:, :3])), hang=tags(c, mode, bright)))
c = bake.corners(BIG['glass'].data, bake.TURN); parts.append(bake.part('glass', c['at'], c['n']))
# the modules, each with the lamp that is its own
# where one can walk (edges already a body's width from the walls) and what stands in the way, in each pocket's own space
def area(m, x0, y0, x1, y1): p, q = m @ Vector((x0, y0, 0)), m @ Vector((x1, y1, 0)); return [round(min(p.x, q.x), 3), round(min(p.y, q.y), 3), round(max(p.x, q.x), 3), round(max(p.y, q.y), 3)]
rooms = [[-1.4, -2.75, 1.4, 14.6], area(POKKO, -2.8, -.3, 2.8, 3.72), area(DEPOT, -1.0, -.3, 1.0, 1.02)]; I_ = Matrix()
blocks = [(POKKO, -2.69, 2.35, .31, 1.55), (POKKO, 2.69, 2.35, .31, 1.55), (POKKO, 2.33, .5, .45, .46), (POKKO, -2.5, .85, .5, .5), (POKKO, -2.33, -.25, .6, .2), (POKKO, -1.1, -.29, .44, .22), (POKKO, 1.3, -.31, .44, .22), (POKKO, -1.7, -.25, .12, .2), (POKKO, 2.35, 3.9, .5, .5), (POKKO, -2.4, 4.2, .55, .5), (I_, -1.28, 2.75, .34, .52), (I_, -1.3, 3.86, .24, .22), (I_, 1.22, 12.6, .34, .85)]; turned = []
for m, x, y, w, d in blocks: q = m @ Vector((x, y, 0)); a = m.to_euler().z; turned.append([round(q.x, 3), round(q.y, 3), round(a, 4), w, d])
rounds = [(POKKO, 0, 1.75, 1.03)] + [(POKKO, x, y, .26) for x, y in ((-1.75, 2.9), (1.72, 2.65), (-1.25, 3.45), (1.2, 3.5), (1.62, 1.1), (-1.95, .9))] + [(NOODLE, x, -.3, .17) for x in (-.8, -.1, .65)] + [(I_, -1.3, 10.72, .36), (I_, -1.25, 10.45, .18), (I_, 1.35, 1.95, .42), (I_, 1.35, 6.4, .28)]; rounds = [[round(q.x, 3), round(q.y, 3), r] for m, x, y, r in rounds for q in [m @ Vector((x, y, 0))]]
glows = [[round(q.x, 2), round(q.z, 2), round(-q.y, 2), *[round(v * o.data.energy, 2) for v in o.data.color]] for o in scene.objects if o.type == 'LIGHT' and o.data.type == 'POINT' and o.data.energy >= 3 for q in [o.matrix_world.translation]]
at_ = lambda m, x, y, z: [round(v, 3) for v in (lambda q: (q.x, q.z, -q.y))(m @ Vector((x, y, z)))]
bake.write(HERE_ / 'room.bin', parts, tops=TOPS, loud=LOUD, road=ROAD, spots=spots, hangs=[], glows=glows, face=at_(POKKO, 0, 4, 1.7), steam=[at_(NOODLE, x, 1.55, z) for x, z in ((-.7, 1.34), (-.1, 1.42), (.5, 1.26))], boxes=[[-1.6, 0, -15, 1.6, 9.5, 3.2], [-6.5, .05, -10.2, -1.6, 3.05, -4.2]], eyes=[[0, 1.7, -6.5], at_(POKKO, 0, .6, 1.7)], walk={'from': [.25, -.9, .03], 'eyes': 1.6, 'plain': True, 'rooms': rooms, 'boxes': [], 'turned': turned, 'round': rounds}); say('lights', len(glows))
# what shines back: once in the alley, once in the shop
p = bpy.data.objects.new('round', bpy.data.cameras.new('round')); scene.collection.objects.link(p); p.data.type = 'PANO'; p.data.panorama_type = 'EQUIRECTANGULAR'; p.rotation_euler = (math.pi / 2, 0, 0); p.data.clip_end = 500; scene.camera = p; scene.cycles.samples = 48; scene.cycles.use_denoising = True; scene.render.film_transparent = False; scene.render.resolution_x, scene.render.resolution_y = 1024, 512; scene.view_settings.view_transform = 'Raw'
for name, at in (('round', Vector((0, 6.5, 1.7))), ('round1', POKKO @ Vector((0, .6, 1.7)))): p.location = at; bake.picture(HERE_ / f'{name}.webp', bake.srgb(bake.shot(scene, TMP / 'r.exr')[..., :3] / 4), 88)
say('done')
