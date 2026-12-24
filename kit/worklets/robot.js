// ROBOT VOICE's sound: a bass with a mouth. Two layers on one phase, so they never cancel each other out:
//   the sub     a plain sine on the note. It is never filtered, chopped or distorted
//   the mouth   saws whose every second pulse can be taken away (SPLIT: the voice drops an octave under itself, as in throat singing), through a mouth, then GRIT.
//               THROAT and WORDS: three resonances side by side. DRIP: one wet filter, with drops that chirp out of it
// The mouth's resonances hang on springs: WET lets them overshoot and wobble into place. `morph` (VOICE / RHYTHM): 0 = one held voice, 1 = the same mouth
// snapping open and shut on the 16ths. WAH: a round movement of the whole mouth, counted from the rack's steps.
// WAIT: the sub goes, the mouth climbs two octaves into a small room; `drop` = when everything falls back, with a whistle diving into that moment.
// Messages: { set } · { on: { hz, at, loud, tie } } · { off: { at } } · { beat: { s, at, dur } } · { say: { at, F, av, no, hiss, tr } } (the mouth's next shape; no = how
// much breath, hiss = its colour in Hz) · { wait: true } · { drop: at, or null = not yet } · 'hush' · 'stop'. All times are context time in s.
// Made with processorOptions { set, todo: [messages] } (offline, messages come too late). Reports about 30 times a second, for the picture.
const TAU = 2 * Math.PI, PLAIN = 0.72, HITS = [1, 0, 0.55, 0.9, 0, 0.5, 1, 0.35, 0.8, 0, 1, 0.4, 0, 0.85, 0.5, 0.7];
const TRIM = [1.35, 1.35, 0.85];      // measured: all three mouths equally loud
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), blep = (p, d) => { if (p < d) { p /= d; return p + p - p * p - 1; } if (p > 1 - d) { p = (p - 1) / d; return p * p + p + p + 1; } return 0; };
const saw = (p, d) => 1 - 2 * p + blep(p, d);      // falls, so it leaves 0 the way the sub does
class Two {      // a two-pole filter; aim() may be called while it runs
  constructor() { this.a = this.b = this.lp = this.bp = this.hp = 0; this.aim(500, 1); }
  aim(f, q) { const g = Math.tan(Math.PI * clamp(f, 20, sampleRate * 0.42) / sampleRate); this.g = g; this.k = 1 / q; this.h = 1 / (1 + g * (g + this.k)); }
  run(x) { const v1 = this.h * (this.a + this.g * (x - this.b)), v2 = this.b + this.g * v1; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; this.lp = v2; this.bp = v1 * this.k; this.hp = x - this.k * v1 - v2; }
}

