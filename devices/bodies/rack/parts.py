# The rack: channels bent from sheet steel, with holes punched right through. Runs inside ../make.py (--only extras)
P, R = L['post'], L['rail']; TOP, END = -120, 720           # built longer than its picture, so the ends are never seen
px = lambda x, y, z: Vector(((x - W/2) * U, (H/2 - y) * U, z * U))

def solid(boxes=(), rods=()):
    """closed shapes in one object: boxes (x0, x1, y0, y1, z0, z1), and rods (x, y, z, radius, how long, along, stretch)"""
    verts, faces = [], []
    for x0, x1, y0, y1, z0, z1 in boxes:
        n = len(verts); verts += [px(x, y, z) for z in (z0, z1) for x, y in ((x0, y1), (x1, y1), (x1, y0), (x0, y0))]
        faces += [tuple(n + i for i in f) for f in ((3,2,1,0), (4,5,6,7), (0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7))]
    for x, y, z, r, long, along, wide in rods:
        n, m = len(verts), 28
        for s in (-1, 1):
            for i in range(m):
                a = math.tau * i / m; p, q = r * math.cos(a) + math.copysign(wide, math.cos(a)), r * math.sin(a)
                verts.append(px(x + p, y - q, z + s * long / 2) if along == 'z' else px(x + s * long / 2, y - p, z + q))
        faces += [tuple(n + i for i in reversed(range(m))), tuple(n + m + i for i in range(m))] + [(n + i, n + (i + 1) % m, n + m + (i + 1) % m, n + m + i) for i in range(m)]
    me = bpy.data.meshes.new('solid'); me.from_pydata(verts, [], faces); me.update()
    o = bpy.data.objects.new('solid', me); scene.collection.objects.link(o); return o
