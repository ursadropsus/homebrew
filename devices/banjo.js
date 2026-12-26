// BANJO by Levee & Daughters: a five-string Windsor of the 1920s, played from recordings ('hb-banjo', kit/worklets/banjo.js). Send it single notes and it finds the string for each; send it a chord and the RIGHT HAND
// rolls through it on the rack's clock for as long as it is held. TUNE lets it go by itself: ROLL ALONG goes through the chords somebody else in the rack plays (a FIDDLE's tune, a band, CHORDS), the others are the tunes of
// hoedown.js, an octave lower, between the drones of the short fifth string. Notes from outside always come first.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { recordHoedown } from '../kit/recordings.js';
import { nameOf, rootOf } from './guitar.js';
import { SCALES } from './melody.js';
import { LILT, TUNES, barAt, chordIn, dice, homeOf, longOf, loudOf, notesOf, parlour, placeOf, session, weigh } from './hoedown.js';

export const OPEN = [62, 59, 55, 50, 67], FRETS = 19;      // the first string to the fourth, then the short fifth, which begins at the fifth fret
export const ALONG = 'roll along', PLAYS = ['notes sent', ALONG, ...Object.keys(TUNES)];
// what the right hand does with a chord, by beats of four and of three: which string (1 to 5, `s` = brushed over the first three), and how loud. Both lists grow at the END
const EIGHT = [1, 0.5, 0.55, 0.72, 0.6, 0.55, 0.8, 0.5], SIX = [1, 0.5, 0.55, 0.8, 0.5, 0.58], hand = (a, b) => ({ 8: a.map(r => r.split(' ')), 6: b.map(r => r.split(' ')) });
export const HANDS = {
  'as sent': null,
  rolls: hand(['3 2 1 5 3 2 1 5', '2 3 1 5 2 1 3 1', '3 2 1 5 3 2 1 5', '3 5 1 2 3 5 1 3'], ['4 2 1 3 2 1', '3 2 1 4 2 1', '4 2 1 3 2 1', '4 2 1 3 1 2']),
  forward: hand(['2 1 5 2 1 5 2 1', '3 1 5 3 1 5 3 1'], ['3 2 1 5 2 1', '4 2 1 5 2 1']),
  backward: hand(['1 2 5 1 2 3 2 1', '1 2 5 1 2 4 2 1'], ['1 2 3 1 2 4', '1 2 3 1 5 3']),
  brushed: hand(['3 . s 5 4 . s 5', '3 . s 5 4 2 s 5'], ['3 . s 4 . s', '3 . s 4 5 s']),
};
const mod = (a, n) => ((a % n) + n) % n, pc = m => mod(Math.round(m), 12), midi = hz => 69 + 12 * Math.log2(hz / 440), hz = m => 440 * 2 ** ((m - 69) / 12);

// a chord as a banjo player holds it: note numbers for the five strings, or null. Every grip a hand can hold is tried; the fifth string takes the note of the chord nearest to its own
const grips = new Map();
export function gripOf(notes, near = 0) {
  const pcs = [...new Set(notes.map(pc))].slice(0, 5), root = rootOf(notes), key = `${[...pcs].sort((a, b) => a - b)}|${root}|${Math.round(near / 3)}`; if (grips.has(key)) return grips.get(key); let best = null, top = -Infinity;
  for (let p = 1; p <= 12; p++) {
    const may = OPEN.slice(0, 4).map(o => [...(p < 6 && pcs.includes(pc(o)) ? [0] : []), ...[0, 1, 2, 3].map(k => p + k).filter(f => pcs.includes(pc(o + f)))]);
    for (const a of may[0]) for (const b of may[1]) for (const c of may[2]) for (const d of may[3]) {
      const f = [a, b, c, d], down = f.filter(x => x), low = Math.min(...down, 99), across = down.filter(x => x === low).length, fingers = down.length - (across > 1 && !f.includes(0) ? across - 1 : 0), heard = new Set(f.map((x, s) => pc(OPEN[s] + x))).size, at = down.length ? low : 0;
      const worth = -7 * (pcs.length - heard) - 0.5 * fingers - 0.5 * (down.length ? Math.max(...down) - low : 0) - 0.3 * at + 0.35 * (4 - down.length) - 0.05 * Math.abs(at - near) + (pc(OPEN[3] + d) === root ? 0.7 : 0) - (OPEN[0] + a === OPEN[1] + b || OPEN[1] + b === OPEN[2] + c ? 0.4 : 0); if (worth > top) { top = worth; best = f.map((x, s) => OPEN[s] + x); }
    }
  }
  if (best) { let m = OPEN[4], d = 99; for (let k = -3; k < 6; k++) if (pcs.includes(pc(OPEN[4] + k)) && Math.abs(k) - (k > 0 ? 0.1 : 0) < d) { d = Math.abs(k) - (k > 0 ? 0.1 : 0); m = OPEN[4] + k; } best.push(m); } if (grips.size > 300) grips.clear(); grips.set(key, best); return best;
}

