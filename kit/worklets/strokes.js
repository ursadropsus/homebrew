// Paint that is heard: the sound of a painted module, laid down in short strokes side by side instead of one line.
// Each stroke reads a moment ago, a hair out of tune, somewhere between left and right; a few are an octave higher and faint.
// What is held gets long strokes, what is struck short ones that stay close to the beat. The bass below LOW is left alone, or it would go hollow.
// A little of the line itself always stays (MOST), so a beat keeps its place. amount 0: what comes in goes out, to the last bit.
const SIZE = 1 << 17, MASK = SIZE - 1, MANY = 40, LOW = 150, MOST = 0.85 * Math.PI / 2, mix = (a, b, k) => a + (b - a) * k;
registerProcessor('hb-strokes', class extends AudioWorkletProcessor {
  constructor(o) {
    super(); let s = o.processorOptions?.seed | 0; this.dice = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    this.want = o.processorOptions?.amount ?? 0; this.a = this.want; this.past = [new Float32Array(SIZE), new Float32Array(SIZE)]; this.w = 0; this.low = [0, 0, 0, 0]; this.quiet = SIZE; this.clean = true;
    this.next = 0; this.fast = 0; this.slow = 0; this.flux = 0.35; this.all = Array.from({ length: MANY }, () => ({ on: false, at: 0, ratio: 1, u: 0, n: 1, rise: 1, l: 0, r: 0 })); this.inP = 0; this.wetP = 0; this.top = 0; this.g = 1; this.wet = [new Float32Array(128), new Float32Array(128)];
    this.port.onmessage = e => { if (e.data === 'stop') this.gone = true; else this.want = e.data.amount; };
    this.port.postMessage('ready');
  }
  // one stroke, from sample i of this block on
  stroke(i, k, a) {
    const g = this.all.find(g => !g.on), r = this.dice, long = r(), high = r() < 0.06 * k, late = r(), tune = (r() + r() + r() - 1.5) * 12, loud = mix(0.45, 1, r()), side = (r() * 2 - 1) * 0.85 * Math.min(1, a * 1.5); if (!g) return;
    const held = 1 - Math.min(1, k * 1.6), hit = Math.max(0, (k - 0.6) / 0.4), n = Math.round(sampleRate * mix(mix(0.12, 0.4, held), mix(0.28, 0.9, held), long)), ratio = 2 ** (tune / 1200) * (high ? 2 : 1), p = (side + 1) * Math.PI / 4;
    const back = Math.round(late * mix(0.06, 0.018, hit) * sampleRate) + Math.max(0, Math.ceil(n * (ratio - 1))) + 2;
    // as loud together as the line they stand for: they don't add up in step
    const m = loud * (high ? 0.35 : 1) / Math.sqrt(0.21 * mix(0.2, 0.65, held) / mix(0.026, 0.09, held));
    g.on = true; g.wait = i; g.at = this.w + i - back; g.ratio = ratio; g.u = 0; g.n = n; g.rise = sampleRate * mix(0.03, 0.006, hit); g.l = Math.cos(p) * Math.SQRT2 * m; g.r = Math.sin(p) * Math.SQRT2 * m;
  }
  process([input], [out]) {
    if (this.gone) return false;
    const L = input[0], R = input[1] ?? L, N = out[0].length, [ol, or] = out, a1 = this.want;
    if (!a1 && this.a < 0.001) { if (L) { ol.set(L); or?.set(R); } this.a = 0; this.clean = false; return true; }      // off
    if (!this.clean) { for (const p of this.past) p.fill(0); for (const g of this.all) g.on = false; this.low.fill(0); this.clean = true; this.quiet = SIZE; }      // what is in there is from long ago
    const [pl, pr] = this.past, q = this.low, c = 1 - Math.exp(-2 * Math.PI * LOW / sampleRate), w = this.w, a0 = this.a; this.a += (a1 - a0) * (1 - Math.exp(-N / sampleRate / 0.12)); let e = 0, top = 0;
    const ang0 = a0 * MOST, ang1 = this.a * MOST, d0 = Math.cos(ang0), d1 = Math.cos(ang1), s0 = Math.sin(ang0), s1 = Math.sin(ang1);
    for (let i = 0; i < N; i++) {
      const x = L ? L[i] : 0, y = L ? R[i] : 0; q[0] += (x - q[0]) * c; q[1] += (q[0] - q[1]) * c; q[2] += (y - q[2]) * c; q[3] += (q[2] - q[3]) * c;
      const hx = x - q[1], hy = y - q[3], d = d0 + (d1 - d0) * i / N, at = (w + i) & MASK; pl[at] = hx; pr[at] = hy; ol[i] = q[1] + hx * d; if (or) or[i] = q[3] + hy * d; const h = Math.max(Math.abs(hx), Math.abs(hy)); if (h > top) top = h; e += h ? hx * hx + hy * hy : 0;
    }
    const power = e;
    // held or struck: how much louder this moment is than the last third of a second
    e = Math.sqrt(e / N / 2); const T = N / sampleRate, rose = Math.max(0, e - this.fast); this.fast += (e - this.fast) * (1 - Math.exp(-T / 0.012)); this.slow += (e - this.slow) * (1 - Math.exp(-T / 0.35));
    if (this.slow > 1e-5) this.flux += (Math.min(1, rose / (this.slow + 1e-5)) - this.flux) * (1 - Math.exp(-T / 1.2)); const k = Math.min(1, this.flux * 9);
    this.quiet = e > 1e-5 ? 0 : Math.min(SIZE, this.quiet + N);
    if (this.quiet < sampleRate * 1.2) { const every = mix(0.026, 0.09, 1 - Math.min(1, k * 1.6)) * sampleRate; while (this.next < N) { this.stroke(Math.floor(this.next), k, this.a); this.next += every * mix(0.6, 1.4, this.dice()); } this.next -= N; } else this.next = 0;
    const [wl, wr] = this.wet; wl.fill(0); wr.fill(0); let any = false;
    for (const g of this.all) {
      if (!g.on) continue; any = true; let { at, u } = g; const { n, ratio, rise, l, r } = g, end = Math.min(N, g.wait + n - u);
      for (let i = g.wait; i < end; i++, u++, at += ratio) { const f = Math.floor(at), z = at - f, j = f & MASK, m = (f + 1) & MASK, v = 1 - u / n, env = (u < rise ? u / rise : 1) * v * (1.25 - 0.25 * v); wl[i] += (pl[j] + (pl[m] - pl[j]) * z) * env * l; wr[i] += (pr[j] + (pr[m] - pr[j]) * z) * env * r; }
      g.at = at; g.u = u; g.wait = 0; if (u >= n) g.on = false;
    }
    // as loud as what came in, and its peaks hardly higher: strokes of one hit can fall on top of each other
    let we = 0, high = 0; if (any) for (let i = 0; i < N; i++) { const x = Math.abs(wl[i]), y = Math.abs(wr[i]); we += x * x + y * y; if (x > high) high = x; if (y > high) high = y; }
    const slow = 1 - Math.exp(-T / 1.5); this.inP += (power - this.inP) * slow; this.wetP += (we - this.wetP) * slow; this.top = Math.max(top, this.top * Math.exp(-T / 0.25));
    const even = Math.max(0.4, Math.min(1.3, Math.sqrt((this.inP + 1e-9) / (this.wetP + 1e-9)))), cap = high * even > this.top * 0.9 ? this.top * 0.9 / high : even;
    const g0 = this.g; this.g = cap < g0 ? cap : g0 + (cap - g0) * (1 - Math.exp(-T / 0.08)); const g1 = this.g;
    if (any) for (let i = 0; i < N; i++) { const s = (s0 + (s1 - s0) * i / N) * (g0 + (g1 - g0) * i / N); ol[i] += wl[i] * s; if (or) or[i] += wr[i] * s; }
    this.w = w + N; return true;
  }
});
