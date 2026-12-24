// ACOUSTIC GUITAR (devices/guitar.js decides who plucks what): six strings that play recordings (devices/recordings, made by tools/guitar-recordings.py).
// A string sounds one note at a time: the next one on it stops the last. Where it's plucked is worked out from the recording itself: the same note a part
// of a round later, taken away, is what a string does when it's plucked at that part of its length.
//
// In: { tape, rate, x, takes } a guitar, once per context · { kind } which one plays · { set: { pick, mute, body, room } }
//   { pluck: { n, s, hz, at, g, layer } } · { damp: { n, at, tau } } the note numbered n is let go, tau = how slowly it stops · 'hush' · 'stop'
// Out: the guitar with its room, stereo. 30 times a second [[hz, loud, seconds since it was plucked, n] x 6]
import { Hall } from './space.js';
const TAPES = new Map(), TAU = Math.PI * 2, lp = hz => 1 - Math.exp(-TAU * hz / sampleRate), ok = (v, d) => (Number.isFinite(v) ? v : d), unit = v => Math.max(0, Math.min(1, v));
const calm = v => { const a = v < 0 ? -v : v; return a < 0.7 ? v : Math.sign(v) * (0.7 + 0.5 * Math.tanh((a - 0.7) / 0.5)); };      // six strings struck hard at the bridge: never past 1.2
const QUICK = Math.exp(-1 / (0.008 * sampleRate)), NEVER = Infinity;

