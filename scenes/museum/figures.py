"""The tank and the runner of the MUSEUM, as jointed parts that look.js moves: built from plain sums, no modelling program needed but its ray tracer
(how much of the sky each corner sees). Every part has its joint at 0 0 0. Limbs run along +z, whatever aims looks along -y.
write() → figures.bin (corners: x y z sky as int16, normal as int8 x 4, colour and shine as uint8 x 4; then triangles as uint16) and what is where, for place.json."""
import math, struct
from mathutils import Vector
from mathutils.bvhtree import BVHTree

COLORS = dict(shell=(.33, .29, .145, .25), edge=(.42, .38, .22, .3), seam=(.03, .03, .027, .1), joint=(.075, .078, .083, .7), pale=(.55, .54, .48, .4), lens=(.012, .02, .05, 1), spark=(1, 1, 1, 0),
              suit=(.20, .225, .27, .35), vest=(.045, .05, .056, .15), skin=(.56, .39, .30, .15), hair=(.03, .026, .05, .6), metal=(.05, .052, .06, .6))      # spark: shines by itself
class Part:
    def __init__(s): s.v, s.f, s.m = [], [], []
    def rings(s, rows, mat, caps=True):
        k, n = len(s.v), len(rows[0]); [s.v.extend(Vector(p) for p in r) for r in rows]
        for j in range(len(rows) - 1):
            for i in range(n): s.f.append((k + j * n + i, k + j * n + (i + 1) % n, k + (j + 1) * n + (i + 1) % n, k + (j + 1) * n + i)); s.m.append(mat[j] if isinstance(mat, list) else mat)
        if caps:
            for j, turn in ((0, -1), (len(rows) - 1, 1)):
                c = len(s.v); s.v.append(sum((Vector(p) for p in rows[j]), Vector()) / n)
                for i in range(n): a, b = k + j * n + i, k + j * n + (i + 1) % n; s.f.append((c, a, b)[::turn]); s.m.append((mat[0] if j == 0 else mat[-1]) if isinstance(mat, list) else mat)
        return s
    def rod(s, a, b, prof, mat, n=20, start=0):
        """along a → b; prof = [(share of the way, radius)]"""
        a, b = Vector(a), Vector(b); d = b - a; e = d.normalized(); u = e.orthogonal().normalized(); w = e.cross(u)
        return s.rings([[a + d * t + (u * math.cos(q) + w * math.sin(q)) * r for q in (start + 2 * math.pi * i / n for i in range(n))] for t, r in prof], mat)
    def pipe(s, a, b, r0, r1, mat, n=20):
        l = max((Vector(b) - Vector(a)).length, 1e-4); c = min(.035, r0 * .3, r1 * .3); h = min(.4, c / l); return s.rod(a, b, [(0, r0 - c), (h, r0), (1 - h, r1), (1, r1 - c)], mat, n)
    def ball(s, c, r, mat, n=14, m=8):
        r = (r,) * 3 if isinstance(r, (int, float)) else r; return s.rings([[(c[0] + r[0] * math.sin(p) * math.cos(q), c[1] + r[1] * math.sin(p) * math.sin(q), c[2] - r[2] * math.cos(p)) for q in (2 * math.pi * i / n for i in range(n))] for p in (math.pi * (j + .5) / m for j in range(m))], mat)
    def slab(s, pts, z0, z1, mat, grow=1.0, c=.05, mid=(0, 0)):
        """an outline drawn up, with rounded edges; its top `grow` times as large"""
        def ring(z, inset, g):
            x0 = sum(p[0] for p in pts) / len(pts); y0 = sum(p[1] for p in pts) / len(pts); out = []
            for x, y in pts: d = math.hypot(x - x0, y - y0) or 1; k = g * (1 - inset / d); out.append((x0 + (x - x0) * k + mid[0] * (1 - g), y0 + (y - y0) * k + mid[1] * (1 - g), z))
            return out
        c = min(c, (z1 - z0) * .4); g1 = 1 + (grow - 1) * c / (z1 - z0); return s.rings([ring(z0, c, 1), ring(z0 + c * .4, c * .3, 1), ring(z0 + c, 0, g1), ring(z1 - c, 0, grow), ring(z1 - c * .4, c * .3, grow), ring(z1, c, grow)], mat)
    def done(s):
        """corners with their own normals: smooth where faces meet at less than 40 degrees"""
        fn = []; at = {}
        for i, f in enumerate(s.f):
            p = [s.v[j] for j in f]; n = Vector(); [n.__iadd__(p[k].cross(p[(k + 1) % len(p)])) for k in range(len(p))]; fn.append(n)
            for j in f: at.setdefault(tuple(round(c, 4) for c in s.v[j]), []).append(i)
        mid = sum(s.v, Vector()) / len(s.v); tree = BVHTree.FromPolygons(s.v, s.f); seen, out, tri = {}, [], []; rays = [Vector((math.cos(i * 2.4) * math.sqrt(1 - z * z), math.sin(i * 2.4) * math.sqrt(1 - z * z), z)) for i in range(28) for z in [(i + .5) / 28]]
        for i, f in enumerate(s.f):
            own = fn[i].normalized(); ids = []
            for j in f:
                key = tuple(round(c, 4) for c in s.v[j]); n = Vector(); [n.__iadd__(fn[q]) for q in at[key] if fn[q].length and fn[q].normalized().dot(own) > .76]; n = n.normalized() if n.length else own; k = (key, tuple(round(c * 20) for c in n), s.m[i])
                if k not in seen:
                    q = n.to_track_quat('Z', 'Y'); p = s.v[j] + n * .012; free = sum((0 if tree.ray_cast(p, q @ r, 1.6)[0] else 1) * r.z for r in rays) / sum(r.z for r in rays); seen[k] = len(out); out.append((s.v[j], free, n, COLORS[s.m[i]]))
                ids.append(seen[k])
            tri += [(ids[0], ids[k], ids[k + 1]) for k in range(1, len(ids) - 1)]
        return out, tri
