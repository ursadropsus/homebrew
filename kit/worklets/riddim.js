// RIDDIM SECTION's four players and the desk behind them (devices/riddim.js decides what they play). Everything is made live, nothing is a recording:
//   drums   every drum is a few fading tones and a breath of noise (HITS)
//   bass    one voice: a sine with a little warmth on top, brighter while the string is fresh
//   skank   the chop on the off-beat: three muted guitar strings (delay lines), a piano, or both
//   bubble  an organ with drawbars, in short puffs
// Each has a gate (its mute). Shutting it throws what is just sounding into the echo. All four share one tape echo and two springs.
//
// In: { set: { ... } } see S · { hits: [{ at, k, g, len, hz | notes, send, spring }] } · { gate: [drums, bass, skank, bubble] } · { pull: { at, end } } wind the record back · 'hush' · 'stop'
// Out 0..3: the players, 4: echo, springs and the record being pulled. 30 times a second { t, lv: [4], echo, spring, pull }
import { Spring, Tape } from './springs.js';
const TAU = Math.PI * 2, N = 128;
const S = { vol0: 0.7, vol1: 0.7, vol2: 0.7, vol3: 0.7, echo: 0.5, time: 0.4, again: 0.5, spring: 0.4, weight: 0.5, chop: 0 };
const lp = hz => 1 - Math.exp(-TAU * hz / sampleRate), ok = (v, d) => (Number.isFinite(v) ? v : d);
// tones: [hz, loud, how fast it fades (per s)]; drop: [hz added at first, how fast that goes]; noise: [loud, fade, from hz, to hz]; drive; pan
const HITS = {
  kick: { tones: [[49, 1, 9.5], [98, 0.12, 22]], drop: [120, 42], noise: [0.22, 260, 60, 2600], drive: 1.7, gain: 0.78 },
  stick: { tones: [[438, 0.3, 75], [812, 0.55, 62], [1735, 0.6, 85], [2610, 0.25, 130]], noise: [0.55, 210, 900, 6500], drive: 1.2, gain: 0.52 },
  snare: { tones: [[186, 0.7, 19], [287, 0.42, 26], [431, 0.2, 40]], drop: [30, 60], noise: [0.75, 21, 700, 7200], drive: 1.3, gain: 0.5 },
  high: { tones: [[412, 0.8, 8], [655, 0.45, 11], [884, 0.32, 15], [1093, 0.2, 19], [1490, 0.12, 26]], drop: [26, 50], noise: [0.4, 120, 800, 7000], drive: 1.2, gain: 0.42, pan: -0.45 },
  low: { tones: [[291, 0.85, 7], [463, 0.45, 10], [622, 0.32, 13], [781, 0.2, 17], [1060, 0.1, 24]], drop: [22, 45], noise: [0.35, 110, 600, 6000], drive: 1.2, gain: 0.46, pan: 0.45 },
  hat: { tones: [[5230, 0.12, 70], [7410, 0.1, 80], [8650, 0.08, 90]], noise: [0.8, 62, 6200, 15000], gain: 0.4, pan: 0.18 },
  open: { tones: [[5230, 0.12, 12], [7410, 0.1, 14], [8650, 0.08, 16]], noise: [0.75, 11, 5600, 15000], gain: 0.32, pan: 0.18 },
  shaker: { noise: [0.8, 34, 4200, 11000], rise: 0.014, gain: 0.36, pan: -0.3 },
  crash: { tones: [[3170, 0.12, 2.2], [4470, 0.12, 2.6], [5930, 0.1, 3]], noise: [0.8, 2.4, 3000, 14000], gain: 0.26, pan: 0.1 },
};
class Hit {
  constructor(h, d) { this.d = d; this.g = h.g * d.gain; this.ph = new Float64Array(d.tones?.length ?? 0); this.t = 0; this.a = this.b = 0; this.n = d.noise; if (this.n) { this.up = lp(this.n[3]); this.dn = lp(this.n[2]); } }
  run(out, from) {
    const { d, n, ph } = this, tones = d.tones ?? [], dt = 1 / sampleRate; let last = 0;
    for (let i = from; i < N; i++) {
      const t = this.t; let x = 0; const drop = d.drop ? d.drop[0] * Math.exp(-t * d.drop[1]) : 0;
      for (let k = 0; k < tones.length; k++) { ph[k] += (tones[k][0] + drop) * dt; x += Math.sin(TAU * ph[k]) * tones[k][1] * Math.exp(-t * tones[k][2]); }
      if (n) { const w = Math.random() * 2 - 1; this.a += this.up * (w - this.a); this.b += this.dn * (this.a - this.b); x += (this.a - this.b) * n[0] * Math.exp(-t * n[1]) * (d.rise ? Math.min(1, t / d.rise) : 1); }
      if (d.drive) x = Math.tanh(x * d.drive) / d.drive;
      out[i] = x * this.g * Math.min(1, t * 3000); this.t += dt; last = Math.abs(out[i]);
    }
    const slow = Math.min(...tones.map(q => q[2]), n ? n[1] : 99); return this.t * slow < 9;
  }
}
// one chord on three muted strings, struck a few ms apart
class Chop {
  constructor(h) { this.g = h.g; this.t = 0; this.len = h.len; this.s = h.notes.map((hz, k) => { const size = sampleRate / hz - 0.5, n = Math.ceil(size) + 2, d = new Float32Array(n); let a = 0; for (let i = 0; i < n; i++) { a += 0.55 * ((Math.random() * 2 - 1) - a); d[i] = a; } return { d, size, w: 0, y: 0, late: k * 0.0045, n }; }); this.hp = this.bp = this.hq = 0; this.up = lp(3400); this.dn = lp(330); }
  run(out, from) {
    const dt = 1 / sampleRate;
    for (let i = from; i < N; i++) {
      const t = this.t; let x = 0;
      for (const s of this.s) { if (t < s.late) continue; let p = s.w - s.size; while (p < 0) p += s.n; const j = Math.floor(p), f = p - j, v = s.d[j] * (1 - f) + s.d[(j + 1) % s.n] * f, y = 0.5 * (v + s.y); s.y = v; s.d[s.w] = y * 0.988; if (++s.w >= s.n) s.w = 0; x += v; }
      const shut = t > this.len ? Math.exp(-(t - this.len) * 70) : 1; x = Math.tanh(x * 1.5); this.bp += this.up * (x - this.bp); this.hp += this.dn * (this.bp - this.hp); let y = this.bp - this.hp; this.hq += this.dn * (y - this.hq); y -= this.hq;
      out[i] = y * shut * this.g * 1.15; this.t += dt;
    }
    return this.t < this.len + 0.12;
  }
}
// sums of sines: the piano's chop and the organ's puff. parts: [times the note's pitch, loud, fade]
const PIANO = [[1, 0.5, 5], [2.002, 0.34, 7], [3.006, 0.2, 10], [4.013, 0.13, 14], [5.03, 0.07, 19]], ORGAN = [[0.5, 0.42, 0], [1, 0.5, 0], [1.5, 0.22, 0], [2, 0.26, 0], [4, 0.07, 0]];
class Tones {
  constructor(h, parts, organ) { this.g = h.g * (organ ? 0.17 : 0.36); this.len = h.len; this.t = 0; this.organ = organ; this.p = h.notes.flatMap(hz => parts.map(([m, a, f]) => ({ hz: hz * m, a, f, ph: Math.random() }))); this.off = organ ? 90 : 60; }
  run(out, from) {
    const dt = 1 / sampleRate;
    for (let i = from; i < N; i++) {
      const t = this.t; let x = 0; for (const q of this.p) { q.ph += q.hz * dt; x += Math.sin(TAU * q.ph) * q.a * (q.f ? Math.exp(-t * q.f) : 1); }
      if (this.organ) x = Math.tanh(x * 0.8 * (1 + 0.16 * Math.sin(TAU * 6.3 * t + 1))) * 1.2 + (t < 0.006 ? (Math.random() - 0.5) * 0.9 : 0); else x = Math.tanh(x * 1.3 + (t < 0.004 ? (Math.random() - 0.5) * 0.7 : 0));
      out[i] = x * this.g * Math.min(1, t * (this.organ ? 260 : 700)) * (t > this.len ? Math.exp(-(t - this.len) * this.off) : 1); this.t += dt;
    }
    return this.t < this.len + 0.1;
  }
}

