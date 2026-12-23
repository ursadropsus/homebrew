// THE MODEL HOUSE's sound and its conductor. Two roads (a breathing reed, sour strings), one release. See docs/terror.md.
// Everything is decided here, on the audio thread: the release opens exactly on the beat, whatever the page is busy with.
// 'hb-terror' · outputs: 0 dry, 1 what goes to the hall. Made with processorOptions { set, tapes, script } (script: [[seconds, message]], for the lab).
//   { set: { road, dread, key, crackle, keep } }   0..1 (key: half-tones; keep 1: the fire stays lit)
//   { tape: name, x, takes }                       a recording: Int16 mono, takes: { how: [soft, loud] } of { hz, a, b, end } in samples
//   { stoke: 0..1 } · { hold: 1 } everybody breathes in · { open: 1 } it opens on the next beat · { on / off: half-tones above home } keys · { let: 1 } they breathe out again, nothing opens · { nod: 0..1 } the next pulse is leaned on · { wake: 1 } the fire is lit again · 'stop'
//   { loops: [...] } the sigils that go round (salt-loops.js), each time all of them · { room: 0..3 } where the next road is, after a release or a wake (now: 1 = glide there at once)
// It reports 30 times a second: { d, heat, charge, phase, size, chord, pulse (0..1, falls after each), lv, hz, since: s since the pulse, at: [[loop, leg]] }.
// 'hb-ceiling' · inputs: 0 dry, 1 from the hall. Holds the hall back while everybody breathes in, and looks 4 ms ahead so nothing clips.
import { ReedPipe } from './reed-pipe.js';
import { HOME, BEAT, CHORDS, SECTIONS, SUNG, figure, overtone, hash, st } from './terror-music.js';
import { LAG, DEAD, ROOMS, pinNote, meet } from './salt-loops.js';
const FS = sampleRate, TAU = 2 * Math.PI, B = 128, DT = B / FS, shared = globalThis.hbTerror ??= { duck: 1 };
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ease = x => { x = clamp(x); return x * x * (3 - 2 * x); }, step = (a, b, x) => ease((x - a) / (b - a)), go = tau => 1 - Math.exp(-DT / tau);
const line = pts => t => { if (t <= pts[0][0]) return pts[0][1]; for (let k = 1; k < pts.length; k++) if (t < pts[k][0]) { const [a, x] = pts[k - 1], [b, y] = pts[k]; return x + (y - x) * ease((t - a) / (b - a)); } return pts[pts.length - 1][1]; };
class Svf { constructor(f, q = 0.7) { this.a = this.b = this.lp = this.bp = this.hp = 0; this.set(f, q); } set(f, q = 0.7) { this.g = Math.tan(Math.PI * Math.min(f, FS * 0.45) / FS); this.k = 1 / q; this.d = 1 / (1 + this.g * (this.g + this.k)); } run(x) { const hp = (x - (this.k + this.g) * this.a - this.b) * this.d, bp = this.g * hp + this.a; this.a = this.g * hp + bp; const lp = this.g * bp + this.b; this.b = this.g * bp + lp; this.hp = hp; this.bp = bp * this.k; this.lp = lp; return this; } }
let seed = 77; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const stereo = () => [new Float32Array(B), new Float32Array(B)];

// ---------- a player: two recordings (soft, loud) read at any speed, on and on ----------
class Desk {
  constructor(o) { Object.assign(this, o); this.drift = this.goal = 0; this.g = 0; this.heads = null; this.gl = Math.cos((o.pan + 1) * Math.PI / 4) * 1.2; this.gr = Math.sin((o.pan + 1) * Math.PI / 4) * 1.2; }
  pick(tape, layer, hz) { const all = tape.takes[this.how][layer]; let a = null, b = null; for (const x of all) { x.far = Math.abs(Math.log2(x.hz / hz)); if (!a || x.far < a.far) { b = a; a = x; } else if (!b || x.far < b.far) b = x; } return this.nth && b && b.far < 0.4 ? b : a; }
  start(tape, hz) { this.heads = [0, 1].map(l => { if (!tape.takes[this.how][l].length) return null; const x = this.pick(tape, l, hz); return { x, p: x.a + rnd() * 900, y: null, q: 0, f: 0 }; }); this.both = this.heads[0] && this.heads[1]; }
  run(tape, hz, gain, dyn, L, R) {
    if (rnd() < 0.008) this.goal = (rnd() + rnd() - 1) * this.wander * 1.6; this.drift += (this.goal - this.drift) * 0.008;
    if (gain < 3e-5 && this.g < 3e-5) { this.g = 0; this.heads = null; return; } if (!this.heads) this.start(tape, hz);
    const f = hz * this.tune * 2 ** (this.drift / 1200) / FS * FS, s = tape.x;
    for (let l = 0; l < 2; l++) { const h = this.heads[l]; if (!h) continue; const w = this.both ? (l ? Math.sin(dyn * Math.PI / 2) : Math.cos(dyn * Math.PI / 2)) : 1, w0 = h.w ?? w; h.w = w; const g0 = this.g * w0 / 32768, dg = (gain * w / 32768 - g0) / B, inc = f / h.x.hz;
      if (!h.y && (h.p + 2 * B * inc + 9600 * inc > h.x.end || (h.p > h.x.b && Math.abs(Math.log2(f / h.x.hz)) > 0.42 && rnd() < 0.05))) this.on(h, tape, l, hz);
      let g = g0; const top = h.x.end; if (h.y) { const jnc = f / h.y.hz, by = 1 / 9600; for (let i = 0; i < B; i++) { const a = h.p | 0, u = h.p - a, b = h.q | 0, v = h.q - b, c = h.f, y = ((s[a] + (s[a + 1] - s[a]) * u) * Math.sqrt(1 - c) + (s[b] + (s[b + 1] - s[b]) * v) * Math.sqrt(c)) * g; L[i] += y * this.gl; R[i] += y * this.gr; h.p += inc; if (h.p > top) h.p = top; h.q += jnc; if ((h.f += by) >= 1) h.f = 1; g += dg; } if (h.f >= 1) { h.x = h.y; h.p = h.q; h.y = null; } }
      else for (let i = 0; i < B; i++) { const a = h.p | 0, u = h.p - a, y = (s[a] + (s[a + 1] - s[a]) * u) * g; L[i] += y * this.gl; R[i] += y * this.gr; h.p += inc; g += dg; }
    } this.g = gain;
  }
  // near its end a tape goes over into another place of a steady part; in the same recording, where the waves lie on top of each other
  on(h, tape, l, hz) { const x = this.pick(tape, l, hz), s = tape.x, room = Math.max(0, x.end - x.b - 26000), base = x.b + rnd() * room; let best = 0; if (x === h.x) { let top = -Infinity; const per = FS / x.hz; for (let lag = 0; lag < per; lag += per / 32) { let c = 0; for (let z = 0; z < 48; z++) c += s[(h.p + z * per / 16) | 0] * s[(base + lag + z * per / 16) | 0]; if (c > top) { top = c; best = lag; } } } h.y = x; h.q = base + best; h.f = 0; }
}
class Section { constructor(o, i) { this.o = o; this.i = i; this.dk = 0; this.hz = 0; this.walk = this.walkTo = 0; const n = o.n; this.desks = Array.from({ length: n }, (_, k) => new Desk({ how: o.how ?? 'long', pan: clamp(o.pan + (n > 1 ? (k / (n - 1) - 0.5) * (o.spread ?? 0.75) : 0), -1, 1), tune: st((n > 1 ? (rnd() + rnd() - 1) * (o.loose ?? 5) : 0) / 100), wander: 4, nth: k & 1 })); } }