oval = lambda a, b, n=40, p=2.6, y=0: [(a * math.copysign(abs(math.cos(q)) ** (2 / p), math.cos(q)), y + b * math.copysign(abs(math.sin(q)) ** (2 / p), math.sin(q))) for q in [2 * math.pi * i / n for i in range(n)]]
HIPS = [(1.45, -1.15), (1.55, .25), (1.45, 1.55)]; SHOULDER = (1.18, -1.5, -.5); NECK = (0, -2.05, -.14); THIGH, SHIN, REACH = 1.9, 4.2, 2.5

def tank():
    b = Part(); b.slab(oval(1.35, 1.75), -.62, -.18, 'joint', 1.1); b.slab(oval(1.72, 2.2), -.2, .36, 'shell'); b.slab(oval(1.66, 2.13), .34, .42, 'seam', 1, .01); b.slab(oval(1.70, 2.18), .41, .82, 'shell', .80, .08, (0, .12)); b.slab(oval(1.02, 1.45), .80, 1.10, 'shell', .72, .08, (0, .2))
    for i in range(7): b.slab([(-.5, .62 + i * .16), (.5, .62 + i * .16), (.5, .70 + i * .16), (-.5, .70 + i * .16)], 1.07, 1.14, 'seam', 1, .01)
    for z0, z1, g, m in ((.10, .30, 1.0, 'shell'), (.30, .34, .97, 'seam'), (.34, .52, .82, 'shell')): b.slab(oval(.94, 1.05, 36, 3.2, -2.35), z0, z1, m, g, .04)
    for s in (-1, 1):
        b.slab([(s * .78, -2.0), (s * .98, -2.0), (s * .98, -3.12), (s * .80, -3.24)][::s], -.62, .12, 'shell', .97, .03); b.pipe((s * .95, -2.2, .02), (s * .95, -3.2, .0), .13, .13, 'pale', 16); b.pipe((s * .95, -3.18, .0), (s * .95, -3.23, .0), .085, .085, 'lens', 12)
        b.ball((s * 1.18, -1.5, -.5), .30, 'joint'); b.pipe((s * 1.62, .75, .62), (s * 1.62, 1.75, .62), .15, .15, 'edge', 14)
        for x, y in HIPS: b.pipe((s * (x - .45), y, .02), (s * (x + .05), y, .02), .46, .42, 'joint', 24); b.pipe((s * (x - .42), y, .02), (s * (x - .20), y, .02), .52, .52, 'shell', 24)
        path = [Vector((s * (.75 + .25 * math.sin(i / 8 * 3.14)), -.6 - i / 8 * .75, -.58 - .42 * math.sin(i / 8 * 3.14))) for i in range(9)]
        for i in range(8): b.pipe(path[i], path[i].lerp(path[i + 1], .84), .11, .11, 'seam', 8)
    b.pipe((-.55, 1.1, 1.0), (-.62, 1.3, 2.5), .018, .010, 'seam', 6); b.pipe((-.55, 1.1, 1.0), (-.56, 1.12, 1.2), .05, .04, 'joint', 8)
    e = Part(); e.pipe((0, .5, 0), (0, -.35, 0), .60, .60, 'joint', 24); e.pipe((0, -.05, 0), (0, -.88, 0), .78, .68, 'shell', 32); e.pipe((0, -.84, 0), (0, -.98, 0), .70, .64, 'joint', 32); e.pipe((0, -.95, 0), (0, -1.0, 0), .50, .48, 'seam', 28)
    e.pipe((0, -.96, 0), (0, -1.05, 0), .37, .34, 'joint', 24); e.pipe((0, -1.0, 0), (0, -1.24, 0), .17, .15, 'metal', 20); e.pipe((0, -1.23, 0), (0, -1.255, 0), .115, .11, 'spark', 16)
    for i in range(8): q = i * math.pi / 4 + .39; e.pipe((.57 * math.cos(q), -.9, .57 * math.sin(q)), (.57 * math.cos(q), -1.0, .57 * math.sin(q)), .035, .035, 'pale', 8)
    a = Part(); a.ball((0, 0, 0), .24, 'joint'); a.pipe((0, 0, 0), (0, -.7, 0), .19, .17, 'joint'); a.pipe((0, -.5, 0), (0, -1.45, 0), .33, .33, 'shell', 28); a.pipe((0, -1.42, 0), (0, -1.55, 0), .37, .37, 'edge', 28); a.slab([(-.12, -1.35), (.12, -1.35), (.12, -.6), (-.12, -.6)], .28, .46, 'shell', .9)
    d = Part(); d.pipe((0, -1.5, 0), (0, -2.5, 0), .10, .10, 'seam', 12)
    for i in range(6): q = i * math.pi / 3; x, z = .20 * math.cos(q), .20 * math.sin(q); d.pipe((x, -1.5, z), (x, -2.85, z), .068, .068, 'joint', 12); d.pipe((x, -2.84, z), (x, -2.862, z), .047, .047, 'seam', 10)
    for y in (-2.0, -2.66): d.pipe((0, y, 0), (0, y - .08, 0), .30, .30, 'pale', 28)
    t = Part(); t.pipe((0, 0, -.3), (0, 0, .3), .36, .36, 'joint'); t.pipe((0, 0, .2), (0, 0, THIGH - .06), .30, .41, 'shell', 24); t.pipe((0, 0, .62), (0, 0, .70), .345, .355, 'seam', 24); t.pipe((-.44, 0, THIGH), (.44, 0, THIGH), .36, .36, 'joint', 24)
    for q in (-1, 1): t.pipe((q * .43, 0, THIGH), (q * .50, 0, THIGH), .25, .20, 'edge', 20)
    t.pipe((.0, .40, .35), (0, .46, THIGH - .1), .06, .05, 'pale', 10)
    s = Part(); s.pipe((0, 0, .1), (0, 0, SHIN * .62), .40, .29, 'shell', 24); s.pipe((0, 0, SHIN * .60), (0, 0, SHIN), .16, .15, 'joint'); s.pipe((0, 0, SHIN * .80), (0, 0, SHIN), .25, .46, 'shell', 24); s.slab([(-.16, .22), (.16, .22), (.16, .40), (-.16, .40)], .5, 2.1, 'edge', .8)
    for q in (.30, .52): s.pipe((0, 0, SHIN * q), (0, 0, SHIN * q + .05), .395 - .17 * q, .395 - .17 * q, 'seam', 24)
    return dict(body=b, eye=e, arm=a, drum=d, thigh=t, shin=s)

