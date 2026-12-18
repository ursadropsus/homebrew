// VIDEO: a short clip as an instrument. Picture and sound hang on one playhead (worklets/clip.js), so they
// stay together at any speed, backwards, in loops, jumps and under the hand. The clip itself is in
// kit/clips.js, what the picture knobs do in kit/picture.js. Before the first start there is no device yet:
// the face shows the clip by itself.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { clipOf } from '../kit/clips.js';
import { LOOKS, MIRRORS } from '../kit/picture.js';

// new entries in these lists go at the END. Numbers: 16th notes
export const FITS = { 'own speed': 0, '1 beat': 4, '2 beats': 8, '1 bar': 16, '2 bars': 32, '4 bars': 64 };
export const WHENS = { 'at once': 0, 'half beat': 2, beat: 4, bar: 16 };
export const JUMPS = ['by hand', 'in order', 'random'];
const FULL = 0.999;
// settles on halves while dragging; notches of the wheel go in tenths
const speedDetent = (v, zone = 0.06) => { if (zone === Infinity) return Math.round(v * 10) / 10; const n = Math.round(v * 2) / 2; return Math.abs(v - n) < zone ? n : v; };

// what a scheduled jump takes along: only the loop, so stopping or a new speed meanwhile still counts
const loop = ({ a, b, tight }) => ({ a, b, tight });

export class Video extends Device {
  static type = 'video';
  static family = 'instrument';
  static params() {
    return [
      { id: 'play', label: 'play', options: ['off', 'on'], default: 1 },
      { id: 'speed', label: 'speed', min: -2, max: 2, default: 1, bipolar: true, coarse: 0.025, detent: speedDetent, fmt: v => (Math.abs(v) < 0.005 ? 'still' : `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}×`) },
      { id: 'start', label: 'start', min: 0, max: 1, default: 0, fmt: fmt.pct },
      { id: 'length', label: 'length', min: 0.002, max: 1, curve: 'log', default: 1, fmt: v => (v >= FULL ? 'to the end' : (v * 100).toFixed(v < 0.1 ? 1 : 0) + '%') },
      { id: 'fit', label: 'fit to', options: Object.keys(FITS), default: 0 },
      { id: 'jumps', label: 'jumps', options: JUMPS, default: 0 },
      { id: 'when', label: 'jump on', options: Object.keys(WHENS), default: 0 },
      { id: 'light', label: 'light', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'pixels', label: 'pixels', min: 1, max: 16, step: 1, mod: true, default: 1, fmt: v => (v === 1 ? 'fine' : v + ' big') },
      { id: 'look', label: 'colours', options: LOOKS, mod: true, default: 0 },
      { id: 'mirror', label: 'mirror', options: MIRRORS, mod: true, default: 0 },
      { id: 'trails', label: 'trails', min: 0, max: 1, default: 0, fmt: fmt.pct },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-clip', { numberOfInputs: 0, outputChannelCount: [2] }));
    this.lvl = this.gain(0);
    this.node.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.clip = null;
    this.head = { pos: 0, t: 0, speed: 0 };
    this.base = null;            // where the loop starts after a jump, instead of at START (s)
    this.due = [];               // the same for jumps that are scheduled but not heard yet: [{ t, base, i }]
    this.hit = -1;               // the cue heard last
    this.turn = -1;
    this.node.port.onmessage = ({ data }) => { this.head = data; };
    this.unsubs.push(p.start.on((v, _, src) => { if (src !== 'mod') { this.base = null; this.due = []; this.hit = -1; } }), host.tempo.on(() => this.apply()));
    this.watch([p.play, p.speed, p.start, p.length, p.fit, p.level]);
    this.recall();
  }
  // the clip named in opts (after loading one, a rack, or an undo)
  recall() {
    const id = this.opts.sample;
    if (!id) { this.use(null); return; }
    clipOf(this.host.samples, id).then(c => { if (c && this.opts.sample === id) this.use(c); }).catch(() => {});
  }
  use(clip) {
    if (clip === this.clip) return;
    Object.assign(this, { clip, base: null, due: [], hit: -1, turn: -1, wait: null });
    const a = clip ? this.region().a : 0;
    this.head = { pos: a, t: this.ac.currentTime, speed: 0 };
    this.node.port.postMessage({ clip: clip && { l: clip.l, r: clip.r, rate: clip.rate }, pos: a });
    this.apply();
  }
  get cues() { return this.opts.cues ?? this.clip?.marks ?? []; }
  get looped() { return this.p.length.value < FULL; }

  // the part that plays, and how fast. base: where a jump put the loop
  region(base = this.base) {
    const { start, length, fit, speed } = this.p, end = this.clip.body;
    const a = Math.max(0, Math.min(end - 0.04, (base ?? start.base * end) + (start.value - start.base) * end)), b = this.looped ? Math.min(end, a + Math.max(0.04, length.value * end)) : end;
    const steps = FITS[fit.option];
    return { a, b, tight: this.looped, play: this.p.play.value, speed: speed.value * (steps ? (b - a) / (steps * 15 / this.host.tempo.value) : 1) };
  }
  apply() {
    this.to(this.lvl.gain, this.p.level.value ** 2, 0.04);
    if (!this.clip) return;
    this.settle();
    this.node.port.postMessage({ set: this.region() });
  }
  // jumps whose time has come
  settle() { let n = 0; while (this.due[0]?.t <= this.ac.currentTime) { const d = this.due.shift(); this.hit = d.i; if (d.base != null) this.base = d.base; n++; } return n; }
  tick() { if (this.settle()) this.apply(); }

  // where the playhead is now (s)
  position() {
    if (!this.clip) return 0;
    const { pos, t, speed } = this.head;
    return Math.max(0, Math.min(this.clip.body, pos + speed * Math.min(0.1, Math.max(0, this.ac.currentTime - t))));
  }
  // ---- cues ----
  // the player's: waits for the beat if JUMP ON says so
  cue(i) {
    if (this.cues[i] == null || !this.clip) return false;
    if (WHENS[this.p.when.option] && this.host.running) this.wait = i; else this.go(i, this.ac.currentTime);
    return true;
  }
  go(i, t) {
    const at = this.cues[i], base = this.looped ? at : null, set = this.region(base ?? this.base);
    this.node.port.postMessage({ jump: set.speed < 0 && this.looped ? set.b : at, at: t, set: loop(set) });
    this.due.push({ t, base, i });
    this.turn = i;
  }
  step(s, t) {
    if (!this.clip || !this.p.play.value && this.wait == null) return;
    const every = WHENS[this.p.when.option] || 4, auto = this.p.jumps.value, fit = FITS[this.p.fit.option], n = this.cues.length;
    if (s % every === 0) {
      if (this.wait != null) { this.go(this.wait, t); this.wait = null; return; }
      if (auto && n) { this.go(auto === 1 ? (this.turn + 1) % n : (this.turn + 1 + Math.floor(Math.random() * (n - 1))) % n, t); return; }
    }
    // a loop that fits the beat starts again exactly on it
    if (fit && !auto && s % fit === 0) { const set = this.region(this.due.at(-1)?.base ?? this.base); this.node.port.postMessage({ jump: set.speed < 0 ? set.b : set.a, at: t, set: loop(set), soft: true }); }
  }
  // ---- by hand: drag the playhead (s), null lets go ----
  scrub(pos) {
    if (!this.clip) return;
    if (pos == null && this.looped && this.held != null) this.base = this.held;        // the loop goes on from here
    this.held = pos;
    this.hit = -1;
    if (pos == null) this.apply();
    this.node.port.postMessage({ scrub: pos });
  }
}
