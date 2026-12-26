"""Makes the recordings FIDDLE and BANJO play: devices/recordings/fiddle.ogg, banjo.ogg and hoedown.json.

Sources, all free to use (see devices/recordings/README.md):
  short strokes   VSCO 2 Community Edition, Solo Violin, spiccato (CC0 1.0), https://github.com/sgossner/VSCO-2-CE       -> <folder>/spic/*.wav
  held notes      University of Iowa Musical Instrument Samples, violin 2012, https://theremin.music.uiowa.edu/MISviolin2012.html -> <folder>/iowa/*.aif
  banjo           a Windsor of 1920-30 (public domain), https://www.polyphone.io/en/soundfonts/plucked-strings/444-windsor-banjo-c1920-1930

Needs ffmpeg and a Python with numpy (Blender's will do):
  blender-5.2.6/5.2/python/bin/python.exe tools/hoedown-recordings.py <folder> <Windsor.sf2>

hoedown.json: { fiddle: { seconds, long: [[hz, start, length], ...], stroke: [[hz, start, length], ...] }, banjo: { seconds, takes: [[string 1..4, hz, start, length], ...] } }
hz = the pitch as measured. Held notes are cut from slow scales, each on the string a fiddler would take; the worklet goes round in them for as long as a note lasts.
"""
import json, struct, subprocess, sys
from pathlib import Path
import numpy as np

SR, OUT, SRC = 48000, Path(__file__).resolve().parent.parent / 'devices' / 'recordings', Path(sys.argv[1])
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def read(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)


def pitch(y, lo, hi):          # by how alike the sound is to itself a round later -> hz, how alike
    y = y - y.mean(); n = 1 << int(np.ceil(np.log2(2 * len(y)))); w = np.hanning(len(y)); own = lambda q: np.fft.irfft(np.abs(np.fft.rfft(q, n)) ** 2)[:len(y)]
    r = own(y * w); s = own(w); r = r / np.maximum(s / s[0], 1e-3) / r[0]; a, b = int(SR / hi), min(int(SR / lo), len(y) // 2); top = r[a:b].max()
    k = next((i for i in range(a + 1, b - 1) if r[i] > top * .93 and r[i] >= r[i - 1] and r[i] >= r[i + 1]), a + int(np.argmax(r[a:b])))
    return SR / (k + (r[k - 1] - r[k + 1]) / 2 / (r[k - 1] - 2 * r[k] + r[k + 1])), r[k]


def cents(y, want):            # how far off, from the first four overtones
    n = 1 << 18; S = np.abs(np.fft.rfft(y * np.hanning(len(y)), n)); t = w = 0
    for h in (1, 2, 3, 4):
        a, b = (int(want * h * 2 ** (c / 1200) * n / SR) for c in (-70, 70)); j = a + int(np.argmax(S[a:b])); t += S[j] * 1200 * np.log2(j * SR / n / h / want); w += S[j]
    return t / w


def write(name, sounds, rate=SR):
    y = np.concatenate(sounds); y = y * min(1, .95 / np.abs(y).max())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-ar', str(SR), '-c:a', 'libvorbis', '-q:a', '6', '-map_metadata', '-1', str(OUT / name)], input=y.astype(np.float32).tobytes(), check=True)
    print(name, round(len(y) / rate, 1), 's', round((OUT / name).stat().st_size / 1e3), 'kB'); return round(len(y) / rate, 3)


sounds, at, book = [np.zeros(2400)], 2400, {'long': [], 'stroke': []}
def add(kind, m, x, off):
    global at
    book[kind].append([round(hz(m + off / 100), 3), round(at / SR, 5), round(len(x) / SR, 4)]); sounds.extend([x, np.zeros(2400)]); at += len(x) + 2400


for f, use in (('sulG.G3B3', range(55, 60)), ('sulD.D4B4', range(62, 69)), ('sulA.A4B4', range(69, 72)), ('sulA.C5B5', range(72, 76)), ('sulE.E5B5', range(76, 84))):
    x = read(SRC / 'iowa' / (f + '.aif')); hop, W = 1200, 4096; fr = np.arange(0, len(x) - W, hop); lv = np.array([np.sqrt(np.mean(x[i:i + W] ** 2)) for i in fr]); ok = lv > lv.max() * .12; prev = 0; P = []
    for i in fr:
        try: h, l = pitch(x[i:i + W], 170, 1150); P.append(69 + 12 * np.log2(h / 440) if l > .6 and np.isfinite(h) else 0)
        except Exception: P.append(0)
    P = np.array(P)
    for m in use:
        best = None
        for sec in (1.8, 1.5, 1.2, .95, .75, .5, .35):
            if best: break
            n = int(sec * SR / hop)
            for i in range(prev, len(fr) - n):
                if not ok[i:i + n].all(): continue
                near = np.mean(np.abs(P[i:i + n] - m) < .6)
                if near < (.97 if sec > .75 else .9): continue
                s = near - 1.5 * np.std(np.log(lv[i:i + n])) + .4 * np.log(lv[i:i + n].mean() / lv.max())
                if best is None or s > best[0]: best = (s, i, sec)
        if not best: print(f, m, 'none'); continue
        _, i, sec = best; prev = i + int(sec * SR / hop); y = x[fr[i]:fr[i] + int(sec * SR)].copy()
        e = np.sqrt(np.convolve(y ** 2, np.ones(7201) / 7201, 'same') / np.minimum(1, (np.minimum(np.arange(len(y)), np.arange(len(y))[::-1]) + 3600) / 7200) + 1e-9); y *= .1 / e      # as loud all along, so that going round in it can't be heard as a pulse
        c = cents(y, hz(m)); add('long', m, y, c); print(f, m, sec, 's', f'{c:+.0f} cents')
STEP = {'C': 0, 'E': 4, 'G': 7, 'A': 9}
for f in sorted((SRC / 'spic').glob('*v2_rr*.wav')):
    p = f.stem.split('_'); m = 12 * (int(p[2][1]) + 2) + STEP[p[2][0]]
    if m > 88: continue
    x = read(f); e = np.abs(x); a = int(np.argmax(e > e.max() * .06)); y = x[max(0, a - 96):a + int(.4 * SR)].copy(); y *= .1 / np.sqrt(np.mean(y[2400:7200] ** 2)); add('stroke', m, y, cents(y[1440:9000], hz(m)))
book = {'fiddle': {'seconds': write('fiddle.ogg', sounds), **book}}

d = Path(sys.argv[2]).read_bytes(); a = d.find(b'smpl', d.find(b'sdta')) + 8; h = d.find(b'shdr') + 8; sounds, at, takes = [], 0, []      # the four long strings, open
for i, (s, m, off) in enumerate(((1, 62, 4), (2, 59, -3), (3, 55, -3), (4, 50, 0))):      # off: cents, measured
    r = struct.unpack('<20sIIIIIBbHH', d[h + i * 46:h + i * 46 + 46]); x = np.frombuffer(d[a + r[1] * 2:a + r[2] * 2], '<i2').astype(float) / 32768; rate = r[5]; gap = np.zeros(rate // 20)
    takes.append([s, round(hz(m + off / 100), 3), round((at + len(gap)) / rate, 5), round(len(x) / rate, 4)]); sounds += [gap, x]; at += len(gap) + len(x)
book['banjo'] = {'seconds': write('banjo.ogg', sounds, rate), 'takes': takes}
(OUT / 'hoedown.json').write_text(json.dumps(book, separators=(',', ':')) + '\n', newline='\n')
