# TEXTURE: a cassette behind a door; the screen is its label. Runs inside ../make.py
exec(compile((HERE.parent / 'rattle.py').read_text(encoding='utf-8'), 'rattle.py', 'exec'))
d, s, q = L['door'], L['screen'], L['reels']
M['shell'] = material('shell', COL['shell'], 0.45, 0, 0.2); M['steel'] = material('steel', '#59554c', 0.4, 1)
part('door', frame('doorframe', d['w'] + 12, d['h'] + 12, 9, 6, 6, 1.8, M['steel']), box('well', -d['w']/2, d['w']/2, -d['h']/2, d['h']/2, 0, .4, M['pit']))
foot = lambda i: [(-58 + i, -d['h']/2 + 5 + i), (58 - i, -d['h']/2 + 5 + i), (48 - i, -d['h']/2 + 22 - i), (-48 + i, -d['h']/2 + 22 - i)]
part('cassette', loft('cassette', edge(lambda i: rounded(d['w'] - 8, d['h'] - 6, 6, i), 0, 3, 1.2, 4), M['shell'], 50), loft('foot', [(foot(0), 2.8), (foot(0), 4), (foot(1), 4.8)], M['shell'], 25))
part('label', frame('labelframe', s['w'] + 6, s['h'] + 6, 4, 3, 1.4, .5, M['black']), box('labelback', -s['w']/2, s['w']/2, -s['h']/2, s['h']/2, 0, .3, M['black']))
part('reels', loft('reelwindow', [(rounded(q['w'], q['h'], q['h'] / 2 - .5), 0), (rounded(q['w'], q['h'], q['h'] / 2 - .5), .4)], M['pit'], 20))
def assemble():
    stand(); mid = d['x'] + d['w'] / 2
    put('door', 'door', mid, d['y'] + d['h'] / 2); put('cassette', 'cassette', mid, d['y'] + d['h'] / 2, .4)
    put('label', 'label', s['x'] + s['w'] / 2, s['y'] + s['h'] / 2, 3.2); put('reels', 'reels', mid, q['y'], 3.4)
