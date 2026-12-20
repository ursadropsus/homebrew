// ORCHESTRA: sections of players on a stage, a hall around them, and a conductor. Every section is a small instrument of its own with its own
// NOTES and OUT sockets: to the studio it is `orchestra1:high` (see `parts` in studio.js). A section whose OUT is plugged in somewhere leaves
// the hall and the main OUT. Needs the 'hb-players' worklet. New sections go at the END of SECTIONS: the param `keys` stores their place.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { SCALES } from './melody.js';

// low, high: what they can play (Hz); seat: [where they sit, how wide] -1..1; peaks: what the wood does [Hz, narrow, dB]; vibrato: [times a second, cents];
// ring: how long a plucked string sounds (s at 220 Hz)
export const INSTRUMENTS = {
  violin: { low: 196, high: 3600, seat: [-0.5, 0.36], floor: 170, tone: 3300, vibrato: [5.9, 17], gain: 0.9, pluck: 1.5, ring: 0.55, rasp: 1, peaks: [[280, 4, 4], [460, 5, 5], [560, 5, 3], [1100, 1.4, -4], [2700, 1.1, 5]] },
  viola: { low: 130.8, high: 1400, seat: [-0.08, 0.16], floor: 115, tone: 2600, vibrato: [5.5, 17], gain: 0.95, pluck: 1.5, ring: 0.7, rasp: 0.9, peaks: [[225, 4, 4], [360, 5, 4], [620, 4, 3], [1100, 1.4, -2], [2000, 1.1, 5]] },
  cello: { low: 65.4, high: 1050, seat: [0.4, 0.22], floor: 56, tone: 2000, vibrato: [5.2, 16], gain: 1, pluck: 1.5, ring: 1.1, rasp: 0.8, peaks: [[102, 4, 3], [185, 4, 4], [260, 4, 3], [600, 1.4, -3], [1400, 1, 5]] },
  bass: { low: 30.8, high: 400, seat: [0.72, 0.16], floor: 28, tone: 1100, vibrato: [4.8, 10], gain: 0.9, pluck: 1.7, ring: 1.5, rasp: 0.7, peaks: [[62, 3, 3], [105, 3, 4], [400, 1.4, -2], [900, 1.1, 4]] },
};
const NAMES = Object.keys(INSTRUMENTS);
// who: who plays a note, from its pitch · everyone: how the section joins in when all play together
export const SECTIONS = {
  high: { label: 'high strings', of: ['violin', 'viola'], players: 12, oct: 1, who: hz => (hz >= 196 ? 'violin' : 'viola') },
  low: { label: 'low strings', of: ['cello', 'bass'], players: 10, oct: -1, who: hz => (hz >= 82 ? 'cello' : 'bass'), lowest: true },
};
export const WAYS = ['long', 'short', 'plucked', 'trembling'];      // grows at the END
const PARTS = Object.keys(SECTIONS), octave = v => (v > 0 ? '+' : '') + v;

