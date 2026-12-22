# CHICHA BAND: congas, a cowbell and a cymbal, a guiro, a speaker, a transistor organ, and a sparkling guitar lying across with its four pedals. Runs inside ../make.py
exec(compile((HERE.parent / 'fosforo.py').read_text(encoding='utf-8'), 'fosforo.py', 'exec'))
M['hide'] = material('hide', '#efe0c0', .6); M['worn'] = material('worn', '#cdb48a', .7); M['gold'] = material('gold', '#e2b04a', .24, 1); M['gourd'] = material('gourd', '#c4752a', .34, 0, .6); M['groove'] = material('groove', '#4a230c', .7); M['cone'] = material('cone', '#24212b', .75); M['cap'] = material('cap', '#3a3644', .45)
M['rosewood'] = material('rosewood', '#2c1710', .4, 0, .3); M['maple'] = material('maple', '#e0b26c', .35, 0, .5); M['pearl'] = material('pearl', '#f4efe2', .3, 0, .5); M['wood'] = material('wood', '#8c2e1e', .35, 0, .6)
# sparkling lacquer: flakes of metal under a clear coat
M['sparkle'] = material('sparkle', '#ff5a1f', .3, .55, 1); nt = M['sparkle'].node_tree; b = nt.nodes['Principled BSDF']; v = nt.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 130; r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = linear('#d43a08'); r.color_ramp.elements[1].color = linear('#ffc04a'); r.color_ramp.elements[0].position = .25; r.color_ramp.elements[1].position = .95
co = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(co.outputs['Object'], v.inputs['Vector']); nt.links.new(v.outputs['Color'], r.inputs['Fac']); nt.links.new(r.outputs[0], b.inputs['Base Color'])

for q in L['boxes']: part('floor_' + q['id'], *floor(q['w'], q['h'], q['color']))
def drum(r):                            # a conga from above: a wooden rim, a chrome hoop, hide, five hooks
    hooks = [moved(block(f'hook{k}', 5, 7, 3, 13, M['chrome'], 1.5, 1), (r - 1) * math.cos(a), (r - 1) * math.sin(a), a - math.pi / 2) for k in range(5) for a in [math.tau * k / 5 + .5]]
    return turned('shell', [(r + 2, 0), (r + 2, 5), (r, 6)], M['wood']), turned('hoop', [(r + .5, 5), (r + .5, 10), (r - 1, 11.6), (r - 3, 11.4), (r - 4, 8.6)], M['chrome']), disc('hide', r - 3.5, 9, M['hide']), disc('worn', (r - 3) * .46, 9.3, M['worn']), *hooks
def plate(r): return turned('plate', [(r, 13), (r, 13.6)] + [(r * (1 - .72 * i / 14), 13.6 + 3 * (i / 14) + (.22 if i % 2 else 0)) for i in range(1, 15)], M['gold']), dome('bell', r * .28, 16.4, 4, M['gold']), dome('nut', 3, 20, 3, M['steel'])
def cone(r):
    ribs = [(r - 5 - i * .5, 5 + (1.3 if i % 2 else 0)) for i in range(9)]
    return turned('basket', [(r + 3, 0), (r + 3, 5), (r + 1, 7), (r - 2, 7), (r - 4, 5)], M['steel']), turned('surround', [(r - 3, 5)] + ribs, M['rubber']), turned('paper', [(r - 9, 5), (r * .3, -.5)] , M['cone']), dome('cap', r * .32, -.5, 6, M['cap'])