// ---------- air through nose and mouth ----------
class Breath { constructor(at, len, g, open = 0.5) { this.i = -Math.round(at * FS); this.n = len * FS | 0; this.g = g; this.open = open; this.f = [0, 1].map(e => [new Svf(e ? 1100 : 900 + 500 * open, 1.6), new Svf(e ? 2500 : 2300, 2.2), new Svf(e ? 4400 : 4700, 1.8), new Svf(350)]); }
  run(L, R, S) { for (let i = 0; i < B; i++, this.i++) { if (this.i < 0) continue; if (this.i >= this.n) return false; const u = this.i / this.n, e = Math.sin(Math.PI * u ** 0.75) ** 1.4 * (0.75 + 0.5 * u) * this.g; if (this.i % 32 === 0) this.f.forEach((f, k) => f[0].set((k ? 1100 : 900 + 500 * this.open) * (1 + 0.35 * u), 1.6)); const m = rnd() - 0.5; for (let k = 0; k < 2; k++) { const f = this.f[k], x = m + (rnd() - 0.5) * 0.5, y = f[3].run(f[0].run(x).bp * 0.9 + f[1].run(x).bp * 0.8 + f[2].run(x).bp * 0.45).hp * e; (k ? R : L)[i] += y; S[k][i] += y * 0.2; } } return true; } }

// ---------- somebody with a horn ----------
class Horn {
  constructor(hz, { low, bright, sway = 0.036 }) { this.r = new ReedPipe(hz); this.hz = hz; this.low = low; this.bright = bright; this.sway = sway; this.q = []; this.clicks = []; this.bump = this.bn = 0; this.hit = 0; this.wob = this.wg = 0; this.vp = this.vl = 0; this.vh = 220; this.t = 0;
    this.T = { press: 0, lip: 0.5, air: 0.05, steep: 0, loud: 0, sing: 0, sung: 220, own: 1, p1: 900, g1: 0, p2: 600, g2: 0, accent: 0.12 }; this.s = { ...this.T };
    this.f = [new Svf(900, 15), new Svf(900, 15), new Svf(600, 14), new Svf(600, 14)]; this.lo = new Svf(260); this.lo2 = new Svf(26); this.hum = [new Svf(270, 3), new Svf(900, 5)]; this.top = new Svf(9500); this.ear = new Float32Array(64); this.ei = 0; this.er = 0; }
  // a note at sample i of this block · c: how hard the pads come down
  note(i, hz, c) { this.q.push([i, hz, c]); }
  click(i, amt, hz) { const side = clamp(0.5 - Math.log2(hz / 60) * 0.25 + (rnd() - 0.5) * 0.4, -0.7, 0.7), lv = amt * (0.6 + 0.8 * rnd()); for (const [w, tau, g] of [[95 + rnd() * 60, 0.014 + rnd() * 0.012, 0.8], [420 + rnd() * 260, 0.007, 0.4], [1150 + rnd() * 900, 0.0035, 0.3], [2600 + rnd() * 1500, 0.0016, 0.22]]) this.clicks.push({ i: -i, w: TAU * w / FS, r: Math.exp(-1 / (tau * FS)), e: lv * g * 0.12, l: (1 - side) * 0.7, rr: (1 + side) * 0.7 }); }
  run(out, keys) { const { r, T, s, q } = this, [L, R] = out;
    for (let i = 0; i < B; i++) {
      if (i % 16 === 0) { if (rnd() < 0.002) this.wg = (rnd() - 0.5) * 2; this.wob += (this.wg - this.wob) * 0.004; for (const k in s) s[k] += (T[k] - s[k]) * 0.06; r.air = s.air; r.steep = s.steep; this.pr = s.press * (1 + this.wob * this.sway) * (1 + this.hit); this.hit *= 0.98; this.t += 16 / FS;
        this.f[0].set(s.p1, 15); this.f[1].set(s.p1, 15); this.f[2].set(s.p2, 14); this.f[3].set(s.p2, 14); if (rnd() < 0.02) this.vj = (rnd() - 0.5) * 0.006; this.vh = s.sung * (1 + (this.vj ?? 0) + 0.009 * Math.sin(TAU * 5.1 * this.t + Math.sin(this.t * 2.3)) * Math.min(1, s.sing * 5)); }
      while (q.length && q[0][0] <= i) { const [, hz, c] = q.shift(); if (hz !== this.hz) { r.note(hz, 0.006); this.hz = hz; } if (c > 0) { this.hit = Math.max(0, c - 0.6) * 2.5 * s.accent; this.bn = 60 + rnd() * 60; this.bump = c * 0.09; this.click(i, c, hz); if (rnd() < 0.55) this.click(i + (0.02 + rnd() * 0.035) * FS | 0, c * 0.45, hz * 1.5); } }
      let v = 0; if (s.sing > 0.002) { this.vp += this.vh / FS; this.vp -= this.vp | 0; const p = this.vp, x = p < 0.62 ? 1 - Math.cos(TAU * p / 1.24) : 2 * Math.max(0, 1 - (p - 0.62) / 0.12); this.vl += 0.12 * (x - 0.75 - this.vl); v = this.vl * s.sing; }
      let y = 0, inn = 0; for (let o = 0; o < 2; o++) { let b = 0; if (this.bn > 0) { this.bn--; b = this.bump * (rnd() - 0.5) * 2; } y += r.run(this.pr, s.lip, v, b) * 0.5; inn += r.inside * 0.5; }
      this.lo.run(inn); this.lo2.run(this.lo.lp); let z = y * this.bright * 0.5 + this.lo2.hp * this.low; const f = this.f; z += f[1].run(f[0].run(y).bp).bp * s.g1 + f[3].run(f[2].run(y).bp).bp * s.g2; if (v) z += (this.hum[0].run(v).lp * 0.5 + this.hum[1].run(v).bp * 0.4) * s.own;
      z = this.top.run(z).lp * s.loud; z = Math.tanh(z * 1.3) / 1.15; L[i] += z; this.ear[this.ei] = z; this.er += 0.45 * (this.ear[(this.ei - 34) & 63] - this.er); this.ei = (this.ei + 1) & 63; R[i] += this.er;
    }
    if (this.clicks.length) this.clicks = this.clicks.filter(c => { for (let i = 0; i < B; i++, c.i++) { if (c.i < 0) continue; const y = Math.sin(c.w * c.i) * c.e * Math.min(1, c.i / 12); c.e *= c.r; keys[0][i] += y * c.l; keys[1][i] += y * c.rr; } return c.e > 1e-6; });
  }
}

