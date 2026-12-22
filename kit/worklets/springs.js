// The two boxes behind every dub mix, for the worklets that have them inside (DUB VOICE, RIDDIM SECTION): springs and a tape echo.
const TAU = Math.PI * 2, STAGES = 44;
const lp = hz => 1 - Math.exp(-TAU * hz / sampleRate);

// one spring: a chain of all-passes stretched over four samples each (that makes the chirp) inside a loop
export class Spring {
  constructor(seconds, bend) { this.d = new Float32Array(Math.ceil(seconds * sampleRate)); this.i = 0; this.a = bend; this.x = new Float32Array(STAGES * 4); this.y = new Float32Array(STAGES * 4); this.k = 0; this.lo = 0; this.lo2 = 0; this.hi = 0; this.out = 0; this.soft = lp(4200); this.low = lp(140); }
  run(input, back) {
    const { a, x, y, d } = this, back1 = d[this.i];
    this.lo += this.soft * (back1 - this.lo); this.lo2 += this.soft * (this.lo - this.lo2); this.hi += this.low * (this.lo2 - this.hi);
    let v = input - back * (this.lo2 - this.hi); const k = this.k;
    for (let s = 0, o = k; s < STAGES; s++, o += 4) { const w = a * (v - y[o]) + x[o]; x[o] = v; y[o] = w; v = w; }
    this.k = (k + 1) & 3; d[this.i] = v; if (++this.i >= d.length) this.i = 0;
    return (this.out = v);
  }
  clear() { this.d.fill(0); this.x.fill(0); this.y.fill(0); this.lo = this.lo2 = this.hi = this.out = 0; }
}

// a tape with two heads, each feeding the other a little. Every repeat goes through the tape again: darker (wear), less steady, and never louder than the tape can take
export class Tape {
  constructor(longest = 4) { this.t = [0, 1].map(() => new Float32Array(Math.ceil((longest + 0.1) * sampleRate))); this.w = 0; this.d = 0.3 * sampleRate; this.lo = [0, 0]; this.hi = [0, 0]; this.wow = 0; this.l = 0; this.r = 0; this.set(0.3, 0.5, 0.4); }
  set(time, again, wear) { this.goal = Math.max(0.02, Math.min(4, time)) * sampleRate; this.fb = Math.min(1.7, (1.17 + 0.4 * wear) * again); this.dark = lp(9000 * 0.16 ** wear); this.thin = lp(90 + 190 * wear); this.sway = wear * 0.0016 * sampleRate; this.slow = lp(3); }
  run(inL, inR) {
    const size = this.t[0].length; this.d += this.slow * (this.goal - this.d); this.wow += 0.55 / sampleRate; if (this.wow > 1) this.wow -= 1; const sway = this.sway * Math.sin(TAU * this.wow);
    let a = 0, b = 0;
    for (let c = 0; c < 2; c++) { const T = this.t[c]; let p = this.w - Math.max(64, Math.min(size - 8, this.d + (c ? -sway : sway) + c * 23)); if (p < 0) p += size; const j = Math.floor(p), f = p - j, w = T[(j || size) - 1], x = T[j], y = T[(j + 1) % size], z = T[(j + 2) % size], v = x + 0.5 * f * (y - w + f * (2 * w - 5 * x + 4 * y - z + f * (3 * (x - y) + z - w))); if (c) b = v; else a = v; }
    for (let c = 0; c < 2; c++) { let y = (c ? inR : inL) + this.fb * (c ? b * 0.72 + a * 0.28 : a * 0.72 + b * 0.28); this.lo[c] += this.dark * (y - this.lo[c]); y = this.lo[c]; this.hi[c] += this.thin * (y - this.hi[c]); y -= this.hi[c]; this.t[c][this.w] = Math.tanh(y * 1.15) / 1.15; }
    if (++this.w >= size) this.w = 0; this.l = a; this.r = b;
  }
  clear() { for (const T of this.t) T.fill(0); this.lo = [0, 0]; this.hi = [0, 0]; this.l = this.r = 0; }
}
