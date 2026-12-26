// THE POTTERY WHEEL, without its picture (bodies/wheel.view.js): the shapes, where the mouse meets one, and how the wheel turns with the rack.
// A pot is painted on its outside unrolled: a strip ROUND px wide and as high as its side is long; the strokes are those of the brush (paintwork.js), so a pot is saved as text too.
// A place on the strip: x = round it (may be anything: it goes round and round), y = down from the lip.
import { isStroke } from './paintwork.js';

export const ROUND = 1536;
// ---------- shapes: the outside from the lip to the foot, [radius, height, how round the corner is]. Only ever grows at the END: kept pots hold the number ----------
export const SHAPES = [
  { name: 'flower pot', side: [[1.0, 1.72], [1.02, 1.36, .05], [.89, 1.34, .04], [.66, 0]], clay: '#c8764c', wall: .075 },
  { name: 'vase', side: [[.50, 2.45], [.33, 2.12, .22], [.60, 1.80, .30], [.93, 1.42, .42], [.80, .62, .55], [.42, .10, .16], [.45, 0]], clay: '#e6ddcf', wall: .05 },
  { name: 'bowl', side: [[1.30, .98], [1.16, .52, .5], [.62, .14, .22], [.50, .10, .05], [.52, 0]], clay: '#e6ddcf', wall: .06 },
  { name: 'bottle', side: [[.27, 2.62], [.24, 2.42, .05], [.21, 1.86, .3], [.72, 1.34, .34], [.76, .30, .30], [.62, 0]], clay: '#d9cdbb', wall: .05 },
  { name: 'lamp', side: [[.62, 1.62], [1.08, .07, .02], [1.09, 0]], clay: '#f3ead8', wall: .02, light: true },
  // more = bent tubes that take paint too (path, how thick along it) · shut = one can't look into it · top, reach = with everything on it
  { name: 'kettle', side: [[.02, 1.99], [.13, 1.95, .05], [.14, 1.83, .04], [.06, 1.77, .03], [.12, 1.70, .04], [.52, 1.61, .10], [.62, 1.55, .02], [.66, 1.52, .03], [1.12, 1.0, .5], [1.18, .32, .28], [1.02, 0]], clay: '#d9dccf', wall: .05, shut: true, top: 2.75, reach: 1.75,
    more: [{ path: [[1.0, .62, 0], [1.34, .78, 0], [1.52, 1.12, 0], [1.76, 1.42, 0]], thick: [.24, .17, .12, .10] }, { path: [[-.78, 1.36, 0], [-.92, 2.0, 0], [-.52, 2.58, 0], [0, 2.7, 0], [.52, 2.58, 0], [.92, 2.0, 0], [.78, 1.36, 0]], thick: [.045, .05, .085, .09, .085, .05, .045] }], spout: { r: .088, at: [1.757, 1.417, 0], way: [.24, .30, 0] } },
  { name: 'mug', side: [[.74, 1.5], [.72, .9, .3], [.72, .16, .12], [.62, 0]], clay: '#e6ddcf', wall: .07, reach: 1.25, more: [{ path: [[.70, 1.22, 0], [1.02, 1.28, 0], [1.2, .98, 0], [1.12, .58, 0], [.70, .34, 0]], thick: [.10, .085, .08, .08, .095] }] },
  { name: 'plate', kind: 'plate', side: [[1.5, .26], [1.45, .25, .03], [1.04, .11, .10], [.92, .065, .08], [0, .06]], clay: '#efe9dc', wall: .03 },
  { name: 'front door', kind: 'door', clay: '#4f7f79', wall: 0 },
];
// the side as many short pieces, its corners rounded, and how long it is
export function profile(shape) {
  const P = shape.side, line = [P[0].slice(0, 2)];
  for (let i = 1; i < P.length - 1; i++) {
    const [x, y, r = 0] = P[i], [ax, ay] = P[i - 1], [bx, by] = P[i + 1], a = Math.hypot(ax - x, ay - y), b = Math.hypot(bx - x, by - y), d = Math.min(r, a * .49, b * .49), A = [x + (ax - x) / a * d, y + (ay - y) / a * d], B = [x + (bx - x) / b * d, y + (by - y) / b * d];
    for (let k = 0; k <= 12; k++) { const t = k / 12, u = 1 - t; line.push([u * u * A[0] + 2 * u * t * x + t * t * B[0], u * u * A[1] + 2 * u * t * y + t * t * B[1]]); }
  }
  line.push(P.at(-1).slice(0, 2));
  const out = [], most = Math.max(...line.map(p => p[0])), k = ROUND / (2 * Math.PI * most); let long = 0;      // k: px of the strip for one unit
  for (let i = 0; i < line.length; i++) {
    const [r, y] = line[i], [R, Y] = line[i - 1] ?? line[i], d = Math.hypot(r - R, y - Y); if (i && d < 1e-4) continue;
    for (let n = Math.max(1, Math.ceil(d / .06)), j = i ? 1 : n; j <= n; j++) out.push({ r: R + (r - R) * j / n, y: Y + (y - Y) * j / n, at: (long + d * j / n) * k }); long += d;
  }
  return { line: out, high: long * k, most, k, top: line[0][1], wall: shape.wall };
}
// how much wider the brush has to be laid on the strip at y, so that it's round on the pot
export function wider(p) { const n = 64, w = Array.from({ length: n + 1 }, (_, i) => { const y = i / n * p.high, j = Math.max(1, p.line.findIndex(q => q.at >= y)), a = p.line[j - 1], b = p.line[j] ?? a, f = Math.max(0, Math.min(1, (y - a.at) / Math.max(1e-6, b.at - a.at))); return Math.min(4, p.most / (a.r + (b.r - a.r) * f)); }); return y => w[Math.max(0, Math.min(n, Math.round(y / p.high * n)))]; }
// where a line of sight (from o, along d; the pot stands on 0, 0, 0) meets the outside: { turn: 0 = towards z, in turns, y: on the strip } or null
export function meet(p, o, d) {
  let best = Infinity, got = null;
  for (let i = 1; i < p.line.length; i++) {
    const a = p.line[i - 1], b = p.line[i], h = b.y - a.y; if (Math.abs(h) < 1e-5) continue;
    const m = (b.r - a.r) / h, r0 = a.r + m * (o[1] - a.y), A = d[0] ** 2 + d[2] ** 2 - (m * d[1]) ** 2, B = o[0] * d[0] + o[2] * d[2] - r0 * m * d[1], C = o[0] ** 2 + o[2] ** 2 - r0 * r0, D = B * B - A * C; if (D < 0 || Math.abs(A) < 1e-9) continue;
    for (const s of [-1, 1]) {
      const t = (-B + s * Math.sqrt(D)) / A; if (t <= 0 || t >= best) continue; const y = o[1] + t * d[1], f = (y - a.y) / h; if (f < 0 || f > 1) continue;
      const x = o[0] + t * d[0], z = o[2] + t * d[2], r = Math.hypot(x, z); best = t; got = (x * d[0] + z * d[2]) / r - m * d[1] < 0 ? { turn: Math.atan2(x, z) / (2 * Math.PI), y: a.at + (b.at - a.at) * f } : null;      // null: its inside, seen through the mouth
    }
  }
  return got;
}

