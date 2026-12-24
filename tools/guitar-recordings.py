"""Makes the recordings ACOUSTIC GUITAR plays: devices/recordings/guitar-nylon.ogg, guitar-steel.ogg and guitars.json.

Source: Meta Open Sound, Meta Nylon Guitar and Meta Steel Guitar, https://github.com/facebookincubator/Meta-open-sound (CC0 1.0).

Needs ffmpeg and a Python with numpy (Blender's will do). Notes that aren't in the folder yet are fetched from there:
  blender-5.2.6/5.2/python/bin/python.exe tools/guitar-recordings.py <folder for the source notes>

Every string at every third fret, softly, plainly and hard. Each note is cut at its start, brought to the same loudness, its exact pitch is
measured, and all notes of a guitar go into one file (mono, as the source is). guitars.json: { nylon: { seconds, takes: [[string 0..5 from the
low E, fret, layer 0..2, hz, start, length, gain], ...] } }: gain = what brings a note to the common loudness (some would clip in the file).
"""
import json, subprocess, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np

RATE, OUT, SRC = 48000, Path(__file__).resolve().parent.parent / 'devices' / 'recordings', Path(sys.argv[1])
FROM = 'https://raw.githubusercontent.com/facebookincubator/Meta-open-sound/HEAD/systems/instruments'
OPEN, NAMES, NOTES = [40, 45, 50, 55, 59, 64], ['LowE', 'A', 'D', 'G', 'B', 'HighE'], ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B']
LAYERS = {'nylon': ['Vel01Finger', 'Vel02Pick', 'Vel03Pick'], 'steel': ['Vel01', 'Vel02', 'Vel03']}
FRETS = [[0, 3, 6, 9, 12]] * 5 + [[0, 3, 6, 9, 12, 15, 18]]
LONG = [6.5, 6, 5.5, 5, 4.5, 4]            # the longest a string's note may be (s)
LEVEL, PEAK = .1, .95


def fetch(kind, s, fret, layer):
    m = OPEN[s] + fret; name = f"INSGuitar{kind.title()}_String{NAMES[s]}_{LAYERS[kind][layer]}_{NOTES[m % 12]}{m // 12 - 1}_01.ogg"; f = SRC / name
    if not f.exists(): urllib.request.urlretrieve(f'{FROM}/meta-{kind}-guitar/ogg/{name}', f)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-f', 'f32le', '-ac', '1', '-ar', str(RATE), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


def pitch(x, want):                        # cents off, from the strongest peaks near the first overtones
    y = x[int(.12 * RATE):int(1.5 * RATE)]; n = 1 << 19; a = np.abs(np.fft.rfft(y * np.hanning(len(y)), n)); top = tot = 0
    for h in (1, 2, 3):
        lo, hi = (int(want * h * 2 ** (c / 1200) * n / RATE) for c in (-60, 60)); i = lo + int(np.argmax(a[lo:hi])); top += a[i] * 1200 * np.log2(i * RATE / n / h / want); tot += a[i]
    return top / tot


def cut(job):
    kind, s, fret, layer = job; x = fetch(*job); want = 440 * 2 ** ((OPEN[s] + fret - 69) / 12)
    on = int(np.argmax(np.abs(x) > np.abs(x).max() * .06)); x = x[max(0, on - int(.002 * RATE)):][:int(LONG[s] * RATE)].copy()
    n = min(len(x) // 3, int(.8 * RATE)); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2; x[:48] *= np.linspace(0, 1, 48)
    x *= LEVEL / np.sqrt(np.mean(x[:int(.6 * RATE)] ** 2)); g = max(1, np.abs(x).max() / PEAK); off = pitch(x, want)
    return job, x / g, want * 2 ** (off / 1200), g, off


index = {}
for kind in LAYERS:
    jobs = [(kind, s, f, k) for s in range(6) for f in FRETS[s] for k in range(3)]; sound, at, table, off = [np.zeros(2400)], .05, [], []
    with ThreadPoolExecutor(8) as pool: done = list(pool.map(cut, jobs))
    for (_, s, fret, layer), x, hz, g, o in done:
        table.append([s, fret, layer, round(hz, 3), round(at, 5), round(len(x) / RATE, 3), round(g, 3)]); off.append(o); sound += [x, np.zeros(2400)]; at += len(x) / RATE + .05
    y = np.concatenate(sound); f = OUT / f'guitar-{kind}.ogg'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '5', '-map_metadata', '-1', str(f)], input=y.astype(np.float32).tobytes(), check=True)
    index[kind] = {'seconds': round(len(y) / RATE, 3), 'takes': table}
    print(kind, len(table), 'notes', round(at), 's', round(f.stat().st_size / 1e6, 1), 'MB; cents', round(min(off), 1), round(max(off), 1), 'largest gain', max(t[6] for t in table))
(OUT / 'guitars.json').write_text(json.dumps(index, separators=(',', ':')) + '\n', newline='\n')
