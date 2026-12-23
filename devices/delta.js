// DELTA BLUES: a slide guitar, its own bass under the thumb, a boot on the boards and, if you want, a harmonica. Slow, sad and mostly silence. Its sound is 'hb-delta' (kit/worklets/delta.js).
// What it plays is worked out from tables and rules, with chance as a hash of the bar, so a rack plays the same again:
//   FORMS     where the chords change: a chorus of twelve bars, eight, or none at all. Every four bars are a line: he sings (the glass), answers himself low down, and leaves room
//   LICKS     what the glass plays over each chord, a bar long, in thirds of a beat. The first two lines of a chorus begin with the same words, the third with others, as in the songs
//   FEELS     what thumb and foot do under it
//   SORROW    fewer words, longer slides, a deeper and slower shake, a lower blue note, softer and further behind the beat
// The guitar is tuned open, so its six strings are one chord at any place the glass lies: OPEN, in half-tones above the root. A beat has three thirds (12/8).
// A beat is four steps of the rack below 84 BPM, eight from there and sixteen from 168 on, so it stays slow whatever the others do.
// Each player is a part with a socket of its own (`delta1:slide`); without a cable there they all go through OUT.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { hash, talking } from './dub.js';

export const PLAYERS = { slide: { label: 'slide' }, thumb: { label: 'thumb' }, foot: { label: 'boot' }, harp: { label: 'harmonica' } };
const NAMES = Object.keys(PLAYERS);
export const OPEN = [-5, 0, 7, 12, 16, 19];
const THUMB = 6, HAND = 8;      // strings in the worklet: 0-5 the glass, 6 and 7 the thumb, 8-13 the player's own
// lists grow at the END (params store the index). Chords: 0 the key, 5 the fourth, 7 the fifth
export const FORMS = {
  'twelve bars': [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7], 'early change': [0, 5, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7], 'eight bars': [0, 7, 5, 5, 0, 7, 0, 7], 'one chord': [0, 0, 0, 0],
};
// thumb: per beat of a bar [third, half-tones above the chord's low note, loud]; foot: [third, loud]
export const FEELS = {
  'slow drag': { thumb: [[[0, 0, 0.8]], [[0, 7, 0.55], [2, 7, 0.4]], [[0, 0, 0.7]], [[0, 7, 0.55], [2, 0, 0.45]]], foot: [[[0, 0.8]], [[0, 0.5]], [[0, 0.8]], [[0, 0.5]]] },
  shuffle: { thumb: [[[0, 0, 0.8], [0, 7, 0.5], [2, 0, 0.5], [2, 7, 0.35]], [[0, 0, 0.7], [0, 9, 0.5], [2, 0, 0.5], [2, 9, 0.35]], [[0, 0, 0.8], [0, 10, 0.5], [2, 0, 0.5], [2, 10, 0.35]], [[0, 0, 0.7], [0, 9, 0.5], [2, 0, 0.5], [2, 9, 0.35]]], foot: [[[0, 0.8], [2, 0.3]], [[0, 0.6]], [[0, 0.8], [2, 0.3]], [[0, 0.6]]] },
  'hill stomp': { thumb: [[[0, 0, 0.9], [2, 12, 0.6]], [[1, 10, 0.55], [2, 12, 0.6]], [[0, 0, 0.8], [2, 7, 0.5]], [[0, 10, 0.6], [1, 7, 0.45], [2, 0, 0.6]]], foot: [[[0, 1], [2, 0.45]], [[0, 0.8], [2, 0.4]], [[0, 1], [2, 0.45]], [[0, 0.8], [2, 0.5]]] },
  walking: { thumb: [[[0, 0, 0.8]], [[0, 4, 0.6]], [[0, 7, 0.65]], [[0, 9, 0.6], [2, 7, 0.4]]], foot: [[[0, 0.55]], [[0, 0.75]], [[0, 0.55]], [[0, 0.75]]] },
  alone: { thumb: [[[0, 0, 0.7]], [], [], []], foot: [[], [], [], []] },
};
// a note: [third it starts at, half-tones above the root, { from: the glass comes from there, two: the string beside it too, to: [[third, where, seconds]], shake: [third, how deep], off: third, g }]. x.4 = the blue note, between two frets
const n = (at, semis, x = {}) => ({ at, n: semis, ...x });
export const LICKS = {
  cry: [n(0, 31, { from: 28.4, over: 0.26, two: 1, g: 0.9, shake: [1.6, 0.42] }), n(5, 31, { g: 0.62, to: [[5.5, 27.4, 0.24], [8, 24, 0.42]], shake: [9.3, 0.5], off: 11.7 })],
  call: [
    [n(1, 27.4, { from: 24, over: 0.3, g: 0.8, shake: [2.4, 0.25], to: [[4, 24, 0.34]] }), n(6, 29, { from: 27.4, over: 0.18, g: 0.6 }), n(7, 31, { from: 29, over: 0.22, g: 0.8, shake: [8.2, 0.45], off: 11.6 })],
    [n(0, 24, { from: 22, over: 0.2, g: 0.7 }), n(2, 27.4, { from: 26, over: 0.14, g: 0.7 }), n(3, 24, { g: 0.6 }), n(5, 22, { from: 21, over: 0.12, g: 0.65, to: [[6, 24, 0.34]], shake: [7.2, 0.5], off: 11.5 })],
    [n(3, 31, { from: 26, over: 0.55, two: 1, g: 0.85, shake: [5, 0.5], to: [[9, 29, 0.3], [10, 27.4, 0.3]], off: 11.8 })],
    [n(0, 31, { from: 29.6, over: 0.12, g: 0.8 }), n(1, 31, { from: 30, over: 0.1, g: 0.55 }), n(2, 31, { from: 29.6, over: 0.12, g: 0.75, shake: [3, 0.3] }), n(5, 29, { g: 0.6, to: [[6, 27.4, 0.26], [7, 24, 0.36]], shake: [8, 0.5], off: 11.5 })],
  ],
  echo: [
    [n(2, 15.4, { from: 14, over: 0.16, g: 0.6, to: [[3.2, 12, 0.3]], off: 4.9 }), n(5, 10, { from: 8.6, over: 0.18, g: 0.55, to: [[6.2, 12, 0.36]], shake: [7.4, 0.45], off: 10.6 })],
    [n(1, 19, { from: 17, over: 0.24, g: 0.6, to: [[2.6, 15.4, 0.25], [4, 12, 0.35]], shake: [5.5, 0.45], off: 9.4 })],
    [n(3, 12, { from: 10, over: 0.32, two: 1, g: 0.55, shake: [4.5, 0.5], off: 9.4 })],
    [n(2, 22, { from: 20, over: 0.2, g: 0.55 }), n(4, 19, { g: 0.55, to: [[5, 15.4, 0.3], [6.5, 12, 0.4]], shake: [7.6, 0.45], off: 10.8 })],
  ],
  four: [
    [n(0, 24, { from: 22.4, over: 0.24, two: 1, g: 0.8, shake: [1.4, 0.36] }), n(5, 24, { g: 0.6, to: [[5.6, 27.4, 0.3]], shake: [6.6, 0.3] }), n(8, 27.4, { g: 0.45, to: [[8.6, 22, 0.4]], shake: [9.6, 0.36], off: 11.6 })],
    [n(0, 29, { from: 27, over: 0.3, g: 0.8, shake: [1.6, 0.4], to: [[5, 27.4, 0.3], [7, 24, 0.4]], off: 11.2 })],
    [n(1, 21, { from: 19, over: 0.26, two: 1, g: 0.65, shake: [2.4, 0.35], off: 5.2 }), n(6, 24, { from: 22, over: 0.2, g: 0.7, to: [[8, 22, 0.3], [9, 20, 0.3]], off: 11.4 })],
  ],
  five: [
    [n(0, 26, { from: 24, over: 0.32, two: 1, g: 0.8, shake: [1.6, 0.4], off: 5.6 }), n(6, 29, { from: 27.4, over: 0.2, g: 0.65, to: [[7.4, 26, 0.3]], shake: [8.6, 0.4], off: 11.5 })],
    [n(0, 31, { from: 29, over: 0.28, two: 1, g: 0.85, shake: [1.6, 0.45], to: [[6, 29, 0.3], [8, 26, 0.4]], off: 11.6 })],
  ],
  turn: [
    [n(0, 24, { from: 22.6, over: 0.12, two: 1, g: 0.7, off: 2.4 }), n(3, 22, { two: 1, g: 0.6, off: 5.4 }), n(6, 21, { two: 1, g: 0.6, off: 8.4 }), n(9, 20, { two: 1, g: 0.55, to: [[10, 19, 0.2]], off: 11.8 })],
    [n(1, 27.4, { from: 24, over: 0.3, g: 0.7, to: [[3, 24, 0.3]] }), n(5, 22, { g: 0.55, to: [[6, 19, 0.36]] }), n(8, 15.4, { from: 17, over: 0.2, g: 0.55, to: [[9, 12, 0.34]], shake: [10, 0.4], off: 11.8 })],
  ],
  last: [[n(0, 26, { from: 24.6, over: 0.3, two: 1, g: 0.65, shake: [1.6, 0.45], off: 8 })], [n(3, 19, { from: 17, over: 0.36, two: 1, g: 0.6, shake: [4.6, 0.45], off: 10 })]],
};
// what the harmonica breathes behind him: [third, half-tones above the root (two at once), thirds long]
const BREATH = { 0: [[3, [12, 16], 6], [6, [19, 22], 5]], 5: [[2, [17, 21], 8]], 7: [[2, [14, 19], 5], [7, [17, 21], 4]] };
const SWEET = [0, 3.4, 5, 7, 10, 12];
export const GUITARS = ['steel', 'wood'];
const pct = (id, label, d) => ({ id, label, min: 0, max: 1, default: d, fmt: fmt.pct });

