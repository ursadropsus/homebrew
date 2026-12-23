// COMBINER: four sounds in, one out, and nothing done to them but a level each. For whatever takes only one cable.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

export const INS = ['a', 'b', 'c', 'd'];      // the first one's socket is called `in`, as on every effect
export class Combiner extends Device {
  static type = 'combine';
  static family = 'effect';
  static params() {
    return [...INS.map(k => ({ id: k, label: 'level ' + k, min: 0, max: 1.5, default: 1, fmt: fmt.pct })), ...INS.map(k => ({ id: k + 'On', label: 'sound ' + k, options: ['off', 'on'], default: 1 })), { id: 'level', label: 'all of it', min: 0, max: 1.5, default: 1, fmt: fmt.pct }];
  }
  constructor(host, p, opts) {
    super(host, p, opts); this.sum = this.gain(1); this.ways = INS.map((k, i) => { const g = this.gain(1), tap = this.ac.createAnalyser(); tap.fftSize = 512; g.connect(this.sum); g.connect(tap); this.ins[i ? k : 'in'] = { kind: 'audio', node: g }; return { k, g, tap }; });
    this.outs.out = { kind: 'audio', node: this.sum }; this.watch();
  }
  apply() { const { p } = this; for (const { k, g } of this.ways) this.to(g.gain, p[k + 'On'].value ? p[k].value : 0, 0.015); this.to(this.sum.gain, p.level.value, 0.015); }
}
