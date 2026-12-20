// PINBALL: a small table that plays itself until you step in. Every bumper is a sound: drums of its own (the sounds of DRUMS), and bells that
// play a note, left low and right high; plugged into an instrument, the bells play that instead.
// A ball is worked out ahead, as in MARBLES, but only up to its next few hits, and a flipper moved by hand changes it from the place where
// you see it. Between two hits its time runs a little faster or slower, so that it hits on the beat; a flipper is never moved to the beat.
import { fmt } from '../kit/params.js';
import { Player } from './sequencer.js';
import { GRID } from './marbles.js';
import { Hits, SOUNDS, KITS, SOFT } from './drumkit.js';

// px. The walls are also in bodies/pinball/layout.json ("walls"), where the picture of the table comes from
export const TABLE = { w: 372, h: 520, lane: 342, gate: 150, ball: 8, bumper: 18, flip: { y: 462, left: 104, right: 238, long: 56, thick: 6, down: 28, up: -30 } };
export const KINDS = ['none', 'kick', 'snare', 'hi-hat', 'clap', 'tom', 'bell'];      // grows at the END
const BELL = 6, KIT_ROW = { 1: 0, 2: 1, 3: 3, 4: 2, 5: 5 };                           // a bumper's place in a KIT
export const PIECES = 12, EDGE = [24, 58, 54, 150];                                   // where bumpers can be: left, top, right, bottom
const STEP = 1 / 480, KEEP = 4, MOST = 5, FAST = 1500, RAD = Math.PI / 180, SWING = 17;      // SWING: how fast a flipper turns, rad/s
const START = [[1, .46, .21], [2, .7, .47], [3, .58, .62], [6, .25, .23], [6, .66, .25], [6, .12, .37], [4, .51, .34], [3, .36, .48]];

