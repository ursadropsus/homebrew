// PHRASING: goes between a player and what it plays, and makes phrases of its notes, the way somebody who plays the tune would: notes that belong together are joined and
// shaped, they set off a little late and arrive with weight, and before the next phrase there is a breath. Now and then a weak note is left out and the one before it sings on.
// To do that it has to know what comes next. A SEQUENCER says so itself (`ahead`); of any other player it remembers what came, and once that goes round it knows (`period`).
// What nobody can know (a keyboard, dice) goes through nearly as it comes. Chance is a sum over the step, so what is decided about a note can be asked before it is played.
// It takes notes like an instrument (noteOn / noteOff) and hands them on like a player, as CHANCE does.
import { fmt } from '../kit/params.js';
import { neighbourOf, throwOf } from './chance.js';
import { Player } from './sequencer.js';

export const GROUPS = { 'by ear': 0, 'half a bar': 8, '1 bar': 16, '2 bars': 32 };      // in 16th notes; new ones at the END
export const KEEPS = { 'always new': 0, '1 bar': 16, '2 bars': 32, '4 bars': 64, '8 bars': 128 };      // KEEP: how much goes round; new ones at the END
const LOOK = 48, LOOPS = [8, 12, 16, 24, 32, 48, 64], MANY = 8, LONGEST = 10, EARLY = 0.012, OVER = 0.03;      // LOOK: how far it reads back and ahead, in 16ths; LONGEST: how long the end of a phrase is held at most
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), strong = s => { let n = 0; while (n < 4 && s % 2 === 0) { s /= 2; n++; } return n; };      // how strong a step is in the bar

