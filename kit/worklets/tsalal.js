// TSALAL MACHINE: puts silence into a sound. A hole is { a: silent from here, b: until here (Infinity = until told), fall, rise } in seconds of the sound's own clock.
// The sound is gone when the step begins, never a moment later: a hit that starts there would be heard as a tick. So it closes just before, softly if SINK is up.
// Messages: { set: knobs }, { s, t, dur, late } for every step a little ahead (late: how much SWING holds back the odd ones), { hole: id, at } and { heal: id, at } for notes, { hold }, 'hush'.
// Two ways through it with the same holes: the sound, and what feeds the reverb (nothing REMAINS of that one), so that a reverb behind it rings on by itself.
// What it eats by itself (OWN) it picks from what it remembers: how loud every place of the last bars was. Chance is a hash of the step, so a rack plays the same again.
const hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 9.2) * 43758.5453; return x - Math.floor(x); }, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ease = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const CUT = 0.002, PLACES = 32;
class Tsalal extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} } = {}) {
    super();
    Object.assign(this, { k: { on: 1, a: 0, b: 0, bars: 2, len: 1, sink: 0, chance: 1, remains: 0, own: 0, hunger: 1, grow: 0, ...o.set }, beat: null, at: 0, holes: [], slots: [], slot: null, peak: 0, mem: new Float32Array(PLACES).fill(-1), bar: -1, eats: new Set(), open: 1, on: 1, left: 0, low: [0, 0, 0, 0], lv: 0, n: 0, c: 0, deep: 0 });
    this.port.onmessage = ({ data: m }) => this.told(m);
    for (const m of o.first ?? []) this.told(m);
  }
  told(m) {
    if (m === 'stop') { this.dead = true; return; }
    if (m === 'hush') { this.holes = this.holes.filter(h => h.id == null); return; }
    if (m.set) { for (const [q, v] of Object.entries(m.set)) if (Number.isFinite(v)) this.k[q] = v; return; }
    if (m.s != null) { if (Number.isFinite(m.t) && m.dur > 0) this.step(m); return; }
    if (m.hole != null) { this.dig(Math.max(m.at || 0, this.now()), Infinity, m.hole); return; }
    if (m.heal != null) { this.heal(m.heal, Math.max(m.at || 0, this.now())); return; }
    if (m.hold != null) { if (m.hold) this.dig(this.now(), Infinity, '!'); else this.heal('!', this.next()); }
  }
  now() { return Math.max(this.at, currentFrame) / sampleRate; }
  // when step s begins, SWING included
  when(s) { const { s: s0, t, dur, late = 0 } = this.beat; return t - (s0 % 2 ? late : 0) + (s - s0) * dur + (s % 2 ? late : 0); }
  place(x) { const s = Math.floor(x), f = x - s; return f < 1e-6 ? this.when(s) : this.when(s) * (1 - f) + this.when(s + 1) * f; }
  // the next step from now: that's when the sound comes back after the key, so it comes back on the beat
  next() { const t = this.now(); if (!this.beat) return t; let s = this.beat.s - 8; while (this.when(s) < t + 0.004 && s < this.beat.s + 64) s++; const w = this.when(s); return w - t < 1 ? w : t; }
  dig(a, b, id) {
    const { k } = this, dur = this.beat?.dur ?? 0.15, t = this.now(), soft = k.sink * k.sink, fall = CUT + soft * Math.min(0.11, dur * 0.8), rise = CUT + soft * Math.min(0.08, dur * 0.5);
    if (id == null) for (const h of this.holes) if (h.id == null && h.b >= a - 0.004 && h.a <= a) { h.b = Math.max(h.b, b); return; }      // side by side: one hole, nothing slips through between them
    const begin = Math.max(a - fall, t); this.holes.push({ a: Math.max(a, begin + CUT), b, begin, rise: Math.min(rise, (b - a) * 0.6), id }); if (this.holes.length > 40) this.holes.shift();
  }
  heal(id, t) { for (const h of this.holes) if (h.id === id && h.b === Infinity) { const now = this.now(); h.b = Math.max(t, h.a + 0.012, now + CUT); h.rise = Math.min(h.rise, h.b - now); } }
  drawn(s) { const n = ((s % (this.k.bars * 16)) + this.k.bars * 16) % (this.k.bars * 16); return !!((n < 16 ? this.k.a : this.k.b) >> (n % 16) & 1); }
  // which places of this bar it takes by itself: HUNGER at 0 the quietest that can be heard at all, at 1 the biggest hits
  choose(bar, many) {
    this.eats.clear(); if (!many) return; const half = (bar % 2) * 16, other = 16 - half, at = i => (this.mem[half + i] >= 0 ? this.mem[half + i] : this.mem[other + i]), all = [];
    for (let i = 0; i < 16; i++) { const v = at(i); if (v > 0.004 && !this.drawn(bar * 16 + i)) all.push([i, Math.max(0, v - 0.6 * Math.max(0, at((i + 15) % 16))) + 0.15 * v]); }
    all.sort((x, y) => x[1] - y[1]); const n = Math.max(1, all.length - 1);
    all.map(([i], r) => [i, Math.abs(r / n - this.k.hunger) + (hash(bar, i) - 0.5) * 0.22]).sort((x, y) => x[1] - y[1]).slice(0, many).forEach(([i]) => this.eats.add(i));
  }
  step({ s, t, dur, late = 0 }) {
    const { k } = this; this.beat = { s, t, dur, late }; this.slots.push({ s, t }); if (this.slots.length > 16) this.slots.shift(); if (!k.on) return;
    // SPREADS: q = how far it has spread; at the very end of the last bar everything is gone, and on the next one it is whole again
    const all = k.grow * 16, u = all ? s % all : 0, q = all ? u / all : 0, bar = Math.floor(s / 16); this.deep = q;
    if (all && u >= all - 8) { if (u === all - 8 || !this.holes.some(h => h.id == null && h.b > t)) this.dig(t, this.when(s + all - u)); return; }
    if (bar !== this.bar) { this.bar = bar; this.choose(bar, Math.min(16, k.own + Math.round(8 * q * q))); }
    if (!(this.drawn(s) || this.eats.has(s % 16)) || hash(s, 5) >= k.chance + 1e-9) return;
    let to = this.place(s + k.len * (1 + 3 * q * q)); if (all) to = Math.min(to, this.when(s + all - u)); this.dig(t, to);
  }
  process([inp, feed], [out, fed]) {
    if (this.dead) return false;
    this.at = Math.max(this.at, currentFrame);      // Chrome sometimes repeats currentFrame for a block
    const { k, low } = this, N = out[0].length, T = this.at / sampleRate, slow = 1 - Math.exp(-1 / (0.008 * sampleRate)), lp = 1 - Math.exp(-2 * Math.PI * 420 / sampleRate), L = inp[0], R = inp[1] ?? inp[0], FL = feed?.[0], FR = feed?.[1] ?? FL; let top = 0, sum = 0;
    this.holes = this.holes.filter(h => h.b > T);
    const near = this.holes.filter(h => h.begin < T + N / sampleRate);
    for (let i = 0; i < N; i++) {
      const t = T + i / sampleRate; let c = 0;
      for (const h of near) { if (t <= h.begin) continue; const v = Math.min(ease((t - h.begin) / (h.a - h.begin)), h.b === Infinity ? 1 : ease((h.b - t) / h.rise)); c += v; }
      if (c > 1) c = 1; this.on += (k.on - this.on) * slow; if (this.on > 0.9999) this.on = 1; this.left += (k.remains * (this.deep ? 1 - this.deep : 1) - this.left) * slow; c *= this.on; this.c = c;
      const l = L?.[i] || 0, r = R?.[i] || 0, a = Math.max(Math.abs(l), Math.abs(r)); if (a > top) top = a; sum += a * a;
      // what REMAINS: the sound from the other side of a wall
      low[0] += (l - low[0]) * lp; low[1] += (r - low[1]) * lp; low[2] += (low[0] - low[2]) * lp; low[3] += (low[1] - low[3]) * lp;
      const g = c * this.left * 0.7; out[0][i] = l * (1 - c) + low[2] * g; if (out[1]) out[1][i] = r * (1 - c) + low[3] * g;
      if (FL && fed) { fed[0][i] = FL[i] * (1 - c); if (fed[1]) fed[1][i] = FR[i] * (1 - c); }
    }
    for (let i = 0; i < 4; i++) if (!(Math.abs(low[i]) < 1e6)) low[i] = 0;
    // how loud this place of the pattern was, for the next time round
    while (this.slots.length && this.slots[0].t <= T + 0.003) { const n = this.slots.shift(); if (this.slot != null) { const i = this.slot % PLACES, m = this.mem[i]; this.mem[i] = m < 0 ? this.peak : m * 0.4 + this.peak * 0.6; } this.slot = n.s; this.peak = 0; } if (top > this.peak) this.peak = top;
    this.lv += (Math.sqrt(sum / N) - this.lv) * (1 - Math.exp(-N / sampleRate / 0.25));
    this.at += N;
    if (++this.n % 6 === 0) this.port.postMessage({ c: this.c, lv: this.lv, q: this.deep, eats: k.own || k.grow ? [...this.eats] : [], bar: this.bar });
    return true;
  }
}
registerProcessor('hb-tsalal', Tsalal);
