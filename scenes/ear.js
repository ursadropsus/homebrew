// Listens to the finished mix for the light: how much there is of it low, middle and high, when something hits, which
// harmony it's in, and how long it has been going on. It only looks (analysers), so nothing about the sound changes.
// Everything is measured against how loud the last ten seconds were, so quiet music moves the light as much as loud music.
const BANDS = [[35, 170], [220, 1800], [3200, 12000]];

export class Ear {
  low = 0; mid = 0; high = 0; hit = 0; level = 0; x = 0; y = 0; unfold = 0;
  #tops = [1e-4, 1e-4, 1e-4]; #slow = 0; #last = 0; #hitAt = 0; #harmAt = 0; #tx = 0; #ty = 0;
  constructor(node) {
    const ac = node.context, tap = (size, smooth) => { const a = ac.createAnalyser(); a.fftSize = size; a.smoothingTimeConstant = smooth; node.connect(a); return a; };
    this.quick = tap(1024, 0); this.fine = tap(8192, 0.3);
    this.hz = ac.sampleRate; this.q = new Float32Array(512); this.f = new Float32Array(4096);
  }
  // look once; now in ms, on = the rack is running
  hear(now, on) {
    const dt = Math.min(0.2, (now - this.#last) / 1000); this.#last = now;
    this.hit *= Math.exp(-dt * 5);
    let got = [0, 0, 0];
    if (on) {
      this.quick.getFloatFrequencyData(this.q);
      const bin = this.hz / 1024;
      got = BANDS.map(([a, b]) => { let s = 0; for (let i = Math.max(1, Math.floor(a / bin)), e = Math.ceil(b / bin); i <= e; i++) s += 10 ** (this.q[i] / 10); return Math.sqrt(s); });
    }
    const v = got.map((g, i) => { const t = (this.#tops[i] = Math.max(g, 0.0012 / (1 + i * 2), this.#tops[i] * Math.exp(-dt / 10))); return Math.min(1, g / t); });
    const loud = got[0] + got[1] + got[2] > 0.0012;
    ['low', 'mid', 'high'].forEach((k, i) => { const to = loud ? v[i] : 0; this[k] += (to - this[k]) * (1 - Math.exp(-dt * (to > this[k] ? 14 : 3.2))); });
    // a hit: the lows jump above where they just were. At most three a second, so light never flickers fast
    if (loud && v[0] > 0.45 && v[0] > this.#slow * 1.45 && now - this.#hitAt > 330) { this.hit = Math.min(1, 0.4 + v[0] * 0.6); this.#hitAt = now; }
    this.#slow += (v[0] - this.#slow) * (1 - Math.exp(-dt * 5));
    this.level += ((loud ? 0.35 + 0.65 * Math.max(...v) : 0) - this.level) * (1 - Math.exp(-dt * (loud ? 1.5 : 0.7)));
    // how far the piece has unfolded: about four minutes to all the way, and it fades in a minute or so of silence
    this.unfold = Math.max(0, Math.min(1, this.unfold + (loud ? dt / 240 : -dt / 70)));
    if (now - this.#harmAt > 250) { this.#harmAt = now; this.#harmony(loud); }
    const k = 1 - Math.exp(-dt * 1.1); this.x += (this.#tx - this.x) * k; this.y += (this.#ty - this.y) * k;
    return [this.low, this.mid, this.high, this.hit, this.level, this.unfold, this.x, this.y];
  }
  // the twelve notes round the circle of fifths: related chords point the same way, so they get related colours
  #harmony(loud) {
    this.#tx = this.#ty = 0;
    if (!loud) return;
    this.fine.getFloatFrequencyData(this.f);
    const bin = this.hz / 8192, notes = new Float32Array(12);
    for (let i = Math.ceil(80 / bin), e = Math.floor(1600 / bin); i < e; i++) {
      const a = this.f[i]; if (a < -85 || a < this.f[i - 1] || a < this.f[i + 1]) continue;         // only peaks
      notes[((Math.round(12 * Math.log2(i * bin / 440)) % 12) + 12) % 12] += 10 ** (a / 20);
    }
    let x = 0, y = 0, sum = 0;
    notes.forEach((n, i) => { const w = Math.sqrt(n), a = (i * 7 % 12) / 12 * Math.PI * 2; x += w * Math.cos(a); y += w * Math.sin(a); sum += w; });
    if (sum) { this.#tx = x / sum; this.#ty = y / sum; }
  }
}
