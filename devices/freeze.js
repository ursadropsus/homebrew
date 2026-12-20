// FREEZE: holds the last moment of whatever runs through it as an endless pad.
// It can also grab a new moment on every beat or bar. Needs the 'hb-freeze' worklet.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

// how often it grabs a new moment by itself, in 16th notes; new ones go at the END
export const GRABS = { 'by hand': 0, 'every beat': 4, 'every 2 beats': 8, 'every bar': 16, 'every 2 bars': 32 };

export class Freeze extends Device {
  static type = 'freeze';
  static family = 'effect';
  static params() {
    return [
      { id: 'hold', label: 'freeze', options: ['off', 'on'], default: 0 },
      { id: 'every', label: 'new moment', options: Object.keys(GRABS), default: 0 },
      { id: 'size', label: 'slice', min: 0.04, max: 0.8, curve: 'log', default: 0.3, fmt: fmt.sec },
      { id: 'wander', label: 'wander', min: 0, max: 1, default: 0.35, fmt: fmt.pct },
      { id: 'shift', label: 'pitch', min: -24, max: 24, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v + ' st' },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 0.8, fmt: fmt.pct },
      { id: 'fade', label: 'fade', min: 0.02, max: 8, curve: 'log', default: 0.6, fmt: fmt.sec },
      { id: 'dry', label: 'original', min: 0, max: 1, default: 1, fmt: fmt.pct },
      { id: 'level', label: 'frozen', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    const inp = this.gain(1), out = this.gain(1);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-freeze', { outputChannelCount: [2] }));
    this.lp = this.biquad('lowpass', 8000, -3.01);
    this.wet = this.gain(0);
    this.dry = this.gain(1);
    inp.connect(this.dry).connect(out);
    inp.connect(this.node).connect(this.lp).connect(this.wet).connect(out);
    this.ins.in = { kind: 'audio', node: inp };
    this.outs.out = { kind: 'audio', node: out };
    this.tap = this.ac.createAnalyser(); this.tap.fftSize = 32768; inp.connect(this.tap);      // was there anything to hold?
    this.n = 0;                    // moments grabbed
    this.unsubs.push(p.hold.on(v => v && this.grab()));
    this.watch();
    if (p.hold.value) this.grab(this.ac.currentTime + 1.5);      // saved frozen: once there is sound again
  }
  grab(t = this.ac.currentTime) { this.at = t; this.loud = null; this.node.parameters.get('grab').setValueAtTime(++this.n, t); }
  // for the light: the moment being held, or null
  light(now) {
    const { p } = this;
    if (!p.hold.value || this.at == null || p.level.value < 0.02) return (this.held = null);
    if (now < this.at) return this.held;                                  // the next moment is on its way: the last one still holds
    if (this.loud == null) { const x = new Float32Array(this.tap.fftSize); this.tap.getFloatTimeDomainData(x); this.loud = x.some(v => Math.abs(v) > 0.003); }
    return (this.held = this.loud ? { n: this.n, at: this.at, wander: p.wander.value, fade: p.fade.value, level: p.level.value } : null);
  }
  // on the beat: a little late, so it catches what the beat started
  step(s, t) {
    const n = GRABS[this.p.every.option];
    if (this.p.hold.value && n && s % n === 0) this.grab(t + 0.12);
  }
  apply() {
    const { p } = this, on = p.hold.value, q = k => this.node.parameters.get(k), tc = p.fade.value / 3;
    this.to(q('size'), p.size.value, 0.03);
    this.to(q('wander'), p.wander.value, 0.03);
    this.to(q('ratio'), 2 ** (p.shift.value / 12), 0.01);
    this.to(this.lp.frequency, 300 * 60 ** p.tone.value, 0.05);
    // a knob turned while frozen answers quickly; switching takes as long as FADE says
    const t = on === this.was ? 0.05 : tc;
    this.was = on;
    this.to(this.wet.gain, on ? p.level.value ** 2 * 1.6 : 0, t);
    this.to(this.dry.gain, on ? p.dry.value : 1, t);
  }
}
