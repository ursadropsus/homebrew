"""The workshop on the will page (will.js), as an ink drawing: Freestyle lines and the tone of a clay render turned into
hatching, the same pen as the modules' sketches (devices/bodies/make.py). Writes, next to this file:
  workshop.webp   only the ink, see-through elsewhere
  workshop.json   where the choices go in the picture (fractions of its width and height, from the top left): the heirloom on
                  the bench, the place's postcard on the pegboard, the knack's creature on the shelf; w = how wide they are there

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P instruments\\studio\\will\\make.py
"""
import bpy, json, math, tempfile
import numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
from pathlib import Path

HERE = Path(__file__).resolve().parent
W, H = 2400, 1000
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
col = scene.collection

def mat(name, grey):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (grey, grey, grey, 1); b.inputs['Roughness'].default_value = 1
    return m
WOOD, PALE, DARK, METAL, GLASS, WALL = mat('wood', .45), mat('pale', .8), mat('dark', .2), mat('metal', .55), mat('glass', .9), mat('wall', .92)

def obj(mesh_op, m, loc, scale=(1, 1, 1), rot=(0, 0, 0), **kw):
    mesh_op(location=loc, rotation=rot, **kw)
    o = bpy.context.active_object; o.scale = scale; o.data.materials.append(m)
    return o
cube = lambda m, x0, x1, y0, y1, z0, z1: obj(bpy.ops.mesh.primitive_cube_add, m, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), ((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2))
def cyl(m, x, y, z0, z1, r, n=32, rot=(0, 0, 0)):
    return obj(bpy.ops.mesh.primitive_cylinder_add, m, (x, y, (z0 + z1) / 2), rot=rot, radius=r, depth=z1 - z0, vertices=n)
def smooth(o):
    for p in o.data.polygons: p.use_smooth = True
    return o

# the room: floor and back wall run past the edges of the picture, so only where things meet is drawn
cube(WALL, -12, 12, -8, 2.05, -0.05, 0); cube(WALL, -12, 12, 2.05, 2.15, 0, 6)
# the bench: thick top, legs, a shelf under it, a drawer
cube(WOOD, -1.7, 1.7, 0.15, 1.05, 0.86, 0.94)
for x in (-1.6, 1.52):
    for y in (0.22, 0.92): cube(WOOD, x, x + 0.08, y, y + 0.08, 0, 0.86)
cube(WOOD, -1.6, 1.6, 0.25, 0.98, 0.22, 0.26)
cube(PALE, 0.7, 1.4, 0.12, 0.16, 0.66, 0.82); cube(METAL, 0.98, 1.12, 0.09, 0.12, 0.72, 0.76)
# the pegboard with its pegs and tools
cube(PALE, -1.5, 0.5, 1.96, 2.04, 1.12, 2.25)
for i in range(9):
    for j in range(5): cyl(DARK, -1.38 + i * 0.22, 1.955, 0, 0.0001, 0.012, 8, rot=(math.pi / 2, 0, 0)).location.z = 1.24 + j * 0.24
cube(DARK, -1.35, -1.31, 1.9, 1.95, 1.5, 1.95); cube(METAL, -1.42, -1.24, 1.9, 1.95, 1.93, 2.0)                 # a hammer
obj(bpy.ops.mesh.primitive_torus_add, DARK, (-0.95, 1.92, 1.78), rot=(math.pi / 2, 0, 0), major_radius=0.17, minor_radius=0.018)      # a coil of cable
obj(bpy.ops.mesh.primitive_torus_add, DARK, (-0.95, 1.92, 1.78), rot=(math.pi / 2, 0, 0), major_radius=0.13, minor_radius=0.018)
cube(PALE, 0.25, 0.3, 1.9, 1.95, 1.3, 2.1)                                                                       # a ruler
for k in range(3): obj(bpy.ops.mesh.primitive_torus_add, METAL, (0.05 + k * 0.0, 1.92, 1.95 - k * 0.0), rot=(math.pi / 2, 0, 0), major_radius=0.05, minor_radius=0.01).location.x = -0.1 + k * 0.13
# shelves on the right: brackets, boards, jars (like the creatures' glass), books and boxes
for z in (1.3, 1.78, 2.26):
    cube(WOOD, 0.85, 2.05, 1.7, 2.05, z, z + 0.04)
    for x in (0.95, 1.9): cube(DARK, x, x + 0.03, 1.95, 2.05, z - 0.16, z)
for x, h in ((0.98, 0.22), (1.18, 0.3)):
    smooth(cyl(GLASS, x, 1.86, 1.34, 1.34 + h, 0.08, 40)); smooth(obj(bpy.ops.mesh.primitive_uv_sphere_add, GLASS, (x, 1.86, 1.34 + h), radius=0.08, segments=32, ring_count=16)); cyl(WOOD, x, 1.86, 1.31, 1.34, 0.1, 40)
