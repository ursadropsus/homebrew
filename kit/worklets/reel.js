// TAPE PLAYER's transport (devices/cassette.js): a tape under a head, pulled by a motor or by a hand on the reel. Everything about it is speed:
// it winds up and runs down like a motor, sounds as high as it is fast, and is silent when it stands still.
// In: { tape: Int16Array | null, rate, n, at } · { set: { play, speed (below 0 = backwards), loop, grid, a, b (s), wobble, hush, tone } }
//   scratch: 1 = a cable turns the direction: a hand on the record, quick, and only on the mark
//   · { round: t }  from the start of the mark again at this audio time (IN TIME) · { hand: s | null } · { jump: s } · 'stop'
// Out, about 60 times a second: { pos, speed, level, t, n } and { ended }.
const S = { play: 0, speed: 1, loop: 0, grid: 0, scratch: 0, a: 0, b: 0, wobble: 0, hush: 0, tone: 1 }, FADE = Math.round(sampleRate * 0.008);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
class Reel extends AudioWorkletProcessor {
  constructor() {
    super();
    this.s = { ...S }; this.x = null; this.rate = 32000; this.pos = 0; this.v = 0; this.old = 0; this.fade = 0; this.hand = null; this.g = 0; this.rounds = []; this.waits = false;
    this.at = 0; this.count = 0; this.level = 0; this.w = 0; this.env = 0; this.gate = 1; this.lp1 = this.lp2 = this.hp = 0; this.n = 0; this.k = { wobble: 0, hush: 0, tone: 1 };
    this.port.onmessage = ({ data: m }) => {
      if (m === 'stop') { this.dead = true; return; }
      if ('tape' in m) { this.x = m.tape; this.n = m.n; if (m.tape) { this.rate = m.rate; this.pos = (m.at ?? 0) * m.rate; } this.v = 0; this.g = 0; this.fade = 0; this.waits = false; this.hand = null; this.rounds.length = 0; return; }
      if (m.set) {
        const was = this.s.play; for (const [k, v] of Object.entries(m.set)) if (Number.isFinite(v)) this.s[k] = v;
        if (!this.s.loop || !this.s.grid) this.waits = false;
        if (!this.s.play) { this.rounds.length = 0; this.waits = false; } else if (!was && this.x) { const end = this.x.length - 1; if (this.s.speed > 0 && this.pos > end - 200) this.leap(0); else if (this.s.speed < 0 && this.pos < 200) this.leap(end); }
      }
      if (m.round != null) this.rounds.push(m.round);
      if ('hand' in m) this.hand = m.hand;
      if (m.jump != null && this.x) { this.waits = false; this.leap(m.jump * this.rate); }
    };
  }
  leap(to) { this.old = this.pos; this.fade = FADE; this.pos = clamp(to, 0, this.x.length - 1); }
  // the tape at p, `wide` samples of it at once when it runs fast (or it would whistle)
  read(p, wide) {
    const { x } = this, end = x.length - 1; let sum = 0; const n = wide > 1.4 ? Math.min(48, Math.ceil(wide)) : 1;
    if (n === 1) { const i = Math.floor(p), f = p - i; if (i < 0 || i >= end) return 0; const a = x[i ? i - 1 : 0], b = x[i], c = x[i + 1], d = x[i + 2 <= end ? i + 2 : end]; return (b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))) / 32768; }
    for (let k = 0; k < n; k++) { const q = p + (k / n - 0.5) * wide, i = Math.floor(q), f = q - i; if (i >= 0 && i < end) sum += x[i] + f * (x[i + 1] - x[i]); }
    return sum / n / 32768;
  }
  process(_, [[out]]) {
    if (this.dead) return false;
    this.at = Math.max(this.at, currentFrame);                 // Chrome sometimes repeats currentFrame, then catches up
    const { s, k, x } = this, N = out.length;
    if (!x) { this.at += N; return true; }
    const per = this.rate / sampleRate, end = x.length - 1, a = s.a * this.rate, b = Math.min(s.b * this.rate, end), dir = s.speed < 0 ? -1 : 1, round = s.loop && b - a > 100;
    const slow = 1 - Math.exp(-1 / (0.03 * sampleRate)), up = 1 - Math.exp(-1 / (0.055 * sampleRate)), down = 1 - Math.exp(-1 / (0.11 * sampleRate)), flick = 1 - Math.exp(-1 / (0.02 * sampleRate)), grip = 1 - Math.exp(-1 / (0.007 * sampleRate)), quick = 1 - Math.exp(-1 / (0.004 * sampleRate)), rest = 1 - Math.exp(-1 / (0.12 * sampleRate));
    for (let i = 0; i < N; i++) {
      for (const q of ['wobble', 'hush', 'tone']) k[q] += (s[q] - k[q]) * slow;
      if (this.rounds.length && this.rounds[0] * sampleRate <= this.at + i) { this.rounds.shift(); if (round && s.play) { this.waits = false; this.leap(dir > 0 || s.scratch ? a : b); } }
      const held = this.hand != null; this.w += 1 / sampleRate;
      const w = this.w, sway = 1 + k.wobble * (0.03 * Math.sin(w * 4.1) + 0.022 * Math.sin(w * 1.37 + 1) + 0.011 * Math.sin(w * 47) * (0.6 + 0.4 * Math.sin(w * 0.9)));
      const stuck = s.scratch && round && (dir > 0 ? this.pos >= b : this.pos <= a);      // the hand stays on the marked bit of the record, and waits at its end until it's pulled the other way
      const want = held ? clamp((this.hand * this.rate - this.pos) / (0.045 * this.rate), -24, 24) : s.play && !this.waits && !stuck ? s.speed * sway : 0;
      this.v += (want - this.v) * (held ? grip : s.scratch ? flick : want ? up : down);
      if (!held && !want && Math.abs(this.v) < 0.002) this.v = 0;
      const go = this.v * per; this.pos += go;
      if (this.pos < 0 || this.pos > end) {                    // the end of the tape
        this.pos = clamp(this.pos, 0, end); this.v = 0;
        if (!held && s.play && !round && (dir > 0) === (this.pos > 0)) { s.play = 0; this.port.postMessage({ ended: true }); }
      }
      if (round && !s.scratch && !held && s.play && !this.waits && !this.fade && (dir > 0 ? this.pos >= b : this.pos <= a)) { if (s.grid) this.waits = true; else this.leap(dir > 0 ? a : b); }
      const fast = Math.abs(this.v), wide = fast * per;
      let y = fast ? this.read(this.pos, wide) : 0;
      if (this.fade) { this.old += go; const f = this.fade-- / FADE; y = y * (1 - f) + this.read(this.old, wide) * f; }
      const loud = this.waits ? 0 : Math.min(1, fast * 3) * (fast > 2.5 ? 2.5 / fast : 1);
      this.g += (loud - this.g) * quick; y *= this.g;
      // HUSH: the crackle between the words goes down
      this.hp += (y - this.hp) * 0.02; const h = Math.abs(y - this.hp); this.env += (h - this.env) * (h > this.env ? 0.01 : 0.0004);
      const line = 0.012 + k.hush * 0.05, open = this.env > line ? 1 : (this.env / line) ** 2; this.gate += (open - this.gate) * (open > this.gate ? quick : rest);
      y *= 1 - k.hush * (1 - this.gate);
      const c = 1 - Math.exp(-6.2832 * 500 * 32 ** k.tone / sampleRate); this.lp1 += (y - this.lp1) * c; this.lp2 += (this.lp1 - this.lp2) * c;
      out[i] = y + (this.lp2 - y) * Math.min(1, (1 - k.tone) * 12);
      if (h > this.level) this.level = h;
    }
    if (!Number.isFinite(out[N - 1] + this.v + this.pos)) { this.pos = 0; this.v = this.g = this.env = this.hp = this.lp1 = this.lp2 = 0; this.gate = 1; out.fill(0); }
    this.at += N;
    if (++this.count % 6 === 0) { this.port.postMessage({ pos: this.pos / this.rate, speed: this.v, level: this.level, t: currentTime, n: this.n }); this.level *= 0.6; }
    return true;
  }
}
registerProcessor('hb-reel', Reel);
