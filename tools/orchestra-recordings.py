"""Makes the recordings ORCHESTRA plays: devices/recordings/<instrument>.ogg and index.json.

Source: VSCO 2 Community Edition by Versilian Studios (Sam Gossner, Simon Dalzell, cut by Elan Hickler),
https://github.com/sgossner/VSCO-2-CE, dedicated to the public domain (CC0 1.0).

Needs a copy of the recordings used (folder in / written as __, # as s), ffmpeg, and a Python with numpy (Blender's will do):
  blender-5.2.6/5.2/python/bin/python.exe tools/orchestra-recordings.py <folder with the wavs> [instrument ...]

Each note is cut at its start, brought to the same loudness, its exact pitch is measured, and all notes of an instrument go into one file.
index.json: { instrument: { seconds, takes: [[how, layer, hz, start, length, steady], ...] } }; how: long plain (no vibrato) short pluck tremble mute hit · layer: 0 soft, 1 loud
· steady: from here on (s after the start) the note can go round in circles, 0 = it just ends
"""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np

RATE = 48000
OUT = Path(__file__).resolve().parent.parent / 'devices' / 'recordings'
S, B, P, W = 'Strings', 'Brass', 'Percussion', 'Woodwinds'
# how: (folder, octaves the names are off, longest (s), least distance between notes (semitones), layers)
PLAN = {
    'violin': {'long': (f'{S}/Violin Section/susVib', 1, 3.6, 3, 2), 'short': (f'{S}/Violin Section/Spic', 1, .6, 3, 2), 'pluck': (f'{S}/Violin Section/Pizz', 1, 1.4, 4, 2), 'tremble': (f'{S}/Violin Section/Trem', 1, 2.6, 4, 1), 'solo': (f'{S}/Solo Violin/Arco Vib', 0, 4, 5, 2)},
    'viola': {'long': (f'{S}/Viola Section/susvib', 1, 3.6, 3, 2), 'short': (f'{S}/Viola Section/spic', 1, .6, 3, 2), 'pluck': (f'{S}/Viola Section/pizz', 1, 1.6, 4, 2), 'tremble': (f'{S}/Viola Section/trem', 1, 2.6, 4, 1)},
    'cello': {'long': (f'{S}/Cello Section/susvib', 1, 3.6, 3, 2), 'short': (f'{S}/Cello Section/spic', 1, .7, 3, 2), 'pluck': (f'{S}/Cello Section/pizzT', 1, 1.7, 4, 2), 'tremble': (f'{S}/Cello Section/trem', 1, 2.6, 4, 1)},
    'bass': {'long': (f'{S}/Solo Contrabass/SusVib', 1, 3.6, 3, 2), 'short': (f'{S}/Solo Contrabass/Spic', 1, .8, 4, 2), 'pluck': (f'{S}/Solo Contrabass/Pizz', 1, 2.2, 4, 2), 'tremble': (f'{S}/Solo Contrabass/Trem', 1, 2.6, 4, 1)},
    'horn': {'long': (f'{B}/F Horn/sus', 1, 3.6, 3, 2), 'short': (f'{B}/F Horn/stac', 1, .7, 4, 2), 'mute': (f'{B}/F Horn/mute', 1, 2.6, 4, 1)},
    'trumpet': {'long': (f'{B}/Trumpet/sus', 1, 3.6, 3, 2), 'short': (f'{B}/Trumpet/stac', 1, .6, 4, 2), 'mute': (f'{B}/Trumpet/straightM-sus', 1, 2.6, 4, 1)},
    'trombone': {'long': (f'{B}/Tenor Trombone/sus', 1, 3.6, 3, 2), 'short': (f'{B}/Tenor Trombone/stac', 1, .7, 4, 2)},
    'tuba': {'long': (f'{B}/Tuba/sus', 1, 3.5, 3, 2), 'short': (f'{B}/Tuba/stac', 1, .8, 4, 2)},
    'flute': {'long': (f'{W}/Flute/susvib', 1, 3.6, 3, 1), 'plain': (f'{W}/Flute/susNV', 1, 3.6, 3, 2), 'short': (f'{W}/Flute/stac', 1, .6, 4, 2)},
    'oboe': {'long': (f'{W}/Oboe/Vib', 1, 3.6, 3, 2), 'plain': (f'{W}/Oboe/Sus', 1, 3, 3, 1), 'short': (f'{W}/Oboe/Stacc', 1, .6, 4, 2)},
    'clarinet': {'long': (f'{W}/Clarinet/susLong', 1, 3.6, 3, 2), 'short': (f'{W}/Clarinet/stac', 1, .6, 4, 2)},
    'bassoon': {'long': (f'{W}/Bassoon/vib', 1, 3.6, 3, 2), 'plain': (f'{W}/Bassoon/sus', 1, 3, 4, 1), 'short': (f'{W}/Bassoon/stac', 1, .6, 4, 2)},
    'harp': {'hit': (f'{S}/Harp', 0, 4, 5, 1)},
    'glockenspiel': {'hit': (f'{P}/Glock', 1, 3.2, 3, 1)},
    'timpani': {'hit': (f'{P}/Timpani', None, 3, 0, 2)},
    'bassdrum': {'hit': ('VSCO 1 Percussion/drums/bass', None, 2.6, 0, 3)},
    'cymbals': {'hit': ('VSCO 1 Percussion/varMetal/Cymbals/clash', None, 5, 0, 3)},
    'gong': {'hit': ('VSCO 1 Percussion/varMetal/Gong', None, 9, 0, 3)},
}
FIXED = {'bassdrum': (['bdrum_mp_1', 'bdrum_f_1', 'bdrum_fff_1'], 43), 'cymbals': (['crash_hit_pp_loose', 'crash_hit_mp_loose', 'crash_hit_ff_loose'], 310), 'gong': (['gong_hit_p', 'gong_hit_mf', 'gong_hit_ff'], 66)}
TIMPANI = [89.7, 122.3, 142.6, 168.8, 191]      # what the five drums were tuned to (Hz), read from their spectra
STEADY = ('long', 'plain', 'tremble', 'mute', 'solo')
NOTE = {n: i for i, n in enumerate(['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B'])}


