// TANPURA: four long strings plucked in a slow round that never stops: the drone a raag sits on. The rack's KEY is Sa.
// The first string is Pa (or Ma, Ni, or Sa again), two middle Sas follow, then the low Sa. The sound is made live in
// 'hb-tanpura' (kit/worklets/tanpura.js): strings with a jawari bridge, which makes every pluck bloom.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

// the first string, in semitones above the low Sa. New ones go at the END
export const FIRST = { Pa: 7, Ma: 5, Ni: 11, Sa: 12 };

export class Tanpura extends Device {
  static type = 'tanpura';
  static family = 'instrument';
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
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-tanpura', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { set: this.knobs() } }));
    this.lvl = this.gain(0);
    this.node.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.seen = { amp: [0, 0, 0, 0], pluck: [9, 9, 9, 9] };      // for the picture: how much each string swings, and since when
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
    this.to(this.lvl.gain, p.level.value ** 2 * 4.4, 0.05);      // measured: a little under a DRONE at its default
  }
}
