// The sound of the TINY boxes (devices/tiny.js): 'hb-tiny-drums', 'hb-tiny-tune', 'hb-tiny-bass', 'hb-tiny-noises' and 'hb-tiny-fx'. Everything with a time (`t`) starts exactly there.
import { Hall, Two, lp } from './space.js';
import { SETS, SET_NAMES } from './oddments.js';
const TAU = Math.PI * 2, SR = sampleRate, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), noise = () => Math.random() * 2 - 1;
class Base extends AudioWorkletProcessor {
  constructor() { super(); this.at = 0; this.todo = []; this.dead = false; this.port.onmessage = ({ data: m }) => { if (m === 'stop') this.dead = true; else if (m.t != null && m.s == null) { this.todo.push(m); this.todo.sort((a, b) => a.t - b.t); } else this.set(m); }; }
  count(n) { this.at = Math.max(this.at + n, currentFrame); return this.at; }      // Chrome sometimes repeats currentFrame
  due(i) { const t = (this.at + i) / SR; while (this.todo.length && this.todo[0].t <= t) this.begin(this.todo.shift()); }
}

// ---------- drums: four of them, four kits ----------
// each hit is made from its age alone; `k` = how long it rings (PUNCH)
const saw = p => 2 * (p - Math.floor(p)) - 1, sq = (p, w = 0.5) => (p - Math.floor(p) < w ? 1 : -1), fall = (a, s) => Math.exp(-a / s);
class Hit {
  constructor(m, kit, tone) { this.d = m.d; this.kit = kit; this.loud = m.loud; this.k = 0.55 + tone * 1.1; this.age = 0; this.ph = 0; this.ph2 = 0; this.reg = 1; this.tick = 0; this.n = 1; this.f = new Two('band', [0, 1900, 7800, 2300][m.d] || 200, 0.8); this.g = new Two('high', m.d === 2 ? 6200 : 500); }
  // the noise of old game machines: a shift register, clocked at hz
  lfsr(hz, short) { this.tick += hz / SR; while (this.tick >= 1) { this.tick--; const b = (this.reg ^ (this.reg >> (short ? 6 : 1))) & 1; this.reg = (this.reg >> 1) | (b << 14); if (!this.reg) this.reg = 1; this.n = this.reg & 1 ? 1 : -1; } return this.n; }
  run() {
    const a = this.age, { d, kit, k } = this; this.age += 1 / SR; let x = 0; const up = Math.min(1, a / 0.0008);
    if (kit === 0) {
      const v = Math.ceil(15 * fall(a, [0.1, 0.075, 0.022, 0.05][d] * k)) / 15 * (a < [0.45, 0.32, 0.12, 0.2][d] * k ? 1 : 0); this.v = (this.v ?? 0) + (v - (this.v ?? 0)) * 0.05;
      if (d === 0) { this.ph += (46 + 190 * fall(a, 0.022)) / SR; x = (Math.asin(Math.sin(TAU * this.ph)) * 0.8 + sq(this.ph) * 0.16) * this.v * 1.05; }
      else if (d === 1) { this.ph += (170 + 90 * fall(a, 0.02)) / SR; x = (this.lfsr(9200) * 0.5 + sq(this.ph) * 0.3 * fall(a, 0.03)) * this.v * 0.8; }
      else if (d === 2) x = this.g.run(this.lfsr(26000, a > 0.004)) * this.v * 0.5;
      else { this.ph += (a < 0.035 ? 740 : 1109) / SR; x = sq(this.ph, 0.25) * this.v * 0.26; }
    } else if (kit === 1) {
      if (d === 0) { this.ph += (49 + 95 * fall(a, 0.026)) / SR; x = Math.tanh(Math.sin(TAU * this.ph) * 1.7) * fall(a, 0.13 * k) * 0.95; }
      else if (d === 1) { this.ph += 188 / SR; x = this.f.run(noise()) * fall(a, 0.085 * k) * 1.5 + Math.sin(TAU * this.ph) * fall(a, 0.05) * 0.4; }
      else if (d === 2) x = this.f.run(this.g.run(noise())) * fall(a, 0.028 * k) * 0.9;
      else { this.ph += 1720 / SR; this.ph2 += 455 / SR; x = (Math.sin(TAU * this.ph) * fall(a, 0.012 * k) + Math.sin(TAU * this.ph2) * fall(a, 0.022 * k)) * 0.42; }
    } else if (kit === 2) {
      if (d === 0) { this.ph += (54 + 70 * fall(a, 0.03)) / SR; this.ph2 += 141 / SR; x = Math.sin(TAU * this.ph + 3.2 * fall(a, 0.05) * Math.sin(TAU * this.ph2)) * fall(a, 0.12 * k) * 0.95; }
      else if (d === 1) { this.ph += 231 / SR; this.ph2 += 859 / SR; x = Math.sin(TAU * this.ph + (4 * fall(a, 0.06) + 1) * Math.sin(TAU * this.ph2 + noise() * 0.9 * fall(a, 0.03))) * fall(a, 0.08 * k) * 0.72 + noise() * fall(a, 0.012) * 0.3; }
      else if (d === 2) { let s = 0; for (const f of [2050, 3067, 3696, 5226, 5402, 8003]) s += sq(a * f); x = this.g.run(s) * fall(a, 0.035 * k) * 0.13; }
      else { this.ph += 523 / SR; this.ph2 += 1444 / SR; x = Math.sin(TAU * this.ph + 2.6 * fall(a, 0.07) * Math.sin(TAU * this.ph2)) * fall(a, 0.12 * k) * 0.42; }
    } else {
      if (d === 0) { this.ph += (47 + 120 * fall(a, 0.014)) / SR; x = Math.tanh(Math.sin(TAU * this.ph) * 1.35) * fall(a, 0.3 * k) * 1.05; }
      else if (d === 1) { const c = a < 0.012 ? fall(a, 0.004) : a < 0.024 ? fall(a - 0.012, 0.004) : fall(a - 0.024, 0.08 * k); x = this.f.run(noise()) * c * 1.7; }
      else if (d === 2) x = this.g.run(noise()) * fall(a, 0.06 * k) * 0.34;
      else { this.ph += 540 / SR; this.ph2 += 800 / SR; x = this.f.run(sq(this.ph) + sq(this.ph2)) * (0.7 * fall(a, 0.02) + 0.3 * fall(a, 0.13 * k)) * 0.5; }
    }
    return x * up * this.loud;
  }
  get over() { return this.age > [0.5, 0.5, 0.25, 0.5][this.d] * (this.kit === 3 ? 3.5 : 2) * this.k; }
}
registerProcessor('hb-tiny-drums', class extends Base {
  constructor() { super(); this.kit = 0; this.tone = 0.5; this.hits = []; this.dying = 1; this.lo = 0; this.wob = 0; }
  set(m) { if (m.kit != null) { this.kit = m.kit; this.tone = m.tone; } if (m.hush) { this.todo.length = 0; this.dying = 0.998; } }
  begin(m) { this.dying = 1; if (m.d === 2) for (const h of this.hits) if (h.d === 2) h.stop = 1; this.hits.push(new Hit(m, this.kit, this.tone)); if (this.hits.length > 14) this.hits.shift(); }
  process(_, [out]) {
    const n = out[0].length; this.count(n);
    for (let i = 0; i < n; i++) {
      this.due(i); let x = 0, h2 = 0;
      for (const h of this.hits) { if (h.stop) h.loud *= 0.995; if (this.dying < 1) h.loud *= this.dying; const v = h.run(); if (h.d >= 2) h2 += v; else x += v; }
      if (this.kit === 1) { this.lo += (x + h2 - this.lo) * lp(6200); x = Math.round(this.lo * 128) / 128; h2 = 0; }      // twelve-bit warmth, no top
      const drive = 1 + this.tone * 1.6, y = Math.tanh((x + h2) * drive) / Math.tanh(drive) * 0.62; out[0][i] = y; out[1][i] = y;
    }
    if (this.hits.length) this.hits = this.hits.filter(h => !h.over && h.loud > 0.0005);
    return !this.dead;
  }
});

