// How a written piece is played: pure sums, for PIANO ROLL (roll.js) and its picture. A phrase at a time goes in as written and comes out as somebody would play it:
// it takes its time at both ends and before its highest note, the tune lies a little ahead of and above what is under it, wide chords are rolled from the bottom,
// and the foot changes the pedal with every new bass. The user picked this way of playing from three (2026-12-26); FREE at 0 is the bare note file.
// DREAM (dream()) makes other phrases out of the piece's own: endings that come back, single notes of the harmony from above, one phrase's tune over another's chords.
import clair from './rolls/clair.js';
import arabesque from './rolls/arabesque.js';

export const PIECES = [clair, arabesque];          // grows at the END (params store the index)
const TUNE = 2, BASS = 1, FAR = 3, mod = (a, n) => ((a % n) + n) % n;
const LINGER = 5.5;      // HOLD: how much longer the end of a round takes at BREATH 100%
const ROLL = 0.13, LEAD = 0.026, RUB = 0.30, LEAN = 0.24;      // the hand at FREE 100%, in s and as parts of the time

// the notes of phrase i, counted from its start: { s, l, k, who }
export function cut(piece, i) {
  const [a, L] = piece.phrases[i]; return piece.notes.filter(n => n[0] >= a - 0.01 && n[0] < a + L - 0.01).map(([s, l, k, who, hand]) => ({ s: s - a, l, k, who, hand }));
}
// bars a to a + many as a phrase of their own, in front of all other places as long as that: what HOLD goes round in (and DREAM finds its tunes there)
export function held(piece, a, many) {
  const L = many * piece.bar, at = a * piece.bar, p = piece.phrases.find(([s, l]) => at >= s - 0.01 && at < s + l - 0.01) ?? piece.phrases[0], v = s => p[2] + (p[3] - p[2]) * Math.max(0, Math.min(1, (s - p[0]) / p[1]));
  return { ...piece, phrases: [[at, L, v(at), v(at + L), p[4], p[5]], ...piece.phrases.filter(q => q[1] >= L - 0.01 && Math.abs(q[0] - at) > 0.01).map(q => [q[0], L, ...q.slice(2)])] };
}
// A round's last tune note has the end to itself: what is written under it after that is left out, and it rings on into the next round, unless something there would rub against it (the user, 2026-12-26)
function ringing(piece, notes, L) {
  const { beat } = piece, t = notes.filter(n => n.who === TUNE).reduce((a, n) => (!a || n.s > a.s || (n.s === a.s && n.k > a.k) ? n : a), null); if (!t || t.s < L - beat - 0.01) return notes;
  const on = beat * 0.5, free = !notes.some(n => n.s < on && (n.k === t.k || [1, 11].includes(mod(n.k - t.k, 12)))); return notes.filter(n => n.s <= t.s + 0.01 || n.who === FAR).map(n => (n === t ? { ...n, l: L - n.s + (free ? on : 0) } : n));
}
// notes → played notes { t, s, k, long, v, far, tune }, the pedal [[down, up]], when each bar begins and how long it lasts, all in s.
// round = { long, breath }: exactly so long, however it is played; it runs ahead and gives the time back on its last note
export function play(piece, i, notes, { free = 1, slow = 1, soft = 1, end = 0, round = null } = {}) {
  if (round) notes = ringing(piece, notes, piece.phrases[i][1]);
  const [, L, from, to, own] = piece.phrases[i], { beat, bar } = piece, real = notes.filter(n => n.who !== FAR), tune = real.filter(n => n.who === TUNE), third = beat / 3;
  const top = tune.reduce((a, n) => (!a || n.k > a.k || (n.k === a.k && n.l > a.l) ? n : a), null), peak = (top?.s ?? 0) / third, mean = tune.reduce((a, n) => a + n.k, 0) / Math.max(1, tune.length);
  const G = 0.05, M = L / third, N = Math.ceil((M + bar / third) / G) + 1, T = new Float64Array(N + 1), pace = piece.pace * third * slow * (1 + (own - 1) * Math.min(1, free * 2)), lean = LEAN * free;      // time by thirds of a beat
  for (let q = 0; q < N; q++) {
    const x = q * G, u = Math.min(1, x / M), arch = 0.45 * Math.max(0, 1 - u / 0.3) ** 2 + Math.max(0, (u - 0.62) / 0.38) ** 2 - 0.16 * Math.sin(Math.PI * u);
    const hold = lean * Math.exp(-(((x - peak + 0.45) / 0.55) ** 2)) + 0.5 * lean * Math.exp(-(((x - M + 0.4) / 0.6) ** 2)); T[q + 1] = T[q] + (round ? G * (1 + 0.6 * hold + LINGER * round.breath * Math.sqrt(L / bar) * Math.max(0, Math.min(1, (x - M + 1.6) / 1.6)) ** 2)
      : G * pace * (1 + RUB * free * arch + hold + end * free * Math.max(0, (u - 0.45) / 0.55) ** 2));
  }
  if (round) { const all = T[Math.round(M / G)], by = round.long / all, even = round.long / M; for (let q = 0; q <= N; q++) T[q] = q * G <= M ? T[q] * by : round.long + (q * G - M) * even; }
  const at = s => { const x = Math.max(0, s / third / G), q = Math.min(N - 1, Math.floor(x)); return T[q] + (T[q + 1] - T[q]) * Math.min(1, x - q); }, out = [], groups = new Map();
  for (const n of notes) { const key = Math.round(n.s * 1000); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(n); }
  for (const g of groups.values()) {
    g.sort((a, b) => a.k - b.k); const wide = g.at(-1).k - g[0].k, spread = ROLL * free * Math.min(1, Math.max(0, g.length - 2) / 3) * (wide > 16 ? 1 : 0.45);
    g.forEach((n, j) => {
      const u = n.s / L, long = Math.max(0.12, at(n.s + n.l * 0.99) - at(n.s)), t = at(n.s) + spread * j / Math.max(1, g.length - 1) + (spread ? 0 : n.who === TUNE ? -LEAD * free : LEAD * free); let v = from + (to - from) * Math.min(1, u);
      if (n.who === FAR) v = 0.10 * soft;
      else {
        const small = n.l <= third * 1.01 && Math.abs(n.s / beat - Math.round(n.s / beat)) > 0.01, shaped = 0.055 * Math.sin(Math.PI * Math.min(1, u * 1.15)) - 0.02 - 0.05 * Math.max(0, (u - 0.8) / 0.2)
          + (n.who === TUNE ? 0.0045 * (n.k - mean) + 0.10 - (small ? 0.04 : 0) : n.who === BASS ? 0.015 : -0.055 - (n.l <= 0.51 ? 0.07 : 0));
        v = (v + 0.06 * (1 - free) + shaped * free) * soft;
      }
      if (n.k > 80) v *= 1 - Math.min(0.42, (n.k - 80) * 0.028) * Math.min(1, free * 2);      // high notes ring out of a quiet piece like glass: softer the higher they are
      out.push({ t, s: n.s, k: n.k, long, v: Math.max(0.05, Math.min(0.85, v)), far: n.who === FAR, tune: n.who === TUNE });
    });
  }
  // the foot: a new bass on a beat, and every bar. Where the left hand only ripples, whenever the lowest note moves on
  const turns = new Set([0]); for (let b = 0; b < L - 0.01; b += bar) turns.add(b);
  for (const n of real) if (n.hand === 2 && n.l >= beat * 0.96 && Math.abs(n.s / beat - Math.round(n.s / beat)) < 0.01) turns.add(n.s);
  for (let b = 0; b < L - 0.01; b += bar) {
    const own = real.filter(n => n.s >= b - 0.01 && n.s < b + bar - 0.01); if (own.some(n => n.hand === 2 && n.l >= beat * 0.96)) continue; let low = null;
    for (let x = b; x < b + bar - 0.01; x += beat) { const now = own.filter(n => n.s >= x - 0.01 && n.s < x + beat - 0.01), l = Math.min(...now.map(n => n.k)); if (low != null && l < 127 && l <= low + 2 && mod(l - low, 12)) turns.add(x); if (l < (low ?? 127) + 3) low = l; }
  }
  const list = [...turns].sort((a, b) => a - b), pedal = list.map((s, j) => [at(s) + 0.13 + LEAD * free, (j + 1 < list.length ? at(list[j + 1]) : at(L)) + 0.03]).filter(([a, b]) => b > a + 0.05);
  return { notes: out.sort((a, b) => a.t - b.t), pedal, bars: Array.from({ length: Math.round(L / bar) + 1 }, (_, b) => at(b * bar)), long: at(L), chords: list.map(s => [at(s), chord(real, s, beat)]) };
}
// the pitch classes that count at a moment, the lowest first: what is held or has just been struck, without the tune's passing notes
function chord(notes, s, beat) {
  const b = Math.floor(s / beat + 0.001) * beat, now = notes.filter(n => n.s < b + beat && n.s + n.l > b + 0.1 && (n.who !== TUNE || n.l >= beat * 0.96)).sort((a, c) => a.k - c.k); return [...new Set((now.length ? now : notes).map(n => mod(n.k, 12)))];
}

