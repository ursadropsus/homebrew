// SLIME (devices/slime.js): the sound goes through a blob of goo. Hits in the sound shake it, lows weigh it down; the blob is a
// damped spring, and its shape is a vowel: squashed wide is "a" and "e", stretched tall is "o" and "u". Three resonant band-pass
// filters (state variable, stable while they move) sing that vowel. What the blob does is reported to the page for the picture,
// so the picture is always the sound's own wobble.
//   params: mix (0..1), size (0..1: bigger is lower and slower), goo (0..1: how much the vowel rings), wobble (0..1: how hard hits shake it)
// SUGAR (devices/sugars.js), each 0..1 and 0 by default: moon = slow, floating, what comes out rises in octaves; iron = heavy, growls, rings like a struck bar;
//   pink = quick and high, squeaks; street (plain) = little ones say it after it, left and right; burnt = thick: it droops when it's hit, and bubbles pop; sea = it comes in waves of two bars;
//   violet = reeds hold the chord and sing through its mouth; steppe = a low voice gallops on the root and one of its overtones whistles. They mix. Without any of them the output is the same to the last sample as before there was sugar.
//   messages: { shake }, { clock: { s, t, dur } } = when step s is, and how long a step is, { tune: { hz, third, notes } } = what the bar and the squeaks are tuned to
// Feedback only in moon's line (what droops, sways and is said again are plain delays): under 1, through a tanh. Elsewhere none; states that are not finite are reset (one NaN would silence it for good).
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
// the mouth of a little one: two resonances
class Mouth {
  constructor() { this.s = [0, 0, 0, 0]; }
  step(x, f1, f2, k) {
    const s = this.s; let o = 0;
    for (let j = 0; j < 4; j += 2) { const g = Math.tan(Math.PI * Math.min(0.4, (j ? f2 : f1) / sampleRate)), v1 = (s[j] + g * (x - s[j + 1])) / (1 + g * (g + k)), v2 = s[j + 1] + g * v1; s[j] = 2 * v1 - s[j]; s[j + 1] = 2 * v2 - s[j + 1]; o += v1 * k * (j ? 0.6 : 1); }
    return o;
  }
}
const KIDS = [[3, 1.5, 1, -0.8, 0.95], [6, 2, 1, 0.8, 0.75], [10, 1.25, 0, -0.3, 0.55]];      // the little ones: how many 16ths later, how small a mouth, an octave up, side, how loud (the picture knows the first number too: bodies/slime.js)
const GALLOP = [1, 0, 0.6, 0.75];      // one, and a two
const TRIM = { street: -1.6, burnt: -5, sea: 2.4, violet: -3.4, steppe: -2.5 };      // dB, so that each is as loud as without it (measured)
const line = secs => new Float32Array(Math.ceil(sampleRate * secs));
const read = (l, r) => { const N = l.length, k = Math.floor(r), f = r - k; return l[k % N] * (1 - f) + l[(k + 1) % N] * f; };
const per = c => 1 - (1 - c) ** (48000 / sampleRate);      // a filter's step, the same at every sample rate
const REST = 0.33;               // where it sits when nothing moves it: between o and a