// ---------- tune: up to twelve notes, six sounds ----------
const blep = (p, d) => (p < d ? (p /= d, p + p - p * p - 1) : p > 1 - d ? (p = (p - 1) / d, p * p + p + p + 1) : 0);
class Note {
  constructor(m, sound) { Object.assign(this, m); this.sound = sound; this.age = 0; this.a = this.b = 0; this.v = 0; this.f = 0; this.f2 = 0; this.off = 1; }
  pulse(p, w, d) { let q = p + 1 - w; if (q >= 1) q -= 1; return (p < w ? 1 : -1) + blep(p, d) - blep(q, d) + 1 - 2 * w; }
  run(tone) {
    const a = this.age; this.age += 1 / SR; const held = a < this.len, vib = a > 0.22 ? 1 + 0.004 * Math.sin(TAU * 5.6 * a) : 1, d = Math.min(0.45, this.hz * vib / SR); this.a += d; if (this.a >= 1) this.a -= 1; const p = this.a; let x = 0, e = 1;
    if (!held) this.off *= 1 - 1 / (SR * [0.012, 0.05, 0.02, 0.16, 0.05, 0.02][this.sound]);
    switch (this.sound) {
      case 0: x = this.pulse(p, 0.125 + tone * 0.375, d) * 0.3; e = Math.ceil(15 * (0.4 + 0.6 * fall(a, 0.1))) / 15; break;      // steps in volume, like a game machine
      case 1: x = Math.asin(Math.sin(TAU * p)) * 0.42 + Math.sin(TAU * p * 2) * 0.1 * tone; e = 0.55 + 0.45 * fall(a, 0.25); break;
      case 2: { const q = TAU * p; x = (Math.sin(q) + 0.6 * Math.sin(2 * q) + (0.1 + 0.5 * tone) * Math.sin(3 * q) + 0.4 * tone * Math.sin(4 * q) + 0.25 * tone * (d < 0.07 ? Math.sin(6 * q) : 0)) * 0.24; break; }
      case 3: this.b += this.hz * 3.5 / SR; x = Math.sin(TAU * p + (0.5 + 2 * tone) * fall(a, 0.16) * Math.sin(TAU * this.b)) * 0.46; e = fall(a, 0.32); break;
      case 4: { const c = lp(300 + this.hz + (900 + 7000 * tone) * fall(a, 0.05)); this.f += c * (2 * p - 1 - blep(p, d) - this.f); this.f2 += c * (this.f - this.f2); x = this.f2 * 0.72; e = fall(a, 0.2 + 0.1 * tone); break; }
      default: { this.b += d * 1.006; if (this.b >= 1) this.b -= 1; const c = lp(400 + this.hz + 6500 * tone * tone); this.f += c * (this.pulse(p, 0.5, d) * 0.5 + (2 * this.b - 1 - blep(this.b, d)) * 0.5 - this.f); x = Math.tanh(this.f * 1.8) * 0.36; e = 0.6 + 0.4 * fall(a, 0.12); }
    }
    this.v += (e * this.off - this.v) * 0.02;
    return x * this.v * this.loud * [1.4, 0.85, 1.2, 1.2, 1.4, 1.5][this.sound];      // measured (lab/tiny.js): all about as loud
  }
}
registerProcessor('hb-tiny-tune', class extends Base {
  constructor() { super(); this.sound = 0; this.tone = 0.5; this.notes = []; }
  set(m) { if (m.sound != null) { this.sound = m.sound; this.to = m.tone; } if (m.hush) { this.todo.length = 0; for (const n of this.notes) n.len = 0; } }
  begin(m) { if (this.notes.length > 11) this.notes.shift(); this.notes.push(new Note(m, this.sound)); }
  process(_, [out]) {
    const n = out[0].length; this.count(n);
    for (let i = 0; i < n; i++) { this.due(i); this.tone += ((this.to ?? 0.5) - this.tone) * 0.002; let x = 0; for (const q of this.notes) x += q.run(this.tone); x = Math.tanh(x * 1.1) * 0.62; out[0][i] = x; out[1][i] = x; }
    if (this.notes.length) this.notes = this.notes.filter(q => q.off > 0.001 && q.age < 6);
    return !this.dead;
  }
});

