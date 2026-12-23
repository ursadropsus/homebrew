// RADIO CHATTER's whole inside (devices/chatter.js decides what comes when). Seven kinds of sound, all made live but for the real voices, which are a clip:
//   talk       a call: a beep, the click of the key, a voice through a narrow radio with static, a click, a beep. The two beeps are the ones the Apollo ground stations used (2525 and 2475 Hz)
//   beeps      a computer's pips and short bursts of data
//   sonar      one long note into a big empty hall
//   breath     in and out, inside a helmet
//   picture    a photograph sent as sound, line by line, between two pips
//   whistlers  what lightning sounds like after it has travelled along the Earth's magnetic field: a long fall
//   dial       somebody turning through the stations
// Then a tape echo and a hall. FAR makes the radio narrower, noisier and full of holes.
//
// In: { clip, rate } · { set: { ... } } see S · { hits: [{ at, k, ... }] } · 'hush' · 'stop'
//     call: who (0 ground, 1 ship), a, b (s of the clip), back | seed, pace · pip, ping: hz · data: list of hz · breath: in, len · whistle: len, from · picture: lines · dial: len
// Out: the sound. 30 times a second { t, lv: [7], who }
import { Tape } from './springs.js';
import { Hall, Hiss, Two, lp } from './space.js';
import { sentence } from './mumble.js';
const TAU = Math.PI * 2, N = 128, G = 7;
const S = { vol0: 0.7, vol1: 0.6, vol2: 0.6, vol3: 0.5, vol4: 0.5, vol5: 0.5, vol6: 0.4, far: 0.35, noise: 0.35, echo: 0.35, hall: 0.4, time: 0.54, made: 0 };
const KIND = { call: 0, pip: 1, data: 1, ping: 2, breath: 3, picture: 4, whistle: 5, dial: 6 }, WET = [0.14, 0.35, 1.1, 0.06, 0.15, 0.9, 0.7], BACK = [0.12, 0.45, 0.6, 0, 0.15, 0.45, 0.35], LOUD = [1, 1, 1, 1, 1, 1, 1];
const ok = (v, d) => (Number.isFinite(v) ? v : d), clamp = (v, a, b) => (v > a ? (v < b ? v : b) : a), ends = (t, len, a, r) => clamp(Math.min(t / a, (len - t) / r), 0, 1);

