// ACCOMPANIST: listens to a voice and plays along with it. Ear and players sit in one worklet, so nothing waits for the page.
// The EAR finds the low note (autocorrelation, 100 times a second), then how strong each of its overtones is. In throat singing one of them
// stands far out of its neighbours: the whistle. The low note held longest is the GROUND everything is tuned to; the melody is an overtone of it,
// or, when somebody just sings, the sung note itself.
// The players: FIDDLE (two bowed strings: the ground, and the melody lower down), HARP (a jaw harp, its twang on the whistled overtone),
// STRINGS (twelve that nobody plays: tuned to overtones 5 to 16, the voice itself makes them ring), DRUM (a big loose skin with jingles).
// Harp and drum only ever play on the rack's 16ths (`beat`), what they play is decided when the step sounds. Nothing here feeds back into the ear.
// Messages: { set: { sens, energy, follow, tune (1: to the rack), home, fiddle, harp, strings, drum, on } } · { beat: { at, s } } · { pluck: 0..11 } (a string by hand) · 'hush' · 'stop'
// Made with processorOptions { set, beats } (for measuring offline, where messages come too late).
// It reports about 30 times a second what it hears and does (tell() below), and right away { note: hz or 0, at } when the melody moves.
const TAU = 2 * Math.PI, DEC = 4, SIZE = 2048, TOP = 20, NS = 12, FIRST = 5, SAFE = [5, 6, 8, 9, 10, 12, 16];
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), fold = (hz, low) => { while (hz >= low * 2) hz /= 2; while (hz < low) hz *= 2; return hz; };
const dice = i => { const x = Math.sin(i * 127.1 + 3.3) * 43758.5453; return x - Math.floor(x); };
// rhythms: a loudness per 16th, from calm to wild
const HARP = [[1, 0, 0, 0, 0, 0, .55, 0, .85, 0, 0, 0, 0, 0, .5, 0], [1, 0, 0, .5, .8, 0, .55, 0, .9, 0, 0, .5, .8, 0, .6, .4], [1, 0, .6, .7, .85, 0, .6, .7, .95, 0, .6, .7, .85, .4, .6, .7]];
const DRUM = [[1, 0, 0, .5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 0, 0, .5, 0, 0, 0, 0, .8, 0, 0, .45, 0, 0, 0, 0], [1, 0, 0, 0, .5, 0, .6, 0, .85, 0, 0, 0, .5, 0, .6, .4], [1, 0, .5, .65, .8, 0, .5, .65, .95, 0, .5, .65, .8, 0, .55, .75]];

class Band2 { // a two-pole filter: low and band outputs
  constructor(hz, q) { this.a = this.b = 0; this.tune(hz, q); }
  tune(hz, q) { this.g = Math.tan(Math.PI * Math.min(0.45, hz / sampleRate)); this.k = 1 / q; this.d = 1 / (1 + this.g * (this.g + this.k)); }
  run(x) { const h = (x - (this.g + this.k) * this.a - this.b) * this.d, v = this.g * h + this.a; this.a = v + this.g * h; const l = this.g * v + this.b; this.b = l + this.g * v; this.low = l; return v * this.k; }
}
const saw = (p, d) => { let y = 2 * p - 1; if (p < d) { const t = p / d; y -= t + t - t * t - 1; } else if (p > 1 - d) { const t = (p - 1) / d; y -= t * t + t + t + 1; } return y; };

class Bow { constructor() { this.p = 0; this.hz = 110; this.goal = 110; this.amp = 0; this.want = 0; this.held = 0; this.drift = 0; this.turn = 0; } }

