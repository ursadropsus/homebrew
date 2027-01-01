"""What the page needs of the night market (run by make.py --page light, in its space): light and colour together, worked out once.
Large things get a place on one of two pictures (map0 = the three stalls on the left, map1 = the others and the camp), the ground a picture of its own
seen from above, small things carry theirs at their corners. Mist, stars, flames and water are made by the page, so they stay out of it here.
What hangs says from where (`hang`), so the page can let it swing.
"""
HERE_ = Path(__file__).resolve().parent; import tempfile
TMP = Path(tempfile.mkdtemp()); SIZE, WIDE, LOUD = int(opt('map', 4096)), 12.0, 3.0
METAL, GLOWS, GLASS = ('brass', 'silver'), {'bulb': ((1, .66, .32), 1), 'inner': ((1, .5, .16), .8), 'paper': ((1, .5, .17), .16), 'wick': ((1, .68, .3), 1), 'ember': ((1, .2, .03), .42), 'torch glass': ((1, .93, .78), 1)}, ('glass', 'green glass')
SMALL_ = ('rod', 'line', 'flag', 'spike', 'spoke', 'rim', 'tyre', 'hub', 'cap', 'ball', 'leg', 'boot', 'mug', 'tea', 'candle', 'drips', 'wax', 'post', 'boss', 'pot', 'flat', 'tray', 'kettle', 'funnel', 'pan', 'gear', 'bell', 'bucket', 'bottom', 'horn', 'socket', 'shade', 'limb', 'tuft', 'stone', 'pebble', 'pierced', 'ring', 'crown')
bake.gpu(scene, int(opt('samples', 64)))
bpy.context.view_layer.update()
# which lamp a module is mostly seen by: in its stall's own space, where, how bright, and how much comes from all round
LAMP = {'levee': lambda x, y, z: ((x * .7, y - .75, 2.25), (3.0, 1.8, .85), .5), 'rattle': lambda x, y, z: ((.08, -.4, 1.95), (3.2, 1.7, .68), .5), 'saaz': lambda x, y, z: ((x + (.5 if x < 0 else -.1), y - .75, 1.95), (3.4, 1.85, .7), .5), 'tenger': lambda x, y, z: ((.3, -.25, 1.85), (2.6, 1.5, .7), .5), 'blackthorn': lambda x, y, z: ((.34, .12, 1.5), (1.0, .53, .2), .4), 'picker': lambda x, y, z: ((1.5 if x < .8 else .2, -.15, 1.45), (4.4, 3.6, 2.6), .3)}
spots = []
for kind, who, at, o in SPOTS:
    to, colour, all_ = LAMP[who](*at); q = PLACES[who] @ Vector(to); m = bake.TURN @ o.matrix_world; spots.append({'type': kind, 'm': [round(m[i][j], 5) for j in range(4) for i in range(4)], 'lamp': [round(q.x, 3), round(q.z, 3), round(-q.y, 3)], 'color': colour, 'round': all_, 'hung': kind in ('guitar', 'banjo', 'fiddle', 'sprout')})
if opt('spots', ''): bake.moved(HERE_ / 'room.bin', spots); raise SystemExit      # only where the modules stand (--spots 1): nothing else in the file changes
for m in list(M.values()):      # metal has no colour of its own to bake: here it counts as paint, the page lets it shine
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if b: b.inputs['Metallic'].default_value = 0
    # patterns go by a thing's own space; melted together they all have the same one, so each corner remembers its own
    for n in [n for n in m.node_tree.nodes if n.type == 'TEX_COORD']:
        a = m.node_tree.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'own'
        for l in list(n.outputs['Object'].links): m.node_tree.links.new(a.outputs['Vector'], l.to_socket)
groups = {k: [] for k in ('map0', 'map1', 'small', 'metal', 'glow', 'glass', 'ground')}; LEFT = ('levee', 'rattle', 'saaz')
for o in layers['market']:
    me = o.data; n, kind = me.materials[0].name, me.name.split('.')[0].rstrip('0123456789')
    if n in ('flame', 'mist', 'water'): o.hide_render = True; continue
    if n == 'mud': groups['ground'].append(o)
    elif n in METAL: groups['metal'].append(o)
    elif n in GLOWS: groups['glow'].append(o)
    elif n in GLASS: groups['glass'].append(o)
    else: groups['small' if kind in SMALL_ else 'map0' if o.get('who') in LEFT else 'map1'].append(o)
