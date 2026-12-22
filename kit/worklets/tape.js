// VOICE RECORDER's whole inside (devices/tape.js): it records what comes in, plays a take with SPEED and PITCH apart from each other,
// lets a hand turn or throw the disc, plays pieces of the take on notes, records on top, and has its own effects behind all of that.
//
// Reading a take: `pos` is where the take should be by now, `at` is where it is really read. At the take's own pitch the two run
// together and the sound is untouched. Otherwise `at` runs ahead or falls behind, and every so often jumps back to `pos`, at a place
// where the wave looks the same (`splice`), so a voice stays whole.
//
// In (seconds of the take, unless it says audio time):
//   { take: { l, r, rate } | null, same, shift }   what to play. same: only a layer more or less, the playhead stays. shift: it was cut, and what plays now is this much further on
//   { set: { ... } }                          see S below
//   { round } · { jump }                      at this audio time from the start of the loop again (IN TIME) · go there now
//   { hand: place | null, throw }             a hand on the disc / let go, spinning this fast
//   { on: { id, at, ratio, a, b, once, loud } } · { off: { id, at } }      a note: a stretch of the take. once: to its end, whatever the key does
//   { rec: true | false } · { layer: { late, gain } | null }               record / record on top (late: s the player hears it late)
//   { listen }                                the microphone is heard, through the effects
// Out: every 20 ms { pos, speed, t, play, notes, level, rec }, and { recorded: { l, r } }, { layered: { l, r } }, { ended }, { full }.
const LONGEST = 30, HISTORY = 256, TAU = Math.PI * 2;
// the characters: none, radio, tape, crush, megaphone, helmet. How soon AMOUNT has it all the way in (tape is late by a few ms: half of it over the plain voice would sound hollow)
const QUICK = [1, 3, 20, 20, 6, 4];
const S = { a: 0, b: 0, speed: 1, back: 0, tape: 0, pitch: 1, loop: 1, play: 0, grid: 0, clean: 0.3, kind: 0, amount: 0, gap: 0.3, seam: 0.006, echo: 0, again: 0.35, size: 0.5, room: 0 };

