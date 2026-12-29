// SCALER: goes between a player and what it plays, and lets only the notes of one scale through. A SEQUENCER or the keyboard in front of it is told that scale (host.tuning),
// so its steps are steps of it; whatever else comes (MIDI keys, CHORDS, a PIANO ROLL) is moved to a note that belongs, or left out.
// It takes notes like an instrument (noteOn / noteOff) and hands them on like a player, as CHANCE does. SCALE on `free`, or switched off: every note goes through as it comes.
import { SCALES } from './melody.js';
import { Player } from './sequencer.js';

export const WAYS = ['nearest', 'up', 'down', 'leave out'];      // what happens to a note that isn't in the scale; new ones at the END
// what each one is like, for somebody who has never heard of it
export const LIKE = {
  'free': 'every note, nothing is changed', 'minor pent': 'five notes, never wrong', 'major pent': 'five notes, open and friendly', 'dorian': 'minor, but hopeful', 'minor': 'sad and serious (Aeolian)', 'major': 'bright, at home (Ionian)',
  'yaman': 'a raag for the evening', 'bhairav': 'a raag for the early morning', 'todi': 'a raag, dark and tense', 'kafi': 'a raag, light and tender', 'bhupali': 'a raag of five notes, calm', 'malkauns': 'a raag of five notes, deep night',
  'phrygian': 'dark, leans on the note right above the key', 'ritual': 'six notes, bare and old', 'mixolydian': 'major with a rough edge: folk and rock', 'hidjaz': 'dark, with one wide step',
  'lydian': 'major, but floating', 'locrian': 'never comes to rest', 'blues': 'minor pent and the blue note',
};
const mod = (a, n) => ((a % n) + n) % n, DEGREE = [0, 1, 1, 2, 2, 3, 3.5, 4, 5, 5, 6, 6];      // which step of a scale a half-tone usually is: a third stays a third when major turns into minor
// semi: half-tones above the key. → the one that is played, or null. Whatever it was out of tune, it stays
export function snap(semi, scale, way = 'nearest') {
  if (!scale) return semi; const n = Math.round(semi), has = x => scale.includes(mod(x, 12)); if (has(n)) return semi; if (way === 'leave out') return null;
  const off = semi - n; let up = 1, down = 1; while (!has(n + up)) up++; while (!has(n - down)) down++;
  if (way === 'up') return n + up + off; if (way === 'down') return n - down + off;
  const far = x => { const d = Math.abs(DEGREE[mod(x, 12)] - DEGREE[mod(n, 12)]); return Math.min(d, 7 - d); };
  return (up < down || (up === down && far(n + up) < far(n - down)) ? n + up : n - down) + off;
}

export class Scaler extends Player {
  static type = 'scaler';
  static params() {
    return [
      { id: 'on', label: 'scaler', options: ['off', 'on'], default: 1 },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: Object.keys(SCALES).indexOf('blues'), detail() { return `${this.option} · ${LIKE[this.option] ?? ''}`; } },
      { id: 'way', label: 'other notes', options: WAYS, default: 0 },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.notes = new Map();        // id → { to: [devices], id, out, t }
    this.held = []; this.log = [];      // log: what came and what became of it, for the picture: { at, from, to }
  }
  get many() { return !!this.host.behind(this.host.seqTarget(this.id))?.dev?.many; }
  get scale() { return this.p.on.value ? SCALES[this.p.scale.option] : null; }
  semis(hz) { return 12 * Math.log2(hz / this.host.home()); }
  noteOn(id, hz, at = 0, loud) {
    if (!this.host.running || this.busy) return false;             // busy: plugged into itself somehow
    if (!this.host.seqTarget(this.id)) return false;
    const t = Math.max(at, this.ac.currentTime + 0.003), from = this.semis(hz), to = snap(from, this.scale, this.p.way.option);
    this.log.push({ at: t, from, to }); if (this.log.length > 64) this.log.shift();
    if (to == null) { this.noteOff(id, t); return false; }
    // two notes of a chord that end up on the same one are played once
    for (const [k, n] of this.notes) if (k !== id && n.to && Math.abs(n.out - to) < 0.01 && Math.abs(n.t - t) < 0.004) { this.noteOff(id, t); this.notes.set(id, {}); return true; }
    if (to !== from) hz = this.host.home() * 2 ** (to / 12);
    this.busy = true;
    try {
      const list = this.everyone(hz), mine = `${this.id}/${id}`, was = this.notes.get(id);
      for (const x of was?.to ?? []) if (!list.some(l => l.to === x)) x.dev?.noteOff(mine, t);
      this.notes.set(id, { to: list.map(x => x.to), id: mine, out: to, t });
      this.held = [...this.held.filter(h => h.id !== id), { id, hz }];
      for (const x of list) if (x.to.dev.noteOn(mine, x.hz, t, loud) !== false) this.host.sent?.(this.id, x.to.id, t, loud);
    } finally { this.busy = false; }
    return true;
  }
  noteOff(id, at = 0) {
    this.held = this.held.filter(h => h.id !== id);
    const note = this.notes.get(id); if (!note || this.busy) return;
    this.notes.delete(id); for (const to of note.to ?? []) to.dev?.noteOff(note.id, at);
  }
  // what comes next, for a PHRASING behind it: what the one in front of it says
  ahead(s) {
    const all = [...this.host.inst.values()].filter(i => i.dev instanceof Player && i.dev !== this && this.host.seqTargets(i.id).some(t => t.id === this.id)); if (all.length !== 1) return undefined;
    const v = all[0].dev.ahead?.(s); return v == null ? v : snap(v, this.scale, this.p.way.option);
  }
  leave(to) { for (const n of this.notes.values()) if (n.to?.includes(to)) { to.dev?.noteOff(n.id); n.to = n.to.filter(x => x !== to); } }
  drop() { super.drop(); for (const n of this.notes?.values() ?? []) for (const to of n.to ?? []) to.dev?.noteOff(n.id); this.notes?.clear(); this.held = []; }
}
