// PITCH SHIFTER: moves any sound up or down without changing its speed. Two shifted copies, pulled
// slightly apart left and right. Needs the 'hb-shifter' worklet loaded on the context.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

export class PitchShift extends Device {
  static type = 'pitch';
  static family = 'effect';
  static params() {
    return [
      { id: 'shift', label: 'semitones', min: -24, max: 24, step: 1, mod: true, bipolar: true, default: 7, fmt: v => (v > 0 ? '+' : '') + v + ' st' },
      { id: 'bend', label: 'bend', min: -1, max: 1, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v.toFixed(2) + ' st' },
      { id: 'spread', label: 'spread', min: 0, max: 1, default: 0.3, fmt: fmt.pct },
      { id: 'mix', label: 'mix', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    const inp = this.gain(1), out = this.gain(1);
    this.dry = this.gain(1);
    this.wet = this.gain(0);
    inp.connect(this.dry).connect(out);
    this.wet.connect(out);
    this.sides = [-1, 1].map(side => {
      const n = this.track(new AudioWorkletNode(this.ac, 'hb-shifter', { outputChannelCount: [2] })), pan = this.ac.createStereoPanner(), g = this.gain(Math.SQRT1_2);
      inp.connect(n).connect(pan).connect(g).connect(this.wet);
      return { n, pan, side };
    });
    this.ins.in = { kind: 'audio', node: inp };
    this.outs.out = { kind: 'audio', node: out };
    this.watch();
  }
  apply() {
    const { p } = this, m = p.mix.value * Math.PI / 2;
    for (const { n, pan, side } of this.sides) {
      const st = p.shift.value + p.bend.value + side * p.spread.value * 0.15;
      this.to(n.parameters.get('ratio'), 2 ** (st / 12), 0.03);
      this.to(pan.pan, side * p.spread.value, 0.05);
    }
    this.to(this.dry.gain, Math.cos(m), 0.05);
    this.to(this.wet.gain, Math.sin(m), 0.05);
  }
}
