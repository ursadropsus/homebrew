"""What the page needs of the iron cathedral in the FOUNDRY (run by make.py --page light, in its space), as in ORBIT: light and colour together, worked out once; what moves is the page's (shops/foundry.js).
map0 = the three makers in the aisles, map1 = the hall above, map2 = its floors and the chapel. Each three times: `map` = the light that is always there, the moon's too; `dash` = the light of a flash through the
rose window, all by itself, so that lightning is real light with real shadows; `col` = everything's own colour, for the ladle that travels and for how the furnace breathes. Small things have the three at their corners
(ink, dash, rough). Left to the page: metal that runs (`melt`), what shines (`neon`). Every corner has a `hang`: [what it swings with (PIVOTS), how it behaves, where in its turn, how much it gleams].
"""
HERE_ = Path(__file__).resolve().parent; import tempfile
import json
TMP = Path(tempfile.mkdtemp()); SIZE, LOUD = int(opt('map', 4096)), 2.0; MANY = int(opt('samples', 64)); bake.gpu(scene, MANY)
LINES = ('rod', 'line', 'flag', 'ball', 'wire', 'knob', 'blade', 'limb', 'board', 'fan'); METAL = ('steel', 'brass', 'edge')
def glossy(m): b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None); r = b.inputs['Roughness'].default_value if b and not b.inputs['Roughness'].is_linked else .7; return max(0., min(1., 1 - r))
GLOSS = {m.name: glossy(m) for m in M.values()}
SHINE = {'wick': 255, 'bulbs': 255, 'cold tube': 255, 'warn': 200, 'sodium': 255}; MELT = {'melt': 0, 'furnace': 1, 'cooling': 2, 'coal': 3}          # how the page lets it behave
def kind_of(n): return 'neon' if n in SHINE or n.startswith(('neon ', 'led ')) else 'melt' if n in MELT else None
MAPS = ('map0', 'map1', 'map2'); groups = {k: [] for k in (*MAPS, 'small', 'metal', 'neon', 'melt')}; MAKERS_ = {'grundwerk': GRUNDWERK, 'deadshift': DEADSHIFT, 'entoto': ENTOTO}
for o in list(layers['market']):
    if o.matrix_world.determinant() < 0: o.data = o.data.copy(); o.data.transform(o.matrix_world); o.data.flip_normals(); o.matrix_world = Matrix()
    me = o.data; n, kind = me.materials[0].name, me.name.split('.')[0].rstrip('0123456789'); big = max(o.dimensions)
    if kind == 'lit' or n == 'air': o.hide_render = True; continue
    high = (o.matrix_world @ (sum((Vector(c) for c in o.bound_box), Vector()) / 8)); who = o.get('who')
    k = kind_of(n) or ('metal' if n in METAL else None) or ('small' if o.get('hang') or not (big > .65 and kind not in LINES or kind == 'board' and big > .65 and sorted(o.dimensions)[1] > .05) else 'map0' if who in MAKERS_ else 'map1' if who == 'hall' and high.z > 4.2 and kind != 'flat' or kind == 'flat' and who == 'hall' and big > 9 else 'map2')
    groups[k].append(o)