for i, (w, h) in enumerate(((0.05, 0.3), (0.06, 0.34), (0.04, 0.28), (0.07, 0.32), (0.05, 0.26))):
    cube([WOOD, PALE, DARK][i % 3], 0.9 + i * 0.075, 0.9 + i * 0.075 + w, 1.75, 2.0, 1.82, 1.82 + h)
cube(PALE, 0.95, 1.4, 1.72, 2.0, 2.3, 2.52); cube(WOOD, 1.55, 1.95, 1.75, 2.0, 2.3, 2.45)
# the window on the left, a plant under it on the bench
for x0, x1, z0, z1 in ((-2.75, -1.8, 1.15, 1.21), (-2.75, -1.8, 2.34, 2.4), (-2.75, -2.69, 1.15, 2.4), (-1.86, -1.8, 1.15, 2.4), (-2.3, -2.25, 1.15, 2.4), (-2.75, -1.8, 1.75, 1.79)):
    cube(WOOD, x0, x1, 1.98, 2.06, z0, z1)
cube(WOOD, -2.85, -1.7, 1.86, 2.06, 1.1, 1.15)
smooth(cyl(PALE, -1.45, 0.75, 0.94, 1.1, 0.09, 32))
for k in range(9):                    # long leaves, leaning out of the pot
    ang = k * 2.4; lean = 0.5 + 0.25 * (k % 3)
    l = obj(bpy.ops.mesh.primitive_uv_sphere_add, WOOD, (-1.45 + 0.07 * math.cos(ang), 0.75 + 0.07 * math.sin(ang), 1.2 + 0.03 * (k % 2)), radius=0.1, segments=16, ring_count=8)
    l.scale = (0.28, 0.06, 1.0); l.rotation_euler = (lean * math.sin(ang), -lean * math.cos(ang), ang); smooth(l)
