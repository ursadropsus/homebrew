"""Our own lettering: every letter is a few strokes on a grid, and a maker's style says how they are drawn
(weight, width, corners, cuts, slant, wobble). Used by the Blender scripts to print on bodies, and here to
write the fonts in devices/makers/ (standard library only):

    .venv\\Scripts\\python tools\\lettering.py

A style is a dict:
  w, weight    width of a letter and thickness of upright strokes, as parts of the capital height
  thin         thickness of level strokes (default: weight)
  corner       how much of a round corner is cut away (0 = square); steps: 1 = straight cut, 5 = round
  round        round stroke ends          slant   lean, in parts of the height
  space        room between letters       wobble  hand-made unevenness
  cuts         [[from, to], ...] level slots through every letter, as parts of the height from the base
  slot         width of an upright stencil slot through the middle of every wide letter
  swap         { letter: strokes } for letters this maker draws its own way
"""
import json, math, random, struct, sys
from pathlib import Path

C = 1          # third value of a point: this corner may be rounded
STROKES = {    # x, y from 0 to 1, y up; a path starting with 'o' is closed
    'A': [[(0, 0), (0, 1, C), (1, 1, C), (1, 0)], [(0, .38), (1, .38)]],
    'B': [['o', (0, .53), (0, 1), (.9, 1, C), (.9, .53)], ['o', (0, 0), (0, .53), (1, .53, C), (1, 0, C)]],
    'C': [[(1, 1), (0, 1, C), (0, 0, C), (1, 0)]],
    'D': [['o', (0, 0), (0, 1), (1, 1, C), (1, 0, C)]],
    'E': [[(1, 1), (0, 1), (0, 0), (1, 0)], [(0, .52), (.86, .52)]],
    'F': [[(1, 1), (0, 1), (0, 0)], [(0, .5), (.86, .5)]],
    'G': [[(1, 1), (0, 1, C), (0, 0, C), (1, 0), (1, .5), (.55, .5)]],
    'H': [[(0, 0), (0, 1)], [(1, 0), (1, 1)], [(0, .52), (1, .52)]],
    'I': [[(0, 0), (0, 1)]],
    'J': [[(1, 1), (1, 0, C), (0, 0, C), (0, .28)]],
    'K': [[(0, 0), (0, 1)], [(1, 1), (.12, .5), (1, 0)]],
    'L': [[(0, 1), (0, 0), (1, 0)]],
    'M': [[(0, 0), (0, 1), (.5, .35), (1, 1), (1, 0)]],
    'N': [[(0, 0), (0, 1), (1, 0), (1, 1)]],
    'O': [['o', (0, 0, C), (0, 1, C), (1, 1, C), (1, 0, C)]],
    'P': [[(0, 0), (0, 1), (1, 1, C), (1, .42, C), (0, .42)]],
    'Q': [['o', (0, 0, C), (0, 1, C), (1, 1, C), (1, 0, C)], [(.5, .34), (1, 0)]],
    'R': [[(0, 0), (0, 1), (1, 1, C), (1, .45, C), (0, .45)], [(.45, .45), (1, 0)]],
    'S': [[(1, 1), (0, 1, C), (0, .52, C), (1, .52, C), (1, 0, C), (0, 0)]],
    'T': [[(0, 1), (1, 1)], [(.5, 0), (.5, 1)]],
    'U': [[(0, 1), (0, 0, C), (1, 0, C), (1, 1)]],
    'V': [[(0, 1), (.5, 0), (1, 1)]],
    'W': [[(0, 1), (.2, 0), (.5, .65), (.8, 0), (1, 1)]],
    'X': [[(0, 0), (1, 1)], [(0, 1), (1, 0)]],
    'Y': [[(0, 1), (.5, .46), (1, 1)], [(.5, 0), (.5, .5)]],
    'Z': [[(0, 1), (1, 1), (0, 0), (1, 0)]],
    '0': [['o', (0, 0, C), (0, 1, C), (1, 1, C), (1, 0, C)]],
    '1': [[(0, .8), (.6, 1), (.6, 0)]],
    '2': [[(0, 1), (1, 1, C), (1, .52, C), (0, .52, C), (0, 0), (1, 0)]],
    '3': [[(0, 1), (1, 1, C), (1, 0, C), (0, 0)], [(.2, .52), (1, .52)]],
    '4': [[(0, 1), (0, .35), (1, .35)], [(.78, 0), (.78, 1)]],
    '5': [[(1, 1), (0, 1), (0, .55), (1, .55, C), (1, 0, C), (0, 0)]],
    '6': [[(1, 1), (0, 1, C), (0, 0, C), (1, 0, C), (1, .54, C), (0, .54)]],
    '7': [[(0, 1), (1, 1), (.35, 0)]],
    '8': [['o', (0, 0, C), (0, 1, C), (1, 1, C), (1, 0, C)], [(0, .52), (1, .52)]],
    '9': [[(0, 0), (1, 0, C), (1, 1, C), (0, 1, C), (0, .46, C), (1, .46)]],
    '-': [[(0, .5), (1, .5)]], '+': [[(0, .5), (1, .5)], [(.5, .2), (.5, .8)]], '/': [[(0, 0), (1, 1)]],
    '.': [[(0, 0), (0, .12)]], ',': [[(0, -.1), (0, .1)]], ':': [[(0, .15), (0, .3)], [(0, .68), (0, .83)]], "'": [[(0, .72), (0, 1)]],
    '&': [[(1, 0), (.1, .72), (.1, 1, C), (.75, 1, C), (.75, .72), (0, .34), (0, 0, C), (.7, 0), (1, .42)]],
}
WIDTH = {'I': 0, '.': 0, ',': 0, ':': 0, "'": 0, 'M': 1.25, 'W': 1.4, '1': .5, 'E': .88, 'F': .85, 'L': .82, 'J': .85, 'T': .95, '-': .5, '+': .7, '/': .6}
area = lambda p: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1])) / 2

