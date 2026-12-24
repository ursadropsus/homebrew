# MUSIC BOX: a birch case, a well lined with green baize, a steel comb screwed to a bridge, a strip of paper over two nickel rollers, a bearing for the crank (the crank itself turns, so the page draws it). Runs inside ../make.py
M['birch'] = material('birch', '#c79f68', .5, 0, .35); M['baize'] = material('baize', '#1f4a35', .97); M['steel'] = material('steel', '#aeb4ba', .26, 1); M['nickel'] = material('nickel', '#d9d6cd', .16, 1); M['sheet'] = material('sheet', '#efe4c6', .88); M['pit'] = material('pit', '#0e1a14', .95); M['bridge'] = material('bridge', '#6b4a2b', .5, 0, .3); M['cap'] = material('cap', '#efe5cd', .45, 0, .3)
p, t, c, k = L['paper'], L['teeth'], L['comb'], L['crank']
part('case', loft('case', edge(lambda i: rounded(W, H, L['corner'], i, 8), -D, 0, 5, 6), M['paint'], 40))
def block(name, w, h, z0, z1, mat, r=3, b=1.2): return loft(name, edge(lambda i: rounded(w, h, r, i, 6), z0, z1, b, 3), mat, 50)
def lying(name, rad, length, mat):       # a roller standing up and down the front
    me = loft(name, edge(lambda i: circle(rad - i, 64), 0, length, 1.2, 3), mat, 30); me.transform(Matrix.Translation((0, length / 2 * U, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'X')); return me
ww, wh = 612, 236
part('well', loft('wellrim', [(rounded(ww + 10, wh + 10, 13), 0), (rounded(ww + 10, wh + 10, 13), 3), (rounded(ww + 6, wh + 6, 11), 4.6), (rounded(ww + 1, wh + 1, 9), 4.2), (rounded(ww, wh, 8), .6)], M['nickel'], 40, cap=False), loft('wellfloor', [(rounded(ww + 2, wh + 2, 8), 0), (rounded(ww + 2, wh + 2, 8), .8)], M['baize'], 30))
part('bridge', block('bridgewood', 62, 214, 0, 9, M['bridge'], 5, 2))
part('back', block('combback', 40, 210, 9, 13, M['steel'], 2, .8), *[me for i in range(3) for me in [loft(f'cs{i}', edge(lambda q: circle(6.5 - q, 40), 13, 16.5, 1, 3), M['nickel'], 40)]][:1])
part('screw', loft('screwhead', edge(lambda q: circle(7 - q, 48), 13, 17, 1.2, 3), M['nickel'], 40), box('slot', -5.4, 5.4, -.8, .8, 16.6, 17.15, M['pit']))
for r in range(t['n']):          # low teeth are long and wide, high ones short: they all end over the same line
    root = 96 + 34 * (r / (t['n'] - 1)) ** 1.1; tip = t['tip']; w = 3.9 - .9 * r / (t['n'] - 1)
    part(f'tooth{r}', loft(f'bar{r}', [([(root - 8, -w), (tip - 5, -w * .82), (tip, 0), (tip - 5, w * .82), (root - 8, w)], 10.4), ([(root - 8, -w), (tip - 5, -w * .82), (tip, 0), (tip - 5, w * .82), (root - 8, w)], 12.2), ([(root - 8, -w + .7), (tip - 6, -w * .82 + .6), (tip - 2, 0), (tip - 6, w * .82 - .6), (root - 8, w - .7)], 12.9)], M['steel'], 30))
    if r < 9: part(f'lead{r}', block(f'leadlump{r}', 15 - r, w * 1.5, 7.5, 10.4, M['pit'], 1, .5))      # lead under the low ones makes them lower
part('sheet', box('sheetflat', -p['w'] / 2, p['w'] / 2, -p['h'] / 2, p['h'] / 2, 4, 5, M['sheet']))
part('roller', lying('rollerrod', 6.5, p['h'] + 12, M['nickel'])); part('rollercap', lying('rollerend', 9, 6, M['bridge']))
part('bearing', loft('bearplate', edge(lambda i: circle(24 - i, 96), 0, 5, 1.6, 4), M['nickel'], 40), loft('bearbush', edge(lambda i: circle(10 - i, 64), 5, k['z'], 1.4, 3), M['bridge'], 40))
b = L['buttons'][0]; part('blank', block('blankkey', b['w'], b['h'], 0, 9, M['cap'], 7, 2.4)); part('blankrim', loft('blankedge', [(rounded(b['w'] + 7, b['h'] + 7, 10), 0), (rounded(b['w'] + 7, b['h'] + 7, 10), 1.4), (rounded(b['w'] + 5, b['h'] + 5, 9), 2)], M['bridge'], 40))
part('plate', block('noteplate', L['note']['w'] + 8, L['note']['h'] + 2, 0, 2.4, M['nickel'], 4, .8), loft('notepaper', [(rounded(L['note']['w'], L['note']['h'] - 5, 2), 2.4), (rounded(L['note']['w'], L['note']['h'] - 5, 2), 2.7)], M['sheet']))
def veined(m, dark, much=.55):            # the grain of the wood, over what is painted on it
    nt = m.node_tree; N, K = nt.nodes, nt.links; b = N['Principled BSDF'].inputs['Base Color']; was = b.links[0].from_socket
    co = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.55, 11, 3); K.new(co.outputs['Object'], mp.inputs['Vector'])
    n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2.6; n.inputs['Detail'].default_value = 7; n.inputs['Distortion'].default_value = 1.1; K.new(mp.outputs[0], n.inputs['Vector'])
    r = N.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .46; r.inputs['From Max'].default_value = .72; r.inputs['To Max'].default_value = much; K.new(n.outputs[0], r.inputs['Value'])
    x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; p_, q_ = [s for s in x.inputs if s.type == 'RGBA'][:2]; K.new(was, p_); q_.default_value = linear(dark); K.new(r.outputs[0], x.inputs[0]); K.new([s for s in x.outputs if s.type == 'RGBA'][0], b)
