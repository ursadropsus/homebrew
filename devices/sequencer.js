// SEQUENCER: plays a LEAD by itself: up to 16 steps, each a note of the lead's scale or a rest.
// It makes no sound of its own. The host's clock calls step(); host.seqTarget(id) names the lead.
// FIT: a SEQUENCER can follow another one, the hook (host.hookFor(id): the first one that is `alone`). The hook's notes say which chords go with it
// (harmony.js; a CHORDS in the rack says them itself), and the follower's notes are bent to those while they play: its own pattern stays as it is.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { keyOf } from './melody.js';
import { feelOf } from './drums.js';
import { HALF, chordsFor, semi, bend, bass, beside } from './harmony.js';

export const SEQ_STEPS = 16, SEQ_ROWS = 10, REST = -1;
const RATES = { '1/4': 4, '1/8': 2, '1/16': 1, '1/2': 8 };     // in 16th notes; new ones at the END
const ORDERS = ['forward', 'backward', 'back + forth', 'random'];
const HARD = 1, SOFT = 2, STEP_LOUD = { [HARD]: 1, [SOFT]: 0.42 }, BESIDE = 0.72;     // how loud: a hard step, a soft one, and a plain one once there are hard ones to stand out from it
export const FITS = ['alone', 'in harmony', 'as bass', 'second voice', 'answers'];      // new ones at the END
const HARMONY = 1, BASS = 2, SECOND = 3, ANSWERS = 4, mod12 = x => ((x % 12) + 12) % 12;
const TUNE = [0, -1, 2, -1, 4, -1, 3, -1, 5, -1, 4, 2, -1, 1, -1, -1];

// a random tune: mostly small steps up and down the scale, some rests
export function randomTune(length = SEQ_STEPS) {
  let d = Math.floor(Math.random() * 4);
  return Array.from({ length: SEQ_STEPS }, (_, i) => {
    if (i >= length || (i && Math.random() < 0.38)) return REST;
    const v = d;
    d += [-2, -1, -1, 1, 1, 2, 3][Math.floor(Math.random() * 7)];
    if (d < 0 || d >= SEQ_ROWS) d = Math.floor(Math.random() * 5) + 2;
    return v;
  });
}

// a part that goes with a hook: where it has room, and which way it moves. at(s): does the hook start a note there?
export function partFor(fit, div, length, at) {
  let d = fit === BASS ? 1 : 3 + Math.floor(Math.random() * 3);
  const part = Array.from({ length: SEQ_STEPS }, (_, i) => {
    const s = i * div, odds = fit === BASS ? (s % HALF === 0 ? 1 : 0.25) : fit === ANSWERS ? (at(s) ? 0.1 : 0.75) : s % HALF === 0 ? 0.85 : at(s) ? 0.2 : 0.5;
    if (i >= length || Math.random() > odds) return REST;
    const v = d, [low, high] = fit === BASS ? [0, 4] : [1, 8];
    d += [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]; if (d < low) d = low + 1; if (d > high) d = high - 1;
    return v;
  });
  if (part.every(v => v === REST)) part[0] = d;
  return part;
}

// a device that plays others: exact notes, just-in-time timers. host.seqTargets(id) are the ones it's plugged into. The first (host.seqTarget)
// decides the scale; all play the same notes, each in its own octave.
export class Player extends Device {
  static family = 'player';
  constructor(host, p, opts) {
    super(host, p, opts);
    this.timers = new Set();
    this.count = this.rung = 0;    // numbers the notes
    this.playing = new Set();      // who sounds our note now
    this.live = new Map();         // notes of their own (ring): note id → the device it sounds on
    this.unsubs.push(p.on.on(v => { if (!v) this.silence(); }));
  }
  // run just before audio time t; the note itself is scheduled exactly at t
  later(t, fn) {
    const id = setTimeout(() => { this.timers.delete(id); fn(); }, Math.max(0, (t - this.ac.currentTime) * 1000 - 25));
    this.timers.add(id);
  }
  // call just before t. end: when to let go, unless a newer note has taken over (null = tied). loud: 0..1, left out = as ever
  play(hz, t, end, loud) {
    this.start(this.everyone(hz), t, end, loud);
  }
  // who plays a note, and how high: [{ to, hz }]. hz is the first one's; the others are whole octaves from it
  everyone(hz) {
    const { host } = this, all = host.seqTargets(this.id), oct = to => host.tuning(to).oct.value;
    return all.filter(to => to.dev).map(to => ({ to, hz: hz * 2 ** (oct(to) - oct(all[0])) }));
  }
  start(list, t, end, loud) {
    const note = ++this.count, now = new Set(list.map(x => x.to));
    for (const to of this.playing) if (!now.has(to)) to.dev?.noteOff(this.id);
    this.playing = now;
    for (const { to, hz } of list) { to.dev.noteOn(this.id, hz, t, loud); this.host.sent?.(this.id, to.id, t, loud); }
    if (end != null && list.length) this.later(end, () => { if (this.count === note) this.rest(end); });
  }
  rest(t) { for (const to of this.playing) to.dev?.noteOff(this.id, t); }
  // hits that may overlap: an instrument with many voices gets each as a note of its own; a LEAD goes from one to the next
  ring(hz, t, end, loud) {
    if (!hz) return;
    const list = this.everyone(hz), one = list.filter(x => !x.to.dev.many);
    if (one.length) this.start(one, t, end, loud);
    for (const x of list) {
      if (!x.to.dev.many) continue;
      const id = `${this.id}:${(this.rung = (this.rung + 1) % 10000)}`;
      if (x.to.dev.noteOn(id, x.hz, t, loud) === false) continue;
      this.host.sent?.(this.id, x.to.id, t, loud);
      this.live.set(id, x.to);
      this.later(end, () => { this.live.delete(id); x.to.dev?.noteOff(id, end); });
    }
  }
  // unplugged from this one
  leave(to) {
    if (this.playing.delete(to)) to.dev?.noteOff(this.id);
    for (const [id, x] of this.live) if (x === to) { x.dev?.noteOff(id); this.live.delete(id); }
  }
  // let go of the current note and forget the ones lined up
  drop() {
    this.timers.forEach(clearTimeout);
    this.timers.clear();
    for (const to of this.playing) to.dev?.noteOff(this.id);
    this.playing.clear();
    for (const [id, to] of this.live) to.dev?.noteOff(id);
    this.live.clear();
  }
  silence() { this.drop(); }
  allNotesOff() { this.silence(); }
  dispose() { this.silence(); super.dispose(); }
}

