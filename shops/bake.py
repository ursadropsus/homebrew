"""What shops share for getting out of Blender and into the page (shops/shop.view.js): shapes as small numbers, pictures, light.
A shape file (.bin) is gzip over: how long the header is (4 bytes), the header (JSON), then the numbers.
Shapes are lists of corners: at (3 × 16 bits inside `box`), n (3 × 8 bits), and whatever else a part has.
"""
import bpy, gzip, json, math, struct
import numpy as np
from mathutils import Matrix
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]; BODIES = ROOT / 'devices' / 'bodies'
TURN = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))      # Blender's space (z up) → the page's (y up)

def corners(me, m, extra=()):
    """a mesh as triangles: at, n per corner (in the space of m), which face each came from. extra: names of UV layers"""
    me.calc_loop_triangles(); n = len(me.loop_triangles); loops = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get('loops', loops)
    faces = np.empty(n, np.int32); me.loop_triangles.foreach_get('polygon_index', faces); at = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', at); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi)
    nor = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', nor); M4 = np.array(m, np.float64)
    at = at.reshape(-1, 3) @ M4[:3, :3].T + M4[:3, 3]; nor = nor.reshape(-1, 3)[loops] @ np.linalg.inv(M4[:3, :3]); nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-9)
    if np.linalg.det(M4[:3, :3]) < 0: loops = loops.reshape(-1, 3)[:, ::-1].ravel()
    mi = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', mi); out = {'at': at[vi[loops]], 'n': nor, 'face': np.repeat(faces, 3), 'mat': np.repeat(mi[faces], 3), 'vert': vi[loops]}
    for name in extra: uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[name].data.foreach_get('uv', uv); out[name] = uv.reshape(-1, 2)[loops]
    return out
def part(name, at, n, **more):
    """one part of a shape file: equal corners become one. more: arrays per corner, already small numbers (uint8 / uint16)"""
    lo, hi = at.min(0), at.max(0); span = np.maximum(hi - lo, 1e-6); cols = {'at': np.round((at - lo) / span * 65535).astype(np.uint16), 'n': np.round(np.clip(n, -1, 1) * 127).astype(np.int8), **more}
    rows = np.concatenate([c.reshape(len(at), -1).astype(np.int32) for c in cols.values()], 1); _, first, back = np.unique(rows, axis=0, return_index=True, return_inverse=True); back = back.ravel()
    order = np.argsort(first); rank = np.empty_like(order); rank[order] = np.arange(len(order)); idx = rank[back]; first = first[order]
    a, b, c = idx.reshape(-1, 3).T; idx = idx.reshape(-1, 3)[(a != b) & (b != c) & (a != c)].ravel()
    return {'name': name, 'box': [*map(float, lo), *map(float, span)], 'data': {k: v.reshape(len(at), -1)[first] for k, v in cols.items()}, 'index': idx.astype(np.uint16 if len(first) < 65536 else np.uint32)}