// a voice made of 30 overtones, each as loud as the three resonances of the mouth let it be
class Mumble {
  constructor(seed, who, pace) { this.s = sentence(seed, pace); this.f0 = who ? 138 : 104; this.size = who ? 1.1 : 1; this.n = Math.floor(3600 / this.f0); this.g = new Float32Array(this.n + 1); this.to = new Float32Array(this.n + 1); this.F = [...this.s.mouth[0][1]]; this.A = 0; this.ph = 0; this.k = 0; this.i = 0; this.h = 0; this.hiss = null; this.f = this.f0; this.shake = 0; }
  get len() { return this.s.len; }
  aim(t) {
    const { mouth, tune, len } = this.s; while (this.i < mouth.length - 2 && mouth[this.i + 1][0] <= t) this.i++;
    const a = mouth[this.i], b = mouth[this.i + 1], x = clamp((t - a[0]) / Math.max(1e-4, b[0] - a[0]), 0, 1), q = 1 - Math.exp(-32 / sampleRate / 0.011); for (let j = 0; j < 3; j++) this.F[j] += q * ((a[1][j] + (b[1][j] - a[1][j]) * x) * this.size - this.F[j]); this.A += (1 - Math.exp(-32 / sampleRate / 0.006)) * (a[2] + (b[2] - a[2]) * x - this.A);
    const p = clamp(t / len, 0, 0.999) * (tune.length - 1), j = Math.floor(p); this.shake += 0.05 * ((Math.random() - 0.5) * 0.12 - this.shake); this.f = this.f0 * 2 ** ((tune[j] + (tune[j + 1] - tune[j]) * (p - j)) / 12) * (1 + this.shake);
    for (let k = 1; k <= this.n; k++) { const f = k * this.f; let g = this.A / k; for (let m = 0; m < 3; m++) { const F2 = this.F[m] ** 2, d = F2 - f * f, w = f * [96, 132, 204][m]; g *= F2 / Math.sqrt(d * d + w * w); } this.to[k] = (g * 0.16 - this.g[k]) / 32; }
  }
  run(t) {
    if (this.k-- <= 0) { this.k = 31; this.aim(t); } this.ph += this.f / sampleRate; if (this.ph > 1) this.ph -= 1; let x = 0; for (let k = 1; k <= this.n; k++) { this.g[k] += this.to[k]; x += this.g[k] * Math.sin(TAU * this.ph * k); }
    const { hiss } = this.s; if (this.h < hiss.length && t >= hiss[this.h][0]) { const [at, hz, len, g] = hiss[this.h++]; this.hiss = { at, len, g, a: new Two('band', hz, 1.6) }; }
    if (this.hiss) { const q = this.hiss, u = t - q.at; if (u >= q.len + 0.01) this.hiss = null; else x += q.a.run(Math.random() * 2 - 1) * q.g * 0.6 * ends(u, q.len + 0.01, 0.003, 0.012); } return x;
  }
}
class Clip {
  constructor(x, rate, h) { this.x = x; this.a = h.a * rate; this.z = h.b * rate; this.back = h.back; this.step = rate / sampleRate * (h.who ? 1.1 : 1); this.len = (this.z - this.a) / rate / (h.who ? 1.1 : 1); this.p = 0; }
  run(t) { const p = this.back ? this.z - this.p - 1 : this.a + this.p, i = Math.floor(p), f = p - i; this.p += this.step; return ((this.x[i] || 0) * (1 - f) + (this.x[i + 1] || 0) * f) * ends(t, this.len, 0.02, 0.03); }
}
const LEAD = 0.36;                     // the beep and the click before anybody speaks
class Call {
  constructor(h, box) {
    const far = clamp(box.s.far, 0, 1); this.who = h.who ? 1 : 0; this.pan = h.who ? 0.35 : -0.3; this.v = h.seed !== undefined ? new Mumble(h.seed, h.who, ok(h.pace, 1)) : new Clip(box.clip, box.rate, h); this.len = LEAD + this.v.len + 0.4; this.t = 0;
    const lo = (h.who ? 470 : 350) + far * 160, hi = (h.who ? 2700 : 3150) - far * 1150; this.f = [new Two('high', lo, 0.8), new Two('high', lo, 0.8), new Two('low', hi, 0.9), new Two('low', hi, 0.9)]; this.up = lp(1300); this.u = 0; this.drive = h.who ? 5 : 3; this.e = 0; this.top = 0.02; this.q = lp(3); this.hole = 0; this.gate = 1; this.st = new Hiss(420, 3000); this.far = far; this.noise = box.s.noise; this.b = 0;
  }
  run(out, from) {
    const dt = 1 / sampleRate, end = LEAD + this.v.len;
    for (let i = from; i < N; i++) {
      const t = this.t, s = this.st.run(); let x = 0; this.b += TAU * (t < 1 ? 2525 : 2475) * dt;
      if (t < 0.25) x += Math.sin(this.b) * 0.11 * ends(t, 0.25, 0.004, 0.004); else if (t > end + 0.03 && t < end + 0.28) x += Math.sin(this.b) * 0.11 * ends(t - end - 0.03, 0.25, 0.004, 0.004);
      for (const at of [0.2, end]) if (t >= at && t < at + 0.3) x += s * 0.75 * Math.exp(-(t - at) * 20);
      if (t >= LEAD - 0.06 && t < end) {
        let y = t < LEAD ? 0 : this.v.run(t - LEAD); this.u += this.up * (y - this.u); y += (y - this.u) * 1.1; for (const f of this.f) y = f.run(y);
        this.e += this.q * 6 * (y * y - this.e); const lv = Math.sqrt(this.e); this.top = Math.max(lv, this.top * (1 - 0.35 * dt)); y = Math.tanh(y / (lv + 0.25 * this.top + 1e-4) * this.drive * 0.6) * 0.6;
        // holes: the ship turns its aerial away for a moment
        if (Math.random() < dt * (this.far ** 2) * (this.who ? 7 : 2.5)) this.hole = t + 0.03 + Math.random() * 0.12 * this.far; this.gate += lp(90) * ((t < this.hole ? 0.12 : 1) - this.gate);
        x += y * 0.62 * this.gate * (1 - 0.25 * this.far) + s * (0.05 + this.noise * 0.3) * (0.5 + this.far + (1 - this.gate)) * ends(t - LEAD + 0.06, end - LEAD + 0.06, 0.01, 0.02);
      }
      out[i] = x; this.t += dt;
    }
    return this.t < this.len;
  }
}
// everything that is one tone going somewhere: f(t) → hz, g(t) → loud
class Tone { constructor(len, f, g, pan = 0) { this.len = len; this.f = f; this.g = g; this.pan = pan; this.t = 0; this.ph = 0; } run(out, from) { const dt = 1 / sampleRate; for (let i = from; i < N; i++) { const t = this.t; this.ph += this.f(t) * dt; if (this.ph > 1) this.ph -= Math.floor(this.ph); out[i] = t < this.len ? Math.sin(TAU * this.ph) * this.g(t) : 0; this.t += dt; } return this.t < this.len; } }
class Breath { constructor(len, h) { this.len = len; this.t = 0; this.pan = 0; this.a = h.in ? new Hiss(700, 2600) : new Hiss(300, 1300); this.g = h.in ? 0.5 : 0.75; } run(out, from) { const dt = 1 / sampleRate; for (let i = from; i < N; i++) { const t = this.t; out[i] = t < this.len ? this.a.run() * this.g * Math.sin(Math.PI * t / this.len) ** 1.4 : 0; this.t += dt; } return this.t < this.len; } }

