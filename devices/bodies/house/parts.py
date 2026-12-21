# GROOVE MAKER: a glass dance floor of twelve smoked tiles in a chrome grid, four lamps under it for the bars of the phrase, a long
# slot for ENERGY and four frosted keys for the sections. The light in the tiles, lamps and keys is drawn live, not here.
# Runs inside ../make.py
exec(compile((HERE.parent / 'veloura.py').read_text(encoding='utf-8'), 'veloura.py', 'exec'))
F, K = L['floor'], L['kinds']['fader']
M['frost'] = material('frost', '#e8e2f2', 0.42, 0, 0.5); M['buildkey'] = material('buildkey', '#ffb3df', 0.42, 0, 0.5)
fw, fh = F['cols'] * F['tile'] + (F['cols'] - 1) * F['gap'], F['rows'] * F['tile'] + (F['rows'] - 1) * F['gap']
# the floor: a chrome tray, and in it the tiles, each a slab of smoked glass with soft edges
part('tray', frame('trayrim', fw + 16, fh + 16, 8, 6, 2.4, .9, M['chrome']), box('trayfloor', -fw / 2 - 3, fw / 2 + 3, -fh / 2 - 3, fh / 2 + 3, -.5, .2, M['black']))
part('tile', loft('tile', edge(lambda i: rounded(F['tile'], F['tile'], 5, i, 8), 0, F['h'], 1.4, 4), M['smoke'], 40))
# the lamps for the bars of the phrase: a chrome ring with a dark glass dome
part('pl', loft('plring', edge(lambda i: circle(L['lamps']['r'] + 3 - i, 48), 0, 2.4, .9, 3), M['chrome']),
     loft('pldome', [(circle(L['lamps']['r'] * math.cos(a), 40), 1.6 + 3 * math.sin(a)) for a in [math.radians(85 * i / 8) for i in range(9)]], M['smoke'], 80))
# ENERGY's slot
slot = K['travel'] + 16
part('slot', frame('slotframe', 14, slot + 8, 4, 3.5, 2.2, .8, M['chrome']), box('slothole', -3.5, 3.5, -slot / 2, slot / 2, 0, .4, M['black']))
# the section keys: frosted plastic in a black well; BUILD is pink
for q in L['keys']:
    part('key_' + q['id'], frame('keywell', q['w'] + 8, q['h'] + 8, 5, 3.5, 2, .8, M['black']),
         loft('key', edge(lambda i: rounded(q['w'], q['h'], 4, i, 8), 0, 4, 1.8, 4), M['buildkey' if q['id'] == 'build' else 'frost'], 40))

def assemble():
    stand()
    put('tray', 'tray', F['x'] + fw / 2, F['y'] + fh / 2)
    for r in range(F['rows']):
        for c in range(F['cols']):
            put(f'tile{r}{c}', 'tile', F['x'] + c * (F['tile'] + F['gap']) + F['tile'] / 2, F['y'] + r * (F['tile'] + F['gap']) + F['tile'] / 2)
    for c in range(F['cols']): put(f'pl{c}', 'pl', F['x'] + c * (F['tile'] + F['gap']) + F['tile'] / 2, L['lamps']['y'])
    for k in L['knobs']:
        if k['kind'] == 'fader': put('slot_' + k['id'], 'slot', k['x'], k['y'])
    for q in L['keys']: put('key_' + q['id'], 'key_' + q['id'], q['x'], q['y'])
