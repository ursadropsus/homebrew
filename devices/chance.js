// CHANCE: goes between a player and what it plays, and throws dice for every note: whether it comes at all, an octave up or down, a step aside, twice, softer, late.
// ROUND: dice that stay the same for a number of bars, so a lucky throw becomes a pattern (NEW DICE = another `seed`).
// It takes notes like an instrument (noteOn / noteOff) and hands them on like a player. host.behind(inst) = the instrument at the end of the cable.
import { keyOf } from './melody.js';
import { fmt } from '../kit/params.js';
import { Player } from './sequencer.js';

export const ROUNDS = { 'always new': 0, '1 bar': 16, '2 bars': 32, '4 bars': 64, '1 beat': 4, '2 beats': 8, '3 beats': 12 };      // in 16th notes; new ones at the END
const LATE = 0.06, mod = (a, n) => ((a % n) + n) % n;
// a throw between 0 and 1 that is always the same for the same numbers
export const throwOf = (...n) => { let h = 2166136261; for (const x of n) { h = Math.imul(h ^ (x + 1), 16777619); h ^= h >>> 13; } h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32; };

// how far the next note of the scale an instrument plays in is from this one (a factor)
export function neighbourOf(host, to, hz, way) {
  const K = keyOf(host.home(), host.tuning(to)); let best = 0, miss = Infinity;
  for (let d = -28; d < 42; d++) { const e = Math.abs(Math.log2(K.degreeHz(d) / hz)); if (e < miss) { miss = e; best = d; } }
  return K.degreeHz(best + way) / K.degreeHz(best);
}

export class Chance extends Player {
  static type = 'chance';
  static params() {
    return [
      { id: 'on', label: 'chance', options: ['off', 'on'], default: 1 },
      { id: 'odds', label: 'chance', min: 0, max: 1, default: 0.75, fmt: fmt.pct },
      { id: 'jump', label: 'octave', min: 0, max: 1, default: 0.1, fmt: fmt.pct },
      { id: 'aside', label: 'other note', min: 0, max: 1, default: 0, fmt: fmt.pct },
      { id: 'again', label: 'twice', min: 0, max: 1, default: 0.1, fmt: fmt.pct },
      { id: 'soft', label: 'softer', min: 0, max: 1, default: 0.3, fmt: fmt.pct },
      { id: 'late', label: 'late', min: 0, max: 1, default: 0, fmt: v => Math.round(v * LATE * 1000) + ' ms' },
      { id: 'round', label: 'round', options: Object.keys(ROUNDS), default: 0 },
      { id: 'seed', label: 'dice', min: 1, max: 9999, step: 1, mod: false, default: 1 },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.notes = new Map();        // id → { to: [devices], until, shift }
    this.held = [];
    this.thrown = null;            // the last throw, for the dice: { n, at, plays, a, b }
    this.throws = 0; this.casts = [];      // casts: throws still to be shown
    this.here = { s: null, n: 0 };
  }
  get many() { return !!this.host.behind(this.host.seqTarget(this.id))?.dev?.many; }
  // dice for a note at time t. dice(k) = the k-th die
  dice(t) {
    const long = ROUNDS[this.p.round.option];
    if (!long) return () => Math.random();
    const s = mod(Math.round(this.host.position(t)), long), h = this.here;
    if (h.s === s && t - h.t < 0.5) h.n++; else this.here = { s, n: 0 };
    this.here.t = t;
    const { n } = this.here, seed = this.p.seed.value;
    return k => throwOf(seed, s, n, k);
  }
  noteOn(id, hz, at = 0, loud) {
    if (!this.host.running || this.busy) return false;             // busy: plugged into itself somehow
    const { p, host } = this, first = host.seqTarget(this.id); let t = Math.max(at, this.ac.currentTime + 0.003), twice = 0, gap = 0, late = 0;
    if (!first) return false;
    if (p.on.value) {
      const die = this.dice(t), r = die(0), plays = r < p.odds.value;
      this.casts.push(this.thrown = { n: ++this.throws, at: t, plays, a: 1 + Math.floor((1 - r) * 5.999), b: 1 + Math.floor(die(8) * 5.999) }); if (this.casts.length > 64) this.casts.shift();
      if (!plays) { this.noteOff(id, t); return false; }
      if (die(1) < p.aside.value) hz *= neighbourOf(host, first, hz, die(2) < 0.5 ? -1 : 1);
      if (die(3) < p.jump.value) hz *= die(4) < 0.6 ? 2 : 0.5;
      if (p.soft.value > 0) loud = (loud ?? 1) * (1 - 0.8 * p.soft.value * die(5));
      late = p.late.value * LATE * die(6);
      if (die(7) < p.again.value) { twice = die(9) < 0.65 ? 1 : 2; gap = 15 / host.tempo.value / (twice + 1); }
      t += late;
    }
    this.busy = true;
    try {
      const list = this.everyone(hz), mine = `${this.id}/${id}`, note = { to: list.map(x => x.to), id: mine, late, until: t + twice * gap + 0.02 }, was = this.notes.get(id);
      const play = (at, l) => { for (const { to, hz } of list) { if (to.dev?.noteOn(mine, hz, at, l) !== false) host.sent?.(this.id, to.id, at, l); } };
      for (const to of was?.to ?? []) if (!note.to.includes(to)) to.dev?.noteOff(mine, t);
      this.notes.set(id, note);
      this.held = [...this.held.filter(h => h.id !== id), { id, hz }];
      play(t, loud);
      for (let i = 1; i <= twice; i++) this.later(t + i * gap, () => {
        const now = this.notes.get(id); if (now !== note && !(note.over && !now)) return;      // another note came, or it was all stopped
        play(t + i * gap, (loud ?? 1) * 0.75);
      });
    } finally { this.busy = false; }
    return true;
  }
  noteOff(id, at = 0) {
    this.held = this.held.filter(h => h.id !== id);
    const note = this.notes.get(id); if (!note || this.busy) return;
    this.notes.delete(id); note.over = true;
    const t = Math.max(at || this.ac.currentTime, this.ac.currentTime) + note.late, end = Math.max(t, note.until);
    const off = () => { if (this.notes.get(id)) return; for (const to of note.to) to.dev?.noteOff(note.id, end); };
    if (end - this.ac.currentTime > 0.05) this.later(end, off); else off();
  }
  leave(to) { for (const n of this.notes.values()) if (n.to.includes(to)) { to.dev?.noteOff(n.id); n.to = n.to.filter(x => x !== to); } }
  drop() { super.drop(); for (const n of this.notes?.values() ?? []) for (const to of n.to) to.dev?.noteOff(n.id); this.notes?.clear(); this.held = []; }
}
