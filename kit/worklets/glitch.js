// GLITCHER: cheerful glitches over whatever runs through it, in tune with it. An ear finds which notes are sounding; three layers play along with them:
// The rack tells it the chord where somebody knows it (a band, CHORDS, a SEQUENCER); else the ear finds it.
// PIXELS (little game sounds), SCRATCH (the sound itself, crushed at the speed of one of its own notes) and CRUMBS (bits of what was just heard, hopping up in octaves and fifths).
// In: { set: { on, pixels, scratch, crumbs, often, crush, high, echo, dry, level, tune, loop, seed } } · { scale: [the rack's notes by name (C = 0), its own chord first], bend } · { told: { chord: [root, ...] by name, near: does it come from what is plugged in }, at: from this step on, bend: how far from A = 440, in half-tones } · { s, t, dur } = 16th note s is heard at t · { hold } · 'stop'
// Out: { hits: [[kind 0 1 2, t, note, side, how long (s), how strong]], } as they are played, and 20 times a second { notes: pitch classes, step, sure }
const SR = sampleRate, TAU = Math.PI * 2, KEEP = Math.round(SR * 6), hash = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 4.7) * 43758.5453; return x - Math.floor(x); };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), hz = m => 440 * 2 ** ((m - 69) / 12), near = (c, lo) => lo + ((c - lo) % 12 + 12) % 12, ok = x => (Number.isFinite(x) ? clamp(x, -4, 4) : 0);
const edge = (t, d) => (t < d ? (t /= d, t + t - t * t - 1) : t > 1 - d ? (t = (t - 1) / d, t * t + t + t + 1) : 0);      // softens a pulse's edges, so nothing folds back out of tune
const HOPS = [[1, 2, 4, 2], [2, 2, 2, 4], [1, 1.5, 2, 3], [4, 3, 2, 1]];