MAKE = {'drum': drum, 'plate': plate, 'cone': cone}
for q in L['moves']: part(f"{q['kind']}{q['r']}", *MAKE[q['kind']](q['r']))
part('cowbell', loft('bell', [([(-15, -20), (15, -20), (10, 20), (-10, 20)], 2), ([(-14, -19), (14, -19), (9, 19), (-9, 19)], 13), ([(-12, -17), (12, -17), (8, 17), (-8, 17)], 15)], M['chrome'], 20), box('mouth', -14, 14, -21, -19.5, 3, 12, M['pit']), block('clamp', 9, 9, 13, 19, M['rubber'], 2))
GO = L['gourd']; gw = GO['w']             # the guiro: a long gourd with a neck, ridges across it
half = [(-.5, 0), (-.47, .11), (-.36, .185), (-.2, .2), (-.02, .175), (.16, .12), (.3, .075), (.42, .06), (.49, .04)]; line = curve([(x * gw, -y * gw) for x, y in half] + [(.5 * gw, 0)] + [(x * gw, y * gw) for x, y in half[::-1][:-1]], 8)
part('gourd', loft('gourd', [([(x * (1 - .06 * k / 9), y * math.cos(math.radians(9 * k))) for x, y in line], 2 + 17 * math.sin(math.radians(9 * k))) for k in range(9)], M['gourd'], 80))
tall = lambda x: next((a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) for a, b in zip(half, half[1:]) if a[0] <= x <= b[0]), .05) * gw
part('ridges', *[box(f'ridge{i}', x * gw - 1, x * gw + 1, -tall(x) * .5, tall(x) * .5, 14, 19.6, M['groove']) for i in range(19) for x in [-.36 + i * .031]]); part('hole', disc('hole', 5, 19.5, M['pit']))
OR = L['organ']; kw = OR['w'] / OR['keys']; part('bed', block('bed', OR['w'] + 8, OR['h'] + 26, .6, 3, M['rubber'], 4))
part('key', block('key', kw - 1.5, OR['h'], 2, 8, M['rubber'], 2)); part('sharp', block('sharp', kw * .56, OR['h'] * .58, 7, 13, M['pearl'], 2))      # dark keys and pale sharps, as on the small organs of the time
for i, c in enumerate(('pink', 'yellow', 'pearl', 'lime')): part('tab_' + c, block('tab', 13, 13, 3, 9, M[c], 2.5))

