// HARMONIZER's sound: one voice in, many out.
// EAR: pitch 200 times a second, and one mark for every round of the voice. COPIES: the voice's own rounds, laid down again at another pace: its vowels stay where they are, only the
// note moves. Each copy has a note of the chord; YOU is the same on the note that was meant (CORRECT). GLASS and AIR: saws or noise through the shape of the mouth (LPC).
// Consonants have no pitch: they go through once, never once per copy. The delay goes along with the voice: a little over two rounds (13 ms for a high one, 31 at most).
// Everything is counted in half-tones above the key. The three sounds the user picked (2026-12-28: a choir of you, a tight machine, glass) are WAYS, and SOUND goes through them.
//   { set: { sound, you, correct, double, chord, low, high, air, glide, hold } } · { tune: { home (Hz), scale: [half-tones] or null, seven: [7 half-tones], by: 0 keys, rack, yourself · 1 yourself · 2 keys only, lay } }
//   { on: id, hz, at } · { off: id, at } (what is held: kept here, in the order of time, because players send ahead) · { keys: [half-tones], at } (all of it at once, for lab/harmonizer.js) · { rack: [half-tones, root first] or null } · 'hush' · 'stop'. processorOptions takes { set, tune, notes: [messages] }
// SONG (set.song 1, for a whole song instead of one voice; the user's own film sound, 2026-12-30: a mix has a clear pitch a third of the time, so everything that waits for one chopped): nothing waits for a pitch.
// The mouth is read broader and closes slower, only GLASS and AIR sing through it, YOU is the song itself, the chord is read from the music (chroma), SOUND goes from fifteen loose voices (lush) to ten in tune (clear). At 0 the sound is the same as before there was a SONG, to the last sample.
// Reports 30 times a second { v, sung, own, note, voices: [4], low, high: [2], loud, held, chord: { pcs, from }, delay }: what the window draws
const TAU = 2 * Math.PI, SR = sampleRate, SIZE = 1 << (SR > 50000 ? 16 : 15), M = SIZE - 1, DEC = Math.max(1, Math.round(SR / 12000)), HOP = Math.round(SR / 200), ORD = 36, WIN = Math.round(SR * .025), LH = 256, LATE = Math.round(SR * .031), SOON = Math.round(SR * .0133);
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mod = (a, n) => ((a % n) + n) % n;
// choir, tight, glass. human: how far copies stray · chord, low, high, double, you: how loud each layer is · glass, air, sub · glide: times GLIDE · trim: equally loud (measured)
const WAYS = { human: [1, .12, .6], you: [1.1, 1, .5], double: [1.05, 1.2, .4], chord: [1, 1.19, .15], low: [1, 1.8, .4], high: [1, 1.4, .4], air: [1, .4, 2.1], glass: [0, 0, 2.6], sub: [.3, .4, .12], glide: [1, .1, .7], trim: [.68, .64, 1] };
// tune.lay: 0 close, 1 open, 2 wide, 3 fifths, 4 along with you, 5 one note
class Svf { constructor(f, q = .7) { this.a = this.b = this.lp = this.hp = 0; this.g = Math.tan(Math.PI * f / SR); this.k = 1 / q; this.d = 1 / (1 + this.g * (this.g + this.k)); } run(x) { const h = (x - (this.k + this.g) * this.a - this.b) * this.d, v = this.g * h + this.a; this.a = this.g * h + v; const l = this.g * v + this.b; this.b = this.g * v + l; this.lp = l; this.hp = h; } }

