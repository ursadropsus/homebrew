// SPACE BAND: six players in one box, for floating, travelling, or a drink with a view. Its sound is 'hb-space' (kit/worklets/space-band.js).
// What they play is worked out step by step from tables, with chance as a hash of the bar, so a rack plays the same again:
//   VIBES  who the six are and how they play: ORBIT (no beat but a heart), VOYAGE (a sequence that keeps going), MOON LOUNGE (a hotel bar on the Moon, 1962)
//   TUNES  eight bars of chords and a melody, in the rack's key. Every tune goes with every vibe. All written for this module
//   LEAD   how many of the eight-bar rounds have the melody. In the others the choir comes forward
// LIFT-OFF: two bars of rumble without drums or bass, then everything at once. WEIGHTLESS (held): nothing that weighs anything plays.
// 16 places to a bar = the rack's steps; ORBIT takes two bars per chord at fast tempos. Each player is a part with a socket of its own (`space1:choir`).
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { hash, talking } from './dub.js';

export const PLAYERS = { drums: { label: 'drums' }, bass: { label: 'bass' }, chords: { label: 'chords' }, choir: { label: 'choir' }, bells: { label: 'bells' }, lead: { label: 'lead' } };
const NAMES = Object.keys(PLAYERS);
export const VIBES = ['orbit', 'voyage', 'moon lounge'];      // grows at the END, as does TUNES
// chords: [root, [notes]] a bar, half-tones above the key · lead: [bar, place in 16ths, half-tones above the key an octave up, length in 16ths]
export const TUNES = {
  'blue marble': { about: 'bright and far away', chords: [[0, [7, 11, 14, 18]], [-3, [4, 12, 16, 19]], [-7, [5, 9, 11, 16]], [-5, [2, 9, 12, 16]], [0, [7, 11, 14, 18]], [-3, [4, 12, 16, 19]], [-7, [5, 9, 11, 16]], [-5, [2, 9, 12, 16]]], lead: [[0, 0, 7, 12], [1, 0, 4, 8], [1, 8, 7, 8], [2, 0, 11, 12], [3, 0, 9, 16], [4, 0, 2, 16], [5, 0, 0, 8], [5, 8, 4, 8], [6, 0, -1, 16], [7, 0, 2, 16]] },
  'long way out': { about: 'minor, always on the move', chords: [[0, [0, 3, 7, 14]], [0, [0, 3, 7, 14]], [0, [0, 3, 7, 10]], [0, [0, 3, 7, 10]], [-4, [-4, 0, 3, 7]], [-4, [-4, 0, 3, 7]], [-2, [-2, 2, 5, 12]], [-2, [-2, 2, 5, 12]]], lead: [[0, 0, 7, 12], [0, 12, 10, 4], [1, 0, 12, 16], [2, 0, 10, 6], [2, 6, 7, 10], [3, 0, 3, 16], [4, 0, 7, 12], [4, 12, 5, 4], [5, 0, 3, 8], [5, 8, 7, 8], [6, 0, 5, 12], [6, 12, 2, 4], [7, 0, 0, 16]] },
  'bar with a view': { about: 'smooth, with a sideways step', chords: [[0, [-1, 2, 4, 7]], [5, [-3, 0, 4, 7]], [2, [-3, 0, 2, 5]], [7, [-1, 2, 5, 9]], [0, [-1, 2, 4, 7]], [-3, [-5, 0, 2, 4]], [2, [-3, 0, 4, 5]], [1, [-1, 3, 5, 9]]], lead: [[0, 0, 4, 8], [0, 8, 7, 8], [1, 0, 12, 12], [1, 12, 9, 4], [2, 0, 5, 8], [2, 8, 2, 8], [3, 0, 5, 6], [3, 6, 2, 10], [4, 0, 7, 12], [4, 12, 4, 4], [5, 0, -1, 6], [5, 6, 0, 10], [6, 0, 5, 12], [6, 12, 4, 4], [7, 0, 3, 16]] },
  'dark side': { about: 'low and uneasy', chords: [[0, [0, 3, 7, 14]], [0, [0, 3, 7, 14]], [1, [1, 5, 8, 12]], [1, [1, 5, 8, 12]], [-4, [-4, 0, 3, 7]], [5, [0, 3, 5, 8]], [7, [-1, 2, 5, 7]], [0, [0, 3, 7, 12]]], lead: [[0, 0, 7, 16], [1, 0, 3, 8], [1, 8, 2, 8], [2, 0, 0, 12], [2, 12, 1, 4], [3, 0, 5, 16], [4, 0, 3, 16], [5, 0, 8, 8], [5, 8, 7, 8], [6, 0, 5, 8], [6, 8, 2, 8], [7, 0, 0, 16]] },
  'first light': { about: 'the sun comes round the edge', chords: [[0, [0, 4, 7, 14]], [-1, [2, 7, 11, 14]], [-3, [0, 4, 7, 9]], [5, [0, 4, 5, 9]], [2, [0, 2, 5, 9]], [-3, [0, 4, 7, 9]], [5, [0, 4, 5, 9]], [7, [0, 2, 7, 9]]], lead: [[0, 0, 4, 12], [0, 12, 7, 4], [1, 0, 2, 16], [2, 0, 0, 6], [2, 6, 4, 10], [3, 0, 9, 16], [4, 0, 5, 8], [4, 8, 9, 8], [5, 0, 7, 16], [6, 0, 4, 8], [6, 8, 0, 8], [7, 0, 2, 16]] },
  homesick: { about: 'warm, then a cloud', chords: [[0, [0, 4, 7, 11]], [4, [2, 4, 7, 11]], [5, [0, 4, 5, 9]], [5, [0, 2, 5, 8]], [0, [2, 4, 7, 11]], [-3, [0, 4, 7, 9]], [2, [0, 2, 5, 9]], [7, [-1, 2, 5, 9]]], lead: [[0, 0, 7, 16], [1, 0, 11, 8], [1, 8, 7, 8], [2, 0, 9, 12], [2, 12, 12, 4], [3, 0, 8, 16], [4, 0, 7, 12], [4, 12, 4, 4], [5, 0, 0, 16], [6, 0, 5, 8], [6, 8, 9, 8], [7, 0, 2, 16]] },
};
const SEQ = ['1', '8', '5', '8', '1', '3+', '5', '7', '1', '8', '5', '5+', '1', '3+', '7', '5'];      // which note of the chord each step of VOYAGE's sequence takes (+ = an octave up)
const pct = (id, label, d, more = {}) => ({ id, label, min: 0, max: 1, default: d, fmt: fmt.pct, ...more });

