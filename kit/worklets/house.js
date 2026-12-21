// HOUSE DRUMS' sound: twelve drum circuits made live, sample by sample, the way the old analog drum machines make them, never played back.
// A kick is a sine whose pitch falls fast from a click, the way a struck resonant circuit behaves; hats, ride and crash are six square
// oscillators at unrelated pitches through band and high filters (that metallic shimmer); a clap is a few quick bursts of filtered
// noise and a tail; congas and rim are short resonances; the cowbell is two squares through a narrow band. Every hit drifts a little
// in pitch, length and loudness, as parts do in a real circuit. A closed hat cuts an open one.
// Made with processorOptions { set, hits, sweeps } (hits and sweeps for measuring offline, where messages come too late).
// Messages: { set: { kick (Hz), conga (Hz), tone 0..1, drive 0..1, tail 0..1 } } · { hit: { v (voice), at (context time, s), loud 0..1.3 } }
//   · { sweep: { hp, lp (Hz), at, over (s) } } the whole kit through a high and a low filter, for builds and breaks · 'hush' · 'stop'
const TAU = 2 * Math.PI;
const knee = x => (x > 0.7 ? 0.7 + 0.3 * Math.tanh((x - 0.7) / 0.3) : x < -0.7 ? -0.7 - 0.3 * Math.tanh((-x - 0.7) / 0.3) : x);     // never past 1
const fade = s => Math.exp(-1 / (Math.max(1e-4, s) * sampleRate));       // per sample, to 1/e in s seconds

// a state-variable filter (topology-preserving): flat at q = 0.707, so builds never ring
class SVF {
  constructor(f = 1000, q = 0.707) { this.s1 = 0; this.s2 = 0; this.set(f, q); }
  set(f, q = 0.707) {
    const g = Math.tan(Math.PI * Math.min(Math.max(f, 10), sampleRate * 0.45) / sampleRate);
    this.k = 1 / q; this.a1 = 1 / (1 + g * (g + this.k)); this.a2 = g * this.a1; this.a3 = g * this.a2;
  }
  tick(x) {
    const v3 = x - this.s2, v1 = this.a1 * this.s1 + this.a2 * v3, v2 = this.s2 + this.a2 * this.s1 + this.a3 * v3;
    this.s1 = 2 * v1 - this.s1; this.s2 = 2 * v2 - this.s2;
    this.lp = v2; this.bp = v1; this.hp = x - this.k * v1 - v2;
    return v2;
  }
}

// where each voice sits, left (-1) to right (1); the order of VOICES in devices/house.js
const PAN = [0, 0.05, 0, -0.32, 0.28, 0.3, -0.36, 0.22, -0.44, 0.34, -0.2, 0.26];
const METAL = [205.3, 304.4, 369.6, 522.7, 540, 800];        // six squares with no common pitch

