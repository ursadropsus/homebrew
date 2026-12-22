// DELTA BLUES (devices/delta.js decides what is played): a slide guitar in an open tuning, made live. A string = two delay lines a hair apart (it swings in two directions, and one
// of them dies sooner), a glass on it that has no frets to stop at, and what it is fixed to: a steel guitar with a cone in it, or a wooden one. Six strings for the glass,
// two for the thumb, six more for the player's hand. A boot on the boards (struck.js) and a harmonica (two reeds and the hands around them).
//
// In: { set: { ... } } see S · { hits: [{ k, at, do, s, ... }] } · { gate: [slide, thumb, foot, harp] } · 'hush' · 'stop'. do =
//   'pluck' { hz, g, from, over, dull } · 'slide' { hz, over } · 'chase' { hz } (follows a hand) · 'shake' { deep, rate } · 'damp' { fast } · 'stomp' { g } · 'blow' { notes, len, g }
//   from / over: the glass comes from there, in this many seconds. dull: 0..1, the heel of the hand on the bridge
// Out 0..3: slide (with the hand's strings), thumb, foot, harmonica, 4: the porch around them and the dust. 30 times a second { t, lv: [4], strings: [[hz, loud] x 14] }
import { Hit } from './struck.js';
const TAU = Math.PI * 2, N = 128, SIZE = 4096, ok = (v, d) => (Number.isFinite(v) ? v : d), lp = hz => 1 - Math.exp(-TAU * hz / sampleRate), unit = v => Math.max(0, Math.min(1, v));
const STOMP = { tones: [[64, 1, 17], [109, 0.5, 26], [187, 0.16, 40]], drop: [22, 40], noise: [0.3, 60, 90, 900], gain: 0.5 };
class Wire {
  constructor() { this.d = [new Float32Array(SIZE), new Float32Array(SIZE)]; this.w = 0; this.y = [0, 0]; this.now = 110; this.a = this.b = 110; this.t = 1; this.over = 1; this.sec = 3; this.dull = 0; this.on = 0; this.deep = 0; this.goal = 0; this.rate = 5; this.ph = 0; this.fade = 1; this.cut = 0; this.rub = 0; this.fresh = 0; this.chase = 0; this.top = 0; }
  move(hz, over) { this.chase = 0; this.a = this.now; this.b = hz; this.t = 0; this.over = Math.max(0.004, over); }
  pluck({ hz, g = 0.8, from, over = 0.12, dull = 0 }) {
    this.goal = 0; this.deep *= 0.2; this.glass = !!from; if (from) { this.now = from; this.move(hz, over); } else { this.now = hz; this.move(hz, 0.004); }
    this.dull = dull; this.sec = dull ? 0.5 - 0.3 * dull : from ? 2.6 : 3.6; this.fade = 1; this.cut = 0; this.on = 1; this.fresh = 1;
    // a finger lifts the string into a corner and lets go: a step at the finger's place, rounder when it is soft
    const n = Math.round(sampleRate / this.now), spot = Math.max(2, Math.round(n * (dull ? 0.24 : 0.15))), k = 0.16 + 0.5 * g * (1 - dull * 0.8); let lo = 0, lo2 = 0; const raw = new Float32Array(n);
    for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const x = (i < spot ? 1 - spot / n : -spot / n) + (Math.random() - 0.5) * 0.22 * g; lo += k * (x - lo); lo2 += k * (lo - lo2); raw[i] = lo2; }
    for (let q = 0; q < 2; q++) for (let i = 0; i < n; i++) { const j = (this.w - n + i + SIZE) & (SIZE - 1); this.d[q][j] = this.d[q][j] * 0.25 + raw[i] * g * (q ? 0.4 : 0.6); }
  }
  run(out) {
    if (!this.on) { this.top = 0; return 0; } const dt = 1 / sampleRate; let top = 0, loss = 0, loss2 = 0;
    for (let i = 0; i < N; i++) {
      if (this.chase) { const was = this.now; this.now += (this.chase - this.now) * dt * 24; this.rub += 0.01 * (Math.min(1, Math.abs(this.now / was - 1) * sampleRate / 6) - this.rub); }
      else if (this.t < 1) { this.t = Math.min(1, this.t + dt / this.over); const z = this.t, e = z * z * z * (10 - 15 * z + 6 * z * z), was = this.now; this.now = this.a * (this.b / this.a) ** e; this.rub += 0.01 * (Math.min(1, Math.abs(this.now / was - 1) * sampleRate / 6) - this.rub); } else { this.now = this.b; this.rub *= 0.9992; }
      // the hand rocks around the note, a little more below it than above
      this.deep += (this.goal - this.deep) * dt * 3.2; this.ph += this.rate * (1 + 0.05 * Math.sin(this.ph * 0.7)) * dt; const hz = this.now * (1 + this.deep * (Math.sin(TAU * this.ph) - 0.25) * 0.0578);
      if (!(i & 31)) { const s = this.sec * Math.min(1.25, (240 / hz) ** 0.35); loss = Math.exp(-1 / (s * hz)); loss2 = Math.exp(-1 / (s * 0.42 * hz)); }
      if (this.cut) this.fade *= 1 - this.cut * dt; const b = 0.07 + 0.4 * this.dull, sum = [0, 0];
      for (let q = 0; q < 2; q++) {
        const d = this.d[q], len = sampleRate / (hz * (q ? 1.0009 : 1)) - b, p = this.w - len + SIZE, j = Math.floor(p), f = p - j, w = d[(j - 1) & 4095], x = d[j & 4095], y = d[(j + 1) & 4095], z = d[(j + 2) & 4095], v = x + 0.5 * f * (y - w + f * (2 * w - 5 * x + 4 * y - z + f * (3 * (x - y) + z - w)));
        d[this.w] = (v * (1 - b) + this.y[q] * b) * (q ? loss2 : loss); this.y[q] = v; sum[q] = v;
      }
      this.w = (this.w + 1) & 4095; const v = (sum[0] + sum[1]) * this.fade; out[i] += v; top = Math.max(top, Math.abs(v));
    }
    if (top < 1e-5 && !this.fresh) { this.on = 0; for (const d of this.d) d.fill(0); } this.fresh = 0; this.top = Math.max(this.top * 0.9, top); return this.rub * Math.min(1, top * 5);
  }
}
class Peak { constructor(hz, q, g) { const w = TAU * hz / sampleRate, a = Math.sin(w) / (2 * q), n = 1 + a; this.b = a / n * g; this.c = -2 * Math.cos(w) / n; this.e = (1 - a) / n; this.x1 = this.x2 = this.y1 = this.y2 = 0; } run(x) { const y = this.b * (x - this.x2) - this.c * this.y1 - this.e * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; } }
// [hz, how sharp, how loud], how much of the bare string is heard with them, and how hard its edge is
// [hz, how sharp, how loud], how much of the bare string is heard with them, and how hard its edge is
const BODIES = [
  { bare: 0.22, gain: 0.5, edge: 4.5, peaks: [[178, 5, 0.9], [305, 7, 1.1], [472, 8, 1.3], [735, 7, 1.5], [1130, 8, 1.35], [1690, 7, 1.2], [2480, 6, 1], [3650, 5, 0.75], [5400, 4, 0.45]] },
  { bare: 0.24, gain: 0.8, edge: 3.2, peaks: [[104, 7, 1.3], [201, 8, 1.6], [262, 7, 1], [405, 6, 0.9], [640, 5, 0.6], [1150, 3, 0.5], [2600, 2, 0.5]] },
];
class Body {
  constructor() { this.kinds = BODIES.map(b => ({ ...b, peaks: b.peaks.map(p => new Peak(...p)) })); this.soft = 0; this.k = lp(1100); }
  run(v, wood) { this.soft += this.k * (v - this.soft); let y = 0; for (let q = 0; q < 2; q++) { const much = q ? wood : 1 - wood; if (much < 0.001) continue; const B = this.kinds[q], x = v + (v - this.soft) * B.edge; let z = x * B.bare; for (const p of B.peaks) z += p.run(x); y += z * B.gain * much; } return y; }
}
// a harmonica: two reeds per note, bent up from below, and two hands that open and close around it
class Reeds {
  constructor({ notes, g = 0.7, len = 1 }) { this.g = g; this.len = len; this.t = 0; this.env = 0; this.a = this.b = this.c = 0; this.p = notes.flatMap(hz => [1, 1.0035].map(m => ({ w: hz * m / sampleRate, ph: Math.random() }))); this.pan = -0.25; }
  run(out) {
    const dt = 1 / sampleRate, up = lp(7), down = lp(5);
    for (let i = 0; i < N; i++) {
      const t = this.t, on = t < this.len; this.env += (on ? up : down) * ((on ? 1 : 0) - this.env); const bend = 1 - 0.035 * Math.exp(-t * 7), hand = 0.5 - 0.5 * Math.cos(TAU * (4.6 * Math.max(0, t - 0.5))) * Math.min(1, t); let x = 0;
      for (const q of this.p) { const w = q.w * bend; q.ph += w; if (q.ph > 1) q.ph -= 1; let y = 2 * q.ph - 1; if (q.ph < w) { const z = q.ph / w; y -= 2 * z - z * z - 1; } else if (q.ph > 1 - w) { const z = (q.ph - 1) / w; y -= z * z + 2 * z + 1; } x += y; }
      x = Math.tanh(x * 0.5) + (Math.random() - 0.5) * 0.05; const f = 2 * Math.sin(Math.PI * (650 + 1100 * hand * (0.4 + 0.6 * this.env)) / sampleRate); this.a += f * this.b; this.b += f * (x - this.a - 0.5 * this.b); this.c += 0.3 * (this.a * 0.6 + this.b * 0.7 - this.c); out[i] = this.c * this.env * this.g * (0.75 + 0.25 * hand) * 0.32; this.t += dt;
    }
    return this.t < this.len + 0.8;
  }
}
class Room {
  constructor() { this.d = [0.0231, 0.0297, 0.0389, 0.0473].map(s => new Float32Array(Math.round(s * sampleRate))); this.w = [0, 0, 0, 0]; this.lo = [0, 0, 0, 0]; this.k = lp(3000); }
  run(x) { let sum = 0; const o = this.d.map((d, k) => { this.lo[k] += this.k * (d[this.w[k]] - this.lo[k]); sum += this.lo[k]; return this.lo[k]; }); this.d.forEach((d, k) => { d[this.w[k]] = (o[k] - sum * 0.5) * 0.8 + x * (k % 2 ? -1 : 1); if (++this.w[k] >= d.length) this.w[k] = 0; }); this.l = o[0] + o[2]; this.r = o[1] + o[3]; }
}
// a pluck is far louder than the note that sings after it: `peak` follows the guitar and holds its attacks back
const S = { vol0: 0.7, vol1: 0.7, vol2: 0.7, vol3: 0.7, guitar: 0, glass: 0.4, room: 0.35, dust: 0.1 }, MIX = [3.2, 2.7, 2.5, 2.5], P = 4;
registerProcessor('hb-delta', class extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} } = {}) {
    super(); this.s = { ...S, ...o.set }; this.at = 0; this.alive = true; this.due = []; this.wires = Array.from({ length: 14 }, () => new Wire()); this.hits = []; this.reeds = []; this.in = Array.from({ length: P }, () => new Float32Array(N)); this.one = new Float32Array(N); this.room = new Room(); this.bodies = [new Body(), new Body()];
    this.scrape = [new Peak(1500, 1.6, 1), new Peak(3300, 1.3, 0.8)]; this.rub = 0; this.wood = this.s.guitar ? 1 : 0; this.gate = Array(P).fill(1); this.open = Array(P).fill(1); this.vol = this.gate.map((_, g) => this.s['vol' + g] ** 2); this.lo = [0, 0, 0, 0, 0]; this.hi = [0, 0, 0, 0, 0]; this.pop = this.hiss = 0; this.peak = [0, 0]; this.lv = Array(P).fill(0); this.next = 0;
    for (const m of o.first ?? []) this.take(m); this.port.onmessage = ({ data }) => this.take(data);
  }
  take(m) {
    if (m === 'stop') { this.alive = false; return; } if (m === 'hush') { this.due = []; for (const w of this.wires) w.cut = Math.max(w.cut, 14); for (const r of this.reeds) r.len = Math.min(r.len, r.t); return; }
    if (m.set) for (const k in m.set) if (Number.isFinite(m.set[k])) this.s[k] = m.set[k];
    if (m.hits) { this.due.push(...m.hits.filter(e => Number.isFinite(e.at))); this.due.sort((a, b) => a.at - b.at); if (this.due.length > 600) this.due.length = 600; }
    if (m.gate) m.gate.forEach((v, g) => { this.open[g] = v || !g ? 1 : 0; if (!v && !g) { this.due = this.due.filter(e => e.k !== 'slide'); for (let k = 0; k < 6; k++) this.wires[k].cut = Math.max(this.wires[k].cut, 14); } });      // the guitarist stops, the hand's strings don't
  }
  act(e) {
    const good = x => x > 30 && x < 2500; if (e.do === 'stomp') { this.hits.push(new Hit({ g: Math.min(1.3, ok(e.g, 1)) }, STOMP)); return; } if (e.do === 'blow') { const notes = (e.notes ?? []).filter(good).slice(0, 3); if (notes.length) { for (const r of this.reeds) r.len = Math.min(r.len, r.t); this.reeds.push(new Reeds({ notes, g: unit(ok(e.g, 0.7)), len: Math.min(8, ok(e.len, 1)) })); if (this.reeds.length > 4) this.reeds.shift(); } return; }
    const w = this.wires[e.s]; if (!w) return; if (e.do === 'pluck' && good(e.hz)) { w.chase = 0; w.pluck({ ...e, g: unit(ok(e.g, 0.8)), from: good(e.from) ? e.from : 0, dull: unit(ok(e.dull, 0)), over: ok(e.over, 0.12) }); }
    else if (e.do === 'slide' && good(e.hz)) { w.goal *= 0.3; w.move(e.hz, ok(e.over, 0.2)); } else if (e.do === 'chase' && good(e.hz)) { if (Math.abs(e.hz / w.now - 1) > 0.004) w.goal = 0; w.chase = e.hz; } else if (e.do === 'shake') { w.goal = unit(ok(e.deep, 0.5)); w.rate = ok(e.rate, 5); if (w.deep < 0.01) w.ph = 0; } else if (e.do === 'damp') w.cut = Math.max(0, ok(e.fast, 18));
  }
  process(_, outs) {
    if (!this.alive) return false; this.at = Math.max(this.at, currentFrame); const t0 = this.at / sampleRate; this.at += N;      // Chrome sometimes repeats currentFrame
    while (this.due.length && this.due[0].at < t0 + N / sampleRate) { const e = this.due.shift(); if (t0 - e.at < 0.3 || e.do === 'damp') this.act(e); }
    const { s, one } = this, I = this.in; for (const b of I) b.fill(0); let rub = 0; this.wires.forEach((w, k) => { const q = w.run(I[k === 6 || k === 7 ? 1 : 0]); if (k < 6 || k > 7) rub += q; });
    this.hits = this.hits.filter(h => { const on = h.run(one, 0); for (let i = 0; i < N; i++) I[2][i] += one[i]; return on; }); this.reeds = this.reeds.filter(r => { const on = r.run(one); for (let i = 0; i < N; i++) I[3][i] += one[i]; return on; });
    const quick = lp(50), fade = lp(12), dust = unit(s.dust), dull = lp(14000 * 0.2 ** dust), thin = lp(18 + 260 * dust * dust), grab = lp(500), loose = lp(4), scrape = unit(s.glass) ** 1.4 * 0.17, PAN = [0.08, -0.08, 0, -0.35], far = unit(s.room), wet = outs[P];
    for (let i = 0; i < N; i++) {
      this.rub += 0.002 * (rub - this.rub); this.wood += fade * ((s.guitar ? 1 : 0) - this.wood); const n = (Math.random() * 2 - 1) * this.rub * scrape; I[0][i] = this.bodies[0].run(I[0][i] + this.scrape[0].run(n) + this.scrape[1].run(n), this.wood) * (1 + 0.2 * this.wood); I[1][i] = this.bodies[1].run(I[1][i], this.wood) * (1 - 0.45 * this.wood); let all = 0;
      for (let g = 0; g < P; g++) { this.gate[g] += quick * (this.open[g] - this.gate[g]); this.vol[g] += quick * (s['vol' + g] ** 2 - this.vol[g]); const x = I[g][i]; this.lo[g] += dull * (x - this.lo[g]); this.hi[g] += thin * (this.lo[g] - this.hi[g]); let y = (this.lo[g] - this.hi[g]) * MIX[g]; if (g < 2) { const a = Math.abs(y); this.peak[g] += (a > this.peak[g] ? grab : loose) * (a - this.peak[g]); if (this.peak[g] > 0.3) y *= (0.3 / this.peak[g]) ** 0.7; y = Math.tanh(y * 0.8) / 0.8; } y *= this.gate[g] * this.vol[g] * (g ? 1.25 : 2); if (outs[g]) { outs[g][0][i] = y * (1 - PAN[g]); (outs[g][1] ?? outs[g][0])[i] = y * (1 + PAN[g]); } all += y * (g === 2 ? 0.6 : 1); const a = Math.abs(y); if (a > this.lv[g]) this.lv[g] = a; }
      this.room.run(all * 0.5); this.pop *= 0.93; if (Math.random() < dust * dust * 22 / sampleRate) this.pop = (Math.random() - 0.5) * 0.35 * dust; this.hiss += 0.25 * ((Math.random() - 0.5) * 0.02 * dust * dust - this.hiss); if (wet) { wet[0][i] = this.room.l * far * 0.42 + this.pop + this.hiss; wet[1][i] = this.room.r * far * 0.42 + this.pop + this.hiss; }
    }
    if (!Number.isFinite(this.lo[0] + this.lo[1] + this.lo[3] + this.room.l + this.room.r)) { this.wires = this.wires.map(() => new Wire()); this.bodies = [new Body(), new Body()]; this.scrape = [new Peak(1500, 1.6, 1), new Peak(3300, 1.3, 0.8)]; this.room = new Room(); this.reeds = []; this.hits = []; this.rub = 0; this.peak = [0, 0]; this.lo.fill(0); this.hi.fill(0); this.gate = Array(P).fill(1); for (const o of outs) for (const c of o) c.fill(0); }
    if (t0 >= this.next) { this.next = t0 + 1 / 30; this.port.postMessage({ t: t0, lv: this.lv, strings: this.wires.map(w => [w.now * (1 + w.deep * (Math.sin(TAU * w.ph) - 0.25) * 0.0578), w.top]) }); this.lv = Array(P).fill(0); }
    return true;
  }
});
