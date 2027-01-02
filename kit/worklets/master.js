// The MASTERING DESK's sound (devices/mastering.js says what the settings mean): tone → glue → width → loudness, on the finished mix.
//   tone      a low cut, a shelf for the bass, two bells, a shelf for the air, and warmth (soft saturation; only what is under 6 kHz drives it, so nothing folds back)
//   glue      a compressor on both sides at once that doesn't listen to the deepest bass; it makes up half of what it could take at most
//   width     the sides louder or softer, and everything under CENTRE in the middle
//   loudness  push, then a limiter that looks ahead and knows the peaks between the samples
// With everything at its default only a delay (6 ms, as the browser's own compressor has) and the limiter are left.
// Output 0 = the result. Output 1 = only what one stage adds or takes away ({ hear: 'glue' }), for listening to it alone; never part of a recording.
// Input 0 = the mix, input 1 = the same mix the old way (only measured). While somebody watches ({ watch: true }) it reports:
//   blocks (100 ms): the energy of both as loudness counts it, their true peaks · lines (256 samples): how high the sound stood and how far it was turned down.
const TAU = 2 * Math.PI, lin = d => 10 ** (d / 20), dB = x => 20 * Math.log10(x + 1e-9);
const LINE = 256, PHASES = 4, TAPS = 24;
// the three points between two samples: a windowed sinc, four ways
const FIR = Array.from({ length: PHASES }, (_, p) => { const h = Float64Array.from({ length: TAPS }, (_, i) => { const x = i - (TAPS / 2 - 1) - p / PHASES, w = .5 + .5 * Math.cos(Math.PI * x / (TAPS / 2 + .25)); return Math.abs(x) < 1e-9 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x) * w; }), s = h.reduce((a, b) => a + b); return h.map(v => v / s); });