class Harmonizer extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} } = {}) {
    super(); this.k = { sound: 0, you: .8, correct: .55, double: .35, chord: .8, low: .5, high: .3, air: .15, glide: .3, hold: 0, song: 0, ...o.set }; this.s = { ...this.k }; this.t = { home: 110, scale: null, seven: [0, 2, 4, 5, 7, 9, 11], by: 0, lay: 0, ...o.tune };
    this.q = [...o.notes ?? []]; this.at = -1e9; this.keys = new Map(); this.empty = 0; this.rack = null; this.fresh();
    this.port.onmessage = ({ data: m }) => { if (m === 'stop') this.dead = true; else if (m === 'hush') { this.q = this.q.filter(q => !q.on && !q.off && !q.keys); this.keys.clear(); this.stale = true; } else if (m.set) Object.assign(this.k, m.set); else { this.q.push(m); this.q.sort((a, b) => (a.at ?? 0) - (b.at ?? 0)); } };
  }
  fresh() {
    this.seed = 9; this.x = new Float32Array(SIZE); this.dx = new Float32Array(4096); this.dw = 0; this.w = 0; this.lat = SOON; this.aa = [new Svf(Math.min(4500, SR / DEC * .37), .54), new Svf(Math.min(4500, SR / DEC * .37), 1.3)]; this.cut = new Svf(70); this.idle = 0;
    this.f0 = 200; this.voiced = 0; this.long = 0; this.marks = []; this.next = 0; this.hopN = 0; this.pit = new Float32Array(64).fill(200); this.von = new Float32Array(64); this.hi = 0; this.floor = .002; this.ref = .1; this.agc = 1;
    this.OL = new Float32Array(SIZE); this.OR = new Float32Array(SIZE); this.vs = 0; this.env = 0; this.gate = 0;
    const V = (kind, i, pan, form, late) => ({ kind, i, form, late: Math.round(late * SR), l: Math.cos((pan + 1) * Math.PI / 4) * 1.414, r: Math.sin((pan + 1) * Math.PI / 4) * 1.414, semi: null, amp: 0, at: 0, d: 0, dd: 0, ph: this.rnd() * 3 + 3, rate: 4.8 + this.rnd() * .8, si: Math.abs(this.rnd()), way: 1 });
    this.voices = [V('you', 0, 0, 1, 0), V('double', 0, -.75, 1.02, .011), V('double', 0, .75, .98, .017)];
    for (let i = 0; i < 4; i++) this.voices.push(V('chord', i, [-.55, .35, -.3, .6][i], [.97, 1.02, .99, 1.03][i], [.006, .012, .009, .015][i]));
    for (let i = 0; i < 4; i++) this.voices.push(V('twin', i, [.8, -.8, .7, -.65][i], [1.04, .95, 1.05, .96][i], [.021, .018, .024, .02][i]));
    this.voices.push(V('low', 0, -.12, .9, .004), V('low', 1, .15, .87, .013), V('high', 0, -.7, 1.05, .014), V('high', 1, .7, 1.07, .019));
    this.note = null; this.slow = 0; this.dev = 0; this.was = 0; this.reg = null; this.parts = null; this.own = null; this.odd = 0; this.stale = true; this.subp = 0; this.sube = 0; this.snap = null; this.held = 0; this.tell = 0; this.top = 0;
    this.r = new Float64Array(ORD + 1); this.k0 = new Float64Array(ORD); this.k1 = new Float64Array(ORD); this.g0 = this.g1 = 0; this.b = [0, 1, 2].map(() => new Float64Array(ORD + 1)); this.saws = Array.from({ length: 10 }, () => this.rnd() * .5 + .5); this.saws.push(.1, .43, .71, .29); this.sawl = new Float32Array(7); this.sawhz = new Float32Array(7).fill(110); this.hp = [new Svf(140), new Svf(140), new Svf(180)]; this.lh = 0;
    this.cn = 0; this.chr = new Float32Array(12); this.bas = new Float32Array(12); this.tri = this.want = null; this.sib = this.gs = this.gl = 0; const any = i => (i * .61803 + .13) % 1; this.many = Float64Array.from({ length: 21 }, (_, i) => any(i)); this.wob = Array.from({ length: 21 }, (_, i) => ({ ph: any(i + 30) * TAU, hz: 3.4 + any(i + 60) * 2, off: any(i + 90) * .018 - .009, by: 1 }));
    this.han ??= Float32Array.from({ length: WIN }, (_, i) => .5 - .5 * Math.cos(TAU * (i + .5) / WIN));
  }
  rnd() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }

  // ---------- the ear ----------
  hear() {
    const b = this.dx, DM = b.length - 1, R = SR / DEC, W = Math.round(R * .025), lo = Math.floor(R / 720), hi = Math.ceil(R / 75), from = this.dw - W - hi - 3 + b.length; let f = 0, e = 0;
    for (let i = 0; i < W; i++) { const y = b[(from + hi + i) & DM]; e += y * y; } e = Math.sqrt(e / W); this.floor = e < this.floor ? this.floor + (e - this.floor) * .1 : Math.min(this.floor * 1.002, .02);
    const c = this.c ??= new Float32Array(hi + 8); let best = 0;
    if (e > Math.max(.004, this.voiced ? 0 : this.floor * 1.6)) {
      for (let l = lo - 1; l <= hi + 1; l++) { let r = 0, m = 1e-9; for (let i = 0; i < W; i++) { const p = b[(from + hi + i) & DM], q = b[(from + hi + i - l) & DM]; r += p * q; m += p * p + q * q; } c[l] = 2 * r / m; if (l >= lo && l <= hi && c[l] > best) best = c[l]; }
      if (best > (this.voiced ? .6 : .74)) for (let l = lo; l <= hi; l++) if (c[l] > best * .9 && c[l] >= c[l - 1] && c[l] >= c[l + 1]) { const z = (c[l - 1] - c[l + 1]) / (2 * (c[l - 1] - 2 * c[l] + c[l + 1]) || 1); f = R / (l + clamp(z, -1, 1)); break; }
    }
    if (f && this.voiced && Math.abs(Math.log2(f / this.f0)) > .4 && ++this.odd < 4) f = this.f0; else this.odd = 0;      // a jump of nearly an octave has to last
    if (f) { this.f0 = f; this.voiced = 1; this.miss = 0; this.long++; const raw = e / this.agc; this.ref += (raw - this.ref) * (raw > this.ref ? .02 : .004); } else if ((this.miss = (this.miss ?? 0) + 1) > 2) { this.voiced = 0; this.long = 0; }
    this.agc += (clamp(.1 / this.ref, .3, 5) - this.agc) * .02; if (this.k.song && e > .002) { const raw = e / this.agc; this.ref += (raw - this.ref) * (raw > this.ref ? .02 : .002); } this.von[this.hi & 63] = this.voiced; this.pit[this.hi & 63] = this.f0; this.hi++;
  }
  // SONG: which chord is in the music: twelve notes' strength over about half a second, against all major and minor chords
  chroma() {
    const N = 4096, b = this.dx, R = SR / DEC, re = this.fr ??= new Float64Array(N), im = this.fi ??= new Float64Array(N); for (let i = 0; i < N; i++) { re[i] = b[(this.dw + i) & 4095] * (.5 - .5 * Math.cos(TAU * i / N)); im[i] = 0; }
    for (let i = 1, j = 0; i < N; i++) { let q = N >> 1; for (; j & q; q >>= 1) j ^= q; j ^= q; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } }
    for (let L = 2; L <= N; L <<= 1) { const h = L >> 1, wr = Math.cos(TAU / L), wi = -Math.sin(TAU / L); for (let i = 0; i < N; i += L) { let c = 1, d = 0; for (let k = i; k < i + h; k++) { const x = re[k + h] * c - im[k + h] * d, y = re[k + h] * d + im[k + h] * c; re[k + h] = re[k] - x; im[k + h] = im[k] - y; re[k] += x; im[k] += y; const q = c * wr - d * wi; d = c * wi + d * wr; c = q; } } }
    const mg = i => Math.hypot(re[i], im[i]), now = new Float32Array(12), low = new Float32Array(12); let sum = 1e-9, ls = 1e-9;
    for (let i = Math.ceil(55 / R * N), z = Math.floor(1800 / R * N); i < z; i++) { const m = mg(i), l = mg(i - 1), h = mg(i + 1); if (m < l || m < h || m < .3) continue; const f = (i + clamp((l - h) / (2 * (l - 2 * m + h) || 1), -.5, .5)) * R / N, st = 12 * Math.log2(f / this.t.home), q = Math.round(st), v = Math.sqrt(m) * Math.max(0, 1 - Math.abs(st - q) * 1.4), pc = mod(q, 12); if (f > 120) { now[pc] += v * Math.min(1, 700 / f); sum += v * Math.min(1, 700 / f); } if (f < 210) { low[pc] += v; ls += v; } }
    if (sum < .5) return; for (let i = 0; i < 12; i++) { this.chr[i] += (now[i] / sum - this.chr[i]) * .16; this.bas[i] += (low[i] / ls - this.bas[i]) * .2; }
    let best = -9, won = null, mine = -9; for (let o = 0; o < 12; o++) for (const th of [3, 4]) { const c = this.chr, v = c[o] + c[(o + th) % 12] * .9 + c[(o + 7) % 12] * .9 - c[(o + 7 - th) % 12] * .5 + this.bas[o] * .22; if (this.tri && this.tri[0] === o && this.tri[1] === (o + th) % 12) mine = v; if (v > best) { best = v; won = [o, (o + th) % 12, (o + 7) % 12]; } }
    if (this.tri && won.join() === this.tri.join()) { this.want = null; return; }
    if (this.tri && best < mine + .035) { this.want = null; return; } const w = won.join(); if (this.tri && this.want !== w) { this.want = w; return; } this.want = null; this.tri = won; this.stale = true;
  }
  // one mark per round, where the wave looks most like the last one
  mark() {
    const x = this.x;
    for (;;) {
      const T = SR / this.f0; if (this.next + T * 1.14 + 4 > this.w) break; let m = Math.round(this.next);
      if (!this.voiced) { this.marks.push({ m, T, v: 0 }); this.next = m + HOP; }
      else {
        const p = this.marks.at(-1), L = Math.round(T * .5), step = SR > 50000 ? 4 : 2; let bm = m;
        if (p?.v) { let bv = -1e9; const S = Math.round(T * .13); for (let d = -S; d <= S; d++) { let r = 0, n = 1e-9, h = 1e-9; for (let i = -L; i < L; i += step) { const a = x[(p.m + i) & M], c = x[(m + d + i) & M]; r += a * c; n += c * c; h += a * a; } const q = r / Math.sqrt(n * h) - Math.abs(d) / T * .2; if (q > bv) { bv = q; bm = m + d; } } }
        else { let bv = 0; for (let i = 0; i < T; i++) { const a = Math.abs(x[(m + i) & M]); if (a > bv) { bv = a; bm = m + i; } } }
        this.marks.push({ m: bm, T, v: 1 }); this.next = bm + T;
      }
    }
    if (this.marks.length > 400) this.marks.splice(0, 200);
  }
  // HOLD: the last sixth of a second of the vowel, kept; the copies wander about in it, each on its own way
  keep() {
    if (this.k.song) { if (this.gs > .0004) this.snap = { song: 1 }; return; }
    const l = []; for (let i = this.marks.length - 1; i >= 0 && l.length < 60; i--) { const m = this.marks[i]; if (!m.v || m.m < this.w - SR * .22) break; if (m.m + m.T * 1.1 < this.w) l.unshift(m); } if (l.length < 7) return;
    const a = Math.floor(l[0].m - l[0].T * 1.2), n = Math.ceil(l.at(-1).m + l.at(-1).T * 1.2) - a, x = new Float32Array(n + 8); for (let i = 0; i < n; i++) x[i] = this.x[(a + i) & M]; this.snap = { x, marks: l.map(m => ({ m: m.m - a, T: m.T, v: 1 })) };
  }
  grain(v, to, To, gain) {
    const w0 = this.w0; let x = this.x, mask = M, g;
    if (this.snap && v.kind !== 'you' && v.kind !== 'double') {
      const l = this.snap.marks, n = l.length - 1; g = l[Math.round(v.si * n)]; x = this.snap.x; mask = -1; v.si += v.way * To / g.T / n * .8; if (v.si >= 1) { v.si = Math.max(0, 2 - v.si); v.way = -1; } else if (v.si <= 0) { v.si = Math.min(1, -v.si); v.way = 1; }
    } else {
      const mk = this.marks, ti = to - this.lat - v.late; let i = mk.length - 1; while (i > 0 && (mk[i].m > ti || mk[i].m + mk[i].T + 2 > this.w)) i--; g = mk[i]; if (!g) return; const y = mk[i + 1]; if (y && y.m + y.T + 2 <= this.w && Math.abs(y.m - ti) < Math.abs(g.m - ti)) g = y; if (!g.v || Math.abs(g.m - ti) > g.T * 1.8) return;
    }
    const T = g.T, F = v.form, H = T / F, a = Math.max(w0, Math.ceil(to - H)), z = Math.floor(to + H), am = gain * Math.sqrt(Math.min(2.2, To / T)), pl = am * v.l, pr = am * v.r, cs = Math.cos(Math.PI / H), sn = Math.sin(Math.PI / H), { OL, OR } = this; let c = Math.cos(Math.PI * (a - to) / H), s = Math.sin(Math.PI * (a - to) / H);
    for (let n = a; n <= z; n++) { const p = g.m + (n - to) * F, j = Math.floor(p), f = p - j, A = x[(j - 1) & mask] || 0, B = x[j & mask] || 0, C = x[(j + 1) & mask] || 0, D = x[(j + 2) & mask] || 0, y = (.5 + .5 * c) * (B + .5 * f * (C - A + f * (2 * A - 5 * B + 4 * C - D + f * (3 * (B - C) + D - A)))); OL[n & M] += y * pl; OR[n & M] += y * pr; const q = c * cs - s * sn; s = s * cs + c * sn; c = q; }
  }
  // the shape of the mouth: how the next sample follows from the 36 before it
  mouth() {
    this.k0.set(this.k1); this.g0 = this.g1; if (this.snap && this.held > .5) return; const song = this.k.song, q = clamp(this.k.sound);
    const s = this.w - Math.max(this.lat, WIN / 2) - WIN / 2 | 0, { x, r, han } = this, y = this.y ??= new Float64Array(WIN); for (let i = 0; i < WIN; i++) y[i] = (x[(s + i) & M] - .95 * x[(s + i - 1) & M]) * han[i];
    for (let l = 0; l <= ORD; l++) { let a = 0; for (let i = l; i < WIN; i++) a += y[i] * y[i - l]; r[l] = a * Math.exp(-.5 * (TAU * (song ? 120 - 40 * q : 45) * l / SR) ** 2); } r[0] = r[0] * 1.0002 + 1e-7;
    const a = this.pa ??= new Float64Array(ORD + 1), t = this.pt ??= new Float64Array(ORD + 1); a.fill(0); a[0] = 1; let e = r[0];
    for (let i = 1; i <= ORD; i++) { let q = r[i]; for (let j = 1; j < i; j++) q += a[j] * r[i - j]; const k = clamp(-q / e, -.9995, .9995); this.k1[i - 1] = k; t.set(a); for (let j = 1; j < i; j++) a[j] = t[j] + k * t[i - j]; a[i] = k; e *= 1 - k * k; } this.g1 = Math.sqrt(Math.max(0, e) / (WIN * .375));
    if (song) { this.sib += (clamp((.3 - r[1] / r[0]) / .5) - this.sib) * .5; this.gs = Math.max(this.g1, this.gs * Math.exp(-LH / SR / (.06 - .03 * q))); this.gl = this.gl ? this.gl + (this.gs - this.gl) * .004 : this.gs; this.g1 = this.gs * clamp(Math.sqrt((this.gl + 1e-5) / (this.gs + 1e-5)), .5, 1.6); }
  }
  tube(e, b, q) { const { k0, k1 } = this; let f = e; for (let i = ORD - 1; i >= 0; i--) { const k = k0[i] + (k1[i] - k0[i]) * q; f -= k * b[i]; b[i + 1] = b[i] + k * f; } b[0] = f; return f; }

  // ---------- what the others sing ----------
  // the chord under a note when nobody says one: it stays for as long as the note fits, else it goes on by a fourth or fifth if it can
  think(dt) {
    const { seven: S } = this.t, pc = mod(this.note, 12), of = i => [0, 2, 4].map(j => S[(i + j) % 7]), GO = [-.8, .3, 0, .8, .8, 0, .3]; if (this.own != null && of(this.own).includes(pc)) { this.away = 0; return; }
    if (this.own != null && (this.away = (this.away ?? 0) + dt) < .09) return; this.away = 0; let best = -9, won = this.own ?? 0;
    for (let i = 0; i < 7; i++) { const c = of(i), at = c.indexOf(pc); if (at < 0) continue; const v = [1, .9, .7][at] + (mod(c[2] - c[0], 12) === 6 ? -2.5 : 0) + (this.own == null ? (i === 0 ? 1.5 : 0) : GO[mod(i - this.own, 7)]); if (v > best) { best = v; won = i; } }
    if (won !== this.own) { this.own = won; this.stale = true; }
  }
  lay() {
    const { by, lay, seven: S, home } = this.t, off = 12 * Math.log2(home / 440) + 69, up = (x, a) => x + 12 * Math.ceil((a - off - x) / 12), song = this.k.song, n = song ? Math.round(62 - off) : this.note ?? Math.round(60 - off); let pcs, from, v;
    if (this.keys.size && by !== 1) {      // exactly what is held
      const l = [...this.keys.values()].map(hz => 12 * Math.log2(hz / home)).sort((a, b) => a - b); v = l.length > 4 ? l.slice(-4) : l; this.parts = { v: [0, 1, 2, 3].map(i => v[i] ?? null), low: up(l[0], 33), high: [v.at(-1) + 12, (v.at(-2) ?? v.at(-1)) + 12], pcs: [...new Set(l.map(x => mod(Math.round(x), 12)))], from: 'keys' }; return;
    }
    if (by === 2) { this.parts = null; return; }
    if (this.rack && by === 0) { pcs = [...new Set(this.rack.map(x => mod(x, 12)))]; from = 'rack'; } else if (song) { if (!this.tri) return; pcs = this.tri; from = 'song'; } else { if (this.own == null) return; const o = this.own; pcs = [0, 2, 4].map(j => S[(o + j) % 7]); if (mod(S[(o + 1) % 7] - S[o], 12) === 2) pcs.push(S[(o + 1) % 7]); from = 'you'; }
    const root = pcs[0], list = lay === 3 ? pcs.filter((x, i) => !i || mod(x - root, 12) === 7) : pcs, below = [], above = []; for (let x = n - 1; x > n - 40 && below.length < 9; x--) if (list.includes(mod(x, 12))) below.push(x); for (let x = n + 1; x < n + 30 && above.length < 5; x++) if (list.includes(mod(x, 12))) above.push(x);
    if (below.length < 6 || above.length < 3) v = [n, n - 12, n, n - 12];
    else if (lay === 0 || lay === 3) v = [below[2], below[1], below[0], above[0]]; else if (lay === 1) v = [below[4], below[2], below[0], above[1]]; else if (lay === 2) v = [below[5], below[2], above[0], above[2]];
    else if (lay === 5) v = [n, n - 12, n, n]; else { const at = d => { let i = S.findIndex(s => mod(s, 12) >= mod(n, 12)); if (i < 0) i = 0; const q = i + d; return n - mod(n, 12) + S[mod(q, 7)] + 12 * Math.floor(q / 7) + (S[i] < mod(n, 12) ? 12 : 0); }; v = [at(-7), at(-5), at(-3), at(2)]; }
    v = v.map(x => { while (x + off < 40) x += 12; while (x + off > 88) x -= 12; return x; }); const top = Math.max(...v); this.parts = { v, low: up(root, 33), high: [top + 12 + off > 91 ? top : top + 12, v[2] + 12 + off > 91 ? v[2] : v[2] + 12], pcs, from }; this.reg = n;
  }

  process([inp], [[L, R]]) {
    if (this.dead) return false; const n = L.length, X = inp?.[0], X2 = inp?.[1] ?? X, { k, s, t } = this, dt = n / SR; this.at = Math.max(this.at + n, currentFrame);
    while (this.q.length && Math.round((this.q[0].at ?? 0) * SR) < this.at + n) { const m = this.q.shift(); if (m.on) { this.keys.delete(m.on); this.keys.set(m.on, m.hz); } if (m.off && this.keys.delete(m.off) && !this.keys.size) { this.empty = .06; continue; } if (m.keys) this.keys = new Map(m.keys.map((x, i) => [i + 1, t.home * 2 ** (x / 12)])); if (m.rack !== undefined) this.rack = m.rack; if (m.tune) { if (m.tune.home && m.tune.home !== t.home) { for (const v of this.voices) v.semi = null; this.tri = null; this.chr.fill(0); this.bas.fill(0); } Object.assign(t, m.tune); this.own = null; } this.stale = true; }
    if (this.empty > 0 && (this.empty -= dt) <= 0 && !this.keys.size) this.stale = true;      // from one chord to the next there may be a gap: it isn't the end yet
    const { x, dx, aa, cut } = this, w0 = (this.w0 = this.w); let peak = 0;
    for (let i = 0; i < n; i++) { const a = X ? (X[i] + X2[i]) * .5 : 0; if (a > peak || -a > peak) peak = Math.abs(a); cut.run((a === a ? a : 0) * this.agc); const h = cut.hp; x[this.w & M] = h; aa[0].run(h); aa[1].run(aa[0].lp); if (this.w % DEC === 0) dx[this.dw++ & 4095] = aa[1].lp; this.w++; if (++this.hopN >= HOP) { this.hopN = 0; if (this.idle < 1) { this.hear(); if (this.k.song && ++this.cn >= 17) { this.cn = 0; this.chroma(); } } } }
    this.idle = peak > 1e-5 ? 0 : this.idle + dt; if (this.idle > 1 && this.held < .001) { this.next = this.w; if (this.vs) { this.vs = 0; this.voiced = 0; this.long = 0; this.von.fill(0); this.OL.fill(0); this.OR.fill(0); this.b.forEach(b => b.fill(0)); this.snap = null; for (const v of this.voices) v.amp = 0; } this.tellAll(n, null); return true; }      // nobody sings: nothing to do
    this.mark(); if (!!k.song !== !!this.sang) { this.sang = !!k.song; this.stale = true; this.snap = null; this.tri = null; if (k.song) this.parts = null; }
    for (const q in s) s[q] += (k[q] - s[q]) * (1 - Math.exp(-dt / .04)); if (!k.song && s.song < 1e-4) s.song = 0; const song = s.song, one = 1 - song;
    const pos = clamp(s.sound) * 2, i0 = Math.min(1, Math.floor(pos)), px = pos - i0, W = {}; for (const q in WAYS) W[q] = WAYS[q][i0] + (WAYS[q][i0 + 1] - WAYS[q][i0]) * px; if (song) for (const q in SONG) W[q] += (SONG[q][0] + (SONG[q][1] - SONG[q][0]) * clamp(s.sound) - W[q]) * song;
    const need = k.song ? SOON : clamp(2.25 * SR / this.f0 + 150 * SR / 48000, SOON, LATE), was = this.lat; this.lat += clamp(need - this.lat, -.01 * n, .05 * n);
    const back = this.hi - 1 - Math.max(0, Math.round((this.lat - SR * .0125) / HOP)), sung = 12 * Math.log2(this.pit[back & 63] / t.home), von = back >= 0 ? this.von[back & 63] : 0;
    // the note that was meant, and how far from it: half of CORRECT brings the note in place and leaves the wobble, the rest takes that too
    if (von) {
      let near = this.note, bd = 99; const S = t.scale, base = Math.round(sung); for (let q = base - 4; q <= base + 4; q++) { if (S && !S.includes(mod(q, 12))) continue; const d = Math.abs(sung - q) - (q === this.note && this.was ? .25 : 0); if (d < bd) { bd = d; near = q; } }
      this.note = near ?? base; this.dev = sung - this.note; if (!this.was) this.slow = this.dev; this.slow += (this.dev - this.slow) * (1 - Math.exp(-dt / .045)); if (!k.song) this.think(dt); if (k.song); else if (this.reg == null || Math.abs(this.note - this.reg) > 5 || t.lay > 3) this.stale = true;
    }
    this.was = von; if (this.stale && (this.empty <= 0 || this.keys.size)) { this.stale = false; this.lay(); }
    if (k.hold > .5) { if (!this.snap && (this.long > 32 || k.song)) this.keep(); } else if (this.held < .001) this.snap = null;
    this.held += ((this.snap && k.hold > .5 ? 1 : 0) - this.held) * (1 - Math.exp(-dt / .09));
    const own = sung - clamp(s.correct * 2) * this.slow - clamp(s.correct * 2 - 1) * (this.dev - this.slow), P = this.parts, H = W.human, slide = 1 - Math.exp(-dt / Math.max(.002, .3 * s.glide ** 2 * W.glide)), soft = 1 - Math.exp(-dt / .035);
    for (const v of this.voices) {
      const mine = v.kind === 'you' || v.kind === 'double'; let goal, g;
      if (v.kind === 'you') { goal = own; g = s.you * W.you; } else if (v.kind === 'double') { goal = own; g = s.double * .6 * W.double; } else if (v.kind === 'chord') { goal = P?.v[v.i]; g = s.chord * .62 * W.chord; } else if (v.kind === 'twin') { goal = P?.v[v.i]; g = s.chord * .42 * H * W.chord; } else if (v.kind === 'low') { goal = P?.low; g = s.low * (v.i ? .45 * H : .9) * W.low; } else { goal = P?.high[v.i]; g = s.high * .42 * W.high; }
      const there = goal != null; v.amp += ((there ? 1 : 0) - v.amp) * soft; if (there) { if (v.semi == null || v.amp < .06) v.semi = goal; v.semi += (goal - v.semi) * (mine ? 1 : slide); } if (song) g *= one; if (!mine && this.snap) g *= this.held; g *= v.amp * W.trim;
      v.dd += (this.rnd() - v.dd) * dt * 6; v.d += (v.dd - v.d) * dt * 6; v.ph += TAU * v.rate * dt; if (v.ph > TAU) v.ph -= TAU;
      const wob = v.kind === 'you' ? 0 : H * (clamp(v.d * 1.4, -.13, .13) + .05 * Math.sin(v.ph)), hz = t.home * 2 ** (((v.semi ?? 0) + wob) / 12), To = SR / clamp(hz, 25, 3000), reach = SR / this.f0 / v.form * 1.02;
      if (v.at < w0 - 200) v.at = w0 + reach; if (g > .001 && v.semi != null && !this.snap?.song) while (v.at < w0 + n + reach) { this.grain(v, v.at, To, g); v.at += To; } else v.at = w0 + reach;
    }
    if (w0 - this.lh >= LH) { this.lh = w0; this.mouth(); }
    const glass = W.glass * s.chord / .8 * W.trim, air = s.air * W.air * W.trim, held = this.held, sub = W.sub * s.low * W.trim, notes = P ? [P.low, ...P.v, ...song ? P.high : [null, null]] : null, soft2 = song * clamp(1 - s.sound), amps = [1 + (s.low * 1.8 - 1) * song, 1, 1, 1, 1, s.high * 1.2, s.high * 1.2], { b, hp, saws, sawl, sawhz } = this;
    if (P) for (let j = 0; j < 7; j++) if (notes[j] != null) { const hz = t.home * 2 ** (notes[j] / 12); sawhz[j] = sawl[j] < .01 ? hz : sawhz[j] * (hz / sawhz[j]) ** slide; }
    const lowhz = P ? t.home * 2 ** (P.low / 12) / SR : 0, uk = 1 / (SR * .004), side = Math.min(1, s.chord + s.double) * .4; let loud = 0;
    for (let i = 0; i < n; i++) {
      const at = w0 + i, o = at & M, d = was + (this.lat - was) * i / n; let l = this.OL[o], r = this.OR[o]; this.OL[o] = this.OR[o] = 0; this.vs += (von - this.vs) * uk;
      const p = at - d, j = Math.floor(p), z = p - j, dry = x[j & M] + (x[(j + 1) & M] - x[j & M]) * z, a = Math.abs(dry); this.env += (a > this.env ? .01 : .0004) * (a - this.env); this.gate += (clamp((this.env - .002) / .004) - this.gate) * .004;
      const u = (1 - this.vs) * this.gate * W.trim * one, once = dry * u * .75 * Math.max(s.you, s.chord); l += once + x[(j - 350) & M] * u * side; r += once + x[(j - 620) & M] * u * side; if (song) { const y = dry * s.you * .8 * song * W.trim; l += y; r += y; }
      if (glass > .001 || air > .001) {
        const f = Math.min(1, (at - this.lh) / LH), G = (this.g0 + (this.g1 - this.g0) * f) * (Math.max(this.gate * (1 - held), held) * one + song), vs = Math.max(this.vs * (1 - held), held) * one + (1 - this.sib * .85) * song;
        if (glass > .001) {
          let el = 0, er = 0; for (let q = 0; q < (song ? 14 : 10); q++) { const v = q < 10 ? q % 5 : 5 + (q & 1), first = q < 5 || q === 10 || q === 11, on = notes && notes[v] != null ? 1 : 0; if (first) sawl[v] += (on - sawl[v]) * .0006; const g = sawl[v] * amps[v]; if (g < .001) continue; const dd = sawhz[v] * (first ? 1.0015 : .9985) / SR; let c = (saws[q] += dd); if (c >= 1) c = saws[q] -= 1; let y = 2 * c - 1; if (c < dd) { const e = c / dd; y -= e + e - e * e - 1; } else if (c > 1 - dd) { const e = (c - 1) / dd; y -= e * e + e + e + 1; } y *= g / Math.sqrt(dd * 24); const pan = PAN[v] * (first ? 1 : -1); el += y * (1 - pan) * .5; er += y * (1 + pan) * .5; }
          if (soft2 > .001) {      // SONG, SOUND to the left: three loose voices on every note
            let ml = 0, mr = 0; for (let q = 0; q < 21; q++) { const v = q % 7, g = sawl[v] * amps[v]; if (g < .001) continue; const w = this.wob[q]; if (!(i & 31)) { w.ph += TAU * w.hz * 32 / SR; if (w.ph > TAU) w.ph -= TAU; w.by = 1 + w.off + .0035 * Math.sin(w.ph); } const dd = sawhz[v] * w.by / SR; let c = (this.many[q] += dd); if (c >= 1) c = this.many[q] -= 1; let y = 2 * c - 1; if (c < dd) { const e = c / dd; y -= e + e - e * e - 1; } else if (c > 1 - dd) { const e = (c - 1) / dd; y -= e * e + e + e + 1; } y *= g / Math.sqrt(dd * 24) * .82; const pan = SEAT[q / 7 | 0]; ml += y * (1 - pan) * .5; mr += y * (1 + pan) * .5; }
            const a = Math.sqrt(1 - soft2), z = Math.sqrt(soft2); el = el * a + ml * z; er = er * a + mr * z;
          }
          const nz = this.rnd() * .8 * (1 - vs) * (notes ? 1 : 0) + this.rnd() * .05; hp[0].run(this.tube((el * vs * .33 + nz) * G, b[0], f)); hp[1].run(this.tube((er * vs * .33 + nz) * G, b[1], f)); l += hp[0].hp * glass; r += hp[1].hp * glass;
        }
        if (air > .001) { hp[2].run(this.tube(this.rnd() * 1.7 * G, b[2], f)); l += hp[2].hp * air; r += hp[2].hp * air; }
      }
      if (lowhz) { this.subp += lowhz; if (this.subp > 1) this.subp -= 1; } this.sube += ((lowhz ? Math.max(Math.min(.5, this.env * 2) * (this.vs * one + song) * (1 - held), .22 * held) : 0) - this.sube) * .002; const e = Math.sin(TAU * this.subp) * this.sube * sub; l += e; r += e;
      if (l > .7 || l < -.7) l = Math.sign(l) * (.7 + .3 * Math.tanh((Math.abs(l) - .7) / .3)); if (r > .7 || r < -.7) r = Math.sign(r) * (.7 + .3 * Math.tanh((Math.abs(r) - .7) / .3)); L[i] = l; if (R) R[i] = r; loud = Math.max(loud, Math.abs(l));
    }
    if (!Number.isFinite(L[n - 1] + (R?.[n - 1] ?? 0) + this.env)) { const { snap } = this; this.fresh(); this.snap = snap; L.fill(0); R?.fill(0); }
    this.top = Math.max(this.top, loud); this.tellAll(n, k.song ? { song: this.env > .004 && !!P } : von ? { sung, own } : {}); return true;
  }
  tellAll(n, m) {
    if ((this.tell += n) < SR / 30) return; this.tell = 0; if (!m && !this.told) return; this.told = !!m; const P = this.parts;
    this.port.postMessage({ v: m?.sung != null || !!m?.song, sung: m?.sung, own: m?.own, note: this.note, voices: P ? P.v : [null, null, null, null], low: P?.low ?? null, high: P?.high ?? [null, null], loud: this.top, held: this.held, waits: this.k.hold > .5 && !this.snap, chord: P ? { pcs: P.pcs, from: P.from } : null, delay: this.lat / SR }); this.top = 0;
  }
}
const PAN = [0, -.6, .5, -.35, .7, -.8, .8], SEAT = [-.8, .1, .8], SONG = { chord: [1, 1], glass: [2.1, 2.1], air: [1, 2.1], sub: [.3, .12], glide: [1, .7], trim: [.95, 1.35] };      // SONG: lush, clear
registerProcessor('hb-harmonizer', Harmonizer);
