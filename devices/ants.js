// ANT FARM: ants that find a tune. The player lays out crumbs (higher up = a higher note) and stones that are in the way. Three ways to live:
// TRAIL = from crumb to crumb and back home within a round. Whoever comes home leaves scent on the way, the others follow it: random hops settle into one round, walked by all, a little apart.
// CARRY = out to a pile without a sound, home with a crumb in the jaws, a note at every pace, always lower. Good piles draw a crowd until they're eaten; after a while they are back.
// DIG = seen from the side: tunnels grow from crumb to crumb, each one reached is a chamber and a note, and the ants walk about in what is dug.
// Everything happens on the rack's steps; a hop takes a whole number of paces. It makes no sound itself.
import { fmt } from '../kit/params.js';
import { Player } from './sequencer.js';
import { tuned } from './loom.js';

export const FARM = { w: 440, h: 330, stone: 19, edge: [14, 54, 14, 46], home: [220, 306], door: [220, 32] };      // px; edge: how far pieces keep from left, top, right, bottom
export const PIECES = 20, KINDS = ['none', 'crumb', 'stone'], [NONE, CRUMB, STONE] = [0, 1, 2], ANTS = 6;
// these grow at the END
export const PLAYS = ['trail', 'carry', 'dig'];
const RATES = { '1/16': 1, '1/8': 2, '1/4': 4 }, ROUNDS = { 'half a bar': 8, bar: 16, '2 bars': 32, '4 bars': 64 };
const GAITS = [2, 1, 2, 3, 1, 2, 3], LOUD = [0.95, 0.66, 0.62, 0.56, 0.52, 0.5], VOICE = [0, 0, -1, 1, -2, 2], STARTS = [0, 1, 3, 4, 5, 6], LEAST = 0.3, KEPT = 90;
const START = [[1, .13, .31], [1, .31, .22], [1, .46, .37], [1, .64, .2], [1, .87, .27], [1, .24, .55], [1, .72, .45], [1, .92, .58], [1, .09, .74], [1, .38, .74], [1, .56, .6], [1, .76, .76], [2, .5, .2]];
const mod = (a, b) => ((a % b) + b) % b, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// a point on the way from a to b: ants never walk quite straight. k: how far it swings out
export const along = (a, b, k, u) => { const dx = b[0] - a[0], dy = b[1] - a[1], q = Math.sin(u * Math.PI) * k; return [a[0] + dx * u - dy * q, a[1] + dy * u + dx * q]; };
// crumbs and stones anywhere, well apart
export function randomFarm() {
  const out = [], [l, t, r, b] = FARM.edge, n = 11 + Math.floor(Math.random() * 3), stones = Math.floor(Math.random() * 3);
  for (let k = 0; out.length < n + stones && k < 900; k++) {
    const x = l + Math.random() * (FARM.w - l - r), y = t + Math.random() * (FARM.h - t - b);
    if (Math.hypot(x - FARM.home[0], y - FARM.home[1]) < 60 || Math.hypot(x - FARM.door[0], y - FARM.door[1]) < 50 || out.some(q => Math.hypot(q[1] * FARM.w - x, q[2] * FARM.h - y) < 54)) continue;
    out.push([out.length < n ? CRUMB : STONE, +(x / FARM.w).toFixed(3), +(y / FARM.h).toFixed(3)]);
  }
  return out;
}