def corners(path, closed, cut, steps):
    """replace the corners marked C by a straight cut or an arc"""
    out, n = [], len(path)
    for i, p in enumerate(path):
        if len(p) < 3 or not cut or (not closed and i in (0, n - 1)): out.append(p[:2]); continue
        a, b = path[i - 1], path[(i + 1) % n]
        la, lb = math.dist(a[:2], p[:2]), math.dist(b[:2], p[:2])
        # two rounded corners on one side share it
        r = min(cut, la / (2 if len(a) > 2 else 1), lb / (2 if len(b) > 2 else 1))
        s = [p[k] + (a[k] - p[k]) / la * r for k in (0, 1)]; e = [p[k] + (b[k] - p[k]) / lb * r for k in (0, 1)]
        for j in range(steps + 1):
            # from s to e, bulging towards the corner: a quarter circle for steps > 1
            t = math.pi / 2 * j / steps; u, v = (1 - math.sin(t), 1 - math.cos(t)) if steps > 1 else (1 - j, j)
            out.append(tuple(p[k] + (s[k] - p[k]) * u + (e[k] - p[k]) * v for k in (0, 1)))
    out = [q for i, q in enumerate(out) if i == 0 or math.dist(q, out[i - 1]) > 1e-6]
    return out[:-1] if closed and math.dist(out[0], out[-1]) < 1e-6 else out

