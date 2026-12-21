# FIREFLIES: a glass lantern with a brass cage and cap on a walnut stand by Casa Lumen, moss on its floor. The flies are drawn live
# (look.js); `flies` is only their still, for the module list, the manual and when they can't be drawn. Runs inside ../make.py.
exec(compile((HERE.parent / 'lumen.py').read_text(encoding='utf-8'), 'lumen.py', 'exec'))
exec(compile((HERE.parent / 'vessels.py').read_text(encoding='utf-8'), 'vessels.py', 'exec'))
LA, C = L['lantern'], L['creature']
M['glass'] = glassy('glass', '#f4f1e6')
M['moss'] = material('moss', '#3d5a26', 0.85); lumpy(M['moss'], 160, .9)
M['spark'] = material('spark', '#fff3a0', .4); sb = M['spark'].node_tree.nodes['Principled BSDF']
sb.inputs['Emission Color'].default_value = linear('#ffe66a'); sb.inputs['Emission Strength'].default_value = 25

R, Hh, T = LA['r'], LA['h'], LA['glass']
glass = revolve('glass', [(R, 0), (R, Hh), (R - T, Hh), (R - T, 0)], M['glass'], 160)
# brass: a foot, a cap like a little roof with a ring to carry it by, and bars round the glass
foot = revolve('foot', [(R - 4, 0), (R + 6, 0), (R + 7.5, 2), (R + 7.5, 9), (R + 6, 11), (R - 4, 11)], M['brass'], 160, 40)
cap = revolve('cap', [(R - 4, 0), (R + 7, 0), (R + 8, 2), (R + 8, 7), (R + 4, 10)] + [(R * .9 * (1 - i / 10) + 6, 10 + 30 * (i / 10) ** 1.3) for i in range(1, 11)] + [(5, 42), (0, 43)], M['brass'], 160, 40)
for v in cap.vertices: v.co.y += (Hh - 2) * U
ring = []
n = 40
for i in range(n):
    a = math.tau * i / n
    for j in range(12):
        b = math.tau * j / 12
        ring.append(((0 + (11 + 2.2 * math.cos(b)) * math.cos(a)) * U, (Hh + 54 + (11 + 2.2 * math.cos(b)) * math.sin(a)) * U, 2.2 * math.sin(b) * U))
rfaces = [(i * 12 + j, ((i + 1) % n) * 12 + j, ((i + 1) % n) * 12 + (j + 1) % 12, i * 12 + (j + 1) % 12) for i in range(n) for j in range(12)]
handle = mesh('ring', ring, rfaces, M['brass'], 60)
bars = []
for k in range(LA['bars']):
    a = math.tau * (k + .5) / LA['bars']; bx, bz = (R + 2.5) * math.cos(a), (R + 2.5) * math.sin(a)
    prof = revolve(f'bar{k}', [(0, 8), (2, 8), (2, Hh), (0, Hh)], M['brass'], 12, 40)
    for v in prof.vertices: v.co.x += bx * U; v.co.z += bz * U
    bars.append(prof)
part('lantern', glass, foot, cap, handle, *bars)
# inside: earth with moss
part('moss', revolve('mosss', [(R - T - .5, 0), (R - T - .5, 9)] + [(math.cos(math.radians(a)) * (R - T - 1), 9 + math.sin(math.radians(a)) * 14) for a in range(10, 91, 10)], M['moss'], 128))
# the still: a few flies, glowing
import random
random.seed(4)
flies = []
for i in range(9):
    s = revolve(f'fly{i}', arc(0, 2.6, 2.6, -90, 90, 6), M['spark'], 16, 80)
    x, y, z = (random.random() - .5) * R * 1.3, 30 + random.random() * (Hh - 60), (random.random() - .5) * R
    for v in s.vertices: v.co.x += x * U; v.co.y += y * U; v.co.z += z * U
    flies.append(s)
part('flies', *flies)

def assemble():
    stand_up()
    put('lantern', 'lantern', LA['x'], B['y'], LA['z'])
    put('moss', 'moss', LA['x'], B['y'], LA['z'])
    put('flies', 'flies', LA['x'], B['y'], LA['z'])
