// LOOM: weaves a pattern and plays it. Threads are notes, low ones on the left; every row of the cloth is a step. As on a real loom three short lists make the whole cloth:
// which group a thread belongs to (THREADS), which groups each of eight pedals lifts (the grid, p1..p8, a bit per group), and the order the pedals come in (PEDALS).
// ROWS plucks all threads that have just gone up, as a small chord; PATTERN follows the shapes with one melody, and the threads that come down give a lower second voice.
// It makes no sound of its own. No chance in it: the same settings weave the same cloth.
import { SCALES } from './melody.js';
import { seven } from './harmony.js';
import { Player } from './sequencer.js';
import { fmt } from '../kit/params.js';

// the lists below grow at the END (params store the index)
export const ORDERS = {
  'one by one': [0, 1, 2, 3, 4, 5, 6, 7], 'there and back': [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1], skipping: [0, 3, 6, 1, 4, 7, 2, 5], 'in pairs': [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7],
  herringbone: [0, 1, 2, 3, 7, 6, 5, 4], 'two on, one back': [0, 1, 2, 1, 2, 3, 2, 3, 4, 3, 4, 5, 4, 5, 6, 5, 6, 7, 6, 7, 0, 7, 0, 1],
};
export const RATES = { '1/16': 1, '1/8': 2, '1/4': 4, '1/2': 8, '1 bar': 16 };        // how long a row lasts, in 16th notes
export const TURNS = { never: 0, 'every bar': 1, '2 bars': 2, '4 bars': 4, '8 bars': 8 };
export const PLAYS = ['rows', 'pattern'], HOME_RATE = [1, 0];                          // the row length each way of playing sounds best at: 1/8, 1/16
export const GROUPS = 8, WIDEST = 20, KEPT = 48;
const mod = (a, n) => ((a % n) + n) % n, O = Object.keys(ORDERS), lifts = (groups, turn = 1) => Array.from({ length: 8 }, (_, p) => groups.reduce((bits, g) => bits | 1 << (p * turn + g) % 8, 0));
// weaves to start from: [threads, pedals, the grid]
export const WEAVES = {
  diagonal: [0, 0, lifts([0, 1, 4])], diamonds: [1, 1, lifts([0, 1, 4])], satin: [0, 0, lifts([0, 1, 2, 5], 3)], herringbone: [4, 0, lifts([0, 1, 3])],
  honeycomb: [1, 1, Array.from({ length: 8 }, (_, p) => { let bits = 0; for (let g = p; g >= 0; g -= 2) bits |= 1 << g; return bits; })],
  basket: [3, 3, lifts([0, 1, 4, 5])], waves: [0, 5, lifts([0, 1, 4])], stars: [1, 1, lifts([0, 3, 4])],
};
export const weaveOf = p => Object.entries(WEAVES).find(([, [t, d, grid]]) => p.threads.base === t && p.pedals.base === d && grid.every((v, i) => p[`p${i + 1}`].base === v))?.[0] ?? null;
// a cloth nobody has seen yet: every pedal lifts the same groups, moved along, so it always hangs together
export function newWeave() {
  const pick = n => Math.floor(Math.random() * n), groups = new Set([0]), many = 2 + pick(3); while (groups.size < many) groups.add(1 + pick(6));
  return [pick(O.length), pick(O.length), lifts([...groups], [1, 1, 3, 5, 7][pick(5)])];
}
// what the threads are tuned to: the chord, and up to five notes with those of the scale that don't rub against it. chord: half-tones above the key, or null
export function tuned(name, chord, many) {
  const own = SCALES[name] ?? SCALES['minor pent'], all = seven(name); let set;
  if (!chord && own.length <= 5) set = own; else { const c = [...new Set((chord ?? [0, all[2], all[4]]).map(x => mod(x, 12)))], free = x => !c.includes(x) && !c.some(y => [1, 11].includes(mod(x - y, 12))); set = [...c, ...[...new Set([...own, ...all])].filter(free)].slice(0, 5); }
  const out = []; for (let x = -3; out.length < many; x++) if (set.includes(mod(x, 12))) out.push(x); return out;
}

