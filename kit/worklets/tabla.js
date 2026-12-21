// TABLA's sound: two drums struck live. Each stroke rings a few modes of its drum (a decaying sine each) and starts with a short
// click of noise. The dayan (the small drum, tuned to Sa) has modes nearly at whole multiples of its pitch, which is why a tabla
// has a clear note; the bayan (the big one) is low and less tuned, and its open stroke can be bent up by the heel of the hand.
// A dry stroke on a drum stops what that drum was ringing; any new stroke on a drum shortens what it was ringing.
// Made with processorOptions { set, hits (for measuring offline, where messages come too late) }.
// Messages: { set: { sa (Hz of the dayan), bend 0..1, tone 0..1 } } · { hit: { bol: ['na', 'ge'...], at (context time, s), loud 0..1 } } · 'hush' · 'stop'
// It reports about 30 times a second: { dayan, bayan } (how strongly each rings), for the picture.
const TAU = 2 * Math.PI;
const knee = x => (x > 0.6 ? 0.6 + 0.4 * Math.tanh((x - 0.6) / 0.4) : x < -0.6 ? -0.6 - 0.4 * Math.tanh((-x - 0.6) / 0.4) : x);     // smooth above 0.6, never past 1

// stroke: drum, modes [ratio, amp, seconds to fade 60 dB], click [amp, seconds, brightness 0..1], dry = stops the drum's ringing
const STROKES = {
  na:  { drum: 0, modes: [[1, 0.45, 0.9], [2, 1, 0.75], [3, 0.7, 0.5], [4, 0.45, 0.36], [5, 0.3, 0.26], [6.28, 0.14, 0.12]], click: [0.35, 0.004, 0.9] },
  tin: { drum: 0, modes: [[1, 1, 1.25], [2, 0.6, 0.8], [3, 0.35, 0.5], [4, 0.2, 0.32]], click: [0.18, 0.004, 0.6] },
  tun: { drum: 0, modes: [[1, 1, 1.7], [2, 0.22, 0.7], [3, 0.07, 0.4]], click: [0.12, 0.006, 0.3] },
  ta:  { drum: 0, modes: [[1, 0.4, 0.16], [2, 0.9, 0.14], [3, 0.6, 0.1], [4, 0.35, 0.08], [5.3, 0.2, 0.05]], click: [0.4, 0.004, 0.9], dry: true },
  te:  { drum: 0, modes: [[1, 0.35, 0.06], [2.37, 0.3, 0.045], [3.71, 0.22, 0.035]], click: [0.95, 0.007, 0.7], dry: true },
  re:  { drum: 0, modes: [[1, 0.25, 0.05], [2.37, 0.2, 0.04], [3.71, 0.15, 0.03]], click: [0.6, 0.006, 0.6], dry: true },
  ge:  { drum: 1, modes: [[1, 2.1, 0.95], [1.53, 0.6, 0.45], [2.06, 0.32, 0.32], [2.62, 0.15, 0.2]], click: [0.5, 0.008, 0.15], bends: true },
  ke:  { drum: 1, modes: [[1, 0.8, 0.07], [1.53, 0.3, 0.05]], click: [1.3, 0.03, 0.22], dry: true },
};

