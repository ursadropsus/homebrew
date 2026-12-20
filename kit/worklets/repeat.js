// Plays a slice of what runs through it again and again. Times are in seconds on the context's clock.
//   message { at, size, length }   a new repeat: the slice starts at `at` (it may be up to 4 s ago) and lasts `size`.
//                                  It is heard live first, then repeated until at + length (null: until { end })
//   message { size } / { style }   change while it runs; the repeats stay on the grid that starts at `at`
//   message { end: t }             let go at t
// It reports every repeat as { t, size, n, from, rate, back, gain, peak } and { end: t }, for the screen and the light:
// from = where in time the slice was taken, peak = the loudest sample in it.
const KEEP = 4, TAKE = 3.4, IN = 8, OUT = 130, SWITCH = 60;      // s, s, then samples: fades that keep every cut free of clicks
const STYLES = ['steady', 'faster', 'slower', 'backwards'];

class Repeat extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    const k = (name, defaultValue, minValue, maxValue) => ({ name, defaultValue, minValue, maxValue, automationRate: 'k-rate' });
    return [k('pitch', 0, -12, 12), k('fade', 0, 0, 1), k('dry', 0, 0, 1)];
  }
  constructor() {
    super();
    const pair = s => [0, 1].map(() => new Float32Array(Math.ceil(sampleRate * s)));
    this.ring = pair(KEEP);
    this.spare = [pair(TAKE), pair(TAKE), pair(TAKE)];
    Object.assign(this, { takes: [], waiting: [], style: 'steady', dry: 0, at: -Infinity });
    this.port.onmessage = ({ data: m }) => {
      if (m === 'stop') this.dead = true;
      else if (m.style != null) this.style = STYLES[m.style];
      else if (m.end != null) { this.waiting = []; for (const k of this.takes) k.until = Math.min(k.until, Math.round(m.end * sampleRate)); }
      else if (m.at != null) this.waiting.push({ g: Math.round(m.at * sampleRate), size: m.size * sampleRate, span: m.span * sampleRate, until: m.length == null ? Infinity : Math.round((m.at + m.length) * sampleRate) });
      else if (m.size != null) for (const k of this.takes) if (!k.over) { k.size = m.size * sampleRate; k.next = this.after(k, this.at); }
    };
  }
  // how long the slice is at this point of the repeat
  part(k, at) {
    const third = Math.min(2, Math.floor(3 * (at - k.g) / k.span + 1e-6) % 3), step = this.style === 'faster' ? third : this.style === 'slower' ? 2 - third : 0;
    let d = k.size;
    for (let i = 0; i < step && d > 0.024 * sampleRate; i++) d /= 2;
    return Math.max(256, Math.min(d, this.ring[0].length * 0.8));
  }
  // the next place on the grid after frame f
  after(k, f) { const d = this.part(k, f); return k.g + Math.round((Math.floor((f - k.g + 1) / d) + 1) * d); }
  begin(w, now) {
    for (const k of this.takes) k.over = true;
    const buf = this.spare.find(b => !this.takes.some(k => k.buf === b));
    if (!buf) return;
    const k = { ...w, buf, have: 0, n: 0, w: 0, peak: 0, over: false }, len = this.ring[0].length;
    k.g = Math.max(k.g, now - len + 256);
    // what has already been heard of it
    for (let i = k.g; i < now && k.have < buf[0].length; i++, k.have++) for (const c of [0, 1]) { const v = buf[c][k.have] = this.ring[c][i % len]; k.peak = Math.max(k.peak, Math.abs(v)); }
    k.next = this.after(k, now);
    this.takes.push(k);
  }
  process([inp], [out], p) {
    if (this.dead) return false;
    const L = inp[0], R = inp[1] ?? L, N = out[0].length, len = this.ring[0].length, pitch = p.pitch[0], keep = 1 - 0.6 * p.fade[0], ease = 1 - Math.exp(-1 / (0.01 * sampleRate));
    // Chrome now and then gives two blocks in a row the same currentFrame and catches up in the next one. Taken at its
    // word, a repeat would begin in the future and read before its slice: NaN, which silences every filter after it for good
    this.at = Math.max(this.at + N, currentFrame);
    for (let s = 0; s < N; s++) {
      const now = this.at + s, l = L ? L[s] : 0, r = R ? R[s] : 0;
      for (let i = 0; i < this.waiting.length; i++) if (this.waiting[i].g <= now) this.begin(this.waiting.splice(i--, 1)[0], now);
      this.ring[0][now % len] = l; this.ring[1][now % len] = r;
      this.dry += (p.dry[0] - this.dry) * ease;
      let wet = 0, a = 0, b = 0;
      for (const k of this.takes) {
        if (!k.over && now >= k.until) { k.over = true; if (k.n) this.port.postMessage({ end: now / sampleRate }); }
        if (!k.over) {
          if (k.have < k.buf[0].length) { k.buf[0][k.have] = l; k.buf[1][k.have++] = r; k.peak = Math.max(k.peak, Math.abs(l), Math.abs(r)); }
          if (now >= k.next) {
            const d = this.part(k, now);
            Object.assign(k, { from: now, next: this.after(k, now), n: k.n + 1, d, rate: 2 ** (Math.max(-36, Math.min(24, pitch * (k.n + 1))) / 12), back: this.style === 'backwards', gain: keep ** k.n });
            k.next = Math.min(k.next, k.until);
            this.port.postMessage({ t: now / sampleRate, size: d / sampleRate, n: k.n, from: k.g / sampleRate, rate: k.rate, back: k.back, gain: k.gain, peak: k.peak });
          }
        }
        k.w = k.over || !k.n ? Math.max(0, k.w - 1 / SWITCH) : Math.min(1, k.w + 1 / SWITCH);
        if (!k.n) continue;
        wet += k.w;
        // x: how far into this repeat; it ends where the slice ends, or just before the next one
        const x = now - k.from, gone = x * k.rate, left = Math.min(k.d / k.rate, k.next - k.from) - x;
        if (left <= 0 || gone >= k.have - 2) continue;
        const at = k.back ? Math.max(0, Math.min(k.have - 2, k.d - 1) - gone) : gone, i = Math.floor(at), f = at - i, g = (k.over ? k.w : 1) * k.gain * Math.min(1, (x + 1) / IN, left / OUT);
        a += g * (k.buf[0][i] * (1 - f) + k.buf[0][i + 1] * f);
        b += g * (k.buf[1][i] * (1 - f) + k.buf[1][i + 1] * f);
      }
      const live = 1 - Math.min(1, wet) * (1 - this.dry);
      out[0][s] = l * live + a;
      if (out[1]) out[1][s] = r * live + b;
    }
    if (this.takes.length) this.takes = this.takes.filter(k => !k.over || (k.n && k.w > 0));
    return true;
  }
}
registerProcessor('hb-repeat', Repeat);
