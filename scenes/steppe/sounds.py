"""Makes the troops that ride past (troop-0.ogg, troop-1.ogg) out of single hoof beats of a real horse. Needs ffmpeg and numpy (Blender's own Python has it):

    <python> scenes/steppe/sounds.py

The hoof beats are cut out of the carriages of PARIS (CC0, README.md there), slowed down and dulled: from stone to grass. Each horse of a troop then gallops along its own line across the plain,
four beats a stride, as loud, as dull and as far to the side as its place makes it. Nearest after NEAR seconds, from left to right (sound.js swaps the sides for the other way)."""
import subprocess, sys
from pathlib import Path
import numpy as np

HERE, SR, NEAR, LONG, SPEED = Path(__file__).parent, 48000, 13, 28, 12.2
rng = np.random.default_rng(7)


def low(x, hz, times=2):                    # a gentle lowpass, by way of the spectrum
    X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1 / SR); g = 1 / (1 + (f / hz) ** 2) ** (times / 2)
    return np.fft.irfft(X * (g if x.ndim == 1 else g[:, None]), len(x), axis=0)


def beats():
    """single hoof beats: where the sound jumps up"""
    out = []
    for i in (0, 1):
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(HERE.parent / f'paris/carriage-{i}.ogg'), '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'], stdout=subprocess.PIPE, check=True).stdout
        x = np.frombuffer(raw, np.float32).astype(float); hop = 240; e = np.sqrt(np.convolve(x * x, np.ones(480) / 480, 'same'))[::hop]; jump = e[4:] / (e[:-4] + 2e-3)
        for k in np.argsort(-jump * (e[4:] > .06)):
            at = (k + 2) * hop
            if len(out) >= 34 * (i + 1): break
            if at < SR * 3 or at > SR * 20 or any(abs(at - o[0]) < SR * .15 and o[1] == i for o in out): continue
            out.append((at, i, x[at - 200:at + 9000]))
    grains = []
    for _, _, g in out:
        n = int(len(g) / .52); y = np.interp(np.arange(n) * .52, np.arange(len(g)), g); t = np.arange(n) / SR          # nearly an octave lower
        y = y * np.minimum(1, t / .003) * np.exp(-t / .075) * np.minimum(1, (t[-1] - t) / .02); grains.append(y / np.sqrt((y * y).sum()))
    print(len(grains), 'hoof beats'); return grains


def troop(grains, n, near, seed):
    r = np.random.default_rng(seed); N = SR * LONG; bands = [(18, 1500), (45, 760), (75, 400), (1e9, 220)]; out = [np.zeros((N + SR, 2)) for _ in bands]
    for i in range(n):
        x0, y = -(i / n - .5) * n * 2.5 + r.uniform(-2, 2), near + r.random() ** 1.3 * 26; stride = .46 * r.uniform(.95, 1.05); t = r.uniform(0, stride); mine = r.choice(len(grains), 4)
        while t < LONG - .5:
            for k, (when, hard) in enumerate(((0, .8), (.17, .9), (.31, 1), (.50, 1.15))):
                at = t + when * stride + r.normal(0, .006); x = x0 + (at - NEAR) * SPEED; d = np.hypot(x, y); a = np.arctan2(x, y); g = hard * r.uniform(.6, 1.2) * (20 / d) ** 1.35; p = (np.sin(a) * .85 + 1) * np.pi / 4
                b = np.interp(d, [22, 45, 75, 130], [0, 1, 2, 3]); lo = min(2, int(b)); j = max(0, int((at + d / 340) * SR)); y_ = grains[mine[k] if r.random() < .6 else r.integers(len(grains))]; m = min(len(y_), N + SR - j)
                if m <= 0: continue
                for q, w in ((lo, 1 - (b - lo)), (lo + 1, b - lo)): out[q][j:j + m] += y_[:m, None] * g * w * np.array([np.cos(p), np.sin(p)])
            t += stride * r.uniform(.98, 1.02)
    x = sum(low(o, hz, 3) for o, (_, hz) in zip(out, bands))[:N]
    e = np.sqrt(low((x ** 2).mean(1), 1.2, 2).clip(0)); ground = low(rng.normal(size=(N, 2)), 75, 5); ground -= low(ground, 28, 4); x = x + ground / ground.std() * e[:, None] * .45      # the ground shakes
    t = np.arange(N) / SR; x *= (np.clip(t / 4, 0, 1) ** 2 * np.clip((LONG - t) / 7, 0, 1) ** 1.5)[:, None]; loud = x[(NEAR - 2) * SR:(NEAR + 2) * SR].std(); return np.tanh(x / loud * .15 / .9) * .9


grains = beats()
for i, (n, near) in enumerate(((28, 28), (22, 33))):
    x = troop(grains, n, near, 11 + i); f = HERE / f'troop-{i}.ogg'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-ar', '24000', '-c:a', 'libvorbis', '-q:a', '3', '-map_metadata', '-1', str(f)], input=x.astype(np.float32).tobytes(), check=True)
    s = [round(20 * np.log10(x[k * SR:(k + 2) * SR].std() + 1e-9)) for k in range(0, LONG, 2)]; X = np.abs(np.fft.rfft(x[10 * SR:16 * SR].mean(1))) ** 2; fr = np.fft.rfftfreq(6 * SR, 1 / SR)
    print(f.name, f.stat().st_size // 1024, 'KB, peak', abs(x).max().round(2), 'dB by 2 s', s, 'share by band', {b: round(float(X[(fr >= a) & (fr < b)].sum() / X.sum()), 2) for a, b in ((0, 60), (60, 200), (200, 600), (600, 2000), (2000, 12000))})
# two single steps, for the horse that is tied up
g = np.concatenate([np.pad(low(grains[i], 900, 3), (0, 48000 // 2))[:48000 // 2] for i in range(6)]); g = g / abs(g).max() * .7
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', '24000', '-c:a', 'libvorbis', '-q:a', '3', '-map_metadata', '-1', str(HERE / 'steps.ogg')], input=g.astype(np.float32).tobytes(), check=True)