class Tabla extends AudioWorkletProcessor {
  constructor({ processorOptions = {} } = {}) {
    super();
    this.k = { sa: 220, bend: 0.5, tone: 0.5 };
    this.v = []; this.q = []; this.at = 0; this.seed = 5; this.tell = 0; this.ring = [0, 0];
    this.port.onmessage = ({ data }) => {
      if (data === 'stop') this.dead = true;
      else if (data === 'hush') { this.q = []; for (const v of this.v) v.cut = true; }
      else if (data.set) Object.assign(this.k, data.set);
      else if (data.hit) this.queue(data.hit);
    };
    if (processorOptions.set) Object.assign(this.k, processorOptions.set);
    for (const m of processorOptions.hits ?? []) this.queue(m);
  }
  queue(m) { this.q.push({ ...m, frame: m.at * sampleRate }); this.q.sort((a, b) => a.frame - b.frame); }
  noise() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }
  strike(name, loud) {
    const S = STROKES[name]; if (!S) return;
    const k = this.k, base = S.drum ? k.sa / 3 : k.sa, bright = 0.45 + 1.1 * k.tone;
    for (const v of this.v) if (v.drum === S.drum) v.fade = S.dry ? 0.996 : 0.99985;      // the hand: dry strokes stop it, others shorten it
    const modes = S.modes.map(([r, a, t60], i) => ({
      w: TAU * base * r / sampleRate, a: a * loud * bright ** Math.min(3, i) / (1 + i * 0.15), d: 10 ** (-3 / (t60 * (0.85 + 0.3 * loud) * sampleRate)), ph: this.noise() * 0.3,
    }));
    const [ca, cs, cb] = S.click;
    this.v.push({ drum: S.drum, modes, base, bends: S.bends && k.bend > 0, t: 0, fade: 1, gain: 1,
      click: ca * loud * (0.5 + 0.7 * k.tone), cd: Math.exp(-1 / (cs * sampleRate)), cl: Math.min(0.95, 0.06 + cb * 0.8 * (0.6 + 0.6 * k.tone)), lp: 0 });
  }
  process(_, [out]) {
    if (this.dead) return false;
    const L = out[0], R = out[1] ?? out[0], n = L.length;
    this.at = Math.max(this.at + n, currentFrame);                  // where this block starts (frames counted here: see CLAUDE.md)
    const start = this.at - n, bend = this.k.bend;
    for (let f = 0; f < n; f++) {
      while (this.q.length && this.q[0].frame <= start + f) {
        const m = this.q.shift(), loud = Math.max(0.05, Math.min(1.2, m.loud ?? 1));
        for (const b of m.bol) this.strike(b, loud);
      }
      let d = 0, b = 0;
      for (const v of this.v) {
        let y = 0;
        // the heel of the hand pressing into the bayan: its pitch rises over a tenth of a second, by up to a fifth
        const glide = v.bends ? 1 + bend * 0.42 * (1 - Math.exp(-v.t / (0.09 * sampleRate))) : 1;
        for (const m of v.modes) { m.ph += m.w * glide; y += Math.sin(m.ph) * m.a; m.a *= m.d; }
        if (v.click > 1e-4) { v.lp += (this.noise() - v.lp) * v.cl; y += v.lp * v.click; v.click *= v.cd; }
        v.gain *= v.fade; if (v.cut) v.gain *= 0.995;
        y *= v.gain; v.t++;
        if (v.drum) b += y; else d += y;
      }
      // dayan a little to one side, bayan to the other; a soft limit for very dense runs
      const l = (d * 0.62 + b * 0.38) * 0.3, r = (d * 0.38 + b * 0.62) * 0.3;
      L[f] = knee(l); R[f] = knee(r);
      const ad = Math.abs(d), ab = Math.abs(b);
      this.ring[0] += (ad - this.ring[0]) * (ad > this.ring[0] ? 0.02 : 0.0006); this.ring[1] += (ab - this.ring[1]) * (ab > this.ring[1] ? 0.02 : 0.0006);
    }
    for (const m of this.v) for (const x of m.modes) if (x.ph > 1e6) x.ph %= TAU;
    // forget voices that have died away
    if (this.v.length) this.v = this.v.filter(v => v.gain > 1e-4 && (v.click > 1e-4 || v.modes.some(m => Math.abs(m.a) > 1e-5)));
    if ((this.tell += n) >= sampleRate / 30) { this.tell = 0; this.port.postMessage({ dayan: this.ring[0], bayan: this.ring[1] }); }
    return true;
  }
}
registerProcessor('hb-tabla', Tabla);
