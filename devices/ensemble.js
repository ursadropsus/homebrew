// CHORUS (type 'ensemble'): string-machine chorus: three short delays swept by slow + fast LFOs, 120° apart.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

// sine LFO with a phase offset (native oscillators all start at phase 0)
export function phasedSine(ac, hz, phase) {
  const o = ac.createOscillator();
  o.setPeriodicWave(ac.createPeriodicWave(new Float32Array([0, Math.sin(phase)]), new Float32Array([0, Math.cos(phase)]), { disableNormalization: true }));
  o.frequency.value = hz;
  o.start();
  return o;
}

export class Ensemble extends Device {
  static type = 'ensemble';
  static family = 'effect';
  static params() {
    return [{ id: 'ensemble', label: 'chorus', min: 0, max: 1, default: 0.35, fmt: fmt.pct }];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    const ac = this.ac;
    this.post = this.gain(1);
    const out = this.gain(1);
    this.ensDry = this.gain(1);
    this.ensWet = this.gain(0);
    this.post.connect(this.ensDry).connect(out);
    [-0.75, 0, 0.75].forEach((panPos, k) => {
      const d = ac.createDelay(0.05);
      d.delayTime.value = 0.011;
      const pan = ac.createStereoPanner();
      pan.pan.value = panPos;
      const ph = (k * 2 * Math.PI) / 3;
      this.track(phasedSine(ac, 0.55, ph)).connect(this.gain(0.0035)).connect(d.delayTime);
      this.track(phasedSine(ac, 6.3, ph)).connect(this.gain(0.00035)).connect(d.delayTime);
      this.post.connect(d).connect(pan).connect(this.ensWet);
    });
    this.ensWet.connect(out);
    this.ins.in = { kind: 'audio', node: this.post };
    this.outs.out = { kind: 'audio', node: out };
    this.watch();
  }
  apply() {
    const e = this.p.ensemble.value;
    this.to(this.ensWet.gain, e * 0.75, 0.1);
    this.to(this.ensDry.gain, 1 - e * 0.4, 0.1);
  }
}
