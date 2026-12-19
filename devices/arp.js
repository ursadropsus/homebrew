// ARPEGGIATOR: plays the keys you hold one after another, in time, on a LEAD or SAMPLER.
// The host sends the player's keys here (press/lift) instead of to the target while this is on.
// With a chord chosen, one key is enough: it plays the notes of that chord.
import { fmt } from '../kit/params.js';
import { Player } from './sequencer.js';
import { CHORDS, chordHz } from './chords.js';

// [span in 16th notes, notes in that span]; new ones at the END
export const ARP_RATES = { '1/4': [4, 1], '1/8': [2, 1], '1/16': [1, 1], '1/32': [1, 2], '1/8 triplet': [4, 3], '1/16 triplet': [2, 3] };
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
    this.keys = new Map();         // id → { hz, down }: what it plays from (with hold: also lifted keys)
    this.k = 0;                    // notes played since the first key went down
    this.unsubs.push(p.hold.on(v => { if (!v) this.dropLifted(); }));
  }
  press(id, hz) {
    const fresh = ![...this.keys.values()].some(x => x.down);
    if (fresh) {
      this.keys.clear();           // a new chord replaces a held one
      this.k = 0;
      // if nothing else follows the beat, the beat starts with this key: no waiting for the next step
      if (this.p.on.value && this.host.downbeat()) this.drop();
    }
    this.keys.set(id, { hz, down: true });
  }
  lift(id) {
    const x = this.keys.get(id);
    if (!x) return;
    x.down = false;
    if (!this.p.hold.value) this.keys.delete(id);
  }
  dropLifted() { for (const [id, x] of this.keys) if (!x.down) this.keys.delete(id); }

  // every note it cycles through, in playing order
  notes() {
    const target = this.host.seqTarget(this.id);
    if (!target) return [];
    const base = [...this.keys.values()].flatMap(x => chordHz(this.p.chord.option, x.hz, this.host.home(), this.host.tuning(target)));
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
    for (let i = 0; i < n; i++) { const at = t + i * gap; this.later(at, () => this.p.rate.value === speed && this.next(at, gap)); }
  }
  // choose the note at the last moment, so keys pressed just before the beat still count
  next(t, gap) {
    const list = this.p.on.value ? this.notes() : [];
    if (!list.length) { this.at = -1; return; }
    const i = this.pick(list.length);
    if (Math.random() > this.p.chance.value) return;
    this.at = i;
    this.play(list[i], t, t + gap * this.p.gate.value);
  }
  silence() { super.silence(); this.keys.clear(); this.at = -1; }
}
