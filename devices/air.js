// AIR: filtered noise that swells slowly, like wind in an antenna.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

export function noiseBuffer(ac, sec, ch = 2) {
  const b = ac.createBuffer(ch, (ac.sampleRate * sec) | 0, ac.sampleRate);
  for (let c = 0; c < ch; c++) { const x = b.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
  return b;
}

export class Air extends Device {
  static type = 'air';
  static family = 'instrument';
  static params() {
    return [{ id: 'air', label: 'noise', min: 0, max: 1, default: 0, fmt: fmt.pct }];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    const ac = this.ac, noise = ac.createBufferSource();
    noise.buffer = noiseBuffer(ac, 8);
    noise.loop = true;
    noise.start();
    this.track(noise);
    const swell = this.gain(0.65), swellLfo = ac.createOscillator(), swellD = this.gain(0.35);
    swellLfo.frequency.value = 0.09;
    swellLfo.connect(swellD).connect(swell.gain);
    swellLfo.start();
    this.track(swellLfo);
    this.airG = this.gain(0);
    noise.connect(this.biquad('highpass', 3200)).connect(this.biquad('lowpass', 11000)).connect(swell).connect(this.airG);
    this.outs.out = { kind: 'audio', node: this.airG };
    this.watch();
  }
  apply() { this.to(this.airG.gain, this.p.air.value ** 2 * 0.09, 0.15); }
}