// Which chord is there? Detectors a half-tone apart, at an eighth of the speed; what they find becomes twelve note names, without overtones and without the noise of drums.
// The last seconds say the key, the last moment and the bass say the chord: always a whole triad, never just the loudest notes (those are passing notes, overtones and drums half of the time)
const LOW = 31, MANY = 53, MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MINOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17], SETS = [[0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10]], mod = a => ((a % 12) + 12) % 12;
class Ear {
  constructor() {
    const arr = () => new Float64Array(MANY), rate = SR / 8; Object.assign(this, { c: arr().fill(1), s: arr(), a1: arr(), b1: arr(), a2: arr(), b2: arr(), was: arr(), now: arr(), then: arr(), k: Float64Array.from({ length: MANY }, (_, i) => 1 - Math.exp(-hz(LOW + i) / 14 / rate)), kc: Float64Array.from({ length: MANY }, (_, i) => Math.cos(TAU * hz(LOW + i) / rate)), ks: Float64Array.from({ length: MANY }, (_, i) => Math.sin(TAU * hz(LOW + i) / rate)) });
    this.lp = [0, 0]; this.sum = this.n = this.m = 0; this.fast = new Float64Array(12); this.slow = new Float64Array(12); this.bass = new Float64Array(12); this.sure = 0; this.off = [1e-9, 0, 0]; this.tuned = 0; this.bend = 0; this.chord = null; this.dt = 512 / SR; this.past = new Map(); this.st = -9; this.part = new Float64Array(12);
  }
  hear(x) {
    if (!Number.isFinite(x)) x = 0; const l = this.lp; l[0] += 0.22 * (x - l[0]); l[1] += 0.22 * (l[0] - l[1]); this.sum += l[1]; if (++this.n < 8) return; const v = this.sum / 8, { c, s, a1, b1, a2, b2, k, kc, ks } = this; this.sum = this.n = 0;
    for (let i = 0; i < MANY; i++) { const g = k[i]; a1[i] += g * (v * c[i] - a1[i]); b1[i] += g * (v * s[i] - b1[i]); a2[i] += g * (a1[i] - a2[i]); b2[i] += g * (b1[i] - b2[i]); const q = c[i] * kc[i] - s[i] * ks[i]; s[i] = s[i] * kc[i] + c[i] * ks[i]; c[i] = q; }
    if (++this.m % 64 === 0) this.look();
  }
  look() {
    const { now, was, a2, b2, fast, slow, bass, dt } = this; let all = 0;
    for (let i = 0; i < MANY; i++) { const a = Math.hypot(this.c[i], this.s[i]) || 1; this.c[i] /= a; this.s[i] /= a; this.then[i] = now[i]; now[i] = Math.hypot(a2[i], b2[i]); all += now[i]; }
    if (all < 2e-4) { this.sure *= 1 - dt / 0.6; for (let i = 0; i < MANY; i++) was[i] = Math.atan2(b2[i], a2[i]); return; }
    const floor = [...now].sort((a, b) => a - b)[MANY >> 1] * 1.3, name = new Float64Array(12), low = new Float64Array(12); let left = 0;
    for (let i = 0; i < MANY; i++) {
      const p = Math.atan2(b2[i], a2[i]); let turn = p - was[i]; was[i] = p; turn -= TAU * Math.round(turn / TAU);
      const peak = now[i] > now[i - 1] && now[i] > now[i + 1]; if (!peak) continue;                                              // only what stands out from its neighbours is a note
      const over = Math.max(0.5 * (now[i - 12] ?? 0), 0.45 * (now[i - 19] ?? 0), 0.35 * (now[i - 24] ?? 0), 0.35 * (now[i - 28] ?? 0)), v = Math.max(0, now[i] - floor - over); if (!v) continue;
      const cents = -12 * Math.log2(Math.max(0.5, 1 + turn / TAU / dt / hz(LOW + i))); if (i > 26 && Math.abs(cents) < 0.6 && Math.abs(now[i] / (this.then[i] + 1e-9) - 1) < 0.025) {      // how far from A = 440, by steady notes only: a detector that rings on after a note says nothing
         this.off[0] += v * v * Math.cos(TAU * cents); this.off[1] += v * v * Math.sin(TAU * cents); this.off[2] += v * v; }
      left += v; name[(LOW + i) % 12] += v; if (i < 21) low[(LOW + i) % 12] += v;
    }
    const f = 1 - dt / 2; for (let i = 0; i < 3; i++) this.off[i] *= f; if (++this.tuned % 32 === 0) {        // all detectors move towards the music, a little at a time, until it sits in their middle (short notes show the direction well, but not how far)
      const lean = Math.atan2(this.off[1], this.off[0]) / TAU, firm = Math.hypot(...this.off) / (this.off[2] + 1e-9); this.bend += 0.7 * lean * clamp(firm * 2 - 0.6); const r = Math.round(this.bend); this.bend -= r;
      if (r) { const move = a => { const b = a.slice(); for (let i = 0; i < 12; i++) a[mod(i + r)] = b[i]; }; [this.fast, this.slow, this.bass, this.part, ...this.past.values()].forEach(move); this.chord = this.chord?.map(n => mod(n + r)) ?? null; }      // half a half-tone up is the next name's half down: what is remembered gets that name too
      for (let i = 0; i < MANY; i++) { const w = TAU * hz(LOW + i + this.bend) * 8 / SR; this.kc[i] = Math.cos(w); this.ks[i] = Math.sin(w); }
    }
    this.sure += dt / 0.6 * (clamp((left / all - 0.1) / 0.16) - this.sure); if (left <= 0) return;
    for (let i = 0; i < 12; i++) { const v = name[i] / left; this.part[i] += name[i]; fast[i] += dt / 0.28 * (v - fast[i]); slow[i] += dt / 7 * (v - slow[i]); bass[i] += dt / 0.4 * (low[i] / left - bass[i]); }
  }
  key(scale) {      // the seven notes the last seconds were in; scale = only that one will do
    if (scale) return new Set(scale); let best = null, top = -9; const mean = this.slow.reduce((a, b) => a + b, 0) / 12;
    for (let r = 0; r < 12; r++) for (const [kind, P] of [MAJOR, MINOR].entries()) { let v = 0, e = 0; for (let i = 0; i < 12; i++) { const w = P[mod(i - r)] - 3.5; v += w * (this.slow[i] - mean); e += w * w; } v /= Math.sqrt(e); if (v > top) { top = v; best = SETS[kind].map(x => (x + r) % 12); } }
    return new Set(best);
  }
  // a 16th is over: what was heard in it is kept, by its place
  turn(st) { if (st !== this.st) { if (st !== this.st + 1) this.past.clear(); this.past.set(this.st = st, this.part); this.past.delete(st - 160); this.part = new Float64Array(12); } }
  // music repeats: if the last bar was like the one two, four or eight bars ago (or one), what came next then says what comes now, before it can be heard
  ahead(st) {
    let best = null, top = 0.55; const one = q => this.past.get(q);
    for (const back of [32, 64, 128, 16]) { if (!one(st - back - 15)) continue; let ab = 0, aa = 1e-9, bb = 1e-9; for (let k = 0; k < 16; k++) { const x = one(st - k), y = one(st - k - back); if (!x || !y) { ab = 0; break; } for (let i = 0; i < 12; i++) { ab += x[i] * y[i]; aa += x[i] * x[i]; bb += y[i] * y[i]; } } const same = ab / Math.sqrt(aa * bb) - (back === 16 ? 0.12 : 0); if (same > top + 0.03) { top = same; best = back; } }
    if (!best) return null; const sum = new Float64Array(12); let all = 1e-9; for (let k = 2; k < 7; k++) { const x = one(st - best + k); if (x) for (let i = 0; i < 12; i++) { sum[i] += x[i]; all += x[i]; } } return { sum: sum.map(v => v / all), weight: clamp((top - 0.4) * 4) };
  }
  // the notes that fit now, the best first: how likely each is to be in the chord, over all chords there could be. Two of them if a third would be a guess. scale = keep to these notes
  pick(scale, st = 0) {
    const key = this.key(scale), { fast, bass } = this, all = fast.reduce((a, b) => a + b, 0) || 1, then = this.ahead(st), w = then?.weight ?? 0, now = fast.map((v, i) => v / all * (1 - 0.75 * w) + (then ? then.sum[i] * 0.75 * w : 0)), fit = new Float64Array(12); let sum = 0, best = this.chord, top = -99;
    for (let r = 0; r < 12; r++) for (const th of [3, 4]) {
      const c = [r, (r + th) % 12, (r + 7) % 12], out = c.filter(n => !key.has(n)).length, v = 1.5 * (now[c[0]] + 0.75 * now[c[1]] + 0.9 * now[c[2]]) + 0.4 * (1 - w) * bass[r] - out * (scale ? 9 : 0.08) + (this.chord && this.chord[0] === c[0] && this.chord[1] === c[1] ? 0.1 * (1 - w) : 0);
      const p = Math.exp(v / 0.16); sum += p; for (const n of c) fit[n] += p; if (v > top) { top = v; best = c; }
    }
    this.chord = best; const list = [...fit.keys()].sort((a, b) => fit[b] - fit[a]); return list.slice(0, fit[list[2]] / sum > 0.75 ? 3 : 2);
  }
}