const corner = (cx, cy, r, a, b) => Array.from({ length: 11 }, (_, i) => { const t = (a + (b - a) * i / 10) * RAD; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
const { w: W, h: H, lane: LANE, gate: GATE, flip: F } = TABLE;
const lines = path => path.slice(1).map((b, i) => [...path[i], ...b]);
const WALLS = [
  ...lines([[0, 404], ...corner(90, 90, 90, 180, 270), ...corner(W - 90, 90, 90, 270, 360), [W, H]]),
  ...lines([[0, 404], [F.left, F.y]]), ...lines([[LANE, 404], [F.right, F.y]]), [LANE, GATE, LANE, H],
].map(line);
const DOOR = line([LANE, GATE, W, GATE - 34]);             // shut behind a ball that has left the lane
function line([x, y, X, Y]) { const dx = X - x, dy = Y - y; return { x, y, dx, dy, l2: dx * dx + dy * dy }; }
// the same "chance" every time for the same ball and moment
const luck = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

export class Pinball extends Hits(Player) {
  static type = 'pinball';
  static family = 'instrument';
  static params() {
    const still = { mod: false };
    return [
      { id: 'on', label: 'plays itself', options: ['off', 'on'], default: 1 },
      { id: 'skill', label: 'how well', min: 0, max: 1, default: 0.9, fmt: fmt.pct },
      { id: 'balls', label: 'balls', min: 1, max: 4, step: 1, mod: true, default: 1, fmt: v => v + (v === 1 ? ' ball' : ' balls') },
      { id: 'slope', label: 'slope', min: 150, max: 1400, curve: 'log', default: 700, fmt: v => Math.round(v / 7) + '%' },
      { id: 'kick', label: 'bumper kick', min: 60, max: 1000, default: 480, fmt: v => Math.round(v / 4.8) + '%' },
      { id: 'beat', label: 'on the beat', min: 0, max: 1, default: 1, fmt: v => (v < 0.01 ? 'free' : v > 0.99 ? 'on the beat' : fmt.pct(v)) },
      { id: 'grid', label: 'steps', options: Object.keys(GRID), mod: true, default: 0 },
      { id: 'kit', label: 'kit', options: Object.keys(KITS), default: 4 },
      { id: 'range', label: 'range', min: 3, max: 20, step: 1, mod: true, default: 10, fmt: v => v + ' notes' },
      { id: 'length', label: 'bell length', min: 0.04, max: 4, curve: 'log', default: 0.6, fmt: fmt.sec },
      { id: 'touch', label: 'loud + soft', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'noise', label: 'machine', min: 0, max: 1, default: 0.4, fmt: fmt.pct },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      ...Array.from({ length: PIECES }, (_, i) => { const [kind = 0, x = 0.5, y = 0.5] = START[i] ?? [], n = i + 1; return [
        { id: `k${n}`, label: `bumper ${n}`, options: KINDS, default: kind, ...still },
        { id: `x${n}`, label: `bumper ${n} across`, min: 0, max: 1, default: x, fmt: fmt.pct, ...still },
        { id: `y${n}`, label: `bumper ${n} down`, min: 0, max: 1, default: y, fmt: fmt.pct, ...still },
      ]; }).flat(),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.lvl = this.gain(0);
    const into = this.gain(1), hot = this.gain(1 / 8), soft = this.ac.createWaveShaper(); soft.curve = SOFT; soft.oversample = '4x';
    hot.connect(soft).connect(into).connect(this.lvl);
    this.rows = [{ into, hot }]; this.now = 0; this.made = [];
    this.makeNoise();
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.balls = [];
    this.hits = [];                        // what sounded, for the picture: [{ t, n, loud }]
    this.hands = { left: false, right: false };
    this.mine = -1;                        // until when the player has the flippers
    this.live = new Map();                 // note id → the device it sounds on
    this.beatAt = null;
    this.score = 0; this.best = 0; this.lost = null;
    this.read();
    const moved = () => { if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; this.read(); for (const m of this.balls) this.rewind(m); }); } };
    for (const [id, q] of Object.entries(p)) if (/^[kxy]\d+$/.test(id) || ['slope', 'kick', 'on', 'skill'].includes(id)) this.unsubs.push(q.on(moved));
    this.watch([p.level]);
  }
  apply() { this.to(this.lvl.gain, this.p.level.value ** 2 * 1.1, 0.04); }
  read() {
    const { p } = this;
    this.pieces = [];
    for (let n = 1; n <= PIECES; n++) if (p['k' + n].value) this.pieces.push({ n, kind: p['k' + n].value, x: p['x' + n].value * W, y: p['y' + n].value * H });
    Object.assign(this, { pull: p.slope.value, push: p.kick.value, skill: p.on.value ? p.skill.value : 0 });
  }

  // ---------- the ball ----------
  // a ball's state, as numbers only, so any moment can be kept and gone back to. a, b: the angles of the left and right flipper
  static fresh(id, power) {
    return { id, n: 0, x: W - 15, y: H - 44, vx: 0, vy: -power, a: F.down, b: F.down, up: 0, tries: 0, near: false, hit: 0, since: 0, free: false, end: null, slow: 0 };
  }
  // how hard it has to be shot to get round the top
  force(power) { return Math.min(FAST, Math.sqrt(2 * this.pull * (H - 60)) * (0.55 + 0.75 * power)); }
  launch(t = this.ac.currentTime + 0.02, power = 0.75) {
    if (this.balls.length >= MOST) return;
    this.born = (this.born ?? 0) + 1;
    const m = Pinball.fresh(this.born, this.force(power));
    Object.assign(m, { path: [], from: 0, nodes: [{ raw: 0, at: t }], left: [], right: [], auto: 0 });
    for (const s of ['left', 'right']) if (this.hands[s]) m[s].push([0, 1]);
    if (t < this.mine) m.auto = this.mine - t;
    this.keep(m); this.balls.push(m);
    this.later(t, () => this.clack(t, 0.9, 150));
    return m;
  }
  keep(m) { const { id, n, x, y, vx, vy, a, b, up, tries, near, hit, since, free, end, slow } = m; m.path.push({ id, n, x, y, vx, vy, a, b, up, tries, near, hit, since, free, end, slow }); }
  // is this flipper held at this moment? left and right hold [when, 1 or 0]
  held(list, raw) { let v = 0; for (const [t, on] of list) { if (t > raw) break; v = on; } return v; }
  // one small step; returns what it hit: a bumper, 'flip' or null
  move(m) {
    const { pull, push, pieces } = this, r = TABLE.ball, raw = m.n * STEP;
    let got = null;
    m.vy += pull * STEP;
    const v = Math.hypot(m.vx, m.vy); if (v > FAST) { m.vx *= FAST / v; m.vy *= FAST / v; }
    m.x += m.vx * STEP; m.y += m.vy * STEP;
    const touch = (nx, ny, deep, spring) => { m.x += nx * deep; m.y += ny * deep; const into = -(m.vx * nx + m.vy * ny); if (into > 0) { const k = into < 24 ? 1 : 1 + spring; m.vx += nx * into * k; m.vy += ny * into * k; } return into; };
    const wall = (q, thick, spring) => {
      const u = Math.max(0, Math.min(1, ((m.x - q.x) * q.dx + (m.y - q.y) * q.dy) / q.l2)), ox = m.x - q.x - u * q.dx, oy = m.y - q.y - u * q.dy, d = Math.hypot(ox, oy), need = r + thick;
      if (d < need && d > 1e-6) touch(ox / d, oy / d, need - d, spring);
    };
    for (const q of WALLS) wall(q, 0, 0.5);
    if (!m.free && m.x < LANE - 4) m.free = true;
    if (m.free) wall(DOOR, 0, 0.5);
    for (const q of pieces) {
      const ox = m.x - q.x, oy = m.y - q.y, d = Math.hypot(ox, oy), need = r + TABLE.bumper;
      if (d >= need) continue;
      const nx = d > 1e-6 ? ox / d : 0, ny = d > 1e-6 ? oy / d : -1, into = touch(nx, ny, need - d, 0.5);
      if (into <= 0) continue;
      const out = m.vx * nx + m.vy * ny, more = Math.max(0, push - out), turn = (luck(m.id, m.hit) - 0.5) * 0.22;      // never quite the same way twice, or it could bounce for ever
      m.vx += nx * more; m.vy += ny * more;
      [m.vx, m.vy] = [m.vx * Math.cos(turn) - m.vy * Math.sin(turn), m.vx * Math.sin(turn) + m.vy * Math.cos(turn)];
      m.hit++; m.since = 0;
      got = { n: q.n, kind: q.kind, x: q.x, y: q.y, speed: into };
    }
    // who moves the flippers: the player, or the table by itself
    if (m.y < 380) m.near = false;
    if (this.skill && raw >= m.auto && m.free && m.up < raw && m.vy > -30) {
      for (const [side, way] of [[F.left, 1], [F.right, -1]]) {
        const along = (m.x - side) * way / (F.long * Math.cos(F.down * RAD)), above = F.y + (m.x - side) * way * Math.tan(F.down * RAD) - m.y;
        if (along < 0.42 || along > 1.15 || above < 0 || above > r + F.thick + 4 + Math.max(0, m.vy) * 0.035) continue;
        if (!m.near) { m.near = true; m.tries++; }
        if (luck(m.id + 0.5, m.tries) < this.skill) m.up = raw + 0.13;
      }
    }
    const auto = raw < m.up;
    for (const s of ['left', 'right']) {
      const key = s === 'left' ? 'a' : 'b', way = s === 'left' ? 1 : -1, want = auto || this.held(m[s], raw) ? F.up : F.down, was = m[key], most = SWING / RAD * STEP;
      const now = m[key] = was + Math.max(-most, Math.min(most, want - was)), a = now * RAD, dx = Math.cos(a) * way, dy = Math.sin(a), px = F[s];
      const u = Math.max(0, Math.min(F.long, (m.x - px) * dx + (m.y - F.y) * dy)), ox = m.x - px - u * dx, oy = m.y - F.y - u * dy, d = Math.hypot(ox, oy), need = r + F.thick;
      if (d >= need || d < 1e-6) continue;
      const nx = ox / d, ny = oy / d, w = (now - was) * RAD / STEP, sx = -dy * u * w * way * way, sy = dx * way * u * w;      // how fast the flipper itself moves there
      m.x += nx * (need - d); m.y += ny * (need - d);
      const into = -((m.vx - sx * way) * nx + (m.vy - sy) * ny);
      if (into > 0) { const k = into < 30 ? 1 : 1.35; m.vx += nx * into * k; m.vy += ny * into * k; if (into > 60 || w) got ??= 'flip'; }
    }
    // a bumper right beside a wall could push it through: never outside the table
    const cx = Math.max(90, Math.min(W - 90, m.x)), ox = m.x - cx, oy = Math.min(0, m.y - 90), d = Math.hypot(ox, oy), most = oy ? 90 - r : W;
    if (d > most) { m.x = cx + ox / d * most; m.y = 90 + oy / d * most; }
    m.x = Math.max(r, Math.min(W - r, m.x));
    m.since += STEP;
    m.slow = m.vx * m.vx + m.vy * m.vy < 60 ? m.slow + 1 : 0;
    if (m.slow > 240 && (m.y < 440 || (this.skill && raw >= m.auto))) { m.slow = 0; m.vy -= 90; m.vx += m.x < LANE / 2 ? 60 : -60; }
    m.n++;
    if (m.y > H + 12 && m.free) m.end = m.n * STEP;                                 // lost
    if (!m.free && m.vy > 0 && m.y > H - 43) m.end = m.n * STEP;                     // not hard enough: back on the plunger
    return got;
  }
  go(m, until, stop) {
    const last = until / STEP - 1e-6;
    while (m.end == null && m.n < last) {
      const got = this.move(m);
      if (m.n % KEEP === 0) this.keep(m);
      if (got && stop) return got;
    }
    return null;
  }

  // ---------- in time ----------
  // a ball's own time (raw) at a moment of the rack, and back: nodes are its hits, in between it runs evenly
  raw(m, t) {
    const i = m.nodes.findLastIndex(q => q.at <= t), a = m.nodes[Math.max(0, i)], b = m.nodes[i + 1];
    if (i < 0) return 0;
    return b ? a.raw + (b.raw - a.raw) * (t - a.at) / Math.max(1e-4, b.at - a.at) : a.raw + t - a.at;
  }
  swing(s) { return Math.abs(s % 2) === 1 ? (this.host.swing?.value ?? 0) * this.beatAt.dur * 0.66 : 0; }
  onBeat(t, from) {
    const b = this.beatAt, k = this.p.beat.value;
    if (!b || !k) return Math.max(t, from);
    const div = GRID[this.p.grid.option], at = q => b.t + (q - b.s) * b.dur + this.swing(q);
    let q = Math.round((b.s + (t - b.t) / b.dur) / div) * div;
    while (at(q) < from) q += div;
    return Math.max(from, t + (at(q) - t) * k);
  }
  // the next hits, far enough ahead to be scheduled
  plan(m, until) {
    while (m.end == null && m.nodes.at(-1).at < until + 0.3) {
      const last = m.nodes.at(-1), got = this.go(m, last.raw + 0.5, true), raw = m.n * STEP, ideal = last.at + (raw - last.raw);
      if (!got || got === 'flip') { if (raw > last.raw) m.nodes.push({ raw, at: ideal }); continue; }
      const before = m.nodes.findLast(q => q.hit)?.at ?? -1, gap = this.beatAt ? this.beatAt.dur * GRID[this.p.grid.option] * 0.6 * this.p.beat.value : 0;
      const at = this.onBeat(ideal, Math.max(last.at + (raw - last.raw) * 0.4, before + Math.max(0.03, gap)));
      m.nodes.push({ raw, at, hit: got });
    }
    if (m.end != null && m.over == null) m.over = m.nodes.at(-1).at + Math.max(0, m.end - m.nodes.at(-1).raw);
  }
  // something changed: go on from the place where the ball is seen now. A hit is only final about 25 ms before it sounds
  rewind(m, change) {
    const now = this.ac.currentTime, sent = m.nodes.findLast(q => q.done && q.at > now), t = sent ? sent.at : Math.max(now, m.nodes[0].at), raw = sent ? sent.raw : this.raw(m, now);
    if (m.over != null && now >= m.over) return;
    const i = m.path.findLastIndex(q => q.n * STEP <= raw);
    if (i < 0) return;
    m.path.length = i + 1;
    Object.assign(m, m.path[i], { over: null });
    this.go(m, raw, false);
    change?.(raw);
    const kept = m.nodes.filter(q => q === sent || (q.at <= t && q.raw <= raw)); for (const q of m.nodes) if (!kept.includes(q)) q.dead = true;
    m.nodes = [...kept, ...(sent ? [] : [{ raw: Math.max(raw, m.n * STEP), at: t }])];
    this.plan(m, now + 0.15);
  }
  // a flipper by hand. The table keeps its hands off for a while
  flip(side, on) {
    if (!this.host.running || this.hands[side] === on) return;
    const now = this.ac.currentTime;
    this.hands[side] = on; this.mine = now + 4;
    for (const m of this.balls) this.rewind(m, raw => { m[side].push([raw, +on]); m.auto = raw + 4; m.up = Math.min(m.up, raw); });
    if (on) this.clack(now + 0.004, 0.55, 420);
  }
  step(s, t, dur) {
    this.beatAt = { s, t, dur };
    this.beatAt.t = t - this.swing(s);
    // by itself it shoots a new ball on the next bar, more of them a beat apart
    if (!this.p.on.value || t < this.mine) return;
    if (s % (this.balls.length ? 4 : 8) === 0 && this.balls.filter(m => m.over == null).length < this.p.balls.value) this.launch(t, 0.62 + 0.38 * Math.random());
  }
  tick(now, until) {
    if (!this.host.running) return;
    for (const m of this.balls) {
      this.plan(m, until);
      for (const q of m.nodes) if (q.hit && !q.sent && q.at < until) { q.sent = true; this.sound(q); }
      // what's long past is forgotten
      const old = m.nodes.findLastIndex(q => q.at < now - 1); if (old > 0) m.nodes.splice(0, old);
      const gone = m.path.findIndex(q => q.n * STEP > m.nodes[0].raw - 0.5); if (gone > 200) m.path.splice(0, gone);
      for (const s of ['left', 'right']) if (m[s].length > 40) m[s].splice(0, 20);
    }
    for (const m of this.balls) if (m.over != null && m.over < now && !m.told) { m.told = true; this.lost = now; if (m.free) this.clack(now + 0.01, 0.5, 90); }
    this.balls = this.balls.filter(m => m.over == null || now < m.over + 0.3);
    if (!this.balls.length && this.score) { this.best = Math.max(this.best, this.score); this.score = 0; }
  }
  // where a ball is seen now: [x, y, left flipper, right flipper]
  seen(m, now, back = 0) {
    const at = (this.raw(m, now) - back) / STEP, list = m.path, i = Math.max(0, Math.min(list.length - 1, Math.floor((at - list[0].n) / KEEP))), a = list[i], b = list[i + 1] ?? a, f = b === a ? 0 : Math.max(0, Math.min(1, (at - a.n) / (b.n - a.n)));
    return ['x', 'y', 'a', 'b'].map(k => a[k] + (b[k] - a[k]) * f);
  }

  // ---------- sound ----------
  degree(x) { const n = this.p.range.value; return Math.max(0, Math.min(n - 1, Math.floor(x / LANE * n))); }
  target() { return this.host.seqTarget(this.id); }
  hzOf(x) { const to = this.target(); return this.host.noteOf(to ?? this, this.degree(x)) * (to ? 1 : 2); }
  sound(node) {
    const { hit: q, at } = node;
    const loud = 1 - this.p.touch.value * (1 - Math.max(0.2, Math.min(1, q.speed / 420) ** 0.8));
    this.later(at, () => {
      if (node.dead) return;                 // a flipper changed the ball's way meanwhile
      node.done = true;
      this.hits.push({ t: at, n: q.n, loud });
      if (this.hits.length > 60) this.hits.shift();
      this.score++;
      const to = q.kind === BELL ? this.target() : null;
      this.host.landed?.(to ? to.id : this.id, q.x / LANE, q.y / H, at);
      this.hit(q.kind, q.x, at, loud);
    });
  }
  hit(kind, x, t, loud = 0.8) {
    if (kind === BELL) { if (this.target()) this.ring(this.hzOf(x), t, t + this.p.length.value, loud); else this.bell(this.hzOf(x), t, loud); return; }
    this.made = [];
    SOUNDS[KITS[this.p.kit.option][KIT_ROW[kind]]](this, t, { v: loud, r: 1, len: 1, home: this.host.home() });
    if (kind < 3) this.host.struck?.(['', 'kick', 'snare'][kind], t, this.id); else if (kind === 3) this.host.struck?.('hat', t, this.id);
  }
  // the table's own bell: a struck cup, with the hum below it
  bell(hz, t, loud) { const len = this.p.length.value; this.made = []; for (const [r, v, l] of [[1, 0.34, 1.6], [2.76, 0.14, 0.8], [5.4, 0.07, 0.4], [0.5, 0.06, 1.8]]) if (hz * r < 15000) this.tone(t, hz * r, hz * r, 0.01, v * loud, len * l * 2); this.host.noted?.(this.id, true, t); this.later(t + len, () => this.host.noted?.(this.id, false, t + len)); }
  // the machine itself: coils and wood
  clack(t, v, f) { const k = v * this.p.noise.value; if (k < 0.01) return; this.made = []; this.tone(t, f * 1.7, f, 0.008, 0.5 * k, 0.05, { type: 'triangle' }); this.burst(t, 'bandpass', f * 5, 1, 0.45 * k, 0.018); }
  ring(hz, t, end, loud) {
    const to = this.target();
    if (!to?.dev) return;
    if (!to.dev.many) { this.play(hz, t, end, loud); return; }
    const id = `${this.id}:${(this.count = (this.count + 1) % 1000)}`;
    if (to.dev.noteOn(id, hz, t, loud) === false) return;
    this.live.set(id, to);
    this.later(end, () => { this.live.delete(id); to.dev?.noteOff(id, end); });
  }
  hear(n) { const q = this.pieces.find(q => q.n === n), t = this.ac.currentTime + 0.01; if (!q) return; this.hits.push({ t, n, loud: 0.8 }); this.host.landed?.((q.kind === BELL && this.target()?.id) || this.id, q.x / LANE, q.y / H, t); this.hit(q.kind, q.x, t); }
  // switched off it stops playing itself; the ball stays in play
  silence() {}
  allNotesOff() { this.balls = []; this.hits = []; this.hands = { left: false, right: false }; this.mine = -1; this.drop(); for (const [id, to] of this.live) to.dev?.noteOff(id); this.live.clear(); }
  dispose() { this.allNotesOff(); super.dispose(); }
}

