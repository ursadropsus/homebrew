"""The horses of the steppe, small, sturdy and heavy-headed, and their riders. One skeleton for both: horse(pose) puts tapered limbs together, melts them into one skin and
combs mane and tail onto it. x = forwards, y = to its left, z = up, in metres. Used by make.py."""
from blend import *
V = lambda *a: Vector(a)

def _limb(v, f, a, b, r0, r1, flat=1.0, n=14):
    """a tapered limb with round ends; flat = how thick it is sideways"""
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; d = d.normalized() if L > 1e-5 else V(0, 0, 1); s = d.cross(V(0, 1, 0)); s = s.normalized() if s.length > .05 else V(1, 0, 0); q = d.cross(s); k = len(v); prof = []
    for i in range(6): w = math.pi / 2 * (i / 5 - 1); prof.append((r0 * math.sin(w), r0 * math.cos(w)))
    for i in range(6): w = math.pi / 2 * i / 5; prof.append((L + r1 * math.sin(w), r1 * math.cos(w)))
    for h, r in prof:
        for i in range(n):
            w = 2 * math.pi * i / n; o = s * math.cos(w) * r + q * math.sin(w) * r; o.y *= flat; v.append(a + d * h + o)
    for j in range(len(prof) - 1): f += [(k + j * n + i, k + j * n + (i + 1) % n, k + (j + 1) * n + (i + 1) % n, k + (j + 1) * n + i) for i in range(n)]
def melt(name, limbs, mat, voxel=.014, soft=9):
    """many limbs → one skin"""
    v, f = [], []
    for l in limbs: _limb(v, f, *l)
    me = mesh(name, v, f, mat, True); o = bpy.data.objects.new(name, me); scene.collection.objects.link(o)
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = soft
    out = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); out.materials.clear(); out.materials.append(M[mat]); out.shade_smooth(); return out
def hair(name, locks, mat, thick=.004):
    """locks = [(root, [points])]: each a strand that thins out"""
    v, f = [], []
    for pts in locks:
        k = len(v); n = len(pts)
        for j, p in enumerate(pts):
            d = (pts[min(n - 1, j + 1)] - pts[max(0, j - 1)]).normalized(); s = d.orthogonal().normalized(); t = d.cross(s); r = thick * (1 - (j / (n - 1)) ** 2 * .85)
            v += [p + s * math.cos(w) * r + t * math.sin(w) * r for w in (0, 2.09, 4.19)]
        f += [(k + j * 3 + i, k + j * 3 + (i + 1) % 3, k + j * 3 + 3 + (i + 1) % 3, k + j * 3 + 3 + i) for j in range(n - 1) for i in range(3)]
    return mesh(name, v, f, mat, True)
def fall(p, d, length, n=7, weight=.35, wob=.02, r=R):
    """a strand that leaves p towards d and falls"""
    out = [Vector(p)]; d = Vector(d).normalized(); w = V(r.uniform(-1, 1), r.uniform(-1, 1), 0) * wob
    for j in range(n): d = (d + V(0, 0, -weight) + w * math.sin(j * 1.7)).normalized(); out.append(out[-1] + d * (length / n))
    return out
turned = lambda p, o, a: V(o[0] + (p[0] - o[0]) * math.cos(a) + (p[2] - o[2]) * math.sin(a), p[1], o[2] - (p[0] - o[0]) * math.sin(a) + (p[2] - o[2]) * math.cos(a))      # round a point, a > 0 = nose down

STAND = dict(legs=[(.02, .02), (-.03, .0), (.04, .04), (-.10, .02)], neck=.0, head=.0, pitch=0, lift=0, tail=0)
def gallop(p):
    """the pose at p (0..1) of one stride: hind feet, then the front ones, then all four gathered under it in the air"""
    legs = []
    for front, off in ((1, .42), (1, .54), (0, .0), (0, .12)):
        a = 2 * math.pi * (p - off); swing = math.cos(a) * (.68 if front else .72); legs.append((swing + (.10 if front else -.06), max(0, -math.sin(a + .35)) ** 1.0 * (1.75 if front else 1.35)))
    w = 2 * math.pi * p; return dict(legs=legs, neck=.38 + .13 * math.sin(w + .4), head=-.22, pitch=.075 * math.sin(w + 2.4), lift=.05 * math.cos(w - 5.2), tail=1)
