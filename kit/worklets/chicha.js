// CHICHA BAND's five players, their pedals and springs (devices/chicha.js decides what they play). Everything is made live, nothing is a recording:
//   drums   congas, timbales, a cowbell, a small kick (struck.js)
//   guiro   a stick over the ridges of a gourd: a click per ridge, through the hollow of the gourd
//   bass    a plucked string: overtones that fade one after another
//   organ   a transistor organ: thin, buzzing, with a vibrato
//   guitar  delay-line strings, picked near the bridge, that can slide; then WAH, FUZZ, TREMOLO and ECHO in that order. One more string is played by hand
// Each has a gate (its mute); the guitar's only stops its own notes, never the hand's. WEAR is a small old radio: narrow, a little dirty, not quite steady.
//
// In: { set: { ... } } see S · { hits: [{ at, k, g, len, hz | notes, from, trill, mute }] } · { gate: [5] } · { hand: { hz, g } | null } · 'hush' · 'stop'
// Out 0..4: the players, 5: the springs. 30 times a second { t, lv: [5] }
import { Hit } from './struck.js';
import { Spring, Tape } from './springs.js';
const TAU = Math.PI * 2, N = 128, P = 5, GUITAR = 4;
const S = { vol0: 0.7, vol1: 0.7, vol2: 0.7, vol3: 0.7, vol4: 0.7, wah: 0, wahHow: 0.6, fuzz: 0, fuzzHow: 0.45, trem: 0, tremHow: 0.45, echo: 1, echoHow: 0.4, time: 0.45, spring: 0.35, wear: 0.3 };
const lp = hz => 1 - Math.exp(-TAU * hz / sampleRate), ok = (v, d) => (Number.isFinite(v) ? v : d), unit = v => Math.max(0, Math.min(1, v));
const MIX = [2.4, 1.9, 1.6, 2.4, 4];      // how loud each player is with the volumes alike
const HITS = {
  kick: { tones: [[58, 1, 13], [116, 0.2, 26]], drop: [70, 45], noise: [0.12, 220, 60, 1800], drive: 1.4, gain: 0.55 },
  tumba: { tones: [[196, 1, 8], [318, 0.3, 18], [540, 0.12, 32]], drop: [16, 35], noise: [0.2, 130, 400, 3500], gain: 0.42, pan: -0.3 },
  quinto: { tones: [[294, 0.95, 11], [470, 0.3, 22], [790, 0.16, 36]], drop: [18, 40], noise: [0.24, 150, 500, 5000], gain: 0.38, pan: -0.38 },
  slap: { tones: [[410, 0.35, 45], [960, 0.4, 65]], noise: [0.75, 85, 900, 7500], gain: 0.32, pan: -0.36 },
  tim: { tones: [[352, 0.8, 13], [561, 0.5, 17], [823, 0.35, 22], [1240, 0.18, 30]], drop: [24, 60], noise: [0.35, 90, 1200, 9000], gain: 0.33, pan: 0.3 },
  low: { tones: [[238, 0.9, 11], [379, 0.5, 15], [556, 0.35, 20], [870, 0.15, 28]], drop: [20, 55], noise: [0.3, 90, 900, 7000], gain: 0.36, pan: 0.18 },
  rim: { tones: [[1640, 0.7, 70], [2510, 0.5, 90], [610, 0.3, 90]], noise: [0.3, 240, 1500, 9000], gain: 0.34, pan: 0.24 },
  bell: { tones: [[562, 0.6, 14], [845, 0.8, 11], [1690, 0.3, 22], [2540, 0.2, 30]], noise: [0.3, 260, 1500, 9000], drive: 1.6, gain: 0.2, pan: 0.36 },
  ride: { tones: [[3120, 0.12, 4], [4470, 0.16, 5], [6350, 0.14, 6], [8320, 0.12, 7]], noise: [0.7, 6, 4500, 14000], gain: 0.2, pan: 0.25 },
};
const BASS = [[1, 1, 2.2], [2, 0.46, 3.8], [3, 0.26, 6], [4, 0.12, 9], [5, 0.06, 13]];
const ORGAN = [[1, 0.6], [2, 0.42], [3, 0.3], [4, 0.26], [5, 0.17], [6, 0.12], [7, 0.12], [8, 0.16], [10, 0.05], [12, 0.06], [16, 0.05]];
class Low {
  constructor(hz, { g, len }) { this.g = g; this.len = len; this.t = 0; this.off = 28; this.p = BASS.map(([m, a, f]) => ({ w: hz * m / sampleRate, a, f: Math.exp(-f / sampleRate), ph: 0 })); }
  run(out, from) {
    for (let i = from; i < N; i++) { const t = this.t; let x = t < 0.01 ? (Math.random() - 0.5) * 0.4 * (1 - t / 0.01) : 0; for (const q of this.p) { q.ph += q.w; x += Math.sin(TAU * q.ph) * q.a; q.a *= q.f; } out[i] = Math.tanh(x * 1.2) / 1.2 * this.g * Math.min(1, t * 300) * (t > this.len ? Math.exp(-(t - this.len) * this.off) : 1); this.t += 1 / sampleRate; }
    return this.t < this.len + 0.3;
  }
}
class Organ {
  constructor(notes, { g, len }, trill) { this.g = g; this.len = len; this.t = 0; this.up = trill > 20 && trill < 5000 ? trill / notes[0] : 1; this.p = notes.flatMap(hz => ORGAN.filter(q => hz * q[0] < 9000).map(([m, a]) => ({ w: hz * m / sampleRate, a, ph: Math.random() }))); this.g *= 0.4 + 0.6 / Math.sqrt(notes.length); }
  run(out, from) {
    for (let i = from; i < N; i++) { const t = this.t, bend = (1 + 0.0055 * Math.sin(TAU * 6.4 * (currentFrame + i) / sampleRate)) * (this.up !== 1 && t > 0.09 && Math.floor(t * 17) % 2 ? this.up : 1); let x = 0; for (const q of this.p) { q.ph += q.w * bend; if (q.ph > 1) q.ph -= 1; x += Math.sin(TAU * q.ph) * q.a; } if (t < 0.004) x += (Math.random() - 0.5) * 0.5; out[i] = Math.tanh(x * 0.5) * this.g * Math.min(1, t * 400) * (t > this.len ? Math.exp(-(t - this.len) * 90) : 1); this.t += 1 / sampleRate; }
    return this.t < this.len + 0.09;
  }
}
// a stick over ridges: slow at first, then faster, a little louder towards the end. Short ones are quick
class Scrape {
  constructor({ g, len }) { this.g = g; this.len = len; this.t = 0; this.long = len > 0.13; this.ph = 1; this.hit = 0; this.f = [[2650, 0.16], [4600, 0.2], [930, 0.12]].map(([hz, d]) => ({ f: 2 * Math.sin(Math.PI * hz * (0.97 + Math.random() * 0.06) / sampleRate), d, a: 0, b: 0 })); this.fall = Math.exp(-900 / sampleRate); }
  run(out, from) {
    for (let i = from; i < N; i++) {
      const t = this.t, z = t / this.len, on = z < 1; if (on) { this.ph += (this.long ? 78 + 75 * z : 150) / sampleRate; if (this.ph >= 1) { this.ph -= 1; this.hit = (0.75 + 0.5 * Math.random()) * (this.long ? 0.6 + 0.55 * z : 1); } }
      this.hit *= this.fall; const x = (Math.random() * 2 - 1) * this.hit; let y = 0; for (let k = 0; k < 3; k++) { const q = this.f[k]; q.a += q.f * q.b; q.b += q.f * (x - q.a - q.d * q.b); y += q.b * (k === 2 ? 0.35 : 0.6 - k * 0.15); }
      out[i] = y * this.g * 0.5 * Math.min(1, t * 600); this.t += 1 / sampleRate;
    }
    return this.t < this.len + 0.05;
  }
}
// a string: a loop as long as one swing. Its length glides, so it can be slid along the neck or bent
class Wire {
  constructor(hz, { g, len }, { from = 0, mute = 0, hand = false } = {}) {
    Object.assign(this, { g, len, t: 0, now: from || hz, hz, slow: hand ? 26 : 34, mute, hand, y: 0, w: 0, size: 4096, d: new Float32Array(4096), held: 0 }); this.pluck(mute ? 0.75 : 1); this.ring(mute ? 0.07 : hand ? 3 : 1.5);
  }
  ring(sec) { this.sec = sec; }
  pluck(force) { const n = Math.ceil(sampleRate / this.now), pick = Math.max(1, Math.round(n * 0.13)), raw = new Float32Array(n); let a = 0, mean = 0; for (let i = 0; i < n; i++) { a += (0.35 + 0.4 * this.g) * (Math.random() * 2 - 1 - a); raw[i] = a; mean += a / n; } for (let i = 0; i < n; i++) { const j = (this.w - n + i + 4096) & 4095; this.d[j] = this.d[j] * 0.35 + (raw[i] - raw[(i + pick) % n]) * 0.62 * force; } }
  run(out, from) {
    const { d } = this, dt = 1 / sampleRate, glide = 1 - Math.exp(-this.slow * 3 * dt), b = 0.32;
    for (let i = from; i < N; i++) {
      const t = this.t; if (t > (this.hand ? 0 : 0.03)) this.now += glide * (this.hz - this.now); const still = Math.abs(this.now / this.hz - 1) < 0.004; this.held = still ? this.held + dt : 0;
      const vib = this.held > 0.22 ? 1 + 0.0045 * Math.min(1, (this.held - 0.22) * 3) * Math.sin(TAU * 5.4 * t) : 1, loop = sampleRate / (this.now * vib) - b; let p = this.w - loop + 4096; const j = Math.floor(p), f = p - j, v = d[j & 4095] * (1 - f) + d[(j + 1) & 4095] * f;
      const y = v * (1 - b) + this.y * b; this.y = v; d[this.w] = y * Math.exp(-1 / (this.sec * this.now)); this.w = (this.w + 1) & 4095;
      out[i] = v * (0.35 + 0.65 * this.g) * this.g * 0.62 * (t > this.len ? Math.exp(-(t - this.len) * 38) : 1); this.t += dt;
    }
    return this.t < this.len + 0.24 && !(this.mute && this.t > 0.6);
  }
}
class Pedals {
  constructor() { this.tape = new Tape(); this.clear(); this.on = [0, 0, 0, 0]; this.how = [0.5, 0.5, 0.5, 0.5]; this.beat = 0; this.since = 9; }
  clear() { this.tape.clear(); this.a = this.b = this.c = this.e = this.h = 0; this.l = this.r = 0; }
  run(x, s, quick) {
    const { on, how } = this; for (let k = 0; k < 4; k++) { const id = ['wah', 'fuzz', 'trem', 'echo'][k]; on[k] += quick * ((s[id] ? 1 : 0) - on[k]); how[k] += quick * (unit(s[id + 'How']) - how[k]); }
    this.since += 1 / sampleRate;
    if (on[0] > 0.001) {       // the foot goes down as a string is picked, and comes back
      const t = this.since, foot = Math.min(1, t * 14) * Math.exp(-Math.max(0, t - 0.09) * (5.5 - 2 * how[0])), want = 430 + foot * (900 + 1700 * how[0]); this.h += quick * 2 * (want - this.h);
      const f = 2 * Math.sin(Math.PI * Math.max(200, this.h) / sampleRate); this.a += f * this.b; this.b += f * (x - this.a - 0.24 * this.b); x += on[0] * (this.b * 0.85 + this.a * 0.25 - x);
    }
    if (on[1] > 0.001) { const g = 5 + 75 * how[1] ** 2, y = (Math.tanh(x * g + 0.25) - 0.245) * (0.3 - 0.18 * how[1]); this.c += 0.42 * (y - this.c); this.e += 0.42 * (this.c - this.e); x += on[1] * (this.e - x); }
    if (on[2] > 0.001) { this.beat += (3 + 6.5 * how[2]) / sampleRate; if (this.beat > 1) this.beat -= 1; x *= 1 - on[2] * 0.85 * (0.5 - 0.5 * Math.cos(TAU * this.beat)); }
    const send = x * on[3] * (0.25 + 0.6 * how[3]); this.tape.run(send, send * 0.7); this.l = x + this.tape.l * 0.75; this.r = x + this.tape.r * 0.75;
  }
}

