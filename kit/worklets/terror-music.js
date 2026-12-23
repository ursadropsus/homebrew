// THE MODEL HOUSE: who plays what. All pitches are ratios to HOME (D2 at KEY 0), all pure. Shared by the worklet and the lab.
// A set of chords: `chords` = [root, beats] and what the reed turns around in each; `sections` have their note in each chord.
export const HOME = 73.416, BEAT = 0.625, st = s => 2 ** (s / 12);
// D is in every chord. The half-tone above it, the sourest note on the road, is the root of the second one.
export const CHORDS = [
  { root: 2 / 3, beats: 8, turn: [4 / 3, 2, 8 / 3, 10 / 3, 4, 10 / 3, 2, 8 / 3, 10 / 3, 16 / 3, 4, 8 / 3], tune: [[0, 10 / 3], [4, 4]], high: 10 },
  { root: 8 / 15, beats: 6, turn: [16 / 15, 8 / 5, 32 / 15, 8 / 3, 4, 8 / 3, 8 / 5, 32 / 15, 16 / 5, 16 / 3, 4, 32 / 15], tune: [[0, 64 / 15], [3, 16 / 3]], high: 32 / 3 },
  { root: 4 / 5, beats: 6, turn: [4 / 5, 8 / 5, 2, 12 / 5, 16 / 5, 12 / 5, 6 / 5, 2, 12 / 5, 4, 16 / 5, 2], tune: [[0, 24 / 5], [3, 32 / 5]], high: 12.8 },
  { root: 1 / 2, beats: 18, turn: [1, 3 / 2, 2, 5 / 2, 3, 5 / 2, 3 / 2, 2, 5 / 2, 4, 3, 2], late: [1, 3 / 2, 2, 5 / 2, 3, 5 / 2, 3 / 2, 2, 5 / 2, 5, 3, 2], tune: [[0, 6], [4, 8], [9, 10]], high: 14 },
];
// Sections of string and brass players. n desks around `pan`, `spread` wide.
//   calm / sour: ratios on the road · creep: half-tones they go on climbing (or falling) when dread stays at the top · from: the dread at which they let go
//   road: [loudness at no dread, at full] and the dread they come in at (`in`) · notes: in the four chords · open: loudness in the release · bus
export const SECTIONS = [
  { ins: 'viola', n: 2, pan: -0.15, calm: 4, sour: 4 * st(-1.5), creep: 9, from: 0.16, road: [0.05, 0.52], notes: [10 / 3, 16 / 5, 16 / 5, 3], open: 0.5, bus: 'str' },
  { ins: 'cello', n: 2, pan: 0.23, calm: 4, sour: 4 * st(-1), creep: 6, from: 0.24, road: [0.05, 0.52], notes: [8 / 3, 8 / 3, 12 / 5, 5 / 2], open: 0.55, bus: 'str' },
  { ins: 'viola', n: 2, pan: -0.31, calm: 4, sour: 4 * st(-0.55), creep: 8.5, from: 0.08, road: [0.05, 0.52], notes: [4, 4, 4, 4], open: 0.5, bus: 'str' },
  { ins: 'violin', n: 2, pan: 0.39, calm: 4, sour: 4 * st(0.45), creep: 10.5, from: 0.1, road: [0.05, 0.52], notes: [16 / 3, 16 / 3, 24 / 5, 5], open: 0.5, bus: 'str' },
  { ins: 'violin', n: 2, pan: -0.47, calm: 4, sour: 4 * st(1), creep: 11.5, from: 0.2, road: [0.04, 0.52], notes: [6, 32 / 5, 32 / 5, 6], open: 0.46, bus: 'str' },
  { ins: 'violin', n: 2, pan: 0.55, calm: 4, sour: 4 * st(1.5), creep: 12.5, from: 0.28, road: [0.03, 0.52], notes: [20 / 3, 8, 8, 8], open: 0.44, bus: 'str' },
  { ins: 'violin', n: 2, pan: -0.63, calm: 4, sour: 4 * st(2.6), creep: 15.4, from: 0.34, road: [0.03, 0.52], notes: [8, 32 / 3, 48 / 5, 10], open: 0.42, bus: 'str' },
  { ins: 'cello', n: 2, pan: 0.6, calm: 3, sour: 3 * st(-3), creep: -4, from: 0.3, road: [0.06, 0.52], notes: [2, 8 / 5, 2, 3 / 2], open: 0.62, bus: 'str' },
  { ins: 'violin', n: 3, pan: 0, spread: 1.2, notes: [32 / 3, 64 / 5, 64 / 5, 12], open: 0.3, top: 0.3, bus: 'str' },
  // bows trembling, only when it is nearly unbearable
  { ins: 'violin', n: 2, how: 'tremble', pan: 0.4, calm: 8, sour: 8, creep: 2, from: 1, road: [0, 0.26], in: 0.55, notes: [8, 8, 8, 16], open: 0.1, top: 0.6, bus: 'str' },
  { ins: 'violin', n: 2, how: 'tremble', pan: 0.65, calm: 8 * st(1), sour: 8 * st(1), creep: 3, from: 1, road: [0, 0.26], in: 0.62, notes: [32 / 3, 32 / 3, 48 / 5, 12], open: 0.08, top: 0.6, bus: 'str' },
  { ins: 'viola', n: 2, how: 'tremble', pan: -0.5, calm: 4 * st(6.5), sour: 4 * st(6.5), creep: -2, from: 1, road: [0, 0.26], in: 0.7, notes: [16 / 3, 16 / 3, 24 / 5, 5], open: 0, bus: 'str' },
  // the floor: slides away so slowly that the room seems to tilt
  { ins: 'cello', n: 3, pan: 0.3, calm: 3 / 2, sour: st(-1), creep: 0, from: 0.4, lag: 8, road: [0.09, 0.5], notes: [8 / 3, 32 / 15, 12 / 5, 5 / 2], open: 0.55, bus: 'low' },
  { ins: 'bass', n: 3, pan: -0.1, calm: 1 / 2, sour: 1 / 2, creep: 0, from: 1, road: [0.1, 0.6], in: 0.12, notes: [2 / 3, 8 / 15, 4 / 5, 1 / 2], open: 0.8, bus: 'low' },
  { ins: 'bass', n: 2, pan: 0.1, notes: [4 / 3, 16 / 15, 8 / 5, 1], open: 0.65, bus: 'low' },
  // brass: hardly there on the road, the whole weight of the release
  { ins: 'tuba', n: 2, pan: 0, calm: 1, sour: 1, creep: 0, from: 1, road: [0, 0.12], in: 0.55, any: 1, notes: [2 / 3, 16 / 15, 4 / 5, 1], open: 0.95, bus: 'brass' },
  { ins: 'trombone', n: 3, pan: 0.35, calm: 1, sour: st(1), creep: 0, from: 0.5, road: [0, 0.1], in: 0.6, any: 1, notes: [4 / 3, 8 / 5, 6 / 5, 3 / 2], open: 0.8, bus: 'brass' },
  { ins: 'trombone', n: 3, pan: -0.3, calm: 3 / 2, sour: st(6), creep: 0, from: 0.5, road: [0, 0.09], in: 0.66, any: 1, notes: [2, 32 / 15, 8 / 5, 2], open: 0.75, bus: 'brass' },
  { ins: 'trombone', n: 3, pan: 0.5, notes: [8 / 3, 8 / 3, 12 / 5, 5 / 2], open: 0.7, bus: 'brass' },
  { ins: 'horn', n: 3, pan: -0.5, calm: 2, sour: 2 * st(1), creep: 5, from: 0.55, road: [0, 0.09], in: 0.7, any: 1, notes: [10 / 3, 16 / 5, 16 / 5, 3], open: 0.7, bus: 'brass' },
  { ins: 'horn', n: 3, pan: -0.2, notes: [4, 4, 4, 4], open: 0.65, bus: 'brass' },
  // the tune: always up
  { ins: 'horn', n: 4, pan: -0.25, tune: 1, open: 0.95, bus: 'tune' },
  { ins: 'trumpet', n: 2, pan: 0.25, tune: 1, open: 0.5, top: 0.5, bus: 'tune' },
  { ins: 'violin', n: 4, pan: 0, spread: 1, loose: 7, tune: 2, open: 0.42, bus: 'tune' },
  // the one who never lets go
  { ins: 'viola', n: 1, pan: 0.35, calm: 4, sour: 4 * st(0.52), creep: 0, from: 0.4, road: [0, 0.1], in: 0.45, notes: Array(4).fill(4 * st(0.52)), open: 0.17, stays: 1, bus: 'wrong' },
];
// which recordings are needed: [instrument, ways of playing]
export const TAPES = { violin: ['long', 'tremble'], viola: ['long', 'tremble'], cello: ['long'], bass: ['long', 'short'], horn: ['long'], trombone: ['long'], tuba: ['long'], trumpet: ['long'] };

