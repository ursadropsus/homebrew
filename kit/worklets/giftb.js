// The sounds of a writing machine: type, paper, ratchet, desk, tines and bell, all made live. Four machines: each has its own metal, its own case, its own desk.
// Messages: { set } · { hits: [{ k: which, g, hz (tine, low, bell), at (s), len }] } · 'hush' · 'stop'
import { Hall, Two, Hiss, lp } from './space.js';
const TAU = Math.PI * 2, N = 128;
// tones: [hz, loud, fade per s] · drop: [hz at first, how fast] · noise: [loud, fade, from, to] · rise (s)
const KEYS = {
  b: { tones: [[50, 1, 8.5], [101, .3, 17]], drop: [105, 36], noise: [.3, 160, 400, 5000], g: 1.15 }, p: { tones: [[71, 1, 15], [149, .3, 28]], drop: [120, 48], noise: [.3, 120, 800, 7000], g: .95 },
  d: { tones: [[112, 1, 17], [187, .45, 26], [331, .2, 40]], drop: [40, 40], noise: [.25, 90, 500, 5000], g: .75 }, g: { tones: [[86, 1, 13], [143, .5, 22]], drop: [30, 30], noise: [.35, 70, 200, 2500], g: .8 },
  t: { tones: [[196, .55, 32], [331, .4, 40], [1870, .24, 55], [3120, .15, 75]], noise: [.95, 30, 1100, 9500], g: .72 }, k: { tones: [[265, .4, 48], [2380, .34, 70], [4210, .2, 90]], noise: [.8, 55, 1900, 12000], g: .62 },
  c: { tones: [[1240, .42, 70], [3350, .3, 85]], noise: [.4, 90, 2500, 11000], g: .5 }, q: { tones: [[233, .5, 36], [1510, .4, 50]], noise: [.9, 24, 900, 7000], g: .66 }, j: { tones: [[612, .9, 44], [987, .55, 52], [1630, .2, 70]], noise: [.15, 120, 1000, 6000], g: .62 },
  s: { noise: [.62, 48, 6500, 15000], g: .5 }, z: { noise: [.55, 13, 5200, 14000], g: .44 }, f: { noise: [.7, 24, 1500, 7500], rise: .006, g: .38 }, x: { tones: [[5230, .16, 9], [6870, .14, 8], [8120, .12, 10], [9430, .09, 12]], noise: [.5, 9.5, 7000, 16000], g: .42 },
  h: { noise: [.8, 17, 600, 3600], rise: .012, g: .3 }, v: { noise: [.9, 9, 900, 5000], rise: .07, g: .34 }, w: { noise: [1, 7, 250, 1900], rise: .08, g: .42 }, l: { tones: [[2890, .55, 85], [4630, .4, 110]], noise: [.4, 200, 2500, 12000], g: .42 },
  ' ': { tones: [[128, .6, 44], [204, .3, 60]], noise: [.35, 70, 300, 2500], g: .13 }, '!': { tones: [[164, .8, 9], [227, .6, 11], [389, .3, 14]], noise: [1.1, 11, 500, 9000], g: .85 },
};
// p: pitch of its type, d: how long it rings, drive, soft (a ceiling, Hz), tine: [times the note, loud, fade], bar: how a tine starts, low: its bass, room: colour of its case [hz, q]
const MACHINES = [
  { p: 1, d: 1, drive: 1.3, soft: 14000, tine: [[1, 1, 3.2], [2.01, .22, 5], [5.42, .2, 11], [9.1, .08, 22]], tick: .25, low: [[1, 1, 3.4], [2, .5, 5.5], [3.01, .25, 9], [5.4, .08, 20]], box: [[410, 5, .2], [1150, 6, .12]], gain: 1 },
  { p: 1.65, d: .62, drive: 1, soft: 16000, tine: [[1, 1, 7], [3.93, .34, 14], [9.6, .14, 30]], tick: .5, low: [[1, 1, 5.5], [2, .7, 8], [4, .3, 16]], box: [[880, 7, .3], [2100, 7, .18]], gain: 1.12 },
  { p: .6, d: 1.75, drive: 2.6, soft: 7500, tine: [[1, 1, 2.1], [2.03, .5, 2.8], [3.08, .3, 4], [4.17, .24, 6], [6.9, .12, 9]], tick: .35, low: [[1, 1, 2.2], [2, .8, 3], [3, .5, 4], [4.02, .35, 6]], box: [[190, 6, .35], [520, 6, .2]], gain: .9 },
  { p: .82, d: .8, drive: 1, soft: 3800, tine: [[1, 1, 3], [2, .12, 6], [4.02, .05, 13]], tick: .12, low: [[1, 1, 3.2], [2, .22, 6]], box: [[300, 3, .25], [700, 4, .1]], gain: 1.3 },
];
class Voice {
  constructor(h, m, ribbon, ring) {
    this.h = h; this.t = 0; const tuned = h.k === 'tine' || h.k === 'low' || h.k === 'bell'; this.tuned = tuned; this.x = 0; const long = 1.9 - 1.5 * ring;
    if (h.k === 'tine') { this.tones = m.tine.map(([r, a, f], i) => [h.hz * r, a * (i ? .35 + 1.1 * ribbon : 1), f * long]); this.g = .3 * h.g * (440 / Math.max(220, h.hz)) ** .25; this.noise = [m.tick * (.4 + ribbon), 150, 900, 8000]; this.pan = .5 + .26 * Math.sin(Math.log2(h.hz) * 9); }
    else if (h.k === 'low') { this.tones = m.low.map(([r, a, f], i) => [h.hz * r, a * (i ? .4 + ribbon : 1), f * (1.5 - .8 * ring)]); this.g = .5 * h.g; this.noise = [.25, 130, 200, 2500]; this.pan = .5; }
    else if (h.k === 'bell') { this.tones = [[1, .8, 3.4], [2.32, .5, 4.4], [4.25, .4, 6.5], [6.63, .24, 9], [9.4, .12, 14]].map(([r, a, f]) => [h.hz / 2 * r, a, f * (1.5 - ring)]); this.g = .16 * h.g; this.noise = [.35, 200, 3000, 12000]; this.pan = .72; }
    else if (h.k === 'back') { this.g = .3 * h.g; this.pan = .75; this.zip = Math.max(.1, Math.min(.5, h.len ?? .2)); this.a = new Two('band', 900, 1.2); this.click = 0; }
    else { const d = KEYS[h.k] ?? KEYS.t, away = 'bpg !'.includes(h.k) ? 1 : 2; this.tones = (d.tones ?? []).map(([f, a, q]) => [f * (f > 160 ? m.p : 1 + (m.p - 1) * .35), a, q / m.d]); this.drop = d.drop; this.noise = d.noise && [d.noise[0] * (.55 + .9 * ribbon), d.noise[1] / m.d, d.noise[2] * m.p ** .6, d.noise[3] * m.p ** .4]; this.rise = d.rise; this.g = d.g * h.g ** 1.4 * .55; this.pan = .5 + (h.k.charCodeAt(0) % 7 - 3) * .055 * (away - 1) * 2; }
    this.ph = new Float64Array(this.tones?.length ?? 0); if (this.noise) { this.up = lp(this.noise[3]); this.dn = lp(this.noise[2]); this.n1 = this.n2 = 0; }
    // a tone that keeps its pitch is a ringing filter struck once: two multiplications a sample. One whose pitch falls (the thumps) is a sine
    if (this.tones && !this.drop) this.rung = this.tones.filter(q => q[0] < sampleRate * .45).map(([f, a, q]) => { const w = TAU * f / sampleRate, z = Math.exp(-q / sampleRate); return { c: 2 * z * Math.cos(w), z: z * z, a: 0, b: -Math.sin(w) / (z || 1) * a }; });
    if (this.drop) { this.amp = this.tones.map(q => q[1]); this.die = this.tones.map(q => Math.exp(-q[2] / sampleRate)); this.fall = this.drop[0]; this.slow = Math.exp(-this.drop[1] / sampleRate); }
    if (this.noise) { this.nz = this.noise[0]; this.nd = Math.exp(-this.noise[1] / sampleRate); }
    this.l = Math.cos(this.pan * Math.PI / 2) * 1.4; this.r = Math.sin(this.pan * Math.PI / 2) * 1.4; this.end = this.zip ?? Math.min(6, 7 / Math.min(...(this.tones ?? []).map(q => q[2]), this.noise?.[1] ?? 99));
  }
  // one sample
  run(drive) {
    const t = this.t; this.t += 1 / sampleRate; let x = 0;
    if (this.zip) { const u = t / this.zip; this.click -= 1 / sampleRate; if (this.click <= 0) { this.click = .012 + .012 * Math.abs(u - .5); this.x = 1; } this.x *= .985; if (!(this.k = (this.k ?? 0) + 1 & 63)) this.a.set(700 + 2600 * u, 1.6); return this.a.run((Math.random() * 2 - 1) * (.35 + this.x)) * Math.sin(Math.PI * Math.min(1, u)) * this.g; }
    if (this.rung) for (const m of this.rung) { const y = m.c * m.a - m.z * m.b; m.b = m.a; m.a = y; x += y; }
    else if (this.drop) { this.fall *= this.slow; for (let i = 0; i < this.ph.length; i++) { this.ph[i] += (this.tones[i][0] + this.fall) / sampleRate; x += Math.sin(TAU * this.ph[i]) * (this.amp[i] *= this.die[i]); } }
    if (this.noise && this.nz > 1e-5) { const w = Math.random() * 2 - 1; this.n1 += this.up * (w - this.n1); this.n2 += this.dn * (this.n1 - this.n2); x += (this.n1 - this.n2) * this.nz * (this.rise ? Math.min(1, t / this.rise) : 1); this.nz *= this.nd; }
    if (drive > 1 && !this.tuned) x = Math.tanh(x * drive) / drive ** .6;
    return x * this.g * Math.min(1, t * 2500);
  }
}
class Machine extends AudioWorkletProcessor {
  constructor({ processorOptions = {} } = {}) {
    super(); this.k = { machine: 0, type: .7, tines: .7, low: .7, bell: .55, ribbon: .5, ring: .4, room: .25, ...processorOptions.set }; this.v = []; this.q = [...processorOptions.hits ?? []]; this.at = 0; this.g = [0, 0, 0, 0]; this.hall = new Hall(1.3); this.hall.set(1.3, 5000); this.roomNow = this.k.room; this.box = null; this.lo = [0, 0];
    this.port.onmessage = ({ data: m }) => { if (m === 'stop') this.dead = true; else if (m === 'hush') { this.q = []; for (const v of this.v) v.cut = 1; } else if (m.set) Object.assign(this.k, m.set); else if (m.hits) { this.q.push(...m.hits); this.q.sort((a, b) => a.at - b.at); } };
  }
  process(_, [out]) {
    if (this.dead) return false; const L = out[0], R = out[1] ?? out[0], n = L.length; this.at = Math.max(this.at, currentFrame); const { k } = this, m = MACHINES[k.machine] ?? MACHINES[0];
    if (this.m !== m) { this.m = m; this.box = m.box.map(([f, q, g]) => ({ f: new Two('band', f, q), g })); }
    const end = (this.at + n) / sampleRate; while (this.q[0]?.at < end) { const h = this.q.shift(), v = new Voice(h, m, k.ribbon, k.ring); v.from = Math.max(0, Math.round(h.at * sampleRate - this.at)); v.d = m.drive; v.bus = h.k === 'tine' ? 1 : h.k === 'low' ? 2 : h.k === 'bell' ? 3 : 0; if (h.k === 'low') for (const o of this.v) if (o.h.k === 'low') o.cut ??= 1; this.v.push(v); }
    if (this.v.length > 40) this.v.splice(0, this.v.length - 40);
    const want = [k.type ** 2 * 2, k.tines ** 2 * 2, k.low ** 2 * 2, k.bell ** 2 * 2], soft = lp(m.soft * (.4 + 1.2 * k.ribbon));
    for (let i = 0; i < n; i++) {
      let l = 0, r = 0, dry = 0; for (let b = 0; b < 4; b++) this.g[b] += (want[b] - this.g[b]) * .002;
      for (const v of this.v) { if (i < v.from) continue; let x = v.run(v.d) * this.g[v.bus]; if (v.cut) { v.cut *= .9985; x *= v.cut; } l += x * v.l; r += x * v.r; if (!v.bus) dry += x; }
      let c = 0; for (const b of this.box) c += b.f.run(dry) * b.g * 2; l += c; r += c;
      this.lo[0] += soft * (l - this.lo[0]); this.lo[1] += soft * (r - this.lo[1]); l = this.lo[0]; r = this.lo[1];
      this.roomNow += (k.room - this.roomNow) * .0005; this.hall.run(l * this.roomNow * .5, r * this.roomNow * .5);
      L[i] = Math.tanh((l + this.hall.l * this.roomNow) * m.gain * .9); R[i] = Math.tanh((r + this.hall.r * this.roomNow) * m.gain * .9);
    }
    for (const v of this.v) v.from = 0; this.v = this.v.filter(v => v.t < v.end && !(v.cut < .002)); this.at += n;
    if (!Number.isFinite(L[n - 1])) { this.v = []; this.hall.clear(); this.lo = [0, 0]; this.m = null; L.fill(0); R.fill(0); }
    return true;
  }
}
registerProcessor('hb-giftb', Machine);
