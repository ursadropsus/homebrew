// The players of an ORCHESTRA section. Every note is played by several people: each has an own string, seat, start, pitch drift and
// vibrato, so twelve violins are twelve violins and one is a soloist. Their sound runs through the body of their instrument.
// Made with processorOptions { instruments, first }: the table from devices/orchestra.js, and messages that are there from the start.
//   { on: id, at, hz, ins, how, n, loud, bow }   how: 0 long, 1 short, 2 plucked, 3 trembling · n: players · bow: 0 soft start .. 1 hard
//   { off: id, at }                              the bow is lifted (short and plucked notes end by themselves)
//   { still: 1 }                                 everyone stops
// An instrument with `modes` is struck: a bank of tones that ring and fade, as many hits as you like on the same one. One with `harp` is plucked.
// For both: how 0 lets it ring, 1 is stopped at once, 3 repeats until `off`. ring: how long they sound (0..1); bow: soft or hard sticks.
// Knobs that move while notes sound: dyn (how loud the conductor wants it: louder is brighter too), vib, tone, real (0 made here, 1 recorded),
// bend (half-tones: everything that sounds is moved by that much), size (-1 tiny .. 1 giant instruments), loose (0.5 as people are, 1 all over the place), slow (how long notes come and go).
// Also in a message: take = which kind of recording (long, short, pluck, tremble, mute, hit), kind = what the made players play on (0 = their own
// instrument, see KINDS), mute, grow (starts soft and swells), trill (goes to and fro between this note and one this many times as high).
// Recordings come once as { record: name, rate, L, R, takes } (kit/recordings.js) and are shared by all sections.
const VOICES = 10, MOST = 12, CTRL = 16, TAU = 2 * Math.PI, LONG = 0, SHORT = 1, PLUCK = 2, TREMBLE = 3, PLUCKERS = 4, LINE = 4096, STRUCK = 12, HITS = 14;
const tapes = globalThis.hbTapes ??= {};                          // name -> { rate, L, R, takes: { how: { soft, loud: [take], from low to high } } }
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// what else the made players can play on. peaks: the body (Hz, for a section in the middle), wave: how the tone is made, cut: how bright it is, loose, vib: times the usual
const KINDS = [null,
  { wave: 0, peaks: [[700, 7, 22], [1150, 9, 19], [2650, 9, 17], [3500, 8, 12]], cut: 0.32, loose: 1.5, vib: 2, gain: 0.95, voice: true },      // voices
  { wave: 1, peaks: [], cut: 2, loose: 0.6, vib: 0.5, gain: 0.9 },      // glass
  { wave: 2, peaks: [], cut: 2, loose: 0.15, vib: 0.15, gain: 0.8 },      // organ
  { wave: 0, peaks: [], cut: 1.5, loose: 2.1, vib: 0.4, gain: 1.1 }];      // synth
const MUTED = [[300, 1, -9], [1500, 2, 10], [2900, 2.4, 7]];
// struck things can be of another stuff too: wood, glass, electric [times the pitch, loudness, seconds, seconds to come up]
const STUFF = [null, [[1, 1, 0.5], [3.93, 0.35, 0.18], [9.24, 0.16, 0.08]], [[1, 1, 5, 0.004], [2.32, 0.5, 3.6], [4.25, 0.3, 2.2], [6.63, 0.2, 1.2], [9.4, 0.1, 0.7]], [[1, 1, 3.4], [2, 0.25, 2.2], [6.27, 0.22, 0.25], [14.1, 0.1, 0.1]]];
const saw = (p, d) => { let w = 1 - 2 * p; if (p < d) { const u = p / d; w += u + u - u * u - 1; } else if (p > 1 - d) { const u = (p - 1) / d; w += u * u + u + u + 1; } return w; };
const bend = p => (p < 0.5 ? 16 * p * (0.5 - p) : -16 * (p - 0.5) * (1 - p));      // nearly a sine, once round for 0..1

const age = v => v.t0 + (v.keep ? 1e6 : 0);                         // who has to go first when there are too many: the oldest, but players held on the stage last
const L_ = new Float32Array(128), R_ = new Float32Array(128);