// one section: takes notes like any instrument
class Section extends Device {
  many = true;                   // every note has players of its own (MARBLES asks)
  constructor(host, p, name, id) {
    super(host, p);
    Object.assign(this, { id, name, q: SECTIONS[name], held: [], notes: [] });      // notes: for the picture, { ins, hz, how, t, end }
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-players', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { instruments: Object.values(INSTRUMENTS) } }));
    this.node.port.onmessage = () => console.warn('ORCHESTRA: the sound broke and was reset');
    this.lvl = this.gain(0);
    this.home = this.gain(1);                                    // to the hall and the main OUT, unless it's plugged in somewhere
    this.node.connect(this.lvl).connect(this.home);
    this.meter = this.ac.createAnalyser(); this.meter.fftSize = 512; this.lvl.connect(this.meter);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.ins.notes = { kind: 'note', node: this };
    this.watch([p.level, p.vib, p.tone, p.conduct]);
  }
  apply() {
    const { p } = this, set = this.node.parameters;
    this.to(this.lvl.gain, p.level.value ** 2 * 1.5, 0.04);
    this.to(set.get('dyn'), p.conduct.value, 0.03); this.to(set.get('vib'), p.vib.value, 0.03); this.to(set.get('tone'), p.tone.value, 0.03);
  }
  // notes nobody here can play move by octaves until somebody can
  fit(hz) { const low = Math.min(...this.q.of.map(n => INSTRUMENTS[n].low)), high = Math.max(...this.q.of.map(n => INSTRUMENTS[n].high)); while (hz < low * 0.98) hz *= 2; while (hz > high * 1.02) hz /= 2; return hz; }
  noteOn(id, hz, at = 0, loud = 1) {
    if (!this.host.running) return false;
    const { p } = this, t = Math.max(at, this.ac.currentTime + 0.003), how = p.how.value, f = this.fit(hz), who = this.q.who(f);
    if (this.held.some(h => h.id === id)) this.noteOff(id, t);
    this.held.push({ id, hz });
    // several notes: the players share them out
    const n = Math.max(Math.min(2, p.players.value), Math.ceil(p.players.value / this.held.length));
    this.node.port.postMessage({ on: id, at: t, hz: f, ins: NAMES.indexOf(who), how, n, loud: 0.15 + 0.85 * loud ** 1.4, bow: p.bow.value });
    this.notes.push({ id, ins: who, hz: f, how, loud, t, end: how === 1 ? t + 0.18 : how === 2 ? t + 0.25 : Infinity });
    if (this.notes.length > 40) this.notes.shift();
    this.host.noted?.(this.id, true, t);
    return true;
  }
  noteOff(id, at = 0) {
    if (!this.held.some(h => h.id === id)) return;
    const t = Math.max(at, this.ac.currentTime);
    this.held = this.held.filter(h => h.id !== id);
    this.node.port.postMessage({ off: id, at: t });
    for (const q of this.notes) if (q.id === id && q.end === Infinity) q.end = t;
    if (!this.held.length) this.host.noted?.(this.id, false, t);
  }
  allNotesOff() {
    if (this.held.length) this.host.noted?.(this.id, false, this.ac.currentTime);
    this.held = []; this.notes = [];
    this.node.port.postMessage({ still: 1 });
  }
  vibrato() {}
  leave(out) { this.to(this.home.gain, out ? 0 : 1, 0.015); }
}

