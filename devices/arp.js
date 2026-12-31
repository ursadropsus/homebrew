// ARPEGGIATOR: plays the keys you hold one after another, in time, on a LEAD or SAMPLER.
// The host sends the player's keys here (press/lift) instead of to the target while this is on.
// With a chord chosen, one key is enough: it plays the notes of that chord.
// Other modules hold its keys too, by a cable into its NOTES (noteOn / noteOff, with exact times). Switched off, their notes go straight through.
import { fmt } from '../kit/params.js';
import { Player } from './sequencer.js';
import { CHORDS, chordHz } from './chords.js';

// [span in 16th notes, notes in that span]; new ones at the END
export const ARP_RATES = { '1/4': [4, 1], '1/8': [2, 1], '1/16': [1, 1], '1/32': [1, 2], '1/8 triplet': [4, 3], '1/16 triplet': [2, 3] };
const LAG = 0.003, SAME = 0.002;      // s. LAG: it chooses a moment after the others have handed over their notes for the same step (25 ms ahead)
const ORDERS = ['up', 'down', 'up + down', 'as played', 'random'];

export class Arpeggiator extends Player {
  static type = 'arp';
  static params() {
    return [
      { id: 'on', label: 'arpeggiator', options: ['off', 'on'], default: 1 },
      { id: 'rate', label: 'speed', options: Object.keys(ARP_RATES), mod: true, default: 1, detail() { return `${this.option} notes`; } },
      { id: 'order', label: 'order', options: ORDERS, mod: true, default: 0 },
      { id: 'chord', label: 'chord', options: Object.keys(CHORDS), mod: true, default: 3 },
      { id: 'octaves', label: 'octaves', min: 1, max: 4, step: 1, mod: true, default: 2, fmt: v => v + ' oct' },
      { id: 'gate', label: 'note length', min: 0.05, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'chance', label: 'chance', min: 0, max: 1, default: 1, fmt: fmt.pct },
      { id: 'hold', label: 'hold', options: ['off', 'on'], default: 0 },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.keys = new Map();         // id → { hz, down, from, till, gone }: what it plays from (with hold: also lifted keys). gone: a new chord has taken over
    this.k = 0;                    // notes played since the first key went down
    this.used = [];                // the keys the last note was chosen from
    this.straight = new Map();     // notes that go through while it is off: id → [{ to, id }]
    this.unsubs.push(p.on.on(v => { if (v) this.letThrough(); }), p.hold.on(v => { if (!v) this.dropLifted(); }));
  }
  get many() { return !!this.p.on.value || !!this.host.behind(this.host.seqTarget(this.id))?.dev?.many; }
  // a key pressed by hand
  press(id, hz) { this.begin(); this.key(id, hz, 0); }
  // if nothing else follows the beat, the beat starts with this key: no waiting for the next step
  begin() { if (this.p.on.value && !this.pressed(0) && this.host.downbeat()) this.drop(); }
  pressed(at) { return [...this.keys.values()].some(x => x.down || (!x.gone && x.till > at + SAME && at > 0)); }
  key(id, hz, at, loud) {
    if (!this.pressed(at)) {       // a new chord replaces a held one, from its own time on
      if (at) for (const x of this.keys.values()) { x.gone = true; x.till = Math.min(x.till, at); } else this.keys.clear();
    }
    if (at && this.keys.get(id)?.gone) this.keys.set(id + '·', this.keys.get(id));      // the same key again: the old one still counts until then
    this.keys.set(id, { hz, down: true, from: at, till: Infinity }); this.loud = loud;
  }
  // notes by cable
  noteOn(id, hz, at = 0, loud) {
    const { host } = this; if (!host.running || this.busy) return false;      // busy: plugged into itself somehow
    const t = Math.max(at, this.ac.currentTime);
    if (this.p.on.value) { this.key(id, hz, t, loud); return true; }
    this.busy = true;
    try {
      const mine = `${this.id}/${id}`, list = this.everyone(hz), was = this.straight.get(id) ?? [], now = [];
      for (const { to, hz } of list) { if (to.dev.noteOn(mine, hz, at, loud) === false) continue; host.sent?.(this.id, to.id, t, loud); now.push(to); }
      for (const to of was) if (!now.includes(to)) to.dev?.noteOff(mine, t);
      this.straight.set(id, now); return now.length > 0;
    } finally { this.busy = false; }
  }
  noteOff(id, at = 0) {
    const x = this.keys.get(id), to = this.straight.get(id);
    // `next` clears it away. Some start the new chord first and then let go of the old one: HOLD mustn't pile them up
    if (x) { x.down = false; x.till = Math.max(at, this.ac.currentTime); x.gone ||= [...this.keys.values()].some(y => y !== x && y.down && y.from >= x.till - SAME); }
    if (to && !this.busy) { this.straight.delete(id); for (const i of to) i.dev?.noteOff(`${this.id}/${id}`, at); }
  }
  letThrough() { for (const [id, list] of this.straight) for (const to of list) to.dev?.noteOff(`${this.id}/${id}`); this.straight.clear(); }
  leave(to) { super.leave(to); for (const [id, list] of this.straight) if (list.includes(to)) { to.dev?.noteOff(`${this.id}/${id}`); this.straight.set(id, list.filter(x => x !== to)); } }
  lift(id) {
    const x = this.keys.get(id);
    if (!x) return;
    x.down = false; x.till = 0;
    if (!this.p.hold.value) this.keys.delete(id);
  }
  dropLifted() { for (const [id, x] of this.keys) if (!x.down) this.keys.delete(id); }

  // the keys that count at time t
  held(t) { const hold = this.p.hold.value; return [...this.keys.values()].filter(x => x.from <= t + SAME && (x.down || (hold && !x.gone) || x.till > t + SAME)); }
  // every note it cycles through, in playing order
  notes(t = this.ac.currentTime + 0.03) {
    const target = this.host.seqTarget(this.id);
    if (!target) return [];
    const base = this.held(t).flatMap(x => chordHz(this.p.chord.option, x.hz, this.host.home(), this.host.tuning(target)));
    const same = (a, b) => Math.abs(Math.log2(a / b)) < 0.002, list = [];
    for (let o = 0; o < this.p.octaves.value; o++) for (const hz of base) if (!list.some(x => same(x, hz * 2 ** o))) list.push(hz * 2 ** o);
    return this.p.order.value === 3 ? list : list.sort((a, b) => a - b);
  }
  pick(n) {
    const k = this.k++;
    switch (this.p.order.value) {
      case 1: return n - 1 - (k % n);
      case 2: { const m = Math.max(1, 2 * n - 2), x = k % m; return x < n ? x : m - x; }
      case 4: return Math.floor(Math.random() * n);
      default: return k % n;
    }
  }
  step(s, t, dur) {
    if (!this.p.on.value) return;
    const [span, n] = ARP_RATES[this.p.rate.option], gap = span * dur / n;
    if (s % span) return;
    const speed = this.p.rate.value;       // notes lined up at the old speed are left out after a change
    for (let i = 0; i < n; i++) { const at = t + i * gap; this.later(at + LAG, () => this.p.rate.value === speed && this.next(at, gap)); }
  }
  // choose the note at the last moment, so keys pressed just before the beat still count
  next(t, gap) {
    const now = this.held(t); if (!now.some(x => this.used.includes(x))) this.k = 0;      // all of it new: the order begins anew
    this.used = now;
    for (const [id, x] of this.keys) if (!x.down && x.till <= t + SAME && (x.gone || !this.p.hold.value)) this.keys.delete(id);
    const list = this.p.on.value ? this.notes(t) : [];
    if (!list.length) { this.at = -1; return; }
    const i = this.pick(list.length);
    if (Math.random() > this.p.chance.value) return;
    this.at = i;
    this.play(list[i], t, t + gap * this.p.gate.value, this.loud);
  }
  silence() { super.silence(); this.keys?.clear(); this.straight && this.letThrough(); this.at = -1; }
}