def horse(pose, coat='coat', hairs='mane', detail=1.0, seed=3, side=-1):
    """→ [meshes] and where things sit: { 'saddle', 'mouth', 'poll' }"""
    r = random.Random(seed); body, mid = [], (0, 0, 1.0); B = lambda x, y, z: turned((x, y, z), mid, pose['pitch']) + V(0, 0, pose['lift'])
    L = lambda a, b, r0, r1, flat=1.0: body.append((a, b, r0, r1, flat))
    L(B(.40, 0, 1.00), B(-.05, 0, .955), .265, .300, .84); L(B(-.05, 0, .955), B(-.48, 0, 1.03), .300, .265, .86); L(B(.40, 0, 1.17), B(.12, 0, 1.17), .115, .085, .7); L(B(.12, 0, 1.17), B(-.50, 0, 1.19), .085, .10, .9); L(B(.55, 0, .98), B(.46, 0, .86), .17, .15, .95); L(B(-.60, 0, 1.08), B(-.66, 0, 1.0), .19, .17, .85)
    root, bend = (.44, 0, 1.10), pose['neck']; N = lambda x, z, y=0: B(*turned((x, y, z), root, bend)); L(N(.44, 1.04), N(.70, 1.32), .235, .165, .62); L(N(.70, 1.32), N(.93, 1.55), .165, .122, .60)
    poll = (.95, 0, 1.58); H = lambda x, z, y=0: N(*(lambda q: (q.x, q.z, q.y))(turned((x, y, z), poll, pose['head'])))
    L(H(.93, 1.57), H(1.08, 1.47), .115, .118, .70); L(H(1.02, 1.44), H(1.10, 1.40), .105, .085, .66); L(H(1.10, 1.47), H(1.29, 1.27), .098, .070, .72); L(H(1.29, 1.265), H(1.335, 1.215), .070, .058, .84); L(H(1.29, 1.20), H(1.31, 1.18), .040, .036, .8)
    for s in (-1, 1): L(H(1.075, 1.535, s * .062), H(1.11, 1.50, s * .064), .030, .026)
    ears = []
    for s in (-1, 1): ears.append((H(.935, 1.665, s * .050), H(.945, 1.79, s * .075), .034, .010, .7))
    hoofs = []
    for i, (sw, fl) in enumerate(pose['legs']):
        s = -1 if i % 2 else 1; front = i < 2
        if front:
            o = (.42, s * .135, .93); knee = turned((.43, s * .13, .50), o, -sw); L(B(*o), B(*turned((.40, s * .135, .74), o, -sw)), .145, .092, .72); L(B(*turned((.40, s * .135, .74), o, -sw)), B(*knee), .085, .052); L(B(*knee), B(*knee), .056, .056)
            w = -sw + fl; ank = turned((knee.x, knee.y, knee.z - .315), knee, w); L(B(*knee), B(*ank), .044, .036); toe = turned((ank.x + .055, ank.y, ank.z - .105), ank, w + fl * .35)
        else:
            o = (-.50, s * .135, 1.02); st = turned((-.40, s * .15, .74), o, -sw * .75); L(B(*o), B(*st), .205, .125, .66); hk = turned((-.665, s * .13, .50), o, -sw - fl * .12); L(B(*st), B(*hk), .115, .054, .8); L(B(*hk), B(*hk), .060, .060)
            w = -sw + fl; ank = turned((hk.x + .035, hk.y, hk.z - .345), hk, w); L(B(*hk), B(*ank), .046, .037); toe = turned((ank.x + .055, ank.y, ank.z - .105), ank, w + fl * .35)
        L(B(*ank), B(*toe), .040, .044); hoofs.append((B(*toe), B(*(toe + (toe - ank) * .42)), .050, .058, .95))
    out = [melt('horse', body, coat, .013 / detail, 8), melt('ears', ears, coat, .008, 3), melt('hoofs', hoofs, 'hoof', .014, 2)]
    locks = []; n = int(900 * detail)
    for i in range(n):                                # the mane: from the withers to between the ears, falling to the side we see, with some that stand up
        t = r.random(); x, z = (.50 + .45 * t, 1.245 + .43 * t); p = N(x - .055, z + .035, r.uniform(-.03, .03)); s = side if r.random() < .72 else -side
        wind = V(-.7 - .8 * r.random(), 0, .25) if pose['tail'] else V(-.18, 0, .30); locks.append(fall(p, V(0, s * r.uniform(.4, .95), r.uniform(.2, .7)) + wind, r.uniform(.16, .34) * (1 if pose['tail'] else 1.05), 7, .12 if pose['tail'] else .42, .05, r))
    for i in range(int(130 * detail)): locks.append(fall(H(.955 + r.uniform(-.03, .02), 1.685, r.uniform(-.035, .035)), V(.6, r.uniform(-.5, .5), .25), r.uniform(.14, .24), 6, .45, .05, r))
    for i in range(int(620 * detail)):
        p = B(-.80, r.uniform(-.035, .035), 1.14 + r.uniform(-.05, .03))
        locks.append(fall(p, V(-1.0, r.uniform(-.15, .15), .15 + r.uniform(-.25, .25)), r.uniform(.6, .95), 10, .07, .12, r) if pose['tail'] else fall(p, V(-.75, r.uniform(-.2, .2), .10), r.uniform(.70, 1.02), 12, .52, .035, r))
    out.append(hair('hair', locks, hairs, .0045 / detail ** .5)); return out, {'saddle': B(-.02, 0, 1.24), 'mouth': H(1.30, 1.22), 'poll': H(.95, 1.62), 'B': B, 'H': H, 'N': N}

