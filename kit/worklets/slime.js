// SLIME (devices/slime.js): the sound goes through a blob of goo. Hits in the sound shake it, lows weigh it down; the blob is a
// damped spring, and its shape is a vowel: squashed wide is "a" and "e", stretched tall is "o" and "u". Three resonant band-pass
// filters (state variable, stable while they move) sing that vowel. What the blob does is reported to the page for the picture,
// so the picture is always the sound's own wobble.
//   params: mix (0..1), size (0..1: bigger is lower and slower), goo (0..1: how much the vowel rings), wobble (0..1: how hard hits shake it)
// SUGAR (devices/sugars.js), each 0..1 and 0 by default: moon = slow, floating, what comes out rises in octaves; iron = heavy, growls, rings like a struck bar;
//   pink = quick and high, squeaks. They mix. Without any of them the output is the same to the last sample as before there was sugar.
//   messages: { shake }, { tune: { hz, third, notes } } = what the bar and the squeaks are tuned to
// Feedback only in moon's line: under 1, through a tanh. Elsewhere none; states that are not finite are reset (one NaN would silence it for good).
const VOWELS = [                 // formants: Hz and how loud, from stretched to squashed
  [[300, 1], [870, 0.5], [2240, 0.25]],    // u
  [[450, 1], [800, 0.6], [2830, 0.2]],     // o
  [[730, 1], [1090, 0.55], [2440, 0.3]],   // a
  [[530, 1], [1840, 0.5], [2480, 0.3]],    // e
  [[300, 1], [2200, 0.4], [3000, 0.3]],    // i
];
const RING = [[2, 1.6, 1], [4, 1.1, .7], [5.52, .9, .5], [10.8, .5, .35], [16.2, .3, .2]];      // iron: times the root (the second also times the chord's third), seconds, how loud
// two overlapping grains read a line faster than it is written: an octave up
class Up {
  constructor() { this.b = new Float32Array(1 << 15); this.w = 0; this.p = 0; }
  step(x) {
    const M = this.b.length - 1, G = sampleRate * 0.1; this.b[this.w] = x; this.p = (this.p + 1 / G) % 1; let o = 0;
    for (let h = 0; h < 2; h++) { const q = (this.p + h * 0.5) % 1, r = this.w - (1 - q) * G - 2 + M + 1, i = Math.floor(r), f = r - i; o += (this.b[i & M] * (1 - f) + this.b[(i + 1) & M] * f) * Math.sin(Math.PI * q) ** 2; }
    this.w = (this.w + 1) & M; return o;
  }
}
const REST = 0.33;               // where it sits when nothing moves it: between o and a

