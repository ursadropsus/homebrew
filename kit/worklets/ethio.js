// ETHIO JAZZ BAND's five players and their room (devices/ethio.js decides what they play). Everything is made live, nothing is a recording:
//   drums   a small kit and two congas (struck.js)
//   bass    a plucked string: overtones that fade one after another
//   chords  a small organ, an electric piano, or a guitar through a wah pedal
//   vibes   metal bars over tubes with a motor in them (tremolo). They ring on
//   horns   a reed or a brass pipe: a bright wave through a filter the breath opens, sliding in from the note beside it, with a late vibrato
// Each has a gate (its mute). WEAR is old tape: duller, a little dirty, not quite steady. ROOM is four short delays feeding each other.
//
// In: { set: { ... } } see S · { hits: [{ at, k, g, len, hz | notes, from, trill, kind }] } · { gate: [5] } · 'hush' · 'stop'
// Out 0..4: the players, 5: the room. 30 times a second { t, lv: [5] }
import { Hit } from './struck.js';
const TAU = Math.PI * 2, N = 128, P = 5;
const S = { vol0: 0.7, vol1: 0.7, vol2: 0.7, vol3: 0.7, vol4: 0.7, room: 0.35, wear: 0.4, motor: 0.45, sound: 0 };
const lp = hz => 1 - Math.exp(-TAU * hz / sampleRate), ok = (v, d) => (Number.isFinite(v) ? v : d);
const MIX = [2.6, 1.9, 3.4, 2.5, 1.45];      // how loud each player is with the volumes alike
const HITS = {
  kick: { tones: [[54, 1, 11], [108, 0.18, 24]], drop: [80, 45], noise: [0.18, 220, 60, 2200], drive: 1.5, gain: 0.62 },
  snare: { tones: [[196, 0.6, 22], [331, 0.35, 30]], drop: [24, 60], noise: [0.7, 24, 900, 7500], drive: 1.2, gain: 0.36 },
  rim: { tones: [[520, 0.4, 80], [1240, 0.6, 85], [2280, 0.35, 120]], noise: [0.4, 220, 1000, 6500], gain: 0.34 },
  brush: { noise: [0.7, 15, 1800, 8000], rise: 0.03, gain: 0.26, pan: 0.1 },
  hat: { tones: [[5480, 0.1, 80], [7930, 0.1, 90]], noise: [0.8, 70, 6500, 15000], gain: 0.3, pan: 0.25 },
  ride: { tones: [[2890, 0.16, 5], [4310, 0.2, 6], [6170, 0.14, 7], [8240, 0.1, 9]], noise: [0.5, 9, 5000, 14000], gain: 0.2, pan: 0.3 },
  clap: { tones: [[1100, 0.2, 90]], noise: [0.9, 48, 900, 4200], rise: 0.004, gain: 0.3, pan: -0.15 },
  high: { tones: [[322, 0.9, 13], [508, 0.3, 24], [861, 0.16, 38]], drop: [18, 40], noise: [0.25, 150, 500, 5000], gain: 0.34, pan: -0.4 },
  low: { tones: [[214, 0.95, 10], [346, 0.3, 20], [588, 0.15, 34]], drop: [16, 35], noise: [0.22, 130, 400, 4000], gain: 0.38, pan: -0.25 },
  slap: { tones: [[430, 0.35, 50], [980, 0.35, 70]], noise: [0.7, 90, 900, 7000], gain: 0.28, pan: -0.4 },
};
// tones that fade one by one. parts: [times the pitch, loud, fade per s]
const BASS = [[1, 1, 1.5], [2, 0.5, 2.8], [3, 0.24, 4.5], [4, 0.14, 7], [5, 0.07, 10], [7, 0.03, 16]], VIBES = [[1, 1, 1.15], [3.98, 0.24, 3.2], [9.7, 0.09, 11]], ORGAN = [[0.5, 0.3, 0], [1, 0.5, 0], [1.5, 0.12, 0], [2, 0.32, 0], [3, 0.14, 0], [4, 0.1, 0]];
class Sum {
  constructor(notes, parts, { g, len, off, on = 900, noise = 0, vib = 0, drive = 0 }) { Object.assign(this, { g, len, off, on, noise, vib, drive, t: 0 }); this.p = notes.flatMap(hz => parts.filter(q => hz * q[0] < 12000).map(([m, a, f]) => ({ w: hz * m / sampleRate, a, f: Math.exp(-f / sampleRate), ph: vib ? Math.random() : 0 }))); }
  run(out, from) {
    const dt = 1 / sampleRate;
    for (let i = from; i < N; i++) {
      const t = this.t, bend = this.vib ? 1 + this.vib * Math.sin(TAU * 6.1 * t) : 1; let x = 0; for (const q of this.p) { q.ph += q.w * bend; x += Math.sin(TAU * q.ph) * q.a; q.a *= q.f; }
      if (this.noise && t < 0.012) x += (Math.random() - 0.5) * this.noise * (1 - t / 0.012); if (this.drive) x = Math.tanh(x * this.drive) / this.drive;
      out[i] = x * this.g * Math.min(1, t * this.on) * (t > this.len ? Math.exp(-(t - this.len) * this.off) : 1); this.t += dt;
    }
    return this.t < this.len + 7 / this.off;
  }
}
// an electric piano: a struck tine bends a sine
class Tine {
  constructor(notes, { g, len }) { this.g = g; this.len = len; this.t = 0; this.p = notes.map(hz => ({ w: hz / sampleRate, ph: 0 })); }
  run(out, from) {
    const dt = 1 / sampleRate;
    for (let i = from; i < N; i++) { const t = this.t, body = Math.exp(-t * 1.9), bite = 1.5 * this.g * Math.exp(-t * 5) + 0.25, ting = 0.35 * Math.exp(-t * 28); let x = 0; for (const q of this.p) { q.ph += q.w; const a = TAU * q.ph; x += Math.sin(a + bite * Math.sin(a) + ting * Math.sin(a * 14)); } out[i] = Math.tanh(x * 0.55) * body * this.g * 0.3 * Math.min(1, t * 900) * (1 + 0.2 * Math.sin(TAU * 4.7 * t)) * (t > this.len ? Math.exp(-(t - this.len) * 30) : 1); this.t += dt; }
    return this.t < this.len + 0.25;
  }
}
// a guitar chord through a wah pedal: up while the strings are fresh
class Wah {
  constructor(notes, { g, len }) { this.g = g; this.len = len; this.t = 0; this.a = this.b = 0; this.s = notes.map((hz, k) => { const size = sampleRate / hz - 0.5, n = Math.ceil(size) + 2, d = new Float32Array(n); let a = 0; for (let i = 0; i < n; i++) { a += 0.6 * ((Math.random() * 2 - 1) - a); d[i] = a; } return { d, size, w: 0, y: 0, late: k * 0.006, n }; }); }
  run(out, from) {
    const dt = 1 / sampleRate;
    for (let i = from; i < N; i++) {
      const t = this.t; let x = 0; for (const s of this.s) { if (t < s.late) continue; let p = s.w - s.size; while (p < 0) p += s.n; const j = Math.floor(p), f = p - j, v = s.d[j] * (1 - f) + s.d[(j + 1) % s.n] * f, y = 0.5 * (v + s.y); s.y = v; s.d[s.w] = y * 0.993; if (++s.w >= s.n) s.w = 0; x += v; }
      const hz = 480 + 1500 * Math.sin(Math.PI * Math.min(1, (t + 0.03) / (this.len * 1.3 + 0.06))), f = 2 * Math.sin(Math.PI * hz / sampleRate); this.a += f * this.b; this.b += f * (Math.tanh(x * 1.4) - this.a - 0.28 * this.b);
      out[i] = (this.b * 0.75 + this.a * 0.2) * this.g * 0.4 * (t > this.len ? Math.exp(-(t - this.len) * 45) : 1); this.t += dt;
    }
    return this.t < this.len + 0.18;
  }
}
// kind: 0 tenor saxophone, 1 trumpet, 2 trombone → [how far the breath opens it, throat hz, how much throat, breath noise, loud]
const PIPES = [[5.5, 1150, 0.7, 0.1, 0.42], [8, 1900, 0.5, 0.03, 0.27], [4.2, 620, 0.55, 0.03, 0.36]];
class Horn {
  constructor(hz, h) { Object.assign(this, { hz, g: h.g, len: h.len, from: ok(h.from, hz * 0.972), slow: h.from ? 34 : 24, trill: ok(h.trill, 0), t: 0, ph: Math.random(), env: 0, a: 0, b: 0, c: 0, d: 0, bow: 4.9 + Math.random() * 0.7 }); this.k = PIPES[h.kind] ?? PIPES[0]; this.now = this.from; }
  run(out, from) {
    const dt = 1 / sampleRate, [open, throat, much, breath, loud] = this.k, f2 = 2 * Math.sin(Math.PI * throat / sampleRate), up = lp(9), down = lp(11);
    for (let i = from; i < N; i++) {
      const t = this.t, on = t < this.len; this.env += (on ? up * 1.6 : down) * ((on ? 1 : 0) - this.env); const late = Math.max(0, Math.min(1, (t - 0.28) * 3)), want = this.trill && t > 0.07 && t < 0.07 + 0.4 && Math.floor(t * 23) % 2 ? this.trill : this.hz;
      if (t > (this.from === this.hz * 0.972 ? 0 : 0.045)) this.now += (1 - Math.exp(-this.slow * dt * 3)) * (want - this.now);
      const w = this.now * (1 + late * 0.0075 * Math.sin(TAU * this.bow * t)) / sampleRate; this.ph += w; if (this.ph > 1) this.ph -= 1;
      let x = 2 * this.ph - 1; if (this.ph < w) { const q = this.ph / w; x -= 2 * q - q * q - 1; } else if (this.ph > 1 - w) { const q = (this.ph - 1) / w; x -= q * q + 2 * q + 1; }
      x += (Math.random() * 2 - 1) * breath * (0.5 + 1.6 * Math.exp(-t * 22)); const e = this.env * (0.45 + 0.55 * this.g), cut = Math.min(7000, this.now * (0.8 + open * e * e) + 180), f = 2 * Math.sin(Math.PI * cut / sampleRate);
      this.a += f * this.b; this.b += f * (x - this.a - 1.25 * this.b); this.c += f2 * this.d; this.d += f2 * (this.a - this.c - 0.55 * this.d);
      out[i] = Math.tanh((this.a + this.d * much * 0.6) * 1.15) * this.env * this.g * loud; this.t += dt;
    }
    return this.t < this.len + 0.5;
  }
}
// a small room: four delays, everybody feeds everybody, a little duller each time
class Room {
  constructor() { this.d = [0.0297, 0.0371, 0.0433, 0.0531].map(s => new Float32Array(Math.round(s * sampleRate))); this.w = [0, 0, 0, 0]; this.lo = [0, 0, 0, 0]; this.dark = lp(3600); this.l = this.r = 0; }
  run(l, r) {
    const o = [0, 0, 0, 0]; let sum = 0; for (let k = 0; k < 4; k++) { this.lo[k] += this.dark * (this.d[k][this.w[k]] - this.lo[k]); o[k] = this.lo[k]; sum += o[k]; }
    for (let k = 0; k < 4; k++) { this.d[k][this.w[k]] = (o[k] - sum * 0.5) * 0.86 + (k % 2 ? r : l); if (++this.w[k] >= this.d[k].length) this.w[k] = 0; } this.l = o[0] + o[2]; this.r = o[1] + o[3];
  }
  clear() { for (const d of this.d) d.fill(0); this.lo = [0, 0, 0, 0]; }
}

