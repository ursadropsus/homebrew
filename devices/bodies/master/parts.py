# The end of the mixer: two needle meters, a red lamp, the volume slider. Runs inside ../make.py
exec(compile((HERE.parent / 'grundwerk.py').read_text(encoding='utf-8'), 'grundwerk.py', 'exec'))
M['bulb'] = material('bulb', COL['glass'], 0.15, 0, 1)
part('bulb', loft('bulbring', edge(lambda i: circle(8 - i, 48), 0, 3, 1, 3), M['satin']), loft('bulbdome', [(circle(5.6 * math.cos(a), 48), 2.4 + 4 * math.sin(a)) for a in [math.radians(88 * i / 10) for i in range(11)]], M['bulb'], 80))
F = L['kinds']['fader']; slot = F['travel'] + 16
part('slot', frame('slotframe', 13, slot + 8, 4, 3.5, 2.2, .8, M['satin']), box('slothole', -3.5, 3.5, -slot / 2, slot / 2, 0, .4, M['black']))
def assemble():
    stand(); put('meter2', 'meter', L['second'] + m['w'] / 2, m['y'] + m['h'] / 2); put('bulb', 'bulb', *L['bulb'])
    f = next(k for k in L['knobs'] if k['id'] == 'volume'); put('slot', 'slot', f['x'], f['y'])
