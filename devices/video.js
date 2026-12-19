// VIDEO: a short clip as an instrument. Picture and sound hang on one playhead (worklets/clip.js), so they
// stay together at any speed, backwards, in loops, jumps and under the hand. The clip itself is in
// kit/clips.js, what the picture knobs do in kit/picture.js. Before the first start there is no device yet:
// the face shows the clip by itself.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { clipOf, trueBeat } from '../kit/clips.js';
import { LOOKS, MIRRORS } from '../kit/picture.js';

// new entries in these lists go at the END. Numbers: 16th notes
export const FITS = { 'own speed': 0, '1 beat': 4, '2 beats': 8, '1 bar': 16, '2 bars': 32, '4 bars': 64 };
export const WHENS = { 'at once': 0, 'half beat': 2, beat: 4, bar: 16 };
export const JUMPS = ['by hand', 'in order', 'random'];
// Cues: up to eight places in the clip, A to H, in opts.cues (seconds; null = not there). The loop runs between two of them.
export const CUES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const SHORT = 0.04;
// where the loop's two cues are, in either order. some: is there a loop at all, or is it the whole clip
export function ends(p, cues, body) {
  let a = cues[p.from.value - 1] ?? 0, b = cues[p.to.value - 1] ?? body;
  if (a > b) [a, b] = [b, a];
  if (b - a < SHORT) b = body;
  return { a, b, some: a > 0 || b < body };
}
// settles on halves while dragging; notches of the wheel go in tenths
const speedDetent = (v, zone = 0.06) => { if (zone === Infinity) return Math.round(v * 10) / 10; const n = Math.round(v * 2) / 2; return Math.abs(v - n) < zone ? n : v; };

// what a scheduled jump takes along: only the loop, so stopping or a new speed meanwhile still counts
const loop = ({ a, b, tight }) => ({ a, b, tight });

// ---- SYNC ----
// A clip can know its beat: opts.beat = { bpm, at }, its own tempo at 1× and where a bar starts (s). With SYNC on it
// runs at the rack's tempo, the loop snaps to whole beats, and its bars stay on the rack's bars. So any two loops of
// one track (or two tracks) fit, whichever part they play.
const mod = (x, n) => ((x % n) + n) % n;
const SPEEDS = [0, 0.5, 1, 2];                              // others would leave the beat
const synced = v => Math.sign(v) * SPEEDS.reduce((x, y) => (Math.abs(y - Math.abs(v)) < Math.abs(x - Math.abs(v)) ? y : x));
// the nearest length that repeats well: parts of a beat, 1, 2, then whole bars
const wholeBeats = n => (n >= 3 ? Math.max(4, Math.round(n / 4) * 4) : 2 ** Math.max(-4, Math.round(Math.log2(n))));
// read the clip's tempo in the octave nearest to the rack's, so nothing plays at double or half speed
export const folded = (beat, tempo) => ({ ...beat, bpm: beat.bpm * 2 ** Math.round(Math.log2(tempo / beat.bpm)) });