def runner():
    """measures of somebody 1.68 m tall"""
    ell = lambda rows, n=18: [[(rx * math.cos(q), y + ry * math.sin(q), z) for q in (2 * math.pi * i / n for i in range(n))] for z, rx, ry, y in rows]
    hips = Part(); hips.rings(ell([(-.10, .10, .075, 0), (-.06, .150, .112, .005), (.0, .165, .122, .008), (.06, .155, .112, .004), (.10, .138, .100, 0), (.13, .134, .098, 0), (.20, .118, .088, 0)]), ['suit', 'suit', 'suit', 'suit', 'vest', 'suit'])
    for s in (-1, 1): hips.slab([(s * .13, -.05), (s * .185, -.05), (s * .185, .05), (s * .13, .05)][::s], .0, .12, 'vest', .95, .012)
    chest = Part(); chest.rings(ell([(-.02, .112, .085, 0), (.06, .125, .098, -.004), (.15, .148, .120, -.012), (.23, .152, .118, -.008), (.29, .135, .092, .002), (.325, .080, .062, .006), (.35, .050, .050, .004), (.41, .044, .046, -.004)]), ['suit', 'vest', 'vest', 'vest', 'vest', 'suit', 'skin'])
    for s in (-1, 1): chest.ball((s * .165, 0, .275), (.062, .060, .062), 'suit', 12, 6)
    chest.slab([(-.085, .09), (.085, .09), (.085, .165), (-.085, .165)], .06, .27, 'vest', .9, .02)
    head = Part(); head.ball((0, -.018, .0), (.074, .088, .102), 'skin', 16, 10); head.rod((0, -.09, -.02), (0, -.112, -.028), [(0, .016), (1, .008)], 'skin', 8)      # its middle; the neck joins below
    head.rings([[((.100 + g) * math.cos(q) * w, .018 + (.108 + g) * math.sin(q) * w, z) for q in (math.pi * (-.20 + 1.40 * i / 15) for i in range(16))] for z, w, g in ((-.115, .90, .0), (-.06, 1.02, .004), (.0, 1.0, .002), (.05, .93, .0), (.09, .72, .0), (.118, .38, .0), (.126, .05, .0))], 'hair', False)
    head.ball((0, .022, .035), (.092, .098, .092), 'hair', 16, 8); head.rings([[(x, -.092 - .010 * math.cos(x * 16) + (.012 if z > .06 else 0), z + .012 * math.sin(x * 60)) for x in (-.075, -.045, -.015, .015, .045, .075)] + [(x, -.055, z) for x in (.075, .0, -.075)] for z in (.030, .072)], 'hair')
    arm = Part(); arm.rod((0, 0, 0), (0, 0, .27), [(-.10, .025), (0, .052), (.35, .050), (1, .040), (1.08, .02)], 'suit', 12)
    fore = Part(); fore.rod((0, 0, 0), (0, 0, .24), [(-.08, .02), (0, .040), (.3, .042), (.70, .032), (.72, .040), (1.02, .038), (1.18, .036), (1.42, .018)], ['suit', 'suit', 'suit', 'vest', 'vest', 'vest', 'vest'], 12)
    thigh = Part(); thigh.rod((0, 0, 0), (0, 0, .40), [(-.10, .05), (.0, .088), (.25, .086), (.6, .070), (1, .056), (1.08, .03)], 'suit', 14); thigh.slab([(-.03, .062), (.03, .062), (.03, .10), (-.03, .10)], .12, .26, 'vest', .95, .008)
    shin = Part(); shin.rod((0, 0, 0), (0, 0, .41), [(-.10, .04), (0, .066), (.12, .062), (.15, .054), (.35, .058), (.50, .050), (.52, .060), (.85, .052), (1.02, .050), (1.05, .03)], ['vest', 'vest', 'vest', 'suit', 'suit', 'vest', 'vest', 'vest', 'vest'], 14)
    foot = Part(); foot.slab(oval(.046, .125, 18, 2.6, -.075), -.055, .035, 'vest', .8, .02, (0, .05))
    gun = Part(); gun.slab([(-.022, -.24), (.022, -.24), (.022, .16), (-.022, .16)], -.035, .035, 'metal', .9, .008); gun.pipe((0, -.22, .005), (0, -.40, .005), .013, .013, 'metal', 8); gun.slab([(-.014, -.09), (.014, -.09), (.014, -.03), (-.014, -.03)], -.18, -.03, 'metal', 1, .005); gun.slab([(-.012, .13), (.012, .13), (.012, .32), (-.012, .32)], -.05, .02, 'metal', 1, .005)
    return dict(hips=hips, chest=chest, head=head, arm2=arm, fore=fore, thigh2=thigh, shin2=shin, foot=foot, gun=gun)

def write(path):
    corners, tris, parts = bytearray(), bytearray(), {}; nv = ni = 0
    for name, p in {**tank(), **runner()}.items():
        out, tri = p.done(); k = 32000 / 5; assert len(out) < 65536
        for v, free, n, c in out: corners += struct.pack('<4h4b4B', *(round(q * k) for q in v), round(free * 32767), *(max(-127, min(127, round(q * 127))) for q in n), 0, *(round(255 * math.sqrt(q)) for q in c[:3]), round(255 * c[3]))
        for t in tri: tris += struct.pack('<3H', *t)
        parts[name] = [ni, len(tri) * 3, nv]; nv += len(out); ni += len(tri) * 3
    path.write_bytes(bytes(corners) + bytes(tris)); return dict(corners=nv, parts=parts, hips=HIPS, shoulder=SHOULDER, neck=NECK, thigh=THIGH, shin=SHIN, reach=REACH)
