# DRONE: a screen behind brass and a foghorn, whose slats thin out like the maker's sun. Runs inside ../make.py
exec(compile((HERE.parent / 'sundvakt.py').read_text(encoding='utf-8'), 'sundvakt.py', 'exec'))
s, h = L['screen'], L['horn']; R = h['r']
part('screen', rim(lambda i: rounded(s['w'] + 16, s['h'] + 16, 12, i, 12)), flat(rounded(s['w'] + 2, s['h'] + 2, 5)))
def slat(i, y, t):                  # a bar across the round opening, at height y, t thick
    half = math.sqrt(max(1, (R - 6) ** 2 - (abs(y) + t / 2) ** 2)); return loft(f'slat{i}', [([(px, py + y) for px, py in pts], z) for pts, z in edge(lambda q: rounded(half * 2, t, t / 2 - .1, q, 4), 0, 3.6, min(1.4, t * .4), 3)], M['satin'], 40)
y, slats = R - 14, []
for i, (t, gap) in enumerate(((9, 4), (7.5, 4.5), (6, 5), (4.6, 5.4), (3.2, 6), (2, 6))): slats.append(slat(i, y - t / 2, t)); y -= t + gap
part('horn', rim(lambda i: circle(R + 3 - i, 128)), flat(circle(R - 4, 128)), *slats)
def assemble():
    wear(M['paint'], COL['paint'], printed()); put('body', 'body')
    put('screen', 'screen', s['x'] + s['w'] / 2, s['y'] + s['h'] / 2); put('horn', 'horn', h['x'], h['y'])
