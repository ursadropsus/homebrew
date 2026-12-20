// SEQUENCER: plays a LEAD by itself: up to 16 steps, each a note of the lead's scale or a rest.
// It makes no sound of its own. The host's clock calls step(); host.seqTarget(id) names the lead.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { keyOf } from './melody.js';

export const SEQ_STEPS = 16, SEQ_ROWS = 10, REST = -1;
const RATES = { '1/4': 4, '1/8': 2, '1/16': 1, '1/2': 8 };     // in 16th notes; new ones at the END
const ORDERS = ['forward', 'backward', 'back + forth', 'random'];
const TUNE = [0, -1, 2, -1, 4, -1, 3, -1, 5, -1, 4, 2, -1, 1, -1, -1];

// a random tune: mostly small steps up and down the scale, some rests
export function randomTune(length = SEQ_STEPS) {
  let d = Math.floor(Math.random() * 4);
  return Array.from({ length: SEQ_STEPS }, (_, i) => {
    if (i >= length || (i && Math.random() < 0.38)) return REST;
    const v = d;
    d += [-2, -1, -1, 1, 1, 2, 3][Math.floor(Math.random() * 7)];
    if (d < 0 || d >= SEQ_ROWS) d = Math.floor(Math.random() * 5) + 2;
    return v;
  });
}

// a device that plays another one (host.seqTarget(id)): exact notes, just-in-time timers
export class Player extends Device {
  static family = 'player';
  constructor(host, p, opts) {
    super(host, p, opts);
    this.timers = new Set();
    this.count = 0;                // numbers the notes
    this.unsubs.push(p.on.on(v => { if (!v) this.silence(); }));
  }
  // run just before audio time t; the note itself is scheduled exactly at t
  later(t, fn) {
    const id = setTimeout(() => { this.timers.delete(id); fn(); }, Math.max(0, (t - this.ac.currentTime) * 1000 - 25));
    this.timers.add(id);
  }
  // call just before t. end: when to let go, unless a newer note has taken over (null = tied). loud: 0..1, left out = as ever
  play(hz, t, end, loud) {
    const target = this.host.seqTarget(this.id), note = ++this.count;
    if (!target?.dev) return;
    if (this.playing && this.playing !== target) this.playing.dev?.noteOff(this.id);
    this.playing = target;
    target.dev.noteOn(this.id, hz, t, loud);
    if (end != null) this.later(end, () => { if (this.count === note) target.dev?.noteOff(this.id, end); });
  }
  // let go of the current note and forget the ones lined up
  drop() {
    this.timers.forEach(clearTimeout);
    this.timers.clear();
    this.playing?.dev?.noteOff(this.id);
    this.playing = null;
  }
  silence() { this.drop(); }
  allNotesOff() { this.silence(); }
  dispose() { this.silence(); super.dispose(); }
}

export class Sequencer extends Player {
  static type = 'seq';
  static params() {
    return [
      { id: 'on', label: 'sequencer', options: ['off', 'on'], default: 1 },
      { id: 'rate', label: 'step size', options: Object.keys(RATES), mod: true, default: 1, detail() { return `${this.option} notes`; } },
      { id: 'length', label: 'steps', min: 2, max: SEQ_STEPS, step: 1, mod: true, default: SEQ_STEPS, fmt: v => v + ' steps' },
      { id: 'gate', label: 'note length', min: 0.05, max: 1, default: 0.6, fmt: v => (v > 0.98 ? 'tied' : fmt.pct(v)) },
      { id: 'order', label: 'order', options: ORDERS, mod: true, default: 0 },
      { id: 'chance', label: 'chance', min: 0, max: 1, default: 1, fmt: fmt.pct },
      ...TUNE.map((d, i) => ({ id: `s${i + 1}`, label: `step ${i + 1}`, min: REST, max: SEQ_ROWS - 1, step: 1, default: d, fmt: v => (v < 0 ? 'rest' : `note ${v + 1}`) })),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.now = -1;                 // step being heard (for the panel)
  }
  position(k, n) {                 // k: how many steps have passed since the start
    switch (this.p.order.value) {
      case 1: return n - 1 - (k % n);
      case 2: { const m = Math.max(1, 2 * n - 2), x = k % m; return x < n ? x : m - x; }
      case 3: return Math.floor(Math.random() * n);
      default: return k % n;
    }
  }
  step(s, t, dur) {
    const { p } = this, div = RATES[p.rate.option];
    if (!p.on.value || s % div) return;
    const i = this.position(s / div, p.length.value), d = p[`s${i + 1}`].value;
    this.later(t, () => { this.now = i; });
    const target = this.host.seqTarget(this.id);
    if (d < 0 || !target?.dev || Math.random() > p.chance.value) { this.later(t, () => target?.dev?.noteOff(this.id, t)); return; }
    const end = p.gate.value > 0.98 ? null : t + dur * div * p.gate.value, hz = keyOf(this.host.home(), this.host.tuning(target)).degreeHz(d);
    this.later(t, () => { if (p.on.value) this.play(hz, t, end); });
  }
  silence() { super.silence(); this.now = -1; }
}