class House extends AudioWorkletProcessor {
  constructor({ processorOptions = {} } = {}) {
    super();
    this.k = { kick: 50, conga: 200, tone: 0.5, drive: 0.3, tail: 0.5 };
    this.v = []; this.q = []; this.sweeps = []; this.at = 0; this.seed = 11;
    this.hp = 20; this.lp = 20000; this.ramp = null;
    this.f = [[new SVF(20), new SVF(20000)], [new SVF(20), new SVF(20000)]];
    this.port.onmessage = ({ data }) => {
      if (data === 'stop') this.dead = true;
      else if (data === 'hush') { this.q = []; for (const v of this.v) v.cut = true; }
      else if (data.set) Object.assign(this.k, data.set);
      else if (data.hit) this.queue(data.hit);
      else if (data.sweep) { this.sweeps.push({ ...data.sweep, frame: data.sweep.at * sampleRate }); this.sweeps.sort((a, b) => a.frame - b.frame); }
    };
    if (processorOptions.set) Object.assign(this.k, processorOptions.set);
    for (const m of processorOptions.hits ?? []) this.queue(m);
    for (const s of processorOptions.sweeps ?? []) this.sweeps.push({ ...s, frame: s.at * sampleRate });
  }
  queue(m) { this.q.push({ ...m, frame: m.at * sampleRate }); this.q.sort((a, b) => a.frame - b.frame); }
  noise() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }
  drift(x) { return 1 + x * this.noise(); }

  // a voice: run() gives its next sample, e its loudness (it's dropped once that is gone)
  make(n, loud) {
    const k = this.k, sr = sampleRate, tone = k.tone, tail = k.tail, N = () => this.noise();
    const sq = (ph) => (ph < 0.5 ? 1 : -1);
    if (n === 0) {                                             // kick
      const f0 = k.kick * this.drift(0.006), dec = fade((0.13 + 0.5 * tail) * this.drift(0.03)), pd = fade(0.016), cd = fade(0.0016);
      const lp = new SVF(2600 + 2400 * tone);
      let ph = 0, pe = 1, e = 1, c = 1;
      return { e: 1, run() {
        const f = f0 * (1 + 2.6 * pe); pe *= pd; ph += TAU * f / sr; if (ph > TAU) ph -= TAU;
        const y = Math.sin(ph) * e * 1.1 + lp.tick(N()) * c * 0.55;
        e *= dec; c *= cd; this.e = e; return y;
      } };
    }
    if (n === 2) {                                             // snare: two resonances and a rattle of noise
      const r = k.kick / 50, a = fade(0.07 * (0.7 + 0.6 * tail)), b = fade(0.045), ne = fade(0.07 + 0.12 * tail), pd = fade(0.012);
      const bp = new SVF(4200 + 2600 * tone, 0.6), hp = new SVF(1400);
      let p1 = 0, p2 = 0, e1 = 0.8, e2 = 0.5, en = 0.9, pe = 1;
      return { e: 1, run() {
        p1 += TAU * 182 * r * (1 + 0.25 * pe) / sr; p2 += TAU * 331 * r * (1 + 0.2 * pe) / sr; pe *= pd;
        bp.tick(N()); hp.tick(bp.bp);
        const y = Math.sin(p1) * e1 + Math.sin(p2) * e2 + hp.hp * en * 1.6;
        e1 *= a; e2 *= b; en *= ne; this.e = Math.max(e1, en); return y;
      } };
    }
    if (n === 1) {                                             // clap: four quick bursts, each a hair apart, then the room
      const bp = new SVF(1050 + 600 * tone, 1.6), gaps = [0, 0.0095, 0.019, 0.028].map((g, i) => (g + (i ? 0.0012 * N() : 0)) * sr);
      const last = gaps[3], fd = fade(0.0038), td = fade(0.07 + 0.2 * tail);
      let t = 0, burst = 0, room = 0, next = 0;
      return { e: 1, run() {
        if (next < 4 && t >= gaps[next]) { burst = 1; next++; if (next === 4) room = 0.55; }
        const env = burst + (t > last ? room : 0);
        bp.tick(N());
        burst *= fd; if (t > last) room *= td; t++;
        this.e = next < 4 ? 1 : Math.max(burst, room); return bp.bp * env * 3.2;
      } };
    }
    if (n === 3) {                                             // rim: a short high knock
      const a = fade(0.011), b = fade(0.02), hp = new SVF(600);
      let p1 = 0, p2 = 0, e = 1, c = 1;
      return { e: 1, run() {
        p1 += TAU * 1710 / sr; p2 += TAU * 468 / sr;
        hp.tick(Math.sin(p1) * e + Math.sin(p2) * c * 0.6);
        e *= a; c *= b; this.e = Math.max(e, c); return hp.hp * 0.9;
      } };
    }
    if (n >= 4 && n <= 7) {                                    // the metal: closed, open, ride, crash
      const [scale, f, q, hpf, long, grit, rise] = [
        [1, 7600, 1.3, 6800, 0.016 + 0.02 * loud, 0.15, 0],
        [1, 7400, 1.2, 6200, 0.1 + 0.32 * tail, 0.18, 0],
        [1.51, 4300, 0.8, 2600, 0.45 + 0.9 * tail, 0.22, 0],
        [1.23, 5600, 0.55, 3000, 0.55 + 1.3 * tail, 0.6, 0.004],
      ][n - 4];
      const bright = 0.8 + 0.45 * tone, inc = METAL.map(x => x * scale * bright * this.drift(0.004) / sr), ph = inc.map(() => Math.random());
      const bp = new SVF(f * bright, q), hp = new SVF(hpf * bright), d = fade(long * this.drift(0.05)), up = rise ? 1 / (rise * sr) : 1;
      const bell = n === 6 ? [TAU * 620 / sr, TAU * 935 / sr] : null;
      let e = rise ? 0 : 1, peak = !rise, b1 = 0, b2 = 0, be = 0.35;
      const voice = { e: 1, choke: false, run() {
        let s = 0; for (let i = 0; i < 6; i++) { ph[i] += inc[i]; if (ph[i] >= 1) ph[i] -= 1; s += sq(ph[i]); }
        bp.tick(s / 6 + N() * grit); hp.tick(bp.bp);
        let y = hp.hp;
        if (bell) { b1 += bell[0]; b2 += bell[1]; y += (Math.sin(b1) + Math.sin(b2) * 0.6) * be * 0.25; be *= d; }
        if (!peak) { e += up; if (e >= 1) { e = 1; peak = true; } } else e *= this.choke ? 0.996 : d;
        this.e = e; return y * e * (n === 7 ? 1.5 : 2);
      } };
      return voice;
    }
    if (n === 8) {                                             // shaker: a soft rise and a short fall
      const bp = new SVF(6200 * (0.8 + 0.4 * tone), 1.1), up = 1 / (0.007 * sr), d = fade(0.028 + 0.02 * loud);
      let e = 0, peak = false;
      return { e: 1, run() {
        bp.tick(N());
        if (!peak) { e += up; if (e >= 1) peak = true; } else e *= d;
        this.e = peak ? e : 1; return bp.bp * e * 1.7;
      } };
    }
    if (n === 9 || n === 10) {                                 // congas, tuned to the rack's key, the high one a fifth up
      const f0 = k.conga * (n === 10 ? 1.5 : 1) * this.drift(0.004), d = fade(n === 10 ? 0.11 : 0.15), d2 = fade(0.035), pd = fade(0.009), sd = fade(0.004);
      const slap = new SVF(2400 + 900 * tone, 1.2);
      let p1 = 0, p2 = 0, e = 1, e2 = 0.3, pe = 1, s = 0.5;
      return { e: 1, run() {
        p1 += TAU * f0 * (1 + 0.1 * pe) / sr; p2 += TAU * f0 * 1.58 / sr; pe *= pd;
        slap.tick(N());
        const y = Math.sin(p1) * e + Math.sin(p2) * e2 + slap.bp * s;
        e *= d; e2 *= d2; s *= sd; this.e = e; return y * 0.9;
      } };
    }
    // cowbell: two squares through a narrow band, a quick drop and a ringing tail
    const bp = new SVF(2640, 2.5), i1 = 540 / sr, i2 = 800 / sr, d1 = fade(0.012), d2 = fade(0.08 + 0.2 * tail);
    let p1 = 0, p2 = 0, a = 0.7, b = 0.3;
    return { e: 1, run() {
      p1 += i1; if (p1 >= 1) p1 -= 1; p2 += i2; if (p2 >= 1) p2 -= 1;
      bp.tick(sq(p1) + sq(p2));
      a *= d1; b *= d2; this.e = a + b; return bp.bp * (a + b) * 1.1;
    } };
  }
  strike(n, loud) {
    if (n === 4) for (const v of this.v) if (v.n === 5) v.voice.choke = true;      // a closed hat cuts the open one
    const voice = this.make(n, loud), p = (PAN[n] ?? 0) * 0.5 + 0.5, g = loud * this.drift(0.04);
    this.v.push({ n, voice, l: Math.cos(p * Math.PI / 2) * g, r: Math.sin(p * Math.PI / 2) * g, gain: 1 });
  }
  process(_, [out]) {
    if (this.dead) return false;
    const L = out[0], R = out[1] ?? out[0], n = L.length;
    this.at = Math.max(this.at + n, currentFrame);                  // where this block starts (frames counted here: see CLAUDE.md)
    const start = this.at - n;
    // the filters over the whole kit: a sweep goes from where they are to where it says, evenly in pitch
    while (this.sweeps.length && this.sweeps[0].frame <= start) {
      const s = this.sweeps.shift();
      this.ramp = { from: [this.hp, this.lp], to: [s.hp ?? this.hp, s.lp ?? this.lp], at: s.frame, len: Math.max(1, (s.over ?? 0) * sampleRate) };
    }
    if (this.ramp) {
      const r = this.ramp, x = Math.min(1, Math.max(0, (start - r.at) / r.len));
      this.hp = r.from[0] * (r.to[0] / r.from[0]) ** x; this.lp = r.from[1] * (r.to[1] / r.from[1]) ** x;
      if (x >= 1) this.ramp = null;
      for (const [h, l] of this.f) { h.set(this.hp); l.set(this.lp); }
    }
    const drive = 1 + 2.4 * this.k.drive, make = 1 / Math.tanh(drive * 0.5) * 0.5, filtered = this.hp > 21 || this.lp < 19500;
    for (let f = 0; f < n; f++) {
      while (this.q.length && this.q[0].frame <= start + f) {
        const m = this.q.shift(), loud = Math.max(0.05, Math.min(1.3, m.loud ?? 1));
        if (m.v >= 0 && m.v < 12) this.strike(m.v, loud);
      }
      let l = 0, r = 0;
      for (const v of this.v) {
        const y = v.voice.run();
        if (v.cut) v.gain *= 0.995;
        l += y * v.l * v.gain; r += y * v.r * v.gain;
      }
      // the analog path: everything into one soft-clipping stage (DRIVE), then the sweep filters
      l = Math.tanh(l * 0.32 * drive) * make; r = Math.tanh(r * 0.32 * drive) * make;
      if (filtered) { const [a, b] = this.f; a[0].tick(l); l = a[1].tick(a[0].hp); b[0].tick(r); r = b[1].tick(b[0].hp); }
      L[f] = knee(l); R[f] = knee(r);
    }
    if (this.v.length) this.v = this.v.filter(v => v.gain > 1e-4 && v.voice.e > 1e-4);
    if (!Number.isFinite(L[n - 1])) { this.v = []; for (const p of this.f) for (const x of p) { x.s1 = 0; x.s2 = 0; } }      // never let one NaN silence the rest
    return true;
  }
}
registerProcessor('hb-house', House);