class Biquad {
  constructor() { this.c = [1, 0, 0, 0, 0]; this.s = [0, 0, 0, 0]; }      // two sides, two memories each
  set(kind, hz, gain, q) {
    const w = TAU * Math.min(hz, sampleRate * .45) / sampleRate, cs = Math.cos(w), sn = Math.sin(w), A = 10 ** (gain / 40), al = sn / (2 * q), r = 2 * Math.sqrt(A) * al; let b0, b1, b2, a0, a1, a2;
    if (kind === 'cut') { b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = b0; a0 = 1 + al; a1 = -2 * cs; a2 = 1 - al; }
    else if (kind === 'bell') { b0 = 1 + al * A; b1 = -2 * cs; b2 = 1 - al * A; a0 = 1 + al / A; a1 = b1; a2 = 1 - al / A; }
    else { const u = kind === 'low' ? 1 : -1, p = A + 1, m = A - 1; b0 = A * (p - u * m * cs + r); b1 = 2 * u * A * (m - u * p * cs); b2 = A * (p - u * m * cs - r); a0 = p + u * m * cs + r; a1 = -2 * u * (m + u * p * cs); a2 = p + u * m * cs - r; }
    this.c = [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
  }
  run(x, k) { const c = this.c, s = this.s, y = c[0] * x + s[k]; s[k] = c[1] * x - c[3] * y + s[k + 1]; s[k + 1] = c[2] * x - c[4] * y; return y; }
}
// loudness as the ear counts it (ITU-R BS.1770), at any rate
class Weigh {
  constructor() {
    this.a = new Biquad(); this.b = new Biquad(); this.sum = 0;
    { const K = Math.tan(Math.PI * 1681.974450955533 / sampleRate), Q = .7071752369554196, V = 10 ** (3.999843853973347 / 20), B = V ** .4996667741545416, a0 = 1 + K / Q + K * K; this.a.c = [(V + B * K / Q + K * K) / a0, 2 * (K * K - V) / a0, (V - B * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]; }
    { const K = Math.tan(Math.PI * 38.13547087602444 / sampleRate), Q = .5003270373238773, a0 = 1 + K / Q + K * K; this.b.c = [1, -2, 1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]; }
  }
  add(l, r) { const x = this.b.run(this.a.run(l, 0), 0), y = this.b.run(this.a.run(r, 2), 2); this.sum += x * x + y * y; }
}
class Peaks {
  constructor() { this.h = [new Float64Array(TAPS * 2), new Float64Array(TAPS * 2)]; this.w = 0; }
  // the highest of four points around the sample half a filter ago, on either side
  at(l, r) {
    const w = this.w; let top = 0; this.h[0][w] = this.h[0][w + TAPS] = l; this.h[1][w] = this.h[1][w + TAPS] = r; this.w = (w + 1) % TAPS;
    for (const h of this.h) for (const f of FIR) { let s = 0; for (let i = 0; i < TAPS; i++) s += f[i] * h[w + TAPS - i]; if (s < 0) s = -s; if (s > top) top = s; }
    return top;
  }
}

registerProcessor('hb-master', class extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} } = {}) {
    super();
    this.want = { rumble: 20, bass: 0, bassHz: 90, body: 0, bodyHz: 300, voice: 0, voiceHz: 3000, air: 0, airHz: 10000, warmth: 0, above: 0, ratio: 2, attack: .03, release: .2, blend: 1, width: 1, centre: 20, push: 0, ceiling: -1, toneOn: 1, glueOn: 1, widthOn: 1, ...o.set };
    this.v = { ...this.want }; this.eq = Object.fromEntries(['rumble', 'rumble2', 'bass', 'body', 'voice', 'air', 'side'].map(k => [k, new Biquad()])); this.was = {};
    this.ears = new Biquad(); this.ears.set('cut', 70, 0, .7); this.dark = [0, 0, 0, 0]; this.darkK = 1 - Math.exp(-TAU * 6000 / sampleRate); this.dc = [0, 0, 0, 0];
    this.gr = 0; this.ahead = o.ahead ?? Math.round(.006 * sampleRate);
    this.peaks = new Peaks(); this.look = Math.max(8, this.ahead - TAPS / 2); this.need = new Float64Array(4096).fill(1); this.box = new Float64Array(this.look).fill(1); this.boxSum = this.look; this.env = 1; this.slow = 1; this.n = 0; this.queue = new Int32Array(4096); this.qa = this.qb = 0;
    this.late = [new Float64Array(4096), new Float64Array(4096)]; this.dry = [new Float64Array(4096), new Float64Array(4096)]; this.up = 1 - Math.exp(-1 / (.07 * sampleRate)); this.upSlow = 1 - Math.exp(-1 / (.5 * sampleRate));
    this.hear = null; this.watch = !!o.watch; this.fresh();
    this.port.onmessage = ({ data: d }) => { if (d.set) Object.assign(this.want, d.set); if (d.now) { this.v = { ...this.want }; } if ('hear' in d) this.hear = d.hear; if ('watch' in d) { this.watch = d.watch; if (d.watch) this.fresh(); } };
  }
  fresh() { this.weigh = [new Weigh(), new Weigh()]; this.tp = [0, 0]; this.both = new Peaks(); this.outPeaks = new Peaks(); this.count = 0; this.side = [0, 0, 0]; this.line = [0, 0, 0, 1]; this.lines = []; this.k = 0; this.cutMost = 1; }
  tune(n) {
    const v = this.v, w = this.want, k = 1 - Math.exp(-n / (.03 * sampleRate)), E = this.eq, W = this.was;
    for (const q in w) { const d = w[q] - v[q]; if (d) v[q] = Math.abs(d) < 1e-4 * (1 + Math.abs(w[q])) ? w[q] : v[q] + d * k; }
    const on = v.toneOn, put = (name, kind, hz, gain, q) => { const key = hz * 1e3 + gain; if (W[name] === key) return; W[name] = key; E[name].set(kind, hz, gain, q); };
    this.cut = on * Math.min(1, Math.max(0, (v.rumble - 20) / 4)); put('rumble', 'cut', v.rumble, 0, .541); put('rumble2', 'cut', v.rumble, 0, 1.307);
    put('bass', 'low', v.bassHz, v.bass * on, .707); put('body', 'bell', v.bodyHz, v.body * on, .7); put('voice', 'bell', v.voiceHz, v.voice * on, .7); put('air', 'high', v.airHz, v.air * on, .707);
    const warm = v.warmth * on; this.drive = 1 + 7 * warm * warm; this.warm = warm; const b = .18, t = Math.tanh(b); this.bias = b; this.biasOut = t; this.norm = 1 / (this.drive * (1 - t * t));
    this.make = v.glueOn * -.5 * v.above * (1 - 1 / v.ratio) * v.blend; this.at = 1 - Math.exp(-1 / (v.attack * sampleRate)); this.rel = 1 - Math.exp(-1 / (v.release * sampleRate));
    this.sideCut = v.widthOn * Math.min(1, Math.max(0, (v.centre - 20) / 10)); put('side', 'cut', Math.max(20, v.centre), 0, .707); this.wide = 1 + (v.width - 1) * v.widthOn; this.gain = lin(v.push); this.top = lin(v.ceiling - .2);      // a little under it: four points between two samples don't find every peak
  }
  process([pre, old], [out, alone]) {
    const n = out[0].length, L = pre[0], R = pre[1] ?? L, A = old?.[0], B = old?.[1] ?? A, [OL, OR] = [out[0], out[1] ?? out[0]], E = this.eq, v = this.v, hear = this.hear; this.tune(n);
    const over = v.above, slope = (1 - 1 / v.ratio) * v.glueOn, makeup = lin(this.make), M = 4095;
    for (let i = 0; i < n; i++) {
      let l = L ? L[i] : 0, r = R ? R[i] : 0; if (!(l > -64 && l < 64)) l = 0; if (!(r > -64 && r < 64)) r = 0; let hl = 0, hr = 0;
      // tone
      const l0 = l, r0 = r;
      if (this.cut) { const a = E.rumble2.run(E.rumble.run(l, 0), 0), b = E.rumble2.run(E.rumble.run(r, 2), 2); l += (a - l) * this.cut; r += (b - r) * this.cut; }
      l = E.air.run(E.voice.run(E.body.run(E.bass.run(l, 0), 0), 0), 0); r = E.air.run(E.voice.run(E.body.run(E.bass.run(r, 2), 2), 2), 2);
      if (this.warm > .001) {
        const D = this.dark, k = this.darkK, C = this.dc; D[0] += (l - D[0]) * k; D[1] += (D[0] - D[1]) * k; D[2] += (r - D[2]) * k; D[3] += (D[2] - D[3]) * k;
        let a = (Math.tanh(this.drive * D[1] + this.bias) - this.biasOut) * this.norm - D[1], b = (Math.tanh(this.drive * D[3] + this.bias) - this.biasOut) * this.norm - D[3];
        C[0] += (a - C[0]) * .0007; C[1] += (b - C[1]) * .0007; l += a - C[0]; r += b - C[1];
      }
      if (hear === 'tone') { hl = l - l0; hr = r - r0; }
      // glue
      const l1 = l, r1 = r, x = Math.max(Math.abs(this.ears.run(l, 0)), Math.abs(this.ears.run(r, 2))), d = dB(x) - over; let want = 0;
      if (over < -.01) want = d <= -4 ? 0 : d >= 4 ? -d * slope : -slope * (d + 4) * (d + 4) / 16;
      this.gr += (want - this.gr) * (want < this.gr ? this.at : this.rel); if (this.gr > -1e-5) this.gr = Math.min(0, this.gr);
      const g = lin(this.gr), q = (1 - v.blend + v.blend * g) * makeup; l *= q; r *= q;
      if (hear === 'glue') { const t = (1 - g) * v.blend; hl = l1 * t; hr = r1 * t; }
      // width
      const m = (l + r) * .5; let s = (l - r) * .5; const s0 = s; if (this.sideCut) s += (E.side.run(s, 0) - s) * this.sideCut; s *= this.wide; l = m + s; r = m - s;
      if (hear === 'width') { hl = s; hr = -s; }
      // loudness: how far every sample has to be turned down is known `look` samples before it leaves
      l *= this.gain; r *= this.gain; const at = this.n & M, peak = this.peaks.at(l, r), need = peak > this.top ? this.top / peak : 1; this.need[at] = need; this.late[0][at] = l; this.late[1][at] = r;
      while (this.qb > this.qa && this.need[this.queue[(this.qb - 1) & M] & M] >= need) this.qb--; this.queue[this.qb++ & M] = this.n; while (this.queue[this.qa & M] <= this.n - this.look - 2) this.qa++;      // two more: a peak lies between two samples
      const least = this.need[this.queue[this.qa & M] & M]; this.env = least < this.env ? least : this.env + (least - this.env) * this.up; this.slow = least < this.slow ? this.slow + (least - this.slow) * .002 : this.slow + (least - this.slow) * this.upSlow;
      const e = Math.min(this.env, Math.max(this.slow, least)), j = this.n % this.look; this.boxSum += e - this.box[j]; this.box[j] = e; if (j === 0) { let t = 0; for (const b of this.box) t += b; this.boxSum = t; }
      const turn = Math.min(1, this.boxSum / this.look), from = (this.n - this.ahead) & M; let a = this.late[0][from], b = this.late[1][from]; if (hear === 'loud') { hl = a * (1 - turn); hr = b * (1 - turn); }
      a *= turn; b *= turn; const c = this.top * 1.02; a = a > c ? c : a < -c ? -c : a; b = b > c ? c : b < -c ? -c : b; OL[i] = a; OR[i] = b; this.n++;
      if (alone?.length) { alone[0][i] = hl; if (alone[1]) alone[1][i] = hr; }
      if (this.watch) {
        const oa = A ? A[i] : 0, ob = B ? B[i] : 0; this.weigh[0].add(oa, ob); this.weigh[1].add(a, b); const p0 = this.both.at(oa, ob), p1 = this.outPeaks.at(a, b); if (p0 > this.tp[0]) this.tp[0] = p0; if (p1 > this.tp[1]) this.tp[1] = p1;
        const F = this.line; if (x > F[0]) F[0] = x; if (this.gr < F[1]) F[1] = this.gr; const z = Math.max(Math.abs(l), Math.abs(r)); if (z > F[2]) F[2] = z; if (turn < F[3]) F[3] = turn;
        if (++this.k >= LINE) { this.lines.push(...F); this.line = [0, 0, 0, 1]; this.k = 0; }
        this.side[0] += a * b; this.side[1] += a * a; this.side[2] += b * b;
        if (++this.count >= sampleRate / 10) { const w = this.weigh; this.port.postMessage({ e: w.map(q => q.sum / this.count), tp: [...this.tp], side: [...this.side], lines: this.lines, t: currentTime }); for (const q of w) q.sum = 0; this.tp = [0, 0]; this.side = [0, 0, 0]; this.lines = []; this.count = 0; }
      }
    }
    return true;
  }
});
