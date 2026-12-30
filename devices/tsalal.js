// TSALAL MACHINE by AntiStar Techlogiq: a sequencer the other way round. It plays silence, into whatever runs through it: on the steps where a house is dark,
// for as long as a note plugged into it lasts, or where it gets hungry by itself. The worklet 'hb-tsalal' does all of it; here are its settings, the clock and the key that is held.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

export const BARS = ['1 bar', '2 bars'];
export const GROWS = { off: 0, '4 bars': 4, '8 bars': 8, '16 bars': 16 };      // grows at the END
const bits = (...on) => on.reduce((m, i) => m | 1 << i, 0), street = (id, label, value) => ({ id, label, min: 0, max: 65535, step: 1, default: value, mod: false, fmt: v => `${[...Array(16).keys()].filter(i => v >> i & 1).length} dark` });
const pct = (id, label, value, f = fmt.pct) => ({ id, label, min: 0, max: 1, default: value, fmt: f });

export class Tsalal extends Device {
  static type = 'tsalal';
  static family = 'effect';
  static playable = true;                   // takes notes, but never by itself
  static worklets = ['tsalal'];
  static params() {
    return [
      { id: 'on', label: 'silences', options: ['off', 'on'], default: 1 },
      street('a', 'first street', bits(4, 10, 11)), street('b', 'second street', bits(4, 7, 12, 13, 14)),
      { id: 'bars', label: 'streets', options: BARS, default: 1 },
      { id: 'len', label: 'length', min: 0.1, max: 8, curve: 'log', default: 1, fmt: v => `${v < 1 ? v.toFixed(2) : v.toFixed(1)} step${v === 1 ? '' : 's'}` },
      pct('sink', 'sink', 0, v => (v < 0.02 ? 'cut' : fmt.pct(v))), pct('remains', 'remains', 0, v => (v < 0.01 ? 'nothing' : fmt.pct(v))), pct('chance', 'chance', 1),
      { id: 'own', label: 'its own', min: 0, max: 8, step: 1, mod: true, default: 0, fmt: v => (v ? `${Math.round(v)} a bar` : 'none') },
      pct('hunger', 'hunger', 1, v => (v < 0.1 ? 'quiet moments' : v > 0.9 ? 'the biggest hits' : fmt.pct(v))),
      { id: 'grow', label: 'spreads over', options: Object.keys(GROWS), default: 0 },
      pct('scenery', 'scenery', 0.75),
      { id: 'hang', label: 'reverb', options: ['stops', 'hangs on'], default: 0 },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts); this.held = false; this.notes = new Set(); this.seen = { c: 0, lv: 0, q: 0, eats: [], bar: -1 };
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-tsalal', { numberOfInputs: 2, numberOfOutputs: 2, outputChannelCount: [2, 2], channelCount: 2, channelCountMode: 'explicit', processorOptions: { set: this.knobs() } }));
    this.node.port.onmessage = e => { this.seen = e.data; }; this.ins.in = { kind: 'audio', node: this.node }; this.outs.out = { kind: 'audio', node: this.node };
    // REVERB hangs on: what the channels send to the reverb goes through here as well, by a way of its own, with the same holes in it (host.wanted())
    const to = this.gain(1), from = this.gain(1); to.connect(this.node, 0, 1); this.node.connect(from, 1); this.ins.send = { kind: 'audio', node: to }; this.outs.send = { kind: 'audio', node: from, inner: true };
    this.unsubs.push(p.hang.on(() => { if (!host.quiet) host.rewire?.(); })); this.watch();
  }
  knobs() { const { p } = this; return { ...Object.fromEntries(['on', 'a', 'b', 'len', 'sink', 'remains', 'chance', 'own', 'hunger'].map(k => [k, p[k].value])), bars: p.bars.value + 1, grow: GROWS[p.grow.option] }; }
  get hangs() { return !!this.p.hang.value; }
  say(m) { this.node.port.postMessage(m); }
  apply() { this.say({ set: this.knobs() }); }
  // the key: everything is gone for as long as it is held, and comes back on the next step
  hold(on) { this.held = on; this.say({ hold: on }); }
  // a note is a hole, as long as the note
  noteOn(id, hz, at = 0) { if (!this.p.on.value) return; this.notes.add(id); this.say({ hole: id, at }); }
  noteOff(id, at = 0) { if (this.notes.delete(id)) this.say({ heal: id, at }); }
  allNotesOff() { this.notes.clear(); this.held = false; this.say('hush'); }
  step(s, t, dur) { const late = (this.host.swing?.value ?? 0) * dur * 0.66; this.say({ s, t, dur, late }); }
  // for the light in the place: how closed it is, and how loud what it takes away would be
  dark() { return { c: this.seen.c, lv: this.seen.lv, much: this.p.on.value ? this.p.scenery.value : 0 }; }
}
