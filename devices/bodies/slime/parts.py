# SLIME: a glass bell jar over a petri dish on a walnut stand by Casa Lumen. The slime is drawn live (look.js); `blob` is only its still,
# for the module list, the manual and when it can't be drawn. Runs inside ../make.py.
exec(compile((HERE.parent / 'lumen.py').read_text(encoding='utf-8'), 'lumen.py', 'exec'))
exec(compile((HERE.parent / 'vessels.py').read_text(encoding='utf-8'), 'vessels.py', 'exec'))
DI, BE, C = L['dish'], L['bell'], L['creature']
M['glass'] = glassy('glass', '#f1f8f2')
M['dishglass'] = glassy('dishglass', '#e4f4ee', 0.04)
M['goo'] = flesh('goo', '#7fd13a', '#c9ff5a', 1, 0.12)
gb = M['goo'].node_tree.nodes['Principled BSDF']; gb.inputs['Transmission Weight'].default_value = .35; gb.inputs['IOR'].default_value = 1.36

# the dish: a low glass cup with a thick floor
R, h, T = DI['r'], DI['h'], DI['glass']
part('dish', revolve('dish', [(0, 0), (R - 3, 0)] + arc(R - 3, 3, 3, -90, 0, 4)[1:] + [(R, h), (R - T, h), (R - T, T * 1.8), (0, T * 1.8)], M['dishglass'], 160))

# the bell: a tall glass dome, a brass knob on top and a brass ring at its foot
BR, BH, BT, K = BE['r'], BE['h'], BE['glass'], BE['knob']
top = BH - BR * .62
outer = [(BR, 0)] + [(BR, top)] + arc(0, top, BR, 0, 90, 16)[1:]
inner = arc(0, top, BR - BT, 90, 0, 16) + [(BR - BT, 2)]
bell = revolve('bell', outer + [(0, top + BR - .1)] + inner[1:] + [(BR, 0)], M['glass'], 192)
knob = revolve('knob', [(0, 0), (6, 0), (7, 2), (5, 4)] + arc(0, 4 + K * .55, K * .55, -70, 90, 12), M['brass'], 96)
for v in knob.vertices: v.co.y += (top + BR - BT * .5) * U
foot = revolve('foot', [(BR - 3, 0), (BR + 4, 0), (BR + 5.5, 1.5), (BR + 5.5, 5), (BR + 4, 6.5), (BR - 1, 6.5), (BR - 1, 2), (BR - 3, 2)], M['brass'], 192, 40)
part('bell', bell, knob, foot)

# the still: a lump of goo, wider than high, with a dent and a smaller lump beside it
def blob_r(k, a): return 1 + .06 * math.sin(3 * a + .7) + .04 * math.sin(5 * a + 2.1)
prof = [(0, 0)] + [(52 * math.sin(math.radians(t)) ** .7 + 6, 38 * (1 - math.cos(math.radians(t)))) for t in range(10, 181, 10)]
prof = [(r, y) for r, y in prof][:-1] + [(0, 76)]
part('blob', revolve('blob', [(r * 1.0, y * .72) for r, y in prof], M['goo'], 128, 80, blob_r),
     revolve('blob2', [(0, 0)] + [(16 * math.sin(math.radians(t)), 16 * (1 - math.cos(math.radians(t)))) for t in range(15, 181, 15)], M['goo'], 64, 80))

def assemble():
    stand_up()
    put('dish', 'dish', DI['x'], B['y'], DI['z'])
    put('bell', 'bell', BE['x'], B['y'] - DI['glass'] * 1.8, BE['z'])
    put('blob', 'blob', C['x'], B['y'] - DI['glass'] * 1.8, C['z'])
    for o in objs['blob']:
        if 'blob2' in o.name: o.location.x += 58 * U; o.location.z += 18 * U
