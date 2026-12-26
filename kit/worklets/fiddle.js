// FIDDLE (devices/fiddle.js decides what is played): one fiddler with one bow, from recordings (devices/recordings/fiddle.ogg, made by tools/hoedown-recordings.py). A new stroke of the bow starts with a real
// short stroke, and a real held note carries on from it; a slurred note only changes the finger. Where a held note is longer than its recording it goes back in it to a place where the wave fits, and fades across.
// The numbers in `take` are those of the sketches the author picked ("8" = SINGING, "9" = BOUNCING): after a change compare them again (lab/hoedown.js).
//
// In: { tape, rate, x, long: [[hz, start, length]], stroke } once per context · { set: { kind, vib } } · { on: { id, hz, at, loud, tie, cut, slide, open, brief } }
//     tie: same bow · cut: Hz of a note touched first · slide: half-tones it comes from · open: Hz of an open string that sounds along · brief: 1 = short, 0 = long, left out = nobody knows
//   { off: { id, at } } · { hand: 0..1 or null } how hard the player's own hand bows · { drop: id } forget what is lined up under that name · 'hush' · 'stop'
// Out: the fiddle, mono. 30 times a second { hz, amp, turns, open }
let tape = null;
const unit = v => Math.max(0, Math.min(1, v)), ok = (v, d) => (Number.isFinite(v) ? v : d), S = sampleRate;
class Layer {        // one piece of tape under the bow
  constructor(piece, hz, start, g, up, { slide = 0, vib = false, settle = false, whole = false, skip = 0 } = {}) {
    Object.assign(this, { own: piece[0], from: piece[1], long: piece[2], hz, start, g, up: up * S, slide, vib, settle, round: !whole, off: Infinity, tau: 1, env: 1, was: -1, mix: 0 }); this.pos = skip * this.long;
  }
  close(f, tau) { if (f < this.off) { this.off = f; this.fall = Math.exp(-1 / (tau * S)); } }
  read(p) { const i = Math.floor(p), f = p - i, a = this.from + i, x = tape.x; if (i < 1 || i + 2 >= this.long) return 0; const w = x[a - 1], v = x[a], y = x[a + 1], z = x[a + 2]; return (v + 0.5 * f * (y - w + f * (2 * w - 5 * v + 4 * y - z + f * (3 * (v - y) + z - w)))) / 32767; }
  // back to an earlier place where the wave runs the same way
  back() {
    const P = tape.rate / this.own, x = tape.x, a = this.from + Math.floor(this.pos), to = Math.max(P * 2, this.pos - this.long * (0.42 + 0.3 * Math.random())), n = Math.min(P * 3, 700) | 0; let best = -Infinity, at = to;
    for (let d = 0; d < P * 1.05; d++) { const b = this.from + Math.floor(to + d); let s = 0; for (let j = 0; j < n; j += 3) s += x[a + j] * x[b + j]; if (s > best) { best = s; at = Math.floor(to + d) + this.pos % 1; } }
    this.was = this.pos; this.pos = at; this.mix = 1;
  }
  run(out, n, at, vib) {
    if (this.start >= at + n) return true; const t = Math.max(0, at - this.start) / S, bend = (this.slide && t < 0.075 ? this.slide * (1 - t / 0.075) : 0) + (this.vib && t > 0.14 ? Math.sin(Math.PI * 2 * 5.4 * t) * vib * Math.min(1, (t - 0.14) / 0.35) / 100 : 0), step = this.hz / this.own * tape.rate / S * 2 ** (bend / 12), fade = 1 / (0.045 * S), late = 0.05 * tape.rate * step;
    if (this.round && this.was < 0 && this.pos > this.long - late * 1.3) this.back();
    for (let i = 0; i < n; i++) {
      const f = at + i; if (f < this.start) continue; let v = this.read(this.pos); if (this.was >= 0) { v += (this.read(this.was) - v) * this.mix; this.was += step; this.mix -= fade; if (this.mix <= 0) this.was = -1; }
      this.pos += step; const age = f - this.start; if (f >= this.off) this.env *= this.fall; out[i] += v * this.g * this.env * (age < this.up ? age / this.up : 1) * (this.settle && age > 0.1 * S ? 0.82 + 0.18 * Math.exp(-(age - 0.1 * S) / (0.12 * S)) : 1);
    }
    return this.env > 3e-4 && (this.round || this.pos < this.long);
  }
}
class Fiddle extends AudioWorkletProcessor {
  constructor({ processorOptions: o = {} }) {
    super(); this.set = { kind: 0, vib: 0.5, ...o.set }; this.vib = this.set.vib; this.q = []; this.layers = []; this.at = 0; this.turn = 0; this.id = null; this.held = false; this.hand = null; this.press = 1; this.top = 0; this.tick = 0; this.hz = 0; this.open = 0; this.alive = true;
    this.port.onmessage = ({ data: m }) => {
      if (m === 'stop') { this.alive = false; return; } if (m === 'hush') { this.q = []; this.id = null; this.held = false; for (const l of this.layers) l.close(this.at, 0.03); return; }
      if (m.tape) { const cut = l => l.map(([hz, a, b]) => [hz, Math.round(a * m.rate), Math.floor(b * m.rate)]); tape = { x: m.x, rate: m.rate, long: cut(m.long), stroke: cut(m.stroke) }; }
      if (m.set) for (const k in m.set) this.set[k] = ok(m.set[k], this.set[k]); if ('hand' in m) this.hand = m.hand; if (m.drop) this.q = this.q.filter(q => q.id !== m.drop);
      if (m.on) this.line({ ...m.on, on: true }); if (m.off) this.line(m.off);
    };
  }
  line(m) { m.frame = Math.max(this.at, Math.round(ok(m.at, 0) * S)); let i = this.q.length; while (i && this.q[i - 1].frame > m.frame) i--; this.q.splice(i, 0, m); }
  near(list, hz) { let d = Infinity; for (const q of list) d = Math.min(d, Math.abs(Math.log2(q[0] / hz))); const all = list.filter(q => Math.abs(Math.log2(q[0] / hz)) < d + 0.02); return all[this.turn % all.length]; }      // the nearest recording; of two takes, each in turn
  add(l) { this.layers.push(l); if (this.layers.length > 40) this.layers.shift(); return l; }
  held_(hz, g, at, up, o) { return this.add(new Layer(this.near(tape.long, hz), hz, at, g, up, { settle: true, skip: Math.random() * 0.2, ...o })); }
  stroke(hz, g, at, whole, o) { const l = this.add(new Layer(this.near(tape.stroke, hz), hz, at, g, 0.002, { whole: true, ...o })); if (!whole) l.close(at + 0.035 * S, 0.022); return l; }
  take(m) {
    const f = m.frame; if (!m.on) { if (m.id === this.id) { this.id = null; this.held = false; for (const l of this.layers) l.close(Math.max(f, l.start), 0.03); } return; }
    if (!tape || !(m.hz > 20)) return; const tie = m.tie && this.held, g = unit(ok(m.loud, 0.8)) ** 1.2 * 0.9, bounce = this.set.kind === 1, hz = m.hz; for (const l of this.layers) l.close(Math.max(f, l.start), tie ? 0.006 : 0.009); this.id = m.id; this.held = true; this.hz = hz; this.open = m.open || 0; if (!tie) this.turn++;
    const slide = tie ? 0 : m.slide || 0, cut = m.cut && !(bounce && m.brief) ? 0.038 : 0, at = f + cut * S; if (cut) this.held_(m.cut, g * 0.55, f, 0.006).close(at - 0.004 * S, 0.005);
    if (tie) { this.held_(hz, g * 0.85, at, 0.014, { vib: true }); if (m.open) this.held_(m.open, g * 0.36, at, 0.03); return; }
    // BOUNCING: a short note is one stroke that springs off the string. Is the note still there after a while, the held sound comes in under it
    if (bounce && m.brief !== 0) { this.stroke(hz, g * 0.74, at, true, { slide }); if (m.open) this.stroke(m.open, g * 0.34, at, true); if (!m.brief) { this.held_(hz, g * 0.9, at + 0.17 * S, 0.09, { vib: true }); if (m.open) this.held_(m.open, g * 0.4, at + 0.17 * S, 0.09); } return; }
    const up = cut ? 0.014 : bounce ? 0.06 : 0.045; this.stroke(hz, g * (cut ? 0.5 : 0.8), at, false, { slide }); this.held_(hz, g * 0.95, at, up, { slide, vib: true }); if (m.open) { this.held_(m.open, g * 0.42, at, up); this.stroke(m.open, g * 0.35, at, false); }
  }
  process(_, [out]) {
    const x = out[0], n = x.length; this.at = Math.max(this.at, currentFrame); this.vib += (this.set.vib - this.vib) * 0.06; while (this.q.length && this.q[0].frame < this.at + n) this.take(this.q.shift());
    if (tape) this.layers = this.layers.filter(l => l.run(x, n, this.at, this.vib * 22)); const want = this.hand == null ? 1 : this.hand, ease = 1 - Math.exp(-1 / (0.02 * S)); let top = 0;
    for (let i = 0; i < n; i++) { this.press += (want - this.press) * ease; const v = x[i] *= this.press; if (v > top) top = v; else if (-v > top) top = -v; } if (!Number.isFinite(top)) { x.fill(0); this.layers = []; this.press = 1; }
    this.top = Math.max(top, this.top * 0.96); this.at += n; if (++this.tick >= S / 128 / 30) { this.tick = 0; this.port.postMessage({ hz: this.hz, amp: this.top, turns: this.turn, open: this.held ? this.open : 0 }); } return this.alive;
  }
}
registerProcessor('hb-fiddle', Fiddle);
