// What RADIO CHATTER and SPACE BAND share inside their worklets: a hall far too big for the box, and noise in a colour.
const TAU = Math.PI * 2;
export const lp = hz => 1 - Math.exp(-TAU * Math.min(hz, sampleRate * 0.45) / sampleRate);

// eight delays, everybody feeds everybody. Every round is a little quieter (gain under 1) and never brighter, so it always dies away
export class Hall {
  constructor(seconds = 4) {
    this.d = [0.0437, 0.0531, 0.0617, 0.0713, 0.0829, 0.0971, 0.1103, 0.1277].map(s => new Float32Array(Math.round(s * sampleRate))); this.w = new Int32Array(8); this.o = new Float64Array(8); this.lo = new Float64Array(8); this.hi = new Float64Array(8); this.g = new Float64Array(8);
    this.pre = [0.0051, 0.0077, 0.0123, 0.0059, 0.0083, 0.0131].map(s => new Float32Array(Math.round(s * sampleRate))); this.pw = new Int32Array(6); this.thin = lp(90); this.l = this.r = 0; this.set(seconds);
  }
  set(seconds, bright = 4200) { this.d.forEach((d, k) => { this.g[k] = 10 ** (-3 * d.length / sampleRate / Math.max(0.2, Math.min(20, seconds))); }); this.dark = lp(bright); }
  // smears a click into a cloud before it goes round
  soft(x, from) { for (let k = from; k < from + 3; k++) { const d = this.pre[k], i = this.pw[k], y = d[i], v = x + 0.62 * y; d[i] = v; this.pw[k] = i + 1 < d.length ? i + 1 : 0; x = y - 0.62 * v; } return x; }
  run(l, r) {
    l = this.soft(l, 0); r = this.soft(r, 3); const { o, lo, hi } = this; let sum = 0;
    for (let k = 0; k < 8; k++) { lo[k] += this.dark * (this.d[k][this.w[k]] - lo[k]); hi[k] += this.thin * (lo[k] - hi[k]); o[k] = (lo[k] - hi[k]) * this.g[k]; sum += o[k]; }
    for (let k = 0; k < 8; k++) { this.d[k][this.w[k]] = o[k] - sum * 0.25 + (k & 1 ? r : l); if (++this.w[k] >= this.d[k].length) this.w[k] = 0; }
    this.l = (o[0] + o[2] - o[4] + o[6]) * 0.6; this.r = (o[1] + o[3] - o[5] + o[7]) * 0.6;
  }
  get ok() { return Number.isFinite(this.l + this.r); }
  clear() { for (const d of [...this.d, ...this.pre]) d.fill(0); this.lo.fill(0); this.hi.fill(0); this.l = this.r = 0; }
}

// a filter of two poles: 'low', 'high' or 'band'
export class Two {
  constructor(kind, hz, q = 0.707) { this.kind = kind; this.x1 = this.x2 = this.y1 = this.y2 = 0; this.set(hz, q); }
  set(hz, q = 0.707) {
    const w = TAU * Math.max(20, Math.min(sampleRate * 0.45, hz)) / sampleRate, c = Math.cos(w), a = Math.sin(w) / (2 * q), n = 1 / (1 + a);
    if (this.kind === 'low') { this.b0 = this.b2 = (1 - c) / 2 * n; this.b1 = (1 - c) * n; } else if (this.kind === 'high') { this.b0 = this.b2 = (1 + c) / 2 * n; this.b1 = -(1 + c) * n; } else { this.b0 = a * n; this.b1 = 0; this.b2 = -a * n; }
    this.a1 = -2 * c * n; this.a2 = (1 - a) * n;
  }
  run(x) { const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; }
}
// noise between two pitches
export class Hiss { constructor(from, to) { this.a = new Two('high', from); this.b = new Two('low', to); } run() { return this.b.run(this.a.run(Math.random() * 2 - 1)); } }
