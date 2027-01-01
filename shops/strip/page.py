"""What the page needs of the late shift at NEON COAST (run by make.py --page light, in its space), as in the other shops: light and colour together, worked out once; what lives is the page's (shops/strip.js).
map0 = the arcade and the print shop, map1 = the club, map2 = what is outside. Small things carry their light at their corners (ink). `floor` = the light on all floors without their colour: the poured stone is
worked out on the page, sharp from close by. `dash1`, `dashfloor` and the corners' `dash` = what the lamp in the mirror ball would do if it shone to all sides: the page lets through only the dots, which travel,
so they have real shadows. Every printed or glowing picture is on one sheet (`prints.webp`), its light at its corners. Left to the page: tubes and lamps (`neon`), the floor that lights up (`tiles`), the ball, glass, sea, moon and town.
Every corner has a `hang`: [what it is made of (1 velvet, 2 paper that sways), how it behaves, where in its turn or how bright, how much it gleams].
"""
HERE_ = Path(__file__).resolve().parent; import tempfile, json
TMP = Path(tempfile.mkdtemp()); SIZE, LOUD = int(opt('map', 4096)), 2.0; MANY = int(opt('samples', 64)); bake.gpu(scene, MANY)
LINES = ('rod', 'line', 'flag', 'ball', 'wire', 'knob', 'blade', 'limb', 'board'); METAL = {'chrome': 0, 'steel': 0, 'press': 0, 'brassy': 255, 'brass': 255}; CLEAR = ('tumbler', 'bottle a', 'bottle b', 'bottle c', 'soda', 'glass', 'green glass', 'clear pane'); VELVET = ('velvet', 'rose velvet', 'drape', 'felt black')
def glossy(m): b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None); r = b.inputs['Roughness'].default_value if b and not b.inputs['Roughness'].is_linked else .7; return max(0., min(1., 1 - r))
GLOSS = {m.name: 0 if m.name in VELVET else glossy(m) for m in M.values()}; PRINTS = ('poster', 'sign', 'mural', 'manta', 'mesh', 'grille', 'kitchen', 'sum', 'night door', 'back bar glow')
SHINE = {'shade': 70, 'globe': 190, 'uv': 210, 'under': 130, 'tube warm': 220, 'ruby': 255, 'wick': 255, 'bulb': 255, 'warm pane': 60, 'back bar': 60}          # how brightly a lamp looks
MAPS = ('map0', 'map1', 'map2'); groups = {k: [] for k in (*MAPS, 'small', 'metal', 'out', 'neon', 'glass', 'prints', 'tiles', 'ball', 'far')}; town = []; centre = CLUB @ Vector(BALL); fl_ = []
for o in list(layers['market']):
    if o.matrix_world.determinant() < 0: o.data = o.data.copy(); o.data.transform(o.matrix_world); o.data.flip_normals(); o.matrix_world = Matrix()
    me = o.data; n, kind = me.materials[0].name, me.name.split('.')[0].rstrip('0123456789'); big = max(o.dimensions); mid = o.matrix_world @ (sum((Vector(c) for c in o.bound_box), Vector()) / 8); who = o.get('who')
    if kind == 'lit' or n in ('air', 'sea', 'moon'): o.hide_render = True; continue
    if n.startswith('town '): town.append([round(mid.x, 1), round(mid.z, 1), round(-mid.y, 1), {'warm': 0, 'cool': 1, 'pink': 2}[n[5:]], round(o.dimensions.x / 2, 2)]); o.hide_render = True; continue
    if n in ('terrazzo', 'dark terrazzo', 'ink floor'): fl_.append(o); o.hide_render = True; continue
    out = mid.x > (5.35 if mid.y > DOOR else WIDE + .43)
    k = 'far' if n == 'hills' else 'ball' if (o.matrix_world.translation - centre).length < .01 else 'tiles' if n.startswith('tile ') else 'neon' if n in SHINE or n.startswith(('neon ', 'led ')) else 'prints' if n.startswith(PRINTS) else 'glass' if n in CLEAR else None
    if not k: l_ = not (big > .65 and kind not in LINES or kind == 'board' and big > .65 and sorted(o.dimensions)[1] > .05) or n.startswith('ink '); k = ('out' if l_ or n in METAL else 'map2') if out else 'metal' if n in METAL else 'small' if l_ else 'map1' if who == 'veloura' else 'map0'
    groups[k].append(o)
