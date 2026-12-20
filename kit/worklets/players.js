// The players of an ORCHESTRA section. Every note is played by several people: each has an own string, seat, start, pitch drift and
// vibrato, so twelve violins are twelve violins and one is a soloist. Their sound runs through the body of their instrument.
// Made with processorOptions { instruments, first }: the table from devices/orchestra.js, and messages that are there from the start.
//   { on: id, at, hz, ins, how, n, loud, bow }   how: 0 long, 1 short, 2 plucked, 3 trembling · n: players · bow: 0 soft start .. 1 hard
//   { off: id, at }                              the bow is lifted (short and plucked notes end by themselves)
//   { still: 1 }                                 everyone stops
// An instrument with `modes` is struck: a bank of tones that ring and fade, as many hits as you like on the same one. One with `harp` is plucked.
// For both: how 0 lets it ring, 1 is stopped at once, 3 repeats until `off`. ring: how long they sound (0..1); bow: soft or hard sticks.
// Knobs that move while notes sound: dyn (how loud the conductor wants it: louder is brighter too), vib, tone.
const VOICES = 10, MOST = 12, CTRL = 16, TAU = 2 * Math.PI, LONG = 0, SHORT = 1, PLUCK = 2, TREMBLE = 3, PLUCKERS = 4, LINE = 4096, STRUCK = 12;

