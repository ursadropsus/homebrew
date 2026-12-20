// The things STRIKE can hit: how each one swings. No audio here, only tables for the 'hb-strike' worklet and the picture.
// A thing is a list of modes: ways to swing, each with its own pitch, its own shape and its own time to die away. Where it is
// hit decides which modes sound: a mode isn't heard from a place that stands still in it.
//   ratio  pitch, compared with the note played          long   how long it rings, compared with the thing's deepest tone
//   turns  m: how often the shape repeats around a disc or a bell (cos m·angle). On a string or a bar 0 = both halves
//          swing alike, 1 = opposite; the far half is then simply angle π
//   side   1: the same shape turned a quarter (sin m·angle). Real discs have both, slightly out of tune: that's the shimmer
//   shape(where)  how far it swings at a place: where 0 = the edge (end, lip), 1 = the middle (the top of a bell)
//   loud   how well it's heard
// New things go at the END of THINGS: the param stores the index.

const { PI, sin, cos, exp, cosh, sinh, sqrt, abs } = Math;

// a round metal disc with a free edge: [k, nodal diameters, share of the stiff part], solved from the plate equation (Poisson 0.33)
const DISC = [[2.2939, 2, 0.2215], [3.0115, 0, -0.4129], [3.4991, 3, 0.1758], [4.5291, 1, -0.3004], [4.6397, 4, 0.1497], [5.7499, 5, 0.1324], [5.9365, 2, -0.2447], [6.2054, 0, 0.253], [6.8417, 6, 0.1199], [7.2747, 3, -0.2104], [7.7369, 1, 0.2199], [7.9208, 7, 0.1103], [8.5661, 4, -0.1864], [8.9907, 8, 0.1027], [9.1856, 2, 0.1965], [9.3708, 0, -0.1982], [9.8238, 5, -0.1685], [10.0534, 9, 0.09655], [10.5785, 3, 0.1788], [10.9091, 1, -0.1812], [11.0559, 6, -0.1545], [11.1105, 10, 0.09136], [11.9302, 4, 0.1649], [12.1629, 11, 0.08694], [12.2678, 7, -0.1431], [12.3826, 2, -0.1677], [12.5252, 0, 0.1683], [13.2114, 12, 0.08312], [13.2501, 5, 0.1535], [13.4634, 8, -0.1336], [13.8085, 3, -0.1567], [14.0686, 1, 0.1575], [14.2566, 13, 0.07978], [14.5446, 6, 0.144]];
// a skin held at its rim: [k, nodal diameters] (zeros of the Bessel functions)
const SKIN = [[2.4048, 0], [3.8317, 1], [5.1356, 2], [5.5201, 0], [6.3802, 3], [7.0156, 1], [7.5883, 4], [8.4172, 2], [8.6537, 0], [8.7715, 5], [9.761, 3], [9.9361, 6], [10.1735, 1], [11.0647, 4], [11.0864, 7], [11.6198, 2], [11.7915, 0], [12.2251, 8], [12.3386, 5], [13.0152, 3], [13.3237, 1], [13.3543, 9], [13.5893, 6], [14.3725, 4]];
// a church bell: [ratio, m, rings standing still, long, loud]: hum, prime, tierce, quint, nominal and up
const BELL = [[0.5, 2, 0, 1, 0.7], [1, 2, 1, 0.55, 0.9], [1.189, 3, 1, 0.5, 1], [1.506, 3, 0.6, 0.22, 0.45], [2, 4, 1, 0.34, 1], [2.514, 4, 0.5, 0.15, 0.4], [2.662, 5, 0.6, 0.15, 0.4], [3.011, 5, 1, 0.2, 0.7], [4.166, 6, 1, 0.12, 0.55], [5.433, 7, 1, 0.085, 0.45], [6.796, 8, 1, 0.06, 0.36], [8.215, 9, 1, 0.045, 0.28], [9.7, 10, 1, 0.034, 0.2], [11.3, 11, 1, 0.026, 0.15]];

// Bessel functions as plain averages; I comes divided by e^x
const round = f => { let s = 0; for (let i = 0; i < 64; i++) s += f((i + 0.5) * PI / 64); return s / 64; };
const J = (m, x) => round(t => cos(m * t - x * sin(t)));
const I = (m, x) => round(t => exp(x * (cos(t) - 1)) * cos(m * t));

// a bar with both ends free (mode n = 1, 2, …): 1 at its ends
function beam(n) {
  const b = [4.7300407, 7.8532046, 10.9956078][n - 1] ?? (n + 0.5) * PI, s = (cosh(b) - cos(b)) / (sinh(b) - sin(b));
  // cosh − s·sinh written so that it doesn't lose its digits for high modes
  return where => { const x = b * where / 2; return (exp(-x) * (1 + s) / 2 + exp(x) * (1 - s) / 2 + cos(x) - s * sin(x)) / 2; };
}
const list = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1)).flat();
// both turns of a round thing's mode, `apart` out of tune
const both = (mode, apart) => mode.turns ? [{ ...mode, ratio: mode.ratio * (1 - apart), side: 0 }, { ...mode, ratio: mode.ratio * (1 + apart), side: 1 }] : [mode];