// ---------- bass: one voice, a clean sine under six sounds ----------
registerProcessor('hb-tiny-bass', class extends Base {
  constructor() { super(); this.sound = 1; this.tone = this.to = 0.45; this.hz = this.want = 55; this.a = this.b = 0; this.age = 9; this.len = 0; this.v = 0; this.f = this.f2 = this.l1 = this.l2 = 0; this.loud = this.lw = 0; this.sl = 0; }
  set(m) { if (m.sound != null) { this.sound = m.sound; this.to = m.tone; } if (m.hush) { this.todo.length = 0; this.len = 0; } }
  begin(m) { const tied = m.slide && this.age < this.len; this.want = m.hz; this.sl = tied ? 1 / (SR * 0.035) : 1; this.lw = m.loud; if (tied) this.len = this.age + m.len; else { this.age = 0; this.len = m.len; } }
  process(_, [out]) {
    const n = out[0].length; this.count(n);
    for (let i = 0; i < n; i++) {
      this.due(i); this.tone += (this.to - this.tone) * 0.002; const T = this.tone, s = this.sound, a = this.age; this.age += 1 / SR; this.hz += (this.want - this.hz) * Math.min(1, this.sl); this.loud += (this.lw - this.loud) * 0.01;
      const d = this.hz / SR, held = a < this.len; this.a += d; if (this.a >= 1) this.a -= 1; this.b += d * 1.003; if (this.b >= 1) this.b -= 1; const p = this.a, q = p >= 0.5 ? p - 0.5 : p + 0.5, sub = Math.sin(TAU * p), saw = 1 - 2 * p + blep(p, d); let x = 0, e = 1;
      if (this.v < 1e-5 && !held) { out[0][i] = out[1][i] = 0; continue; }
      switch (s) {
        case 0: x = Math.tanh(sub * (1 + 2.5 * T)) * 0.72 + Math.sin(TAU * p * 2) * 0.12 * T; e = 0.75 + 0.25 * fall(a, 0.2); break;
        case 1: { const c = lp(120 + 2 * this.hz + (250 + 2600 * T * T) * (0.35 + fall(a, 0.09))); this.f += c * ((p < 0.5 ? 1 : -1) + blep(p, d) - blep(q, d) - this.f); this.f2 += c * (this.f - this.f2); x = this.f2 * 0.5 + sub * 0.3; e = 0.7 + 0.3 * fall(a, 0.18); break; }
        // a filter that sings: two stages with feedback, kept safe by a tanh
        case 2: { const c = Math.min(0.5, TAU * (110 + (300 + 3600 * T * T) * (0.18 + fall(a, 0.13))) / SR), k = saw * 0.7 - this.l1 * 0.32 - this.l2; this.l1 += c * k; this.l1 = Math.tanh(this.l1 * 0.5) * 2; this.l2 += c * this.l1; x = Math.tanh(this.l2 * 1.1) * 0.5 + sub * 0.34; e = 0.75 + 0.25 * fall(a, 0.2); break; }
        case 3: x = Math.sin(TAU * p + (0.5 + 3 * T) * (0.25 + fall(a, 0.11)) * sub) * 0.55 + sub * 0.25; e = 0.55 + 0.45 * fall(a, 0.22); break;
        case 4: { const c = lp(90 + 2 * this.hz + (500 + 4500 * T) * fall(a, 0.035)); this.f += c * (saw - this.f); this.f2 += c * (this.f - this.f2); x = this.f2 * 0.85 + sub * 0.35 * fall(a, 0.3); e = fall(a, 0.32); break; }
        default: { const c = lp(300 + 3 * this.hz + 4200 * T * T); this.f += c * (Math.tanh((saw + 1 - 2 * this.b + blep(this.b, d)) * 2.6) - this.f); x = this.f * 0.42 + sub * 0.3; e = 0.8 + 0.2 * fall(a, 0.15); }
      }
      this.v += ((held ? e : 0) - this.v) * (held ? 0.012 : 0.003); x = Math.tanh(x * this.v * this.loud * [0.85, 0.78, 1.1, 1.1, 1.05, 1][s]) * 0.62; out[0][i] = x; out[1][i] = x;
    }
    return !this.dead;
  }
});

