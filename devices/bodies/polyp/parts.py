# POLYP: a specimen tube with a rubber stopper on a walnut stand by Casa Lumen. The creature and its amber fluid are drawn live
# (look.js); `polyp` is only its still, for the module list, the manual and when it can't be drawn. Runs inside ../make.py.
exec(compile((HERE.parent / 'lumen.py').read_text(encoding='utf-8'), 'lumen.py', 'exec'))
exec(compile((HERE.parent / 'vessels.py').read_text(encoding='utf-8'), 'vessels.py', 'exec'))
TU, C = L['tube'], L['creature']
M['glass'] = glassy('glass', '#f6f0e4')
M['rubber'] = material('rubber', '#1b1715', .55)
M['flesh'] = flesh('flesh', '#e88a8f', '#ff4a3a', 1, .2)
M['fluid'] = glassy('fluid', '#e8a040', .05, 1.34)

R, Hh, T, S = TU['r'], TU['h'], TU['glass'], TU['stopper']
outer = arc(R - 14, 14, 14, -90, 0, 8) + [(R, Hh)]
inner = [(R - T, Hh), (R - T, 14)] + arc(R - 14, 14, 14 - T, 0, -90, 8)
lip = [(R, Hh), (R + 3, Hh + 1), (R + 3, Hh + 5), (R - T, Hh + 5)]
tube = revolve('tube', [(0, 0)] + outer + lip[1:] + inner[1:] + [(0, T)], M['glass'], 160)
stopper = revolve('stopper', [(R - T - 1, Hh - S * .55), (R + 1, Hh + 4), (R + 6, Hh + 6), (R + 7, Hh + 9), (R + 7, Hh + S * .5), (R + 4, Hh + S * .5 + 2), (0, Hh + S * .5 + 2)], M['rubber'], 96, 40)
ring = revolve('ring', [(R + .5, Hh - 18), (R + 3, Hh - 18), (R + 4, Hh - 16), (R + 4, Hh - 8), (R + 3, Hh - 6), (R + .5, Hh - 6)], M['brass'], 160, 40)
part('tube', tube, stopper, ring)
# the still: fluid, and a lump with three stalks and round mouths
FH = L['base']['y'] - C['fluid']             # how high the fluid stands
fl = revolve('fluid', [(0, T + .5)] + arc(R - 14, 14, 14 - T - .5, -90, 0, 8)[1:] + [(R - T - .5, FH), (0, FH)], M['fluid'], 96)
body = revolve('lump', [(0, T)] + [(26 * math.sin(math.radians(a)) ** .8 + 4, T + 46 * (1 - math.cos(math.radians(a))) / 2) for a in range(15, 181, 15)], M['flesh'], 64, 80)
stalks = []
for k, (ang, lean, ln) in enumerate([(0, .3, 70), (2.2, .45, 58), (4.1, .38, 64)]):
    pts = [(9, 0), (8, ln * .5), (7, ln * .9)] + arc(0, ln + 4, 10, -40, 90, 8)
    st = revolve(f'stalk{k}', pts, M['flesh'], 32, 80)
    rot = Matrix.Rotation(lean, 4, 'Z') if True else None
    st.transform(Matrix.Rotation(ang, 4, 'Y') @ Matrix.Rotation(lean, 4, 'Z'))
    st.transform(Matrix.Translation((0, 30 * U, 0)))
    stalks.append(st)
part('polyp', fl, body, *stalks)

def assemble():
    stand_up()
    put('tube', 'tube', TU['x'], B['y'], TU['z'])
    put('polyp', 'polyp', TU['x'], B['y'], TU['z'])
