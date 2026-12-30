# The cabin of SWARM's full view (../swarm.view.js): a small, old ship, seen by whoever sits in it. Blender: blender -b -P devices/bodies/swarm/cockpit.py -- [--size 1920] [--samples 160] [--only cabin,sun-l,fuel,...] [--look]
# What it writes to cabin/: cabin.webp (the cabin in the faint light from outside, see-through where the window is), sun-l, sun-m, sun-r (the sun standing left, in front, right)
# and one per lamp, all in grey (the page packs three into a picture, gives them their colours and has them blink; packed in the file, the lossy format would smear one lamp into the next), cabin.json (where window, screen and lamps are in the picture, 0..1, y down).
# --look: only a small picture with everything on, for looking at it. Metres; the eye is at 0, looks along +y, z is up.
import bpy, bmesh, sys, math, json, random, tempfile, os
from pathlib import Path
from mathutils import Matrix, Vector
HERE = Path(__file__).resolve().parent; OUT = HERE / 'cabin'; args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda n, d: args[args.index(n) + 1] if n in args else d
SIZE, SAMPLES, ONLY, LOOK = int(opt('--size', 1920)), int(opt('--samples', 96)), opt('--only', ''), '--look' in args
R = random.Random(12); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; COL = S.collection
def lin(h): return [((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5)] + [1]
def mat(name, color, rough=.5, metal=0., worn=None, bump=.0, scale=60):
    m = bpy.data.materials.new(name); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; b.inputs['Base Color'].default_value = lin(color); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if worn:      # paint rubbed off at the edges, and dirt
        g, r, n, mx, n2, mul = (N.new('ShaderNode' + k) for k in ('NewGeometry', 'ValToRGB', 'TexNoise', 'Mix', 'TexNoise', 'Math')); r.color_ramp.elements[0].position = .515; r.color_ramp.elements[1].position = .56; n.inputs['Scale'].default_value = 38; n.inputs['Detail'].default_value = 9
        mul.operation = 'MULTIPLY'; mul.use_clamp = True; K.new(g.outputs['Pointiness'], r.inputs[0]); K.new(r.outputs[0], mul.inputs[0]); ra = N.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position = .5; ra.color_ramp.elements[1].position = .6; K.new(n.outputs[0], ra.inputs[0]); K.new(ra.outputs[0], mul.inputs[1])
        mx.data_type = 'RGBA'; mx.inputs[6].default_value = lin(color); mx.inputs[7].default_value = lin(worn); K.new(mul.outputs[0], mx.inputs[0]); dirt = N.new('ShaderNodeMix'); dirt.data_type = 'RGBA'; dirt.blend_type = 'MULTIPLY'; dirt.inputs[0].default_value = .6; n2.inputs['Scale'].default_value = 7; n2.inputs['Detail'].default_value = 8; rd = N.new('ShaderNodeValToRGB'); rd.color_ramp.elements[0].position = .3; rd.color_ramp.elements[0].color = (.72, .70, .67, 1); rd.color_ramp.elements[1].position = .62
        K.new(n2.outputs[0], rd.inputs[0]); K.new(mx.outputs[2], dirt.inputs[6]); K.new(rd.outputs[0], dirt.inputs[7]); K.new(dirt.outputs[2], b.inputs['Base Color']); K.new(mul.outputs[0], b.inputs['Metallic'])
    if bump: n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale * 6; n.inputs['Detail'].default_value = 6; q = N.new('ShaderNodeBump'); q.inputs['Strength'].default_value = bump; q.inputs['Distance'].default_value = .002; K.new(n.outputs[0], q.inputs['Height']); K.new(q.outputs[0], b.inputs['Normal'])
    return m
def lamp(name, dim='#2a1512'):
    m = mat(name, dim, .28); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (1, 1, 1, 1); b.inputs['Emission Strength'].default_value = 0; return m
M = dict(paint=mat('paint', '#4b5450', .55, 0, '#a7a49a', .25), frame=mat('frame', '#343a3a', .5, 0, '#b0aca0', .3), dash=mat('dash', '#23272a', .62, 0, None, .35), black=mat('black', '#0b0c0d', .5, 0, None, .2), rubber=mat('rubber', '#121212', .85, 0, None, .4), steel=mat('steel', '#8b8d8c', .33, 1., None, .15), ivory=mat('ivory', '#cbc3ac', .5), red=mat('red', '#7c1f16', .45, 0, '#a7a49a'), yellow=mat('yellow', '#a27a1d', .5, 0, '#6b675c'), white=mat('white', '#b9b6a8', .7), glass=mat('dialglass', '#0d1112', .08), cloth=mat('cloth', '#3c3228', .95, 0, None, .6, 90), paper=mat('paper', '#d8cfb6', .8), sea=mat('sea', '#2e6f86', .8), sun=mat('sundisc', '#e2a23a', .8), tape=mat('tape', '#b9a56a', .6))
def obj(name, bm, m, at=None, smooth=False, bevel=0, seg=2):
    me = bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.materials.append(M.get(m, None) or bpy.data.materials[m]); o = bpy.data.objects.new(name, me); COL.objects.link(o)
    if at is not None: o.matrix_world = at
    if smooth: [setattr(p, 'use_smooth', True) for p in me.polygons]
    if bevel: q = o.modifiers.new('b', 'BEVEL'); q.width = bevel; q.segments = seg; q.limit_method = 'ANGLE'; q.angle_limit = .6
    return o
def box(w, h, d, m, at, bevel=.002, name='box'): bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((w, h, d, 1))); return obj(name, bm, m, at, bevel=bevel)
def cyl(r, d, m, at, r2=None, n=40, bevel=.0008, name='cyl'): bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=d); o = obj(name, bm, m, at, bevel=bevel); [setattr(p, 'use_smooth', len(p.vertices) == 4) for p in o.data.polygons]; return o
def tube(pts, r, m, name='tube'):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 5; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = 4; s.resolution_u = 12
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    c.materials.append(M[m]); o = bpy.data.objects.new(name, c); COL.objects.link(o); return o
FONT = bpy.data.fonts.load(str(HERE.parent.parent / 'makers' / 'depot-label.ttf'))
def text(s, h, m, at, wide=None, up=.0004):
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.font = FONT; c.size = h; c.align_x = c.align_y = 'CENTER'; c.extrude = up; c.materials.append(M.get(m) or bpy.data.materials[m]); o = bpy.data.objects.new('t', c); COL.objects.link(o); o.matrix_world = at; bpy.context.view_layer.update(); w = o.dimensions.x
    if wide and w > wide: o.matrix_world = at @ Matrix.Diagonal((wide / w, 1, 1, 1))
    return o