// ---------- the wheel ----------
// All of it counts in 16ths of the rack (pos). TURNS: 16ths for one time round, 0 = it stands still
export const TURNS = [[0, 'stopped'], [128, '8 bars'], [64, '4 bars'], [32, '2 bars'], [24, '6 beats'], [16, '1 bar'], [12, '3 beats'], [8, '2 beats'], [4, '1 beat']];
export const WAYS = [['smooth', 'it turns evenly'], ['beat by beat', 'it moves on every beat and waits'], ['to and fro', 'a bar this way, a bar back'], ['pushed', 'every drum hit gives it a push']];
// what the brush does while it's held: 0 = a line, else one dab every so many 16ths, or on what plays
export const DABS = [[0, 'a line'], [4, 'on 1/4'], [2, 'on 1/8'], [1, 'on 1/16'], ['hits', 'on the drums'], ['notes', 'on the notes']];
export const HANDS = [1, 2, 3, 4, 6, 8];
// how a paint behaves, whatever its colour, and what it is put on with: [letter in a saved stroke, name, tip]. Both grow at the END and a letter stays what it is
export const FINISHES = [['', 'plain', 'as it comes from the tube'], ['m', 'metal', 'yellow is gold, white silver, red copper'], ['g', 'glow', 'it shines by itself, more the darker the place is'], ['r', 'runny', 'it runs down once you let go; on a plate it runs outwards']];
export const TOOLS = [['', 'brush', 'the one picked on the palette'], ['c', 'comb', 'five thin lines at once; with the rag it scratches through the paint'], ['l', 'leaf', 'a stamp'], ['s', 'star', 'a stamp'], ['f', 'flower', 'a stamp'], ['b', 'bird', 'a stamp'], ['w', 'wave', 'a stamp']];
export const STAMPS = 'lsfbw';      // the letters of the stamps, in the order of their pictures (stamps() in wheel.view.js)
export class Wheel {
  constructor() { this.turn = 3; this.way = 0; this.rot = 0; this.rate = 0; this.push = 0; }      // rot in turns, always growing or not: never cut back
  hit(force = 1) { this.push = Math.min(2.2, this.push + .55 * force); }
  // pos goes on by `d` 16ths (`secs` seconds)
  go(pos, d, secs) {
    const long = TURNS[this.turn][0]; this.rate += ((long ? 1 / long : 0) - this.rate) * (1 - Math.exp(-secs * 5)); if (!long && this.rate < 1e-5) this.rate = 0;      // a heavy wheel
    let step = d;
    if (this.way === 1) { const f = q => Math.floor(q / 4) * 4 + 4 * ((t => t * t * (3 - 2 * t))(Math.min(1, (q / 4 - Math.floor(q / 4)) / .42))); step = f(pos + d) - f(pos); }
    else if (this.way === 2) { const f = q => { const u = ((q / 32) % 1 + 1) % 1; return 16 * (u < .5 ? (1 - Math.cos(u * 2 * Math.PI)) / 2 : (1 + Math.cos((u - .5) * 2 * Math.PI)) / 2) * 1; }; step = f(pos + d) - f(pos); }
    else if (this.way === 3) { step = d * this.push; this.push *= Math.exp(-secs * 2.6); }
    this.rot += step * this.rate;
    // turning evenly it falls in with the rack, so that a time round ends exactly where the beat put it (and dabs land on dabs)
    if (long && this.way < 2 && Math.abs(this.rate * long - 1) < .02) { const e = this.rot * long / 4 - (pos + d) / 4, off = e - Math.round(e); if (this.way === 0) this.rot -= off * 4 / long * (1 - Math.exp(-secs * 4)); }
    return this.rot;
  }
}

