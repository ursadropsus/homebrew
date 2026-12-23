# ANT FARM: a brass-framed window on sand (everything alive in it is drawn by the page), a dish with crumbs and stones, ivory keys. Crumbs, stones and the nest's mound are pictures of their own. Runs inside ../make.py
exec(compile((HERE.parent / 'lumen.py').read_text(encoding='utf-8'), 'lumen.py', 'exec'))
import random
for name, rough, coat in (('clay', .3, .5), ('crumb0', .8, 0), ('crumb1', .8, 0), ('crumb2', .8, 0), ('rock', .75, 0), ('sand', .95, 0)): M[name] = material(name, COL[name], rough, 0, coat)
g, t, s = L['farm'], L['tray'], L['sheet']; mid = lambda q: (q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
part('glass', rim(lambda i: rounded(g['w'] + 14, g['h'] + 14, 10, i, 12)), flat(rounded(g['w'] + 1, g['h'] + 1, 4)))
part('dish', rim(lambda i: rounded(t['w'] + 8, t['h'] + 8, 14, i, 12)), flat(rounded(t['w'] - 4, t['h'] - 4, 9)))
for b in L['buttons']: part('b_' + b['id'], loft('well', soft(b['w'] + 5, b['h'] + 5, 7, 0, 1.4, .6), M['pit'], 40), loft('key', soft(b['w'], b['h'], 6, .5, b['lift'], 2.8, 5), M[b['color']], 60))
def blob(name, r, high, mat, seed, rough=.18, flatness=.5):      # a lump: a round shape pushed in and out
    rnd = random.Random(seed); waves = [(rnd.randint(2, 5), rnd.uniform(0, 6.3), rnd.uniform(.3, 1) * rough) for _ in range(4)]; n = 40; rings = []
    for k in range(13):
        a = math.pi / 2 * k / 12 * .995; z, q = high * math.sin(a) ** (1 - flatness * .4), r * math.cos(a) ** .8
        rings.append(([(math.cos(w) * q * (1 + sum(m * math.sin(f * w + o + k * .28) for f, o, m in waves) * .5), math.sin(w) * q * (1 + sum(m * math.sin(f * w + o + k * .28) for f, o, m in waves) * .5)) for w in [math.tau * i / n for i in range(n)]], z))
    return loft(name, rings, mat, 70)
for i in range(3):
    part(f'crumb{i}', blob('crumb', 8.2, 8, M[f'crumb{i}'], i + 3, .34)); part(f'stone{i}', blob('stone', 19, 15, M['rock'], i + 20, .11, .8))
part('nest0', loft('mound', [(circle(r, 64), z) for r, z in ((34, 0), (30, 3), (24, 8), (17, 12), (13, 13), (10, 12), (8, 8), (7, 2))], M['sand'], 60, cap=False), loft('hole', [(circle(8.4), 5), (circle(8.4), 5.2)], M['pit']))
part('bed', loft('bed', [(rounded(g['w'], g['h'], 4), .3), (rounded(g['w'], g['h'], 4), .55)], M['sand'], 20))      # only for the list's picture and the drawing: the page paints its own ground
def assemble():
    stand(); put('glass', 'glass', *mid(g)); put('dish', 'dish', *mid(t))
    for b in L['buttons']: put('b_' + b['id'], 'b_' + b['id'], *mid(b))
    spots = s if 'thumb' not in ONLY and 'sketch' not in ONLY else {'crumb': [[96, 136], [226, 150], [372, 118]], 'stone': [[160, 240], [300, 190], [410, 262]], 'nest': [[254, 338]]}
    if 'thumb' in ONLY or 'sketch' in ONLY: put('bed', 'bed', *mid(g))
    for name in s:
        for i, (x, y) in enumerate(spots[name]): put(f'{name}{i}', f'{name}{i}', x, y, .6)