registerProcessor('hb-riddim', class extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} } = {}) {
    super();
    this.s = { ...S, ...o.set }; this.at = 0; this.alive = true; this.due = []; this.v = []; this.next = 0;
    this.gate = [1, 1, 1, 1]; this.open = [1, 1, 1, 1]; this.boost = [0, 0, 0, 0]; this.vol = [0, 1, 2, 3].map(g => this.s['vol' + g] ** 2);
    this.dry = [0, 1, 2, 3].map(() => new Float32Array(N)); this.pan = new Float32Array(N); this.es = new Float32Array(N); this.ss = new Float32Array(N); this.one = new Float32Array(N);
    this.b = { hz: 55, goal: 55, ph: 0, env: 0, g: 0, fresh: 0, end: 0, lo: 0, send: 0 };
    this.tape = new Tape(); this.tape.d = this.s.time * sampleRate; this.springs = [new Spring(0.0461, 0.61), new Spring(0.0573, 0.58)];
    this.disc = [0, 1].map(() => new Float32Array(sampleRate * 8)); this.w = 0; this.pulls = null; this.back = 0; this.lv = [0, 0, 0, 0]; this.le = this.ls = 0;
    for (const m of o.first ?? []) this.take(m);
    this.port.onmessage = ({ data }) => this.take(data);
  }
  take(m) {
    if (m === 'stop') { this.alive = false; return; }
    if (m === 'hush') { this.due = []; this.b.end = 0; this.pulls = null; for (const v of this.v) v.len = 0; return; }
    if (m.set) for (const k in m.set) if (Number.isFinite(m.set[k])) this.s[k] = m.set[k];
    if (m.hits) { for (const h of m.hits) if (Number.isFinite(h.at)) this.due.push(h); this.due.sort((a, b) => a.at - b.at); if (this.due.length > 300) this.due.length = 300; }
    if (m.gate) m.gate.forEach((v, g) => { v = v ? 1 : 0; if (!v && this.open[g]) this.boost[g] = 1; this.open[g] = v; });
    if (m.pull && m.pull.end > m.pull.at) { this.pulls = m.pull; this.back = 0; this.from = null; this.due = this.due.filter(h => h.at < m.pull.at || h.at >= m.pull.end - 0.05); }
  }
  // a player starts something. pos: where in this block
  start(h, pos) {
    const g = Math.max(0, Math.min(1.5, ok(h.g, 1))), send = ok(h.send, 0), spring = ok(h.spring, 0), len = Math.max(0.02, Math.min(4, ok(h.len, 0.1)));
    if (h.k === 'bass') { const b = this.b; b.goal = Math.max(25, Math.min(400, ok(h.hz, 55))); if (b.env < 0.02 || !h.slide) b.hz = b.goal; b.g = g; b.fresh = 1; b.end = h.at + len; b.send = send; return; }
    const notes = h.notes?.filter(x => x > 20 && x < 3000), add = (v, group) => { this.v.push({ v, group, send, spring, pos, pan: v.d?.pan ?? 0 }); if (this.v.length > 28) this.v.shift(); }, q = { g, len, notes };
    if (h.k === 'skank' && notes?.length) { if (this.s.chop !== 1) add(new Chop(q), 2); if (this.s.chop !== 0) add(new Tones({ ...q, g: g * (this.s.chop === 2 ? 0.75 : 1) }, PIANO), 2); }
    else if (h.k === 'bubble' && notes?.length) add(new Tones(q, ORGAN, true), 3);
    else if (Object.hasOwn(HITS, h.k)) add(new Hit(q, HITS[h.k]), 0);
  }
  process(_, outs) {
    if (!this.alive) return false;
    this.at = Math.max(this.at, currentFrame); const t0 = this.at / sampleRate, dt = 1 / sampleRate; this.at += N;      // Chrome sometimes repeats currentFrame
    const { s, dry, es, ss, one, pan } = this; for (const d of dry) d.fill(0); es.fill(0); ss.fill(0); pan.fill(0);
    const block = N * dt, bass = [];
    while (this.due.length && this.due[0].at < t0 + block) { const h = this.due.shift(); if (t0 - h.at > 0.15) continue; const pos = Math.max(0, Math.min(N - 1, Math.round((h.at - t0) * sampleRate))); if (h.k === 'bass') bass.push([pos, h]); else this.start(h, pos); }
    this.v = this.v.filter(q => {
      const from = q.pos; q.pos = 0; for (let i = 0; i < from; i++) one[i] = 0; const on = q.v.run(one, from), d = dry[q.group], gate = this.gate[q.group], vol = this.vol[q.group];
      for (let i = from; i < N; i++) { d[i] += one[i]; es[i] += one[i] * q.send * gate * vol; ss[i] += one[i] * q.spring * gate * vol; if (q.pan) pan[i] += one[i] * q.pan; }
      return on;
    });
    // the bass: round and heavy, a touch of string at the front
    { const b = this.b, w = s.weight, glide = lp(28), up = lp(130), down = lp(9), d = dry[1]; let k = 0;
      for (let i = 0; i < N; i++) {
        while (k < bass.length && bass[k][0] <= i) this.start(bass[k++][1], 0);
        const on = t0 + i * dt < b.end; b.env += (on ? up : down) * ((on ? 1 : 0) - b.env); b.fresh *= 1 - 7 * dt; b.hz += glide * (b.goal - b.hz); b.ph += b.hz * dt; if (b.ph > 1) b.ph -= 1;
        const a = TAU * b.ph, mid = 0.34 * Math.sin(2 * a) + 0.2 * Math.sin(3 * a) + 0.09 * Math.sin(5 * a); let x = Math.sin(a) * (0.75 + 0.5 * w) + mid * (1.25 - w) * (0.35 + 0.9 * b.fresh);
        x = Math.tanh(x * 1.25) * b.env * b.g * 0.37; b.lo += lp(1500) * (x - b.lo); d[i] = b.lo; es[i] += b.lo * b.send * this.gate[1] * this.vol[1];
      } }
    this.tape.set(s.time, Math.max(0, Math.min(1, s.again)), 0.45); const quick = lp(90), shut = lp(9), out = outs.map(o => [o[0], o[1] ?? o[0]]), [e4, f4] = out[4] ?? out[0], P = this.pulls, long = 0.86, size = this.disc[0].length;
    for (let i = 0; i < N; i++) {
      const t = t0 + i * dt, pulling = P && t >= P.at && t < P.end; let send = es[i], spr = ss[i], sl = 0, sr = 0;
      for (let g = 0; g < 4; g++) {
        const want = this.open[g] && !pulling ? 1 : 0; this.gate[g] += (want ? quick : pulling ? quick : shut) * (want - this.gate[g]); this.vol[g] += quick * (s['vol' + g] ** 2 - this.vol[g]); this.boost[g] *= 1 - 5 * dt;
        const raw = dry[g][i] * this.vol[g] * 2, x = raw * this.gate[g]; if (!pulling && this.boost[g] > 0.01) { send += raw * this.boost[g] * (g === 1 ? 0.3 : 0.9); spr += raw * this.boost[g] * (g === 1 ? 0 : 0.5); }
        const p = g === 0 ? pan[i] * this.vol[0] * 2 * this.gate[0] * 0.5 : g === 2 ? x * 0.16 : g === 3 ? -x * 0.18 : 0, l = x - p, r = x + p; if (out[g]) { out[g][0][i] = l; out[g][1][i] = r; } sl += l; sr += r; const m = Math.abs(x); if (m > this.lv[g]) this.lv[g] = m;
      }
      if (pulling) send = spr = 0;
      this.tape.run(send * s.echo * 5, send * s.echo * 3.9); const { l, r } = this.tape, into = (spr * 4.2 + (l + r) * 0.2) * s.spring, a = this.springs[0].run(into, long), b = this.springs[1].run(into, long * 0.985), hush = pulling ? 0.25 : 1;
      let L = (l * 0.9 + a * 0.6) * hush, R = (r * 0.9 + b * 0.6) * hush;
      if (pulling) {                                                                              // a hand winds the record back: faster, slower, still
        this.from ??= this.w; const spin = Math.min(1.3, (P.end - P.at) * 0.9), k = (t - P.at) / spin;
        if (k < 1) { const v = 4.2 * Math.sin(Math.PI * Math.min(1, k * 0.92 + 0.08)) ** 0.8; this.back += v; let p = this.from - this.back; while (p < 0) p += size; const j = Math.floor(p), f = p - j, g = 0.8 * Math.min(1, k * 30, (1 - k) * 8); L += (this.disc[0][j] * (1 - f) + this.disc[0][(j + 1) % size] * f) * g; R += (this.disc[1][j] * (1 - f) + this.disc[1][(j + 1) % size] * f) * g; }
      } else { this.disc[0][this.w] = sl + L; this.disc[1][this.w] = sr + R; if (++this.w >= size) this.w = 0; }
      e4[i] = L; f4[i] = R; this.le = Math.max(this.le, Math.abs(l)); this.ls = Math.max(this.ls, Math.abs(a));
    }
    if (P && t0 > P.end) this.pulls = null;
    if (!Number.isFinite(e4[N - 1] + dry[1][N - 1] + dry[0][N - 1])) { this.tape.clear(); this.springs.forEach(q => q.clear()); for (const d of this.disc) d.fill(0); this.v = []; Object.assign(this.b, { hz: 55, goal: 55, ph: 0, env: 0, fresh: 0, lo: 0 }); this.gate = [1, 1, 1, 1]; this.boost = [0, 0, 0, 0]; this.vol = [0.5, 0.5, 0.5, 0.5]; for (const o of outs) for (const c of o) c.fill(0); }
    if (t0 >= this.next) { this.next = t0 + 1 / 30; this.port.postMessage({ t: t0, lv: this.lv, echo: this.le, spring: this.ls, pull: !!(P && t0 >= P.at) }); this.lv = [0, 0, 0, 0]; this.le = this.ls = 0; }
    return true;
  }
});