export class DeltaBlues extends Device {
  static type = 'delta';
  static family = 'instrument';
  static parts = PLAYERS;
  static partParams(p, k) { return { on: p[k], level: p[k + 'Vol'] }; }
  static params() {
    const on = (id, label, d = 1) => ({ id, label, options: ['off', 'on'], default: d });
    return [
      on('on', 'plays'), ...NAMES.map(k => on(k, PLAYERS[k].label, k === 'harp' ? 0 : 1)), ...NAMES.map(k => pct(k + 'Vol', PLAYERS[k].label, 0.7)),
      { id: 'guitar', label: 'guitar', options: GUITARS, default: 0 }, { id: 'form', label: 'form', options: Object.keys(FORMS), default: 0 }, { id: 'feel', label: 'feel', options: Object.keys(FEELS), default: 0 },
      { id: 'sorrow', label: 'sorrow', min: 0, max: 1, default: 0.55, fmt: v => (v < 0.02 ? 'a good night' : v > 0.98 ? 'nothing left' : fmt.pct(v)) }, pct('talk', 'licks', 0.6), pct('shake', 'shake', 0.55), pct('glass', 'glass', 0.4), pct('heel', 'heel', 0.5),
      { id: 'space', label: 'makes room', min: 0, max: 1, default: 0.6, fmt: v => (v ? fmt.pct(v) : 'never') }, pct('room', 'porch', 0.35), pct('dust', 'old record', 0.1), pct('level', 'level', 0.7),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-delta', { numberOfInputs: 0, numberOfOutputs: 5, outputChannelCount: [2, 2, 2, 2, 2], processorOptions: { set: this.knobs(), first: [{ gate: this.gates() }] } }));
    this.lvl = this.gain(0); this.outs.out = { kind: 'audio', node: this.lvl }; this.desk = this.gain(0.25); const soft = this.ac.createWaveShaper(); soft.curve = GLUE; this.desk.connect(soft).connect(this.lvl); this.node.connect(this.desk, 4);
    this.parts = Object.fromEntries(NAMES.map((k, i) => { const out = this.gain(1), home = this.gain(1); this.node.connect(out, i); out.connect(home).connect(this.desk); return [k, { outs: { out: { kind: 'audio', node: out } }, home, p: DeltaBlues.partParams(p, k) }]; }));
    this.seen = null; this.origin = 0; this.crying = null; this.mine = null; this.node.port.onmessage = ({ data }) => { this.seen = data; };
    for (const k of NAMES) this.unsubs.push(p[k].on(() => this.say({ gate: this.gates() })));
    this.watch();
  }
  gates() { return NAMES.map(k => this.p[k].value); }
  knobs() { const { p } = this, get = k => p[k].value; return { ...Object.fromEntries(NAMES.map((k, i) => ['vol' + i, get(k + 'Vol')])), guitar: get('guitar'), glass: get('glass'), room: get('room'), dust: get('dust') }; }
  say(m) { this.node.port.postMessage(m); }
  apply() {
    if (!this.lvl) return; this.to(this.lvl.gain, this.p.level.value ** 2 * 1.75, 0.04);
    if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; this.say({ set: this.knobs() }); }); }
  }
  split(out) { for (const k of NAMES) this.to(this.parts[k].home.gain, out.has(k) ? 0 : 1, 0.015); }

  // ---------- playing ----------
  hz(semis) { return this.host.home() / 2 * 2 ** (semis / 12); }
  get form() { return FORMS[this.p.form.option]; }
  static steps(bpm) { return bpm < 84 ? 4 : bpm < 168 ? 8 : 16; }
  // where beat b is: which bar of the chorus, and which chorus
  now(b) { const bars = this.form.length, at = b - this.origin, bar = Math.floor(at / 4); return { bar: ((bar % bars) + bars) % bars, chorus: Math.floor(bar / bars), beat: ((at % 4) + 4) % 4, cry: !!this.crying && b >= this.crying && b < this.crying + 4 }; }
  // what the glass plays in a bar of the chorus: a lick or nothing
  lickAt(bar, chorus) {
    const form = this.form, chord = form[bar], line = Math.floor(bar / 4), w = bar % 4, end = form.length > 4 ? form.length - bar : 9, r = k => hash(chorus * 16 + bar, 300 + k), talk = this.p.talk.value * (1.1 - 0.3 * this.p.sorrow.value), of = (list, x) => list[Math.floor(x * list.length)];
    if (end === 1) return r(0) < 0.5 + talk * 0.5 ? of(LICKS.last, r(1)) : null; if (end === 2) return of(LICKS.turn, r(1));
    if (w === 0) { if (r(0) > 0.45 + talk) return null; if (chord === 5) return of(LICKS.four, r(1)); if (chord === 7) return of(LICKS.five, r(1)); const words = hash(chorus * 3 + (line > 1 ? 1 : 0), 310); return words < 0.3 ? LICKS.cry : of(LICKS.call, hash(chorus * 3 + (line > 1 ? 1 : 0), 311)); }
    if (w === 1) return r(0) < 0.35 + talk ? (chord === 5 ? of(LICKS.four, r(1)) : chord === 7 ? of(LICKS.five, r(1)) : of(LICKS.echo, r(1))) : null;
    if (r(0) > talk * (w === 2 ? 0.75 : 0.5)) return null; return chord === 5 ? of(LICKS.four, r(1)) : chord === 7 ? of(LICKS.five, r(1)) : of(LICKS.echo, r(1));
  }
  // a lick as things to do, in thirds from its first beat. The glass takes the string where it has the least way to go, never beyond the 17th fret
  strings(lick) {
    let fret = 12, last = -1; const out = [], sad = this.p.sorrow.value, blue = x => (Math.abs(x % 1 - 0.4) < 0.01 ? Math.floor(x) + 0.55 - 0.35 * sad : x), deep = this.p.shake.value * (0.9 + 0.75 * sad), slow = 0.65 + 0.95 * sad;
    for (const q of lick) {
      const high = Math.max(q.n, ...(q.to ?? []).map(t => t[1])), low = Math.min(q.n, q.from ?? q.n, ...(q.to ?? []).map(t => t[1])), can = [2, 3, 4, 5].filter(s => low - OPEN[s] >= 0 && high - OPEN[s] <= 17), s = (can.length ? can : [5]).sort((a, b) => Math.abs(q.n - OPEN[a] - fret) - Math.abs(q.n - OPEN[b] - fret))[0], both = q.two ? [[s, 0, 1], [s - 1, OPEN[s - 1] - OPEN[s], 0.6]] : [[s, 0, 1]];
      if (last >= 0) for (const k of [last, last - 1]) if (!both.some(b => b[0] === k)) out.push({ at: q.at, do: 'damp', s: k, fast: 16 });
      for (const [k, d, g] of both) {
        out.push({ at: q.at, late: k === s ? 0 : 0.014, do: 'pluck', s: k, n: blue(q.n) + d, g: q.g * g * (1.08 - 0.3 * sad), ...(q.from !== undefined ? { from: blue(q.from) + d, over: q.over * slow } : {}) });
        for (const [at, to, over] of q.to ?? []) out.push({ at, do: 'slide', s: k, n: blue(to) + d, over: over * slow }); if (q.shake) out.push({ at: q.shake[0], do: 'shake', s: k, deep: q.shake[1] * deep, rate: 5.7 - 1.3 * sad }); if (q.off) out.push({ at: q.off, do: 'damp', s: k, fast: 9 - 4 * sad });
      }
      fret = (q.to?.at(-1)[1] ?? q.n) - OPEN[s]; last = s;
    }
    return out;
  }
  // everything that starts in beat b: [{ k: whose, at: thirds, ... }]
  at(b) {
    const { p } = this, { bar, chorus, beat, cry } = this.now(b), chord = this.form[bar], F = FEELS[p.feel.option], sad = p.sorrow.value, out = [], r = k => hash(b, 330 + k), low = chord === 7 ? -5 : chord, from = beat * 3, mine = q => q.at >= from && q.at < from + 3;
    const lick = cry ? LICKS.cry : this.lickAt(bar, chorus); if (lick) out.push(...this.strings(lick).filter(mine).map(q => ({ ...q, k: 'slide', at: q.at - from })));
    const ends = this.form.length > 4 && bar === this.form.length - 1; for (const [at, semis, g] of F.thumb[beat]) if (!(sad > 0.7 && at && r(at) < (sad - 0.6) * 1.6) && !(ends && beat > 1)) out.push({ k: 'thumb', at, do: 'pluck', s: THUMB + (semis > 4 || (semis && F === FEELS.walking) ? 1 : 0), n: low + semis - (low + semis > 14 ? 12 : 0), g: g * (0.75 - 0.2 * sad) * (0.9 + 0.2 * r(4 + at)), dull: 0.25 + 0.65 * p.heel.value });
    for (const [at, g] of F.foot[beat]) if (!(sad > 0.8 && beat % 2)) out.push({ k: 'foot', at, do: 'stomp', g: g * (0.9 + 0.2 * r(8 + at)) * (1 - 0.35 * sad) });
    if (!cry && (bar % 4 > 1 || chord || !lick)) for (const [at, notes, len] of BREATH[chord]) if (mine({ at }) && hash(chorus * 16 + bar, 340 + at) < 0.75) out.push({ k: 'harp', at: at - from, do: 'blow', notes, len: len * (0.85 + 0.3 * sad), g: 0.75 - 0.2 * sad });
    return out;
  }
  step(s, t, dur) { const k = DeltaBlues.steps(15 / dur); if (k !== this.per) { this.per = k; this.origin = 0; this.crying = null; } this.lastStep = s; if (s % k === 0) queueMicrotask(() => { if (!this.gone) this.play(s / k, t, dur * k); }); }
  // the chord it plays on step s of the rack, root first, in half-tones above the key (for a GLITCHER)
  says(s) { if (!this.p.on.value) return null; const n = this.form[this.now(Math.floor(s / (this.per ?? 4))).bar]; return [n, n + 4, n + 7]; }
  play(b, t, dur) {
    const { p, host } = this; if (!p.on.value) return; this.last = b; const room = p.space.value, talks = room ? talking(host, t, dur) : 0, hits = [];
    for (const e of this.at(b)) {
      if (!p[e.k].value) continue; if (talks && e.do === 'pluck' && e.k === 'slide' && room > 0.3) e.g *= 1 - room * 0.75; if (talks && e.k === 'harp' && room > 0.05) continue;
      const lag = e.k === 'slide' ? 0.012 + 0.07 * p.sorrow.value : e.k === 'harp' ? 0.03 : e.k === 'thumb' ? 0.008 : 0, q = { ...e, at: t + e.at * dur / 3 + lag + (e.late ?? 0) + (hash(b, 350 + e.at * 7) - 0.5) * 0.01 }; delete q.late;
      if (e.n !== undefined) q.hz = this.hz(e.n); if (e.from !== undefined) q.from = this.hz(e.from); if (e.notes) { q.notes = e.notes.map(x => this.hz(x)); q.len = e.len * dur / 3; } hits.push(q); if (e.k === 'foot') host.struck?.('kick', q.at, this.id);
    }
    if (hits.length) this.say({ hits });
  }
  // the keys: a cry on the next beat, and the last two bars of the chorus from the next bar on
  cry() { this.crying = (this.last ?? 0) + 1; if (this.crying === 0) this.crying = 1; }
  turn() { const next = (this.last ?? 0) + 1, bar = next + ((4 - ((next - this.origin) % 4)) % 4); this.origin = bar - Math.max(0, this.form.length - 2) * 4; }
  // the glass in the player's hand. fret can be anywhere; near a good note it is drawn there, and held still it begins to shake
  pull(semis) { const o = Math.floor(semis / 12) * 12, near = SWEET.map(x => x + o).sort((a, b) => Math.abs(a - semis) - Math.abs(b - semis))[0], d = semis - near, far = 0.9; return Math.abs(d) < far ? near + d * (Math.abs(d) / far) ** 1.6 : semis; }
  hand(s, fret, how) {
    const at = this.ac.currentTime, say = x => this.say({ hits: [{ k: 'hand', at, s: HAND + s, ...x }] }); if (how === 'off') { say({ do: 'damp', fast: 7 }); this.mine = null; return; }
    const hz = this.hz(this.pull(OPEN[s] + fret)); if (how === 'pick') { say({ do: 'pluck', hz, from: hz, over: 0.01, g: 0.8 }); this.mine = { s, hz }; } else if (how === 'still') say({ do: 'shake', deep: this.p.shake.value * 0.8, rate: 5.2 - 0.9 * this.p.sorrow.value }); else { say({ do: 'chase', hz }); if (this.mine) this.mine.hz = hz; }
  }
  fretOf(s, hz) { return 12 * Math.log2(hz / this.hz(OPEN[s])); }
  allNotesOff() { this.say('hush'); this.crying = null; }
  dispose() { this.gone = true; for (const k of NAMES) { this.parts[k].outs.out.node.disconnect(); this.parts[k].home.disconnect(); } super.dispose(); }
}
// the module's own mix: leaves quiet things alone and never gets louder than 1.1. It is fed a quarter of the level
const GLUE = Float32Array.from({ length: 4097 }, (_, i) => Math.tanh((i / 2048 - 1) * 4 * 0.9) / 0.9);
