// INDUSTRIAL BAND's layers, made live (devices/industrial.js decides what is played). Each has an output of its own (stereo):
//   0 drums (kick, snare, clank, hat) · 1 bass (a driven saw, one note at a time) · 2 guitars (two takes, left and right, through one hot amplifier each) · 3 machine (pistons and steam)
//   4 scream (an amplifier feeding back) · 5 piano (a worn one, on worn tape) · 6 drone (a hum of saws that rub against each other) · 7 yours (whatever comes in, through the same dirt)
// In: { set: { ... } } see S · { hits: [{ at, k, ... }] } · { gate: [8] } · { cut, at } (only 5, 6 and 7 are left) · 'hush' · 'stop'. k =
//   kick { g } · snare { g } · clank { g, hz } · hat { g, len } · bass { hz, g, len, open, slide } · chord { hz, g, len, mute, fifth } · piston { g, hz } · steam { g, len } · scream { hz, g, len, to } · piano { hz, g } · drone { hz, g, len }
// 30 times a second { t, lv: [8] }
const N = 128, TAU = Math.PI * 2, SR = sampleRate, lp = hz => 1 - Math.exp(-TAU * hz / SR), rnd = () => Math.random() * 2 - 1;
class Svf { constructor(hz, q) { this.a = this.b = 0; this.set(hz, q); } set(hz, q) { const g = Math.tan(Math.PI * Math.min(hz, SR * 0.45) / SR); this.k = 1 / q; this.g = g; this.d = 1 / (1 + g * (g + this.k)); } run(x) { const h = (x - this.a * (this.g + this.k) - this.b) * this.d, bp = this.g * h + this.a, low = this.g * bp + this.b; this.a = this.g * h + bp; this.b = this.g * bp + low; this.bp = bp; this.lo = low; this.hi = h; return low; } }
// driven four times between two samples, so the dirt stays dirt and doesn't turn into whistles
class Drive { constructor() { this.x = 0; } run(x, f) { const d = (x - this.x) / 4; let y = 0, v = this.x; for (let i = 0; i < 4; i++) { v += d; y += f(v); } this.x = x; return y / 4; } }

