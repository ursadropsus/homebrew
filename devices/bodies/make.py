"""Builds the body of a module in Blender. Everything bodies have in common is here; a module's own folder
says what is special about it: layout.json (positions, sizes, colours, print) and parts.py (its own shapes).
Writes into that folder:
  shapes.glb         the shapes: knobs, footswitch and lamp are drawn live from these
  body.webp          the picture of everything that doesn't move, with its shadow

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\blender.exe -b --factory-startup -P devices\\bodies\\make.py -- delay [options]
      --samples 128    render quality      --only body,glb    which ones; for DELAY in lab/pedal.html also knobs,switch,glow
      --scale 2        picture pixels per CSS pixel
      --only thumb --cut   the same, larger and without the wall's shadow: thumb-cut.webp, for the opening screen
      --only thumb     the whole module, knobs and all, as the small picture in the module list (thumb.webp)
      --only icon      the close-up in the module list (icon.webp), as icons.py says; on its own, not together with others
      --only extras    the layout's "extras": parts with a picture of their own, because the page moves them
      --only pieces    the layout's "pieces": the body taken apart, every piece alone, all on one sheet (pieces.webp + pieces.json), for a page that puts it together
      --variant 0      which of the layout's "variants" (other paint): writes body-0.webp and so on
      --only lit       the MIXING DESK under one lamp at a time: light-*.webp
      --only relief    what a scene's light has to know about the front: which way it faces, how shiny, how high (relief.webp)
      --only whole     the whole module as it is in 3D, knobs and all, for a shop or a closer look: --to some.blend, a collection by the module's name
      --only sketch    the whole module as an ink drawing (sketch.webp: only the ink, see-through elsewhere), for the book and manual

parts.py runs inside this script: it adds its shapes with part() and places them in assemble() with put().

Space: 1 Blender unit = 100 px, x right, y up, z towards the viewer; the front is z = 0.
The shifted view: a parallel camera at a slight angle, then the picture is straightened so the front is
exactly flat again (shoot() below). Light stays right, and the result is the same at any position.
"""
import bpy, json, math, sys, tempfile, time
sys.dont_write_bytecode = True
import numpy as np
from mathutils import Matrix, Vector
from pathlib import Path

args = sys.argv[sys.argv.index('--') + 1:]
HERE = Path(__file__).resolve().parent / args[0]
L = json.loads((HERE / 'layout.json').read_text(encoding='utf-8'))
opt = lambda name, d: args[args.index('--' + name) + 1] if '--' + name in args else d
SAMPLES, SCALE = int(opt('samples', 128)), float(opt('scale', 2))
ONLY = set(opt('only', 'body,glb,extras').split(','))
if ONLY & {'icon', 'whole'}: ONLY |= {'thumb'}      # everything stands where it does in the whole picture
if 'icon' in ONLY: ONLY = {'icon', 'thumb'}
LAB = HERE.parents[2] / 'lab' / 'pedal' / 'img'
TMP = Path(tempfile.mkdtemp(prefix='body-'))
W, H = L['size']; D = L['depth']; U = 0.01
COL = L['colors']
sys.path.insert(0, str(HERE.parents[2] / 'tools'))
import lettering
MAKER = lettering.makers()[L['maker']]
MAKER['colors'].update(L.get('inks', {}))
VARIANT = int(opt('variant', 0)) if 'variants' in L else None
if VARIANT is not None: COL['paint'] = L['variants'][VARIANT]['paint']; MAKER['colors'].update(L['variants'][VARIANT]['inks'])

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
T0 = time.time()
say = lambda *a: print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)

# ---------- shapes: every part is a stack of outlines, joined up and closed at the top ----------
def rounded(w, h, r, inset=0, n=10):
    w, h, r = w - 2 * inset, h - 2 * inset, max(0.5, r - inset)
    pts = []
    for cx, cy, a0 in ((w/2 - r, h/2 - r, 0), (-w/2 + r, h/2 - r, 90), (-w/2 + r, -h/2 + r, 180), (w/2 - r, -h/2 + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts
def circle(r, n=64):
    return [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n)) for i in range(n)]
def hexagon(r, n=8):                # 6 flats, with extra points so it shades well
    c = [(r * math.cos(math.pi * k / 3), r * math.sin(math.pi * k / 3)) for k in range(7)]
    return [(c[k][0] + (c[k+1][0] - c[k][0]) * i / n, c[k][1] + (c[k+1][1] - c[k][1]) * i / n) for k in range(6) for i in range(n)]
def fluted(r, depth, flutes=14, n=224):
    out = []
    for i in range(n):
        a = 2 * math.pi * i / n
        q = r - depth * (0.5 - 0.5 * math.cos(flutes * a)) ** 2
        out.append((q * math.cos(a), q * math.sin(a)))
    return out
def edge(outline_at, z0, z1, b, steps=5):
    """rings from z0 up to z1 with a rounded top edge of size b; outline_at(inset)"""
    rings = [(outline_at(0), z0), (outline_at(0), z1 - b)]
    for i in range(1, steps + 1):
        a = math.pi / 2 * i / steps
        rings.append((outline_at(b * (1 - math.cos(a))), z1 - b + b * math.sin(a)))
    rings.append((outline_at(b + 0.6), z1))       # keeps the soft shading off the flat top
    return rings
def loft(name, rings, mat, smooth=38, cap=True):
    verts, faces, n = [], [], len(rings[0][0])
    for pts, z in rings:
        verts += [(x * U, y * U, z * U) for x, y in pts]
    for k in range(len(rings) - 1):
        for i in range(n):
            j = (i + 1) % n
            faces.append((k*n + i, k*n + j, (k+1)*n + j, (k+1)*n + i))
    if cap: faces.append(tuple((len(rings) - 1) * n + i for i in range(n)))
    return mesh(name, verts, faces, mat, smooth)
def mesh(name, verts, faces, mat, smooth=38):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.materials.append(mat)
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(smooth))
    me.update()
    return me
