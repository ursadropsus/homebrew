"""What the page needs of the settlement at the BEACH (run by make.py --page light, in its space), as in the FOUNDRY: light and colour together, worked out once; what moves is the page's (shops/beach.js):
the sea, the pines in the wind, grass, a flag, strips in a doorway, kangaroos.
ground, land, rock = pictures seen straight from above (near, far, the shelf by the pool); map0 = the surf club, map1 = milk bar, ute and all else, map2 = the trunks of the pines; small things have their light at their corners.
Lists in room.bin: `pines` = every branch [its matrix, how much sun reaches its root and its tip], `lawn` and `wild` = tufts of grass, `walk.map` = how high the ground is, and where one can't stand.
"""
HERE_ = Path(__file__).resolve().parent; import tempfile
import json
TMP = Path(tempfile.mkdtemp()); SIZE, LOUD = int(opt('map', 4096)), 2.0; MANY = int(opt('samples', 64)); bake.gpu(scene, MANY)
LINES = ('rod', 'line', 'ball', 'wire', 'strip', 'towel', 'cup', 'leaf', 'flower', 'blade', 'slat'); METAL = ('chrome', 'steel', 'gold paint'); FIELDS = ('ground', 'land', 'rock', 'hill', 'headland')
def glossy(m): b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None); r = b.inputs['Roughness'].default_value if b and not b.inputs['Roughness'].is_linked else .7; return max(0., min(1., 1 - r))
GLOSS = {m.name: glossy(m) for m in M.values()}
SHINE = {'globe': 255, 'tubes': 255, 'tube cold': 255, 'fridge': 128, 'pie': 100, 'warm pane': 60, 'buoy': 255}; GLASS = ('glass', 'case glass')
MAPS = ('map0', 'map1', 'map2'); groups = {k: [] for k in (*MAPS, 'small', 'metal', 'neon', 'glass')}; MAKERS_ = {'kleinkram': MILK, 'platinchen': MILK, 'nightjar': UTE, 'sundvakt': CLUB}; BOUGH, ROO = [], []; name_ = lambda o: o.data.name.split('.')[0].rstrip('0123456789')
for o in list(layers['market']):
    n, kind = o.data.materials[0].name, name_(o); mid = o.matrix_world @ (sum((Vector(c) for c in o.bound_box), Vector()) / 8)
    if kind == 'lit' or n in ('air', 'sea', 'far sea', 'still water', 'sun disc') or kind == 'tuft': o.hide_render = True; continue
    if n == 'fur': o.hide_render = True; ROO.append((o, mid)); continue
    if kind == 'bough': BOUGH.append(o); continue
    if kind in ('ground', 'rock'): o.hide_render = True; HIGH = {**globals().get('HIGH', {}), kind: o}; continue
    if o.matrix_world.determinant() < 0: o.data = o.data.copy(); o.data.transform(o.matrix_world); o.data.flip_normals(); o.matrix_world = Matrix()
    who = o.get('who'); big = max(o.dimensions); far_ = mid.y < -14 or mid.y > 40
    if kind == 'strip': o['hang'] = 5
    if kind == 'flag': o['hang'] = 6
    if 50 < mid.y < 64 and abs(mid.x - 4) < 4: o['hang'] = 7
    if kind == 'lens': o['mode'] = 4
    k = 'neon' if n in SHINE else 'glass' if n in GLASS else 'metal' if n in METAL else 'map2' if n == 'pine bark' and o.dimensions.z > 10 and not far_ else 'small' if far_ or o.get('hang') or kind in LINES or big < .65 or who not in MAKERS_ and n in ('pine bark', 'leaf', 'cone') else 'map0' if who == 'sundvakt' and mid.y < 18 else 'map1'
    groups[k].append(o)
for m in list(M.values()):
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if b: b.inputs['Metallic'].default_value = 0
    for n in [n for n in m.node_tree.nodes if n.type == 'TEX_COORD']:
        a = m.node_tree.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'own'
        for l in list(n.outputs['Object'].links): m.node_tree.links.new(a.outputs['Vector'], l.to_socket)
