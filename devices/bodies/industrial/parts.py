# INDUSTRIAL BAND: furnace windows with their bars (a picture of their own, the fire goes behind them), a gauge, a valve wheel. Runs inside ../make.py
exec(compile((HERE.parent / 'deadshift.py').read_text(encoding='utf-8'), 'deadshift.py', 'exec'))
WI, PLT, GA, SCR = L['windows'], L['plate'], L['gauge'], L['screen']; w0, h0 = WI[0]['w'], WI[0]['h']
part('window', frame('winframe', w0, h0, 3, 6, 5, 1.4, M['scorched']), box('winpit', -w0/2 + 4, w0/2 - 4, -h0/2 + 4, h0/2 - 4, 0, .4, M['pit']), *[moved(bolt(f'wb{sx}{sy}', 3.4, 5, M['steel']), sx * (w0/2 - 3), sy * (h0/2 - 3)) for sx in (-1, 1) for sy in (-1, 1)])
part('bars', *[moved(block(f'bar{k}', 5.5, h0 - 8, 5, 9.5, M['scorched'], 2.4, 1.8), -w0/2 + 4 + (k + .5) * (w0 - 8) / 5, 0) for k in range(5)], moved(block('cross', w0 - 6, 7, 8, 12, M['scorched'], 1.5, 1.2), 0, 8), *[moved(bolt(f'cb{s}', 2.8, 11.6, M['steel']), s * (w0/2 - 12), 8) for s in (-1, 1)])
part('shutter', *[moved(block(f'slat{k}', w0 - 8, (h0 - 8) / 9 - .8, .5, 3.6, M['scorched'], 1, 1.1), 0, h0/2 - 4 - (k + .5) * (h0 - 8) / 9) for k in range(9)], moved(block('grip', 34, 7, 3, 7, M['bright'], 3, 1.6), 0, -h0/2 + 16))
part('plate', block('plate', PLT['w'], PLT['h'], 0, 3, M['blued'], 3, 1), *[moved(bolt(f'pb{x}{y}', 5, 2.8, M['steel']), x * (PLT['w']/2 - 12), y * (PLT['h']/2 - 12)) for x in (-1, 1) for y in (-1, 1)])
part('weld', *[moved(loft(f'bead{k}', [(circle(3.1 * math.cos(a), 20), 1.8 + 1.7 * math.sin(a)) for a in (0, .4, .8, 1.2, 1.5)], M['steel'], 60), -PLT['w']/2 + 26 + k * 4.1, PLT['h']/2 + .5) for k in range(int((PLT['w'] - 52) / 4.1))])
g = GA['r']; part('gauge', turned('garim', [(g + 9, 2.5), (g + 9, 9), (g + 6.5, 12), (g + 2, 12), (g, 9), (g - .5, 4)], M['bright'], 128), disc('gaface', g + .5, 4.4, M['bone'], 128), *[moved(bolt(f'gb{k}', 2.6, 11.6, M['steel']), (g + 4.4) * math.cos(math.tau * (k + .5) / 6), (g + 4.4) * math.sin(math.tau * (k + .5) / 6)) for k in range(6)])
part('screen', frame('rim', SCR['w'] + 9, SCR['h'] + 9, 2, 4.5, 5, 1.2, M['scorched']), box('back', -SCR['w']/2, SCR['w']/2, -SCR['h']/2, SCR['h']/2, 0, .4, M['pit']))
for q in L['buttons']:
    big = q['id'] == 'cut'; part('b_' + q['id'], frame('ring', q['w'] + 8, q['h'] + 8, 5, 4, 6 if big else 4, 1.2, M['amber'] if big else M['steel']), block('cap', q['w'], q['h'], 0, q['lift'], M[q['color']], 6, 3.4))
# PRESSURE is a valve wheel: a round rim on five spokes, one of them bone white
r = L['kinds']['big']['r']; hh = L['kinds']['big']['h']; t = 5.2; wheel = [turned('w_rim', [(r - t + t * math.cos(math.radians(a)), hh - t + t * math.sin(math.radians(a))) for a in range(0, 361, 20)], M['red'], 128), turned('w_stem', [(9, 0), (9, hh - 8), (12, hh - 7), (12, hh - 2), (9, hh), (.5, hh)], M['red'], 48), moved(bolt('w_nut', 6, hh - .3, M['satin']), 0, 0)]
for k in range(5): s = block(f'w_spoke{k}', 6.4, r - 14, hh - 9, hh - 3, M['red'], 2.4, 1.8); s.transform(Matrix.Translation((0, (r + 3) / 2 * U, 0))); wheel.append(moved(s, 0, 0, math.tau * k / 5))
wheel.append(box('w_mark', -1.8, 1.8, 13, r - .4, hh - 3.6, hh + .5, M['mark'])); part('knob_big_red', *wheel)
def assemble():
    stand(); put('screen', 'screen', SCR['x'] + SCR['w'] / 2, SCR['y'] + SCR['h'] / 2); put('plate', 'plate', PLT['x'] + PLT['w'] / 2, PLT['y'] + PLT['h'] / 2); put('weld', 'weld', PLT['x'] + PLT['w'] / 2, PLT['y'] + PLT['h'] / 2); put('gauge', 'gauge', GA['x'], GA['y'], 0)
    for i, q in enumerate(WI): put(f'window{i}', 'window', q['x'] + w0 / 2, q['y'] + h0 / 2); put(f'bars{i}', 'bars', q['x'] + w0 / 2, q['y'] + h0 / 2)
    objs['grate'] = [o for i in range(8) for o in objs.pop(f'bars{i}')]; put('shutter', 'shutter', WI[0]['x'] + w0 / 2, WI[0]['y'] + h0 / 2)
    for x in (10, W - 10):
        for y in (12, 270): put(f'tie{x}{y}', 'tie', x, y)
    for q in L['buttons']: put('b_' + q['id'], 'b_' + q['id'], q['x'] + q['w'] / 2, q['y'] + q['h'] / 2, 2)
