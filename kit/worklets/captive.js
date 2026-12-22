// CAPTIVE's cage. Inputs: 0 the captive, 1 the big one behind it, 2 the small one beside it (three 'hb-singer's, already only air), 3 whatever is plugged into IN.
// What comes in at 3 loses its voice first (`Air`): twenty-six bands of noise move as it did. Everything is brought to one loudness, then one of three cages:
//   0 megaphone: narrow and close · 1 broken robot: half of it crushed, static in the gaps, a hair later on the right · 2 monster: the big one is as loud, in a larger hall
// In: { set: { voice, throat, others, far, dirt, own, guest } } · 'stop'. Out, 30 times a second: { in, out }: how loud IN and the whole of it are
const SR = sampleRate, TAU = 2 * Math.PI, N = 128, ok = v => (Number.isFinite(v) ? v : 0);
class Svf { constructor(f, q = 0.7) { this.a = this.b = this.lp = this.bp = this.hp = 0; this.set(f, q); } set(f, q = 0.7) { this.g = Math.tan(Math.PI * Math.min(f, SR * 0.45) / SR); this.k = 1 / q; this.d = 1 / (1 + this.g * (this.g + this.k)); } run(x) { const hp = (x - (this.k + this.g) * this.a - this.b) * this.d, bp = this.g * hp + this.a; this.a = this.g * hp + bp; const lp = this.g * bp + this.b; this.b = this.g * bp + lp; this.lp = lp; this.bp = bp; this.hp = hp; return lp; } }
class Even { constructor(up = 0.0006) { this.e = 0; this.up = up; } run(x, to) { const a = Math.abs(x); this.e += (a > this.e ? 0.02 : this.up) * (a - this.e); return x * Math.min(14, to / (this.e + 0.012)); } }
const BANDS = 26;
class Air {
  constructor() { this.list = Array.from({ length: BANDS }, (_, i) => { const f = 200 * (8600 / 200) ** (i / (BANDS - 1)), q = 7; return { a: new Svf(f, q), a2: new Svf(f, q), n: new Svf(f, q), n2: new Svf(f, q), e: 0, f, q2: q, w: (f / 900) ** 0.45 }; }); this.even = new Even(0.0002); this.gate = 0; }
  run(x, noise, throat) { const a = Math.abs(x); this.gate += (a > this.gate ? 0.01 : 0.0004) * (a - this.gate); if (this.gate < 2e-4) return 0; const v = this.even.run(x, 0.3), pre = v; let y = 0; for (const b of this.list) { b.a.run(pre); b.a2.run(b.a.bp / b.q2); const m = Math.abs(b.a2.bp) / b.q2; b.e += (m > b.e ? 0.012 : 0.0018) * (m - b.e); b.n.run(noise); b.n2.run(b.n.bp / b.q2); y += b.n2.bp / b.q2 / Math.sqrt(b.f / 900) * b.e * b.w; } return (y * 18 * (1 - throat) + v * 0.6 * throat) * Math.min(1, this.gate * 60); }
}
class Hall {
  constructor(size, side) { this.n = [2311, 3163, 4007, 5227].map(n => Math.round(n * size) + side * 97); this.l = this.n.map(n => new Float32Array(n)); this.at = [0, 0, 0, 0]; this.a = 0; this.hp = new Svf(250); }
  run(x, back) { const { l, at, n } = this, a = l[0][at[0]], b = l[1][at[1]], c = l[2][at[2]], d = l[3][at[3]], s = (a + b + c + d) / 2; this.a += 0.35 * (x - this.a); const i = this.a * 0.5; l[0][at[0]] = i + (a - s) * back; l[1][at[1]] = i + (b - s) * back; l[2][at[2]] = i + (c - s) * back; l[3][at[3]] = i + (d - s) * back; for (let k = 0; k < 4; k++) if (++at[k] >= n[k]) at[k] = 0; this.hp.run(a - b + c - d); return this.hp.hp; }
}
registerProcessor('hb-captive', class extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} } = {}) {
    super(); this.k = { voice: 0, throat: 0, others: 0.25, far: 0.35, dirt: 0.15, own: 0.7, guest: 0.7, ...o.set }; this.s = { ...this.k }; this.voice = this.k.voice; this.open = 1; this.alive = true; this.tell = 0; this.lv = { in: 0, out: 0 }; this.fresh();
    this.port.onmessage = ({ data: m }) => { if (m === 'stop') this.alive = false; else if (m.set) for (const k in m.set) if (Number.isFinite(m.set[k])) this.k[k] = m.set[k]; };
  }
  fresh() { this.even = [new Even(), new Even(), new Even()]; this.air = new Air(); this.halls = [1.2, 1.7].map(size => [new Hall(size, 0), new Hall(size, 1)]); this.hp = [new Svf(300), new Svf(300)]; this.pk = [new Svf(2600, 1.2), new Svf(2600, 1.2)]; this.lp = [new Svf(7500), new Svf(7500)]; this.cr = { h: 0, n: 0 }; this.late = new Float32Array(2048); this.lw = 0; this.stat = 0; this.bed = 0; this.seed = 7; this.dc = [0, 0]; }
  noise() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }
  process(ins, [out]) {
    if (!this.alive) return false; const [L, R] = out, k = this.k, s = this.s, m = ins[0]?.[0], b = ins[1]?.[0], c = ins[2]?.[0], gl = ins[3]?.[0], gr = ins[3]?.[1] ?? gl;
    for (let i = 0; i < N; i++) {
      for (const q of ['throat', 'others', 'far', 'dirt', 'own', 'guest']) s[q] += 0.002 * (k[q] - s[q]);
      const want = this.voice === k.voice ? 1 : 0; this.open += 0.004 * (want - this.open); if (!want && this.open < 0.01) this.voice = k.voice; const v = this.voice, nz = this.noise(), own = s.own ** 2 * 2;
      const a = this.even[0].run(ok(m?.[i]), 0.25) * own, big = this.even[1].run(ok(b?.[i]), 0.25) * own, small = this.even[2].run(ok(c?.[i]), 0.25) * own, g = gl ? this.air.run((ok(gl[i]) + ok(gr[i])) * 0.5, nz, s.throat) * s.guest ** 2 * 2 : 0, x = a + g; const gi = Math.abs(g); if (gi > this.lv.in) this.lv.in = gi;
      let l, r;
      if (v === 1) {
        if (this.cr.n-- <= 0) { this.cr.n = 6 + Math.round(s.dirt * 8); this.cr.h = Math.round(x * 12) / 12; } this.bed += 0.00004 * (Math.min(0.3, Math.abs(x) * 3) - this.bed); if (nz > 0.99925) this.stat = this.noise() * (0.15 + 0.5 * s.dirt); this.stat *= 0.86;
        const y = x * 0.7 + this.cr.h * 0.5 + this.stat * Math.min(1, this.bed * 40) * 0.6; this.late[this.lw] = y; l = y + (big * 0.5 + small * 0.2) * s.others; r = this.late[(this.lw - Math.round(0.011 * SR)) & 2047] + (big * 0.2 + small * 0.6) * s.others; this.lw = (this.lw + 1) & 2047;
      } else if (v === 2) { l = x + big * 0.35 + small * 0.5 * s.others; r = big + x * 0.75 + small * 0.2 * s.others; }
      else { l = x + (big * 0.7 + small * 0.1) * s.others; r = x + (big * 0.1 + small * 0.7) * s.others; }
      // closer to the ear or at the far end of the hall
      const H = this.halls[v === 2 ? 1 : 0], back = v === 2 ? 0.84 : 0.78, wet = 0.04 + 0.66 * s.far * s.far, dry = 1 - 0.65 * s.far ** 2, drive = 1 + 9 * s.dirt * s.dirt, y = [l, r];
      for (let e = 0; e < 2; e++) {
        let z = y[e]; if (v === 0) { this.hp[e].run(z); z = this.hp[e].hp; this.pk[e].run(z); z += this.pk[e].bp * 0.5; } else { this.hp[e].run(z); z -= this.hp[e].lp * (v === 1 ? 0.3 : 0.12); }
        const bent = Math.tanh(z * drive * 1.6 + 0.2 * s.dirt) / 1.6; this.dc[e] += 0.0008 * (bent - this.dc[e]); z += (((bent - this.dc[e]) / drive ** 0.6) - z) * Math.min(1, s.dirt * 3); z = this.lp[e].run(z); y[e] = Math.tanh((z * dry + H[e].run(z, back) * wet) * 1.5) * 0.62 * this.open;
      }
      L[i] = y[0]; if (R) R[i] = y[1]; const top = Math.abs(y[0]); if (top > this.lv.out) this.lv.out = top;
    }
    if (!Number.isFinite(L[N - 1] + (R ? R[N - 1] : 0))) { this.fresh(); L.fill(0); R?.fill(0); }
    if ((this.tell += N) > SR / 30) { this.tell = 0; this.port.postMessage(this.lv); this.lv = { in: 0, out: 0 }; } return true;
  }
});