export class Loom extends Player {
  static type = 'loom';
  static params() {
    const [t, d, grid] = WEAVES.diamonds;
    return [
      { id: 'on', label: 'loom', options: ['off', 'on'], default: 1 },
      { id: 'mode', label: 'plays', options: PLAYS, mod: true, default: 1 },
      { id: 'threads', label: 'threads', options: O, mod: true, default: t },
      { id: 'pedals', label: 'pedals', options: O, mod: true, default: d },
      { id: 'rate', label: 'a row lasts', options: Object.keys(RATES), mod: true, default: 0 },
      { id: 'turns', label: 'changes', options: Object.keys(TURNS), default: 3 },
      { id: 'width', label: 'width', min: 8, max: WIDEST, step: 4, mod: true, default: 16, fmt: v => v + ' threads' },
      { id: 'length', label: 'note length', min: 0.2, max: 8, default: 2, curve: 'log', fmt: v => (v < 1 ? v.toFixed(1) : Math.round(v * 2) / 2) + (v > 0.95 && v < 1.25 ? ' row' : ' rows') },
      { id: 'strum', label: 'strum', min: 0, max: 1, default: 0.14, fmt: fmt.pct },
      { id: 'under', label: 'second voice', min: 0, max: 1, default: 0.6, fmt: v => (v < 0.02 ? 'none' : fmt.pct(v)) },
      { id: 'touch', label: 'touch', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'oct', label: 'octave', min: -2, max: 2, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'follow', label: 'follow chords', options: ['off', 'on'], default: 1 },
      { id: 'pulled', label: 'pulled threads', min: 0, max: 2 ** WIDEST - 1, step: 1, mod: false, default: 0 },      // a bit per thread that is taken out
      ...grid.map((v, i) => ({ id: `p${i + 1}`, label: `pedal ${i + 1}`, min: 0, max: 255, step: 1, mod: false, default: v })),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.hand = null;              // the pedal under a foot
    this.log = [];                 // the cloth, newest row last: { n, up, turn, pulled, pedal, t, hit: [threads] }
    this.made = 0;
    this.last = 6;
  }
  // ---------- the cloth ----------
  pedalAt(r) { const { p } = this, list = ORDERS[p.pedals.option], div = RATES[p.rate.option], turn = this.turnAt(r * div); return list[mod(turn & 1 ? -1 - r : r, list.length)]; }
  turnAt(s) { const n = TURNS[this.p.turns.option]; return n ? mod(Math.floor(s / 16 / n), 4) : 0; }      // 1 = the pedals backwards, 2 = the threads the other way round, 3 = both
  // which threads row r lifts, a bit each
  row(r, pedal = this.pedalAt(r)) {
    const { p } = this, list = ORDERS[p.threads.option], n = p.width.value, bits = p[`p${pedal + 1}`].value, over = this.turnAt(r * RATES[p.rate.option]) & 2; let up = 0;
    for (let i = 0; i < n; i++) { const g = list[i % list.length]; if (bits >> (over ? 7 - g : g) & 1) up |= 1 << i; } return up & ~p.pulled.value;
  }
  // how many rows from r on a thread stays up, eight at most
  float(r, i) { let n = 1; while (n < 8 && this.row(r + n) >> i & 1) n++; return n; }
  // ---------- playing ----------
  notes(s) { const { host, p } = this, to = host.seqTarget(this.id); return tuned(to ? host.tuning(to).scale.option : 'minor pent', p.follow.value ? host.chordFor?.(this.id, s)?.chord ?? null : null, p.width.value); }
  hz(x) { const { host, p } = this, to = host.seqTarget(this.id); return host.home() * 2 ** ((to ? host.tuning(to).oct.value : 0) + p.oct.value + x / 12); }
  loud(way) { return 0.72 + this.p.touch.value * (way > 0 ? 0.28 : -0.34); }
  step(s, t, dur) {
    const div = RATES[this.p.rate.option]; if (this.p.on.value && s % div === 0) this.later(t, () => this.weave(s, s / div, t, dur * div));      // at the last moment: a pedal pressed just before still counts
  }
  weave(s, r, t, long) {
    const { host, p } = this, n = p.width.value, pedal = this.hand ?? this.pedalAt(r), up = this.row(r, pedal), was = this.log.at(-1)?.up ?? 0, fresh = up & ~was, down = was & ~up & ~p.pulled.value, list = bits => Array.from({ length: n }, (_, i) => i).filter(i => bits >> i & 1);
    const all = host.seqTargets(this.id).filter(to => to.dev), many = all.some(to => host.behind(to)?.dev?.many), semis = this.notes(s), end = t + long * p.length.value, hit = [], bowed = all.some(to => host.behind(to)?.dev?.bowed), pluck = (i, at, loud) => { this.ring(this.hz(semis[i]), at, Math.max(at + 0.04, bowed ? t + long * this.float(r, i) * p.length.value / 2 * 0.97 : end), loud); hit.push(i); };      // something bowed: a note lasts while its thread is up
    const way = Math.floor(r / 16) % 2 ? -1 : 1, near = i => Math.abs(i - this.last - way);      // the melody would rather go on: up for sixteen rows, then down
    if (p.mode.value === 0) {
      let on = list(fresh); if (on.length > 4) on = [0, 1, 2, 3].map(k => on[Math.round(k * (on.length - 1) / 3)]);
      if (!many && on.length) on = [(this.last = on.reduce((a, b) => (near(b) < near(a) ? b : a)))];      // one voice: the note nearest to the last one
      on.forEach((i, k) => pluck(i, t + k / 4 * p.strum.value * long, this.loud(r % 4 ? -1 : 1)));
      if (many && r % 8 === 0 && on.length && p.under.value > 0.02) this.ring(this.hz(semis[on[0] % 5] - 12), t, end, p.under.value * 0.8);
    } else {
      const on = list(fresh); if (on.length && r % 8 !== 7) { this.last = on.reduce((a, b) => (near(b) < near(a) ? b : a)); pluck(this.last, t, this.loud([0, 3, 6].includes(r % 8) ? 1 : -1)); }
      const off = list(down); if (many && off.length && (r % 8 === 0 || r % 8 === 5) && p.under.value > 0.02) { this.ring(this.hz(semis[off[0] % 5]), t, end, p.under.value * 0.8); hit.push(off[0]); }
    }
    this.log.push({ n, up, turn: this.turnAt(s), pulled: p.pulled.value, pedal, t, hit, no: this.made++ }); if (this.log.length > KEPT) this.log.shift();
  }
  // a thread plucked by hand
  pluck(i, wait = 0) {
    if (!this.host.running || i >= this.p.width.value || this.p.pulled.value >> i & 1) return false;
    const t = this.ac.currentTime + 0.005 + wait; this.ring(this.hz(this.notes(Math.max(0, Math.floor(this.host.position(t))))[i]), t, t + 0.6, 0.75); return true;
  }
  silence() { super.silence(); this.hand = null; this.last = 6; }
}
