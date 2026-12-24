// The paper strips of the MUSIC BOX (devices/gifte.js). A strip = { about, scale, n: columns, holes: Set of column * TEETH + tooth }.
// Teeth count up the scale from the root: 0 the root, 7 an octave above it, 14 two. A tune is written bar by bar, a word per column (. = nothing, 9+11 = two at once);
// the low voice comes from its chords: which tooth each bar stands on, and the figure played on it. STRIPS grows at the END: racks remember a strip by its number.
export const TEETH = 20;
const FIGURES = { waltz: '0 . 2+4 . 2+4 .', roll: '0 . 4 . 7 . 4 .', clock: '0 4 7 4 0 4 7 4', wheels: '0 . . 4 . . 7 .', bells: '0+4 . . . . . . .', none: '. . . . . . . .' };
const words = s => s.trim().split(/[\s|]+/).map(w => (w === '.' ? [] : w.split('+').map(Number)));
function punch({ about, scale, figure, chords, tune }) {
  const f = words(FIGURES[figure]), t = words(tune), holes = new Set(), n = t.length;
  t.forEach((rows, c) => rows.forEach(r => holes.add(c * TEETH + r)));
  for (let c = 0; c < n; c++) for (const r of f[c % f.length]) { const k = chords[Math.floor(c / f.length) % chords.length] + r; if (k < TEETH) holes.add(c * TEETH + k); }
  return { about, scale, n, holes };
}
export const STRIPS = {
  'your own': null,
  'first snow': punch({ about: 'a slow waltz, for looking out of a window', scale: 'major', figure: 'waltz', chords: [0, 5, 3, 4, 0, 2, 3, 4, 0, 5, 3, 4, 0, 3, 4, 0], tune: `
    14 . . 13 11 . | 12 . . . 9 . | 10 . . 11 12 . | 11 . . . . . | 9 . . 10 11 . | 13 . . . 11 . | 12 . . 10 8 . | 8 . . . . .
    14 . . 15 16 . | 14 . . . 12 . | 10 . . 12 14 . | 13 . . . 11 . | 9 . . 10 11 . | 12 . . . 10 . | 11 . . 8 6 . | 7 . . . . .` }),
  'sleeping town': punch({ about: 'in minor, everybody has gone to bed', scale: 'minor', figure: 'roll', chords: [0, 5, 2, 6, 0, 3, 4, 0], tune: `
    14 . . . 16 . 15 14 | 12 . . . . . 9 . | 11 . . . 13 . 11 . | 10 . . . 8 . . . | 9 . 11 . 14 . . . | 12 . . . 10 . . . | 11 . 10 . 8 . . . | 7 . . . . . . .` }),
  'clockmaker': punch({ about: 'quick and exact, all the little wheels at once', scale: 'major', figure: 'clock', chords: [0, 4, 5, 3, 0, 4, 3, 0], tune: `
    18 . . 16 . . 18 . | 15 . . 13 . . 15 . | 16 . . 14 . . 16 . | 17 . 16 . 14 . . . | 18 . . 16 . . 14 . | 15 . . 18 . . 15 . | 17 . . 14 . . 12 . | 14 . . . 11 . . .` }),
  'night train': punch({ about: 'steady wheels, and somebody humming', scale: 'dorian', figure: 'wheels', chords: [0, 0, 3, 3, 6, 6, 0, 0], tune: `
    . . 11 . 14 . . . | 13 . 11 . 9 . . . | . . 10 . 12 . . . | 14 . 12 . 10 . . . | . . 13 . 15 . . . | 17 . 15 . 13 . . . | 14 . . . 16 . 14 . | 11 . . . . . . .` }),
  'two birds': punch({ about: 'one sings, the other answers with the same, lower', scale: 'major', figure: 'none', chords: [0], tune: `
    14 . 16 15 14 . 12 . | 11 . 12 14+7 . 9 8 7 | 16 . 18 16 15 . 14 . | 12 14 11 . . 5 7 . | 16 . 15 14+9 . 11 9 8 | 14 . 12 11+5 7 4 . . | 12 . 14 15 16 . 14 . | 14 . . 5 7 8 9 7` }),
  'nine days': { about: 'how this studio was made: every hole above the bass is one change to it, in the order and at the hour it was made', scale: 'major', n: 64, holes: new Set(), from: 'making.json' },
};
// the long one is fetched when somebody first wants it
let making = null;
export const load = s => (s?.from ? (making ??= fetch(new URL(s.from, import.meta.url)).then(r => r.json()).then(m => { s.n = m.columns; for (const [c, r] of [...m.holes, ...m.low]) s.holes.add(c * TEETH + r); s.days = m.days; s.said = new Map(m.holes.map(h => [h[0], h])); return s; }).catch(err => { making = null; console.warn('the strip:', err.message); return s; })) : Promise.resolve(s));