class Players extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [['dyn', 0.6], ['vib', 0.5], ['tone', 0.5]].map(([name, defaultValue]) => ({ name, defaultValue, minValue: 0, maxValue: 1, automationRate: 'k-rate' }));
  }
  constructor({ processorOptions: { instruments, first = [] } }) {
    super();
    Object.assign(this, { waiting: [], voices: [], rolls: [], seed: 7, at: -1, dyn: null });
    this.ins = instruments.map(q => ({ ...q, L: new Float32Array(128), R: new Float32Array(128), rest: 0, used: false, bank: this.body(q) }));
    const hear = m => {
      if (m === 'stop') this.dead = true;
      else if (m.still) { this.waiting = []; this.rolls = []; for (const v of this.voices) { v.off = 0; v.hush = true; } }
      else this.waiting.push(m);
    };
    this.port.onmessage = ({ data }) => hear(data);
    first.forEach(hear);
  }
  dice() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  // what the wood does: resonances, and nothing below the lowest string
  body({ peaks, floor }) {
    const bank = peaks.map(([hz, q, db]) => { const A = 10 ** (db / 40), w = TAU * hz / sampleRate, a = Math.sin(w) / (2 * q), c = -2 * Math.cos(w), n = 1 + a / A; return [(1 + a * A) / n, c / n, (1 - a * A) / n, c / n, (1 - a / A) / n]; });
    { const w = TAU * floor / sampleRate, a = Math.sin(w) / 1.414, c = Math.cos(w), n = 1 + a; bank.push([(1 + c) / 2 / n, -(1 + c) / n, (1 + c) / 2 / n, -2 * c / n, (1 - a) / n]); }
    return bank.map(k => ({ k, z: new Float64Array(4) }));
  }
  start(m) {
    const t = this.ins[m.ins];
    if ((t.modes || t.harp) && m.how === TREMBLE && !m.again) { this.rolls.push({ m, next: m.at, off: Infinity }); return; }
    if (t.modes) { this.strike(m, t); return; }
    const pluck = m.how === PLUCK || !!t.harp, n = Math.max(1, Math.min(pluck ? PLUCKERS : MOST, m.n));
    const live = this.voices.filter(v => !v.hush);
    if (live.length >= VOICES) live.reduce((a, b) => ((b.off < a.off || (b.off === a.off && b.t0 < a.t0)) ? b : a)).hush = true;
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
    v.scale = t.gain / Math.sqrt(n) * (pluck ? t.pluck : m.how === SHORT ? 1.25 : 1) * 0.5;
    // a short note is one stroke of the bow
    if (m.how === SHORT) v.off = m.at + 0.05 + 0.11 * (1 - m.bow) + Math.min(0.06, 6 / m.hz);
    v.damp = t.harp && m.how === SHORT ? m.at + 0.12 : Infinity;
    if (pluck) this.pluck(v);
    t.used = true;
    this.voices.push(v);
  }
  // a plucked string: its shape runs round a delay line and loses its edge
  pluck(v) {
    const { t, n } = v, spot = 0.23, ring = t.ring * (220 / v.hz) ** 0.45 * (t.harp ? 2 ** ((v.ring - 0.5) * 3) : 1);
    v.lines = Array.from({ length: n }, (_, i) => {
      const hz = v.hz * 2 ** (v.det[i] * 0.5 / 1200), soft = Math.min(0.97, (t.harp ?? 0.34) + (t.harp ? 0.12 : 0.4) * v.loud + Math.min(t.harp ? 0.1 : 0.2, hz / 5000)), wait = sampleRate / hz - (1 - soft) / soft - 0.5, size = Math.ceil(wait) + 2;
      const line = new Float32Array(LINE); let y = 0, sum = 0; const edge = t.harp ? 0.1 + 0.5 * v.bow * v.loud : 0.18 + 0.5 * v.loud ** 1.5;
      for (let k = 0; k < size; k++) { const u = k / size, x = (u < spot ? 1 - spot : -spot) + (this.dice() - 0.5) * 0.22; y += (x - y) * edge; line[k] = y; sum += y; }
      for (let k = 0; k < size; k++) line[k] -= sum / size;
      return { line, w: size, wait, soft, y: 0, keep: 10 ** (-3 / (ring * hz)), late: Math.round(v.late[i] * sampleRate) };
    });
    v.off = v.at + ring * 1.3;
  }

  // ---------- things that are struck ----------
  strike(m, t) {
    const hz = t.fixed ?? m.hz, k = this.k ?? { dyn: 0.6, tone: 0.5 };
    let v = this.voices.find(v => v.D && v.ins === m.ins && !v.hush && Math.abs(v.hz / hz - 1) < 0.002);
    if (!v) {
      const live = this.voices.filter(v => v.D && !v.hush), A = () => new Float64Array(t.modes.length);
      if (live.length >= STRUCK) live.reduce((a, b) => (b.peak < a.peak ? b : a)).hush = true;
      v = { ins: m.ins, t, hz, t0: m.at, off: Infinity, hush: false, damp: Infinity, peak: 1, c: A().fill(1), s: A(), cw: A(), sw: A(), D: A(), B: A(), d: A(), b: A(), l: A(), r: A(), nz: 0, nd: 0, hi: 0, lo: 0, from: m.at };
      this.voices.push(v);
    }
    const f = m.loud * (0.2 + 0.8 * k.dyn ** 1.3), cut = t.tone * 2 ** ((k.tone - 0.5) * 3 + (f - 0.5) * 2.2 + (m.bow - 0.5) * 2.4), long = 2 ** ((m.ring - 0.5) * 4) * (t.fixed ? 1 : (t.ref / hz) ** 0.45);
    v.from = Math.max(v.from, m.at); v.damp = m.how === SHORT ? m.at + 0.1 : Infinity;
    t.modes.forEach(([ratio, amp, sec, rise = 0.0012], i) => {
      const w = hz * ratio; if (w > sampleRate * 0.43) return;
      const add = f * amp * t.gain * 0.5 / (1 + (w / cut) ** 2), was = v.D[i] - v.B[i], pan = (t.seat[0] + t.seat[1] * Math.sin(i * 2.4) + 1) * Math.PI / 4;
      v.cw[i] = Math.cos(TAU * w / sampleRate); v.sw[i] = Math.sin(TAU * w / sampleRate);
      v.D[i] = Math.hypot(v.D[i], add); v.B[i] = v.D[i] - was;                          // what rings goes on, and more comes to it
      v.d[i] = Math.exp(-6.9078 / (sec * long * sampleRate)); v.b[i] = Math.exp(-1 / (rise * sampleRate));
      v.l[i] = Math.cos(pan); v.r[i] = Math.sin(pan);
    });
    if (t.noise) { v.nz = Math.hypot(v.nz, f * f * t.noise[0] * t.gain * (0.4 + 1.2 * m.bow)); v.nd = Math.exp(-6.9078 / (t.noise[1] * (t.noise[1] > 0.5 ? long : 1) * sampleRate)); }
    t.used = true;
  }
  playStruck(v, N, t) {
    const { L, R } = v.t, from = Math.max(0, Math.min(N, Math.round((v.from - t) * sampleRate))), stop = v.hush ? Math.exp(-1 / (0.008 * sampleRate)) : t > v.damp ? Math.exp(-1 / (0.05 * sampleRate)) : 1;
    let top = 0;
    for (let i = 0; i < v.D.length; i++) {
      let D = v.D[i]; if (D < 1e-6) continue;
      const cw = v.cw[i], sw = v.sw[i], d = v.d[i] * stop, b = v.b[i] * stop, l = v.l[i], r = v.r[i]; let c = v.c[i], s = v.s[i], B = v.B[i];
      for (let n = v.old ? 0 : from; n < N; n++) { const x = c * cw - s * sw; s = s * cw + c * sw; c = x; const o = s * (D - B); L[n] += o * l; R[n] += o * r; D *= d; B *= b; }
      const fix = 1 / Math.hypot(c, s); v.c[i] = c * fix; v.s[i] = s * fix; v.D[i] = D; v.B[i] = B; top += D;
    }
    if (v.nz > 1e-5) {
      const gh = 1 - Math.exp(-TAU * v.t.noise[2] / sampleRate), gl = 1 - Math.exp(-TAU * v.t.noise[3] / sampleRate), l = v.l[0], r = v.r[0]; let { nz, hi, lo } = v;
      for (let n = v.old ? 0 : from; n < N; n++) { const x = (this.dice() - 0.5) * nz; hi += (x - hi) * gh; lo += (x - hi - lo) * gl; L[n] += lo * l; R[n] += lo * r; nz *= v.nd * stop; }
      Object.assign(v, { nz, hi, lo }); top += nz;
    }
    v.old = true; v.peak = top;
  }

  // ---------- one stretch of a note ----------
  play(v, from, to, t, k) {
    const { L, R } = v.t, how = v.how;
    let { ln } = v;
    for (let a = from; a < to; a += CTRL) {
      const b = Math.min(to, a + CTRL), len = b - a, now = t + a / sampleRate, age = now - v.t0, ended = now >= v.off || v.hush;
      const force = 0.1 + 0.9 * k.dyn ** 1.5, loud = v.loud * force;
      // the louder, the brighter; and a hard start has an edge that goes away
      const bite = how === SHORT ? 1.6 * Math.exp(-age / 0.05) : v.bow * 0.9 * Math.exp(-age / 0.09), cut = Math.min(15000, Math.max(v.hz * 1.6, v.t.tone * 2 ** ((k.tone - 0.5) * 3.2 + (k.dyn * v.loud ** 0.5 - 0.6) * 2.6 + bite))), g = 1 - Math.exp(-TAU * cut / sampleRate);
      const tauOn = how === SHORT ? 0.012 : 0.3 * 0.035 ** v.bow, tauOff = v.hush ? 0.012 : how === SHORT ? 0.045 : 0.1, kOn = 1 - Math.exp(-len / sampleRate / tauOn), kOff = 1 - Math.exp(-len / sampleRate / tauOff);
      const vib = how === SHORT ? 0 : Math.min(1, Math.max(0, (age - 0.12) / 0.5)) * k.vib * 2 * v.t.vibrato[1], rasp = (0.02 + 0.1 * Math.exp(-age / 0.04) * (0.3 + v.bow) + (how === TREMBLE ? 0.035 : 0)) * v.t.rasp;
      let top = 0;
      for (let i = 0; i < v.n; i++) {
        const mine = age - v.late[i], sway = 1 + 0.1 * Math.sin(v.jp[i] + age * 5.3 * v.dv[i] * 3);
        const cents = v.det[i] + 4 * Math.sin(v.dr[i] + age * v.dv[i] * TAU) + (vib ? vib * Math.sin(v.vp[i] + age * v.vr[i] * TAU) : 0) + (mine > 0 ? v.scoop[i] * Math.exp(-mine / 0.035) : v.scoop[i]);
        v.inc[i] = v.hz * (1 + cents * 0.00057779) / sampleRate;
        const shake = how === TREMBLE ? 0.16 + 1.04 * Math.abs(Math.sin(v.tp[i] + age * v.tr[i] * Math.PI)) ** 0.8 : 1, goal = mine < 0 || ended ? 0 : sway * shake;
        const was = v.amp[i]; v.goal[i] = was + (goal - was) * (goal > was ? (how === TREMBLE && age > 0.3 ? 0.14 : kOn) : ended ? kOff : 0.14);
        top = Math.max(top, v.goal[i]);
      }
      const lev = loud * v.scale, [l1, l2] = v.fL, [r1, r2] = v.fR; let a1 = l1, a2 = l2, b1 = r1, b2 = r2;
      for (let s = a; s < b; s++) {
        const f = (s - a) / len; let x = 0, y = 0, all = 0;
        for (let i = 0; i < v.n; i++) {
          const d = v.inc[i]; let p = v.ph[i] + d; if (p >= 1) p -= 1; v.ph[i] = p;
          let w = 1 - 2 * p;                                                      // how a bowed string moves: a slow pull and a quick slip
          if (p < d) { const u = p / d; w += u + u - u * u - 1; } else if (p > 1 - d) { const u = (p - 1) / d; w += u * u + u + u + 1; }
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
    const { L, R } = v.t, lev = v.loud * (0.2 + 0.8 * k.dyn ** 1.3) * v.scale, start = Math.round((t - v.t0) * sampleRate);
    v.lines.forEach((q, i) => {
      const { line, wait, soft } = q, keep = v.hush ? 0.97 : q.keep, whole = Math.floor(wait), part = wait - whole, gl = lev * v.l[i], gr = lev * v.r[i]; let { w, y } = q;
      for (let s = from; s < to; s++) {
        if (start + s < q.late) continue;
        const a = line[(w - whole + LINE) & LINE - 1], b = line[(w - whole - 1 + LINE) & LINE - 1], x = a + (b - a) * part;
        y += (x - y) * soft; const o = y * keep; line[w & LINE - 1] = o; w++;
        const e = Math.min(1, (start + s - q.late) / 40); L[s] += o * gl * e; R[s] += o * gr * e;
      }
      q.w = w; q.y = y;
    });
    v.peak = t > v.off ? 0 : 1;
    if (v.hush || t > v.damp) { v.fade = (v.fade ?? 1) * (v.hush ? 0.8 : 0.94); if (v.fade < 0.02) v.peak = 0; }
  }

  process(_, [out], p) {
    if (this.dead) return false;
    const [L, R] = out, N = L.length, t = this.at = Math.max(this.at + N / sampleRate, currentTime), end = t + N / sampleRate;
    // the conductor's hand is never jerky
    const k = this.dyn == null ? { dyn: p.dyn[0], vib: p.vib[0], tone: p.tone[0] } : { dyn: this.dyn, vib: p.vib[0], tone: p.tone[0] };
    this.dyn = k.dyn + (p.dyn[0] - k.dyn) * 0.06; this.k = k;
    if (this.waiting.length) {
      const due = this.waiting.filter(m => m.at < end).sort((a, b) => a.at - b.at); this.waiting = this.waiting.filter(m => m.at >= end);
      for (const m of due) { if (m.on != null) this.start({ ...m, id: m.on, at: Math.max(t, m.at) }); else { for (const q of this.rolls) if (q.m.on === m.off && q.off === Infinity) q.off = m.at; for (const v of this.voices) if (v.id === m.off && v.off === Infinity && v.t0 <= m.at) v.off = Math.max(t, m.at); } }
    }
    for (const q of this.rolls) while (q.next < Math.min(end, q.off)) {
      this.start({ ...q.m, id: q.m.on, at: Math.max(t, q.next), again: true, how: LONG, loud: q.m.loud * (0.62 + 0.2 * this.dice()) });
      q.next += (0.95 + 0.1 * this.dice()) / this.ins[q.m.ins].rolls;
    }
    this.rolls = this.rolls.filter(q => q.off > end);
    for (const q of this.ins) if (q.used) { q.L.fill(0); q.R.fill(0); q.busy = false; }
    for (const v of this.voices) { v.t.busy = true; const from = Math.max(0, Math.round((v.t0 - t) * sampleRate)); if (v.D) this.playStruck(v, N, t); else if (v.lines) this.playPluck(v, from, N, t, k); else this.play(v, from, N, t, k); }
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