# the guitar, around its bridge side: body, neck, headstock
BX = 700; N0 = L['neck']; nh = N0['h']
shape = curve([(152, 2), (143, 38), (108, 61), (62, 60), (14, 45), (-34, 45), (-82, 60), (-134, 65), (-166, 58), (-172, 44), (-158, 33), (-120, 28), (-99, 21), (-98, -21), (-116, -27), (-148, -33), (-161, -46), (-152, -60), (-122, -65), (-88, -63), (-44, -53), (4, -44), (52, -52), (98, -63), (138, -44)], 9)
part('body', plank('body', shape, 0, 10, 4, M['sparkle'], 7))
guard = curve([(94, -8), (88, -40), (48, -42), (4, -33), (-44, -42), (-88, -50), (-122, -50), (-100, -34), (-90, -22), (-88, 24), (-60, 34), (-20, 30), (30, 26), (70, 26)], 7)
part('guard', plank('guard', guard, 9, 11, .8, M['pearl'], 2))
def pickup(n): return block('ring', 24, 56, 10, 13, M['chrome'], 4), block('cover', 17, 48, 12, 15, M['rubber'], 3), *[moved(disc(f'pole{k}', 2, 15.4, M['chrome'], 24), 0, -19 + k * 7.6) for k in range(6)]
part('pickup', *pickup(0)); part('bridge', block('bridge', 22, 56, 10, 15, M['chrome'], 4), *[moved(block(f'saddle{k}', 11, 5.4, 14, 17.5, M['steel'], 1), 2, -19 + k * 7.6) for k in range(6)])
part('arm', moved(block('arm', 86, 4.5, 17, 21, M['chrome'], 2.2), 0, 0, -.42), moved(dome('tip', 5, 17, 6, M['pearl'], 32), -39, 17.4))
part('pot', turned('pot', [(7, 10), (7, 16), (5.8, 17)], M['chrome'], 48), disc('pottop', 6, 17, M['pearl'], 48))
nx0 = N0['x'] - 6; nx1 = 624; part('neck', block('neck', nx1 - nx0, nh + 3, 3, 12, M['maple'], 3, 2), block('board', nx1 - nx0, nh, 11, 13.6, M['rosewood'], 2, 1), box('nut', -(nx1 - nx0) / 2, -(nx1 - nx0) / 2 + 5, -nh / 2, nh / 2, 13, 17, M['pearl']))
part('fret', box('fret', -.9, .9, -nh / 2 + .6, nh / 2 - .6, 13, 15, M['chrome'])); part('dot', disc('dot', 3.6, 14, M['lime'], 32)); part('dot2', disc('dot2', 3.6, 14, M['pink'], 32))
head = curve([(44, -20), (44, 20), (30, 27), (-8, 31), (-38, 26), (-46, 12), (-38, 0), (-44, -14), (-34, -25), (-4, -27), (28, -25)], 8)
part('head', plank('head', head, 3, 11, 2, M['sparkle'], 4)); part('peg', turned('post', [(4, 10), (4, 13), (2.6, 14), (2.6, 18), (3.2, 19)], M['chrome'], 40), disc('posttop', 3.2, 19, M['chrome'], 40)); part('wing', block('wing', 9, 14, 3, 9, M['pearl'], 3.5, 2.4), box('stem', -1.6, 1.6, -14, 0, 4, 7, M['chrome']))
def assemble_guitar():
    y = N0['y'] + nh / 2; put('body', 'body', BX, y); put('guard', 'guard', BX, y); put('neck', 'neck', (nx0 + nx1) / 2, y); put('head', 'head', 66, y)
    for i, x in enumerate((648, 690, 732)): put(f'pickup{i}', 'pickup', x, y)
    put('bridge', 'bridge', N0['bridge'], y); put('arm', 'arm', N0['bridge'] + 34, y + 30)
    for i, (x, dy) in enumerate(((812, 22), (786, 40))): put(f'pot{i}', 'pot', x, y - dy)
    for i, q in enumerate(L['frets']):
        put(f'fret{i}', 'fret', q['x'] + q['w'], y)
        if i % 5 == 0: put(f'dot{i}', 'dot2', q['x'] + q['w'] / 2, y - 9); put(f'dott{i}', 'dot2', q['x'] + q['w'] / 2, y + 9)
        elif i % 5 in (2, 3): put(f'dot{i}', 'dot', q['x'] + q['w'] / 2, y)
    for i in range(6): up = i % 2 == 0; x = 40 + (i // 2) * 19; put(f'peg{i}', 'peg', x, y + (-13 if up else 13)); put(f'wing{i}', 'wing', x, y + (-35 if up else 33)); [setattr(ob, 'rotation_euler', (0, 0, 0 if up else math.pi)) for ob in objs[f'wing{i}']]

for q in L['pedals']:
    w, h = q['w'], q['h']; part('ped_' + q['id'], block('pedal', w, h, 0, 11, M[q['color']], 7, 3), block('panel', w - 12, 62, 10, 12, M['rubber'], 4, .8))
part('stomp', turned('nut', [(17, 10), (17, 13), (15, 14.4), (12, 14.4)], M['steel'], 6 * 8), turned('dome', [(12, 14), (12, 20), (11, 22), (8, 23), (.5, 23.4)], M['chrome'], 64)); part('led', turned('ledrim', [(5.5, 10), (5.5, 12.6), (4.2, 12.8)], M['chrome'], 40), disc('ledglass', 4.4, 12.2, M['pit'], 40))
SC = L['screen']; part('screen', frame('rim', SC['w'] + 8, SC['h'] + 8, 7, 4, 3, 1, M['chrome']), box('back', -SC['w']/2, SC['w']/2, -SC['h']/2, SC['h']/2, 0, .4, M['pit']))
for q in L['buttons']: part('b_' + q['id'], frame('ring', q['w'] + 5, q['h'] + 5, 9, 2.2, 3, .8, M['chrome']), block('cap', q['w'], q['h'], 0, q['lift'], M[q['color']], 7, 2.2))
def assemble():
    stand(); put('screen', 'screen', SC['x'] + SC['w'] / 2, SC['y'] + SC['h'] / 2)
    for q in L['boxes']: put('floor_' + q['id'], 'floor_' + q['id'], q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
    for i, q in enumerate(L['moves']): put(f'move{i}', f"{q['kind']}{q['r']}", q['x'], q['y'], 1 if q['kind'] == 'cone' else 0)
    put('cowbell', 'cowbell', L['cowbell']['x'], L['cowbell']['y']); put('gourd', 'gourd', GO['x'], GO['y']); put('ridges', 'ridges', GO['x'], GO['y']); put('hole', 'hole', GO['x'] + gw * .27, GO['y'])
    put('bed', 'bed', OR['x'] + OR['w'] / 2, OR['y'] + OR['h'] / 2 - 11)
    for i in range(OR['keys']): put(f'key{i}', 'key', OR['x'] + kw * (i + .5), OR['y'] + OR['h'] / 2)
    for i in (0, 1, 3, 4, 5, 7, 8, 10, 11, 12): put(f'sharp{i}', 'sharp', OR['x'] + kw * (i + 1), OR['y'] + OR['h'] * .29)
    for i in range(9): put(f'tab{i}', 'tab_' + ('pink', 'pink', 'pearl', 'pearl', 'yellow', 'yellow', 'lime', 'lime', 'pearl')[i], OR['x'] + 14 + i * 17 + (i // 2) * 7, OR['y'] - 12)
    assemble_guitar()
    for q in L['pedals']: x = q['x'] + q['w'] / 2; put('ped_' + q['id'], 'ped_' + q['id'], x, q['y'] + q['h'] / 2); [ob.location.__setitem__(1, (H / 2 - q['y'] - 37) * U) for ob in objs['ped_' + q['id']][1:]]; put('stomp_' + q['id'], 'stomp', x, q['y'] + 108); put('led_' + q['id'], 'led', x + q['w'] / 2 - 14, q['y'] + 80)
    for q in L['buttons']: put('b_' + q['id'], 'b_' + q['id'], q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