// ---------- a sigil that goes round ----------
// Wind for one poured in one breath, strings for one of many strokes. Low, middle, high.
const ROUND = [[{ reed: 1, pan: -0.35, oct: 1, g: 0.14 }, { ins: 'cello', n: 2, pan: -0.4, oct: 1, g: 0.62 }], [{ ins: 'horn', n: 2, pan: 0.45, oct: 2, g: 0.5 }, { ins: 'viola', n: 2, pan: 0.45, oct: 2, g: 0.55 }], [{ ins: 'trumpet', n: 1, pan: -0.6, oct: 2, g: 0.42 }, { ins: 'violin', n: 2, pan: -0.6, oct: 4, g: 0.5 }]];
class Round { constructor(o) { this.o = o; this.i = -1; this.g = 0; this.hz = 0; this.to = 0; this.t0 = -9; this.due = null; this.salt = 1; this.clash = 0; const v = this.v = ROUND[o.reg][o.how]; if (v.reed) { this.horn = new Horn(73, { low: 0.3, bright: 3.4 }); this.out = stereo(); this.keys = stereo(); } else this.sec = new Section({ ...v, spread: 0.3 }, 0); }
  // the pulse: its ember goes on to the next line
  step(t, gap) { this.i = (this.i + 1) % this.o.legs.length; this.gap = gap; this.due = t + LAG[this.o.reg] * gap; this.clash = 0; }
  get leg() { return this.o.legs[this.i % this.o.legs.length]; }
  run(now, home, d, room, on, tapes, L, R) { if (this.due != null && now >= this.due && this.i >= 0) { const [x, y,,, salt] = this.leg; this.due = null; this.t0 = now; this.salt = salt; this.r = (this.clash || pinNote(room, x, y, d) * this.v.oct); this.rub = !!this.clash; if (this.horn && salt > DEAD) this.horn.note(0, home * this.r, 0.12); }
    const age = now - this.t0, e = this.r && on && !this.gone && this.salt > DEAD ? Math.sqrt(this.salt) * (1 - Math.exp(-age / 0.14)) * (0.3 + 0.7 * Math.exp(-age / (0.75 * this.gap))) * (this.rub ? 1.5 : 1) : 0; this.g += (e - this.g) * go(on ? 0.09 : 0.2); if (this.g < 1e-4 && e === 0) { this.g = 0; if (!this.horn) for (const p of this.sec.desks) { p.g = 0; p.heads = null; } return; } if (!this.r) return;
    const want = home * this.r; this.hz = this.hz && this.g > 0.01 ? this.hz * (want / this.hz) ** go(this.rub ? 0.2 : 0.07) : want; const g = this.g * this.v.g * (0.74 + 0.85 * d);
    if (this.horn) { const T = this.horn.T; T.press = 0.44 + 0.2 * d + 0.06 * this.g; T.lip = 0.46; T.air = 0.12 + 0.2 * (1 - this.salt); T.steep = 5 * d * d; T.loud = 1; T.sing = 0; for (const c of [this.out[0], this.out[1], this.keys[0], this.keys[1]]) c.fill(0); this.horn.run(this.out, this.keys); const g0 = this.gl ?? 0, dg = (g - g0) / B; for (let i = 0; i < B; i++) { const q = g0 + dg * i; L[i] += (this.out[0][i] * 1.2 + this.keys[0][i] * 0.5) * q; R[i] += (this.out[1][i] * 0.75 + this.keys[1][i] * 0.5) * q; } this.gl = g; }
    else { const tape = tapes[this.v.ins]; if (tape) for (const p of this.sec.desks) p.run(tape, this.hz, g / Math.sqrt(this.v.n), 0.12 + 0.5 * d + (this.rub ? 0.2 : 0), L, R); } } }