class Str {
  constructor() { this.buf = new Float32Array(4096); this.p = 0; this.len = 200; this.y = 0; this.fb = 0; this.c = 0.7; this.feed = 0; this.s = 0; }
  pluck(hz, g, mute) { this.c = mute ? 0.32 : 0.72; this.len = SR / hz - (1 - this.c) / this.c; this.fb = 10 ** (-3 / (hz * (mute ? 0.32 : 5))); this.feed = Math.round(this.len); this.g = g; this.low = mute ? 0.35 : 0.6; }
  run() { let q = this.p - this.len; if (q < 0) q += 4096; const i = q | 0, f = q - i, v = this.buf[i] * (1 - f) + this.buf[(i + 1) & 4095] * f; this.y += this.c * (v - this.y); let x = this.y * this.fb; if (this.feed > 0) { this.feed--; this.s += this.low * (rnd() - this.s); x += this.s * this.g; } this.buf[this.p] = x; this.p = (this.p + 1) & 4095; return this.y; }
}
class Amp {      // six strings' worth of one guitarist and what he stands in front of
  constructor(seed) { this.seed = seed; this.str = [new Str(), new Str(), new Str()]; this.gate = 0; this.want = 0; this.left = 0; this.hp = 0; this.mid = new Svf(750, 0.8); this.d1 = new Drive(); this.d2 = new Drive(); this.m = 0; this.dc = 0; this.cab = [new Svf(5400, 0.9), new Svf(7000, 0.65)]; this.bite = new Svf(2700, 1.1); this.body = new Svf(115, 1.2); this.wait = []; }
  play(e) { this.wait.push({ ...e, in: Math.round((this.seed ? 0.004 + Math.random() * (0.007 + 0.012 * ok(e.late, 0.35)) : 0) * SR) }); }
  run(dirt) {
    for (const e of this.wait) if (e.in-- <= 0) { const off = 1 + (this.seed ? 0.0021 : -0.0017); [1, e.fifth ?? 1.4983, 2].forEach((m, i) => this.str[i].pluck(e.hz * m * off, (e.g ?? 1) * (i ? 0.7 : 1), e.mute)); this.want = 1; this.left = Math.round(e.len * SR); e.done = true; }
    if (this.wait.length) this.wait = this.wait.filter(e => !e.done);
    if (this.left-- <= 0) this.want = 0; this.gate += (this.want > this.gate ? 0.02 : 0.0022) * (this.want - this.gate); if (this.gate < 1e-5 && !this.want) { for (const s of this.str) s.fb *= 0.99; return 0; }
    let x = this.str[0].run() + this.str[1].run() + this.str[2].run(); this.hp += lp(110) * (x - this.hp); x -= this.hp; this.mid.run(x); x += this.mid.bp * 0.9;
    let y = this.d1.run(x * 9 * dirt, v => Math.tanh(v + 0.25) - 0.245); this.m += lp(5200) * (y - this.m); y = this.d2.run(this.m * 5 * (0.4 + 0.6 * dirt), v => (v > 0 ? Math.tanh(v) : Math.tanh(v * 1.4) * 0.85)); this.dc += lp(25) * (y - this.dc); y -= this.dc;
    this.bite.run(y); this.body.run(y); y += this.bite.bp * 1.3 + this.body.bp * 0.45; return this.cab[1].run(this.cab[0].run(y)) * this.gate;
  }
}
class Kick { constructor(e) { this.g = e.g ?? 1; this.t = 0; this.ph = 0; } run() { const t = this.t; this.t += 1 / SR; this.ph += (47 + 190 * Math.exp(-t * 42) + 900 * Math.exp(-t * 420)) / SR; return Math.tanh((Math.sin(TAU * this.ph) * Math.exp(-t * 7) * 3 + rnd() * Math.exp(-t * 300) * 1.4) * this.g) * Math.min(1, (0.55 - t) * 30) * (t < 0.55); } get on() { return this.t < 0.55; } }
const METAL = [[1, 1], [1.483, 0.8], [2.21, 0.75], [2.93, 0.7], [4.17, 0.55], [5.43, 0.5], [7.31, 0.35]];
class Metal { constructor(e, hz, fade, noise, len) { this.g = e.g ?? 1; this.t = 0; this.len = len; this.n = noise; this.nf = new Svf(1900, 0.7); this.m = METAL.map(([r, a]) => ({ w: TAU * hz * r * (1 + rnd() * 0.004) / SR, a, q: Math.exp(-fade * (0.6 + r * 0.35) / SR), ph: Math.random() * 6 })); } run() { const t = this.t; this.t += 1 / SR; let x = 0; for (const m of this.m) { if (m.a < 1e-4) continue; m.ph += m.w; m.a *= m.q; x += Math.sin(m.ph) * m.a; } this.nf.run(rnd()); x = x * 0.45 * Math.min(1, t * 2500) + this.nf.hi * this.n * Math.exp(-t * 11) + rnd() * this.n * 0.5 * (t < 0.17 ? 1 : Math.exp(-(t - 0.17) * 60)); return Math.tanh(x * 2.2 * this.g) * Math.min(1, (this.len - t) * 40); } get on() { return this.t < this.len; } }
class Hat { constructor(e) { this.g = e.g ?? 0.5; this.len = e.len ?? 0.05; this.t = 0; this.h = 0; this.n = 0; this.f = new Svf(6500, 0.8); } run() { if (this.n-- <= 0) { this.h = rnd(); this.n = 2; } this.f.run(this.h); const v = this.f.hi * Math.exp(-this.t * 3 / this.len) * this.g; this.t += 1 / SR; return Math.tanh(v * 1.5); } get on() { return this.t < this.len * 3; } }
class Piston { constructor(e) { this.g = e.g ?? 1; this.t = 0; this.f = new Svf(e.hz ?? 420, 7); this.f2 = new Svf((e.hz ?? 420) * 2.76, 9); this.th = new Svf(90, 2); } run() { const t = this.t; this.t += 1 / SR; const n = rnd() * (Math.exp(-t * 60) * 2 + 0.25 * Math.exp(-t * 14)); this.f.run(n); this.f2.run(n); this.th.run(n); return Math.tanh((this.f.bp * 1.6 + this.f2.bp * 1.2 + this.th.lo * 2.4) * this.g * 1.6); } get on() { return this.t < 0.5; } }
class Steam { constructor(e) { this.g = e.g ?? 0.6; this.len = e.len ?? 0.5; this.t = 0; this.f = new Svf(3000, 1.2); } run() { const u = this.t / this.len; this.t += 1 / SR; if (((this.t * SR) & 31) === 0) this.f.set(1800 + 4200 * (1 - u), 1.2); this.f.run(rnd()); return this.f.bp * Math.sin(Math.PI * Math.min(1, u) ** 0.4) * this.g; } get on() { return this.t < this.len; } }
class Piano { constructor(e) { this.g = e.g ?? 0.7; this.t = 0; this.v = rnd(); this.m = [1, 2, 3, 4, 5, 6, 7].flatMap(k => [-1, 1].map(s => ({ w: TAU * e.hz * k * Math.sqrt(1 + 0.0007 * k * k) * (1 + s * 0.0016) / SR, a: 1 / k ** 1.25, q: Math.exp(-(0.7 + k * 0.75) / SR), ph: 0 }))); } run(wow) { const t = this.t; this.t += 1 / SR; let x = 0; for (const m of this.m) { m.ph += m.w * wow; if (m.a < 2e-4) continue; m.a *= m.q; x += Math.sin(m.ph) * m.a; } return (x * 0.3 * Math.min(1, t * 700) + rnd() * 0.12 * Math.exp(-t * 90)) * this.g * Math.min(1, (5 - t) * 4); } get on() { return this.t < 5; } }