// ---------- the turning reed on the road ----------
export const hash = (a, b = 0) => { let t = Math.imul(a + 0x6D2B79F5 ^ b * 0x9E3779B1, 0x85EBCA6B); t ^= t >>> 13; t = Math.imul(t, 0xC2B2AE35); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
// seven notes over a floor. The more dread, the lower the floor goes and the more often one note is sour. → half-tones above home
export function figure(bar, n, d) {
  const four = bar & 3, floor = d < 0.2 ? 0 : d < 0.42 ? (four === 3 ? -5 : bar & 1 ? -2 : 0) : d < 0.68 ? (four < 2 ? -4 : -5) : four === 2 ? -9 : four === 3 ? -4 : -12;
  const sour = d > 0.3 && hash(bar, 7) < (d - 0.3) * 1.3 + 0.25;
  if (n === 0) return floor; if (n === 1) return d > 0.82 ? 0 : 7; if (n === 3) return d > 0.82 ? (sour ? 18 : 19) : 7; if (n === 4) return sour ? 13 : 14; if (n === 5) return 12; if (n === 6) return d > 0.9 && sour ? 6 : 7; return 12;
}
// the overtone that splits off: a slow line up the overtones of the lowest D, a step every bar or two
const OVER = [12, 14, 16, 18, 16, 20, 18, 22, 24, 21, 26, 28, 32];
export const overtone = (bar, d) => OVER[Math.max(0, Math.min(OVER.length - 1, Math.round(d * 10 + hash(bar >> 1, 3) * 3 - 1)))];
// what is sung into the horn, ratios to home
export const SUNG = [3, 3.2, 3, 4, 3.97, 4.24, 4, 3.2];
