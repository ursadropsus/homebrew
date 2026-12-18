"""What the Blender scripts of all scenes share. A scene's make.py does `from blend import *` and describes its place:
put() things into layers, say which lamps belong to which group, then render(). Space: metres, x right, y ahead, z up.

Pictures hold light: stored as bright as they go, as the square root of the light, or dark gradients would show steps.
place.json gets how bright each one really is, the camera, and whatever else the scene's look.js wants to know.
"""
import bpy, json, math, random, sys, tempfile, time
sys.dont_write_bytecode = True
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from collections import defaultdict
from mathutils import Vector
from pathlib import Path

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
opt = lambda name, d: args[args.index('--' + name) + 1] if '--' + name in args else d
SAMPLES, SCALE = int(opt('samples', 128)), float(opt('scale', 1))
HERE = Path(sys.argv[sys.argv.index('-P') + 1]).resolve().parent
TMP = Path(tempfile.mkdtemp(prefix='scene-'))
W, H = round(2048 * SCALE), round(1296 * SCALE)        # 16:9 plus room below to scroll into
R = random.Random(5); N = np.random.default_rng(5)
T0 = time.time()
say = lambda *a: print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)
PLACE = HERE / 'place.json'
place = json.loads(PLACE.read_text()) if PLACE.exists() else {'gain': {}}
place['size'] = [2048, 1296]
only = lambda name, every: name in opt('only', every).split(',')
def finish(): PLACE.write_text(json.dumps(place, indent=1) + '\n', newline='\n'); say('done')

def save(name, light, alpha=None, clip=99.8):
    """light: linear, premultiplied, top row first"""
    top = max(float(np.percentile(light.max(-1), clip)), 1e-6)
    out = np.ones((*light.shape[:2], 4), np.float32)
    out[..., :3] = np.sqrt(np.clip(light / top, 0, 1))
    if alpha is not None:                              # stored straight; the browser premultiplies
        out[..., :3] = np.clip(out[..., :3] / np.maximum(alpha[..., None], 1e-3), 0, 1); out[..., 3] = alpha
    h, w = light.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=True); img.colorspace_settings.name = 'Non-Color'; img.alpha_mode = 'CHANNEL_PACKED'
    img.pixels.foreach_set(out[::-1].astype(np.float32).ravel())
    f = HERE / f'{name}.webp'; img.filepath_raw = str(f); img.file_format = 'WEBP'; img.save(quality=88); bpy.data.images.remove(img)
    place['gain'][name] = round(top, 5)
    say(f'{f.name} {w}x{h} {f.stat().st_size // 1024} KB, brightest {top:.4f}')

# ---------- painting ----------
def noise(w, h, cells, octaves=5, fall=0.5):
    out = np.zeros((h, w)); amp = 1; total = 0
    for o in range(octaves):
        c = cells * 2 ** o; g = N.random((int(c * h / w) + 3, c + 3))
        x, y = np.arange(w) / w * c, np.arange(h) / w * c
        i, j = x.astype(int), y.astype(int); fx, fy = x - i, (y - j)[:, None]
        fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
        a, b = g[np.ix_(j, i)], g[np.ix_(j, i + 1)]; c2, d = g[np.ix_(j + 1, i)], g[np.ix_(j + 1, i + 1)]
        out += amp * ((a * (1 - fx) + b * fx) * (1 - fy) + (c2 * (1 - fx) + d * fx) * fy); total += amp; amp *= fall
    return out / total
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

# ---------- things ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
layers, M = defaultdict(list), {}
lit = defaultdict(list)                                # group → lamps (objects) and (strength socket, strength) of things that shine
def material(name, color, rough=0.9, vary=0.0, scale=6.0, bump=0.0, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if vary or bump:
        geo, n = t.nodes.new('ShaderNodeNewGeometry'), t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 6
        t.links.new(geo.outputs['Position'], n.inputs['Vector'])
        if vary:
            mix = t.nodes.new('ShaderNodeMapRange'); mix.inputs['From Min'].default_value = 0.3; mix.inputs['From Max'].default_value = 0.7
            mix.inputs['To Min'].default_value = 1 - vary; mix.inputs['To Max'].default_value = 1 + vary
            mul = t.nodes.new('ShaderNodeVectorMath'); mul.operation = 'SCALE'; mul.inputs[0].default_value = color
            t.links.new(n.outputs[0], mix.inputs['Value']); t.links.new(mix.outputs[0], mul.inputs['Scale']); t.links.new(mul.outputs[0], b.inputs['Base Color'])
        if bump:
            k = t.nodes.new('ShaderNodeBump'); k.inputs['Strength'].default_value = bump; k.inputs['Distance'].default_value = 0.05
            t.links.new(n.outputs[0], k.inputs['Height']); t.links.new(k.outputs[0], b.inputs['Normal'])
    M[name] = m; return m
def shining(name, color, strength, group, base=(0.03, 0.02, 0.015)):
    """something that gives light itself, in the pictures of one group"""
    m = material(name, base); b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Emission Color'].default_value = (*color, 1); lit[group].append((b.inputs['Emission Strength'], strength)); return m
def mesh(name, verts, faces, mat, smooth_=False):
    """mat: a material's name, or several with their faces: faces = [(face, index)]"""
    mats = [mat] if isinstance(mat, str) else mat
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, v)) for v in verts], [], faces if isinstance(mat, str) else [f for f, _ in faces])
    for m in mats: me.materials.append(M[m])
    if not isinstance(mat, str): me.polygons.foreach_set('material_index', [i for _, i in faces])
    if smooth_: me.shade_smooth()
    return me
