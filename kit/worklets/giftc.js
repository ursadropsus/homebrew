// The sound of a bronze orchestra: every key and gong exists twice, one a hair lower than the other, so a struck pair beats: that is its shimmer.
// A struck piece of metal is a handful of ringing tones (a filter each, struck once: two multiplications a sample). A hand on it afterwards = `off`.
// Five groups, each with its own output (gongs, low keys, high keys, kettles, drums) and the courtyard around them in the sixth.
// Messages: { set } · { hits: [{ k, hz, g, at, side, off (s until the hand stops it) }] } · { gate } · 'hush' · 'stop'. Reports { lv } 30 times a second.
import { Hit } from './struck.js';
import { Hall, Two, lp } from './space.js';
const N = 128, P = 5, TAU = Math.PI * 2, ok = (v, d) => (Number.isFinite(v) ? v : d), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// tones: [times the note, loud, fade per s] · tap: the mallet [loud, fade, from, to] · beat: how much of the shimmer it gets · swell: tones that need a moment to come up (big gongs)
const METAL = {
  high: { group: 2, g: .33, beat: 1, tones: [[1, 1, 4.6], [2.74, .3, 10], [5.38, .24, 19], [8.7, .1, 34]], tap: [.5, 160, 1800, 11000] },
  mid: { group: 2, g: .29, beat: .8, tones: [[1, 1, 3.4], [2.7, .22, 8], [5.3, .12, 16]], tap: [.3, 150, 1200, 8000] },
  low: { group: 1, g: .3, beat: .55, tones: [[1, 1, 1.5], [2.68, .1, 6], [4.9, .04, 12]], tap: [.14, 90, 200, 1800] },
  deep: { group: 1, g: .32, beat: .35, tones: [[1, 1, 1.05], [2.02, .12, 3], [2.72, .05, 7]], tap: [.12, 70, 120, 1200] },
  kettle: { group: 3, g: .28, beat: .5, tones: [[1, 1, 5.2], [1.51, .2, 11], [2.02, .28, 9], [2.98, .24, 13], [4.1, .12, 20], [5.45, .08, 28]], tap: [.35, 170, 900, 7000] },
  gong: { group: 0, g: .54, beat: .3, tones: [[1, 1, .42], [1.007, .35, .5], [1.49, .2, 1.1], [2.01, .5, .75], [2.43, .13, 1.7], [2.99, .2, 1.5], [3.98, .12, 2.4], [5.1, .06, 3.6]], tap: [.3, 26, 60, 700], swell: 9 },
  pur: { group: 0, g: .4, beat: .4, tones: [[1, 1, 1.15], [1.5, .22, 2.4], [2.01, .42, 1.9], [2.7, .16, 3.4], [3.6, .1, 5]], tap: [.3, 40, 100, 1200], swell: 20 },
  mong: { group: 0, g: .2, beat: .6, tones: [[1, 1, 2.6], [2.02, .35, 4.5], [2.9, .2, 7], [4.3, .12, 11]], tap: [.25, 120, 500, 5000] },
  tick: { group: 0, g: .15, beat: 0, tones: [[1, 1, 26], [2.7, .5, 40], [4.4, .3, 60]], tap: [.5, 150, 900, 6000] },
};
const SKINS = {
  dag: { tones: [[84, 1, 9], [139, .4, 17], [203, .16, 26]], drop: [38, 26], noise: [.22, 90, 200, 2600], gain: .8 }, dug: { tones: [[112, 1, 12], [181, .4, 21]], drop: [44, 34], noise: [.2, 110, 300, 3000], gain: .64 },
  tut: { tones: [[262, 1, 20], [421, .5, 30], [610, .24, 42]], noise: [.18, 120, 600, 5000], gain: .5 }, pak: { tones: [[318, .3, 44], [905, .3, 55]], noise: [1.1, 62, 900, 8000], drive: 1.4, gain: .52 }, tek: { tones: [[540, .3, 70]], noise: [.7, 105, 1500, 9000], gain: .4 },
  ceng: { tones: [[3410, .16, 26], [4870, .15, 30], [6230, .13, 34], [7940, .1, 40]], noise: [.62, 40, 4200, 15000], gain: .36 }, cengo: { tones: [[2950, .16, 7], [4310, .15, 8], [5890, .13, 9], [7420, .1, 10]], noise: [.55, 8.5, 3600, 15000], gain: .4 },
};
class Metal {
  constructor(h, m, shimmer, hard) {
    const hz = clamp(h.hz, 25, 5000), b = shimmer * m.beat / 2, sr = sampleRate; this.group = m.group; this.t = 0; this.g = m.g * h.g ** 1.3; this.m = []; this.swell = m.swell ?? 0; this.off = h.off > 0 ? h.off * sr : Infinity; this.hold = 1; this.hz = hz; this.side = h.side ?? 0; this.k = h.k;
    for (const s of shimmer * m.beat > .05 ? [-1, 1] : [0]) for (const [i, [r, a, f]] of m.tones.entries()) {
      const w = TAU * (hz * r + s * b * (i ? 1.4 : 1)) / sr; if (w > 2.7) continue; const z = Math.exp(-f * (hz / 440) ** .22 / sr), bright = i ? (.5 + hard) * h.g ** .6 : 1;
      this.m.push({ c: 2 * z * Math.cos(w), z: z * z, a: 0, b: -Math.sin(w) / z * a * bright * (s ? .62 : 1), l: 1 - s * .55, r: 1 + s * .55, late: i > 2 && m.swell ? 1 : 0 });
    }
    const [q, f, lo, hi] = m.tap; this.n = q * (.35 + 1.1 * hard); this.nd = Math.exp(-f / sr); this.up = lp(hi); this.dn = lp(lo); this.n1 = this.n2 = 0; this.end = Math.min(14, 8 / m.tones[0][2] / (hz / 440) ** .22) * sr;
  }
  run(L, R, from) {
    const pl = (1 - this.side) * this.g, pr = (1 + this.side) * this.g;
    for (let i = from; i < N; i++) {
      let l = 0, r = 0; const come = this.swell ? 1 - Math.exp(-this.t / sampleRate * this.swell) : 1, soft = Math.min(1, this.t / 40);
      for (const q of this.m) { const y = q.c * q.a - q.z * q.b; q.b = q.a; q.a = y; const v = q.late ? y * come : y; l += v * q.l; r += v * q.r; }
      if (this.n > 1e-5) { const w = Math.random() * 2 - 1; this.n1 += this.up * (w - this.n1); this.n2 += this.dn * (this.n1 - this.n2); const x = (this.n1 - this.n2) * this.n; l += x; r += x; this.n *= this.nd; }
      if (--this.off < 0) this.hold *= .9988; const h = this.hold * soft; L[i] += l * pl * h; R[i] += r * pr * h; this.t++;
    }
    return this.t < this.end && this.hold > .001;
  }
}
const MIX = [1.05, .95, 1.05, .95, .95], TO = [.8, .7, .8, .9, .5];
registerProcessor('hb-giftc', class extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} } = {}) {
    super(); this.s = { shimmer: 6, hard: .5, yard: .35, vol0: .7, vol1: .7, vol2: .7, vol3: .7, vol4: .7, ...o.set }; this.at = 0; this.due = []; this.v = []; this.gate = Array(P).fill(1); this.open = Array(P).fill(1); this.vol = this.gate.map((_, g) => this.s['vol' + g] ** 2); this.L = this.gate.map(() => new Float32Array(N)); this.R = this.gate.map(() => new Float32Array(N)); this.one = new Float32Array(N); this.lv = Array(P).fill(0); this.next = 0;
    this.hall = new Hall(2.6); this.hall.set(2.6, 4600); this.cut = [new Two('high', 110), new Two('high', 110)]; for (const m of o.first ?? []) this.take(m); this.port.onmessage = ({ data }) => this.take(data);
  }
  take(m) {
    if (m === 'stop') { this.dead = true; return; } if (m === 'hush') { this.due = []; for (const v of this.v) if (v.m) v.off = Math.min(v.off, 0); return; }
    if (m.set) for (const k in m.set) if (Number.isFinite(m.set[k])) this.s[k] = m.set[k]; if (m.gate) m.gate.forEach((v, g) => { this.open[g] = v ? 1 : 0; });
    if (m.hits) { for (const h of m.hits) if (Number.isFinite(h.at)) this.due.push(h); this.due.sort((a, b) => a.at - b.at); if (this.due.length > 500) this.due.length = 500; }
  }
  process(_, outs) {
    if (this.dead) return false; this.at = Math.max(this.at, currentFrame); const t0 = this.at / sampleRate, { s, L, R } = this; this.at += N; for (let g = 0; g < P; g++) { L[g].fill(0); R[g].fill(0); }
    while (this.due.length && this.due[0].at < t0 + N / sampleRate) {
      const h = this.due.shift(); if (t0 - h.at > .15) continue; h.g = clamp(ok(h.g, .8), 0, 1.3); const pos = clamp(Math.round((h.at - t0) * sampleRate), 0, N - 1);
      if (Object.hasOwn(SKINS, h.k)) this.v.push({ hit: new Hit(h, SKINS[h.k]), pos, side: h.side ?? 0 });
      else if (Object.hasOwn(METAL, h.k) && h.hz > 20) { for (const o of this.v) if (o.m && o.hz === h.hz && o.k === h.k && o.side === (h.side ?? 0)) o.off = Math.min(o.off, pos); const v = new Metal(h, METAL[h.k], clamp(s.shimmer, 0, 16), clamp(s.hard, 0, 1)); v.pos = pos; this.v.push(v); }
    }
    if (this.v.length > 56) this.v.splice(0, this.v.length - 56);
    this.v = this.v.filter(v => { const from = v.pos; v.pos = 0; if (v.m) return v.run(L[v.group], R[v.group], from); const on = v.hit.run(this.one, from), a = 1 - v.side, b = 1 + v.side; for (let i = from; i < N; i++) { L[4][i] += this.one[i] * a; R[4][i] += this.one[i] * b; } return on; });
    const quick = lp(60), room = outs[P], send = Math.max(0, s.yard) ** 1.3 * .42;
    for (let i = 0; i < N; i++) {
      let rl = 0, rr = 0;
      for (let g = 0; g < P; g++) { this.gate[g] += quick * (this.open[g] - this.gate[g]); this.vol[g] += quick * (s['vol' + g] ** 2 - this.vol[g]); const k = this.gate[g] * this.vol[g] * MIX[g], l = L[g][i] * k, r = R[g][i] * k, o = outs[g]; if (o) { o[0][i] = l; (o[1] ?? o[0])[i] = r; } rl += l * TO[g]; rr += r * TO[g]; const m = Math.abs(l) + Math.abs(r); if (m > this.lv[g]) this.lv[g] = m; }
      this.hall.run(this.cut[0].run(rl) * send, this.cut[1].run(rr) * send); if (room) { room[0][i] = this.hall.l; (room[1] ?? room[0])[i] = this.hall.r; }
    }
    if (!this.hall.ok || !Number.isFinite(L[1][N - 1] + L[2][N - 1])) { this.hall.clear(); this.v = []; this.gate = Array(P).fill(1); this.vol = Array(P).fill(.5); this.cut = [new Two('high', 110), new Two('high', 110)]; for (const o of outs) for (const c of o) c.fill(0); }
    if (t0 >= this.next) { this.next = t0 + 1 / 30; this.port.postMessage({ lv: this.lv }); this.lv = Array(P).fill(0); }
    return true;
  }
});