// how many hits this table gives in `secs` seconds of good play, for picking a lively one
export function tryOut(list, pull, push, secs = 8, from = 1) {
  const me = Object.assign(Object.create(Pinball.prototype), { pull, push, skill: 0.9, pieces: list.map(([kind, x, y], i) => ({ n: i + 1, kind, x: x * W, y: y * H })), keep() {} });
  let hits = 0, time = 0, balls = 0; const kinds = new Set();
  while (time < secs && balls < 8) {
    const m = Object.assign(Pinball.fresh(from + balls++, me.force(0.62 + 0.38 * luck(from, balls))), { left: [], right: [], auto: 0 });
    while (m.end == null && m.n * STEP < secs - time) { const got = me.move(m); if (got && got !== 'flip') { hits++; kinds.add(got.n); } }
    time += m.n * STEP + 0.5;
  }
  return { hits, balls, kinds: kinds.size };
}
export function randomTable(pull = 700, push = 480) {
  let best = null, most = -1;
  for (let k = 0; k < 16; k++) {
    const list = [], kinds = [1, 2, 3, 6, 6, 6, 4 + Math.floor(Math.random() * 2), ...(Math.random() < 0.6 ? [3] : [])];
    for (let tries = 0; list.length < kinds.length && tries < 300; tries++) {
      const x = 0.1 + Math.random() * 0.66, y = 0.14 + Math.random() * 0.5;
      if (!list.some(q => Math.hypot((q[1] - x) * W, (q[2] - y) * H) < 62)) list.push([kinds[list.length], +x.toFixed(2), +y.toFixed(2)]);
    }
    const r = tryOut(list, pull, push, 8, k + 1), worth = r.kinds * 3 + Math.min(40, r.hits) * 0.4 - r.balls;
    if (worth > most) { most = worth; best = list; }
  }
  return best;
}