const make = {
  call: (h, box) => (h.seed === undefined && !(box.clip && h.b > h.a) ? null : new Call(h, box)),
  pip: h => new Tone(0.06, () => h.hz, t => 0.2 * ends(t, 0.06, 0.003, 0.02), ok(h.pan, 0.5)),
  data: h => { const list = h.list.slice(0, 16), len = list.length * 0.02; return new Tone(len, t => ok(list[Math.min(list.length - 1, Math.floor(t / 0.02))], 1500), t => 0.13 * ends(t % 0.02, 0.02, 0.002, 0.002), -0.6); },
  ping: h => new Tone(2.2, () => h.hz, t => 0.42 * Math.exp(-t * 3.2) * Math.min(1, t / 0.004), -0.2),
  breath: h => new Breath(clamp(ok(h.len, 1.3), 0.2, 4), h),
  picture: h => { const n = clamp(ok(h.lines, 18), 4, 80) | 0, a = ok(h.seed, 1), L = 0.135, len = n * L; return new Tone(len, t => { const k = Math.floor(t / L), u = t - k * L; return u < 0.01 ? 1200 : 1900 + 400 * Math.sin((u - 0.01) / 0.125 * (9 + k * 0.5)) * Math.sin(k * 0.4 + a); }, t => 0.2 * ends(t, len, 0.01, 0.05), 0.3); },
  whistle: h => { const len = clamp(ok(h.len, 2), 0.5, 5), top = clamp(ok(h.from, 4700), 1000, 8000); return new Tone(len, t => 500 + (top - 500) / (1 + t * 4) ** 1.5, t => 0.2 * Math.sin(Math.PI * Math.min(1, t / len)) ** 0.7, ok(h.pan, 0)); },
  dial: h => { const len = clamp(ok(h.len, 5), 1, 10), a = ok(h.seed, 1); return new Tone(len, t => 900 + 600 * Math.sin(t * 1.7 + a) * Math.sin(t * 0.6 + 1 + a * 2) + 30 * Math.sin(TAU * 5 * t), t => 0.17 * ends(t, len, 0.8, 1.2) * (0.75 + 0.25 * Math.sin(TAU * 2.3 * t)), 0.4); },
};