for *_, o in SPOTS: o.hide_render = True
# the ground and the shelf of rock anew, as coarse as the page can carry, each with its picture from above
def above(name, mat, xs, ys, z, r, g, rect, drop=None):
    o = put('market', field(name, xs, ys, z, mat, r, g)); me = o.data; o.matrix_world = Matrix(); import bmesh
    if drop is not None: bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[f for f in bm.faces if drop(f.calc_center_median())], context='FACES'); bm.to_mesh(me); bm.free()
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); co = co.reshape(-1, 3)[vi]; me.uv_layers.new(name='spot').data.foreach_set('uv', np.stack([(co[:, 0] - rect[0]) / (rect[2] - rect[0]), (co[:, 1] - rect[1]) / (rect[3] - rect[1])], -1).clip(0, 1).astype(np.float32).ravel()); me.attributes.new('own', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.array([v.co[:] for v in me.vertices], np.float32).ravel()); return o
NEAR_, FAR_, SHELF = (-33, -13, 35, 37), (-95, -40, 120, 130), (-17.4, 21.6, -3.6, 35.5)
def earth(xs, ys):
    x, y = np.meshgrid(xs, ys); z = land(x, y); s = shore(x); z = dell(x, y, z); g = s - 17.5; sand = np.clip(smooth(g - 1.6, g + .6, y + .8 * bumps(x, y, 2.2)) + smooth(1.7, 1.1, np.abs(x)) * smooth(g - 3, g - 2, y), 0, 1); return z, sand, smooth(s - 4.6, s - 2.4, y + .9 * bumps(x, y * .3, 1.4))
xs, ys = np.linspace(-33, 35, 273), np.linspace(-13, 37, 201); z, r, g = earth(xs, ys); BIG = {'ground': above('ground', 'ground', xs, ys, z, r, g, NEAR_)}
xs, ys = np.unique(np.concatenate([np.linspace(-95, -33, 42), np.linspace(-33, 35, 46), np.linspace(35, 120, 86)])), np.unique(np.concatenate([np.linspace(-40, -13, 14), np.linspace(-13, 37, 51), np.linspace(37, 130, 94)])); z, r, g = earth(xs, ys); BIG['land'] = above('land', 'ground', xs, ys, z, r, g, FAR_, lambda c: -33 < c.x < 35 and -13 < c.y < 37)
me = HIGH['rock'].data; RZ_ = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', RZ_); RZ_ = RZ_.reshape(520, 520, 3); q = np.empty(len(me.vertices) * 4, np.float32); me.color_attributes['kind'].data.foreach_get('color', q); q = q.reshape(520, 520, 4)[::2, ::2]; BIG['rock'] = above('rock', 'rock', RZ_[0, ::2, 0], RZ_[::2, 0, 1], RZ_[::2, ::2, 2], q[..., 0], q[..., 1], SHELF)
bpy.context.view_layer.update(); TAGS = {}
get = lambda c, k, w, t=np.float32: (lambda a: (c.foreach_get(k, a), a.reshape(-1, w) if w > 1 else a)[1])(np.empty(len(c) * w, t))
TURNED = {}
def faced(o):
    """light is baked on the side a face looks to: what is closed looks outwards, an open sheet to whoever stands there. Several things may share one shape"""
    me = o.data
    if me.name.split('.')[0] in FIELDS: return
    if me.name not in TURNED:
        me.calc_loop_triangles(); t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', t); q = get(me.vertices, 'co', 3)[t].reshape(-1, 3, 3).astype(np.float64); n = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]) / 2; a = np.linalg.norm(n, axis=1).sum(); mid = q.mean(1); c = (mid * np.linalg.norm(n, axis=1)[:, None]).sum(0) / max(a, 1e-12); flat_ = n.sum(0) / max(a, 1e-12)
        if np.linalg.norm(flat_) > .5:                                                # whoever looks stands in the pocket, or on the deck right before it
            W_ = np.array(o.matrix_world); mw = mid @ W_[:3, :3].T + W_[:3, 3]; nw = n @ W_[:3, :3].T; who = MAKERS_.get(o.get('who')); outside = me.name.split('.')[0] in ('flat', 'strip', 'print') or o.get('who') == 'nightjar'
            to = np.array(who @ Vector((0, -2 if outside else 1.2, 1.5)))[None] if who else np.stack([np.zeros(len(mw)), np.clip(mw[:, 1] - 3, 1, 27), np.maximum(mw[:, 2] + 1.5, 1.6)], 1); wrong = ((to - mw) * nw).sum() < 0
        else: wrong = ((mid - c) * n).sum() < 0
        TURNED[me.name] = bool(wrong)
        if wrong: me.flip_normals()
