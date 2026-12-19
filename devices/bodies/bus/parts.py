# The reverb bus: a low plate with a lamp. Runs inside ../make.py
exec(compile((HERE.parent / 'grundwerk.py').read_text(encoding='utf-8'), 'grundwerk.py', 'exec'))
M['bulb'] = material('bulb', COL['glass'], 0.15, 0, 1)
part('bulb', loft('bulbring', edge(lambda i: circle(8 - i, 48), 0, 3, 1, 3), M['satin']), loft('bulbdome', [(circle(5.6 * math.cos(a), 48), 2.4 + 4 * math.sin(a)) for a in [math.radians(88 * i / 10) for i in range(11)]], M['bulb'], 80))
def assemble(): stand(); put('bulb', 'bulb', *L['bulb'])
