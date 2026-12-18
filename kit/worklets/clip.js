// Plays a clip from memory with one playhead that can run at any speed, backwards too, loop, jump at an exact
// time, and follow a hand that drags it. Every jump is a short crossfade, so it never clicks. Messages in:
//   { clip: { l, r, rate }, pos }            a new clip (seconds everywhere else)
//   { set: { a, b, speed, play, tight } }    the loop from a to b; tight: the playhead must stay inside it
//   { jump, at, set?, soft?, near? }         at audio time `at` (set: the loop from then on); soft: not if it is already there (within near)
//   { scrub: position | null }               follow the hand / let go
// Out, about every 20 ms: { pos, t, speed }.
const FADE = 256, NEAR = 0.012;
class Clip extends AudioWorkletProcessor {
  constructor() {
    super();
    Object.assign(this, { c: null, pos: 0, old: 0, fade: 0, speed: 0, g: 0, scrub: null, live: true, n: 0, queue: [], s: { a: 0, b: 0, speed: 1, play: 0, tight: false } });
    this.port.onmessage = ({ data: m }) => {
      if (m === 'stop') { this.live = false; return; }
      if ('clip' in m) Object.assign(this, { c: m.clip, pos: (m.pos ?? 0) * (m.clip?.rate ?? 0), fade: 0, queue: [], scrub: null });
      if ('jump' in m) { this.queue.push(m); this.queue.sort((x, y) => x.at - y.at); } else if ('set' in m) Object.assign(this.s, m.set);
      if ('scrub' in m) { this.scrub = m.scrub; if (this.c && m.scrub != null && Math.abs(m.scrub - this.pos / this.c.rate) > 1) this.leap(m.scrub * this.c.rate); }      // far away: go there at once
    };
  }
  leap(to) { this.old = this.pos; this.fade = FADE; this.pos = to; }
  process(_, [[L, R]]) {
    const { c, s } = this;
    if (!c || !L) return this.live;
    const end = c.l.length - 1, per = c.rate / sampleRate;
    for (let i = 0; i < L.length; i++) {
      while (this.queue.length && this.queue[0].at <= currentTime + i / sampleRate) {
        const j = this.queue.shift(), to = j.jump * c.rate;
        if (j.set) Object.assign(s, j.set);
        if (!j.soft || Math.abs(to - this.pos) > (j.near ?? NEAR) * c.rate) this.leap(to);
      }
      const hand = this.scrub != null, want = hand ? Math.max(-8, Math.min(8, (this.scrub - this.pos / c.rate) / 0.05)) : s.play ? s.speed : 0;
      this.speed += (want - this.speed) * 0.002;
      this.g += ((hand || s.play ? Math.min(1, Math.abs(this.speed) * 12) : 0) - this.g) * 0.004;
      const step = this.speed * per, a = s.a * c.rate, b = Math.min(end, s.b * c.rate);
      this.pos += step;
      if (hand) this.pos = Math.max(0, Math.min(end, this.pos));
      else if (!this.fade) {
        if (step >= 0 ? this.pos >= b || (s.tight && this.pos < a - 64) : this.pos <= a || this.pos > b + 64) this.leap(step >= 0 ? a : b - 1);
      }
      let k = 1;
      if (this.fade) { this.old += step; k = 1 - this.fade / FADE; this.fade--; }
      for (let ch = 0; ch < 2; ch++) {
        const buf = ch ? c.r : c.l;
        let v = read(buf, this.pos, end) * k;
        if (k < 1) v += read(buf, this.old, end) * (1 - k);
        (ch ? R : L)[i] = v * this.g;
      }
    }
    if (++this.n % 8 === 0) this.port.postMessage({ pos: this.pos / c.rate, t: currentTime, speed: this.speed });
    return this.live;
  }
}
// the curve through four samples: smooth at any speed
function read(x, p, end) {
  if (p < 0 || p > end) return 0;
  const i = Math.floor(p), f = p - i, a = x[i > 0 ? i - 1 : 0], b = x[i], c = x[i < end ? i + 1 : end], d = x[i + 2 < end ? i + 2 : end];
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
}
registerProcessor('hb-clip', Clip);