class Players extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [['dyn', 0.6], ['vib', 0.5], ['tone', 0.5], ['real', 0], ['size', 0], ['loose', 0.5], ['slow', 0], ['bend', 0]].map(([name, defaultValue]) => ({ name, defaultValue, minValue: name === 'bend' ? -12 : name === 'size' ? -1 : 0, maxValue: name === 'bend' ? 12 : 1, automationRate: 'k-rate' }));
  }
  constructor({ processorOptions: { instruments, first = [] } }) {
    super();
    Object.assign(this, { waiting: [], voices: [], rolls: [], seed: 7, at: -1, dyn: null });
    this.sets = instruments; this.ins = []; this.made = {}; this.X = new Float32Array(128); this.Y = new Float32Array(128);
    const hear = m => {
      if (m === 'stop') this.dead = true;
      else if (m.record) tapes[m.record] = m;
      else if (m.still) { this.waiting = []; this.rolls = []; for (const v of this.voices) { v.off = 0; v.hush = true; } }
      else this.waiting.push(m);
    };
    this.port.onmessage = ({ data }) => hear(data);
    first.forEach(hear);
  }
  dice() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  // what the wood does: resonances, and nothing below the lowest string
  body({ peaks, floor }, size = 0) {
    const f = 2 ** -size;
    const bank = peaks.map(([at, q, db]) => { const hz = Math.min(at * f, sampleRate * 0.45); const A = 10 ** (db / 40), w = TAU * hz / sampleRate, a = Math.sin(w) / (2 * q), c = -2 * Math.cos(w), n = 1 + a / A; return [(1 + a * A) / n, c / n, (1 - a * A) / n, c / n, (1 - a / A) / n]; });
    { const w = TAU * floor / sampleRate, a = Math.sin(w) / 1.414, c = Math.cos(w), n = 1 + a; bank.push([(1 + c) / 2 / n, -(1 + c) / n, (1 + c) / 2 / n, -2 * c / n, (1 - a) / n]); }
    return bank.map(k => ({ k, z: new Float64Array(4) }));
  }
  // an instrument as it is wanted: its own, of another kind, muted, or only a place for its recordings
  who(i, kind = 0, mute = false, tape = false) {
    const key = [i, kind, mute, tape].join();
    if (this.made[key]) return this.made[key];
    const q = this.sets[i], K = tape || q.modes ? null : KINDS[kind], at = q.low ? clamp((Math.sqrt(q.low * q.high) / 480) ** 0.28, 0.7, 1.4) : 1;
    const t = { ...q, i, kind, K, stuff: STUFF[kind], peaks: tape ? (mute ? MUTED : []) : [...(K ? K.peaks.map(([hz, w, db]) => [hz * at, w, db]) : q.peaks), ...(mute ? MUTED : [])], floor: tape ? 25 : q.floor, tape, size: 0, L: new Float32Array(128), R: new Float32Array(128), rest: 0, used: false, busy: false };
    if (tape) t.harp = 0;
    t.bank = this.body(t); this.ins.push(t);
    return this.made[key] = t;
  }
  start(m) {
    const q = this.sets[m.ins], tape = tapes[q.name], k = this.k ?? { real: 0 };
    if ((q.modes || q.harp) && m.how === TREMBLE && !m.again) { this.rolls.push({ m, next: m.at, off: Infinity }); return; }
    if (tape && k.real > 0.02) this.startTape(m, tape);
    if (!tape || k.real < 0.98) this.startMade(tape && k.real > 0.3 ? { ...m, n: Math.min(5, m.n) } : m);      // next to a recording a few are enough
  }
  startMade(m) {
    const t = this.who(m.ins, m.kind, m.mute);
    if (t.modes || (t.harp && t.stuff)) { this.strike(m, t); return; }
    const pluck = m.how === PLUCK || !!t.harp, n = Math.max(1, Math.min(pluck ? PLUCKERS : MOST, m.n));
    const live = this.voices.filter(v => !v.hush && !v.tape);
    if (live.length >= VOICES) live.reduce((a, b) => ((b.off < a.off || (b.off === a.off && age(b) < age(a))) ? b : a)).hush = true;
    const A = () => new Float64Array(n), v = { ...m, t, n, t0: m.at, off: Infinity, hush: false, age: 0, fL: [0, 0], fR: [0, 0], ln: 0, peak: 0,
      ph: A(), det: A(), dr: A(), dv: A(), vp: A(), vr: A(), l: A(), r: A(), late: A(), amp: A(), goal: A(), tp: A(), tr: A(), scoop: A(), jp: A(), inc: A() };
    const apart = 1 - m.bow * 0.75;
    for (let i = 0; i < n; i++) {
      const side = n > 1 ? i / (n - 1) * 2 - 1 : 0, pan = Math.max(-1, Math.min(1, t.seat[0] + side * t.seat[1])), a = (pan + 1) * Math.PI / 4;
      v.l[i] = Math.cos(a); v.r[i] = Math.sin(a);
      v.ph[i] = this.dice(); v.det[i] = n > 1 ? (this.dice() + this.dice() - 1) * 13 : 0; v.dr[i] = this.dice() * TAU; v.dv[i] = 0.2 + this.dice() * 0.5;
      v.vp[i] = this.dice() * TAU; v.vr[i] = t.vibrato[0] * (0.9 + this.dice() * 0.2); v.late[i] = n > 1 ? this.dice() * (pluck ? 0.014 : 0.006 + 0.05 * apart) : 0;
      v.tp[i] = this.dice() * Math.PI; v.tr[i] = 8.5 + this.dice() * 3; v.scoop[i] = -(8 + 22 * this.dice()) * (0.4 + m.bow); v.jp[i] = this.dice() * TAU;
    }
    v.scale = t.gain * (t.K && !pluck ? t.K.gain : 1) / Math.sqrt(n) * (pluck ? t.pluck : m.how === SHORT ? 1.25 : 1) * 0.5;
    // a short note is one stroke of the bow
    if (m.how === SHORT) v.off = m.at + 0.05 + 0.11 * (1 - m.bow) + Math.min(0.06, 6 / m.hz);
    v.damp = t.harp && m.how === SHORT ? m.at + 0.12 : Infinity;
    if (pluck) this.pluck(v);
    t.used = true;
    this.voices.push(v);
  }
  // ---------- recordings ----------
  startTape(m, tape) {
    const t = this.who(m.ins, 0, !!m.mute && !tape.takes.mute, true), k = this.k, T = tape.takes, hit = !!T.hit, ends = hit || m.how === SHORT || m.how === PLUCK;
    const size = 2 ** (k.size * 1.3), near = (set, nth = 0) => {      // the recording nearest to a note, or the nth nearest
      const want = Math.log2(m.hz * size), far = x => Math.abs(Math.log2(x.hz) - want), all = [...set].sort((a, b) => far(a) - far(b)), best = all[0];
      return far(all[nth] ?? best) < 0.45 ? all[nth] : best;
    };
    const live = this.voices.filter(v => v.tape && !v.hush && v.ends === ends);
    if (live.length >= (ends ? HITS : VOICES)) live.reduce((a, b) => ((b.off < a.off || (b.off === a.off && age(b) < age(a))) ? b : a)).hush = true;
    const alone = !hit && m.n <= 2 && T.solo && m.take === 'long', set = hit ? T.hit : alone ? T.solo : m.take === 'long' && k.vib < 0.3 && T.plain ? T.plain : T[m.take] ?? T.long, one = t.one || alone;
    // twelve people: several recordings at once, each from a neighbouring note, so that no two are the same
    const n = hit || (ends && !one) ? 1 : one ? Math.min(ends ? 3 : 4, m.n) : m.n <= 4 ? 1 : m.n <= 8 ? 2 : 3;
    const v = { ...m, t, tape, ends, hit, t0: m.at, off: Infinity, hush: false, peak: 1, env: 0, zl: 0, zr: 0, yl: 0, yr: 0 };
    v.desks = Array.from({ length: n }, (_, i) => {
      const side = n > 1 ? i / (n - 1) * 2 - 1 : 0, a = (clamp(t.seat[0] + side * t.seat[1] * 0.8, -1, 1) + 1) * Math.PI / 4, reads = [], add = (set, role) => {
        const layers = role === 'bite' ? ['loud'] : t.fixed ? set.all.map((_, i) => i) : set.soft.length ? ['soft', 'loud'] : ['loud'];
        for (const at of layers) { const x = t.fixed ? set.all[at] : near(set[at], i % 3); reads.push({ x, role, layer: t.fixed ? at / (set.all.length - 1) : at === 'soft' ? 0 : 1, of: layers.length, pos: x.start * tape.rate, end: (x.start + x.long) * tape.rate, g: null, q: -1 }); }
      };
      add(set, 'note');
      if (!ends && m.how === LONG && m.bow > 0.6 && T.short && !m.grow) add(T.short, 'bite');
      return { l: Math.cos(a) * 1.2, r: Math.sin(a) * 1.2, reads, det: n > 1 ? (this.dice() + this.dice() - 1) * (one ? 14 : 7) : 0, dr: this.dice() * 6.28, dv: 0.15 + this.dice() * 0.4, vp: this.dice() * 6.28, vr: 5 + this.dice(), late: i ? this.dice() * (one ? 0.045 : 0.03) : 0 };
    });
    v.scale = t.gain * (t.taped ?? 1) * (hit ? 1 : m.how === PLUCK ? 1.05 : m.how === SHORT ? 0.95 : 1) * (m.mute && T.mute ? 0.8 : 1) / Math.sqrt(n);
    v.damp = hit && m.how === SHORT ? m.at + 0.1 : Infinity;
    if (m.again) v.env = 1;
    t.used = true;
    this.voices.push(v);
  }
  // round in circles without a circle: near its end, the tape goes over into another place of the steady part, where the waves lie on top of each other
  jump(r, rate, hz) {
    const from = (r.x.start + r.x.steady) * rate, long = r.end - from, fade = Math.min(0.35 * rate, long * 0.3), room = long - fade * 2.2, base = from + this.dice() * Math.max(0, room), { L } = this.tapeNow, per = rate / hz, step = per / 24, p = Math.round(r.pos);
    let best = 0, top = -2;
    for (let lag = 0; lag < per; lag += Math.max(1, per / 48)) {
      let ab = 0, aa = 1, bb = 1; const q = Math.round(base + lag);
      for (let i = 0; i < 60; i++) { const o = Math.round(i * step), a = L[p + o], b = L[q + o]; ab += a * b; aa += a * a; bb += b * b; }
      const c = ab / Math.sqrt(aa * bb); if (c > top) { top = c; best = lag; }
    }
    r.q = base + best; r.f = 0; r.fade = fade; r.c = clamp(top, 0, 1);
  }
  // a trill: where it is now, 1 or the other note, with a little slide between
  flutter(v, age, len) { const goal = age > 0.07 && Math.floor((age - 0.07) * 14.5) % 2 === 0 ? v.trill : 1, was = v.to ?? 1; return was + (goal - was) * (1 - Math.exp(-len / sampleRate / 0.006)); }
  // adds n samples of the tape to X and Y, from loudness g0 to g1
  read(pos, inc, from, n, g0, g1) {
    const { L, R } = this.tapeNow, { X, Y } = this, d = (g1 - g0) / n, most = L.length - 3; let g = g0 / 32768; const dg = d / 32768;
    for (let s = from, e = from + n; s < e; s++) {
      const i = pos | 0, f = pos - i; pos += inc; g += dg; if (i < 1 || i > most) continue;
      const a = L[i - 1], b = L[i], c = L[i + 1], h = L[i + 2], a2 = R[i - 1], b2 = R[i], c2 = R[i + 1], h2 = R[i + 2];
      const k1 = (c - a) * 0.5, k2 = a - 2.5 * b + 2 * c - 0.5 * h, k3 = (h - a) * 0.5 + 1.5 * (b - c), m1 = (c2 - a2) * 0.5, m2 = a2 - 2.5 * b2 + 2 * c2 - 0.5 * h2, m3 = (h2 - a2) * 0.5 + 1.5 * (b2 - c2);
      X[s] += (((k3 * f + k2) * f + k1) * f + b) * g; Y[s] += (((m3 * f + m2) * f + m1) * f + b2) * g;
    }
  }
  playTape(v, from, N, t, k) {
    const n = N - from; if (n <= 0) return;
    const { X, Y } = this, { tape } = v, now = t + from / sampleRate, age = now - v.t0, ended = now >= v.off || v.hush, loose = 2 ** ((k.loose - 0.5) * 6), slow = k.slow ** 2 * 3, dt = n / sampleRate;
    this.tapeNow = tape;
    const grow = v.grow ? 0.08 + 0.92 * Math.min(1, Math.max(0, age) / 1.7) ** 1.6 : 1, dyn = k.dyn * grow, force = 0.1 + 0.9 * dyn ** 1.5, kd = clamp(dyn * (0.35 + 0.65 * v.loud) * (v.hit ? 0.6 + 0.8 * v.bow : 1), 0, 1);
    // coming and going
    const on = slow + (v.ends ? 0.0015 : v.how === TREMBLE ? 0.03 : 0.012 + 0.22 * (1 - Math.min(1, v.bow * 1.4)) ** 2), tau = v.hush ? 0.015 : t > v.damp ? 0.05 : ended && !v.ends ? 0.13 + slow : on, goal = v.hush || t > v.damp || (ended && !v.ends) ? 0 : 1;
    const e0 = v.env, e1 = v.env = goal + (e0 - goal) * Math.exp(-dt / tau), ring = v.hit && v.ring < 0.5 ? Math.exp(-age * 6.9 / (6 * 2 ** ((v.ring - 0.5) * 8))) : 1;
    const lev = v.loud * force * v.scale * ring * Math.sin(clamp(k.real, 0, 1) * Math.PI / 2) * 1.6, a0 = (v.lev ?? lev) * e0, a1 = lev * e1; v.lev = lev;
    X.fill(0); Y.fill(0);
    let left = false;
    if (v.trill) v.to = this.flutter(v, age, n);
    const L = v.t.L, R = v.t.R, cut = 1 - Math.exp(-6.2832 * Math.min(9000, 900 + v.hz * 1.5) / sampleRate), up = 2 ** ((k.tone - 0.5) * 5 + (v.hit ? (v.bow - 0.5) * 2 : (kd - 0.5) * 0.8)), low = k.tone < 0.5 ? 1 - Math.exp(-6.2832 * 18000 * 2 ** ((k.tone - 0.5) * 8) / sampleRate) : 1;
    for (const d of v.desks) {
      const mine = age - d.late * loose; if (mine < 0 && !(d.late === 0)) { left = true; continue; }
      const vib = v.ends || v.how === TREMBLE ? 0 : Math.max(0, k.vib - 0.5) * 2 * 26 * Math.min(1, Math.max(0, mine - 0.15) / 0.5);
      const cents = d.det * loose + Math.min(40, 2.5 * loose) * Math.sin(d.dr + age * d.dv * 6.28) + (vib ? vib * Math.sin(d.vp + age * d.vr * 6.28) : 0);
      for (const r of d.reads) {
        if (r.done) continue;
        const bite = r.role === 'bite', inc = k.up * (v.t.fixed ? 2 ** -k.size : v.hz * (v.trill ? v.to : 1) / r.x.hz) * (1 + cents * 0.00057779) * tape.rate / sampleRate;
        // soft and loud are two recordings: the conductor goes from one to the other
        const w = bite ? (v.bow - 0.6) * 2 : r.of === 1 ? 1 : r.of === 2 ? Math.sin((r.layer ? ease((kd - 0.15) / 0.6) : 1 - ease((kd - 0.15) / 0.6)) * Math.PI / 2) : Math.max(0, 1 - Math.abs(kd - r.layer) * (r.of - 1)) ** 0.5;
        const w0 = r.g ?? w; r.g = w;
        if (r.x.steady && !bite && r.q < 0 && r.pos + Math.min(0.35 * tape.rate, (r.x.long - r.x.steady) * tape.rate * 0.3) * 1.02 + n * inc > r.end) this.jump(r, tape.rate, r.x.hz);
        const quiet = w < 0.01 && w0 < 0.01;
        if (r.q >= 0) {
          const f0 = r.f, f1 = r.f = Math.min(1, f0 + n * inc / r.fade), gain = (f, out) => { const x = f * Math.PI / 2; return (out ? Math.cos(x) : Math.sin(x)) / Math.sqrt(1 + r.c * Math.sin(2 * x)); };
          if (!quiet) { this.read(r.pos, inc, from, n, w0 * gain(f0, true), w * gain(f1, true)); this.read(r.q, inc, from, n, w0 * gain(f0), w * gain(f1)); }
          r.pos += n * inc; r.q += n * inc; if (f1 >= 1) { r.pos = r.q; r.q = -1; }
        } else { if (!quiet) this.read(r.pos, inc, from, n, w0, w); r.pos += n * inc; }
        if (r.pos >= r.end && (bite || !r.x.steady)) r.done = true; else left = true;
      }
      // where they sit: the middle of the recording goes there, its width stays a little
      for (let s = from; s < N; s++) { const x = X[s], y = Y[s]; if (x === 0 && y === 0) continue; const m = (x + y) * 0.5, w = (x - y) * 0.4; X[s] = Y[s] = 0; L_[s] += m * d.l + w; R_[s] += m * d.r - w; }
    }
    let { zl, zr, yl, yr } = v; const da = (a1 - a0) / n; let a = a0;
    for (let s = from; s < N; s++) {
      const x = L_[s], y = R_[s]; L_[s] = R_[s] = 0; a += da;
      zl += (x - zl) * cut; zr += (y - zr) * cut;
      yl += (zl + (x - zl) * up - yl) * low; yr += (zr + (y - zr) * up - yr) * low;
      L[s] += yl * a; R[s] += yr * a;
    }
    Object.assign(v, { zl, zr, yl, yr });
    v.peak = !left ? 0 : goal ? 1 : e1;
  }
  // a plucked string: its shape runs round a delay line and loses its edge
  pluck(v) {
    const { t, n } = v, spot = 0.23, ring = t.ring * (220 / v.hz) ** 0.45 * (t.harp ? 2 ** ((v.ring - 0.5) * 3) : 1);
    const up = this.k?.up ?? 1;
    v.lines = Array.from({ length: n }, (_, i) => {
      const hz = up * v.hz * 2 ** (v.det[i] * 0.5 / 1200), soft = Math.min(0.97, (t.harp ?? 0.34) + (t.harp ? 0.12 : 0.4) * v.loud + Math.min(t.harp ? 0.1 : 0.2, hz / 5000)), wait = sampleRate / hz - (1 - soft) / soft - 0.5, size = Math.ceil(wait) + 2;
      const line = new Float32Array(LINE); let y = 0, sum = 0; const edge = t.harp ? 0.1 + 0.5 * v.bow * v.loud : 0.18 + 0.5 * v.loud ** 1.5;
      for (let k = 0; k < size; k++) { const u = k / size, x = (u < spot ? 1 - spot : -spot) + (this.dice() - 0.5) * 0.22; y += (x - y) * edge; line[k] = y; sum += y; }
      for (let k = 0; k < size; k++) line[k] -= sum / size;
      return { line, w: size, wait, soft, y: 0, per: sampleRate / hz * up, open: wait - sampleRate / hz, up, keep: 10 ** (-3 / (ring * hz)), late: Math.round(v.late[i] * sampleRate) };
    });
    v.off = v.at + ring * 1.3;
  }

  // ---------- things that are struck ----------
  strike(m, t) {
    const hz = (t.fixed ?? m.hz) * (t.fixed ? 2 ** -(this.k?.size ?? 0) : 1), modes = t.stuff ?? t.modes, ref = t.ref ?? (t.fixed ? hz : 330), k = this.k ?? { dyn: 0.6, tone: 0.5 };
    let v = this.voices.find(v => v.D && v.ins === m.ins && !v.hush && v.t === t && Math.abs(v.hz / hz - 1) < 0.002);
    if (!v) {
      const live = this.voices.filter(v => v.D && !v.hush), A = () => new Float64Array(modes.length);
      if (live.length >= STRUCK) live.reduce((a, b) => (b.peak < a.peak ? b : a)).hush = true;
      v = { ins: m.ins, t, hz, t0: m.at, off: Infinity, hush: false, damp: Infinity, peak: 1, c: A().fill(1), s: A(), w: A(), cw: A(), sw: A(), D: A(), B: A(), d: A(), b: A(), l: A(), r: A(), nz: 0, nd: 0, hi: 0, lo: 0, from: m.at };
      this.voices.push(v);
    }
    const f = m.loud * (0.2 + 0.8 * k.dyn ** 1.3), cut = (t.stuff ? Math.max(t.tone, hz * 3) : t.tone) * 2 ** -(this.k?.size ?? 0) * 2 ** ((k.tone - 0.5) * 3 + (f - 0.5) * 2.2 + (m.bow - 0.5) * 2.4), long = 2 ** ((m.ring - 0.5) * 4) * (t.fixed && !t.stuff ? 1 : (ref / hz) ** 0.45), come = (this.k?.slow ?? 0) ** 2 * 0.9;
    v.from = Math.max(v.from, m.at); v.damp = m.how === SHORT ? m.at + 0.1 : Infinity;
    modes.forEach(([ratio, amp, sec, rise = 0.0012], i) => {
      const w = hz * ratio; if (w > sampleRate * 0.43) return;
      const add = (t.stuff ? 1.15 : 1) * f * amp * t.gain * 0.5 / (1 + (w / cut) ** 2), was = v.D[i] - v.B[i], pan = (t.seat[0] + t.seat[1] * Math.sin(i * 2.4) + 1) * Math.PI / 4;
      v.w[i] = w; v.up = 0;                                                              // tuned in playStruck
      v.D[i] = Math.hypot(v.D[i], add); v.B[i] = v.D[i] - was;                          // what rings goes on, and more comes to it
      v.d[i] = Math.exp(-6.9078 / (sec * long * sampleRate)); v.b[i] = Math.exp(-1 / ((rise + come) * sampleRate));
      v.l[i] = Math.cos(pan); v.r[i] = Math.sin(pan);
    });
    if (t.noise && !t.stuff && come < 0.05) { v.nz = Math.hypot(v.nz, f * f * t.noise[0] * t.gain * (0.4 + 1.2 * m.bow)); v.nd = Math.exp(-6.9078 / (t.noise[1] * (t.noise[1] > 0.5 ? long : 1) * sampleRate)); }
    t.used = true;
  }
  playStruck(v, N, t) {
    const { L, R } = v.t, wet = this.k.real > 0 && tapes[v.t.name] ? Math.cos(this.k.real * Math.PI / 2) : 1, from = Math.max(0, Math.min(N, Math.round((v.from - t) * sampleRate))), stop = v.hush ? Math.exp(-1 / (0.008 * sampleRate)) : t > v.damp ? Math.exp(-1 / (0.05 * sampleRate)) : 1;
    let top = 0;
    if (v.up !== this.k.up) { v.up = this.k.up; for (let i = 0; i < v.D.length; i++) { const w = Math.min(TAU * v.w[i] * v.up / sampleRate, 3); v.cw[i] = Math.cos(w); v.sw[i] = Math.sin(w); } }
    for (let i = 0; i < v.D.length; i++) {
      let D = v.D[i]; if (D < 1e-6) continue;
      const cw = v.cw[i], sw = v.sw[i], d = v.d[i] * stop, b = v.b[i] * stop, l = v.l[i], r = v.r[i]; let c = v.c[i], s = v.s[i], B = v.B[i];
      for (let n = v.old ? 0 : from; n < N; n++) { const x = c * cw - s * sw; s = s * cw + c * sw; c = x; const o = s * (D - B) * wet; L[n] += o * l; R[n] += o * r; D *= d; B *= b; }
      const fix = 1 / Math.hypot(c, s); v.c[i] = c * fix; v.s[i] = s * fix; v.D[i] = D; v.B[i] = B; top += D;
    }
    if (v.nz > 1e-5) {
      const gh = 1 - Math.exp(-TAU * v.t.noise[2] / sampleRate), gl = 1 - Math.exp(-TAU * v.t.noise[3] / sampleRate), l = v.l[0], r = v.r[0]; let { nz, hi, lo } = v;
      for (let n = v.old ? 0 : from; n < N; n++) { const x = (this.dice() - 0.5) * nz; hi += (x - hi) * gh; lo += (x - hi - lo) * gl; L[n] += lo * l * wet; R[n] += lo * r * wet; nz *= v.nd * stop; }
      Object.assign(v, { nz, hi, lo }); top += nz;
    }
    v.old = true; v.peak = top;
  }

  // ---------- one stretch of a note ----------
  play(v, from, to, t, k) {
    const { L, R, K, brass } = v.t, how = v.how, loose = 2 ** ((k.loose - 0.5) * 6) * (K ? K.loose : brass || v.t.blown ? 0.7 : 1), slow = k.slow ** 2 * 3, wave = K ? K.wave : v.t.wave ?? 0, clean = K && wave, big = 2 ** (-k.size * 0.8), wet = k.real > 0 && tapes[v.t.name] ? Math.cos(k.real * Math.PI / 2) : 1, vibs = K ? K.vib : 1;
    let { ln } = v;
    for (let a = from; a < to; a += CTRL) {
      const b = Math.min(to, a + CTRL), len = b - a, now = t + a / sampleRate, age = now - v.t0, ended = now >= v.off || v.hush;
      const grow = v.grow ? 0.08 + 0.92 * Math.min(1, Math.max(0, age) / 1.7) ** 1.6 : 1, dyn = k.dyn * grow, force = 0.1 + 0.9 * dyn ** 1.5, loud = v.loud * force * wet;
      // the louder, the brighter; and a hard start has an edge that goes away
      const bite = brass ? -1.6 * Math.exp(-age / 0.045) + v.bow * 0.8 * Math.exp(-age / 0.12) : how === SHORT ? 1.6 * Math.exp(-age / 0.05) : v.bow * 0.9 * Math.exp(-age / 0.09), cut = Math.min(15000, Math.max(v.hz * 1.6, v.t.tone * (K ? K.cut : 1) * big * 2 ** ((k.tone - 0.5) * 3.2 + (dyn * v.loud ** 0.5 - 0.6) * (brass ? 3.6 : 2.6) + bite))), g = 1 - Math.exp(-TAU * cut / sampleRate);
      const tauOn = how === SHORT ? 0.012 : 0.3 * 0.035 ** v.bow + slow, tauOff = v.hush ? 0.012 : how === SHORT ? 0.045 : 0.1 + slow, kOn = 1 - Math.exp(-len / sampleRate / tauOn), kOff = 1 - Math.exp(-len / sampleRate / tauOff);
      const vib = how === SHORT ? 0 : Math.min(1, Math.max(0, (age - 0.12) / 0.5)) * k.vib * 2 * v.t.vibrato[1] * vibs, rasp = (0.02 + 0.1 * Math.exp(-age / 0.04) * (0.3 + v.bow) + (how === TREMBLE ? 0.035 : 0)) * v.t.rasp * (clean ? 0 : 1);
      if (v.trill) v.to = this.flutter(v, age, len);
      let top = 0;
      for (let i = 0; i < v.n; i++) {
        const mine = age - v.late[i] * loose, sway = 1 + 0.1 * Math.sin(v.jp[i] + age * 5.3 * v.dv[i] * 3);
        const cents = v.det[i] * loose + Math.min(40, 4 * loose) * Math.sin(v.dr[i] + age * v.dv[i] * TAU) + (vib ? vib * Math.sin(v.vp[i] + age * v.vr[i] * TAU) : 0) + (mine > 0 ? v.scoop[i] * Math.exp(-mine / 0.035) : v.scoop[i]) * (clean ? 0 : 1);
        v.inc[i] = k.up * v.hz * (v.trill ? v.to : 1) * (1 + cents * 0.00057779) / sampleRate;
        const shake = how === TREMBLE ? 0.16 + 1.04 * Math.abs(Math.sin(v.tp[i] + age * v.tr[i] * Math.PI)) ** 0.8 : 1, goal = mine < 0 || ended ? 0 : sway * shake;
        const was = v.amp[i]; v.goal[i] = was + (goal - was) * (goal > was ? (how === TREMBLE && age > 0.3 ? 0.14 : kOn) : ended ? kOff : 0.14);
        top = Math.max(top, v.goal[i]);
      }
      const lev = loud * v.scale, [l1, l2] = v.fL, [r1, r2] = v.fR; let a1 = l1, a2 = l2, b1 = r1, b2 = r2;
      for (let s = a; s < b; s++) {
        const f = (s - a) / len; let x = 0, y = 0, all = 0;
        for (let i = 0; i < v.n; i++) {
          const d = v.inc[i]; let p = v.ph[i] + d; if (p >= 1) p -= 1; v.ph[i] = p;
          let w;
          if (wave === 1) w = 0.8 * bend(p) + 0.22 * bend(p * 3 % 1) + 0.1 * bend(p * 5 % 1);
          else if (wave === 2) w = 0.45 * bend(p) + 0.3 * bend(p * 2 % 1) + 0.2 * bend(p * 3 % 1) + 0.2 * bend(p * 4 % 1) + 0.1 * bend(p * 6 % 1) + 0.08 * bend(p * 8 % 1);
          else if (wave === 3) w = 0.6 * (saw(p, d) - saw(p < 0.5 ? p + 0.5 : p - 0.5, d));
          else if (wave === 4) w = 0.75 * bend(p) + 0.24 * bend(p * 2 % 1) + 0.09 * bend(p * 3 % 1);
          else { w = 1 - 2 * p;                                                      // how a bowed string moves: a slow pull and a quick slip
          if (p < d) { const u = p / d; w += u + u - u * u - 1; } else if (p > 1 - d) { const u = (p - 1) / d; w += u * u + u + u + 1; } }
          const e = v.amp[i] + (v.goal[i] - v.amp[i]) * f; w *= e; all += e; x += w * v.l[i]; y += w * v.r[i];
        }
        const nz = this.dice() - 0.5, hiss = (nz - ln) * rasp * all; ln = nz; x += hiss; y += hiss * 0.8;
        a1 += (x - a1) * g; a2 += (a1 - a2) * g; b1 += (y - b1) * g; b2 += (b1 - b2) * g;
        L[s] += a2 * lev; R[s] += b2 * lev;
      }
      v.fL[0] = a1; v.fL[1] = a2; v.fR[0] = b1; v.fR[1] = b2;
      for (let i = 0; i < v.n; i++) v.amp[i] = v.goal[i];
      v.peak = ended ? top : 1;
    }
    v.ln = ln;
  }
  playPluck(v, from, to, t, k) {
    const { L, R } = v.t, lev = v.loud * (0.2 + 0.8 * k.dyn ** 1.3) * v.scale * (k.real > 0 && tapes[v.t.name] ? Math.cos(k.real * Math.PI / 2) : 1), swell = k.slow > 0.02 ? k.slow ** 2 * 3 * sampleRate : 0, start = Math.round((t - v.t0) * sampleRate);
    v.lines.forEach((q, i) => {
      const { line, wait, soft } = q, keep = v.hush ? 0.97 : q.keep, gl = lev * v.l[i], gr = lev * v.r[i], goal = q.up === k.up ? wait : clamp(q.open + q.per / k.up, 1.05, LINE - 200), step = (goal - wait) / (to - from); let { w, y } = q, long = wait, whole = Math.floor(wait), part = wait - whole;
      for (let s = from; s < to; s++) {
        if (step) { long += step; whole = Math.floor(long); part = long - whole; }
        if (start + s < q.late) continue;
        const a = line[(w - whole + LINE) & LINE - 1], b = line[(w - whole - 1 + LINE) & LINE - 1], x = a + (b - a) * part;
        y += (x - y) * soft; const o = y * keep; line[w & LINE - 1] = o; w++;
        const e = swell ? 1 - Math.exp(-(start + s - q.late) / swell) : Math.min(1, (start + s - q.late) / 40); L[s] += o * gl * e; R[s] += o * gr * e;
      }
      q.w = w; q.y = y; q.wait = goal; q.up = k.up;
    });
    v.peak = t > v.off ? 0 : 1;
    if (v.hush || t > v.damp) { v.fade = (v.fade ?? 1) * (v.hush ? 0.8 : 0.94); if (v.fade < 0.02) v.peak = 0; }
  }

  process(_, [out], p) {
    if (this.dead) return false;
    const [L, R] = out, N = L.length, t = this.at = Math.max(this.at + N / sampleRate, currentTime), end = t + N / sampleRate;
    // the conductor's hand is never jerky
    const k = { dyn: this.dyn ?? p.dyn[0], vib: p.vib[0], tone: p.tone[0], real: p.real[0], size: p.size[0], loose: p.loose[0], slow: p.slow[0], up: 2 ** (p.bend[0] / 12) };
    this.dyn = k.dyn + (p.dyn[0] - k.dyn) * 0.06; this.k = k;
    if (this.waiting.length) {
      const due = this.waiting.filter(m => m.at < end).sort((a, b) => a.at - b.at); this.waiting = this.waiting.filter(m => m.at >= end);
      for (const m of due) { if (m.on != null) this.start({ ...m, id: m.on, at: Math.max(t, m.at) }); else { for (const q of this.rolls) if (q.m.on === m.off && q.off === Infinity) q.off = m.at; for (const v of this.voices) if (v.id === m.off && v.off === Infinity && v.t0 <= m.at) v.off = Math.max(t, m.at); } }
    }
    for (const q of this.rolls) while (q.next < Math.min(end, q.off)) {
      this.start({ ...q.m, id: q.m.on, at: Math.max(t, q.next), again: true, how: LONG, loud: q.m.loud * (0.62 + 0.2 * this.dice()) });
      q.next += (0.95 + 0.1 * this.dice()) / this.sets[q.m.ins].rolls;
    }
    this.rolls = this.rolls.filter(q => q.off > end);
    for (const q of this.ins) if (q.used) { if (Math.abs(q.size - k.size) > 0.004 && q.peaks.length && !q.tape) { q.size = k.size; this.body(q, k.size).forEach((b, i) => { q.bank[i].k = b.k; }); } q.L.fill(0); q.R.fill(0); q.busy = false; }
    for (const v of this.voices) { v.t.busy = true; const from = Math.max(0, Math.round((v.t0 - t) * sampleRate)); if (v.tape) this.playTape(v, Math.min(N, from), N, t, k); else if (v.D) this.playStruck(v, N, t); else if (v.lines) this.playPluck(v, from, N, t, k); else this.play(v, from, N, t, k); }
    this.voices = this.voices.filter(v => v.peak > 0.0008);
    for (const q of this.ins) {
      if (!q.used) continue;
      q.rest = q.busy ? 0 : q.rest + N;
      for (const { k: [b0, b1, b2, a1, a2], z } of q.bank) for (const [x, o] of [[q.L, 0], [q.R, 2]]) {
        let z1 = z[o], z2 = z[o + 1];
        for (let s = 0; s < N; s++) { const i = x[s], y = b0 * i + z1; z1 = b1 * i - a1 * y + z2; z2 = b2 * i - a2 * y; x[s] = y; }
        z[o] = z1; z[o + 1] = z2;
      }
      for (let s = 0; s < N; s++) { L[s] += q.L[s]; R[s] += q.R[s]; }
      if (q.rest > sampleRate * 0.5) { q.used = false; for (const { z } of q.bank) z.fill(0); }
    }
    if (L[0] !== L[0] || L[N - 1] !== L[N - 1]) { this.voices = []; this.rolls = []; for (const q of this.ins) for (const { z } of q.bank) z.fill(0); L.fill(0); R.fill(0); this.port.postMessage({ oops: 1 }); }
    return true;
  }
}
registerProcessor('hb-players', Players);
