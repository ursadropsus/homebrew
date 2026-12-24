"""Punches the paper strip NINE DAYS for the MUSIC BOX: how this studio was made, one hole per change (git log), up to Christmas morning 2026.

    .venv\\Scripts\\python tools\\making-strip.py      writes devices/making.json: { days, columns, holes: [[column, tooth, day, "23:10", what], ...], low: [[column, tooth], ...] }

When it happened is where the hole is (long nights are long, a quick fix follows close), how much there was to say is how high it sounds. The chords and the low teeth are mine.
Run once: the history goes on, the strip doesn't."""
import json, subprocess
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
LAST = '85e5a30'
CHORDS = [[0, 5, 3, 4], [0, 2, 3, 4], [5, 3, 0, 4], [3, 4, 2, 5], [0, 4, 5, 3], [5, 2, 3, 0], [3, 0, 1, 4], [0, 5, 3, 4]]
log = subprocess.run(['git', 'log', '--reverse', '--format=%at%x09%ad%x09%s', '--date=format:%m-%d\t%H:%M', LAST], cwd=ROOT, capture_output=True, check=True).stdout.decode('utf-8').strip().split('\n')
rows = [l.split('\t') for l in log]; days = sorted({r[1] for r in rows})
long = sorted(len(r[3]) for r in rows); rank = lambda n: sum(x < n for x in long) / len(long)
col, was, day, holes, chord_at, prev = 0, None, None, [], {}, 11
for at, date, hour, text in rows:
    at = int(at)
    if date != day: col = (col + 15) // 16 * 16 + (16 if day else 0); start = col; day = date; d = days.index(date)
    else: gap = (at - was) / 60; col += 1 if gap < 7 else 2 if gap < 30 else 3 if gap < 75 else 4
    was = at; bar = col // 16; chord = CHORDS[d % 8][(bar - start // 16) % 4]; chord_at[bar] = chord
    tones = {(chord + k) % 7 for k in (0, 2, 4)}; want = 8 + rank(len(text)) * 11; want = max(prev - 5, min(prev + 5, want))
    fits = [r for r in range(7, 20) if (r % 7 in tones or (col % 4 and r % 7 not in {(chord + 3) % 7, (chord + 6) % 7})) and r != prev]
    prev = min(fits, key=lambda r: abs(r - want)); text = text if len(text) <= 100 else text[:99].rsplit(' ', 1)[0].rstrip(',;:') + ' …'
    holes.append([col, prev, d, hour, text])
end = (col + 15) // 16 * 16; bars = end // 16; low = []
for b in range(bars):
    c = chord_at.get(b, 0); low += [[b * 16, c], [b * 16 + 8, c + 4]]        # at night, when nothing was made, only these go on
low += [[end, r] for r in (0, 4, 7, 9, 14)]
out = {'days': [f"{int(d[3:])} December" for d in days], 'columns': end + 16, 'holes': holes, 'low': low}
(ROOT / 'devices' / 'making.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
print(len(days), 'days', len(holes), 'holes', out['columns'], 'columns', len(low), 'low')