// ---------- a pot as text ----------
// { s: shape, g: glaze 0..1, p: [press, press, ...] }: a press = what one press of the button painted = strokes, a space between them, each with the number of hands in front, and behind a ~ which part it is on (none = the first: a handle, a spout are others)
export const MOST = 48000;      // letters in one pot
export const isPress = t => typeof t === 'string' && t.length <= MOST && t.split(' ').every(s => { const c = cut(s); return c && isStroke(c.stroke); });
// one stroke of a press: how many hands, on which part, its finish and tool (*m, +c), the stroke itself
export const cut = s => { const m = /^([1-8])(?:~(\d))?(?:\*([a-z]))?(?:\+([a-z]))?(.+)$/.exec(s); return m && { hands: +m[1], part: +(m[2] ?? 0), finish: m[3] ?? '', tool: m[4] ?? '', stroke: m[5] }; };
export const checked = v => { if (!v || !Number.isInteger(v.s) || !SHAPES[v.s] || !Array.isArray(v.p)) return null; const p = v.p.filter(isPress); return p.join('').length > MOST * 1.2 ? null : { s: v.s, g: v.g > 0 ? Math.min(1, +v.g) : 0, p, ...(typeof v.t === 'string' && v.t.startsWith('data:image/') ? { t: v.t } : {}), ...(+v.d ? { d: +v.d } : {}) }; };
