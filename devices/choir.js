// CHOIR: nine women (fifteen when it's MANY), made live in 'hb-choir' (kit/worklets/choir.js). One note is sung in three parts: HARMONY says what the other two sing,
// found in the scale, so any note you slide to is right. The user picked the sound from three sketches (2026-12-28) and wanted all of them, so VOICES travels from
// one to the next while they sing. One line at a time: a new note while one is held is a slide. WAVER is a setting, so a finger or an LFO can shake them.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { SCALES } from './melody.js';

// grows at the END. What the middle and low part sing under a note
export const HARMONY = { close: 'the next note under it, and a fourth or fifth below: it rubs, as it should', 'one line': 'all the same note', fifths: 'a fifth and an octave below', drone: 'the key, lying under it', octaves: 'one and two octaves below' };
const pct = (id, label, d, f = fmt.pct) => ({ id, label, min: 0, max: 1, default: d, fmt: f }), mod = x => ((x % 12) + 12) % 12;

export class Choir extends Device {
  static type = 'choir';
  static family = 'instrument';
  static worklets = ['choir'];
  bowed = true;                  // a LOOM holds a note for as long as its thread stays up
  static params() {
    return [
      pct('voices', 'voices', .5, v => (v < .03 ? 'breath' : v > .97 ? 'open throats' : Math.abs(v - .5) < .03 ? 'many' : v < .5 ? `breath ${Math.round(100 - v * 200)}%` : `open ${Math.round(v * 200 - 100)}%`)),
      pct('waver', 'waver', .1),
      { id: 'pace', label: 'pace', min: 2.5, max: 9, default: 5.3, fmt: v => v.toFixed(1) + ' a second' },
      pct('mouth', 'mouth', .3, v => (v < .03 ? 'oh' : v > .97 ? 'eh' : fmt.pct(v))),
      pct('flick', 'flick', .5), pct('glide', 'glide', .5),
      { id: 'harmony', label: 'harmony', options: Object.keys(HARMONY), default: 0, detail() { return `${this.option} · ${HARMONY[this.option]}`; } },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: Object.keys(SCALES).indexOf('ritual') },
      { id: 'oct', label: 'octave', min: 0, max: 3, step: 1, mod: true, default: 1, fmt: v => '+' + v },
      pct('level', 'level', .7),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-choir', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { set: this.knobs() } }));
    this.lvl = this.gain(0); this.node.connect(this.lvl); this.outs.out = { kind: 'audio', node: this.lvl }; this.ins.notes = { kind: 'note', node: this };
    this.held = []; this.seen = null; this.node.port.onmessage = ({ data }) => { this.seen = data; }; this.watch();
    this.unsubs.push(p.harmony.on(() => this.again()));
  }
  knobs() { return Object.fromEntries(['voices', 'waver', 'pace', 'mouth', 'flick', 'glide'].map(k => [k, this.p[k].value])); }
  post(m) { this.node.port.postMessage(m); }
  apply() {
    if (!this.lvl) return; this.to(this.lvl.gain, this.p.level.value ** 2 * 2.4, .05);
    if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; if (!this.gone) this.post({ set: this.knobs() }); }); }      // several knobs at once are one message
  }
  // what the three parts sing for a note
  parts(hz) {
    const home = this.host.home(), semi = Math.round(12 * Math.log2(hz / home)), down = n => hz * 2 ** (-n / 12), steps = SCALES[this.p.scale.option], list = steps?.length > 2 ? steps : SCALES.minor, inside = n => list.includes(mod(semi - n)), first = (...ns) => ns.find(inside) ?? ns[0];
    switch (this.p.harmony.option) {
      case 'one line': return [hz, hz, hz]; case 'fifths': return [hz, down(7), down(12)]; case 'octaves': return [hz, down(12), down(24)];
      case 'drone': { const low = mod(semi) || 12; return [hz, down(first(5, 7, 4, 3)), down(low < 5 ? low + 12 : low)]; }
      default: return [hz, down(first(2, 3, 4, 5)), down(first(5, 7, 8, 6, 9))];
    }
  }
  sing(q, t, tie) { this.post({ on: { hz: (this.sung = this.parts(q.hz)), at: t, loud: q.loud ?? 1, tie } }); }
  again() { const q = this.held.at(-1); if (q) this.sing(q, this.ac.currentTime, true); }
  noteOn(id, hz, at = 0, loud) {
    if (!this.host.running) return false; const t = Math.max(at, this.ac.currentTime + .003), tie = !!this.held.length; this.held = [...this.held.filter(h => h.id !== id), { id, hz, loud }];
    this.sing(this.held.at(-1), t, tie); this.host.noted?.(this.id, true, t); return true;
  }
  noteOff(id, at = 0) {
    const top = this.held.at(-1)?.id === id; this.held = this.held.filter(h => h.id !== id); if (!top) return; const t = Math.max(at, this.ac.currentTime);
    if (this.held.length) this.sing(this.held.at(-1), t, true); else { this.post({ off: { at: t } }); this.host.noted?.(this.id, false, t); }
  }
  allNotesOff() { if (this.held.length) this.host.noted?.(this.id, false, this.ac.currentTime); this.held = []; this.post('hush'); }
  // for a place that listens to it (scenes/museum/chorus.js): who sings how loud, how high the three parts are. null = nobody
  chorus() { const s = this.seen; return s && this.sung && s.amp.some(v => v > .01) ? { amp: s.amp, bend: s.bend, hz: this.sung, waver: s.waver, voices: s.voices, open: s.open } : null; }
  vibrato() {}
  dispose() { this.gone = true; super.dispose(); }
}