# the floors, as three plain sheets: seen from above, their places are their places in the picture (GROUND)
GROUND = (-8.2, -3.6, 13.4, 23.2); v_ = []
for x0, y0, x1, y1 in ((-WIDE, -3.6, WIDE, DOOR), (-HALF, DOOR, HALF, DOOR + DEEP), (-WIDE - FD, 2.1 - FW, -WIDE, 2.1 + FW)): v_ += [(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)]
me = bpy.data.meshes.new('floor'); me.from_pydata(v_, [], [(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3) for i in range(3)]); [me.materials.append(M[n]) for n in ('terrazzo', 'dark terrazzo', 'ink floor')]; [setattr(p, 'material_index', i) for i, p in enumerate(me.polygons)]; u_ = me.uv_layers.new(name='spot')
for l in me.loops: p = v_[l.vertex_index]; u_.data[l.index].uv = ((p[0] - GROUND[0]) / GROUND[2], (p[1] - GROUND[1]) / GROUND[3])
FLOOR = bpy.data.objects.new('floor', me); scene.collection.objects.link(FLOOR)
LIGHTS = [o for o in scene.objects if o.type == 'LIGHT']; BALLED = bpy.data.objects['dots']; BALLED.data.use_nodes = False; BALLED.data.energy = 400; BACK = w_.node_tree.nodes['Background'].inputs[1]
def lights(dots_):
    for o in LIGHTS: o.hide_render = (o is BALLED) != dots_
    BACK.default_value = 0 if dots_ else 1
lights(False)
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
        if np.linalg.norm(flat_) > .5: w = o.matrix_world @ Vector(c); who = o.get('who'); to = FOSFORO @ Vector((0, 2.6, 1.5)) if who == 'fosforo' and w.x < -WIDE - .02 else CLUB @ Vector((0, 6.5, 1.6)) if who == 'veloura' and w.y > DOOR + .1 else Vector((0, max(-3., min(w.y, 4.6)), 1.6)); wrong = (to - w).dot(o.matrix_world.to_3x3() @ Vector(flat_)) < 0
        else: wrong = ((mid - c) * n).sum() < 0
        TURNED[me.name] = bool(wrong)
        if wrong: me.flip_normals()
def melt(objs, name):
    """all of them as one mesh in the alley's space. What has flat faces gets corners of its own for each, so light doesn't run round an edge"""
    co, own, tag, loops, starts, mats, smooth_, uvs, MATS, nv, nl = [], [], [], [], [], [], [], [], [], 0, 0
    for o in objs:
        faced(o); me = o.data; W_ = np.array(o.matrix_world); c = get(me.vertices, 'co', 3); vi = get(me.loops, 'vertex_index', 1, np.int32); s_ = np.empty(len(me.polygons), bool); me.polygons.foreach_get('use_smooth', s_)
        if np.linalg.det(W_[:3, :3]) < 0: say('turned inside out:', o.name)
        if name in ('small', 'metal', 'out', 'ball') and not s_.any(): c = c[vi]; vi = np.arange(len(vi), dtype=np.int32)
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
BIG = {k: melt(v, k) for k, v in groups.items() if v}; say('turned round', sum(TURNED.values()), 'of', len(TURNED)); say('melted', {k: len(o.data.polygons) for k, o in BIG.items()}); [setattr(BIG[k], 'visible_shadow', False) for k in ('neon', 'ball')]; BIG['glass'].hide_render = BIG['far'].hide_render = True
LAMPY = ('neon', 'prints', 'tiles')
def shining(on): [setattr(BIG[k], 'hide_render', not on) for k in LAMPY]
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
    only_this(o); me.uv_layers['spot'].active = True; me.uv_layers['spot'].active_render = True; scene.cycles.samples = MANY; bpy.ops.object.bake(type='DIFFUSE', pass_filter=what, margin=8, use_clear=True); say('lit', name)
    for m in me.materials: m.node_tree.nodes.remove(m.node_tree.nodes.active)
    m = bpy.data.materials.new('map'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); t, e, out = N.new('ShaderNodeTexImage'), N.new('ShaderNodeEmission'), N.new('ShaderNodeOutputMaterial'); t.image = img; t.interpolation = 'Closest'; L.new(t.outputs[0], e.inputs[0]); L.new(e.outputs[0], out.inputs[0]); pl.materials.clear(); pl.materials.append(m); side.render.resolution_x = side.render.resolution_y = size
    with bpy.context.temp_override(scene=side, view_layer=side.view_layers[0]): a = np.nan_to_num(bake.shot(side, TMP / 'map.exr')[..., :3])
    top = TOPS[name] = min(float(np.percentile(a.max(-1)[a.max(-1) > 0], 99.9)), 2.2); a *= np.minimum(1, top / np.maximum(a.max(-1, keepdims=True), 1e-9)); bake.picture(HERE_ / f'{name}.webp', bake.srgb(a / top), 90); bpy.data.images.remove(img); say(name, 'up to', round(top, 3))