def put(layer, me, at=(0, 0, 0), turn=(0, 0, 0), size=1):
    o = bpy.data.objects.new(me.name, me); o.location = at; o.rotation_euler = turn; o.scale = (size,) * 3 if isinstance(size, (int, float)) else size
    scene.collection.objects.link(o); layers[layer].append(o); return o
def tube(name, a, b, r0, r1, mat, n=14, rough=0.0, caps=None):
    """a log or stick from a to b"""
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); s = d.orthogonal().normalized(); t = d.cross(s); v, f = [], []
    rings = 12
    wob = [R.uniform(1 - rough, 1 + rough) for _ in range(n)]
    for j in range(rings + 1):
        p = a.lerp(b, j / rings); r = r0 + (r1 - r0) * j / rings
        for i in range(n):
            q = 2 * math.pi * i / n; rr = r * wob[i] * R.uniform(1 - rough * .4, 1 + rough * .4); v.append(p + s * math.cos(q) * rr + t * math.sin(q) * rr)
    for j in range(rings):
        for i in range(n): f.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    f += [tuple(range(n))[::-1], tuple(range(rings * n, rings * n + n))]
    me = mesh(name, v, f, mat)
    if caps: me.materials.append(M[caps]); me.polygons[-1].material_index = me.polygons[-2].material_index = 1
    return me
BOX = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
def box(name, a, b, mat):
    return mesh(name, [(x, y, z) for z in (a[2], b[2]) for y in (a[1], b[1]) for x in (a[0], b[0])], BOX, mat)
def lathe(name, profile, mat, n=32):
    """turned around a standing axis; profile = [(radius, height)]"""
    v = [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for r, z in profile for i in range(n)]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(profile) - 1) for i in range(n)]
    return mesh(name, v, f, mat, True)
def rock(i):
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1)
    ph = [R.uniform(0, 6) for _ in range(6)]
    for q in bm.verts:
        c = q.co; c *= 1 + .13 * math.sin(c.x * 2.6 + ph[0]) + .11 * math.sin(c.y * 3.1 + ph[1]) + .09 * math.sin(c.z * 3.7 + ph[2]) + .03 * math.sin(c.x * 9 + c.y * 7 + ph[3])
    me = bpy.data.meshes.new(f'stone{i}'); bm.to_mesh(me); bm.free(); me.materials.append(M['stone']); me.shade_smooth(); return me

# ---------- light ----------
def sun(group, power, color, at, soft=.03):
    d = bpy.data.lights.new('sun', 'SUN'); d.energy = power; d.color = color; d.angle = soft
    o = bpy.data.objects.new('sun', d); o.rotation_euler = Vector(at).to_track_quat('Z', 'Y').to_euler(); scene.collection.objects.link(o); lit[group].append(o); return o
def lamp(group, at, power, color, soft=.14):
    d = bpy.data.lights.new('lamp', 'POINT'); d.energy = power; d.color = color; d.shadow_soft_size = soft
    o = bpy.data.objects.new('lamp', d); o.location = at; scene.collection.objects.link(o); lit[group].append(o); return o
world = bpy.data.worlds.new('air'); scene.world = world; world.use_nodes = True
def air(group, color, strength):
    """the light from all around"""
    b = world.node_tree.nodes['Background']; b.inputs[0].default_value = (*color, 1); lit[group].append((b.inputs[1], strength))

# ---------- camera and pictures ----------
def camera(height, pitch, lens, focus, stop, x=0):
    """pitch: degrees up"""
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); scene.collection.objects.link(cam); scene.camera = cam
    cam.location = (x, 0, height); cam.rotation_euler = (math.radians(90 + pitch), 0, 0); cam.data.lens = lens; cam.data.clip_end = 20000
    cam.data.dof.use_dof = True; cam.data.dof.focus_distance = focus; cam.data.dof.aperture_fstop = stop
    place['camera'] = {'height': height, 'pitch': round(math.radians(pitch), 5), 'lens': lens, 'x': x}
    scene.render.resolution_x, scene.render.resolution_y = W, H
    scene.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA', 'HIP'):
        try: prefs.compute_device_type = kind
        except TypeError: continue
        prefs.get_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices: d.use = d.type == kind
            scene.cycles.device = 'GPU'; say('rendering on', kind); break
    scene.cycles.samples = SAMPLES; scene.cycles.use_denoising = True; scene.cycles.seed = 7; scene.cycles.sample_clamp_indirect = 2
    scene.render.film_transparent = True; scene.render.use_persistent_data = True
    scene.render.image_settings.file_format = 'OPEN_EXR'; scene.render.image_settings.color_mode = 'RGBA'; scene.render.image_settings.color_depth = '32'
    bpy.context.view_layer.update()
def spot(p):
    """where something is in the picture, 0..1 from the top left"""
    q = world_to_camera_view(scene, scene.camera, Vector(p)); return [round(q.x, 4), round(1 - q.y, 4)]
def shoot():
    f = TMP / 'shot.exr'; scene.render.filepath = str(f); bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(str(f)); a = np.empty(W * H * 4, np.float32); img.pixels.foreach_get(a); bpy.data.images.remove(img); f.unlink()
    return a.reshape(H, W, 4)[::-1]
def render(layer, shots, clip=99.8):
    """only this layer is in the picture, the rest still throws shadows. shots = { '': [groups of light], 'a': ... }:
    the first is the layer itself, see-through; the others are light to add to it"""
    for k, group in layers.items():
        for o in group: o.visible_camera = k == layer
    for i, (name, groups) in enumerate(shots.items()):
        for group, what in lit.items():
            for w in what:
                if isinstance(w, tuple): w[0].default_value = w[1] if group in groups else 0
                else: w.hide_render = group not in groups
        a = shoot(); save(layer + (name and '-' + name), a[..., :3], None if i else a[..., 3], clip)
