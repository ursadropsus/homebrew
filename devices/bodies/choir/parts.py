# CHOIR: nine puppet masks of pale lacquer in the dark behind a window, all from one face. Each is cut at the mouth: the jaw is a picture of its own, so the page can
# let it fall. Runs inside ../make.py
exec(compile((HERE.parent / 'antistar.py').read_text(encoding='utf-8'), 'antistar.py', 'exec'))
K, T = L['mask'], L['town']; FW, FH, MY, JW = K['w'] / 2, K['h'] / 2, K['mouth'], K['jaw']
M['lacquer'] = material('lacquer', '#d9d3c8', .3, 0, .6); M['dusk'] = material('dusk', '#a9a3a0', .36, 0, .4); M['ink'] = material('ink', '#15111a', .5); M['rouge'] = material('rouge', '#8f1f24', .32, 0, .5)
bell = lambda x, w: math.exp(-(x / w) ** 2)
def half(v):                             # half the width of the face at height v (-1 the chin .. 1 the crown): full at the temples, narrow at the chin
    return math.sqrt(max(0, 1 - abs(v) ** 2.3)) * (1 - .3 * max(0, -v) ** 1.4)
def high(x, y):                          # x, y in px from the middle of the face, y up
    v = y / FH; w = max(.02, half(v)); r = min(1, abs(x) / FW / w); a = abs(x); z = 30 * (1 - r ** 2.6) ** .6 * (1 - abs(v) ** 5) ** .5
    z += 13 * bell(x, 5.2 + 2.5 * max(0, (8 - y) / 24)) * (1 / (1 + math.exp((y - 14) / 5))) * (1 / (1 + math.exp((-11 - y) / 1.8))) * (.55 + .45 * max(0, min(1, (18 - y) / 28)))      # the nose
    z += 3.2 * bell(a - 6.5, 3.2) * bell(y + 8, 3.6)                                          # its wings
    z += 4.2 * bell(y - 19, 5) * bell(a - 15, 13); z -= 7.5 * bell(a - 16, 9) * bell(y - 9, 6.5)      # brows, and the eyes' hollows
    z += 6 * bell(a - 16, 8) * bell(y - 6.5, 5); z -= 2.2 * bell(a - 16, 9.5) * bell(y - 3.2 + .018 * (a - 16) ** 2, .9)      # closed lids, and the line between them
    z += 3.4 * bell(a - 22, 9) * bell(y + 8, 9); z += 3.6 * bell(x, 11) * bell(y + MY - 4.5, 3); z += 4.4 * bell(x, 9.5) * bell(y + MY + 5, 3.4); z -= 2 * bell(x, 9) * bell(y + MY + 11, 3); z += 3 * bell(x, 11) * bell(y + MY + 19, 6)
    return max(0, z)
def face(name, jaw):
    side, mid, low, up = 40, 80, 60, 170; nx, ny = 2 * side + mid, low + up; v, f, tone = [], [], []      # a column runs along each side of the jaw and a row along the mouth, so the cut is clean
    for j in range(ny + 1):
        y = -FH + (FH - MY) * j / low if j <= low else -MY + (FH + MY) * (j - low) / up; w = max(.05, half(y / FH)) * FW; c = min(w, JW + .5 * max(0, -MY - y))
        for i in range(nx + 1):
            k = i - nx / 2; x = c * k / (mid / 2) if abs(k) <= mid / 2 else math.copysign(c + (w - c) * math.sin(math.pi / 2 * (abs(k) - mid / 2) / side), k); v.append((x, y, high(x, y)))
    for j in range(ny):
        for i in range(nx):
            q = [j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i]; x = sum(v[k][0] for k in q) / 4; y = sum(v[k][1] for k in q) / 4; mine = j < low and side <= i < side + mid
            if mine != jaw or v[q[1]][0] - v[q[0]][0] < 1e-6: continue
            a = abs(x); f.append(q); lip = (abs(x) < 10.5 and 0 < y + MY < 5.2 - .035 * x * x + 1.1 * bell(a - 3, 2.4)) or (abs(x) < 9.5 and -6.4 + .045 * x * x < y + MY <= 0)
            line = a > 7 and a < 26 and abs(y - 3.2 + .018 * (a - 16) ** 2) < .85; mark = bell(a - 15, 4.6) > .55 and abs(y - 33) < 2.7 - .1 * (a - 15) ** 2
            tone.append(2 if lip else 1 if line or mark else 0)
    me = mesh(name, [(x * U, y * U, z * U) for x, y, z in v], [tuple(q) for q in f], M['lacquer'], 60); me.materials.append(M['ink']); me.materials.append(M['rouge'])
    for p, t in zip(me.polygons, tone): p.material_index = t
    return me
def nine(jaw):
    out = []
    for i, q in enumerate(L['faces']):
        me = face(f'{"jaw" if jaw else "mask"}{i}', jaw); me.transform(Matrix.Diagonal((q['s'], q['s'], q['s'], 1))); me.transform(Matrix.Translation(((q['x'] - W / 2) * U, (H / 2 - q['y']) * U, -34 * U))); out.append(me)
    return out
part('faces', *nine(False)); part('jaws', *nine(True)); part('back', box('dark', T['x'] - W / 2, T['x'] + T['w'] - W / 2, H / 2 - T['y'] - T['h'], H / 2 - T['y'], -61.5, -61, M['pitch']))
def assemble():
    stand(); put('pit', 'pit', T['x'] + T['w'] / 2, T['y'] + T['h'] / 2); put('back', 'back'); put('faces', 'faces'); put('jaws', 'jaws')
