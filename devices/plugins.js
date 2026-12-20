// Plug-ins: small effects for the slots of a mixing desk (ORCHESTRA). Two knobs each: AMOUNT, and SHAPE, which means something else for each one.
// They use the effects of fx.js (same interface) and a few of their own. New ones go at the END: settings store the place in the list.
import { Fx, FX, FxSlot } from './fx.js';

const log = (a, b, x) => a * (b / a) ** x;

class Echo extends Fx {                   // two lines that feed each other, in time with the beat
  parallel = true;
  build() {
    const clip = () => this.shaper(1), wet = this.gain(0.7), mono = this.gain(0.6); mono.channelCount = 1; mono.channelCountMode = 'explicit';
    this.lines = [-0.7, 0.7].map(side => {
      const d = this.delay(0.3, 3), lp = this.filter('lowpass', 3800, -3), hp = this.filter('highpass', 130, -3), fb = this.gain(0.55), pan = this.ac.createStereoPanner(); pan.pan.value = side;
      d.connect(lp).connect(hp).connect(clip()).connect(fb); d.connect(pan).connect(wet); return { d, fb };
    });
    this.lines[0].fb.connect(this.lines[1].d); this.lines[1].fb.connect(this.lines[0].d);
    this.input.connect(mono).connect(this.lines[0].d); wet.connect(this.output);
  }
  control(now) { const s = STEPS[Math.min(4, Math.floor(this.tone * 5))] * 15 / this.e.tempo.value; if (s !== this.s) { this.s = s; for (const { d } of this.lines) d.delayTime.setTargetAtTime(Math.min(2.9, s), now, 0.08); } }
}
const STEPS = [1, 2, 3, 4, 6];

const halls = new WeakMap();
function cave(ac) {                       // a very large stone room, worked out once
  if (halls.has(ac)) return halls.get(ac);
  const rate = ac.sampleRate, b = ac.createBuffer(2, Math.round(rate * 6), rate); let seed = 91;
  const dice = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2147483648 - 1;
  for (let c = 0; c < 2; c++) {
    const x = b.getChannelData(c); let y = 0, z = 0, e = 0;
    for (let i = 0; i < x.length; i++) { const t = i / rate; y += (dice() - y) * (0.42 * Math.exp(-t * 0.6) + 0.04); z += (y - z) * 0.012; x[i] = (y - z) * Math.exp(-t * 1.25) * Math.min(1, t / 0.09); e += x[i] ** 2; }
    for (let i = 0; i < x.length; i++) x[i] *= 0.9 / Math.sqrt(e);
  }
  halls.set(ac, b); return b;
}
class Cathedral extends Fx {
  parallel = true;
  build() { const c = this.ac.createConvolver(); c.normalize = false; c.buffer = cave(this.ac); this.lp = this.filter('lowpass', 5000, -3); this.input.connect(c).connect(this.lp).connect(this.gain(0.55)).connect(this.output); }
  update(t) { this.lp.frequency.setTargetAtTime(log(500, 14000, this.tone), t, 0.1); }
}
class Shimmer extends Fx {                // an octave up, round and round, into a cloud
  parallel = true;
  build() {
    const up = new AudioWorkletNode(this.ac, 'hb-shifter', { outputChannelCount: [2] }), d = this.delay(0.18, 0.5), conv = this.ac.createConvolver(); this.persist.push({ stop() { up.port.postMessage('stop'); }, disconnect() { up.disconnect(); } });
    conv.normalize = false; conv.buffer = cave(this.ac); this.fb = this.gain(0.3);
    this.input.connect(up); up.connect(this.filter('lowpass', 5200, -3)).connect(this.shaper(1)).connect(d); d.connect(this.fb).connect(up);
    d.connect(conv).connect(this.gain(0.9)).connect(this.output); d.connect(this.gain(0.2)).connect(this.output);
  }
  update(t) { this.fb.gain.setTargetAtTime(this.tone * 0.62, t, 0.1); }
}
const STEPS_AWAY = [-12, -7, -5, 5, 7, 12];
class Harmony extends Fx {                // a second voice some way off
  parallel = true;
  build() { this.n = new AudioWorkletNode(this.ac, 'hb-shifter', { outputChannelCount: [2] }); this.persist.push({ stop: () => this.n.port.postMessage('stop'), disconnect: () => this.n.disconnect() }); this.input.connect(this.n).connect(this.output); }
  update(t) { this.n.parameters.get('ratio').setTargetAtTime(2 ** (STEPS_AWAY[Math.min(5, Math.floor(this.tone * 6))] / 12), t, 0.02); }
}
class Chorus extends Fx {
  build() {
    this.depths = [-1, 1].map((side, i) => { const d = this.delay(0.014 + 0.005 * i, 0.06), g = this.gain(0.002), pan = this.ac.createStereoPanner(); pan.pan.value = side * 0.8; this.lfo(0.43 + 0.17 * i, i * 1.9).connect(g).connect(d.delayTime); this.input.connect(d).connect(pan).connect(this.gain(0.85)).connect(this.output); return g; });
    this.input.connect(this.gain(0.35)).connect(this.output);
  }
  update(t) { for (const g of this.depths) g.gain.setTargetAtTime(log(0.0006, 0.007, this.tone), t, 0.1); }
}
class Tremolo extends Fx {
  build() { this.g = this.gain(0.55); this.osc = this.lfo(5); this.osc.connect(this.gain(0.45)).connect(this.g.gain); this.input.connect(this.g).connect(this.output); }
  update(t) { this.osc.frequency.setTargetAtTime(log(0.4, 16, this.tone), t, 0.05); }
}
const CHOPS = [8, 4, 2, 1.3333, 1];       // how long one is, in steps of the beat
class Pulse extends Fx {                  // opens and shuts in time with the beat
  build() { this.g = this.gain(1); this.input.connect(this.g).connect(this.output); this.done = 0; }
  control(now) {
    const len = CHOPS[Math.min(4, Math.floor(this.tone * 5))], per = this.e.tempo.value / 15, end = now + 0.16;
    if (this.done < now) { this.done = now + 0.01; this.g.gain.setValueAtTime(this.g.gain.value, now); }
    for (let t = this.done; t < end; t += 0.006) { const at = (((this.e.position(t) / len) % 1) + 1) % 1, secs = len / per, x = at * secs; this.g.gain.linearRampToValueAtTime(x < 0.006 ? x / 0.006 : at < 0.55 ? 1 : Math.max(0, 1 - (at - 0.55) * secs / 0.03), t); this.done = t + 0.006; }
  }
}
class Drive extends Fx {
  build() { this.pre = this.gain(1); this.post = this.gain(1); const s = this.ac.createWaveShaper(); s.curve = Float32Array.from({ length: 4097 }, (_, i) => { const x = (i / 2048 - 1) * 12; return Math.tanh(x + 0.18 * x * x / (1 + Math.abs(x))); }); s.oversample = '2x'; this.input.connect(this.pre).connect(s).connect(this.filter('highpass', 30, -3)).connect(this.filter('lowpass', 9000, -3)).connect(this.post).connect(this.output); }
  update(t) { const d = log(2.5, 60, this.tone); this.pre.gain.setTargetAtTime(d / 12, t, 0.05); this.post.gain.setTargetAtTime(1.1 * d ** -0.62, t, 0.05); }
}
class Squeeze extends Fx {                // quiet things come up, loud ones are held down
  build() { this.c = this.ac.createDynamicsCompressor(); this.c.ratio.value = 8; this.c.knee.value = 10; this.c.attack.value = 0.008; this.c.release.value = 0.16; this.up = this.gain(1); this.input.connect(this.c).connect(this.up).connect(this.output); }
  update(t) { this.c.threshold.setTargetAtTime(-18 - 32 * this.tone, t, 0.05); this.up.gain.setTargetAtTime(1 + 0.9 * this.tone, t, 0.05); }
}
class Cutoff extends Fx {                 // closes from above
  build() { this.f = [0, 1].map(i => this.filter('lowpass', 2000, i ? 7 : -3)); this.input.connect(this.f[0]).connect(this.f[1]).connect(this.output); }
  update(t) { for (const f of this.f) f.frequency.setTargetAtTime(log(90, 12000, this.tone), t, 0.04); }
}
class Radio extends Fx {                  // a small, hard loudspeaker
  build() { this.hp = this.filter('highpass', 500, 2); this.lp = this.filter('lowpass', 2500, 4); this.input.connect(this.hp).connect(this.gain(3)).connect(this.shaper(3)).connect(this.lp).connect(this.gain(0.75)).connect(this.output); }
  update(t) { this.hp.frequency.setTargetAtTime(log(180, 1400, this.tone), t, 0.05); this.lp.frequency.setTargetAtTime(log(1500, 5000, this.tone), t, 0.05); }
}
const old = (name, f) => { const Base = FX[name][0]; return class extends Base { set(_, tone) { super.set(...f(tone)); this.tone = f(tone)[1]; } }; };

