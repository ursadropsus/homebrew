# TABLA: the bayan (a copper bowl) and the dayan (a wooden drum laced with leather straps), seen from above, each on its cloth
# ring, with a bone strip for the bols. Ripples and lit bols are drawn live, not here. Runs inside ../make.py
exec(compile((HERE.parent / 'saaz.py').read_text(encoding='utf-8'), 'saaz.py', 'exec'))
BA, DA, ST = L['bayan'], L['dayan'], L['strip']
M['copper'] = material('copper', '#9c5a33', 0.32, 1, 0.3)
M['skin'] = material('skin', '#d9c39a', 0.55, 0, 0.3); grain(M['skin'], '#c8ad80', '#e6d4ae', (6, 6, 6))
M['syahi'] = material('syahi', '#141210', 0.45, 0, 0.2); M['leather'] = material('leather', '#4a2a17', 0.6, 0, 0.5)
M['cloth'] = material('cloth', '#7c1d22', 0.85, 0, 0.3)

def drum(name, d, shell):
    r, head, h = d['r'], d['head'], d['h']
    # the shell bulges out a little and narrows to the head
    prof = [(r * .78, 0), (r * .95, h * .25), (r, h * .5), (r * .96, h * .78), (head + 5, h * .98), (head + 3.5, h)]
    parts = [loft(name + 'shell', [(circle(a, 96), z) for a, z in prof], M[shell], 70, cap=False)]
    parts.append(loft(name + 'skin', [(circle(head + 3.5, 96), h - .5), (circle(head + 3, 96), h + .4)], M['skin'], 60))
    # the gajra: a braided leather ring round the edge of the head, and the chanti, a thin ring of skin inside it
    parts.append(loft(name + 'gajra', edge(lambda i: [(x, y) for x, y in circle(head + 5 - i, 96)], h - 1, h + 3.2, 1.6, 3), M['leather'], 50, cap=False))
    parts.append(loft(name + 'gajrain', edge(lambda i: circle(head - 1 + i, 96), h - 1, h + 3.2, 1.6, 3), M['leather'], 50, cap=False))
    parts.append(loft(name + 'chanti', [(circle(head - 6, 96), h + .45), (circle(head - 7.2, 96), h + .45), (circle(head - 7.2, 96), h + .3)], M['leather'], 40, cap=False))
    sx, sy, sr = d['syahi']
    parts.append(loft(name + 'syahi', [([(x + sx, y - sy) for x, y in circle(sr + 1.2, 64)], h + .4)] + [([(x + sx, y - sy) for x, y in circle(sr * math.cos(math.radians(a)), 64)], h + .4 + 1.3 * math.sin(math.radians(a))) for a in range(15, 91, 15)], M['syahi'], 40))
    return parts

part('bayan', *drum('bayan', BA, 'copper'))
dayan = drum('dayan', DA, 'rose')
# the dayan's straps: leather laced from the gajra down the shell, with wooden blocks to tune it
for k in range(DA['straps']):
    a = math.tau * (k + .5) / DA['straps']
    s = box(f'strap{k}', DA['head'] + 3, DA['r'] + 1.4, -1.6, 1.6, DA['h'] * .08, DA['h'] * .98, M['leather'])
    s.transform(Matrix.Rotation(a, 4, 'Z')); dayan.append(s)
for k in range(8):
    a = math.tau * k / 8
    g = loft(f'gatta{k}', [(rounded(9, 7, 2.5, 0, 6), 0), (rounded(9, 7, 2.5, 0, 6), 13)], M['rose'], 40)
    g.transform(Matrix.Translation((DA['r'] + 3.5, 0, DA['h'] * .18))); g.transform(Matrix.Rotation(a, 4, 'Z')); dayan.append(g)
part('dayan', *dayan)
# the cloth rings they sit on
def ring(name, r): return loft(name, [(circle(r * .82, 96), 0), (circle(r * .88, 96), 5), (circle(r * .98, 96), 6.5), (circle(r * 1.05, 96), 4), (circle(r * 1.06, 96), 0)], M['cloth'], 60, cap=False)
part('bayanring', ring('bayanring', BA['r'])); part('dayanring', ring('dayanring', DA['r']))
# the bone strip the bols are written on
part('strip', loft('strip', edge(lambda i: rounded(ST['w'], ST['h'], 5, i, 6), 0, 1.6, .6, 2), M['bone'], 30))

def assemble():
    stand()
    put('bayanring', 'bayanring', BA['x'], BA['y']); put('dayanring', 'dayanring', DA['x'], DA['y'])
    put('bayan', 'bayan', BA['x'], BA['y'], 3); put('dayan', 'dayan', DA['x'], DA['y'], 3)
    put('strip', 'strip', ST['x'] + ST['w'] / 2, ST['y'] + ST['h'] / 2)
