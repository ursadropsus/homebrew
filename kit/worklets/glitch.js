// GLITCHER: cheerful glitches over whatever runs through it, in tune with it. An ear finds which notes are sounding; three layers play along with them:
// PIXELS (little game sounds), SCRATCH (the sound itself, crushed at the speed of one of its own notes) and CRUMBS (bits of what was just heard, hopping up in octaves and fifths).
// In: { set: { on, pixels, scratch, crumbs, often, crush, high, echo, dry, level, tune, loop, seed } } · { scale: [semitones above A... as pitch classes] } · { s, t, dur } = 16th note s is heard at t · { hold } · 'stop'
// Out: { hits: [[kind 0 1 2, t, note, side, how long (s), how strong]], } as they are played, and 20 times a second { notes: pitch classes, step, sure }
const SR = sampleRate, TAU = Math.PI * 2, KEEP = Math.round(SR * 6), LOW = 52, MANY = 30, hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 4.7) * 43758.5453; return x - Math.floor(x); };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), hz = m => 440 * 2 ** ((m - 69) / 12), near = (c, lo) => lo + ((c - lo) % 12 + 12) % 12, ok = x => (Number.isFinite(x) ? clamp(x, -4, 4) : 0);
const HOPS = [[1, 2, 4, 2], [2, 2, 2, 4], [1, 1.5, 2, 3], [4, 3, 2, 1]];

// which notes are there: thirty detectors, a half-tone apart, at a quarter of the speed
class Ear {
  constructor() { this.c = new Float64Array(MANY).fill(1); this.s = new Float64Array(MANY); this.re = new Float64Array(MANY); this.im = new Float64Array(MANY); this.kc = Float64Array.from({ length: MANY }, (_, i) => Math.cos(TAU * hz(LOW + i) * 4 / SR)); this.ks = Float64Array.from({ length: MANY }, (_, i) => Math.sin(TAU * hz(LOW + i) * 4 / SR)); this.sum = 0; this.n = 0; this.sm = new Float64Array(12); this.sure = 0; this.k = 1 - Math.exp(-4 / SR / 0.07); }
  hear(x) {
    this.sum += x; if (++this.n < 4) return; const v = this.sum / 4, { c, s, re, im, kc, ks, k } = this; this.sum = this.n = 0;
    for (let i = 0; i < MANY; i++) { re[i] += k * (v * c[i] - re[i]); im[i] += k * (v * s[i] - im[i]); const q = c[i] * kc[i] - s[i] * ks[i]; s[i] = s[i] * kc[i] + c[i] * ks[i]; c[i] = q; }
  }
  // the three strongest, by name; when nothing clear is there (drums), the notes of the rack's scale. scale only: the strongest of those
  pick(scale, strict) {
    const cl = new Float64Array(12); for (let i = 0; i < MANY; i++) { const a = Math.hypot(this.c[i], this.s[i]) || 1; this.c[i] /= a; this.s[i] /= a; cl[(LOW + i) % 12] += Math.hypot(this.re[i], this.im[i]); }
    const top = Math.max(...cl), all = cl.reduce((a, b) => a + b, 0) / 12; this.sure += 0.4 * ((top > 2e-4 ? clamp((top / (all + 1e-9) - 1.7) / 1.0) : 0) - this.sure);
    for (let i = 0; i < 12; i++) this.sm[i] = this.sm[i] * 0.55 + (top > 2e-4 ? cl[i] / top : 0) * 0.45;
    const want = i => { const at = scale.indexOf(i); return this.sm[i] * (strict ? 1 : this.sure) + (at < 0 ? (strict ? -9 : 0) : (strict ? 0.05 : 1.2 * (1 - this.sure)) * (1 - at * 0.05)); };
    return [...cl.keys()].sort((a, b) => want(b) - want(a)).slice(0, 3);
  }
}