const OPEN = line([[-0.03, 0], [0.12, 0.72], [5, 0.8], [8.75, 0.84], [12.3, 0.92], [12.6, 1.05], [18.5, 1.18], [23.7, 1.25]]);
class Terror extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} } = {}) {
    super(); this.k = { road: 0.5, dread: 0, key: 0, crackle: 0.4, keep: 0, ...o.set }; this.tapes = { ...o.tapes }; this.script = (o.script ?? []).slice(); this.at = 0; this.tell = 0; this.alive = true; shared.duck = 1;
    this.home = HOME * st(this.k.key); this.road = this.k.road; this.d = this.k.dread; this.back = 0; this.charge = this.d * 0.5; this.creep = 0; this.heat = 0.85; this.phase = 'road'; this.t0 = 0; this.size = 0; this.chord = 3; this.from = 0; this.str = 1; this.keys = [];
    this.sections = SECTIONS.map((s, i) => new Section(s, i)); this.one = new Horn(this.home, { low: 0.3, bright: 4.5 }); this.two = new Horn(this.home / 2, { low: 0.3, bright: 5 }); this.breaths = []; this.pushes = []; this.pops = []; this.nextNote = 0.6; this.n = 0; this.bar = 0; this.nextPulse = 1; this.lastPulse = 0; this.gap = 1.25; this.beatNo = 0; this.sniff = 4; this.pulseSeen = 0;
    this.bus = { str: stereo(), low: stereo(), brass: stereo(), tune: stereo(), wrong: stereo(), one: stereo(), two: stereo(), keys: stereo(), pulse: stereo(), air: stereo(), fire: stereo() }; this.grain = [new Svf(1900, 0.8), new Svf(1900, 0.8)]; this.cut = [new Svf(1474, 4), new Svf(1474, 4)]; this.roar = [new Svf(120), new Svf(140)]; this.hiss = [new Svf(1800, 0.6), new Svf(2100, 0.6)]; this.lv = 0; this.m = 0.6; this.nod = 0; this.beats_ = 0; this.rounds = []; this.room = this.next = 0; this.bus.loop = stereo();
    this.port.onmessage = ({ data }) => this.hear(data);
  }
  hear(m) { if (m === 'stop') { this.alive = false; return; }
    if (m.wake) { this.phase = this.was = 'road'; this.n = 0; this.keys = []; this.wants = false; shared.duck = 1; this.d = 0; this.charge = 0; this.heat = Math.max(this.heat, 0.7); this.nextNote = this.now + 1.2; this.nextPulse = this.now + 0.6; this.gap = 1.25; }      // the fire was out: begin again
    if (m.set) for (const k in m.set) if (Number.isFinite(m.set[k])) this.k[k] = m.set[k];
    if (m.tape) this.tapes[m.tape] = m;
    if (m.room != null) { this.next = m.room & 3; if (m.wake || !this.beats_) this.enter(); else if (m.now) this.room = this.next; }
    if (m.loops) { for (const r of this.rounds) { const o = m.loops.find(l => l.id === r.o.id); if (o) r.o = o; else r.gone = true; } for (const o of m.loops) if (o.legs.length && !this.rounds.some(r => r.o.id === o.id)) this.rounds.push(new Round(o)); }
    if (m.stoke) this.heat = clamp(this.heat + m.stoke);
    if (m.on != null && !this.keys.includes(m.on)) { this.keys.push(m.on); if (this.keys.length === 1) { this.nextNote = Math.min(this.nextNote, this.now + 0.01); this.fresh = true; } }
    if (m.off != null) { this.keys = this.keys.filter(k => k !== m.off); if (!this.keys.length) this.nextNote = this.now + 0.5; }
    if (m.hold && this.phase !== 'hold') { this.phase = 'hold'; this.t0 = this.now; this.wants = 0; this.size = clamp(this.charge * 1.12); this.nextChord = this.chord < 3 && this.was === 'open' ? this.chord + 1 : 0; this.breaths = this.breaths.filter(b => b.i >= 0); for (let k = 0; k < 7; k++) this.breaths.push(new Breath(rnd() * 0.12, 0.72 + rnd() * 0.12, 0.06 * (0.5 + this.size), rnd())); }
    if (m.open && this.phase === 'hold') this.wants = 1;
    if (m.let && this.phase === 'hold' && !this.wants) { this.phase = this.was = 'road'; this.nextNote = this.now + 0.3; this.nextPulse = this.now + 0.15; }
    if (m.nod) this.nod = clamp(Math.max(this.nod, m.nod));
  }
  enter() { this.room = this.next; this.home = HOME * st(this.k.key) * ROOMS[this.room].home; }
  get now() { return this.at / FS; }
  release(t) { this.phase = this.was = 'open'; this.t0 = t; this.chord = this.nextChord; this.plan = []; let b = 0; for (let c = this.chord; c < 4; c++) { this.plan.push({ c, t: t + b * BEAT, b }); b += CHORDS[c].beats; } this.end = t + b * BEAT; this.beats = b; this.n = 0; this.nextNote = t; this.nextPulse = t; this.beatNo = 0; for (const s of this.sections) if (s.o.tune) for (const d of s.desks) { d.heads = null; d.g = 0; } }
  // what the reed plays next, and when after that
  play(t, i) { const { d, home, keys } = this, one = this.one; let r, c, dur;
    if (this.phase === 'open') { const p = this.here(t + 0.001), C = CHORDS[p.c], n = Math.round((t - p.t) / BEAT * 6), m = n % 12; c = m === 0 ? 1 : m === 6 ? 0.75 : 0.35 + rnd() * 0.2; dur = BEAT / 6; if (keys.length) { const w = st(keys[n % keys.length]); let best = C.turn[0]; for (const x of C.turn) for (const o of [0.5, 1, 2]) if (Math.abs(Math.log2(x * o / w)) < Math.abs(Math.log2(best / w))) best = x * o; r = best; } else r = (C.late && n >= 60 ? C.late : C.turn)[m]; }
    else if (keys.length === 1) { r = st(keys[0]); c = this.fresh ? 0.8 : 0; dur = 0.12; }
    else { dur = 0.172 * (0.118 / 0.172) ** d * (0.97 + rnd() * 0.06); if (keys.length) { r = st(keys[this.n % keys.length]); c = this.n % keys.length ? 0.45 : 0.85; } else { const n = this.n % 7; if (n === 0) { this.bar++; dur *= 1.12; } r = st(figure(this.bar, n, d)); c = (n === 0 ? 0.85 : 0.35 + rnd() * 0.25) * (0.75 + 0.25 * d); } }
    this.fresh = false; this.n++; one.note(i, home * r, c); this.nextNote = t + dur; }
  here(t) { let p = this.plan[0]; for (const x of this.plan) if (t >= x.t) p = x; return p; }
  push(i, hz, g, over, long) { this.pushes.push({ i: -i, p: 0, hz, g, over, long, n: long * 6 * FS | 0 }); this.pulseSeen = 1; }
  conduct() { const { k } = this, now = this.now, till = now + DT; while (this.script.length && this.script[0][0] <= now) this.hear(this.script.shift()[1]);
    // slow things: the fire, dread, what has been built up
    this.heat = k.keep ? Math.max(this.heat, 0.6) : this.heat * Math.exp(-DT / 70); const cold = 1 - this.heat, want = clamp(k.dread + 0.3 * cold ** 2 * (1 - k.dread)); this.back = Math.max(0, this.back - DT / 22);
    const roadlike = this.phase === 'road', tail = now - this.end; if (roadlike) this.d += (want - this.d) * go(want > this.d ? 2.6 + 12 * this.back : 2.2); this.road += (k.road - this.road) * go(0.5); if (roadlike) this.charge += (this.d - this.charge) * go(this.d > this.charge ? 4 : 25); this.creep = clamp(this.creep + (roadlike && this.d > 0.7 ? DT / 26 * (this.d - 0.7) / 0.3 : -DT / 9));
    const home = this.home += (HOME * st(k.key) * ROOMS[this.room].home - this.home) * go(0.4), d = this.d;
    if (this.phase === 'hold') { shared.duck += (0.3 - shared.duck) * go(0.16); if (this.wants) { const q = this.gap / 4, soon = Math.max(now + DT, this.t0 + 0.55), t = this.lastPulse + Math.ceil((soon - this.lastPulse) / q) * q; if (t < till + DT) this.release(t); } } else shared.duck += (1 - shared.duck) * go(0.03);
    if (this.phase === 'open' && now >= this.end) { this.phase = 'tail'; this.was = 'tail'; this.one.note(0, home / 2, 0.9); this.breaths.push(new Breath(5.2, 1.2, 0.03, 0.3)); this.nextNote = 1e9; this.d = 0; this.back = 1; this.charge = 0; this.creep = 0; this.chord = 3; for (const s of this.sections) s.dk = 0; }
    if (this.phase === 'tail' && tail > 6.4) { this.enter(); this.phase = 'road'; this.was = 'road'; this.n = 0; this.nextNote = now + 1.2; this.nextPulse = now + 0.6; this.gap = 1.25; }
    this.horns(now, d, home, tail); this.time(now, till, d, home); }
  // breath, reed, throat and voice of the two horns
  horns(now, d, home, tail) { const A = this.one.T, G = this.two.T, reed = Math.cos(this.road * Math.PI / 2), held = this.keys.length, L = home / 2; let hornGain = 0.347;
    const sniffing = now > this.sniff && now < this.sniff + 0.4 ? Math.sin(Math.PI * (now - this.sniff) / 0.4) : 0; if (this.phase === 'road' && now > this.sniff + 0.4) { this.sniff = now + 3.6 + rnd() * 1.8; if (reed > 0.15) this.breaths.push(new Breath(this.sniff - now, 0.4, (0.1 + 0.1 * d) * reed, 0.5)); }
    if (this.phase === 'road' || this.phase === 'hold') { const hold = this.phase === 'hold', e = this.k.dread > 0 || d > 0.01 ? d : 0, waking = now < 1.5 && !this.script.length ? now / 1.5 : 1;
      A.press = (0.42 + 0.4 * e) * (1 - 0.16 * sniffing) * (1 + 0.05 * Math.sin(TAU * now / 1.9)); A.lip = 0.42 + 0.22 * e; A.air = 0.1 + 0.3 * (1 - e) ** 2; A.steep = 10 * e ** 1.6; A.loud = 0.17 * Math.exp(1.9 * e) * Math.max(reed, held ? 0.75 : 0) * waking; A.accent = 0.12;
      A.p1 = L * overtone(this.bar, e); A.g1 = 8 * step(0.18, 0.95, e); A.p2 = L * [8, 9, 11, 12, 13][this.bar % 5]; A.g2 = 6 * step(0.65, 1, e); A.sung = home * SUNG[(now / 2.4 | 0) % SUNG.length]; A.sing = 0.28 * step(0.58, 1, e); A.own = 1.1;
      // the drone belongs to the fire: warm and round, or thin and full of air
      G.press = 0.42 + 0.26 * e; G.steep = 6 * e * e; G.air = 0.08 + 0.3 * (1 - this.heat); G.loud = (0.035 + 0.11 * this.heat) * Math.exp(1.1 * e); G.sing = 0; G.g1 = 0; if (this.two.hz !== L) this.two.note(0, L, 0);
      if (hold) { A.press = 0.36; G.press = 0.38; const last = line([[0.8, 1], [2.6, 0]])(now - this.t0); A.loud *= 0.12 * last; G.loud *= 0.2 * last; A.g1 = A.g2 = A.sing = 0; } this.hm = hornGain; }
    else if (this.phase === 'open') { const t = now - this.t0, p = this.here(now), u = this.beats > 30 ? t / 23.75 : 0.5 + 0.5 * t / (this.end - this.t0), z = this.size; this.chord = p.c; const C = CHORDS[p.c], tone = this.tuneAt(now);
      A.press = 0.6 + 0.08 * z + 0.08 * u * z; A.lip = 0.52; A.air = 0.12; A.steep = (3 + 5 * u) * z + 1; A.loud = (0.8 + 0.2 * u) * (0.4 + 0.6 * z); A.accent = 0.2; A.p1 = home * C.high * (p.c === 3 ? 1 + 0.4 * step(0.6, 1, u) : 1); A.g1 = 5 * z; A.g2 = 0; A.sing = 0;
      G.press = 0.5 + 0.24 * z; G.lip = 0.6; G.steep = (6 + 3 * u) * z; G.air = 0.08; G.loud = (0.85 + 0.15 * u) * step(0, 0.75, z); G.sung = home * tone; G.sing = (0.1 + 0.2 * u) * z; G.own = 0.9; G.p1 = home * tone * 2; G.g1 = 4 * z; if (this.two.hz !== home * C.root) this.two.note(0, home * C.root, 0.6); }
    else { A.press = line([[0, 0.72], [1.2, 0.55], [4, 0.4], [5.6, 0.1]])(tail); A.loud = line([[0, 1], [1, 0.7], [4, 0.35], [6, 0]])(tail) * (0.35 + 0.65 * this.size); A.steep = 4 * Math.max(0, 1 - tail / 3); A.air = 0.1 + 0.6 * step(1, 4, tail); A.p1 = home * (tail < 2 ? 11 : 7); A.g1 = 4 * Math.max(0, 1 - tail / 4.5); G.loud = 0; G.press = 0.2; G.sing = 0; }
    this.hornGain = (this.hornGain ?? 0.347) + ((this.phase === 'open' || this.phase === 'tail' ? 0.25 : 0.347) - (this.hornGain ?? 0.347)) * go(this.phase === 'open' ? 0.03 : 0.5); }
  tuneAt(t) { const p = this.here(t), b = (t - p.t) / BEAT; let x = CHORDS[p.c].tune[0]; for (const y of CHORDS[p.c].tune) if (b >= y[0]) x = y; this.touch = 0.72 + 0.28 * Math.min(1, (b - x[0]) * BEAT / 0.5); return x[1]; }
  // notes and pulses that fall into this block
  time(now, till, d, home) { while (this.phase !== 'hold' && this.nextNote < till) { if (this.phase === 'open' && this.nextNote >= this.end - 0.01) break; this.play(this.nextNote, clamp((this.nextNote - now) * FS | 0, 0, B - 1)); }
    while (this.nextPulse < till) { const t = this.nextPulse, i = clamp((t - now) * FS | 0, 0, B - 1); if (this.phase === 'open') { if (t >= this.end - 0.01) { this.nextPulse = 1e9; break; } const p = this.here(t + 0.001), first = Math.abs(t - p.t) < 0.01, u = (t - this.t0) / 24; this.push(i, home * CHORDS[p.c].root, (first ? 0.75 : 0.34) * (0.85 + 0.3 * u) * 0.177 * (0.45 + 0.55 * this.size), 0.6, first ? 0.7 : 0.3); this.nextPulse = this.t0 + BEAT * ++this.beatNo; this.lastPulse = t; }
      else if (this.phase === 'road') { const goal = 1.3 * (0.72 / 1.3) ** clamp(d * 0.9 + 0.25 * (1 - this.heat)); this.gap = clamp(goal, this.gap * 0.98, this.gap * 1.03); this.push(i, home / 2, (0.3 + 0.45 * d ** 1.2) * 0.383 * (0.4 + 0.6 * Math.sin(this.road * Math.PI / 2)) * (0.55 + 0.45 * this.heat) * (1 + 0.7 * this.nod), 0.7 + 0.3 * d, 0.36); this.nod = 0; this.beats_++; this.walk(t); this.short = [i, d]; this.nextPulse = t + this.gap; this.lastPulse = t; }
      else { this.nextPulse = this.phase === 'hold' ? till : 1e9; break; } } }
  // the embers go on. Where two meet, the higher one leans on the other: a half-tone, or its octave
  walk(t) { const all = this.rounds.filter(r => !r.gone); for (const r of all) r.step(t, this.gap); for (const a of all) for (const b of all) { if (a.o.reg > b.o.reg || (a.o.reg === b.o.reg && a.o.id >= b.o.id) || b.clash || a.leg[4] <= DEAD || b.leg[4] <= DEAD || !meet(a.leg, b.leg)) continue; const low = pinNote(this.room, a.leg[0], a.leg[1], this.d) * a.v.oct, mine = pinNote(this.room, b.leg[0], b.leg[1], this.d) * b.v.oct, o = 2 ** Math.round(Math.log2(mine / low)); b.clash = low * o * 16 / 15; this.nod = Math.max(this.nod, 0.8); } }
  // where every section should be, and how loud
  strings(now, home) { const { d, phase, road, size } = this, u = clamp((now - this.lastPulse) / this.gap), lean = u < 0.12 ? 1 - u / 0.12 : ((u - 0.12) / 0.88) ** 2.2, str = Math.sin(road * Math.PI / 2), t = now - this.t0, opening = phase === 'open', tail = phase === 'tail' ? now - this.end : 0;
    const here = opening ? this.here(now) : null, len = here && CHORDS[here.c].beats * BEAT, v = here ? clamp((now - here.t) / len) : 0, swell = here ? 1 - 0.3 * Math.sin(Math.PI * Math.min(1, v * 1.15)) * (1 - v * 0.5) : 1, big = opening ? OPEN(this.beats > 30 ? t : t < 0.12 ? t : 24 - (this.end - now)) * swell : 0, tone = opening ? this.tuneAt(now) : 1;
    for (const s of this.sections) { const o = s.o, tape = this.tapes[o.ins]; s.dk += (d - s.dk) * go(o.lag ?? 2 + (s.i * 1.7) % 3.5); let r = 1, g = 0, dyn = 0, slide = 0.25;
      if (rnd() < 0.0015) s.walkTo = (rnd() * 2 - 1) * 0.7; s.walk += (s.walkTo - s.walk) * go(1.6);
      if (phase === 'road') { if (o.calm) { const e = o.from < 1 ? ease((s.dk - o.from) / 0.42) : 0; r = o.calm * (o.sour / o.calm) ** e * st(o.creep * ease(this.creep) + s.walk * e * (0.35 + d)); const came = o.in ? step(o.in, Math.min(1, o.in + 0.3), d) : 1; g = o.road[0] === 0 ? o.road[1] * came : o.road[0] * (o.road[1] / o.road[0]) ** d * came; if (o.stays) g = o.road[1] * came; else g *= 1 - (o.bus === 'low' ? 0.38 : 0.55) * (1 - lean); g *= o.any ? 0.25 + 0.75 * Math.min(1, str * 1.4) : str; dyn = o.stays ? 0.25 : step(0.05, 1, d); g *= o.bus === 'brass' ? 0.62 : 1.6; } }
      else { r = o.tune ? o.tune * tone : o.notes[opening ? here.c : phase === 'hold' ? this.nextChord : 3]; slide = opening ? 0.035 : 0.17;
        const b = o.bus, m = b === 'low' ? 0.53 : b === 'brass' ? 0.74 : b === 'wrong' ? 0.88 : 0.98;
        if (opening) { const z = size, weight = o.top != null ? step(o.top, o.top + 0.35, z) : b === 'brass' ? step(0.12, 0.7, z) : b === 'tune' ? step(0.1, 0.55, z) : 0.32 + 0.68 * z; g = o.stays ? o.open * m * (0.3 + 0.7 * z) : o.open * m * big * weight * (o.tune ? this.touch : 1); dyn = o.stays ? 0.25 : (0.75 + 0.25 * step(0, 14, t)) * (0.35 + 0.65 * z); }
        else if (phase === 'hold') { g = o.calm && !o.any ? 0.06 * (0.3 + size) * (o.stays ? 1.5 : 1) * line([[0.8, 1], [2.6, 0]])(t) : 0; dyn = 0.15; } else g = o.stays ? 0.17 * 0.88 * line([[0, 1], [3.2, 0.77], [5.6, 0]])(tail) * (0.3 + 0.7 * size) : 0; if (o.stays) dyn = 0.25; }
      const target = home * r; if (!s.hz || (s.g ?? 0) < 1e-4) s.hz = target; else s.hz *= (target / s.hz) ** go(slide);
      const tau = opening ? (t < 0.3 ? 0.03 : 0.06) : phase === 'hold' ? 0.14 : phase === 'tail' ? 0.05 : 0.12; s.g = (s.g ?? 0) + (g - (s.g ?? 0)) * go(tau); if (s.g < 2e-5 && g === 0) s.g = 0; s.dyn = (s.dyn ?? dyn) + (dyn - (s.dyn ?? dyn)) * go(0.15);
      if (tape) { const [L, R] = this.bus[o.bus], each = s.g / Math.sqrt(o.n); for (const p of s.desks) p.run(tape, s.hz, each, s.dyn, L, R); } }
    // the pulse felt through wood: a very short, low bow
    if (this.short && this.tapes.bass && str > 0.05) { const [i, e] = this.short, x = this.tapes.bass.takes.short[0][0]; if (x) this.wood = { i: -i, p: x.a, x, inc: home / 2 / x.hz, g: (0.12 + 0.4 * e) * 1.6 * 1.3 * str / 32768 }; } this.short = null;
    if (this.wood) { const w = this.wood, x = this.tapes.bass.x, [L, R] = this.bus.low; for (let i = 0; i < B; i++, w.i++) { if (w.i < 0) continue; const a = w.p | 0, y = (x[a] + (x[a + 1] - x[a]) * (w.p - a)) * w.g * Math.exp(-w.i / FS * 5); L[i] += y * 0.85; R[i] += y * 0.85; w.p += w.inc; if (w.p > w.x.end || w.i > 0.5 * FS) { this.wood = null; break; } } } }
  burn() { const [L, R] = this.bus.fire, g = this.k.crackle ** 2 * (0.12 + 0.88 * this.heat); if (rnd() < DT * (0.6 + 7 * this.heat)) { const f = 700 * 9 ** rnd(); this.pops.push({ i: -(rnd() * B | 0), w: TAU * f / FS, e: 0.05 * rnd() ** 2.5 + 0.003, r: Math.exp(-1 / ((0.0006 + 0.004 * rnd() ** 2) * FS)), l: 0.4 + 0.5 * rnd() }); }
    for (let i = 0; i < B; i++) { const n = rnd() - 0.5, m = rnd() - 0.5; L[i] += (this.roar[0].run(n).lp * 0.16 + this.hiss[0].run(n).bp * 0.004) * g; R[i] += (this.roar[1].run(m).lp * 0.16 + this.hiss[1].run(m).bp * 0.004) * g; }
    this.pops = this.pops.filter(p => { for (let i = 0; i < B; i++, p.i++) { if (p.i < 0) continue; const y = (Math.sin(p.w * p.i) + rnd() - 0.5) * p.e * g; p.e *= p.r; L[i] += y * p.l; R[i] += y * (1.3 - p.l); } return p.e > 1e-5; }); }
  process(_, outs) {
    if (!this.alive) return false; const [L, R] = outs[0], S = outs[1], u = this.bus; for (const k in u) { u[k][0].fill(0); u[k][1].fill(0); }
    this.conduct(); this.strings(this.now, this.home); for (const r of this.rounds) r.run(this.now, this.home, this.d, this.room, this.phase === 'road', this.tapes, u.loop[0], u.loop[1]); this.rounds = this.rounds.filter(r => !r.gone || r.g > 0); this.one.run(u.one, u.keys); this.two.run(u.two, u.keys); const wet = S ?? stereo();
    if (this.breaths.length) this.breaths = this.breaths.filter(b => b.run(u.air[0], u.air[1], wet)); this.burn();
    this.pushes = this.pushes.filter(q => { const [a, b] = u.pulse; for (let i = 0; i < B; i++, q.i++) { if (q.i < 0) continue; if (q.i >= q.n) return false; const t = q.i / FS, e = (1 - Math.exp(-t / 0.028)) ** 2 * Math.exp(-t / q.long * 1.6) * Math.min(1, (q.n - q.i) / 2000); q.p += TAU * q.hz * (1 + 0.25 * Math.exp(-t / 0.05)) / FS; const p = q.p, y = (Math.sin(p) + q.over * Math.exp(-t / q.long * 0.8) * (0.6 * Math.sin(2 * p + 0.6) + 0.42 * Math.sin(3 * p + 1.4) + 0.24 * Math.sin(4 * p) + 0.12 * Math.sin(5 * p + 2))) * e * q.g; a[i] += y; b[i] += y; } return true; });
    // bows press harder with dread; brass and tune are rounded; then dry and hall
    const gr = this.phase === 'road' ? 1 + 2 * this.d ** 1.5 : 1, gd = gr ** 0.8, open = this.phase === 'open' || this.phase === 'tail', keys = open ? 1.06 : 1.46, hg = this.hornGain; this.m += ((this.phase === 'open' ? 1.12 : this.phase === 'tail' ? 0.95 : 0.6) - this.m) * go(this.phase === 'open' ? 0.02 : 1.2); const m = this.m, wide = open ? 0.17 : 0.347; let sum = 0;      // the road is held back, so that the release has somewhere to go
    for (let c = 0; c < 2; c++) { const O = c ? R : L, W = wet[c]; for (let i = 0; i < B; i++) { let s = u.str[c][i]; if (gr > 1.001) { const v = s / 1.6; s = Math.tanh((v + this.grain[c].run(v).bp * (gr - 1) * 0.5) * gr) / gd * 1.6; } const lo = u.low[c][i], br = Math.tanh(u.brass[c][i] / 0.62 * 1.2) / 1.1 * 0.62, tu = u.tune[c][i] - 0.6 * this.cut[c].run(u.tune[c][i]).bp, wr = u.wrong[c][i], o = u.one[c][i] * hg, w = u.two[c][i] * wide, k = u.keys[c][i] * keys, p = u.pulse[c][i], a = u.air[c][i], q = u.loop[c][i], f = u.fire[c][i];
        const y = (this.k.solo ? q : s + lo + br + tu + wr + o + w + k + p + a + q) * m + f;      // solo: only for the lab
         O[i] = y; W[i] = this.k.solo ? q * 0.55 * m : (W[i] + s * 0.35 + lo * 0.26 + br * 0.34 + tu * 0.42 + wr * 0.3 + o * 0.38 + w * 0.25 + k * 0.28 + p * 0.09 + q * 0.55) * m + f * 0.05; sum += y * y; } }
    if (!Number.isFinite(sum)) { L.fill(0); R.fill(0); wet[0].fill(0); wet[1].fill(0); this.one = new Horn(this.home, this.one); this.two = new Horn(this.home / 2, this.two); for (const k of ['grain', 'cut', 'roar', 'hiss']) for (const f of this[k]) f.a = f.b = 0; this.rounds = this.rounds.map(r => Object.assign(new Round(r.o), { i: r.i })); for (const s of this.sections) { s.hz = 0; s.g = 0; for (const p of s.desks) { p.g = 0; p.heads = null; } } sum = 0; this.bad = (this.bad ?? 0) + 1; }
    this.lv += (Math.sqrt(sum / B / 2) - this.lv) * 0.05; this.pulseSeen *= Math.exp(-DT / 0.3); this.at = Math.max(this.at + B, currentFrame + B);
    if ((this.tell += B) > FS / 30) { this.tell = 0; this.port.postMessage({ d: this.d, heat: this.heat, charge: this.charge, phase: this.phase, size: this.size, chord: this.chord, pulse: this.pulseSeen, lv: this.lv, hz: this.one.hz, gap: this.gap, beats: this.beats_, since: this.now - this.lastPulse, at: this.rounds.filter(r => !r.gone && r.i >= 0).map(r => [r.o.id, r.i]), bad: this.bad ?? 0 }); } return true; }
}
registerProcessor('hb-terror', Terror);