def melt(objs, name):
    """all of them as one mesh in the beach's space. What has flat faces gets corners of its own for each, so light doesn't run round an edge"""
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
BIG.update({k: melt(v, k) for k, v in groups.items() if v}); say('turned round', sum(TURNED.values()), 'of', len(TURNED)); say('melted', {k: len(o.data.polygons) for k, o in BIG.items()}); BIG['glass'].hide_render = True; BIG['neon'].visible_shadow = False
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
    top = TOPS[name] = min(float(np.percentile(a.max(-1)[a.max(-1) > 0], 99.95)), 1.8) if what == FILTER else 1; a *= np.minimum(1, top / np.maximum(a.max(-1, keepdims=True), 1e-9)); bake.picture(HERE_ / f'{name}.webp', bake.srgb(a / top), 92 if what == FILTER else 82); bpy.data.images.remove(img); say(name, 'up to', round(top, 3))
for k in MAPS: o = BIG[k]; only_this(o); o.data.uv_layers.new(name='spot'); o.data.uv_layers['spot'].active = True; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0004, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); say('laid out', k)
if opt('keep', ''): import gzip, struct; b = gzip.decompress((HERE_ / 'room.bin').read_bytes()); TOPS.update(json.loads(b[4:4 + struct.unpack('<I', b[:4])[0]])['tops'])
for k, size_ in (('ground', SIZE), ('land', SIZE // 2), ('rock', SIZE // 2), ('map0', SIZE), ('map1', SIZE), ('map2', SIZE // 2)):
    if k not in opt('keep', '').split(','): onto(BIG[k], size_, k)
def by_corner(o, what=FILTER):
    me = o.data; n = 'lit' + str(len(me.color_attributes)); q = me.color_attributes.new(n, 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = q; only_this(o); scene.cycles.samples = MANY * 4 if 'DIRECT' in what else 4; bpy.ops.object.bake(type='DIFFUSE', pass_filter=what, target='VERTEX_COLORS'); return np.nan_to_num(get(me.color_attributes[n].data, 'color', 4))[:, :3]
byte = lambda v: np.round(np.clip(v, 0, 1) * 255).astype(np.uint8); four = lambda c, w=255: np.concatenate([c, np.broadcast_to(np.asarray(w, np.uint8).reshape(-1, 1), (len(c), 1))], 1); wide16 = lambda v: np.round(np.clip(v, 0, 1) * 65535).astype(np.uint16); parts = []
def tags(c, mode=None, bright=None, gloss=None, hang=None): n = len(c['at']); f = lambda v: np.zeros(n) if v is None else np.broadcast_to(v, (n,)); return np.stack([f(hang), f(mode), f(bright), f(gloss)], 1).round().clip(0, 255).astype(np.uint8)
only = lambda c, on: {k: v[on] for k, v in c.items()}; named = lambda o, c, f: np.array([f(m.name) for m in o.data.materials])[c['mat']]
for k in ('ground', 'land', 'rock', *MAPS):
    c = bake.corners(BIG[k].data, bake.TURN, ('spot',)); more = {}
    if k in FIELDS: q = get(BIG[k].data.color_attributes['kind'].data, 'color', 4)[c['vert']]; more['ink'] = byte(q)
    parts.append(bake.part(k, c['at'], c['n'], spot=wide16(c['spot']), hang=tags(c, gloss=named(BIG[k], c, lambda n: GLOSS.get(n, .3) * 255)), **more))
def own(m):
    """what a thing gives by itself (a paper head with a lamp in it): a bake only knows what falls on it"""
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None); i = b and b.inputs; return np.array(i['Emission Color'].default_value[:3]) * i['Emission Strength'].default_value if b and not i['Emission Color'].is_linked else np.zeros(3)
for k in ('small', 'metal'):
    v = by_corner(BIG[k]); c = bake.corners(BIG[k].data, bake.TURN); more = np.array([own(m) for m in BIG[k].data.materials])[c['mat']]; t = TAGS[k][c['vert']]
    ink, hang = four(byte(bake.srgb((v[c['vert']] + more) / LOUD)), named(BIG[k], c, lambda n: 255 if n == 'gold paint' else 0)), tags(c, None, t[:, 1], gloss=named(BIG[k], c, lambda n: GLOSS.get(n, .3) * 255), hang=t[:, 2])
    # places are kept in 65536 steps across a part: what one walks among has one of its own, or letters as thin as paint sink into their boards (the town is 300 m wide, a step 5 mm)
    mid = c['at'].reshape(-1, 3, 3).mean(1); by = np.repeat((np.abs(mid[:, 0]) < 14) & (mid[:, 2] > -22) & (mid[:, 2] < 4), 3)
    for name, on in ((k, by), (k + '-far', ~by)):
        if on.any(): parts.append(bake.part(name, c['at'][on], c['n'][on], ink=ink[on], hang=hang[on]))
    say(k, int(by.sum()) // 3, int((~by).sum()) // 3)
def shines(n): i = M[n].node_tree.nodes['Principled BSDF'].inputs; return [*i['Emission Color'].default_value[:3]]
c = bake.corners(BIG['neon'].data, bake.TURN); t = TAGS['neon'][c['vert']]; col = np.array([shines(m.name) for m in BIG['neon'].data.materials])[c['mat']]; parts.append(bake.part('neon', c['at'], c['n'], ink=four(byte(bake.srgb(col)), named(BIG['neon'], c, lambda n: SHINE.get(n, 255))), hang=tags(c, t[:, 0], t[:, 1], hang=t[:, 2])))
c = bake.corners(BIG['glass'].data, bake.TURN); parts.append(bake.part('glass', c['at'], c['n']))
# two kangaroos in spaces of their own: one that has heard something, one that eats
ROOS = [(20.9, 12.6, 1.3, 1.05, 1), (22.5, 11.9, -1.9, .95, 0), (19.3, 11.0, 1.7, .8, 0), (25.6, 15.6, 2.2, 1.0, 1), (26.9, 13.4, -1.3, .7, 0)]
def skin(cs):
    """limbs that only stand inside one another, melted into one smooth body"""
    import bmesh; b = bmesh.new()
    for c in cs:
        one = bmesh.new(); vs = [one.verts.new(p) for p in c['at'].tolist()]; [one.faces.new(vs[i:i + 3]) for i in range(0, len(vs), 3)]; bmesh.ops.remove_doubles(one, verts=one.verts, dist=1e-4); bmesh.ops.holes_fill(one, edges=[e for e in one.edges if e.is_boundary], sides=0); bmesh.ops.recalc_face_normals(one, faces=one.faces); m = bpy.data.meshes.new('limb'); one.to_mesh(m); b.from_mesh(m); one.free()
    m = bpy.data.meshes.new('skin'); b.to_mesh(m); b.free(); o = bpy.data.objects.new('skin', m); scene.collection.objects.link(o)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .012; r.use_smooth_shade = True; s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = 12; d = o.modifiers.new('d', 'DECIMATE'); d.ratio = .16
    bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); me.shade_smooth(); c = bake.corners(me, Matrix()); say('a kangaroo', len(c['at']) // 3); bpy.data.objects.remove(o); return c
for name, i in (('roo-up', 0), ('roo-down', 1)):
    x, y, a, k_, _ = ROOS[i]; back = (T((x, y, float(land(np.array(x), np.array(y))))) @ RZ(a) @ Matrix.Scale(k_, 4)).inverted(); cs = [bake.corners(o.data, bake.TURN @ back @ o.matrix_world) for o, mid in ROO if min(range(5), key=lambda j: (mid.x - ROOS[j][0]) ** 2 + (mid.y - ROOS[j][1]) ** 2) == i]; c = skin(cs); parts.append(bake.part(name, c['at'], c['n']))
# the branches: where each is and how much sun gets to it
for o in scene.objects: o.hide_viewport = o.type != 'MESH' or o.hide_render
bpy.context.view_layer.update(); deps = bpy.context.evaluated_depsgraph_get(); rng = np.random.default_rng(1)
def sunny(p): return sum(not scene.ray_cast(deps, p + SUN * .5 + Vector(rng.normal(0, .12, 3)), SUN, distance=70)[0] for _ in range(4)) / 4
pines = []
for o in BOUGH: m, w = o.matrix_world, bake.TURN @ o.matrix_world @ bake.TURN.inverted(); pines.append([*[round(w[i][j], 3) for i in range(3) for j in range(4)], sunny(m @ Vector((.25, 0, 0))), sunny(m @ Vector((.9, 0, .1)))])
say('branches', len(pines), 'sun', round(float(np.mean([p[-1] for p in pines])), 2)); tufts = {k: [[round(v, 2) for v in (o.location.x, o.location.z, -o.location.y, o.scale.x)] for o in layers['market'] if o.data in shapes_ and o.name_full] for k, shapes_ in (('lawn', LAWN), ('wild', WILD))}
spots = []; PANEL = lambda t: (lambda s: [s[k] for k in ('x', 'y', 'w', 'h')] if isinstance(s, dict) and 'x' in s else None)(json.loads((ROOT / 'devices/bodies' / t / 'layout.json').read_text(encoding='utf-8')).get('screen')); HUE = {'sundvakt': (.45, 1, .75), 'kleinkram': (1, .8, .4), 'platinchen': (.5, 1, .7), 'nightjar': (1, .55, .2)}
for o, a, lit, far_, who in LAMPS: m = bake.TURN @ o.matrix_world; k = {'sundvakt': 2.6, 'kleinkram': 2.6, 'platinchen': 2.0, 'nightjar': 2.8}[who] * far_ * far_; n = o.name.split('.')[0]; spots.append({'type': n, 'm': [round(m[i][j], 5) for j in range(4) for i in range(4)], 'lamp': [round(a.x, 3), round(a.z, 3), round(-a.y, 3)], 'color': [round(v * k, 3) for v in lit], 'round': .8, 'hung': False, 'hue': HUE[who], 'screen': PANEL(n)})
for s, (*_, o) in zip(spots, SPOTS): s['sun'] = round(sum(sunny(o.matrix_world @ Vector((a, .3, .5))) for a in (-1, 0, 1)) / 3, 2)
# the sun through the club's doors to the sea, as the sun sees it: for every place in a pane before the doors, whether it gets that far, and how far it goes on into the room (in 9 m). With it the page knows what lies in the beam
GATE = (-3.95, 3.95, 0, 3.2, 7.5); gw, gh = (480, 196) if MANY > 30 else (200, 82); gate = np.zeros((gh, gw, 3), np.float32)
for j in range(gh):
    for i in range(gw):
        p = CLUB @ Vector((GATE[0] + (GATE[1] - GATE[0]) * (i + .5) / gw, GATE[4], GATE[3] * (j + .5) / gh))
        if scene.ray_cast(deps, p, SUN, distance=90)[0]: continue
        hit, at_, *_ = scene.ray_cast(deps, p, -SUN, distance=9); gate[gh - 1 - j, i] = (1, (at_ - p).length / 9 if hit else 1, 0)
bake.picture(HERE_ / 'gate.webp', gate, 100); say('gate', round(float(gate[..., 0].mean()), 2))
# where one can walk: how high it is, a grid of quarter metres (10000 more = nobody gets there), and what stands in the way, each in its own space
turned, rounds = [], []
def block(m, x, y, w, d, a=0): q = m @ T((x, y, 0)) @ RZ(a); turned.append([round(q.translation.x, 3), round(q.translation.y, 3), round(q.to_euler().z, 4), w, d])
def post(m, x, y, r): q = m @ Vector((x, y, 0)); rounds.append([round(q.x, 3), round(q.y, 3), r])
STEP, X0, Y0 = .25, -19, -6.25; gx, gy = np.arange(X0, 30.01, STEP), np.arange(Y0, 36.01, STEP); x, y = np.meshgrid(gx, gy); z = dell(x, y, land(x, y))
on = (x > -17.3) & (x < -3.7) & (y > 21.7) & (y < 35.4); i = np.clip(((x + 17.4) / 13.8 * 519).round().astype(int), 0, 519); j = np.clip(((y - 21.6) / 13.9 * 519).round().astype(int), 0, 519); z = np.where(on, np.maximum(z, RZ_[j, i, 2]), z); 
way = np.array([.03 + min(0., float(land(np.array(0.), np.array(v))) + .06) if v > 15 else .03 for v in gy])[:, None]; z = np.where((np.abs(x) < 1) & (y > 13.9) & (y < 20.7), np.maximum(z, way), z); z = np.where((np.abs(x) < 1.6) & (y < 14) & (y > -4.1) | (x > -11.4) & (x < -2.5) & (y > 1.3) & (y < 12.1) | (x > 1.5) & (x < 9.2) & (y > 2.1) & (y < 9.8), np.maximum(z, .03), z)
u, v = (x + 10.1) / 3.9, (y - 27.9) / 2.15; no = (z < -2.34) | (np.abs(u) ** 2.6 + np.abs(v) ** 2.6 < 1.25); walkmap = (np.round(z * 100) + 10000 * no).astype(int)
I_ = Matrix(); C4, D8 = 4.0, 7.8
for b in ((-3.95, 3.9, .1, 3.9), (3.95, 3.9, .1, 3.9), (-3.0, .1, 1.05, .1), (3.0, .1, 1.05, .1), (-3.77, D8, .25, .12), (0, D8 - .1, .37, .22), (3.77, D8, .25, .12), (-1.95, D8, 1.6, .1), (-2.45, 3.95, .72, 3.3), (.8, 4.68, 1.55, .33), (3.5, 3.25, .36, 1.75), (-3.05, -.95, .5, .5, .35), (-3.55, .75, .28, .22)): block(CLUB, *b)
for b in ((-1.95, .05, 1.4, .08), (1.95, .05, 1.4, .08), (-3.25, 2.25, .08, 2.25), (3.25, 2.25, .08, 2.25), (0, 4.45, 3.3, .28), (0, 2.08, 1.36, .34), (2.55, 4.1, .47, .32), (1.6, 4.3, .4, .18), (-2.2, .55, .56, .31), (2.7, -.3, .5, .14), (-2.05, -.43, .85, .2), (-.95, -1.35, .3, .22, .35), (1.19, -.48, .2, .15), (-2.2, -1.1, .86, .25, .12)): block(MILK, *b)
[post(MILK, px, -1.9, .04) for px in (-3.3, -1.1, 1.1, 3.3)]
for b in ((0, .88, 2.54, .9), (-3.25, .62, .55, .48), (-1.4, -1.38, .96, .36), (1.3, -1.35, .24, .26), (.4, -1.1, .24, .26), (.85, -1.75, .32, .21, .5)): block(UTE, *b)
[post(UTE, a, b, .04) for a, b in ((2.9, -1.9), (-4.4, -2.3))]; block(POOL, 4.55, -2.7, .58, .42, .45); [post(POOL, a, b, .06) for a, b in ((2.9, -2.1), (3.45, -2.1), (2.4, -1.5), (2.95, -1.5))]; [block(I_, s * .88, 17.3, .03, 3.25) for s in (-1, 1)]
[post(I_, a, b, .022 * t + .09) for a, b, t in TREES if -20 < a < 31 and -7 < b < 36]; [post(I_, a, b, .22 * k_) for a, b, k_ in BUSHES]; [post(I_, a, b, .11) for a, b in LOGS]
def wall(m, x0, y0, x1, y1): p, q = m @ Vector((x0, y0, 0)), m @ Vector((x1, y1, 0)); return [round(v, 3) for v in (p.x, p.y, q.x, q.y)]
walls_ = [wall(CLUB, -4, 0, -4, D8), wall(CLUB, 4, 0, 4, D8), wall(CLUB, -4, .1, -1.95, .1), wall(CLUB, 1.95, .1, 2.45, .1), wall(CLUB, 3.55, .1, 4, .1), wall(MILK, -3.3, 0, -3.3, 4.5), wall(MILK, 3.3, 0, 3.3, 4.5), wall(MILK, -3.3, 4.5, 3.3, 4.5), wall(UTE, -3.8, .5, 1.3, .5)]
pc = lambda q: [round(q[0], 4), round(q[2], 4), round(-q[1], 4)]; toward = lambda o: pc(o.matrix_world.to_3x3() @ Vector((0, 0, 1))); glows = [[*pc(o.matrix_world.translation), *[round(v * o.data.energy, 2) for v in o.data.color]] for o in scene.objects if o.type == 'LIGHT' and o.data.type == 'POINT' and o.data.energy >= 3 and o.matrix_world.translation.y < 40]; glows.sort(key=lambda g: -sum(g[3:]))
bake.write(HERE_ / 'room.bin', parts, tops=TOPS, loud=LOUD, spots=spots, glows=glows, sun=pc(SUN), gate=[*[round(v, 3) for v in (CLUB.translation.x + GATE[0], CLUB.translation.x + GATE[1], GATE[2], GATE[3], -(CLUB.translation.y + GATE[4]))]], pines=pines, lawn=tufts['lawn'], wild=tufts['wild'], roos=ROOS, rects={'ground': NEAR_, 'land': FAR_}, walk={'from': [.5, -3.4, 0], 'tilt': .06, 'eyes': 1.62, 'plain': True, 'rooms': [[-18.6, -5.9, 29.4, 35.5]], 'map': {'x': X0, 'y': Y0, 'step': STEP, 'w': len(gx), 'z': walkmap.ravel().tolist()}, 'walls': walls_, 'boxes': [], 'turned': turned, 'round': rounds}); say('lights', len(glows))
# the clouds alone, from the same sums as the sky in make.py: how dense, all round, from the horizon up to 64 degrees
h_ = 512; a = CLOUD[768:768 + h_]; bake.picture(HERE_ / 'clouds.webp', np.repeat(a[::-1, :, None], 3, 2), 90)
# what shines back: out on the path, in the club, in the milk bar
p = bpy.data.objects.new('around', bpy.data.cameras.new('around')); scene.collection.objects.link(p); p.data.type = 'PANO'; p.data.panorama_type = 'EQUIRECTANGULAR'; p.rotation_euler = (math.pi / 2, 0, 0); p.data.clip_end = 6000; scene.camera = p; scene.cycles.samples = 48; scene.cycles.use_denoising = True; scene.render.film_transparent = False; scene.render.resolution_x, scene.render.resolution_y = 1024, 512; scene.view_settings.view_transform = 'Raw'; scene.view_settings.look = 'None'; scene.view_settings.exposure = 0
for name, at in (('round', Vector((-1, 17.5, 1.9))), ('round1', CLUB @ Vector((.5, 2.9, 1.5))), ('round2', MILK @ Vector((0, 1.2, 1.5)))): p.location = at; bake.picture(HERE_ / f'{name}.webp', bake.srgb(bake.shot(scene, TMP / 'r.exr')[..., :3] / 4), 88)
say('done')