// name → [class, what SHAPE does]
export const PLUGINS = {
  none: null,
  echo: [Echo, 'how far apart the echoes are, in time with the beat'],
  cathedral: [Cathedral, 'darker or brighter stone'],
  shimmer: [Shimmer, 'how far it climbs: each time round is an octave higher'],
  harmony: [Harmony, 'where the second voice is: an octave, fifth or fourth, below or above'],
  chorus: [Chorus, 'how wide it wavers'],
  tremolo: [Tremolo, 'how fast it trembles'],
  pulse: [Pulse, 'how short the pulses are, in time with the beat'],
  drive: [Drive, 'from warm to torn apart'],
  squeeze: [Squeeze, 'how hard it is held down'],
  filter: [Cutoff, 'where it closes: dark to open'],
  radio: [Radio, 'how thin the loudspeaker is'],
  'old tape': [old('tape', x => [x, 0.2 + 0.7 * x]), 'how worn the tape is'],
  bitcrush: [old('crush', x => [0.15, x]), 'how coarse it gets'],
  'ring mod': [old('ring', x => [0.1, x]), 'from a low growl to bells'],
  resonator: [old('resonator', x => [0.4, x]), 'how long the metal rings'],
  phaser: [old('phaser', x => [x, 0.6]), 'how fast it swirls'],
  flanger: [old('flanger', x => [x * 0.7, 0.65]), 'how fast the jet goes by'],
  'auto-pan': [old('orbit', x => [x, 0.6]), 'how fast it circles you'],
};
export const PLUGIN_NAMES = Object.keys(PLUGINS);
export class PluginSlot extends FxSlot {
  constructor(host, input, output) { super(host, input, output, PLUGINS); }
  use(name, amount, shape) { this.update(name !== 'none', name, amount, 0, shape); }
}
