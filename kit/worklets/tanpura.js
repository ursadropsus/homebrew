// TANPURA's sound: four long strings, plucked one after another in a slow round that never stops.
// Each string is a delay line the length of its wave with a soft loss in the loop. The jawari (the curved bridge the string
// lies on) is a string that gets a little shorter while it swings away from the bridge: so every pluck blooms with
// overtones that sweep as it fades. A gourd (three wide resonances) colours what comes out.
// Safe by construction: the loop loses a little every round, a soft clipper sits in it, and a bad number resets the string.
// Notes played on it pluck three more strings of the same kind, at the exact time they were sent (a thin melody string, like a sitar's).
// Made with processorOptions { set }: the knobs from the first sample on. Messages: { set: { hz: [4 pitches], pace (s a round), jawari, tone, wander, on } }
//   · { note: { hz, at (context time, s), loud 0..1, id } } · { off: { id, at } } (a finger on that note's string: it dies in a few tenths of a second)
//   · { pluck: { string 0..3, at, force } } (the round played by the rack's clock; once one comes, the worklet's own round stops) · 'hush' · 'stop'
// It reports about 30 times a second: { amp: [7], pluck: [7 times since each string's last pluck, s] }, for the picture: four drone strings, then the note strings.
const TAU = 2 * Math.PI, N = 4, NOTES = 3, ALL = N + NOTES;
let JAW = 0.015, SNAP = 0.6;                                     // the jawari: how much shorter the string gets at the most · how bright the pluck's first moment is
const ORDER = [0, 1, 2, 3], GAPS = [1, 1, 1, 1.7];         // the round: first string, the two middle Sas, the low Sa, then a breath
const PAN = [-0.35, 0.12, -0.12, 0.35, 0.05, -0.05, 0], TOUCH = [0.92, 0.86, 0.86, 1];

class String_ {
  constructor(size) { this.buf = new Float64Array(size); this.w = 0; this.lp = 0; this.env = 0; this.hz = 0; this.len = 100; this.g = 0.999; this.amp = 0; this.since = 99; this.burst = 0; this.bn = 0; this.w1 = 8; this.back = 0; this.force = 0; this.pad = 0; }
}