export class Sequencer extends Player {
  static type = 'seq';
  static params() {
    return [
      { id: 'on', label: 'sequencer', options: ['off', 'on'], default: 1 },
      { id: 'rate', label: 'step size', options: Object.keys(RATES), mod: true, default: 1, detail() { return `${this.option} notes`; } },
      { id: 'length', label: 'steps', min: 2, max: SEQ_STEPS, step: 1, mod: true, default: SEQ_STEPS, fmt: v => v + ' steps' },
      { id: 'gate', label: 'note length', min: 0.05, max: 1, default: 0.6, fmt: v => (v > 0.98 ? 'tied' : fmt.pct(v)) },
      { id: 'order', label: 'order', options: ORDERS, mod: true, default: 0 },
      { id: 'chance', label: 'chance', min: 0, max: 1, default: 1, fmt: fmt.pct },
      { id: 'fit', label: 'fit', options: FITS, default: 0, mod: false },
      { id: 'feel', label: 'hard and soft steps', min: 0, max: 2 ** 32 - 1, step: 1, mod: false, default: 0 },     // as in DRUMS: a bit per step, hard in the low 16, soft in the high
      ...TUNE.map((d, i) => ({ id: `s${i + 1}`, label: `step ${i + 1}`, min: REST, max: SEQ_ROWS - 1, step: 1, default: d, fmt: v => (v < 0 ? 'rest' : `note ${v + 1}`) })),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.now = -1;                 // step being heard (for the panel)
    this.heard = null;             // { hz, chord } of a follower's note, for the panel
    this.turns = new Map();        // what chance decided for a step, so that a second voice hears the same
    this.unsubs.push(p.fit.on(() => { this.drop(); this.wait = this.last = this.heard = null; }));
  }
  // step k since the start: which column, and does it play?
  turn(k) {
    const n = this.p.length.value; let x = this.turns.get(k);
    if (!x || x.n !== n) { this.turns.set(k, (x = { n, i: this.position(k, n), luck: Math.random() })); if (this.turns.size > 160) this.turns.delete(this.turns.keys().next().value); }
    return x;
  }
  // how loud step i is (left out = as ever: a pattern without hard or soft steps plays as it always did)
  loud(i) { const f = this.p.feel.value; return STEP_LOUD[feelOf(f, i)] ?? (f & 0xffff ? BESIDE : undefined); }
  // ---------- being followed ----------
  scale() { const t = this.host.seqTarget(this.id); return t ? this.host.tuning(t).scale.option : 'minor pent'; }
  // the note that starts at 16th s, in semitones (null: none)
  starts(s) {
    const { p } = this, div = RATES[p.rate.option]; if (s % div) return null;
    const { i, luck } = this.turn(s / div), d = p[`s${i + 1}`].value;
    return d < 0 || luck > p.chance.value ? null : semi(this.scale(), d);
  }
  // the same for a PHRASING, which asks well ahead (undefined: can't say, because it follows somebody)
  ahead(s) { const { p } = this; if (p.fit.value && (this.host.hookFor?.(this.id) || this.host.chordsNow?.())) return undefined; return p.on.value && s >= 0 ? this.starts(s) : null; }
  // the one that sounds then
  sounds(s) { const { p } = this, div = RATES[p.rate.option], into = s % div; return into < div * p.gate.value ? this.starts(s - into) : null; }
  // the chords that go with it, worked out again when something in it changed
  chords() {
    const { p } = this, div = RATES[p.rate.option], n = p.length.value, name = this.scale(), order = p.order.value, steps = Array.from({ length: n }, (_, i) => p[`s${i + 1}`].value), key = [div, name, order, ...steps].join();
    if (this.known?.key !== key) {
      const round = order === 2 ? Math.max(1, 2 * n - 2) : n, slots = [], starts = [];
      for (let k = 0; k < round; k++) { const d = steps[order === 3 ? k : this.position(k, n)]; for (let q = 0; q < div; q++) { slots.push(d < 0 ? null : mod12(semi(name, d))); starts.push(q === 0 && d >= 0); } }
      this.known = { key, list: chordsFor(slots, starts, name), gaps: steps.some(d => d < 0) || p.gate.value < 0.5 };
    }
    return this.known;
  }
  chordAt(s) { const { list } = this.chords(); return list[Math.floor(s / HALF) % list.length]; }
  says(s) { return this.p.on.value ? this.chordAt(s).pcs : null; }      // the same for a GLITCHER
  // ---------- following ----------
  // led: who says the chords: CHORDS if there is one, else the hook itself
  along(hook, s, t, dur, led = hook) {
    const { p } = this, fit = p.fit.value, own = RATES[p.rate.option], target = this.host.seqTarget(this.id), home = this.host.home(), name = led.scale(), chord = led.chordAt(s);
    const hz = x => home * 2 ** (x / 12), key = target && keyOf(home, this.host.tuning(target)), want = d => 12 * Math.log2(key.degreeHz(d) / home);
    let out = null, long = own, i;
    if (fit === SECOND) {
      const div = RATES[hook.p.rate.option]; if (s % div) return;
      const note = hook.starts(s); long = div; i = hook.turn(s / div).i;
      if (note != null && target) out = beside(note, want(4), { chord, name, strong: s % 4 === 0 });
    } else {
      if (s % own) return;
      i = this.turn(s / own).i;
      let d = p[`s${i + 1}`].value; const now = hook.sounds(s);
      if (fit === ANSWERS && hook.chords().gaps) {
        // a note that would fall on one of the hook's waits for the next gap, a beat at most
        if (now != null) { if (d >= 0) this.wait = { d, until: s + 4 }; d = REST; }
        else { if (d < 0 && this.wait?.until >= s) d = this.wait.d; this.wait = null; }
      }
      if (d >= 0 && target) {
        const w = want(d);
        out = fit === BASS ? bass(w, { chord, first: s % HALF === 0 }) : bend(w, { chord, name, strong: s % 4 === 0 || own >= 4, hook: now == null ? null : mod12(now), last: this.last });
        this.last = { want: w, out };
      }
    }
    const plays = out != null && target?.dev && Math.random() <= p.chance.value, end = p.gate.value > 0.98 ? null : t + dur * long * p.gate.value;
    this.later(t, () => {
      this.now = i; this.heard = { hz: plays ? hz(out) : null, chord };
      if (!plays) this.rest(t); else if (p.on.value) this.play(hz(out), t, end, this.loud(i));
    });
  }
  position(k, n) {                 // k: how many steps have passed since the start
    switch (this.p.order.value) {
      case 1: return n - 1 - (k % n);
      case 2: { const m = Math.max(1, 2 * n - 2), x = k % m; return x < n ? x : m - x; }
      case 3: return Math.floor(Math.random() * n);
      default: return k % n;
    }
  }
  step(s, t, dur) {
    const { p } = this, div = RATES[p.rate.option];
    if (!p.on.value) return;
    const hook = p.fit.value ? this.host.hookFor?.(this.id)?.dev : null, led = p.fit.value ? this.host.chordsNow?.()?.dev : null;
    if (hook || (led && p.fit.value !== SECOND)) { this.along(hook ?? led, s, t, dur, led ?? hook); return; }
    if (s % div) return;
    const { i, luck } = this.turn(s / div), d = p[`s${i + 1}`].value;
    this.later(t, () => { this.now = i; this.heard = null; });
    const target = this.host.seqTarget(this.id);
    if (d < 0 || !target?.dev || luck > p.chance.value) { this.later(t, () => this.rest(t)); return; }
    const end = p.gate.value > 0.98 ? null : t + dur * div * p.gate.value, hz = keyOf(this.host.home(), this.host.tuning(target)).degreeHz(d);
    this.later(t, () => { if (p.on.value) this.play(hz, t, end, this.loud(i)); });
  }
  silence() { super.silence(); this.now = -1; this.heard = null; }
}
