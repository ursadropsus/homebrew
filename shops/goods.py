"""One module as a shop shows it and as it is held in the hand: its real shape (shops/goods/<name>.bin) and its colours seen from the front (.webp).
First `devices/bodies/make.py -- <type> --only whole --to renders/shop/modules/<name>.blend`, then
    blender.exe -b --factory-startup -P shops/goods.py -- <name> [--from renders/shop/modules]
Whatever has a pattern (print, grain, worn paint) takes its colour from the picture, by where it is on the front; darker there where a knob
stands in the way of the light. Everything else has one colour, and how rough and how metallic it is, at each corner. Glass is a part of its own.
"""
import sys, tempfile
from pathlib import Path
sys.dont_write_bytecode = True; sys.path.insert(0, str(Path(__file__).resolve().parent))
from bake import *
args = sys.argv[sys.argv.index('--') + 1:]; name = args[0]; FROM = Path(args[args.index('--from') + 1] if '--from' in args else ROOT / 'renders' / 'shop' / 'modules').resolve(); OUT = ROOT / 'shops' / 'goods'; TMP = Path(tempfile.mkdtemp()) / 'a.exr'
bpy.ops.wm.read_factory_settings(use_empty=True); scene = bpy.context.scene
with bpy.data.libraries.load(str(FROM / f'{name}.blend')) as (src, dst): dst.collections = list(src.collections)
col = dst.collections[0]; scene.collection.children.link(col)
if name == 'orchestra': relief(col)
bpy.context.view_layer.update(); root = next(o for o in col.objects if o.type == 'EMPTY'); W, H, D = root['size']; things = [o for o in col.objects if o.type == 'MESH']
def looks(m):
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m.node_tree else None
    if not b: return dict(kind='flat', color=(.5, .5, .5), rough=.5, metal=0)
    v = lambda k, d=0: b.inputs[k].default_value if not b.inputs[k].is_linked else d
    coat = v('Coat Weight'); return dict(kind='glass' if v('Transmission Weight') > .3 else 'pic' if b.inputs['Base Color'].is_linked else 'flat', color=tuple(b.inputs['Base Color'].default_value)[:3], rough=float(v('Roughness', .5)) * (1 - .45 * min(1, coat)), metal=float(v('Metallic', 0)))
LOOK = {m.name: looks(m) for o in things for m in o.data.materials if m}
rows = {'pic': [], 'flat': [], 'glass': []}
for o in things:
    me = o.data
    if o.get('part') in ('hall', 'cast', 'band', 'poster') and len(me.polygons) > 60:      # small people: half as many corners do
        d = o.modifiers.new('less', 'DECIMATE'); d.ratio = .4; me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.remove(d)
    if not len(me.polygons): continue
    c = corners(me, o.matrix_world); names = [m.name if m else None for m in me.materials]
    for i, m in enumerate(names):
        if m is None: continue
        k = np.repeat((c['mat'] == i).reshape(-1, 3)[:, 0], 3)
        if k.any(): l = LOOK[m]; n = int(k.sum()); rows[l['kind']].append((c['at'][k], c['n'][k], np.tile(np.array([*srgb(np.array(l['color']))]), (n, 1)), np.tile(np.array([l['rough'], l['metal']]), (n, 1))))
# the picture: straight from the front, a little wider than the module, so that nothing at its edge falls off
wide, high = (W + 8) / 100, (H + 8) / 100; PX = 2048 if W > 500 else 1024; res = (PX, round(PX * high / wide))
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; cam.data.ortho_scale = wide if wide > high else high; cam.location = (0, 0, 30); cam.data.clip_end = 80; scene.collection.objects.link(cam); scene.camera = cam
scene.render.resolution_x, scene.render.resolution_y = res; scene.render.film_transparent = True; scene.view_settings.view_transform = 'Raw'; world = bpy.data.worlds.new('w'); scene.world = world; world.use_nodes = True; world.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1)
if rows['pic']:
    for o in things: o.visible_camera = any(m and LOOK[m.name]['kind'] == 'pic' for m in o.data.materials); o.hide_render = any(m and LOOK[m.name]['kind'] == 'glass' for m in o.data.materials)
    white = bpy.data.materials.new('white'); white.use_nodes = True; white.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.8, .8, .8, 1); white.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0
    gpu(scene, 48); scene.cycles.use_denoising = True; scene.cycles.max_bounces = 2; bpy.context.view_layer.material_override = white; shade = np.clip(shot(scene, TMP)[..., :3].mean(-1) / .8, 0, 1)
    bpy.context.view_layer.material_override = None; world.node_tree.nodes['Background'].inputs[1].default_value = 0; scene.cycles.samples = 16; scene.cycles.use_denoising = False
    for m in LOOK: shows_colour(bpy.data.materials[m])
    a = shot(scene, TMP); al = a[..., 3:]; solid = al[..., 0] > .5; rgb = np.where(al > .02, a[..., :3] / np.maximum(al, .02), a[..., :3][solid].mean(0) if solid.any() else .2)
    picture(OUT / f'{name}.webp', srgb(rgb * np.where(solid, shade ** .9, 1)[..., None]), 86)
parts = []
for kind, r in rows.items():
    if not r: continue
    at, n, color, rm = (np.concatenate([x[i] for x in r]) for i in range(4)); more = {'ink': np.concatenate([np.round(color * 255), np.round(rm[:, 1:] * 255)], 1).astype(np.uint8)}; more['ink'] = more['ink'].reshape(-1, 4); rough = np.round(rm[:, :1] * 255).astype(np.uint8)
    if kind == 'pic': e = .012; uv = np.stack([np.clip(at[:, 0], -W / 200 + e, W / 200 - e) / wide + .5, np.clip(at[:, 1], -H / 200 + e, H / 200 - e) / high + .5], 1); more['uv'] = np.round(uv * 65535).astype(np.uint16)
    parts.append(part(kind, at, n, **more, rough=np.repeat(rough, 4, 1)))
L = json.loads((BODIES / name.split('-')[0] / 'layout.json').read_text(encoding='utf-8')); s = L.get('screen') if name in ('poly', 'ensemble') else None
write(OUT / f'{name}.bin', parts, size=[W, H, D], picture=bool(rows['pic']), screen=[s[k] for k in ('x', 'y', 'w', 'h')] if s else None)