export class SpaceBand extends Device {
  static type = 'space';
  static family = 'instrument';
  static parts = PLAYERS;
  static partParams(p, k) { return { on: p[k], level: p[k + 'Vol'] }; }
  static params() {
    const on = (id, label) => ({ id, label, options: ['off', 'on'], default: 1 });
    return [
      on('on', 'plays'), ...NAMES.map(k => on(k, PLAYERS[k].label)), ...NAMES.map(k => pct(k + 'Vol', PLAYERS[k].label, 0.7)),
      { id: 'vibe', label: 'vibe', options: VIBES, default: 0 }, { id: 'tune', label: 'tune', options: Object.keys(TUNES), default: 0, detail() { return `${this.option} · ${TUNES[this.option].about}`; } },
      pct('solo', 'melody', 0.5, { fmt: v => (v < 0.02 ? 'never' : v > 0.98 ? 'always' : fmt.pct(v)) }), pct('busy', 'busy', 0.5), pct('open', 'brightness', 0.5), pct('drift', 'drift', 0.35), pct('echo', 'echo', 0.45), pct('hall', 'space', 0.5),
      { id: 'space', label: 'makes room', min: 0, max: 1, default: 0.5, fmt: v => (v ? fmt.pct(v) : 'never') }, pct('level', 'level', 0.7),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-space', { numberOfInputs: 0, numberOfOutputs: 7, outputChannelCount: Array(7).fill(2), processorOptions: { set: this.knobs(), first: [{ gate: this.gates() }] } }));
    this.lvl = this.gain(0); this.outs.out = { kind: 'audio', node: this.lvl }; this.desk = this.gain(0.25); const soft = this.ac.createWaveShaper(); soft.curve = GLUE; this.desk.connect(soft).connect(this.lvl); this.node.connect(this.desk, 6);
    this.parts = Object.fromEntries(NAMES.map((k, i) => { const out = this.gain(1), home = this.gain(1); this.node.connect(out, i); out.connect(home).connect(this.desk); return [k, { outs: { out: { kind: 'audio', node: out } }, home, p: SpaceBand.partParams(p, k) }]; }));
    this.seen = null; this.shown = []; this.liftAt = -99; this.node.port.onmessage = ({ data }) => { this.seen = data; };
    for (const k of NAMES) this.unsubs.push(p[k].on(() => this.say({ gate: this.gates() }))); this.watch();
  }
  // the lead's gate stays open: with its player out, the window is still there to be played by hand
  gates() { return NAMES.map(k => (k === 'lead' ? 1 : this.p[k].value)); }
  knobs() { const { p } = this, get = k => p[k].value; return { ...Object.fromEntries(NAMES.map((k, i) => ['vol' + i, get(k + 'Vol')])), vibe: get('vibe'), open: get('open'), drift: get('drift'), echo: get('echo'), hall: get('hall'), time: Math.min(1.8, (this.dur ?? 0.18) * [3, 3, 8 / 3][get('vibe')]) }; }
  say(m) { this.node.port.postMessage(m); }
  apply() { if (!this.lvl) return; this.to(this.lvl.gain, this.p.level.value ** 2 * 1.5, 0.04); if (!this.p.on.value && this.wasOn) this.say('hush'); this.wasOn = !!this.p.on.value; if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; if (!this.gone) this.say({ set: this.knobs() }); }); } }
  split(out) { for (const k of NAMES) this.to(this.parts[k].home.gain, out.has(k) ? 0 : 1, 0.015); }

  // ---------- playing ----------
  get slow() { return this.p.vibe.value === 0 && (this.dur ?? 0.18) < 0.156 ? 2 : 1; }      // ORBIT above 96 BPM: a bar of the tune is two of the rack's
  get tune() { return TUNES[this.p.tune.option]; }
  // where step s is: u = step of the tune, bar (0..7), i (0..15), round, whole = first step of a unit
  place(s) { const f = this.slow, u = Math.floor(s / f), bar = Math.floor(u / 16); return { u, bar: bar % 8, i: u % 16, round: Math.floor(bar / 8), n: bar, whole: s % f === 0 }; }
  says(s) { if (!this.p.on.value) return null; const [root, notes] = this.tune.chords[this.place(s).bar]; return [root, ...notes.filter(x => (x - root) % 12)]; }
  hz(semis) { return this.host.home() * 2 ** (semis / 12); }
  // a pitch near `mid` (Hz), whatever the key: chords stay where they sound well
  near(semis, mid) { let hz = this.hz(semis); while (hz < mid / Math.SQRT2) hz *= 2; while (hz >= mid * Math.SQRT2) hz /= 2; return hz; }
  // the four notes of a chord, closed up, the lowest at least from `low`
  voicing(notes, low) { return [...new Set(notes.map(x => ((x % 12) + 12) % 12))].map(x => { let hz = this.hz(x); while (hz < low) hz *= 2; while (hz >= low * 2) hz /= 2; return hz; }).sort((a, b) => a - b); }
  // does the melody play in this round? Spread evenly, and never decided by dice
  sings(round) { const v = this.p.solo.value, upTo = n => Math.floor(n * v + 0.5); return !!this.p.lead.value && upTo(round + 1) > upTo(round); }
  lifting(s) { const k = s - this.liftAt; return k >= 0 && k < 32 ? k : -1; }
  get top() { const h = this.host.home(); return h < 185 ? 2 : 1; }      // the melody's octave
  at(s) {
    const { p } = this, q = this.place(s); if (!q.whole) return []; const { u, bar, i, round, n } = q, f = this.slow, out = [], vibe = p.vibe.value, busy = p.busy.value, T = this.tune, [root, notes] = T.chords[bar], next = T.chords[(bar + 1) % 8][0], r = k => hash(u, k), rb = k => hash(n, k), add = (k, x) => out.push({ k, ...x }), lift = this.lifting(s), up = lift >= 0, float = this.floating, sings = this.sings(round), landed = s === this.liftAt + 32;
    const drum = (d, g, late = 0) => { if (!up && !float) add('drums', { d, g: g * (0.88 + 0.24 * r(d.length + 3)), late }); }, bass = (semis, len, g = 1, x = {}) => { if (!up && !float) add('bass', { hz: this.near(semis, 58), len, g, ...x }); };
    if (lift === 0) add('drums', { d: 'rumble', g: 1, len: 32 / f, lift: true }); if (up && lift % 4 === 0) add('bells', { hz: this.near(root + 7, 700) * 2 ** (lift / 32), len: 1, g: 0.3 + lift / 60, kind: 1 });
    if (landed && !float) { add('drums', { d: 'boom', g: 1 }); add('drums', { d: 'crash', g: 0.9 }); }
    if (T.lead && sings) for (const [b, at, semis, len] of T.lead) if (b === bar && at === i) add('lead', { hz: this.hz(semis) * this.top * 2, len: len * 0.98, g: 0.85 });
    if (vibe === 0) {                                                                           // ORBIT
      if (i === 0) { add('chords', { notes: this.voicing(notes, 190), len: 16, g: 1, kind: 0 }); bass(root, 15.5, 1, { kind: 0 }); if (!sings || bar >= 4) add('choir', { notes: this.voicing(notes, 380).slice(1, 3), len: 16, g: sings ? 0.7 : 1 }); }
      if (i === 0) drum('heart', 1); if (i === 6) drum('heart', 0.55); if (busy > 0.6 && i === 12 && r(2) < busy - 0.35) drum('tick', 0.7);
      if (i % 2 === 0 && r(11) < 0.08 + busy * 0.72) add('bells', { hz: this.near(notes[Math.floor(r(12) * notes.length)], r(13) < 0.5 ? 880 : 1500), len: 6, g: 0.65 + 0.35 * r(14), kind: 0, pan: 1.5 * r(15) - 0.75 }); if (i === 12 && rb(16) < 0.7) add('bells', { hz: this.near(root + 7, 900), len: 1, g: 0.5, kind: 1 });
    } else if (vibe === 1) {                                                                    // VOYAGE
      if (i === 0) { add('chords', { notes: this.voicing(notes, 200), len: 16, g: 0.75, kind: 0 }); if (!sings) add('choir', { notes: this.voicing(notes, 400).slice(1, 3), len: 16, g: 1 }); }
      const step = SEQ[i], third = [3, 4].find(x => notes.some(y => (((y - root - x) % 12) + 12) % 12 === 0)) ?? 12, seventh = [10, 11].find(x => notes.some(y => (((y - root - x) % 12) + 12) % 12 === 0)) ?? 12, off = { 1: 0, 8: 12, 5: 7, 7: seventh, '3+': 12 + third, '5+': 19 }[step];
      if (!float && (i % 2 === 0 || busy > 0.2) && (step !== '5+' || busy > 0.35)) add('bass', { hz: this.near(root, 98) * 2 ** (off / 12), len: 1.05, g: (i % 4 ? 0.74 : 1) * (up ? 0.5 + lift / 64 : 1), kind: 1, sweep: ((s % 256) / 256) });
      if (i % 4 === 0) drum('kick', 1); if (i % 4 === 2) drum('hat', 0.8); if (i % 4 && i % 4 !== 2 && busy > 0.55 && r(4) < busy) drum('hat', 0.4); if (busy > 0.25 && (i === 4 || i === 12)) drum('snare', 0.85); if (bar === 7 && i >= 12 && busy > 0.4) drum('snare', 0.4 + 0.12 * (i - 12));
      if (r(21) < busy * 0.24 && i % 2) add('bells', { hz: this.near(notes[Math.floor(r(22) * notes.length)], 1300), len: 2, g: 0.6, kind: 0, pan: 1.4 * r(23) - 0.7 });
    } else {                                                                                    // MOON LOUNGE: straight steps, moved to a lazy swing in play()
      const quiet = 0.85 + 0.15 * r(5), fifth = root === 1 ? 6 : 7;
      if (i === 0) bass(root, 5.4, 1, { kind: 2 }); if (i === 6) bass(root + fifth - 12, 1.8, 0.8, { kind: 2 }); if (i === 8) bass(root + fifth - 12, 5, 0.95, { kind: 2 }); if (i === 14) bass(next + (next <= root ? 1 : -1), 1.6, 0.8, { kind: 2 }); if (busy > 0.6 && i === 4 && rb(6) < busy) bass(notes[1], 3, 0.8, { kind: 2 });
      const hits = rb(7) < 0.5 ? [2, 8, 14] : [0, 6, 12]; if (hits.includes(i) || (busy > 0.65 && i === 10 && rb(8) < 0.5)) add('chords', { notes: this.voicing(notes, 235), len: 7, g: quiet, kind: 1 });
      if (i === 0 && !sings) add('choir', { notes: this.voicing(notes, 380).slice(1, 3), len: 16, g: 0.75 });
      if (i % 2 === 0) drum('shake', i % 8 === 4 ? 1 : 0.55); if (i === 4 || i === 12) drum('brush', 1); if (i === 0) drum('soft', 0.8); if (i === 6 && busy > 0.15) drum('bongo', 0.7); if (i === 10 && busy > 0.15) drum('conga', 0.8); if (busy > 0.5 && (i === 7 || i === 14) && r(9) < busy) drum('bongo', 0.45);
      if ((bar === 3 || bar === 7) && i >= 8) { const run = this.voicing(notes, 900); add('bells', { hz: run[(i - 8) % run.length] * (i - 8 >= run.length ? 2 : 1), len: 3, g: 0.5, kind: 0, pan: -0.7 + (i - 8) * 0.2 }); } else if (i % 4 === 2 && r(24) < busy * 0.25) add('bells', { hz: this.near(notes[Math.floor(r(25) * notes.length)], 1400), len: 3, g: 0.4, kind: 0, pan: 0.5 });
    }
    return out;
  }
  step(s, t, dur) { this.last = s; if (dur !== this.dur) { this.dur = dur; this.say({ set: { time: this.knobs().time } }); } queueMicrotask(() => { if (!this.gone) this.play(s, t, dur); }); }      // after a DUB VOICE has said what it does on this step
  play(s, t, dur) {
    const { p, host } = this; if (!p.on.value) return; const f = this.slow, room = p.space.value, talks = room ? talking(host, t, dur * 4) : 0, swing = p.vibe.value === 2 ? [0, 0.17, 0.67, 0.5][s % 4] * dur : 0, hits = [];
    for (const h of this.at(s)) {
      const g = NAMES.indexOf(h.k); if (!p[h.k].value) continue; if (talks && room > 0.3 && g > 3 && s % 8) continue;
      const e = { ...h, at: t + swing + (g === 5 ? 0 : (hash(s, 90 + g) - 0.5) * (p.vibe.value === 1 ? 0.002 : 0.008)) + 0.004, len: Math.max(0.04, (h.len ?? 1) * dur * f), g: h.g * (talks ? 1 - room * (g < 2 ? 0.2 : 0.6) : 1), step: s }; if (h.lift) e.id = 'lift'; hits.push(e);
      if (g) for (const hz of h.notes ?? [h.hz]) this.shown.push({ k: h.k, hz, t: e.at, g: e.g, len: e.len, pan: h.pan ?? 0 }); else { this.shown.push({ k: 'drums', d: h.d, t: e.at, g: e.g, len: e.len }); if (h.d !== 'rumble') host.struck?.(['heart', 'kick', 'soft', 'boom', 'conga'].includes(h.d) ? 'kick' : ['snare', 'brush', 'bongo'].includes(h.d) ? 'snare' : 'hat', e.at, this.id); }
    }
    if (this.shown.length > 160) this.shown.splice(0, 80); if (hits.length) this.say({ hits });
  }
  // the keys. LIFT-OFF starts at the next bar and lands two bars later
  liftOff() { const next = (Math.floor((this.last ?? 0) / 16) + 1) * 16; if (this.lifting(this.last ?? 0) >= 0 || this.liftAt === next) return false; this.liftAt = next; return true; }
  float(on) { if (this.floating === !!on) return; this.floating = !!on; this.say({ float: on ? 1 : 0 }); }
  // the lead in the player's own hands: hz null = let go
  hand(hz, loud = 0.8) { this.say({ hand: hz ? { hz, g: loud } : null }); }
  allNotesOff() { this.say('hush'); this.say({ hand: null }); this.float(false); this.liftAt = -99; this.shown = []; }
  dispose() { this.gone = true; for (const k of NAMES) { this.parts[k].outs.out.node.disconnect(); this.parts[k].home.disconnect(); } super.dispose(); }
}
// the band's own mix: leaves quiet things alone and never gets louder than 1.1. It is fed a quarter of the level
const GLUE = Float32Array.from({ length: 4097 }, (_, i) => Math.tanh((i / 2048 - 1) * 4 * 0.9) / 0.9);