class Slime extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'mix', defaultValue: 0.6, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'size', defaultValue: 0.5, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'goo', defaultValue: 0.5, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      { name: 'wobble', defaultValue: 0.6, minValue: 0, maxValue: 1, automationRate: 'k-rate' },
      ...['moon', 'iron', 'pink', 'street', 'burnt', 'sea', 'violet', 'steppe'].map(name => ({ name, defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' })),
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
    this.clock = { s: 0, t: 0, dur: 0.15 }; this.seed = 7; this.pre = new Float32Array(128); this.post = [new Float32Array(128), new Float32Array(128)]; this.lag = new Float32Array(128); this.fresh();
    this.tune = { hz: 110, third: 1.2, notes: [1, 1.2, 1.5, 1.8] };
    this.port.onmessage = e => { if (e.data === 'stop') this.alive = false; else if (e.data.clock) this.clock = e.data.clock; else if (e.data.tune) this.tune = e.data.tune; else if (e.data.shake > 0) this.shake = Math.min(1, e.data.shake); };
  }
  process(inputs, outputs, P) {
    const inp = inputs[0], out = outputs[0], n = out[0].length, L = inp[0], R = inp[1] ?? inp[0];
    this.blocks++;
    const mix = P.mix[0], size = P.size[0], goo = P.goo[0], wob = P.wobble[0], dt = n / sampleRate;
    const some = v => (v < 1e-3 ? 0 : v), moon = some(P.moon[0]), iron = some(P.iron[0]), pink = some(P.pink[0]);
    const street = some(P.street[0]), burnt = some(P.burnt[0]), sea = some(P.sea[0]), violet = some(P.violet[0]), steppe = some(P.steppe[0]), any = street + burnt + sea + violet + steppe > 0;
    // where the rack is, in 16ths, and sea's wave: two bars, it draws back fast and comes in slowly
    const beat = this.clock.s + (currentTime - this.clock.t) / this.clock.dur; this.wave += ((sea ? 0.5 - 0.5 * Math.cos(2 * Math.PI * (((beat / 32) % 1 + 1) % 1) ** 0.62) : 0.5) - this.wave) * Math.min(1, dt * 25); const wave = this.wave;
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
    const hz0 = 2.2 + (1 - size) * 4.5, hz = hz0 * 0.16 ** moon * 0.42 ** iron * 2.5 ** pink * 0.45 ** burnt * 0.6 ** sea * 1.5 ** street, w = 2 * Math.PI * hz, z = (0.09 + 0.12 * (1 - wob)) * (1 + 2.2 * moon - 0.4 * pink + 2.5 * burnt);
    const bias = Math.min(0.6, this.lows * 6) * wob * (1 - moon) + iron * 0.1 - moon * 0.2 + moon * 0.5 * Math.sin(this.time * 0.9) + sea * (wave - 0.5) * 1.3;
    if (peak > 0.015 && peak > this.slow * (2.2 - 0.6 * pink) && this.wait <= 0) {
      const force = Math.min(1, peak * 3) * (0.3 + 1.7 * wob);
      this.v += force * 9 * (hz / hz0) * (1 + 0.9 * pink + 0.7 * iron - 0.1 * moon);      // squashed by the hit (x goes up: wider)
      if (iron) for (let j = 0; j < RING.length; j++) { const q = this.ring[j]; q.a += (RING[j][2] * force - q.a * 0.3) * iron; }
      if (pink && this.nth++ % 2 === 0) this.squeak = { t: 0, f: this.tune.hz * 8 * this.tune.notes[(this.nth * 7 >> 1) % 4], a: force * pink, p: 0 };
      if (burnt) { this.sagTo = Math.min(0.03, this.sagTo + 0.005 * force * burnt); for (let j = 1 + Math.floor(this.rnd() * 3 * Math.min(1, 0.5 + force)); j; j--) this.plan.push([this.time + 0.05 + this.rnd() * 0.55, force * burnt * (0.5 + 0.5 * this.rnd())]); }
      if (steppe && ++this.turn % 3 === 0) { const L = this.tune.third > 1.22 ? [6, 8, 9, 10, 12, 10, 9] : [6, 8, 9, 12, 9, 8, 12], k = L[Math.floor(this.rnd() * 7)]; this.whistle.n = k !== this.whistle.n ? k : k === 8 ? 9 : 8; }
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
    if (any) this.brew(n, L, R, { street, burnt, sea, violet, steppe, beat, wave }); else if (this.used) this.fresh();
    const open = 1 - Math.exp(-2 * Math.PI * 260 * 26 ** wave / sampleRate), warm = per(0.36), swell = 0.75 + 0.5 * wave;
    const sweet = any || moon + iron + pink > 0 || this.tail > 0, trim = sweet ? 10 ** ((-1.1 * moon * moon - 0.7 * iron * iron - 0.2 * pink * pink + (any ? street ** 2 * TRIM.street + burnt ** 2 * TRIM.burnt + sea ** 2 * TRIM.sea + violet ** 2 * TRIM.violet + steppe ** 2 * TRIM.steppe : 0)) / 20) : 1;      // as loud as without (measured)
    if (sweet) this.sing(n, iron);
    // iron feeds on lows: on a lot of them it would get far louder than what went in, so it is held to 3 dB more
    const tame = iron ? Math.min(1, 1.41 * Math.sqrt((this.bare + 1e-7) / (this.fat + 1e-7))) : 1; this.tame = (this.tame ?? 1) + (tame - (this.tame ?? 1)) * Math.min(1, dt * 6); let bare = 0, fat = 0;
    for (let c = 0; c < out.length; c++) {
      const x = c ? R : L, o = out[c], st = this.f[c] ?? (this.f[c] = [0, 0, 0, 0, 0, 0]);
      for (let i = 0; i < n; i++) {
        const v0 = x ? x[i] : 0, vin = any ? v0 + this.pre[i] : v0;
        let wet = 0;
        for (let j = 0; j < 3; j++) {
          const [g, a1, amp] = coef[j], ic1 = st[j * 2], ic2 = st[j * 2 + 1];
          const v1 = a1 * (ic1 + g * (vin - ic2)), v2 = ic2 + g * v1;
          st[j * 2] = 2 * v1 - ic1; st[j * 2 + 1] = 2 * v2 - ic2;
          wet += v1 * kq * amp;                          // band-pass, as loud at its peak as what goes in
        }
        wet *= make;
        if (!sweet) wet = Math.tanh(wet * 1.4) / 1.4;
        else {
          const hard = 1.4 + 3.2 * iron, plain = Math.tanh(wet * 1.4) / 1.4; bare += plain * plain; wet = Math.tanh(wet * hard + 0.25 * iron) / hard ** 0.75 * 1.4 ** -0.25;
          if (iron) { this.dc[c] += (wet - this.dc[c]) * 0.002; wet -= this.dc[c] * Math.min(1, iron * 10); this.sub[c] += (v0 - this.sub[c]) * 0.022; wet += Math.tanh(this.sub[c] * 2.4) * 0.6 * iron; fat += wet * wet; wet *= 1 - iron + iron * this.tame; }
          wet += this.extra[i];
          if (any) {
            wet += this.post[c][i];
            if (burnt) {      // thick: it lags behind and droops, and it is warm
              const l = this.goo[c], w = (this.gp + i) % l.length, a = this.warm; l[w] = wet; const y = read(l, w - 2 - this.lag[i] * sampleRate + l.length);
              a[c] += (Math.tanh(y * (1 + 2.2 * burnt) + 0.2 * burnt) - Math.tanh(0.2 * burnt) - a[c]) * warm; a[c + 2] += (a[c] - a[c + 2]) * warm; wet = wet * (1 - burnt) + (y * 0.15 + a[c + 2] * 0.8) * burnt;
            }
            if (sea) {      // under water in the trough, open on the crest; the two sides sway against each other
              const l = this.sway[c], w = (this.sp + i) % l.length, a = this.deep; l[w] = wet; let y = wet * 0.5;
              for (let q = 0; q < 2; q++) y += 0.42 * read(l, w - (0.012 + 0.0042 * Math.sin((this.time + i / sampleRate) * (2.1 + q * 0.9) + c * 2.4 + q * 2)) * sampleRate + l.length);
              a[c] += (y - a[c]) * open; a[c + 2] += (a[c] - a[c + 2]) * open; wet = wet * (1 - sea) + a[c + 2] * swell * sea;
            }
          }
          if (this.tail || moon) wet = this.rise(c, i, wet, moon);
          wet *= trim;
        }
        o[i] = v0 * (1 - mix) + wet * mix;
      }
      for (let j = 0; j < 6; j++) if (!Number.isFinite(st[j])) st.fill(0);
    }
    if (iron) { const e = Math.min(1, dt * 3); this.bare += (bare / n / 2 - this.bare) * e; this.fat += (fat / n / 2 - this.fat) * e; if (!Number.isFinite(this.fat + this.bare + this.tame)) { this.bare = this.fat = 0; this.tame = 1; } }
    if (any) { this.gp = (this.gp + n) % this.goo[0].length; this.sp = (this.sp + n) % this.sway[0].length; }
    if (moon) this.tail = sampleRate * 8;
    if (this.tail) { this.at = (this.at + n) % this.line[0].length; if (!moon && (this.tail = Math.max(0, this.tail - n)) === 0) { for (const l of [...this.line, ...this.up.map(u => u.b)]) l.fill(0); this.lpf.fill(0); this.hpf.fill(0); } }
    for (const st of [this.lpf, this.hpf, this.sub, this.dc, ...(any ? [this.warm, this.deep, ...this.kids.map(q => q.m.s)] : [])]) if (!Number.isFinite(st[0] + st[1] + (st[2] ?? 0) + (st[3] ?? 0))) st.fill(0);
    if (any && !Number.isFinite(this.env + this.bellows + this.breath)) this.env = this.bellows = this.breath = 0;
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
  // chance, the same every time
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  // everything the five from the other places need, empty: also when the last of it has worn off, or old sound would come back with the next cube
  fresh() {
    this.used = false; this.wave = 0.5; this.env = 0;
    this.past = line(2.5); this.pastX = new Float32Array(2048); this.wp = 0; this.kids = KIDS.map(() => ({ up: new Up(), m: new Mouth(), late: 0 }));
    this.goo = [line(0.2), line(0.2)]; this.gp = 0; this.sag = this.sagTo = 0; this.warm = [0, 0, 0, 0]; this.bubbles = []; this.plan = [];
    this.sway = [line(0.1), line(0.1)]; this.sp = 0; this.deep = [0, 0, 0, 0]; this.foam = [0, 0, 0, 0];
    this.reeds = [0, 1, 2, 3].map(() => ({ f: 0, p: [0, 0.33, 0.66] })); this.bellows = 0; this.drone = { f: 0, p: 0 }; this.whistle = { f: 0, p: 0, n: 8, v: 0 }; this.gate = 0; this.breath = 0; this.turn = 0;
  }
  // `pre` goes into the goo with the sound, `post` comes out beside it, `lag` = how far burnt hangs back
  brew(n, L, R, { street, burnt, sea, violet, steppe, beat, wave }) {
    const { pre, post: [l, r], tune, past, pastX: X } = this, tau = 2 * Math.PI, dt = 1 / sampleRate, N = past.length, late = [];
    this.used = true; pre.fill(0); l.fill(0); r.fill(0); X[this.blocks % X.length] = this.x;
    if (street) KIDS.forEach(([steps], k) => {      // a new tempo: they slide there
      const q = this.kids[k]; let d = steps * this.clock.dur; while (d > 2.3) d /= 2;
      const was = q.late || d; q.late = was + (d - was) * Math.min(1, n * dt * 5); late.push([was, (q.late - was) / n]);
    });
    if (burnt) this.plan = this.plan.filter(([at, a]) => { if (at > this.time) return true; if (this.bubbles.length < 6) this.bubbles.push({ t: 0, p: 0, a, f: tune.hz * 4 * tune.notes[Math.floor(this.rnd() * 4)] * (this.rnd() < 0.4 ? 2 : 1), side: this.rnd() * 1.4 - 0.7 }); return false; });
    const six = ((beat % 4) + 4) % 4, at = Math.floor(six), beaten = GALLOP[at] * Math.exp(-(six - at) * 1.1);
    const up = per(0.004), down = per(0.00012), hiss = per(0.5), thin = per(0.09), gate = per(0.008), crest = wave ** 5;
    for (let i = 0; i < n; i++) {
      const m = L ? (L[i] + R[i]) * 0.5 : 0, a = Math.abs(m); this.env += (a - this.env) * (a > this.env ? up : down); const e = Math.min(0.5, this.env);
      past[this.wp] = m;
      if (street) for (let k = 0; k < KIDS.length; k++) {      // each says it with a mouth of its own, shaped as the big one's was then
        const [, small, high, side, loud] = KIDS[k], q = this.kids[k], d = (late[k][0] + late[k][1] * i - (high ? 0.05 : 0)) * sampleRate; let y = read(past, this.wp - d + N); if (high) y = q.up.step(y);
        const v = Math.max(0, Math.min(1, 0.4 + 0.8 * X[(this.blocks - Math.round(d / 128) + X.length * 4) % X.length])); y = Math.tanh(q.m.step(y, (330 + 520 * v) * small, (900 + 1500 * v) * small, 0.13) * 9) * loud * 0.8 * street;
        l[i] += y * Math.sqrt(0.5 - side * 0.5); r[i] += y * Math.sqrt(0.5 + side * 0.5);
      }
      this.wp = (this.wp + 1) % N;
      if (burnt || this.sag > 1e-6) {
        this.sagTo -= this.sagTo * 1.9 * dt; this.sag += (this.sagTo - this.sag) * 9 * dt; this.lag[i] = this.sag;
        for (const b of this.bubbles) { const u = b.t / 0.11; if (u >= 1) continue; b.p = (b.p + b.f * (0.55 + 0.45 * u ** 0.6) * dt) % 1; b.t += dt; const y = Math.sin(tau * b.p) * Math.min(1, u * 14) * (1 - u) ** 1.6 * b.a * 0.16; l[i] += y * (0.6 - 0.4 * b.side); r[i] += y * (0.6 + 0.4 * b.side); }
      }
      if (sea) for (let c = 0; c < 2; c++) {      // foam on the crest
        const w = this.foam; w[c] += (this.rnd() * 2 - 1 - w[c]) * hiss; w[c + 2] += (w[c] - w[c + 2]) * thin; (c ? r : l)[i] += (w[c] - w[c + 2]) * crest * (0.012 + e * 0.2) * sea * (c ? 0.6 + 0.4 * wave : 1);
      }
      if (violet) {      // three reeds to a note, a little apart
        let y = 0; this.bellows += (e - this.bellows) * (e > this.bellows ? 22 : 5) * dt;
        for (let k = 0; k < 4; k++) {
          const q = this.reeds[k], f = tune.hz * (k ? 4 : 2) * tune.notes[k]; q.f = q.f ? q.f + (f - q.f) * 40 * dt : f;
          for (let j = 0; j < 3; j++) { const inc = q.f * (j ? j > 1 ? 0.995 : 1.0055 : 1) * dt; let p = q.p[j] + inc; if (p >= 1) p -= 1; q.p[j] = p; let w = 2 * p - 1; if (p < inc) { const u = p / inc; w -= 2 * u - u * u - 1; } else if (p > 1 - inc) { const u = (p - 1) / inc; w -= u * u + 2 * u + 1; } y += w * (j ? 0.7 : 1); }
        }
        y *= this.bellows * violet * 0.15; pre[i] += y * 1.1; l[i] += y * 0.12; r[i] += y * 0.12;
      }
      if (steppe) {      // the voice goes through the goo, its whistle beside it
        const d = this.drone, h = this.whistle, f = tune.hz * 2; d.f = d.f ? d.f + (f - d.f) * 30 * dt : f; d.p = (d.p + d.f * dt) % 1;
        const loud = Math.min(1, e * 6); this.gate += (0.06 + 0.94 * beaten - this.gate) * gate; this.breath += (loud - this.breath) * (loud > this.breath ? 12 : 1.6) * dt;
        const buzz = (Math.exp(-d.p * 9) - 0.111) * this.breath * this.gate * steppe, to = d.f * h.n; pre[i] += buzz * 0.6;
        h.v = (h.v + 5.3 * dt) % 1; h.f = h.f ? h.f + (to - h.f) * 16 * dt : to; h.p = (h.p + h.f * (1 + 0.006 * Math.sin(tau * h.v)) * dt) % 1;
        const w = (Math.sin(tau * h.p) + 0.12 * Math.sin(2 * tau * h.p)) * this.breath * (0.7 + 0.3 * this.gate) * 0.085 * steppe; l[i] += w * 0.9 + buzz * 0.05; r[i] += w + buzz * 0.05;
      }
    }
    if (this.bubbles.length) this.bubbles = this.bubbles.filter(b => b.t < 0.11);
  }
  // moon: what comes out goes round a line, an octave higher each time
  rise(c, i, wet, moon) {
    const l = this.line[c], N = l.length, at = (this.at + i) % N, old = l[(at - Math.round(sampleRate * (c ? 0.45 : 0.3)) + N) % N], hi = this.up[c].step(old);
    this.lpf[c] += (hi * 0.75 + old * 0.35 - this.lpf[c]) * 0.38; this.hpf[c] += (this.lpf[c] - this.hpf[c]) * 0.04;
    const e = Math.tanh(this.lpf[c] - this.hpf[c]); l[at] = wet * moon * 0.8 + e * 0.72; return wet * (1 - 0.35 * moon) + e * 1.15;
  }
}
registerProcessor('hb-slime', Slime);
