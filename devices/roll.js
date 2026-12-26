// PIANO ROLL: plays a written piece on whatever it is plugged into, a phrase at a time, the way rollplay.js says a person would. It has a time of its own that breathes; WITH THE RACK
// an 1/8 of the piece is one of the rack's (its phrases then begin and end on the beat and only breathe in between). A PIANO gets its pedal too, anything else that has many voices lets
// notes ring as long as the pedal would have. DREAM is asked for each phrase shortly before the paper shows it. While it plays it knows the chord, so the others can go along (says).
import { Player } from './sequencer.js';
import { fmt } from '../kit/params.js';
import { PIECES, cut, dream, play } from './rollplay.js';

// these grow at the END (params store the index)
export const TIMES = ['its own', 'with the rack'], KEYS = ['as written', "the rack's"], THENS = ['again', 'the next roll', 'stop'];
export const SHOWN = 4.6, TAIL = 5;                    // how many s of paper lie ahead of the reading bar · silence after the last chord
const mod = (a, n) => ((a % n) + n) % n;

export class Roll extends Player {
  static type = 'roll';
  static params() {
    return [
      { id: 'on', label: 'piano roll', options: ['off', 'on'], default: 1 },
      { id: 'piece', label: 'roll', options: PIECES.map(p => p.short), mod: false, default: 0 },
      { id: 'dream', label: 'dream', min: 0, max: 1, default: 0, fmt: v => (v < 0.01 ? 'as written' : fmt.pct(v)) },
      { id: 'free', label: 'feeling', min: 0, max: 1, default: 1, fmt: v => (v < 0.02 ? 'like a machine' : fmt.pct(v)) },
      { id: 'pace', label: 'pace', min: 0.5, max: 2, default: 1, curve: 'log', fmt: v => '× ' + v.toFixed(2) },
      { id: 'touch', label: 'touch', min: 0, max: 1, default: 0.5, fmt: v => (v < 0.45 ? 'softer ' + fmt.pct(1 - v * 2) : v > 0.55 ? 'harder ' + fmt.pct(v * 2 - 1) : 'as marked') },
      { id: 'oct', label: 'octave', min: -2, max: 2, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'time', label: 'time', options: TIMES, default: 0 },
      { id: 'key', label: 'key', options: KEYS, default: 0 },
      { id: 'then', label: 'at the end', options: THENS, default: 0 },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts); this.sheets = []; this.pos = 0; this.upto = null; this.marks = []; this.many = 0; this.said = new Map(); this.feet = new Set(); this.done = false;
    this.unsubs.push(p.piece.on((v, src) => { if (src !== 'restore') this.opts.place = 0; this.go(this.opts.place ?? 0); }));
    for (const k of ['dream', 'free']) this.unsubs.push(p[k].on(() => { const was = this.sheets.at(-1); if (was && (Math.abs(was.d - p.dream.value) > 0.04 || Math.abs(was.f - p.free.value) > 0.04)) this.redo(); }));
  }
  get piece() { return PIECES[this.p.piece.value] ?? PIECES[0]; }
  // ---------- the paper ----------
  sheet(i, was = null) {
    const { piece, p } = this, x = dream(piece, i, p.dream.value, 9, this.many++, was), y = play(piece, x.i, x.notes, { free: p.free.value, slow: x.slow, soft: x.soft, end: x.end }), last = x.i === piece.phrases.length - 1 && !x.again; if (last && y.pedal.length) y.pedal.at(-1)[1] = y.long + TAIL - 1.2;
    return { ...x, ...y, last, d: p.dream.value, f: p.free.value, whole: y.long + (last ? TAIL : 0), start: 0, n: 0, foot: 0, feet: y.pedal.flatMap(([a, b]) => [[a, true], [b, false]]).sort((a, b) => a[0] - b[0]) };
  }
  // phrases until the paper is covered as far as it can be seen
  fill() {
    if (!this.sheets.length) this.sheets.push(Object.assign(this.sheet(Math.min(this.opts.place ?? 0, this.piece.phrases.length - 1)), { start: this.pos }));
    for (let end; (end = this.sheets.at(-1)).start + end.whole < this.pos + SHOWN + 1 && !(end.last && this.p.then.value);) this.sheets.push(Object.assign(this.sheet(end.last ? 0 : Math.min(end.next, this.piece.phrases.length - 1), end), { start: end.start + end.whole }));
    while (this.sheets.length > 1 && this.sheets[0].start + this.sheets[0].whole < this.pos - 3) this.sheets.shift();
  }
  // the paper that hasn't been reached is punched again
  redo() { const i = this.sheets.findIndex(q => this.pos < q.start + q.whole); if (i >= 0) this.sheets.length = i + 1; }
  now() { return this.sheets.find(q => this.pos < q.start + q.whole) ?? null; }
  // to a phrase: at once
  go(i) { this.drop(); this.up(); this.sheets = []; this.upto = null; this.done = false; this.marks = []; this.said.clear(); this.opts.place = Math.max(0, Math.min(this.piece.phrases.length - 1, i)); }
  // where the paper is at an audio time
  at(t) { const m = this.marks.findLast(q => q.at <= t) ?? this.marks[0]; return m ? m.pos + Math.max(-0.2, Math.min(1, t - m.at)) * m.rate : this.pos; }
  // ---------- pitch and touch ----------
  shift() { if (!this.p.key.value) return 0; const tonic = mod(this.piece.phrases[0][5] * 7, 12); return mod(Math.round(69 + 12 * Math.log2(this.host.home() / 440)) - tonic + 5, 12) - 5; }
  hz(k) { const { host, p } = this, to = host.seqTarget(this.id); return 440 * 2 ** ((k + this.shift() - 69) / 12 + (to ? host.tuning(to).oct.value : 0) + p.oct.value); }
  everyone(hz) { const all = super.everyone(hz); return this.lead ? all : all.filter(x => x.to.dev.many || this.host.behind(x.to)?.dev?.many); }      // one voice only: just the tune
  piano(to) { const d = this.host.behind(to)?.dev; return d?.led ? d : null; }
  strike(n, t, end) {
    const all = this.host.seqTargets(this.id).filter(to => to.dev); if (!all.length) return; const by = 0.6 + 0.8 * this.p.touch.value, pianos = all.map(to => this.piano(to)).filter(Boolean); this.lead = n.tune || n.far;
    for (const d of pianos) d.lift = 2.6;      // written this softly it would hardly be heard next to the others: louder, but with the colour of a soft note
    this.ring(this.hz(n.k), t, end, Math.min(1, (pianos.length ? n.v : 0.45 + n.v * 0.55) * by)); for (const d of pianos) d.lift = 1;
  }
  foot(down, t) { for (const to of this.host.seqTargets(this.id)) { const d = this.piano(to); if (d) { d.led(down, t); this.feet.add(d); } } }
  up() { for (const d of this.feet) d.led(null); this.feet.clear(); }
  // ---------- time ----------
  // how many s of the piece go by in a second
  rate(q, dur) { const { p, piece } = this; if (!p.time.value) return p.pace.value; const by = p.pace.value < 0.71 ? 2 : p.pace.value > 1.41 ? 0.5 : 1, steps = piece.phrases[q.i][1] / piece.unit * 4 * by; return this.pos >= q.start + q.long ? 1 : q.long / (steps * dur); }
  // before the others get this step, so that they know its chord
  before(s, t, dur) {
    if (!this.p.on.value || this.done) return; const to = t + dur; if (this.upto == null || t - this.upto > 0.5) { if (this.p.time.value && s % 4) return; this.upto = t; }
    this.fill();
    for (let guard = 0; this.upto < to - 1e-6 && guard < 9; guard++) {
      const q = this.now(); if (!q) { this.over(); break; } const rate = this.rate(q, dur), sung = this.pos < q.start + q.long, left = q.start + (sung ? q.long : q.whole) - this.pos, span = Math.min(left, (to - this.upto) * rate), here = this.pos - q.start, when = x => Math.max(this.ac.currentTime + 0.004, this.upto + (x - here) / rate);
      this.marks.push({ at: this.upto, pos: this.pos, rate }); if (this.marks.length > 40) this.marks.shift(); this.opts.place = q.i;
      for (; q.n < q.notes.length && q.notes[q.n].t < here + span; q.n++) {
        const n = q.notes[q.n], at = when(n.t), up = q.pedal.find(([a, b]) => b > n.t + 0.05)?.[1] ?? 0, ring = this.host.seqTargets(this.id).some(x => !this.piano(x)) ? Math.max(n.long, up - n.t - 0.05) : n.long; this.later(at, () => this.strike(n, at, at + ring / rate));
      }
      for (; q.foot < q.feet.length && (q.feet[q.foot][0] < here + span || span >= left - 1e-6 && sung && q.feet[q.foot][0] < q.long + 0.1 && !q.last); q.foot++) this.foot(q.feet[q.foot][1], when(q.feet[q.foot][0]));
      const c = q.chords.findLast(([x]) => x <= here + 0.05); if (c && sung) this.said.set(s, c[1]); if (this.said.size > 40) this.said.delete(this.said.keys().next().value);
      this.pos += span; this.upto += span / rate; if (left - span < 1e-6) this.pos = q.start + (sung ? q.long : q.whole) + 1e-7;
    }
  }
  // the roll has run out
  over() {
    if (this.p.then.value === 1) { this.opts.place = 0; this.p.piece.set((this.p.piece.value + 1) % PIECES.length, 'auto'); return; }
    this.done = true; this.opts.place = 0; this.up();
  }
  // ---------- for the others ----------
  says(s) { const c = this.p.on.value && !this.done ? this.said.get(s) ?? [...this.said.values()].at(-1) : null; if (!c?.length) return null; const home = Math.round(69 + 12 * Math.log2(this.host.home() / 440)); return c.map(k => mod(k + this.shift() - home, 12)); }
  silence() { super.silence(); this.up?.(); this.upto = null; if (this.sheets) { const q = this.now(); if (q) { const x = this.pos - q.start; q.n = q.notes.filter(n => n.t < x).length; q.foot = q.feet.filter(([f]) => f < x).length; } this.said.clear(); } if (this.done) { this.done = false; this.sheets = []; } }
  dispose() { this.up(); super.dispose(); }
}
// what a panel shows of a roll that rests: the phrase it will begin with and the ones after it, as written
export function resting(p, place = 0) {
  const piece = PIECES[p.piece.value] ?? PIECES[0], out = []; let start = 0; for (let i = place; i < piece.phrases.length && start < SHOWN + 1; i++) { const y = play(piece, i, cut(piece, i), { free: p.free.value }); out.push({ i, ...y, start, whole: y.long }); start += y.long; } return out;
}