export class Ants extends Player {
  static type = 'ants';
  static fresh = Object.fromEntries(Array.from({ length: PIECES }, (_, i) => [`k${i + 1}`, NONE]));      // a newly added one is bare sand: the player lays out the crumbs (START is only the params' defaults, which never change)
  static params() {
    return [
      { id: 'on', label: 'ant farm', options: ['off', 'on'], default: 1 },
      { id: 'mode', label: 'plays', options: PLAYS, mod: true, default: 0 },
      { id: 'ants', label: 'ants', min: 1, max: ANTS, step: 1, mod: true, default: 3 },
      { id: 'scent', label: 'follow', min: 0, max: 1, default: 0.55, fmt: v => (v < 0.02 ? 'their own way' : fmt.pct(v)) },
      { id: 'fade', label: 'fading', min: 0, max: 1, default: 0.3, fmt: v => (v < 0.02 ? 'never forget' : fmt.pct(v)) },
      { id: 'stray', label: 'restless', min: 0, max: 1, default: 0.12, fmt: fmt.pct },
      { id: 'rate', label: 'a pace lasts', options: Object.keys(RATES), mod: true, default: 0 },
      { id: 'round', label: 'round', options: Object.keys(ROUNDS), mod: true, default: 2 },
      { id: 'range', label: 'range', min: 4, max: 18, step: 1, mod: true, default: 11, fmt: v => v + ' notes' },
      { id: 'apart', label: 'voices apart', min: 0, max: 5, step: 1, mod: true, default: 3, fmt: v => (v ? v + ' notes' : 'all the same') },
      { id: 'length', label: 'note length', min: 0.3, max: 8, curve: 'log', default: 2, fmt: v => v.toFixed(1) + ' paces' },
      { id: 'touch', label: 'touch', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'oct', label: 'octave', min: -2, max: 2, step: 1, mod: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'follow', label: 'chords', options: ['off', 'on'], default: 1 },
      { id: 'seed', label: 'which ants', min: 1, max: 9999, step: 1, mod: false, default: 1 },
      ...Array.from({ length: PIECES }, (_, i) => { const [kind = NONE, x = 0.5, y = 0.5] = START[i] ?? [], n = i + 1; return [
        { id: `k${n}`, label: `piece ${n}`, options: KINDS, default: kind, mod: false },
        { id: `x${n}`, label: `piece ${n} across`, min: 0, max: 1, default: x, fmt: fmt.pct, mod: false },
        { id: `y${n}`, label: `piece ${n} down`, min: 0, max: 1, default: y, fmt: fmt.pct, mod: false },
      ]; }).flat(),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.ants = []; this.log = [];                    // log: what happened, for the picture: { t, x, y, loud, kind: 'note' | 'home' | 'dig' | 'cave' }
    this.spots = new Map(); this.fresh();
    const moved = () => { if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; this.read(); }); } };
    for (let n = 1; n <= PIECES; n++) for (const k of 'kxy') this.unsubs.push(p[k + n].on(moved));
    this.unsubs.push(p.seed.on(() => this.fresh()), p.mode.on(() => { this.ants = []; this.read(); }));
    this.read();
  }
  // everything forgotten: no scent, nothing dug
  fresh() {
    this.scent = new Float32Array((PIECES + 1) ** 2).fill(1); this.liked = new Float32Array(PIECES + 1).fill(1); this.used = new Float32Array(PIECES + 1).fill(1);
    this.piles = new Map(); this.dug = new Map(); this.ants = []; this.dice = this.p.seed.base * 7919; this.ways = new Map();      // dug: chamber → { from, t }
  }
  rnd() { let a = (this.dice = (this.dice + 0x6d2b79f5) | 0); a = Math.imul(a ^ a >>> 15, 1 | a); a = a + Math.imul(a ^ a >>> 7, 61 | a) ^ a; return ((a ^ a >>> 14) >>> 0) / 4294967296; }
  pick(list, weights) { let r = this.rnd() * weights.reduce((a, b) => a + b, 0); for (let i = 0; i < list.length; i++) if ((r -= weights[i]) <= 0) return list[i]; return list.at(-1); }
  get digs() { return this.p.mode.value === 2; }
  // ---------- the ground ----------
  read() {
    const { p, spots } = this, was = new Map(spots); spots.clear(); this.stones = [];
    spots.set(0, this.digs ? FARM.door : FARM.home);
    for (let n = 1; n <= PIECES; n++) {
      const k = p['k' + n].value, at = [p['x' + n].value * FARM.w, p['y' + n].value * FARM.h]; if (k === STONE) this.stones.push(at); if (k !== CRUMB) continue;
      spots.set(n, at); const o = was.get(n), off = o ? Math.hypot(o[0] - at[0], o[1] - at[1]) : 999;
      if (off > 1) { const left = Math.exp(-off / 45), N = PIECES + 1; for (let j = 0; j < N; j++) for (const i of [n * N + j, j * N + n]) this.scent[i] = LEAST + (this.scent[i] - LEAST) * left; this.liked[n] = LEAST + (this.liked[n] - LEAST) * left; if (!o) { this.piles.delete(n); if (was.size) this.liked[n] = 1.6; } }
    }
    this.ways.clear();
    for (const n of [...this.dug.keys()]) if (!spots.has(n)) this.cave(n);
  }
  // how to get from a to b: { k: how far it swings out, long (px), clear: no stone in the way }
  way(a, b) {
    const key = a * 64 + b, known = this.ways.get(key); if (known) return known;
    if (a > b) { const w = this.way(b, a), back = { ...w, k: -w.k }; this.ways.set(key, back); return back; }
    const p = this.spots.get(a) ?? FARM.home, q = this.spots.get(b) ?? FARM.home, d = Math.hypot(p[0] - q[0], p[1] - q[1]), n = ((a * 7 + b * 5) % 2 ? 1 : -1) * (this.digs ? 0.05 : 0.1);
    let k = n, clear = !this.stones.length;
    if (!clear) for (k of [n, -n, n * 2.5, -n * 2.5, 0.42, -0.42, 0.62, -0.62]) {
      clear = true;
      for (let u = 0.08; clear && u < 0.95; u += 0.07) { const [x, y] = along(p, q, k, u); if (x < 6 || x > FARM.w - 6 || y < 6 || y > FARM.h - 6 || this.stones.some(s => Math.hypot(s[0] - x, s[1] - y) < FARM.stone + 7)) clear = false; }
      if (clear) break;
    }
    const w = { k: clear ? k : n, long: d * (1 + (Math.PI * k) ** 2 / 4), clear }; this.ways.set(key, w); return w;
  }
  paces(a, b) { const d = this.way(a, b).long / FARM.h; return this.digs ? clamp(Math.round(d / 0.085), 1, 5) : d < 0.21 ? 1 : d < 0.39 ? 2 : d < 0.54 ? 3 : 4; }
  // what is higher up is a higher note
  high(n) { const y = (this.spots.get(n) ?? FARM.home)[1], [, t, , b] = FARM.edge; return Math.round((1 - clamp((y - t) / (FARM.h - t - b), 0, 1)) * (this.p.range.value - 1)) + (this.digs ? 0 : 1); }
  // a finger over the ground wipes the scent away, or lets a tunnel fall in
  wipe(x, y) {
    const near = (a, b) => { if (!this.spots.has(a) || !this.spots.has(b)) return false; const { k } = this.way(a, b); for (let u = 0; u <= 1; u += 0.05) { const q = along(this.spots.get(a), this.spots.get(b), k, u); if (Math.hypot(q[0] - x, q[1] - y) < 13) return true; } return false; };
    let hit = false; const N = PIECES + 1;
    if (this.digs) { for (const [n, q] of [...this.dug]) if (this.dug.has(n) && near(q.from, n)) { this.cave(n); hit = true; } }
    else if (this.p.mode.value === 1) { for (const n of this.spots.keys()) if (n && this.liked[n] > 0.5 && near(n, 0)) { this.liked[n] = LEAST; hit = true; } }
    else for (const a of this.spots.keys()) for (const b of this.spots.keys()) if (a !== b && this.scent[a * N + b] > 0.5 && near(a, b)) { this.scent[a * N + b] = LEAST; hit = true; }
    return hit;
  }
  // a crumb clicked: its note
  hear(n) {
    if (!this.host.running || !this.ac) return; const { host, p } = this, t = this.ac.currentTime + 0.01, to = host.seqTarget(this.id), s = Math.max(0, Math.floor(host.position(t))); if (!to) return; queueMicrotask(() => {
      const semis = tuned(host.tuning(to).scale.option, p.follow.value ? host.chordFor?.(this.id, s)?.chord ?? null : null, 32); this.ring(host.home() * 2 ** (host.tuning(to).oct.value + p.oct.value + semis[clamp(this.high(n), 0, 31)] / 12), t, t + 0.4, 0.75); });
  }
  // ---------- in time ----------
  step(s, t, dur) {
    const div = RATES[this.p.rate.option]; if (this.p.on.value && s % div === 0) this.later(t, () => this.onward(s, s / div, t, dur * div));      // at the last moment: what was moved just before still counts
  }
  onward(s, u, t, long) {
    const { p } = this, loop = Math.max(4, ROUNDS[p.round.option] / RATES[p.rate.option]), bar = Math.max(4, 16 / RATES[p.rate.option]); this.now = { s, u, t, long, loop, bar }; this.hits = [];
    const first = !this.ants.length;
    while (this.ants.length > p.ants.value) this.ants.pop();
    while (this.ants.length < p.ants.value) {
      const i = this.ants.length, off = (6 * i) % loop, next = first ? Math.ceil(u / bar) * bar + STARTS[i] * (p.mode.value === 1 ? loop / 2 : loop) + off : u + mod(off - u, loop);
      this.ants.push({ i, at: 0, next, start: next, out: false, been: [0], seen: new Set(), hops: [], load: 0 });
    }
    if (this.digs) this.dig(first);
    for (const a of this.ants) {
      if (u < a.next) continue;
      if (u > a.next + 1) { this.settle(a); if (u < a.next) continue; }      // the clock jumped
      [this.trail, this.carry, this.walk][p.mode.value].call(this, a);
    }
    this.sound(); if (this.log.length > KEPT) this.log.splice(0, this.log.length - KEPT);
  }
  settle(a) { const { u, loop } = this.now; Object.assign(a, { at: 0, out: false, load: 0, next: u + mod((6 * a.i) % loop - u, loop) }); }
  // off to another place. ua, ub: which part of the way
  go(a, from, to, paces, ua = 0, ub = 1) { const { t, long, u } = this.now; a.hops.push({ from, to, ua, ub, t0: t, t1: t + paces * long, load: a.load }); if (a.hops.length > 3) a.hops.shift(); a.next = u + paces; }
  hit(a, rung, loud, x, y, kind = 'note') { this.hits.push({ rung: rung + (a ? VOICE[a.i] * this.p.apart.value : 0), loud: loud * (a ? LOUD[a.i] : 1) * (this.now.u % 4 ? 1 - this.p.touch.value * 0.6 : 1), x, y, kind, ant: a?.i ?? -1 }); }
  sound() {
    if (!this.hits.length) return;
    const { host, p, now: { s, t, long } } = this, all = host.seqTargets(this.id).filter(to => to.dev), many = all.some(to => host.behind(to)?.dev?.many), to = host.seqTarget(this.id), semis = tuned(to ? host.tuning(to).scale.option : 'minor pent', p.follow.value ? host.chordFor?.(this.id, s)?.chord ?? null : null, 32);
    const base = host.home() * 2 ** ((to ? host.tuning(to).oct.value : 0) + p.oct.value), said = new Set();
    for (const h of this.hits) {
      this.log.push({ t, ...h }); if (h.kind === 'home' && p.mode.value === 1) host.brought?.(this.id, t, h.loud); const i = clamp(h.rung, 0, 31); if (said.has(i) || (!many && said.size)) continue;      // one voice: the first ant's
      said.add(i); this.ring(base * 2 ** (semis[i] / 12), t, t + Math.max(0.04, long * p.length.value), clamp(h.loud, 0.05, 1));
    }
  }
  strays() { return this.rnd() < this.p.stray.value ** 2 * 0.6; }
  // ---------- TRAIL ----------
  trail(a) {
    const { u, loop, bar } = this.now, { spots, scent, p } = this, N = PIECES + 1;
    if (a.at === 0 && a.out) {                          // home again: the way it took smells better, all others a little less
      const keep = 1 - p.fade.value * 0.93; for (let i = 0; i < scent.length; i++) scent[i] = LEAST + (scent[i] - LEAST) * keep;
      a.been.forEach((n, i) => { scent[n * N + (a.been[i + 1] ?? 0)] += a.been.length / 5; });
      a.out = false; this.hit(a, 0, 0.55, ...FARM.home, 'home'); a.next = a.start + Math.max(1, Math.ceil((u - a.start) / loop)) * loop; if (a.next > u) return;
    }
    if (!a.out) { a.out = true; a.start = u; a.been = [0]; } else if (spots.has(a.at)) this.hit(a, this.high(a.at), 1, ...spots.get(a.at));
    const from = spots.has(a.at) ? a.at : 0, used = u - a.start, open = [];
    for (const n of spots.keys()) if (n && !a.been.includes(n) && this.way(from, n).clear && used + this.paces(from, n) + this.paces(n, 0) <= loop) open.push(n);
    // nowhere to go: it looks again every bar
    if (!open.length) { if (from === 0) { a.out = false; a.at = 0; a.next = u + mod(a.start - u - 1, bar) + 1; return; } this.go(a, from, 0, this.paces(from, 0)); a.at = 0; return; }
    const own = this.strays(), n = this.pick(open, open.map(n => (own ? 1 : scent[from * N + n] ** (p.scent.value * 4)) / (this.way(from, n).long / FARM.h + 0.02) ** (own ? 1 : 2)));
    this.go(a, from, n, this.paces(from, n)); a.at = n; a.been.push(n);
  }
  // ---------- CARRY ----------
  left(n) { let q = this.piles.get(n); if (!q) this.piles.set(n, q = { full: 5 + n * 3 % 4, left: 5 + n * 3 % 4, back: 0 }); return q; }
  carry(a) {
    const { u, loop } = this.now, { spots, liked, p } = this;
    for (const q of this.piles.values()) if (!q.left && q.back <= u) q.left = q.full;
    if (a.at === 0) {
      const open = [...spots.keys()].filter(n => n && this.left(n).left && this.way(n, 0).clear); if (!open.length) { a.next = u + loop / 4; return; }
      const own = this.strays(), n = this.pick(open, open.map(n => (own ? 1 : liked[n] ** (p.scent.value * 3.6) / this.way(n, 0).long))), q = this.left(n), keep = 1 - p.fade.value * 0.5;
      for (let i = 0; i <= PIECES; i++) liked[i] = LEAST + (liked[i] - LEAST) * keep; liked[n] += 1.6;
      q.left--; if (!q.left) q.back = u + loop * 4; a.load = 0; this.go(a, 0, n, Math.min(8, loop / 2)); a.at = n; a.k = 0; return;
    }
    if (!spots.has(a.at)) { a.at = 0; a.load = 0; a.next = u + 4; return; }
    const n = a.at, many = clamp(Math.round(this.way(n, 0).long / FARM.h * p.range.value), 3, p.range.value), gait = GAITS[n % GAITS.length], w = this.way(n, 0), at = along(spots.get(n), spots.get(0), w.k, a.k / many);
    this.hit(a, many - a.k + 1, a.k ? 0.7 : 1, ...at, a.k === many ? 'home' : 'note');
    if (a.k >= many) { a.at = 0; a.load = 0; const beat = Math.max(1, loop / 8); a.next = Math.ceil(u / beat) * beat + beat; return; }
    a.load = 1; this.go(a, n, 0, gait, a.k / many, (a.k + 1) / many); a.k++;
  }
  // ---------- DIG ----------
  dig(first) {
    const { spots, dug, now: { u, t, loop } } = this;
    if (!first && u % Math.max(1, loop / 4)) return;
    for (let k = first && !dug.size ? 3 : 1; k > 0; k--) {
      const open = [];
      for (const n of spots.keys()) {
        if (!n || dug.has(n)) continue; let best = null;
        for (const from of [0, ...dug.keys()]) { const w = this.way(from, n); if (w.clear && w.long < (best?.long ?? 1e9) && this.kids(from).length < 3) best = { n, from, long: w.long }; }
        if (best) open.push(best);
      }
      if (open.length) { open.sort((a, b) => a.long - b.long); const q = open[Math.floor(this.rnd() * Math.min(3, open.length))]; dug.set(q.n, { from: q.from, t: first ? t - 9 : t }); this.used[q.n] = 1.6; if (!first) this.hit(null, 0, 0.85, ...spots.get(q.n), 'dig'); }
      else if (dug.size > 4 && this.rnd() < 0.04 + this.p.stray.value ** 2 * 0.5) { const ends = [...dug.keys()].filter(n => !this.kids(n).length && !this.ants.some(a => a.at === n)); if (ends.length) this.cave(ends[Math.floor(this.rnd() * ends.length)]); }      // an old end falls in, to be dug again
    }
  }
  kids(n) { const out = []; for (const [k, q] of this.dug) if (q.from === n) out.push(k); return out; }
  cave(n) { const at = this.spots.get(n); for (const k of this.kids(n)) this.cave(k); this.dug.delete(n); if (at) this.log.push({ t: this.ac.currentTime, x: at[0], y: at[1], loud: 0.6, kind: 'cave', ant: -1 }); }
  walk(a) {
    const { u, bar } = this.now, { spots, dug, used, p } = this;
    if (a.at && !dug.has(a.at)) { a.at = 0; a.out = false; a.next = (Math.floor(u / bar) + 1) * bar; return; }      // its tunnel fell in: it starts again from the door
    if (a.out) this.hit(a, a.at ? this.high(a.at) : p.range.value - 1, a.at ? 1 : 0.6, ...spots.get(a.at));
    if (!a.at && a.out && this.kids(0).every(n => a.seen.has(n))) { a.seen.clear(); a.out = false; a.next = (Math.floor(u / bar) + 1) * bar; return; }      // been everywhere
    a.out = true;
    const keep = 1 - p.fade.value * 0.05; for (let i = 0; i <= PIECES; i++) used[i] = LEAST + (used[i] - LEAST) * keep;
    const open = this.kids(a.at).filter(n => !a.seen.has(n)); let to = 0;
    if (open.length && this.rnd() > 0.05 + p.stray.value * 0.2) { const own = this.strays(); to = this.pick(open, open.map(n => (own ? 1 : used[n] ** (p.scent.value * 3.6)))); a.seen.add(to); used[to] += 0.35; }
    else if (a.at) to = dug.get(a.at).from;
    else { a.out = false; a.next = (Math.floor(u / bar) + 1) * bar; return; }
    this.go(a, a.at, to, this.paces(a.at, to)); a.at = to;
  }
  // where an ant is now: { x, y, dx, dy (where it looks), load, still }
  where(a, t) {
    const h = a.hops.findLast(h => h.t0 <= t) ?? null; if (!h || !this.spots.has(h.from) || !this.spots.has(h.to)) return { x: this.spots.get(0)[0], y: this.spots.get(0)[1], dx: 0, dy: this.digs ? 1 : -1, load: 0, still: true, home: true };
    const f = clamp((t - h.t0) / (h.t1 - h.t0), 0, 1), u = h.ua + (h.ub - h.ua) * f, { k } = this.way(h.from, h.to), A = this.spots.get(h.from), B = this.spots.get(h.to), [x, y] = along(A, B, k, u), [x1, y1] = along(A, B, k, u - 0.02), [x2, y2] = along(A, B, k, u + 0.02), l = Math.hypot(x2 - x1, y2 - y1) || 1;
    return { x, y, dx: (x2 - x1) / l, dy: (y2 - y1) / l, load: h.load, still: f >= 1, home: f >= 1 && h.to === 0 && h.ub === 1 };
  }
  silence() { super.silence(); this.ants = []; }
}
