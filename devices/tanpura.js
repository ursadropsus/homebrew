// TANPURA: four long strings plucked in a slow round that never stops: the drone a raag sits on. The rack's KEY is Sa.
// The first string is Pa (or Ma, Ni, or Sa again), two middle Sas follow, then the low Sa. The sound is made live in
// 'hb-tanpura' (kit/worklets/tanpura.js): strings with a jawari bridge, which makes every pluck bloom.
// Notes (keyboard, SEQUENCER, ARPEGGIATOR...) pluck a thin melody string of the same kind on top, in its SCALE, the round going on underneath.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { SCALES } from './melody.js';

// the first string, in semitones above the low Sa. New ones go at the END
export const FIRST = { Pa: 7, Ma: 5, Ni: 11, Sa: 12 };
const GAPS = [1, 1, 1, 1.7];         // the round: first string, the two middle Sas, the low Sa, then a breath (as in the worklet)

export class Tanpura extends Device {
  static type = 'tanpura';
  static family = 'instrument';
  many = true;                     // every note rings on by itself
  static params() {
    return [
      { id: 'on', label: 'on', options: ['off', 'on'], default: 1 },
      { id: 'first', label: 'first string', options: Object.keys(FIRST), default: 0 },
      { id: 'oct', label: 'octave', min: -1, max: 1, step: 1, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'pace', label: 'pace', min: 2, max: 9, default: 4.5, fmt: v => v.toFixed(1) + ' s', mod: false },
      { id: 'jawari', label: 'jawari', min: 0, max: 1, default: 0.55, fmt: fmt.pct },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'wander', label: 'wander', min: 0, max: 1, default: 0.35, fmt: fmt.pct },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 6 },     // yaman
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-tanpura', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { set: this.knobs() } }));
    this.lvl = this.gain(0);
    this.node.connect(this.biquad('highpass', 10, -3)).connect(this.lvl);      // the bridge pushes the strings to one side: without this the wave sits off centre
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.ins.notes = { kind: 'note', node: this };
    this.held = new Set(); this.wait = 0; this.turn = 0; this.lastNote = -9;
    this.seen = { amp: [0, 0, 0, 0, 0, 0, 0], pluck: [9, 9, 9, 9, 9, 9, 9] };      // for the picture: how much each string swings, and since when
    this.node.port.onmessage = ({ data }) => { this.seen = data; };
    this.unsubs.push(host.onKey(() => this.apply()));
    this.watch();
  }
  // the four strings, in Hz: first, Sa, Sa, low Sa
  strings() {
    const sa = this.host.home() * 2 ** this.p.oct.value, low = sa / 2, first = low * 2 ** (FIRST[this.p.first.option] / 12);
    return [first, sa * 2 ** (1.5 / 1200), sa * 2 ** (-1.5 / 1200), low];     // the two Sas a hair apart: they beat slowly
  }
  knobs() { const { p } = this; return { hz: this.strings(), pace: p.pace.value, jawari: p.jawari.value, tone: p.tone.value, wander: p.wander.value, on: p.on.value }; }
  apply() {
    const { p } = this;
    this.node.port.postMessage({ set: this.knobs() });
    this.to(this.lvl.gain, p.level.value ** 2 * 6.2, 0.05);      // measured: a little under a DRONE at its default
  }
  // the round, on the rack's clock: each pluck on a 16th, so it agrees with the beat and with the notes played over it.
  // While notes are played it plucks softer, as a player does under a soloist
  step(s, t, dur) {
    const { p } = this;
    if (!p.on.value || --this.wait > 0) return;
    const k = this.turn++ % 4, gap = GAPS[k] / GAPS.reduce((a, b) => a + b), busy = this.held.size || t - this.lastNote < 2;
    this.wait = Math.max(2, 2 * Math.round(p.pace.value * gap / dur / 2));            // in whole 8ths
    const late = Math.random() * 0.012 * p.wander.value;
    this.node.port.postMessage({ pluck: { string: k, at: t + late, force: (busy ? 0.55 : 1) * (0.85 + 0.15 * Math.random()) } });
  }
  // a note plucks the melody string at exactly 'at'; letting go puts a finger on it, so the notes don't pile up
  noteOn(id, hz, at = 0, loud = 1) {
    if (!this.host.running) return false;
    const t = Math.max(at, this.ac.currentTime + 0.003);
    this.node.port.postMessage({ note: { hz, at: t, loud, id } });
    this.lastNote = t;
    this.held.add(id);
    this.host.noted?.(this.id, true, t);
    return true;
  }
  noteOff(id, at = 0) {
    if (!this.held.delete(id)) return;
    const t = Math.max(at, this.ac.currentTime);
    this.node.port.postMessage({ off: { id, at: t } });
    this.host.noted?.(this.id, false, t);
  }
  allNotesOff() {
    for (const id of this.held) this.host.noted?.(this.id, false, this.ac.currentTime);
    this.held.clear();
    this.node.port.postMessage('hush');
  }
}