class Note {
  constructor(tape, take, { n, s, hz, g }, start) {
    Object.assign(this, { n, s, hz, start, x: tape.x, from: take.start, long: take.long, ratio: hz / take.hz * tape.rate / sampleRate, round: tape.rate / take.hz, g: g * take.gain / 32767 });
    this.pos = 0; this.env = 1; this.let = NEVER; this.slow = 1; this.cut = NEVER; this.soft = 0; this.low = 0; this.top = 0;
  }
  read(p) {                                // cubic, silent before and after
    const i = Math.floor(p), f = p - i; if (i < 1 || i + 2 >= this.long) return 0;
    const a = this.from + i, x = this.x, w = x[a - 1], v = x[a], y = x[a + 1], z = x[a + 2]; return v + 0.5 * f * (y - w + f * (2 * w - 5 * v + 4 * y - z + f * (3 * (v - y) + z - w)));
  }
  run(out, n, at, K) {
    let top = 0; const { pick, mute } = K, near = Math.max(0, pick * 2 - 1), far = Math.max(0, 1 - pick * 2), back = this.round * (near ? 0.11 : 0.5), take = near ? 0.5 * near : 0.5 * far, even = near ? 1 + 0.3 * near : 1 - 0.3 * far;
    const dark = lp(near ? 1800 : 16000 * 0.11 ** far), dull = mute > 0.01 ? lp(Math.max(this.hz * 1.6, 9000 * 0.07 ** mute)) : 1, die = mute > 0.01 ? Math.exp(-1 / (2.4 * 0.045 ** mute * sampleRate)) : 1, coloured = near > 0.01 || far > 0.01;
    for (let i = 0; i < n; i++) {
      const f = at + i; if (f < this.start) continue;
      let v = this.read(this.pos); if (coloured) { v = (v - take * this.read(this.pos - back)) * even; this.soft += dark * (v - this.soft); v = far ? this.soft : v + near * 0.9 * (v - this.soft); }
      if (dull < 1) { v = this.low += dull * (v - this.low); v *= 1 + mute * 0.5; this.env *= die; } else this.low = v;
      if (f >= this.let) this.env *= this.slow; if (f >= this.cut) this.env *= QUICK;
      this.pos += this.ratio; v *= this.env * this.g; out[i] += v; const a = v < 0 ? -v : v; if (a > top) top = a;
    }
    this.top = Math.max(top, this.top * 0.96); return this.pos < this.long && this.env > 2e-4;
  }
}
class Guitar extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} }) {
    super(); this.set = { pick: 0.5, mute: 0, body: 0.5, room: 0.3, ...o.set }; this.K = { ...this.set }; this.kind = o.kind ?? 'nylon'; this.notes = []; this.at = 0; this.tick = 0; this.hall = new Hall(1.1); this.hall.set(1.1, 3600);
    this.lines = Array.from({ length: 6 }, () => new Float32Array(128)); this.deep = [0, 0]; this.under = [0, 0]; this.alive = true;
    this.port.onmessage = ({ data: m }) => {
      if (m === 'stop') { this.alive = false; return; } if (m === 'hush') { this.notes = this.notes.filter(q => q.start <= this.at); for (const q of this.notes) { q.let = this.at; q.slow = Math.exp(-1 / (0.05 * sampleRate)); } return; }
      if (m.tape) { const strings = Array.from({ length: 6 }, () => [[], [], []]); for (const [s, fret, layer, hz, start, long, gain] of m.takes) strings[s][layer].push({ fret, hz, start: Math.round(start * m.rate), long: Math.floor(long * m.rate), gain }); TAPES.set(m.tape, { x: m.x, rate: m.rate, strings }); }
      if (m.kind) this.kind = m.kind; if (m.set) for (const k in m.set) this.set[k] = unit(ok(m.set[k], this.set[k])); if (m.pluck) this.pluck(m.pluck);
      if (m.damp) { const f = this.frame(m.damp.at); for (const q of this.notes) if (q.n === m.damp.n && f < q.let) { q.let = Math.max(f, q.start + 0.03 * sampleRate); q.slow = Math.exp(-1 / (Math.max(0.01, ok(m.damp.tau, 0.1)) * sampleRate)); } }
    };
  }
  frame(t) { return Math.max(this.at, Math.round(ok(t, 0) * sampleRate)); }
  pluck(m) {
    const tape = TAPES.get(this.kind) ?? [...TAPES.values()][0]; if (!tape || !(m.hz > 20) || !(m.s >= 0 && m.s < 6)) return;
    const all = tape.strings[m.s][Math.max(0, Math.min(2, m.layer | 0))], take = all.reduce((a, b) => (Math.abs(Math.log(b.hz / m.hz)) < Math.abs(Math.log(a.hz / m.hz)) ? b : a)), f = this.frame(m.at);
    this.notes = this.notes.filter(q => q.s !== m.s || q.start < f); for (const q of this.notes) if (q.s === m.s) q.cut = Math.min(q.cut, f); this.notes.push(new Note(tape, take, m, f)); if (this.notes.length > 400) this.notes.shift();
  }
  process(_, [out]) {
    const [L, R = L] = out, n = L.length, { K, set, lines } = this; this.at = Math.max(this.at, currentFrame); for (const k in K) K[k] += (set[k] - K[k]) * 0.08;
    for (const l of lines) l.fill(0); this.notes = this.notes.filter(q => q.start >= this.at + n || q.run(lines[q.s], n, this.at, K));
    const low = lp(190), rumble = lp(55), k = (K.body - 0.5) * (K.body > 0.5 ? 2.6 : 1.7), wet = K.room ** 1.5 * 1.15;
    for (let i = 0; i < n; i++) {
      let l = 0, r = 0; for (let s = 0; s < 6; s++) { const v = lines[s][i], p = (s - 2.5) * 0.11; l += v * (1 - p); r += v * (1 + p); }
      this.deep[0] += low * (l - this.deep[0]); this.deep[1] += low * (r - this.deep[1]); this.under[0] += rumble * (this.deep[0] - this.under[0]); this.under[1] += rumble * (this.deep[1] - this.under[1]); l += (this.deep[0] - this.under[0]) * k; r += (this.deep[1] - this.under[1]) * k;
      this.hall.run(l * 0.5, r * 0.5); L[i] = calm(l + this.hall.l * wet); if (R !== L) R[i] = calm(r + this.hall.r * wet);
    }
    if (!this.hall.ok) this.hall.clear(); this.at += n;
    if (++this.tick >= sampleRate / 128 / 30) { this.tick = 0; const seen = Array(6).fill(null); for (const q of this.notes) if (q.start <= this.at && (!seen[q.s] || q.start > seen[q.s].start)) seen[q.s] = q; this.port.postMessage(seen.map(q => (q ? [q.hz, q.top, (this.at - q.start) / sampleRate, q.n] : [0, 0, 9, 0]))); }
    return this.alive;
  }
}
registerProcessor('hb-guitar', Guitar);