# the desk lamp: a base, two arms joined at an elbow, a shade looking down at the empty spot
def rod(m, p, q, r):
    p, q = Vector(p), Vector(q); d = q - p
    o = obj(bpy.ops.mesh.primitive_cylinder_add, m, (p + q) / 2, radius=r, depth=d.length, vertices=12)
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return o
base, elbow, head = (-0.85, 0.8, 0.98), (-0.6, 0.8, 1.42), (-0.05, 0.8, 1.52)
cyl(DARK, base[0], base[1], 0.94, 0.98, 0.1)
rod(METAL, base, elbow, 0.016); rod(METAL, elbow, head, 0.016)
smooth(obj(bpy.ops.mesh.primitive_uv_sphere_add, DARK, elbow, radius=0.03, segments=16, ring_count=8))
shade = smooth(obj(bpy.ops.mesh.primitive_cone_add, DARK, (head[0] + 0.06, head[1], head[2] - 0.06), radius1=0.15, radius2=0.04, depth=0.2, vertices=40))
shade.rotation_euler = (Vector((0.3, 0, -1)) * -1).to_track_quat('Z', 'Y').to_euler()
# papers on the right of the bench, and a stool in front
for i in range(4): cube(PALE, 0.95 + i * 0.012, 1.45 + i * 0.012, 0.35 - i * 0.01, 0.75 - i * 0.01, 0.94 + i * 0.006, 0.946 + i * 0.006).rotation_euler.z = 0.05 * i - 0.08
smooth(cyl(WOOD, 1.25, -0.55, 0.6, 0.66, 0.24, 40))
for a in (0.3, 2.4, 4.5): cyl(WOOD, 1.25 + 0.16 * math.cos(a), -0.55 + 0.16 * math.sin(a), 0, 0.6, 0.02, 10)
# a cable from the bench down to the floor
cu = bpy.data.curves.new('cable', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.012; cu.bevel_resolution = 3
sp = cu.splines.new('BEZIER'); sp.bezier_points.add(2)
for p, co in zip(sp.bezier_points, ((-1.0, 0.3, 0.94), (-1.75, 0.0, 0.5), (-1.3, -0.6, 0.0))): p.co = co; p.handle_left_type = p.handle_right_type = 'AUTO'
c = bpy.data.objects.new('cable', cu); col.objects.link(c); cu.materials.append(DARK)

# where the choices go: the empty middle of the bench, the free board of the pegboard, the gap right of the books on the middle shelf
SPOTS = {'heirloom': ((0.55, 0.6, 0.94), 0.62), 'place': ((-0.75, 1.94, 1.82), 0.5), 'knack': ((1.6, 1.86, 1.82), 0.32)}

# camera, light
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); col.objects.link(cam); scene.camera = cam
cam.location = (0.6, -4.6, 2.0); cam.data.lens = 30
cam.rotation_euler = (Vector((-0.1, 1.2, 1.25)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); col.objects.link(sun); sun.data.energy = 3.5; sun.rotation_euler = (math.radians(50), math.radians(-25), math.radians(-35))
area = bpy.data.objects.new('fill', bpy.data.lights.new('fill', 'AREA')); col.objects.link(area); area.data.energy = 300; area.data.size = 4; area.location = (-3, -3, 4)
area.rotation_euler = (Vector((0, 1, 1)) - area.location).to_track_quat('-Z', 'Y').to_euler()
scene.world = bpy.data.worlds.new('room'); scene.world.use_nodes = True; scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0.35
scene.render.engine = 'CYCLES'; scene.cycles.device = 'GPU'
prefs = bpy.context.preferences.addons['cycles'].preferences
for t in ('OPTIX', 'CUDA'):
    try: prefs.compute_device_type = t; prefs.get_devices(); [setattr(d, 'use', True) for d in prefs.devices]; break
    except Exception: pass
scene.render.resolution_x, scene.render.resolution_y = W, H; scene.render.film_transparent = True
scene.view_settings.view_transform = 'Standard'
bpy.context.view_layer.update()

out = {}
for k, (at, wide) in SPOTS.items():
    a, b = world_to_camera_view(scene, cam, Vector(at)), world_to_camera_view(scene, cam, Vector(at) + Vector((wide, 0, 0)))
    out[k] = {'x': round(a.x, 4), 'y': round(1 - a.y, 4), 'w': round(b.x - a.x, 4)}
(HERE / 'workshop.json').write_text(json.dumps({'about': 'where will.js puts the choices on workshop.webp (made by make.py)', **out}, indent=1), encoding='utf-8')

TMP = Path(tempfile.mkdtemp())
def shoot(name):
    scene.render.filepath = str(TMP / f'{name}.png'); scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_mode = 'RGBA'
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(scene.render.filepath); a = np.array(img.pixels[:], np.float32).reshape(H, W, 4)[::-1]; bpy.data.images.remove(img)
    return a
# 1: lines (Freestyle over plain white)
white = bpy.data.materials.new('white'); white.use_nodes = True; N = white.node_tree.nodes; N.clear()
e = N.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (1, 1, 1, 1); white.node_tree.links.new(e.outputs[0], N.new('ShaderNodeOutputMaterial').inputs[0])
layer = scene.view_layers[0]; layer.material_override = white
scene.render.use_freestyle = True; scene.render.line_thickness_mode = 'ABSOLUTE'
layer.use_freestyle = True; fs = layer.freestyle_settings; fs.crease_angle = math.radians(128)
ls = fs.linesets[0] if len(fs.linesets) else fs.linesets.new('ink')
ls.select_by_visibility = ls.select_by_edge_types = True; ls.visibility = 'VISIBLE'
ls.select_silhouette = ls.select_border = ls.select_crease = ls.select_external_contour = True
if not ls.linestyle: ls.linestyle = bpy.data.linestyles.new('ink')
style = ls.linestyle; style.color = (0, 0, 0); style.thickness = 2.2; style.caps = 'ROUND'; style.thickness_position = 'CENTER'
pen = style.thickness_modifiers.new('pen', 'CALLIGRAPHY'); pen.orientation = math.radians(50); pen.thickness_min = 1.1; pen.thickness_max = 3.0; pen.blend = 'MIX'; pen.influence = 1
shake = style.geometry_modifiers.new('hand', 'PERLIN_NOISE_1D'); shake.frequency = 12; shake.amplitude = 0.8
scene.cycles.samples = 16
a = shoot('lines'); lum = a[..., 0] * .2126 + a[..., 1] * .7152 + a[..., 2] * .0722
lines = np.clip(a[..., 3] - lum, 0, 1)
# 2: tone, turned into hatching (darker: more lines, then crossed, then solid)
layer.material_override = None; scene.render.use_freestyle = False; scene.cycles.samples = 64
a = shoot('tone'); al = a[..., 3]
s = (a[..., 0] * .2126 + a[..., 1] * .7152 + a[..., 2] * .0722) / np.maximum(al, 1e-4)
Y, X = np.mgrid[0:H, 0:W].astype(np.float32); sp = 5.0
def hatch(along, dark):
    d = np.abs(along / sp % 1 - .5) * sp / math.sqrt(2)
    return np.clip(dark * sp * .36 - d + .5, 0, 1) * (dark > 0)
one = hatch(X + Y, np.clip((0.62 - s) / 0.42, 0, 1)); two = hatch(X - Y, np.clip((0.36 - s) / 0.28, 0, 1)); solid = np.clip((0.12 - s) / 0.06, 0, 1)
ink = np.maximum(lines, np.maximum(np.maximum(one, two), solid) * al)
# fade out towards the edges, as a drawing that stops where the pen stopped
fx = np.clip(np.minimum(X, W - X) / (W * 0.08), 0, 1); fy = np.clip(np.minimum(Y, H - Y) / (H * 0.1), 0, 1)
ink *= (fx * fy) ** 0.8
pix = np.concatenate([np.broadcast_to(np.array([.11, .105, .13], np.float32), (H, W, 3)) * ink[..., None], ink[..., None]], -1)
img = bpy.data.images.new('workshop', W, H, alpha=True); img.pixels.foreach_set(pix[::-1].ravel())
img.filepath_raw = str(HERE / 'workshop.webp'); img.file_format = 'WEBP'; img.save(quality=90)
print('workshop.webp', (HERE / 'workshop.webp').stat().st_size // 1024, 'KB', out, flush=True)