T = Matrix.Translation

# ---------- the window: a wide pane, narrower at the top, in a thick frame ----------
WIN, PANE_Y = [(-.70, -.142), (.70, -.142), (.61, .322), (-.61, .322)], 1.0
def rounded(pts, r, n=10):
    out = []
    for i, p in enumerate(pts):
        a, b, c = Vector(pts[i - 1]), Vector(p), Vector(pts[(i + 1) % len(pts)]); u, v = (a - b).normalized(), (c - b).normalized(); ang = u.angle(v); cut = r / math.tan(ang / 2); s, e = b + u * cut, b + v * cut
        for k in range(n + 1): t = k / n; out.append(tuple((1 - t) ** 2 * s + 2 * t * (1 - t) * b + t * t * e))
    return out
def grown(pts, d): c = Vector((sum(p[0] for p in pts) / 4, sum(p[1] for p in pts) / 4)); return [(p[0] + math.copysign(d, p[0] - c[0]), p[1] + math.copysign(d, p[1] - c[1])) for p in pts]
def collar(rings, m, name, bevel=.004):      # rings: (outline, y); one wall from each to the next
    bm = bmesh.new(); vs = [[bm.verts.new((x, y, z)) for x, z in o] for o, y in rings]; n = len(vs[0])
    for a, b in zip(vs, vs[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    return obj(name, bm, m, bevel=bevel, seg=3)
o = lambda d, r=.07: rounded(grown(WIN, d), max(.02, r + d))
collar([(o(-.004), 1.05), (o(-.004), .985), (o(.012), .978)], 'rubber', 'seal', .002); collar([(o(.010), 1.0), (o(.010), .965), (o(.052), .945), (o(.058), .955), (o(.09), .955)], 'frame', 'frame'); collar([(o(.085), .958), (o(.10), .90), (o(.17), .86), (o(.6), .30), (o(.95), -.3)], 'paint', 'hull')
edge = o(.031); per = len(edge); far = 0
for i in range(per):      # bolts round it
    a, b = Vector(edge[i]), Vector(edge[(i + 1) % per]); L = (b - a).length
    while far < L: p = a + (b - a) * (far / L); cyl(.0062, .006, 'steel', T((p[0], .951, p[1])) @ Matrix.Rotation(math.pi / 2, 4, 'X'), n=6, bevel=.001); far += .066
    far -= L
for s in (-1, 1):         # ribs and a handle on either side, pipes along the walls
    for k in range(3): y = .80 - k * .17; box(.03, .035, .95, 'frame', T((s * (.80 + .10 * k), y, .05)) @ Matrix.Rotation(s * .16, 4, 'Y'), .005)
    tube([(s * .722, .90, -.05), (s * .715, .845, -.045), (s * .712, .835, 0), (s * .70, .835, .09), (s * .695, .845, .135), (s * .69, .90, .14)], .0095, 'yellow', 'handle')
    for k, r in enumerate((.011, .007, .007)): tube([(s * (.78 + .022 * k), .93, .45), (s * (.795 + .022 * k), .86, .2), (s * (.83 + .022 * k), .82, -.05), (s * (.86 + .02 * k), .78, -.4)], r, ('rubber', 'steel', 'red')[k], 'pipe')

# ---------- the dashboard: a slope under the window. dash(u, v): u across, v down it from its upper edge ----------
A, B = Vector((0, .925, -.176)), Vector((0, .70, -.362)); DOWN = (B - A).normalized(); UP = Vector((1, 0, 0)).cross(-DOWN).normalized(); UP = UP if UP.z > 0 else -UP
def dash(u, v, h=0, turn=0): p = A + DOWN * v + Vector((u, 0, 0)) + UP * h; X = Vector((1, 0, 0)); Y = -DOWN; m = Matrix((X, Y, X.cross(Y))).transposed().to_4x4(); m.translation = p; return m @ Matrix.Rotation(turn, 4, 'Z')
box(1.9, .42, .03, 'dash', dash(0, .19, -.017), .006, 'dashboard'); box(1.9, .05, .055, 'black', T((0, .925, -.182)), .012, 'glareshield')
LAMPS = [('fuel', 'NO THRUSTER FUEL', 0, .056, .36, .062, '#3a0f0a'), ('signal', 'NO SIGNAL', -.216, .118, .134, .036, '#33240a'), ('near', 'PROXIMITY', -.072, .118, .134, .036, '#33240a'), ('hull', 'HULL', .072, .118, .134, .036, '#33240a'), ('press', 'CABIN PRESSURE', .216, .118, .134, .036, '#3a0f0a'),
  ('oxy', 'OXYGEN', -.216, .166, .134, .036, '#3a0f0a'), ('cold', 'TEMPERATURE', -.072, .166, .134, .036, '#0c2430'), ('glass', 'WINDSHIELD', .072, .166, .134, .036, '#3a0f0a'), ('suit', 'NO SUIT DETECTED', .216, .166, .134, .036, '#33240a')]
box(.60, .185, .012, 'black', dash(0, .111, .002), .004, 'annunciator'); NAMES = []; WHERE = {}
for id, words, u, v, w, h, dim in LAMPS:
    lamp('L' + id, dim); NAMES.append(id); box(w + .008, h + .008, .012, 'steel' if id == 'fuel' else 'frame', dash(u, v, .006), .002); box(w, h, .012, 'L' + id, dash(u, v, .0085), .0025); text(words, h * (.62 if id == 'fuel' else .40), 'black', dash(u, v, .0149), w * .9); WHERE[id] = [dash(u + a * w / 2, v + b * h / 2, .015).translation for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
lamp('Lalarm', '#3a0f0a'); NAMES.append('alarm'); WHERE['alarm'] = []
for u in (-.262, .262): cyl(.030, .012, 'steel', dash(u, .056, .004)); cyl(.024, .016, 'Lalarm', dash(u, .056, .010), .021, bevel=.003); WHERE['alarm'].append(dash(u, .056, .015).translation)
# the screen on the left
lamp('Lscreen', '#07110c'); NAMES += ['beacon', 'screen']; box(.29, .19, .03, 'dash', dash(-.485, .108, .012), .008); box(.262, .162, .006, 'black', dash(-.485, .108, .0275), .006); box(.246, .146, .002, 'Lscreen', dash(-.485, .108, .0308), 0); SCREEN = [dash(-.485 + a * .123, .108 + b * .073, .032).translation for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
for k in range(6): box(.017, .010, .008, 'ivory' if k != 4 else 'red', dash(-.585 + k * .04, .222, .005), .0015)
# dials on the right: all at nothing
for k, (u, v, r, name, deg) in enumerate(((.385, .072, .042, 'FUEL', 128), (.492, .072, .042, 'THRUST', 128), (.440, .160, .036, 'OXYGEN', 70), (.545, .160, .036, 'HOURS', 104))):
    cyl(r + .008, .014, 'steel', dash(u, v, .006), bevel=.002); cyl(r, .002, 'glass', dash(u, v, .0136), bevel=0)
    for j in range(11): a = math.radians(130 - 26 * j); box(.0016 if j else .003, r * .2, .0008, 'ivory' if j > 1 else 'red', dash(u + math.sin(-a) * r * .83, v - math.cos(a) * r * .83, .0148, a), 0)
    a = math.radians(deg); box(.0022, r * .82, .0012, 'red', dash(u + math.sin(-a) * r * .36, v - math.cos(a) * r * .36, .0165, a), 0); cyl(.0055, .004, 'black', dash(u, v, .0165)); text(name, .0085, 'ivory', dash(u, v + r * .55, .0148))
# switches wherever a hand gets to
def toggle(m, up): cyl(.0072, .004, 'steel', m, n=6); q = m @ Matrix.Rotation(.45 if up else -.45, 4, 'X'); cyl(.0022, .022, 'steel', q @ T((0, 0, .012)), .0032, 16)
for k in range(9): toggle(dash(-.29 + k * .0725, .232, .002), R.random() < .3); text(R.choice(['PUMP A', 'PUMP B', 'BUS 1', 'BUS 2', 'VENT', 'AUX', 'HEAT', 'LAMP', 'COMMS']), .0072, 'white', dash(-.29 + k * .0725, .212, -.001))
for k in range(4): u = .645 + .045 * (k % 2); v = .05 + .05 * (k // 2); cyl(.014, .016, 'black', dash(u, v, .008), .012, 24); box(.002, .010, .001, 'white', dash(u, v, .0165, R.uniform(-2, 2)) @ T((0, .006, 0)), 0)
for u, v in ((-.655, .03), (-.655, .19), (.62, .03), (.62, .19), (-.32, .015), (.32, .015)): cyl(.005, .003, 'steel', dash(u, v, -.001), n=6)
box(.07, .11, .02, 'red', dash(.668, .17, .008), .004); text('EJECT', .017, 'white', dash(.668, .15, .0186)); box(.05, .035, .012, 'yellow', dash(.668, .185, .018), .003); text('REMOVED', .010, 'black', dash(.668, .185, .0245))
# overhead: a strip of switches, the red dome, cables hanging a little
OVER = lambda u, v=0, h=0: T((u, .87 - v, .432 + v * .42 - h)) @ Matrix.Rotation(math.pi + .4, 4, 'X')
box(1.15, .16, .03, 'dash', OVER(0, .05, -.012), .005); box(.20, .10, .02, 'frame', OVER(0, .025, 0), .004)
for k in range(22):
    u = -.54 + k * .0515
    if abs(u) > .11: toggle(OVER(u, .012, .006), R.random() < .5); box(.02, .006, .002, 'white', OVER(u, -.012, .005), 0)
lamp('Lbeacon', '#4a0f0a'); cyl(.040, .012, 'steel', OVER(0, .0, .014)); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=.03); obj('dome', bm, 'Lbeacon', OVER(0, .0, .018) @ Matrix.Diagonal((1, 1, .8, 1)), True); WHERE['beacon'] = [OVER(0, 0, .04).translation]
for k in range(3): tube([(-.5 + .02 * k, .80, .46), (-.42 + .03 * k, .82, .392 - .010 * k), (-.30 + .05 * k, .83, .385 - .012 * k), (-.2 + .03 * k, .82, .46)], .0045, ('rubber', 'red', 'rubber')[k])
# somebody lived here: a photograph taped to the frame, and a note
def photo(at): box(.075, .058, .0006, 'paper', at, 0); box(.066, .026, .0004, 'sea', at @ T((0, -.007, .0006)), 0); box(.066, .021, .0004, 'cloth', at @ T((0, .0165, .0005)), 0); cyl(.0085, .0004, 'sun', at @ T((.012, .010, .0009)), bevel=0); box(.03, .012, .0005, 'tape', at @ T((0, .031, .001)) @ Matrix.Rotation(.12, 4, 'Z'), 0)
photo(T((-.60, .935, .352)) @ Matrix.Rotation(math.pi / 2 + .1, 4, 'X') @ Matrix.Rotation(-.09, 4, 'Z'))

# ---------- eye, lights ----------
cam = bpy.data.objects.new('eye', bpy.data.cameras.new('eye')); COL.objects.link(cam); S.camera = cam; cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.angle = math.radians(76); cam.data.clip_start = .01
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
def area(at, to, size, power, color=(1, 1, 1)): d = bpy.data.lights.new('a', 'AREA'); d.size = size; d.energy = power; d.color = color; q = bpy.data.objects.new('a', d); q.location = at; q.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); COL.objects.link(q); q.visible_camera = False; return q
FILL = [area((0, 3.2, 1.1), (0, .4, -.2), 2.6, 110, (.55, .72, 1)), area((0, -.5, .8), (0, .9, -.1), 1.2, 4.5, (.7, .8, 1))]
def sunlight(x): d = bpy.data.lights.new('sun', 'SUN'); d.energy = 5; d.angle = .012; q = bpy.data.objects.new('sun', d); q.rotation_euler = Vector((-x, -1, -.52)).to_track_quat('-Z', 'Y').to_euler(); COL.objects.link(q); return q
SUNS = [sunlight(x) for x in (-1.1, 0, 1.1)]
POWER = dict(fuel=5, alarm=16, beacon=170, screen=1.6)
def only(fill=0, sun=None, on=()):
    for q in FILL: q.hide_render = not fill
    for i, q in enumerate(SUNS): q.hide_render = sun != i and sun != 'all'
    for n in NAMES: bpy.data.materials['L' + n].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = POWER.get(n, 4) if n in on else 0
S.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA'):
    try: p.compute_device_type = kind; p.get_devices(); [setattr(d, 'use', d.type == kind) for d in p.devices]; S.cycles.device = 'GPU'; break
    except Exception: pass
S.cycles.samples = 48 if LOOK else SAMPLES; S.cycles.use_denoising = True; S.cycles.max_bounces = 6; S.cycles.sample_clamp_indirect = 4; S.render.film_transparent = True; S.render.resolution_x = 1280 if LOOK else SIZE; S.render.resolution_y = S.render.resolution_x * 9 // 16; S.view_settings.view_transform = 'Standard'; S.render.use_persistent_data = True; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
from bpy_extras.object_utils import world_to_camera_view as see
bpy.context.view_layer.update(); at = lambda p: [round(see(S, cam, Vector(p))[0], 5), round(1 - see(S, cam, Vector(p))[1], 5)]; OUT.mkdir(exist_ok=True)
json.dump(dict(about='made by ../cockpit.py: places in the picture, 0..1, y down', aspect=16 / 9, angle=76, window=[at((x, PANE_Y, z)) for x, z in (WIN[3], WIN[2], WIN[1], WIN[0])], screen=[at(q) for q in SCREEN], lamps=NAMES, at={k: [at(q) for q in v] for k, v in WHERE.items()}), open(OUT / 'cabin.json', 'w', newline='\n'))
import numpy as np
def shoot():
    f = os.path.join(tempfile.mkdtemp(), 's.png'); S.render.filepath = f; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(f); im.colorspace_settings.name = 'Non-Color'; a = np.empty(im.size[0] * im.size[1] * 4, 'f4'); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], 4); bpy.data.images.remove(im); return a
def save(name, a, q=88):
    im = bpy.data.images.new(name, a.shape[1], a.shape[0], alpha=True); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; im.pixels.foreach_set(a.astype('f4').ravel()); S.render.image_settings.file_format = 'WEBP'; S.render.image_settings.quality = q; im.filepath_raw = str(OUT / (name + '.webp')); im.file_format = 'WEBP'; im.save(quality=q); S.render.image_settings.file_format = 'PNG'; print('SAVED', name, os.path.getsize(OUT / (name + '.webp')) // 1024, 'KB', flush=True)
want = lambda n: not ONLY or n in ONLY.split(',')
if LOOK:
    only(1, 0, NAMES); S.render.filepath = opt('--look', 'look.png'); bpy.ops.render.render(write_still=True); print('LOOKED')
else:
    if want('cabin'): only(1); save('cabin', shoot())
    grey = lambda a: a[..., :3].max(-1); three = lambda l: np.dstack([*l, np.ones_like(l[0])])
    for i, n in enumerate(('sun-l', 'sun-m', 'sun-r')):
        if want(n): only(0, i); a = shoot(); save(n, three([grey(a)] * 3))
    for n in NAMES:
        if want(n): only(on=[n]); a = shoot(); save(n, three([grey(a)] * 3), 90)
