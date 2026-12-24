"""Cuts the films for VISUALS (HIDE ALL) into small sheets: one webp per moment, 24 frames of 384 x 216 in 6 x 4, 12 a second.
usage: python tools/visuals.py <folder with the films> [film ...]   (needs ffmpeg). Order and names must match FILMS in instruments/studio/visuals.js."""
import subprocess, sys, pathlib
from concurrent.futures import ThreadPoolExecutor
OUT = pathlib.Path(__file__).parent.parent / 'instruments/studio/visuals'
# file, the part of the picture that is taken (width, height, x, y as shares), where the moments start (seconds)
FILMS = {
    'meat': ("filmoraexport/I'm her new cool meat proxy.mp4", (1, 1, 0, 0), (19, 33.5, 51.5, 54.5, 66, 96.5)),
    'channel': ('filmoraexport/channel38-1.mp4', (.62, .62, .19, .19), (36, 51, 71, 131, 211, 264)),
    'hidden': ('filmoraexport/HiddenDim.mp4', (.84, .84, .12, .14), (4.5, 20.5, 45, 109, 124, 140)),
    'scorpions': ('nightmare of scorpions.mp4', (1, 1, 0, 0), (5.5, 71, 81, 121, 141, 163)),
    'summoning': ('summoning.mp4', (1, 1, 0, 0), (6.3, 13, 46, 62, 129, 125.6)),
}
def cut(job):
    name, i, src, (w, h, x, y), t = job
    vf = f'crop=iw*{w}:ih*{h}:iw*{x}:ih*{y},fps=12,scale=384:216:flags=area,tile=6x4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-i', str(src), '-vf', vf, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '62', str(OUT / f'{name}-{i}.webp')], check=True, stdin=subprocess.DEVNULL)
root = pathlib.Path(sys.argv[1]); want = sys.argv[2:] or FILMS
with ThreadPoolExecutor(5) as pool: list(pool.map(cut, [(n, i, root / FILMS[n][0], FILMS[n][1], t) for n in want for i, t in enumerate(FILMS[n][2])]))
