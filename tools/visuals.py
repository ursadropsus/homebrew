"""Cuts the films for VISUALS (HIDE ALL) into small sheets: one webp per moment, 24 frames of 384 x 216 in 6 x 4, 12 a second.
usage: python tools/visuals.py <folder with the films> [film ...]   (needs ffmpeg). Order and names must match FILMS in instruments/studio/visuals.js."""
import subprocess, sys, pathlib
from concurrent.futures import ThreadPoolExecutor
OUT = pathlib.Path(__file__).parent.parent / 'instruments/studio/visuals'
# file, the part of the picture that is taken (width, height, x, y as shares), where the moments start (seconds), and for a very dark one a filter that lifts it
FILMS = {
    'meat': ("filmoraexport/I'm her new cool meat proxy.mp4", (1, 1, 0, 0), (19, 33.5, 51.5, 54.5, 66, 96.5)),
    'channel': ('filmoraexport/channel38-1.mp4', (.62, .62, .19, .19), (36, 51, 71, 131, 211, 264)),
    'hidden': ('filmoraexport/HiddenDim.mp4', (.84, .84, .12, .14), (4.5, 20.5, 45, 109, 124, 140)),
    'scorpions': ('nightmare of scorpions.mp4', (1, 1, 0, 0), (5.5, 71, 81, 121, 141, 163)),
    'summoning': ('summoning.mp4', (1, 1, 0, 0), (6.3, 13, 46, 62, 129, 125.6)),
    'drift': ('filmoraexport/DriftRedirect.mp4', (.9, .9, .05, .05), (43.4, 47, 60, 66.8, 69, 71.8), ",colorlevels=rimax=.55:gimax=.45:bimax=.45"),
    'mechinterp': ('filmoraexport/Mechinterp3 Reverse.mp4', (.84, .84, .08, .14), (1.6, 13, 25.5, 36.5, 62, 99)),
    'breath': ('YTDown.com_YouTube_Breath_Media_vy8Cyn0NYYk_001_1080p.mp4', (1, 1, 0, 0), (54.7, 65, 20, 122, 144.6, 160)),
    'maker': ('YTDown.com_YouTube_Maker_Media_pC7JHBKv9xU_001_1080p.mp4', (1, 1, 0, 0), (10.6, 40.4, 62.5, 121, 130.6, 146)),
}
def cut(job):
    name, i, src, (w, h, x, y), t, more = job
    vf = f'crop=iw*{w}:ih*{h}:iw*{x}:ih*{y},fps=12,scale=384:216:flags=area{more},tile=6x4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-i', str(src), '-vf', vf, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '62', str(OUT / f'{name}-{i}.webp')], check=True, stdin=subprocess.DEVNULL)
root = pathlib.Path(sys.argv[1]); want = sys.argv[2:] or [n for n in FILMS if (root / FILMS[n][0]).exists()]
with ThreadPoolExecutor(5) as pool: list(pool.map(cut, [(n, i, root / FILMS[n][0], FILMS[n][1], t, (FILMS[n] + ('',))[3]) for n in want for i, t in enumerate(FILMS[n][2])]))
