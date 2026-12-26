// BANJO (devices/banjo.js decides who plucks what): five strings that play recordings of a Windsor (devices/recordings/banjo.ogg, made by tools/hoedown-recordings.py). A string sounds one note at a time and is only ever
// fretted upwards; the short fifth string is the first one's note, tuned up. A hand that rests on the skin stops them: RING at 0.3 is the last sketch the author liked ("10"), all the way up the one before it, "a bit ringy".
//
// In: { tape, rate, x, takes: [[string 1..4, hz, start, length]] } once per context · { set: { ring, bright } } · { pluck: { n, s: 0..4 (4 = the fifth), hz, at, g, from } } from: Hz it is hammered on from
//   { damp: { n, at, tau } } the note numbered n is let go · 'hush' · 'stop'
// Out: the five strings, mono. 30 times a second [[hz, loud, seconds since it was plucked, n] x 5]
let tape = null; const TAU = Math.PI * 2, S = sampleRate, ok = (v, d) => (Number.isFinite(v) ? v : d), lp = hz => 1 - Math.exp(-TAU * Math.min(hz, S * 0.45) / S), QUICK = Math.exp(-1 / (0.004 * S));
class Note {
  constructor(m, start, bright) {
    const t = tape.takes[m.s === 4 ? 0 : m.s]; Object.assign(this, { n: m.n, s: m.s, hz: m.hz, start, from: t.start, long: t.long, step: m.hz / t.hz * tape.rate / S, g: m.g ** 1.3 * (m.s === 4 ? 0.62 : 1), env: 1, hand: 1, let: Infinity, slow: 1, cut: Infinity, top: 0, a: 0, b: 0, pos: 0, two: 0.012 * tape.rate, mix: 1 });
    this.dark = lp((2200 + 7000 * m.g ** 1.5) * 1.55 * 2 ** ((bright - 0.5) * 3)); if (m.from > 20) { this.first = this.step * m.from / m.hz; this.over = start + 0.061 * S; this.mix = 0; }
  }
  read(p) { const i = Math.floor(p), f = p - i, a = this.from + i, x = tape.x; if (i < 1 || i + 2 >= this.long) return 0; const w = x[a - 1], v = x[a], y = x[a + 1], z = x[a + 2]; return (v + 0.5 * f * (y - w + f * (2 * w - 5 * v + 4 * y - z + f * (3 * (v - y) + z - w)))) / 32767; }
  run(out, n, at, ring) {
    const fifth = this.s === 4, open = Math.max(0, (ring - 0.3) / 0.7), shut = Math.max(0, 1 - ring / 0.3), floor = (fifth ? 0 : 0.08) + (fifth ? 1 : 0.92) * open ** 1.5, from = this.start + (fifth ? 0.1 : 0.16) * (1 - 0.7 * shut) * S, fall = Math.exp(-1 / ((fifth ? 0.11 : 0.16) * 0.22 ** shut * 5 ** open * S)), rise = 1 / (0.005 * S); let top = 0;
    for (let i = 0; i < n; i++) {
      const f = at + i; if (f < this.start) continue; let v;
      if (this.first) { v = this.mix < 1 ? this.read(this.pos) * (1 - this.mix) : 0; this.pos += this.first; if (f >= this.over) { this.mix = Math.min(1, this.mix + rise); v += this.read(this.two) * this.mix * 1.1; this.two += this.step; } } else { v = this.read(this.pos); this.pos += this.step; }
      this.a += this.dark * (v - this.a); this.b += this.dark * (this.a - this.b); if (f >= from) this.hand = floor + (this.hand - floor) * fall; if (f >= this.let) this.env *= this.slow; if (f >= this.cut) this.env *= QUICK;
      v = this.b * this.g * this.hand * this.env; out[i] += v; if (v > top) top = v; else if (-v > top) top = -v;
    }
    this.top = Math.max(top, this.top * 0.96); return this.env > 2e-4 && this.hand > 2e-4 && (this.first ? this.two : this.pos) < this.long;
  }
}
class Banjo extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} }) {
    super(); this.set = { ring: 0.3, bright: 0.5, ...o.set }; this.ring = this.set.ring; this.notes = []; this.at = 0; this.tick = 0; this.alive = true;
    this.port.onmessage = ({ data: m }) => {
      if (m === 'stop') { this.alive = false; return; } if (m === 'hush') { this.notes = this.notes.filter(q => q.start <= this.at); for (const q of this.notes) { q.let = this.at; q.slow = Math.exp(-1 / (0.03 * S)); } return; }
      if (m.tape) tape = { x: m.x, rate: m.rate, takes: m.takes.map(([, hz, a, b]) => ({ hz, start: Math.round(a * m.rate), long: Math.floor(b * m.rate) })) }; if (m.set) for (const k in m.set) this.set[k] = Math.max(0, Math.min(1, ok(m.set[k], this.set[k]))); if (m.pluck) this.pluck(m.pluck);
      if (m.damp) { const f = this.frame(m.damp.at); for (const q of this.notes) if (q.n === m.damp.n && f < q.let) { q.let = Math.max(f, q.start + 0.03 * S); q.slow = Math.exp(-1 / (Math.max(0.01, ok(m.damp.tau, 0.1)) * S)); } }
    };
  }
  frame(t) { return Math.max(this.at, Math.round(ok(t, 0) * S)); }
  pluck(m) {
    if (!tape || !(m.hz > 20) || !(m.s >= 0 && m.s < 5) || !(m.g > 0)) return; const f = this.frame(m.at); this.notes = this.notes.filter(q => q.s !== m.s || q.start < f); for (const q of this.notes) if (q.s === m.s) q.cut = Math.min(q.cut, f); this.notes.push(new Note(m, f, this.set.bright)); if (this.notes.length > 300) this.notes.shift();
  }
  process(_, [out]) {
    const x = out[0], n = x.length; this.at = Math.max(this.at, currentFrame); this.ring += (this.set.ring - this.ring) * 0.08; if (tape) this.notes = this.notes.filter(q => q.start >= this.at + n || q.run(x, n, this.at, this.ring)); this.at += n;
    if (++this.tick >= S / 128 / 30) { this.tick = 0; const seen = Array(5).fill(null); for (const q of this.notes) if (q.start <= this.at && (!seen[q.s] || q.start > seen[q.s].start)) seen[q.s] = q; this.port.postMessage(seen.map(q => (q ? [q.hz, q.top, (this.at - q.start) / S, q.n] : [0, 0, 9, 0]))); } return this.alive;
  }
}
registerProcessor('hb-banjo', Banjo);
