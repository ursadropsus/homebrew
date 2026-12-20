// ORCHESTRA: sections of players on a stage, a hall around them, and a conductor. Every section is a small instrument of its own with its own
// NOTES and OUT sockets: to the studio it is `orchestra1:high` (see `parts` in studio.js). A section whose OUT is plugged in somewhere leaves
// the hall and the main OUT. Needs the 'hb-players' worklet. New sections go at the END of SECTIONS: the param `keys` stores their place.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { SCALES, keyOf } from './melody.js';

// low, high: what they can play (Hz); seat: [where they sit, how wide] -1..1; peaks: what the wood does [Hz, narrow, dB]; vibrato: [times a second, cents];
// ring: how long a plucked string sounds (s at 220 Hz)
export const INSTRUMENTS = {
  violin: { low: 196, high: 3600, seat: [-0.5, 0.36], floor: 170, tone: 3300, vibrato: [5.9, 17], gain: 0.9, pluck: 1.5, ring: 0.55, rasp: 1, peaks: [[280, 4, 4], [460, 5, 5], [560, 5, 3], [1100, 1.4, -4], [2700, 1.1, 5]] },
  viola: { low: 130.8, high: 1400, seat: [-0.08, 0.16], floor: 115, tone: 2600, vibrato: [5.5, 17], gain: 0.95, pluck: 1.5, ring: 0.7, rasp: 0.9, peaks: [[225, 4, 4], [360, 5, 4], [620, 4, 3], [1100, 1.4, -2], [2000, 1.1, 5]] },
  cello: { low: 65.4, high: 1050, seat: [0.4, 0.22], floor: 56, tone: 2000, vibrato: [5.2, 16], gain: 1, pluck: 1.5, ring: 1.1, rasp: 0.8, peaks: [[102, 4, 3], [185, 4, 4], [260, 4, 3], [600, 1.4, -3], [1400, 1, 5]] },
  bass: { low: 30.8, high: 400, seat: [0.72, 0.16], floor: 28, tone: 1100, vibrato: [4.8, 10], gain: 0.9, pluck: 1.7, ring: 1.5, rasp: 0.7, peaks: [[62, 3, 3], [105, 3, 4], [400, 1.4, -2], [900, 1.1, 4]] },
};
// ---------- what is struck: modes = [times the pitch, loudness, seconds it fades (T60), seconds it takes to come up] ----------
// fixed: it has its own pitch; ref: the pitch its times are for; tone: how hard its sticks are (Hz); noise: [loudness, seconds, from Hz, to Hz]; rolls: hits a second
const metal = (n, top, low, high, rise, seed) => { const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647; return Array.from({ length: n }, (_, i) => { const r = 1 + (top - 1) * ((i + dice() * 0.8) / n) ** 1.5; return [r, (0.5 + dice()) / r ** 0.35, low + (high - low) * (i / n) ** 0.6, rise(i / n)]; }); };
const plain = { floor: 25, peaks: [] };
Object.assign(INSTRUMENTS, {
  timpani: { low: 65, high: 270, seat: [0.32, 0.1], gain: 1.05, tone: 420, ref: 110, rolls: 13, noise: [0.5, 0.06, 60, 900], modes: [[0.85, 0.55, 0.3], [1, 1, 2.6], [1.5, 0.62, 1.9], [1.99, 0.42, 1.4], [2.44, 0.25, 1], [2.89, 0.17, 0.8]], ...plain },
  bells: { low: 255, high: 710, seat: [-0.25, 0.12], gain: 0.52, tone: 2600, ref: 440, rolls: 9, modes: [[0.62, 0.1, 6], [1.21, 0.3, 5.5], [2, 1, 5], [2.99, 0.8, 4], [4.17, 0.55, 2.8], [5.56, 0.35, 1.9], [7.14, 0.2, 1.2]], ...plain },
  bassdrum: { fixed: 43, seat: [0.5, 0.1], gain: 1.5, tone: 190, rolls: 12, noise: [0.7, 0.05, 40, 500], modes: [[1, 1, 1.3], [1.59, 0.6, 0.8], [2.14, 0.45, 0.55], [2.65, 0.3, 0.45], [3.16, 0.2, 0.35], [4.2, 0.12, 0.25]], ...plain },
  cymbals: { fixed: 310, seat: [0.42, 0.35], gain: 0.18, tone: 5200, rolls: 15, noise: [2.2, 1.5, 3500, 9500], modes: metal(64, 34, 3.6, 1.6, u => 0.002 + 0.02 * u, 11), ...plain },
  gong: { fixed: 66, seat: [0.6, 0.3], gain: 0.23, tone: 1200, rolls: 11, modes: metal(60, 42, 13, 3.5, u => 0.012 + 0.5 * u ** 0.7, 77), ...plain },
  harp: { low: 32, high: 3200, seat: [-0.72, 0.1], harp: 0.8, floor: 30, tone: 4000, vibrato: [5, 0], gain: 1, pluck: 2, ring: 4, rasp: 0, rolls: 11, peaks: [[190, 2, 3], [420, 2, 2], [2400, 1, -3]] },
  celesta: { low: 255, high: 4300, seat: [-0.6, 0.08], gain: 1.1, tone: 2600, ref: 523, rolls: 11, noise: [0.12, 0.012, 300, 2500], modes: [[1, 1, 2.2], [2.01, 0.1, 1.2], [3.98, 0.16, 0.5], [9.9, 0.07, 0.15]], ...plain },
  glockenspiel: { low: 780, high: 4300, seat: [-0.45, 0.08], gain: 0.7, tone: 7000, ref: 1568, rolls: 12, modes: [[1, 1, 3.2], [2.756, 0.42, 1.2], [5.404, 0.3, 0.5], [8.933, 0.12, 0.2]], ...plain },
});
const NAMES = Object.keys(INSTRUMENTS);
// The same seven knobs mean a little different things for `struck` sections: PLAYERS picks who plays (of, or everyone by pitch), VIBRATO is how long it rings.
// who: who plays a note, from its pitch · everyone: how the section joins in when all play together
export const SECTIONS = {
  high: { label: 'high strings', of: ['violin', 'viola'], players: 12, oct: 1, who: hz => (hz >= 196 ? 'violin' : 'viola') },
  low: { label: 'low strings', of: ['cello', 'bass'], players: 10, oct: -1, who: hz => (hz >= 82 ? 'cello' : 'bass'), lowest: true },
  perc: { label: 'percussion', struck: true, of: ['timpani', 'bells', 'bassdrum', 'cymbals', 'gong'], names: ['timpani', 'tubular bells', 'bass drum', 'cymbals', 'gong', 'by pitch'], players: 5, oct: -1, lowest: true, late: true,
    ways: ['ringing', 'short', 'double', 'roll'], who: hz => (hz < 50 ? 'gong' : hz < 80 ? 'bassdrum' : hz < 258 ? 'timpani' : hz < 1000 ? 'bells' : 'cymbals') },
  harp: { label: 'harp and keys', struck: true, of: ['harp', 'celesta', 'glockenspiel'], names: ['harp', 'celesta', 'glockenspiel', 'by pitch'], players: 0, oct: 1, late: true,
    ways: ['ringing', 'short', 'sweep', 'trembling'], who: hz => (hz < 520 ? 'harp' : hz < 1400 ? 'celesta' : 'glockenspiel') },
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
    this.hand = null;                                            // who was clicked on the stage: they play that note, whatever the knob says
    this.watch([p.level, p.vib, p.tone, p.conduct]);
  }
  apply() {
    const { p } = this, set = this.node.parameters;
    this.to(this.lvl.gain, p.level.value ** 2 * 1.5, 0.04);
    this.to(set.get('dyn'), p.conduct.value, 0.03); this.to(set.get('vib'), p.vib.value, 0.03); this.to(set.get('tone'), p.tone.value, 0.03);
  }
  // notes nobody here can play move by octaves until somebody can
  fit(hz, of = this.q.of) { const low = Math.min(...of.map(n => INSTRUMENTS[n].low ?? 0)), high = Math.max(...of.map(n => INSTRUMENTS[n].high ?? 1e5)); while (hz < low * 0.98) hz *= 2; while (hz > high * 1.02) hz /= 2; return hz; }
  noteOn(id, hz, at = 0, loud = 1) {
    if (!this.host.running) return false;
    const { p } = this, t = Math.max(at, this.ac.currentTime + 0.003), how = p.how.value;
    if (this.q.struck) return this.strike(id, hz, t, how, loud);
    const f = this.fit(hz), who = this.q.who(f);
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
  strike(id, hz, t, how, loud) {
    const { p, q } = this, who = (id === 'click' && this.hand) || (q.of[p.players.value] ?? q.who(hz)), f = this.fit(hz, [who]), ROLL = 3;
    if (this.held.some(h => h.id === id)) this.noteOff(id, t);
    this.held.push({ id, hz });
    const hit = (at, hz, loud, how) => {
      this.node.port.postMessage({ on: id, at, hz, ins: NAMES.indexOf(who), how, n: 1, loud: 0.15 + 0.85 * loud ** 1.4, bow: p.bow.value, ring: p.vib.value });
      this.notes.push({ id, ins: who, hz, how, loud, t: at, end: how === ROLL ? Infinity : at + 0.22 });
    };
    if (how === 2 && q.ways[2] === 'double') { hit(t, f, loud * 0.45, 0); hit(t + 0.045, f, loud, 0); }
    else if (how === 2) this.run(f).forEach((hz, i) => hit(t + i * 0.055, hz, loud * (0.75 + 0.03 * i), 0));
    else hit(t, f, loud, how);
    if (this.notes.length > 40) this.notes.splice(0, this.notes.length - 40);
    this.host.noted?.(this.id, true, t);
    return true;
  }
  // eight notes up the scale
  run(hz) {
    const s = SCALES[this.p.scale.option];
    if (!s) return [0, 2, 4, 7, 9, 12, 14, 16].map(n => hz * 2 ** (n / 12));
    const K = keyOf(this.host.home(), this.p); let d = -6 * s.length; while (d < 9 * s.length && K.degreeHz(d) < hz * 0.99) d++;
    return Array.from({ length: 8 }, (_, i) => hz * K.degreeHz(d + i) / K.degreeHz(d)).filter(x => x < 4300);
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
      ...PARTS.flatMap(k => { const { label, players, oct, struck, names, ways, late } = SECTIONS[k]; return [
        { id: k + 'How', label: `${label} how`, options: ways ?? WAYS, mod: true, default: 0 },
        struck ? { id: k + 'Players', label: `${label} who`, options: names, mod: true, default: players } : { id: k + 'Players', label: `${label} players`, min: 1, max: 12, step: 1, mod: true, default: players, fmt: v => (v === 1 ? 'solo' : v + ' players') },
        { id: k + 'Bow', label: `${label} ${struck ? 'touch' : 'bow'}`, min: 0, max: 1, default: 0.5, fmt: v => (v < 0.35 ? 'soft' : v > 0.65 ? 'hard' : 'medium') + ' · ' + fmt.pct(v) },
        { id: k + 'Vib', label: `${label} ${struck ? 'ring' : 'vibrato'}`, min: 0, max: 1, default: 0.5, fmt: fmt.pct },
        { id: k + 'Tone', label: `${label} brightness`, min: 0, max: 1, default: 0.5, fmt: fmt.pct },
        { id: k + 'Oct', label: `${label} octave`, min: -2, max: 3, step: 1, mod: true, bipolar: true, default: oct, fmt: octave },
        { id: k + 'Level', label: `${label} level`, min: 0, max: 1, default: 0.75, fmt: fmt.pct },
        // sections that came later are out by default, so that older racks sound as they did (a new module has them in: FRESH in studio.js)
        { id: k + 'Join', label: `${label} with everyone`, options: ['off', 'on'], default: late ? 0 : 1 },
      ]; }),
    ];
  }
  // a section's own settings, by their short names
  static partParams(p, k) { return { how: p[k + 'How'], players: p[k + 'Players'], bow: p[k + 'Bow'], vib: p[k + 'Vib'], tone: p[k + 'Tone'], oct: p[k + 'Oct'], level: p[k + 'Level'], join: p[k + 'Join'], scale: p.scale, conduct: p.conduct }; }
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
    this.each((s, q) => { if (!s.p.join.value) return; if (q.lowest) this.ground(s, at); else s.noteOn('all:' + id, hz * 2 ** s.p.oct.value, at, loud); });
    return true;
  }
  noteOff(id, at = 0) {
    this.held = this.held.filter(h => h.id !== id);
    this.each((s, q) => { if (q.lowest) this.ground(s, at); else s.noteOff('all:' + id, at); });
  }
  ground(s, at) {
    const low = s.p.join.value ? this.held.reduce((a, b) => (a && a.hz <= b.hz ? a : b), null) : null, was = s.ground;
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
