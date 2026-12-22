// A drum hit made live, for the bands in a box (RIDDIM SECTION, ETHIO JAZZ BAND): a few fading tones and a breath of noise. A table per drum:
//   tones: [hz, loud, how fast it fades (per s)] · drop: [hz added at first, how fast that goes] · noise: [loud, fade, from hz, to hz] · drive · rise · gain
const TAU = Math.PI * 2, N = 128, lp = hz => 1 - Math.exp(-TAU * hz / sampleRate);
export class Hit {
  constructor(h, d) { this.d = d; this.g = h.g * d.gain; this.ph = new Float64Array(d.tones?.length ?? 0); this.t = 0; this.a = this.b = 0; this.n = d.noise; if (this.n) { this.up = lp(this.n[3]); this.dn = lp(this.n[2]); } }
  run(out, from) {
    const { d, n, ph } = this, tones = d.tones ?? [], dt = 1 / sampleRate; let last = 0;
    for (let i = from; i < N; i++) {
      const t = this.t; let x = 0; const drop = d.drop ? d.drop[0] * Math.exp(-t * d.drop[1]) : 0;
      for (let k = 0; k < tones.length; k++) { ph[k] += (tones[k][0] + drop) * dt; x += Math.sin(TAU * ph[k]) * tones[k][1] * Math.exp(-t * tones[k][2]); }
      if (n) { const w = Math.random() * 2 - 1; this.a += this.up * (w - this.a); this.b += this.dn * (this.a - this.b); x += (this.a - this.b) * n[0] * Math.exp(-t * n[1]) * (d.rise ? Math.min(1, t / d.rise) : 1); }
      if (d.drive) x = Math.tanh(x * d.drive) / d.drive;
      out[i] = x * this.g * Math.min(1, t * 3000); this.t += dt; last = Math.abs(out[i]);
    }
    const slow = Math.min(...tones.map(q => q[2]), n ? n[1] : 99); return this.t * slow < 9;
  }
}