class Tanpura extends AudioWorkletProcessor {
  constructor({ processorOptions = {} } = {}) {
    super();
    this.s = Array.from({ length: ALL }, () => new String_(Math.ceil(sampleRate / 25) + 8));
    this.q = []; this.at = 0;                                     // notes waiting for their time; frames counted here (see CLAUDE.md)
    this.k = { hz: [147, 196, 196, 98], pace: 4.2, jawari: 0.55, tone: 0.6, wander: 0.4, on: 1 };
    this.next = 0.3 * sampleRate; this.turn = 0; this.seed = 7; this.blocks = 0; this.tell = 0;
    this.drift = new Float64Array(ALL); this.dv = new Float64Array(ALL);
    // the gourd: three band resonances, and a gentle loss of the very top
    this.gourd = [[118, 2.2, 0.5], [245, 3, 0.35], [520, 2.5, 0.22]].map(([hz, q, g]) => { const w = TAU * hz / sampleRate, a = Math.sin(w) / (2 * q); return { b: g * a / (1 + a), a1: -2 * Math.cos(w) / (1 + a), a2: (1 - a) / (1 + a), x1: 0, x2: 0, y1: 0, y2: 0 }; });
    this.top = 0;
    this.port.onmessage = ({ data }) => {
      if (data === 'stop') this.dead = true;
      else if (data.tweak) ({ JAW = JAW, SNAP = SNAP } = data.tweak);
      else if (data === 'hush') { this.q = this.q.filter(m => m.string != null); for (let i = N; i < ALL; i++) this.s[i].hush = true; }
      else if (data.note) this.queue(data.note);
      else if (data.off) this.queue({ ...data.off, off: true });
      else if (data.pluck) { this.clocked = true; this.queue({ ...data.pluck, string: data.pluck.string }); }
      else if (data.set) { Object.assign(this.k, data.set); this.tune(); }
    };
    if (processorOptions.set) Object.assign(this.k, processorOptions.set);
    for (const m of processorOptions.notes ?? []) this.queue(m);
    if (processorOptions.tweak) ({ JAW = JAW, SNAP = SNAP } = processorOptions.tweak);          // for measuring offline, where messages come too late
    this.tune();
  }
  queue(m) { this.q.push({ ...m, frame: m.at * sampleRate }); this.q.sort((a, b) => a.frame - b.frame); }
  noise() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }
  tune() {
    for (let i = 0; i < ALL; i++) this.fit(this.s[i], i < N ? this.k.hz[i] : this.s[i].note ?? 220, this.drift[i], i < N);
  }
  fit(st, hz, cents, drone) {
    hz = Math.min(4000, Math.max(26, hz)) * 2 ** (cents / 1200);
    st.hz = hz;
    st.a = 0.08 + 0.5 * (1 - this.k.tone);                       // loss in the loop: more is a darker string
    st.len = Math.min(st.buf.length - 4, sampleRate / hz - st.a / (1 - st.a));
    // per round: low drone strings ring for about ten seconds, note strings for a few
    st.g = 10 ** (-3 / ((drone ? Math.max(3, 11 - hz / 60) : Math.max(1.4, 5 - hz / 250)) * hz));
  }
  // the pluck: the finger's pad pushes the string aside (half a wave, soft: what the jawari blooms from) and the nail snaps off it
  // near the bridge (a short pulse and the same upside down an eighth of the way along: the bright, hollow click at the start)
  pluck(i, force) {
    const st = this.s[i], P = sampleRate / st.hz;
    st.pad = Math.round(P * 0.5); st.w1 = Math.max(6, Math.round(P * 0.07)); st.back = Math.round(P * 0.13);
    st.burst = Math.max(st.pad, st.w1 + st.back); st.bn = st.burst;
    st.force = force; st.since = 0; st.hush = false; st.damp = false;
  }
  push(st) {                                                       // the pluck's shape, sample by sample
    const t = st.burst - st.bn, w = st.w1, pulse = u => (u >= 0 && u < w ? Math.sin(Math.PI * u / w) : 0);
    const pad = t < st.pad ? 0.5 * (1 - Math.cos(TAU * t / st.pad)) * (0.85 + 0.15 * this.noise()) * 0.6 : 0;
    st.bn--;
    return st.force * (pad + SNAP * (pulse(t) - 0.75 * pulse(t - st.back) + 0.12 * this.noise() * Math.exp(-t / w)));
  }
  process(_, [out]) {
    if (this.dead) return false;
    const L = out[0], R = out[1] ?? out[0], n = L.length, k = this.k;
    this.blocks++;
    if (this.blocks % 64 === 0 && k.wander > 0) {                  // tunings wander a few cents, slowly
      for (let i = 0; i < ALL; i++) { this.dv[i] += this.noise() * 0.02 * k.wander - this.drift[i] * 0.002; this.dv[i] *= 0.97; this.drift[i] += this.dv[i]; }
      this.tune();
    }
    this.at = Math.max(this.at + n, currentFrame);                  // where this block starts
    const J = k.jawari, start = this.at - n;
    for (let f = 0; f < n; f++) {
      while (this.q.length && this.q[0].frame <= start + f) {      // its time has come
        const m = this.q.shift();
        if (m.off) { for (let j = N; j < ALL; j++) if (this.s[j].id === m.id) this.s[j].damp = true; continue; }
        if (m.string != null) { this.pluck(m.string, TOUCH[m.string] * Math.max(0.05, Math.min(1, m.force ?? 1))); continue; }
        let i = N;                                                   // a note: the quietest note string takes it
        for (let j = N + 1; j < ALL; j++) if (this.s[j].env < this.s[i].env) i = j;
        this.s[i].note = m.hz; this.s[i].id = m.id; this.fit(this.s[i], m.hz, this.drift[i], false); this.pluck(i, 0.95 * Math.max(0.05, Math.min(1, m.loud ?? 1)));
      }
      if (k.on && !this.clocked && --this.next <= 0) {
        const i = ORDER[this.turn % N], loose = 1 + (k.wander * 0.12) * this.noise();
        this.pluck(i, TOUCH[i] * (0.85 + 0.15 * this.noise()));
        this.next = (k.pace * GAPS[this.turn % N] / GAPS.reduce((a, b) => a + b)) * sampleRate * loose;
        this.turn++;
      }
      let l = 0, r = 0;
      for (let i = 0; i < ALL; i++) {
        const st = this.s[i], b = st.buf, size = b.length;
        if (st.env < 1e-6 && st.bn <= 0) continue;                   // silent: nothing to do
        // the jawari: the further the string swings away from the bridge, the shorter it is for a moment
        const lift = Math.max(0, st.lp) / (0.04 + st.env);
        const len = st.len * (1 - J * JAW * Math.min(1.5, lift));
        let rp = st.w - len; while (rp < 0) rp += size;
        const i0 = Math.floor(rp), fr = rp - i0, y = b[i0] * (1 - fr) + b[(i0 + 1) % size] * fr;
        st.lp = (1 - st.a) * y + st.a * st.lp;
        let x = st.lp * st.g * (st.hush ? 0.995 : st.damp ? 0.9996 : 1);
        if (st.bn > 0) x += this.push(st);
        x = x > 1.5 ? 1.5 : x < -1.5 ? -1.5 : x - x * x * x * 0.04;  // a soft limit, so the loop can't run away
        if (!(x === x)) { b.fill(0); st.lp = 0; st.env = 0; x = 0; }
        b[st.w] = x; st.w = (st.w + 1) % size;
        const ax = x < 0 ? -x : x; st.env += (ax - st.env) * (ax > st.env ? 0.01 : 0.00005);
        l += x * (0.5 - PAN[i] * 0.5); r += x * (0.5 + PAN[i] * 0.5);      // what goes in: a pluck is heard at once, not a wave later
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