export class Phrasing extends Player {
  static type = 'phrase';
  static params() {
    return [
      { id: 'on', label: 'phrasing', options: ['off', 'on'], default: 1 },
      { id: 'join', label: 'joined', min: 0, max: 1, default: 0.9, fmt: fmt.pct },
      { id: 'breath', label: 'breath', min: 0, max: 1, default: 0.45, fmt: v => (v < 0.01 ? 'none' : Math.round((0.04 + 0.36 * v) * 1000) + ' ms') },
      { id: 'shape', label: 'shape', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'push', label: 'push + pull', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'leave', label: 'leave out', min: 0, max: 1, default: 0.25, fmt: fmt.pct },
      { id: 'orn', label: 'ornament', min: 0, max: 1, default: 0.2, fmt: fmt.pct },
      { id: 'group', label: 'phrases', options: Object.keys(GROUPS), mod: true, default: 0 },
      { id: 'keep', label: 'keep', options: Object.keys(KEEPS), mod: false, default: 0 },
      { id: 'kept', label: 'kept until', min: 0, max: 9999999, step: 1, mod: false, default: 0 },      // the step where what is kept ends (set by turning KEEP)
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.notes = new Map();        // id of a note that came in → what it became
    this.alive = new Set();        // all that sound
    this.held = []; this.past = new Map();      // player → { first, at: Map(step → pitch) }
    this.num = 0;
    this.spot = 0; this.kept = !!p.keep.value;
    this.unsubs.push(p.keep.on((v, source) => { if (v && !this.kept && source !== 'restore') this.capture(source); this.kept = !!v; }));
    this.from = null; this.heard = null;        // whose notes these are, and the last one: { s, at, loud, left }
  }
  get many() { return !!this.host.behind(this.host.seqTarget(this.id))?.dev?.many; }
  // ---------- KEEP: a way of playing the tune that somebody liked goes round ----------
  // which bar was just heard: this one once half of it is over, else the one before
  capture(source) {
    const s = this.host.running ? this.host.position(this.ac.currentTime) : this.spot; this.p.kept.set(16 * Math.max(1, Math.floor(s / 16 + 0.5)), source);
  }
  // All that chance decides hangs on the step. So with KEEP the dice of step s are those of the step it stands for: the last bars before `kept`, round and round
  same(s) { const L = KEEPS[this.p.keep.option]; if (!L) return s; const a = Math.max(0, this.p.kept.value - L); return a + ((s - a) % L + L) % L; }
  luck(s, k) { s = this.same(s); this.seed ??= [...this.id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7); return throwOf(this.seed, s, k); }      // two of them don't do the same

  // ---------- what comes next ----------
  // which player sent this? A note's name begins with it (a key played by hand has no player)
  sender(id) { const i = this.host.inst.get(String(id).split(/[:/]/)[0]); return i && i.id !== this.id && i.dev instanceof Player ? i : null; }
  // the players plugged into this one, for the picture before anything was heard
  source() { if (this.from && this.host.inst.get(this.from.id) === this.from) return this.from; return [...this.host.inst.values()].find(i => i.dev instanceof Player && i.dev !== this && this.host.seqTargets(i.id).some(t => t.id === this.id)) ?? null; }
  remember(src, s, pitch) {
    let m = this.past.get(src.id); if (!m || s < m.last) this.past.set(src.id, (m = { first: s, at: new Map() })); m.last = s; m.at.set(s, Math.max(pitch, m.at.get(s) ?? -Infinity));
    if (m.at.size > 260) { const q = m.at.keys().next().value; m.at.delete(q); m.first = m.at.keys().next().value; }
  }
  // after how many steps does what this player plays come again? 0 = it doesn't, or not yet
  period(src, s) {
    const m = this.past.get(src.id); if (!m) return 0; if (m.asked === s) return m.long; m.asked = s; m.long = 0;
    for (const L of LOOPS) {
      const a = Math.max(m.first + L, s - 2 * L + 1); if (s - a < Math.min(8, L) - 1) break; let same = 0, not = 0;
      for (let q = a; q <= s; q++) { const x = m.at.get(q), y = m.at.get(q - L); if (x == null && y == null) continue; if (x != null && y != null && Math.abs(x - y) < 0.6) same++; else not++; }
      if (same > 2 && not <= same * 0.15) { m.long = L; break; }
    }
    return m.long;
  }
  // the notes round step s: [{ s, pitch }], and whether what comes is known
  around(src, s) {
    const list = [], asks = src.dev.ahead?.(s) !== undefined, m = this.past.get(src.id), L = asks ? 0 : this.period(src, s);
    for (let q = Math.max(0, s - LOOK); q <= s + LOOK; q++) { const v = asks ? src.dev.ahead(q) : q <= s ? m?.at.get(q) : L ? m.at.get(q - L * Math.ceil((q - s) / L)) : null; if (v != null) list.push({ s: q, pitch: v }); }
    return { list, known: asks || L > 0 };
  }
  // the same, cut into phrases: every note gets a and b (first and last of its phrase), and `left` if it is left out
  read(src, s) {
    const { p } = this, key = [src.id, s, p.group.value, p.leave.value, p.keep.value, p.kept.value, this.past.get(src.id)?.at.size].join(); if (this.page?.key === key && this.ac.currentTime - this.page.t < 0.08) return this.page;
    const { list, known } = this.around(src, s), n = list.length, P = GROUPS[p.group.option], gap = i => (i >= 0 && i < n - 1 ? list[i + 1].s - list[i].s : 0), cut = Array(n).fill(false);
    for (let i = 0; i < n - 1; i++) cut[i] = P ? Math.floor(list[i].s / P) !== Math.floor(list[i + 1].s / P) : gap(i) > gap(i - 1) && gap(i) >= gap(i + 1) && i > 0;      // by ear: after a gap that is longer than the ones round it
    const runs = () => { const all = []; let a = 0; for (let i = 0; i < n; i++) if (cut[i] || i === n - 1) { all.push([a, i]); a = i + 1; } return all; };
    if (!P) for (const [a, b] of runs()) if (b - a >= MANY) for (let i = a + 2; i < b - 1; i++) if (list[i].s % (gap(i) >= 4 ? 32 : 16) === 0) cut[i] = true;      // no gaps to go by: it arrives on the first beat of a bar
    for (const [a, b] of runs()) {
      let top = a; for (let i = a; i <= b; i++) if (list[i].pitch > list[top].pitch) top = i;
      for (let i = a; i <= b; i++) {
        const x = Object.assign(list[i], { a, b, top: i === top, goal: i === b }), weak = i > a && i < b && i !== top && strong(x.s) < Math.max(strong(list[i - 1].s), strong(list[i + 1].s));
        x.left = known && weak && !list[i - 1].left && this.luck(x.s, 1) < p.leave.value * 0.8;
      }
    }
    return (this.page = { key, t: this.ac.currentTime, list, known });
  }
  // how much later than written a note comes, in s: late in the middle of a phrase, back in time at its end
  shift(list, i, step) {
    const x = list[i], from = list[x.a].s, run = list[x.b].s - from, a = this.p.push.value * 2, drift = (this.luck(from, 2) - 0.5) * 0.012, jitter = (this.luck(x.s, 3) - 0.5) * 0.005;
    const arc = run ? Math.min(0.05, 0.11 * run * step / (x.b - x.a)) * Math.sin(Math.PI * Math.min(1, (x.s - from) / run * 0.9 + 0.15)) + (x.goal ? 0.012 : 0) : 0.008;
    return Math.max(-0.018, a * (arc - EARLY + drift + jitter));
  }
  // how loud: rises towards the end of the phrase, more for high notes, and not every phrase the same
  weight(list, i) {
    const x = list[i], from = list[x.a].s, run = list[x.b].s - from, high = Math.max(...list.map(q => q.pitch)), low = Math.min(...list.map(q => q.pitch)), a = this.p.shape.value;
    const c = (run ? 0.6 + 0.24 * Math.sin(Math.PI * (0.15 + 0.6 * (x.s - from) / run)) + 0.19 * (high > low ? (x.pitch - low) / (high - low) : 0.5) + (x.goal ? 0.07 : 0) : 0.66) * (0.9 + 0.18 * this.luck(from, 4));
    return a < 0.5 ? 1 + (c - 1) * 2 * a : 0.84 + (c - 0.84) * (1 + (a - 0.5) * 2.6);
  }

  // ---------- notes from outside ----------
  noteOn(id, hz, at = 0, loud) {
    if (!this.host.running || this.busy) return false;             // busy: plugged into itself somehow
    const { p, host } = this, t = Math.max(at, this.ac.currentTime + 0.003), src = this.sender(id); if (!host.seqTarget(this.id)) return false;
    const was = this.notes.get(id), note = { id, hz, off: 0, start: t, to: null }; this.notes.set(id, note); this.held = [...this.held.filter(h => h.id !== id), { id, hz }];
    if (was && was.to == null) this.finish(was, t);                // the same key again, and nobody knew it would come
    if (!p.on.value || !src) { this.send(note, hz, t, loud); return true; }
    this.from = src; const step = 15 / host.tempo.value, s = Math.max(0, Math.round(host.position(t))), pitch = src.dev.ahead?.(s) ?? 12 * Math.log2(hz / host.home());
    this.spot = s; this.remember(src, s, pitch); const { list, known } = this.read(src, s), i = list.findIndex(x => x.s === s), x = list[i];
    if (!x) { this.send(note, hz, t, loud); return true; }
    if (x.left) { this.notes.set(id, { ...note, gone: true }); this.heard = { s, left: true }; return false; }
    note.off = known ? this.shift(list, i, step) : 0; note.start = Math.max(t + note.off, this.ac.currentTime + 0.003);
    const force = p.shape.value > 0 ? clamp((loud ?? 1) * this.weight(list, i), 0.12, 1) : loud; this.heard = { s, loud: force ?? 1 };
    let k = i + 1, long = 0; while (list[k]?.left) k++;
    if (known && list[k]) {
      long = (list[k].s - s) * step + this.shift(list, k, step) - note.off;
      if (x.goal) { const breath = p.breath.value > 0.005 ? Math.min(long * 0.6, 0.04 + 0.36 * p.breath.value) : -OVER; note.to = note.start + Math.min(long - breath, LONGEST * step); }
      else note.to = note.start + long + OVER;
      note.join = k > i + 1 ? Math.max(0.85, p.join.value) : p.join.value;      // where a note was left out, the one before it sings on
      this.later(note.to, () => this.finish(note, note.to));
    }
    const dear = x.top || x.goal || long >= 4 * step ? 1 : 0.15;
    if (known && long > 0.16 && this.luck(s, 5) < p.orn.value * 0.8 * dear) this.adorn(note, hz, force, long, s); else this.send(note, hz, note.start, force);
    return true;
  }
  // a quick note of the scale beside it: a turn away and back, or a touch just before
  adorn(note, hz, loud, long, s) {
    const to = this.host.seqTarget(this.id), soft = (loud ?? 1) * 0.75, t = note.start, up = this.luck(s, 7) < 0.35, other = hz * neighbourOf(this.host, to, hz, up ? 1 : -1), turn = long > 0.26 && this.luck(s, 6) < 0.6;
    const [a, b] = turn ? [Math.min(0.42 * long, 0.2), Math.min(0.68 * long, 0.31)] : [0, Math.min(0.065, 0.3 * long)], alive = () => this.alive.has(note);
    this.alive.add(note);
    const go = (at, f, l) => { if (at - this.ac.currentTime < 0.03) this.send(note, f, at, l); else this.later(at, () => alive() && this.send(note, f, at, l)); };
    if (turn) go(t, hz, loud); go(t + a, other, soft); go(t + b, hz, turn ? (loud ?? 1) * 0.85 : loud); note.least = t + b + 0.06;
  }
  // one sound of a note. The one it had before is let go a moment later, so they are joined
  send(note, hz, t, loud) {
    const list = this.everyone(hz), name = `${this.id}/${(this.num = (this.num + 1) % 100000)}`, old = note.now; this.busy = true; this.alive.add(note);
    try { for (const { to, hz } of list) if (to.dev.noteOn(name, hz, t, loud) !== false) this.host.sent?.(this.id, to.id, t, loud); } finally { this.busy = false; }
    note.now = { name, to: list.map(x => x.to) }; if (old) this.hush(old, t + 0.012);
  }
  hush({ name, to }, t) { for (const x of to) x.dev?.noteOff(name, t); }
  finish(note, t) {
    if (!this.alive.has(note)) return; const end = Math.max(t, note.least ?? note.start + 0.04);
    const off = () => { if (this.alive.delete(note) && note.now) this.hush(note.now, end); }; if (end - this.ac.currentTime > 0.05) this.later(end, off); else off();
  }
  noteOff(id, at = 0) {
    this.held = this.held.filter(h => h.id !== id); const note = this.notes.get(id); if (!note || this.busy) return; this.notes.delete(id); if (note.gone) return;
    const own = Math.max(at || 0, this.ac.currentTime) + note.off; if (note.to == null) { this.finish(note, own); return; }      // nobody knows what comes: as long as it was held
    if (own < note.to) this.finish(note, own + (note.to - own) * note.join);      // else it ends at `to`, that is arranged already
  }
  leave(to) { for (const n of this.alive) if (n.now?.to.includes(to)) { to.dev?.noteOff(n.now.name); n.now.to = n.now.to.filter(x => x !== to); } }
  drop() { super.drop(); for (const n of this.alive ?? []) if (n.now) this.hush(n.now); this.alive?.clear(); this.notes?.clear(); this.past?.clear(); this.held = []; this.heard = this.page = null; }
}
