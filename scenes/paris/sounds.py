"""Cuts the street's recordings (README.md says whose they are) into what the scene plays. Needs ffmpeg and numpy (Blender's own Python has it):

    <python> scenes/paris/sounds.py <folder with bruges.mp3 and terrasse.mp3>

terrace.ogg = 55 s of people on a café terrace, a loop without a seam, everything below the voices (motors) taken out.
carriage-0.ogg, carriage-1.ogg = a carriage going by, nearest after NEAR seconds."""
import subprocess, sys
from pathlib import Path
import numpy as np

HERE, SRC, SR = Path(__file__).parent, Path(sys.argv[1]), 48000
NEAR = 11


def read(name, start, sec, low):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(start), '-t', str(sec), '-i', str(SRC / name), '-af', f'highpass=f={low},highpass=f={low}',
                          '-ar', str(SR), '-ac', '2', '-f', 'f32le', '-'], stdout=subprocess.PIPE, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(float)


def write(name, x, rate, q):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-ar', str(rate), '-c:a', 'libvorbis', '-q:a', str(q),
                    '-map_metadata', '-1', str(HERE / name)], input=x.astype(np.float32).tobytes(), check=True)
    print(name, round(len(x) / SR, 1), 's, rms', x.std().round(3), 'peak', abs(x).max().round(2), (HERE / name).stat().st_size // 1024, 'KB')


# the terrace: between two car horns (1:34 and 4:37), the end faded into the start
x = read('terrasse.mp3', 184, 58, 190)
n = 3 * SR
k = np.linspace(0, 1, n)[:, None]
loop = x[:-n].copy()
loop[:n] = x[:n] * np.sqrt(k) + x[-n:] * np.sqrt(1 - k)
write('terrace.ogg', np.tanh(loop / loop.std() * .1 / .8) * .8, 24000, 4)

# the carriages: narrower than recorded (the scene says where they are) and turned round, so they go from left to right
for i, start in enumerate((7.5, 43)):
    x = read('bruges.mp3', start, 28, 60)
    x = x @ np.array([[.32, .68], [.68, .32]])
    near = x[int((NEAR - 3) * SR):int((NEAR + 3) * SR)].std()
    x = np.tanh(x / near * .16 / .9) * .9
    t = np.arange(len(x)) / SR
    x *= (np.clip(t / 3, 0, 1) ** 2 * np.clip((28 - t) / 9, 0, 1) ** 1.5)[:, None]
    write(f'carriage-{i}.ogg', x, 44100, 3)
