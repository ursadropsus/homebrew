// BASS: one deep voice, made live in 'hb-bass' (kit/worklets/bass.js): a clean sub that nothing touches, and over it a body with a
// ladder filter that opens on every note (SQUELCH) and DRIVE. Notes in by id, like LEAD: noteOn(id, hz, at, loud) / noteOff(id, at).
// A note that starts while another is held slides there (SLIDE); so do tied notes from a SEQUENCER. ACCENT: how much a loud note
// bites. A note that doesn't say how loud it is has no accent.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { SCALES } from './melody.js';

// in the order of VOICES in the worklet; new ones at the END (the param stores the index)
export const SOUNDS = {
  sub: 'deep and round', rubber: 'hollow, opens and shuts', acid: 'a saw that squeals', growl: 'thick, chews on its notes', string: 'a plucked bass string', reed: 'a big woody pipe',
};

export class Bass extends Device {
  static type = 'bass';
  static family = 'instrument';
  static params() {
    return [
      { id: 'sound', label: 'sound', options: Object.keys(SOUNDS), default: 0, detail() { return `${this.option} · ${SOUNDS[this.option]}`; } },
      { id: 'tone', label: 'tone', min: 0, max: 1, default: 0.4, fmt: fmt.pct },
      { id: 'squelch', label: 'squelch', min: 0, max: 1, default: 0.3, fmt: fmt.pct },
      { id: 'drive', label: 'drive', min: 0, max: 1, default: 0.15, fmt: fmt.pct },
      { id: 'sub', label: 'sub', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'length', label: 'length', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'slide', label: 'slide', min: 0, max: 0.6, default: 0.12, fmt: fmt.sec },
      { id: 'accent', label: 'accent', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 1 },
      { id: 'oct', label: 'octave', min: -3, max: 1, step: 1, mod: true, bipolar: true, default: -2, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-bass', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { set: this.knobs() } }));
    this.lvl = this.gain(0);
    this.node.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.ins.notes = { kind: 'note', node: this };
    this.held = [];                                              // [{ id, hz, loud }], the last one sounds
    this.seen = { amp: 0, hz: 55, open: 0 };                     // for the picture
    this.node.port.onmessage = ({ data }) => { this.seen = data; };
    this.watch();
  }
  knobs() { const { p } = this; return Object.fromEntries(['sound', 'tone', 'squelch', 'drive', 'sub', 'length', 'slide', 'accent'].map(k => [k, p[k].value])); }
  apply() {
    this.node.port.postMessage({ set: this.knobs() });
    this.to(this.lvl.gain, this.p.level.value ** 2 * 0.7, 0.05);    // measured: a SEQUENCER tune on it about 6 dB under GROOVE MAKER, 5 over LEAD's rubber
  }
  noteOn(id, hz, at = 0, loud) {
    if (!this.host.running) return false;
    const t = Math.max(at, this.ac.currentTime + 0.003), tie = this.held.length > 0;
    this.held = [...this.held.filter(h => h.id !== id), { id, hz, loud }];
    this.node.port.postMessage({ on: { hz, at: t, loud, tie } });
    this.host.noted?.(this.id, true, t);
    return true;
  }
  noteOff(id, at = 0) {
    const top = this.held.at(-1)?.id === id;
    this.held = this.held.filter(h => h.id !== id);
    if (!top) return;
    const t = Math.max(at, this.ac.currentTime), under = this.held.at(-1);
    if (under) { this.node.port.postMessage({ on: { hz: under.hz, at: t, loud: under.loud, tie: true } }); return; }      // back to the one still held
    this.node.port.postMessage({ off: { at: t } });
    this.host.noted?.(this.id, false, t);
  }
  allNotesOff() {
    if (this.held.length) this.host.noted?.(this.id, false, this.ac.currentTime);
    this.held = [];
    this.node.port.postMessage('hush');
  }
  bite(y) { this.node.port.postMessage({ bite: y }); }           // how high on the velvet the finger is
  vibrato() {}
}
