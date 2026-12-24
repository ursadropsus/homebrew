// ACOUSTIC GUITAR: a nylon or a steel string guitar, from recordings of every string (kit/worklets/guitar.js plays them). It has no riffs of its own: whatever sends
// it notes plays it. This file is the two hands. The left one finds where on the neck a note or a chord is played (`place`, `shapeOf`): three notes or more at
// once are a chord, and CHORDS AS makes a guitarist's grip of it, over as many strings as go. The right one is RIGHT HAND: it strums a chord as it comes,
// or picks it through for as long as it's held, on the rack's beat. Each string is one voice: a new note on it stops the last, the others ring on.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { recordGuitar } from '../kit/recordings.js';
import { SCALES } from './melody.js';
import { chordOf } from './harmony.js';

export const OPEN = [40, 45, 50, 55, 59, 64], KINDS = ['nylon', 'steel'], FRETS = 19;      // the open strings from the low E, as note numbers
// the maps below grow at the END (params store the index)
// what the right hand does with a chord that is held, a place per 8th or 16th: T the lowest string, t the next one, 1 2 3 the three highest from below; D a strum down, U up.
// [who, how loud] · null = the chord is strummed when it comes, and that's it
export const HANDS = {
  'each chord': null,
  strumming: [['D', 0.92], 0, ['D', 0.7], ['U', 0.5], 0, ['U', 0.55], ['D', 0.8], ['U', 0.5]],
  rolling: [['T', 0.8], ['1', 0.55], ['2', 0.55], ['3', 0.62], ['t', 0.7], ['3', 0.55], ['2', 0.55], ['1', 0.55]],
  'thumb & fingers': [['T3', 0.8], 0, ['t', 0.66], ['2', 0.6], ['T', 0.74], ['3', 0.62], ['t', 0.66], ['1', 0.58]],
  tremolo: [['T', 0.8], ['3', 0.5], ['3', 0.54], ['3', 0.58], ['t', 0.7], ['3', 0.5], ['3', 0.54], ['3', 0.58]],
  waltz: [['T', 0.82], 0, ['123', 0.55], 0, ['123', 0.5], 0],
};
export const RATES = { '1/8': 2, '1/16': 1 };       // in steps of the rack
const mod = (a, n) => ((a % n) + n) % n, pc = m => mod(m, 12), midi = hz => 69 + 12 * Math.log2(hz / 440), hz = m => 440 * 2 ** ((m - 69) / 12), MUTED = -1, PLAIN = 0.74;
const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// which note of a chord is its root: the one that has a fifth and a third above it; the lowest note counts a little
export function rootOf(notes) {
  const pcs = [...new Set(notes.map(m => pc(Math.round(m))))], low = pc(Math.round(Math.min(...notes))), has = (r, n) => pcs.includes(pc(r + n));
  const worth = r => (has(r, 7) ? 3 : 0) + (has(r, 4) || has(r, 3) ? 2 : 0) + (has(r, 10) || has(r, 11) ? 1 : 0) + (r === low ? 1.2 : 0); return pcs.reduce((a, b) => (worth(b) > worth(a) ? b : a));
}
export function nameOf(notes) {
  const r = rootOf(notes), pcs = new Set(notes.map(m => pc(Math.round(m) - r))), has = n => pcs.has(n), minor = has(3) && !has(4);
  const seventh = has(11) ? 'maj7' : has(10) ? '7' : has(9) && !has(8) ? '6' : '', third = has(4) || minor;
  return NOTES[r] + (has(6) && minor && !has(7) ? 'dim' : minor ? 'm' : '') + seventh + (third && has(2) ? (seventh ? '/9' : 'add9') : !third && has(5) ? 'sus4' : !third && has(2) ? 'sus2' : !third ? '5' : '');
}
// a chord as a grip: a fret for each string, MUTED = not played. notes: note numbers; hand: where the left hand is now. Every grip a hand can hold is tried
const grips = new Map();
export function shapeOf(notes, hand = 0) {
  const pcs = [...new Set(notes.map(m => pc(Math.round(m))))].slice(0, 6), root = rootOf(notes), mean = Math.max(48, Math.min(72, notes.reduce((a, b) => a + b, 0) / notes.length)), key = `${pcs.sort((a, b) => a - b)}|${root}|${Math.round(mean / 2)}|${Math.round(hand / 3)}`;
  if (grips.has(key)) return grips.get(key);
  let best = null, top = -Infinity; const grip = Array(6).fill(MUTED);
  for (let p = 1; p <= 12; p++) {
    const may = OPEN.map(o => { const out = []; if (p < 6 && pcs.includes(pc(o))) out.push(0); for (let f = p; f < p + 4; f++) if (pcs.includes(pc(o + f))) out.push(f); return out; });
    const look = (s, begun) => {
      if (s === 6) {
        const on = grip.map((f, i) => [f, i]).filter(([f]) => f >= 0); if (on.length < Math.min(4, pcs.length)) return; const down = on.map(([f]) => f).filter(f => f > 0), lowest = Math.min(...down, 99), high = Math.max(...down, 0), open = on.length - down.length;
        const across = down.filter(f => f === lowest).length, fingers = down.length - (across > 1 && !open ? across - 1 : 0); if (fingers > 4) return;
        const heard = new Set(on.map(([f, i]) => pc(OPEN[i] + f))), third = on.filter(([f, i]) => [3, 4].includes(pc(OPEN[i] + f - root))).length, middle = on.reduce((a, [f, i]) => a + OPEN[i] + f, 0) / on.length, at = down.length ? lowest : 0;
        const worth = on.length - 7 * (pcs.length - heard.size) - 0.45 * fingers - 0.6 * (down.length ? high - lowest : 0) - 0.12 * at + 0.25 * open - 0.5 * Math.max(0, third - 1) - 0.13 * Math.abs(middle - mean) - 0.06 * Math.abs(at - hand);
        if (worth > top) { top = worth; best = [...grip]; } return;
      }
      if (!begun) { grip[s] = MUTED; if (s < 3) look(s + 1, false); for (const f of may[s]) if (pc(OPEN[s] + f) === root) { grip[s] = f; look(s + 1, true); } }
      else for (const f of may[s]) { grip[s] = f; look(s + 1, true); }
      grip[s] = MUTED; if (begun && s === 5) look(6, true);
    };
    look(0, false);
  }
  if (grips.size > 400) grips.clear(); grips.set(key, best); return best;
}