// ---------- DREAM ----------
// chance is a hash: the same seed dreams the same dream. n = the how manieth phrase of the evening
const roll = (seed, n, k) => { let x = Math.imul(seed * 7919 + n * 104729 + k * 1299709 | 0, 0x9E3779B1); x = Math.imul(x ^ x >>> 15, 0x85EBCA6B); x = Math.imul(x ^ x >>> 13, 0xC2B2AE35); return ((x ^ x >>> 16) >>> 0) / 4294967296; };
// a half-step apart (or that and octaves) and sounding together, whichever came first
const rubs = (bed, n, k) => bed.some(b => b !== n && Math.min(b.s + b.l, n.s + n.l) - Math.max(b.s, n.s) > 0.3 && [1, 11].includes(mod(b.k - k, 12)));
const scaleOf = sharps => new Set([0, 2, 4, 5, 7, 9, 11].map(x => mod(x + sharps * 7, 12)));
const nearest = (k, set) => { for (let j = 0; j < 7; j++) for (const x of [k - j, k + j]) if (set.has(mod(x, 12))) return x; return k; };
// a tune over other chords: its long notes land in them, its short ones stay in the key, and none rubs against what is still ringing
function onto(tune, bed, up, piece, sharps) {
  const { beat } = piece, scale = scaleOf(sharps); return tune.map(n => {
    const keys = new Set(chord(bed, n.s, beat)), loose = new Set([...keys, ...[...scale].filter(p => [...keys].every(x => ![1, 11].includes(mod(p - x, 12))))]), any = new Set([...keys, ...scale]);
    let k = nearest(n.k + up, n.l >= beat * 0.46 || Math.abs(n.s / beat - Math.round(n.s / beat)) < 0.01 ? keys : loose); if (rubs(bed, n, k)) for (let j = 1; j < 6; j++) { const x = [k - j, k + j].find(q => any.has(mod(q, 12)) && !rubs(bed, n, q)); if (x != null) { k = x; break; } }
    return { ...n, k };
  }).filter(n => !rubs(bed, n, n.k));      // no place for it: a rest
}
function echo(notes, up, many, beat) { const t = notes.filter(n => n.who === TUNE).slice(-many); return t.map(n => ({ ...n, s: n.s - t[0].s, k: n.k + up, who: FAR, l: Math.max(n.l, beat / 2) })); }
function rain(notes, L, much, beat, dice) {
  const out = []; for (let x = beat * 0.67, i = 0; x < L - beat / 3 && i < 99; i++) {
    if (dice(100 + i) < much) { const c = chord(notes, x, beat), high = []; for (let k = 78; k < 97; k++) if (c.includes(mod(k, 12))) high.push(k); const j = Math.floor(dice(200 + i) * high.length), n = 1 + Math.floor(dice(300 + i) * 3); for (let q = 0; q < n; q++) if (j - q >= 0 && x + q * beat / 6 < L) out.push({ s: x + q * beat / 6, l: beat * 0.67, k: high[j - q], who: FAR }); }
    x += beat / 3 * [1.5, 2, 2.5, 3][Math.floor(dice(400 + i) * 4)];
  } return out;
}
const alike = (a, b) => { let n = 0; for (const x of a) if (b.includes(x)) n++; return n / Math.max(a.length, b.length, 1); };
// the next phrase of a dream: { i: whose place in the piece it stands at, notes, slow, soft, end, next: the phrase after it, again }. was = the one before it
export function dream(piece, i, d, seed, n, was = null) {
  const { beat } = piece, [, L, , , , sharps] = piece.phrases[i], dice = k => roll(seed, n, k), own = cut(piece, i), last = i === piece.phrases.length - 1, plain = { i, notes: own, slow: 1, soft: 1, end: last ? 0.7 : 0, next: i + 1, again: false };
  if (d < 0.01) return plain; let notes = own, next = i + 1, again = false, soft = 1; const again2 = was?.again && was.i === i;
  if (again2) notes = own.filter(x => x.who || dice(1 + own.indexOf(x) + 500) > 0.5).map(x => (x.who === TUNE && x.k < 84 ? { ...x, k: x.k + 12 } : x)), soft = 0.88;      // the same bars once more: the tune lifted, half of what is under it gone
  else if (dice(1) < (d - 0.45) * 1.7) {      // somebody else's tune: from a phrase of the same length
    const others = piece.phrases.map((p, j) => j).filter(j => j !== i && Math.abs(piece.phrases[j][1] - L) < 0.01), bed = own.filter(x => x.who !== TUNE), from = others.length ? cut(piece, others[Math.floor(dice(2) * others.length)]).filter(x => x.who === TUNE) : [];
    if (from.length > 3 && bed.length > 3) { const mid = l => l.reduce((a, x) => a + x.k, 0) / l.length, want = Math.max(mid(own.filter(x => x.who === TUNE).length ? own.filter(x => x.who === TUNE) : from), mid(bed) + 7), up = 12 * Math.round((Math.min(want, 79) - mid(from)) / 12); notes = [...bed, ...onto(from, bed, up, piece, sharps)]; soft = 0.94; }
  } else if (dice(3) < (d - 0.3) * 0.8 && !last) { again = true; next = i; }
  const far = []; if (dice(4) < d * 2.6) { const up = dice(5) < 0.75 ? 12 : -12, e = echo(notes, up, 3 + Math.floor(dice(6) * 2), beat), long = Math.max(...e.map(x => x.s), 0); if (e.length) far.push(...e.map(x => ({ ...x, s: x.s + Math.max(L - long - beat * 0.67, L * 0.62) })).filter(x => x.s < L && x.k < 95)); }
  if (d > 0.2) far.push(...rain(notes, far.length ? L * 0.62 : L, 0.12 + d * 0.38, beat, dice));
  notes = [...notes]; for (const x of far) if (!rubs(notes, x, x.k)) notes.push(x);
  if (!again && !last && dice(7) < (d - 0.55) * 1.3) {      // and on to a place that begins with the harmony this one ends in
    const here = chord(own, L - beat, beat), found = piece.phrases.map((p, j) => [j, alike(here, chord(cut(piece, j), 0, beat))]).filter(([j]) => j !== i && j < piece.phrases.length - 1).sort((a, b) => b[1] - a[1]).slice(0, 5); next = found[Math.floor(dice(8) * found.length)][0];
  }
  return { i, notes, slow: 1 + 0.22 * d, soft, end: last ? 0.7 : 0, next, again };
}