// ---------- noises: each made from its line in oddments.js ----------
class Odd {
  constructor(m) { this.r = SETS[SET_NAMES[m.set]][m.k]; this.k = m.k; this.loud = m.loud; this.mul = m.pitch * (this.r.k ? m.home : 1); this.age = 0; this.p = 0; this.q = 0; this.f = new Two('band', 1000, 1.6); this.at = 0; this.g = 0; this.reg = 1; this.tick = 0; this.lf = 1; this.end = 1; }
  run() {
    const { r } = this, a = this.age, u = a / r.s; this.age += 1 / SR; if (u >= 1) return 0; const w = r.rep ? (a % r.rep) / r.rep : u; let hz = r.f[0] * (r.f[1] / r.f[0]) ** (w ** r.c) * this.mul; if (r.arp) hz *= r.arp[Math.min(r.arp.length - 1, Math.floor(a / r.at))]; if (r.v) hz *= 1 + r.v[1] * Math.sin(TAU * r.v[0] * a);
    const d = Math.min(0.45, hz / SR); this.q += r.fm ? d * r.fm[0] : 0; this.p += d; if (this.p >= 1) this.p -= 1; let p = this.p, x = 0; if (r.fm) { p += r.fm[1] * Math.sin(TAU * this.q) / TAU; p -= Math.floor(p); }
    if (r.w === 0) { let q = p + 0.5; if (q >= 1) q -= 1; x = ((p < 0.5 ? 1 : -1) + (r.fm ? 0 : blep(p, d) - blep(q, d))) * 0.6; } else if (r.w === 1) x = (2 * p - 1 - (r.fm ? 0 : blep(p, d))) * 0.75; else if (r.w === 2) x = Math.sin(TAU * p); else if (r.w === 3) x = Math.asin(Math.sin(TAU * p)) * 0.64;
    else if (r.w === 5) { this.tick += Math.min(1, hz / SR); if (this.tick >= 1) { this.tick -= 1; const b = (this.reg ^ (this.reg >> 1)) & 1; this.reg = (this.reg >> 1) | (b << 14); this.lf = this.reg & 1 ? 1 : -1; } x = this.lf * 0.6; }
    if (r.n) { if (this.at-- <= 0) { this.at = 31; this.f.set(Math.min(9000, r.nf ? r.nf * this.mul : hz), 1.6); } x = x * (1 - r.n) + this.f.run(noise()) * r.n * 1.8; }
    const open = r.gate ? ((a * r.gate[0]) % 1 < r.gate[1] ? 1 : 0) : 1, want = open * Math.min(1, a / r.a) * (1 - u) ** r.e * Math.min(1, (r.s - a) / 0.006); this.g += (want - this.g) * 0.03; return x * this.g * this.loud * r.g;
  }
}
registerProcessor('hb-tiny-noises', class extends Base {
  constructor() { super(); this.on = []; }
  set(m) { if (m.hush) { this.todo.length = 0; for (const o of this.on) o.end = 0.998; } }
  begin(m) { for (const o of this.on) if (o.k === m.k) o.end = 0.99; this.on.push(new Odd(m)); if (this.on.length > 8) this.on.shift(); }
  process(_, [out]) {
    const n = out[0].length; this.count(n);
    for (let i = 0; i < n; i++) { this.due(i); let x = 0; for (const o of this.on) { if (o.end < 1) o.loud *= o.end; x += o.run(); } x = Math.tanh(x) * 0.6; out[0][i] = x; out[1][i] = x; }
    if (this.on.length) this.on = this.on.filter(o => o.age < o.r.s && o.loud > 0.001);
    return !this.dead;
  }
});

