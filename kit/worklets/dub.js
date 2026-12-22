// DUB VOICE's whole inside (devices/dub.js): it records what comes in, plays pieces of that at exact times, and sends them through the mixing desk of a dub engineer:
//   piece → wobble (a filter that opens and shuts in time) → radio (narrow, driven, with static) → out
//                                                                    ├→ tape echo: every repeat goes through the tape again, darker and less steady each time
//                                                                    └→ springs: a real spring lets low tones through sooner than high ones, so a click comes back as "boing"
// Only one piece sounds at a time: the next one cuts it off, as on a sampler with one voice. What is in the echo and the springs goes on.
//
// In: { clip: Float32Array | null, rate } · { set: { ... } } see S · { play: { at, a, b, rate, gain, pan, send, spring, late, back } } seconds of the clip; late: the sends open this far into the piece
//     { tune: { at, len } } the radio is turned to another station · { beat: { at, dur, s } } · { throw } { drop } true while held · { siren: 0 | 1..4 } · { kick: force }
//     { rec: true | false } · 'hush' · 'stop'
// Out: 30 times a second { t, pos, level, echo, spring, siren, wob }, and { recorded: { l, r } }, { full }
const TAU = Math.PI * 2, LONGEST = 25, MAX = 4, STAGES = 44;
const S = { echo: 0.6, time: 0.4, again: 0.5, wear: 0.4, spring: 0.4, length: 0.5, wobble: 0, rate: 2, radio: 0, pitch: 1, muted: 0 };
const clamp = (v, a, b) => (v > a ? (v < b ? v : b) : a);      // NaN → a
const lp = hz => 1 - Math.exp(-TAU * hz / sampleRate);

function read(x, p) {
  const i = Math.floor(p), f = p - i, n = x.length, a = x[i > 0 ? i - 1 : 0] || 0, b = x[i] || 0, c = i + 1 < n ? x[i + 1] : 0, d = i + 2 < n ? x[i + 2] : 0;
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
}
// one spring: a chain of all-passes stretched over four samples each (that makes the chirp) inside a loop
class Spring {
  constructor(seconds, bend) { this.d = new Float32Array(Math.ceil(seconds * sampleRate)); this.i = 0; this.a = bend; this.x = new Float32Array(STAGES * 4); this.y = new Float32Array(STAGES * 4); this.k = 0; this.lo = 0; this.lo2 = 0; this.hi = 0; this.out = 0; this.soft = lp(4200); this.low = lp(140); }
  run(input, back) {
    const { a, x, y, d } = this, back1 = d[this.i];
    this.lo += this.soft * (back1 - this.lo); this.lo2 += this.soft * (this.lo - this.lo2); this.hi += this.low * (this.lo2 - this.hi);
    let v = input - back * (this.lo2 - this.hi); const k = this.k;
    for (let s = 0, o = k; s < STAGES; s++, o += 4) { const w = a * (v - y[o]) + x[o]; x[o] = v; y[o] = w; v = w; }
    this.k = (k + 1) & 3; d[this.i] = v; if (++this.i >= d.length) this.i = 0;
    return (this.out = v);
  }
}