registerProcessor('hb-glitch', class extends AudioWorkletProcessor {
  constructor(o) {
    super(); const p = o.processorOptions ?? {}; if (p.trace) this.sung = []; this.k = { on: 1, pixels: 0.6, scratch: 0.5, crumbs: 0.5, often: 0.5, crush: 0.5, high: 0.5, echo: 0.5, dry: 1, level: 1, tune: 0, loop: 32, seed: 0, ...p.set }; this.scale = p.scale ?? [9, 0, 4, 2, 7]; this.tuned = p.bend ?? 0; this.told = null; this.news = [...(p.told ?? [])]; this.beat = p.beat ?? null; this.held = !!p.hold; this.at = 0; this.n = 0; this.fresh();
    this.port.onmessage = ({ data: m }) => { if (m === 'stop') this.dead = true; else if (m.set) { for (const [q, v] of Object.entries(m.set)) if (Number.isFinite(v)) this.k[q] = v; } else if (m.scale) { this.scale = m.scale; this.tuned = m.bend ?? 0; } else if ('told' in m) this.news.push(m); else if (m.hold !== undefined) this.held = m.hold; else if (m.dur > 0) this.beat = m; };
  }
  fresh() {
    const two = f => [f(), f()]; Object.assign(this, { ear: new Ear(), notes: [9, 0, 4], bend: 0, from: 'ear', still: 0, hush: 1, last: 78, ring: two(() => new Float32Array(KEEP)), tail: two(() => new Float32Array(KEEP)), w: 0, late: 0, env: 0, avg: 0, st: null, s: null, voices: [], cut: null, ph: 0, held2: [0, 0], g2: 0, duck: 1, lay: 0,
      lpP: two(() => [0, 0]), lpS: two(() => [0, 0]), lpC: two(() => [0, 0]), hold3: [0, 0], c3: 0, gate: 0, g3: 0, eIn: 0, eOut: 0, g: 1, hits: [], sc: { on: 0, m: 90, fall: 0, chop: 0 } });
  }
  read(d, p) { p = Math.max(p, this.w - KEEP + 4, 0); const i = Math.floor(p), f = p - i; return d[i % KEEP] * (1 - f) + d[(i + 1) % KEEP] * f; }
  note(f, len, m, amp, side, o) { this.sung?.push([(this.at + this.i + f) / SR, m]); if (this.voices.length < 24) this.voices.push({ wait: Math.round(f), n: 0, len: Math.round(len), m, amp, side, p: 0, g: 1, slide: 0, duty: 0.25, tri: 0, ...o }); }
  tell(kind, off, note, side, secs, strong) { this.hits.push([kind, (this.at + this.i + off) / SR, note, side, secs, clamp(strong)]); }
  // a new 16th: who does what in it. All chance is a hash of the place in the pattern, so a pattern comes back the same
  turn(st, ST, far) {
    const { k } = this, loop = k.loop || 1 << 20, id = ((st % loop) + loop) % loop + Math.round(k.seed) * 1031, was = this.notes, much = this.held ? 1 : k.often, go = 0.15 + 1.7 * much, up = Math.round((this.s.high - 0.5) * 4) * 6, on = k.on || this.held, secs = ST / SR;
    while (this.news.length && (this.news[0].at <= st || this.news[0].at > st + 64)) this.told = this.news.shift();
    this.ear.turn(st);
    // who says the chord: whoever is plugged in and knows it, then the ear, then anybody in the rack, then the scale
    const told = this.told?.told, sure = this.ear.sure > 0.35; if (told?.near || (told && !sure)) { this.notes = told.chord; this.bend = this.told.bend ?? 0; this.from = 'told'; } else if (sure) { if (st % 2 === 0 || this.from !== 'ear') this.notes = this.ear.pick(k.tune === 1 ? this.scale : null, st); this.bend = Math.abs(this.ear.bend) < 0.15 ? 0 : this.ear.bend; this.from = 'ear'; } else { this.notes = this.scale.slice(0, 3); this.bend = this.tuned; this.from = 'scale'; }
    const C = this.notes; if (was.join() !== C.join()) this.still = 3 * ST;                       // the echo of the chord before makes way
    const full = q => (this.held ? Math.max(0.75, k[q]) : k[q]) * (on ? 1 : 0), quiet = this.avg < 2e-4;
    if (quiet) { this.sc.on = 0; this.cut = null; return; }
    // little game sounds: runs, bleeps that jump an octave, pairs. All of them are steps on a ladder of the chord's notes, and each begins near where the one before ended
    if (full('pixels') > 0.01 && hash(id, 20) < go) {
      const r = hash(id, 1), side = (hash(id, 2) - 0.5) * 1.2, amp = 0.16 * Math.min(1.5, this.env / (this.avg + 1e-6) + 0.3), low = 70 + up, high = low + 26, ladder = []; for (let m = low; m <= high; m++) if (C.includes(m % 12)) ladder.push(m);
      let at = 0; const want = st % 8 === 0 ? 76 + up : this.last; ladder.forEach((m, i) => { if (Math.abs(m - want) < Math.abs(ladder[at] - want)) at = i; });
      const top = ladder.length - 1, rung = i => ladder[i < 0 ? -i : i > top ? 2 * top - i : i], way = at > top - 3 ? -1 : at < 3 ? 1 : hash(id, 3) < 0.5 ? 1 : -1, sing = (off, len, i, g, o) => { this.last = rung(i); this.note(off - far, len, this.last, g, side * (o?.turn ?? 1), o); }; let played = true;
      if (st % 4 === 2 || r < 0.3 || (r > 0.86 && much > 0.7)) { const shape = [[0, 1, 2, 3], [0, 2, 1, 2], [0, 1, 2, 1], [0, 1, 0, 2]][Math.floor(hash(id, 4) * 4)]; shape.forEach((q, n) => sing(n * ST / 4, ST / 4, at + way * q, amp * 0.8)); }
      else if (r < 0.5) sing(0, ST * 1.6, at, amp, { slide: -12, duty: 0.5 });
      else if (r < 0.64) sing(0, ST * 1.2, at, amp * 1.6, { slide: 12, tri: 1 });
      else if (r < 0.76) for (let q = 0; q < 2; q++) sing(q * ST / 2, ST / 2, at + way * q, amp, { duty: 0.125, turn: -1 });
      else played = false;
      if (played) this.tell(0, -far, C[0], side, secs, 0.4 + 0.6 * full('pixels'));
    }
    // the sound itself, sampled at the speed of one of its notes, scratched up and down
    { const r = hash(id, 5); this.sc = { on: full('scratch') > 0.01 && hash(id, 21) < go ? 1 : 0, m: near(C[Math.floor(hash(id, 6) * C.length)], 86 + up) + (r < 0.3 ? 12 : 0), fall: r > 0.78 ? 1 : r > 0.66 ? 2 : 0, chop: r > 0.45 - Math.max(0, much - 0.5) * 0.5 && r < 0.66 ? 1 : 0 }; if (this.sc.on && (this.sc.fall || this.sc.chop)) this.tell(1, -far, C[1] ?? C[0], hash(id, 7) - 0.5, secs, 0.4 + 0.6 * full('scratch')); }
    // crumbs of what was just heard
    const r = hash(id, 9); this.cut = null;
    if (full('crumbs') > 0.01 && st % 8 !== 0 && r < 0.62 * clamp(go, 0, 1.45)) {
      const cuts = r < 0.16 ? 4 : r < 0.4 ? 2 : 3; this.cut = { cuts, hop: HOPS[Math.floor(hash(id, 10) * 4)], from: this.w - far - (1 + Math.floor(hash(id, 11) * 3)) * ST * 2, back: hash(id, 12) < 0.2, len: ST / cuts, st: this.w - far };
      this.tell(2, -far, C.at(-1), hash(id, 13) - 0.5, secs, 0.4 + 0.6 * full('crumbs'));
    }
  }
  process([inp], [out]) {
    if (this.dead) return false; this.at = Math.max(this.at, currentFrame); const { k, ring, tail, ear } = this, s = (this.s ??= { pixels: 0, scratch: 0, crumbs: 0, dry: k.dry, level: k.level, crush: k.crush, high: k.high, echo: k.echo }), N = out[0].length, b = this.beat, il = inp[0], ir = inp[1] ?? il, slow = 1 - Math.exp(-1 / (0.02 * SR)), gate = 1 - Math.exp(-1 / (0.0015 * SR)), ST = b ? b.dur * SR : 0, on = k.on || this.held ? 1 : 0;
    const pole = (q, x, a) => { q[0] += a * (x - q[0]); q[1] += a * (q[0] - q[1]); return q[1]; }, aP = 1 - Math.exp(-TAU * 9000 / SR), bits = 2 ** (7 - 5 * s.crush), steps = Math.round(2 + 12 * (1 - s.crush) ** 1.5), wantLate = b ? Math.min(3 * ST, KEEP - 512) : 0; if (!this.late || Math.abs(this.late - wantLate) > SR * 0.4) this.late = wantLate;
    for (let i = 0; i < N; i++) {
      this.i = i; for (const q of ['pixels', 'scratch', 'crumbs']) s[q] += slow * ((this.held ? Math.max(0.75, k[q]) : k[q]) * on - s[q]); for (const q of ['dry', 'level', 'crush', 'high', 'echo']) s[q] += slow * (k[q] - s[q]);
      const l = ok(il?.[i] ?? 0), r = ok(ir?.[i] ?? 0), m = (l + r) / 2, a = Math.abs(m), e = (l * l + r * r) / 2; ring[0][this.w % KEEP] = l; ring[1][this.w % KEEP] = r; ear.hear(m); this.env += (a - this.env) * (a > this.env ? 0.004 : 0.00012); this.avg += (this.env - this.avg) * (this.w < SR ? 1 / 4000 : 1 / (0.8 * SR));
      const loud = Math.min(2.5, this.avg / 0.12); let q = 0;
      if (b) { q = b.s + ((this.at + i) / SR - b.t) / b.dur; const st = Math.floor(q + 1e-7); if (st !== this.st) { this.st = st; this.turn(st, ST, Math.max(0, (q - st) * ST)); } }
      const u = q - (this.st ?? 0); let wl = 0, wr = 0;
      // PIXELS, crushed together
      let pl = 0, pr = 0; for (const v of this.voices) { if (v.wait-- > 0) continue; const z = v.n++ / v.len; if (z >= 1) { v.done = true; this.over = true; continue; } const d = hz(v.m + this.bend + (v.slide && v.n < 1900 ? v.slide * (1 - v.n / 1900) ** 2 : 0)) / SR; v.p += d; const f = v.p % 1, x = v.tri ? Math.round((4 * Math.abs(f - 0.5) - 1) * steps) / steps : (f < v.duty ? 1 : -1) + 1 - 2 * v.duty + edge(f, d) - edge((f - v.duty + 1) % 1, d), fade = Math.exp(-3.2 * z), g = v.amp * Math.min(1, v.n / 60) * (v.g += 0.02 * (Math.ceil(fade * steps) / steps - v.g)) * Math.min(1, (v.len - v.n) / 200); pl += x * g * (1 - v.side); pr += x * g * (1 + v.side); }
      if (this.over) { this.over = false; this.voices = this.voices.filter(v => !v.done); }
      const gp = s.pixels * 2 * loud; wl += pole(this.lpP[0], pl, aP) * gp; wr += pole(this.lpP[1], pr, aP) * gp;
      // CRUMBS
      let cl = 0, cr = 0; const cut = this.cut; if (cut) { const n = this.w - cut.st, j = Math.min(cut.cuts - 1, Math.floor(n / cut.len)), x = n - j * cut.len, L = cut.len * 0.92; if (x < L) { const p = cut.from + (cut.back ? L - x : x) * cut.hop[j], w = Math.min(1, x / 90, (L - x) / 240), side = j % 2 ? 0.5 : -0.5; if (p < this.w - 1) { cl = this.read(ring[0], p) * w * (1 - side); cr = this.read(ring[1], p) * w * (1 + side); } } }
      if (--this.c3 <= 0) { this.c3 += 1 + 4 * s.crush; const n = (this.avg + 1e-5) / 0.12, f = bits * 1.4 / n; this.hold3[0] = Math.round(cl * f) / f; this.hold3[1] = Math.round(cr * f) / f; }
      const gc = s.crumbs * 2.3; wl += pole(this.lpC[0], this.hold3[0], aP) * gc; wr += pole(this.lpC[1], this.hold3[1], aP) * gc; this.duck += (((cut ? 1 - Math.min(1, s.crumbs * 2) * 0.68 : 1)) - this.duck) * 0.004;
      // the echo: from side to side, three steps later
      this.hush += 0.001 * ((this.still > 0 ? 0.2 : 1) - this.hush); if (this.still > 0) this.still--;
      this.late += (wantLate - this.late) * 0.0002; const back = 0.66 * s.echo * this.hush, el = this.read(tail[1], this.w - Math.max(64, this.late)), er = this.read(tail[0], this.w - Math.max(64, this.late)); wl += el * back; wr += er * back; tail[0][this.w % KEEP] = ok(wl); tail[1][this.w % KEEP] = ok(wr);
      // SCRATCH
      const z = this.sc, m2 = z.m + (z.fall === 1 ? -24 * u : z.fall === 2 ? 19 * u * u - 12 : 0); this.g2 += slow * (z.on - this.g2);
      if (s.scratch > 1e-3) { this.ph += hz(m2 + this.bend) * 2 * 2 ** ((0.5 - s.crush) * 2.4) / SR; if (this.ph >= 1) { this.ph %= 1; const n = this.env + this.avg * 0.25 + 1e-6, lv = 2 + 8 * (1 - s.crush); this.held2[0] = Math.round(Math.tanh(l / n * 0.55) * lv) / lv; this.held2[1] = Math.round(Math.tanh(r / n * 0.55) * lv) / lv; } this.gate += gate * ((z.chop && Math.floor(u * 4) % 2 ? 0.12 : 1) - this.gate); const g = (this.env * 0.55 + this.avg * 0.45) * 1.7 * this.gate * this.g2 * s.scratch * 2; wl += pole(this.lpS[0], this.held2[0] * g, aP); wr += pole(this.lpS[1], this.held2[1] * g, aP); }
      const own = s.dry * this.duck * (1 - Math.min(1, s.scratch * 2) * 0.5 * this.g2), any = Math.max(s.pixels, s.scratch, s.crumbs); let y0 = l * own + wl, y1 = r * own + wr;
      // about as loud as what came in
      const av = Math.max(1 / (0.7 * SR), 1 / (this.w + 400)); this.eIn += av * (e - this.eIn); this.eOut += av * ((y0 * y0 + y1 * y1) / 2 - this.eOut); if (this.eIn > 1e-9) this.g += Math.min(0.01, av * 2) * (clamp(Math.sqrt(this.eIn / (this.eOut + 1e-12)), 0.3, 1.15) - this.g);
      const w = Math.min(1, any * 20), g = 1 + (this.g - 1) * w, lev = on ? s.level : 1; for (let c = 0; c < 2; c++) { const y = (c ? y1 : y0) * g, t = Math.abs(y) > 0.8 ? Math.sign(y) * (0.8 + 0.4 * Math.tanh((Math.abs(y) - 0.8) / 0.4)) : y, d = c ? r : l; if (out[c]) out[c][i] = (d + (t - d) * (on ? 1 : w)) * lev; }
      this.w++;
    }
    this.at += N; if (this.hits.length) { this.port.postMessage({ hits: this.hits, ...(this.sung && { sung: this.sung.splice(0) }) }); this.hits = []; }
    if (++this.n % Math.round(SR / 128 / 20) === 0) this.port.postMessage({ notes: this.notes, step: this.st ?? -1, sure: this.ear.sure, from: this.from, loud: this.avg });
    return true;
  }
});