// ---------- effects ----------
// Eight that play with time read from the last seconds, one at a time; where one starts, ends or jumps, old and new cross for 5 ms. Eight that colour, each with its own fade
const KEEP = Math.ceil(SR * 9), CROSS = Math.round(SR * 0.005);
registerProcessor('hb-tiny-fx', class extends Base {
  constructor() {
    super(); this.buf = [new Float32Array(KEEP), new Float32Array(KEEP)]; this.w = 0; this.on = 1; this.amount = 1; this.rate = 1; this.beat = { s: 0, t: 0, dur: 0.15 }; this.held = new Map(); this.cues = [];
    this.head = null; this.old = null; this.mix = 1; this.env = new Float32Array(16); this.f = [0, 1].map(() => ({ a: 0, b: 0, c: 0, d: 0, e: 0, g: 0, hold: 0, bp: new Two('band', 1300, 0.6), hp: new Two('high', 420) })); this.tick = 0; this.cut = 1; this.thin = 0;
    this.ec = [new Float32Array(SR * 2), new Float32Array(SR * 2)]; this.ew = 0; this.el = [0, 0]; this.dl = 0.3 * SR; this.hall = new Hall(3.6); this.wake = 0; this.amt = 1;
  }
  set(m) {
    if (m.on != null) { this.on = m.on; this.amount = m.amount; this.rate = m.rate; }
    if (m.s != null) { if (m.s % 2 === 0 || !this.known) { this.beat = { s: m.s, t: m.t, dur: m.dur }; this.known = 1; } }
    if (m.go != null) { this.cues.push({ ...m, at: m.at ?? 0 }); this.cues.sort((a, b) => a.at - b.at); }
    if (m.hush) { this.cues.length = 0; this.held.clear(); this.swap(null); }
  }
  pos(n) { return this.beat.s + (n / SR - this.beat.t) / this.beat.dur; }      // where the rack is, in steps
  swap(k, n = 0) {
    this.old = this.head; this.mix = 0; if (k == null) { this.head = null; return; }
    const d = this.beat.dur * SR, h = { k, n, d }; if (k < 4) { h.len = [4, 2, 1, 0.5][k] * this.rate; h.from = Math.floor(this.pos(n) / h.len + 0.02) * h.len; h.start = n + (h.from - this.pos(n)) * d; h.len = Math.max(64, h.len * d); }
    this.head = h;
  }
  cue(n) {
    const t = n / SR; let time = false;
    while (this.cues.length && this.cues[0].at <= t) { const c = this.cues.shift(), key = c.by + c.k; if (c.go) this.held.set(key, c.k); else this.held.delete(key); if (c.k < 8) time = true; }
    if (time) { const want = [...this.held.values()].filter(k => k < 8).at(-1) ?? null; if (want !== (this.head?.k ?? null)) this.swap(want, n); }
  }
  // how far behind now a head reads (samples), and how loud
  read(h, n, c) {
    if (!h) return this.at2(c, 0); const a = n - h.n, { d, k } = h; let back = 0, g = 1;
    if (k < 4) { const q = n - h.start; if (q >= h.len) { const r = q % h.len; back = q - r; if (h.len > CROSS * 4) g = Math.min(1, r / 90, (h.len - r) / 90); else g = 1; } }
    else if (k === 4) { const T = d * 6 * this.rate, u = Math.min(a, T); back = a - (u - u * u / (2 * T)); g = Math.min(1, (T - u) / T * 6); if (a >= T) return 0; }
    else if (k === 5) { const r = a % (d * 16); back = 2 * r; g = Math.min(1, r / 90, (d * 16 - r) / 90); }
    else if (k === 6) { const L = d * 8 * this.rate, r = a % L; back = r / 2; g = Math.min(1, r / 90, (L - r) / 90); }
    else { const L = d * 4 * this.rate; back = L * 0.25 * (1 - Math.cos(TAU * a / L)); }
    return this.at2(c, back) * g;
  }
  at2(c, back) { const b = this.buf[c], p = this.w - Math.max(0, Math.min(KEEP - 4, back)), i = Math.floor(p), f = p - i, a = ((i % KEEP) + KEEP) % KEEP; if (f === 0) return b[a]; return b[a] + (b[a + 1 < KEEP ? a + 1 : 0] - b[a]) * f; }
  process([inp], [out]) {
    const n = out[0].length, L = inp?.[0], R = inp?.[1] ?? L, { env, f } = this; this.count(n);
    for (let i = 0; i < n; i++) {
      const now = this.at + i; this.cue(now); const x0 = L ? L[i] : 0, x1 = R ? R[i] : 0; this.buf[0][this.w] = x0; this.buf[1][this.w] = x1;
      this.amt += ((this.on ? this.amount : 0) - this.amt) * 0.002; const A = this.amt;
      if (this.mix < 1) this.mix = Math.min(1, this.mix + 1 / CROSS);
      for (let k = 8; k < 16; k++) { let on = 0; for (const h of this.held.values()) if (h === k) { on = 1; break; } env[k] += (on - env[k]) * 0.004; if (env[k] < 1e-5) env[k] = 0; }
      // the two sweeps close over two beats and spring back
      const beat2 = 1 / (this.beat.dur * SR * 5 * this.rate); this.cut += env[8] > 0.4 ? (0 - this.cut) * beat2 : (1 - this.cut) * 0.0006; this.thin += env[9] > 0.4 ? (1 - this.thin) * beat2 : (0 - this.thin) * 0.0006;
      const st = this.pos(now), chop = env[12] ? (((st / this.rate) % 1 + 1) % 1 < 0.5 ? 1 : 0) : 1, wob = env[13] ? 0.5 - 0.5 * Math.cos(TAU * st / (2 * this.rate)) : 0; this.gate = (this.gate ?? 1) + (chop - (this.gate ?? 1)) * 0.02;
      if (env[10]) { this.tick += 1 / (2 + 10 * this.rate); if (this.tick >= 1) { this.tick -= 1; this.take = 1; } else this.take = 0; }
      const c1 = this.cut < 0.999 ? lp(180 * 90 ** this.cut) : 1, c2 = this.thin > 0.001 ? lp(20 * 130 ** this.thin) : 0, c3 = env[13] ? lp(220 * 26 ** wob) : 0;
      let wet0 = 0, wet1 = 0;
      for (let c = 0; c < 2; c++) {
        const dry = c ? x1 : x0, q = f[c]; let y = dry; if (this.on || this.head || this.old) { if (this.head || this.mix < 1) { const m = this.mix; y = this.read(this.head, now, c) * m + (m < 1 ? this.read(this.old, now, c) * (1 - m) : 0); } }
        q.a += c1 * (y - q.a); q.b += c1 * (q.a - q.b); if (c1 < 1) y = q.b; else { q.a = q.b = y; }
        q.c += c2 * (y - q.c); q.d += c2 * (y - q.c - q.d); if (c2) y = y - q.c - q.d; else { q.c = 0; q.d = 0; }
        if (env[10]) { if (this.take) q.hold = Math.round(y * 14) / 14; y += (q.hold - y) * env[10]; }
        if (env[11]) y += (Math.tanh(q.bp.run(q.hp.run(y)) * 5) * 0.42 + noise() * 0.004 - y) * env[11];
        if (env[13]) { q.e += c3 * (y - q.e); q.g += c3 * (q.e - q.g); y += (q.g * 1.15 - y) * env[13]; } else q.e = q.g = y;
        if (env[12]) y *= 1 + (this.gate - 1) * env[12];
        if (c) wet1 = y; else wet0 = y;
      }
      // echo and hall: thrown in while the key is down, and left to ring
      const want = clamp(this.beat.dur * 3 * this.rate, 0.03, 1.9) * SR; this.dl += (want - this.dl) * 0.0004; const e = [0, 0]; if (env[14] || env[15] || this.wake > 0) {
        if (env[14] || env[15]) this.wake = SR * 9; else this.wake--;
        for (let c = 0; c < 2; c++) { const b = this.ec[c], p = this.ew - this.dl, i0 = Math.floor(p), fr = p - i0, a = ((i0 % b.length) + b.length) % b.length, v = b[a] + (b[a + 1 < b.length ? a + 1 : 0] - b[a]) * fr; this.el[c] += 0.32 * (v - this.el[c]); e[c] = this.el[c]; }
        this.ec[0][this.ew] = Math.tanh((c0(wet0, wet1)) * env[14] * 0.9 + e[1] * 0.64); this.ec[1][this.ew] = Math.tanh(e[0] * 0.64); if (++this.ew >= this.ec[0].length) this.ew = 0;
        this.hall.run(wet0 * env[15] * 0.5, wet1 * env[15] * 0.5); if (!this.hall.ok) this.hall.clear(); wet0 += e[0] * 0.85 + this.hall.l; wet1 += e[1] * 0.85 + this.hall.r;
      }
      out[0][i] = x0 + (wet0 - x0) * A; out[1][i] = x1 + (wet1 - x1) * A; if (++this.w >= KEEP) this.w = 0;
    }
    return !this.dead;
  }
});
const c0 = (a, b) => (a + b) * 0.5;