export class AcousticGuitar extends Device {
  static type = 'guitar';
  static family = 'instrument';
  static worklets = ['guitar'];
  many = true;                   // takes whole chords
  static params() {
    return [
      { id: 'kind', label: 'strings', options: KINDS, default: 0 },
      { id: 'hand', label: 'right hand', options: Object.keys(HANDS), mod: true, default: 0 },
      { id: 'rate', label: 'step', options: Object.keys(RATES), mod: true, default: 0 },
      { id: 'grip', label: 'chords as', options: ['the notes sent', 'guitar grips'], default: 1 },
      { id: 'strum', label: 'strum', min: 0, max: 0.06, default: 0.012, fmt: v => (v < 0.0005 ? 'all at once' : Math.round(v * 1000) + ' ms a string') },
      { id: 'pick', label: 'pick at', min: 0, max: 1, default: 0.5, fmt: v => (v < 0.45 ? 'the neck ' + fmt.pct(1 - v * 2) : v > 0.55 ? 'the bridge ' + fmt.pct(v * 2 - 1) : 'the hole') },
      { id: 'mute', label: 'palm mute', min: 0, max: 1, default: 0, fmt: fmt.pct },
      { id: 'ring', label: 'ring on', min: 0, max: 1, default: 0.5, fmt: v => (v > 0.985 ? 'until it fades' : fmt.pct(v)) },
      { id: 'body', label: 'body', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'room', label: 'room', min: 0, max: 1, default: 0.3, fmt: fmt.pct },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 4 },     // minor
      { id: 'oct', label: 'octave', min: -2, max: 2, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-guitar', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { kind: p.kind.option, set: this.knobs() } }));
    this.lvl = this.gain(0); this.node.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl }; this.ins.notes = { kind: 'note', node: this };
    this.held = new Map();         // note id → { m: its note number, say: the strings it sounds on }
    this.fresh = [];               // notes that came in just now: those that come together are a chord
    this.lines = OPEN.map(() => ({ n: 0, m: 0, at: -9, by: null }));      // what each string plays: number, note, since when, for whom
    this.count = 0; this.at = 0; this.shape = null; this.called = ''; this.beat = null; this.timers = new Set();
    this.seen = OPEN.map(() => [0, 0, 9, 0]); this.log = [];      // for the picture: the strings as they are, and strums
    this.node.port.onmessage = ({ data }) => { this.seen = data; };
    this.loading = true; this.watch();
  }
  knobs() { const { p } = this; return { pick: p.pick.value, mute: p.mute.value, body: p.body.value, room: p.room.value }; }
  apply() {
    const kind = this.p.kind.option; if (kind !== this.kind) { this.kind = kind; this.load(kind); }
    this.node.port.postMessage({ set: this.knobs() }); this.to(this.lvl.gain, this.p.level.value ** 2 * 1.9, 0.05);    // measured: CHORDS on it about as loud as on a FELT PIANO
  }
  async load(kind) { this.loading = true; await recordGuitar(this.ac, kind, this.node.port); if (this.kind === kind) { this.node.port.postMessage({ kind }); this.loading = false; } }