registerProcessor('hb-dub', class extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} } = {}) {
    super();
    this.s = { ...S, ...o.set }; this.clip = o.clip ?? null; this.clipRate = o.rate ?? sampleRate;
    this.due = []; this.v = null; this.old = null; this.at = 0; this.rec = null; this.alive = true;
    this.tape = [0, 1].map(() => new Float32Array(Math.ceil((MAX + 0.1) * sampleRate))); this.w = 0; this.d = this.s.time * sampleRate; this.fl = [0, 0]; this.fh = [0, 0]; this.wow = 0; this.flut = 0; this.drift = 0;
    this.springs = [new Spring(0.0431, 0.62), new Spring(0.0563, 0.58), new Spring(0.0367, 0.66)];
    this.send = 0; this.toSpring = 0; this.pan = 0; this.gate = 1; this.fb = 0.5; this.mute = 0; this.pitch = this.s.pitch;
    this.b1 = 0; this.b2 = 0; this.cut = 1; this.beat = { at: 0, dur: 0.15, s: 0 }; this.wob = 1;
    this.r = [0, 0, 0, 0]; this.env = 0; this.crack = 0; this.nl = 0; this.tuneAt = null; this.whistle = 0;
    this.siren = 0; this.kind = 1; this.sg = 0; this.sp = 0; this.st = 0; this.sl = 0; this.thump = 0;
    this.peak = [0, 0, 0]; this.next = 0;
    for (const m of o.play ?? []) this.take(m);
    this.port.onmessage = ({ data }) => this.take(data);
  }
  take(m) {
    if (m === 'stop') { this.alive = false; return; }
    if (m === 'hush') { this.due = []; this.old = this.v; if (this.old) this.old.dying = true; this.v = null; this.siren = 0; this.held = this.dropped = false; return; }
    if ('clip' in m) { this.clip = m.clip; this.clipRate = m.rate || sampleRate; this.v = this.old = null; this.due = []; }
    if (m.set) for (const k in m.set) if (Number.isFinite(m.set[k])) this.s[k] = m.set[k];
    if (m.play && [m.play.at, m.play.a, m.play.b].every(Number.isFinite)) { this.due.push(m.play); this.due.sort((a, b) => a.at - b.at); if (this.due.length > 200) this.due.shift(); }
    if (m.forget) this.due = this.due.filter(q => q.hand);
    if (m.tune) this.tuneAt = m.tune;
    if (m.beat) this.beats = [...(this.beats ?? []), m.beat].slice(-8);
    if ('throw' in m) this.held = !!m.throw;
    if ('drop' in m) this.dropped = !!m.drop;
    if ('siren' in m) { this.siren = m.siren ? 1 : 0; if (m.siren) { this.kind = m.siren; this.st = 0; } }
    if (m.kick) { this.due.push({ at: Number.isFinite(m.at) && m.at ? m.at : this.at / sampleRate, kick: clamp(m.kick, 0, 1) }); this.due.sort((a, b) => a.at - b.at); }
    if (m.rec === true) { const n = LONGEST * sampleRate; this.rec = { l: new Float32Array(n), r: new Float32Array(n), n: 0 }; }
    if (m.rec === false && this.rec) this.finish();
  }
  finish() { const { l, r, n } = this.rec, L = l.slice(0, n), R = r.slice(0, n); this.rec = null; this.port.postMessage({ recorded: { l: L, r: R } }, [L.buffer, R.buffer]); }

  // one sample of a piece, faded 4 ms at either end
  piece(v) {
    if (!v || !this.clip) return 0;
    const len = v.z - v.a, gone = v.p, fade = 0.004 * this.clipRate;
    if (gone >= len) { v.done = true; return 0; }
    let g = Math.min(1, gone / fade, (len - gone) / (fade * 3));
    if (v.dying) { v.life = (v.life ?? 1) - 1 / (0.006 * sampleRate); if (v.life <= 0) { v.done = true; return 0; } g *= v.life; }
    const x = read(this.clip, v.back ? v.z - gone : v.a + gone);
    v.p += v.rate * this.pitch * this.clipRate / sampleRate;
    return x * g * v.gain;
  }
  sirenAt() {
    const t = (this.st += 1 / sampleRate); let hz;
    if (this.kind === 1) hz = 520 * 2 ** (0.55 * Math.sin(TAU * 0.9 * t));                        // the slow wail
    else if (this.kind === 2) hz = (t * 2.6) % 1 < 0.5 ? 660 : 495;                                // two tones
    else if (this.kind === 3) hz = 240 + 1900 * Math.exp(-((t * 3.7) % 1) * 4.5);                   // lasers
    else hz = 300 * 2 ** (((t * 1.4) % 1) * 1.6);                                                    // rising, again and again
    this.sp += hz / sampleRate; if (this.sp >= 1) this.sp -= 1;
    const x = this.sp < 0.5 ? 1 : -1; this.sl += lp(1900) * (x - this.sl); return this.sl;
  }
  process([input], [out]) {
    if (!this.alive) return false;
    const L = out[0], R = out[1] ?? out[0], n = L.length, s = this.s;
    this.at = Math.max(this.at, currentFrame); const t0 = this.at / sampleRate; this.at += n;      // Chrome sometimes repeats currentFrame
    if (this.rec && input?.length) {
      const q = this.rec, k = Math.min(n, q.l.length - q.n); q.l.set(input[0].subarray(0, k), q.n); q.r.set((input[1] ?? input[0]).subarray(0, k), q.n); q.n += k;
      if (k < n) { this.port.postMessage({ full: true }); this.finish(); }
    }
    while (this.beats?.length && this.beats[0].at <= t0 + n / sampleRate) this.beat = this.beats.shift();
    const slow = lp(3), quick = lp(60), goal = clamp(s.time, 0.02, MAX) * sampleRate, wear = clamp(s.wear, 0, 1), again = clamp(s.again, 0, 1), radio = clamp(s.radio, 0, 1), wobble = clamp(s.wobble, 0, 1);
    const dark = lp(9000 * 0.16 ** wear), thin = lp(70 + 190 * wear), long = 0.8 + 0.165 * clamp(s.length, 0, 1), echo = clamp(s.echo, 0, 1), spring = clamp(s.spring, 0, 1), rate = 0.25 * 2 ** clamp(s.rate, 0, 6);
    const size = this.tape[0].length, env = lp(12), rHigh = lp(420), rLow = lp(2700), pitch = clamp(s.pitch, 0.2, 5), [pl, pe, ps] = this.peak; let ml = pl, me = pe, ms = ps;
    for (let i = 0; i < n; i++) {
      const t = t0 + i / sampleRate;
      while (this.due.length && this.due[0].at <= t) {
        const q = this.due.shift(); if (q.kick) { this.thump = q.kick; continue; } if (t - q.at > 0.2) continue;                                 // far too late: leave it out
        if (this.v) { this.old = this.v; this.old.dying = true; }
        const a = clamp(q.a, 0, 1e4) * this.clipRate, z = clamp(q.b, 0, 1e4) * this.clipRate;
        this.v = { a, z: Math.max(a + 32, z), p: 0, rate: clamp(q.rate ?? 1, 0.1, 6), gain: clamp(q.gain ?? 1, 0, 2), pan: clamp(q.pan ?? 0, -1, 1), send: clamp(q.send ?? 0, 0, 1), spring: clamp(q.spring ?? 0, 0, 1), late: clamp(q.late ?? 0, 0, 1), back: !!q.back };
      }
      this.pitch += quick * (pitch - this.pitch);
      let x = this.piece(this.v) + this.piece(this.old); const v = this.v;
      if (this.v?.done) this.v = null; if (this.old?.done) this.old = null;
      if (v) {
        const open = v.p >= v.late * (v.z - v.a) ? 1 : 0.12;
        this.send += quick * 2 * ((this.held ? 1 : v.send * open) - this.send); this.toSpring += quick * 2 * (Math.max(v.spring * open, this.held ? 0.7 : 0) - this.toSpring); this.pan += quick * (v.pan - this.pan);
      }
      this.env += env * (Math.abs(x) - this.env);
      // wobble: a low filter that opens and shuts, `rate` times a beat, on the rack's clock
      const beat = (this.beat.s + (t - this.beat.at) / this.beat.dur) / 4, w = 0.5 - 0.5 * Math.cos(TAU * beat * rate);
      this.wob = w;
      if (wobble > 0.002) {
        const hz = 170 * 2 ** (4.9 * w), g = Math.tan(Math.PI * Math.min(0.3, hz / sampleRate)), k = 0.42, d = 1 / (1 + g * (g + k)), dr = Math.tanh(x * 3.2) * 0.62, hp = (dr - (g + k) * this.b1 - this.b2) * d, bp = g * hp + this.b1, low = g * bp + this.b2;
        this.b1 = g * hp + bp; this.b2 = g * bp + low; x += wobble * (low * 0.72 - x);
      }
      // radio
      const noise = Math.random() * 2 - 1; this.nl += 0.35 * (noise - this.nl);
      let tuned = 0;
      if (this.tuneAt && t >= this.tuneAt.at) {
        const k = (t - this.tuneAt.at) / this.tuneAt.len;
        if (k >= 1) this.tuneAt = null;
        else { const hz = 300 + 2600 * Math.abs(Math.sin(k * 5.1 + this.tuneAt.at)) ** 2, a = Math.sin(Math.PI * k); this.whistle += hz / sampleRate; if (this.whistle > 1) this.whistle -= 1; tuned = a * (Math.sin(TAU * this.whistle) * 0.1 + this.nl * 0.34); x *= 1 - 0.8 * a; }
      }
      if (radio > 0.002 || tuned) {
        const r = this.r; let y = x; r[0] += rHigh * (y - r[0]); y -= r[0]; r[1] += rHigh * (y - r[1]); y -= r[1]; y = Math.tanh(y * 5) * 0.42; r[2] += rLow * (y - r[2]); r[3] += rLow * (r[2] - r[3]);
        if (Math.random() < 9 / sampleRate) this.crack = 1; this.crack *= 0.985;
        const air = Math.min(1, this.env * 26); x += radio * (r[3] * 1.35 + (this.nl * 0.045 + this.crack * noise * 0.16) * air - x) + tuned;
      }
      this.gate += quick * ((this.dropped ? 0 : 1) - this.gate); x *= this.gate;
      // siren and the kicked springs go on through a drop: that's when they are wanted
      this.sg += lp(this.siren ? 40 : 9) * (this.siren - this.sg); const si = this.sg > 0.0005 ? this.sirenAt() * this.sg * 0.2 : 0;
      // tape echo: two heads, each feeding the other a little
      this.wow += 0.55 / sampleRate; this.flut += 6.3 / sampleRate; if (this.wow > 1) this.wow -= 1; if (this.flut > 1) this.flut -= 1; this.drift += 0.0004 * (noise - this.drift);
      this.d += slow * (goal - this.d);
      const sway = wear * sampleRate * (0.0016 * Math.sin(TAU * this.wow) + 0.00016 * Math.sin(TAU * this.flut) + 0.01 * this.drift), fb = (this.fb += quick * ((1.17 + 0.4 * wear) * again * (this.held ? 1.12 : 1) - this.fb));
      const heard = [0, 0];
      for (let c = 0; c < 2; c++) { let p = this.w - clamp(this.d + (c ? -sway : sway) + c * 23, 64, size - 8); if (p < 0) p += size; const j = Math.floor(p), f = p - j, T = this.tape[c], a = T[(j || size) - 1], b = T[j], e = T[(j + 1) % size], g = T[(j + 2) % size]; heard[c] = b + 0.5 * f * (e - a + f * (2 * a - 5 * b + 4 * e - g + f * (3 * (b - e) + g - a))); }
      const into = x * this.send * echo * 1.25 + si * 0.75 * echo;
      for (let c = 0; c < 2; c++) {
        let y = into * (c ? 0.72 : 1) + Math.min(1.7, fb) * (heard[c] * 0.72 + heard[1 - c] * 0.28);
        this.fl[c] += dark * (y - this.fl[c]); y = this.fl[c]; this.fh[c] += thin * (y - this.fh[c]); y -= this.fh[c];
        this.tape[c][this.w] = Math.tanh(y * 1.15) / 1.15;
      }
      if (++this.w >= size) this.w = 0;
      // springs
      this.thump *= 0.9975; const hit = this.thump > 0.0005 ? this.thump * this.nl * 2.4 : 0;
      const sIn = (x * this.toSpring + (heard[0] + heard[1]) * 0.22 + si * 0.4) * spring * 1.3 + hit;
      const a = this.springs[0].run(sIn, long), b = this.springs[1].run(sIn, long * 0.98), c = this.springs[2].run(sIn, long * 0.96), sl = a * 0.8 + c * 0.45, sr = b * 0.8 - c * 0.45;
      this.mute += quick * (s.muted - this.mute); const o = 1 - this.mute;
      const p = this.pan * 0.6, l = x * (1 - Math.max(0, p)) + si * 0.5 + heard[0] * 0.95 + sl * 0.55, r = x * (1 + Math.min(0, p)) + si * 0.5 + heard[1] * 0.95 + sr * 0.55;
      L[i] = Math.tanh(l * 0.9) * o; R[i] = Math.tanh(r * 0.9) * o;
      ml = Math.max(ml, Math.abs(x)); me = Math.max(me, Math.abs(heard[0])); ms = Math.max(ms, Math.abs(sl));
    }
    // one broken number would go round in the loops for good
    if (!Number.isFinite(L[n - 1] + this.b1 + this.r[3] + this.springs[0].out + this.fl[0])) { for (const T of this.tape) T.fill(0); this.springs.forEach(q => { q.d.fill(0); q.x.fill(0); q.y.fill(0); q.lo = q.lo2 = q.hi = q.out = 0; }); this.fl = [0, 0]; this.fh = [0, 0]; this.r = [0, 0, 0, 0]; this.b1 = this.b2 = this.nl = this.env = this.sl = this.sp = this.send = this.toSpring = this.pan = this.thump = this.drift = 0; this.v = this.old = null; this.d = 0.3 * sampleRate; this.pitch = 1; this.fb = 0; L.fill(0); R.fill(0); ml = me = ms = 0; }
    this.peak = [ml, me, ms];
    if (t0 >= this.next) { this.next = t0 + 1 / 30; this.port.postMessage({ t: t0, pos: this.v ? this.v.a / this.clipRate + this.v.p / this.clipRate : -1, level: ml, echo: me, spring: ms, siren: this.sg, wob: this.wob }); this.peak = [0, 0, 0]; }
    return true;
  }
});
