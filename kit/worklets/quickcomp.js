// The browser's own compressor at its default settings (threshold -24, knee 30, ratio 12, attack 3 ms, release 250 ms), without the 6 ms it
// looks ahead: for playing live (OUTPUT, when the sound buffer is SMALLEST). The sums are those of Chrome's DynamicsCompressor; with `ahead` 288
// it has to give the same samples (lab/quickcomp.js compares them). Without looking ahead the first milliseconds of a hit get through, so
// whatever would go past full level is held at the top.
const lin = db => 10 ** (db / 20), dB = x => 20 * Math.log10(x);
const T = -24, KNEE = 30, SLOPE = 1 / 12, LT = lin(T), LK = lin(T + KNEE), HALF = Math.PI / 2, TOP = 0.985;
const bend = (x, k) => (x < LT ? x : LT + (1 - Math.exp(-k * (x - LT))) / k);
const slopeAt = k => { const x = LK, y = x * 1.001; return (dB(bend(y, k)) - dB(bend(x, k))) / (dB(y) - dB(x)); };
let K = 5; { let lo = 0.1, hi = 10000; for (let i = 0; i < 15; i++) { if (slopeAt(K) < SLOPE) hi = K; else lo = K; K = Math.sqrt(lo * hi); } }
const YK = dB(bend(LK, K)), curve = x => (x < LK ? bend(x, K) : lin(YK + SLOPE * (dB(x) - T - KNEE))), MAKEUP = (1 / curve(1)) ** 0.6;

registerProcessor('hb-quickcomp', class extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} } = {}) {
    super(); const y = [0.09, 0.16, 0.42, 0.98].map(z => z * 0.25 * sampleRate), mix = (...a) => a.reduce((s, v, i) => s + v * y[i], 0);
    this.poly = [mix(1, 0, 0, 0), mix(-1.5788320352845888, 2.3305837032074286, -0.9141194204840429, 0.1623677525612032), mix(0.5334142869106424, -1.272736789213631, 0.9258856042207512, -0.18656310191776226),
      mix(0.08783463138207234, -0.1694162967925622, 0.08588057951595272, -0.00429891410546283), mix(-0.042416883008123074, 0.1115693827987602, -0.09764676325265872, 0.028494263462021576)];
    this.avg = 0; this.gain = 1; this.most = -1; this.hold = 1; this.back = 1 - Math.exp(-1 / (0.03 * sampleRate));
    this.ahead = o.ahead ?? 0; this.late = [0, 1].map(() => new Float32Array(1024)); this.w = 0;
  }
  process([input], [out]) {
    const L = input[0], R = input[1] ?? L, n = out[0].length, attack = 0.003 * sampleRate, soft = 0.0025 * sampleRate, [a, b, c, d, e] = this.poly;
    for (let from = 0; from < n; from += 32) {
      if (!Number.isFinite(this.avg)) this.avg = 1; if (!Number.isFinite(this.gain)) this.gain = 1;
      const want = Math.asin(this.avg) / HALF, up = want > this.gain; let diff = want === 0 ? (up ? -1 : 1) : dB(this.gain / want), rate;
      if (up) { this.most = -1; if (!Number.isFinite(diff)) diff = -1; const x = 0.25 * (Math.max(-12, Math.min(0, diff)) + 12); rate = lin(5 / (a + x * (b + x * (c + x * (d + x * e))))); }
      else { if (!Number.isFinite(diff)) diff = 1; if (this.most === -1 || this.most < diff) this.most = diff; rate = 1 - (0.25 / Math.max(0.5, this.most)) ** (1 / attack); }
      for (let i = from; i < Math.min(n, from + 32); i++) {
        const l = L ? L[i] : 0, r = R ? R[i] : 0, x = Math.max(Math.abs(l), Math.abs(r)), cut = x <= 0.0001 ? 1 : curve(x) / x;
        this.avg += (cut - this.avg) * (cut > this.avg ? lin(Math.max(2, -dB(cut)) / soft) - 1 : 1); if (this.avg > 1) this.avg = 1;
        if (rate < 1) this.gain += (want - this.gain) * rate; else this.gain = Math.min(1, this.gain * rate);
        const g = MAKEUP * Math.sin(HALF * this.gain); let p = l * g, q = r * g;
        if (this.ahead) { const at = (this.w - this.ahead) & 1023; this.late[0][this.w] = l; this.late[1][this.w] = r; p = this.late[0][at] * g; q = this.late[1][at] * g; this.w = (this.w + 1) & 1023; }
        else { const m = Math.max(Math.abs(p), Math.abs(q)); this.hold += (1 - this.hold) * this.back; if (m * this.hold > TOP) this.hold = TOP / m; p *= this.hold; q *= this.hold; }
        out[0][i] = p; if (out[1]) out[1][i] = q;
      }
    }
    return true;
  }
});