// the curve through four samples. Past either end it runs back the way it came, so a fade that reaches over the end has something to fade
function read(x, p, end) {
  if (p < 0) p = -p; else if (p > end) p = 2 * end - p;
  if (!(p >= 0 && p <= end)) return 0;
  const i = Math.floor(p), f = p - i, a = x[i > 0 ? i - 1 : 0], b = x[i], c = x[i < end ? i + 1 : end], d = x[i + 2 < end ? i + 2 : end];
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---------- one place where the take is read ----------
const FADE = Math.round(sampleRate * 0.006), LOOK = 0.012, NEAR = 0.007;
class Head {
  pos = 0; at = 0; old = 0; fade = 0; rate = 1; wait = 0;
  copy() { return Object.assign(new Head(), this); }
  leap(to) { this.old = this.at; this.fade = FADE; this.pos = this.at = to; }
  // v: how far the take moves on, r: how fast it is read (both in samples of the take, below 0 = backwards)
  step(c, v, r) {
    this.pos += v; this.at += r;
    if (this.fade) { this.old += r; this.fade--; }
    else if (--this.wait <= 0) { this.wait = 64; if (Math.abs(this.at - this.pos) > LOOK * c.rate) this.splice(c, v, r); }
  }
  // back to where the take should be, a little to the far side (so it lasts longer), where the wave fits best
  splice(c, v, r) {
    const x = c.mid, end = x.length - 1, dir = r < 0 ? -1 : 1, near = NEAR * c.rate, len = Math.round(0.009 * c.rate), from = Math.round(this.at);
    const aim = Math.round(this.pos - Math.sign(r - v) * near * 1.1);
    let best = -1e9, spot = aim;
    const fit = (to, hop) => {
      let xy = 0, yy = 1e-6;
      for (let k = 0; k < len; k += hop) { const p = from + k * dir, q = to + k * dir, m = p < 0 || p > end ? 0 : x[p], n = q < 0 || q > end ? 0 : x[q]; xy += m * n; yy += n * n; }
      return xy / Math.sqrt(yy);
    };
    const reach = Math.round(near);
    for (let o = -reach; o <= reach; o += 4) { const f = fit(aim + o, 5); if (f > best) { best = f; spot = aim + o; } }
    best = -1e9; const mid = spot;
    for (let o = -4; o <= 4; o++) { const f = fit(mid + o, 3); if (f > best) { best = f; spot = mid + o; } }
    this.old = this.at; this.at = spot + (this.at - from); this.fade = FADE;
  }
  out(c, ch, end) {
    const x = ch ? c.r : c.l;
    if (!this.fade) return read(x, this.at, end);
    const k = this.fade / FADE;
    return read(x, this.at, end) * (1 - k) + read(x, this.old, end) * k;
  }
}

// ---------- effects ----------
class Two {                                                   // a filter with two poles: low, band and high at once
  l = 0; b = 0;
  set(f, res = 0.7) { const g = Math.tan(Math.PI * Math.min(0.45, f / sampleRate)), k = 1 / res; this.g = g; this.k = k; this.n = 1 / (1 + g * (g + k)); return this; }
  run(x) { const h = (x - (this.g + this.k) * this.b - this.l) * this.n, b = this.g * h + this.b, l = this.g * b + this.l; this.b = this.g * h + b; this.l = this.g * b + l; this.low = l; this.band = b; this.high = h; }
}
class Line {                                                  // a delay line read between its samples
  constructor(s) { this.x = new Float32Array(1 << Math.ceil(Math.log2(s * sampleRate + 4))); this.m = this.x.length - 1; this.w = 0; }
  put(v) { this.x[this.w = (this.w + 1) & this.m] = v; }
  get(d) { const p = this.w - d + this.m + 1, i = Math.floor(p), f = p - i; return this.x[i & this.m] * (1 - f) + this.x[(i + 1) & this.m] * f; }
}
const soft = x => (x > 3 ? 1 : x < -3 ? -1 : x * (27 + x * x) / (27 + 9 * x * x));
// what each character does to one side of the sound; n: noise, e: how loud the voice is now
class Character {
  constructor(side) {
    this.side = side; this.lo = new Two(); this.hi = new Two(); this.mid = new Two(); this.line = new Line(0.06); this.hold = 0; this.count = 0; this.damp = 0; this.kind = -1; this.t = 0;
  }
  pick(kind) {
    this.kind = kind;
    const [lo, hi, mid, res] = [[20, 18000, 1000, 0.7], [420, 2700, 1500, 1.4], [60, 7500, 3000, 0.7], [70, 9000, 2000, 0.7], [520, 3600, 1350, 2.6], [150, 4600, 900, 1.8]][kind];
    this.lo.set(lo); this.hi.set(hi); this.mid.set(mid, res);
  }
  run(x, a, n, e) {
    const { lo, hi, mid, line } = this;
    this.t += 1 / sampleRate;
    if (this.kind === 1) {                                    // radio: narrow, pushed, hiss under the voice
      lo.run(x); hi.run(soft(lo.high * (2 + 7 * a) + n * 0.03 * (0.15 + e))); mid.run(hi.low); return (hi.low * 0.6 + mid.band * 0.5) * (0.98 - 0.36 * a);
    }
    if (this.kind === 2) {                                    // tape: wavers, warm, a little dull
      line.put(soft(x * (1.2 + 2.6 * a)) * 0.72 + n * 0.0012);
      const w = Math.sin(this.t * TAU * 0.7) * 0.0011 + Math.sin(this.t * TAU * 6.3 + this.side) * 0.00016;
      hi.run(line.get((0.004 + w * a) * sampleRate)); lo.run(hi.low); return lo.high / (1 + 0.62 * a);
    }
    if (this.kind === 3) {                                    // crush: few steps, few samples
      if (++this.count >= 1 + a * 13) { this.count = 0; const q = 2 ** (9 - 5.5 * a); this.hold = Math.round(x * q) / q; }
      hi.run(this.hold); return hi.low;
    }
    if (this.kind === 4) {                                    // megaphone: a horn that shouts, with the yard behind it
      lo.run(x); mid.run(lo.high); const v = lo.high + mid.band * 1.4, d = v * (3 + 10 * a) + 0.25; hi.run((d > 1 ? 1 : d < -0.7 ? -0.7 : d) - 0.25);
      line.put(hi.low); return (hi.low + line.get((0.031 + this.side * 0.006) * sampleRate) * 0.3) * 0.38;
    }
    if (this.kind === 5) {                                    // helmet: a voice in a small round space
      const back = line.get((0.0031 + this.side * 0.0003) * sampleRate); this.damp += (back - this.damp) * 0.42;
      line.put(soft(x + this.damp * (0.5 + 0.36 * a))); lo.run(back + x * 0.8); hi.run(lo.high); mid.run(hi.low); return (hi.low * 0.7 + mid.band * 0.4) * 1.1;
    }
    return x;
  }
}
// eight lines feeding each other: every way through the mix keeps its loudness, so only `keep` decides how long it lasts
const WAYS = [0.0297, 0.0371, 0.0411, 0.0437, 0.0531, 0.0613, 0.0677, 0.0739];
class Room {
  constructor() { this.lines = WAYS.map(w => new Line(w * 1.7 + 0.01)); this.damp = new Float32Array(8); this.pre = new Line(0.05); this.cut = new Two().set(190); this.size = 0.5; this.t = 0; this.tick = 1; this.k = new Float32Array(8); this.o = new Float32Array(8); }
  run(x, size, out) {
    this.size += (size - this.size) * 0.00006; this.t += 1 / sampleRate;
    this.pre.put(x); this.cut.run(this.pre.get(0.018 * sampleRate));
    const { o, damp, lines } = this, long = 0.55 + this.size, last = 0.5 * 14 ** this.size, bright = 0.62 - this.size * 0.26;
    if (!(this.tick = (this.tick - 1) & 63)) { this.keep = WAYS.map(w => 0.001 ** (w * long / last)); this.sway = WAYS.map((_, i) => Math.sin(this.t * (0.31 + i * 0.07) * TAU + i) * 0.00016); }
    let sum = 0;
    for (let i = 0; i < 8; i++) { this.k[i] += (this.keep[i] - this.k[i]) * 0.001; const v = lines[i].get((WAYS[i] * long + this.sway[i] + 0.0002) * sampleRate); damp[i] += (v - damp[i]) * bright; o[i] = damp[i] * this.k[i]; sum += o[i]; }
    sum *= 0.25;
    for (let i = 0; i < 8; i++) lines[i].put(this.cut.high * (i & 1 ? -0.35 : 0.35) + o[i] - sum + 1e-20);
    out[0] = o[0] - o[2] + o[4] - o[6] + o[1] * 0.5; out[1] = o[1] - o[3] + o[5] - o[7] + o[0] * 0.5;
  }
}

class Tape extends AudioWorkletProcessor {
  constructor() {
    super();
    Object.assign(this, { live: true, s: { ...S }, c: null, head: new Head(), speed: 0, g: 0, flip: 1, resting: false, hand: null, thrown: 0, notes: [], queue: [], n: 0,
      rec: null, layer: null, listen: 0, heard: 0, level: 0, listened: 0, loops: 0 });
    this.trail = { at: new Float64Array(HISTORY), by: new Float64Array(HISTORY), on: new Uint8Array(HISTORY) };     // where the playhead was, block by block
    this.sides = [0, 1].map(i => ({ cut: new Two(), low: new Two().set(3600), hi: new Two().set(260), echo: new Line(2.6), kind: new Character(i) }));
    this.fx = { env: 0, gate: 0, voice: 0, mix: 0, cut: 0, gap: 0.3 * sampleRate, echo: 0, again: 0, room: 0, seed: 1 };
    this.room = new Room(); this.wet = new Float32Array(2); this.pickKind(0);
    this.port.onmessage = ({ data: m }) => this.take(m);
  }
  take(m) {
    const { s, head } = this;
    if (m === 'stop') { this.live = false; return; }
    if (m === 'hush') { this.queue = []; for (const v of this.notes) v.end = true; return; }
    if (m.take !== undefined) {
      if (!m.same && this.layer) this.take({ layer: null });      // another take while recording on this one: what there is of the layer goes back
      const { l, r, rate } = m.take ?? {};
      if (!m.take) { this.c = null; this.notes = []; this.layer = null; this.g = 0; }
      else {
        const mid = new Float32Array(l.length); for (let i = 0; i < mid.length; i++) mid[i] = l[i] + r[i];
        this.c = { l, r, mid, rate };
        if (m.shift !== undefined) { const by = m.shift * rate; this.notes = []; Object.assign(s, m.set ?? {}); for (const h of [head, this.ghost?.head]) if (h) { h.pos += by; h.at += by; h.old += by; } if (!this.inside()) head.leap(this.start()); }
        else if (!m.same) { this.notes = []; this.ghost = null; this.g = 0; Object.assign(s, m.set ?? {}); this.resting = !!(s.grid && s.loop); this.first = true; this.flip = 1; head.fade = 0; head.pos = head.at = this.start(); }
      }
    }
    if (m.set) {
      const was = s.play, turned = s.back !== (m.set.back ?? s.back);
      Object.assign(s, m.set);
      if (turned) this.flip = 1;
      if (s.play && !was && this.c && !(s.grid && s.loop)) { if (this.resting || !this.inside()) head.leap(this.start()); this.resting = false; }
      if (s.play && !was && s.grid && s.loop) this.resting = this.first = true;          // it comes in with the next round
    }
    if (m.jump != null && this.c) { head.leap(clamp(m.jump * this.c.rate, 0, this.c.l.length - 1)); this.resting = false; }
    if ('hand' in m) { this.hand = m.hand; this.resting = false; this.thrown = m.hand == null ? clamp(m.throw ?? 0, -12, 12) : 0; if (this.thrown) { this.speed = this.thrown; } }
    for (const k of ['round', 'on', 'off']) if (m[k] != null) { this.queue.push({ at: k === 'round' ? m.round : m[k].at, k, v: m[k] }); this.queue.sort((x, y) => x.at - y.at); }
    if (m.rec === true) { const n = LONGEST * sampleRate; this.rec = { l: new Float32Array(n), r: new Float32Array(n), n: 0 }; }
    if (m.rec === false && this.rec) this.finish();
    if (m.layer && this.c) this.layer = { l: new Float32Array(this.c.l.length), r: new Float32Array(this.c.l.length), late: m.layer.late * sampleRate, gain: m.layer.gain, was: null, in: [0, 0] };
    if (m.layer === null && this.layer) { const { l, r } = this.layer; this.port.postMessage({ layered: { l, r } }); this.closing = this.layer; this.layer = null; }
    if (m.take !== undefined) this.closing = null;             // the layer is part of the take now
    if (m.listen !== undefined) this.listen = m.listen;
  }
  finish() {
    const { l, r, n } = this.rec; this.rec = null;
    const L = l.slice(0, n), R = r.slice(0, n);
    this.port.postMessage({ recorded: { l: L, r: R } }, [L.buffer, R.buffer]);
  }
  pickKind(k) { this.kind = k; for (const q of this.sides) q.kind.pick(k); }
  get a() { return clamp(this.s.a * this.c.rate, 0, this.c.l.length - 2); }
  get b() { return clamp(this.s.b * this.c.rate, this.a + 0.02 * this.c.rate, this.c.l.length - 1); }
  start() { return (this.s.back ? -1 : 1) * this.flip < 0 ? this.b - 1 : this.a; }
  inside() { return this.head.pos >= this.a - 64 && this.head.pos <= this.b + 64; }
  play(e, now) {
    const { c, s } = this;
    if (e.k === 'round') { if (!s.play || !c || !s.loop || this.hand != null || this.thrown) return; if (s.loop === 2 && !this.first) this.flip = -this.flip; this.first = false; if (this.resting) this.head.leap(this.start()); else this.turn(); this.resting = false; return; }
    if (e.k === 'off') { for (const v of this.notes) if (v.id === e.v.id && !v.once) v.end = true; return; }
    if (!c) return;
    const { id, ratio, a, b, once, loud } = e.v, back = s.back ? -1 : 1, v = { id, ratio, once, loud, back, a: a * c.rate, b: Math.min(c.l.length - 1, b * c.rate), g: 0, end: false, head: new Head() };
    v.head.pos = v.head.at = back < 0 ? v.b - 1 : v.a;
    for (const o of this.notes) if (o.id === id || (once && o.once)) o.end = true;          // one piece at a time
    this.notes.push(v);
    const on = this.notes.filter(o => !o.end); if (on.length > 6) on[0].end = true;
  }
  process([input], [[L, R]]) {
    if (!L) return this.live;
    const { s, head, fx, sides, wet } = this, inL = input?.[0], inR = input?.[1] ?? inL, size = L.length, c = this.c, end = c ? c.l.length - 1 : 0;
    const per = c ? c.rate / sampleRate : 1, a = c ? this.a : 0, b = c ? this.b : 0, slot = this.n % HISTORY;
    this.trail.at[slot] = head.pos;
    // ---- recording ----
    let loud = 0;
    if (inL) for (let i = 0; i < size; i++) { const v = Math.abs(inL[i]) + Math.abs(inR[i]); if (v > loud) loud = v; }
    this.heard = Math.max(loud / 2, this.heard * 0.93);
    if (this.rec) {
      const q = this.rec, k = Math.min(size, q.l.length - q.n);
      if (inL) { q.l.set(k < size ? inL.subarray(0, k) : inL, q.n); q.r.set(k < size ? inR.subarray(0, k) : inR, q.n); }
      q.n += k;
      if (q.n >= q.l.length) { this.finish(); this.port.postMessage({ full: true }); }
    }
    const goes = s.speed * (s.back ? -1 : 1), cut = 28 + s.clean * 150, floor = (s.clean * s.clean) * 0.05;
    if (Math.abs(cut - fx.cut) > 0.5) { fx.cut = cut; for (const q of sides) q.cut.set(cut); }
    const layer = this.layer ?? this.closing;
    for (let i = 0; i < size; i++) {
      const now = currentTime + i / sampleRate;
      while (this.queue.length && this.queue[0].at <= now) this.play(this.queue.shift(), now);
      let l = 0, r = 0;
      if (c) {
        // ---- the disc ----
        const hand = this.hand != null, want = hand ? clamp((this.hand - head.pos / c.rate) / 0.05, -10, 10) : s.play ? goes * this.flip : 0;
        if (this.thrown) { this.speed += (want - this.speed) * 1.6 / sampleRate; if (Math.abs(this.speed - want) < 0.06) this.thrown = 0; }
        else this.speed += (want - this.speed) * (hand ? 0.003 : !s.play && s.tape ? 0.00016 : 0.004);
        const wild = hand || this.thrown || (s.tape && !s.play), still = this.resting && !wild, v = still ? 0 : this.speed * per;
        this.g += ((still ? 0 : wild ? Math.min(1, Math.abs(this.speed) * 10) : s.play ? 1 : 0) - this.g) * 0.005;
        if (v && (this.g > 1e-4 || wild || s.play)) {
          const dir = this.speed < 0 ? -1 : 1;
          head.step(c, v, wild ? v : s.tape ? v * s.pitch : dir * per * s.pitch);
          if (wild) {
            if (hand) { if (head.pos < 0 || head.pos > end) head.pos = head.at = clamp(head.pos, 0, end); }
            else if (head.pos < a || head.pos >= b) head.leap(head.pos < a ? b - 1 : a);       // thrown: round and round
          } else if (!head.fade || head.pos < -200 || head.pos > end + 200) {
            if (dir > 0 ? head.pos >= b : head.pos <= a) this.over();
            else if (dir > 0 ? head.pos < a - 400 : head.pos > b + 400) head.leap(this.start());       // the loop was moved away from under it
          }
        }
        if (this.g > 1e-4) {
          l = head.out(c, 0, end); r = head.out(c, 1, end);
          if (layer) { l += read(layer.l, head.at, end); r += read(layer.r, head.at, end); }
          const o = this.ghost;                               // the end of the last round, going out under the start of this one
          if (o) {
            const k = o.left / o.len, out = k * k * (3 - 2 * k), up = (1 - out) ** 0.65, down = out ** 0.65, w = Math.abs(v || per) * o.dir;
            l = l * up + o.head.out(c, 0, end) * down; r = r * up + o.head.out(c, 1, end) * down;
            o.head.step(c, w, s.tape ? w * s.pitch : o.dir * per * s.pitch);
            if ((o.left -= wild ? 8 : 1) <= 0) this.ghost = null;
          }
          l *= this.g; r *= this.g;
        }
        // ---- notes ----
        for (const q of this.notes) {
          const dir = q.back, w = s.speed * per * dir;
          q.head.step(c, w, (s.tape ? w : per * dir) * q.ratio * s.pitch);
          if (dir > 0 ? q.head.pos >= q.b - 0.004 * c.rate : q.head.pos <= q.a + 0.004 * c.rate) { if (q.once || !s.loop) q.end = true; else if (!q.head.fade) q.head.leap(dir > 0 ? q.a : q.b - 1); }
          q.g += ((q.end ? 0 : q.loud) - q.g) * (q.end ? 0.004 : 0.012);
          l += q.head.out(c, 0, end) * q.g; r += q.head.out(c, 1, end) * q.g;
        }
      }
      // ---- the microphone, if it is to be heard ----
      this.listened += (this.listen - this.listened) * 0.002;
      if (this.listened > 1e-4 && inL) { l += inL[i] * this.listened; r += inR[i] * this.listened; }
      // ---- clean: rumble out, and quiet between the words ----
      const [p, q] = sides;
      p.cut.run(l); q.cut.run(r); l = p.cut.high; r = q.cut.high;
      const now2 = Math.max(Math.abs(l), Math.abs(r));
      fx.env += (now2 - fx.env) * (now2 > fx.env ? 0.02 : 0.0006);
      const open = fx.env >= floor ? 1 : (fx.env / floor) ** 2;
      fx.gate += (open - fx.gate) * (open > fx.gate ? 0.01 : 0.0006);
      l *= fx.gate; r *= fx.gate;
      // ---- character ----
      if (this.kind !== s.kind && fx.mix < 0.002) this.pickKind(s.kind);
      const mix = s.kind && s.kind === this.kind ? Math.min(1, s.amount * QUICK[s.kind]) : 0;
      fx.mix += (mix - fx.mix) * 0.0015;
      if (fx.mix > 0.0005) {
        fx.seed = (fx.seed * 16807) % 2147483647; const n = fx.seed / 1073741824 - 1, e = Math.min(1, fx.env * 4);
        l += (p.kind.run(l, s.amount, n, e) - l) * fx.mix; r += (q.kind.run(r, s.amount, n, e) - r) * fx.mix;
      }
      // ---- echo: side to side, stepping back while the voice speaks ----
      const talk = Math.min(1, fx.env * 3.5); fx.voice += (talk - fx.voice) * (talk > fx.voice ? 0.002 : 0.00007);
      fx.gap += (clamp(s.gap, 0.02, 2.5) * sampleRate - fx.gap) * 0.00012;
      fx.echo += (s.echo - fx.echo) * 0.001; fx.again += (s.again - fx.again) * 0.001; fx.room += (s.room - fx.room) * 0.001;
      const el = p.echo.get(fx.gap), er = q.echo.get(fx.gap);
      p.low.run(el); p.hi.run(p.low.low); q.low.run(er); q.hi.run(q.low.low);
      const mono = (l + r) * 0.5;
      p.echo.put(soft(mono + q.hi.high * fx.again * 0.92) + 1e-20); q.echo.put(soft(p.hi.high * (fx.again > 0.02 ? 0.92 : 0)) + 1e-20);
      const back = fx.echo * (1 - 0.55 * fx.voice), hl = (p.hi.high + q.hi.high * 0.25) * back, hr = (q.hi.high + p.hi.high * 0.25) * back;
      // ---- room ----
      this.room.run(mono * fx.room + (hl + hr) * 0.3 * fx.room, s.size, wet);
      const far = 1.5 * (1 - 0.35 * fx.voice);
      l = l * (1 - 0.35 * fx.room) + hl + wet[0] * far; r = r * (1 - 0.35 * fx.room) + hr + wet[1] * far;
      const top = Math.max(Math.abs(l), Math.abs(r)), hold = top > 0.7 ? (0.7 + 0.28 * soft((top - 0.7) / 0.28)) / top : 1;
      L[i] = l * hold; R[i] = r * hold;
      if (top > this.level) this.level = top;
    }
    this.notes = this.notes.filter(v => !(v.end && v.g < 0.0005));
    this.trail.by[slot] = (head.pos - this.trail.at[slot]) / size; this.trail.on[slot] = c && !this.resting && s.play && this.hand == null && Math.abs(this.trail.by[slot]) < 12 ? 1 : 0;
    if (this.layer && inL) this.write(inL, inR, slot);
    if (++this.n % 8 === 0) {
      this.port.postMessage({ pos: c ? head.pos / c.rate : 0, speed: this.g > 0.01 ? this.speed : 0, t: currentTime, play: !!(s.play && !this.resting), notes: this.notes.filter(v => !v.end).map(v => v.head.pos / (c?.rate ?? 1)), level: this.level, heard: this.heard, rec: this.rec ? this.rec.n / sampleRate : 0 });
      this.level *= 0.6;
    }
    return this.live;
  }
  // the end of the loop
  over() {
    const { s, head } = this;
    if (!s.loop) { s.play = 0; this.resting = true; this.port.postMessage({ ended: true }); return; }
    if (s.grid) { this.resting = true; return; }              // the next round comes from the rack's beat
    if (s.loop === 2) { this.flip = -this.flip; this.speed = -this.speed; head.leap(this.start()); return; }
    this.turn();
  }
  // from the end to the start: the two go over into each other for as long as `seam` says
  turn() {
    const { s, head, c } = this, pace = Math.max(0.05, Math.abs(this.speed)), n = Math.min(s.seam, 0.45 * (this.b - this.a) / c.rate / pace) * sampleRate;
    if (n < FADE * 1.4) { head.leap(this.start()); return; }
    this.ghost = { head: head.copy(), left: n, len: n, dir: this.speed < 0 ? -1 : 1 };
    head.fade = 0; head.pos = head.at = this.start();
  }
  // on top: what comes in now belongs to what was heard `late` ago. Every place of the take the playhead passed gets it once
  write(inL, inR, slot) {
    const q = this.layer, size = inL.length, { trail } = this, n = q.l.length;
    for (let i = 0; i < size; i++) {
      const ago = q.late - i, blocks = Math.ceil(ago / size), k = slot - Math.max(0, blocks), into = Math.max(0, blocks) * size - ago, at = ((k % HISTORY) + HISTORY) % HISTORY;
      const x = inL[i] * q.gain, y = inR[i] * q.gain;
      if (this.n < blocks || !trail.on[at]) { q.was = null; continue; }
      const w = trail.at[at] + trail.by[at] * into;
      if (q.was != null && Math.abs(w - q.was) < 16) {
        const lo = Math.min(w, q.was), hi = Math.max(w, q.was);
        for (let m = Math.floor(lo) + 1; m <= hi; m++) if (m >= 0 && m < n) { const f = (m - q.was) / (w - q.was); q.l[m] += q.in[0] + (x - q.in[0]) * f; q.r[m] += q.in[1] + (y - q.in[1]) * f; }
      }
      q.was = w; q.in[0] = x; q.in[1] = y;
    }
  }
}
registerProcessor('hb-tape', Tape);