class Accompany extends AudioWorkletProcessor {
  constructor({ processorOptions = {} } = {}) {
    super();
    this.k = { sens: .5, energy: .5, follow: .7, tune: 0, home: 110, fiddle: .7, harp: .7, strings: .7, drum: .7, on: 1, ...processorOptions.set };
    this.v = { fiddle: 0, harp: 0, strings: 0, drum: 0 };                    // the levels, smoothed
    this.at = 0; this.seed = 7; this.q = [];
    // the ear
    this.aa = [new Band2(4000, .54), new Band2(4000, 1.3)]; this.dc = new Band2(45, .7); this.lpd = [0, 0];
    this.raw = new Float32Array(SIZE); this.low = new Float32Array(SIZE); this.w = 0; this.skip = 0; this.hop = 0; this.rate = sampleRate / DEC;
    this.HOP = Math.round(this.rate / 100); this.HN = Math.round(this.rate * .06); this.hann = Float32Array.from({ length: this.HN }, (_, i) => .5 - .5 * Math.cos(TAU * (i + .5) / this.HN));
    this.db = new Float32Array(TOP + 1).fill(-90); this.harm = new Float32Array(TOP + 1);
    this.level = 0; this.floor = 1e-4; this.ref = .03; this.f0 = 0; this.last = 0; this.clear = 0; this.voiced = false; this.sung = 0; this.quiet = 99; this.loud = 0; this.push = 0;
    this.ground = 0; this.cand = 0; this.candFor = 0; this.n = 0; this.nCand = 0; this.nFor = 0; this.nLost = 0; this.mel = 0; this.said = 0; this.score = 0;
    this.warm = 0; this.phrase = []; this.answer = null; this.answered = true; this.G = 0; this.D = 4;
    // the players
    this.lo = new Bow(); this.hi = new Bow(); this.body = [[235, 3.5, .8], [410, 4.5, 1], [760, 4, .75], [1300, 3.5, .5], [2700, 2, .22]].map(([f, q, g]) => ({ f: new Band2(f, q), g })); this.hair = new Band2(2100, 1.1); this.soft = new Band2(2600, .6);
    this.j = { p: 0, hz: 80, e: 0, t: 9, goal: 800, res: 800, force: 0 }; this.jr = [new Band2(800, 13), new Band2(1700, 7)]; this.jb = new Band2(260, 1);
    this.str = Array.from({ length: NS }, () => ({ b: new Float32Array(2400), w: 0, len: 200, goal: 200, lp: 0, g: .998, env: 0, burst: 0, force: 0 }));
    this.modes = [[1, .6, 1], [1.59, .32, .6], [2.14, .22, .45], [2.65, .15, .3], [3.6, .09, .22]].map(([r, d, g]) => ({ r, k: Math.exp(-1 / (d * sampleRate)), g, p: 0, a: 0 })); this.dt = 9; this.dhz = 62; this.stick = 0; this.sf = new Band2(900, .8);
    this.jing = [3150, 4720, 6240, 7900].map(f => new Band2(f, 45)); this.jing.t = 0; this.jing.e = 0;
    this.heard = { fiddle: 0, harp: 0, strings: 0, drum: 0 }; this.count = 0;
    this.port.onmessage = ({ data: m }) => {
      if (m === 'stop') this.dead = true;
      else if (m === 'hush') { this.warm = 0; this.voiced = false; this.quiet = 99; this.q = []; this.answer = null; this.lo.want = this.hi.want = 0; }
      else if (m.set) Object.assign(this.k, m.set);
      else if (m.beat) this.q.push(m.beat);
      else if (m.pluck !== undefined) { if (!this.G) { this.G = this.k.home; this.D = 4; this.tuneStrings(); } this.pluck(m.pluck, .7); }
    };
    this.q.push(...processorOptions.beats ?? []);
  }
  noise() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }

  // ---------- the ear ----------
  hear() {
    const R = this.rate, b = this.low, M = SIZE - 1, dt = this.HOP / R, W = Math.round(R * .046) & ~1, lo = Math.floor(R / 430), hi = Math.ceil(R / 48), from = this.w - W - hi - 4 + SIZE * 2;
    let e = 0; for (let i = 1; i <= W; i++) { const x = this.raw[(this.w - i + SIZE) & M]; e += x * x; } this.level = Math.sqrt(e / W);
    this.floor = this.level < this.floor ? this.floor + (this.level - this.floor) * .1 : Math.min(this.floor * 1.0035, .02);
    const gate = Math.max(10 ** (-(28 + 40 * this.k.sens) / 20), Math.min(this.floor * 2.2, .03));
    let f = 0; this.clear = 0;
    if (this.level > gate * (this.voiced ? .6 : 1)) {
      // how alike the sound is to itself, a little later: the first lag that's nearly the best is one round of the voice
      const like = (lag, hop) => { let r = 0, m = 1e-12; for (let i = 0; i < W; i += hop) { const x = b[(from + i) & M], y = b[(from + i + lag) & M]; r += x * y; m += x * x + y * y; } return 2 * r / m; };
      const c = this.like ??= new Float32Array(400); let best = 0, was = 1, down = false;
      for (let l = lo - 2; l <= hi + 2; l += 2) { const v = c[l >> 1] = like(l, 2); if (v < 0) down = true; if (down && v > best) best = v; }
      if (!down) for (let l = lo; l <= hi; l += 2) best = Math.max(best, l > R / 300 ? c[l >> 1] : 0);
      if (best > .72) for (let l = lo; l <= hi; l += 2) { const v = c[l >> 1]; if (v > best * .92 && v >= c[(l >> 1) - 1] && v >= c[(l >> 1) + 1]) { was = l; break; } }
      if (was > 1) {
        let l = was, v = -1; for (let q = was - 2; q <= was + 2; q++) { const x = like(q, 1); if (x > v) { v = x; l = q; } }
        const a = like(l - 1, 1), z = like(l + 1, 1), off = (a - z) / (2 * (a - 2 * v + z) || 1); f = R / (l + clamp(off, -1, 1)); this.clear = v;
      }
    }
    const same = f && this.last && Math.abs(Math.log2(f / this.last)) < .045; this.last = f;
    if (f && (same || !this.voiced)) this.f0 = f;
    const on = f > 0 && (same || this.voiced);
    if (on) { this.miss = 0; if (!this.voiced && this.quiet > .25) { this.phrase = []; this.answered = false; this.sung = 0; } this.voiced = true; this.sung += dt; this.quiet = 0; }
    else if (this.voiced && (this.miss = (this.miss ?? 0) + dt) > .07) this.voiced = false;
    if (!this.voiced) this.quiet += dt;
    if (this.voiced) { this.ref = Math.max(gate, this.level > this.ref ? this.ref + (this.level - this.ref) * .06 : this.ref * .9992); }
    this.loud += ((this.voiced ? clamp(1 + Math.log10(this.level / this.ref) * 1.1) : 0) - this.loud) * .12;
    this.push += ((this.voiced ? this.loud : this.push * .9) - this.push) * .012;
    if (f && this.voiced) this.overtones(f); else this.harm.forEach((h, i, a) => { a[i] = h * .85; });
    this.think(dt, on ? f : 0);
  }
  overtones(f) {
    const { raw, hann, HN, db } = this, M = SIZE - 1, from = this.w - HN + SIZE; let top = -90;
    for (let n = 1; n <= TOP; n++) {
      if (n * f > 4100) { db[n] = -90; continue; }
      const w = TAU * n * f / this.rate, c = Math.cos(w), s = Math.sin(w); let x = 1, y = 0, re = 0, im = 0;
      for (let i = 0; i < HN; i++) { const v = raw[(from + i) & M] * hann[i]; re += v * x; im += v * y; const q = x * c - y * s; y = x * s + y * c; x = q; }
      const d = 20 * Math.log10(4 / HN * Math.hypot(re, im) + 1e-6); db[n] = d; if (d > top) top = d;
    }
    for (let n = 1; n <= TOP; n++) this.harm[n] += (clamp((db[n] - top + 42) / 42) - this.harm[n]) * .35;
    // the whistle: one overtone far above its neighbours
    let best = 0, won = 0;
    for (let n = 5; n < TOP - 1; n++) {
      if (n * f < 420 || n * f > 3700 || db[n] < top - 26) continue;
      const s = db[n] - .6 * Math.max(db[n - 1], db[n + 1]) - .2 * (db[n - 2] + db[n + 2]) + (n === this.n ? 2 : 0);
      if (s > best) { best = s; won = n; }
    }
    this.score = best; if (best < (this.n ? 6 : 9)) won = 0;
    if (won === this.n) { this.nFor = 0; this.nLost = 0; }
    else if (won === this.nCand) { this.nFor++; if (this.nFor >= (won ? 3 : 12)) { this.n = won; this.nFor = 0; } }
    else { this.nCand = won; this.nFor = 0; }
  }
  // what the band makes of it
  think(dt, f) {
    const { k } = this, near = (a, b) => Math.abs(1200 * Math.log2(a / b)), wait = !this.ground || this.quiet > 4 ? .12 : .55 + 1.1 * (1 - k.follow);
    if (f) {
      if (this.ground && near(f, this.ground) < 70) { this.ground *= (f / this.ground) ** .03; this.candFor = 0; }
      else if (this.cand && near(f, this.cand) < 60) { this.cand *= (f / this.cand) ** .2; if ((this.candFor += dt) > (this.warm < .03 ? .12 : wait)) { this.ground = this.cand; this.candFor = 0; } }
      else { this.cand = f; this.candFor = 0; }
      this.warm = Math.min(1, this.warm + dt / (13 - 9 * k.energy)); this.answer = null;
    } else {
      if (this.quiet > 2.6) this.warm = Math.max(0, this.warm - dt / 5);
      if (!this.voiced) this.n = 0;
    }
    if (!this.ground) return;
    const snap = hz => (k.tune ? k.home * 2 ** (Math.round(12 * Math.log2(hz / k.home)) / 12) : hz);
    this.G = snap(this.ground); this.D = 8 * this.G / fold(8 * this.G, 230);
    let m = 0; if (this.voiced) m = this.n ? this.n * this.G / this.D : f && near(f, this.ground) > 90 ? snap(f > 480 ? f / 2 : f) : f ? 0 : this.mel;
    if (m !== this.mel && !(m && this.mel && near(m, this.mel) < (this.n ? 20 : 45))) {
      this.mel = m; const p = this.phrase.at(-1), now = this.at / sampleRate; if (p && !p.end) p.end = now;
      if (m) { this.phrase.push({ hz: m, from: now }); if (this.phrase.length > 24) this.phrase.shift(); if (this.n >= FIRST && this.n < FIRST + NS) this.pluck(this.n - FIRST, .5); this.pick = null; }
      if (m !== this.said) { this.said = m; this.port.postMessage({ note: m, at: now, loud: .45 + .55 * this.loud }); }
    }
    this.tuneStrings(); this.bows();
  }
  // where the two bows want to be
  bows() {
    const { k, lo, hi, G } = this, up = clamp((this.warm * (13 - 9 * k.energy) - .25) / .8), sing = this.voiced ? .45 + .55 * this.loud : this.quiet < 2.6 ? .5 : 0;
    lo.goal = fold(G, 64); lo.want = up * sing;
    if (this.answer) { hi.goal = this.answer.hz; hi.want = .8; hi.glide = .05; return; }
    if (this.mel) {
      // sticking close it plays what you sing; left free it often takes a lower overtone that goes with it
      if (this.pick?.of !== this.mel) { const lower = SAFE.filter(n => n < this.n).at(-1); this.pick = { of: this.mel, hz: this.n && lower && dice(this.phrase.length + Math.round(this.mel)) < (.62 - k.follow) * 1.5 ? lower * G / this.D : this.mel }; }
      hi.goal = this.pick.hz; hi.want = up * sing * .95;
    } else { hi.goal = 8 * G / this.D; hi.want = up * sing * .4; }
    hi.glide = .03 + .22 * (1 - k.follow) ** 2;
  }
  tuneStrings() {
    if (this.strG && Math.abs(this.G / this.strG - 1) < .0006) return; this.strG = this.G;
    const half = this.G > 75 ? 2 : 1;
    this.str.forEach((s, i) => { const hz = (i + FIRST) * this.G / half; s.hz = hz; s.goal = Math.min(2300, sampleRate / hz - .12 / .88); s.g = 10 ** (-3 / (8 * hz)); if (!s.set) { s.set = true; s.len = s.goal; } });
  }
  pluck(i, force) { const s = this.str[i]; if (!s.set) return; s.burst = Math.round(s.goal * .9); s.from = s.burst; s.force = force; }

  // ---------- a step of the rack ----------
  beat({ s }) {
    const { k } = this, e = clamp(this.warm * (.35 + .75 * k.energy) + this.push * .3 * this.warm), i = s % 16, alive = this.warm > .02;
    if (!this.voiced && this.quiet > .22 && this.quiet < 2.6 && !this.answered && !(s % 2)) this.reply();
    else if (this.answer && !(s % 2)) this.reply();
    if (!alive) return;
    if (this.warm > .14) {
      const P = HARP[e < .38 ? 0 : e < .72 ? 1 : 2]; let f = P[i];
      if (!f && e > .5 && dice(s) < .08) f = .35;
      if (f) { const j = this.j; j.force = f * (.55 + .45 * clamp(this.warm * 2)); j.t = 0; j.hz = fold(this.G, 58); j.goal = this.n ? this.n * this.G : this.G * [6, 8, 9, 8, 10, 9, 8, 6][(s >> 1) % 8 ^ (dice(s >> 4) > .6 ? 1 : 0)]; if (j.goal > 3200) j.goal /= 2; j.res = j.goal * (i % 4 ? .8 : 1.25); }
    }
    if (this.warm > .3) {
      const f = DRUM[e < .42 ? 0 : e < .58 ? 1 : e < .8 ? 2 : 3][i]; if (f) this.hit(f * (.6 + .4 * clamp(this.push * 1.3)) * clamp((this.warm - .22) * 3), s);
    }
  }
  hit(f, s) { this.dhz = fold(this.G, 46); this.dt = 0; this.stick = f; for (const m of this.modes) { m.a = Math.min(1.4, m.a * .4 + f * m.g * (m.r > 2 ? f : 1)); m.p = 0; } this.jing.t = Math.round(sampleRate * .018); this.jing.f = f * (.4 + .6 * dice(s + 9)); }
  // you breathe: the fiddle says your last few notes back, on the beat
  reply() {
    if (!this.answer) {
      const all = this.phrase.filter(p => (p.end ?? p.from + .3) - p.from > .09).slice(-5); this.answered = true;
      if (this.sung < 1.2 || all.length < 2) return;
      this.answer = { list: all.map(p => p.hz), i: -1 };
    }
    const a = this.answer; if (++a.i >= a.list.length + 1) { this.answer = null; return; }
    a.hz = a.list[Math.min(a.i, a.list.length - 1)]; this.hi.turn = 1;
  }

  // ---------- one sample of everything ----------
  bow(b, dt, vib) {
    if (b.want > .01 && b.amp < .003) b.hz = b.goal;
    b.amp += (b.want - b.amp) * (b.want > b.amp ? dt / .13 : dt / .32); if (b.amp < 1e-5) return 0;
    b.hz *= 1 + Math.log(b.goal / b.hz) * Math.min(1, dt / (b.glide ?? .09)); b.held = Math.abs(b.goal / b.hz - 1) < .01 ? b.held + dt : 0;
    b.drift += (this.noise() * .06 - b.drift) * .0006; b.turn *= 1 - dt / .05; b.v = (b.v ?? 0) + dt * 5.3; if (b.v > 1) b.v -= 1;
    const d = b.hz * (1 + b.drift + vib * clamp(b.held * 2 - .4) * Math.sin(TAU * b.v)) / sampleRate; b.p += d; if (b.p >= 1) b.p -= 1;
    // the string catches and slips once a round; the bow's hair rasps as it slips
    return (saw(b.p, d) * .55 + .16 * Math.sin(2 * TAU * b.p) + this.noise() * (b.p < .16 ? .5 : .06)) * b.amp * (1 - .55 * Math.min(1, b.turn));
  }
  process([input], [out]) {
    if (this.dead) return false;
    const L = out[0], R = out[1] ?? out[0], N = L.length, { k, v, j, heard } = this, dt = 1 / sampleRate, iL = input[0], iR = input[1] ?? input[0]; this.at = Math.max(this.at + N, currentFrame); const start = this.at - N;
    const agc = .13 / Math.max(this.ref, .002);
    for (let i = 0; i < N; i++) {
      while (this.q.length && this.q[0].at * sampleRate <= start + i) this.beat(this.q.shift());
      let x = iL ? (iL[i] + iR[i]) * .5 : 0; if (!(x > -8 && x < 8)) x = 0;
      this.dc.run(x); const y = x - this.dc.low; this.aa[0].run(y); this.aa[1].run(this.aa[0].low);
      if (++this.skip >= DEC) { this.skip = 0; const z = this.aa[1].low; this.raw[this.w] = z; const a = .38; this.lpd[0] += (z - this.lpd[0]) * a; this.lpd[1] += (this.lpd[0] - this.lpd[1]) * a; this.low[this.w] = this.lpd[1]; this.w = (this.w + 1) & (SIZE - 1); if (++this.hop >= this.HOP) { this.hop = 0; this.hear(); } }
      for (const q in v) v[q] += (k[q] ** 2 * k.on - v[q]) * .0008;

      // fiddle
      let fd = 0; { const s = this.bow(this.lo, dt, .001) * .9 + this.bow(this.hi, dt, .006); if (s || this.fdl > 1e-6) { this.soft.run(s); const m = this.soft.low; for (const b of this.body) fd += b.f.run(m) * b.g; fd = (fd + m * .16) * .5; this.fdl = Math.abs(fd) + (this.fdl ?? 0) * .999; } }
      // jaw harp: a reed, and the mouth that picks one of its overtones
      let jh = 0; if (j.t < 3) {
        if (!(i & 15)) { j.res += (j.goal - j.res) * .0033 * 5; this.jr[0].tune(j.res, 13); this.jr[1].tune(Math.min(9000, j.res * 2.05), 7); }
        j.t += dt; j.e += ((j.t < .004 ? j.force : 0) - j.e) * (j.t < .004 ? .02 : dt / .42); const d = j.hz * (1 + .012 * Math.exp(-j.t / .03)) * dt; j.p += d; if (j.p >= 1) j.p -= 1;
        const r = (saw(j.p, d) + (j.p < .09 ? 1.5 : -.15)) * j.e; jh = this.jr[0].run(r) * 1.9 + this.jr[1].run(r) * .5 + this.jb.run(r) * .35;
      }
      // the strings that ring along: the voice itself is what sets them off
      let sl = 0, sr = 0; if (this.strG) { const drive = clamp(y * agc, -1, 1) * .006 * (this.voiced ? 1 : .25) + (fd * .001);
        for (let n = 0; n < NS; n++) {
          const s = this.str[n]; s.len += (s.goal - s.len) * .0004; let rp = s.w - s.len; if (rp < 0) rp += 2400; const a = rp | 0, fr = rp - a, z = s.b[a] * (1 - fr) + s.b[a + 1 >= 2400 ? 0 : a + 1] * fr; s.lp = .88 * z + .12 * s.lp;
          let q = s.lp * s.g + drive; if (s.burst > 0) { q += this.noise() * s.force * .16 * Math.sin(Math.PI * s.burst / s.from); s.burst--; }
          q = q > 1 ? 1 : q < -1 ? -1 : q - q * q * q * .08; if (q !== q) { s.b.fill(0); s.lp = 0; q = 0; } s.b[s.w] = q; s.w = s.w + 1 >= 2400 ? 0 : s.w + 1; const m = q < 0 ? -q : q; s.env += (m - s.env) * (m > s.env ? .02 : .00012);
          const p = n / (NS - 1); sl += q * (1 - .75 * p); sr += q * (.25 + .75 * p);
        } }
      // drum
      let dr = 0; if (this.dt < 3) { this.dt += dt; const hz = this.dhz * (1 + .35 * Math.exp(-this.dt / .035)); for (const m of this.modes) { m.p += hz * m.r * dt; if (m.p > 1) m.p -= 1; m.a *= m.k; dr += Math.sin(TAU * m.p) * m.a; } this.stick *= .9985; this.sf.run(this.noise() * this.stick); dr = dr * .55 + this.sf.low * .5; }
      let jg = 0; { const J = this.jing; if (J.t > 0 && --J.t === 0) J.e = J.f; J.e *= .9997; if (J.t || J.e > 1e-5) { const n = this.noise() * J.e * (this.noise() > .55 ? 1 : .1); for (const f of J) jg += f.run(n) * .55; } }

      const a = fd * v.fiddle * 2.5, b = jh * v.harp * 2.3, c = dr * v.drum * .48, z = jg * v.drum * .4; sl *= v.strings * 1.15; sr *= v.strings * 1.15;
      heard.fiddle += Math.abs(a); heard.harp += Math.abs(b); heard.strings += Math.abs(sl + sr); heard.drum += Math.abs(c);
      let l = a * .8 + b * .45 + sl + c * .72 + z * .7, r = a * .5 + b * .8 + sr + c * .72 + z; l = l / (1 + Math.abs(l) * .25); r = r / (1 + Math.abs(r) * .25);
      if (l !== l || r !== r) { l = r = 0; this.reset(); } L[i] = l; if (R !== L) R[i] = r;
    }
    if ((this.count += N) > sampleRate / 30) { this.tell(); this.count = 0; }
    return true;
  }
  reset() { for (const f of [...this.body.map(b => b.f), ...this.jr, this.jb, this.sf, this.soft, ...this.jing]) f.a = f.b = 0; this.fdl = 0; for (const m of this.modes) m.a = 0; this.lo.amp = this.hi.amp = this.j.e = 0; this.lo.hz = this.hi.hz = 110; }
  tell() {
    const { heard } = this, amps = {}; for (const q in heard) { amps[q] = heard[q] / this.count; heard[q] = 0; }
    this.port.postMessage({ voiced: this.voiced, f0: this.f0, ground: this.G, n: this.n, mel: this.mel, loud: this.loud, warm: this.warm, level: this.level, harm: Array.from(this.harm), str: this.str.map(s => s.env), amps, answer: !!this.answer, quiet: this.quiet, hi: this.hi.hz, score: this.score, clear: this.clear, at: this.at / sampleRate });
  }
}
registerProcessor('hb-band', Accompany);
