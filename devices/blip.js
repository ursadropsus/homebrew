// DRONE (type 'blip'): one drone voice card. Four oscillators (detuned pair, centre, octave up), panned,
// each wandering slowly like warm analogue circuits.
// Shape (spread / drift / width) is shared by a bank of voices: declare one VoiceShape and
// hand its params to each Blip as opts.shape.
import { Device } from '../kit/device.js';
import { fmt, semitoneDetent } from '../kit/params.js';

export const WAVES = ['sine', 'triangle', 'sawtooth', 'square'];
const WAVE_LABELS = ['sine', 'tri', 'saw', 'sqr'];
export const waveFmt = v => WAVE_LABELS[v];

export class VoiceShape extends Device {
  static type = 'shape';
  static family = 'voice';
  static params() {
    return [
      { id: 'spread', label: 'detune', min: 0, max: 40, default: 9, fmt: v => v.toFixed(1) + ' ct' },
      { id: 'drift', label: 'drift', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'width', label: 'stereo', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
    ];
  }
}

export class Blip extends Device {
  static type = 'blip';
  static family = 'voice';
  // ownShape: this voice carries its own spread/drift/width (a lone voice in a rack);
  // otherwise opts.shape hands in a VoiceShape shared by a bank
  static params({ n = 1, on = 1, hz = 55, level = 0.7, wave = 2, ownShape = false } = {}) {
    return [
      ...(ownShape ? VoiceShape.params() : []),
      { id: 'on', label: `voice ${n}`, options: ['off', 'on'], default: on },
      // 4 octaves: one arrow/wheel step = 1 semitone, Shift = 1 cent
      { id: 'pitch', label: `pitch ${n}`, min: 30, max: 480, curve: 'log', default: hz,
        coarse: 1 / 48, fine: 1 / 4800, fmt: hz => fmt.note(hz), detent: semitoneDetent,
        detail() { return `${fmt.note(this.value)} · ${fmt.hz(this.value)}`; } },
      { id: 'level', label: `level ${n}`, min: 0, max: 1, default: level, fmt: fmt.pct },
      { id: 'wave', label: `wave ${n}`, options: WAVES, default: wave, fmt: waveFmt },
    ];
  }

  // opts: { index (0-based, picks which side the octave osc pans to), shape: VoiceShape params }
  constructor(host, p, opts) {
    super(host, p, opts);
    const ac = this.ac;
    this.index = opts.index ?? 0;
    this.shape = opts.shape ?? p;
    this.g = this.gain(0);
    this.oscs = [0, 1, 2, 3].map(() => {
      const o = ac.createOscillator(), pan = ac.createStereoPanner();
      o.connect(pan).connect(this.g);
      o.start();
      this.track(o);
      return { o, pan };
    });
    this.meter = ac.createAnalyser(); // for the voice card's creature and LED ladder
    this.meter.fftSize = 512;
    this.g.connect(this.meter);
    this.dr = [0, 0, 0, 0];
    this.outs.out = { kind: 'audio', node: this.g };
    this.watch([...new Set([...Object.values(p), this.shape.width])]);
    this.driftTimer = setInterval(() => this.driftTick(), 120);
  }

  apply() {
    const { p } = this, w = this.shape.width.value, i = this.index;
    const on = p.on.value, hz = p.pitch.value, type = p.wave.option;
    // detuned pair spread left/right, centre osc in the middle, octave alternates sides per voice
    const pans = [-w * 0.8, w * 0.8, 0, (i % 2 ? 0.5 : -0.5) * w];
    this.oscs.forEach(({ o, pan }, k) => {
      if (o.type !== type) o.type = type;
      this.to(o.frequency, hz, 0.04);
      this.to(pan.pan, pans[k], 0.1);
    });
    this.to(this.g.gain, on ? p.level.value * 0.11 : 0, on ? 1.1 : 0.7);
  }

  // each oscillator wanders slowly
  driftTick() {
    if (!this.host.running) return;
    const t = this.ac.currentTime, d = this.shape.drift.value, s = this.shape.spread.value, lim = 4 + d * 30;
    this.oscs.forEach(({ o }, k) => {
      this.dr[k] = Math.max(-lim, Math.min(lim, (this.dr[k] + (Math.random() - 0.5) * d * 5) * 0.985));
      o.detune.setTargetAtTime([0, s, -s, 1200 + s / 2][k] + this.dr[k], t, 0.35);
    });
  }
  dispose() { super.dispose(); clearInterval(this.driftTimer); }
}