  // ---------- the left hand ----------
  fold(m) { while (m < OPEN[0] - 0.5) m += 12; while (m > OPEN[5] + FRETS + 0.5) m -= 12; return m; }      // into what a guitar reaches
  // the string for a note: near the hand, rather one that is free. not: strings taken already
  place(m, t, not = []) {
    let best = null, low = Infinity;
    for (let s = 0; s < 6; s++) {
      const f = m - OPEN[s], l = this.lines[s]; if (f < -0.5 || f > FRETS + 0.5 || not.includes(s)) continue;
      const same = Math.abs(l.m - m) < 0.5, busy = same ? -0.6 : (l.by && this.owns(l.by) ? 3.5 : 0) + 1.4 * Math.exp(-Math.max(0, t - l.at) / 0.7), cost = 0.1 * f + (f > 0.5 ? 0.22 * Math.max(0, Math.abs(f - this.at - 1.5) - 1.5) : 0) + 0.5 * Math.max(0, f - 14) + busy;
      if (cost < low) { low = cost; best = s; }
    }
    return best;
  }
  owns(by) { return by === this ? !!this.picked : by.left > 0; }
  chord() { const all = [...this.held.values()].map(h => h.m); return new Set(all.map(m => pc(Math.round(m)))).size > 2 ? all : null; }      // what is held, if it's a chord
  take(notes) { const shape = shapeOf(notes, this.at); if (!shape) return null; const down = shape.filter(f => f > 0); this.at = down.length ? Math.min(...down) : this.at * 0.5; this.shape = shape; this.called = nameOf(notes); return shape; }

  // ---------- the right hand ----------
  pluck(s, m, t, loud, by) {
    const l = this.lines[s], n = ++this.count, layer = loud > 0.88 ? 2 : loud > 0.62 ? 1 : 0; Object.assign(l, { n, m, at: t, by });
    this.node.port.postMessage({ pluck: { n, s, hz: hz(m) * 2 ** ((Math.random() - 0.5) * 5 / 1200), at: t, g: loud ** 1.4 * (0.93 + 0.14 * Math.random()), layer } }); return n;
  }
  damp(by, t) { if (this.p.ring.value > 0.985) { for (const l of this.lines) if (l.by === by) l.by = null; return; } const tau = 0.04 * 50 ** this.p.ring.value; for (const l of this.lines) if (l.by === by) { this.node.port.postMessage({ damp: { n: l.n, at: Math.max(t, l.at + 0.03), tau } }); l.by = null; } }
  strum(shape, t, loud, up, by, spread = this.p.strum.value) {
    let on = shape.map((f, s) => s).filter(s => shape[s] >= 0); if (up) on = on.reverse().slice(0, 4);      // on the way back the pick only takes the high ones
    on.forEach((s, i) => this.pluck(s, OPEN[s] + shape[s], t + i * spread * (up ? 0.8 : 1), loud * (1 - 0.03 * i), by)); this.log.push({ t, up, long: spread * on.length }); if (this.log.length > 12) this.log.shift();
    for (const [s, l] of this.lines.entries()) if (shape[s] < 0 && l.by && l.by !== by) { this.node.port.postMessage({ damp: { n: l.n, at: t, tau: 0.03 } }); l.by = null; }      // strings that don't belong to it are stopped
  }
  // is time t on an off-beat? Those are strummed upwards
  upwards(t) { const b = this.beat; if (!b) return false; const at = mod(Math.round(b.s + (t - b.t) / b.dur), 4); return at !== 0; }

