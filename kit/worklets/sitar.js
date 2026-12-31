// SITAR's sound: one main string played with a wire plectrum (the mizrab), two short chikari strings struck for rhythm, and
// eleven sympathetic strings (tarafs) under them that nobody plucks: they ring by themselves when the main string plays a note that is theirs.
// Every string is a delay line the length of its wave with a jawari like TANPURA's (a string that gets a little shorter while it
// swings away from the bridge), only stronger: the sitar's buzz. A gourd colours what comes out.
// A note can be pulled (meend): the string keeps ringing while its length shrinks, so the pitch rises without a new pluck, the way a
// finger pulls the string sideways along a fret. A pulled note either starts from the note before (if it still rings) or is plucked
// on the fret below and pulled up.
// The tarafs only listen: the main string feeds them, they never feed it back, so nothing can run away. Each loop loses a little every round,
// a soft clipper sits in it, and a bad number resets the string.
// Made with processorOptions { set, notes (for measuring offline, where messages come too late) }.
// Messages: { set: { sa (Hz), tarafs: [11 Hz], buzz, taraf, tone } } · { on: { hz, at (context time, s), loud 0..1, id, from (Hz: pluck there, pull to hz) or slide (no pluck) , glide (s) } }
//   · { off: { id, at } } · { chik: { at, force } } (both chikari strings in one stroke; skipped if the main string is plucked within 25 ms) · 'hush' · 'stop'
// It reports about 30 times a second: { amp, hz, base (the fret's pitch the finger is on), since, chik: [amp, since], tarafs: [11 amps] }, for the picture.
const TAU = 2 * Math.PI, T = 11;
let JAW = 0.03, SNAP = 0.85, HALO = 2.5;

class Str {
  constructor(size) { this.buf = new Float64Array(size); this.w = 0; this.jaw = 0.02; this.lp = 0; this.env = 0; this.len = 100; this.a = 0.2; this.g = 0.999; this.since = 99; this.bn = 0; this.force = 0; }
}

