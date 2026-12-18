// LFO: slow automatic movement for other devices' knobs. Four outputs, each with its own
// amount; opts.links[slot] holds the id of the param its cable is plugged into (or null).
// It makes no sound. The host calls advance() and adds value × amount to the linked params.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

export const SLOTS = 4;
const TAU = Math.PI * 2;
const noise = (i, seed) => { let h = Math.imul(i + 1, 374761393) ^ Math.imul(seed + 7, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return (((h ^ (h >>> 16)) >>> 0) / 4294967295) * 2 - 1; };
// shape(phase 0..1, cycle number, seed) → −1..1. New shapes go at the END (the param stores the index)
export const SHAPES = {
  sine: x => Math.sin(x * TAU),
  triangle: x => 1 - 4 * Math.abs(((x + 0.25) % 1) - 0.5),
  'ramp up': x => x * 2 - 1,
  'ramp down': x => 1 - x * 2,
  square: x => (x < 0.5 ? 1 : -1),
  'random steps': (x, n, s) => noise(n, s),
  'random drift': (x, n, s) => { const a = noise(n, s), b = noise(n + 1, s); return a + (b - a) * (x * x * (3 - 2 * x)); },
};
// cycle lengths in 16th notes; new ones at the END
export const CYCLES = { '4 bars': 64, '2 bars': 32, '1 bar': 16, '1/2': 8, '1/4': 4, '1/8': 2, '8 bars': 128 };

// anything with cables to knobs: four outputs with an amount each, and a value the host adds on
export class Mover extends Device {
  static family = 'mover';
  static amounts() {
    return Array.from({ length: SLOTS }, (_, i) => ({ id: `amt${i + 1}`, label: `amount ${i + 1}`, min: -1, max: 1, bipolar: true, default: 0.5, fmt: v => (v > 0 ? '+' : '') + fmt.pct(v) }));
  }
  value = 0;
  // how far a slot moves its knob (share of the knob's travel): squared, for finer small amounts
  depth(slot) { const a = this.p[`amt${slot + 1}`].value; return a * Math.abs(a); }
  // the furthest that goes [down, up]
  reach(d) { return [Math.abs(d), Math.abs(d)]; }
}

export class Lfo extends Mover {
  static type = 'lfo';
  static params() {
    return [
      { id: 'on', label: 'lfo', options: ['off', 'on'], default: 1 },
      { id: 'shape', label: 'shape', options: Object.keys(SHAPES), default: 0 },
      { id: 'rate', label: 'speed', min: 0.02, max: 8, curve: 'log', default: 0.15, fmt: v => (v < 1 ? (1 / v).toFixed(1) + ' s' : v.toFixed(1) + ' Hz') },
      { id: 'sync', label: 'follow tempo', options: ['off', 'on'], default: 0 },
      { id: 'cycle', label: 'cycle', options: Object.keys(CYCLES), default: 2 },
      ...this.amounts(),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.turns = 0;        // position in cycles
    this.last = null;
  }
  // now: audio time; pos: 16th notes since the start
  advance(now, pos) {
    const { p } = this;
    if (p.sync.value) this.turns = pos / CYCLES[p.cycle.option];
    else this.turns += Math.min(0.25, now - (this.last ?? now)) * p.rate.value;
    this.last = now;
    const n = Math.floor(this.turns);
    this.value = SHAPES[p.shape.option](this.turns - n, n, this.opts.n ?? 1);
  }
}
