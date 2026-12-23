// A huge low reed. The mouthpiece sits between two pipes, a long one and a short one (the part of the cone that is missing): together
// they have all overtones, like a saxophone. The reed is a valve: breath bends it shut, the pipe's own wave pushes it open.
// Runs at twice the context's rate: call run() twice per sample. Everything it needs is set from outside:
//   press: breath (0.4 it speaks, dark and nearly pure; 0.8 full; above that low notes overblow) · lip: how much reed · voice: what is sung into it
//   bump: a key hitting its hole · steep: 0..10, how much a loud wave steepens in the pipe, which is what makes brass blare · air: breath noise
// It can't run away: both ends lose a little, the reed only lets through what the breath gives, and a bad number empties it.
const TAU = 2 * Math.PI, SR = 2 * sampleRate, N = 8192, M = N - 1;
const RATIO = 0.28, CUT = 1 - Math.exp(-TAU * 4500 / SR), HOLD = 0.985, W = TAU * 2000 / SR;
export class ReedPipe {
  constructor(hz) { this.L = new Float64Array(N); this.S = new Float64Array(N); this.w = 0; this.steep = 0; this.air = 0.05; this.seed = 5; this.empty(); this.dA = this.dB = this.length(hz); this.mix = 1; this.by = 1 / (0.006 * SR); }
  empty() { this.L.fill(0); this.S.fill(0); this.lp = this.lps = this.v = this.p = this.u = this.far = this.nz = this.dc = 0; this.x = 1; }
  // both pipes together for a pitch, in samples. Measured: the ends take 6 to 7 samples (at 96 kHz), a blaring high note a few more
  length(hz) { const s = 12 * Math.log2(hz / 73.416), k = SR / 96000, blare = (this.steep / 8) ** 2; return SR / hz - k * (5.8 + 1.5 * Math.max(0, Math.min(1, (6 - s) / 15)) + blare * Math.max(0, Math.min(6, 0.8 + (s - 6) * 0.15))); }
  // another note: the pads close, and one length becomes the other within `fade` seconds
  note(hz, fade = 0.006) { this.dA = this.mix < 1 ? this.dA * (1 - this.mix) + this.dB * this.mix : this.dB; this.dB = this.length(hz); this.mix = 0; this.by = 1 / (fade * SR); }
  read(B, d) { let r = this.w - d; while (r < 0) r += N; const i = r | 0, f = r - i, a = B[(i - 1) & M], b = B[i & M], c = B[(i + 1) & M], h = B[(i + 2) & M]; return (((0.5 * (h - a) + 1.5 * (b - c)) * f + a - 2.5 * b + 2 * c - 0.5 * h) * f + 0.5 * (c - a)) * f + b; }
  // → what comes out of the bell; `inside` is the pressure at the reed
  run(press, lip, voice, bump) {
    const bend = this.steep * this.far; let far, near;
    if (this.mix < 1) { this.mix = Math.min(1, this.mix + this.by); const m = this.mix * this.mix * (3 - 2 * this.mix); far = this.read(this.L, this.dA * (1 - RATIO) - bend) * (1 - m) + this.read(this.L, this.dB * (1 - RATIO) - bend) * m; near = this.read(this.S, this.dA * RATIO) * (1 - m) + this.read(this.S, this.dB * RATIO) * m; }
    else { far = this.read(this.L, this.dB * (1 - RATIO) - bend); near = this.read(this.S, this.dB * RATIO); }
    this.far = far; this.lp += CUT * (far - this.lp); this.lps += 0.5 * (near - this.lps);
    const a1 = -HOLD * this.lp + bump, a2 = -0.99 * this.lps, ph = a1 + a2;
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; this.nz += 0.35 * (this.seed / 2147483648 - 1 - this.nz);
    const mouth = press + voice + this.nz * this.air * (0.15 + Math.abs(this.u) * 3) * Math.min(1, press * 2);
    this.v += W * (W * (1 - mouth + this.p - this.x) - this.v / 0.9); this.x += this.v; if (this.x < 0) { this.x = 0; if (this.v < 0) this.v *= -0.1; } else if (this.x > 2) { this.x = 2; this.v = 0; }
    const D = mouth - ph, k = lip * this.x / 2, s = -k / 2 + Math.sqrt(k * k / 4 + Math.abs(D)); this.u = lip * this.x * s * (D < 0 ? -1 : 1); this.p = ph + this.u / 2; this.dc += 0.0008 * (this.p - this.dc);
    this.L[this.w] = this.p - a1; this.S[this.w] = this.p - a2; this.w = (this.w + 1) & M;
    if (!(Math.abs(this.p) < 50)) this.empty();
    return far - this.lp + 0.12 * (this.p - this.dc);
  }
  get inside() { return this.p - this.dc; }
}