for k in MAPS: o = BIG[k]; only_this(o); o.data.uv_layers.new(name='spot'); o.data.uv_layers['spot'].active = True; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0004, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); say('laid out', k)
KEEP = opt('keep', '').split(',')
if KEEP[0]: import gzip, struct; b = gzip.decompress((HERE_ / 'room.bin').read_bytes()); TOPS.update(json.loads(b[4:4 + struct.unpack('<I', b[:4])[0]])['tops'])
SHADE = {'DIRECT', 'INDIRECT'}; STRAIGHT = {'DIRECT', 'COLOR'}
for k, size in (('map0', SIZE), ('map1', SIZE), ('map2', SIZE // 2)):
    if k not in KEEP: onto(BIG[k], size, k)
if 'floor' not in KEEP: onto(FLOOR, SIZE // 2, 'floor', SHADE)
def by_corner(o, what=FILTER):
    me = o.data; n = 'lit' + str(len(me.color_attributes)); q = me.color_attributes.new(n, 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = q; only_this(o); scene.cycles.samples = MANY * 4; bpy.ops.object.bake(type='DIFFUSE', pass_filter=what, target='VERTEX_COLORS'); return np.nan_to_num(get(me.color_attributes[n].data, 'color', 4))[:, :3]
V_ = {k: by_corner(BIG[k]) for k in ('small', 'metal', 'out')}; say('small things')
P_ = BIG['prints']; P_.visible_shadow = P_.visible_diffuse = False; V_['prints'] = by_corner(P_, SHADE); P_.visible_diffuse = True; say('prints')          # bills are pasted one over the other: none may stand in another's light
lights(True); shining(False)
if 'dash1' not in KEEP: onto(BIG['map1'], SIZE // 2, 'dash1', STRAIGHT)
if 'dashfloor' not in KEEP: onto(FLOOR, SIZE // 4, 'dashfloor', {'DIRECT'})
D_ = {k: by_corner(BIG[k], STRAIGHT) for k in ('small', 'metal')}; lights(False); shining(True); say('the ball')
byte = lambda v: np.round(np.clip(v, 0, 1) * 255).astype(np.uint8); four = lambda c, w=255: np.concatenate([c, np.broadcast_to(np.asarray(w, np.uint8).reshape(-1, 1), (len(c), 1))], 1); wide16 = lambda v: np.round(np.clip(v, 0, 1) * 65535).astype(np.uint16); parts = []
def tags(c, mode=None, bright=None, gloss=None, hang=None): n = len(c['at']); f = lambda v: np.zeros(n) if v is None else np.broadcast_to(v, (n,)); return np.stack([f(hang), f(mode), f(bright), f(gloss)], 1).round().clip(0, 255).astype(np.uint8)
named = lambda o, c, f: np.array([f(m.name) for m in o.data.materials])[c['mat']]; soft_cloth = lambda n: 1 if n in VELVET else 0
c = bake.corners(FLOOR.data, bake.TURN, ('spot',)); parts.append(bake.part('floor', c['at'], c['n'], spot=wide16(c['spot']), hang=tags(c, c['mat'])))
for k in MAPS: c = bake.corners(BIG[k].data, bake.TURN, ('spot',)); parts.append(bake.part(k, c['at'], c['n'], spot=wide16(c['spot']), hang=tags(c, gloss=named(BIG[k], c, lambda n: GLOSS.get(n, .3) * 255), hang=named(BIG[k], c, soft_cloth))))
def own(m):
    """what a thing gives by itself (ink under black light): a bake only knows what falls on it"""
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None); i = b and b.inputs; return np.array(i['Emission Color'].default_value[:3]) * i['Emission Strength'].default_value if b and not i['Emission Color'].is_linked else np.zeros(3)
for k in ('small', 'metal', 'out'):
    c = bake.corners(BIG[k].data, bake.TURN); more = np.array([own(m) for m in BIG[k].data.materials])[c['mat']]; dash = {'dash': four(byte(bake.srgb(D_[k][c['vert']] / LOUD)))} if k in D_ else {}
    parts.append(bake.part(k, c['at'], c['n'], ink=four(byte(bake.srgb((V_[k][c['vert']] + more) / LOUD)), named(BIG[k], c, lambda n: METAL.get(n, 0))), **dash, hang=tags(c, gloss=named(BIG[k], c, lambda n: GLOSS.get(n, .3) * 255), hang=named(BIG[k], c, soft_cloth))))
def shines(n): i = M[n].node_tree.nodes['Principled BSDF'].inputs; return [*i['Emission Color'].default_value[:3]]
c = bake.corners(BIG['neon'].data, bake.TURN); t = TAGS['neon'][c['vert']]; col = np.array([shines(m.name) for m in BIG['neon'].data.materials])[c['mat']]; parts.append(bake.part('neon', c['at'], c['n'], ink=four(byte(bake.srgb(col)), named(BIG['neon'], c, lambda n: SHINE.get(n, 255 if n.startswith('led') else 170))), hang=tags(c, named(BIG['neon'], c, lambda n: 4 if n == 'wick' else 0) + t[:, 0], t[:, 1])))
c = bake.corners(BIG['glass'].data, bake.TURN); tint = np.array([list(M[m.name].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3]) for m in BIG['glass'].data.materials])[c['mat']]; parts.append(bake.part('glass', c['at'], c['n'], ink=four(byte(bake.srgb(tint)))))
c = bake.corners(BIG['ball'].data, bake.TURN); parts.append(bake.part('ball', c['at'], c['n'], hang=tags(c, named(BIG['ball'], c, lambda n: {'chrome': 1, 'glint': 2}.get(n, 0)))))
c = bake.corners(BIG['tiles'].data, bake.TURN, ('pattern',)); parts.append(bake.part('tiles', c['at'], c['n'], spot=wide16(c['pattern'])))
c = bake.corners(BIG['far'].data, bake.TURN); parts.append(bake.part('far', c['at'], c['n']))
# everything printed, and every picture that glows, on one sheet: a dot of it stays a dot (the page smooths between them)
def made(n):
    if n.startswith('kitchen'): y, x = np.mgrid[0:64, 0:64]; return hexes('#ffd9a0') * (.55 + .45 * np.exp(-((x - 44) ** 2 + (y - 10) ** 2) / 700))[..., None]          # empty: who works there is the page's
    im = next(q for q in M[n].node_tree.nodes if q.type == 'TEX_IMAGE').image; w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(h, w, 4)[::-1, :, :3]
c = bake.corners(P_.data, bake.TURN, ('pattern',)); names = [m.name for m in P_.data.materials]; key = lambda n: n.split('-')[0] if n.startswith('poster') else n; pics = {key(n): made(n) for n in names}; S = (2600, 3600); sheet_ = np.zeros((S[1], S[0], 3), np.float32); x = y = 8; row = 0; place_ = {}
for n, a in sorted(pics.items(), key=lambda q: -q[1].shape[0]):
    k = 3 if n in ('sum', 'grille', 'manta') else 1; a = a.repeat(k, 0).repeat(k, 1); h, w = a.shape[:2]
    if x + w + 8 > S[0]: x, y, row = 8, y + row + 16, 0
    assert y + h + 8 < S[1], 'the sheet of prints is full'; sheet_[y - 8:y + h + 8, x - 8:x + w + 8] = np.pad(a, ((8, 8), (8, 8), (0, 0)), 'edge'); place_[n] = (x / S[0], 1 - (y + h) / S[1], w / S[0], h / S[1]); x += w + 16; row = max(row, h)
if 'prints' not in KEEP: bake.picture(HERE_ / 'prints.webp', sheet_, 88)
def glow_of(n): i = M[n].node_tree.nodes['Principled BSDF'].inputs; return i['Emission Strength'].default_value if i['Emission Color'].is_linked else 0
pos = np.array([place_[key(n)] for n in names])[c['mat']]; uv = c['pattern']; wet = np.array([o.data.name.startswith('wet') for o in groups['prints']]); many_ = np.array([len(o.data.vertices) for o in groups['prints']]); wet = np.repeat(wet, many_)[c['vert']]; drop = np.where(wet, (1 - uv[:, 1]) * 255, 0); nr = np.repeat(np.arange(len(many_)), many_)[c['vert']]
printed = np.array([not n.startswith(('kitchen', 'sum', 'night door', 'back bar glow')) for n in names])[c['mat']]; kit_ = np.array([n.startswith('kitchen') for n in names])[c['mat']]; light_ = V_['prints'][c['vert']] * printed[:, None] / 3; light_ = np.where(kit_[:, None], np.concatenate([uv, uv[:, :1] * 0], 1), bake.srgb(light_))
parts.append(bake.part('prints', c['at'], c['n'], spot=wide16(pos[:, :2] + np.clip(uv, 0, 1) * pos[:, 2:]), ink=four(byte(light_)), hang=tags(c, np.where(kit_, 2, np.where(wet, 1, 0)), np.array([glow_of(n) for n in names])[c['mat']] / 2 * 255, nr * 97 % 256, drop)))
# the modules, each with the lamp that is its own
spots = []; PANEL = lambda t: (lambda L: (lambda s: [s[k] for k in ('x', 'y', 'w', 'h')] if isinstance(s, dict) and 'x' in s else None)(L.get('screen') or L.get('window')))(json.loads((ROOT / 'devices/bodies' / t / 'layout.json').read_text(encoding='utf-8')))
for o, a, lit, far_, who in LAMPS: m = bake.TURN @ o.matrix_world; k = (3.4 if who == 'veloura' else 2.5) * far_ * far_; n = o.name.split('.')[0]; spots.append({'type': n, 'm': [round(m[i][j], 5) for j in range(4) for i in range(4)], 'lamp': [round(a.x, 3), round(a.z, 3), round(-a.y, 3)], 'color': [round(v * k, 3) for v in lit], 'round': .8, 'hung': False, 'hue': (.62, .34, 1) if who == 'veloura' else (1, .5, .2), 'screen': PANEL(n)})
# where one can walk (edges already a body's width from the walls), and what stands in the way, each in its own space
def area(m, x0, y0, x1, y1): p, q = m @ Vector((x0, y0, 0)), m @ Vector((x1, y1, 0)); return [round(min(p.x, q.x), 3), round(min(p.y, q.y), 3), round(max(p.x, q.x), 3), round(max(p.y, q.y), 3)]
turned, rounds = [], []; I_ = Matrix(); BAR_ = CLUB @ BAR
def block(m, x, y, w, d, a=0): q = m @ T((x, y, 0)) @ RZ(a); turned.append([round(q.translation.x, 3), round(q.translation.y, 3), round(q.to_euler().z, 4), w, d])
def post(m, x, y, r): q = m @ Vector((x, y, 0)); rounds.append([round(q.x, 3), round(q.y, 3), r])
rooms = [[-1.5, -3.32, 1.52, 5.5], *[[1.4, c - .8, 1.88, c + .8] for c in (-1.85, .95, 3.75)], area(FOSFORO, -1.78, -.4, 1.78, .5), area(FOSFORO, -2.35, .3, 2.35, 5.75), area(CLUB, -.86, -.2, .86, 1.0), area(CLUB, -4.95, .45, 4.95, 11.06), area(CLUB, -4.95, 11.0, 4.95, 13.92)]
[post(I_, s * 1.42, -3.3, .3) for s in (-1, 1)]
for b in ((-1.35, 2.9, .88, .58), (.62, 2.74, .76, .42), (-2.3, 1.25, .36, .46), (-2.42, 4.75, .22, 1.35), (1.62, 1.1, .24, .18), (2.3, 3.15, .24, .6), (1.75, 5.8, .42, .36, -.28)): block(FOSFORO, *b)
post(FOSFORO, -1.62, .62, .24); post(FOSFORO, 2.04, 4.31, .36); post(FOSFORO, 1.14, 5.7, .2)
for s in (-1, 1): block(CLUB, s * 1.1, .8, .1, .6); block(CLUB, s * 1.4, 1.5, .55, .09); block(CLUB, s * 2.98, 11.0, 2.2, .06)
post(CLUB, -3.5, 4.7, 1.6); post(CLUB, -3.5, 8.5, 1.6); post(CLUB, -2.66, 8.03, .16); post(CLUB, 3.9, 2.3, .26); block(CLUB, 4.1, 6.45, 1.28, 3.1); [post(BAR_, x, -.42, .2) for x in (-2.35, .55)]
block(CLUB, 0, 12.0, 1.27, .5); block(CLUB, -1.65, 12.0, .24, .26); block(CLUB, 3.9, 12.75, .52, .37, -.32); block(CLUB, 2.75, 13.3, .52, .37, -.12); post(CLUB, -3.45, 12.35, .98); block(CLUB, -3.7, 13.75, 1.5, .12)
walls_ = [[-WIDE, -3.6, -WIDE, .12], [-WIDE, 4.08, -WIDE, DOOR], [-HALF, DOOR, -1.15, DOOR], [1.15, DOOR, HALF, DOOR], [-8.2, 4.7, -WIDE, 4.7]]
pc = lambda q: [round(q[0], 4), round(q[2], 4), round(-q[1], 4)]; glows = [[*pc(o.matrix_world.translation), *[round(v * o.data.energy, 2) for v in o.data.color]] for o in LIGHTS if o.data.type == 'POINT' and o.data.energy >= 3 and o is not BALLED and o.matrix_world.translation.x < 5.3]; glows.sort(key=lambda g: -sum(g[3:]))
beams = [[*pc(o.matrix_world.translation), *pc(o.matrix_world.to_3x3() @ Vector((0, 0, -1))), round(math.cos(o.data.spot_size / 2), 4), *[round(v * o.data.energy, 1) for v in o.data.color]] for o in LIGHTS if o.data.type == 'SPOT' and o.matrix_world.translation.y > DOOR and not any((o.matrix_world.translation - q[1]).length < .01 for q in LAMPS)]
code = {'a': 0, 'b': 1, 'c': 2}; bake.write(HERE_ / 'room.bin', parts, tops=TOPS, loud=LOUD, spots=spots, glows=glows, beams=beams, town=town, moon=pc(MOON), ball=pc(centre), ground=GROUND, tiles={'x': -2.5 * TILE, 'y': DOOR + 3.0, 'size': TILE, 'nx': 5, 'lit': [code.get(LIT.get((i, j)), 3) for j in range(9) for i in range(5)]}, walk={'from': [.45, -2.9, .03], 'tilt': .02, 'eyes': 1.62, 'plain': True, 'rooms': rooms, 'rise': [-1, DOOR + 10.55, DOOR + 11.02, .35], 'walls': walls_, 'boxes': [], 'turned': turned, 'round': rounds}); say('lights', len(glows), 'beams', len(beams), 'town', len(town))
# what shines back: in the arcade, in the club, in the print shop
BIG['glass'].hide_render = BIG['far'].hide_render = False; p = bpy.data.objects.new('around', bpy.data.cameras.new('around')); scene.collection.objects.link(p); p.data.type = 'PANO'; p.data.panorama_type = 'EQUIRECTANGULAR'; p.rotation_euler = (math.pi / 2, 0, 0); p.data.clip_end = 3000; scene.camera = p; scene.cycles.samples = 48; scene.cycles.use_denoising = True; scene.render.film_transparent = False; scene.render.resolution_x, scene.render.resolution_y = 1024, 512; scene.view_settings.view_transform = 'Raw'; scene.view_settings.look = 'None'; scene.view_settings.exposure = 0
for name, at in (('round', Vector((0, 1.4, 1.7))), ('round1', CLUB @ Vector((.3, 7.6, 1.7))), ('round2', FOSFORO @ Vector((.1, 1.4, 1.6)))): p.location = at; bake.picture(HERE_ / f'{name}.webp', bake.srgb(bake.shot(scene, TMP / 'r.exr')[..., :3] / 4), 88)
say('done')
