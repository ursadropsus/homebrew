// A row of tuned hollows. Whatever goes in, or its own low voice, is sent through a bank of narrow resonances that sit exactly on the overtones of one low
// note (the GROUND). Each is levelled to the sound that feeds it, so an overtone that is hardly there comes out as clear as a whistle: that is what throat singers do with their mouths.
// Messages: { set } · { line: { t, to: [place, ...], g, len } } what the row sings from t on · { hand: [place, ...] } held by hand, over everything · { ground: { t, hz } } · 'hush' · 'stop'
// It reports 30 times a second { lv: a level per hollow, hum, inn }.
import { Hall, Two, lp } from './space.js';
export const TONES = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16];      // which overtone each hollow is
const TAU = Math.PI * 2, N = TONES.length, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

class Organ extends AudioWorkletProcessor {
  constructor({ processorOptions = {} } = {}) {
    super();
    this.k = { on: 1, amt: 0.7, dry: 0.6, focus: 0.6, growl: 0.15, cave: 0.3, voice: 0.6, always: 0, glide: 0.35, ...processorOptions.set }; this.v = { ...this.k };
    this.at = 0; this.q = []; this.hand = null; this.line = []; this.lineG = 0; this.off = Infinity;
    this.hz = this.goal = processorOptions.ground ?? 110; this.w = new Float64Array(N); this.want = new Float64Array(N); this.s = Array.from({ length: N }, () => new Float64Array(4)); this.e = new Float64Array(N); this.gn = new Float64Array(N); this.c = Array.from({ length: N }, () => new Float64Array(3)); this.lv = new Float64Array(N);
    this.pan = TONES.map((_, i) => { const a = (0.2 + 0.6 * i / (N - 1)) * Math.PI / 2; return [Math.cos(a) * 1.3, Math.sin(a) * 1.3]; });
    this.inn = 0; this.envIn = 0; this.env = 0; this.alone = 1; this.ph = 0; this.sub = 0; this.jit = 0; this.vib = 0; this.shake = 0; this.breath = 0; this.dc = 0;
    this.throat = [new Two('low', 760, 0.8), new Two('band', 360, 3), new Two('band', 2650, 4.5), new Two('high', 60), new Two('band', 3700, 6)]; this.air = new Two('band', 1500, 0.8); this.sigh = new Two('high', 3200); this.hall = new Hall(4.2); this.hall.set(4.2, 5200); this.thin = [new Two('high', 45), new Two('high', 45)]; this.count = 0; this.hum = 0; this.tilt = 0;
    this.port.onmessage = ({ data: m }) => {
      if (m === 'stop') this.dead = true; else if (m === 'hush') { this.q = []; this.line = []; this.hand = null; }
      else if (m.set) Object.assign(this.k, m.set); else if (m.hand !== undefined) this.hand = m.hand; else { const e = m.line ?? m.ground; let i = this.q.length; while (i && this.q[i - 1].t > e.t) i--; this.q.splice(i, 0, e); }
    };
    for (const e of processorOptions.first ?? []) this.q.push(e);
  }
  tune() {
    const { k } = this, wide = this.hz * (0.62 * (0.1 ** this.v.focus));      // how wide a hollow hears, a part of the gap between two overtones
    for (let i = 0; i < N; i++) { const f = Math.min(TONES[i] * this.hz, sampleRate * 0.42), r = Math.exp(-Math.PI * wide * (0.8 + 0.05 * TONES[i]) / sampleRate), c = this.c[i]; c[0] = 2 * r * Math.cos(TAU * f / sampleRate); c[1] = -r * r; c[2] = (1 - r) * Math.sqrt(1 - 2 * r * Math.cos(2 * TAU * f / sampleRate) + r * r); }
  }
  process([input], [out]) {
    if (this.dead) return false;
    const L = out[0], R = out[1] ?? out[0], n = L.length, a = input?.[0], b = input?.[1] ?? a; this.at = Math.max(this.at, currentFrame);
    const now = this.at / sampleRate, end = now + n / sampleRate;
    while (this.q[0]?.t < end) { const e = this.q.shift(); if (e.hz) this.goal = e.hz; else { this.line = e.to; this.lineG = e.g ?? 1; this.off = e.len ? e.t + e.len : Infinity; } }
    if (now > this.off) { this.line = []; this.off = Infinity; }
    const { v, k } = this; for (const x in v) v[x] += ((k[x] ?? 0) - v[x]) * 0.06;
    this.hz *= (this.goal / this.hz) ** (1 - Math.exp(-n / sampleRate / (0.02 + 0.12 * v.glide))); this.tune();
    const live = this.hand?.length ? this.hand : this.line, g = this.hand?.length ? 1 : this.lineG, many = 1 / Math.sqrt(Math.max(1, live.length)), move = 1 - Math.exp(-n / sampleRate / (0.008 + 0.16 * v.glide ** 1.5)), go = 1 - Math.exp(-n / sampleRate / (0.03 + 0.2 * v.glide));
    for (let i = 0; i < N; i++) { const w = live.includes(i) ? g * many : 0; this.want[i] = w; }
    const slowIn = lp(18), fast = lp(60), smooth = lp(25), hz = this.hz, d = hz / sampleRate, on = v.on, w0 = this.w, inc = new Float64Array(N);
    for (let i = 0; i < N; i++) inc[i] = (this.want[i] - w0[i]) * (this.want[i] > w0[i] ? move : go) / n;
    // its own voice sings when nothing else does
    this.alone += ((this.envIn > 0.0025 ? 0 : 1) - this.alone) * (this.envIn > 0.0025 ? 0.03 : 0.002);
    const self = v.voice * Math.max(v.always, this.alone) * 0.36;
    this.vib += 5.1 * n / sampleRate; this.jit += (Math.random() * 2 - 1 - this.jit) * 0.05; this.breath += 0.13 * n / sampleRate;
    const bend = 1 + 0.0022 * Math.sin(TAU * this.vib) + this.jit * 0.004, swell = 0.86 + 0.14 * Math.sin(TAU * this.breath);
    for (let i = 0; i < n; i++) {
      let x = a ? a[i] : 0, y = b ? b[i] : 0; const m = (x + y) * 0.5; this.envIn += (Math.abs(m) - this.envIn) * 0.0008;
      // the throat: a pulse per round (a saw without its corners), every second one weaker when it growls
      this.ph += d * bend; if (this.ph >= 1) { this.ph -= 1; this.sub ^= 1; this.shake = 1 + (Math.random() - 0.5) * 0.09; }
      let p = this.ph, z = 2 * p - 1; const dd = d * bend; if (p < dd) { const t = p / dd; z -= t + t - t * t - 1; } else if (p > 1 - dd) { const t = (p - 1) / dd; z -= t * t + t + t + 1; }
      let hum = 0; if (self > 1e-4) { const q = z * this.shake + this.air.run(Math.random() * 2 - 1) * 0.1 * (1 - p); hum = this.throat[3].run(this.throat[0].run(q) * 0.75 + this.throat[1].run(q) * 0.8 + this.throat[2].run(q) * 1.9 + this.throat[4].run(q) * 1.5) * self * swell + this.sigh.run(Math.random() * 2 - 1) * self * 0.012 * (0.4 + 1.2 * (1 - p) * (1 - p)); }
      // the growl: the folds above the voice close on every second round, so everything gets a shadow an octave down
      const shut = 0.5 + 0.5 * Math.cos(Math.PI * (p + this.sub)), low = 1 - v.growl * 0.85 * shut * shut;
      hum *= low; x *= 1 - v.growl * 0.8 * on * shut * shut; y *= 1 - v.growl * 0.8 * on * shut * shut;
      const s = (x + y) * 0.5 + hum; this.env += (Math.abs(s) - this.env) * (Math.abs(s) > this.env ? fast * 6 : slowIn);
      // a sound with few overtones gets some: folded and clipped at its own level
      const e = this.env + 1e-5, u = s / e; let f = Math.tanh(u * 1.6) + 0.5 * Math.max(0, u - 0.6); this.dc += (f - this.dc) * 0.001; f = (f - this.dc) * e * 0.35 + s; const bright = f - this.tilt; this.tilt += (f - this.tilt) * 0.12;
      const drive = bright * 0.9 + f * 0.1;
      let l = 0, r = 0;
      for (let j = 0; j < N; j++) {
        w0[j] += inc[j]; const c = this.c[j], t = this.s[j];
        const o = drive * c[2] + c[0] * t[0] + c[1] * t[1]; t[1] = t[0]; t[0] = o; const o2 = o * c[2] + c[0] * t[2] + c[1] * t[3]; t[3] = t[2]; t[2] = o2;
        const h = Math.abs(o2); this.e[j] += (h - this.e[j]) * smooth; const want = e / (this.e[j] + e * 0.006 + 1e-6); this.gn[j] += (Math.min(want, 150) - this.gn[j]) * 0.004;
        if (w0[j] < 1e-5) continue; const q = o2 * this.gn[j] * w0[j]; l += q * this.pan[j][0]; r += q * this.pan[j][1]; this.lv[j] = Math.max(this.lv[j], Math.abs(q));
      }
      const amt = v.amt * v.amt * 1.35 * on, top = 2.2 * e + 1e-4, wl = Math.tanh(l * amt / top) * top, wr = Math.tanh(r * amt / top) * top; const dry = on ? 1 + (v.dry - 1) * on : 1;
      this.hall.run((wl + hum * 0.25 * on) * v.cave * 0.5, (wr + hum * 0.25 * on) * v.cave * 0.5);
      L[i] = x * dry + hum * on * 0.8 + wl + this.hall.l * v.cave * 1.1; R[i] = y * dry + hum * on * 0.8 + wr + this.hall.r * v.cave * 1.1; this.hum = Math.max(this.hum, Math.abs(hum));
    }
    if (!Number.isFinite(L[n - 1] + this.env)) { this.s.forEach(t => t.fill(0)); this.e.fill(0); this.gn.fill(0); this.hall.clear(); this.env = this.envIn = this.dc = this.tilt = 0; this.throat.forEach(t => (t.x1 = t.x2 = t.y1 = t.y2 = 0)); L.fill(0); R.fill(0); }
    this.at += n; if ((this.count += n) > sampleRate / 30) { this.count = 0; this.port.postMessage({ lv: [...this.lv], hum: this.hum, inn: this.envIn, hz: this.hz }); this.lv.fill(0); this.hum = 0; }
    return true;
  }
}
registerProcessor('hb-gifta', Organ);