def read(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '2', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)


def loud(x, n=480):                     # how loud it is, every 10 ms
    m = len(x) // n
    return np.sqrt((x[:m * n].reshape(m, n * 2) ** 2).mean(1) + 1e-14)


def pitch(x, guess, cents=130):          # the exact pitch near a guess: where the overtones line up best
    mid = x[int(.15 * RATE):int(1.6 * RATE)].mean(1)
    if len(mid) < 4000: mid = x[:, 0] + x[:, 1]
    n = 1 << 18; spec = np.abs(np.fft.rfft(mid * np.hanning(len(mid)), n)); tries = guess * 2 ** (np.arange(-cents, cents + 1, 2) / 1200)
    score = [sum(spec[min(len(spec) - 1, round(f * k * n / RATE))] ** .5 / k ** .5 for k in range(1, 9) if f * k < 9000) for f in tries]
    smooth = np.convolve(score, np.hanning(9), 'same'); return float(tries[int(np.argmax(smooth))]), float(smooth.max() / smooth.mean())


def cut(x, most, how):
    e = loud(x); top = np.percentile(e, 95) if how in STEADY else e.max(); on = int(np.argmax(e > top * .06)) * 480
    x = x[max(0, on - 240):]; e = loud(x); steady = 0
    if how in STEADY:
        mid = np.median(e[:max(20, int(most * 100))]); good = np.nonzero(np.convolve(e, np.ones(8) / 8, 'same') > mid * .5)[0]
        x = x[:min(len(x), int(most * RATE), int(good[-1] * 480))]; steady = min(1.1, len(x) / RATE * .35)
        ref = np.sqrt((x[int(steady * RATE):] ** 2).mean())
        x = x * (.1 / ref)
    else:
        x = x[:int(most * RATE)]; w = np.sqrt(np.convolve(loud(x) ** 2, np.ones(6) / 6, 'same')).max(); x = x * (.16 / w)
        n = min(len(x) // 3, int(.35 * RATE)); x[-n:] *= np.cos(np.linspace(0, np.pi / 2, n))[:, None] ** 2
    x[:96] *= np.linspace(0, 1, 96)[:, None]
    return x * min(1, .97 / np.abs(x).max()), steady


def takes(src, name, how, folder, off, most, apart, layers):
    files = sorted(src.glob(folder.replace('/', '__') + '__*.wav')); files = [f for f in files if '__' not in f.name[len(folder.replace('/', '__')) + 2:]]
    if name in FIXED:
        names, hz = FIXED[name]
        for i, n in enumerate(names): yield i / (len(names) - 1), hz, *cut(read(src / f"{folder.replace('/', '__')}__{n}.wav"), most, how)
        return
    if name == 'timpani':
        for d in range(1, 6):
            for layer, v in ((1, 'v4'), (0, 'v1')):
                f = next((g for g in files if f'Timpani{d}_Hit_{v}_' in g.name), None) or next(g for g in files if f'Timpani{d}_Hit_v3_' in g.name); x, s = cut(read(f), most, how); yield layer, TIMPANI[d - 1], x, s
        return
    notes = {}
    for f in files:
        m = re.search(r'_([A-G]s?)(\d)(?:_|\.)', f.name); v = re.search(r'_(?:v(\d)|(pp?|mp|mf|ff?))(?=[_.])', f.name)
        if m: notes.setdefault(NOTE[m[1]] + 12 * (int(m[2]) + 1 + off), []).append((int(v[1]) if v and v[1] else {'p': 1, 'mp': 2, 'mf': 3, 'f': 4}.get(v and v[2], 1), f))
    last = -99
    for midi in sorted(notes):
        got = sorted(notes[midi]); lows, highs = got[0], got[-1]
        if midi - last < apart or (layers == 2 and lows[0] == highs[0] and how == 'long' and midi != max(notes)): continue
        last = midi; guess = 440 * 2 ** ((midi - 69) / 12)
        for layer, (_, f) in ((1, highs),) if layers == 1 else ((0, lows), (1, highs)):
            x, steady = cut(read(f), most, how); hz, sure = pitch(x, guess)
            print(f'  {name} {how} {f.name.rsplit("__", 1)[1]:42} {1200 * np.log2(hz / guess):+5.0f} cents, sure {sure:.2f}, {len(x) / RATE:.1f} s')
            yield layer, hz, x, steady


def main(src, only):
    OUT.mkdir(exist_ok=True); index = json.loads((OUT / 'index.json').read_text()) if (OUT / 'index.json').exists() else {}
    for name, plan in PLAN.items():
        if only and name not in only: continue
        sound, at, table = [np.zeros((4800, 2))], .1, []
        for how, (folder, off, most, apart, layers) in plan.items():
            for layer, hz, x, steady in takes(src, name, how, folder, off, most, apart, layers):
                table.append([how, layer, round(hz, 2), round(at, 4), round(len(x) / RATE, 4), round(steady, 2)]); sound += [x, np.zeros((4800, 2))]; at += (len(x) + 4800) / RATE
        pcm = np.concatenate(sound).astype(np.float32).tobytes()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-c:a', 'libopus', '-b:a', '76k', '-vbr', 'on', '-application', 'audio', str(OUT / f'{name}.ogg')], input=pcm, check=True)
        index[name] = {'seconds': round(at, 3), 'takes': table}
        print(name, len(table), 'takes', round(at), 's', (OUT / f'{name}.ogg').stat().st_size // 1024, 'KB')
    (OUT / 'index.json').write_text('{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(index[k], separators=(",", ":"))}' for k in PLAN if k in index) + '\n}\n', newline='\n')


main(Path(sys.argv[1]), sys.argv[2:])