registerProcessor('hb-ethio', class extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} } = {}) {
    super(); this.s = { ...S, ...o.set }; this.at = 0; this.alive = true; this.due = []; this.v = []; this.next = 0; this.gate = Array(P).fill(1); this.open = Array(P).fill(1); this.vol = this.gate.map((_, g) => this.s['vol' + g] ** 2);
    this.L = this.gate.map(() => new Float32Array(N)); this.R = this.gate.map(() => new Float32Array(N)); this.one = new Float32Array(N); this.lv = Array(P).fill(0); this.motor = 0; this.wow = 0; this.room = new Room(); this.lo = this.gate.map(() => [0, 0]);
    this.tape = this.gate.map(() => [new Float32Array(1024), new Float32Array(1024)]); this.w = 0; for (const m of o.first ?? []) this.take(m); this.port.onmessage = ({ data }) => this.take(data);
  }
  take(m) {
    if (m === 'stop') { this.alive = false; return; }
    if (m === 'hush') { this.due = []; for (const { v } of this.v) if (v.len) v.len = Math.min(v.len, v.t); return; }
    if (m.set) for (const k in m.set) if (Number.isFinite(m.set[k])) this.s[k] = m.set[k];
    if (m.hits) { for (const h of m.hits) if (Number.isFinite(h.at)) this.due.push(h); this.due.sort((a, b) => a.at - b.at); if (this.due.length > 400) this.due.length = 400; }
    if (m.gate) m.gate.forEach((v, g) => { this.open[g] = v ? 1 : 0; });
  }
  start(h, pos) {
    const q = { g: Math.max(0, Math.min(1.4, ok(h.g, 1))), len: Math.max(0.03, Math.min(6, ok(h.len, 0.2))) }, notes = (h.notes ?? [h.hz]).filter(x => x > 20 && x < 5000).slice(0, 6), add = (group, v, pan = 0) => { this.v.push({ v, group, pos, pan }); if (this.v.length > 40) this.v.shift(); };
    if (Object.hasOwn(HITS, h.k)) return add(0, new Hit(q, HITS[h.k]), HITS[h.k].pan); if (!notes.length) return;
    if (h.k === 'bass') { for (const o of this.v) if (o.group === 1 && o.v.len > o.v.t) { o.v.len = o.v.t + pos / sampleRate; o.v.off = 60; } add(1, new Sum(notes, BASS, { g: q.g * 0.44, len: q.len, off: 22, on: 260, noise: 0.5, drive: 0.9 })); }
    else if (h.k === 'chords') add(2, this.s.sound === 1 ? new Tine(notes, q) : this.s.sound === 2 ? new Wah(notes, q) : new Sum(notes, ORGAN, { g: q.g * 0.15, len: q.len, off: 55, on: 160, noise: 0.5, vib: 0.0035, drive: 0.45 }), -0.2);
    else if (h.k === 'vibes') for (const hz of notes) add(3, new Sum([hz], VIBES, { g: q.g * 0.26, len: Math.max(q.len, 0.25), off: 3.2, on: 1400, noise: 0.25 }), Math.max(-0.6, Math.min(0.6, Math.log2(hz / 600) * 0.45)));
    else if (h.k === 'horns') { h.from = h.from > 20 && h.from < 5000 ? h.from : 0; add(4, new Horn(notes[0], { ...h, ...q }), [0.12, 0.36, -0.14][h.kind] ?? 0); }
  }
  process(_, outs) {
    if (!this.alive) return false;
    this.at = Math.max(this.at, currentFrame); const t0 = this.at / sampleRate, dt = 1 / sampleRate; this.at += N;      // Chrome sometimes repeats currentFrame
    const { s, L, R, one } = this; for (let g = 0; g < P; g++) { L[g].fill(0); R[g].fill(0); }
    while (this.due.length && this.due[0].at < t0 + N * dt) { const h = this.due.shift(); if (t0 - h.at < 0.15) this.start(h, Math.max(0, Math.min(N - 1, Math.round((h.at - t0) * sampleRate)))); }
    this.v = this.v.filter(q => { const from = q.pos; q.pos = 0; const on = q.v.run(one, from), l = L[q.group], r = R[q.group], a = 1 - (q.pan ?? 0), b = 1 + (q.pan ?? 0); for (let i = from; i < N; i++) { l[i] += one[i] * a; r[i] += one[i] * b; } return on; });
    const wear = Math.max(0, Math.min(1, s.wear)), dull = lp(16000 * 0.17 ** wear), drive = 1 + wear * 1.6, quick = lp(60), out = outs.map(o => [o[0], o[1] ?? o[0]]), room = out[P], send = Math.max(0, s.room) ** 1.4 * 0.5, deep = Math.max(0, Math.min(1, s.motor)), TO = [0.5, 0.12, 0.8, 1, 1];
    for (let i = 0; i < N; i++) {
      this.motor += (3.6 + 3 * deep) * dt; if (this.motor > 1) this.motor -= 1; this.wow += 0.62 * dt; if (this.wow > 1) this.wow -= 1; const trem = 1 - deep * 0.62 * (0.5 - 0.5 * Math.cos(TAU * this.motor)), back = 140 + wear * wear * 105 * Math.sin(TAU * this.wow) + wear * 7 * Math.sin(TAU * this.wow * 9), j = Math.floor(back), f = back - j; let rl = 0, rr = 0;
      for (let g = 0; g < P; g++) {
        this.gate[g] += quick * (this.open[g] - this.gate[g]); this.vol[g] += quick * (s['vol' + g] ** 2 - this.vol[g]); const k = this.gate[g] * this.vol[g] * MIX[g] * (g === 3 ? trem : 1), T = this.tape[g], lo = this.lo[g];
        for (let c = 0; c < 2; c++) { const x = (c ? R : L)[g][i], y = Math.tanh(x * drive) / drive; T[c][this.w] = y; const p = this.w - j + 1024, v = T[c][p & 1023] * (1 - f) + T[c][(p - 1) & 1023] * f; lo[c] += dull * (v - lo[c]); const z = lo[c] * k; if (out[g]) out[g][c][i] = z; if (c) rr += z * TO[g]; else { rl += z * TO[g]; const m = Math.abs(z); if (m > this.lv[g]) this.lv[g] = m; } }
      }
      this.w = (this.w + 1) & 1023; this.room.run(rl * send, rr * send); if (room) { room[0][i] = this.room.l; room[1][i] = this.room.r; }
    }
    if (!Number.isFinite(this.room.l + this.room.r + this.lo.flat().reduce((a, b) => a + b))) { this.room.clear(); this.v = []; this.lo = this.gate.map(() => [0, 0]); this.tape.flat().forEach(d => d.fill(0)); this.gate = Array(P).fill(1); this.vol = Array(P).fill(0.5); for (const o of outs) for (const c of o) c.fill(0); }
    if (t0 >= this.next) { this.next = t0 + 1 / 30; this.port.postMessage({ t: t0, lv: this.lv }); this.lv = Array(P).fill(0); }
    return true;
  }
});
