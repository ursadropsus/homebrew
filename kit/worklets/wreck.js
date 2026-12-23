// WRECKER: takes whatever runs through it apart, in time. Three ways (the order of WAYS in devices/wrecker.js; grows at the END), one effect: nothing is delayed, everything is made from what has just been heard.
// In: { set: { on, way, damage, often, grow, loop, seed, dirt, own, wide, bass, mix, level } } · { s, t, dur } = 16th note s is heard at t · { hold } · 'stop'
// Out, 40 times a second: { d: damage now, u: how far the press is down 0..1, hits, kind: what happens to this piece, step }
const SR = sampleRate, TAU = Math.PI * 2, KEEP = Math.round(SR * 8), hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 4.7) * 43758.5453; return x - Math.floor(x); }, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = () => Math.random() - 0.5, ok = x => (x > -8 && x < 8 ? x : 0);
class Bp { constructor() { this.a = this.b = 0; } run(x, hz, q) { const g = Math.tan(Math.PI * Math.min(hz, SR * 0.38) / SR), k = 1 / q, h = (x - this.a * (g + k) - this.b) / (1 + g * (g + k)), v = g * h + this.a, l = g * v + this.b; this.a = g * h + v; this.b = g * v + l; this.low = l; return v * k; } }
const NOTES = [55, 55, 110, 82.4, 65.4, 110, 41.2, 220];

