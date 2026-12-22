// TREMOLO's volume, worked out per sample. Messages: the knobs, and { s, t, dur } = 16th note s is heard at time t and lasts dur.
const TAU = Math.PI * 2, hash = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const bump = (x, w) => (x < 0 || x > w ? 0 : Math.sin(Math.PI * x / w) ** 2);
// how loud (0..1) at place x (0..1) of turn n; same order as SHAPES in devices/tremolo.js
const SHAPES = [
  x => 0.5 + 0.5 * Math.cos(TAU * x),
  x => (x < 0.5 ? 1 : 0),
  x => (1 - x) ** 1.4,
  x => x ** 1.4,
  x => Math.max(bump(x, 0.28), 0.75 * bump(x - 0.26, 0.28)),
  (x, n) => hash(n),
];
class Trem extends AudioWorkletProcessor {
  constructor() {
    super();
    Object.assign(this, { k: { on: 1, sync: 1, rate: 5, turn: 2, depth: 0, shape: 0, width: 0, keep: 0 }, beat: null, free: 0, at: 0, depth: 0, keep: 0, width: 0, g: [1, 1], low: [0, 0], n: 0 });
    this.port.onmessage = ({ data: m }) => {
      if (m === 'stop') { this.dead = true; return; }
      if (m.s != null) { if (Number.isFinite(m.t) && m.dur > 0) this.beat = m; return; }
      for (const [q, v] of Object.entries(m)) if (Number.isFinite(v)) this.k[q] = v;
    };
  }
  process([inp], [out]) {
    if (this.dead) return false;
    // Chrome sometimes repeats currentFrame for a block and then catches up: count along
    this.at = Math.max(this.at, currentFrame);
    const { k, g, low } = this, f = SHAPES[k.shape] ?? SHAPES[0], N = out[0].length, soft = 1 - Math.exp(-1 / (0.0015 * sampleRate)), slow = 1 - Math.exp(-1 / (0.03 * sampleRate)), lp = 1 - Math.exp(-TAU * 190 / sampleRate);
    const b = k.sync ? this.beat : null, go = k.rate / sampleRate; let turn = 0;
    for (let i = 0; i < N; i++) {
      this.depth += ((k.on ? k.depth : 0) - this.depth) * slow; this.keep += (k.keep - this.keep) * slow; this.width += (k.width - this.width) * slow;
      this.free += go;
      turn = b ? (b.s + ((this.at + i) / sampleRate - b.t) / b.dur) / k.turn : this.free;
      const more = 1 / (1 - 0.3 * this.depth);              // what the dips take away, partly given back
      for (let c = 0; c < 2; c++) {
        const at = turn + c * 0.5 * this.width, n = Math.floor(at), want = (1 - this.depth * (1 - f(at - n, n))) * more;
        g[c] += (want - g[c]) * soft;
        const x = (inp[c] ?? inp[0])?.[i] || 0;
        low[c] += (x - low[c]) * lp; if (!(Math.abs(low[c]) < 1e6)) low[c] = 0;
        const l = low[c] * this.keep;
        if (out[c]) out[c][i] = (x - l) * g[c] + l;
      }
    }
    this.at += N;
    if (++this.n % 6 === 0) this.port.postMessage({ l: g[0], r: g[1], turn: turn - Math.floor(turn) });
    return true;
  }
}
registerProcessor('hb-trem', Trem);