for *_, o in SPOTS: o.hide_render = True
bpy.context.view_layer.update()
get = lambda c, k, w, t=np.float32: (lambda a: (c.foreach_get(k, a), a.reshape(-1, w) if w > 1 else a)[1])(np.empty(len(c) * w, t))
def melt(objs, name):
    """all of them as one mesh in the market's space; each corner keeps its own space (`own`) and its pattern; faces of open sheets look to whoever stands in front"""
    co, own, hang_, loops, starts, mats, smooth_, uvs, MATS, nv, nl = [], [], [], [], [], [], [], [], [], 0, 0
    for o in objs:
        me = o.data.copy(); mw = o.matrix_world; who = o.get('who', '')
        if me.name.split('.')[0].startswith(('tent', 'flap', 'back', 'wash', 'sheet', 'rug', 'wall', 'canopy', 'valance', 'roof', 'tarp', 'cloth', 'curtain', 'cover', 'iron', 'coat', 'mat', 'runner', 'floor rug', 'flag')) and len(me.polygons) > 1 and not (who == 'blackthorn' and me.name.startswith('roof')):
            import bmesh
            bm = bmesh.new(); bm.from_mesh(me)
            if who == 'camp':      # a tent is seen from outside
                mid = Vector((0, 1.0, .7)) if 'tent' in me.name or me.name.startswith(('flap', 'back')) else Vector((0, 9, 1)); out = -1
                if any(k.name in ('bell cloth', 'ger felt') for k in me.materials) and abs(min(v.co.y for v in bm.verts) + max(v.co.y for v in bm.verts)) < .6: mid = Vector((0, 0, .7))
            else: mid, out = Vector((0, -2.5, 1.4)), 1
            bm.normal_update(); bmesh.ops.reverse_faces(bm, faces=[f for f in bm.faces if (mid - f.calc_center_median()).dot(f.normal) * out < 0]); bm.to_mesh(me); bm.free()
        c = get(me.vertices, 'co', 3); W_ = np.array(mw); own.append(c); co.append(c @ W_[:3, :3].T + W_[:3, 3]); hang_.append(np.full(len(c), o.get('hang', 0), np.uint8))
        loops.append(get(me.loops, 'vertex_index', 1, np.int32) + nv); starts.append(get(me.polygons, 'loop_start', 1, np.int32) + nl); look_ = []
        for m in me.materials:
            if m not in MATS: MATS.append(m)
            look_.append(MATS.index(m))
        mats.append(np.array(look_)[np.minimum(get(me.polygons, 'material_index', 1, np.int32), len(look_) - 1)]); s_ = np.empty(len(me.polygons), bool); me.polygons.foreach_get('use_smooth', s_); smooth_.append(s_)
        u = me.uv_layers.get('pattern'); uvs.append(get(u.data, 'uv', 2) if u else np.zeros((len(me.loops), 2), np.float32)); nv += len(c); nl += len(me.loops); bpy.data.meshes.remove(me); o.hide_render = True
    me = bpy.data.meshes.new(name); me.vertices.add(nv); me.loops.add(nl); np_ = sum(map(len, starts)); me.polygons.add(np_); me.vertices.foreach_set('co', np.concatenate(co).ravel().astype(np.float32)); me.loops.foreach_set('vertex_index', np.concatenate(loops)); me.polygons.foreach_set('loop_start', np.concatenate(starts))
    for m in MATS: me.materials.append(m)
    me.polygons.foreach_set('material_index', np.concatenate(mats).astype(np.int32)); me.polygons.foreach_set('use_smooth', np.concatenate(smooth_)); me.update(calc_edges=True)
    me.attributes.new('own', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.concatenate(own).ravel().astype(np.float32)); me.uv_layers.new(name='pattern').data.foreach_set('uv', np.concatenate(uvs).ravel().astype(np.float32))
    o = bpy.data.objects.new(name, me); scene.collection.objects.link(o); o['hangs'] = 1; HANGING[name] = np.concatenate(hang_); return o
HANGING = {}; BIG = {k: melt(v, k) for k, v in groups.items() if v}; say('melted', {k: len(o.data.polygons) for k, o in BIG.items()})
for k in ('glow', 'glass'): BIG[k].hide_render = k == 'glass'
BIG['glow'].visible_shadow = False      # the lamps are inside their bulbs and flames
def only_this(o):
    for q in bpy.context.selected_objects: q.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