def outline(pts, closed, tv, th, top):
    """the outline(s) of a stroke along pts; tv and th: thickness of upright and level strokes"""
    n = len(pts); segs = []
    for i in range(n if closed else n - 1):
        a, b = pts[i], pts[(i + 1) % n]; l = math.dist(a, b); d = ((b[0] - a[0]) / l, (b[1] - a[1]) / l)
        half = math.hypot(tv * d[1], th * d[0]) / 2
        segs.append((a, b, d, (-d[1] * half, d[0] * half)))
    def meet(p, d, q, e):
        k = d[0] * e[1] - d[1] * e[0]
        if abs(k) < 1e-6: return None
        t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / k
        return (p[0] + d[0] * t, p[1] + d[1] * t)
    def level(p, d, y): return (p[0] + d[0] * (y - p[1]) / d[1], y)
    def side(s):
        line = []
        def end(seg, p):
            q = (p[0] + s * seg[3][0], p[1] + s * seg[3][1])
            for y, at in ((0, th / 2), (top, top - th / 2)):        # upright and slanted strokes end level with the line
                if abs(p[1] - at) < 1e-6 and abs(seg[2][1]) > .3: return level(q, seg[2], y)
            return q
        if not closed: line.append(end(segs[0], pts[0]))
        for i in range(0 if closed else 1, n if closed else n - 1):
            a, b, p = segs[i - 1], segs[i % len(segs)], pts[i]
            qa, qb = [(p[0] + s * g[3][0], p[1] + s * g[3][1]) for g in (a, b)]
            m = meet(qa, a[2], qb, b[2]) or qa
            y = 0 if m[1] < -1e-6 else top if m[1] > top + 1e-6 else None
            if y is not None and abs(a[2][1]) > .1 and abs(b[2][1]) > .1: line += [level(qa, a[2], y), level(qb, b[2], y)]
            elif math.dist(m, p) > 3 * max(tv, th): line += [qa, qb]
            else: line.append(m)
        if not closed: line.append(end(segs[-1], pts[-1]))
        return line
    l, r = side(1), side(-1)
    if not closed: p = r + l[::-1]; return [p if area(p) > 0 else p[::-1]]
    out, inn = (l, r) if abs(area(l)) > abs(area(r)) else (r, l)
    return [out if area(out) > 0 else out[::-1], inn if area(inn) < 0 else inn[::-1]]

def clip(poly, axis, at, keep):
    """the part of a polygon on one side of a level or upright line"""
    out, inside = [], lambda p: (p[axis] - at) * keep >= 0
    for a, b in zip(poly, poly[1:] + poly[:1]):
        if inside(a): out.append(a)
        if inside(a) != inside(b):
            t = (at - a[axis]) / (b[axis] - a[axis]); out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return out if len(out) > 2 else []
def without(polys, axis, lo, hi):
    return [q for p in polys for q in (clip(p, axis, lo, -1), clip(p, axis, hi, 1)) if q]

def crossing(a, b, c, d):
    """where segments ab and cd cross, or None"""
    r, q = (b[0] - a[0], b[1] - a[1]), (d[0] - c[0], d[1] - c[1]); k = r[0] * q[1] - r[1] * q[0]
    if abs(k) < 1e-12: return None
    t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / k; u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / k
    return (a[0] + r[0] * t, a[1] + r[1] * t) if 1e-9 < t < 1 - 1e-9 and 1e-9 < u < 1 - 1e-9 else None
def untangle(p, tiny=0.002):
    """outlines that don't cross themselves, which Blender's fill needs (a crossing makes it draw a wrong triangle: a dark notch).
    A tight corner can turn the inner side of a stroke into a loop too small to see: cut out. A stroke that comes back onto itself
    (the bowl of R or P) makes a real loop: it becomes an outline of its own, a hole when it runs the other way round"""
    for _ in range(len(p)):
        n, found = len(p), None
        for i in range(n):
            for j in range(i + 2, n):
                if i == 0 and j == n - 1: continue
                x = crossing(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n])
                if x: found = (p[i + 1:j + 1] + [x], p[j + 1:] + p[:i + 1] + [x]); break
            if found: break
        if not found: return [p]
        inner, outer = found
        if abs(area(inner)) < tiny: p = outer
        elif abs(area(outer)) < tiny: p = inner
        else:
            big, small = (outer, inner) if abs(area(outer)) >= abs(area(inner)) else (inner, outer)
            parts = untangle(big, tiny) + untangle(small, tiny)
            first = max(parts, key=area)                       # the outline, then its holes right after it (how bodies read them), then the rest
            return [first] + [q for q in parts if area(q) < 0] + [q for q in parts if q is not first and area(q) >= 0]
    return [p]