//   ring   seconds the deepest tone takes to fade (60 dB) for an A3, with RING in the middle
//   bend   how far a hard hit pulls the pitch up for a moment · bloom: how much a hard hit spills into the high modes, a little later
//   body   a wooden box around it: resonances [Hz, sharpness, level] · at: the note heard, as a ratio · spot: where it sounds best
//   wide   how fine a ripple a bow still gets hold of · hold: how firmly (smaller is firmer)
//   trim, bowed, scraped   levels, measured (levels() in lab/strike.js) so that all are equally loud
export const THINGS = {
  string: {
    ring: 5, bend: 0.004, trim: 0.78, bowed: 0.52, scraped: 0.12, hold: 4, wide: 6, spot: 0.3, body: [[105, 9, 0.5], [205, 12, 0.55], [290, 14, 0.35], [430, 14, 0.35], [620, 12, 0.25], [1150, 6, 0.2], [2600, 3, 0.25]],
    modes: () => list(44, k => {
      const shape = where => sin(k * PI * (0.012 + 0.488 * where)), long = 1 / (1 + 0.1 * (k - 1) + 0.006 * k * k), turns = k % 2 ? 0 : 1, mode = { ratio: k, stiff: k * k, turns, shape, long, loud: 1 };
      // it also swings sideways: quieter, a hair out of tune, and it lasts longer. That's the second half of a plucked note
      return k > 14 ? [mode] : [mode, { ...mode, ratio: k * 1.0005, long: long * 2, loud: 0.3 }];
    }),
  },
  bar: {
    ring: 1.7, bend: 0, trim: 1.8, bowed: 0.46, scraped: 0.26, wide: 6, spot: 0.95,
    modes: () => [1, 3.95, 9.4, 16.6, 25, 34.6].map((ratio, i) => ({ ratio, turns: i % 2, shape: beam(i + 1), long: ratio ** -0.9, loud: [1, 0.7, 0.5, 0.4, 0.3, 0.2][i] })),
  },
  plate: {
    ring: 10, bend: 0.01, bloom: 1, trim: 1.23, bowed: 0.56, scraped: 0.17, wide: 1.1, hold: 6, spot: 0.55,
    modes: () => DISC.flatMap(([k, m, c]) => {
      const edge = I(m, k), f = r => J(m, k * r) + c * I(m, k * r) * exp(k * (r - 1)) / edge, top = Math.max(...Array.from({ length: 21 }, (_, i) => abs(f(i / 20)))), ratio = (k / 3.0115) ** 2;
      return both({ ratio, turns: m, shape: where => f(1 - where) / top, long: Math.min(1, ratio ** -0.55), loud: ratio < 1 ? 0.6 : 1 }, 0.0011 + 0.0004 * (m % 3));
    }),
  },
  bell: {
    ring: 11, bend: 0, bloom: 0.15, trim: 1.15, bowed: 0.78, scraped: 0.33, spot: 0.04,
    modes: () => BELL.flatMap(([ratio, m, rings, long, loud]) => both({ ratio, turns: m, shape: where => cos(rings * PI * 0.92 * where) * (1 - 0.85 * where * where), long, loud }, 0.0004 + 0.0002 * (m % 4))),
  },
  skin: {
    ring: 0.8, bend: 0.07, trim: 1.55, bowed: 0.2, scraped: 0.2, wide: 0.8, hold: 3, spot: 0.4,
    // the air inside pulls the lowest modes of a real drum closer to a chord
    modes: () => SKIN.flatMap(([k, m], i) => {
      const f = r => J(m, k * r), top = Math.max(...Array.from({ length: 21 }, (_, j) => abs(f(j / 20)))), ratio = [1, 1.5, 1.98, 2.3, 2.45, 2.94][i] ?? k / 2.4048 * 1.02;
      return both({ ratio, turns: m, shape: where => f(0.95 * (1 - where)) / top, long: (i ? 0.85 : 1) * ratio ** -0.75, loud: ratio ** -0.25 }, 0.002);
    }),
  },
  tube: {
    ring: 7, bend: 0, trim: 0.77, bowed: 1.17, scraped: 0.32, at: 2, spot: 0.03,
    // a hanging metal pipe: the note we hear isn't one of its tones, but what modes 4, 5 and 6 (2 : 3 : 4) add up to
    modes: () => list(13, n => { const ratio = 2 * ((n + 0.5) / 4.5) ** 2; return { ratio, turns: (n + 1) % 2, shape: beam(n), long: Math.min(1, (ratio / 0.6) ** -0.5), loud: [0.25, 0.4, 0.7][n - 1] ?? 1 }; }),
  },
};
export const THING_NAMES = Object.keys(THINGS);
export const HITTERS = ['soft mallet', 'stick', 'pluck', 'bow', 'scrape'];      // the last two go on for as long as the note
export const POINTS = 257;                                                     // places the shapes are worked out at

// everything the worklet needs to know, as plain numbers
let made;
export function tables() {
  return (made ??= THING_NAMES.map(name => {
    const { modes, ...thing } = THINGS[name], all = modes().sort((a, b) => a.ratio - b.ratio), shapes = new Float32Array(all.length * POINTS);
    all.forEach((m, k) => { for (let i = 0; i < POINTS; i++) shapes[k * POINTS + i] = m.shape(i / (POINTS - 1)); });
    const take = key => Float32Array.from(all, m => m[key] ?? 0);
    return { name, bloom: 0, body: null, at: 1, wide: 1.6, bowed: 1, scraped: 1, ...thing, count: all.length, ratio: Float64Array.from(all, m => m.ratio), stiff: take('stiff'), turns: take('turns'), side: take('side'), long: take('long'), loud: take('loud'), shapes };
  }));
}