def heart(s): return [(s * 16 * math.sin(a) ** 3 / 16, s * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a)) / 16) for a in [math.tau * i / 60 for i in range(60)]]
M['inlay'] = material('inlay', '#8f2f24', .5, 0, .3); M['leaf'] = material('leafgreen', '#2f5a40', .55, 0, .25); M['line'] = material('line', '#6b4a2b', .5, 0, .3)
def petal(l, w, a, x, y): return [(x + math.cos(a) * u - math.sin(a) * v, y + math.sin(a) * u + math.cos(a) * v) for u, v in [(l * i / 14, w * math.sin(math.pi * i / 14)) for i in range(15)] + [(l * i / 14, -w * math.sin(math.pi * i / 14)) for i in range(13, 0, -1)]]
part('flower', loft('flowerheart', [(heart(9), .05), (heart(9), .45)], M['inlay']), *[loft(f'petal{i}', [(petal(17, 3.4, a, x, y), .05), (petal(17, 3.4, a, x, y), .4)], M['leaf']) for i, (a, x, y) in enumerate(((.35, 11, -3), (math.pi - .35, -11, -3), (-.35, 9, -9), (math.pi + .35, -9, -9)))])
part('stringing', loft('stringring', [(rounded(W - 18, H - 18, 9), .05), (rounded(W - 18, H - 18, 9), .4), (rounded(W - 21, H - 21, 8), .4), (rounded(W - 21, H - 21, 8), .05)], M['line'], 40, cap=False))
if ONLY & {'thumb', 'sketch'}:
    a = -.75; ex, ey = math.cos(a) * k['r'], -math.sin(a) * k['r']; nx, ny = -ey / k['r'], ex / k['r']
    part('hole', loft('holedisc', [(circle(3.8, 32), 5.02), (circle(3.8, 32), 5.12)], M['pit']))
    part('crank', loft('crankarm', edge(lambda i: [(nx * (5.5 - i), ny * (5.5 - i)), (ex + nx * (5.5 - i), ey + ny * (5.5 - i)), (ex - nx * (5.5 - i), ey - ny * (5.5 - i)), (-nx * (5.5 - i), -ny * (5.5 - i))][::-1], k['z'], k['z'] + 5, 1, 2), M['nickel'], 30), loft('cranknut', edge(lambda i: circle(7.5 - i, 48), k['z'] + 5, k['z'] + 9, 1, 3), M['nickel'], 40),
         loft('crankknob', [([(ex + x, ey + y) for x, y in circle(rr, 48)], k['z'] + 5 + zz) for rr, zz in ((7.5, 0), (9.5, 8), (11.4, 18), (11, 25), (8, 29.5), (3, 31))], M['inlay'], 50))
def assemble():
    wear(M['paint'], COL['paint'], printed(), .04, 4, (W, H, 0), ('#8a6236', 0)); veined(M['paint'], '#b07a42'); put('case', 'case')
    put('stringing', 'stringing'); put('flower0', 'flower', k['x'], 274); put('flower1', 'flower', k['x'], 66)
    mx, my = 30 + ww / 2, 42 + wh / 2 + 4; put('well', 'well', mx + 1, my)
    top = t['y'] - (t['n'] - 1) * t['pitch'] / 2; put('bridge', 'bridge', 76, top); put('back', 'back', 84, top)
    for i, y in enumerate((-80, 0, 80)): put(f'screw{i}', 'screw', 80, top + y)
    put('sheet', 'sheet', p['x'] + p['w'] / 2, p['y'] + p['h'] / 2)
    for i, x in enumerate((p['x'] + 4, p['x'] + p['w'] - 3)):
        put(f'roller{i}', 'roller', x, p['y'] + p['h'] / 2, 1 if i == 0 else 4)
    for r in range(t['n']):
        put(f'tooth{r}', f'tooth{r}', 0, t['y'] - r * t['pitch'])
        if r < 9: put(f'lead{r}', f'lead{r}', t['tip'] - 14, t['y'] - r * t['pitch'])
    put('bearing', 'bearing', k['x'], k['y']); put('plate', 'plate', L['note']['x'] + L['note']['w'] / 2, L['note']['y'] + L['note']['h'] / 2)
    put('blankrim', 'blankrim', b['x'], b['y']); put('blank', 'blank', b['x'], b['y'])
    if ONLY & {'thumb', 'sketch'}:       # what the page draws: a tune on the paper, and the crank
        for i, (cc, r) in enumerate(((1, 14), (1, 0), (3, 13), (4, 11), (3, 4), (5, 4), (7, 12), (7, 5), (9, 9), (9, 9), (11, 7), (13, 10), (13, 3), (14, 11), (15, 12), (16, 8), (19, 11), (19, 4), (21, 13), (22, 14), (23, 16), (25, 14), (25, 0), (27, 12), (28, 10), (29, 9))): put(f'hole{i}', 'hole', t['tip'] + 6 + cc * 14, t['y'] - r * t['pitch'])
        put('crank', 'crank', k['x'], k['y'])