LIGHTS = [o for o in scene.objects if o.type == 'LIGHT']
def lights(flash_): [setattr(o, 'hide_render', bool(o.get('live')) or (o is FLASH) != flash_) for o in LIGHTS]
FLASH.data.energy = 17; lights(False)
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
            W_ = np.array(o.matrix_world); mw = mid @ W_[:3, :3].T + W_[:3, 3]; nw = n @ W_[:3, :3].T; who = MAKERS_.get(o.get('who')); outside = me.name.split('.')[0] in ('flat', 'shutter')
            to = np.array(who @ Vector((0, -2 if outside else 1.2, 1.5)))[None] if who else np.stack([np.zeros(len(mw)), np.clip(mw[:, 1] - 3, 1, 27), np.where((mw[:, 1] > LOFT) & (mw[:, 2] > UP - .1), UP + 1.7, 1.7)], 1); wrong = ((to - mw) * nw).sum() < 0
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
BIG = {k: melt(v, k) for k, v in groups.items() if v}; say('turned round', sum(TURNED.values()), 'of', len(TURNED)); say('melted', {k: len(o.data.polygons) for k, o in BIG.items()}); BIG['neon'].visible_shadow = False
def shining(on): BIG['neon'].hide_render = BIG['melt'].hide_render = not on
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
for k in MAPS:
    if k not in opt('keep', '').split(','): onto(BIG[k], SIZE, k); onto(BIG[k], SIZE // 2, k.replace('map', 'col'), {'COLOR'})
lights(True); shining(False)
for k in MAPS:
    if k not in opt('keep', '').split(','): onto(BIG[k], SIZE // 2, k.replace('map', 'dash'))
lights(False); shining(True)
def by_corner(o, what=FILTER):
    me = o.data; n = 'lit' + str(len(me.color_attributes)); q = me.color_attributes.new(n, 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = q; only_this(o); scene.cycles.samples = MANY * 4 if 'DIRECT' in what else 4; bpy.ops.object.bake(type='DIFFUSE', pass_filter=what, target='VERTEX_COLORS'); return np.nan_to_num(get(me.color_attributes[n].data, 'color', 4))[:, :3]
byte = lambda v: np.round(np.clip(v, 0, 1) * 255).astype(np.uint8); four = lambda c, w=255: np.concatenate([c, np.broadcast_to(np.asarray(w, np.uint8).reshape(-1, 1), (len(c), 1))], 1); wide16 = lambda v: np.round(np.clip(v, 0, 1) * 65535).astype(np.uint16); parts = []
def tags(c, mode=None, bright=None, gloss=None, hang=None): n = len(c['at']); f = lambda v: np.zeros(n) if v is None else np.broadcast_to(v, (n,)); return np.stack([f(hang), f(mode), f(bright), f(gloss)], 1).round().clip(0, 255).astype(np.uint8)
only = lambda c, on: {k: v[on] for k, v in c.items()}; named = lambda o, c, f: np.array([f(m.name) for m in o.data.materials])[c['mat']]
for k in MAPS:
    c = bake.corners(BIG[k].data, bake.TURN, ('spot',)); gl = named(BIG[k], c, lambda n: GLOSS.get(n, .3) * 255); x_, y_, z_ = c['at'].T; fl = np.repeat(((np.abs(x_) < 3.7) & (c['n'][:, 1] > .9) & ((np.abs(y_) < .02) | (np.abs(y_ - UP) < .03) & (z_ < -LOFT + .2))).reshape(-1, 3).all(1), 3)
    for name, on_ in ((k, ~fl), ('floor' + k[3], fl)):
        if on_.any(): d = only(c, on_); parts.append(bake.part(name, d['at'], d['n'], spot=wide16(d['spot']), hang=tags(d, gloss=gl[on_])))
def own(m):
    """what a thing gives by itself (a paper head with a lamp in it): a bake only knows what falls on it"""
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None); i = b and b.inputs; return np.array(i['Emission Color'].default_value[:3]) * i['Emission Strength'].default_value if b and not i['Emission Color'].is_linked else np.zeros(3)
for k in ('small', 'metal'):
    v, w = by_corner(BIG[k]), by_corner(BIG[k], {'COLOR'}); lights(True); shining(False); d_ = by_corner(BIG[k]); lights(False); shining(True); c = bake.corners(BIG[k].data, bake.TURN); more = np.array([own(m) for m in BIG[k].data.materials])[c['mat']]; t = TAGS[k][c['vert']]
    parts.append(bake.part(k, c['at'], c['n'], ink=four(byte(bake.srgb((v[c['vert']] + more) / LOUD)), named(BIG[k], c, lambda n: 255 if n == 'brass' else 0)), rough=four(byte(bake.srgb(w[c['vert']]))), dash=four(byte(bake.srgb(d_[c['vert']] / LOUD))), hang=tags(c, gloss=named(BIG[k], c, lambda n: GLOSS.get(n, .3) * 255), hang=t[:, 2]))); say(k)
def shines(n): i = M[n].node_tree.nodes['Principled BSDF'].inputs; return [*i['Emission Color'].default_value[:3]]
c = bake.corners(BIG['neon'].data, bake.TURN); t = TAGS['neon'][c['vert']]; col = np.array([shines(m.name) for m in BIG['neon'].data.materials])[c['mat']]; parts.append(bake.part('neon', c['at'], c['n'], ink=four(byte(bake.srgb(col)), named(BIG['neon'], c, lambda n: SHINE.get(n, 255))), hang=tags(c, t[:, 0], t[:, 1], hang=t[:, 2])))
c = bake.corners(BIG['melt'].data, bake.TURN); t = TAGS['melt'][c['vert']]; parts.append(bake.part('melt', c['at'], c['n'], hang=tags(c, named(BIG['melt'], c, lambda n: MELT[n]), t[:, 1], hang=t[:, 2])))
# the modules, each with the lamp that is its own
spots = []; PANEL = lambda t: (lambda s: [s[k] for k in ('x', 'y', 'w', 'h')] if isinstance(s, dict) and 'x' in s else None)(json.loads((ROOT / 'devices/bodies' / t / 'layout.json').read_text(encoding='utf-8')).get('screen')); HUE = {'grundwerk': (1, .6, .2), 'deadshift': (1, .3, .12), 'entoto': (1, .66, .24), 'antistar': (.72, .76, 1)}
for o, a, lit, far_, who in LAMPS: m = bake.TURN @ o.matrix_world; k = {'grundwerk': 3.0, 'deadshift': 3.0, 'entoto': 3.2, 'antistar': 3.6}[who] * far_ * far_; n = o.name.split('.')[0]; spots.append({'type': n, 'm': [round(m[i][j], 5) for j in range(4) for i in range(4)], 'lamp': [round(a.x, 3), round(a.z, 3), round(-a.y, 3)], 'color': [round(v * k, 3) for v in lit], 'round': .8, 'hung': False, 'hue': HUE[who], 'screen': PANEL(n)})
# where one can walk, in the hall's own metres: rooms (what belongs to one's body is already off), and what stands in the way, each in its own space. Nowhere does one floor lie over another, so a place says how high it is (`rise`)
turned, rounds = [], []; rooms = [[-3.25, .25, 3.25, 14.5], [-2.2, 14.4, 2.2, 20.9], [-7.72, 2.75, -3.2, 12.25], [3.2, 8.2, 4.1, 11.8], [4.0, 7.72, 8.42, 12.28], [3.2, 3.15, 4.0, 6.85], [3.9, 2.9, 5.42, 7.1], [2.58, 14.3, 3.1, 21.7], [-3.1, 14.3, -2.58, 21.7], [-3.28, 21.66, 3.28, 28.95]]
def block(m, x, y, w, d, a=0): q = m @ T((x, y, 0)) @ RZ(a); turned.append([round(q.translation.x, 3), round(q.translation.y, 3), round(q.to_euler().z, 4), w, d])
def post(m, x, y, r): q = m @ Vector((x, y, 0)); rounds.append([round(q.x, 3), round(q.y, 3), r])
I_ = Matrix(); [block(I_, 0, (a + b) / 2, .42, (b - a) / 2) for a, b in ((7.95, 10.36), (11.42, 15.26), (16.32, 21.5))]; [post(I_, s * NAVE, y, .4) for s in (-1, 1) for y in COLUMNS if (s, y) != (-1, 7.5)]; [post(I_, s * 2.35, 14.52, .08) for s in (-1, 1)]
for (x0, y0), (x1, y1) in (((.1, 8.1), (-.35, 7.95)), ((-.35, 7.95), (-.9, 7.7)), ((-.9, 7.7), (-1.9, 7.55)), ((-2.78, 7.53), (-4.0, 7.5))): block(I_, (x0 + x1) / 2, (y0 + y1) / 2, math.hypot(x1 - x0, y1 - y0) / 2, .17, math.atan2(y1 - y0, x1 - x0))
for b in ((-.75, .8, 1.58, .45, .05), (-.8, 2.57, .65, .38), (2.17, 1.52, .44, .34), (1.55, 3.6, 1.0, .62), (-3.05, 4.15, 1.6, .28), (3.9, 2.9, .32, .27, .2), (4.2, 2.3, .32, .27, -.1), (-4.3, 1.0, .32, .27, .1), (-4.2, 1.75, .32, .27, .3)): block(GRUNDWERK, *b)
post(GRUNDWERK, -2.25, 2.0, .36); post(GRUNDWERK, .62, 1.75, .34)
for b in ((0, 4.45, 1.38, .55), (-1.75, 4.82, .4, .2), (1.75, 4.82, .4, .2), (1.25, 2.75, .34, .25, -.3), (.3, 1.35, .72, .5, .1)): block(DEADSHIFT, *b)
post(DEADSHIFT, -1.15, 2.45, .58); post(DEADSHIFT, -.72, .95, .16)
block(ENTOTO, -1.35, 1.05, .37, .26, .35); [post(ENTOTO, x, y, .22) for x, y in ((-.55, .75), (-2.0, 1.35), (.75, 1.1), (1.35, .8), (1.8, 1.45))]
[block(CHAPEL, x, y + .17 * math.cos(t), .48, .17, t) for x, y, t in ((-1.75, 5.35, .22), (0, 6.0, 0), (1.75, 5.35, -.22))]; post(CHAPEL, -.06, 4.45, .22)
for j in range(5): [post(CHAPEL, i, 1.25 + .68 * j, .21) for i in ((-2.75, -2.2, -1.65, 1.65, 2.2, 2.75) if j else (-2.2, -1.65, 1.65, 2.2)) if (j, i) != (3, 1.65)]
[post(CHAPEL, x, y, .1) for x, y in ((-.95, 5.65), (.88, 5.62), (3.15, 6.5), (-3.15, 6.5))]
walls_ = [[NAVE, -.3, NAVE, 3], [NAVE, 7, NAVE, 8], [NAVE, 12, NAVE, 22], [NAVE, 7.5, 9, 7.5], [-NAVE, -.3, -NAVE, 2.5], [-NAVE, 12.5, -NAVE, 22]]          # what one can't look through
pc = lambda q: [round(q[0], 4), round(q[2], 4), round(-q[1], 4)]; toward = lambda o: pc(o.matrix_world.to_3x3() @ Vector((0, 0, 1))); glows = [[*pc(o.matrix_world.translation), *[round(v * o.data.energy, 2) for v in o.data.color]] for o in scene.objects if o.type == 'LIGHT' and o.data.type == 'POINT' and o.data.energy >= 4 and not o.get('live')]; glows.sort(key=lambda g: -sum(g[3:]))
bake.write(HERE_ / 'room.bin', parts, tops=TOPS, loud=LOUD, spots=spots, pivots=[pc(PIVOTS[i]) for i in (1, 2)], ladle=pc(LADLE), glows=glows, moon=toward(MOON), side=toward(SIDE), flash=toward(FLASH), walk={'from': [.95, .9, 0], 'tilt': .09, 'eyes': 1.62, 'plain': True, 'rooms': rooms, 'rise': [2.45, 14.6, LOFT, UP], 'walls': walls_, 'boxes': [], 'turned': turned, 'round': rounds}); say('lights', len(glows))
# what shines back: in the nave, in each maker's place, in the chapel
p = bpy.data.objects.new('around', bpy.data.cameras.new('around')); scene.collection.objects.link(p); p.data.type = 'PANO'; p.data.panorama_type = 'EQUIRECTANGULAR'; p.rotation_euler = (math.pi / 2, 0, 0); p.data.clip_end = 3000; scene.camera = p; scene.cycles.samples = 48; scene.cycles.use_denoising = True; scene.render.film_transparent = False; scene.render.resolution_x, scene.render.resolution_y = 1024, 512; scene.view_settings.view_transform = 'Raw'; scene.view_settings.look = 'None'; scene.view_settings.exposure = 0
for name, at in (('round', Vector((0, 11, 2.2))), ('round1', CHAPEL @ Vector((0, 2.6, 1.6))), ('round2', GRUNDWERK @ Vector((0, 1.5, 1.6))), ('round3', DEADSHIFT @ Vector((-.3, 2.3, 1.6))), ('round4', ENTOTO @ Vector((0, 1.2, 1.6)))): p.location = at; bake.picture(HERE_ / f'{name}.webp', bake.srgb(bake.shot(scene, TMP / 'r.exr')[..., :3] / 4), 88)
say('done')
