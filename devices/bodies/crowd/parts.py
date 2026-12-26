# BARN CROWD: a boot, two wooden hands, two mugs of beer and a straw hat, each a picture of its own, on porch boards. Runs inside ../make.py
exec(compile((HERE.parent / 'levee.py').read_text(encoding='utf-8'), 'levee.py', 'exec'))
M['leather'] = material('leather', '#3d2115', .5, 0, .25); mixed(M['leather'], ('#291409', '#6a3818'), (1, 1, 1), 7, 8); M['sole'] = material('sole', '#1b1411', .8); M['stitch'] = material('stitch', '#d9b873', .8)
M['wood'] = material('wood', '#c99a62', .5, 0, .25); mixed(M['wood'], ('#a8743f', '#ddb27a'), (16, 1, 1), 2.4, 6); M['beer'] = material('beer', '#c8780f', .06, 0, 1); mixed(M['beer'], ('#b05f08', '#e09a1e'), (.6, .2, 1), 2); M['foam'] = material('foam', '#f4ead2', .75); M['glass'] = material('glass', '#dfe3da', .05, 0, 1); M['shine'] = material('shine', '#f3c766', .05, 0, 1)
M['straw'] = material('straw', '#d2ab5c', .7); mixed(M['straw'], ('#a87f38', '#e8c982'), (1, 9, 1), 9, 4); M['bandr'] = material('bandr', '#7c2a20', .6)
# the boot: a high shaft with pull straps, a heel, stitching
part('boot', plank('leather', curve([(-44, -34), (-20, -35), (20, -35), (46, -34), (54, -27), (47, -17), (30, -9), (14, -1), (8, 14), (8, 34), (7, 45), (0, 49), (-15, 50), (-30, 49), (-37, 43), (-37, 26), (-37, 4), (-42, -14), (-46, -27)], 3), 0, 18, 3.6, M['leather'], 4), plank('sole', [(-45, -44), (-14, -44), (-11, -39), (4, -39), (8, -42), (50, -42), (56, -38), (55, -33), (-45, -33)], 0, 16, 1, M['sole'], 2),
     *[moved(block(f'st{k}', 4.4, 1.1, 16.6, 18.6, M['stitch'], .5, .3), -30 + 6.4 * k, 24 + 9 * math.sin(k * 1.05), 1.1 * math.cos(k * 1.05)) for k in range(6)], *[moved(block(f'sv{k}', 4.4, 1.1, 16.6, 18.6, M['stitch'], .5, .3), -30 + 6.4 * k, 11 + 7 * math.sin(k * 1.05 + .5), .9 * math.cos(k * 1.05 + .5)) for k in range(6)], *[moved(block(f'ss{k}', 4.6, 1.2, 15, 18.4, M['stitch'], .5, .3), 0 + 7 * k, -28.4) for k in range(7)], moved(block('strap', 7, 17, 12, 20, M['leather'], 2, 1.4), -34, 46))
# a hand cut from a board: palm, four fingers, a thumb
def hand(s):
    out = [plank(f'palm{s}', curve([(-13, -50), (13, -50), (17, -28), (19, -8), (19, 10), (10, 15), (0, 15), (-10, 15), (-19, 9), (-19, -8), (-16, -28)], 6), 2, 15, 3.4, M['wood'], 5)]
    out += [moved(block(f'finger{s}{k}', 9, long, 3, 14.4, M['wood'], 4.2, 3), s * (-14.6 + 9.7 * k), 8 + long / 2 - 6, s * turn) for k, (long, turn) in enumerate(((38, .1), (47, .03), (44, -.03), (33, -.11)))]
    out.append(moved(block(f'thumb{s}', 10, 38, 3, 14, M['wood'], 4.6, 3), s * -23.5, -3, s * .62))
    return out + [moved(block(f'cuff{s}', 32, 20, 0, 18, M['bandr'], 3, 2), 0, -53), moved(dome(f'button{s}', 2.8, 17.4, 2, M['bone'], 20), s * -9, -53)]
part('handl', *hand(1)); part('handr', *hand(-1))
def mug(s):
    hw = 21; g = lambda h0, h1: [(-hw, h0), (hw, h0), (hw + 1, h1), (-hw - 1, h1)]
    out = [plank(f'base{s}', g(-46, 34), 2, 24, 5, M['glass'], 5), plank(f'beer{s}', [(-hw + 3.4, -38), (hw - 3.4, -38), (hw - 3, 26), (-hw + 3, 26)], 8, 25, 4, M['beer'], 5)]
    out += [moved(block(f'flute{s}{k}', 5.6, 50, 23, 26.6, M['shine'], 2.7, 1.6), -10.4 + 10.4 * k, -9) for k in range(3)]
    out += [moved(dome(f'foam{s}{k}', r_, 9, 17, M['foam'], 28), x, y) for k, (x, y, r_) in enumerate(((-15, 31, 9), (-5, 36, 11), (7, 34, 10.5), (16, 30, 8), (0, 28, 12), (-s * 21, 23, 5.6), (-s * 22, 14, 4)))]
    return out + [moved(block(f'handle{s}{k}', w, h, 8, 18, M['glass'], 3.6, 2.8), s * x, y, s * turn) for k, (w, h, x, y, turn) in enumerate(((17, 8, hw + 6, 14, -.2), (8, 34, hw + 14, -5, 0), (17, 8, hw + 6, -24, .2)))]
part('mugl', *mug(-1)); part('mugr', *mug(1))
# the hat, from the front: a brim turned up at the sides, a band, a dented crown
part('hat', moved(block('brim', 96, 25, 5, 19, M['straw'], 12, 5), 0, -11), *[moved(block(f'curl{d}', 52, 21, 5, 21, M['straw'], 10, 5), d * 43, -5.5, d * .34) for d in (-1, 1)], plank('crown', curve([(-33, -10), (0, -14), (33, -10), (31, 14), (27, 34), (16, 40), (6, 35), (-2, 32), (-12, 37), (-25, 36), (-30, 16)], 6), 0, 17, 7, M['straw'], 6), plank('band', curve([(-34, -10), (0, -14), (34, -10), (33.4, 2), (0, -2), (-33.4, 2)], 5), 0, 19, 2, M['bandr'], 3))
for i, q_ in enumerate(L['plates']): part(f'plate{i}', block(f'sheet{i}', q_['w'], q_['h'], 0, 2.4, M['tin'], 5, .8))
part('tack', dome('tack', 4, 2.2, 2, M['oldsteel'], 32))
def assemble():
    stand(); H_, G_ = L['hands'], L['mugs']; put('boot', 'boot', L['boot']['x'], L['boot']['y']); put('handl', 'handl', H_['x'] - H_['gap'], H_['y']); put('handr', 'handr', H_['x'] + H_['gap'], H_['y']); put('mugl', 'mugl', G_['x'] - G_['gap'], G_['y']); put('mugr', 'mugr', G_['x'] + G_['gap'], G_['y']); put('hat', 'hat', L['hat']['x'], L['hat']['y'])
    for i, q in enumerate(L['plates']):
        put(f'plate{i}', f'plate{i}', q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
        for k, (x, y) in enumerate(((9, 9), (q['w'] - 9, 9), (9, q['h'] - 9), (q['w'] - 9, q['h'] - 9))): put(f'tack{i}{k}', 'tack', q['x'] + x, q['y'] + y)
