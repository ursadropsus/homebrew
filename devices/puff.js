// FILTER (type 'puff'): the drone's filter, breathing: a slow LFO sweeps the cutoff.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

export class Puff extends Device {
  static type = 'puff';
  static family = 'effect';
  static params() {
    return [
      { id: 'cutoff', label: 'cutoff', min: 80, max: 10240, curve: 'log', default: 900, fmt: fmt.hz },
      { id: 'res', label: 'resonance', min: 0.5, max: 18, default: 5, fmt: fmt.num(1) },
      { id: 'fmode', label: 'mode', options: ['lowpass', 'bandpass', 'highpass'], default: 0,
        fmt: v => ['lp', 'bp', 'hp'][v], detail() { return this.option; } },
      { id: 'breath', label: 'sweep rate', min: 0.01, max: 1.28, curve: 'log', default: 0.07,
        fmt: v => (v < 1 ? (1 / v).toFixed(1) + ' s' : v.toFixed(2) + ' Hz') },
      { id: 'depth', label: 'sweep depth', min: 0, max: 1, default: 0.55, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.bus = this.gain(1);
    this.filt = this.ac.createBiquadFilter();
    this.bus.connect(this.filt);
    this.lfo = this.ac.createOscillator();
    this.lfoG = this.gain(0);
    this.lfo.connect(this.lfoG).connect(this.filt.frequency);
    this.lfo.start();
    this.track(this.lfo);
    this.analyser = this.ac.createAnalyser(); // for its screen (in a rack of many)
    this.analyser.fftSize = 2048;
    this.filt.connect(this.analyser);
    this.ins.in = { kind: 'audio', node: this.bus };
    this.outs.out = { kind: 'audio', node: this.filt };
    this.ins.cutoff = { kind: 'cv', node: this.filt.frequency };
    this.watch();
  }
  apply() {
    const { p } = this;
    if (this.filt.type !== p.fmode.option) this.filt.type = p.fmode.option;
    this.to(this.filt.frequency, p.cutoff.value, 0.08);
    // bandpass/highpass need gentler Q to stay musical
    this.to(this.filt.Q, p.fmode.value ? 0.5 + p.res.value * 0.6 : p.res.value, 0.08);
    this.to(this.lfo.frequency, p.breath.value, 0.1);
    this.to(this.lfoG.gain, p.cutoff.value * p.depth.value * 0.85, 0.1);
  }
}