registerProcessor('hb-glitch', class extends AudioWorkletProcessor {
  constructor(o) {
    super(); const p = o.processorOptions ?? {}; this.k = { on: 1, pixels: 0.6, scratch: 0.5, crumbs: 0.5, often: 0.5, crush: 0.5, high: 0.5, echo: 0.5, dry: 1, level: 1, tune: 0, loop: 32, seed: 0, ...p.set }; this.scale = p.scale ?? [9, 0, 4, 2, 7]; this.beat = p.beat ?? null; this.held = !!p.hold; this.at = 0; this.n = 0; this.fresh();
    this.port.onmessage = ({ data: m }) => { if (m === 'stop') this.dead = true; else if (m.set) { for (const [q, v] of Object.entries(m.set)) if (Number.isFinite(v)) this.k[q] = v; } else if (m.scale) this.scale = m.scale; else if (m.hold !== undefined) this.held = m.hold; else if (m.dur > 0) this.beat = m; };
  }
  fresh() {
    const two = f => [f(), f()]; Object.assign(this, { ear: new Ear(), notes: [9, 0, 4], ring: two(() => new Float32Array(KEEP)), tail: two(() => new Float32Array(KEEP)), w: 0, late: 0, env: 0, avg: 0, st: null, s: null, voices: [], cut: null, ph: 0, held2: [0, 0], g2: 0, duck: 1, lay: 0,
      lpP: two(() => [0, 0]), lpS: two(() => [0, 0]), lpC: two(() => [0, 0]), hold1: [0, 0], hold3: [0, 0], c1: 0, c3: 0, gate: 0, g3: 0, eIn: 0, eOut: 0, g: 1, hits: [], sc: { on: 0, m: 90, fall: 0, chop: 0 } });
  }
  read(d, p) { p = Math.max(p, this.w - KEEP + 4, 0); const i = Math.floor(p), f = p - i; return d[i % KEEP] * (1 - f) + d[(i + 1) % KEEP] * f; }
  note(f, len, m, amp, side, o) { if (this.voices.length < 24) this.voices.push({ wait: Math.round(f), n: 0, len: Math.round(len), m, amp, side, p: 0, slide: 0, duty: 0.25, tri: 0, ...o }); }
  tell(kind, off, note, side, secs, strong) { this.hits.push([kind, (this.at + this.i + off) / SR, note, side, secs, clamp(strong)]); }
  // a new 16th: who does what in it. All chance is a hash of the place in the pattern, so a pattern comes back the same
  turn(st, ST, far) {
    const { k } = this, loop = k.loop || 1 << 20, id = ((st % loop) + loop) % loop + Math.round(k.seed) * 1031, C = this.notes = this.ear.pick(this.scale, k.tune === 1), much = this.held ? 1 : k.often, go = 0.15 + 1.7 * much, up = Math.round((this.s.high - 0.5) * 4) * 6, on = k.on || this.held, secs = ST / SR;
    const full = q => (this.held ? Math.max(0.75, k[q]) : k[q]) * (on ? 1 : 0), quiet = this.avg < 2e-4;
    if (quiet) { this.sc.on = 0; this.cut = null; return; }
    // little game sounds: runs of four, falling and rising bleeps, pairs
    if (full('pixels') > 0.01 && hash(id, 20) < go) {
      const r = hash(id, 1), side = (hash(id, 2) - 0.5) * 1.2, amp = 0.16 * Math.min(1.5, this.env / (this.avg + 1e-6) + 0.3), base = 76 + up; let played = true;
      if (st % 4 === 2 || r < 0.3 || (r > 0.86 && much > 0.7)) for (let q = 0; q < 4; q++) this.note(q * ST / 4 - far, ST / 4, near(C[q % 3], base) + (q === 3 ? 12 : 0), amp * 0.8, side);
      else if (r < 0.5) this.note(-far, ST * 1.6, near(C[0], base + 7), amp, side, { slide: -12, duty: 0.5 });
      else if (r < 0.64) this.note(-far, ST * 1.2, near(C[1], base - 7), amp * 1.6, side, { slide: 14, tri: 1 });
      else if (r < 0.76) for (let q = 0; q < 2; q++) this.note(q * ST / 2 - far, ST / 2, near(C[q], base + 5), amp, -side, { duty: 0.125 });
      else played = false;
      if (played) this.tell(0, -far, C[0], side, secs, 0.4 + 0.6 * full('pixels'));
    }
    // the sound itself, sampled at the speed of one of its notes, scratched up and down
    { const r = hash(id, 5); this.sc = { on: full('scratch') > 0.01 && hash(id, 21) < go ? 1 : 0, m: near(C[Math.floor(hash(id, 6) * 3)], 86 + up) + (r < 0.3 ? 12 : 0), fall: r > 0.78 ? 1 : r > 0.66 ? 2 : 0, chop: r > 0.45 - Math.max(0, much - 0.5) * 0.5 && r < 0.66 ? 1 : 0 }; if (this.sc.on && (this.sc.fall || this.sc.chop)) this.tell(1, -far, C[1], hash(id, 7) - 0.5, secs, 0.4 + 0.6 * full('scratch')); }
    // crumbs of what was just heard
    const r = hash(id, 9), was = this.cut; this.cut = null;
    if (full('crumbs') > 0.01 && st % 8 !== 0 && r < 0.62 * clamp(go, 0, 1.45)) {
      const cuts = r < 0.16 ? 4 : r < 0.4 ? 2 : 3; this.cut = { cuts, hop: HOPS[Math.floor(hash(id, 10) * 4)], from: this.w - far - (1 + Math.floor(hash(id, 11) * 3)) * ST * 2, back: hash(id, 12) < 0.2, len: ST / cuts, st: this.w - far };
      this.tell(2, -far, C[2], hash(id, 13) - 0.5, secs, 0.4 + 0.6 * full('crumbs'));
    }
  }
  process([inp], [out]) {
    if (this.dead) return false; this.at = Math.max(this.at, currentFrame); const { k, ring, tail, ear } = this, s = (this.s ??= { pixels: 0, scratch: 0, crumbs: 0, dry: k.dry, level: k.level, crush: k.crush, high: k.high, echo: k.echo }), N = out[0].length, b = this.beat, il = inp[0], ir = inp[1] ?? il, slow = 1 - Math.exp(-1 / (0.02 * SR)), gate = 1 - Math.exp(-1 / (0.0015 * SR)), ST = b ? b.dur * SR : 0, on = k.on || this.held ? 1 : 0;
    const pole = (q, x, a) => { q[0] += a * (x - q[0]); q[1] += a * (q[0] - q[1]); return q[1]; }, aP = 1 - Math.exp(-TAU * 9000 / SR), bits = 2 ** (7 - 5 * s.crush), every = 1 + 6 * s.crush, wantLate = b ? Math.min(3 * ST, KEEP - 512) : 0; if (!this.late || Math.abs(this.late - wantLate) > SR * 0.4) this.late = wantLate;
    for (let i = 0; i < N; i++) {
      this.i = i; for (const q of ['pixels', 'scratch', 'crumbs']) s[q] += slow * ((this.held ? Math.max(0.75, k[q]) : k[q]) * on - s[q]); for (const q of ['dry', 'level', 'crush', 'high', 'echo']) s[q] += slow * (k[q] - s[q]);
      const l = ok(il?.[i] ?? 0), r = ok(ir?.[i] ?? 0), m = (l + r) / 2, a = Math.abs(m), e = (l * l + r * r) / 2; ring[0][this.w % KEEP] = l; ring[1][this.w % KEEP] = r; ear.hear(m); this.env += (a - this.env) * (a > this.env ? 0.004 : 0.00012); this.avg += (this.env - this.avg) * (this.w < SR ? 1 / 4000 : 1 / (0.8 * SR));
      const loud = Math.min(2.5, this.avg / 0.12); let q = 0;
      if (b) { q = b.s + ((this.at + i) / SR - b.t) / b.dur; const st = Math.floor(q + 1e-7); if (st !== this.st) { this.st = st; this.turn(st, ST, Math.max(0, (q - st) * ST)); } }
      const u = q - (this.st ?? 0); let wl = 0, wr = 0;
      // PIXELS, crushed together
      let pl = 0, pr = 0; for (const v of this.voices) { if (v.wait-- > 0) continue; const z = v.n++ / v.len; if (z >= 1) { v.done = true; this.over = true; continue; } v.p += hz(v.m + v.slide * (1 - Math.min(1, z * 3)) ** 2) / SR; const f = v.p % 1, x = v.tri ? 4 * Math.abs(f - 0.5) - 1 : (f < v.duty ? 1 : -1) + 1 - 2 * v.duty, g = v.amp * Math.min(1, v.n / 60) * Math.exp(-3.2 * z) * Math.min(1, (v.len - v.n) / 200); pl += x * g * (1 - v.side); pr += x * g * (1 + v.side); }
      if (this.over) { this.over = false; this.voices = this.voices.filter(v => !v.done); }
      if (--this.c1 <= 0) { this.c1 += every; this.hold1[0] = Math.round(pl * bits) / bits; this.hold1[1] = Math.round(pr * bits) / bits; }
      const gp = s.pixels * 2 * loud; wl += pole(this.lpP[0], this.hold1[0], aP) * gp; wr += pole(this.lpP[1], this.hold1[1], aP) * gp;
      // CRUMBS
      let cl = 0, cr = 0; const cut = this.cut; if (cut) { const n = this.w - cut.st, j = Math.min(cut.cuts - 1, Math.floor(n / cut.len)), x = n - j * cut.len, L = cut.len * 0.92; if (x < L) { const p = cut.from + (cut.back ? L - x : x) * cut.hop[j], w = Math.min(1, x / 90, (L - x) / 240), side = j % 2 ? 0.5 : -0.5; if (p < this.w - 1) { cl = this.read(ring[0], p) * w * (1 - side); cr = this.read(ring[1], p) * w * (1 + side); } } }
      if (--this.c3 <= 0) { this.c3 += 1 + 4 * s.crush; const n = (this.avg + 1e-5) / 0.12, f = bits * 1.4 / n; this.hold3[0] = Math.round(cl * f) / f; this.hold3[1] = Math.round(cr * f) / f; }
      const gc = s.crumbs * 2.3; wl += pole(this.lpC[0], this.hold3[0], aP) * gc; wr += pole(this.lpC[1], this.hold3[1], aP) * gc; this.duck += (((cut ? 1 - Math.min(1, s.crumbs * 2) * 0.68 : 1)) - this.duck) * 0.004;
      // the echo: from side to side, three steps later
      this.late += (wantLate - this.late) * 0.0002; const back = 0.66 * s.echo, el = this.read(tail[1], this.w - Math.max(64, this.late)), er = this.read(tail[0], this.w - Math.max(64, this.late)); wl += el * back; wr += er * back; tail[0][this.w % KEEP] = ok(wl); tail[1][this.w % KEEP] = ok(wr);
      // SCRATCH
      const z = this.sc, m2 = z.m + (z.fall === 1 ? -24 * u : z.fall === 2 ? 19 * u * u - 12 : 0); this.g2 += slow * (z.on - this.g2);
      if (s.scratch > 1e-3) { this.ph += hz(m2) * 2 * 2 ** ((0.5 - s.crush) * 2.4) / SR; if (this.ph >= 1) { this.ph %= 1; const n = this.env + this.avg * 0.25 + 1e-6, lv = 2 + 8 * (1 - s.crush); this.held2[0] = Math.round(Math.tanh(l / n * 0.55) * lv) / lv; this.held2[1] = Math.round(Math.tanh(r / n * 0.55) * lv) / lv; } this.gate += gate * ((z.chop && Math.floor(u * 4) % 2 ? 0.12 : 1) - this.gate); const g = (this.env * 0.55 + this.avg * 0.45) * 1.7 * this.gate * this.g2 * s.scratch * 2; wl += pole(this.lpS[0], this.held2[0] * g, aP); wr += pole(this.lpS[1], this.held2[1] * g, aP); }
      const own = s.dry * this.duck * (1 - Math.min(1, s.scratch * 2) * 0.5 * this.g2), any = Math.max(s.pixels, s.scratch, s.crumbs); let y0 = l * own + wl, y1 = r * own + wr;
      // about as loud as what came in
      const av = Math.max(1 / (0.7 * SR), 1 / (this.w + 400)); this.eIn += av * (e - this.eIn); this.eOut += av * ((y0 * y0 + y1 * y1) / 2 - this.eOut); if (this.eIn > 1e-9) this.g += Math.min(0.01, av * 2) * (clamp(Math.sqrt(this.eIn / (this.eOut + 1e-12)), 0.3, 1.15) - this.g);
      const w = Math.min(1, any * 20), g = 1 + (this.g - 1) * w, lev = on ? s.level : 1; for (let c = 0; c < 2; c++) { const y = (c ? y1 : y0) * g, t = Math.abs(y) > 0.8 ? Math.sign(y) * (0.8 + 0.4 * Math.tanh((Math.abs(y) - 0.8) / 0.4)) : y, d = c ? r : l; if (out[c]) out[c][i] = (d + (t - d) * (on ? 1 : w)) * lev; }
      this.w++;
    }
    this.at += N; if (this.hits.length) { this.port.postMessage({ hits: this.hits }); this.hits = []; }
    if (++this.n % Math.round(SR / 128 / 20) === 0) this.port.postMessage({ notes: this.notes, step: this.st ?? -1, sure: this.ear.sure, loud: this.avg });
    return true;
  }
});