  // ---------- notes from outside ----------
  noteOn(id, f, at = 0, loud = PLAIN + 0.02) {
    if (!this.host.running) return false;
    const t = Math.max(at, this.ac.currentTime + 0.004); if (this.held.has(id)) this.letGo(id, t);
    this.held.set(id, { m: this.fold(midi(f)) }); if (!this.fresh.length) queueMicrotask(() => this.play()); this.fresh.push({ id, m: this.fold(midi(f)), t, loud }); this.host.noted?.(this.id, true, t); return true;
  }
  play() {
    const all = this.fresh.filter(x => this.held.has(x.id)).sort((a, b) => a.t - b.t); this.fresh = [];
    for (let i = 0; i < all.length;) { let j = i + 1; while (j < all.length && all[j].t - all[j - 1].t < 0.125) j++; this.together(all.slice(i, j)); i = j; }
  }
  together(notes) {
    const { p } = this, t = notes[0].t, loud = Math.min(1, Math.max(...notes.map(x => x.loud))), hand = HANDS[p.hand.option], held = this.chord(), us = notes.map(x => this.held.get(x.id)), gap = notes.length > 1 ? (notes.at(-1).t - t) / (notes.length - 1) : 0;
    if (held && hand) { this.picked = true; this.force = notes.length > 2 ? loud : PLAIN; this.changed = true; return; }      // the right hand takes it from here, see step()
    const say = {}; for (const h of us) h.say = say;                         // they go when the last one of them is let go
    if (notes.length > 2 && p.grip.value && new Set(notes.map(x => pc(Math.round(x.m)))).size > 2) { const shape = this.take(notes.map(x => x.m)); if (shape) { say.left = us.length; this.strum(shape, t, loud, this.upwards(t), say, Math.max(p.strum.value, Math.min(gap, 0.06))); return; } }
    const taken = [], list = [...notes].sort((a, b) => a.m - b.m).slice(-6), up = list.length > 2 && this.upwards(t); say.left = us.length;
    const seats = [...list].reverse().map(x => { const s = this.place(x.m, t, taken); if (s != null) taken.push(s); return { ...x, s }; }).filter(x => x.s != null).sort((a, b) => a.s - b.s); if (up) seats.reverse();
    seats.forEach((x, i) => { const f = x.m - OPEN[x.s]; if (f > 0.5) this.at += (Math.max(0, f - 1.5) - this.at) * 0.5; this.pluck(x.s, x.m, x.t + (gap ? 0 : i * p.strum.value), x.loud, say); });
    if (list.length === 1) { if (!held) this.called = ''; } else { this.called = list.length > 2 ? nameOf(list.map(x => x.m)) : ''; this.shape = OPEN.map((_, s) => { const x = seats.find(q => q.s === s); return x ? Math.round(x.m) - OPEN[s] : MUTED; }); }
  }
  letGo(id, t) { const h = this.held.get(id); this.held.delete(id); if (h?.say && !--h.say.left) this.damp(h.say, t); if (this.picked && !this.chord()) { this.picked = false; this.damp(this, t); } }
  noteOff(id, at = 0) { if (!this.held.has(id)) return; const t = Math.max(at, this.ac.currentTime); if (this.fresh.some(x => x.id === id)) this.play(); this.letGo(id, t); this.host.noted?.(this.id, false, t); }
  allNotesOff() { for (const _ of this.held) this.host.noted?.(this.id, false, this.ac.currentTime); this.held.clear(); this.fresh = []; this.picked = false; this.timers.forEach(clearTimeout); this.timers.clear(); for (const l of this.lines) l.by = null; this.node.port.postMessage('hush'); }
  // the clock: what is held is picked through. Decided just before it is heard, so that a chord that comes on this very step counts already
  step(s, t, dur) {
    this.beat = { s, t, dur }; if (!HANDS[this.p.hand.option]) return;
    const id = setTimeout(() => { this.timers.delete(id); this.pickAt(s, t); }, Math.max(0, (t - this.ac.currentTime) * 1000 - 22)); this.timers.add(id);      // after CHORDS, which hands its chord over 25 ms ahead
  }
  pickAt(s, t) {
    const { p } = this, way = HANDS[p.hand.option], div = RATES[p.rate.option], notes = this.picked && this.chord(); if (!way || !notes || s % div || !this.host.running) return;
    const shape = this.changed || !this.shape ? this.take(notes) : this.shape, first = this.changed; this.changed = false; if (!shape) return; let [who, loud] = way[mod(s / div, way.length)] || [first ? 'T' : '', 0.7]; if (!who) return;
    const on = shape.map((f, i) => i).filter(i => shape[i] >= 0), force = 0.72 + 0.38 * (this.force ?? PLAIN), at = Math.max(t, this.ac.currentTime + 0.002); loud = Math.min(1, loud * force);
    if (first && !/[TDU]/.test(who)) who = 'T' + who;                        // a new chord always begins with its bass
    if (who === 'D' || who === 'U') { this.strum(shape, at, loud, who === 'U', this); return; }
    const high = on.slice(-3), seats = [...new Set([...who].map(c => (c === 'T' ? on[0] : c === 't' ? on[Math.min(1, on.length - 1)] : high[Math.min(high.length - 1, +c - 1)])))];
    seats.forEach((i, k) => this.pluck(i, OPEN[i] + shape[i], at + k * 0.004, loud, this));
  }

