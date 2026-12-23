// GLITCHER by Pokko: cheerful glitches that stay in tune with what runs through it. The worklet 'hb-glitch' does all of it; here are its settings, the clock, the rack's scale
// and the news for the place behind the rack (host.glitched → scenes/glitch.js), which glitches at the same moments.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { SCALES } from './melody.js';

// both grow at the END
export const TUNES = ['what it hears', 'the scale'];
export const LOOPS = { '1 bar': 16, '2 bars': 32, '4 bars': 64, never: 0 };      // after how many steps the pattern comes back
export const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const pct = (id, label, value, more) => ({ id, label, min: 0, max: 1, default: value, fmt: fmt.pct, ...more }), SENT = ['on', 'pixels', 'scratch', 'crumbs', 'often', 'crush', 'high', 'echo', 'dry', 'level', 'tune', 'seed'];

export class Glitcher extends Device {
  static type = 'glitch';
  static family = 'effect';
  static params() {
    return [
      { id: 'on', label: 'glitcher', options: ['off', 'on'], default: 1 },
      pct('pixels', 'pixels', 0.5), pct('scratch', 'scratch', 0.35), pct('crumbs', 'crumbs', 0.4),
      pct('often', 'often', 0.5), pct('crush', 'crush', 0.5), pct('high', 'high', 0.5), pct('echo', 'echo', 0.5), pct('dry', 'original', 1),
      { id: 'tune', label: 'notes from', options: TUNES, default: 0 },
      { id: 'loop', label: 'repeats after', options: Object.keys(LOOPS), default: 1 },
      { id: 'seed', label: 'pattern', min: 0, max: 99, step: 1, default: 0, fmt: v => String(Math.round(v)), mod: false },
      pct('scenery', 'scenery', 0.6),
      { id: 'level', label: 'level', min: 0, max: 1.5, default: 1, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts); this.held = false; this.seen = { notes: [], step: -1, sure: 0, loud: 0 }; this.log = [];
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-glitch', { outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit', processorOptions: { set: this.knobs(), scale: this.scale() } }));
    this.node.port.onmessage = ({ data: m }) => {
      if (!m.hits) { this.seen = m; return; }
      for (const [kind, t, note, side, secs, strong] of m.hits) { const h = { kind, t, note, side, secs, strong }; this.log.push(h); host.glitched?.(this, { ...h, much: this.held ? Math.max(0.8, p.scenery.value) : p.scenery.value, held: this.held }); }
      if (this.log.length > 40) this.log.splice(0, 20);
    };
    this.ins.in = { kind: 'audio', node: this.node }; this.outs.out = { kind: 'audio', node: this.node }; this.watch();
  }
  // the notes of the rack's key and scale by name, the most important ones first
  scale() {
    const h = this.host, s = SCALES[h.harmony?.(this.id)?.option] ?? SCALES['minor pent'], root = Math.round(69 + 12 * Math.log2((h.home?.() ?? 220) / 440)), five = s.length > 5 ? [0, 2, 4, 1, 5].map(i => s[i]) : [0, s.length > 3 ? 3 : 1, 1, 2, 4].map(i => s[i] ?? 0);
    return five.map(n => (((root + n) % 12) + 12) % 12);
  }
  knobs() { const { p } = this; return { ...Object.fromEntries(SENT.map(k => [k, p[k].value])), loop: LOOPS[p.loop.option] }; }
  apply() { this.node.port.postMessage({ set: this.knobs() }); }
  hold(on) { this.held = on; this.node.port.postMessage({ hold: on }); }
  // where the beat is: every other step, so SWING (which moves the odd ones) can't shake it
  step(s, t, dur) { if (s % 2) return; this.node.port.postMessage({ s, t, dur }); const now = this.scale(), text = now.join(); if (text !== this.told) { this.told = text; this.node.port.postMessage({ scale: now }); } }
}