// less mud, more teeth: the same for every layer, so they add up to the same mix wherever their cables go
class Teeth { constructor() { this.s = this.w = this.u = 0; } run(x) { this.s += 0.03 * (x - this.s); this.w += 0.018 * (x - this.w); this.u += 0.2 * (x - this.u); return x - 0.4 * this.w + 1.1 * (x - this.u) + 0.35 * (x - this.s); } }
// a sound from outside, brought to one loudness, driven, and given its own swells back
class Throat {
  constructor() { this.hp = this.env = this.lo = this.h = this.n = 0; this.d = new Drive(); this.mid = new Svf(1500, 0.7); this.cab = new Svf(6000, 0.7); }
  run(x, dirt, rust) { this.hp += lp(80) * (x - this.hp); x -= this.hp; const a = Math.abs(x); this.env += (a > this.env ? 0.02 : 0.00025) * (a - this.env); if (this.env < 1e-5) return 0; const even = x * Math.min(12, 0.4 / (this.env + 0.004)); this.mid.run(even); let y = this.d.run((even + this.mid.bp * 0.8) * (0.5 + 9 * dirt * dirt), v => Math.tanh(v + 0.2) - 0.197); if (this.n-- <= 0) { this.n = Math.round(rust * 7); this.h = y; } y += (this.h - y) * Math.min(1, rust * 1.3); return this.cab.run(y) * Math.min(1, this.env * 7) ** 0.7; }
}
const P = 8, S = { vol0: 0.7, vol1: 0.7, vol2: 0.7, vol3: 0.7, vol4: 0.7, vol5: 0.7, vol6: 0.7, vol7: 0.7, dirt: 0.5, rust: 0.35, pump: 0.5, room: 0.4 }, MIX = [0.35, 0.17, 0.08, 0.32, 0.045, 0.25, 0.105, 0.27], ok = (v, d) => (Number.isFinite(v) ? v : d), unit = v => Math.max(0, Math.min(1, ok(v, 0)));
const ROOM = [3001, 3709, 4421, 5003], HUM = [1, 1.0045, 1.0595, 2.003, 1.4983], DUCKS = [0, 1, 1, 0.4, 0.5, 0, 1, 0.8], TAPED = [0, 0, 0, 1, 0, 1, 0.7, 0.5];
registerProcessor('hb-industrial', class extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} } = {}) {
    super(); this.s = { ...S, ...o.set }; this.at = 0; this.alive = true; this.due = []; this.next = 0; this.gate = Array(P).fill(1); this.now = Array(P).fill(1); this.vol = this.gate.map((_, g) => this.s['vol' + g] ** 2); this.lv = Array(P).fill(0); this.cut = false; this.cutAt = null; this.fresh();
    for (const m of o.first ?? []) this.take(m); this.port.onmessage = ({ data }) => this.take(data);
  }
  fresh() {
    this.drums = []; this.mach = []; this.keys = []; this.amps = [new Amp(0), new Amp(1)]; this.crush = { l: 0, r: 0, n: 0, dl: 0, dr: 0, dn: 0 }; this.room = ROOM.map(n => new Float32Array(n)); this.rp = 0; this.teeth = Array.from({ length: P * 2 }, () => new Teeth());
    this.b = { ph: 0, ph2: 0, hz: 55, to: 55, env: 0, amp: 0, left: 0, open: 0.5, g: 0 }; this.bf = [new Svf(400, 2.6), new Svf(600, 0.7)]; this.bd = new Drive(); this.duck = 0; this.flaw = 1; this.flawTo = 1; this.flawLeft = 0;
    this.sc = { ph: 0, hz: 900, to: 900, a: 0, left: 0, g: 0.5, f: 0 }; this.sf = new Svf(1800, 5); this.sd = new Drive(); this.echo = [new Float32Array(SR), new Float32Array(SR)]; this.ep = 0; this.throat = new Throat(); this.tail = [new Float32Array(SR), new Float32Array(SR)];
    this.tape = { f: 0, l: 0, r: 0 }; this.dr = { ph: [0, 0.3, 0.6, 0.1, 0.8], hz: 55, a: 0, left: 0, g: 0 }; this.df = [new Svf(300, 1.6), new Svf(300, 1.6)]; this.x = Array.from({ length: P }, () => [new Float32Array(N), new Float32Array(N)]);
  }
  take(m) {
    if (m === 'stop') { this.alive = false; return; } if (m === 'hush') { this.due = []; this.cut = false; this.cutAt = null; this.b.left = this.sc.left = this.dr.left = 0; for (const a of this.amps) { a.left = 0; a.wait = []; } return; }
    if (m.set) for (const k in m.set) if (Number.isFinite(m.set[k])) this.s[k] = m.set[k]; if (m.gate) this.gate = m.gate.map(v => (v ? 1 : 0)); if (m.cut !== undefined) { if (m.at) this.cutAt = [m.at, m.cut]; else { this.cut = m.cut; this.cutAt = null; } }
    if (m.hits) { this.due.push(...m.hits.filter(e => Number.isFinite(e.at))); this.due.sort((a, b) => a.at - b.at); if (this.due.length > 1500) this.due.length = 1500; }
  }
  act(e) {
    const { b, sc, dr } = this, hz = ok(e.hz, 0), good = hz > 20 && hz < 6000, len = Math.round(Math.max(0.01, Math.min(20, ok(e.len, 0.2))) * SR); e.g = Math.max(0, Math.min(1.3, ok(e.g, 0.8)));
    if (e.k === 'kick') { this.drums.push([new Kick(e), 0, 0]); this.duck = 1; } else if (e.k === 'snare') { this.drums.push([new Metal(e, 196, 16, 1, 0.42), 0, 0.5]); this.duck = Math.max(this.duck, 0.8); } else if (e.k === 'clank') this.drums.push([new Metal(e, good ? hz : 610, 7, 0.12, 0.9), 0.4, 0.45]); else if (e.k === 'hat') this.drums.push([new Hat(e), -0.3, 0]);
    else if (e.k === 'piston') this.mach.push([new Piston(e), -0.35]); else if (e.k === 'steam') this.mach.push([new Steam({ g: e.g, len: len / SR }), 0.5]); else if (!good) return;
    else if (e.k === 'bass') { b.to = hz; if (!e.slide) b.hz = hz; b.env = 1; b.left = len; b.g = e.g; b.open = unit(ok(e.open, 0.5)); } else if (e.k === 'chord') for (const a of this.amps) a.play({ ...e, len: len / SR, late: this.s.rust });
    else if (e.k === 'piano') this.keys.push([new Piano(e), Math.max(-0.4, Math.min(0.4, Math.log2(hz / 293) * 0.3))]); else if (e.k === 'scream') { sc.hz = hz; sc.to = ok(e.to, hz); sc.left = len; sc.g = e.g; } else if (e.k === 'drone') { dr.hz = hz; dr.left = len; dr.g = e.g; }
    for (const q of [this.drums, this.mach, this.keys]) if (q.length > 14) q.shift();
  }
  process(ins, outs) {
    if (!this.alive) return false; this.at = Math.max(this.at, currentFrame); const t0 = this.at / SR; this.at += N;      // Chrome sometimes repeats currentFrame
    if (this.cutAt && t0 >= this.cutAt[0] - 0.002) { this.cut = this.cutAt[1]; this.cutAt = null; } while (this.due.length && this.due[0].at < t0 + N / SR) { const e = this.due.shift(); if (t0 - e.at < 0.3) this.act(e); }
    const { b, sc, dr, tape: T, crush, s, x: X } = this, dirt = unit(s.dirt), rust = unit(s.rust), drive = 0.25 + 1.5 * dirt, slow = Math.sin(t0 * 0.41) + Math.sin(t0 * 0.173 + 1), far = unit(s.room) * 1.5, hold = Math.round(1 + rust * 6), bits = 6 + 50 * (1 - rust) ** 2, clip = 0.7 + 1.2 * dirt, bent = rust / 0.35, broke = Math.max(0, rust - 0.55) * 1.8, inL = ins[0]?.[0], inR = ins[0]?.[1] ?? inL;
    if (b.env > 0.001) { const f = 110 + (260 + 3600 * b.open) * b.env; this.bf[0].set(f, 2.6); this.bf[1].set(f * 1.5, 0.7); } this.df.forEach((f, i) => f.set(330 + 190 * Math.sin(t0 * (0.31 + i * 0.13) + i), 1.6)); this.sf.set(sc.hz * (2 + 0.7 * Math.sin(t0 * 1.7)), 5);
    if (this.flawLeft-- <= 0) { const bad = rust > 0.3 && this.flawTo === 1 && Math.random() < (rust - 0.25) * 0.55; this.flawTo = bad ? Math.random() * 0.5 : 1; this.flawLeft = bad ? 8 + Math.random() * 25 : 20 + Math.random() * 160; }      // a dropout on the tape
    for (let i = 0; i < N; i++) {
      let l = 0, r = 0, send = 0; for (const [v, p, q] of this.drums) { const y = v.run(); l += y * (1 - p); r += y * (1 + p); send += y * q; }
      // a hard small room
      const [A, B, C, D] = this.room, rp = this.rp++, ia = rp % 3001, ib = rp % 3709, ic = rp % 4421, id = rp % 5003, ta = A[ia], tb = B[ib], tc = C[ic], td = D[id], sum = (ta + tb + tc + td) * 0.5; send *= 0.5; A[ia] = send + (ta - sum) * 0.62; B[ib] = send + (tb - sum) * 0.62; C[ic] = send + (tc - sum) * 0.62; D[id] = send + (td - sum) * 0.62; l += (ta + tc) * far; r += (tb + td) * far;
      l = Math.tanh(l * clip); r = Math.tanh(r * clip); if (broke) { if (crush.dn-- <= 0) { crush.dn = Math.round(broke * 9); crush.dl = Math.round(l * 9) / 9; crush.dr = Math.round(r * 9) / 9; } l += (crush.dl - l) * broke; r += (crush.dr - r) * broke; } X[0][0][i] = l; X[0][1][i] = r;
      // bass: two saws and a square, driven, filtered, driven again
      b.hz += 0.003 * (b.to - b.hz); b.ph = (b.ph + b.hz / SR) % 1; b.ph2 = (b.ph2 + b.hz * 1.007 / SR) % 1; b.env *= 1 - 7.5 / SR; b.amp += (b.left-- > 0 ? 0.01 : 0.0035) * ((b.left > 0 ? b.g : 0) - b.amp); let y = 0; if (b.amp > 1e-5) y = Math.tanh(this.bf[1].run(this.bf[0].run(this.bd.run(((b.ph + b.ph2 - 1) * 0.8 + (b.ph < 0.5 ? 0.35 : -0.35)) * b.amp * 3.2 * drive, Math.tanh))) * 2.4); X[1][0][i] = X[1][1][i] = y;
      X[2][0][i] = this.amps[0].run(drive); X[2][1][i] = this.amps[1].run(drive);
      l = r = 0; for (const [v, p] of this.mach) { const y = v.run(); l += y * (1 - p); r += y * (1 + p); } if (crush.n-- <= 0) { crush.n = hold; crush.l = Math.round(l * bits) / bits; crush.r = Math.round(r * bits) / bits; } X[3][0][i] = l * 0.5 + crush.l * 0.5; X[3][1][i] = r * 0.5 + crush.r * 0.5;
      // feedback: a tone that bites its own tail, into an echo
      sc.hz += (sc.to - sc.hz) * 1.2 / SR; sc.a += (sc.left-- > 0 ? 1.6 : 5) / SR * ((sc.left > 0 ? sc.g : 0) - sc.a); sc.ph = (sc.ph + sc.hz * (1 + 0.004 * Math.sin(t0 * 33) + sc.f * 0.12) / SR) % 1; let z = 0; if (sc.a > 1e-4) { z = this.sd.run((Math.sin(TAU * sc.ph) + rnd() * 0.25 + sc.f * 0.9) * 3 * sc.a, Math.tanh); this.sf.run(z); sc.f = Math.max(-1, Math.min(1, this.sf.bp * 0.5)); z = Math.tanh(z * 0.35 + this.sf.bp * 0.3); }
      const E = this.echo, Q = this.tail, ep = this.ep; this.ep = (ep + 1) % SR; const da = (ep + SR - 11088) % SR, db = (ep + SR - 16656) % SR, el = E[1][da], er = E[0][db]; E[0][ep] = z + el * 0.45; E[1][ep] = z * 0.6 + er * 0.45; X[4][0][i] = z * 0.7 + el * 0.6; X[4][1][i] = z * 0.7 + er * 0.6;
      T.f += 0.0006 * (rnd() - T.f); const wow = 1 + (0.0021 * slow + T.f * 0.12) * bent; l = r = 0; for (const [v, p] of this.keys) { const y = v.run(wow); l += y * (1 - p); r += y * (1 + p); } T.l += 0.33 * (Math.tanh(l * 1.8) - T.l); T.r += 0.33 * (Math.tanh(r * 1.8) - T.r); X[5][0][i] = T.l; X[5][1][i] = T.r;
      dr.a += (dr.left-- > 0 ? 0.9 : 2.5) / SR * ((dr.left > 0 ? dr.g : 0) - dr.a); l = r = 0; if (dr.a > 1e-4) { let a = 0, c = 0; for (let k = 0; k < 5; k++) { dr.ph[k] = (dr.ph[k] + dr.hz * HUM[k] / SR) % 1; const w = (dr.ph[k] * 2 - 1) * (k === 2 ? 0.45 : 0.7); if (k % 2) a += w; else c += w; } a += c * 0.4; c += a * 0.25; l = Math.tanh(this.df[0].run(a) * 2.2 * drive) * dr.a; r = Math.tanh(this.df[1].run(c) * 2.2 * drive) * dr.a; } X[6][0][i] = l; X[6][1][i] = r;
      z = inL ? this.throat.run((ok(inL[i], 0) + ok(inR[i], 0)) * 0.5, dirt, rust) : 0; const ql = Q[1][da], qr = Q[0][db]; Q[0][ep] = z + ql * 0.3; Q[1][ep] = z * 0.8 + qr * 0.3; X[7][0][i] = z + ql * far * 0.5; X[7][1][i] = z + qr * far * 0.5;

      this.duck *= 1 - 1 / 3200; this.flaw += 0.004 * (this.flawTo - this.flaw);
      for (let g = 0; g < P; g++) { const o = outs[g]; if (!o) continue; this.now[g] += 0.006 * (this.gate[g] * (this.cut && g < 5 ? 0 : 1) - this.now[g]); this.vol[g] += 0.006 * (s['vol' + g] ** 2 - this.vol[g]); const m = MIX[g] * this.now[g] * this.vol[g] * 2 * (1 - 0.84 * unit(s.pump) * this.duck * DUCKS[g]) * (1 - TAPED[g] * (1 - this.flaw)), a = this.teeth[g * 2].run(X[g][0][i]) * m, c = this.teeth[g * 2 + 1].run(X[g][1][i]) * m; o[0][i] = a; if (o[1]) o[1][i] = c; const top = Math.abs(a); if (top > this.lv[g]) this.lv[g] = top; }
    }
    this.drums = this.drums.filter(v => v[0].on); this.mach = this.mach.filter(v => v[0].on); this.keys = this.keys.filter(v => v[0].on);
    let all = 0; for (const o of outs) for (const c of o) all += c[N - 1]; if (!Number.isFinite(all)) { this.fresh(); for (const o of outs) for (const c of o) c.fill(0); }
    if (t0 >= this.next) { this.next = t0 + 1 / 30; this.port.postMessage({ t: t0, lv: this.lv }); this.lv = Array(P).fill(0); }
    return true;
  }
});