def cut(name, body, holes, mat, soft=.7):
    """body minus holes, its edges rounded a little"""
    for h in holes:
        m = body.modifiers.new('hole', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.solver = 'EXACT'; m.object = h
    b = body.modifiers.new('soft', 'BEVEL'); b.width = soft * U; b.segments = 2; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(40)
    me = bpy.data.meshes.new_from_object(body.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    for o in (body, *holes): bpy.data.objects.remove(o)
    me.name = name; me.materials.clear(); me.materials.append(mat); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(35)); return me

def post(x, y0, y1, name):               # open at the back; round holes in front, slots in its side
    w, d, t = P['w'], P['deep'], 2.2; at = range(math.ceil((y0 - 15) / 30), math.floor((y1 - 15) / 30) + 1)
    return cut(name, solid([(x, x + w, y0, y1, -d, 0)]), [solid([(x + t, x + w - t, y0 - 5, y1 + 5, -d - 5, -t)]),
        solid(rods=[(x + w/2, 15 + 30 * i, 0, 3.1, 12, 'z', 0) for i in at]), solid(rods=[(x + w, 15 + 30 * i, -d * .55, 4.2, 9, 'x', 3) for i in at])], M['paint'])
def rail(y, name):                       # the same, lying down; its front stands on the posts
    h, d, t, n = R['h'], R['deep'], 2.2, int(R['end'] // 30)
    return cut(name, solid([(0, R['end'], y, y + h, 2 - d + 10, 12)]), [solid([(-5, R['end'] + 5, y + t, y + h - t, -20, 12 - t)]),
        solid(rods=[(15 + 30 * i, y + h/2, 11, 2.9, 12, 'z', 3.2) for i in range(1, n)])], M['paint'])
hexbolt = lambda name, x, y, z, r=5.2, h=4.6: [turned(name, x, y, z, [(circle(r * 1.28, 40), 0), (circle(r * 1.28, 40), 1.1), (circle(r * 1.2, 40), 1.4)], M['metal']), turned(name + 'head', x, y, z + 1.2, edge(lambda i: [(a * math.cos(.35 + x + y) - b * math.sin(.35 + x + y), a * math.sin(.35 + x + y) + b * math.cos(.35 + x + y)) for a, b in hexagon(r - i)], 0, h, 1, 3), M['satin'])]
def turned(name, x, y, z, rings, mat):
    me = loft(name, rings, mat, 25); me.transform(Matrix.Translation(px(x, y, z))); return me

part('posts', post(0, TOP, END, 'left'), post(P['right'], TOP, END, 'right'))
rows = [R['y'] + R['every'] * i for i in range(-1, 5)]
part('rails', *[rail(y, f'rail{i}') for i, y in enumerate(rows)])
part('bolts', *[me for y in rows for x in (P['w'] / 2, P['right'] + P['w'] / 2) for me in hexbolt('bolt', x, y + R['h'] / 2, 12)])

# on top: a tube from post to post, with a block over each of them
ends = [(-0, P['w'] + 4), (P['right'] - 2, R['end'] + 2)]
part('head', cut('tube', solid([(8, P['right'] + 8, 2, 15, -26, 3)]), [], M['paint'], 2.4),
    *[cut(f'block{i}', solid([(a, b, -3, 20, -P['deep'] - 2, 6)]), [], M['paint'], 2.2) for i, (a, b) in enumerate(ends)],
    *[me for a, b in ends for me in hexbolt('topbolt', (a + b) / 2, 8.5, 6)])

# a foot: the post goes on down into a beam that lies on the ground from front to back, held by a plate on its side
def wedge(name, x0, x1, pts, mat):
    v = [px(x, y, z) for x in (x0, x1) for y, z in pts]; n = len(pts)
    return mesh(name, v, [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [((i + 1) % n, i, n + i, n + (i + 1) % n) for i in range(n)], mat, 20)
part('foot', post(0, -30, 36, 'stub'), cut('beam', solid([(-3, 19, 33, 43, -84, 62)]), [], M['paint'], 1.8),
    wedge('gusset', 16.2, 18.4, [(8, -32), (8, -4), (34, 34), (34, -66)], M['paint']), wedge('gusset2', 5, 11, [(12, 0), (34, 26), (34, 0)], M['paint']),
    *[cut(f'pad{i}', solid([(-5, 21, 42, 46, z - 9, z + 9)]), [], M['black'], 1) for i, z in enumerate((-72, 50))])

# what hangs on it: an empty panel with louvres, a bolt in a hole, a cable tie round a rail
lou = [me for i in range(4) for me in (cut(f'lou{i}', solid([(18, 66, 38 + i * 10, 42.4 + i * 10, -1, 5.4)]), [], M['paint'], 1.6), box(f'slot{i}', 18.5 - W/2, 65.5 - W/2, H/2 - 45 - i * 10, H/2 - 42.4 - i * 10, 3, 3.5, M['black']))]
part('plate', cut('sheet', solid([(0, 84, 0, 84, 0, 3.2)]), [], M['paint'], 1.4), *lou, *[me for x in (12, 72) for me in hexbolt('platebolt', x, 19, 3, 4.4, 3.4)])
part('bolt', *hexbolt('loose', 12, 12, 0, 5, 4.4))
M['nylon'] = material('nylon', '#d9d6c9', .45, 0, .2)
part('tie', cut('strap', solid([(9, 14, 20, 45, 12.4, 13.8), (9, 14, 19, 20.6, -6, 13.8), (9, 14, 44, 45.6, -6, 13.8)]), [], M['nylon'], .4), cut('lock', solid([(7, 16, 25, 32, 12.4, 18)]), [], M['nylon'], 1),
    wedge('tail', 9.6, 13.4, [(28, 17), (26, 24), (12, 36), (11.4, 35), (25, 22.6), (27, 16)], M['nylon']))
def assemble():
    wear(M['paint'], COL['paint'], None, .34, 1.5)
    for name in ('posts', 'rails', 'bolts', 'head', 'foot', 'plate', 'bolt', 'tie'): put(name, name)
