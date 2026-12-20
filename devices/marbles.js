// MARBLES: marbles fall past pegs and bars that the player puts on a board, and every hit is a note: left is low, right is high.
// The fall is worked out ahead of time (physics without dice), so a hit can be scheduled for exactly its moment, and the same
// start always gives the same fall: a pattern. ON THE BEAT pulls each hit to the nearest step; the picture then runs a little
// faster or slower between two hits, so a marble always touches when it sounds.
import { fmt } from '../kit/params.js';
import { Player } from './sequencer.js';
import { keyOf } from './melody.js';

export const BOARD = { w: 380, h: 372, ball: 7, peg: 10, bar: 33, thick: 5 };      // px; bar: half its length, thick: half its height
export const PIECES = 24, KINDS = ['none', 'peg', 'bar'];
const [NONE, PEG, BAR] = [0, 1, 2];
// both lists only grow at the END
const EVERY = { beat: 4, '2 beats': 8, bar: 16, '2 bars': 32, '4 bars': 64, '3 steps': 3, '6 steps': 6 };        // in 16th notes
export const GRID = { '1/16': 1, '1/8': 2, '1/4': 4, '1/8 triplet': 4 / 3, '1/16 triplet': 2 / 3 };
const STEP = 1 / 480, KEEP = 8;                    // the physics' own small steps, and how many of them between two remembered places
const MOST = 24, LONGEST = 14;                     // marbles at once, seconds one may take
const QUIET = 38;                                  // px/s: softer touches make no sound (rolling)
// the board a new one starts with: [kind, x, y, turn]
const START = [[PEG, .63, .23], [BAR, .46, .28, 25], [PEG, .26, .18], [BAR, .9, .28, 20], [PEG, .7, .37], [BAR, .34, .51, 0], [BAR, .58, .62, 20], [BAR, .8, .59, -20], [PEG, .15, .6], [PEG, .34, .72], [PEG, .79, .79], [PEG, .18, .8], [PEG, .63, .8]];

// how a marble would fall on a board that isn't there yet: its hits. list: as START; at: where it's dropped (0..1)
export function tryOut(list, at, pull, spring) {
  const me = { pull, spring, pieces: list.map(([kind, x, y, turn = 0], i) => shape(i + 1, kind, x * BOARD.w, y * BOARD.h, turn)), keep() {} };
  const m = { n: 0, x: BOARD.ball + at * (BOARD.w - 2 * BOARD.ball), y: -BOARD.ball, vx: 0, vy: 0, slow: 0, path: [], hits: [], last: null, end: null };
  Marbles.prototype.fall.call(me, m, LONGEST);
  return m;
}
const shape = (n, kind, x, y, turn) => { const a = turn * Math.PI / 180, l = BOARD.bar - BOARD.thick; return { n, kind, x, y, dx: Math.cos(a) * l, dy: Math.sin(a) * l, r: BOARD.ball + (kind === PEG ? BOARD.peg : BOARD.thick) }; };
// a new board: pieces well apart, so marbles can get through, and the liveliest of a few dozen
export function randomBoard(at = 0.36, pull = 620, spring = 0.6) {
  let best = null, most = -1;
  for (let k = 0; k < 40; k++) {
    const list = scatter(), { hits, end } = tryOut(list, at, pull, spring), worth = Math.min(10, hits.length) + new Set(hits.map(q => q.n)).size - Math.max(0, end - 5) * 3;
    if (worth > most) { most = worth; best = list; }
  }
  return best;
}
function scatter() {
  const out = [];
  for (let tries = 0; out.length < 13 && tries < 400; tries++) {
    const kind = Math.random() < 0.55 ? PEG : BAR, x = 0.1 + Math.random() * 0.8, y = 0.14 + Math.random() * 0.76;
    if (out.some(q => Math.hypot((q[1] - x) * BOARD.w, (q[2] - y) * BOARD.h) < 52 + (kind === BAR) * 14 + (q[0] === BAR) * 14)) continue;
    out.push([kind, +x.toFixed(2), +y.toFixed(2), kind === BAR ? Math.round((Math.random() * 2 - 1) * 7) * 5 : 0]);
  }
  return out;
}

