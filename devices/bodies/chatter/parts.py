# RADIO CHATTER: a window in gold foil, an aerial looking at you, seven keys. Runs inside ../make.py
exec(compile((HERE.parent / 'perigee.py').read_text(encoding='utf-8'), 'perigee.py', 'exec'))
q = L['dish']; r = q['r']
legs = []
for k in range(3):                      # three struts carry the receiver in front of the bowl
    a = math.tau * k / 3 + math.pi / 2; x, y = math.cos(a), math.sin(a); n = 10
    legs.append(loft(f'leg{k}', [([(x * (r - 5) * (1 - t) + x * 5 * t + 1.1 * math.cos(math.tau * i / n), y * (r - 5) * (1 - t) + y * 5 * t + 1.1 * math.sin(math.tau * i / n)) for i in range(n)], 11 + 13 * t) for t in (0, 1)], M['steel'], 60))
part('dish', loft('foot', [(circle(r + 6, 96), 0), (circle(r + 6, 96), 1.6), (circle(r + 4, 96), 2.4)], M['well'], 30),
     loft('bowl', [(circle(r - 3, 128), 1), (circle(r, 128), 11), (circle(r, 128), 12.2), (circle(r - 1.6, 128), 12.2)] + [(circle((r - 1.6) * (1 - i / 16), 128), 12.2 - 9.4 * (1 - (1 - i / 16) ** 2)) for i in range(1, 16)], M['dishpaint'], 40),
     *[loft(f'ring{k}', [(circle((r - 2) * u + .5, 96), 2.9 + 9.4 * u * u), (circle((r - 2) * u, 96), 3.3 + 9.4 * u * u), (circle((r - 2) * u - .5, 96), 2.9 + 9.4 * u * u)], M['steel'], 60, cap=False) for k, u in enumerate((.36, .68))],
     *legs, loft('horn', [(circle(6.5, 48), 21), (circle(6.5, 48), 25), (circle(5.4, 48), 26.4), (circle(3, 48), 26.8)], M['foil'], 40))
def assemble():
    console(); put('dish', 'dish', q['x'], q['y'])
