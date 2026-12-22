// BASS's sound: one voice in two layers. The sub is a plain sine on the note, never filtered or distorted, so the weight stays
// whatever happens above it. The body is a richer sound (one of six) through a four-stage ladder filter that opens and closes with
// every note (SQUELCH), then DRIVE. Both follow one phase, so they never cancel each other out.
// The body runs at twice the sample rate, with rounded edges on its waves: no harsh mirror tones from drive or high notes.
// One note at a time. A note that starts while another is held slides there (`slide` seconds) without a new attack; the filter
// opens again, a little less. A tied note of the same pitch just goes on.
// Messages: { set: { sound, tone, squelch, drive, sub, length, slide, accent } } · { on: { hz, at (context time, s), loud 0..1, tie } }
//   · { off: { at } } · { bite: 0..1 } (how high on the velvet the finger is: opens the filter while it's there) · 'hush' · 'stop'
// Made with processorOptions { set, notes (for measuring offline, where messages come too late) }.
// It reports about 30 times a second: { amp, hz, open (0..1, the filter) }, for the picture.
const TAU = 2 * Math.PI;
const PLAIN = 0.72;                     // a note this loud has no accent; from here to 1 the accent grows

// what each sound is made of, in the order of SOUNDS in devices/bass.js:
//   saw, pulse   how much of each wave · width: of the pulse · det: a second pair this far apart (in Hz-ratio) · fm: a growling ratio-1 bend
//   string       a plucked string instead of waves · air: breath
//   open         how much its filter moves with a note · quick: how fast that closes (1 = as LENGTH says) · low: moves its resting place, in octaves
//   ring         how much of SQUELCH's resonance it takes · rise: attack in s · trim: measured, so that all are equally loud
const VOICES = [
  { saw: 0, pulse: 0, tri: 1, open: 0.4, quick: 1, low: 0, ring: 0.5, rise: 0.006, trim: 0.8 },                    // sub
  { saw: 0.25, pulse: 0.8, width: 0.5, open: 1.1, quick: 0.35, low: -0.4, ring: 0.9, rise: 0.002, trim: 0.6 },     // rubber
  { saw: 1, pulse: 0, open: 1.25, quick: 0.8, low: -0.3, ring: 1.12, rise: 0.002, trim: 0.9 },                     // acid
  { saw: 0.6, pulse: 0.3, width: 0.3, det: 0.006, fm: 1, open: 0.8, quick: 1.4, low: 0.2, ring: 0.7, rise: 0.008, trim: -0.7 },  // growl (upside down: its fundamental comes out against the sub)
  { saw: 0, pulse: 0, string: 1, open: 0.5, quick: 1, low: 1.3, ring: 0.4, rise: 0.001, trim: 1.25 },               // plucked string
  { saw: 0, pulse: 0.9, width: 0.44, air: 0.05, open: 0.3, quick: 1.6, low: 0.4, ring: 0.35, rise: 0.035, trim: 0.57 },           // reed
];

// a saw's or pulse's jump, rounded off over one sample either side
const blep = (p, d) => { if (p < d) { p /= d; return p + p - p * p - 1; } if (p > 1 - d) { p = (p - 1) / d; return p * p + p + p + 1; } return 0; };
const soft = x => (x > 3 ? 1 : x < -3 ? -1 : x * (27 + x * x) / (27 + 9 * x * x));       // like tanh, cheaper
const knee = x => (x > 0.7 ? 0.7 + 0.3 * Math.tanh((x - 0.7) / 0.3) : x < -0.7 ? -0.7 - 0.3 * Math.tanh((-x - 0.7) / 0.3) : x);     // clean up to 0.7, never past 1
// back to the normal rate: a half-band filter (its even taps are 0)
const HALF = [-0.0072, 0.0312, -0.0881, 0.3124];     // at distances 7, 5, 3, 1 from the middle (0.5)