export class Orchestra extends Device {
  static type = 'orchestra';
  static family = 'instrument';
  static parts = SECTIONS;
  static params() {
    return [
      { id: 'conduct', label: 'conductor', min: 0, max: 1, default: 0.6, fmt: v => ['very soft', 'soft', 'medium', 'loud', 'very loud'][Math.min(4, Math.floor(v * 5))] + ' · ' + fmt.pct(v) },
      { id: 'hall', label: 'hall', min: 0, max: 1, default: 0.45, fmt: fmt.pct },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 4 },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
      { id: 'keys', label: 'keyboard plays', options: ['everyone', ...PARTS.map(k => SECTIONS[k].label)], default: 0, mod: false },
      ...PARTS.flatMap(k => { const { label, players, oct } = SECTIONS[k]; return [
        { id: k + 'How', label: `${label} how`, options: WAYS, mod: true, default: 0 },
        { id: k + 'Players', label: `${label} players`, min: 1, max: 12, step: 1, mod: true, default: players, fmt: v => (v === 1 ? 'solo' : v + ' players') },
        { id: k + 'Bow', label: `${label} bow`, min: 0, max: 1, default: 0.5, fmt: v => (v < 0.35 ? 'soft' : v > 0.65 ? 'hard' : 'medium') + ' · ' + fmt.pct(v) },
        { id: k + 'Vib', label: `${label} vibrato`, min: 0, max: 1, default: 0.5, fmt: fmt.pct },
        { id: k + 'Tone', label: `${label} brightness`, min: 0, max: 1, default: 0.5, fmt: fmt.pct },
        { id: k + 'Oct', label: `${label} octave`, min: -2, max: 3, step: 1, mod: true, bipolar: true, default: oct, fmt: octave },
        { id: k + 'Level', label: `${label} level`, min: 0, max: 1, default: 0.75, fmt: fmt.pct },
      ]; }),
    ];
  }
  // a section's own settings, by their short names
  static partParams(p, k) { return { how: p[k + 'How'], players: p[k + 'Players'], bow: p[k + 'Bow'], vib: p[k + 'Vib'], tone: p[k + 'Tone'], oct: p[k + 'Oct'], level: p[k + 'Level'], scale: p.scale, conduct: p.conduct }; }
  // which part the keyboard plays: its name, or null = everyone
  static picked(p) { return PARTS[p.keys.base - 1] ?? null; }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.many = true;
    this.stage = this.gain(1); this.dry = this.gain(1); this.wet = this.gain(0); this.lvl = this.gain(0);
    const hall = this.ac.createConvolver(); hall.normalize = false; hall.buffer = room(this.ac);
    this.stage.connect(this.dry).connect(this.lvl);
    this.stage.connect(hall).connect(this.wet).connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.ins.notes = { kind: 'note', node: this };
    this.held = [];                       // notes for everyone
    this.parts = {};
    this.watch([p.hall, p.level]);
  }
  ready() {                               // its id is known only now
    for (const k of PARTS) { const s = (this.parts[k] = new Section(this.host, Orchestra.partParams(this.p, k), k, `${this.id}:${k}`)); s.home.connect(this.stage); }
  }
  apply() {
    const { hall, level } = this.p;
    this.to(this.lvl.gain, level.value ** 2 * 1.1, 0.04);
    this.to(this.wet.gain, hall.value ** 1.5 * 1.5, 0.05); this.to(this.dry.gain, 1 - 0.45 * hall.value, 0.05);
  }
  // which sections have a cable of their own in OUT
  split(out) { for (const k of PARTS) this.parts[k]?.leave(out.has(k)); }
  each(f) { for (const k of PARTS) if (this.parts[k]) f(this.parts[k], SECTIONS[k]); }
  // everyone: each section in its own octave, the low ones only the lowest note
  noteOn(id, hz, at = 0, loud = 1) {
    if (!this.host.running) return false;
    this.held = [...this.held.filter(h => h.id !== id), { id, hz, loud }];
    this.each((s, q) => { if (q.lowest) this.ground(s, at); else s.noteOn('all:' + id, hz * 2 ** s.p.oct.value, at, loud); });
    return true;
  }
  noteOff(id, at = 0) {
    this.held = this.held.filter(h => h.id !== id);
    this.each((s, q) => { if (q.lowest) this.ground(s, at); else s.noteOff('all:' + id, at); });
  }
  ground(s, at) {
    const low = this.held.reduce((a, b) => (a && a.hz <= b.hz ? a : b), null), was = s.ground;
    if (low && was && was.id === low.id && was.hz === low.hz && this.held.length > 1) return;
    if (was) s.noteOff('all', at);
    s.ground = low;
    if (low) s.noteOn('all', low.hz * 2 ** s.p.oct.value, at, low.loud);
  }
  allNotesOff() { this.held = []; this.each(s => { s.ground = null; s.allNotesOff(); }); }
  vibrato() {}
  dispose() { this.each(s => s.dispose()); super.dispose(); }
}

// a wooden hall, worked out once: a few first reflections, then a tail that gets darker as it fades
const rooms = new WeakMap();
export function room(ac) {
  if (rooms.has(ac)) return rooms.get(ac);
  const rate = ac.sampleRate, long = 2.6, b = ac.createBuffer(2, Math.round(rate * long), rate); let seed = 5;
  const dice = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2147483648 - 1;
  for (let c = 0; c < 2; c++) {
    const x = b.getChannelData(c); let y = 0, z = 0, e = 0;
    for (let i = Math.round(rate * 0.022); i < x.length; i++) { const t = i / rate, dark = 0.5 * Math.exp(-t * 1.5) + 0.07; y += (dice() - y) * dark; z += (y - z) * 0.012; x[i] = (y - z) * Math.exp(-t * 6.9 / 2.1) * Math.min(1, (t - 0.022) / 0.05) / Math.sqrt(dark); e += x[i] ** 2; }
    for (let i = 0; i < x.length; i++) x[i] *= 0.55 / Math.sqrt(e);
    for (const [ms, g] of c ? [[13, 0.2], [21, -0.16], [34, 0.13], [47, 0.1], [63, -0.08]] : [[11, 0.2], [24, 0.15], [31, -0.13], [51, 0.1], [59, 0.08]]) x[Math.round(ms * rate / 1000)] += g * 0.5;
  }
  rooms.set(ac, b);
  return b;
}