registerProcessor('hb-chatter', class extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} } = {}) {
    super(); this.s = { ...S, ...o.set }; this.clip = o.clip ?? null; this.rate = o.rate ?? sampleRate; this.at = 0; this.alive = true; this.due = []; this.v = []; this.next = 0; this.one = new Float32Array(N); this.lv = Array(G).fill(0); this.vol = Array.from({ length: G }, (_, g) => this.s['vol' + g] ** 2);
    this.L = Array.from({ length: G }, () => new Float32Array(N)); this.R = Array.from({ length: G }, () => new Float32Array(N)); this.hall = new Hall(3.5); this.tape = new Tape(2); this.bed = new Hiss(220, 2600); this.sway = 1; this.goal = 1; this.hum = 0; this.nz = 0; this.wet = 0; this.back = 0;
    for (const m of o.first ?? []) this.take(m); this.port.onmessage = ({ data }) => this.take(data);
  }
  take(m) {
    if (m === 'stop') { this.alive = false; return; }
    if (m === 'hush') { this.due = []; this.fade = 1; return; }
    if (m.clip) { this.clip = m.clip; this.rate = m.rate; }
    if (m.set) for (const k in m.set) if (Number.isFinite(m.set[k])) this.s[k] = m.set[k];
    if (m.hits) { for (const h of m.hits) if (Number.isFinite(h.at) && Object.hasOwn(make, h.k)) this.due.push(h); this.due.sort((a, b) => a.at - b.at); if (this.due.length > 200) this.due.length = 200; }
    if (m.quiet) for (const q of this.v) if (q.group === 0) q.dying = q.dying ?? 1;      // a call started by hand cuts off the one on the air
  }
  process(_, [out]) {
    if (!this.alive) return false;
    this.at = Math.max(this.at, currentFrame); const t0 = this.at / sampleRate, dt = 1 / sampleRate; this.at += N;      // Chrome sometimes repeats currentFrame
    const { s, L, R, one } = this, l = out[0], r = out[1] ?? out[0]; for (let g = 0; g < G; g++) { L[g].fill(0); R[g].fill(0); }
    if (this.fade) { this.fade = 0; for (const q of this.v) q.dying = q.dying ?? 1; }
    while (this.due.length && this.due[0].at < t0 + N * dt) { const h = this.due.shift(); if (t0 - h.at > 0.2) continue; const v = make[h.k](h, this); if (v) { this.v.push({ v, group: KIND[h.k], pos: clamp(Math.round((h.at - t0) * sampleRate), 0, N - 1) }); if (this.v.length > 24) this.v.shift(); } }
    this.v = this.v.filter(q => { const from = q.pos; q.pos = 0; const on = q.v.run(one, from), a = L[q.group], b = R[q.group], pl = 1 - (q.v.pan ?? 0), pr = 1 + (q.v.pan ?? 0); for (let i = from; i < N; i++) { let g = 1; if (q.dying !== undefined) g = q.dying = Math.max(0, q.dying - 1 / (0.012 * sampleRate)); a[i] += one[i] * pl * g; b[i] += one[i] * pr * g; } return on && q.dying !== 0; });
    const quick = lp(20), slow = lp(0.8), wet = clamp(s.hall, 0, 1) ** 1.3 * 0.9, back = clamp(s.echo, 0, 1); this.tape.set(clamp(s.time, 0.05, 1.8), 0.2 + 0.42 * back, 0.35); this.hall.set(1.2 + 6 * s.hall); if (Math.random() < 0.012) this.goal = 0.6 + 0.9 * Math.random(); let big = 0;
    for (let i = 0; i < N; i++) {
      let x = 0, y = 0, hl = 0, hr = 0, el = 0, er = 0; this.wet += quick * (wet - this.wet); this.back += quick * (back - this.back);
      for (let g = 0; g < G; g++) { this.vol[g] += quick * (s['vol' + g] ** 2 - this.vol[g]); const k = this.vol[g] * 2 * LOUD[g], a = L[g][i] * k, b = R[g][i] * k; x += a; y += b; hl += a * WET[g]; hr += b * WET[g]; el += a * BACK[g]; er += b * BACK[g]; const m = Math.abs(a) + Math.abs(b); if (m > this.lv[g]) this.lv[g] = m; }
      this.tape.run(el * this.back, er * this.back); this.hall.run((hl + this.tape.l * 0.3) * this.wet, (hr + this.tape.r * 0.3) * this.wet);
      this.nz += quick * (clamp(s.noise, 0, 1) - this.nz); this.sway += slow * (this.goal - this.sway); this.hum += 60 * dt; if (this.hum > 1) this.hum -= 1; const bed = this.nz ** 2 * (this.bed.run() * this.sway * (0.16 + 0.2 * s.far) + 0.05 * Math.sin(TAU * this.hum) + 0.02 * Math.sin(TAU * 2 * this.hum));
      x += this.tape.l + this.hall.l + bed; y += this.tape.r + this.hall.r + bed; l[i] = Math.tanh(x * 0.9) / 0.9; r[i] = Math.tanh(y * 0.9) / 0.9;
    }
    if (!Number.isFinite(l[N - 1] + r[N - 1] + this.hall.l + this.tape.l)) { this.hall.clear(); this.tape.clear(); this.v = []; this.bed = new Hiss(220, 2600); this.vol.fill(0); l.fill(0); r.fill(0); this.wet = this.back = this.nz = 0; this.sway = 1; }
    if (t0 >= this.next) { this.next = t0 + 1 / 30; const c = this.v.find(q => q.group === 0 && q.v.t > 0.2); this.port.postMessage({ t: t0, lv: this.lv, who: c ? c.v.who : -1 }); this.lv = Array(G).fill(0); }
    return true;
  }
});
