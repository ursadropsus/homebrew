// Studio effects: DELAY (locked to the tempo), DRIVE, EQ and COMPRESSOR.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

const dB = v => (v > 0 ? '+' : '') + v.toFixed(1) + ' dB';
const curve = fn => Float32Array.from({ length: 2049 }, (_, i) => fn(i / 1024 - 1));

// Q of lowpass/highpass is in dB: −3 is flat, anything above peaks (and a peak inside a
// feedback loop lifts it past unity, so the echoes would never die)
const FLAT = -3.01;

// echo times in 16th notes; new ones go at the END (the param stores the index)
export const DIVISIONS = { '1/16': 1, '1/8': 2, '1/8 dotted': 3, '1/4': 4, '1/4 dotted': 6, '1/2': 8 };

// Two delay lines feeding each other: echoes alternate left and right. Filter and soft
// clipper sit in the loop, so it darkens as it repeats and can't run away.
export class Delay extends Device {
  static type = 'delay';
  static family = 'effect';
  static params() {
    return [
      { id: 'time', label: 'echo time', options: Object.keys(DIVISIONS), mod: true, default: 2 },
      { id: 'repeats', label: 'repeats', min: 0, max: 0.9, default: 0.5, fmt: fmt.pct },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'width', label: 'left / right', min: 0, max: 1, default: 0.8, fmt: fmt.pct },
      { id: 'mix', label: 'amount', min: 0, max: 1, default: 0.4, fmt: fmt.pct },
      { id: 'on', label: 'echoes', options: ['off', 'on'], default: 1 },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    const ac = this.ac, inp = this.gain(1), out = this.gain(1), clip = () => { const w = ac.createWaveShaper(); w.curve = curve(Math.tanh); return w; };
    this.wet = this.gain(0);
    const mono = this.gain(0.5); mono.channelCount = 1; mono.channelCountMode = 'explicit';
    this.lines = [-1, 1].map(side => {
      const d = ac.createDelay(6), lp = this.biquad('lowpass', 4000, FLAT), hp = this.biquad('highpass', 120, FLAT), fb = this.gain(0), pan = ac.createStereoPanner();
      d.delayTime.value = this.seconds();
      d.connect(lp).connect(hp).connect(clip()).connect(fb);
      d.connect(pan).connect(this.wet);
      return { d, lp, fb, pan, side };
    });
    const [a, b] = this.lines;
    a.fb.connect(b.d); b.fb.connect(a.d);
    inp.connect(out);
    // the footswitch: off closes the way in, so the plain sound goes on and the last echoes ring out
    this.send = this.gain(p.on.value);
    inp.connect(this.send).connect(mono).connect(a.d);
    this.wet.connect(out);
    this.echoes = ac.createAnalyser(); this.echoes.fftSize = 1024;      // what the lamp follows
    this.wet.connect(this.echoes);
    this.into = ac.createAnalyser(); this.into.fftSize = 2048; this.send.connect(this.into); this.x = new Float32Array(2048);      // for the light: what will be echoed
    this.ins.in = { kind: 'audio', node: inp };
    this.outs.out = { kind: 'audio', node: out };
    this.watch();
    this.unsubs.push(host.tempo.on(() => this.apply()));
  }
  seconds() { return DIVISIONS[this.p.time.option] * 15 / this.host.tempo.value; }
  light() {
    const { p } = this; let level = 0;
    this.into.getFloatTimeDomainData(this.x);
    for (const v of this.x) level = Math.max(level, Math.abs(v));
    return { secs: this.seconds(), repeats: p.repeats.value, width: p.width.value, tone: p.tone.value, mix: p.mix.value, level };
  }
  apply() {
    const { p } = this;
    for (const l of this.lines) {
      this.to(l.d.delayTime, this.seconds(), 0.12);
      this.to(l.fb.gain, p.repeats.value, 0.05);
      this.to(l.lp.frequency, 700 * 16 ** p.tone.value, 0.05);
      this.to(l.pan.pan, l.side * p.width.value, 0.05);
    }
    this.to(this.wet.gain, p.mix.value * 1.4, 0.05);
    this.to(this.send.gain, p.on.value, 0.01);
  }
  dispose() { super.dispose(); for (const l of this.lines) { l.d.disconnect(); l.fb.disconnect(); } }
}

