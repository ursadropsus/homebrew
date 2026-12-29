// What a tune asks for: the chords that go with it, and notes that fit them. Pure sums, no sound. SEQUENCERs that follow another one use it.
// Notes are in semitones above the key note (they can be negative or above 12); pc = the same within one octave, 0..11.
import { SCALES } from './melody.js';

export const HALF = 8;                                    // a chord lasts half a bar (in 16th notes)
const mod = (a, n) => ((a % n) + n) % n, PARENT = { free: 'minor', 'minor pent': 'minor', 'major pent': 'major', bhupali: 'major', malkauns: 'minor', ritual: 'phrygian', blues: 'minor' };
// the seven notes behind a scale: one of five leaves out two, chords need them
export const seven = name => SCALES[PARENT[name] ?? name];
// step d of a scale
export const semi = (name, d) => { const s = SCALES[name] ?? SCALES['minor pent']; return s[mod(d, s.length)] + 12 * Math.floor(d / s.length); };

// the chord on step i (0..6) of a scale: { root, pcs, kind } ('' major, 'm' minor, ' dim')
export const chordOf = (name, i) => { const s = seven(name), pcs = [s[i], s[(i + 2) % 7], s[(i + 4) % 7]]; return { root: pcs[0], pcs, kind: mod(pcs[2] - pcs[0], 12) === 6 ? ' dim' : mod(pcs[1] - pcs[0], 12) === 3 ? 'm' : '' }; };
// from chord to chord, by how many steps up: staying is a little dull, a fourth or fifth is strong
export const STRONG = [-0.8, 0.3, 0, 0.8, 0.8, 0, 0.3];
// slots: the pc that sounds in each 16th of the tune's loop (null = rest), starts: where a note begins. → a chord for every half bar until it all comes round
export function chordsFor(slots, starts, name) {
  const s = seven(name), n = slots.length, gcd = (a, b) => (b ? gcd(b, a % b) : a), many = Math.min(60, n / gcd(n, HALF));
  const triads = s.map((r, i) => [r, s[(i + 2) % 7], s[(i + 4) % 7]]), dim = triads.map(([r, , f]) => mod(f - r, 12) === 6);
  const fits = Array.from({ length: many }, (_, q) => triads.map((c, i) => {
    let sum = (dim[i] ? -2.5 : 0) + (q === 0 && i === 0 ? 1.5 : 0);
    for (let k = 0; k < HALF; k++) {
      const at = (q * HALF + k) % n, pc = slots[at]; if (pc == null) continue;
      const heavy = 1 + (starts[at] && k % 4 === 0 ? 1 : 0), where = c.indexOf(pc);
      sum += heavy * (where === 0 ? 1 : where === 1 ? 0.9 : where === 2 ? 0.8 : -0.5);
    }
    return sum;
  }));
  const go = (a, b) => STRONG[mod(b - a, 7)];
  let best = null;
  for (let first = 0; first < 7; first++) {
    let row = triads.map((_, i) => (i === first ? { sum: fits[0][i], path: [i] } : null));
    for (let q = 1; q < many; q++) row = triads.map((_, i) => row.reduce((top, r, j) => { const sum = r && r.sum + go(j, i) + fits[q][i]; return r && (!top || sum > top.sum) ? { sum, path: [...r.path, i] } : top; }, null));
    for (const r of row) if (r) { const sum = r.sum + (many > 1 ? go(r.path.at(-1), first) : 0); if (!best || sum > best.sum) best = { sum, path: r.path }; }
  }
  return best.path.map(i => chordOf(name, i));
}

const near = (want, cost) => { let out = null, low = Infinity; const at = Math.round(want); for (let c = at - 7; c <= at + 7; c++) { const x = cost(c, mod(c, 12)); if (x < low - 1e-9) { low = x; out = c; } } return out; };
const rub = (a, b) => { const d = mod(a - b, 12); return d === 1 || d === 11; };
// the note nearest to `want` that fits. strong: on a beat, or long: then it's a note of the chord. hook: the pc of the first tune right now: rather not the same.
// last: { want, out } of the note before: a tune that moves keeps moving
export function bend(want, { chord, name, strong, hook, last }) {
  const scale = seven(name);
  return near(want, (c, pc) => {
    const inside = chord.pcs.includes(pc);
    if (!inside && (strong || !scale.includes(pc) || chord.pcs.some(x => rub(x, pc)) || (hook != null && rub(hook, pc)))) return Infinity;
    // the hook's own note can lie outside the chord: keep away from that too
    const clash = hook == null ? 0 : rub(hook, pc) ? 6 : mod(hook - pc, 12) === 6 ? 1.5 : pc === hook ? 1.1 : 0;
    return Math.abs(c - want) + clash + (last && last.out === c && Math.abs(last.want - want) > 0.5 ? 1.5 : 0);
  }) ?? Math.round(want);
}
// a bass: the root of the chord, between beats also its fifth
export const bass = (want, { chord, first }) => near(want, (c, pc) => (pc === chord.root ? 0 : !first && pc === chord.pcs[2] ? 1.5 : Infinity) + Math.abs(c - want) * 0.5);
// a second voice to a note of the first tune: a third or sixth above it, moved by octaves to around `middle`
export function beside(note, middle, { chord, name, strong }) {
  const scale = seven(name); let out = note, low = Infinity;
  for (let i = 3; i <= 9; i++) {
    const pc = mod(note + i, 12); if (!scale.includes(pc)) continue;
    const x = { 3: 0, 4: 0, 5: 1.5, 6: 3, 7: 1, 8: 0.5, 9: 0.5 }[i] + (chord.pcs.includes(pc) ? 0 : strong ? 4 : 1);
    if (x < low) { low = x; out = note + i; }
  }
  return out + 12 * Math.round((middle - out) / 12);
}