registerProcessor('hb-wreck', class extends AudioWorkletProcessor {
  constructor(o) {
    super(); const p = o.processorOptions ?? {}; this.k = { on: 1, way: 0, damage: 0.7, often: 0.5, grow: 4, loop: 32, seed: 0, dirt: 0.5, own: 0.7, wide: 0.5, bass: 0, mix: 1, level: 1, ...p.set }; this.beat = p.beat ?? null; this.held = !!p.hold; this.at = this.n = 0; this.fresh();
    this.port.onmessage = ({ data: m }) => { if (m === 'stop') this.dead = true; else if (m.set) { for (const [q, v] of Object.entries(m.set)) if (Number.isFinite(v)) this.k[q] = v; } else if (m.hold !== undefined) this.held = m.hold; else if (Number.isFinite(m.t) && m.dur > 0) this.beat = m; };
  }
  fresh() {
    const two = f => [f(), f()], { k } = this; Object.assign(this, { ring: two(() => new Float32Array(KEEP)), w: 0, way: k.way, s: { dirt: k.dirt, own: k.own, wide: k.wide, bass: k.bass, mix: k.mix, level: k.level }, D: 0, wet: 0, st: null, sub: 0, x: [0, 0], y: [0, 0], last: [0, 0], jump: [0, 0], lp: [0, 0], f: two(() => new Bp()), f2: two(() => new Bp()), low: two(() => new Bp()), low2: two(() => new Bp()), pre: 1, eIn: 1e-6, eOut: 1e-6, g: 1, age: 0,
      pos: 0, ev: null, thump: 9, cut: { kind: 0, bad: false }, since: 9, hang: null, held2: [0, 0], left: 0, ph: 0, hits: 0, u: 0 });
  }
  read(c, p) { const d = this.ring[c]; p = Math.max(p, this.w - KEEP + 4, 0); const i = Math.floor(p), f = p - i; return d[i % KEEP] * (1 - f) + d[(i + 1) % KEEP] * f; }
  // how broken it is in this bar: grows bar by bar, then starts again whole
  now(st) { const { k } = this; if (!k.on) return 0; if (this.held) return 1; const g = Math.round(k.grow); return g < 2 ? k.damage : k.damage * (((Math.floor(st / 16) % g) + g) % g) / (g - 1); }
  // a new 16th: what happens in it. All chance is a hash of the place in the pattern, so a pattern comes back the same
  turn(st, q, D) {
    const { k } = this, loop = k.loop || 1 << 20, id = ((st % loop) + loop) % loop + Math.round(k.seed) * 1031, bar = Math.floor(id / 16), s = ((st % 16) + 16) % 16, often = this.held ? 1 : k.often; this.id = id; this.fine = 1; this.sub = -1;
    if (this.way === 0) {
      if (this.ev && q >= this.ev.end - 1e-6) { this.ev = null; this.thump = 0; this.hits++; }
      if (!this.ev) { const b = s >> 2, late = hash(bar, 31 + b), four = b === 3 && late < 0.65, a = four ? 0 : 2, need = [0.86, 0.5, 0.92, 0.15][b] + (k.seed ? (hash(bar, 41 + b) - 0.5) * 0.5 : 0); if (s % 4 >= a && D * (0.5 + often) > Math.min(0.97, need)) this.ev = { from: q, end: st - s + b * 4 + 4 }; }
    } else if (this.way === 1) this.fine = D > 0.7 && hash(id, 3) < 0.8 * often ? (hash(id, 3) < 0.32 * often ? 4 : 2) : 1;
    else { const r = hash(id, 21), go = 0.4 + 1.2 * often, hang = s % 4 !== 0 && r < 0.42 * D * go, rot = !hang && r > 1 - 0.55 * D * go; this.hang = { hang, rot, note: NOTES[Math.floor(hash(id, 22) * 8)], hold: rot ? 6 + 34 * hash(id, 23) * D : 1 + 5 * D, long: hash(id, 24) < 0.5 ? 1 : 3, xor: Math.floor(hash(id, 25) * 5) + 1, ring: hash(id, 26) < 0.5, side: hash(id, 27) * 2 - 1, start: this.w, bits: 2 ** (rot ? 4 : 9 - 4 * D) }; if (hang || rot) this.hits++; }
  }
  slice(sub, D, len) {      // THE SHREDDER: one strip
    const { k } = this, id = this.id * 4 + sub, r = hash(id, 9), often = this.held ? 1 : k.often, bad = (this.id % 16 !== 0 || sub > 0) && hash(id, 1) < D * 0.92 * (0.4 + 1.2 * often), kind = !bad ? 0 : r < 0.27 ? 1 : r < 0.42 ? 2 : r < 0.6 ? 3 : r < 0.76 ? 4 : r < 0.86 ? 5 : 0, step = this.beat.dur * SR, back = Math.floor(hash(id, 5) * 8) * step;
    this.cut = { kind, bad, rate: [1, -1, 0.5, 2, 1.5, 0][kind], from: kind === 1 ? this.w - 1 : kind === 0 ? this.w : this.w - Math.max(back, kind === 2 ? 0 : len + 2), n: 0, side: bad ? (hash(id, 7) < 0.5 ? -1 : 1) : 0, hz: 2400 + 2500 * hash(id, 4) }; if (bad) { this.since = 0; this.hits++; }
  }
  process([inp], [out]) {
    if (this.dead) return false; this.at = Math.max(this.at, currentFrame); const { k, s, x, y, ring } = this, N = out[0].length, b = this.beat, il = inp[0], ir = inp[1] ?? il, slow = 1 - Math.exp(-1 / (0.02 * SR)), avg = 1 - Math.exp(-1 / (0.7 * SR)), quick = 1 - Math.exp(-1 / (0.004 * SR));
    for (let i = 0; i < N; i++) {
      for (const q of ['dirt', 'own', 'wide', 'bass', 'mix', 'level']) s[q] += slow * (k[q] - s[q]);
      const l = ok(il?.[i] ?? 0), r = ok(ir?.[i] ?? 0), e = (l * l + r * r) / 2; ring[0][this.w % KEEP] = l * this.pre; ring[1][this.w % KEEP] = r * this.pre; if (e > 1e-7) this.age++; const av = Math.max(avg, 1 / (this.age + 200)); this.eIn += av * (e - this.eIn); if (this.eIn > 4e-6) this.pre += av * (clamp(0.16 / Math.sqrt(this.eIn), 0.15, 8) - this.pre);
      let goal = 0, q = 0; if (b) {
        q = b.s + ((this.at + i) / SR - b.t) / b.dur; const st = Math.floor(q + 1e-7); goal = this.now(st);
        if (st !== this.st) { this.st = st; if (this.way !== k.way) { this.way = k.way; this.ev = null; this.cut = { kind: 0, bad: false, rate: 1, from: this.w, n: 0, side: 0, hz: 3000 }; this.hang = null; } this.turn(st, q, goal); }
        if (this.way === 1) { const sub = Math.min(this.fine - 1, Math.floor((q - st) * this.fine)); if (sub !== this.sub) { this.sub = sub; this.slice(sub, goal, b.dur * SR / this.fine); this.edge = true; } }
      }
      this.D += slow * 2 * (goal - this.D); const D = this.D; this.wet += quick * (Math.min(1, D * 9) - this.wet); const noise = s.own / 0.7, force = 0.25 + 1.5 * s.dirt, was = this.mark;
      if (this.wet > 1e-4 && b) {
        if (this.way === 0) {      // THE PRESS: dragged to a stop and flattened, then it springs back with a blow
          const ev = this.ev, u = this.u = ev ? clamp((q - ev.from) / (ev.end - ev.from)) : 0; this.mark = ev ? 1 : 0; if (ev) this.pos += Math.max(0.03, 1 - u * 1.15) ** 1.3; else this.pos = this.w; this.thump += 1 / SR; const t = this.thump, blow = t < 1 ? Math.sin(TAU * (38 * t + 5.5 * (1 - Math.exp(-t * 24)))) * Math.exp(-t * 9) * 0.75 * D * noise : 0, clank = t < 0.2 ? Math.exp(-t * 70) * 0.8 * D * noise : 0, gain = 1 + (D * 5 + 46 * u * u) * force, off = Math.tanh(0.12 * u), shut = 1 - Math.exp(-TAU * (16000 - 13500 * u) / SR), stop = u > 0.98 ? (1 - u) * 50 : 1;
          for (let c = 0; c < 2; c++) { const v = Math.tanh(this.read(c, this.pos - (c ? 380 * u * s.wide : 0)) * gain + 0.12 * u) - off, g = u > 0 ? this.f[c].run(v, 70 + (320 + 60 * c * s.wide) * (1 - u) ** 2, 4) * u * 1.1 * noise : 0; this.lp[c] += shut * (v - this.lp[c]); y[c] = Math.tanh(((this.lp[c] + g) * (0.62 - 0.16 * D) * (1 + 0.5 * u) * stop + blow + clank * rnd()) * 1.05); }
        } else if (this.way === 1) {      // THE SHREDDER: strips turned round, too fast, too slow, to one side or gone, and every cut tears
          const z = this.cut; this.mark = z; this.u = 0; const p = z.bad ? z.from + z.rate * z.n++ : this.w; this.since += 1 / SR; const rip = D * Math.exp(-this.since * 55) * rnd() * 3 * noise;
          for (let c = 0; c < 2; c++) { const v = z.kind === 5 ? 0 : this.read(c, p), pan = clamp(1 + (c ? 1 : -1) * z.side * (0.3 + 0.7 * D) * s.wide * 1.6, 0, 1.4), T = this.f[c].run(rip + (z.bad ? v * D * 0.5 : 0), z.hz, 2.5); y[c] = Math.tanh((Math.tanh(v * (1 + D * (z.bad ? 7 : 2.5) * force)) * (0.72 - 0.2 * D) * pan + T * 0.9) * 1.1); }
        } else {      // THE MELTDOWN: numbers go wrong, memory hangs on a note, everything whines
          const h = this.hang ?? { hold: 1, bits: 512, note: 55, side: 0, start: this.w, long: 1 }, n = this.w - h.start, u = clamp(q - this.st), loop = Math.round(SR / h.note) * h.long; this.mark = h; this.u = 0; this.ph += h.note * 6 / SR; if (this.ph > 1) this.ph -= 1;
          if (--this.left <= 0) { this.left = h.hold * (h.rot ? 1 + u : 1) * (0.5 + s.dirt); for (let c = 0; c < 2; c++) { let v = this.read(c, h.hang ? h.start - loop + n % loop : this.w); v = Math.round(clamp(v * (1.6 + 2 * D) * (0.5 + s.dirt), -1, 1) * h.bits); if (h.rot) v ^= h.xor; v /= h.bits; if (h.rot && h.ring && this.ph > 0.5) v = -v; this.held2[c] = v; } }
          for (let c = 0; c < 2; c++) { const v = this.held2[c], pan = h.hang || h.rot ? clamp(1 + (c ? 1 : -1) * h.side * s.wide, 0, 1.5) : 1, wh = this.f[c].run(v, h.note * 8 * (h.rot ? 1 + 3 * u : 1), 14) * (h.hang || h.rot ? 1.3 : 0.3) * D * noise; y[c] = Math.tanh((v * (0.55 - 0.1 * D) + wh) * pan); }
        }
      } else { y[0] = l * this.pre; y[1] = r * this.pre; this.pos = this.w; this.u = 0; }
      // where two pieces meet, the step between them fades out in a millisecond: no clicks but the ones that are meant
      const hop = this.mark !== was || this.edge; this.edge = false; for (let c = 0; c < 2; c++) { if (!(Math.abs(y[c]) < 4)) { y[c] = 0; this.f[c] = new Bp(); this.lp[c] = 0; } if (hop) this.jump[c] = this.last[c] - y[c]; y[c] += this.jump[c]; this.jump[c] *= 0.94; this.last[c] = y[c]; }
      // as loud as what came in, and a little more the more is broken
      const calm = 10 ** (-(this.way === 0 ? 0.4 : 0.15) * D), v0 = y[0] * calm, v1 = y[1] * calm; this.eOut += av * ((v0 * v0 + v1 * v1) / 2 - this.eOut); if (this.eIn > 1e-9) this.g += Math.min(0.02, av * 3) * (clamp(Math.sqrt(this.eIn / (this.eOut + 1e-12)), 0, 8) - this.g); const g = this.g * 10 ** (0.125 * D), W = this.wet * s.mix, lev = this.wet > 1e-4 || k.on ? s.level : 1;
      for (let c = 0; c < 2; c++) { const dry = c ? r : l; let v = Math.tanh((c ? v1 : v0) * g * 0.8) / 0.8; if (s.bass > 0.001) { this.low[c].run(dry, 150, 0.7); this.low2[c].run(v, 150, 0.7); v += s.bass * (this.low[c].low - this.low2[c].low); } if (out[c]) out[c][i] = (dry + (v - dry) * W) * (1 + (lev - 1) * (k.on ? 1 : 0)); }
      this.w++;
    }
    this.at += N; if (++this.n % Math.round(SR / 128 / 40) === 0) this.port.postMessage({ d: this.D, u: this.wet > 0.01 ? this.u : 0, hits: this.hits, kind: this.way === 1 ? (this.cut.bad ? this.cut.kind + 1 : 0) : this.way === 2 ? (this.hang?.hang ? 1 : this.hang?.rot ? 2 : 0) : 0, step: this.st ?? -1 });
    return true;
  }
});
