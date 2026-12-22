// SINGER's voice: a throat and a mouth, worked out live. A pulse from the vocal cords (and breath) goes through eight resonances one after the
// other (the first three move, the rest only make it bright), plus one for the nose; hisses and bursts are noise through their own filters beside them. What the mouth does comes from phones.js.
// whisper (only CAPTIVE uses it): the cords let go and only air goes through the same mouth
// Up to five singers at once (a chord sings one syllable together), each with two more beside it for CHOIR.
// Messages: { set } · { on: { slot, id, hz, at, loud, syl: { on, v, off }, k (which syllable, for the page), to (Hz at its end), over (s) } }
//   · { on: { ..., tight: true, dice } } the vowel must fall on `at`, consonants are squeezed to fit; dice: the same number gives the same GLITCH
//   · { tune: { slot, hz, at } } what this slot is singing goes on at another pitch · { on: { ..., tie: true } } the vowel goes on, on another note · { off: { slot, id, at } } · 'hush' · 'stop'
// The vowel falls on the note, so consonants start before it when the note is known in time; the consonants after it make room for the next syllable.
// It reports about 40 times a second: { k, p (sound), amp, F (three resonances), n, hz }.
import { NEUTRAL, shape, lasts } from './phones.js';
const TAU = 2 * Math.PI, STEP = 32, SLOTS = 5, T = 1 / sampleRate;
const smooth = x => (x >= 1 ? 1 : x * x * (3 - 2 * x)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const blep = (p, d) => { if (p < 0) p += 1; else if (p >= 1) p -= 1; if (p < d) { p /= d; return p + p - p * p - 1; } if (p > 1 - d) { p = (p - 1) / d; return p * p + p + p + 1; } return 0; };
const knee = x => (x > 0.7 ? 0.7 + 0.3 * Math.tanh((x - 0.7) / 0.3) : x < -0.7 ? -0.7 - 0.3 * Math.tanh((-x - 0.7) / 0.3) : x);

// one mouth: ten two-pole filters in a row, three beside them
class Tract {
  constructor(seed) {
    this.y = new Float64Array(18); this.c = new Float64Array(30); this.h = new Float64Array(12); this.hc = new Float64Array(9);
    this.zx = this.zy = 0; this.ph = seed * 0.37 % 1; this.seed = seed * 7919 + 1; this.lp = this.l1 = 0; this.wob = 0; this.wobTo = 0; this.wobT = 0; this.vib = seed * 1.7; this.turn = 1;
  }
  pole(i, f, bw) { const r = Math.exp(-Math.PI * bw * T), C = -r * r, B = 2 * r * Math.cos(TAU * Math.min(f, sampleRate * 0.45) * T), c = this.c; c[i * 3] = 1 - B - C; c[i * 3 + 1] = B; c[i * 3 + 2] = C; }
  hiss(i, f, bw, g) { const r = Math.exp(-Math.PI * bw * T), h = this.hc; h[i * 3] = g * (1 - r * r) / 2; h[i * 3 + 1] = 2 * r * Math.cos(TAU * Math.min(f, sampleRate * 0.45) * T); h[i * 3 + 2] = -r * r; }
  clear() { this.y.fill(0); this.h.fill(0); this.zx = this.zy = this.lp = 0; }
}
class Slot {
  constructor(i) {
    this.i = i; this.q = []; this.tunes = []; this.list = []; this.at = 0; this.state = 'rest'; this.tail = []; this.id = null; this.k = -1; this.p = '';
    this.F = [...NEUTRAL]; this.from = [...NEUTRAL]; this.v = { av: 0, ah: 0, fa: 0, n: 0 }; this.was = { ...this.v }; this.now = { ...this.v }; this.hiss = null; this.t = 0;
    this.hz = this.goal = 220; this.drop = 0; this.loud = 1; this.to = 0; this.over = 0; this.age = 0; this.quiet = 1; this.held = [...NEUTRAL]; this.hold = 0; this.tricks = null;
    this.tracts = [0, 1, 2].map(j => new Tract(i * 3 + j + 1));
  }
}

class Singer extends AudioWorkletProcessor {
  constructor({ processorOptions = {} } = {}) {
    super();
    this.k = { size: 0.45, breath: 0.12, machine: 0, snap: 0.4, steady: 0.7, choir: 0, glitch: 0, whisper: 0 }; this.s = { ...this.k };
    this.slots = Array.from({ length: SLOTS }, (_, i) => new Slot(i)); this.t = 0; this.rnd = 12345; this.tell = 0; this.vol = 0.17; this.amp = 0; this.last = this.slots[0];
    this.comb = [new Float32Array(1024), new Float32Array(1024)]; this.cw = 0;
    this.port.onmessage = ({ data: m }) => {
      if (m === 'stop') this.dead = true;
      else if (m === 'hush') for (const s of this.slots) { s.q = []; s.tunes = []; if (s.state !== 'rest') this.finish(s, true); }
      else this.take(m);
    };
    for (const m of processorOptions.notes ?? []) this.take(m);
    if (processorOptions.set) Object.assign(this.s, processorOptions.set);
  }
  random() { this.rnd = (this.rnd * 1664525 + 1013904223) >>> 0; return this.rnd / 4294967296; }
  take(m) {
    if (m.set) { Object.assign(this.k, m.set); return; }
    if (m.tune) { const s = this.slots[m.tune.slot]; if (s) { s.tunes.push(m.tune); s.tunes.sort((a, b) => a.at - b.at); } return; }
    const e = m.on ? { ...m.on, on: true } : m.off, s = this.slots[e.slot]; if (!s) return;
    if (e.on && !e.tie) { e.shape = shape(e.syl, e.pace); e.lead = Math.min(0.32, lasts(e.shape.head)); }
    e.start = e.at - (e.lead ?? 0); s.q.push(e); s.q.sort((a, b) => a.start - b.start || (a.on ? 1 : 0) - (b.on ? 1 : 0));
  }
  // the mouth moves on to the next moment
  go(s, list) { s.list = list; this.next(s); }
  next(s) {
    const m = s.list.shift();
    if (!m) { s.state = 'rest'; s.p = ''; return; }
    s.m = m; s.t = 0; s.p = m.p; for (let i = 0; i < 3; i++) s.from[i] = s.F[i];
    Object.assign(s.was, s.now); if (m.hiss) s.hiss = m.hiss;
  }
  start(s, e, t) {
    const silent = s.state === 'rest';
    s.id = e.id; s.loud = e.loud ?? 1; s.k = e.k ?? -1; this.last = s; s.age = 0;
    if (silent) { s.hz = e.hz; s.quiet = 0; } s.goal = e.hz; s.from0 = e.hz; s.to = e.to ?? 0; s.over = e.over ?? 0; s.at0 = e.at;
    if (!silent && Math.abs(Math.log2(e.hz / s.hz)) < 0.0005) s.hz = e.hz;
    const sh = e.shape ?? s.shape ?? shape({ v: 'AA' }); s.shape = sh; s.state = 'sing'; s.drop = e.tie ? 0 : 1;
    if (e.tie) { this.go(s, [sh.vowel]); s.tail = sh.tail; return; }
    let head = sh.head; const room = e.at - t, need = lasts(head);
    if (silent && head[0]?.closed && !head[0].av && room < need - 0.002) head = head.slice(1);
    if (e.tight && lasts(head) > room) {                      // too late for all of it: quicker, and then without its beginning
      const f = Math.max(0.5, room / lasts(head)); head = head.map(m => ({ ...m, d: m.d * f, tr: m.tr * f }));
      for (let over = lasts(head) - room; over > 0 && head.length;) { const c = Math.min(over, head[0].d); head[0].d -= c; over -= c; if (head[0].d < 1e-4) head.shift(); }
    }
    if (silent) { const m = head[0] ?? sh.vowel; for (let i = 0; i < 3; i++) s.F[i] = m.F[i]; }
    // GLITCH: the syllable starts over, jumps, or tears
    s.tricks = null; const g = this.k.glitch; let r = (e.dice ?? 0) * 2654435761 >>> 0; const random = e.dice ? () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; } : () => this.random(); if (e.dice) random();
    if (g > 0 && random() < g * 0.8) {
      const what = random(), vowel = { ...sh.vowel, d: 0.035 + 0.05 * random() };
      if (what < 0.5) { const n = 1 + Math.floor(random() * 3.5), again = head.slice(-2); head = [...head, ...Array.from({ length: n }, () => [vowel, { ...vowel, d: 0.018, av: 0, ta: 0.004 }, ...again]).flat()]; }
      else s.tricks = { from: 0.03 + random() * 0.12, last: 0.05 + random() * 0.12, by: what < 0.75 ? [2, 0.5, 1.5][Math.floor(random() * 3)] : 1, hold: what < 0.75 ? 0 : 6 + Math.floor(random() * 20) };
    }
    s.tail = sh.tail; this.go(s, [...head, sh.vowel]);
  }
  finish(s, fast) { if (s.state !== 'sing') return; s.state = 'end'; this.go(s, fast ? [s.tail.at(-1)] : [...s.tail]); }
  // 32 samples' worth of deciding
  think(s, t, dt) {
    while (s.q.length && s.q[0].start <= t) { const e = s.q.shift(); if (e.on) this.start(s, e, t); else if (e.id === s.id) this.finish(s); }
    while (s.tunes.length && s.tunes[0].at <= t) { s.goal = s.from0 = s.tunes.shift().hz; s.to = 0; }
    if (s.state === 'rest') return;
    if (s.state === 'sing' && s.m === s.shape.vowel && s.q.length && s.t > 0.045) {      // leave room for the consonants before what comes next
      const n = s.q.find(e => e.on); if (n && !n.tie && n.start - lasts(s.tail) <= t) this.finish(s);
    }
    while (s.state !== 'rest' && s.t >= s.m.d) this.next(s);
    if (s.state === 'rest') { s.now.av = s.now.ah = s.now.fa = 0; return; }
    const m = s.m, a = smooth((s.t + dt) / m.tr), b = Math.min(1, (s.t + dt) / m.ta);
    for (let i = 0; i < 3; i++) s.F[i] = s.from[i] + (m.F[i] - s.from[i]) * a;
    for (const n of ['av', 'ah', 'fa', 'n']) s.now[n] = s.was[n] + (m[n] - s.was[n]) * b;
    s.t += dt; s.age += dt;
    // MACHINE: the mouth moves in steps
    s.hold -= dt; if (s.hold <= 0) { s.held = [...s.F]; s.hold = this.s.machine > 0.03 ? 0.008 + 0.034 * this.s.machine : 0; }
    // the pitch: slides like a person, or jumps like a machine
    const free = 1 - this.s.snap, goal = s.to && s.over ? s.from0 * (s.to / s.from0) ** clamp((t - s.at0) / s.over, 0, 1) : s.goal;
    s.hz *= (goal / s.hz) ** (1 - Math.exp(-dt / (0.002 + 0.045 * free))); s.drop *= Math.exp(-dt / 0.06);
  }
  process(_, [out]) {
    if (this.dead) return false;
    const [L, R = L] = out, n = L.length, k = this.s, dt = STEP / sampleRate; this.t = Math.max(currentTime, this.t);
    for (let o = 0; o < n; o += STEP) {
      const t = this.t + o / sampleRate, q = 1 - Math.exp(-dt / 0.03); for (const x in k) k[x] += (this.k[x] - k[x]) * q;
      const size = 2 ** ((0.5 - k.size) * 0.85), free = 1 - k.snap, loose = 1 - k.steady, choir = k.choir;
      for (const s of this.slots) {
        if (s.state === 'rest' && !s.q.length && s.quiet > 0.4) continue;
        const a0 = s.av0 ?? 0, h0 = s.now.ah, f0 = s.now.fa; this.think(s, t, dt); const { ah, fa } = s.now, av = s.now.av * (s.over ? 1 - 0.35 * clamp((t - s.at0) / s.over, 0, 1.6) : 1);
        s.av0 = av; s.quiet = s.state === 'rest' ? s.quiet + dt : 0;
        const trick = s.tricks && s.age > s.tricks.from && s.age < s.tricks.from + s.tricks.last ? s.tricks : null;
        for (let j = 0; j < (choir > 0.01 ? 3 : 1); j++) {
          const c = s.tracts[j], z = size * (j ? 1 + (j === 1 ? 0.035 : -0.03) * choir : 1), F = s.held;
          // pitch: a scoop into the note, vibrato on long ones, small tremors
          c.wobT -= dt; if (c.wobT <= 0) { c.wobT = 0.05 + this.random() * 0.12; c.wobTo = this.random() * 2 - 1; } c.wob += (c.wobTo - c.wob) * (1 - Math.exp(-dt / 0.06));
          c.vib += TAU * (5.1 + j * 0.45 + c.wob * 0.3) * dt; if (c.vib > TAU) c.vib -= TAU;
          const semis = -1.1 * free * s.drop + (s.over ? 0 : 1) * 0.42 * free * smooth((s.age - 0.3) / 0.5 < 0 ? 0 : (s.age - 0.3) / 0.5) * Math.sin(c.vib) + c.wob * (0.06 * free + 0.9 * loose * loose + 0.12 * choir * (j ? 1 : 0)) + (j === 1 ? 0.11 : j === 2 ? -0.1 : 0) * choir;
          const hz = clamp(s.hz * 2 ** (semis / 12) * (trick?.by ?? 1), 30, 1800), d = hz * T, open = 0.58 + 0.16 * k.breath - 0.2 * k.machine;
          const F1 = Math.max(F[0] * z, Math.min(hz * 1.02, 1100)), nose = s.now.n, wide = 1 + 0.5 * k.breath + nose * 0.9;
          c.pole(0, F1, 95 * wide); c.pole(1, Math.max(F[1] * z, F1 + 150), 115 * wide); c.pole(2, Math.max(F[2] * z, F1 + 400), 140 * wide); c.pole(3, 3450 * z, 220 * wide); c.pole(4, 4400 * z, 300 * wide); c.pole(5, 5450 * z, 450); c.pole(6, 6500 * z, 600); c.pole(7, 7600 * z, 800);
          c.pole(8, (310 - 40 * nose) * z, 100); c.pole(9, (270 + 200 * nose) * z, 100);
          const za = 1 / c.c[27], zb = -c.c[28] * za, zc = -c.c[29] * za, hiss = s.hiss; for (let i = 0; i < 3; i++) { const b = hiss?.[i]; if (b) c.hiss(i, b[0] * Math.sqrt(z), b[1], b[2] * Math.sqrt(2500 / b[1])); else c.hc[i * 3] = 0; }
          const tilt = 1 - Math.exp(-TAU * (9000 + 5000 * k.machine - 6000 * k.breath) * (0.55 + 0.45 * s.loud) * T), pan = j === 1 ? 0.85 : j === 2 ? -0.85 : 0, mine = j ? choir * 0.75 : 1 - 0.25 * choir;
          const gl = mine * (1 - Math.max(0, pan)) * (0.3 + 0.7 * s.loud), gr = mine * (1 + Math.min(0, pan)) * (0.3 + 0.7 * s.loud), C = c.c, y = c.y, H = c.h, hc = c.hc, b = k.breath;
          for (let i = 0; i < STEP; i++) {
            const w = i / STEP, V = a0 + (av - a0) * w, A = h0 + (ah - h0) * w, N = f0 + (fa - f0) * w;
            c.ph += d; if (c.ph >= 1) c.ph -= 1;
            const x = c.ph / open; let g = x < 1 ? x * (2 - 3 * x) : 0; g += 0.5 * blep(c.ph - open, d);
            c.seed = (c.seed * 1664525 + 1013904223) >>> 0; const noise = c.seed / 2147483648 - 1, puff = x < 1 ? 1 : 0.35;
            c.lp += (g - c.lp) * tilt; const e1 = c.lp + 10 * (c.lp - c.l1); c.l1 = c.lp;      // lips throw the highs out: more of everything above 800 Hz
            let v = e1 * V * (1 - 0.45 * b) * (1 - k.whisper) + noise * (A * 0.3 + V * b * b * 0.3 * puff + V * 0.006 + V * 0.5 * k.whisper);
            // the nose's own silence, then its resonance, then the mouth
            const zx = v; v = za * v + zb * c.zx + zc * c.zy; c.zy = c.zx; c.zx = zx;
            for (let p = 8, e = 0; e < 9; e++, p = e - 1) { const u = C[p * 3] * v + C[p * 3 + 1] * y[p * 2] + C[p * 3 + 2] * y[p * 2 + 1]; y[p * 2 + 1] = y[p * 2]; y[p * 2] = u; v = u; }
            if (N > 1e-4 || H[1] !== 0) { const hx = noise * N * (V > 0.1 ? puff : 1); let sum = 0; for (let p = 0; p < 3; p++) { const I = p * 4, u = hc[p * 3] * (hx - H[I]) + hc[p * 3 + 1] * H[I + 2] + hc[p * 3 + 2] * H[I + 3]; H[I] = H[I + 1]; H[I + 1] = hx; H[I + 3] = H[I + 2]; H[I + 2] = u; sum += u; } v += sum * 0.7; }
            if (trick?.hold) { c.held ??= 0; if (i % Math.min(STEP, trick.hold) === 0) c.held = v; v = c.held; }
            L[o + i] += v * gl; R[o + i] += v * gr;
          }
        }
        this.amp = Math.max(this.amp, av * 0.9 + fa * 0.5 + ah * 0.4);
      }
      // MACHINE: a small metal tube round the mouth
      const m = k.machine, [ca, cb] = this.comb, da = Math.round(0.0031 * sampleRate), db = Math.round(0.0037 * sampleRate);
      for (let i = o; i < o + STEP; i++) {
        const a = L[i] + m * 0.55 * ca[(this.cw - da) & 1023], b = R[i] + m * 0.55 * cb[(this.cw - db) & 1023]; ca[this.cw] = a; cb[this.cw] = b; this.cw = (this.cw + 1) & 1023;
        L[i] = knee((L[i] * (1 - 0.4 * m) + a * 0.5 * m) * this.vol); if (R !== L) R[i] = knee((R[i] * (1 - 0.4 * m) + b * 0.5 * m) * this.vol);
      }
      this.amp *= 0.985;
    }
    this.t += n / sampleRate;
    if ((this.tell += n) >= sampleRate / 40) { this.tell = 0; const s = this.last; this.port.postMessage({ k: s.state === 'rest' ? -1 : s.k, p: s.p, amp: this.amp, F: [...s.F], n: s.now.n, hz: s.hz }); }
    return true;
  }
}
registerProcessor('hb-singer', Singer);
