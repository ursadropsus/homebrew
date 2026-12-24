// The steel comb of a music box: twenty teeth, each one bar clamped at one end, on a board of wood. A tooth has one tone; plucked again, a felt damper stops it first (the small tick before the note).
// Messages: { set: { ring, bright, wood, wear, room } } · { notes: [{ r: tooth, hz, g, at }] } · { ticks: [[at, g]] } (the wheel that moves the paper) · 'hush' · 'stop'
import { Hall, Two, lp } from './space.js';
const TAU = Math.PI * 2, TEETH = 20;
// what a clamped bar rings with: times the lowest, loud, how much faster it dies
const MODES = [[1, 1, 1], [1.0016, .32, .62], [6.267, .2, 5.5], [17.55, .07, 16]], CASE = [[196, 4, .5], [410, 6, .34], [735, 7, .3], [1330, 6, .16]];
const hash = n => { let h = Math.imul(n + 77, 2654435761); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
class Tooth {
  constructor(r) { this.r = r; this.m = MODES.map(() => ({ c: 0, z: 0, a: 0, b: 0 })); this.t = 9; this.on = false; this.buzz = 0; this.pan = .5 - .3 * (r / (TEETH - 1) - .5) * 2 * -1; this.l = Math.cos(this.pan * TAU / 4) * 1.41; this.rr = Math.sin(this.pan * TAU / 4) * 1.41; this.rest = 0; this.n1 = this.n2 = 0; }
  pluck(hz, g, k) {
    hz *= 2 ** ((hash(this.r) - .5) * 70 * k.wear ** 1.5 / 1200); const old = this.now ?? 0, long = 1.5 * (hz / 440) ** .62 * 2 ** (2.2 - 4 * k.ring);
    MODES.forEach(([x, a, f], i) => {
      const w = TAU * hz * x / sampleRate, m = this.m[i]; if (w > 2.9) { m.c = m.z = m.a = m.b = 0; return; }
      const z = Math.exp(-long * f / sampleRate), loud = a * (i < 2 ? 1 : (.25 + 2.1 * k.bright) * (.4 + .8 * g)); m.c = 2 * z * Math.cos(w); m.z = z * z; m.a = 0; m.b = -Math.sin(w) / z * loud;
    });
    this.rest = old; this.fall = Math.exp(-1 / (.0016 * sampleRate)); this.g = .34 * g * (440 / Math.max(160, hz)) ** .22; this.t = 0; this.end = Math.min(9, 7 / (long * .62)); this.on = true; this.nz = (.1 + .5 * k.bright) * g; this.buzz = hash(this.r + 40) < k.wear * .45 ? k.wear : 0; this.hz = hz; this.ph = 0;
  }
  run() {
    const t = this.t += 1 / sampleRate; let x = 0; for (const m of this.m) { const y = m.c * m.a - m.z * m.b; m.b = m.a; m.a = y; x += y; }
    // a worn tooth touches its damper while it still swings wide
    if (this.buzz) { this.ph += this.hz / sampleRate; const e = this.buzz * Math.exp(-t * 9); x += Math.max(0, x - .45) * e * (hash((this.ph | 0) + 9) + .5) * 1.6; }
    if (this.nz > 1e-4) { const w = Math.random() * 2 - 1; this.n1 += .55 * (w - this.n1); this.n2 += .12 * (this.n1 - this.n2); x += (this.n1 - this.n2) * this.nz * Math.min(1, t * 4000); this.nz *= .9945; }
    x = x * this.g; this.rest *= this.fall; if (t > this.end) this.on = false; return this.now = x + this.rest;
  }
}
class Comb extends AudioWorkletProcessor {
  constructor({ processorOptions = {} } = {}) {
    super(); this.k = { ring: .6, bright: .5, wood: .5, wear: .1, room: .25, ...processorOptions.set }; this.v = Array.from({ length: TEETH }, (_, i) => new Tooth(i)); this.q = []; this.ticks = []; this.at = 0; this.box = CASE.map(([f, q, g]) => ({ f: new Two('band', f, q), g })); this.hall = new Hall(1.7); this.hall.set(1.7, 6500);
    this.wood = this.k.wood; this.roomNow = this.k.room; this.tk = 0; this.cut = 1; this.hp = [new Two('high', 90), new Two('high', 90)];
    this.port.onmessage = ({ data: m }) => {
      if (m === 'stop') this.dead = true; else if (m === 'hush') { this.q = []; this.ticks = []; this.cut = .9985; } else if (m.set) Object.assign(this.k, m.set);
      else if (m.notes) { this.q.push(...m.notes); this.q.sort((a, b) => a.at - b.at); } else if (m.ticks) { this.ticks.push(...m.ticks); this.ticks.sort((a, b) => a[0] - b[0]); }
    };
  }
  process(_, [out]) {
    if (this.dead) return false; const L = out[0], R = out[1] ?? out[0], n = L.length, { k } = this; this.at = Math.max(this.at, currentFrame);
    for (let i = 0; i < n; i++) {
      const now = (this.at + i) / sampleRate;
      while (this.q[0]?.at <= now) { const q = this.q.shift(); if (now - q.at > .25) continue; if (this.cut < 1) { this.cut = 1; for (const v of this.v) v.on = false; } this.v[q.r % TEETH].pluck(q.hz, q.g, k); }
      while (this.ticks[0]?.[0] <= now) this.tk = this.ticks.shift()[1];
      let l = 0, r = 0; for (const v of this.v) if (v.on) { const x = v.run(); l += x * v.l; r += x * v.rr; }
      if (this.tk > 1e-4) { const x = (Math.random() * 2 - 1) * this.tk; this.tk *= .985; l += x * .5; r += x; }
      this.wood += (k.wood - this.wood) * .0004; this.roomNow += (k.room - this.roomNow) * .0004;
      let c = 0; const dry = (l + r) * .5; for (const b of this.box) c += b.f.run(dry) * b.g; c *= this.wood * 2.4; const thin = 1 - .3 * this.wood; l = l * thin + c; r = r * thin + c;
      this.hall.run(l * this.roomNow * .7, r * this.roomNow * .7); l = this.hp[0].run(l + this.hall.l * this.roomNow); r = this.hp[1].run(r + this.hall.r * this.roomNow);
      if (this.cut < 1) { this.cut *= .9985; l *= this.cut; r *= this.cut; if (this.cut < .001) { for (const v of this.v) { v.on = false; v.now = v.rest = 0; } this.hall.clear(); this.cut = 1; } }
      L[i] = Math.tanh(l); R[i] = Math.tanh(r);
    }
    this.at += n; if (!Number.isFinite(L[n - 1])) { this.v = this.v.map((_, i) => new Tooth(i)); this.hall.clear(); this.box = CASE.map(([f, q, g]) => ({ f: new Two('band', f, q), g })); this.hp = [new Two('high', 90), new Two('high', 90)]; L.fill(0); R.fill(0); }
    return true;
  }
}
registerProcessor('hb-gifte', Comb);