def glyph(ch, s):
    """outlines of a letter with capital height 1 (counter-clockwise; holes clockwise) and how far to move on"""
    ch = ch.upper()
    tv = s['weight']; th = s.get('thin', tv)
    if ch == ' ': return [], s['w'] * .6
    strokes = s.get('swap', {}).get(ch) or STROKES.get(ch)
    if strokes is None: strokes = STROKES['-']
    w = max(tv, s['w'] * WIDTH.get(ch, 1)); polys = []; rnd = random.Random(ch)
    for path in strokes:
        closed = path[0] == 'o'; pts = path[1:] if closed else path
        shake = lambda: (rnd.random() - .5) * s.get('wobble', 0)
        place = [(tv / 2 + p[0] * (w - tv) + shake(), th / 2 + p[1] * (1 - th) + shake(), *p[2:]) for p in pts]
        line = corners([tuple(p) for p in place], closed, s.get('corner', 0), s.get('steps', 1))
        polys += outline(line, closed, tv, th, 1)
        if s.get('round') and not closed:
            for p in (line[0], line[-1]): polys.append([(p[0] + tv / 2 * math.cos(math.tau * i / 20), p[1] + th / 2 * math.sin(math.tau * i / 20)) for i in range(20)])
    polys = [q for p in polys for q in untangle(p)]
    for lo, hi in s.get('cuts', []): polys = without(polys, 1, lo, hi)
    if s.get('slot') and w > 2.6 * tv and ch not in 'TYV1': polys = without(polys, 0, w / 2 - s['slot'] / 2, w / 2 + s['slot'] / 2)
    lean = s.get('slant', 0)
    return [[(x + y * lean, y) for x, y in p] for p in polys], w + s.get('space', .14)

def text(string, s, height=1):
    """a line of text as outlines, starting at 0, 0; and its width"""
    x, out = 0, []
    for ch in string:
        polys, step = glyph(ch, s)
        out += [[((px + x) * height, py * height) for px, py in p] for p in polys]; x += step
    return out, (x - s.get('space', .14)) * height

