"""Makes the recordings PIANO plays: devices/recordings/piano-<name>.ogg and pianos.json.

Source: Versilian Community Sample Library, https://github.com/sgossner/VCSL (CC0 1.0): an old Yamaha upright and a
Steinway B. The noises of the pedal are the Knight upright's.

Needs ffmpeg and a Python with numpy (Blender's will do). Takes that aren't in the folder yet are fetched from there:
  blender-5.2.6/5.2/python/bin/python.exe tools/piano-recordings.py <folder for the source takes> [upright concert]

Each take is cut at its start, brought to the same loudness, its exact pitch is measured, and all takes of a piano go into one file. pianos.json:
{ upright: { seconds, layers, takes: [[what, midi, layer 0.., hz, start, length, gain], ...] } }. what: 0 = a note, 1 = a note with the pedal up (where it
was recorded separately; 0 is with the pedal down then), 2 = a key let go, 3 = the pedal pressed, 4 = the pedal let go. gain = back to the common loudness.
"""
import json, re, subprocess, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np

RATE, OUT, SRC = 44100, Path(__file__).resolve().parent.parent / 'devices' / 'recordings', Path(sys.argv[1])
NOTES, LEVEL, PEAK, BYTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], .1, .95, 3500000
Z, THIRDS = 'Chordophones/Zithers/', {0, 4, 8}
# where the takes are, how far the library's octaves are off, and which notes are taken (None = all there are)
FROM = {
    'upright': (12, None, {0: Z + r'Upright Piano, Yamaha/Sustains/.*_(?P<n>[A-G]#?-?\d)_vl(?P<l>\d)_rr\d\.wav', 2: Z + r'Upright Piano, Yamaha/Releases/.*_(?P<n>[A-G]#?-?\d)_vl(?P<l>2)_rr\d\.wav'}),
    'concert': (0, THIRDS, {0: Z + r'Grand Piano, Steinway B/Sus/.*_(?P<n>[A-G]#?-?\d)_vl(?P<l>\d)_rr1\.wav', 1: Z + r'Grand Piano, Steinway B/NoSus/.*_(?P<n>[A-G]#?-?\d)_vl(?P<l>\d)_rr1\.wav',
                            2: Z + r'Grand Piano, Steinway B/Rel/.*_(?P<n>[A-G]#?-?\d)_vl(?P<l>3)_rr1\.wav'}),
}
PEDAL = {3: Z + r'Upright Piano, Knight/Pedal/On/.*\.wav', 4: Z + r'Upright Piano, Knight/Pedal/Off/.*\.wav'}


