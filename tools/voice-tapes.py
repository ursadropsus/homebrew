"""Makes the tapes of the TAPE PLAYER (devices/tapes): cuts the recordings, brings them to one loudness, and finds the phrases in them.

    C:\\Users\\ursad\\Tools\\blender-5.2.6\\5.2\\python\\bin\\python.exe tools\\voice-tapes.py <folder with the downloads> [tape ...]

Needs numpy (Blender's Python has it) and ffmpeg on the PATH. Where each download comes from: devices/tapes/README.md.
Nothing is cleaned up on purpose: the crackle is part of these voices. Writes <tape>.mp3 (mono) and phrases.json: { tape: [[from, to], ...] } in seconds.
"""
import json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np

RATE, HOP = 44100, 0.01
OUT = Path(__file__).resolve().parent.parent / 'devices' / 'tapes'
GAP = 0.7                                      # s of quiet where two cuts meet
# tape: [(download, from, to), ...] in seconds; None = to the end
CUTS = {
    'moon': [('apollo.mp3', 86, 150), ('apollo.mp3', 1215, 1345), ('apollo.mp3', 1625, 1662)],
    'infamy': [('fdr.mp3', 104.4, 305)],
    'farewell': [('ike.mp3', 400.5, 553)],
    'liberty': [('teddy.flac', 0, None)],
    'garvey': [('garvey.mp3', 0, None)],
    'turtle': [('duck.mp3', 0.6, 200)],
    'phonograph': [('spencer.flac', 0, None)],
    'soot': [('clair.mp3', 0, None), ('clair2.mp3', 0, None)],
    'lake': [('lelac.mp3', 0, None)],
    'seeress': [('norse.mp3', 0, None)],
}

def read(path, a=0, b=None):
    cut = ['-ss', str(a)] + (['-t', str(b - a)] if b else [])
    raw = subprocess.run(['ffmpeg', '-v', 'error', *cut, '-i', str(path), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, 'f4').astype('f8')

def loudness(x):                               # rms of every 10 ms, of what lies between 150 and 5000 Hz
    size = 2 ** int(np.ceil(np.log2(len(x)))); f = np.fft.rfft(x, size); hz = np.fft.rfftfreq(size, 1 / RATE); f[(hz < 150) | (hz > 5000)] = 0
    y = np.fft.irfft(f, size)[:len(x)]; n = int(RATE * HOP); k = len(y) // n
    return np.sqrt((y[:k * n].reshape(k, n) ** 2).mean(1) + 1e-12)

def fade(x, s=0.03):
    n = int(s * RATE); r = 0.5 - 0.5 * np.cos(np.pi * np.arange(n) / n); x[:n] *= r; x[-n:] *= r[::-1]; return x

def level(x):                                  # the speech, not the pauses, at -20 dB; peaks rounded off
    e = loudness(x); on = e[e > np.percentile(e, 95) * 0.25]; x = x * (0.1 / np.sqrt((on ** 2).mean()))
    top = np.abs(x); over = top > 0.6; x[over] = np.sign(x[over]) * (0.6 + 0.3 * np.tanh((top[over] - 0.6) / 0.3)); return x

def phrases(x):
    """cut at the deepest dips, longest stretch first, until each is short enough to be useful"""
    e = loudness(x); w = np.hanning(17); s = np.convolve(e, w / w.sum(), 'same'); floor, top = np.percentile(s, 8), np.percentile(s, 90)
    done, todo = [], [(0, len(s))]
    while todo:
        a, b = todo.pop(); n = b - a
        if n > 260:
            i = np.arange(a + 90, b - 90); side = 0.12 * np.abs((i - a) / n - 0.5) * (top - floor)      # a little rather in the middle
            at = i[np.argmin(s[i] + side)]; deep = (s[at] - floor) / (top - floor + 1e-9)
            if deep < 0.04 or (n > 420 and deep < 0.25) or n > 700: todo += [(a, at), (at, b)]; continue
        done.append((a, b))
    out, quiet = [], floor + 0.09 * (top - floor)
    for a, b in sorted(done):
        on = np.flatnonzero(s[a:b] > quiet)
        if len(on) < 25: continue
        a, b = max(a, a + on[0] - 6), min(b, a + on[-1] + 14)
        if s[a:b].max() > floor + 0.3 * (top - floor): out.append([round(a * HOP, 2), round(b * HOP, 2)])
    return out

def make(tape, folder):
    parts = []
    for name, a, b in CUTS[tape]: parts += [fade(level(read(folder / name, a, b))), np.zeros(int(GAP * RATE))]
    x = np.concatenate(parts[:-1]); path = OUT / f'{tape}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', str(path)], input=x.astype('f4').tobytes(), check=True)
    y = read(path); p = phrases(y); d = [b - a for a, b in p]
    print(f'{tape:11} {len(y) / RATE:6.1f} s  {path.stat().st_size // 1024:5} KB  peak {np.abs(y).max():.2f}  {len(p):3} phrases, {min(d):.1f} to {max(d):.1f} s, middle {np.median(d):.1f}')
    return tape, p

if __name__ == '__main__':
    folder, only = Path(sys.argv[1]), sys.argv[2:] or list(CUTS)
    book = OUT / 'phrases.json'; all_ = json.loads(book.read_text()) if book.exists() else {}
    with ThreadPoolExecutor(5) as ex: all_.update(ex.map(lambda t: make(t, folder), only))
    book.write_text('{\n' + ',\n'.join(f'  {json.dumps(t)}: {json.dumps(all_[t])}' for t in CUTS if t in all_) + '\n}\n', newline='\n')
