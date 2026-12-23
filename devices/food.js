// FOOD: for testing. A soft patter of noise that every creature loves out of all proportion: while it is in what a creature hears,
// that creature makes AMOUNT points a second on top, and never gets full. The rule is in the till (instruments/studio/till.js, `treat`);
// this is only the sound: a thud, a tick and a breath, so each of them really tastes something it likes.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { noiseBuffer } from './air.js';

export class Food extends Device {
  static type = 'food';
  static family = 'instrument';
  static params() {
    return [
      { id: 'on', label: 'on', options: ['off', 'on'], default: 1 },
      { id: 'amount', label: 'amount', min: 1, max: 100, curve: 'log', default: 20, mod: false, fmt: v => `${Math.round(v)} a second` },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    const n = this.ac.createBufferSource(); n.buffer = noiseBuffer(this.ac, 4); n.loop = true; n.start(); this.track(n);
    this.out = this.gain(0); this.outs.out = { kind: 'audio', node: this.out };
    const way = (type, f, q) => { const g = this.gain(0); n.connect(this.biquad(type, f, q)).connect(g).connect(this.out); return g; };
    this.thud = way('lowpass', 130, 2); this.spark = way('highpass', 6500); this.breath = way('bandpass', 600, 1.2);
    this.watch();
  }
  apply() { const on = this.p.on.value ? 1 : 0; this.to(this.out.gain, on * this.p.level.value ** 2 * 4, 0.03); this.to(this.breath.gain, on * 0.1, 0.3); }
  // an eighth each: thud, tick, tick, tick
  step(s, t) {
    if (s % 2 || !this.p.on.value) return;
    const pat = (g, v, tc) => { g.gain.setTargetAtTime(v, t, 0.002); g.gain.setTargetAtTime(0, t + 0.012, tc); };
    if (s % 8 === 0) pat(this.thud, 1.1, 0.05); else pat(this.spark, 0.16, 0.018);
  }
}
