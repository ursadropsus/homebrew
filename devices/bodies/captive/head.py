# The head in CAPTIVE's cage: what SINGER's might be after years in there. Gaunt, heavy brow, a plate bolted over one eye's temple, an iron collar.
#   blender -b --factory-startup -P devices/bodies/captive/head.py [-- preview]      → head.json, read by holo.js
# Units: about 1 from the middle to the crown. x to its left, y up, z towards you.
# parts: skin, eye, upper teeth, lower teeth, tongue, iron. jaw = how far a corner goes along when the jaw swings, lip = how much it belongs to the lips (+ upper, - lower)
import bpy, bmesh, json, math, sys
import numpy as np
from pathlib import Path
import openvdb
HERE = Path(__file__).parent; VOX = .022; LO = np.array([-1.15, -1.5, -1.05]); HI = np.array([1.15, 1.15, 1.1])
X, Y, Z = np.meshgrid(*[np.arange(a, b, VOX) for a, b in zip(LO, HI)], indexing='ij'); AX = np.abs(X)      # both sides at once
def ball(c, r, x=None):
    x = AX if x is None else x; r = np.broadcast_to(np.array(r, float), 3); q = [(x - c[0]) / r[0], (Y - c[1]) / r[1], (Z - c[2]) / r[2]]
    k0 = np.sqrt(sum(v * v for v in q)); k1 = np.sqrt(sum((v / s) ** 2 for v, s in zip(q, r))) + 1e-9; return k0 * (k0 - 1) / k1
def rod(a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float); d = b - a; t = np.clip(((AX - a[0]) * d[0] + (Y - a[1]) * d[1] + (Z - a[2]) * d[2]) / (d @ d), 0, 1)
    return np.sqrt((AX - a[0] - t * d[0]) ** 2 + (Y - a[1] - t * d[1]) ** 2 + (Z - a[2] - t * d[2]) ** 2) - (ra + (rb - ra) * t)
def join(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def carve(a, b, k): return -join(-a, b, k)
MOUTH = -.40; KEEP = .5
d = ball((0, .38, -.14), (.58, .68, .74))
d = join(d, ball((0, .0, .2), (.44, .6, .48)), .12)                       # the face
d = join(d, ball((0, -.45, .2), (.32, .4, .42)), .12)                  # jaw
d = join(d, rod((.37, -.28, .0), (.15, -.78, .47), .1, .1), .1)           # its edge
d = join(d, ball((0, -.78, .52), (.17, .1, .11)), .08)                    # chin
d = join(d, ball((.36, -.07, .46), (.13, .06, .14)), .07)                 # cheekbones
d = carve(d, ball((.38, -.34, .58), (.15, .2, .16)), .1)               # hollow cheeks
d = join(d, rod((.05, .17, .73), (.36, .24, .52), .062, .055), .05)       # brow
d = carve(d, ball((.2, .05, .72), (.15, .1, .2)), .05)              # eye sockets
d = join(d, rod((0, .15, .7), (0, -.13, .8), .034, .045), .05)         # nose
d = join(d, ball((.06, -.175, .73), (.042, .038, .06)), .03)
d = join(d, ball((0, -.36, .6), (.22, .13, .12)), .06)
d = join(d, ball((0, MOUTH + .05, .7), (.16, .034, .06)), .03); d = join(d, ball((0, MOUTH - .055, .68), (.135, .042, .065)), .03)      # lips
d = carve(d, ball((0, MOUTH - .01, .42), (.2, .13, .25)), .02)          # the inside of the mouth
d = carve(d, np.maximum(np.maximum(np.abs(Y - MOUTH) - .014, AX - .17), .4 - Z), .008)
d = join(d, ball((.5, .02, -.02), (.06, .12, .12)), .04)      # stumps where the ears were
for k in range(3): d = join(d, rod((.13 + .02 * k, .5 + .07 * k, .56 - .1 * k), (.0, .52 + .08 * k, .61 - .09 * k), .02, .02), .03)      # a furrowed skull
d = join(d, rod((0, -.4, -.2), (0, -1.2, -.25), .24, .27), .1)           # neck
d = join(d, ball((0, -1.5, -.25), (.95, .33, .42)), .2)                 # shoulders
d = np.maximum(d, -(Y + 1.36))
g = openvdb.FloatGrid(); g.copyFromArray(d.astype('f4')); pts, tris, quads = g.convertToPolygons(isovalue=0, adaptivity=0)
pts = pts * VOX + LO
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def add(name, v, f):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, p)) for p in v], [], [tuple(int(i) for i in q) for q in f]); me.validate(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def run(o, kind, **kw):
    m = o.modifiers.new(kind, kind)
    for k, v in kw.items(): setattr(m, k, v)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=m.name)
head = add('head', pts, [q for q in list(tris) + list(quads)])
# the face keeps more facets than the back of the head
vg = head.vertex_groups.new(name='fine')
for v in head.data.vertices:
    x, y, z = v.co; w = 1 if z > .35 and -.8 < y < .3 else .35 if z > 0 and y > -.8 else .1
    if z > .5 and abs(y - MOUTH) < .16 and abs(x) < .28: w = 1
    vg.add([v.index], 1 - KEEP * w, 'REPLACE')
