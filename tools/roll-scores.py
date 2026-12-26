"""Turns scores into rolls for PIANO ROLL: devices/rolls/<piece>.js. stdlib only.

    python tools/roll-scores.py <folder with the .mid files>

The files are Mutopia's (devices/rolls/README.md): right notes, but all equally loud, without a pedal, in strict time. What a player adds is worked out in
devices/rollplay.js; what it needs to know is written down here by hand, from the score: where the phrases are, how loud they start and end, how fast they go."""
import json, struct, sys
from pathlib import Path

SRC, OUT = Path(sys.argv[1]), Path(__file__).parent.parent / 'devices' / 'rolls'


def midi(path):
    d = path.read_bytes(); div = struct.unpack('>H', d[12:14])[0]; p = 14; track = 0; notes = []; keys = set()
    while p < len(d):
        q = p + 8; end = q + struct.unpack('>I', d[p + 4:p + 8])[0]; t = state = 0; on = {}

        def var(q):
            v = 0
            while True:
                b = d[q]; q += 1; v = v << 7 | b & 127
                if b < 128: return v, q
        while q < end:
            wait, q = var(q); t += wait
            if d[q] & 128: state = d[q]; q += 1
            if state == 255:
                kind = d[q]; n, q = var(q + 1)
                if kind == 89: keys.add((t / div, struct.unpack('b', d[q:q + 1])[0]))
                q += n; continue
            if state in (240, 247): n, q = var(q); q += n; continue
            a = d[q]; q += 1; b = 0
            if state >> 4 not in (12, 13): b = d[q]; q += 1
            if state >> 4 == 9 and b: on.setdefault(a, []).append(t)
            elif state >> 4 in (8, 9) and on.get(a): s = on[a].pop(0); notes.append((s / div, (t - s) / div, a, track))
        track += 1; p = end
    return sorted(set(notes)), sorted(keys)