def rider(B, kind, seed=1):
    """somebody in the saddle, leaning forward: 0 = with a lance, 1 = with a bow, 2 = with a torch held up. B = the horse's own place to put things"""
    r = random.Random(seed); out = []; P = lambda x, z, y=0: B(x, y, z); cloth, metal, l = [], [], []
    for s in (-1, 1): cloth += [(P(-.02, 1.30, s * .12), P(.20, 1.04, s * .30), .12, .085), (P(.20, 1.04, s * .30), P(.10, .68, s * .29), .078, .052), (P(.10, .66, s * .29), P(.24, .63, s * .30), .048, .038)]
    cloth += [(P(-.06, 1.30), P(.05, 1.72), .175, .185, 1.05), (P(.05, 1.72), P(.07, 1.80), .19, .12, 1.15), (P(-.10, 1.30), P(-.28, 1.12, .16), .15, .09), (P(-.10, 1.30), P(-.28, 1.12, -.16), .15, .09)]
    head = P(.13, 1.97); l.append((P(.09, 1.84), head, .06, .105)); metal += [(P(.115, 2.02), P(.10, 2.13), .122, .060), (P(.10, 2.13), P(.09, 2.27), .035, .008)]; cloth.append((P(.125, 1.985), P(.12, 2.00), .135, .135))
    hand = {0: P(.30, 1.42, -.30), 1: P(.62, 1.70, -.14), 2: P(.22, 2.12, -.30)}[kind]; sh = P(.06, 1.70, -.20); el = (sh + hand) / 2 + V(-.08, -.06, -.10 if kind != 2 else 0); cloth += [(sh, el, .075, .058), (el, hand, .055, .042), (P(.06, 1.70, .20), P(.20, 1.46, .26), .075, .055), (P(.20, 1.46, .26), P(.42, 1.36, .10), .052, .040)]
    out += [melt('coat_', cloth, 'cloth', .016, 5), melt('face', l, 'skin', .014, 3), melt('helm', metal, 'metal', .010, 2)]
    out.append(hair('plume', [fall(P(.09, 2.26), V(-1, r.uniform(-.2, .2), .25), r.uniform(.18, .32), 5, .15, .08, r) for _ in range(50)], 'mane', .005))
    out.append(tube('quiver', P(-.22, 1.22, -.26), P(-.02, 1.62, -.30), .055, .065, 'hide', 8))
    if kind == 0:
        a, b = P(-.95, 1.20, -.36), P(1.75, 1.93, -.24); out += [tube('lance', a, b, .017, .013, 'wood', 6), tube('point', b, b + (b - a).normalized() * .26, .032, .002, 'metal', 5)]; q = b - (b - a).normalized() * .05
        out.append(hair('horsetail', [fall(q, V(-1, r.uniform(-.2, .2), -.05), r.uniform(.30, .55), 7, .10, .1, r) for _ in range(90)], 'mane', .006))
    if kind == 1:
        pts = [P(.62 + .16 * math.sin(math.pi * t) - (.10 if t in (0, 1) else 0), 1.18 + 1.04 * t, -.14) for t in [i / 10 for i in range(11)]]; out.append(hair('bow', [pts, pts[::-1]], 'wood', .020)); out.append(tube('string', pts[0], pts[-1], .004, .004, 'mane', 4))
    if kind == 2:
        out += [tube('stick', P(.20, 1.98, -.30), P(.26, 2.62, -.32), .020, .026, 'wood', 6), tube('pitch', P(.25, 2.56, -.32), P(.27, 2.76, -.32), .050, .045, 'mane', 8)]
    # the saddle under it, high in front and behind
    out.append(melt('saddle', [(P(-.32, 1.31), P(.22, 1.30), .10, .10, 1.7), (P(.24, 1.30), P(.27, 1.47), .08, .04, 1.9), (P(-.34, 1.32), P(-.40, 1.46), .08, .05, 2.2), (P(-.30, 1.22, .17), P(.18, 1.10, .25), .06, .05), (P(-.30, 1.22, -.17), P(.18, 1.10, -.25), .06, .05)], 'hide', .016, 4)); return out