def fetch(path):
    f = SRC / re.sub(r'[^\w.]+', '_', path)
    if not f.exists():
        ask = urllib.request.Request('https://raw.githubusercontent.com/sgossner/VCSL/HEAD/' + urllib.parse.quote(path), headers={'Range': f'bytes=0-{BYTES - 1}'})
        part = f.with_suffix('.part')
        for again in range(5):
            try: part.write_bytes(urllib.request.urlopen(ask, timeout=30).read()); part.replace(f); break
            except OSError:
                if again == 4: raise
    raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', str(f), '-f', 'f32le', '-ac', '2', '-ar', str(RATE), '-'], capture_output=True).stdout
    return np.frombuffer(raw[:len(raw) // 8 * 8], np.float32).reshape(-1, 2).astype(float)


def cents(x, want):                        # how far off, from the strongest peaks near the first overtones
    y = x.sum(1)[int(.1 * RATE):int(1.6 * RATE)]; n = 1 << 19; a = np.abs(np.fft.rfft(y * np.hanning(len(y)), n)); top = tot = 0
    for h in ((1,) if want > 400 else (1, 2)):      # the higher ones are sharp on a stiff string
        lo, hi = (int(want * h * 2 ** (c / 1200) * n / RATE) for c in (-50, 50)); i = lo + int(np.argmax(a[lo:hi + 1])); top += a[i] * 1200 * np.log2(i * RATE / n / h / want); tot += a[i]
    return top / tot


def cut(job):
    what, midi, layer, path = job; x = fetch(path); a = np.abs(x).max(1); noise = what > 1
    on = int(np.argmax(a > a.max() * (.1 if noise else .05))); x = x[max(0, on - int(.002 * RATE)):].copy()
    longest = .8 if noise else max(2.2, 11 - (midi - 28) * .13) * (.68 if what == 1 else 1); x = x[:int(longest * RATE)]
    n = min(len(x) // 3, int(1.5 * RATE)); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n))[:, None] ** 2; x[:48] *= np.linspace(0, 1, 48)[:, None]
    x *= LEVEL / np.sqrt((x[:int((.15 if noise else .35) * RATE)] ** 2).mean()); g = max(1, np.abs(x).max() / PEAK)
    want = 440 * 2 ** ((midi - 69) / 12); off = None if noise or not 28 <= midi <= 100 else cents(x, want)      # the lowest and highest keys can't be measured
    return [what, midi, layer, want], x / g, g, off


tree = json.load(urllib.request.urlopen('https://api.github.com/repos/sgossner/VCSL/git/trees/HEAD?recursive=1', timeout=60))['tree']
files = [t['path'] for t in tree]


def jobs(name):
    octave, some, ways = FROM[name]; out = []
    for what, pattern in ways.items():
        found = [(m, p) for p in files if (m := re.fullmatch(pattern, p))]; lowest = min(int(m['l']) for m, _ in found) if found else 0; kept = set()
        midi = lambda m: NOTES.index(re.match(r'[A-G]#?', m['n'])[0]) + 12 * (int(re.search(r'-?\d+$', m['n'])[0]) + 1) + octave
        for k in sorted({midi(m) for m, _ in found}):
            if some is None or k % 12 in some: kept.add(k)
        out += [(what, midi(m), 0 if what == 2 else int(m['l']) - lowest, p) for m, p in found if midi(m) in kept]
    out += [(what, 0, 0, p) for what, pattern in PEDAL.items() for p in files if re.fullmatch(pattern, p)]
    return sorted(out)


def make(name):
    with ThreadPoolExecutor(6) as pool: done = list(pool.map(cut, jobs(name)))
    heard = {}                             # one take can be misheard: a key is as far off as the middle one of its takes
    for row, _, _, o in done:
        if o is not None: heard.setdefault(row[1], []).append(o)
    sound, at, table, off = [np.zeros((2205, 2))], .05, [], []
    for row, x, g, o in done:
        o = float(np.median(heard[min(heard, key=lambda k: abs(k - row[1]))])) if row[0] < 2 else 0; row[3] = round(row[3] * 2 ** (o / 1200), 3)
        table.append(row + [round(at, 5), round(len(x) / RATE, 3), round(g, 3)]); off.append(o); sound += [x, np.zeros((2205, 2))]; at += len(x) / RATE + .05
    y = np.concatenate(sound); f = OUT / f'piano-{name}.ogg'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-', '-c:a', 'libvorbis', '-q:a', '5', '-map_metadata', '-1', str(f)], input=y.astype(np.float32).tobytes(), check=True)
    print(name, len(table), 'takes', round(at), 's', round(f.stat().st_size / 1e6, 1), 'MB', '; cents', round(min(off), 1), round(max(off), 1), '; largest gain', max(t[6] for t in table), '; notes', sorted({t[1] for t in table if t[0] == 0}), flush=True)
    return name, {'seconds': round(len(y) / RATE, 3), 'layers': 1 + max(t[2] for t in table if t[0] == 0), 'takes': table}


names = sys.argv[2:] or list(FROM); book = OUT / 'pianos.json'
with ThreadPoolExecutor(4) as pool: made = dict(pool.map(make, names))
index = {**(json.loads(book.read_text()) if book.exists() else {}), **made}
book.write_text(json.dumps({k: index[k] for k in FROM if k in index}, separators=(',', ':')) + '\n', newline='\n')
