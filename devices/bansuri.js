// BANSURI: a bamboo flute, blown live in 'hb-bansuri' (kit/worklets/bansuri.js). One note at a time, the way a flute is:
// a note played while another sounds slides there (MEEND), some notes start with a quick touch of the scale note above
// (KAN), and long notes sway slowly (ANDOLAN). Played by the keyboard, a SEQUENCER, an ARPEGGIATOR... in its own SCALE.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { SCALES } from './melody.js';

export class Bansuri extends Device {
  static type = 'bansuri';
  static family = 'instrument';
  static params() {
    return [
      { id: 'breath', label: 'breath', min: 0, max: 1, default: 0.35, fmt: fmt.pct },
      { id: 'meend', label: 'meend', min: 0, max: 1, default: 0.3, fmt: v => Math.round(v * 350) + ' ms' },
      { id: 'kan', label: 'kan', min: 0, max: 1, default: 0.3, fmt: fmt.pct },
      { id: 'andolan', label: 'andolan', min: 0, max: 1, default: 0.25, fmt: fmt.pct },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'oct', label: 'octave', min: -1, max: 2, step: 1, mod: true, bipolar: true, default: 1, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 10 },     // bhupali
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-bansuri', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { set: this.knobs() } }));
    this.lvl = this.gain(0);
    this.node.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.ins.notes = { kind: 'note', node: this };
    this.held = [];
    this.seen = { amp: 0, hz: 440, on: 0 };                       // for the picture: how strongly it sounds and on which pitch
    this.node.port.onmessage = ({ data }) => { this.seen = data; };
    this.watch();
  }
  knobs() { const { p } = this; return { breath: p.breath.value, glide: p.meend.value * 0.35, andolan: p.andolan.value, tone: p.tone.value }; }
  apply() {
    this.node.port.postMessage({ set: this.knobs() });
    this.to(this.lvl.gain, this.p.level.value ** 2 * 0.4, 0.05);    // measured: a SEQUENCER tune on it about 2 dB under a DRONE at its default
  }
  // the scale note above hz (for a kan): its scale counted from the rack's KEY
  above(hz) {
    const steps = SCALES[this.p.scale.option] ?? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    const at = ((12 * Math.log2(hz / this.host.home())) % 12 + 12) % 12;
    const next = steps.find(s => s > at + 0.5) ?? steps[0] + 12;
    return hz * 2 ** ((next - at) / 12);
  }
  noteOn(id, hz, at = 0, loud = 1) {
    if (!this.host.running) return false;
    const t = Math.max(at, this.ac.currentTime + 0.003), kan = Math.random() < this.p.kan.value * 0.8 ? this.above(hz) : 0;
    this.node.port.postMessage({ on: { hz, at: t, loud, id, kan } });
    this.held = [...this.held.filter(h => h.id !== id), { id, hz }];
    this.host.noted?.(this.id, true, t);
    return true;
  }
  // letting go of the note it plays goes back to a note still held (a slide down), or stops the breath
  noteOff(id, at = 0) {
    const was = this.held.at(-1);
    if (!this.held.some(h => h.id === id)) return;
    const t = Math.max(at, this.ac.currentTime);
    this.held = this.held.filter(h => h.id !== id);
    const back = this.held.at(-1);
    if (was?.id === id && back) this.node.port.postMessage({ on: { hz: back.hz, at: t, loud: 0.8, id: back.id, kan: 0 } });
    else this.node.port.postMessage({ off: { id, at: t } });
    this.host.noted?.(this.id, false, t);
  }
  allNotesOff() {
    for (const h of this.held) this.host.noted?.(this.id, false, this.ac.currentTime);
    this.held = [];
    this.node.port.postMessage('hush');
  }
}