run(head, 'TRIANGULATE')
n = len(head.data.polygons); run(head, 'DECIMATE', ratio=680 / n, vertex_group='fine', vertex_group_factor=1, use_symmetry=True, symmetry_axis='X', use_collapse_triangulate=True)
V, F, P = [], [], []
def take(o, part):
    base = len(V); me = o.data; me.calc_loop_triangles(); V.extend([(tuple(v.co), part) for v in me.vertices])
    for t in me.loop_triangles: F.append([base + i for i in t.vertices]); P.append(part)
take(head, 0)
def ico(name, c, r, sub, part):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1); o = bpy.context.object; o.name = name
    for v in o.data.vertices: v.co = [c[i] + v.co[i] * r[i] for i in range(3)]
    take(o, part)
for s in (-1, 1): ico('eye', (s * .2, .05, .53), (.07, .06, .08), 1, 1)
for up in (1, 0):                                                       # two rows of teeth, one box each
    for i in range(-3, 4):
        a = i * .24; x, z = .165 * math.sin(a), .47 + .15 * math.cos(a); w, h = .019, .038; y = MOUTH + (.034 if up else -.044)
        c, s = math.cos(a), math.sin(a); v = [(x + dx * c + dz * s, y + dy, z - dx * s + dz * c) for dx in (-w, w) for dy in (-h, h) for dz in (-.012, .012)]
        take(add('tooth', v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]), 2 if up else 3)
# iron: a collar of eight blocks, a plate over one temple, bolts
def slab(c, u, v, w, half):
    c, u, v, w = [np.array(q, float) for q in (c, u, v, w)]; u, v, w = [q / np.linalg.norm(q) for q in (u, v, w)]; q = [tuple(c + u * a * half[0] + v * b * half[1] + w * e * half[2]) for a in (-1, 1) for b in (-1, 1) for e in (-1, 1)]
    take(add('iron', q, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]), 5)
for i in range(10):
    a = math.tau * i / 10; slab((.42 * math.sin(a), -.98, -.2 + .42 * math.cos(a)), (math.cos(a), 0, -math.sin(a)), (0, 1, 0), (math.sin(a), 0, math.cos(a)), (.125, .075, .04))
slab((0, -1.02, .27), (1, 0, 0), (0, 1, 0), (0, 0, 1), (.05, .12, .05))
slab((.45, .36, .42), (.75, 0, -.66), (-.2, 1, 0), (.66, .25, .75), (.15, .17, .025))
for x, y, z in ((.38, .47, .5), (.5, .25, .44)): slab((x, y, z), (.75, 0, -.66), (0, 1, 0), (.66, .2, .75), (.025, .025, .04))
ico('tongue', (0, MOUTH - .1, .36), (.115, .055, .22), 2, 4)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
out = []
for (x, y, z), part in V:
    jaw = lip = 0
    if part in (3, 4): jaw = 1
    elif part == 0:
        # the line from the corner of the mouth to the ear: what lies under it swings along
        inner = step(.42, .3, abs(x)) * step(.2, .36, z); line = MOUTH + .4 * step(.62, -.1, z)
        jaw = (step(0, -.01, y - MOUTH) if abs(x) < .185 and z > .3 else step(.1, -.16, y - line)) * step(-.25, .12, z) * step(-1.0, -.72, y)
        if z > .58 and abs(x) < .24 and abs(y - MOUTH) < .13: lip = (1 if y > MOUTH else -1) * step(.26, .16, abs(x))
    out += [round(x, 3), round(y, 3), round(z, 3), round(jaw, 2), round(lip, 2)]
(HERE / 'head.json').write_text(json.dumps({'about': 'made by head.py: corners [x, y, z, jaw, lip], facets [a, b, c, part]', 'v': out, 'f': [i for f, p in zip(F, P) for i in (*f, p)]}, separators=(',', ':')), newline='\n')
print('HEAD', len(V), 'corners', len(F), 'facets', (HERE / 'head.json').stat().st_size, 'bytes; mouth corners', sum(1 for i in range(4, len(out), 5) if out[i]))
if '--' in sys.argv:
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x = sc.render.resolution_y = 420; sh = sc.display.shading; sh.light = 'STUDIO'; sh.show_cavity = True; sh.show_backface_culling = False
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2.8
    from mathutils import Matrix, Vector
    for i, a in enumerate((0, 35, 90)):
        q = Vector((math.sin(math.radians(a)), 0, math.cos(math.radians(a)))); up = Vector((0, 1, 0)); m = Matrix((up.cross(q), up, q)).transposed().to_4x4(); m.translation = q * 6 + Vector((0, -.15, 0)); cam.matrix_world = m
        sc.render.filepath = sys.argv[-1] + f'{i}.png'; bpy.ops.render.render(write_still=True)