// distortion shapes over an input of −8..8; new ones go at the END
export const DRIVES = {
  warm: x => Math.tanh(x),
  tube: x => (Math.tanh(x + 0.5) - Math.tanh(0.5)) * 0.9,
  hard: x => Math.max(-0.85, Math.min(0.85, x)),
  fold: x => Math.sin(x * 1.5) * 0.8,
};
export class Drive extends Device {
  static type = 'drive';
  static family = 'effect';
  static params() {
    return [
      { id: 'drive', label: 'drive', min: 0, max: 1, default: 0.35, fmt: fmt.pct },
      { id: 'shape', label: 'type', options: Object.keys(DRIVES), mod: true, default: 0 },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
      { id: 'level', label: 'level', min: 0, max: 1.5, default: 1, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.pre = this.gain(1 / 8);
    this.post = this.gain(0);
    this.lp = this.biquad('lowpass', 8000, 0.5);
    const dc = this.biquad('highpass', 18, 0.5);
    // one shaper per type, crossfaded: switching never clicks
    this.shapes = Object.values(DRIVES).map(fn => {
      const w = this.ac.createWaveShaper(), g = this.gain(0);
      w.curve = curve(x => fn(x * 8)); w.oversample = '4x';
      this.pre.connect(w).connect(g).connect(dc);
      return g;
    });
    dc.connect(this.lp).connect(this.post);
    this.push = this.ac.createAnalyser(); this.push.fftSize = 1024;     // what the needle shows: how hard the shaper is pushed
    this.pre.connect(this.push);
    this.ins.in = { kind: 'audio', node: this.pre };
    this.outs.out = { kind: 'audio', node: this.post };
    this.watch();
  }
  apply() {
    const { p } = this, g = 1.2 * 40 ** p.drive.value;
    this.to(this.pre.gain, g / 8, 0.05);
    this.shapes.forEach((s, i) => this.to(s.gain, i === p.shape.value ? 1 : 0, 0.03));
    this.to(this.lp.frequency, 900 * 18 ** p.tone.value, 0.05);
    // more drive shouldn't just mean louder: undo the gain it adds around a typical channel level
    this.to(this.post.gain, p.level.value * 0.05 / Math.tanh(0.05 * g), 0.05);
  }
}

export class Eq extends Device {
  static type = 'eq';
  static family = 'effect';
  static params() {
    const band = (id, label) => ({ id, label, min: -15, max: 15, bipolar: true, default: 0, fmt: dB });
    return [band('low', 'bass'), band('mid', 'mid'),
      { id: 'midhz', label: 'mid pitch', min: 200, max: 5000, curve: 'log', default: 1000, fmt: fmt.hz },
      band('high', 'treble')];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.lo = this.biquad('lowshelf', 140); this.md = this.biquad('peaking', 1000, 0.9); this.hi = this.biquad('highshelf', 5000);
    this.analyser = this.ac.createAnalyser(); this.analyser.fftSize = 2048;
    this.lo.connect(this.md).connect(this.hi).connect(this.analyser);
    this.ins.in = { kind: 'audio', node: this.lo };
    this.outs.out = { kind: 'audio', node: this.hi };
    this.watch();
  }
  apply() {
    const { p } = this;
    this.to(this.lo.gain, p.low.value); this.to(this.md.gain, p.mid.value); this.to(this.hi.gain, p.high.value);
    this.to(this.md.frequency, p.midhz.value);
  }
}

export class Compressor extends Device {
  static type = 'comp';
  static family = 'effect';
  static params() {
    return [
      { id: 'threshold', label: 'threshold', min: -60, max: 0, default: -30, fmt: dB },
      { id: 'ratio', label: 'ratio', min: 1, max: 20, curve: 'log', default: 4, fmt: v => v.toFixed(1) + ':1' },
      { id: 'attack', label: 'attack', min: 0.001, max: 0.3, curve: 'log', default: 0.01, fmt: fmt.sec },
      { id: 'release', label: 'release', min: 0.03, max: 1, curve: 'log', default: 0.2, fmt: fmt.sec },
      { id: 'gain', label: 'level', min: -18, max: 18, default: 0, fmt: dB },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.comp = this.ac.createDynamicsCompressor();
    this.comp.knee.value = 8;
    this.post = this.gain(1);
    this.comp.connect(this.post);
    this.ins.in = { kind: 'audio', node: this.comp };
    this.outs.out = { kind: 'audio', node: this.post };
    this.watch();
  }
  apply() {
    const { p } = this;
    for (const k of ['threshold', 'ratio', 'attack', 'release']) this.to(this.comp[k], p[k].value, 0.03);
    // the Web Audio compressor adds its own make-up gain (0.6 of the full-scale reduction, per spec):
    // take it back out, so it only ever turns down and 'level' is the one way up
    const makeup = 0.6 * -p.threshold.value * (1 - 1 / p.ratio.value);
    this.to(this.post.gain, 10 ** ((p.gain.value - makeup) / 20), 0.04);
  }
}