class Bass extends AudioWorkletProcessor {
  constructor({ processorOptions = {} } = {}) {
    super();
    this.k = { sound: 0, tone: 0.4, squelch: 0.3, drive: 0.15, sub: 0.6, length: 0.6, slide: 0.3, accent: 0.5 };
    this.s = { tone: 0.4, squelch: 0.3, drive: 0.15, sub: 0.6, bite: 0 };       // the knobs as they glide after your hand
    this.bite = 0;
    this.q = []; this.at = 0; this.seed = 7; this.tell = 0;
    this.v = VOICES[0]; this.mix = 1; this.next = null;                         // another sound fades in: the body dips, changes and comes back
    this.hz = this.goal = 55; this.gl = 1; this.ph = 0; this.ph2 = 0.37; this.ph3 = 0.71;
    this.gate = false; this.amp = 0; this.peak = 0; this.full = 1; this.rising = false; this.env = 0; this.acc = 0;
    this.z = [0, 0, 0, 0]; this.fir = new Float64Array(16); this.fw = 0; this.dcx = 0; this.dcy = 0; this.clean = 0; this.lfo = 0;
    this.line = new Float64Array(Math.ceil(sampleRate / 20) + 8); this.lw = 0; this.llp = 0; this.burst = 0; this.blp = 0;
    this.port.onmessage = ({ data }) => {
      if (data === 'stop') this.dead = true;
      else if (data === 'hush') { this.q = []; this.gate = false; this.bite = 0; }
      else if (data.set) this.use(data.set);
      else if (data.on) this.queue(data.on, true);
      else if (data.off) this.queue(data.off, false);
      else if (data.bite != null) this.bite = data.bite;
    };
    if (processorOptions.set) { this.use(processorOptions.set); this.v = VOICES[this.k.sound] ?? VOICES[0]; this.next = null; for (const n in this.s) if (n in this.k) this.s[n] = this.k[n]; }
    for (const m of processorOptions.notes ?? []) this.queue(m, !m.off);
  }
  use(set) {
    Object.assign(this.k, set);
    const v = VOICES[this.k.sound] ?? VOICES[0];
    this.next = v !== this.v ? v : null;
  }
  // in order of time; at the same moment the note that ends comes first
  queue(m, on) { this.q.push({ ...m, on, frame: m.at * sampleRate }); this.q.sort((a, b) => a.frame - b.frame || a.on - b.on); }
  noise() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }

  start(m) {
    const goal = Math.min(1200, Math.max(20, m.hz)), tied = m.tie && this.gate, k = this.k;
    if (tied && Math.abs(Math.log2(goal / this.goal)) < 0.0005) return;           // the same note, tied: it just goes on
    const loud = Math.min(1, Math.max(0.05, m.loud ?? PLAIN));
    this.acc = Math.max(0, (loud - PLAIN) / (1 - PLAIN)) * k.accent;
    const near = tied && Math.abs(Math.log2(goal / this.goal)) < 0.04;          // a finger creeping along: the filter stays as it is
    this.goal = goal;
    if (tied && k.slide > 0.004) this.gl = 1 - Math.exp(-1 / (k.slide * 0.3 * sampleRate));
    else { this.gl = 1; }
    this.gate = true;
    if (!near) this.env = Math.max(this.env, tied ? 0.6 : 1);
    if (!tied) {
      this.full = Math.min(1, (loud / PLAIN) ** 1.3) * (1 + 0.45 * this.acc);
      this.rising = true;
      if (this.amp < 0.002) { this.ph = 0; this.ph2 = 0.37; this.ph3 = 0.71; }  // from silence every note starts the same way
      this.lfo = 0;
    }
    if (!tied) this.burst = Math.round(sampleRate / goal);                       // the string is plucked: one wave of noise
  }

  // the body: one sample at twice the rate
  wave(ph, d, v) {
    let y = 0;
    if (v.tri) { const s = Math.sin(TAU * ph); y += v.tri * (s + 0.24 * Math.sin(2 * TAU * ph) + 0.2 * Math.sin(3 * TAU * ph) + 0.07 * Math.sin(5 * TAU * ph)) * 0.8; }
    if (v.saw) y += v.saw * (1 - 2 * ph + blep(ph, d));                          // falls, so that it leaves 0 the way the sub does
    if (v.pulse) { const w = v.width, q = ph + 1 - w >= 1 ? ph - w : ph + 1 - w; y += v.pulse * ((ph < w ? 1 : -1) + 1 - 2 * w + blep(ph, d) - blep(q, d)); }
    return y;
  }
  string(hz, k) {
    const b = this.line, n = b.length, a = 0.12 + 0.5 * (1 - this.s.tone), P = Math.min(n - 3, sampleRate / hz - a / (1 - a));
    let r = this.lw - P; if (r < 0) r += n;
    const i = Math.floor(r), f = r - i, y = b[i % n] * (1 - f) + b[(i + 1) % n] * f;
    this.llp += (1 - a) * (y - this.llp);
    let x = this.llp * 10 ** (-3 / ((1.2 + 7 * k.length) * hz));
    if (this.burst > 0) { this.burst--; this.blp += 0.35 * (this.noise() - this.blp); x += this.blp * 1.1; }
    b[this.lw] = soft(x); this.lw = (this.lw + 1) % n;
    return y * 2.2;
  }

  process(_, [out]) {
    if (this.dead) return false;
    const O = out[0], n = O.length, { k, s } = this, sr = sampleRate, sr2 = sr * 2;
    // the clock: Chrome sometimes repeats currentFrame for a block and then catches up
    this.at = Math.max(this.at + n, currentFrame);
    const first = this.at - n;
    const glide = 1 - Math.exp(-n / (0.02 * sr));
    for (const id of ['tone', 'squelch', 'drive', 'sub']) s[id] += (k[id] - s[id]) * glide;
    s.bite += (this.bite - s.bite) * (1 - Math.exp(-n / (0.035 * sr)));
    // LENGTH: from a short dry note to one that lasts as long as it is held
    const L = k.length, hold = Math.min(1, Math.max(0, (L - 0.3) / 0.5)), fall = Math.exp(-1 / ((0.05 + 0.5 * L * L) * sr)), let_ = Math.exp(-1 / ((0.018 + 0.09 * L * L) * sr));
    const pre = 1 + 16 * s.drive * s.drive, bias = 0.22 * s.drive, off = soft(bias), post = 0.2 / (soft(pre * 0.2 + bias) - off);     // dirtier, not louder
    let open = 0;
    for (let f = 0; f < n; f++) {
      while (this.q.length && this.q[0].frame <= first + f) { const m = this.q.shift(); if (m.on) this.start(m); else this.gate = false; }
      const v = this.v;
      // another sound: down, change, up again (12 ms)
      if (this.next) { this.mix -= 1 / (0.006 * sr); if (this.mix <= 0) { this.mix = 0; this.v = this.next; this.next = null; this.line.fill(0); } }
      else if (this.mix < 1) this.mix = Math.min(1, this.mix + 1 / (0.006 * sr));
      this.hz += (this.goal - this.hz) * this.gl;
      // how loud
      if (!this.gate) this.amp *= let_;
      else if (this.rising) { this.amp += (this.full * 1.02 - this.amp) * (1 - Math.exp(-1 / (v.rise * sr))); if (this.amp >= this.full) this.rising = false; }
      else { const rest = this.full * hold; this.amp = rest + (this.amp - rest) * fall; }
      if (this.amp < 1e-6) this.amp = 0;
      this.env *= Math.exp(-1 / ((0.035 + 0.3 * L) * v.quick * (1 - 0.45 * this.acc) * sr));
      // the filter: where it rests, how far the note opens it, and how much it rings
      if ((f & 7) === 0) {
        this.lfo += 8 / sr;
        const wah = v.fm ? 0.55 * (0.4 + s.squelch) * Math.sin(TAU * 3.1 * this.lfo - 1.2) : 0;
        const oct = v.low + s.tone * 6.2 + 0.45 * Math.log2(this.hz / 55) + this.env * v.open * (0.9 + 3 * s.squelch + 1.4 * this.acc) + 2.4 * s.bite + wah;
        const fc = Math.min(sr * 0.42, Math.max(40, 70 * 2 ** oct));
        this.g = Math.tan(Math.PI * fc / sr2); this.fb = Math.min(3.85, 3.7 * v.ring * s.squelch ** 0.7 * (1 + 0.15 * this.acc));
        open = Math.min(1, Math.max(0, Math.log2(fc / 70) / 7.5));
      }
      const { g, fb, z } = this, G = g / (1 + g), G4 = G * G * G * G, make = 1 + 0.45 * fb;
      const d = this.hz / sr2, str = v.string ? this.string(this.hz, k) : 0, air = v.air ? v.air * this.noise() : 0;
      for (let o = 0; o < 2; o++) {
        this.ph += d; if (this.ph >= 1) this.ph -= 1;
        let x = str + air;
        if (v.det) {
          this.ph2 += d * (1 + v.det); if (this.ph2 >= 1) this.ph2 -= 1;
          this.ph3 += d * (1 - v.det); if (this.ph3 >= 1) this.ph3 -= 1;
          x += 0.6 * (this.wave(this.ph2, d, v) + this.wave(this.ph3, d, v));
          x += v.fm * 0.6 * Math.sin(TAU * this.ph + (1.2 + 2.2 * this.env + 1.5 * s.squelch) * Math.sin(TAU * this.ph));
        } else if (!v.string) x += this.wave(this.ph, d, v);
        // the ladder: four stages in a ring, solved for this very sample; what goes round is softly limited, so it can't run away
        const S = (z[0] * G * G * G + z[1] * G * G + z[2] * G + z[3]) / (1 + g), y = (G4 * x * make + S) / (1 + fb * G4);
        let u = soft((x * make - fb * y) * 0.6) / 0.6;
        for (let i = 0; i < 4; i++) { const w = (u - z[i]) * G, l = w + z[i]; z[i] = l + w; u = l; }
        // DRIVE
        this.fir[this.fw] = (soft(pre * u * this.amp * 0.55 + bias) - off) * post; this.fw = (this.fw + 1) & 15;
      }
      const w = this.fw - 1, r = this.fir, at = i => r[(w - i) & 15];
      let y = 0.5 * at(7) + HALF[0] * (at(0) + at(14)) + HALF[1] * (at(2) + at(12)) + HALF[2] * (at(4) + at(10)) + HALF[3] * (at(6) + at(8));
      if (!(y === y)) { z.fill(0); r.fill(0); this.line.fill(0); this.dcx = this.dcy = this.llp = 0; y = 0; }
      this.dcy = y - this.dcx + (1 - TAU * 18 / sr) * this.dcy; this.dcx = y; y = this.dcy * this.mix * v.trim;
      // the sub: clean, with the loudness of the note
      this.clean += (Math.min(1.25, this.amp) - this.clean) * 0.01;
      y += 0.42 * s.sub * this.clean * Math.sin(TAU * this.ph);
      O[f] = knee(y);
    }
    for (let c = 1; c < out.length; c++) out[c].set(O);
    if ((this.tell += n) > sr / 30) { this.tell = 0; this.port.postMessage({ amp: this.amp, hz: this.hz, open }); }
    return true;
  }
}
registerProcessor('hb-bass', Bass);
