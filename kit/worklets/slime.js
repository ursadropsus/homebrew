// SLIME (devices/slime.js): the sound goes through a blob of goo. Hits in the sound shake it, lows weigh it down; the blob is a
// damped spring, and its shape is a vowel: squashed wide is "a" and "e", stretched tall is "o" and "u". Three resonant band-pass
// filters (state variable, stable while they move) sing that vowel. What the blob does is reported to the page for the picture,
// so the picture is always the sound's own wobble.
//   params: mix (0..1), size (0..1: bigger is lower and slower), goo (0..1: how much the vowel rings), wobble (0..1: how hard hits shake it)
// No feedback anywhere; states that are not finite are reset (one NaN would silence it for good).
const VOWELS = [                 // formants: Hz and how loud, from stretched to squashed
  [[300, 1], [870, 0.5], [2240, 0.25]],    // u
  [[450, 1], [800, 0.6], [2830, 0.2]],     // o
  [[730, 1], [1090, 0.55], [2440, 0.3]],   // a
  [[530, 1], [1840, 0.5], [2480, 0.3]],    // e
  [[300, 1], [2200, 0.4], [3000, 0.3]],    // i
];
const REST = 0.33;               // where it sits when nothing moves it: between o and a

class Slime extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'mix', defaultValue: 0.6, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'size', defaultValue: 0.5, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'goo', defaultValue: 0.5, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'wobble', defaultValue: 0.6, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
    ];
  }
  constructor() {
    super();
    this.x = 0; this.v = 0;                              // the spring: how squashed (+) or stretched (-), and how fast
    this.fast = 0; this.slow = 0; this.lows = 0; this.lp = 0; this.wait = 0;
    this.f = [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]];  // two filter states per formant, per channel
    this.blocks = 0; this.sent = 0; this.kick = 0;
    this.shake = 0;                                      // a shake from the page: it is being tickled
    this.alive = true;
    this.port.onmessage = e => { if (e.data === 'stop') this.alive = false; else if (e.data.shake > 0) this.shake = Math.min(1, e.data.shake); };
  }
  process(inputs, outputs, P) {
    const inp = inputs[0], out = outputs[0], n = out[0].length, L = inp[0], R = inp[1] ?? inp[0];
    this.blocks++;
    const mix = P.mix[0], size = P.size[0], goo = P.goo[0], wob = P.wobble[0], dt = n / sampleRate;
    // listen: hits = the quick level jumps over the slow one; lows push it down
    let peak = 0;
    if (L) for (let i = 0; i < n; i++) {
      const m = (L[i] + R[i]) * 0.5, a = Math.abs(m);
      this.fast += (a - this.fast) * (a > this.fast ? 0.2 : 0.004);
      this.slow += (a - this.slow) * 0.0004;
      this.lp += (m - this.lp) * 0.02;                   // about 150 Hz
      this.lows += (Math.abs(this.lp) - this.lows) * 0.001;
      if (this.fast > peak) peak = this.fast;
    }
    this.wait -= dt;
    if (peak > 0.015 && peak > this.slow * 2.2 && this.wait <= 0) {
      const force = Math.min(1, peak * 3) * (0.3 + 1.7 * wob);
      this.v += force * 9;                                // squashed by the hit (x goes up: wider)
      this.kick = Math.min(1, force);
      this.wait = 0.08;
    }
    if (this.shake) { this.v += this.shake * 9; this.shake = 0; }
    // the spring, in small steps: a big blob is slower; goo is a little stickier
    const hz = 2.2 + (1 - size) * 4.5, w = 2 * Math.PI * hz, z = 0.09 + 0.12 * (1 - wob), bias = Math.min(0.6, this.lows * 6) * wob;
    for (let s = 0, k = dt / 4; s < 4; s++) { this.v += (-w * w * (this.x - bias) - 2 * z * w * this.v) * k; this.x += this.v * k; }
    this.x = Math.max(-1.2, Math.min(1.2, this.x));
    if (!Number.isFinite(this.x + this.v)) { this.x = this.v = 0; }
    // the vowel and its three formants
    const at = Math.max(0, Math.min(VOWELS.length - 1.001, (REST + this.x * 0.5) * (VOWELS.length - 1))), lo = Math.floor(at), fr = at - lo;
    const low = 1.3 - 0.6 * size, Q = 2 + goo * 14, kq = 1 / Q, make = 0.8 * (4 + 9.6 * (1 - Math.exp(-(Q - 2) / 4)));      // narrow bands let little through: measured on drums and a drone, the goo comes out about as loud as what went in
    const coef = [];
    for (let j = 0; j < 3; j++) {
      const [fa, ga] = VOWELS[lo][j], [fb, gb] = VOWELS[lo + 1][j], fq = Math.min(sampleRate * 0.45, (fa + (fb - fa) * fr) * low);
      const g = Math.tan(Math.PI * fq / sampleRate), a1 = 1 / (1 + g * (g + kq));
      coef.push([g, a1, (ga + (gb - ga) * fr)]);
    }
    for (let c = 0; c < out.length; c++) {
      const x = c ? R : L, o = out[c], st = this.f[c] ?? (this.f[c] = [0, 0, 0, 0, 0, 0]);
      for (let i = 0; i < n; i++) {
        const v0 = x ? x[i] : 0;
        let wet = 0;
        for (let j = 0; j < 3; j++) {
          const [g, a1, amp] = coef[j], ic1 = st[j * 2], ic2 = st[j * 2 + 1];
          const v1 = a1 * (ic1 + g * (v0 - ic2)), v2 = ic2 + g * v1;
          st[j * 2] = 2 * v1 - ic1; st[j * 2 + 1] = 2 * v2 - ic2;
          wet += v1 * kq * amp;                          // band-pass, as loud at its peak as what goes in
        }
        wet *= make;
        wet = Math.tanh(wet * 1.4) / 1.4;
        o[i] = v0 * (1 - mix) + wet * mix;
      }
      for (let j = 0; j < 6; j++) if (!Number.isFinite(st[j])) st.fill(0);
    }
    // to the page, about 60 times a second
    if (this.blocks - this.sent >= Math.round(sampleRate / 128 / 60)) { this.sent = this.blocks; this.port.postMessage([this.x, this.v, this.kick, at, currentTime]); this.kick = 0; }
    return this.alive;
  }
}
registerProcessor('hb-slime', Slime);
