// POLY SYNTH: plays several notes at once. Each voice: a pair of slightly detuned oscillators per
// layer, left and right → a lowpass that opens and closes with the note → its level envelope.
import { fmt } from '../kit/params.js';
import { Voices } from './voices.js';
import { CHORDS } from './chords.js';
import { SCALES } from './melody.js';

// layers of [wave or list of overtone levels, pitch ratio, level], then a level trim so they match.
// New ones go at the END (the param stores the index)
export const POLY_SOUNDS = {
  'warm pad': [[['sawtooth', 1, 0.5], ['triangle', 0.5, 0.35]], 1.2],
  strings: [[['sawtooth', 1, 0.5], ['sawtooth', 2, 0.16]], 1.6],
  hollow: [[['square', 1, 0.4], ['sine', 2, 0.2]], 1.15],
  organ: [[[[1, 0.7, 0.5, 0.35, 0, 0.2, 0, 0.16], 1, 0.75]], 1],
  'electric piano': [[['sine', 1, 0.75], [[0, 0, 0, 0.35, 0, 0, 0.12], 1, 0.4]], 0.75],
  glass: [[['sine', 1, 0.6], ['sine', 3.01, 0.2], ['sine', 5.02, 0.1]], 0.95],
};

export class Poly extends Voices {
  static type = 'poly';
  static params() {
    return [
      { id: 'sound', label: 'sound', options: Object.keys(POLY_SOUNDS), default: 0 },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 0.45, fmt: fmt.pct },
      { id: 'pluck', label: 'pluck', min: 0, max: 1, default: 0.25, fmt: fmt.pct },
      { id: 'detune', label: 'thickness', min: 0, max: 1, default: 0.35, fmt: fmt.pct },
      { id: 'attack', label: 'attack', min: 0.003, max: 5, curve: 'log', default: 0.06, fmt: fmt.sec },
      { id: 'decay', label: 'decay', min: 0.05, max: 8, curve: 'log', default: 1.2, fmt: fmt.sec },
      { id: 'sustain', label: 'sustain', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'release', label: 'release', min: 0.03, max: 8, curve: 'log', default: 1.4, fmt: fmt.sec },
      { id: 'chord', label: 'chord', options: Object.keys(CHORDS), mod: true, default: 0 },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 4 },
      { id: 'oct', label: 'octave', min: -2, max: 2, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'hold', label: 'hold', options: ['off', 'on'], default: 0 },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.lvl = this.gain(0);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.setup(this.lvl);
    this.waves = {};
    this.watch([p.level, p.tone, p.detune]);
  }
  apply() {
    const { p } = this;
    this.to(this.lvl.gain, p.level.value ** 2 * 0.3, 0.04);
    for (const v of this.voices) {
      this.to(v.lp.frequency, this.cutoff(), 0.05);
      for (const { o, side } of v.oscs) this.to(o.detune, side * this.cents(), 0.05);
    }
  }
  cutoff() { return 220 * 60 ** this.p.tone.value; }
  cents() { return 1 + this.p.detune.value ** 2 * 28; }
  swell(g, t, peak) {
    const { attack, decay, sustain } = this.p;
    super.swell(g, t, peak);
    g.setTargetAtTime(peak * sustain.value, t + attack.value, decay.value / 4);
  }
  wave(list) { return (this.waves[list.join()] ??= this.ac.createPeriodicWave(new Float32Array(list.length + 1), Float32Array.from([0, ...list]))); }
  voice(hz, t, g) {
    const [layers, trim] = POLY_SOUNDS[this.p.sound.option], lp = this.biquad('lowpass', this.cutoff(), 1), srcs = new Set(), oscs = [];
    // pluck: the filter starts open and closes over the decay (in cents, so brightness stays free to move)
    lp.detune.setValueAtTime(this.p.pluck.value * 4800, t);
    lp.detune.setTargetAtTime(0, t, this.p.decay.value / 5);
    lp.connect(g);
    for (const side of [-1, 1]) {
      const pan = this.ac.createStereoPanner();
      pan.pan.value = side * 0.6;
      pan.connect(lp);
      for (const [wave, ratio, level] of layers) {
        if (hz * ratio > 16000) continue;
        const o = this.ac.createOscillator(), l = this.gain(level * trim * 0.7);
        if (Array.isArray(wave)) o.setPeriodicWave(this.wave(wave)); else o.type = wave;
        o.frequency.value = hz * ratio;
        o.detune.value = side * this.cents();
        o.connect(l).connect(pan);
        o.start(t);
        o.onended = () => l.disconnect();
        srcs.add(o);
        oscs.push({ o, side });
      }
    }
    return { hz, lp, srcs, oscs };
  }
}
