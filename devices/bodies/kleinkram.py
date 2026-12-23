# What all gadgets by Kleinkram share: a small die-cast box in two halves, four screws, a name on embossed tape, keys that are lamps. Run by their parts.py
if 'button' in COL: M['button'] = material('button', COL['button'], .32, 0, .6)
M['tape'] = material('tape', COL['tape'], .3, 0, .5); M['white'] = material('white', '#fbf4e2', .5); M['lens'] = material('lens', COL['lens'], .3, 0, .6); M['pit'] = material('pit', '#141210', .9)
soft = lambda w, h, r, z0, z1, cut, n=6: edge(lambda i: rounded(w, h, r, i, 14), z0, z1, cut, n)
part('tub', loft('tub', soft(W, H, L['corner'], -D, -13, 3), M['paint'], 60)); part('lid', loft('lid', soft(W, H, L['corner'], -11.6, 0, 4.5, 8), M['paint'], 60)); part('seam', loft('seam', soft(W - 3, H - 3, L['corner'] - 1, -13.6, -11, .4, 2), M['pit'], 60))
slot = [box(f'slot{k}', *(q := (-4.2, 4.2, -.9, .9) if k else (-.9, .9, -4.2, 4.2)), 1.5, 2.15, M['pit']) for k in (0, 1)]
part('screw', loft('screwhead', [(circle(6.4, 64), -.4), (circle(6.4, 64), .8), (circle(5.6, 64), 1.7), (circle(2, 64), 2.1)], M['metal'], 50), *slot)
T = L['title']; polys, wide = lettering.text(T['text'], MAKER['display'], T['cap'])[:2]
tw = max(x for p in polys for x, _ in p); strip = loft('strip', edge(lambda i: rounded(tw + 22, T['cap'] + 13, 1.6, i, 4), 0, 1.5, .5, 2), M['tape'], 40); strip.transform(Matrix.Translation((tw / 2 * U, T['cap'] / 2 * U, 0)))
part('title', strip, *raised('title', polys, 1.4, .7, M['white']))
def lampkey(w, h, lift): return (frame('keyrim', w + 6, h + 6, 4, 4, 2.6, .9, M['metal']), loft('keylens', edge(lambda i: rounded(w, h, 3.4, i, 8), 0, lift, 1.6, 4), M['lens'], 50))
def stand():
    wear(M['paint'], COL['paint'], printed(), .03, 5, (W, H, 0), (COL['under'], 1)); put('tub', 'tub'); put('seam', 'seam'); put('lid', 'lid'); put('title', 'title', *T['at'])
    for i, (x, y) in enumerate(L['screws']):
        put(f'screw{i}', 'screw', x, y)
        for o in objs[f'screw{i}']: o.rotation_euler.z = (.3, 1.1, .8, .1)[i]