def write(path, parts, **more):
    blob, head = b'', {**more, 'parts': []}
    def lay(a):
        nonlocal blob
        pad = -len(blob) % 4; blob += b'\0' * pad; at = len(blob); blob += a.tobytes(); return at
    for p in parts:
        d = {k: [lay(np.pad(v, ((0, 0), (0, (-v.shape[1] * v.itemsize % 4) // v.itemsize)))), str(v.dtype), v.shape[1] + (-v.shape[1] * v.itemsize % 4) // v.itemsize] for k, v in p['data'].items()}
        head['parts'].append({'name': p['name'], 'box': p['box'], 'count': len(p['data']['at']), 'data': d, 'index': [lay(p['index']), str(p['index'].dtype), len(p['index'])]})
    h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); Path(path).write_bytes(gzip.compress(struct.pack('<I', len(h)) + h + blob, 9, mtime=0))
    print(f'{Path(path).name}: {sum(len(p["index"]) for p in parts) // 3} triangles, {Path(path).stat().st_size // 1024} KB', flush=True)

def moved(path, spots):
    """new places for the modules in a file that is there already; light and shapes stay to the last bit"""
    b = gzip.decompress(Path(path).read_bytes()); n = struct.unpack('<I', b[:4])[0]; head = json.loads(b[4:4 + n]); old = head['spots']; head['spots'] = spots
    for a, c in zip(old, spots):
        if a != c: print(c['type'], [round(c['m'][i] - a['m'][i], 3) for i in (12, 13, 14)], [k for k in c if k != 'm' and c[k] != a.get(k)], flush=True)
    h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); Path(path).write_bytes(gzip.compress(struct.pack('<I', len(h)) + h + b[4 + n:], 9, mtime=0)); print(len(old), 'spots before,', len(spots), 'now', flush=True)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def picture(path, a, quality=88):
    """a: rows (top first) × columns × 3, 0..1 as it is to be stored"""
    h, w = a.shape[:2]; img = bpy.data.images.new('out', w, h, float_buffer=False); img.colorspace_settings.name = 'Non-Color'; out = np.ones((h, w, 4), np.float32); out[..., :3] = a[::-1]
    img.pixels.foreach_set(out.ravel()); img.filepath_raw = str(path); img.file_format = 'WEBP'; img.save(quality=quality); bpy.data.images.remove(img); print(f'{Path(path).name}: {w}x{h}, {Path(path).stat().st_size // 1024} KB', flush=True)
def shot(scene, tmp):
    """renders, and gives what came out as linear light: rows (top first) × columns × 4"""
    s = scene.render; s.image_settings.file_format = 'OPEN_EXR'; s.image_settings.color_mode = 'RGBA'; s.image_settings.color_depth = '32'; s.filepath = str(tmp); bpy.ops.render.render(write_still=True, scene=scene.name)
    img = bpy.data.images.load(str(tmp)); w, h = img.size; a = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(a); bpy.data.images.remove(img); Path(tmp).unlink(); return a.reshape(h, w, 4)[::-1]
def gpu(scene, samples):
    scene.render.engine = 'CYCLES'; prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA', 'HIP'):
        try: prefs.compute_device_type = kind
        except TypeError: continue
        prefs.get_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices: d.use = d.type == kind
            scene.cycles.device = 'GPU'; break
    scene.cycles.samples = samples; scene.cycles.seed = 7
def shows_colour(m):
    """from now on the material shines with its own colour: what it looks like without any light"""
    N, K = m.node_tree.nodes, m.node_tree.links; b = next((n for n in N if n.type == 'BSDF_PRINCIPLED'), None); e = N.new('ShaderNodeEmission')
    if b:
        i = b.inputs['Base Color']
        if i.is_linked: K.new(i.links[0].from_socket, e.inputs['Color'])
        else: e.inputs['Color'].default_value = i.default_value
    for o in [n for n in N if n.type == 'OUTPUT_MATERIAL']: K.new(e.outputs[0], o.inputs[0])

def relief(col):
    """the ORCHESTRA's hall is made for one camera: things reach far out of the front. Here it becomes a relief in its window: cut to it, and nearly flat"""
    import bmesh
    L = json.loads((BODIES / 'orchestra' / 'layout.json').read_text(encoding='utf-8')); g, (w, h) = L['stage'], L['size']; x0, x1, y0, y1 = g['x'] - w / 2, g['x'] + g['w'] - w / 2, h / 2 - g['y'] - g['h'], h / 2 - g['y']
    todo = [o for o in col.objects if o.get('part') in ('hall', 'cast', 'band', 'poster')]; low = min((o.location.z + v.co.z for o in todo for v in o.data.vertices), default=0); high = max((o.location.z + v.co.z for o in todo for v in o.data.vertices), default=1)
    for o in todo:
        me = o.data = o.data.copy(); bm = bmesh.new(); bm.from_mesh(me)
        for v in bm.verts: v.co += o.location
        for at, no in (((x0 / 100, 0, 0), (-1, 0, 0)), ((x1 / 100, 0, 0), (1, 0, 0)), ((0, y0 / 100, 0), (0, -1, 0)), ((0, y1 / 100, 0), (0, 1, 0))): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=at, plane_no=no, clear_outer=True)
        for v in bm.verts: v.co.z = .006 + (v.co.z - low) / (high - low) * .5
        bm.to_mesh(me); bm.free(); o.location = (0, 0, 0)