# ---------- a font file: only straight outlines, capitals used for small letters too ----------
def font(name, s):
    EM, CAP = 1000, 700
    chars = ' ' + ''.join(STROKES); glyphs = [([[(0, 0), (0, CAP), (300, CAP), (300, 0)]], 400)]
    for c in chars:
        polys, step = glyph(c, s); side = s.get('space', .14) / 2
        glyphs.append(([[(round((x + side) * CAP), round(y * CAP)) for x, y in p][::-1] for p in polys], round(step * CAP)))
    glyf, loca, metrics, boxes = b'', [0], b'', []
    for polys, adv in glyphs:
        polys = [[p for i, p in enumerate(c) if p != c[i - 1]] for c in polys]; polys = [c for c in polys if len(c) > 2]
        pts = [p for c in polys for p in c]; data = b''; lsb = 0
        if pts:
            xs, ys = [p[0] for p in pts], [p[1] for p in pts]; box = (min(xs), min(ys), max(xs), max(ys)); boxes.append((*box, adv)); lsb = box[0]
            ends, k = [], -1
            for c in polys: k += len(c); ends.append(k)
            data = struct.pack('>h4h', len(polys), *box) + struct.pack(f'>{len(ends)}H', *ends) + struct.pack('>H', 0)
            data += bytes([0x41]) + bytes([1]) * (len(pts) - 1)         # 0x40: outlines may overlap
            for v in (xs, ys): data += b''.join(struct.pack('>h', b - a) for a, b in zip([0] + v, v))
            data += b'\0' * (-len(data) % 4)
        glyf += data; loca.append(len(glyf)); metrics += struct.pack('>Hh', adv, lsb)
    codes = {ord(c): i + 1 for i, c in enumerate(chars)}
    codes |= {ord(c.lower()): i for c, i in ((c, codes[ord(c)]) for c in chars if c.isalpha())}
    seg = sorted(codes.items()) + [(0xffff, 0)]; n = len(seg); e = int(math.log2(n))
    sub = struct.pack('>HHHHHH', 0, 2 * n, 2 * 2 ** e, e, 2 * n - 2 * 2 ** e, 0)[2:]
    sub = sub[:8] + struct.pack(f'>{n}H', *[c for c, _ in seg]) + b'\0\0' + struct.pack(f'>{n}H', *[c for c, _ in seg]) + struct.pack(f'>{n}H', *[(g - c) % 65536 if c != 0xffff else 1 for c, g in seg]) + b'\0\0' * n
    sub = struct.pack('>HHH', 4, len(sub) + 6, 0) + sub
    x0, y0 = min(b[0] for b in boxes), min(b[1] for b in boxes); x1, y1 = max(b[2] for b in boxes), max(b[3] for b in boxes)
    names, store, recs = {1: name, 2: 'Regular', 3: name + ' 1', 4: name, 5: 'Version 1.0', 6: name.replace(' ', '')}, b'', b''
    for k, v in names.items(): v = v.encode('utf-16-be'); recs += struct.pack('>6H', 3, 1, 0x409, k, len(v), len(store)); store += v
    adv = [a for _, a in glyphs]
    tables = {
        'OS/2': struct.pack('>HhHHHhhhhhhhhhhh', 4, sum(adv) // len(adv), 400, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 250, 0) + b'\0' * 10 + struct.pack('>4I4s', 1, 0, 0, 0, b'HMBR')
                + struct.pack('>3H3h2H2I2h3H', 0x40, 32, 122, 800, -200, 0, 900, 200, 1, 0, CAP, CAP, 0, 32, 0),
        'cmap': struct.pack('>HHHHI', 0, 1, 3, 1, 12) + sub, 'glyf': glyf,
        'head': struct.pack('>4I2H2q4h2H3h', 0x10000, 0x10000, 0, 0x5f0f3cf5, 3, EM, 0, 0, x0, y0, x1, y1, 0, 8, 2, 1, 0),
        'hhea': struct.pack('>I3hH11hH', 0x10000, 800, -200, 0, max(adv), x0, min(b[4] - b[2] for b in boxes), x1, 1, 0, 0, 0, 0, 0, 0, 0, len(glyphs)),
        'hmtx': metrics, 'loca': struct.pack(f'>{len(loca)}I', *loca),
        'maxp': struct.pack('>I14H', 0x10000, len(glyphs), max(sum(len(c) for c in p) for p, _ in glyphs), max(len(p) for p, _ in glyphs), 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0),
        'name': struct.pack('>3H', 0, len(names), 6 + 12 * len(names)) + recs + store, 'post': struct.pack('>IihhI4I', 0x30000, 0, -100, 50, 0, 0, 0, 0, 0),
    }
    def total(b): b += b'\0' * (-len(b) % 4); return sum(struct.unpack(f'>{len(b) // 4}I', b)) & 0xffffffff
    def build(adjust):
        tables['head'] = tables['head'][:8] + struct.pack('>I', adjust) + tables['head'][12:]
        k = len(tables); e = int(math.log2(k)); out = struct.pack('>I4H', 0x10000, k, 16 * 2 ** e, e, 16 * k - 16 * 2 ** e); at = len(out) + 16 * k; body = b''
        for tag, b in sorted(tables.items()): out += struct.pack('>4s3I', tag.encode(), total(b), at + len(body), len(b)); body += b + b'\0' * (-len(b) % 4)
        return out + body
    tables_sum = total(build(0))
    head_sum_fixed = build(0); tables['head'] = tables['head'][:8] + b'\0' * 4 + tables['head'][12:]
    # the directory holds checksums with the adjustment at 0; only the field itself changes
    final = bytearray(head_sum_fixed); i = next(16 * k + 12 for k in range(len(tables)) if final[16 * k + 12:16 * k + 16] == b'head')
    at = struct.unpack('>I', final[i + 8:i + 12])[0]; final[at + 8:at + 12] = struct.pack('>I', (0xb1b0afba - tables_sum) & 0xffffffff)
    return bytes(final)

HOME = Path(__file__).resolve().parents[1] / 'devices' / 'makers'
def makers(): return {**json.loads((HOME / 'makers.json').read_text(encoding='utf-8')), **json.loads((HOME.parent / 'gifts' / 'makers.json').read_text(encoding='utf-8'))}      # and those that came with a present (CLAUDE.md, PRESENTS)
if __name__ == '__main__':
    for key, m in makers().items():
        if key == 'about': continue
        for cut in ('label', 'display'):
            data = font(f"{m['name']} {cut}", m[cut]); (HOME / f'{key}-{cut}.ttf').write_bytes(data)
            print(f'{key}-{cut}.ttf', len(data) // 1024, 'KB')
