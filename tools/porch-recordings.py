"""Makes the recordings UPRIGHT BASS and BARN CROWD play: devices/recordings/upright.ogg, crowd.ogg and porch.json.

Sources, all in the public domain (CC0 1.0; see devices/recordings/README.md):
  bass      the plucked notes in devices/recordings/bass.ogg (VSCO 2 Community Edition), made by tools/orchestra-recordings.py
  claps     Versilian Community Sample Library, https://github.com/sgossner/VCSL, Idiophones/Struck Idiophones/Claps  -> <folder>/claps/*.wav
  the rest  Freesound: 507024 yeehaw by chancellorbill, 479549 whooping by craigsmith, 557125 woohoo by melisandepope, 433721 cheers by dazza007,
            635375 beer mugs by daddy_z, 523273 a shed's wooden floor by MrFossy, 392483 boots by gpag1, 784295 stomp by dilly_deelin  -> <folder>/*.mp3

Needs ffmpeg and a Python with numpy (Blender's will do):  blender-5.2.6/5.2/python/bin/python.exe tools/porch-recordings.py <folder>

porch.json: { upright: { seconds, pluck: [[hz, start, length], ...], knock: [[start, length], ...] },
              crowd: { seconds, stomp / clap / mug: [[start, length], ...], holler: [[start, length, beat], ...] } }      beat = seconds into it where its accent is: the HAW of a yee-haw
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

SR, OUT, SRC = 48000, Path(__file__).resolve().parent.parent / 'devices' / 'recordings', Path(sys.argv[1])
def read(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def loud(x, s=.05): n = int(s * SR); return np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same').max())      # its loudest moment
def band(x, lo, hi=22000): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 6) / np.sqrt(1 + (f / hi) ** 6), len(x))
def fade(x, a, b): x = x.copy(); n, m = max(1, int(a * SR)), int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2; return x
def attack(x, near, back=.05, on=.05): i = int(max(0, near - back) * SR); y = np.abs(x[i:i + int(.3 * SR)]); return i + int(np.argmax(y > y.max() * on))      # the sample where a hit begins

class Tape:
    def __init__(self): self.parts, self.at = [np.zeros(2400)], 2400
    def add(self, x): r = [round(self.at / SR, 5), round(len(x) / SR, 4)]; self.parts += [x, np.zeros(1200)]; self.at += len(x) + 1200; return r
    def write(self, name):
        y = np.concatenate(self.parts); y *= .95 / np.abs(y).max()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '6', '-map_metadata', '-1', str(OUT / name)], input=y.astype(np.float32).tobytes(), check=True)
        print(name, round(len(y) / SR, 1), 's', round((OUT / name).stat().st_size / 1e3), 'kB'); return round(len(y) / SR, 3)

def hit(x, near, long, lo, on=.05): a = attack(x, near, on=on); y = band(x[max(0, a - 48):a + int(long * SR)], lo); y = fade(y, .001, long * .4); return y * .16 / loud(y)

shed = read(SRC / 'shed-mrfossy.mp3'); bass = read(OUT / 'bass.ogg'); T = Tape(); up = {'pluck': [], 'knock': []}
def pitch(y, want):            # the plucked note's real pitch, from its first overtones
    n = 1 << 19; S = np.abs(np.fft.rfft(y * np.hanning(len(y)), n)); t = w = 0
    for h in (1, 2, 3, 4): a, b = (int(want * h * 2 ** (c / 1200) * n / SR) for c in (-60, 60)); j = a + int(np.argmax(S[a:b])); t += S[j] * 1200 * np.log2(j * SR / n / h / want); w += S[j]
    return want * 2 ** (t / w / 1200)
for kind, _, hz, at, long, _ in json.loads((OUT / 'index.json').read_text())['bass']['takes']:
    if kind != 'pluck': continue
    x = bass[int(at * SR):int((at + long) * SR)]; a = attack(x, 0, 0, .06); y = fade(x[max(0, a - 72):], .0015, .35); y *= .12 / np.sqrt(np.mean(y[2400:19200] ** 2)); real = (pitch(y[2400:24000], hz) * pitch(y[4800:52800], hz)) ** .5; up['pluck'].append([round(real, 3), *T.add(y)]); print('pluck', hz, f'{1200 * np.log2(real / hz):+.0f} cents', round(np.abs(y).max(), 2))
for at in (9.13, 11.26, 15.37, 19.78): up['knock'].append(T.add(hit(shed, at, .12, 260)))      # a heel on a hard board: the slap of a string
book = {'upright': {'seconds': T.write('upright.ogg'), **up}}

T = Tape(); C = {'stomp': [], 'clap': [], 'mug': [], 'holler': []}; dilly, boots, mugs = (read(SRC / f'{f}.mp3') for f in ('stomp-dilly', 'boots-gpag1', 'mugs-daddyz'))
for at in (.52, 1.5, 3.51, 7.97, 14.41, 17.66, 23.02, 24.17, 26.27, 28.5): C['stomp'].append(T.add(hit(shed, at, .3, 38)))
for at in (.52, 3.05, 5.68, 7.79, 9.75): C['stomp'].append(T.add(hit(dilly, at, .45, 38, .15)))
for at in (.56, 1.07, 2.1, 2.61): C['stomp'].append(T.add(hit(boots, at, .2, 38, .15)))
for f in sorted((SRC / 'claps').glob('*.wav')): x = read(f); C['clap'].append(T.add(hit(x, np.argmax(np.abs(x)) / SR, min(.4, len(x) / SR - .05), 180, .12)))
for at in (.25, 2.59, 4.89, 6.83, 8.7, 10.59, 12.74, 14.71, 16.99, 18.34, 20.66, 22.95, 25.3): C['mug'].append(T.add(hit(mugs, at, .3, 300)))
def holler(f, a, b, lo, beat):
    x = band(read(SRC / f'{f}.mp3'), lo)[int(a * SR):int(b * SR)]; x = fade(x, .02, .12); x *= .1 / np.sqrt(np.mean(np.sort(x ** 2)[len(x) // 3:])); C['holler'].append([*T.add(x), beat])
for a, b, beat in ((.25, 1.85, .64), (2.65, 4.4, .96), (5.9, 7.25, .7), (8.97, 10.4, .62), (12.17, 13.65, .72), (14.65, 15.85, .62), (16.35, 17.62, .65)): holler('yeehaw-chancellorbill', a, b, 120, beat)      # beat: read off the spectrogram, where YEE turns into HAW
holler('woohoo-melisandepope', .03, .7, 120, .12); holler('cheers-dazza007', .02, 1.05, 100, .16)
for a, b, beat in ((7.1, 8.55, .1), (9.65, 10.4, .1), (13.85, 15.15, .15), (15.45, 16.45, .15)): holler('whooping-craigsmith', a, b, 250, beat)
book['crowd'] = {'seconds': T.write('crowd.ogg'), **C}
(OUT / 'porch.json').write_text(json.dumps(book, separators=(',', ':')) + '\n', newline='\n'); print({k: len(v) for k, v in C.items()})
