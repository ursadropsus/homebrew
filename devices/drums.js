// DRUMS: a drum machine with a 16-step pattern per track, played by the host's clock.
// Every hit is a short one-shot built from oscillators and noise (no samples).
// A pattern is one param per track: a 16-bit mask, bit 0 = step 1.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

export const STEPS = 16;
export const TRACKS = ['kick', 'snare', 'clap', 'hat', 'open', 'tom'];
export const TRACK_LABELS = ['kick', 'snare', 'clap', 'hi-hat', 'open hat', 'tom'];
export const maskOf = s => [...s.replace(/ /g, '')].reduce((m, ch, i) => (ch === 'x' ? m | (1 << i) : m), 0);
export const maskText = m => Array.from({ length: STEPS }, (_, i) => ((m >> i) & 1 ? 'x' : '.')).join('');
const START = ['x... .... ..x. ....', '.... x... .... x...', '.... .... .... ....', 'x.x. x.x. x.x. x.x.', '.... .... .... ..x.', '.... .... .... ....'].map(maskOf);
// new kits go at the END (the param stores the index)
export const KITS = {
  soft: { kick: [48, 2.2, 0.32], snare: [170, 0.16, 1500], hat: 7500, click: 0.1 },
  deep: { kick: [40, 3.2, 0.6], snare: [150, 0.22, 1100], hat: 6200, click: 0.05 },
  crisp: { kick: [54, 4, 0.24], snare: [200, 0.13, 2400], hat: 9500, click: 0.4 },
};

// a random but sensible beat: chance of a hit per step, per track
export function randomBeat() {
  const r = Math.random, busy = 0.5 + r() * 0.9;
  const roll = f => { let m = 0; for (let i = 0; i < STEPS; i++) if (r() < f(i)) m |= 1 << i; return m; };
  const eighths = r() < 0.6;
  return [
    roll(i => (i === 0 ? 1 : i === 8 ? 0.6 : i % 2 ? 0.04 : 0.17 * busy)),
    roll(i => (i === 4 || i === 12 ? 0.92 : i % 2 ? 0.05 * busy : 0.02)),
    roll(i => (i === 12 ? 0.3 : 0.015)),
    roll(i => (i % 4 === 0 ? 0.75 : i % 2 === 0 ? 0.85 : eighths ? 0.06 : 0.55 * busy)),
    roll(i => (i % 4 === 2 ? 0.13 * busy : 0)),
    roll(i => (i > 9 ? 0.13 * busy : 0.02)),
  ];
}

export class Drums extends Device {
  static type = 'drums';
  static family = 'instrument';
  static params() {
    return [
      { id: 'on', label: 'drums', options: ['off', 'on'], default: 1 },
      { id: 'kit', label: 'kit', options: Object.keys(KITS), default: 0 },
      { id: 'tune', label: 'pitch', min: -12, max: 12, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v + ' st' },
      { id: 'decay', label: 'length', min: 0.3, max: 2.5, curve: 'log', default: 1, fmt: v => Math.round(v * 100) + '%' },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      ...TRACKS.map((t, i) => ({ id: t, label: TRACK_LABELS[i], min: 0, max: 2 ** STEPS - 1, step: 1, default: START[i], fmt: maskText })),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    const ac = this.ac;
    this.lvl = this.gain(0);
    this.lp = this.biquad('lowpass', 12000, 0.5);
    this.lp.connect(this.lvl);
    this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const x = this.noise.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.watch([p.tone, p.level]);
  }
  apply() {
    this.to(this.lvl.gain, this.p.level.value ** 2 * 1.1, 0.04);
    this.to(this.lp.frequency, 1500 * 12 ** this.p.tone.value, 0.05);
  }
  // the host's clock calls this once per 16th note, a little ahead of time
  step(s, t) {
    if (!this.p.on.value || this.quiet) return;             // quiet: someone is tapping a beat
    const i = s % STEPS;
    TRACKS.forEach((tr, n) => {
      if ((this.p[tr].value >> i) & 1) this.hit(n, t, i % 4 === 0 ? 1 : 0.72 + Math.random() * 0.12);
    });
  }

  // ---- sounds ----
  env(t, peak, len) {           // a percussive envelope into the output
    const g = this.gain(0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.0015);
    g.gain.setTargetAtTime(0, t + 0.0015, len / 4);
    g.connect(this.lp);
    return g;
  }
  tonal(t, f0, f1, sweep, peak, len, type = 'sine') {
    const o = this.ac.createOscillator(), g = this.env(t, peak, len);
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.setTargetAtTime(f1, t, sweep);
    o.connect(g);
    o.start(t); o.stop(t + len * 2 + 0.05);
    o.onended = () => g.disconnect();
  }
  burst(t, type, f, q, peak, len) {
    const s = this.ac.createBufferSource(), b = this.biquad(type, f, q), g = this.env(t, peak, len);
    s.buffer = this.noise;
    s.connect(b).connect(g);
    s.start(t, Math.random() * 0.4, len * 2 + 0.05);
    s.onended = () => g.disconnect();
    return g;
  }
  hit(track, t = this.ac.currentTime + 0.005, v = 1) {
    this.host.struck?.(TRACKS[track], t);
    const k = KITS[this.p.kit.option], d = this.p.decay.value, r = 2 ** (this.p.tune.value / 12);
    switch (TRACKS[track]) {
      case 'kick': {
        const [f, jump, len] = k.kick;
        this.tonal(t, f * r * (1 + jump), f * r, 0.028, 0.95 * v, len * d);
        if (k.click) this.burst(t, 'bandpass', 3200, 0.8, k.click * v, 0.012);
        break;
      }
      case 'snare': {
        const [f, len, hp] = k.snare;
        this.tonal(t, f * r * 1.6, f * r, 0.012, 0.42 * v, len * 0.7 * d, 'triangle');
        this.burst(t, 'highpass', hp, 0.6, 0.34 * v, len * d);
        break;
      }
      case 'clap':
        for (const [dt, a, len] of [[0, 0.3, 0.018], [0.011, 0.3, 0.018], [0.023, 0.42, 0.16 * d]]) this.burst(t + dt, 'bandpass', 1500 * r, 1.4, a * v * 1.5, len);
        break;
      case 'hat':
        this.choke?.gain.cancelScheduledValues(t);
        this.choke?.gain.setTargetAtTime(0, t, 0.008);     // a closed hat cuts the open one
        this.choke = null;
        this.burst(t, 'highpass', k.hat, 0.9, 0.22 * v, 0.045 * d);
        break;
      case 'open': this.choke = this.burst(t, 'highpass', k.hat * 0.9, 0.9, 0.18 * v, 0.34 * d); break;
      case 'tom': {
        // tuned to the rack's key, so it sits with the drones
        let f = this.host.home(); while (f > 150) f /= 2;
        this.tonal(t, f * r * 1.5, f * r, 0.03, 0.6 * v, 0.36 * d);
      }
    }
  }
}
