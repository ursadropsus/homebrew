# SUGAR JAR: a glass jar with a brass lid and a copper pipe on a walnut base by Casa Lumen. What is in it is drawn by the page. Runs inside ../make.py
exec(compile((HERE.parent / 'lumen.py').read_text(encoding='utf-8'), 'lumen.py', 'exec'))
exec(compile((HERE.parent / 'vessels.py').read_text(encoding='utf-8'), 'vessels.py', 'exec'))
J, t = L['jar'], L['tray']; mid = lambda q: (q['x'] + q['w'] / 2, q['y'] + q['h'] / 2)
M['glass'] = glassy('glass', '#f4f8f4'); M['copper'] = material('copper', COL['copper'], .22, 1)
for i in range(4): M[f's{i}'] = material(f's{i}', COL[f's{i}'], .85); lumpy(M[f's{i}'], 55, .7)
R, H_, T, P = J['r'], J['h'], J['glass'], J['pipe']
wall = [(0, 0), (R - 6, 0)] + arc(R - 6, 6, 6, -90, 0, 6)[1:] + [(R, H_ - 16)] + arc(R - 8, H_ - 16, 8, 0, 80, 6)[1:] + [(R - 9, H_)]
hollow = [(R - 9 - T, H_)] + arc(R - 8, H_ - 16, 8 - T, 80, 0, 6) + [(R - T, 7)] + arc(R - 7, 7, 7 - T, 0, -90, 5)[1:] + [(0, 5)]
lid = [(R - 12, 0), (R - 5, 0), (R - 4, 1), (R - 4, 9), (R - 6, 11), (P + 16, 12)]
pipe = [(P + 16, 11), (P + 9, 14), (P + 3, 20), (P, 28), (P, J['top'] - H_ - 6), (P + 2.5, J['top'] - H_ - 5), (P + 2.5, J['top'] - H_), (P - 1.5, J['top'] - H_), (P - 1.5, J['top'] - H_ - 20)]
def up(o, h):
    for v in o.vertices: v.co.y += h * U
    return o
part('jar', revolve('wall', wall + hollow, M['glass'], 192), up(revolve('lid', lid, M['brass'], 160, 40), H_ - 3), up(revolve('pipe', pipe, M['copper'], 96, 40), H_ - 3), up(revolve('ring', [(P, 0), (P + 3, .5), (P + 3, 4), (P, 4.5)], M['brass'], 96, 40), H_ + 30))
bands = [(5, 24, 's0'), (24, 44, 's1'), (44, 66, 's2')]
part('heap', *[revolve('band', [(0, a), (R - T - 1, a), (R - T - 1, b), (0, b + (9 if b == 66 else 0))], M[m], 128, 60) for a, b, m in bands])
part('tray', rim(lambda i: rounded(t['w'] + 8, t['h'] + 8, 9, i, 12)), flat(rounded(t['w'] - 2, t['h'] - 2, 5)))
part("cubes", loft("cube", soft(20, 20, 3, 0, 18, 1.6), M["s3"], 40))
for b in L['buttons']: part('b_' + b['id'], loft('well', soft(b['w'] + 5, b['h'] + 5, 7, 0, 1.4, .6), M['pit'], 40), loft('key', soft(b['w'], b['h'], 6, .5, b['lift'], 2.8, 5), M[b['color']], 60))
def assemble():
    stand_up()
    put('tray', 'tray', *mid(t))
    for b in L['buttons']: put('b_' + b['id'], 'b_' + b['id'], *mid(b))
    put('jar', 'jar', J['x'], B['y'], J['z'])
    if {'thumb', 'sketch', 'icon'} & ONLY:
        put('heap', 'heap', J['x'], B['y'], J['z'])
        for i in range(3): put(f'cubes{i}', 'cubes', 38 + i * 30, 197, 1)