class Robot extends AudioWorkletProcessor {
  constructor({ processorOptions = {} } = {}) {
    super();
    this.k = { mouth: 0, morph: 0, wet: 0.6, split: 0.7, wah: 0, grit: 0.4, sub: 0.6, slide: 0.03 }; this.s = { morph: 0, wet: 0.6, split: 0.7, grit: 0.4, sub: 0.6, wah: 0 };
    this.q = []; this.at = 0; this.seed = 7; this.tell = 0; this.hits = 0; this.kind = 0; this.mix = 1;
    this.hz = this.goal = 41.2; this.gl = 1; this.ph = 0; this.p2 = 0.3; this.p3 = 0.6; this.gate = false; this.full = 1; this.fullS = 1; this.env = 0; this.subEnv = 0;
    this.F = [450, 820, 2500]; this.V = [0, 0, 0]; this.want = { F: [450, 820, 2500], av: 1, no: 0, hiss: 4000 }; this.av = 1; this.no = 0;
    this.beat = { s: 0, frame: 0, dur: 0.15 * sampleRate }; this.since = 1e9; this.hit = 0; this.amp = 1;
    this.waiting = false; this.w = 0; this.rise = 0; this.dropAt = null; this.dive = 0; this.wet = 0;
    this.f = Array.from({ length: 5 }, () => new Two()); this.hp = new Two(); this.lp = new Two(); this.lp.aim(6800, 0.7); this.hiss = new Two();
    const n = Math.round(sampleRate * 0.3); this.d1 = new Float32Array(n); this.d2 = new Float32Array(n); this.dw = 0;
    this.port.onmessage = ({ data }) => this.take(data);
    if (processorOptions.set) { Object.assign(this.k, processorOptions.set); this.kind = this.k.mouth; for (const n in this.s) if (n in this.k) this.s[n] = this.k[n]; }
    for (const m of processorOptions.todo ?? []) this.take(m);
  }
  take(m) {
    if (m === 'stop') { this.dead = true; return; }
    if (m === 'hush') { this.q = []; this.gate = false; this.waiting = false; this.dropAt = null; return; }
    if (m.set) { Object.assign(this.k, m.set); return; }
    if ('wait' in m) { if (m.at != null) this.queue('wait', m); else this.waiting = true; return; }
    if ('drop' in m) { this.dropAt = m.drop === null ? null : m.drop * sampleRate; return; }
    for (const what of ['off', 'on', 'beat', 'say']) if (m[what]) this.queue(what, m[what]);
  }
  queue(what, m) { this.q.push({ ...m, what, frame: m.at * sampleRate }); this.q.sort((a, b) => a.frame - b.frame || (b.what === 'off') - (a.what === 'off')); if (this.q.length > 400) this.q.splice(0, 100); }
  due(m) {
    if (m.what === 'off') this.gate = false;
    else if (m.what === 'beat') { this.beat = m; const h = HITS[((m.s % 16) + 16) % 16]; if (h) { this.since = 0; this.hit = h; this.hits++; } }
    else if (m.what === 'say') this.want = m;
    else if (m.what === 'wait') this.waiting = true;
    else {
      const goal = clamp(m.hz, 16, 1200), tied = m.tie && this.gate; if (tied && Math.abs(Math.log2(goal / this.goal)) < 0.0005) return;
      this.goal = goal; this.gl = tied || this.env > 0.05 ? 1 - Math.exp(-1 / (Math.max(0.004, this.k.slide * 0.35) * sampleRate)) : 1; this.gate = true; this.full = clamp((m.loud ?? PLAIN) / PLAIN, 0.1, 1.39);
      if (!tied) { this.since = 0; this.hit = 1; this.hits++; if (this.env < 0.002) { this.ph = 0; this.p2 = 0.3; this.p3 = 0.6; } }
    }
  }
  noise() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 2147483648 - 1; }

  process(_, [out]) {
    if (this.dead) return false;
    const O = out[0], P = out[1] ?? out[0], n = O.length, { k, s, f: bank } = this, sr = sampleRate;
    this.at = Math.max(this.at + n, currentFrame); const first = this.at - n, glide = 1 - Math.exp(-n / (0.02 * sr));
    for (const id of ['morph', 'wet', 'split', 'grit', 'sub']) s[id] += (k[id] - s[id]) * glide;
    s.wah += ((k.wah ? 1 : 0) - s.wah) * (1 - Math.exp(-n / (0.05 * sr)));
    const ease = t => 1 - Math.exp(-1 / (t * sr)), up = ease(0.003), down = ease(0.02), quick = ease(0.0012), slow = ease(0.05), leap = ease(0.01), dry = ease(0.03), mo = s.morph, drive = 0.8 + 9 * s.grit * s.grit + 2.2 * s.grit, tame = 0.76 / Math.pow(drive, 0.6);
    const hang = 0.045 + 0.12 * (1 - mo), fall = Math.exp(-1 / (hang * sr)); let decay = Math.exp(-this.since / (hang * sr)), jaw = 0;
    for (let i = 0; i < n; i++) {
      const now = first + i; while (this.q.length && this.q[0].frame <= now) { this.due(this.q.shift()); decay = Math.exp(-this.since / (hang * sr)); }
      if (this.dropAt !== null && now >= this.dropAt) { this.dropAt = null; this.waiting = false; this.w = 0; this.rise = 0; this.hz = this.goal; this.ph = 0; this.since = 0; this.hit = 1; this.hits++; decay = 1; }      // everything at once
      // another mouth: shut, change, open again (12 ms)
      if (this.kind !== k.mouth) { this.mix -= 1 / (0.006 * sr); if (this.mix <= 0) { this.mix = 0; this.kind = k.mouth; } } else if (this.mix < 1) this.mix = Math.min(1, this.mix + 1 / (0.006 * sr));
      const drip = this.kind === 2; this.w += ((this.waiting ? 1 : 0) - this.w) * (this.waiting ? leap : up); const w = this.w; if (this.waiting) this.rise = Math.min(1, this.rise + 1 / (4.8 * sr));
      const goal = this.goal * (this.waiting ? 4 : 1); this.hz += (goal - this.hz) * (this.waiting ? slow : this.gl); this.env += ((this.gate ? 1 : 0) - this.env) * (this.gate ? up : down); this.fullS += (this.full - this.fullS) * up;
      const d = Math.min(0.2, this.hz / sr); this.ph += d; if (this.ph >= 1) this.ph -= 1; this.p2 += d * 2.008; if (this.p2 >= 1) this.p2 -= 1; this.p3 += d * 1.9914; if (this.p3 >= 1) this.p3 -= 1;
      let q = this.ph + 0.5; if (q >= 1) q -= 1; const split = s.split * (1 - 0.8 * w * (1 - this.rise)), src = saw(this.ph, d) + (1 - split) * saw(q, d) + 0.3 * (saw(this.p2, 2 * d) + saw(this.p3, 2 * d));
      // where the mouth is
      if ((i & 15) === 0) {
        const dt = 16 / sr, wob = this.kind === 1 ? TAU * (13 - 6 * s.wet) : TAU * (7.5 - 3.2 * s.wet), damp = this.kind === 1 ? 1 - 0.6 * s.wet : 0.95 - 0.8 * s.wet, W = this.want.F; for (let j = 0; j < 3; j++) { this.V[j] += (wob * wob * Math.log2(W[j] / this.F[j]) - 2 * damp * wob * this.V[j]) * dt; this.F[j] = clamp(this.F[j] * 2 ** (this.V[j] * dt), 180, 6500); }
        const b = this.beat, at = b.s + (now - b.frame) / (b.dur * sr || 1), x = this.since / sr, hits = this.hit > 0 ? 1.7 * Math.exp(-x / 0.028) - 0.25 : -0.25, wah = k.wah ? 1.25 * (1 - Math.cos(TAU * at / k.wah)) - 1.1 : 0;
        const move = 2 ** (mo * hits + s.wah * wah), Q = 6 + 7 * s.wet, F = this.F;
        if (drip) {      // drops: on some of the 8ths, more of them the wetter it is
          const pair = Math.floor(at / 2), hash = Math.abs(Math.sin(pair * 91.7 + 4.3) * 24634.6) % 1, u = (at / 2 - pair) * 2 * b.dur, chirp = hash < 0.25 + 0.6 * s.wet ? 2 ** (1.5 * Math.min(1, u / 0.11)) * Math.exp(-u * 9) : 0, swoop = 1 + 1.2 * w * Math.sin(TAU * at / 11);
          const c = clamp(F[1] * 0.62 * swoop * (1 + 1.5 * s.wet * chirp * (1 - mo)) * move, 150, 5400); bank[0].aim(c, 5 + 18 * s.wet); bank[1].aim(c * 1.02, 4 + 8 * s.wet);
        } else for (let j = 0; j < 3; j++) bank[j].aim(F[j] * (1 + 0.25 * w) * (j === 2 ? Math.sqrt(move) : move), Q * [0.9, 1.1, 0.95][j]);
        bank[3].aim(360, 0.8); this.hp.aim(90 + 220 * w, 0.7); this.hiss.aim(this.want.hiss || 4000, 1.6); this.move = move;
      }
      this.av += (this.want.av - this.av) * quick * 0.25; this.no += (this.want.no - this.no) * quick; const sigh = this.no > 0.001 ? this.noise() * this.no : 0;
      let y; if (drip) { bank[0].run(Math.tanh(src * 1.1)); bank[1].run(src); y = bank[0].lp * 0.5 + bank[1].bp * 1.3; }
      else { const x = src * this.av + sigh * 0.35; bank[0].run(x); bank[1].run(x); bank[2].run(x); bank[3].run(x); y = 1.5 * (bank[0].bp + 0.9 * bank[1].bp + 0.42 * bank[2].bp) + 0.2 * bank[3].lp; }
      y = Math.tanh(y * drive) * tame * TRIM[this.kind]; if (sigh) { this.hiss.run(sigh); y += this.hiss.bp * 0.5; }
      const a = 1 - mo + mo * this.hit * decay * 3; this.amp += (a - this.amp) * quick; decay *= fall; this.since++;
      this.hp.run(y); this.lp.run(this.hp.hp); y = this.lp.lp * this.env * this.fullS * this.amp * this.mix * (1 + w * (0.25 + 0.55 * this.rise));
      // the whistle that falls into the drop: it ends on an overtone of the note
      let dive = 0; if (this.dropAt !== null) { const x = 1 - (this.dropAt - now) / (0.3 * sr); if (x > 0) { let end = this.goal * 16; while (end > 1200) end /= 2; while (end < 600) end *= 2; this.dive = (this.dive + end * 2 ** (2.1 * (1 - x)) / sr) % 1; dive = 0.22 * Math.tanh(1.6 * Math.sin(TAU * this.dive)) * Math.min(1, x * 5) * Math.min(1, (1 - x) * 30) * Math.min(1, this.w * 2); } }
      // a small room, only while waiting: the drop is dry
      const D = this.d1.length, e1 = this.d1[(this.dw + D - Math.round(0.1875 * sr)) % D], e2 = this.d2[(this.dw + D - Math.round(0.281 * sr)) % D], keep = this.waiting ? 0.45 : 0.1; this.d1[this.dw] = y * w * 0.55 + e2 * keep; this.d2[this.dw] = y * w * 0.33 + e1 * keep; this.dw = (this.dw + 1) % D; this.wet += ((this.waiting ? 0.6 : 0) - this.wet) * (this.waiting ? slow : dry);
      this.subEnv += ((this.gate && !this.waiting ? 1 : 0) - this.subEnv) * (this.gate && !this.waiting ? up : down); const low = 0.66 * s.sub * this.subEnv * this.fullS * Math.tanh(1.25 * Math.sin(TAU * this.ph));
      let l = y + low + dive + e1 * this.wet, r = y + low + dive + e2 * this.wet;
      if (!(l === l && r === r)) { l = r = 0; for (const x of [...bank, this.hp, this.lp, this.hiss]) x.a = x.b = 0; this.d1.fill(0); this.d2.fill(0); this.F = [450, 820, 2500]; this.V = [0, 0, 0]; }
      O[i] = Math.abs(l) > 0.7 ? Math.sign(l) * (0.7 + 0.3 * Math.tanh((Math.abs(l) - 0.7) / 0.3)) : l; if (P !== O) P[i] = Math.abs(r) > 0.7 ? Math.sign(r) * (0.7 + 0.3 * Math.tanh((Math.abs(r) - 0.7) / 0.3)) : r;
    }
    if ((this.tell += n) > sr / 40) { this.tell = 0; jaw = clamp((this.F[0] * (this.move ?? 1) - 230) / 620, 0, 1) * this.env * Math.min(1.2, this.amp) * (0.25 + 0.75 * this.av); this.port.postMessage({ jaw, amp: this.env * Math.min(1, this.amp), bright: clamp(Math.log2(this.F[1] * (this.move ?? 1) / 400) / 3, 0, 1), hz: this.hz, wait: this.waiting, rise: this.rise, hits: this.hits }); }
    return true;
  }
}
registerProcessor('hb-robot', Robot);
