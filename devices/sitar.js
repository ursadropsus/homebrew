// SITAR: a long-necked lute played with a wire plectrum, made live in 'hb-sitar' (kit/worklets/sitar.js). One main string plays the notes
// (keyboard, SEQUENCER, ARPEGGIATOR... in its own SCALE); eleven sympathetic strings tuned to that scale ring along by themselves; and
// two chikari strings are struck between the notes, on the rack's clock (CHIKARI: from a stroke now and then to jhala, every 16th).
// PULL is meend, the sitar's way of sliding: a note just above the one ringing is reached by pulling the string sideways, without a
// new pluck, and some notes are plucked on the fret below and pulled up. Letting go of a pulled note lets the string back down.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { SCALES } from './melody.js';

const TARAFS = 11;

export class Sitar extends Device {
  static type = 'sitar';
  static family = 'instrument';
  static params() {
    return [
      { id: 'pull', label: 'pull', min: 0, max: 1, default: 0.4, fmt: fmt.pct },
      { id: 'buzz', label: 'buzz', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'taraf', label: 'sympathetic', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'chikari', label: 'chikari', min: 0, max: 1, default: 0.3, fmt: fmt.pct },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 0.55, fmt: fmt.pct },
      { id: 'oct', label: 'octave', min: -1, max: 1, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 6 },     // yaman
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-sitar', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { set: this.knobs() } }));
    this.lvl = this.gain(0);
    this.node.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.ins.notes = { kind: 'note', node: this };
    this.held = []; this.last = null; this.stroke = 0;
    this.seen = { amp: 0, hz: 220, base: 220, since: 9, chik: [0, 9], tarafs: new Array(TARAFS).fill(0) };     // for the picture
    this.node.port.onmessage = ({ data }) => { this.seen = data; };
    this.unsubs.push(host.onKey(() => this.apply()));
    this.watch();
  }
  steps() { return SCALES[this.p.scale.option] ?? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]; }
  sa() { return this.host.home() * 2 ** this.p.oct.value; }
  // the sympathetic strings: the scale's notes from the Sa an octave up, as many octaves as eleven strings take
  tarafs() {
    const s = this.steps(), up = this.sa() * 2;
    return Array.from({ length: TARAFS }, (_, i) => up * 2 ** ((s[i % s.length] + 12 * Math.floor(i / s.length)) / 12));
  }
  knobs() { const { p } = this; return { sa: this.sa(), tarafs: this.tarafs(), buzz: p.buzz.value, taraf: p.taraf.value, tone: p.tone.value }; }
  apply() {
    this.node.port.postMessage({ set: this.knobs() });
    this.to(this.lvl.gain, this.p.level.value ** 2 * 1.7, 0.05);    // measured: a SEQUENCER tune on it about 2 dB under a DRONE at its default
  }
  // the scale note below hz: the fret a pulled note is plucked on
  below(hz) {
    const s = this.steps(), at = 12 * Math.log2(hz / this.host.home()), o = Math.floor(at / 12), r = at - 12 * o;
    const lower = [...s].reverse().find(x => x < r - 0.5);
    return this.host.home() * 2 ** ((lower != null ? lower + 12 * o : s.at(-1) + 12 * (o - 1)) / 12);
  }
  noteOn(id, hz, at = 0, loud = 1) {
    if (!this.host.running) return false;
    const t = Math.max(at, this.ac.currentTime + 0.003), pull = this.p.pull.value, prev = this.last;
    const ringing = prev && t - prev.at < 1.5, glide = 0.05 + 0.3 * pull;
    const m = { hz, at: t, loud, id, glide }, chain = ringing ? prev.chain : 0;
    // most notes are plucked; a slide is an ornament, and never more than two in a row (the string would fade away under them)
    const may = ringing && pull > 0 && chain < 2;
    if (may && hz > prev.hz * 1.01 && hz < prev.hz * 2 ** (5.5 / 12) && Math.random() < pull * 0.6 / (1 + chain)) m.slide = true;   // pulled from the note ringing
    else if (may && prev.slid && hz < prev.hz && hz >= prev.base * 0.99 && Math.random() < 0.7) { m.slide = true; m.glide = glide * 0.7; }     // let back down the fret it was pulled on
    else if (pull > 0 && Math.random() < pull * 0.4) { m.from = this.below(hz); m.glide = 0.04 + 0.16 * pull; }                     // plucked on the fret below, pulled up
    this.node.port.postMessage({ on: m });
    this.last = { hz, at: t, id, slid: !!m.slide && hz > prev.hz, chain: m.slide ? chain + 1 : 0, base: m.slide ? (prev.slid ? prev.base : prev.hz) : m.from ?? hz };
    this.held = [...this.held.filter(h => h !== id), id];
    this.host.noted?.(this.id, true, t);
    return true;
  }
  noteOff(id, at = 0) {
    if (!this.held.includes(id)) return;
    this.held = this.held.filter(h => h !== id);
    const t = Math.max(at, this.ac.currentTime);
    this.node.port.postMessage({ off: { id, at: t } });
    this.host.noted?.(this.id, false, t);
  }
  allNotesOff() {
    for (const h of this.held) this.host.noted?.(this.id, false, this.ac.currentTime);
    this.held = []; this.last = null;
    this.node.port.postMessage('hush');
  }
  // chikari: strokes on the high drone strings in the gaps between notes, while it is being played (a note in the last two seconds).
  // A little: off-beat 8ths now and then. More: 16ths too. Near the top: jhala, every 16th, the beat struck harder.
  // A stroke that lands on a main-string pluck is left out by the worklet
  step(s, t, dur) {
    const c = this.p.chikari.value;
    if (c <= 0 || !this.last || (t - this.last.at > 2 && !this.held.length)) return;
    const pos = s % 4, jhala = c > 0.75;
    const go = jhala ? true : pos === 2 ? Math.random() < Math.min(1, c * 2.2) : pos % 2 ? Math.random() < Math.max(0, (c - 0.4) * 1.6) : false;
    if (!go) return;
    const force = (jhala ? (pos === 0 ? 1 : 0.6 + 0.4 * (c - 0.75) * 4 * (pos === 2 ? 1 : 0.8)) : 0.75) * (0.85 + 0.15 * Math.random());
    this.node.port.postMessage({ chik: { at: t + Math.random() * 0.004, force } });
  }
}