class Sitar extends AudioWorkletProcessor {
  constructor({ processorOptions = {} } = {}) {
    super();
    const size = Math.ceil(sampleRate / 30) + 8;
    this.main = new Str(size);  this.chik = [new Str(size), new Str(size)]; this.taraf = Array.from({ length: T }, () => new Str(size));
    this.k = { sa: 147, tarafs: [], buzz: 0.6, taraf: 0.5, tone: 0.55 };
    this.q = []; this.at = 0; this.seed = 5; this.tell = 0; this.restL = this.restR = this.restT = this.restU = 0; this.halo = 0; this.still = 1 - Math.exp(-TAU * 12 / sampleRate);
    this.hz = 220; this.from = 220; this.goal = 220; this.base = 220; this.glide = 0; this.gt = 0; this.id = null; this.damp = false; this.lastPluck = -1e9;
    this.gourd = [[132, 2, 0.45], [290, 2.6, 0.3], [640, 2.4, 0.2], [1900, 1.4, 0.12]].map(([hz, q, g]) => { const w = TAU * hz / sampleRate, a = Math.sin(w) / (2 * q); return { b: g * a / (1 + a), a1: -2 * Math.cos(w) / (1 + a), a2: (1 - a) / (1 + a), x1: 0, x2: 0, y1: 0, y2: 0 }; });
    this.port.onmessage = ({ data }) => {
      if (data === 'stop') this.dead = true;
      else if (data === 'hush') { this.q = this.q.filter(m => m.kind === 'chik'); this.damp = true; this.id = null; }
      else if (data.tweak) ({ JAW = JAW, SNAP = SNAP, HALO = HALO } = data.tweak);
      else if (data.set) { Object.assign(this.k, data.set); this.tune(); }
      else if (data.on) this.queue(data.on, 'on');
      else if (data.off) this.queue(data.off, 'off');
      else if (data.chik) this.queue(data.chik, 'chik');
    };
    if (processorOptions.set) Object.assign(this.k, processorOptions.set);
    this.solo = processorOptions.solo;          // for measuring: 'taraf' = only the sympathetic strings
    if (processorOptions.tweak) ({ JAW = JAW, SNAP = SNAP, HALO = HALO } = processorOptions.tweak);
    for (const m of processorOptions.notes ?? []) this.queue(m, m.kind ?? (m.off ? 'off' : 'on'));
    this.tune();
  }
  queue(m, kind) { this.q.push({ ...m, kind, frame: m.at * sampleRate }); this.q.sort((a, b) => a.frame - b.frame); }
  noise() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }
  // a string's loss and length for a pitch: the loop's lowpass delays it by a/(1-a), taken off
  fit(st, hz, ring, a) {
    hz = Math.min(3000, Math.max(30, hz));
    st.a = a; st.len = Math.min(st.buf.length - 4, sampleRate / hz - a / (1 - a));
    st.g = 10 ** (-3 / (ring * hz));
    st.jaw = (JAW / 0.03) * (0.006 + 0.03 * Math.min(1, hz / 600));   // measured: low strings bloom longest with a gentle jawari, high ones need more
  }
  tune() {
    const k = this.k, dark = 0.06 + 0.4 * (1 - k.tone);
    this.fit(this.main, this.hz, 5.5 - Math.min(3, this.hz / 300), dark);
    this.fit(this.chik[0], k.sa * 2, 2.2, dark * 0.7); this.fit(this.chik[1], k.sa * 4, 1.6, dark * 0.7);
    for (let i = 0; i < T; i++) this.fit(this.taraf[i], k.tarafs[i] ?? k.sa * 2, 6, 0.3 + 0.2 * (1 - k.tone));
  }
  // the mizrab: a wire plectrum near the bridge, so mostly the sharp snap (a short pulse and its reflection) and a little of the finger's push
  pluck(st, force) {
    const P = st.len;
    st.pad = Math.round(P * 0.5); st.w1 = Math.max(4, Math.round(P * 0.05)); st.back = Math.round(P * 0.11);
    st.burst = Math.max(st.pad, st.w1 + st.back); st.bn = st.burst; st.force = force; st.since = 0;
  }
  push(st) {
    const t = st.burst - st.bn, w = st.w1, pulse = u => (u >= 0 && u < w ? Math.sin(Math.PI * u / w) : 0);
    const pad = t < st.pad ? 0.5 * (1 - Math.cos(TAU * t / st.pad)) * 0.3 : 0;
    st.bn--;
    return st.force * (pad + SNAP * (pulse(t) - 0.8 * pulse(t - st.back) + 0.1 * this.noise() * Math.exp(-t / w)));
  }
  // one sample of a string: read a wave back (shorter while it swings off the jawari), lose a little, add what comes in, keep it sane
  ring(st, J, input, loss) {
    const b = st.buf, size = b.length;
    const lift = Math.max(0, st.lp) / (0.04 + st.env);
    const len = st.len * (1 - J * st.jaw * Math.min(1.5, lift));
    let rp = st.w - len; while (rp < 0) rp += size;
    const i0 = Math.floor(rp), fr = rp - i0, y = b[i0] * (1 - fr) + b[(i0 + 1) % size] * fr;
    st.lp = (1 - st.a) * y + st.a * st.lp;
    let x = st.lp * st.g * loss + input;
    if (st.bn > 0) x += this.push(st);
    x = x > 1.5 ? 1.5 : x < -1.5 ? -1.5 : x - x * x * x * 0.04;
    if (!(x === x)) { b.fill(0); st.lp = 0; st.env = 0; x = 0; }
    b[st.w] = x; st.w = (st.w + 1) % size;
    const ax = x < 0 ? -x : x; st.env += (ax - st.env) * (ax > st.env ? 0.01 : 0.00005);
    return x;
  }
  start(m, now) {
    const ringing = this.main.env > 0.004;                    // a let-go string still rings a while: it can be pulled
    this.goal = Math.min(2400, Math.max(40, m.hz)); this.id = m.id; this.damp = false;
    this.gt = Math.max(0.01, m.glide ?? 0.12) * sampleRate; this.glide = 0;
    if (m.slide && ringing) { this.from = this.hz; this.base = this.base || this.hz; return; }      // pulled from the note that rings: no pluck
    this.from = m.from > 0 ? Math.min(this.goal, m.from) : this.goal;
    this.base = this.from; this.hz = this.from; this.tune();
    this.pluck(this.main, 0.9 * Math.max(0.05, Math.min(1, m.loud ?? 1)));
    this.lastPluck = now;
  }
  process(_, [out]) {
    if (this.dead) return false;
    const L = out[0], R = out[1] ?? out[0], n = L.length, k = this.k, M = this.main;
    this.at = Math.max(this.at + n, currentFrame);
    const start = this.at - n, J = k.buzz, feed = 0.0035 * k.taraf, mix = 1.3, halo = HALO * Math.max(0, 2 * k.taraf - 1), soft = 1 - Math.exp(-1 / (0.05 * sampleRate));
    for (let f = 0; f < n; f++) {
      const now = start + f;
      while (this.q.length && this.q[0].frame <= now) {
        const m = this.q.shift();
        if (m.kind === 'on') this.start(m, now);
        else if (m.kind === 'off') { if (m.id === this.id) this.damp = true; }
        else if (m.kind === 'chik') {
          const near = 0.025 * sampleRate, soon = this.q.some(o => o.kind === 'on' && !o.slide && o.frame - now < near);
          if (now - this.lastPluck > near && !soon) { const F = Math.max(0.05, Math.min(1, m.force ?? 1)); this.pluck(this.chik[0], 0.55 * F); this.pluck(this.chik[1], 0.4 * F); }
        }
      }
      // the pull: from where it started to the note, eased in and out, in pitch
      if (this.glide < this.gt && this.hz !== this.goal) {
        this.glide++;
        const u = Math.min(1, this.glide / this.gt), e = u * u * (3 - 2 * u);
        this.hz = this.from * (this.goal / this.from) ** e;
        const dark = M.a; M.len = Math.min(M.buf.length - 4, sampleRate / this.hz - dark / (1 - dark));
      }
      const x = this.ring(M, J, 0, this.damp ? 0.99985 : 1);
      const c0 = this.ring(this.chik[0], J, 0, 1), c1 = this.ring(this.chik[1], J, 0, 1);
      let tl = 0, tr = 0;                                            // the tarafs spread from left to right, high ones to the right
      const drive = (x + 0.3 * (c0 + c1)) * feed;
      for (let i = 0; i < T; i++) { const s = this.taraf[i]; if (feed > 0 || s.env > 1e-6) { const y = this.ring(s, J * 0.5, drive, 1), p = i / (T - 1); tl += y * (1 - p * 0.7); tr += y * (0.3 + p * 0.7); } }
      if (this.solo === 'taraf') { L[f] = R[f] = (tl + tr) / 2; continue; }
      // from the middle of the knob up they step forward, until they are about as loud as the string that is played (below it nothing differs: older racks)
      this.restT += (tl - this.restT) * this.still; this.restU += (tr - this.restU) * this.still; this.halo += (halo - this.halo) * soft;
      if (this.halo > 1e-5) { tl += (tl - this.restT) * this.halo; tr += (tr - this.restU) * this.halo; }
      const l = x * 0.55 + c0 * 0.35 + c1 * 0.15 + tl * mix, r = x * 0.45 + c0 * 0.15 + c1 * 0.35 + tr * mix;
      let body = 0; const mid = (l + r) * 0.5;
      for (const g of this.gourd) { const yy = g.b * (mid - g.x2) - g.a1 * g.y1 - g.a2 * g.y2; g.x2 = g.x1; g.x1 = mid; g.y2 = g.y1; g.y1 = yy; body += yy; }
      // pushed one way only, the strings swing round a place beside zero: that is taken off (nobody hears it, but it takes up room)
      const a = (l + body) * 0.4, b = (r + body) * 0.4; this.restL += (a - this.restL) * this.still; this.restR += (b - this.restR) * this.still; L[f] = a - this.restL; R[f] = b - this.restR;
    }
    const dt = n / sampleRate; M.since += dt; this.chik[0].since += dt;
    if ((this.tell += n) >= sampleRate / 30) {
      this.tell = 0;
      this.port.postMessage({ amp: M.env, hz: this.hz, base: this.base, since: M.since, chik: [this.chik[0].env, this.chik[0].since], tarafs: this.taraf.map(s => s.env) });
    }
    return true;
  }
}
registerProcessor('hb-sitar', Sitar);