export class Video extends Device {
  static type = 'video';
  static family = 'instrument';
  static params() {
    return [
      { id: 'play', label: 'play', options: ['off', 'on'], default: 1 },
      { id: 'speed', label: 'speed', min: -2, max: 2, default: 1, bipolar: true, coarse: 0.025, detent: speedDetent, fmt: v => (Math.abs(v) < 0.005 ? 'still' : `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}×`) },
      // the loop as it was before cues: only read to turn old loops into cues (bodies/video.js)
      { id: 'start', label: 'start', min: 0, max: 1, mod: false, default: 0 },
      { id: 'length', label: 'length', min: 0.002, max: 1, curve: 'log', mod: false, default: 1 },
      { id: 'fit', label: 'fit to', options: Object.keys(FITS), default: 0 },
      { id: 'jumps', label: 'jumps', options: JUMPS, default: 0 },
      { id: 'when', label: 'jump on', options: Object.keys(WHENS), default: 0 },
      { id: 'light', label: 'light', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'pixels', label: 'pixels', min: 1, max: 16, step: 1, mod: true, default: 1, fmt: v => (v === 1 ? 'fine' : v + ' big') },
      { id: 'look', label: 'colours', options: LOOKS, mod: true, default: 0 },
      { id: 'mirror', label: 'mirror', options: MIRRORS, mod: true, default: 0 },
      { id: 'trails', label: 'trails', min: 0, max: 1, default: 0, fmt: fmt.pct },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
      // off: the whole clip plays, FROM and TO are kept for later
      { id: 'loop', label: 'loop', options: ['off', 'on'], default: 1 },
      { id: 'sync', label: 'sync', options: ['off', 'on'], default: 0 },
      { id: 'from', label: 'loop from', options: ['start', ...CUES], mod: true, default: 0 },
      { id: 'to', label: 'loop to', options: ['end', ...CUES], mod: true, default: 0 },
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
    this.base = null;            // where the loop starts after a jump to a cue outside it, instead of at FROM (s)
    this.due = [];               // the same for jumps that are scheduled but not heard yet: [{ t, base, i }]
    this.hit = -1;               // the cue heard last
    this.anchor = null;          // SYNC: at which beat of the rack the clip is where, { beat, pos, key }
    this.turn = -1;
    this.node.port.onmessage = ({ data }) => { this.head = data; };
    this.unsubs.push(host.tempo.on(() => this.apply()));
    // turning FROM or TO by hand means wanting to hear the loop
    for (const q of [p.from, p.to]) this.unsubs.push(q.on((v, _, src) => { this.base = null; this.due = []; this.hit = -1; if (!src || src === 'ui') p.loop.set(1, 'ui'); }));
    this.watch([p.play, p.speed, p.from, p.to, p.fit, p.level, p.loop, p.sync]);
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
    Object.assign(this, { clip, base: null, due: [], hit: -1, turn: -1, wait: null, anchor: null });
    const a = clip ? this.region().a : 0;
    this.head = { pos: a, t: this.ac.currentTime, speed: 0 };
    this.node.port.postMessage({ clip: clip && { l: clip.l, r: clip.r, rate: clip.rate }, pos: a });
    this.apply();
  }
  get cues() { return this.opts.cues ?? this.clip?.marks ?? []; }
  get ends() { return ends(this.p, this.cues, this.clip.body); }
  get looped() { return !!this.p.loop.value && !!this.clip && this.ends.some; }
  // a cue was dropped, moved or taken away
  recue() { this.base = null; this.due = []; this.apply(); }

  get beat() { return this.p.sync.value ? this.opts.beat ?? null : null; }

  // the part that plays, and how fast. base: where a jump put the loop
  region(base = this.base) {
    const { fit, speed, loop: on } = this.p, end = this.clip.body;
    if (this.beat) return this.onBeat(base);
    if (!on.value) return { a: 0, b: end, tight: false, play: this.p.play.value, speed: speed.value };
    const e = this.ends, a = Math.max(0, Math.min(end - SHORT, base ?? e.a)), b = Math.min(end, a + e.b - e.a);
    const steps = FITS[fit.option];
    return { a, b, tight: e.some, play: this.p.play.value, speed: speed.value * (steps ? (b - a) / (steps * 15 / this.host.tempo.value) : 1) };
  }
  // the same with SYNC on. beats: how long it is; from: its first beat, counted from beat.at
  onBeat(base) {
    const { bpm, at } = this.beat, { speed, play } = this.p, end = this.clip.body, per = 60 / bpm, m = synced(speed.value);
    const rest = { play: play.value, speed: m * this.host.tempo.value / bpm, m, per };
    if (!this.looped) {                                     // the whole clip: its whole bars
      const a = mod(at, 4 * per), bars = Math.floor((end - a + 0.02) / (4 * per));
      return bars ? { a, b: Math.min(end, a + bars * 4 * per), tight: false, beats: bars * 4, from: Math.round((a - at) / per), ...rest } : { a: 0, b: end, tight: false, beats: end / per, from: -at / per, ...rest };
    }
    const e = this.ends, want = base ?? e.a;
    for (let beats = wholeBeats((e.b - e.a) / per); ; beats = beats > 4 ? beats - 4 : beats / 2) {
      const unit = Math.min(1, beats);
      let from = Math.round((want - at) / per / unit) * unit;
      while (at + from * per < -0.001) from += unit;
      for (const f of [from, from - unit]) {
        const a = at + f * per;
        if ((a > -0.001 && a + beats * per <= end + 0.02) || beats < 0.05) return { a: Math.max(0, a), b: Math.min(end, a + beats * per), tight: true, beats, from: f, ...rest };
      }
    }
  }
  // put the playhead where it belongs on this beat of the rack; nothing happens if it's there already
  hold(s, t) {
    const last = this.due.at(-1), r = this.region(last ? last.base : this.base), key = `${r.a} ${r.b} ${r.m}`, beat = s / 4;
    if (!r.m || this.held != null) return;
    let k = last ? last.anchor : this.anchor;
    if (k?.key !== key) {
      if (r.tight) k = { beat: r.from, pos: r.a, key };
      else {                                                // the whole clip runs on from where it is: only its bars line up
        const q = (this.head.pos + r.speed * (t - this.head.t) - r.a) / r.per, off = mod((beat - r.from) * r.m - q + 2, 4) - 2;
        k = this.anchor = { beat, pos: r.a + (q + off) * r.per, key };
      }
    }
    const q = mod((k.pos - r.a) / r.per + (beat - k.beat) * r.m, r.beats);
    this.node.port.postMessage({ jump: r.m < 0 && q < 1e-6 ? r.b : r.a + q * r.per, at: t, soft: true, near: 0.002 });
  }
  // SYNC pressed. A clip that doesn't know its beat yet takes it from its loop. If nothing else keeps time, the rack takes
  // its tempo from the clip, so it sounds the same as before. Returns { bpm, took } or null (no loop to go by)
  match() {
    const { host, opts, p } = this, tempo = host.tempo.value;
    if (!opts.beat) {
      if (!this.looped) return null;
      if (!host.rhythmic?.() && !this.partners().length) { const t = this.takeTempo(); return t && { bpm: Math.round(t.bpm), took: true }; }
      const { a, b, speed } = this.region(), bpm = Object.values(FITS).filter(Boolean).map(n => n * 15 / (b - a)).reduce((x, y) => (Math.abs(Math.log(y / tempo)) < Math.abs(Math.log(x / tempo)) ? y : x));
      opts.beat = trueBeat(this.clip, { bpm, at: a }, b - a);
      p.speed.set(Math.sign(speed) || 1, 'mark');
    }
    opts.beat = folded(opts.beat, tempo);
    this.anchor = null;
    p.sync.set(1, 'ui');
    this.apply();
    return { bpm: tempo };
  }
  // the other clips in SYNC
  partners() { return [...this.host.inst?.values() ?? []].filter(i => i.type === 'video' && i.id !== this.id && i.p.sync.value && i.opts.beat); }

  apply() {
    this.to(this.lvl.gain, this.p.level.value ** 2, 0.04);
    if (!this.clip) return;
    this.settle();
    this.node.port.postMessage({ set: this.region() });
  }
  // jumps whose time has come
  settle() { let n = 0; while (this.due[0]?.t <= this.ac.currentTime) { const d = this.due.shift(); this.hit = d.i; this.base = d.base; this.anchor = d.anchor ?? null; n++; } return n; }
  tick() { if (this.settle()) this.apply(); }

  // where the playhead is now (s)
  position() {
    if (!this.clip) return 0;
    const { pos, t, speed } = this.head;
    return Math.max(0, Math.min(this.clip.body, pos + speed * Math.min(0.1, Math.max(0, this.ac.currentTime - t))));
  }
  // what the ear hears now: the sound reaches it a little after the playhead
  heard() {
    if (this.held != null || !this.p.play.value) return this.position();
    return Math.max(0, Math.min(this.clip.body, this.position() - this.head.speed * (this.ac.outputLatency || 0)));
  }
  // Tempos at which the loop, as it sounds now, is a whole number of beats: [{ bpm, fit }], the likeliest first
  tempos() {
    if (!this.looped) return [];
    const { a, b, speed } = this.region(), { min, max } = this.host.tempo, dur = (b - a) / Math.abs(speed);
    return Object.entries(FITS).filter(([, n]) => n).map(([fit, n]) => ({ fit, bpm: n * 15 / dur })).filter(x => x.bpm >= min && x.bpm <= max)
      .sort((x, y) => Math.abs(Math.log(x.bpm / 100)) - Math.abs(Math.log(y.bpm / 100)));
  }
  // The rack takes its tempo from the loop; pressed again: the next reading (half or double time). FIT TO then
  // takes up the rounding to whole bpm, and SPEED goes to 1× because FIT TO holds the speed you had.
  takeTempo() {
    if (this.beat) {                                        // in SYNC the clip knows its tempo: that first, then half or double
      const { min, max } = this.host.tempo, { bpm, at } = this.beat, now = this.host.tempo.base;
      const next = Math.round(bpm) !== now ? bpm : bpm * 2 <= max ? bpm * 2 : bpm / 2 >= min ? bpm / 2 : bpm;
      this.opts.beat = { bpm: next, at };
      this.lead(next);
      return { bpm: next };
    }
    const list = this.tempos();
    if (!list.length) return null;
    const { speed, fit } = this.p, tempo = this.host.tempo;
    const now = list.findIndex(x => x.fit === fit.option && Math.round(x.bpm) === tempo.base), pick = list[(now + 1) % list.length];
    speed.set(Math.sign(this.region().speed), 'mark');
    fit.set(Object.keys(FITS).indexOf(pick.fit), 'mark');
    const { a, b } = this.region();
    this.opts.beat = trueBeat(this.clip, { bpm: FITS[pick.fit] * 15 / (b - a), at: a }, b - a);
    this.anchor = null;
    this.p.sync.set(1, 'mark');
    // the tempo that keeps the speed it had
    const bpm = this.opts.beat.bpm * pick.bpm / (FITS[pick.fit] * 15 / (b - a));
    this.lead(bpm);
    return { ...pick, bpm };
  }
  // set the rack's tempo; clips in SYNC come along at the speed nearest to their own
  lead(bpm) {
    const { tempo } = this.host, v = Math.round(bpm), others = this.partners();
    for (const i of others) i.opts.beat = folded(i.opts.beat, v);
    tempo.set(v, 'ui');
    this.apply();
    for (const i of others) i.dev?.apply();
  }
  // The beat tapped along with the clip (tap.js): beat = { per, beats }, at = where the clip was at each tap, the first on
  // the "one". The clip learns it and goes into SYNC; the rack takes its tempo and moves to the clip, which just plays on.
  tapped({ per, beats }, at) {
    const { tempo } = this.host, v = Math.abs(this.region().speed), beat = per * v;
    const off = at.map(x => mod(x - at[0] + beat / 2, beat) - beat / 2).sort((x, y) => x - y)[at.length >> 1];
    this.opts.beat = trueBeat(this.clip, { bpm: 60 / beat, at: Math.max(0, at[0] + off) }, beat * beats);
    let bpm = this.opts.beat.bpm * v;
    while (bpm > tempo.max) { bpm /= 2; this.opts.beat.bpm /= 2; }
    while (bpm < tempo.min) { bpm *= 2; this.opts.beat.bpm *= 2; }
    this.p.speed.set(Math.sign(this.region().speed), 'mark');
    this.anchor = null;
    this.p.sync.set(1, 'mark');
    this.lead(bpm);
    if (!this.partners().length) { const r = this.region(); this.host.align(r.from + (this.position() - r.a) / r.per / r.m, this.ac.currentTime, r.beats); }
    return tempo.base;
  }
  // ---- cues ----
  // the player's: waits for the beat if JUMP ON says so
  cue(i) {
    if (this.cues[i] == null || !this.clip) return false;
    if ((WHENS[this.p.when.option] || this.beat) && this.host.running) this.wait = i; else this.go(i, this.ac.currentTime);
    return true;
  }
  go(i, t, s) {
    // a cue inside the loop: just go there. Outside: a loop of the same length starts at the cue, until FROM or TO change
    const at = this.cues[i], e = this.ends, inside = this.looped && at > e.a - 0.001 && at < e.b - 0.02, base = !this.looped || inside ? null : at, set = this.region(base);
    let jump = set.speed < 0 && base != null ? set.b : at, anchor = null;
    if (this.beat && s != null) {                           // to the cue's beat, but as far into it as the rack is: so it stays in time
      const q = ((s + 2) % 4 - 2) / 4 * set.m;
      if (this.looped) { const x = mod((inside ? Math.round((at - set.a) / set.per) : 0) + q, set.beats); jump = set.m < 0 && !x ? set.b : set.a + x * set.per; }
      else jump = Math.max(0, this.beat.at + (Math.round((at - this.beat.at) / set.per) + q) * set.per);
      anchor = { beat: s / 4, pos: jump, key: `${set.a} ${set.b} ${set.m}` };
    }
    this.node.port.postMessage({ jump, at: t, set: loop(set) });
    this.due.push({ t, base, i, anchor });
    this.turn = i;
  }
  step(s, t) {
    if (!this.clip || !this.p.play.value && this.wait == null) return;
    const every = WHENS[this.p.when.option] || 4, auto = this.p.jumps.value, fit = FITS[this.p.fit.option], have = this.cues.flatMap((c, i) => (c == null ? [] : i)), n = have.length;
    // in SYNC a cue pressed 'at once' waits for the next 16th
    if (this.wait != null && s % (WHENS[this.p.when.option] || (this.beat ? 1 : 4)) === 0) { this.go(this.wait, t, s); this.wait = null; return; }
    if (s % every === 0) {
      if (auto && n) { const others = n > 1 ? have.filter(i => i !== this.turn) : have; this.go(auto === 1 ? have.find(i => i > this.turn) ?? have[0] : others[Math.floor(Math.random() * others.length)], t, s); return; }
    }
    if (this.beat) { if (s % 4 === 0) this.hold(s, t); return; }
    // a loop that fits the beat starts again exactly on it
    if (fit && this.p.loop.value && !auto && s % fit === 0) { const last = this.due.at(-1), set = this.region(last ? last.base : this.base); this.node.port.postMessage({ jump: set.speed < 0 ? set.b : set.a, at: t, set: loop(set), soft: true }); }
  }
  // ---- by hand: drag the playhead (s), null lets go ----
  scrub(pos) {
    if (!this.clip) return;
    this.held = pos; this.anchor = null;                    // let go outside the loop, it goes back to the loop's start
    this.hit = -1;
    if (pos == null) this.apply();
    this.node.port.postMessage({ scrub: pos });
  }
}
