// FELT PIANO: an upright piano with a strip of felt between hammers and strings, the soft, close sound of a piano played late at night.
// Made live in 'hb-piano' (kit/worklets/piano.js): every note a struck pair of strings, no recordings. Plays any number of notes at once,
// from the keyboard, its own keys, a SEQUENCER, MARBLES... in its SCALE. How hard a note is played (loud) changes its colour, not only its level.
// FELT: how much felt: muffled and soft, or the plain hammer. PEDAL: the dampers lifted: notes ring on after you let go,
// and the other strings ring along. MECHANICS: the thump of the hammers and keys you hear sitting next to one. DETUNE: how long since it was tuned.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { SCALES } from './melody.js';

export class Piano extends Device {
  static type = 'piano';
  static family = 'instrument';
  many = true;                   // every note has strings of its own (MARBLES asks)
  static params() {
    return [
      { id: 'felt', label: 'felt', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'pedal', label: 'pedal', min: 0, max: 1, default: 0.3, fmt: fmt.pct },
      { id: 'noise', label: 'mechanics', min: 0, max: 1, default: 0.35, fmt: fmt.pct },
      { id: 'detune', label: 'detune', min: 0, max: 1, default: 0.2, fmt: fmt.pct },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 5 },     // major
      { id: 'oct', label: 'octave', min: -2, max: 2, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-piano', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { set: this.knobs() } }));
    this.lvl = this.gain(0);
    this.node.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.ins.notes = { kind: 'note', node: this };
    this.held = [];              // [{ id, hz }]
    this.seen = { keys: [] };    // for the picture
    this.node.port.onmessage = ({ data }) => { this.seen = data; };
    this.unsubs.push(host.onKey(() => this.apply()));
    this.watch();
  }
  knobs() { const { p } = this; return { felt: p.felt.value, pedal: p.pedal.value, noise: p.noise.value, detune: p.detune.value, home: this.host.home() }; }
  apply() {
    this.node.port.postMessage({ set: this.knobs() });
    this.to(this.lvl.gain, this.p.level.value ** 2 * 1.3, 0.05);    // measured: a tune on it about 2 dB under a DRONE at its default
  }
  noteOn(id, hz, at = 0, loud = 1) {
    if (!this.host.running) return false;
    const t = Math.max(at, this.ac.currentTime + 0.003);
    this.node.port.postMessage({ on: { id, hz, at: t, loud } });
    this.held = [...this.held.filter(h => h.id !== id), { id, hz }];
    this.host.noted?.(this.id, true, t);
    return true;
  }
  noteOff(id, at = 0) {
    if (!this.held.some(h => h.id === id)) return;
    this.held = this.held.filter(h => h.id !== id);
    const t = Math.max(at, this.ac.currentTime);
    this.node.port.postMessage({ off: { id, at: t } });
    if (!this.held.length) this.host.noted?.(this.id, false, t);
  }
  allNotesOff() {
    if (this.held.length) this.host.noted?.(this.id, false, this.ac.currentTime);
    this.held = [];
    this.node.port.postMessage('hush');
  }
}