registerProcessor('hb-chicha', class extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} } = {}) {
    super(); this.s = { ...S, ...o.set }; this.at = 0; this.alive = true; this.due = []; this.v = []; this.next = 0; this.gate = Array(P).fill(1); this.open = Array(P).fill(1); this.vol = this.gate.map((_, g) => this.s['vol' + g] ** 2); this.hand = null;
    this.L = this.gate.map(() => new Float32Array(N)); this.R = this.gate.map(() => new Float32Array(N)); this.one = new Float32Array(N); this.lv = Array(P).fill(0); this.wow = 0; this.lo = this.gate.map(() => [0, 0]); this.hi = this.gate.map(() => [0, 0]);
    this.springs = [new Spring(0.0419, 0.62), new Spring(0.0527, 0.59)]; this.pedals = new Pedals(); this.disc = this.gate.map(() => [new Float32Array(1024), new Float32Array(1024)]); this.w = 0; this.tune(); this.pedals.tape.d = this.s.time * sampleRate;
    for (const m of o.first ?? []) this.take(m); this.port.onmessage = ({ data }) => this.take(data);
  }
  tune() { this.pedals.tape.set(ok(this.s.time, 0.45), 0.18 + 0.5 * unit(this.s.echoHow), 0.35); }
  take(m) {
    if (m === 'stop') { this.alive = false; return; }
    if (m === 'hush') { this.due = []; this.hand = null; for (const { v } of this.v) if (v.len) v.len = Math.min(v.len, v.t); return; }
    if (m.set) { for (const k in m.set) if (Number.isFinite(m.set[k])) this.s[k] = m.set[k]; this.tune(); }
    if (m.hits) { for (const h of m.hits) if (Number.isFinite(h.at)) this.due.push(h); this.due.sort((a, b) => a.at - b.at); if (this.due.length > 400) this.due.length = 400; }
    if (m.gate) m.gate.forEach((v, g) => { this.open[g] = v || g === GUITAR ? 1 : 0; if (!v && g === GUITAR) { this.due = this.due.filter(h => h.k !== 'guitar'); for (const q of this.v) if (q.group === GUITAR && !q.v.hand) q.v.len = Math.min(q.v.len, q.v.t); } });
    if ('hand' in m) {
      const h = m.hand, on = this.hand && this.v.some(q => q.v === this.hand); if (!h) { if (on) this.hand.len = this.hand.t; this.hand = null; }
      else if (h.hz > 30 && h.hz < 4000) { if (on) { if (Math.abs(this.hand.hz / h.hz - 1) > 0.045 && this.hand.t > 0.05) { this.hand.pluck(0.3); this.pedals.since = 0; } this.hand.hz = h.hz; } else { this.hand = new Wire(h.hz, { g: unit(ok(h.g, 0.9)), len: 60 }, { hand: true }); this.v.push({ v: this.hand, group: GUITAR, pos: 0, pan: 0 }); this.pedals.since = 0; } }
    }
  }
  start(h, pos) {
    const q = { g: Math.max(0, Math.min(1.3, ok(h.g, 1))), len: Math.max(0.03, Math.min(6, ok(h.len, 0.2))) }, notes = (h.notes ?? [h.hz]).filter(x => x > 20 && x < 4000).slice(0, 4), add = (group, v, pan = 0) => { this.v.push({ v, group, pos, pan }); if (this.v.length > 40) { const n = this.v.findIndex(o => o.v !== this.hand); this.v.splice(n, 1); } }, end = (group, fast) => { for (const o of this.v) if (o.group === group && o.v !== this.hand && o.v.len > o.v.t && o.v.t > 0.012) { o.v.len = o.v.t + pos / sampleRate; if (fast) o.v.off = fast; } };
    if (Object.hasOwn(HITS, h.k)) return add(0, new Hit(q, HITS[h.k]), HITS[h.k].pan); if (h.k === 'guiro') return add(1, new Scrape(q), -0.12); if (!notes.length) return;
    if (h.k === 'bass') { end(2, 70); add(2, new Low(notes[0], { g: q.g * 0.42, len: q.len })); }
    else if (h.k === 'organ') add(3, new Organ(notes, { g: q.g * 0.36, len: q.len }, h.trill), 0.22);
    else if (h.k === 'guitar') { end(4); add(4, new Wire(notes[0], q, { from: h.from > 30 && h.from < 4000 ? h.from : 0, mute: h.mute })); this.pedals.since = -pos / sampleRate; }
  }
  process(_, outs) {
    if (!this.alive) return false;
    this.at = Math.max(this.at, currentFrame); const t0 = this.at / sampleRate, dt = 1 / sampleRate; this.at += N;      // Chrome sometimes repeats currentFrame
    const { s, L, R, one } = this; for (let g = 0; g < P; g++) { L[g].fill(0); R[g].fill(0); }
    while (this.due.length && this.due[0].at < t0 + N * dt) { const h = this.due.shift(); if (t0 - h.at < 0.15) this.start(h, Math.max(0, Math.min(N - 1, Math.round((h.at - t0) * sampleRate)))); }
    this.v = this.v.filter(q => { const from = q.pos; q.pos = 0; const on = q.v.run(one, from), l = L[q.group], r = R[q.group], a = 1 - (q.pan ?? 0), b = 1 + (q.pan ?? 0); for (let i = from; i < N; i++) { l[i] += one[i] * a; r[i] += one[i] * b; } return on; });
    const wear = unit(s.wear), dull = lp(15000 * 0.2 ** wear), thin = lp(20 + 210 * wear * wear), drive = 1 + wear * 1.8, quick = lp(60), out = outs.map(o => [o[0], o[1] ?? o[0]]), wet = out[P], send = unit(s.spring) ** 1.3, TO = [0.12, 0.05, 0, 0.5, 1], G = GUITAR;
    for (let i = 0; i < N; i++) {
      this.pedals.run(L[G][i], s, quick); L[G][i] = this.pedals.l; R[G][i] = this.pedals.r;
      this.wow += 0.7 * dt; if (this.wow > 1) this.wow -= 1; const back = 130 + wear * wear * 90 * Math.sin(TAU * this.wow) + wear * 5 * Math.sin(TAU * this.wow * 9), j = Math.floor(back), f = back - j; let into = 0;
      for (let g = 0; g < P; g++) {
        this.gate[g] += quick * (this.open[g] - this.gate[g]); this.vol[g] += quick * (s['vol' + g] ** 2 - this.vol[g]); const k = this.gate[g] * this.vol[g] * MIX[g], T = this.disc[g], lo = this.lo[g], hi = this.hi[g];
        for (let c = 0; c < 2; c++) { const x = (c ? R : L)[g][i], y = Math.tanh(x * drive) / drive; T[c][this.w] = y; const p = this.w - j + 1024, v = T[c][p & 1023] * (1 - f) + T[c][(p - 1) & 1023] * f; lo[c] += dull * (v - lo[c]); hi[c] += thin * (lo[c] - hi[c]); const z = (g === 2 ? lo[c] : lo[c] - hi[c]) * k; if (out[g]) out[g][c][i] = z; into += z * TO[g]; if (!c) { const q = Math.abs(z); if (q > this.lv[g]) this.lv[g] = q; } }
      }
      this.w = (this.w + 1) & 1023; into *= send * 1.2; const a = this.springs[0].run(into, 0.62), b = this.springs[1].run(into, 0.61); if (wet) { wet[0][i] = Math.tanh(a * 0.8 + b * 0.3) * 0.8; wet[1][i] = Math.tanh(b * 0.8 + a * 0.3) * 0.8; }
    }
    if (!Number.isFinite(this.springs[0].out + this.springs[1].out + this.lo.flat().reduce((a, b) => a + b))) { this.springs.forEach(q => q.clear()); this.pedals = new Pedals(); this.tune(); this.v = []; this.hand = null; for (const q of [...this.lo, ...this.hi]) q.fill(0); this.disc.flat().forEach(d => d.fill(0)); this.gate = Array(P).fill(1); this.vol = Array(P).fill(0.5); for (const o of outs) for (const c of o) c.fill(0); }
    if (t0 >= this.next) { this.next = t0 + 1 / 30; this.port.postMessage({ t: t0, lv: this.lv }); this.lv = Array(P).fill(0); }
    return true;
  }
});
