"""The lettering of THE WEE PIPER: an insular uncial, as monks on Iona wrote it, drawn with a broad nib held at a slant. Ours: every letter is a few
strokes below, the nib does the rest. One case only, as it was then. Writes devices/bodies/battle/uncial.ttf with the font writer of lettering.py:

    .venv\\Scripts\\python tools\\uncial.py
"""
import math
from pathlib import Path
import lettering as L

NIB, EDGE, TURN, X = .172, .034, math.radians(22), .74      # how broad and how thin the nib is, how it is held, height of a small letter
def arc(cx, cy, rx, ry, a, b, n=16): return [(cx + rx * math.cos(math.radians(a + (b - a) * i / n)), cy + ry * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]
def bend(p, q, r, n=9): return [((1 - t) ** 2 * p[0] + 2 * t * (1 - t) * q[0] + t * t * r[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * q[1] + t * t * r[1]) for t in (i / n for i in range(n + 1))]
def stem(x, top, foot=0): return [(x - .07, top - .05), (x, top), (x, foot + .06), (x + .07, foot)]      # a wedge above, a small foot below
O = arc(.36, .5, .36, .5, 100, 460)
UNCIAL = {      # y: 0 = the line, 1 = height of a small letter; what goes up reaches 1.42, what goes down -.4
    'A': [bend((.1, .98), (.3, .98), (.44, .55)) + bend((.44, .55), (.54, .05), (.7, .02)), arc(.26, .27, .24, .27, 40, 320)],
    'B': [[(-.03, 1.36), (.04, 1.42), (.04, .3)] + arc(.35, .36, .31, .36, 190, 480)],
    'C': [arc(.36, .5, .36, .5, 48, 305)],
    'D': [bend((-.02, 1.34), (.2, 1.42), (.46, 1.08)) + bend((.46, 1.08), (.76, .72), (.72, .42)) + arc(.36, .42, .36, .42, 0, -360)],
    'E': [arc(.36, .5, .36, .5, 40, 305), [(.04, .53), (.6, .56)]],
    'F': [[(.1, .97), (.13, 1), (.13, -.36), (.05, -.4)], bend((.13, .98), (.4, 1.1), (.62, .98)), [(.1, .46), (.52, .5)]],
    'G': [arc(.36, .5, .36, .5, 48, 300), [(.36, .5), (.42, .55), (.66, .55)] + bend((.66, .55), (.72, -.1), (.52, -.38))],      # not the insular one: that reads as a 3
    'H': [stem(.04, 1.42), bend((.05, .74), (.3, 1.1), (.52, .92)) + bend((.52, .92), (.68, .7), (.58, .02)) + [(.66, .0)]],
    'I': [stem(.06, 1)], 'J': [[(0, .95), (.1, 1), (.1, -.2)] + bend((.1, -.2), (.06, -.42), (-.12, -.38))],
    'K': [stem(.04, 1.42), bend((.56, .98), (.3, .9), (.08, .52)), bend((.16, .58), (.42, .4), (.7, .0))],
    'L': [[(-.03, 1.36), (.04, 1.42), (.04, .2)] + bend((.04, .2), (.08, -.04), (.42, .08))],
    'M': [arc(.3, .5, .3, .5, 80, 262), bend((.28, .98), (.52, 1.02), (.5, .5)) + [(.5, .02)], bend((.5, .8), (.74, 1.12), (.92, .84)) + bend((.92, .84), (1.08, .4), (.82, .0))],
    'N': [stem(.06, 1), bend((.08, .72), (.3, 1.12), (.52, .9)) + [(.58, .72), (.58, .06), (.66, 0)]],
    'O': [O], 'P': [[(0, .95), (.08, 1), (.08, -.36), (0, -.4)], [(.08, .72)] + arc(.38, .5, .32, .5, 130, -130)],
    'Q': [arc(.34, .5, .34, .5, 60, 320), [(.62, 1), (.64, .96), (.64, -.36), (.72, -.4)]],
    'R': [stem(.06, 1), [(.08, .72)] + arc(.33, .72, .25, .27, 140, -70) + bend((.4, .46), (.46, .1), (.72, .02))],
    'S': [arc(.33, .74, .27, .26, 35, 215) + bend((.12, .58), (.62, .5), (.56, .22)) + arc(.3, .25, .27, .25, -10, -150)],
    'T': [[(-.03, .9), (.03, .98), (.68, .98)], bend((.36, .96), (.02, .6), (.1, .28)) + arc(.4, .28, .3, .28, 180, 312)],
    'U': [[(-.02, .95), (.05, 1), (.05, .35)] + arc(.32, .32, .27, .32, 185, 330), stem(.58, 1)],
    'V': [[(-.02, .95), (.05, 1), (.07, .5)] + bend((.07, .5), (.14, .05), (.32, .0)) + bend((.32, 0), (.68, .3), (.52, .98))],
    'W': [[(-.02, .95), (.05, 1), (.05, .35)] + arc(.27, .3, .22, .3, 185, 350), [(.47, .98), (.49, .3)] + arc(.71, .3, .22, .3, 185, 360) + bend((.93, .3), (.98, .8), (.84, .98))],
    'X': [bend((.0, .98), (.2, .9), (.33, .5)) + bend((.33, .5), (.46, .06), (.68, .02)), bend((.64, .98), (.36, .6), (.02, .0))],
    'Y': [[(-.02, .95), (.04, 1), (.08, .6)] + bend((.08, .6), (.2, .2), (.36, .26)), bend((.62, .98), (.52, .3), (.12, -.4))],
    'Z': [[(.02, .9), (.06, .97), (.6, .97)], bend((.6, .95), (.3, .5), (.02, .04)), bend((.02, .04), (.3, .12), (.64, .02))],
    '.': [[(.05, .03), (.09, .14)]], ',': [bend((.1, .1), (.12, -.06), (.0, -.2))], "'": [bend((.1, 1.36), (.12, 1.2), (.02, 1.06))], '-': [[(0, .5), (.36, .52)]],
    ':': [[(.05, .1), (.08, .14)], [(.05, .74), (.08, .78)]], '?': [arc(.27, 1.06, .25, .28, 160, -60) + [(.26, .62), (.24, .4)], [(.22, .06), (.25, .1)]], '!': [[(.08, 1.4), (.08, .42)], [(.06, .06), (.09, .1)]],
}
for d in '0123456789': UNCIAL[d] = [L.corners([(p[0] * .5, p[1] * 1.1, *p[2:]) for p in (q[1:] if q[0] == 'o' else q)] + ([(q[1][0] * .5, q[1][1] * 1.1)] if q[0] == 'o' else []), False, .24, 6) for q in L.STROKES[d]]

def hull(pts):      # counter-clockwise
    pts = sorted(set(pts)); turn = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); half = []
    for run in (pts, pts[::-1]):
        h = []
        for p in run:
            while len(h) > 1 and turn(h[-2], h[-1], p) <= 1e-9: h.pop()
            h.append(p)
        half += h[:-1]
    return half
c, s = math.cos(TURN), math.sin(TURN); PEN = [(a * NIB / 2 * c - b * EDGE / 2 * s, a * NIB / 2 * s + b * EDGE / 2 * c) for a, b in ((1, 1), (1, -1), (-1, -1), (-1, 1))]
def glyph(ch, _):
    if ch == ' ': return [], .36
    polys = []
    for path in UNCIAL[ch]:
        at = [(p[0] * X, p[1] * X) for p in path]
        for p, q in zip(at, at[1:]): polys.append(hull([(x + dx, y + dy) for x, y in (p, q) for dx, dy in PEN]))
    left, right = min(p[0] for o in polys for p in o), max(p[0] for o in polys for p in o); return [[(x - left, y) for x, y in o] for o in polys], right - left + .085

L.glyph, L.STROKES = glyph, UNCIAL
out = Path(__file__).resolve().parents[1] / 'devices' / 'bodies' / 'battle'; out.mkdir(exist_ok=True); data = L.font('Wee Piper Uncial', {'space': .085}); (out / 'uncial.ttf').write_bytes(data); print('uncial.ttf', len(data) // 1024, 'KB')
