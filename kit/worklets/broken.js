// BROKEN BEAT's sound: a bank of short drum sounds (devices/recordings/broken-beat, our own) played hit by hit, pressed together like one record, with a memory of the last seconds:
// a turn or a stutter is a list of slices read back from that memory while the drums themselves are shut. Beside it the guests (sounds that stand in for a hit) with their echo and room,
// tones that are only known when they are played (pixels, the bass), and holds: a hall that stands still until it is shut.
//   { hit: { at, name, v, gain, pan, bus: 0 low · 1 top · 2 guest, echo, long, rate } } · { pix: { at, hz, long, gain, pan, echo, duty } } · { bass: { at, hz, long, gain } }
//   { cut: { at, to, slices: [{ at, from, long, rate, gain, dark, back }] } } · { arc: [at, how far up the swell is, in dB] } · { set: { echo, hold, bass, step } } · 'hush'
const TAU = Math.PI * 2, N = 128, KEEP = 12, lp = hz => 1 - Math.exp(-TAU * Math.min(hz, sampleRate * 0.45) / sampleRate), slow = s => 1 - Math.exp(-1 / (s * sampleRate));
class Broken extends AudioWorkletProcessor {
  constructor(o) {
    super(); this.bank = null; this.wait = []; this.on = []; this.cuts = []; this.arcs = []; this.arc = 1; this.goal = 1; this.set = { echo: 0.6, hold: 0.6, bass: 0.6, step: 0.125 }; this.at = 0; this.mute = 0;
    this.size = Math.ceil(KEEP * sampleRate); this.mem = [new Float32Array(this.size), new Float32Array(this.size)]; this.w = 0; this.env = 0; this.low = 0; this.gst = 0; this.vol = { echo: 0, hold: 0, bass: 0 };
    this.ec = [0, 1].map(() => new Float32Array(Math.ceil(2.2 * sampleRate))); this.ei = 0; this.ed = [0, 0]; this.eh = [0, 0]; this.dl = [0, 0]; this.hp = [0, 0];
    this.fd = [1117, 1361, 1627, 1931].map(n => new Float32Array(Math.round(n * sampleRate / 48000))); this.fi = [0, 0, 0, 0]; this.fl = [0, 0, 0, 0]; this.pre = 0;
    this.b = Array.from({ length: 8 }, () => new Float32Array(N)); Object.assign(this.set, o.processorOptions?.set); this.peak = 0; this.told = 0;
    this.port.onmessage = ({ data: d }) => {
      if (d === 'stop') { this.dead = true; return; } if (d === 'hush') { this.wait = []; for (const v of this.on) v.off = Math.min(v.off ?? 1e9, v.i + 0.03 * sampleRate); this.cuts = []; this.arcs = []; return; }
      if (d.bank) { this.bank = d.bank; return; } if (d.set) { Object.assign(this.set, d.set); return; } if (d.arc) { this.arcs.push(d.arc); return; } if (d.cut) { d.cut.slices.forEach(q => { q.i = 0; }); this.cuts.push(d.cut); return; }
      const k = d.hit ? 'hit' : d.pix ? 'pix' : d.bass ? 'bass' : ''; if (k) this.wait.push({ k, i: 0, ...d[k] });
    };
  }
  start(v) {
    if (v.k === 'hit') { const s = this.bank?.sounds[v.name]; if (!s) return; [v.a, v.n] = s[(v.v ?? 0) % s.length]; v.r = (v.rate ?? 1) * this.bank.rate / sampleRate; v.g = v.gain * this.bank.gain / 32767; v.p = 0; }
    if (v.k === 'pix') { v.ph = 0; v.n = v.long * sampleRate; v.l = 0; } if (v.k === 'bass') { v.ph = 0; v.n = v.long * sampleRate; v.l = v.h = 0; if (this.bs) this.bs.off = Math.min(this.bs.off ?? 1e9, this.bs.i + 0.02 * sampleRate); this.bs = v; }
    const a = ((v.pan ?? 0) + 1) * Math.PI / 4; v.L = Math.cos(a) * 1.414; v.R = Math.sin(a) * 1.414; this.on.push(v);
  }
  process(_, [[L, R = L]]) {
    if (this.dead) return false;      // its module is gone
    const now = Math.max(this.at, currentFrame), t0 = now / sampleRate, t1 = (now + N) / sampleRate; this.at = now + N; const [lo, tl, tr, gl, gr, el, er, bs] = this.b; for (const x of this.b) x.fill(0);
    if (this.wait.length) this.wait = this.wait.filter(v => { if (v.at >= t1) return true; if (v.at > t0 - 0.4) { v.from = Math.max(0, Math.round((v.at - t0) * sampleRate)); this.start(v); } return false; });
    while (this.arcs.length && this.arcs[0][0] < t1) this.goal = 10 ** (this.arcs.shift()[1] / 20);
    const hold = this.vol.hold += 0.02 * (this.set.hold - this.vol.hold), bassy = this.vol.bass += 0.02 * (this.set.bass - this.vol.bass), echo = this.vol.echo += 0.02 * (this.set.echo - this.vol.echo);
    this.on = this.on.filter(v => {
      let i = v.from ?? 0; v.from = 0; const end = Math.min(v.n / (v.r ?? 1), v.off ?? 1e9);
      if (v.k === 'hit') {
        const X = this.bank.x, long = v.long ? Math.min(end, v.long * sampleRate) : end, fade = v.long ? 0.007 * sampleRate : 0.004 * sampleRate, l = v.bus === 0 ? lo : v.bus === 1 ? tl : gl, r = v.bus === 1 ? tr : gr, hall = v.long && v.name === 'hold', other = hall ? this.bank.sounds.hold[1][0] : 0;
        for (; i < N && v.i < long; i++, v.i++) {
          const j = Math.floor(v.p), f = v.p - j, q = v.a + j, e = Math.min(1, (long - v.i) / fade) * (hall ? Math.min(1, v.i / (0.05 * sampleRate)) * (1 - 0.35 * v.i / long) * hold : 1); if (j >= v.n - 1) { v.i = 1e9; break; } const y = (X[q] + f * (X[q + 1] - X[q])) * v.g * e; v.p += v.r;
          if (hall) { const z = X[other + j] * v.g * e; l[i] += y; r[i] += z; } else if (v.bus === 0) lo[i] += y; else { l[i] += y * v.L; r[i] += y * v.R; if (v.echo) { el[i] += y * v.echo * v.R; er[i] += y * v.echo * v.L; } }
        }
        return v.i < long;
      }
      if (v.k === 'pix') {
        const k = lp(9000), dt = v.hz / sampleRate; for (; i < N && v.i < end; i++, v.i++) { const x = v.i / v.n, w = (v.ph < v.duty ? 1 : -1) * Math.ceil(4 * Math.exp(-x * 2)) / 4 * Math.min(1, v.i / 40, (v.n - v.i) / 150); v.ph += dt; if (v.ph > 1) v.ph -= 1; v.l += k * (w - v.l); const y = v.l * 0.33 * v.gain; gl[i] += y * v.L; gr[i] += y * v.R; el[i] += y * v.echo * v.R; er[i] += y * v.echo * v.L; }
        return v.i < end;
      }
      const k = lp(1200); for (; i < N && v.i < end; i++, v.i++) { const t = v.i / sampleRate, a = v.ph * TAU, e = Math.min(1, t / 0.006, (end - v.i) / (0.03 * sampleRate)), y = Math.sin(a) * 0.9 + Math.tanh((Math.sin(a * 2) + 0.5 * Math.sin(a * 3)) * 2.2) * 0.24 * Math.exp(-t * 5); v.ph += v.hz / sampleRate; if (v.ph > 1) v.ph -= 1; v.l += k * (y - v.l); bs[i] += v.l * e * v.gain * bassy; }
      return v.i < end;
    });
    const up = slow(0.006), dn = slow(0.12), glide = slow(0.05), fup = slow(0.003), fdn = slow(0.1), [ml, mr] = this.mem, S = this.size, three = Math.max(64, Math.min(this.ec[0].length - 4, Math.round(this.set.step * 3 * sampleRate))), ek = lp(4600), hk = lp(350), fk = lp(5200), pk = lp(400), m = 0.0015 * sampleRate;
    for (let i = 0; i < N; i++) {
      const t = now + i; this.arc += glide * (this.goal - this.arc);
      let a = lo[i] * 0.8 + tl[i] * 1.45, b = lo[i] * 0.8 + tr[i] * 1.45; const k = Math.max(Math.abs(a), Math.abs(b)); this.env += (k > this.env ? up : dn) * (k - this.env); const g = this.env > 0.5 ? (this.env * 2) ** -0.545 : 1; a = Math.tanh(a * g * 1.5) * 0.8 * this.arc; b = Math.tanh(b * g * 1.5) * 0.8 * this.arc;
      const kk = Math.abs(lo[i]); this.low += (kk > this.low ? fup : fdn) * (kk - this.low); const duck = Math.min(1, this.low);
      ml[this.w] = a; mr[this.w] = b;
      for (const c of this.cuts) {                       // shut, and slices of what was instead
        const x = t - c.at * sampleRate, y = c.to * sampleRate - t; if (x < -m || y < -m) continue; const e = Math.max(0, x < 0 ? -x / m : y < 0 ? -y / m : 0); a *= e; b *= e;
        for (const q of c.slices) {
          const s = t - Math.round(q.at * sampleRate), n = Math.round(q.long * sampleRate); if (s < 0 || s >= n) continue; const ago = Math.round((q.at - q.from) * sampleRate), p = this.w - s - ago + (q.back ? n - s : s * q.rate); let j = Math.floor(p); const f = p - j; j = ((j % S) + S) % S; const j2 = (j + 1) % S, e2 = Math.min(1, s / 60, (n - s) / Math.min(n / 3, 0.02 * sampleRate)) * q.gain, d = q.k ??= lp(q.dark ?? 14000);
          q.l = (q.l ?? 0) + d * (ml[j] + f * (ml[j2] - ml[j]) - (q.l ?? 0)); q.r = (q.r ?? 0) + d * (mr[j] + f * (mr[j2] - mr[j]) - (q.r ?? 0)); a += q.l * e2; b += q.r * e2;
        }
      }
      if (++this.w >= S) this.w = 0;
      // the echo of the guests: three sixteenths, from side to side, duller each time
      const E = this.ec, r = (this.ei - three + E[0].length) % E[0].length, wl = E[0][r], wr = E[1][r]; for (const [c, x, w] of [[0, el[i], wr], [1, er[i], wl]]) { this.ed[c] += ek * (x + w * 0.62 * Math.min(1.3, 0.5 + echo * 0.83) - this.ed[c]); this.eh[c] += hk * (this.ed[c] - this.eh[c]); E[c][this.ei] = Math.tanh(this.ed[c] - this.eh[c]); } if (++this.ei >= E[0].length) this.ei = 0;
      const dry = 1 - 0.35 * duck, x = (Math.tanh(gl[i] * 1.3) * 0.79 + wl * echo * 2.7) * dry, y = (Math.tanh(gr[i] * 1.3) * 0.79 + wr * echo * 2.7) * dry;
      // a small room round all of it
      const F = this.fd, z = F.map((d, n) => { this.fl[n] += fk * (d[this.fi[n]] - this.fl[n]); return this.fl[n]; }), h = (z[0] + z[1] + z[2] + z[3]) * 0.5; let inn = (a + b) * 0.5 + (x + y) * 0.5; this.pre += pk * (inn - this.pre); inn -= this.pre;
      for (let n = 0; n < 4; n++) { F[n][this.fi[n]] = inn * 0.5 + (z[n] - h) * 0.72; if (++this.fi[n] >= F[n].length) this.fi[n] = 0; }
      const low = bs[i] * (1 - 0.55 * duck); L[i] = a + x + low + (z[0] + z[2]) * 0.16; R[i] = b + y + low + (z[1] + z[3]) * 0.16;
      const pp = Math.abs(a) + Math.abs(b) + Math.abs(x) + Math.abs(y); if (pp > this.peak) this.peak = pp;
    }
    if (this.cuts.length) this.cuts = this.cuts.filter(c => c.to > t0 - 0.1);
    return true;
  }
}
registerProcessor('hb-broken', Broken);