class Ceiling extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [{ name: 'volume', defaultValue: 1, minValue: 0, maxValue: 2, automationRate: 'k-rate' }]; }
  constructor() { super(); this.hp = [new Svf(24), new Svf(24)]; this.n = 192; this.buf = stereo().map(() => new Float32Array(this.n)); this.i = 0; this.g = 1; this.hold = 0; this.want = 1; this.duck = 1; this.v = 1; this.alive = true; this.port.onmessage = ({ data }) => { if (data === 'stop') this.alive = false; }; }
  process(ins, [out], { volume }) { if (!this.alive) return false; const [d, w] = ins, cap = 0.89; for (let i = 0; i < B; i++) { this.duck += (shared.duck - this.duck) * 0.002; this.v += (volume[0] - this.v) * 0.002; let top = 0; for (let c = 0; c < 2; c++) { let x = ((d[c]?.[i] ?? 0) + (w[c]?.[i] ?? 0) * this.duck) * this.v; if (!Number.isFinite(x)) x = 0; x = this.hp[c].run(x).hp; const old = this.buf[c][this.i]; this.buf[c][this.i] = x; top = Math.max(top, Math.abs(x)); out[c][i] = old; }
      this.i = (this.i + 1) % this.n; const need = top > cap ? cap / top : 1; if (need < this.want) { this.want = need; this.hold = this.n; } else if (this.hold > 0) this.hold--; else this.want += (1 - this.want) * 0.00006; this.g += (this.want - this.g) * (this.want < this.g ? 0.035 : 0.002); for (let c = 0; c < 2; c++) { const y = out[c][i] * this.g; out[c][i] = y > 0.97 ? 0.97 : y < -0.97 ? -0.97 : y; } } return true; }
}
registerProcessor('hb-ceiling', Ceiling);
