// CROSSFADER: two sounds in, one out. The fader goes from A to B.
//   blend  smooth: one fades into the other · cut: both are full in the middle, like on a DJ mixer ·
//          sweep: B comes in from the top of the sound and works its way down, A leaves the same way
//   swap   jumps to the other side of the middle and back, in time with the beat
// Plugging one sound into A, and the same sound through an effect into B, fades the effect in.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

// in 16th notes; new ones go at the END
export const SWAPS = { off: 0, 'every 1/16': 1, 'every 1/8': 2, 'every beat': 4, 'every 2 beats': 8, 'every bar': 16 };
export const BLENDS = ['smooth', 'cut', 'sweep'];
const EDGE = 0.08;                                // the last bit of the way, where the other side is really gone
const ramp = x => Math.min(1, Math.max(0, x / EDGE));
// how much of A and B is heard at x (0 = A, 1 = B); for a sweep: how much of each side of its crossing point
export const shares = (blend, x) => (blend === 'smooth' ? [Math.cos(x * Math.PI / 2), Math.sin(x * Math.PI / 2)] : [ramp(1 - x), ramp(x)]);

export class Crossfader extends Device {
  static type = 'cross';
  static family = 'effect';
  static params() {
    return [
      { id: 'fade', label: 'a / b', min: -1, max: 1, bipolar: true, default: 0, fmt: v => (Math.abs(v) < 0.01 ? 'middle' : Math.round(Math.abs(v) * 100) + (v < 0 ? '% A' : '% B')) },
      { id: 'a', label: 'level a', min: 0, max: 1.5, default: 1, fmt: fmt.pct },
      { id: 'b', label: 'level b', min: 0, max: 1.5, default: 1, fmt: fmt.pct },
      { id: 'blend', label: 'blend', options: BLENDS, default: 0 },
      { id: 'swap', label: 'swap', options: Object.keys(SWAPS), default: 0 },
      { id: 'glide', label: 'glide', min: 0.01, max: 12, curve: 'log', default: 0.25, fmt: fmt.sec },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.a = this.gain(1); this.b = this.gain(1);
    this.taps = [this.a, this.b].map(n => { const an = this.ac.createAnalyser(); an.fftSize = 512; n.connect(an); return an; });
    const out = this.gain(1);
    // the fader where it is, and its mirror image for SWAP. Each has its own gate, so a swap lands exactly on the beat
    this.sides = [1, -1].map((way, i) => {
      const gate = this.gain(i ? 0 : 1), va = this.gain(0), vb = this.gain(0), sa = this.gain(0), sb = this.gain(0);
      const lp = [1, 2].map(() => this.biquad('lowpass', 20000, -3.01)), hp = [1, 2].map(() => this.biquad('highpass', 20, -3.01));
      this.a.connect(va).connect(gate); this.b.connect(vb).connect(gate);
      this.a.connect(lp[0]).connect(lp[1]).connect(sa).connect(gate);
      this.b.connect(hp[0]).connect(hp[1]).connect(sb).connect(gate);
      gate.connect(out);
      return { way, gate, va, vb, sa, sb, lp, hp };
    });
    this.ins.in = { kind: 'audio', node: this.a };
    this.ins.b = { kind: 'audio', node: this.b };
    this.outs.out = { kind: 'audio', node: out };
    this.unsubs.push(p.swap.on(v => { if (!v) this.turn(0, this.ac.currentTime, true); }));
    this.watch();
  }
  // which side is heard from time t on
  turn(mirrored, t, now = false) {
    this.sides.forEach(({ gate }, i) => { if (now) gate.gain.cancelScheduledValues(t); gate.gain.setTargetAtTime(i === mirrored ? 1 : 0, t, 0.002); });
    this.side = mirrored;
  }
  step(s, t) {
    const n = SWAPS[this.p.swap.option];
    if (n && s % n === 0) this.turn(Math.floor(s / n) % 2, t);
  }
  apply() {
    const { p } = this, blend = p.blend.option, sweep = blend === 'sweep', T = 0.008;
    this.to(this.a.gain, p.a.value, 0.02); this.to(this.b.gain, p.b.value, 0.02);
    for (const { way, va, vb, sa, sb, lp, hp } of this.sides) {
      const x = (p.fade.value * way + 1) / 2, [ga, gb] = shares(blend, x), hz = 20000 * 0.001 ** x;
      this.to(va.gain, sweep ? 0 : ga, T); this.to(vb.gain, sweep ? 0 : gb, T);
      this.to(sa.gain, sweep ? ga : 0, T); this.to(sb.gain, sweep ? gb : 0, T);
      for (const f of [...lp, ...hp]) this.to(f.frequency, hz, 0.015);
    }
  }
}