def box(name, x0, x1, y0, y1, z0, z1, mat):
    v = [(x*U, y*U, z*U) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
    return mesh(name, v, [(0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7), (4,5,6,7)], mat, 10)

def frame(name, w, h, r, t, z, b, mat):
    """a raised rim of thickness t around an opening"""
    return loft(name, [(rounded(w, h, r, i), y) for i, y in ((0, 0), (0, z - b), (b, z), (t - b, z), (t, z - b), (t, 0))], mat, 30, cap=False)
def raised(name, polys, z, b, mat):
    """letters that stand up from the front, from outlines in px (y up; holes run the other way round)"""
    groups = []
    for q in polys:
        if lettering.area(q) < 0 and groups: groups[-1].append(q)
        else: groups.append([q])
    out = []
    for i, g in enumerate(groups):                 # one solid per stroke; they may overlap, so each is a hair higher
        cu = bpy.data.curves.new(f'{name}{i}', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'FRONT'
        for q in g:
            s = cu.splines.new('POLY'); s.points.add(len(q) - 1); s.use_cyclic_u = True
            for pt, (x, y) in zip(s.points, q): pt.co = (x * U, y * U, 0, 1)
        cu.extrude = (z / 2 + i * .02) * U; cu.bevel_depth = b * U; cu.offset = -b * U; cu.bevel_resolution = 2
        o = bpy.data.objects.new(cu.name, cu); scene.collection.objects.link(o)
        me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
        me.transform(Matrix.Translation((0, 0, z / 2 * U))); me.materials.clear(); me.materials.append(mat); out.append(me)
    return out

# ---------- materials ----------
def linear(hexcol):
    c = [int(hexcol[i:i+2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1,)
def material(name, color, rough=0.4, metal=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    if not m.node_tree: m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = linear(color)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = 0.12
    return m
M = {
    'paint': material('paint', COL['paint'], 0.42, 0, 0.35),
    'metal': material('metal', COL['metal'], 0.2, 1),
    'satin': material('satin', COL['metal'], 0.38, 1),
    'black': material('black', '#0b0b0e', 0.3, 0, 0.5),
    'mark':  material('mark', '#ffffff', 0.5),
    'markdark': material('markdark', '#2a2833', 0.5),
    'lamp':  material('lamp', COL.get('glass', '#5a2a12'), 0.12, 0, 1),
}
for c in {k['color'] for k in L['knobs'] + L.get('toggles', []) + L.get('pushes', []) if 'color' in k}: M[c] = material(c, COL[c], *L.get('finish', {}).get(c, (0.36, 0, 0.3)))

def printed():
    """what is printed on the front (layout.json, "print") as a picture: how much of each ink is where"""
    k, fine = 8, 2; w, h = W * k, H * k; out = np.zeros((h, w, 4), np.float32); out[..., 3] = 1
    for item in L.get('print', []):
        if 'rects' in item: polys = [[(x, y + b), (x + a, y + b), (x + a, y), (x, y)] for x, y, a, b in item['rects']]
        elif 'poly' in item: polys = item['poly']
        elif 'disc' in item:
            x, y, r = item['disc']; polys = [[(math.cos(math.tau * i / 96), math.sin(math.tau * i / 96)) for i in range(96)]]
            for lo, hi in item.get('cuts', []): polys = lettering.without(polys, 1, lo, hi)
            polys = [[(x + r * px, y - r * py) for px, py in p] for p in polys]
        else:
            x, y = item['at']; polys = [[(x + px, y - py) for px, py in p] for p in lettering.text(item['text'], MAKER[item['cut']], item['cap'])[0]]
        # count how often the outlines go around each dot: every edge adds to all the dots right of it. Only the piece of the front it covers: a large module has hundreds of prints
        xs, ys = [x for p in polys for x, _ in p], [y for p in polys for _, y in p]
        if not xs: continue
        ax, ay = (int(min(max(math.floor(min(v)), 0), top)) for v, top in ((xs, W), (ys, H))); w, h = ((int(min(max(math.ceil(max(v)) + 1, a), top)) - a) * k for v, a, top in ((xs, ax, W), (ys, ay, H)))
        if w <= 0 or h <= 0: continue
        polys = [[(x - ax, y - ay) for x, y in p] for p in polys]; part = out[ay * k:ay * k + h, ax * k:ax * k + w]
        s = k * fine; turn = np.zeros((h * fine, w * fine + 1), np.int16)
        for p in polys:
            for (xa, ya), (xb, yb) in zip(p, p[1:] + p[:1]):
                if ya == yb: continue
                way, (x0, y0, x1, y1) = (1, (xa, ya, xb, yb)) if ya < yb else (-1, (xb, yb, xa, ya))
                rows = np.arange(max(0, math.ceil(y0 * s - .5)), min(h * fine, math.ceil(y1 * s - .5)))
                if len(rows): np.add.at(turn, (rows, np.clip(np.ceil((x0 + ((rows + .5) / s - y0) * (x1 - x0) / (y1 - y0)) * s - .5), 0, w * fine).astype(int)), way)
        full = (np.cumsum(turn, 1)[:, :-1] != 0).reshape(h, fine, w, fine).mean((1, 3))
        for i, ink in enumerate(('deep', 'ink', 'accent')): part[..., i] = np.where(ink == item['ink'], np.maximum(part[..., i], full), part[..., i] * (1 - full))
    w, h = W * k, H * k; img = bpy.data.images.new('print', w, h, float_buffer=True); img.colorspace_settings.name = 'Non-Color'
    img.pixels.foreach_set(out[::-1].ravel()); img.update(); img.pack(); return img

def wear(mat, paint, inks=None, lumps=0.16, rim=0, block=None, under=('#a9adb5', 1), knocks=1):
    """hammered powder paint; bare metal where edges and stray knocks have rubbed it off. inks: the picture from printed().
    Where edges are: by default the shape's own points tell, which needs many of them. For a block with large flat faces give
    block = (width, height, top) and rim = how far in from its edge the paint can be gone, in px. rim alone looks for edges
    while rendering: right for any shape, but slow. under: the colour below the paint, and whether it is metal. knocks: 0 = no stray ones"""
    below, metal = under
    nt = mat.node_tree; N, K = nt.nodes, nt.links
    b = N['Principled BSDF']
    geo, co = N.new('ShaderNodeNewGeometry'), N.new('ShaderNodeTexCoord')
    def noise(scale, detail=4):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail
        K.new(co.outputs['Object'], n.inputs['Vector']); return n.outputs[0]
    def ramp(src, a, z):
        r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = a; r.inputs['From Max'].default_value = z
        K.new(src, r.inputs['Value']); return r.outputs[0]
    def math2(op, a, b2):
        m = N.new('ShaderNodeMath'); m.operation = op
        for i, v in enumerate((a, b2)):
            if isinstance(v, (int, float)): m.inputs[i].default_value = v
            else: K.new(v, m.inputs[i])
        return m.outputs[0]
    if block:
        xyz = N.new('ShaderNodeSeparateXYZ'); K.new(co.outputs['Object'], xyz.inputs[0])
        side = [math2('SUBTRACT', block[i] / 2 * U, math2('ABSOLUTE', xyz.outputs[i], 0)) for i in (0, 1)]
        far = math2('ADD', math2('MAXIMUM', math2('MINIMUM', *side), 0), math2('MAXIMUM', math2('SUBTRACT', block[2] * U, xyz.outputs[2]), 0))
        edges = ramp(math2('SUBTRACT', math2('MULTIPLY', math2('MULTIPLY', ramp(noise(5), 0.4, 0.62), ramp(noise(24, 6), 0.3, 0.6)), rim * U), far), 0, 0.004)
    elif rim:
        soft = N.new('ShaderNodeBevel'); soft.samples = 12; soft.inputs['Radius'].default_value = rim * U
        turn = N.new('ShaderNodeVectorMath'); turn.operation = 'DOT_PRODUCT'
        K.new(soft.outputs[0], turn.inputs[0]); K.new(geo.outputs['Normal'], turn.inputs[1])
        edges = math2('MULTIPLY', ramp(math2('SUBTRACT', 1, turn.outputs['Value']), 0.015, 0.08), ramp(noise(9), 0.4, 0.56))
    else: edges = math2('MULTIPLY', ramp(geo.outputs['Pointiness'], 0.505, 0.53), ramp(noise(7), 0.52, 0.62))
    chips = math2('MULTIPLY', math2('MULTIPLY', ramp(noise(22, 6), 0.64, 0.67), ramp(noise(2.3), 0.5, 0.58)), knocks)
    bare = math2('MINIMUM', math2('ADD', edges, chips), 0.9)
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    a, z = [s for s in mix.inputs if s.type == 'RGBA'][:2]
    # printed inks lie on the paint (carried on over the rounded edges), and rub off sooner than it does
    spot = N.new('ShaderNodeMapping'); spot.inputs['Location'].default_value = (.5, .5, 0); spot.inputs['Scale'].default_value = (1 / (W * U), 1 / (H * U), 0)
    K.new(co.outputs['Object'], spot.inputs['Vector']); a.default_value = linear(paint); z.default_value = linear(below)
    pic = N.new('ShaderNodeTexImage'); pic.image = inks; pic.extension = 'EXTEND'; pic.interpolation = 'Cubic'; K.new(spot.outputs[0], pic.inputs['Vector'])
    each = N.new('ShaderNodeSeparateColor'); K.new(pic.outputs['Color'], each.inputs[0])
    left = math2('SUBTRACT', 1, math2('MULTIPLY', ramp(noise(30, 6), 0.6, 0.66), ramp(noise(4.5), 0.46, 0.6)))
    inked = None
    for i, ink in enumerate(('deep', 'ink', 'accent')):
        m = N.new('ShaderNodeMix'); m.data_type = 'RGBA'; p, q = [s for s in m.inputs if s.type == 'RGBA'][:2]
        if inked: K.new(inked, p)
        else: p.default_value = linear(paint)
        q.default_value = linear(MAKER['colors'][ink]); K.new(math2('MULTIPLY', each.outputs[i], left), m.inputs[0])
        inked = [s for s in m.outputs if s.type == 'RGBA'][0]
    if inks: K.new(inked, a)
    K.new(bare, mix.inputs[0])
    K.new([s for s in mix.outputs if s.type == 'RGBA'][0], b.inputs['Base Color'])
    K.new(math2('MULTIPLY', bare, metal), b.inputs['Metallic'])
    bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = lumps; bump.inputs['Distance'].default_value = 0.006
    K.new(math2('SUBTRACT', noise(58, 2), math2('MULTIPLY', bare, 0.8)), bump.inputs['Height'])
    K.new(bump.outputs[0], b.inputs['Normal'])

# ---------- parts (each around its own middle, standing on z = 0) ----------
PARTS = {}
def part(name, *meshes): PARTS[name] = meshes
def knob(kind, color):
    k = L['kinds'][kind]; r, h, style = k['r'], k['h'], k.get('style', 'fluted'); line = M['markdark' if color == 'white' else 'mark']      # dark lines on pale knobs
    if style == 'knurled':             # turned from solid steel, with a black top
        return (loft(f'foot_{kind}', edge(lambda i: circle(r * 0.9 - i, 96), 0, 4, 1, 2), M['black']), loft(f'grip_{kind}_{color}', edge(lambda i: fluted(r - i, r * 0.045, 44, 352), 3, h, 2.4, 3), M[color], 25),
                loft(f'cap_{kind}', edge(lambda i: circle(r * 0.72 - i, 96), h - 1, h + 0.8, 0.6, 2), M['black']), box(f'mark_{kind}_{color}', -r * 0.05, r * 0.05, r * 0.2, r * 0.93, h - 1, h + 1.4, line))
    if style == 'dial':                # bakelite: a wide skirt that carries the line, a fluted grip, a metal disc on top
        skirt = [(circle(r, 96), 0), (circle(r, 96), 1.5), (circle(r * 0.97, 96), 2.6), (circle(r * 0.74, 96), h * 0.42), (circle(r * 0.6, 96), h * 0.44)]
        return (loft(f'skirt_{kind}_{color}', skirt, M[color], 30), loft(f'grip_{kind}_{color}', edge(lambda i: fluted(r * 0.66 - i, r * 0.05, 20, 240), h * 0.4, h, 2, 4), M[color], 40),
                loft(f'cap_{kind}', edge(lambda i: circle(r * 0.42 - i, 72), h - 1, h + 0.7, 0.5, 2), M['satin']),
                mesh(f'mark_{kind}_{color}', [(x * U, y * U, z * U) for x, y, z in ((-r * .045, r * .72, h * .42 + .8), (r * .045, r * .72, h * .42 + .8), (r * .045, r * .95, 3.6), (-r * .045, r * .95, 3.6))], [(0, 1, 2, 3)], line),
                box(f'line_{kind}_{color}', -r * .045, r * .045, r * .44, r * .64, h - 1, h + .4, line))
    if style == 'smooth':              # a plain turned cylinder with a fine line
        return (loft(f'foot_{kind}', edge(lambda i: circle(r - i, 96), 0, 2.4, 0.8, 2), M['metal']), loft(f'grip_{kind}_{color}', edge(lambda i: circle(r * 0.9 - i, 96), 2, h, 2, 5), M[color], 40),
                box(f'mark_{kind}_{color}', -r * 0.06, r * 0.06, r * 0.28, r * 0.82, h - 1, h + 0.5, line))
    if style == 'fader':               # slides: a ribbed steel block on a stem, with a white line across its middle
        long = k['long']; rib = lambda i, y: loft(f'rib{i}_{kind}_{color}', [([(px, py + y) for px, py in pts], z) for pts, z in edge(lambda q: rounded(r * 2 - 2, 2.2, .8, q, 3), h - 1, h + 1.2, .6, 2)], M[color], 30)
        return (box(f'stem_{kind}', -2, 2, -5, 5, -6, 8, M['satin']), loft(f'grip_{kind}_{color}', [(rounded(r * 2, long, 2.5), 6), (rounded(r * 2, long, 2.5), 10)] + edge(lambda i: rounded(r * 2 - 2, long - 3, 2, i), 12, h, 1.5, 3), M[color], 25),
                *[rib(i, y * long / 22) for i, y in enumerate((-7.6, -4.4, 4.4, 7.6))], box(f'mark_{kind}_{color}', -r + 1.5, r - 1.5, -.9, .9, h - 1, h + .5, line))
    if style == 'flower':              # a toy knob: eight soft petals on a white foot, a raised dot that points
        dot = [(x, y + r * .6) for x, y in circle(r * .13, 32)]
        return (loft(f'foot_{kind}', edge(lambda i: circle(r * 0.9 - i, 96), 0, 4, 1.6, 4), M['mark']), loft(f'grip_{kind}_{color}', edge(lambda i: fluted(r - i, r * 0.17, 8, 256), 3, h, min(6, h * .4), 7), M[color], 60),
                loft(f'mark_{kind}_{color}', [(dot, h - 1), (dot, h + .5), ([(x * .6, r * .6 + (y - r * .6) * .6) for x, y in dot], h + 1.2)], M['mark'], 60))
    if style == 'drop':                # a selector: a drop whose tip points at a name
        def drop(i): return [(q * math.cos(a), q * math.sin(a)) for a in [math.tau * n / 192 for n in range(192)] for q in [r * .76 - i + r * .4 * math.exp(-((a - math.pi / 2) / .33) ** 2)]]
        dot = [(x, y + r * .8) for x, y in circle(r * .1, 32)]
        return (loft(f'foot_{kind}', edge(lambda i: circle(r * 0.84 - i, 96), 0, 4, 1.6, 4), M['mark']), loft(f'grip_{kind}_{color}', edge(drop, 3, h, 4.5, 6), M[color], 60),
                loft(f'mark_{kind}_{color}', [(dot, h - 1), (dot, h + .7)], M['mark'], 30))
    if style == 'pointer':             # a selector: a bar you turn to a name
        return (loft(f'foot_{kind}', edge(lambda i: circle(r * 0.86 - i, 96), 0, 5, 1.6, 4), M['metal']), loft(f'grip_{kind}_{color}', edge(lambda i: rounded(r * 0.78, r * 2, r * 0.3, i), 4, h, 3, 5), M[color], 40),
                box(f'mark_{kind}_{color}', -r * 0.07, r * 0.07, r * 0.25, r * 0.94, h - 1, h + 0.6, line))
    skirt = loft(f'skirt_{kind}', edge(lambda i: circle(r - i, 96), 0, 4, 1.5, 3), M['metal'])
    grip = loft(f'grip_{kind}_{color}', edge(lambda i: fluted(r * 0.93 - i, r * 0.11), 3, h, 2.6, 5), M[color], 50)
    cap = loft(f'cap_{kind}', edge(lambda i: circle(r * 0.6 - i, 96), h - 1, h + 1, 0.8, 3), M['satin'])
    mark = box(f'mark_{kind}_{color}', -r * 0.055, r * 0.055, r * 0.3, r * 0.9, h - 1, h + 1.5, M['markdark' if color == 'white' else 'mark'])
    return skirt, grip, cap, mark
for kind, color in {(k['kind'], k['color']) for k in L['knobs']}:
    shapes = knob(kind, color)
    if L['kinds'][kind].get('across'):  # a slider that lies on its side
        for me in shapes: me.transform(Matrix.Rotation(math.pi / 2, 4, 'Z'))
    part(f'knob_{kind}_{color}', *shapes)
part('jack', loft('jacknut', edge(lambda i: hexagon(15 - i), 0, 5, 1.2, 3), M['satin'], 30), loft('jackring', edge(lambda i: circle(9.5 - i, 48), 4, 9, 1.4, 4), M['metal']), loft('jackhole', [(circle(6, 48), 8.9), (circle(5.9, 48), 9.3)], M['black']))
part('screw', loft('screwhead', edge(lambda i: circle(6 - i, 40), 0, 2.2, 1.6, 4), M['satin']), box('screwslot', -4.6, 4.6, -0.8, 0.8, 1.8, 2.4, M['black']))
if 'lamp' in L:
  part('lampring', loft('lampring', edge(lambda i: circle(10 - i, 48), 0, 4, 1.4, 4), M['metal']))
  dome = [(circle(7 * math.cos(a), 48), 3 + 6 * math.sin(a)) for a in [math.radians(88 * i / 10) for i in range(11)]]
  part('lamp', loft('lampdome', dome, M['lamp'], 80))
sw = L.get('switch')
if sw:
  R = sw['r']
  part('switchnut', loft('washer', edge(lambda i: circle(R - i, 96), 0, 2, 0.8, 3), M['metal']), loft('switchnut', edge(lambda i: hexagon(R * 0.86 - i), 2, 8, 1.4, 4), M['satin'], 30))
  btn = [(circle(R * 0.56, 72), -12), (circle(R * 0.56, 72), -5)] + [(circle(R * 0.56 - 5 * (1 - math.cos(a)), 72), -5 + 5 * math.sin(a)) for a in [math.radians(15 * i) for i in range(1, 7)]] + [(circle(R * 0.2, 72), 0.5)]
  part('button', loft('button', btn, M['metal'], 80))   # its top is z = 0: placed at the height it stands
if L.get('toggles'):                   # a bat switch: the nut is in the picture, the lever is drawn live (it tilts about z = 0)
    part('togglenut', loft('togglewasher', edge(lambda i: circle(13 - i, 64), 0, 1.6, 0.6, 2), M['metal']), loft('togglehex', edge(lambda i: hexagon(11 - i), 1.4, 6, 1.2, 3), M['satin'], 30), loft('togglehole', [(circle(6.4, 48), 5.9), (circle(6.3, 48), 6.3)], M['black']))
    part('lever', loft('lever', [(circle(2.9, 40), -2), (circle(3.2, 40), 4)] + [(circle(3.2 + 2 * k / 6, 40), 4 + 14 * k / 6) for k in range(1, 7)] + [(circle(5.2 * math.cos(a), 40), 18 + 5.2 * math.sin(a)) for a in [math.radians(15 * k) for k in range(1, 6)]], M['metal'], 80))
for q in L.get('pushes', []):         # a key that sinks in: its frame is in the picture, the key itself is drawn live
    part('well_' + q['id'], frame('well', q['w'] + 7, q['h'] + 7, 4, 3, 2.2, .8, M['black']), box('wellfloor', -q['w']/2 - .6, q['w']/2 + .6, -q['h']/2 - .6, q['h']/2 + .6, 0, .3, M['black']))
    part('push_' + q['id'], loft('push', edge(lambda i: rounded(q['w'], q['h'], 2.5, i, 6), -6, 0, 2, 4), M[q['color']], 40))      # its top is z = 0
exec(compile((HERE / 'parts.py').read_text(encoding='utf-8'), str(HERE / 'parts.py'), 'exec'))

if 'glb' in ONLY:
    col = bpy.data.collections.new('export'); scene.collection.children.link(col)
    for name, ms in PARTS.items():
        # the rest is only in the picture (the lab's live version of DELAY needs everything)
        if L.get('export') != 'all' and (not name.startswith(('knob_', 'lamp', 'button', 'lever', 'push_')) or name == 'lampring'): continue
        for me in ms:
            o = bpy.data.objects.new(f'{name}.{me.name}', me); o['part'] = name; col.objects.link(o)
    bpy.ops.export_scene.gltf(filepath=str(HERE / 'shapes.glb'), export_format='GLB', export_yup=False, export_extras=True,
                              export_texcoords=False, export_tangents=False, export_animations=False)
    for o in list(col.objects): bpy.data.objects.remove(o)
    bpy.data.collections.remove(col)
    say('shapes.glb', (HERE / 'shapes.glb').stat().st_size // 1024, 'KB')
if ONLY == {'glb'}: sys.exit(0)

# ---------- put together ----------
objs = {}
def put(key, name, x=None, y=None, z=0):
    x, y = (W / 2 if x is None else x), (H / 2 if y is None else y)
    group = []
    for me in PARTS[name]:
        o = bpy.data.objects.new(f'{key}.{me.name}', me); scene.collection.objects.link(o)
        o.location = ((x - W / 2) * U, (H / 2 - y) * U, z * U); group.append(o)
    objs[key] = group
assemble()
for j in L['jacks']:
    if j.get('only', VARIANT) == VARIANT: z = j.get('z', 0); put('jack_' + j['id'], j.get('part', 'jack'), j['x'] + z * L['view']['side'], j['y'] - z * L['view']['top'], z)      # "only": a socket that just one of the variants has. "z": it sits that high, x and y are where it is seen. "part": another kind of socket
for i, (x, y) in enumerate(L.get('screws', [])):
    put(f'screw{i}', 'screw', x, y)
    for o in objs[f'screw{i}']: o.rotation_euler.z = [0.4, 1.9, 2.6, 0.9][i]
if 'lamp' in L: put('lampring', 'lampring', L['lamp']['x'], L['lamp']['y']); put('lamp', 'lamp', L['lamp']['x'], L['lamp']['y'])
if sw: put('switchnut', 'switchnut', sw['x'], sw['y']); put('button', 'button', sw['x'], sw['y'], sw['up'])
for k in L['knobs']:                   # sliders are not in the picture at all: their shadow moves with them
  if 'travel' not in L['kinds'][k['kind']] or ONLY & {'thumb', 'sketch'}: put('knob_' + k['id'], f"knob_{k['kind']}_{k['color']}", k['x'], k['y'])
for q in L.get('pushes', []): put('well_' + q['id'], 'well_' + q['id'], q['x'], q['y'])
for t in L.get('toggles', []): put('toggle_' + t['id'], 'togglenut', t['x'], t['y'])
wall = bpy.data.objects.new('wall', mesh('wall', [(-20, -20, -D*U), (20, -20, -D*U), (20, 20, -D*U), (-20, 20, -D*U)], [(0, 1, 2, 3)], M['black']))
wall.is_shadow_catcher = True; scene.collection.objects.link(wall)

# ---------- light: a big soft box up left, a low strip on the right, a dim room ----------
def lamp(name, at, size, power, color=(1, 1, 1)):
    d = bpy.data.lights.new(name, 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = size; d.energy = power; d.color = color
    o = bpy.data.objects.new(name, d); o.location = at; o.rotation_euler = (Vector(at)).to_track_quat('Z', 'Y').to_euler()
    scene.collection.objects.link(o); return o
lights = [lamp('key', (-4.5, 6, 8), (3.5, 3.5), 900, (1, 0.97, 0.92)), lamp('strip', (7, -1, 5), (0.8, 6), 170, (0.8, 0.9, 1))]
if 'wide' in L:                        # something much larger than a module (the MIXING DESK): the same lamps, as many times further away and larger
    for o in lights: o.location *= L['wide']; o.data.size *= L['wide']; o.data.size_y *= L['wide']; o.data.energy *= L['wide'] ** 2 * L.get('dim', 1)
if 'lamps' in L:                       # or lamps of its own: [name, where, size, strength, colour]
    for o in lights: bpy.data.objects.remove(o)
    lights = [lamp(*q) for q in L['lamps']]
world = bpy.data.worlds.new('room'); scene.world = world
if not world.node_tree: world.use_nodes = True
room = world.node_tree.nodes['Background']; room.inputs[0].default_value = (0.75, 0.82, 1, 1); room.inputs[1].default_value = L.get('room', 0.42)

# ---------- camera and pictures ----------
scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA', 'HIP'):
    try: prefs.compute_device_type = kind
    except TypeError: continue
    prefs.get_devices()
    if any(d.type == kind for d in prefs.devices):
        for d in prefs.devices: d.use = d.type == kind
        scene.cycles.device = 'GPU'; say('rendering on', kind, [d.name for d in prefs.devices if d.use]); break
scene.cycles.samples = SAMPLES; scene.cycles.use_denoising = True; scene.cycles.seed = 7
scene.render.film_transparent = True; scene.render.use_persistent_data = True
scene.view_settings.view_transform = 'Standard'
scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_mode = 'RGBA'; scene.render.image_settings.color_depth = '16'
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; scene.collection.objects.link(cam); scene.camera = cam
v = Vector((L['view']['side'], L['view']['top'], 1)).normalized()
ex = (Vector((1, 0, 0)) - v * v.x).normalized(); ey = v.cross(ex)
FLAT = np.array([[ex.x, ex.y], [ey.x, ey.y]])       # a point on the front → where the tilted camera sees it
SS = 1.5

def shoot(x0, y0, x1, y1):
    """picture of the rectangle x0..x1, y0..y1 (px, y down) of the front, straightened: rows × columns × RGBA"""
    cx, cy = ((x0 + x1) / 2 - W / 2) * U, (H / 2 - (y0 + y1) / 2) * U
    hw, hh = (x1 - x0) / 2 * U, (y1 - y0) / 2 * U
    c = np.abs(FLAT) @ np.array([hw, hh]) * 2 + 0.04             # what the camera must cover
    res = SCALE * SS / U
    rw, rh = math.ceil(c[0] * res), math.ceil(c[1] * res)
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = rw, rh, 100
    cam.data.ortho_scale = max(rw, rh) / res
    m = Matrix((ex, ey, v)).transposed().to_4x4(); m.translation = Vector((cx, cy, 0)) + v * 20
    cam.matrix_world = m; cam.data.clip_end = 60
    scene.render.filepath = str(TMP / 'shot.png')
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(scene.render.filepath); img.colorspace_settings.name = 'Non-Color'; img.alpha_mode = 'CHANNEL_PACKED'
    src = np.empty(rw * rh * 4, np.float32); img.pixels.foreach_get(src); bpy.data.images.remove(img)
    src = src.reshape(rh, rw, 4)
    src[..., :3] *= src[..., 3:]
    w, h, sub = round((x1 - x0) * SCALE), round((y1 - y0) * SCALE), 2
    acc = np.zeros((h, w, 4), np.float32)
    for sy in range(sub):
        for sx in range(sub):                                    # 2 × 2 looks per pixel keep edges smooth
            X = ((np.arange(w) + (sx + .5) / sub) / w - .5) * 2 * hw
            Y = (.5 - (np.arange(h) + (sy + .5) / sub) / h) * 2 * hh
            gx, gy = np.meshgrid(X, Y)
            px = (FLAT[0, 0] * gx + FLAT[0, 1] * gy) * res + rw / 2 - .5
            py = (FLAT[1, 0] * gx + FLAT[1, 1] * gy) * res + rh / 2 - .5
            i, j = np.clip(np.floor(px).astype(int), 0, rw - 2), np.clip(np.floor(py).astype(int), 0, rh - 2)
            fx, fy = (px - i)[..., None], (py - j)[..., None]
            acc += (src[j, i] * (1 - fx) + src[j, i + 1] * fx) * (1 - fy) + (src[j + 1, i] * (1 - fx) + src[j + 1, i + 1] * fx) * fy
    return acc / sub ** 2                                        # premultiplied, top row first
def feather(a, px=28):
    """a shadow that reaches the picture's edge fades out over its last px (CSS px) instead of stopping in a hard line"""
    h, w = a.shape[:2]; n = px * SCALE
    ramp = lambda k: np.clip(np.minimum(np.arange(k), np.arange(k)[::-1]) / n, 0, 1)
    f = np.outer(ramp(h), ramp(w)); f = f * f * (3 - 2 * f)
    return a * f[..., None]
def clear(a, veil=.11):
    """glass in front of a creature: the flat grey that plain glass comes out as is taken away, so what is behind keeps its colour;
    its highlights stay, and so does whatever is solid (brass, rubber)"""
    solid = np.clip((a[..., 3:] - .55) / .35, 0, 1); solid = solid * solid * (3 - 2 * solid)
    lit = np.maximum(a[..., :3] - veil, 0) * 1.15
    glow = np.concatenate([lit, lit.max(-1, keepdims=True)], -1)
    return a * solid + glow * (1 - solid)
def looped(a, px):
    """a picture that repeats downwards: its last px (CSS px) go over into its first ones, so the ends meet"""
    n = round(px * SCALE); k = np.linspace(0, 1, n, dtype=np.float32)[:, None, None]
    out = a[:-n].copy(); out[:n] = a[-n:] * (1 - k) + a[:n] * k; return out
def save(name, a):
    h, w = a.shape[:2]
    out = a.copy(); al = np.maximum(out[..., 3:], 1e-5); out[..., :3] = np.clip(out[..., :3] / al, 0, 1)
    img = bpy.data.images.new(name, w, h, alpha=True); img.colorspace_settings.name = 'Non-Color'; img.alpha_mode = 'CHANNEL_PACKED'
    img.pixels.foreach_set(np.clip(out[::-1], 0, 1).astype(np.float32).ravel())
    f = (HERE if name.startswith(('body', 'thumb', 'icon', 'sketch', 'pieces', 'relief', 'light-', *(e['file'] for e in L.get('extras', [])))) else LAB) / f'{name}.webp'; img.filepath_raw = str(f); img.file_format = 'WEBP'; img.save(quality=92); bpy.data.images.remove(img)
    say(f'{name}.webp {w}x{h} {f.stat().st_size // 1024} KB')
def see(*keys):
    """only these are in the picture; the rest still throws shadows and reflections"""
    for key, group in objs.items():
        for o in group: o.visible_camera = key in keys
loose = {k for e in L.get('extras', []) for k in e['show']}
def out(*keys):
    """of the extras only these exist; the others throw no shadow either"""
    for key in loose:
        for o in objs[key]: o.hide_render = key not in keys
out()
fixed = [k for k in objs if not k.startswith('knob_') and k != 'button' and k not in loose]
g = L['margin']; FULL = (-g['left'], -g['top'], W + g['right'], H + g['bottom'])
if VARIANT is not None and 'rect' in L['variants'][VARIANT]: FULL, feather = L['variants'][VARIANT]['rect'], lambda a: a      # only a piece of the front, to lay over another picture

if 'icon' in ONLY:
    for k in L['knobs']:
        for o in objs['knob_' + k['id']]: o.rotation_euler.z = 0 if 'travel' in L['kinds'][k['kind']] else -math.radians(L['sweep'][0] + L['sweep'][1] * .4)
    exec(compile((HERE.parent / 'icons.py').read_text(encoding='utf-8'), 'icons.py', 'exec')); sys.exit(0)
if 'whole' in ONLY:                    # nothing but its objects, under one empty that stands in the middle of the front (100 px = 1 unit, as here)
    for j in L.get('toggles', []): put('lever_' + j['id'], 'lever', j['x'], j['y'], 6)
    for k in L['knobs']:
        for o in objs['knob_' + k['id']]: o.rotation_euler.z = 0 if 'travel' in L['kinds'][k['kind']] else -math.radians(L['sweep'][0] + L['sweep'][1] * .4)
    name = args[0] + (f'-{VARIANT}' if VARIANT else ''); col = bpy.data.collections.new(name); root = bpy.data.objects.new(name, None); col.objects.link(root); faces = 0
    root['size'] = [W, H, D]
    for key, group in objs.items():
        if key in loose and key not in L.get('thumb', []): continue
        for o in group: col.objects.link(o); o.parent = root; o.hide_render = False; o.visible_camera = True; o['part'] = key; faces += len(o.data.polygons)
    for i in bpy.data.images:
        if not i.packed_file and i.has_data: i.pack()
    to = Path(opt('to', TMP / f'{name}.blend')).resolve(); to.parent.mkdir(parents=True, exist_ok=True)
    bpy.data.libraries.write(str(to), {col}, fake_user=True, compress=True); say(to, faces, 'faces', len(col.objects), 'objects', to.stat().st_size // 1024, 'KB'); sys.exit(0)
if 'thumb' in ONLY:                    # fits in THUMB, at two pixels per CSS pixel
    THUMB = (100, 76)
    for j in L.get('toggles', []): put('lever_' + j['id'], 'lever', j['x'], j['y'], 6)
    for k in L['knobs']:
        for o in objs['knob_' + k['id']]: o.rotation_euler.z = 0 if 'travel' in L['kinds'][k['kind']] else -math.radians(L['sweep'][0] + L['sweep'][1] * .4)
    x0, y0, x1, y1 = -2, -2, W + D * L['view']['side'] + 4, H + 4
    SCALE, SS = 2 * min(THUMB[0] / (x1 - x0), THUMB[1] / (y1 - y0)), 3
    out(*L.get('thumb', [])); see(*objs)
    if '--cut' in sys.argv: SCALE, SS = 800 / max(x1 - x0, y1 - y0), 1; wall.hide_render = True; save('thumb-cut', shoot(x0, y0, x1, y1)); sys.exit(0)      # nothing round it, no shadow: for the opening screen (start.js)
    save('thumb', shoot(x0, y0, x1, y1))
    if '--large' in sys.argv: SCALE, SS = 1000 / (x1 - x0), 1; save('thumb-large', shoot(x0, y0, x1, y1))      # for a present being unwrapped (instruments/studio/tree.js)
if 'body' in ONLY:
    out(); see(*fixed); save('body' if VARIANT is None else f'body-{VARIANT}', feather(shoot(*FULL)))
wall.hide_render = True
if 'extras' in ONLY:
    for e in L.get('extras', []):
        out(*e['show']); see(*e['show'])
        rest = [o for k, group in objs.items() if e.get('alone') and k not in loose for o in group]      # alone: the body is not even there (for what is far behind or in front of it)
        for o in rest: o.hide_render = True
        a = shoot(*e['rect'])
        save(e['file'], clear(a) if e.get('clear') else looped(a, e['loop']) if 'loop' in e else a)
        for o in rest: o.hide_render = False
    out()
if 'pieces' in ONLY:                   # { name: [what it shows] }; its rectangle on the front is measured from its shapes
    shots = {}
    for name, keys in L['pieces'].items():
        for k, group in objs.items():
            for o in group: o.hide_render = k not in keys; o.visible_camera = True
        bpy.context.view_layer.update()
        p = np.array([o.matrix_world @ v.co for k in keys for o in objs[k] for v in o.data.vertices]) / U
        x, y = W / 2 + p[:, 0] - L['view']['side'] * p[:, 2], H / 2 - p[:, 1] + L['view']['top'] * p[:, 2]
        r = [math.floor(x.min()) - 2, math.floor(y.min()) - 2, math.ceil(x.max()) + 2, math.ceil(y.max()) + 2]; shots[name] = (r, shoot(*r))
    wide, x, y, low, spots = max(a.shape[1] for _, a in shots.values()), 0, 0, 0, {}
    for name, (r, a) in sorted(shots.items(), key=lambda q: -q[1][1].shape[0]):      # rows of falling height
        if x + a.shape[1] > wide: x, y, low = 0, y + low + 4, 0
        spots[name] = (x, y); low = max(low, a.shape[0]); x += a.shape[1] + 4
    sheet = np.zeros((y + low, wide, 4), np.float32)
    for name, (x, y) in spots.items(): a = shots[name][1]; sheet[y:y + a.shape[0], x:x + a.shape[1]] = a
    save('pieces', sheet)
    (HERE / 'pieces.json').write_text(json.dumps({n: {'at': shots[n][0], 'sheet': [*spots[n], shots[n][1].shape[1], shots[n][1].shape[0]]} for n in L['pieces']}), encoding='utf-8', newline='\n')
    for k, group in objs.items():
        for o in group: o.hide_render = False
    out()
if 'lit' in ONLY:                      # the MIXING DESK: only one lamp at a time, low over the front, and at last nothing but the inlay glowing. Grey pictures, one pixel per CSS px: the page gives them the colour of the place
    out(); see(*fixed); SCALE = 1; scene.cycles.samples = min(SAMPLES, 24); room.inputs[1].default_value = 0
    for o in lights: o.hide_render = True
    def grey(name):
        a = shoot(*FULL); v = a[..., :3].mean(-1, keepdims=True); save(f'light-{name}-{VARIANT}', np.concatenate([v, v, v, np.ones_like(v)], -1))
    for name, at in L['lit'].items(): o = lamp(name, at, (1.6, 1.6), 620); grey(name); o.hide_render = True
    e = M['pane'].node_tree.nodes['Principled BSDF']; e.inputs['Emission Color'].default_value = (1, 1, 1, 1); e.inputs['Emission Strength'].default_value = 1; grey('screen'); e.inputs['Emission Strength'].default_value = 0      # the screens as the only lamps
    e = M['inlay'].node_tree.nodes['Principled BSDF']; e.inputs['Emission Color'].default_value = (1, 1, 1, 1); e.inputs['Emission Strength'].default_value = 1; scene.cycles.max_bounces = 0; grey('inlay')
if 'switch' in ONLY:
    see('button'); shots = []
    for z in ('up', 'down'):
        for o in objs['button']: o.location.z = sw[z] * U
        shots.append(shoot(sw['x'] - 30, sw['y'] - 30, sw['x'] + 30, sw['y'] + 30))
    for o in objs['button']: o.location.z = sw['up'] * U
    save('switch', np.concatenate(shots, 1))
if 'knobs' in ONLY:
    seen, n, cols = set(), L['frames'], L['columns']
    for k in L['knobs']:
        kind = (k['kind'], k['color'])
        if kind in seen: continue
        seen.add(kind); see('knob_' + k['id']); half = L['kinds'][k['kind']]['r'] + 12; frames = []
        for i in range(n):
            for o in objs['knob_' + k['id']]: o.rotation_euler.z = -math.radians(L['sweep'][0] + L['sweep'][1] * i / (n - 1))
            frames.append(shoot(k['x'] - half, k['y'] - half, k['x'] + half, k['y'] + half))
        save('knob_%s_%s' % kind, np.concatenate([np.concatenate(frames[r:r + cols], 1) for r in range(0, n, cols)], 0))
if 'glow' in ONLY:
    # only the lamp shines: what it adds to the pedal, as a see-through picture laid on top
    for o in lights: o.hide_render = True
    room.inputs[1].default_value = 0
    e = M['lamp'].node_tree.nodes['Principled BSDF']; e.inputs['Emission Color'].default_value = linear(COL['lamp']); e.inputs['Emission Strength'].default_value = 1
    see(*fixed); a = shoot(*FULL)
    top = np.maximum(a[..., :3].max(-1, keepdims=True), 1e-5); al = top ** 0.75; a = np.concatenate([a[..., :3] / top * al, al], -1)
    save('glow', a)
if 'relief' in ONLY:
    # what the light in a scene has to know about the front (scenes/light.js): four grey pictures side by side, one pixel per CSS px:
    # which way it faces, right and up (0.5 = straight at you) | how shiny | how high (0 = 24 px behind the front, 1 = 72 px before it).
    # Every material is replaced by one that shines with those numbers. Knobs point up and switches are on: the page turns them (light.js). Sliders and extras, which move, are not in it,
    # but for the extras a layout names in "relief" (--with adds more, --as relief-... names the picture: a piano whose lid is shut). Of glass on a stand ("base") only the stand is in it. Last, like the sketch.
    for j in L.get('toggles', []):
        put('lever_' + j['id'], 'lever', j['x'], j['y'], 6)
        for o in objs['lever_' + j['id']]: o.rotation_euler.x = -.6
    def telling(m, what):
        N, K = m.node_tree.nodes, m.node_tree.links; b = next((n for n in N if n.type == 'BSDF_PRINCIPLED'), None)
        def val(name, d):
            i = b and b.inputs.get(name)
            return d if not i else i.links[0].from_socket if i.is_linked else i.default_value
        def op(kind, a, c, clamp=False):
            n = N.new('ShaderNodeMath'); n.operation = kind; n.use_clamp = clamp
            for i, v in enumerate((a, c)):
                if isinstance(v, (int, float)): n.inputs[i].default_value = v
                else: K.new(v, n.inputs[i])
            return n.outputs[0]
        geo = N.new('ShaderNodeNewGeometry'); xyz = N.new('ShaderNodeSeparateXYZ'); rgb = N.new('ShaderNodeCombineColor')
        if what == 'faces':
            K.new(b.inputs['Normal'].links[0].from_socket if b and b.inputs['Normal'].is_linked else geo.outputs['Normal'], xyz.inputs[0])
            three = [op('MULTIPLY_ADD', xyz.outputs[i], .5) for i in (0, 1)] + [0]
            for t in three[:2]: t.node.inputs[2].default_value = .5
        else:
            K.new(geo.outputs['Position'], xyz.inputs[0])
            three = [op('MAXIMUM', .05, op('MAXIMUM', op('SUBTRACT', 1, val('Roughness', .6)), op('MULTIPLY', val('Coat Weight', 0), .8), True)), op('DIVIDE', op('ADD', xyz.outputs['Z'], 24 * U), 96 * U, True), 0]
        for i, t in enumerate(three):
            if isinstance(t, (int, float)): rgb.inputs[i].default_value = t
            else: K.new(t, rgb.inputs[i])
        e = N.new('ShaderNodeEmission'); K.new(rgb.outputs[0], e.inputs['Color'])
        outs = [n for n in N if n.type == 'OUTPUT_MATERIAL']
        for o in outs: K.new(e.outputs[0], o.inputs[0])
    scene.view_settings.view_transform = 'Raw'; scene.cycles.samples = 24; scene.cycles.use_denoising = False; scene.cycles.max_bounces = 0
    for o in lights: o.hide_render = True
    out(*L.get('relief', []), *filter(None, opt('with', '').split(','))); see(*objs); SCALE, SS, panes = 1, 3, []
    for what, empty in (('faces', (.5, .5)), ('rest', (0, .25))):
        for m in list(bpy.data.materials):
            if m.node_tree: telling(m, what)
        a = shoot(0, L.get('base', {}).get('y', 0), W, H)
        back = np.zeros(a.shape[:2] + (2,), np.float32) + np.array(empty, np.float32)
        for x0, y0, x1, y1 in L.get('relief_flat', []): back[y0:y1, x0:x1] = (.5, .5) if what == 'faces' else (.1, .25)      # windows onto a picture of its own: matte and flat
        panes += [a[..., i] + (1 - a[..., 3]) * back[..., i] for i in (0, 1)]
    grey = np.concatenate(panes, 1)[..., None]
    save(opt('as', 'relief' if not VARIANT else f'relief-{VARIANT}'), np.concatenate([grey, grey, grey, np.ones_like(grey)], -1))
    sys.exit(0)
if 'sketch' in ONLY:
    # an ink drawing of the whole module: Freestyle's lines over plain white, and the tone of a plain clay
    # render turned into engraved hatching (thicker lines where it is darker). Changes every material: last.
    for o in lights: o.hide_render = False
    room.inputs[1].default_value = 0.42
    for j in L.get('toggles', []):
        if 'lever_' + j['id'] not in objs: put('lever_' + j['id'], 'lever', j['x'], j['y'], 6)
    for k in L['knobs']:
        for o in objs['knob_' + k['id']]: o.rotation_euler.z = 0 if 'travel' in L['kinds'][k['kind']] else -math.radians(L['sweep'][0] + L['sweep'][1] * .4)
    for key in L.get('sketch', loose):      # of things that take turns only the first
        for o in objs[key]: o.hide_render = False
    see(*objs)
    inks = printed()
    def clay(m):
        """plain matte, as light as the colour it had (the paint white), with the print on the front"""
        b = m.node_tree.nodes.get('Principled BSDF')
        c = b.inputs['Base Color'].default_value[:3] if b and not b.inputs['Base Color'].is_linked else (1, 1, 1)
        g = 0.93 if m.name == 'paint' else 0.3 + 0.62 * (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) ** (1 / 2.2)
        N, K = m.node_tree.nodes, m.node_tree.links; N.clear()
        def op(kind, a, b2, clamp=False):
            n = N.new('ShaderNodeMath'); n.operation = kind; n.use_clamp = clamp
            for i, v in enumerate((a, b2)):
                if isinstance(v, (int, float)): n.inputs[i].default_value = v
                else: K.new(v, n.inputs[i])
            return n.outputs[0]
        geo = N.new('ShaderNodeNewGeometry'); xyz = N.new('ShaderNodeSeparateXYZ'); K.new(geo.outputs['Position'], xyz.inputs[0])
        spot = N.new('ShaderNodeMapping'); spot.inputs['Location'].default_value = (.5, .5, 0); spot.inputs['Scale'].default_value = (1 / (W * U), 1 / (H * U), 0)
        K.new(geo.outputs['Position'], spot.inputs['Vector'])
        pic = N.new('ShaderNodeTexImage'); pic.image = inks; pic.extension = 'CLIP'; pic.interpolation = 'Cubic'; K.new(spot.outputs[0], pic.inputs['Vector'])
        each = N.new('ShaderNodeSeparateColor'); K.new(pic.outputs['Color'], each.inputs[0])
        front = op('LESS_THAN', op('ABSOLUTE', xyz.outputs['Z'], 0), 0.012)          # the print is only on the front, z = 0
        tone = g
        for i, how in ((0, L.get('deep_ink', 0.3)), (1, 1), (2, 1)) if m.name == 'paint' else (): tone = op('MULTIPLY', tone, op('SUBTRACT', 1, op('MULTIPLY', op('MULTIPLY', each.outputs[i], front), how)))          # print: only on the painted front (deep_ink = 1: the dark ink is lettering)
        d = N.new('ShaderNodeBsdfDiffuse'); rgb = N.new('ShaderNodeCombineColor')
        for i in range(3):
            if isinstance(tone, float): rgb.inputs[i].default_value = tone
            else: K.new(tone, rgb.inputs[i])
        K.new(rgb.outputs[0], d.inputs['Color']); K.new(d.outputs[0], N.new('ShaderNodeOutputMaterial').inputs[0])
    for m in list(bpy.data.materials):
        if m.node_tree: clay(m)
    x0, y0, x1, y1 = -2, -2, W + D * L['view']['side'] + 4, H + 4
    SS = 1.5; px = SCALE * SS                                    # render pixels per CSS pixel
    # 1: lines
    white = bpy.data.materials.new('white'); white.use_nodes = True; N = white.node_tree.nodes; N.clear()
    e = N.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (1, 1, 1, 1); white.node_tree.links.new(e.outputs[0], N.new('ShaderNodeOutputMaterial').inputs[0])
    layer = scene.view_layers[0]; layer.material_override = white
    scene.render.use_freestyle = True; scene.render.line_thickness_mode = 'ABSOLUTE'; scene.render.line_thickness = 1
    layer.use_freestyle = True; fs = layer.freestyle_settings; fs.crease_angle = math.radians(128)
    ls = fs.linesets[0] if len(fs.linesets) else fs.linesets.new('ink')
    ls.select_by_visibility = ls.select_by_edge_types = True; ls.visibility = 'VISIBLE'
    ls.select_silhouette = ls.select_border = ls.select_crease = ls.select_external_contour = True
    if not ls.linestyle: ls.linestyle = bpy.data.linestyles.new('ink')
    style = ls.linestyle; style.color = (0, 0, 0); style.thickness = 1.1 * px; style.caps = 'ROUND'; style.thickness_position = 'CENTER'
    pen = style.thickness_modifiers.new('pen', 'CALLIGRAPHY'); pen.orientation = math.radians(50); pen.thickness_min = 0.55 * px; pen.thickness_max = 1.5 * px; pen.blend = 'MIX'; pen.influence = 1
    shake = style.geometry_modifiers.new('hand', 'PERLIN_NOISE_1D'); shake.frequency = 12; shake.amplitude = 0.35 * px
    scene.cycles.samples = 16
    a = shoot(x0, y0, x1, y1)
    lum = a[..., 0] * .2126 + a[..., 1] * .7152 + a[..., 2] * .0722
    lines = np.clip(a[..., 3] - lum, 0, 1)
    # 2: tone
    layer.material_override = None; scene.render.use_freestyle = False; scene.cycles.samples = 64
    a = shoot(x0, y0, x1, y1); al = a[..., 3]
    s = (a[..., 0] * .2126 + a[..., 1] * .7152 + a[..., 2] * .0722) / np.maximum(al, 1e-4)
    h, w = s.shape; Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
    sp = 2.3 * SCALE                                             # hatching: one line every 2.3 CSS px
    def hatch(along, dark):
        d = np.abs(along / sp % 1 - .5) * sp / math.sqrt(2)      # px from the nearest line's middle
        return np.clip(dark * sp * .36 - d + .5, 0, 1) * (dark > 0)
    one = hatch(X + Y, np.clip((0.7 - s) / 0.45, 0, 1))
    two = hatch(X - Y, np.clip((0.4 - s) / 0.3, 0, 1))
    solid = np.clip((0.16 - s) / 0.06, 0, 1)
    ink = np.maximum(lines, np.maximum(np.maximum(one, two), solid) * al)
    pen_ink = np.array([.11, .105, .13], np.float32)
    save('sketch', np.concatenate([pen_ink * ink[..., None], ink[..., None]], -1))
say('done')
