// The echoes of RIPPLES. Sound goes out from a place as a ring; every stone the ring reaches plays it, and sends it on to the others.
//   message { at, d, g }           from `at` on (s, context clock) rings start at another place: seconds and loudness to each stone
//   message { to, d2, pan }        which stone each one passes its sound on to and how many seconds that takes: 8 times the next one,
//                                  8 times the one before · left or right (-1..1)
//   message { on }                 which stones there are
// Writing ahead instead of reading behind: a sample is put down once, as far ahead as its way is long. So the place can change
// from one hit to the next while earlier rings travel on untouched, and nothing ever bends in pitch.
// Stones pass sound on round the circle. Every stone gives away 1 and gets 1 in all, so times `back` < 1 it always dies away, whatever
// the distances. (A matrix from every stone to every other one isn't safe here: the ways into a stone differ in length.)
// It reports every new sound coming in as { t, level }, and a steady one now and then as { t, level, steady }.
const N = 8, LONG = 6.2, FADE = 0.006, ON = 0.85;       // ON: how much goes to the next stone, the rest goes back

// nothing came in or out for as long as the longest way: nothing can be on its way any more
const loudEnough = (me, len) => me.idle <= len;
class Ripples extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    const k = (name, defaultValue, minValue, maxValue) => ({ name, defaultValue, minValue, maxValue, automationRate: 'k-rate' });
    return [k('back', 0.3, 0, 0.92), k('tone', 0.6, 0, 1), k('width', 0.8, 0, 1)];
  }
  constructor() {
    super();
    this.len = Math.ceil(sampleRate * LONG);
    this.lines = Array.from({ length: N }, () => new Float32Array(this.len));
    const none = () => ({ d: new Int32Array(N).fill(1), g: new Float32Array(N) });
    Object.assign(this, { on: new Uint8Array(N), at: -Infinity, now: none(), next: null, mix: 0, waiting: [], net: null, netNext: null, netMix: 0,
      lp: new Float32Array(N), hp: new Float32Array(N), y: new Float32Array(N), send: new Float32Array(N), pan: new Float32Array(N), gl: new Float32Array(N), gr: new Float32Array(N), idle: 0, fast: 0, slow: 0, last: -1e9 });
    this.port.onmessage = ({ data: m }) => {
      if (m === 'stop') { this.dead = true; return; }
      if (m.on) this.on = Uint8Array.from(m.on);
      if (m.pan) this.pan = Float32Array.from(m.pan);
      if (m.to) { const net = { to: Uint8Array.from(m.to), d: Int32Array.from(m.d2, s => this.frames(s)) }; if (this.net) this.wants = net; else this.net = net; }
      if (m.d) { const w = { at: Math.round((m.at ?? 0) * sampleRate), d: Int32Array.from(m.d, s => this.frames(s)), g: Float32Array.from(m.g) }; this.waiting.push(w); this.waiting.sort((a, b) => a.at - b.at); }
    };
  }
  frames(s) { return Math.max(16, Math.min(this.len - 2, Math.round((+s || 0) * sampleRate))); }
  process([inp], [out], p) {
    if (this.dead) return false;
    const L = inp[0], R = inp[1] ?? L, [ol, or] = out, n = ol.length, { lines, len, y, lp, hp, send, on } = this, step = 1 / (FADE * sampleRate);
    this.at = Math.max(this.at + n, currentFrame);           // Chrome sometimes repeats a frame number
    const back = p.back[0], cut = 1 - Math.exp(-2 * Math.PI * Math.min(0.45, 500 * 32 ** p.tone[0] / sampleRate)), low = 1 - Math.exp(-2 * Math.PI * 90 / sampleRate), width = p.width[0];
    let many = 0, loud = 0;
    for (let i = 0; i < N; i++) { many += on[i]; const a = (this.pan[i] * width + 1) * Math.PI / 4; this.gl[i] = Math.cos(a) * 1.2; this.gr[i] = Math.sin(a) * 1.2; }
    const still = !L || !L.some(v => v) && !R.some(v => v);
    if (still && !loudEnough(this, len)) { ol.fill(0); or.fill(0); this.slow = this.fast = 0; return true; }
    const up = 1 - Math.exp(-1 / (0.001 * sampleRate)), down = Math.exp(-1 / (0.03 * sampleRate)), ease = 1 - Math.exp(-1 / (0.12 * sampleRate));
    let w = this.at % len;
    for (let s = 0; s < n; s++) {
      let x = L ? (L[s] + R[s]) * 0.5 : 0; if (!(Math.abs(x) < 8)) x = 0;             // also catches NaN
      const a = Math.abs(x), f = this.at + s;
      this.fast = a > this.fast ? this.fast + (a - this.fast) * up : this.fast * down; this.slow += (this.fast - this.slow) * ease;
      if (this.fast > this.slow * 1.7 + 0.006 && f - this.last > sampleRate * 0.085) { this.last = f; this.port.postMessage({ t: f / sampleRate, level: Math.min(1, this.fast * 2.6) }); this.slow = Math.max(this.slow, this.fast * 0.8); }
      else if (this.slow > 0.012 && f - this.last > sampleRate * 0.65) { this.last = f; this.port.postMessage({ t: f / sampleRate, level: Math.min(1, this.slow * 1.6), steady: true }); }
      while (this.waiting.length && this.waiting[0].at <= f && !this.next) { this.next = this.waiting.shift(); this.mix = 0; }
      if (this.next && (this.mix += step) >= 1) { this.now = this.next; this.next = null; }
      if (this.wants && !this.netNext) { this.netNext = this.wants; this.wants = null; this.netMix = 0; }
      if (this.netNext && (this.netMix += step) >= 1) { this.net = this.netNext; this.netNext = null; }
      // what arrives at each stone now
      let l = 0, r = 0, sum = 0;
      for (let i = 0; i < N; i++) {
        const line = lines[i], v = line[w]; line[w] = 0;
        lp[i] += (v - lp[i]) * cut; hp[i] += (lp[i] - hp[i]) * low;
        y[i] = lp[i] - hp[i]; l += y[i] * this.gl[i]; r += y[i] * this.gr[i]; sum += y[i];
      }
      ol[s] = l; or[s] = r; if (l > loud || -l > loud) loud = Math.abs(l); if (r > loud || -r > loud) loud = Math.abs(r);
      if (many && this.net) {
        const A = this.now, B = this.next, m = this.mix;
        for (let j = 0; j < N; j++) {
          if (!on[j]) continue;
          const line = lines[j];
          if (x) { let q = w + A.d[j]; if (q >= len) q -= len; line[q] += x * A.g[j] * (B ? 1 - m : 1); if (B) { q = w + B.d[j]; if (q >= len) q -= len; line[q] += x * B.g[j] * m; } }
          if (back < 0.001) continue;
          let v = y[j] * back; if (v < 1e-7 && v > -1e-7) continue;
          if (v > 0.8 || v < -0.8) v = Math.tanh(v);
          const C = this.netNext, keep = C ? 1 - this.netMix : 1;
          for (let h = j; h < N * 2; h += N) {                        // h: on to the next stone, then to the one before
            const u = v * (h < N ? ON : 1 - ON);
            let q = w + this.net.d[h]; if (q >= len) q -= len; lines[this.net.to[h]][q] += u * keep;
            if (C) { q = w + C.d[h]; if (q >= len) q -= len; lines[C.to[h]][q] += u * this.netMix; }
          }
        }
      }
      if (++w === len) w = 0;
    }
    this.idle = !still || loud > 1e-6 ? 0 : this.idle + n;
    return true;
  }
}
registerProcessor('hb-ripples', Ripples);
