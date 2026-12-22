# TREMOLO: a ship's lamp: a thick ribbed lens in a brass ring, behind two bars of a cage. The light itself is drawn on the page. Runs inside ../make.py
exec(compile((HERE.parent / 'sundvakt.py').read_text(encoding='utf-8'), 'sundvakt.py', 'exec'))
q = L['lens']; R = q['r']
M['glass'] = material('glass', COL['lens'], 0.14, 0, 1)
part('flange', loft('flange', edge(lambda i: circle(R + 15 - i, 160), 0, 3, 1.2, 3), M['satin']))
part('ring', rim(lambda i: circle(R + 8 - i, 160)))
# a Fresnel lens: rings like steps of a shallow dome, each with its own little slope
steps, rings = 7, []
for k in range(steps):
    a, z = R * (1 - k / steps * .86), 3 + 15 * (1 - (1 - k / steps) ** 2)
    rings += [(circle(a, 160), z), (circle(a - R * .86 / steps * .25, 160), z + 3.6), (circle(a - R * .86 / steps * .9, 160), z + 1.6)]
rings += [(circle(R * .13 * f, 160), 21 + 3 * (1 - f * f)) for f in (1, .8, .5, .2)]
part('lens', loft('lens', rings, M['glass'], 26))
def tube(name, points, r, mat, n=16):       # a round bar along points in the x-z plane
    verts, faces = [], []
    for i, (x, z) in enumerate(points):
        a, b = points[max(0, i - 1)], points[min(len(points) - 1, i + 1)]; d = math.atan2(b[1] - a[1], b[0] - a[0])
        for k in range(n): w = math.tau * k / n; verts.append(((x - math.sin(d) * r * math.cos(w)) * U, r * math.sin(w) * U, (z + math.cos(d) * r * math.cos(w)) * U))
    for i in range(len(points) - 1):
        for k in range(n): faces.append((i*n + k, i*n + (k+1) % n, (i+1)*n + (k+1) % n, (i+1)*n + k))
    return mesh(name, verts, [f[::-1] for f in faces], mat, 80)
part('bar', tube('bar', [((R + 9) * math.cos(a), 2 + 28 * math.sin(a) ** .7) for a in [math.pi * k / 40 for k in range(41)]], 2.6, M['brass']))
def assemble():
    wear(M['paint'], COL['paint'], printed()); put('body', 'body'); x, y = q['x'], q['y']
    put('flange', 'flange', x, y); put('ring', 'ring', x, y); put('lens', 'lens', x, y); rivets('rivet', x, y, R + 11.6, 10, 2.8)
    put('bar0', 'bar', x, y)
    for o in objs['bar0']: o.rotation_euler.z = math.radians(90)