export class Banjo extends Device {
  static type = 'banjo';
  static family = 'instrument';
  static worklets = ['banjo'];
  static beats = i => i.p.tune.value > 0;
  many = true;                   // takes whole chords
  static params() {
    return [
      { id: 'tune', label: 'tune', options: PLAYS, default: 0 },
      { id: 'hand', label: 'right hand', options: Object.keys(HANDS), mod: true, default: 1 },
      { id: 'count', label: 'beat', options: ['in fours', 'in threes'], mod: true, default: 0 },
      { id: 'pace', label: 'rolls', options: ['1/16', '1/8'], mod: true, default: 0 },
      { id: 'ring', label: 'ring on', min: 0, max: 1, default: 0.3, fmt: v => (v > 0.985 ? 'until it fades' : fmt.pct(v)) },
      { id: 'tone', label: 'picks', min: 0, max: 1, default: 0.5, fmt: v => (v < 0.45 ? 'fingers ' + fmt.pct(1 - v * 2) : v > 0.55 ? 'steel ' + fmt.pct(v * 2 - 1) : 'as recorded') },
      { id: 'hammer', label: 'hammer-ons', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'fifth', label: 'fifth string', min: 0, max: 1, default: 0.5, fmt: v => (v < 0.01 ? 'left out' : fmt.pct(v)) },
      { id: 'room', label: 'room', min: 0, max: 1, default: 0.4, fmt: fmt.pct },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 2 },     // major pent
      { id: 'oct', label: 'octave', min: -1, max: 2, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts); const { ac } = this, filter = (type, f, g, q) => { const b = this.track(ac.createBiquadFilter()); b.type = type; b.frequency.value = f; b.gain.value = g; if (q != null) b.Q.value = q; return b; };
    this.node = this.track(new AudioWorkletNode(ac, 'hb-banjo', { numberOfInputs: 0, outputChannelCount: [1], processorOptions: { set: this.knobs() } }));
    const low = filter('highpass', 95, 0, -3); this.sheen = filter('highshelf', 1500, 3.5); this.skin = filter('peaking', 900, -3, 0.9); this.place_ = parlour(this); this.lvl = this.gain(0); this.node.connect(low); low.connect(this.sheen); this.sheen.connect(this.skin); this.skin.connect(this.place_.in); this.place_.out.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl }; this.ins.notes = { kind: 'note', node: this };
    this.held = new Map(); this.fresh = []; this.lines = OPEN.map(() => ({ n: 0, m: 0, at: -9, by: null })); this.count = 0; this.at = 0; this.grip = null; this.called = ''; this.tune = ''; this.timers = new Set();
    this.seen = OPEN.map(() => [0, 0, 9, 0]); this.node.port.onmessage = ({ data }) => { this.seen = data; };      // for the picture
    this.loading = true; recordHoedown(ac, 'banjo', this.node.port).then(() => { this.loading = false; }); this.watch();
  }
  knobs() { const { p } = this; return { ring: p.ring.value, bright: p.tone.value }; }
  apply() {
    const { p } = this, tune = p.tune.value > 1 ? p.tune.option : ''; if (tune !== this.tune || (!p.tune.value && this.along)) { this.damp(this, this.ac.currentTime); this.tune = tune; } this.along = p.tune.value === 1; const open = Math.max(0, (p.ring.value - 0.3) / 0.7);
    this.node.port.postMessage({ set: this.knobs() }); this.to(this.sheen.gain, 3.5 + 1.5 * open + (p.tone.value - 0.5) * 11, 0.05); this.to(this.skin.gain, -3 * (1 - open), 0.05); this.place_.set(p.room.value); this.to(this.lvl.gain, p.level.value ** 2 * 0.85, 0.05);
  }

  // ---------- the left hand ----------
  fold(m) { while (m < OPEN[3] - 0.5) m += 12; while (m > OPEN[0] + FRETS + 0.5) m -= 12; return m; }
  // the string for a note: near the hand, rather one that is free. The fifth only as it is, open
  string(m, t, not = []) {
    let best = null, low = Infinity; for (let s = 0; s < 5; s++) {
      const f = m - OPEN[s], l = this.lines[s]; if (f < -0.5 || f > (s === 4 ? 0.5 : FRETS + 0.5) || not.includes(s) || (s === 4 && this.p.fifth.value < 0.01)) continue;
      const same = Math.abs(l.m - m) < 0.5, cost = 0.12 * f + (f > 0.5 ? 0.2 * Math.max(0, Math.abs(f - this.at - 1.5) - 1.5) : 0) + (same ? -0.3 : (l.by?.left > 0 ? 3 : 0) + 1.5 * Math.exp(-Math.max(0, t - l.at) / 0.4)); if (cost < low) { low = cost; best = s; }
    } return best;
  }
  chord() { const all = [...this.held.values()].map(h => h.m); return new Set(all.map(pc)).size > 2 ? all : null; }
  take(notes) { const off = notes[0] - Math.round(notes[0]), g = gripOf(notes, this.at); if (!g) return null; const down = g.slice(0, 4).map((m, s) => m - OPEN[s]).filter(f => f > 0); this.at = down.length ? Math.min(...down) : 0; this.grip = g; this.called = nameOf(notes); return Math.abs(off) > 0.02 ? g.map(m => m + off) : g; }

  // ---------- the right hand ----------
  pluck(s, m, t, loud, by, from = 0) {
    const l = this.lines[s], n = ++this.count, now = this.ac.currentTime + 0.002; Object.assign(l, { n, m, at: t, by }); const g = Math.min(1, loud) * (s === 4 && by === this ? Math.min(1.25, 0.4 + 1.2 * this.p.fifth.value) : 1);
    this.node.port.postMessage({ pluck: { n, s, hz: hz(m) * 2 ** ((Math.random() - 0.5) * 5 / 1200), at: Math.max(now, t), g: g * (0.94 + 0.12 * Math.random()), from: from ? hz(from) : 0 } }); if (by === this || !by) { this.host.noted?.(this.id, true, t); this.host.noted?.(this.id, false, t + 0.08); }
  }
  damp(by, t) { const { ring } = this.p; for (const l of this.lines) if (l.by === by) { if (ring.value < 0.985) this.node.port.postMessage({ damp: { n: l.n, at: Math.max(t, l.at + 0.04), tau: 0.09 * 12 ** ring.value } }); l.by = null; } }
  brush(g, t, loud, by, up = false) { const order = up ? [0, 1, 2] : [3, 2, 1, 0]; order.forEach((s, i) => this.pluck(s, g[s], t + i * 0.009, loud * (1 - 0.05 * i), by)); }
  below(m) { const key = midi(this.host.home()), scale = SCALES[this.p.scale.option] ?? [0, 2, 4, 5, 7, 9, 11]; return [1, 2].map(k => m - k).find(x => scale.some(c => Math.abs(mod(x - key - c + 6, 12) - 6) < 0.3)) ?? 0; }

  // ---------- notes from outside ----------
  noteOn(id, f, at = 0, loud) {
    if (!this.host.running) return false; const t = Math.max(at, this.ac.currentTime + 0.004), m = this.fold(midi(f)); if (this.held.has(id)) this.letGo(id, t); if (!this.held.size && (this.tune || this.along)) this.damp(this, t);
    this.held.set(id, { m }); if (!this.fresh.length) queueMicrotask(() => this.play()); this.fresh.push({ id, m, t, loud: loud ?? weigh(this.host, t) }); this.host.noted?.(this.id, true, t); return true;
  }
  play() { const all = this.fresh.filter(x => this.held.has(x.id)).sort((a, b) => a.t - b.t); this.fresh = []; for (let i = 0; i < all.length;) { let j = i + 1; while (j < all.length && all[j].t - all[j - 1].t < 0.125) j++; this.together(all.slice(i, j)); i = j; } }
  together(notes) {
    const { p } = this, t = notes[0].t, held = this.chord(), us = notes.map(x => this.held.get(x.id)); if (held && HANDS[p.hand.option]) { this.picked = true; this.force = notes.length > 2 ? Math.max(...notes.map(x => x.loud)) : 0.85; this.changed = true; return; }      // the right hand takes it from here, see step()
    const say = { left: us.length }; for (const h of us) h.say = say;
    if (new Set(notes.map(x => pc(x.m))).size > 2) { const g = this.take(notes.map(x => x.m)); if (g) { this.brush(g, t, Math.max(...notes.map(x => x.loud)), say); return; } }
    const taken = []; for (const x of [...notes].sort((a, b) => b.m - a.m).slice(0, 5)) {
      const s = this.string(x.m, t, taken); if (s == null) continue; taken.push(s); const f = x.m - OPEN[s], l = this.lines[s]; if (f > 0.5) this.at += (Math.max(0, f - 1.5) - this.at) * 0.5;
      const from = s < 4 && f > 1.5 && notes.length === 1 && x.t - l.at > 0.12 && dice(this.count, 3) < p.hammer.value * (x.loud > 0.84 ? 0.5 : 0.12) ? this.below(x.m) : 0; this.pluck(s, x.m, x.t, x.loud, say, from);
    } this.called = '';
  }
  letGo(id, t) { const h = this.held.get(id); this.held.delete(id); if (h?.say && !--h.say.left) this.damp(h.say, t); if (this.picked && !this.chord()) { this.picked = false; this.damp(this, t); } }
  noteOff(id, at = 0) { if (!this.held.has(id)) return; const t = Math.max(at, this.ac.currentTime); if (this.fresh.some(x => x.id === id)) this.play(); this.letGo(id, t); this.host.noted?.(this.id, false, t); }
  allNotesOff() { for (const _ of this.held) this.host.noted?.(this.id, false, this.ac.currentTime); this.held.clear(); this.fresh = []; this.picked = false; this.timers.forEach(clearTimeout); this.timers.clear(); for (const l of this.lines) l.by = null; this.node.port.postMessage('hush'); }

  // ---------- on the clock ----------
  says(s) { return this.tune ? chordIn(this.tune, barAt(this.tune, s, this.host.tempo.value)) : null; }
  // how the rolls are counted: like the tune somebody plays, else as the switches say
  metre() { const { p } = this, tune = session(this.host, this.id); return tune ? { per: TUNES[tune].per, U: placeOf(TUNES[tune].per, this.host.tempo.value) } : { per: p.count.value ? 6 : 8, U: placeOf(p.count.value ? 6 : 8, 100) * (p.pace.value ? 2 : 1) }; }
  // the places that begin in this step: [place, time]
  *places(U, s, t, dur) { for (let u = Math.ceil(s / U - 1e-6); u * U < s + 1 - 1e-6; u++) yield [u, t + (u * U - s) * dur]; }
  step(s, t, dur) {
    const id = setTimeout(() => { this.timers.delete(id); if (this.host.running) this.go(s, t, dur); }, Math.max(0, (t - this.ac.currentTime) * 1000 - 22)); this.timers.add(id);      // after CHORDS, which hands its chord over 25 ms ahead
  }
  go(s, t, dur) {
    const { p, host } = this; if (this.held.size) { if (this.picked && this.chord()) this.roll(s, t, dur, null); return; }
    if (this.tune) this.lead(s, t, dur); else if (this.along) this.roll(s, t, dur, host.chordFor?.(this.id, s)?.chord ?? [0, 4, 7]);
  }
  // rolls through a chord. chord: half-tones above the key, or null = the one that is held
  roll(s, t, dur, chord) {
    const { p, host } = this, way = HANDS[p.hand.option] ?? HANDS.rolls, { per, U } = this.metre(), own = p.hand.option === 'rolls' || p.hand.option === 'as sent', key = midi(host.home()), notes = chord ? chord.map(c => key + 12 + c) : this.chord(), called = notes.map(m => Math.round(m)).join(); if (called !== this.on) { this.on = called; this.changed = true; }
    let from = this.now; if (this.changed || !from) from = this.now = this.take(notes); if (!from) return; const first = this.changed && !chord; this.changed = false; const force = chord ? 1 : 0.35 + 0.75 * (this.force ?? 0.85);
    for (const [u, at0] of this.places(U, s, t, dur)) {
      const i = mod(u, per), b = Math.floor(u / per), w = mod(b, 4), end = own && mod(b, 8) === 7, at = at0 + (per === 8 ? (i % 2 ? 0.1 : 0) : LILT[6][i]) * U * dur, half = per === 8 ? 4 : 3;
      if (end && i > half && !first) continue; if (end && i === half) { [2, 1, 0].forEach((x, k) => this.pluck(x, from[x], at + k * 0.008, 0.7 * force, this)); continue; }      // the end of eight bars: a pinch, and a breath
      const rolls = way[per], c = rolls[w % rolls.length][i]; if (c === '.' && !first) continue; const loud = (per === 8 ? EIGHT : SIX)[i] * (w === 0 && i === 0 ? 1 : 0.9) * force; if (c === 's') { this.brush(from, at, loud * 0.85 + 0.1, this, true); continue; }
      const x = c === '.' ? 2 : c - 1; if (x === 4 && p.fifth.value < 0.01) continue; const third = x === 2 && from[2] < OPEN[2] + 0.5 && i === 0 ? [3, 4].map(k => key + k).map(m => m + 12 * Math.round((OPEN[2] + 4 - m) / 12)).find(m => m - from[2] > 2.5 && m - from[2] < 4.5 && notes.some(q => pc(q) === pc(m))) : 0;
      if (third && (w === 0 ? dice(b, 5) < p.hammer.value * 2 : dice(b, 6) < p.hammer.value * 2 - 1)) this.pluck(x, third, at, loud, this, this.below(third) || third - 1); else this.pluck(x, from[x], at, loud, this);      // the open third string hammered on to the third
    }
  }
  // a tune: the melody an octave lower, between the drones of the fifth string
  lead(s, t, dur) {
    const { p, host, tune } = this, T = TUNES[tune], U = placeOf(T.per, host.tempo.value), L = longOf(tune), key = homeOf(tune, host.home(), OPEN[3] + 12), bar = Math.floor(s / U / T.per + 1e-6), high = gripOf(chordIn(tune, bar).map(c => key + c), 0)?.[4] ?? OPEN[4];
    for (const [u, at0] of this.places(U, s, t, dur)) {
      const pass = Math.floor(u / L), q = notesOf(tune).find(q => q.u === mod(u, L)); if (!q) continue; const m = key + q.m - 12, at = at0 + (q.lilt * U * dur); let x = [0, 1, 2, 3].find(k => OPEN[k] <= m + 0.5) ?? 3; const was = this.lines[x]; if (at - was.at < 0.2 && was.m !== m && x < 3 && m - OPEN[x + 1] <= 9) x++;
      this.pluck(x, m, at, Math.max(0.45, loudOf(q)), this, q.touch[0] < 0 && dice(q.n + 1000 * mod(pass, 4), 7) < p.hammer.value * 2 ? m - 1 : 0); const long = q.end - q.u > 1.5; if ((q.n % 4 === 3 || long) && p.fifth.value > 0.01) this.pluck(4, high, at + (long ? U * dur : 0) + 0.004, 0.42, this);
    }
  }

  // ---------- by hand ----------
  // what lies under it: the chord that is held, else what the rest of the rack plays, else the last one, else the key's own
  under() { const held = this.chord(); if (held) return this.take(held); const key = midi(this.host.home()), said = this.host.chordFor?.(this.id, Math.max(0, this.host.heardStep?.() ?? 0))?.chord; if (said?.length > 2) return this.take(said.map(n => key + n)); const s = SCALES[this.p.scale.option] ?? [0, 2, 4, 5, 7]; return this.take([0, s.includes(4) || !s.includes(3) ? 4 : 3, 7].map(n => key + n)); }
  touch(s, loud, wait = 0) { const g = this.under(); if (!g) return false; this.pluck(s, g[s], this.ac.currentTime + 0.004 + wait, loud, null); return true; }
  // a finger on string s at a fret: the note of the scale nearest to it
  press(s, fret, loud = 0.86) {
    const key = midi(this.host.home()), off = key - Math.round(key), scale = SCALES[this.p.scale.option], from = s === 4 ? OPEN[4] : OPEN[s], top = s === 4 ? OPEN[4] + FRETS - 5 : OPEN[s] + FRETS; let m = OPEN[s] + (s === 4 ? Math.max(0, Math.round(fret) - 5) : Math.round(fret));
    if (scale) m = Array.from({ length: 15 }, (_, i) => m - 7 + i).filter(x => x >= from && x <= top && scale.includes(pc(x - Math.round(key)))).reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a), Infinity); if (!Number.isFinite(m)) return null;
    m += off; this.lifted(); const by = { left: 1 }; this.held.set('finger', { m, say: by }); this.pluck(s, m, this.ac.currentTime + 0.004, loud, by); this.host.noted?.(this.id, true, this.ac.currentTime); return m;
  }
  lifted() { if (this.held.has('finger')) { this.letGo('finger', this.ac.currentTime); this.host.noted?.(this.id, false, this.ac.currentTime); } }
  dispose() { this.timers.forEach(clearTimeout); super.dispose(); }
}
