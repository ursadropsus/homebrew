// TANPURA's sound: four long strings, plucked one after another in a slow round that never stops.
// Each string is a delay line the length of its wave with a soft loss in the loop. The jawari (the curved bridge the string
// lies on) is a string that gets a little shorter while it swings away from the bridge: so every pluck blooms with
// overtones that sweep as it fades. A gourd (three wide resonances) colours what comes out.
// Safe by construction: the loop loses a little every round, a soft clipper sits in it, and a bad number resets the string.
// Made with processorOptions { set }: the knobs from the first sample on. Messages: { set: { hz: [4 pitches], pace (s a round), jawari, tone, wander, on } }  · 'stop'
// It reports about 30 times a second: { amp: [4], pluck: [4 times since each string's last pluck, s] }, for the picture.
const TAU = 2 * Math.PI, N = 4;
const ORDER = [0, 1, 2, 3], GAPS = [1, 1, 1, 1.7];         // the round: first string, the two middle Sas, the low Sa, then a breath
const PAN = [-0.35, 0.12, -0.12, 0.35], TOUCH = [0.92, 0.86, 0.86, 1];

class String_ {
  constructor(size) { this.buf = new Float64Array(size); this.w = 0; this.lp = 0; this.env = 0; this.hz = 0; this.len = 100; this.g = 0.999; this.amp = 0; this.since = 99; this.burst = 0; this.bn = 0; this.bl = 0; }
}

class Tanpura extends AudioWorkletProcessor {
  constructor({ processorOptions = {} } = {}) {
    super();
    this.s = Array.from({ length: N }, () => new String_(Math.ceil(sampleRate / 25) + 8));
    this.k = { hz: [147, 196, 196, 98], pace: 4.2, jawari: 0.55, tone: 0.6, wander: 0.4, on: 1 };
    this.next = 0.3 * sampleRate; this.turn = 0; this.seed = 7; this.blocks = 0; this.tell = 0;
    this.drift = new Float64Array(N); this.dv = new Float64Array(N);
    // the gourd: three band resonances, and a gentle loss of the very top
    this.gourd = [[118, 2.2, 0.5], [245, 3, 0.35], [520, 2.5, 0.22]].map(([hz, q, g]) => { const w = TAU * hz / sampleRate, a = Math.sin(w) / (2 * q); return { b: g * a / (1 + a), a1: -2 * Math.cos(w) / (1 + a), a2: (1 - a) / (1 + a), x1: 0, x2: 0, y1: 0, y2: 0 }; });
    this.top = 0;
    this.port.onmessage = ({ data }) => { if (data === 'stop') this.dead = true; else if (data.set) { Object.assign(this.k, data.set); this.tune(); } };
    if (processorOptions.set) Object.assign(this.k, processorOptions.set);
    this.tune();
  }
  noise() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }
  tune() {
    for (let i = 0; i < N; i++) {
      const st = this.s[i], hz = Math.max(25, this.k.hz[i]) * 2 ** (this.drift[i] / 1200);
      st.hz = hz;
      st.a = 0.12 + 0.5 * (1 - this.k.tone);                       // loss in the loop: more is a darker string
      st.len = Math.min(st.buf.length - 4, sampleRate / hz - st.a / (1 - st.a));
      st.g = 10 ** (-3 / (Math.max(3, 11 - hz / 60) * hz));        // per round: low strings ring for about ten seconds
    }
  }
  // a finger's pad: a short soft burst into the string
  pluck(i, force) {
    const st = this.s[i];
    st.burst = Math.round(sampleRate / st.hz * 0.5); st.bn = st.burst; st.force = force; st.since = 0;
  }
  process(_, [out]) {
    if (this.dead) return false;
    const L = out[0], R = out[1] ?? out[0], n = L.length, k = this.k;
    this.blocks++;
    if (this.blocks % 64 === 0 && k.wander > 0) {                  // tunings wander a few cents, slowly
      for (let i = 0; i < N; i++) { this.dv[i] += this.noise() * 0.02 * k.wander - this.drift[i] * 0.002; this.dv[i] *= 0.97; this.drift[i] += this.dv[i]; }
      this.tune();
    }
    const J = k.jawari;
    for (let f = 0; f < n; f++) {
      if (k.on && --this.next <= 0) {
        const i = ORDER[this.turn % N], loose = 1 + (k.wander * 0.12) * this.noise();
        this.pluck(i, TOUCH[i] * (0.85 + 0.15 * this.noise()));
        this.next = (k.pace * GAPS[this.turn % N] / GAPS.reduce((a, b) => a + b)) * sampleRate * loose;
        this.turn++;
      }
      let l = 0, r = 0;
      for (let i = 0; i < N; i++) {
        const st = this.s[i], b = st.buf, size = b.length;
        // the jawari: the further the string swings away from the bridge, the shorter it is for a moment
        const lift = Math.max(0, st.lp) / (0.04 + st.env);
        const len = st.len * (1 - J * 0.012 * Math.min(1.5, lift));
        let rp = st.w - len; while (rp < 0) rp += size;
        const i0 = Math.floor(rp), fr = rp - i0, y = b[i0] * (1 - fr) + b[(i0 + 1) % size] * fr;
        st.lp = (1 - st.a) * y + st.a * st.lp;
        let x = st.lp * st.g;
        if (st.bn > 0) {                                             // the pluck: a raised-cosine pad with a little grit
          const p = 1 - st.bn / st.burst;
          x += st.force * 0.5 * (1 - Math.cos(TAU * p)) * (0.85 + 0.15 * this.noise()) * 0.6;
          st.bn--;
        }
        x = x > 1.5 ? 1.5 : x < -1.5 ? -1.5 : x - x * x * x * 0.04;  // a soft limit, so the loop can't run away
        if (!(x === x)) { b.fill(0); st.lp = 0; st.env = 0; x = 0; }
        b[st.w] = x; st.w = (st.w + 1) % size;
        const ax = x < 0 ? -x : x; st.env += (ax - st.env) * (ax > st.env ? 0.01 : 0.00005);
        l += y * (0.5 - PAN[i] * 0.5); r += y * (0.5 + PAN[i] * 0.5);
      }
      // the gourd colours the middle; the strings themselves carry the top
      let body = 0; const mid = (l + r) * 0.5;
      for (const g of this.gourd) { const yy = g.b * (mid - g.x2) - g.a1 * g.y1 - g.a2 * g.y2; g.x2 = g.x1; g.x1 = mid; g.y2 = g.y1; g.y1 = yy; body += yy; }
      L[f] = (l + body * 0.9) * 0.32; R[f] = (r + body * 0.9) * 0.32;
    }
    for (const st of this.s) st.since += n / sampleRate;
    if ((this.tell += n) >= sampleRate / 30) {
      this.tell = 0;
      this.port.postMessage({ amp: this.s.map(s => s.env), pluck: this.s.map(s => s.since) });
    }
    return true;
  }
}
registerProcessor('hb-tanpura', Tanpura);