export class Marbles extends Player {
  static type = 'marbles';
  static params() {
    const still = { mod: false };
    return [
      { id: 'on', label: 'marbles', options: ['off', 'on'], default: 1 },
      { id: 'start', label: 'drop at', min: 0, max: 1, default: 0.36, fmt: fmt.pct },
      { id: 'every', label: 'every', options: Object.keys(EVERY), mod: true, default: 2 },
      { id: 'gravity', label: 'gravity', min: 120, max: 2600, curve: 'log', default: 620, fmt: v => (v < 250 ? 'moon ' : '') + Math.round(v / 6.2) + '%' },
      { id: 'bounce', label: 'bounce', min: 0.2, max: 0.95, default: 0.6, fmt: fmt.pct },
      { id: 'beat', label: 'on the beat', min: 0, max: 1, default: 1, fmt: v => (v < 0.01 ? 'free' : v > 0.99 ? 'on the beat' : fmt.pct(v)) },
      { id: 'grid', label: 'steps', options: Object.keys(GRID), mod: true, default: 0 },
      { id: 'range', label: 'range', min: 3, max: 20, step: 1, mod: true, default: 10, fmt: v => v + ' notes' },
      { id: 'length', label: 'note length', min: 0.04, max: 4, curve: 'log', default: 0.35, fmt: fmt.sec },
      { id: 'touch', label: 'loud + soft', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'chance', label: 'chance', min: 0, max: 1, default: 0, fmt: fmt.pct },
      ...Array.from({ length: PIECES }, (_, i) => { const [kind = NONE, x = 0.5, y = 0.5, turn = 0] = START[i] ?? [], n = i + 1; return [
        { id: `k${n}`, label: `piece ${n}`, options: KINDS, default: kind, ...still },
        { id: `x${n}`, label: `piece ${n} across`, min: 0, max: 1, default: x, fmt: fmt.pct, ...still },
        { id: `y${n}`, label: `piece ${n} down`, min: 0, max: 1, default: y, fmt: fmt.pct, ...still },
        { id: `t${n}`, label: `piece ${n} turn`, min: -90, max: 90, step: 5, default: turn, fmt: v => v + '°', ...still },
      ]; }).flat(),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.marbles = [];
    this.hits = [];                // what sounded, for the picture: [{ t, piece, loud }]
    this.live = new Map();         // note id → the device it sounds on
    this.beatAt = null;            // a step of the rack's clock: { s, t (without swing), dur }
    this.read();
    const moved = () => { if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; this.read(); this.again(); }); } };
    for (let n = 1; n <= PIECES; n++) for (const k of 'kxyt') this.unsubs.push(p[k + n].on(moved));
    this.unsubs.push(p.gravity.on(moved), p.bounce.on(moved));
  }
  // the board as the physics needs it
  read() {
    const { p } = this;
    this.pieces = [];
    for (let n = 1; n <= PIECES; n++) {
      const kind = p['k' + n].value; if (kind === NONE) continue;
      this.pieces.push(shape(n, kind, p['x' + n].value * BOARD.w, p['y' + n].value * BOARD.h, p['t' + n].value));
    }
    this.pull = p.gravity.value; this.spring = p.bounce.value;
  }

  // ---------- falling ----------
  // t: when it's let go. x, y: where
  letFall(t, x = BOARD.ball + this.p.start.value * (BOARD.w - 2 * BOARD.ball), y = -BOARD.ball) {
    const luck = this.p.chance.value, toss = () => (luck ? (Math.random() * 2 - 1) * luck : 0);
    const m = { t0: t, n: 0, x: Math.min(BOARD.w - BOARD.ball, Math.max(BOARD.ball, x + toss() * 70)), y, vx: toss() * 60, vy: 0, slow: 0, path: [], hits: [], sent: 0, last: null, end: null, id: (this.born = (this.born ?? 0) + 1) };
    this.keep(m);
    this.marbles.push(m);
    if (this.marbles.length > MOST) this.marbles.shift();
    return m;
  }
  keep(m) { m.path.push({ x: m.x, y: m.y, vx: m.vx, vy: m.vy, slow: m.slow, last: m.last }); }
  // on to this moment (seconds after it was let go)
  fall(m, until) {
    const { pieces, pull, spring } = this, { w, h, ball } = BOARD, steps = Math.min(LONGEST, until) / STEP;
    while (m.end == null && m.n < steps) {
      m.vy += pull * STEP;
      m.x += m.vx * STEP; m.y += m.vy * STEP;
      if (m.x < ball) { m.x = ball; m.vx = Math.abs(m.vx) * 0.6; } else if (m.x > w - ball) { m.x = w - ball; m.vx = -Math.abs(m.vx) * 0.6; }
      for (const q of pieces) {
        let ox = m.x - q.x, oy = m.y - q.y;
        if (ox * ox + oy * oy > 2500) continue;
        if (q.kind === BAR) { const u = Math.max(-1, Math.min(1, (ox * q.dx + oy * q.dy) / (q.dx * q.dx + q.dy * q.dy))); ox -= u * q.dx; oy -= u * q.dy; }
        const d = Math.hypot(ox, oy);
        if (d >= q.r) continue;
        const nx = d > 1e-6 ? ox / d : 0, ny = d > 1e-6 ? oy / d : -1, into = -(m.vx * nx + m.vy * ny);
        m.x += nx * (q.r - d); m.y += ny * (q.r - d);
        if (into <= 0) continue;
        const back = into < QUIET ? 1 : 1 + spring;        // a tired marble rolls
        m.vx += nx * into * back; m.vy += ny * into * back;
        const raw = m.n * STEP;
        if (into >= QUIET && !(m.last && m.last.n === q.n && raw - m.last.raw < 0.05)) { m.last = { n: q.n, raw }; m.hits.push({ raw, n: q.n, x: q.x, y: q.y, speed: into, at: null }); }
      }
      // one that lies still is pushed on, always the same way
      m.slow = m.vx * m.vx + m.vy * m.vy < 150 ? m.slow + 1 : 0;
      if (m.slow > 160) { m.slow = 0; m.vx += m.x < w / 2 ? 70 : -70; m.vy -= 60; }
      m.n++;
      if (m.n % KEEP === 0) this.keep(m);
      if (m.y > h + ball * 2 || m.n * STEP >= LONGEST) m.end = m.n * STEP;
    }
  }
  // the board changed: what hasn't sounded yet is worked out anew, from where each marble is now
  again() {
    const now = this.ac.currentTime;
    for (const m of this.marbles) {
      const from = Math.max(0, now - m.t0 + 0.03, m.sent ? m.hits[m.sent - 1].raw + STEP * KEEP : 0), i = Math.ceil(from / (STEP * KEEP));
      if (i >= m.path.length) continue;
      m.path.length = i + 1;
      Object.assign(m, m.path[i], { n: i * KEEP, end: null });
      m.hits = m.hits.filter((q, k) => k < m.sent || q.raw < m.n * STEP);
    }
  }
  // where a marble is, so long after it was let go
  where(m, raw) {
    const at = Math.max(0, raw / (STEP * KEEP)), i = Math.min(m.path.length - 1, Math.floor(at)), a = m.path[i], b = m.path[i + 1] ?? a, f = Math.min(1, at - i);
    return [a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f];
  }

  // ---------- in time ----------
  swing(s) { return s % 2 === 1 ? (this.host.swing?.value ?? 0) * this.beatAt.dur * 0.66 : 0; }
  onBeat(t) {
    const b = this.beatAt, k = this.p.beat.value;
    if (!b || !k) return t;
    const div = GRID[this.p.grid.option], q = Math.round((b.s + (t - b.t) / b.dur) / div) * div;
    return t + (b.t + (q - b.s) * b.dur + this.swing(Math.abs(q)) - t) * k;
  }
  step(s, t, dur) {
    this.beatAt = { s, t, dur };
    this.beatAt.t = t - this.swing(s);
    if (this.p.on.value && s % EVERY[this.p.every.option] === 0) this.letFall(t);
  }
  tick(now, until) {
    if (!this.host.running) return;
    // far enough ahead that a hit can still be pulled forward
    const ahead = until + 0.12 + (this.beatAt ? this.beatAt.dur * GRID[this.p.grid.option] / 2 : 0);
    for (const m of this.marbles) {
      this.fall(m, ahead - m.t0);
      let prev = m.sent ? m.hits[m.sent - 1] : null;
      for (let i = m.sent; i < m.hits.length; i++) {
        const q = m.hits[i];
        q.at = Math.max(this.onBeat(m.t0 + q.raw), prev?.at ?? 0, now + 0.005);
        if (q.at < until) { q.silent = !!prev && prev.n === q.n && q.at - prev.at < 0.02; m.sent = i + 1; if (!q.silent) this.sound(q); }
        prev = q;
      }
    }
    this.marbles = this.marbles.filter(m => m.end == null || now < m.t0 + m.end + 0.5);
  }
  degree(x) { const n = this.p.range.value; return Math.min(n - 1, Math.floor(x / BOARD.w * n)); }
  hzOf(x, target = this.host.seqTarget(this.id)) { return target ? keyOf(this.host.home(), this.host.tuning(target)).degreeHz(this.degree(x)) : null; }
  sound(q) {
    const { p } = this, loud = 1 - p.touch.value * (1 - Math.max(0.12, Math.min(1, q.speed / 480) ** 0.8));
    this.hits.push({ t: q.at, n: q.n, loud, x: q.x });
    if (this.hits.length > 60) this.hits.shift();
    this.later(q.at, () => this.host.landed?.(this.host.seqTarget(this.id)?.id, q.x / BOARD.w, q.y / BOARD.h, q.at));
    this.later(q.at, () => this.ring(this.hzOf(q.x), q.at, q.at + p.length.value, loud));
  }
  // an instrument with many voices gets every hit as a note of its own; a LEAD goes from one to the next
  ring(hz, t, end, loud) {
    const target = this.host.seqTarget(this.id);
    if (!target?.dev || !hz) return;
    if (!target.dev.many) { this.play(hz, t, end, loud); return; }
    const id = `${this.id}:${(this.count = (this.count + 1) % 1000)}`;
    if (target.dev.noteOn(id, hz, t, loud) === false) return;
    this.live.set(id, target);
    this.later(end, () => { this.live.delete(id); target.dev?.noteOff(id, end); });
  }
  // a piece touched by hand: hear its note
  hear(x, n) { const t = this.ac.currentTime + 0.01; this.hits.push({ t, n, loud: 0.8, x }); this.ring(this.hzOf(x), t, t + this.p.length.value, 0.8); }
  // switched off, no more marbles come by themselves; those in the air fall on
  silence() {}
  stop() { this.marbles = []; this.hits = []; super.drop(); for (const [id, target] of this.live) target.dev?.noteOff(id); this.live.clear(); }
  allNotesOff() { this.stop(); }
  dispose() { this.stop(); super.dispose(); }
}