class Slime extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'mix', defaultValue: 0.6, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'size', defaultValue: 0.5, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'goo', defaultValue: 0.5, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'wobble', defaultValue: 0.6, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      ...['moon', 'iron', 'pink'].map(name => ({ name, defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' })),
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
    // for the sugars. tail: how many samples moon's line still goes round after the sugar is gone
    this.time = 0; this.tail = 0; this.at = 0; this.nth = 0; this.up = [new Up(), new Up()]; this.line = [0, 1].map(() => new Float32Array(Math.ceil(sampleRate * 0.5))); this.lpf = [0, 0]; this.hpf = [0, 0];
    this.sub = [0, 0]; this.dc = [0, 0]; this.ring = RING.map(([, long]) => ({ a: 0, p: 0, k: Math.exp(-3 / (long * sampleRate)) })); this.squeak = { t: 9, f: 1, a: 0, p: 0 }; this.extra = new Float32Array(128); this.bare = this.fat = 0;      // how loud it would be without iron, and with it
    this.tune = { hz: 110, third: 1.2, notes: [1, 1.2, 1.5, 1.8] };
    this.port.onmessage = e => { if (e.data === 'stop') this.alive = false; else if (e.data.tune) this.tune = e.data.tune; else if (e.data.shake > 0) this.shake = Math.min(1, e.data.shake); };
  }
  process(inputs, outputs, P) {
    const inp = inputs[0], out = outputs[0], n = out[0].length, L = inp[0], R = inp[1] ?? inp[0];
    this.blocks++;
    const mix = P.mix[0], size = P.size[0], goo = P.goo[0], wob = P.wobble[0], dt = n / sampleRate;
    const some = v => (v < 1e-3 ? 0 : v), moon = some(P.moon[0]), iron = some(P.iron[0]), pink = some(P.pink[0]);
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
    this.wait -= dt; this.time += dt;
    // the spring: a big blob is slower; goo is a little stickier. Moon slows it down and lets it float, iron makes it heavy, pink tight
    const hz0 = 2.2 + (1 - size) * 4.5, hz = hz0 * 0.16 ** moon * 0.42 ** iron * 2.5 ** pink, w = 2 * Math.PI * hz, z = (0.09 + 0.12 * (1 - wob)) * (1 + 2.2 * moon - 0.4 * pink);
    const bias = Math.min(0.6, this.lows * 6) * wob * (1 - moon) + iron * 0.1 - moon * 0.2 + moon * 0.5 * Math.sin(this.time * 0.9);
    if (peak > 0.015 && peak > this.slow * (2.2 - 0.6 * pink) && this.wait <= 0) {
      const force = Math.min(1, peak * 3) * (0.3 + 1.7 * wob);
      this.v += force * 9 * (hz / hz0) * (1 + 0.9 * pink + 0.7 * iron - 0.1 * moon);      // squashed by the hit (x goes up: wider)
      if (iron) for (let j = 0; j < RING.length; j++) { const q = this.ring[j]; q.a += (RING[j][2] * force - q.a * 0.3) * iron; }
      if (pink && this.nth++ % 2 === 0) this.squeak = { t: 0, f: this.tune.hz * 8 * this.tune.notes[(this.nth * 7 >> 1) % 4], a: force * pink, p: 0 };
      this.kick = Math.min(1, force);
      this.wait = 0.08;
    }
    if (this.shake) { this.v += this.shake * 9; this.shake = 0; }
    // in small steps
    for (let s = 0, k = dt / 4; s < 4; s++) { this.v += (-w * w * (this.x - bias) - 2 * z * w * this.v) * k; this.x += this.v * k; }
    this.x = Math.max(-1.2, Math.min(1.2, this.x));
    if (!Number.isFinite(this.x + this.v)) { this.x = this.v = 0; }
    // the vowel and its three formants
    const at = Math.max(0, Math.min(VOWELS.length - 1.001, (REST + this.x * 0.5 - iron * 0.12 + pink * 0.1) * (VOWELS.length - 1))), lo = Math.floor(at), fr = at - lo;
    const low = (1.3 - 0.6 * size) * 1.12 ** moon * 0.56 ** iron * 1.55 ** pink, Q = 2 + goo * 14, kq = 1 / Q, make = 0.8 * (4 + 9.6 * (1 - Math.exp(-(Q - 2) / 4)));      // narrow bands let little through: measured on drums and a drone, the goo comes out about as loud as what went in
    const coef = [];
    for (let j = 0; j < 3; j++) {
      const [fa, ga] = VOWELS[lo][j], [fb, gb] = VOWELS[lo + 1][j], fq = Math.min(sampleRate * 0.45, (fa + (fb - fa) * fr) * low);
      const g = Math.tan(Math.PI * fq / sampleRate), a1 = 1 / (1 + g * (g + kq));
      coef.push([g, a1, (ga + (gb - ga) * fr)]);
    }
    const sweet = moon + iron + pink > 0 || this.tail > 0, trim = sweet ? 10 ** ((-1.1 * moon * moon - 0.7 * iron * iron - 0.2 * pink * pink) / 20) : 1;      // as loud as without (measured)
    if (sweet) this.sing(n, iron);
    // iron feeds on lows: on a lot of them it would get far louder than what went in, so it is held to 3 dB more
    const tame = iron ? Math.min(1, 1.41 * Math.sqrt((this.bare + 1e-7) / (this.fat + 1e-7))) : 1; this.tame = (this.tame ?? 1) + (tame - (this.tame ?? 1)) * Math.min(1, dt * 6); let bare = 0, fat = 0;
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
        if (!sweet) wet = Math.tanh(wet * 1.4) / 1.4;
        else {
          const hard = 1.4 + 3.2 * iron, plain = Math.tanh(wet * 1.4) / 1.4; bare += plain * plain; wet = Math.tanh(wet * hard + 0.25 * iron) / hard ** 0.75 * 1.4 ** -0.25;
          if (iron) { this.dc[c] += (wet - this.dc[c]) * 0.002; wet -= this.dc[c] * Math.min(1, iron * 10); this.sub[c] += (v0 - this.sub[c]) * 0.022; wet += Math.tanh(this.sub[c] * 2.4) * 0.6 * iron; fat += wet * wet; wet *= 1 - iron + iron * this.tame; }
          wet += this.extra[i];
          if (this.tail || moon) wet = this.rise(c, i, wet, moon);
          wet *= trim;
        }
        o[i] = v0 * (1 - mix) + wet * mix;
      }
      for (let j = 0; j < 6; j++) if (!Number.isFinite(st[j])) st.fill(0);
    }
    if (iron) { const e = Math.min(1, dt * 3); this.bare += (bare / n / 2 - this.bare) * e; this.fat += (fat / n / 2 - this.fat) * e; if (!Number.isFinite(this.fat + this.bare + this.tame)) { this.bare = this.fat = 0; this.tame = 1; } }
    if (moon) this.tail = sampleRate * 8;
    if (this.tail) { this.at = (this.at + n) % this.line[0].length; if (!moon && (this.tail = Math.max(0, this.tail - n)) === 0) { for (const l of [...this.line, ...this.up.map(u => u.b)]) l.fill(0); this.lpf.fill(0); this.hpf.fill(0); } }
    for (const st of [this.lpf, this.hpf, this.sub, this.dc]) if (!Number.isFinite(st[0] + st[1])) st.fill(0);
    // to the page, about 60 times a second
    if (this.blocks - this.sent >= Math.round(sampleRate / 128 / 60)) { this.sent = this.blocks; this.port.postMessage([this.x, this.v, this.kick, at, currentTime]); this.kick = 0; }
    return this.alive;
  }
  // iron's struck bar and pink's squeak, the same on both sides
  sing(n, iron) {
    const { hz, third } = this.tune, q = this.squeak, tau = 2 * Math.PI;
    for (let i = 0; i < n; i++) {
      let e = 0;
      if (iron) for (let j = 0; j < RING.length; j++) { const r = this.ring[j]; r.a *= r.k; r.p = (r.p + hz * RING[j][0] * (j === 1 ? third : 1) / sampleRate) % 1; e += Math.sin(tau * r.p) * r.a * 0.05; }
      if (q.t < 0.13) { const u = q.t / 0.13; q.p = (q.p + q.f * (0.72 + 0.28 * Math.sin(Math.min(1, u * 2.2) * Math.PI / 2)) / sampleRate) % 1; e += (Math.sin(tau * q.p) + 0.35 * Math.sin(2 * tau * q.p)) * Math.sin(Math.PI * u) ** 1.5 * q.a * 0.11; q.t += 1 / sampleRate; }
      this.extra[i] = e;
    }
    if (!iron) for (const r of this.ring) r.a = 0;
  }
  // moon: what comes out goes round a line, an octave higher each time
  rise(c, i, wet, moon) {
    const l = this.line[c], N = l.length, at = (this.at + i) % N, old = l[(at - Math.round(sampleRate * (c ? 0.45 : 0.3)) + N) % N], hi = this.up[c].step(old);
    this.lpf[c] += (hi * 0.75 + old * 0.35 - this.lpf[c]) * 0.38; this.hpf[c] += (this.lpf[c] - this.hpf[c]) * 0.04;
    const e = Math.tanh(this.lpf[c] - this.hpf[c]); l[at] = wet * moon * 0.8 + e * 0.72; return wet * (1 - 0.35 * moon) + e * 1.15;
  }
}
registerProcessor('hb-slime', Slime);