  // ---------- the player's own hand on the strings ----------
  // what lies under it: the chord that is held, else what the rest of the rack plays, else the last one, else the key's own
  under() {
    const held = this.chord(); if (held) return this.picked || !this.shape ? this.take(held) : this.shape;
    const base = Math.round(midi(this.host.home())), said = this.host.chordFor?.(this.id, Math.max(0, this.host.heardStep?.() ?? 0))?.chord; if (said?.length > 2) return this.take(said.map(n => base + n));
    return this.shape && this.called ? this.shape : this.take(chordOf(this.p.scale.option, 0).pcs.map((n, i, a) => base + n + (i && n < a[0] ? 12 : 0)));
  }
  touch(s, loud, wait = 0) { const shape = this.under(); if (!shape || shape[s] < 0) return false; this.pluck(s, OPEN[s] + shape[s], this.ac.currentTime + 0.004 + wait, loud, null); this.host.noted?.(this.id, true, this.ac.currentTime); this.host.noted?.(this.id, false, this.ac.currentTime + 0.1); return true; }
  // a finger on string s at a fret: the note of the scale nearest to it
  press(s, fret, loud = 0.76) {
    const base = midi(this.host.home()), scale = SCALES[this.p.scale.option]; let m = OPEN[s] + Math.round(fret);
    if (scale) m = Array.from({ length: 15 }, (_, i) => m - 7 + i).filter(x => x >= OPEN[s] && x <= OPEN[s] + FRETS && scale.includes(pc(x - Math.round(base)))).reduce((a, b) => (Math.abs(b - OPEN[s] - fret) < Math.abs(a - OPEN[s] - fret) ? b : a), Infinity);
    if (!Number.isFinite(m)) return null; m += base - Math.round(base); this.lifted(); const by = {}; by.left = 1; this.held.set('finger', { m, say: by }); this.pluck(s, m, this.ac.currentTime + 0.004, loud, by); this.host.noted?.(this.id, true, this.ac.currentTime); return m;
  }
  lifted() { if (this.held.has('finger')) { this.letGo('finger', this.ac.currentTime); this.host.noted?.(this.id, false, this.ac.currentTime); } }
  dispose() { this.timers.forEach(clearTimeout); super.dispose(); }
}
