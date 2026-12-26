// PIANO ROLL: plays a written piece on whatever it is plugged into, a phrase at a time, the way rollplay.js says a person would. It has a time of its own that breathes; WITH THE RACK
// an 1/8 of the piece is one of the rack's (its phrases then begin and end on the beat and only breathe in between). A PIANO gets its pedal too, anything else that has many voices lets
// notes ring as long as the pedal would have.
// HOLD: the bar that is playing goes to its end, then goes round (opts.bar, BARS of them). A round is a whole number of beats and begins on one; inside it the piano is free (BREATH).
// Let go, the round is played to its end and the piece goes on with the bar after it.
// DREAM is asked for each phrase shortly before the paper shows it. While it plays it knows the chord, so the others can go along (says).
import { Player } from './sequencer.js';
import { fmt } from '../kit/params.js';
import { PIECES, cut, dream, held, play } from './rollplay.js';

// these grow at the END (params store the index)
export const TIMES = ['its own', 'with the rack'], KEYS = ['as written', "the rack's"], THENS = ['again', 'the next roll', 'stop'];
export const SHOWN = 4.6, TAIL = 5;                    // how many s of paper lie ahead of the reading bar · silence after the last chord
export const barsIn = piece => Math.round((piece.phrases.at(-1)[0] + piece.phrases.at(-1)[1]) / piece.bar), phraseOf = (piece, bar) => Math.max(0, piece.phrases.findLastIndex(([s]) => s <= (bar - 1) * piece.bar + 0.01));
// which bars are held: [the first, counted from 0, how many]
export function holding(p, opts) { const piece = PIECES[p.piece.value] ?? PIECES[0], all = barsIn(piece), many = Math.min(p.bars.value, all), own = opts.bar ?? piece.phrases[Math.min(opts.place ?? 0, piece.phrases.length - 1)][0] / piece.bar + 1; return [Math.max(0, Math.min(all - many, Math.round(own) - 1)), many]; }
// how many steps of the rack a round takes: every beat of the piece gets as many whole beats of the rack as come nearest to its own pace (PACE pulls it up or down)
export function roundOf(p, many, dur) { const piece = PIECES[p.piece.value] ?? PIECES[0], own = piece.beat * piece.pace / p.pace.value / (dur * 4), all = piece.bar / piece.beat % 3 ? [1, 2, 4, 8] : [1, 2, 3, 4, 6, 8], off = n => Math.abs(Math.log(n / own)); return many * piece.bar / piece.beat * 4 * all.reduce((a, n) => (off(n) < off(a) ? n : a)); }
const mod = (a, n) => ((a % n) + n) % n, feetOf = pedal => pedal.flatMap(([a, b]) => [[a, true], [b, false]]).sort((a, b) => a[0] - b[0]);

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
      { id: 'hold', label: 'hold', options: ['off', 'on'], default: 0 },
      { id: 'bars', label: 'bars', min: 1, max: 4, step: 1, default: 1 },
      { id: 'breath', label: 'breath', min: 0, max: 1, default: 0.7, fmt: v => (v < 0.02 ? 'even' : fmt.pct(v)) },
      { id: 'hall', label: 'lamb', options: ['off', 'on'], default: 0 },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts); this.sheets = []; this.pos = 0; this.upto = null; this.marks = []; this.many = 0; this.said = new Map(); this.feet = new Set(); this.done = false; this.dur = 0.125;
    this.unsubs.push(p.piece.on((v, src) => { if (src !== 'restore') { this.opts.place = 0; delete this.opts.bar; } this.go(this.opts.place ?? 0); }));
    for (const k of ['dream', 'free']) this.unsubs.push(p[k].on(() => { const was = this.sheets.at(-1); if (was && (Math.abs(was.d - p.dream.value) > 0.04 || Math.abs(was.f - p.free.value) > 0.04)) this.redo(); }));
    this.unsubs.push(p.hold.on((v, src) => { if (src === 'restore' || src === 'reset') { this.sheets = []; return; } if (v) this.catch(); else this.redo(); }), p.bars.on(() => { if (p.hold.value) this.redo(); }));
    let was = [p.breath.value, p.pace.value]; const moved = () => { const now = [p.breath.value, p.pace.value]; if (p.hold.value && now.some((x, i) => Math.abs(x - was[i]) > 0.02)) { was = now; this.redo(); } }; this.unsubs.push(p.breath.on(moved), p.pace.on(moved));
  }
  get piece() { return PIECES[this.p.piece.value] ?? PIECES[0]; }
  // ---------- the paper ----------
  sheet(i, was = null) {
    const { piece, p } = this, x = dream(piece, i, p.dream.value, 9, this.many++, was), y = play(piece, x.i, x.notes, { free: p.free.value, slow: x.slow, soft: x.soft, end: x.end }), last = x.i === piece.phrases.length - 1 && !x.again; if (last && y.pedal.length) y.pedal.at(-1)[1] = y.long + TAIL - 1.2;
    return { ...x, ...y, from: piece.phrases[x.i][0], units: piece.phrases[x.i][1], last, d: p.dream.value, f: p.free.value, whole: y.long + (last ? TAIL : 0), start: 0, n: 0, foot: 0, feet: feetOf(y.pedal) };
  }
  // a round of the bars that are held. wait = not before the next beat
  round(wait) {
    const { p } = this, [a, many] = holding(p, this.opts), piece = held(this.piece, a, many), steps = roundOf(p, many, this.dur), x = dream(piece, 0, p.dream.value, 9, this.many++), y = play(piece, 0, x.notes, { free: p.free.value, soft: x.soft, round: { long: steps * this.dur, breath: p.breath.value } });
    return { ...x, ...y, i: phraseOf(this.piece, a + 1), from: a * piece.bar, units: many * piece.bar, held: many, steps, wait, again: false, last: false, d: p.dream.value, f: p.free.value, whole: y.long, start: 0, n: 0, foot: 0, feet: feetOf(y.pedal) };
  }
  // only bars a to b of a phrase, as they are played within it
  part(q, a, b) {
    const { bar } = this.piece, t0 = q.bars[a], t1 = q.bars[b], pedal = q.pedal.filter(([x, y]) => y > t0 + 0.1 && x < t1 - 0.05).map(([x, y]) => [Math.max(0.02, x - t0), Math.min(y, t1 + 0.03) - t0]);
    return { ...q, notes: q.notes.filter(n => n.s >= a * bar - 0.01 && n.s < b * bar - 0.01).map(n => ({ ...n, t: n.t - t0, s: n.s - a * bar })), pedal, feet: feetOf(pedal), chords: q.chords.filter(([x], j) => x < t1 - 0.01 && (q.chords[j + 1]?.[0] ?? 1e9) > t0 + 0.01).map(([x, c]) => [Math.max(0, x - t0), c]),
      bars: q.bars.slice(a, b + 1).map(x => x - t0), from: q.from + a * bar, units: (b - a) * bar, long: t1 - t0, whole: t1 - t0 + (b === q.bars.length - 1 ? q.whole - q.long : 0), last: q.last && b === q.bars.length - 1 };
  }
  // HOLD while it plays: this bar to its end, then round and round
  catch() {
    const q = this.now(), here = q ? this.pos - q.start : 0; if (!q) { this.sheets = []; return; } const k = q.held ? 0 : Math.max(0, Math.min(q.bars.length - 2, q.bars.findLastIndex(x => x <= here + 1e-6))); this.opts.bar = Math.round(q.from / this.piece.bar) + k + 1; this.opts.place = q.i;
    if (q.held) { this.redo(); return; } if (!this.host.running || this.upto == null || here >= q.long) { this.sheets = []; return; }
    const cut = this.part(q, 0, k + 1), before = new Set(q.notes.slice(0, q.n).map(n => n.t + ':' + n.k)); cut.n = cut.notes.filter(n => before.has(n.t + ':' + n.k)).length; cut.foot = cut.feet.filter(([x]) => x < here).length; cut.last = false; this.sheets = [cut];
  }
  // what comes after a sheet
  after(end) {
    if (this.p.hold.value) return this.round(!end.held);
    if (end.held) { const { piece } = this, b = Math.round((end.from + end.units) / piece.bar); if (b >= barsIn(piece)) return this.sheet(0); const i = phraseOf(piece, b + 1), q = this.sheet(i), k = b - Math.round(piece.phrases[i][0] / piece.bar); return k ? this.part(q, k, q.bars.length - 1) : q; }
    return this.sheet(end.last ? 0 : Math.min(end.next, this.piece.phrases.length - 1), end);
  }
  // phrases until the paper is covered as far as it can be seen
  fill() {
    if (!this.sheets.length) this.sheets.push(Object.assign(this.p.hold.value ? this.round(true) : this.sheet(Math.min(this.opts.place ?? 0, this.piece.phrases.length - 1)), { start: this.pos }));
    for (let end; (end = this.sheets.at(-1)).start + end.whole < this.pos + SHOWN + 1 && !(end.last && this.p.then.value && !this.p.hold.value);) this.sheets.push(Object.assign(this.after(end), { start: end.start + end.whole }));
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
  // the lamb: the PIANOs it plays stand in a large hall
  dress() { const now = new Set(this.p.hall.value ? this.host.seqTargets(this.id).map(to => this.piano(to)).filter(d => d?.hall) : []); for (const d of this.halls ?? []) if (!now.has(d)) d.hall(false); for (const d of now) d.hall(true); this.halls = now; }
  up() { for (const d of this.feet) d.led(null); this.feet.clear(); }
  // ---------- time ----------
  // how many s of the piece go by in a second
  rate(q, dur) { const { p, piece } = this; if (q.held) return q.long / (q.steps * dur); if (!p.time.value) return p.pace.value; const by = p.pace.value < 0.71 ? 2 : p.pace.value > 1.41 ? 0.5 : 1, steps = q.units / piece.unit * 4 * by; return this.pos >= q.start + q.long ? 1 : q.long / (steps * dur); }
  // before the others get this step, so that they know its chord
  before(s, t, dur) {
    this.dress();
    if (!this.p.on.value || this.done) return; const to = t + dur; if (this.upto == null || t - this.upto > 0.5) { if (this.p.time.value && s % 4) return; this.upto = t; if (this.p.hold.value) this.sheets = []; }
    this.dur = dur; this.fill();
    for (let guard = 0; this.upto < to - 1e-6 && guard < 9; guard++) {
      const q = this.now(); if (!q) { this.over(); break; }
      if (q.wait) { if (s % 4 || this.upto > t + 1e-4) { this.marks.push({ at: this.upto, pos: this.pos, rate: 0 }); this.upto = to; break; } q.wait = false; }
      if (q.held && this.pos - q.start < 1e-4) this.cycle = { s, steps: q.steps };      // where a round began: BROKEN BEAT goes round with it
      const rate = this.rate(q, dur), sung = this.pos < q.start + q.long, left = q.start + (sung ? q.long : q.whole) - this.pos, span = Math.min(left, (to - this.upto) * rate), here = this.pos - q.start, when = x => Math.max(this.ac.currentTime + 0.004, this.upto + (x - here) / rate);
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
  dispose() { this.up(); for (const d of this.halls ?? []) d.hall(false); super.dispose(); }
}
// what a panel shows of a roll that rests: the phrase it will begin with and the ones after it, as written
export function resting(p, place = 0, opts = {}, dur = 0.125) {
  if (p.hold.value) { const [a, many] = holding(p, opts), own = PIECES[p.piece.value] ?? PIECES[0], piece = held(own, a, many), steps = roundOf(p, many, dur), y = play(piece, 0, cut(piece, 0), { free: p.free.value, round: { long: steps * dur, breath: p.breath.value } }), q = { i: phraseOf(own, a + 1), ...y, from: a * piece.bar, units: many * piece.bar, held: many, steps, whole: y.long }; return Array.from({ length: Math.ceil((SHOWN + 1) / y.long) + 1 }, (_, j) => ({ ...q, start: j * y.long })); }
  const piece = PIECES[p.piece.value] ?? PIECES[0], out = []; let start = 0; for (let i = place; i < piece.phrases.length && start < SHOWN + 1; i++) { const y = play(piece, i, cut(piece, i), { free: p.free.value }); out.push({ i, ...y, from: piece.phrases[i][0], units: piece.phrases[i][1], start, whole: y.long }); start += y.long; } return out;
}