# unit = how many a quarter note has · bar, beat = in units · pace = s per unit · phrases = [bar, bars, loud at the start, at the end, how slow]
PIECES = {
    'clair': dict(file='debussy_Ste_Bergamesq_Clair.mid', name='Clair de Lune', short='clair de lune', year=1905, unit=2, bar=9, beat=3, pace=.425, phrases=[
        (1, 2, .27, .27, 1), (3, 2, .27, .27, 1), (5, 2, .27, .27, .95), (7, 2, .27, .27, .95), (9, 2, .31, .31, 1), (11, 2, .31, .31, 1), (13, 2, .41, .32, 1.04), (15, 2, .32, .33, 1.02), (17, 2, .32, .34, 1),
        (19, 2, .35, .41, .95), (21, 2, .42, .49, .90), (23, 2, .50, .56, .87), (25, 2, .52, .32, 1.06), (27, 2, .31, .32, .86), (29, 2, .36, .43, .84), (31, 2, .34, .37, .86), (33, 2, .36, .36, .88), (35, 2, .31, .33, .87),
        (37, 2, .36, .45, .82), (39, 2, .48, .54, .82), (41, 2, .58, .38, .90), (43, 2, .29, .30, .95), (45, 2, .31, .32, .95), (47, 2, .31, .32, .95), (49, 2, .29, .24, 1.02), (51, 2, .21, .23, 1), (53, 2, .23, .23, 1),
        (55, 2, .24, .24, .96), (57, 2, .24, .24, .98), (59, 2, .27, .27, 1), (61, 2, .27, .26, 1), (63, 3, .27, .23, 1.04), (66, 2, .20, .20, .96), (68, 2, .19, .19, .98), (70, 3, .19, .14, 1.06)]),
    'arabesque': dict(file='debussy_Arabesque_1.mid', name='First Arabesque', short='1st arabesque', year=1904, unit=1, bar=4, beat=1, pace=.49, phrases=[
        (1, 2, .33, .36, 1.05), (3, 3, .38, .33, 1.02), (6, 2, .29, .30, 1), (8, 2, .30, .31, 1), (10, 3, .31, .33, .98), (13, 2, .34, .38, .97), (15, 2, .39, .36, 1), (17, 2, .32, .38, .98), (19, 2, .40, .40, .95), (21, 2, .40, .42, .95),
        (23, 3, .44, .32, 1), (26, 3, .29, .32, 1), (29, 2, .32, .35, .98), (31, 2, .34, .36, .97), (33, 2, .35, .39, .96), (35, 2, .42, .48, .94), (37, 2, .42, .27, 1.12), (39, 2, .30, .33, 1.14), (41, 2, .33, .36, 1.10), (43, 2, .34, .33, 1.12),
        (45, 2, .32, .29, 1.15), (47, 2, .32, .40, 1.05), (49, 2, .43, .48, 1.02), (51, 2, .34, .42, 1.05), (53, 2, .48, .36, 1.05), (55, 2, .31, .33, 1.12), (57, 2, .33, .36, 1.10), (59, 2, .34, .33, 1.12), (61, 2, .32, .28, 1.18),
        (63, 2, .46, .50, 1), (65, 2, .50, .52, 1), (67, 2, .46, .42, 1.03), (69, 2, .36, .28, 1.15), (71, 2, .33, .36, 1.04), (73, 3, .38, .33, 1.02), (76, 2, .29, .30, 1), (78, 2, .30, .31, 1), (80, 3, .31, .33, .98), (83, 2, .34, .38, .97),
        (85, 2, .39, .36, 1), (87, 2, .32, .38, .98), (89, 2, .42, .46, .95), (91, 2, .46, .42, .95), (93, 1.5, .40, .33, 1.02), (94.5, 2, .30, .34, 1), (96.5, 2, .34, .32, 1), (98.5, 2, .28, .27, 1), (100.5, 2, .26, .25, 1.02), (102.5, 1.5, .25, .22, 1.05), (104, 2.75, .21, .15, 1.15)]),
}
for name, P in PIECES.items():
    raw, keys = midi(SRC / P['file']); u, beat = P['unit'], P['beat']; notes = [(round(s * u, 3), round(n * u, 3), k, t) for s, n, k, t in raw]; out = []
    for s, n, k, t in notes:      # 2 = the tune: the top of the right hand, unless something higher is still held · 1 = the bass: a long note at the bottom of the left · 0 = in between
        same = [x[2] for x in notes if abs(x[0] - s) < .01]
        held = any(x[3] == 1 and x[0] < s - .01 and x[0] + x[1] > s + beat * .133 and x[2] > k for x in notes)
        out.append([s, n, k, 2 if t == 1 and k == max(same) and not held else 1 if t == 2 and k == min(same) and n >= beat * .96 else 0, t])
    end = max(s + n for s, n, *_ in out); start = [((b - 1) * P['bar'], n * P['bar']) for b, n, *_ in P['phrases']]
    assert start[0][0] == 0 and all(abs(a + n - b) < .01 for (a, n), (b, _) in zip(start, start[1:])) and sum(start[-1]) >= end - .01, name
    P['phrases'] = [[s, n, a, b, slow, [k for t, k in keys if t * u <= s + .01][-1]] for (s, n), (_, _, a, b, slow) in zip(start, P['phrases'])]
    body = {k: P[k] for k in ('name', 'short', 'year', 'bar', 'beat', 'unit', 'pace', 'phrases')}
    text = '// Written by tools/roll-scores.py; README.md here says where the notes are from. notes: [start, length, midi, 2 tune · 1 bass · 0 between, hand]; phrases: [start, length, loud, loud at the end, slow, sharps]\n'
    text += 'export default ' + json.dumps(body, ensure_ascii=False)[:-1] + ',\n"notes": [\n' + ',\n'.join(','.join(json.dumps(n, separators=(',', ':')) for n in out[i:i + 12]) for i in range(0, len(out), 12)) + ']};\n'
    (OUT / f'{name}.js').write_text(text, encoding='utf-8', newline='\n'); print(name, len(out), 'notes', [sum(n[3] == v for n in out) for v in (0, 1, 2)], 'end', end, len(text) // 1024, 'KB')
