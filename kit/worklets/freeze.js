// Holds a moment of sound: always remembers the last REGION seconds; when `grab` changes to a new
// number, it copies them and from then on plays overlapping slices (grains) from that copy.
//   size    length of a slice in seconds
//   wander  0: always the very end of the copy · 1: anywhere in it
//   ratio   playing speed (pitch) of the slices
const REGION = 1.6, SLOTS = 4;      // a few copies, so slices of an older one can finish
class Freeze extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    const k = (name, defaultValue, minValue, maxValue) => ({ name, defaultValue, minValue, maxValue, automationRate: 'k-rate' });
    return [k('grab', 0, 0, 1e9), k('size', 0.25, 0.02, 1), k('wander', 0.3, 0, 1), k('ratio', 1, 0.25, 4)];
  }
  constructor() {
    super();
    this.len = Math.ceil(sampleRate * REGION);
    const pair = () => [new Float32Array(this.len), new Float32Array(this.len)];
    this.ring = pair();
    this.takes = Array.from({ length: SLOTS }, pair);
    Object.assign(this, { w: 0, grabs: 0, last: 0, cur: -1, filled: 0, grains: [], wait: 0 });
    this.port.onmessage = () => { this.dead = true; };
  }
  take() {
    this.cur = (this.cur + 1) % SLOTS;
    const at = this.w % this.len;
    for (const c of [0, 1]) { const to = this.takes[this.cur][c]; to.set(this.ring[c].subarray(at)); to.set(this.ring[c].subarray(0, at), this.len - at); }
    this.filled = Math.min(this.w, this.len);
  }
  spawn(p) {
    const ratio = p.ratio[0], room = this.filled - 4, n = Math.floor(Math.min(p.size[0] * sampleRate, room / ratio)), span = n * ratio;
    this.wait += Math.max(32, n / 4);
    if (n < 64) return;
    const back = Math.random() * (0.04 + 0.96 * p.wander[0]) * Math.min(room - span, this.len), pan = Math.random() * 0.6 + 0.2;
    this.grains.push({ buf: this.takes[this.cur], at: this.len - 2 - span - back, ratio, n, k: 0, l: Math.cos(pan * Math.PI / 2) * 1.1, r: Math.sin(pan * Math.PI / 2) * 1.1 });
  }
  process([inp], [out], p) {
    if (this.dead) return false;
    const n = out[0].length, L = inp[0], R = inp[1] ?? L;
    for (let i = 0; i < n; i++) { const a = (this.w + i) % this.len; this.ring[0][a] = L ? L[i] : 0; this.ring[1][a] = R ? R[i] : 0; }
    this.w += n;
    if (p.grab[0] !== this.last) { this.last = p.grab[0]; this.take(); }
    if (this.cur < 0) return true;
    this.wait -= n;
    while (this.wait <= 0) this.spawn(p);
    for (const g of this.grains) {
      const m = Math.min(n, g.n - g.k), [a, b] = g.buf;
      for (let i = 0; i < m; i++) {
        const x = g.at + g.k * g.ratio, j = Math.floor(x), f = x - j, win = 0.5 - 0.5 * Math.cos(2 * Math.PI * g.k / g.n);
        out[0][i] += (a[j] + (a[j + 1] - a[j]) * f) * win * g.l;
        out[1][i] += (b[j] + (b[j + 1] - b[j]) * f) * win * g.r;
        g.k++;
      }
    }
    this.grains = this.grains.filter(g => g.k < g.n);
    return true;
  }
}
registerProcessor('hb-freeze', Freeze);
