// STRIKE's sound: things that ring when they're hit. Each note is a bank of modes (devices/objects.js), each a little
// turning arrow (c, s) that shrinks: it can't blow up, whatever the knobs do. What hits it is a force, sample by sample.
// Times are in seconds on the context's clock.
// Made with processorOptions { things, first }: the tables, and messages that are there from the first sample on.
//   { set: { thing, ring, bright, size, where } }   the knobs; what rings follows at once, the thing itself from the next hit on
//   { at, hz, kind, force, where, around, amp }     a hit, or with bow (3) and scrape (4) the start of one. amp: quieter, but just as bright (chords)
//   { off: hz, at, stop }                           bow or scrape lifted; stop: a hand on it as well
//   { still: t }                                    everything stops · { home: hz }: the note its input strikes before anything was played
// Input: any sound strikes the notes played last. It reports { thing, hz, swing, level }: how far each mode swings, for the picture.
const VOICES = 10, POINTS = 257, TAU = 2 * Math.PI;
const BOW = 3, SCRAPE = 4;

class Strike extends AudioWorkletProcessor {
  constructor({ processorOptions: { things, first = [] } }) {
    super();
    Object.assign(this, { things, voices: [], waiting: [], at: -Infinity, home: 220, last: [], hum: 0, hp: 0, dcL: 0, dcR: 0, inL: 0, inR: 0, seed: 1, blocks: 0 });
    this.k = { thing: 0, ring: 0.5, bright: 0.5, size: 0.5, where: 0.35, around: 0 };
    this.x = new Float64Array(128); this.low = new Float64Array(128); this.hi = new Float64Array(128);
    this.L = new Float64Array(128); this.R = new Float64Array(128); this.box = new Float64Array(128); this.inp = new Float64Array(128);
    this.boxes = things.map(t => t.body?.map(([hz, q, g]) => { const w = TAU * hz / sampleRate, a = Math.sin(w) / (2 * q); return { b: g * a / (1 + a), a1: -2 * Math.cos(w) / (1 + a), a2: (1 - a) / (1 + a), x1: 0, x2: 0, y1: 0, y2: 0 }; }));
    const hear = m => {
      if (m === 'stop') this.dead = true;
      else if (m.set) { Object.assign(this.k, m.set); for (const v of this.voices) { this.tune(v); if (v.stroke || v.fed) this.place(v, this.k.where, v.stroke ? m.set.around ?? v.around : v.around); } }
      else if (m.home) this.home = m.home;
      else if (m.still != null) { this.waiting = []; for (const v of this.voices) { v.stroke = null; v.hits = []; v.hush = 0.03; this.tune(v); } this.last = []; }
      else this.waiting.push(m);
    };
    this.port.onmessage = ({ data }) => hear(data);
    first.forEach(hear);
  }
  // the same dice every time
  noise() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }

  voice(hz) {
    const t = this.things[this.k.thing];
    let v = this.voices.find(v => v.t === t && !v.going && Math.abs(v.hz / hz - 1) < 0.002);
    if (v) { if (v.hush) { v.hush = 0; this.tune(v); } return v; }
    const live = this.voices.filter(v => !v.going);
    if (live.length >= VOICES) live.reduce((a, b) => (b.level < a.level ? b : a)).going = 1;       // the quietest one makes room
    const a = () => new Float64Array(t.count);
    v = { t, hz, c: a(), s: a(), cw: a(), sw: a(), w: a(), r: a(), g: a(), gb: a(), l: a(), rr: a(), feed: a(), hits: [], stroke: null, level: 0, give: 1, bend: 0, where: 0, around: 0, gone: 1, hush: 0, age: 0 };
    this.voices.push(v);
    this.tune(v);
    return v;
  }
  // pitch, fading and loudness of every mode, from the knobs
  tune(v) {
    const { t } = v, { ring, bright, size } = this.k, big = 2 * size - 1;
    const T = Math.min(60, t.ring * 2 ** (8 * (ring - 0.5) + 1.2 * big) * (220 / v.hz) ** 0.4), curve = 2 ** (1.6 * (0.5 - bright)), stiff = 1.1e-4 * 4 ** -big;
    for (let k = 0; k < t.count; k++) {
      const ratio = t.ratio[k] * Math.sqrt(1 + stiff * t.stiff[k]), hz = v.hz * ratio, on = hz > 18 && hz < Math.min(17000, sampleRate * 0.44);
      v.w[k] = TAU * hz / sampleRate;
      let sec = Math.max(0.012, T * (t.long[k] > 1 ? t.long[k] : t.long[k] ** curve));
      if (v.hush) sec = Math.min(sec, v.hush * 6.9);
      v.r[k] = Math.exp(-6.9078 / (sec * sampleRate));
      const tau = sec * sampleRate / 6.9;
      v.feed[k] = on ? 0.5 / (1 + tau / 2) ** 0.36 : 0;
      // a big thing has more below the note, a small one more above
      const loud = on ? t.loud[k] * (ratio < 0.97 ? 2 ** (2.6 * big) : ratio ** (-0.3 * big)) * t.trim * 0.3 : 0, lean = t.turns[k] > 1 ? 0 : 0.28 * Math.sin(k * 2.4 + 0.6);
      // two ears: on a round thing each hears the modes from its own side
      const m = t.turns[k], ear = a => (m > 1 ? 1.15 * (t.side[k] ? Math.sin(m * a) : Math.cos(m * a)) : 1);
      v.l[k] = loud * (1 + lean) * ear(0.5); v.rr[k] = loud * (1 - lean) * ear(1.15);
      if (!on) v.c[k] = v.s[k] = 0;
    }
    this.turn(v);
  }
  turn(v) { const b = 1 + v.bend; for (let k = 0; k < v.t.count; k++) { const w = Math.min(3, v.w[k] * b); v.cw[k] = Math.cos(w) * v.r[k]; v.sw[k] = Math.sin(w) * v.r[k]; } }
  // how well each mode is reached from a place
  place(v, where, around) {
    const { t } = v, x = Math.max(0, Math.min(1, where)) * (POINTS - 1), i = Math.min(POINTS - 2, Math.floor(x)), f = x - i;
    let sum = 0;
    for (let k = 0; k < t.count; k++) {
      const o = k * POINTS + i, m = t.turns[k], g = (t.shapes[o] * (1 - f) + t.shapes[o + 1] * f) * (t.side[k] ? Math.sin(m * around) : Math.cos(m * around));
      v.g[k] = v.w[k] < TAU * 0.44 ? g : 0;
      const high = t.ratio[k] / t.at;
      v.gb[k] = v.g[k] / (1 + (high / t.wide) ** 2) * (high < 0.9 ? 0.4 : 1);      // a bow is wide: it can't get hold of the finest ripples
      sum += v.gb[k] ** 2;
    }
    v.reach = sum; v.where = where; v.around = around;
  }
  hit(m) {
    const v = this.voice(m.hz), force = Math.max(0, Math.min(1, m.force ?? 0.6)), { bright } = this.k;
    this.place(v, m.where ?? this.k.where, m.around ?? 0);
    if (!this.last.includes(m.hz)) { if (this.lastAt !== m.at) this.last = []; this.last = [...this.last, m.hz].slice(-6); }
    this.lastAt = m.at;
    if (m.kind >= BOW) { v.stroke = { kind: m.kind, force, amp: m.amp ?? 1, on: true, env: 0, n: 0, lp: 0, id: m.id }; return; }
    // harder = louder, and a shorter touch: brighter. Deep notes are played with bigger mallets
    const f0 = m.hz * v.t.at, long = (m.kind === 1 ? 0.00055 : 0.0026) * (220 / f0) ** 0.85 * (1.5 - 0.9 * force) * 2 ** (1.6 * (0.5 - bright)), amp = (0.1 + 0.9 * force ** 1.6) * (m.amp ?? 1);
    if (m.kind === 2) {
      // a pluck: pushed aside and let go. The softer the finger, the rounder the corner
      const decay = Math.exp(-TAU * f0 * 0.7 / sampleRate), edge = 1 - Math.exp(-1 / (sampleRate * 0.0003 * (1.5 - 1.1 * force) * 2 ** (2 * (0.5 - bright)))), w = TAU * f0 / sampleRate, size = 1 / Math.hypot(1 - decay * Math.cos(w), decay * Math.sin(w));
      v.hits.push({ kind: 2, n: 0, env: 1.25 * amp / size, decay, edge, lp: 0, len: sampleRate * 0.08 });
    } else {
      const len = Math.max(3, long * sampleRate), u = f0 * len / sampleRate, seen = Math.abs(u - 1) < 0.01 || u < 0.01 ? (u < 0.5 ? 1 : 0.5) : Math.abs(Math.sin(Math.PI * u) / (Math.PI * u * (1 - u * u)));
      v.hits.push({ kind: m.kind, n: 0, len, amp: amp / len / Math.max(0.35, seen) });
      if (m.kind === 1) v.hits.push({ kind: -1, n: 0, len: 0.005 * sampleRate, amp: amp * 0.02 });       // the knock of wood
    }
    v.bend = Math.min(0.12, v.bend + v.t.bend * force ** 2);
  }
  off(m) {
    for (const v of this.voices) if (Math.abs(v.hz / m.off - 1) < 0.002) {
      if (v.stroke) v.stroke.on = false;
      if (m.stop) { v.hush = 0.06; this.tune(v); }
    }
  }

  // what acts on a voice in this block, except the bow: that one has to feel the thing move
  push(v, n) {
    const x = this.x; x.fill(0);
    let any = false;
    for (const h of v.hits) {
      any = true;
      if (h.kind === 2) for (let i = 0; i < n; i++) { h.lp += (h.env - h.lp) * h.edge; h.env *= h.decay; x[i] += h.lp; }
      else if (h.kind < 0) for (let i = 0; i < n && h.n + i < h.len; i++) x[i] += h.amp * this.noise() * (1 - (h.n + i) / h.len) ** 2;
      else for (let i = 0; i < n && h.n + i < h.len; i++) x[i] += h.amp * (1 - Math.cos(TAU * (h.n + i + 0.5) / h.len));
      h.n += n;
    }
    if (any) v.hits = v.hits.filter(h => h.n < h.len);
    const s = v.stroke;
    if (s?.kind === SCRAPE) {
      // a rough thing drawn over it: many tiny knocks, more and sharper the harder it's pressed
      any = true;
      const up = 1 / (0.05 * sampleRate), down = 1 / (0.09 * sampleRate), often = (300 + 2600 * s.force ** 2) / sampleRate, edge = 0.08 + 0.75 * s.force * (0.4 + this.k.bright), T = 0.35 * v.t.scraped / Math.sqrt(1 + v.t.ring * 2 ** (6 * (this.k.ring - 0.5)));
      for (let i = 0; i < n; i++) {
        s.env = s.on ? Math.min(1, s.env + up) : Math.max(0, s.env - down);
        const tick = (this.noise() + 1) / 2 < often ? this.noise() : 0;
        s.lp += (tick - s.lp) * Math.min(0.9, edge);
        s.slow = (s.slow ?? 0) + (this.noise() - (s.slow ?? 0)) * 0.0006;          // the hand is never quite even
        x[i] += s.lp * s.env * (0.3 + s.force) * T * s.amp * (1 + 12 * s.slow);
      }
      if (!s.on && !s.env) v.stroke = null;
    }
    return any;
  }
  bow(v, n) {
    const { c, s, cw, sw, gb: g, l, rr, t } = v, b = v.stroke, N = t.count, speed = (0.1 + 0.42 * b.force) * t.bowed * b.amp, a = 10 / speed ** 2 / 4, root = Math.sqrt(2 * a) * 1.6487;
    // as much grip as it can have without chattering, and not so much that it drags the note down
    const grip = 0.9 / (root * Math.max(t.hold ?? 14, v.reach)) * (0.6 + 0.4 * b.force) * Math.min(1, v.hz * t.at / 200), up = 1 / (0.07 * sampleRate), down = 1 / (0.07 * sampleRate);
    for (let i = 0; i < n; i++) {
      b.env = b.on ? Math.min(1, b.env + up) : Math.max(0, b.env - down);
      let at = 0;
      for (let k = 0; k < N; k++) at += g[k] * c[k];
      b.lp += (this.noise() - b.lp) * 0.2;
      const d = speed * b.env * (1 + 0.12 * b.lp) - at, F = b.env * grip * root * d * Math.exp(-a * d * d) + this.x[i];
      let L = 0, R = 0;
      for (let k = 0; k < N; k++) {
        const x = c[k] * cw[k] - s[k] * sw[k] + g[k] * F;
        s[k] = c[k] * sw[k] + s[k] * cw[k]; c[k] = x;
        L += x * l[k]; R += x * rr[k];
      }
      this.vl[i] += L * v.gone; this.vr[i] += R * v.gone;
      if (v.going) v.gone = Math.max(0, v.gone - 1 / 400);
    }
    if (!b.on && !b.env) v.stroke = null;
  }
  ring(v, n, any) {
    const { c, s, cw, sw, g, l, rr, t, feed } = v, { x, low, hi, inp } = this, bloom = t.bloom, fed = v.fed;
    if (bloom) low.fill(0);
    let spilled = false;
    const g0 = v.gone, step = v.going ? 1 / 400 : 0;
    for (let k = 0; k < t.count; k++) {
      const high = bloom && t.ratio[k] > 3.2;
      if (high && !spilled) {
        // hard hits: the big slow swings shake the small fast ones awake. One way only, so it can't feed itself
        spilled = true;
        v.spill = 0;
        for (let i = 0; i < n; i++) { const y = low[i] * 0.5, z = Math.tanh(6 * y * y * y) * bloom * 0.022; hi[i] = z; v.spill = Math.max(v.spill, Math.abs(z)); }
      }
      let a = c[k], b = s[k];
      const spill = high && v.spill > 1e-7;
      if (!any && !fed && !spill && a * a + b * b < 1e-13) { c[k] = s[k] = 0; continue; }
      const C = cw[k], S = sw[k], G = g[k], GI = G * feed[k], lo = l[k], ro = rr[k], H = k % 2 ? 1 : -1;
      for (let i = 0; i < n; i++) {
        let y = a * C - b * S; b = a * S + b * C;
        if (any) y += G * x[i];
        if (fed) y += GI * inp[i] * v.give;
        if (spill) y += H * hi[i];
        a = y;
        const q = step ? Math.max(0, g0 - step * i) : g0;
        this.vl[i] += a * lo * q; this.vr[i] += a * ro * q;
        if (bloom && !high) low[i] += a;
      }
      c[k] = a; s[k] = b;
    }
    if (step) v.gone = Math.max(0, g0 - step * n);
  }

  process([input], [out]) {
    if (this.dead) return false;
    const n = out[0].length;
    // Chrome now and then gives two blocks in a row the same currentFrame: count them here as well
    this.at = Math.max(this.at + n, currentFrame);
    const { L, R, box, inp } = this;
    L.fill(0); R.fill(0); box.fill(0);
    // the input: only its movement counts, and it's heard as knocks
    let loud = 0;
    if (input[0]) for (let i = 0; i < n; i++) { const a = input[1] ? (input[0][i] + input[1][i]) / 2 : input[0][i], ok = a > -8 && a < 8 ? a : 0; this.hp += (ok - this.hp) * 0.02; inp[i] = ok - this.hp; loud = Math.max(loud, Math.abs(inp[i])); }
    this.hum = Math.max(loud, this.hum * 0.97);
    const fed = this.hum > 1e-4;
    if (fed) {
      const notes = (this.last.length ? this.last : [this.home]).map(hz => this.voice(hz));
      for (const v of this.voices) { const on = notes.includes(v); if (on && !v.fed) this.place(v, this.k.where, v.around); v.fed = on; }
    }
    // hits start exactly at their sample: the block is cut where one is due
    const end = this.at + n, due = this.waiting.filter(m => m.at * sampleRate < end).sort((a, b) => a.at - b.at);
    if (due.length) this.waiting = this.waiting.filter(m => !due.includes(m));
    let from = 0;
    while (from < n) {
      while (due.length && Math.round(due[0].at * sampleRate) - this.at <= from) { const m = due.shift(); if (m.off) this.off(m); else this.hit(m); }
      const to = due.length ? Math.min(n, Math.max(from + 1, Math.round(due[0].at * sampleRate) - this.at)) : n;
      this.part(from, to - from, fed);
      from = to;
    }
    const boxes = this.boxes.find(Boolean);
    for (let i = 0; i < n; i++) {
      let w = 0;
      const x = box[i];
      for (const f of boxes) { const y = f.b * (x - f.x2) - f.a1 * f.y1 - f.a2 * f.y2; f.x2 = f.x1; f.x1 = x; f.y2 = f.y1; f.y1 = y; w += y; }
      let l = L[i] + w * 2.2, r = R[i] + w * 2.2;
      this.dcL += (l - this.dcL) * 0.0015; this.dcR += (r - this.dcR) * 0.0015;
      l = Math.tanh(l - this.dcL); r = Math.tanh(r - this.dcR);
      out[0][i] = l; if (out[1]) out[1][i] = r;
      if (!(l === l && r === r)) { this.reset(); out[0].fill(0); out[1]?.fill(0); break; }
    }
    for (const f of boxes) if (Math.abs(f.y1) < 1e-12) f.y1 = f.y2 = 0;
    for (const v of this.voices) {
      let e = 0;
      for (let k = 0; k < v.t.count; k++) e += v.c[k] ** 2 + v.s[k] ** 2;
      v.level = Math.sqrt(e); v.age += n;
      v.fed &&= fed;
      v.give = 1 / (1 + (v.level / 0.8) ** 2);           // the more it swings, the less a sound can add
      if (v.bend) { v.bend *= Math.exp(-n / (0.07 * sampleRate)); if (v.bend < 1e-5) v.bend = 0; this.turn(v); }
    }
    this.voices = this.voices.filter(v => v.gone > 0 && (v.level > 2e-6 || v.hits.length || v.stroke || v.fed || v.age < 512));
    if (++this.blocks % 12 === 0) this.tell();
    return true;
  }
  part(from, n, fed) {
    const { L, R, box } = this, whole = this.inp;
    if (from) this.inp = whole.subarray(from);
    this.vl = L.subarray(from, from + n); this.vr = R.subarray(from, from + n);
    const play = v => { const any = this.push(v, n); if (v.stroke?.kind === BOW) this.bow(v, n); else this.ring(v, n, any); };
    // what sits on a wooden box goes first, and the box hears it
    for (const v of this.voices) if (v.t.body) play(v);
    for (let i = 0; i < n; i++) box[from + i] = (this.vl[i] + this.vr[i]) / 2;
    for (const v of this.voices) if (!v.t.body) play(v);
    this.inp = whole;
  }
  reset() { this.voices = []; this.hp = this.hum = this.dcL = this.dcR = 0; for (const b of this.boxes) for (const f of b ?? []) f.x1 = f.x2 = f.y1 = f.y2 = 0; this.port.postMessage({ oops: true }); }
  tell() {
    // the loudest note of the thing that's on stage now (another one may still be ringing)
    const here = this.things[this.k.thing], v = this.voices.reduce((a, b) => (!a || (b.t === here) - (a.t === here) || b.level - a.level) > 0 ? b : a, null);
    if (!v) { if (this.told) { this.told = false; this.port.postMessage({ level: 0 }); } return; }
    this.told = true;
    this.port.postMessage({ thing: v.t.name, hz: v.hz, level: v.level, where: v.where, around: v.around, notes: this.voices.length, swing: Float32Array.from(v.c, (c, k) => Math.hypot(c, v.s[k])) });
  }
}
registerProcessor('hb-strike', Strike);