side = bpy.data.scenes.new('side'); pl = bpy.data.meshes.new('pl'); pl.from_pydata([(-.5, -.5, 0), (.5, -.5, 0), (.5, .5, 0), (-.5, .5, 0)], [], [(0, 1, 2, 3)]); uv_ = pl.uv_layers.new()
for l, c in zip(uv_.data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = c
side.collection.objects.link(bpy.data.objects.new('pl', pl)); c_ = bpy.data.objects.new('c', bpy.data.cameras.new('c')); c_.data.type = 'ORTHO'; c_.data.ortho_scale = 1; c_.location = (0, 0, 2); side.collection.objects.link(c_); side.camera = c_; bake.gpu(side, 1); side.cycles.use_denoising = True; side.cycles.filter_width = .01; side.view_settings.view_transform = 'Raw'
TOPS = {}; FILTER = {'DIRECT', 'INDIRECT', 'COLOR'}
def onto(o, size, name):
    """its light and colour as a picture, smoothed, at most 1; what 1 stands for is kept in TOPS"""
    me = o.data; img = bpy.data.images.new(name, size, size, float_buffer=True, alpha=True); img.generated_color = (0, 0, 0, 0)
    for m in me.materials: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.nodes.active = t; t.select = True
    only_this(o); me.uv_layers['spot'].active = True; me.uv_layers['spot'].active_render = True; bpy.ops.object.bake(type='DIFFUSE', pass_filter=FILTER, margin=8, use_clear=True); say('lit', name)
    for m in me.materials: m.node_tree.nodes.remove(m.node_tree.nodes.active)
    m = bpy.data.materials.new('map'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); t, e, out = N.new('ShaderNodeTexImage'), N.new('ShaderNodeEmission'), N.new('ShaderNodeOutputMaterial'); t.image = img; t.interpolation = 'Closest'; L.new(t.outputs[0], e.inputs[0]); L.new(e.outputs[0], out.inputs[0]); pl.materials.clear(); pl.materials.append(m)
    side.render.resolution_x = side.render.resolution_y = size
    with bpy.context.temp_override(scene=side, view_layer=side.view_layers[0]): a = np.nan_to_num(bake.shot(side, TMP / 'map.exr')[..., :3])
    top = TOPS[name] = float(np.percentile(a.max(-1)[a.max(-1) > 0], 99.7)); top = TOPS[name] = min(top, .6); a *= np.minimum(1, top / np.maximum(a.max(-1, keepdims=True), 1e-9)); bake.picture(HERE_ / f'{name}.webp', bake.srgb(a / top), 90); bpy.data.images.remove(img); say(name, 'up to', round(top, 3))
g = BIG['ground'].data; u = g.uv_layers.new(name='spot'); vi = get(g.loops, 'vertex_index', 1, np.int32); u.data.foreach_set('uv', (get(g.vertices, 'co', 3)[vi, :2] / (2 * WIDE) + .5).ravel())
for k in ('map0', 'map1'):
    o = BIG[k]; only_this(o); o.data.uv_layers.new(name='spot'); o.data.uv_layers['spot'].active = True; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.0004, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT'); say('laid out', k)
if opt('keep', ''):      # these pictures stay as they are (--keep ground,map1: nothing on them may have moved)
    import gzip, json, struct; b = gzip.decompress((HERE_ / 'room.bin').read_bytes()); TOPS.update(json.loads(b[4:4 + struct.unpack('<I', b[:4])[0]])['tops'])
for k in ('ground', 'map0', 'map1'):
    if k not in opt('keep', '').split(','): onto(BIG[k], SIZE, k)
def by_corner(o):
    me = o.data; q = me.color_attributes.new('lit', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = q; only_this(o); bpy.ops.object.bake(type='DIFFUSE', pass_filter=FILTER, target='VERTEX_COLORS'); return np.nan_to_num(get(q.data, 'color', 4))[:, :3]
four = lambda c, w=255: np.concatenate([c, np.broadcast_to(np.asarray(w, np.uint8).reshape(-1, 1), (len(c), 1))], 1); tone = lambda v: np.round(bake.srgb(v / LOUD) * 255).astype(np.uint8); parts = []
def hung(name, c): h = HANGING[name][c['vert']]; z = np.zeros_like(h); return np.stack([h, z, z, z], 1)
# the ground again with fewer corners: what it looks like is in the picture
n = 230; s = np.linspace(-1, 1, n + 1); s = 13 * (s * .6 + s ** 3 * .4); x, y = np.meshgrid(s, s); low = bpy.data.meshes.new('low'); low.from_pydata(np.stack([x, y, land(x, y)], -1).reshape(-1, 3).tolist(), [], [(k, k + 1, k + n + 2, k + n + 1) for j in range(n) for i in range(n) for k in [j * (n + 1) + i]]); low.shade_smooth()
c = bake.corners(low, bake.TURN); parts.append(bake.part('ground', c['at'], c['n']))
for k in ('map0', 'map1'): c = bake.corners(BIG[k].data, bake.TURN, ('spot',)); parts.append(bake.part(k, c['at'], c['n'], spot=np.round(np.clip(c['spot'], 0, 1) * 65535).astype(np.uint16), hang=hung(k, c)))
for k in ('small', 'metal'):
    v = by_corner(BIG[k]); c = bake.corners(BIG[k].data, bake.TURN); w = 255
    if k == 'metal': w = np.array([255 if m.name == 'brass' else 0 for m in BIG[k].data.materials], np.uint8)[c['mat']]
    parts.append(bake.part(k, c['at'], c['n'], ink=four(tone(v[c['vert']]), w), hang=hung(k, c)))
say('small things'); c = bake.corners(BIG['glow'].data, bake.TURN); q = [GLOWS[m.name] for m in BIG['glow'].data.materials]; parts.append(bake.part('glow', c['at'], c['n'], ink=four(np.round(bake.srgb(np.array([a for a, _ in q])) * 255).astype(np.uint8)[c['mat']], np.array([round(b * 255) for _, b in q], np.uint8)[c['mat']]), hang=hung('glow', c)))
c = bake.corners(BIG['glass'].data, bake.TURN); parts.append(bake.part('glass', c['at'], c['n'], hang=hung('glass', c)))
# where one can't go: [middle x, y, turned, half as wide, half as deep] and round things. Beyond `far` the mist sends one back
BLOCK = {'levee': (-1.75, 1.75, -.38, 1.65), 'rattle': (-1.75, 1.6, 0, 1.0), 'saaz': (-1.5, 1.5, 0, 1.6), 'way': (-.8, -.62, .42, .58), 'tenger': (-1.55, 1.55, -.1, 1.7), 'blackthorn': (-1.0, 1.0, -.05, 1.15), 'picker': (-1.95, 1.5, .05, 1.0)}; turned = []
for who, (x0, x1, y0, y1) in BLOCK.items(): p = PLACES[who] @ Vector(((x0 + x1) / 2, (y0 + y1) / 2, 0)); turned.append([round(p.x, 3), round(p.y, 3), round(PLACES[who].to_euler().z, 4), (x1 - x0) / 2, (y1 - y0) / 2])
for a, r, half in ((28, 1.95, .7), (95, 2.0, .62), (160, 1.95, .72), (222, 2.15, .5)): a = math.radians(a); turned.append([round(r * math.cos(a), 3), round(r * math.sin(a), 3), round(a + math.pi / 2, 4), half, .19])
turned += [[2.9 + .1, -1.35, 0, .6, .5]]; rounds = [[0, 0, .95]] + [[round(r * math.cos(math.radians(a)), 3), round(r * math.sin(math.radians(a)), 3), .18] for a, r in ((-32, 2.0), (-8, 2.25), (196, 2.5))] + [[round(float(v), 3) for v in q] for q in CAMP]
q = PLACES['levee'] @ Vector((-2.15, .25, 0)); rounds.append([round(q.x, 3), round(q.y, 3), .4])
# the lights that the mist catches: place, colour, how bright (and which of them hangs is for the page to forget)
glows = [[round(q.x, 2), round(q.z, 2), round(-q.y, 2), *[round(v * o.data.energy, 2) for v in o.data.color]] for o in scene.objects if o.type == 'LIGHT' and o.data.type == 'POINT' and o.data.energy >= 2.5 and max(o.data.color) == o.data.color[0] for q in [o.matrix_world.translation]]
bake.write(HERE_ / 'room.bin', parts, night=True, tops=TOPS, loud=LOUD, wide=WIDE, spots=spots, hangs=[[round(x, 3), round(z, 3), round(-y, 3), round(l, 3)] for x, y, z, l in HANGS], glows=glows, walk={'from': [.75, -7.0, .03], 'eyes': 1.56, 'far': 10.9, 'turned': turned, 'round': rounds}); say('lights', len(glows), 'hangs', len(HANGS))
# what shines back in brass and modules: all round, from beside the fire
for o in BIG.values(): o.hide_render = False
BIG['glass'].hide_render = True; p = bpy.data.objects.new('round', bpy.data.cameras.new('round')); scene.collection.objects.link(p); p.data.type = 'PANO'; p.data.panorama_type = 'EQUIRECTANGULAR'; p.rotation_euler = (math.pi / 2, 0, 0); p.location = (0, -1.3, 1.5); scene.camera = p; scene.cycles.samples = 48; scene.cycles.use_denoising = True; scene.render.film_transparent = False; scene.render.resolution_x, scene.render.resolution_y = 1024, 512; scene.view_settings.view_transform = 'Raw'
for o in layers['market']:
    if o.data.materials[0].name == 'flame': o.hide_render = False
a = bake.shot(scene, TMP / 'r.exr')[..., :3]; bake.picture(HERE_ / 'round.webp', bake.srgb(a / 4), 88); say('done')
