// RIDDIM SECTION: a reggae rhythm section in one box: drums, bass, skank (the chop on the off-beat) and bubble (the organ between the chops). Its sound is 'hb-riddim' (kit/worklets/riddim.js).
// What it plays is worked out step by step from tables and rules, with chance as a hash of the bar, so a rack plays the same again:
//   BEATS     which drums go where. RIDDIMS: chords and a bass line that belong together, in the rack's key
//   DUB       the mixing engineer: takes players out for four bars at a time and throws hits into the echo
//   LAZY, SHUFFLE   how late they are, and how far the off-beats lean
//   ROOM      makes way for a DUB VOICE in the same rack: quieter while it talks, out of the way when a word is thrown
// Everything is counted in units: 16 to a bar as reggae is counted ("one drop" = the third beat). At slow tempos that bar is half a bar of the rack.
// Each player is a part with a socket of its own (`riddim1:bass`); without a cable there they all go through OUT.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { TIMES, hash, talking } from './dub.js';

export const PLAYERS = { drums: { label: 'drums' }, bass: { label: 'bass' }, skank: { label: 'skank' }, bubble: { label: 'bubble' } };
const NAMES = Object.keys(PLAYERS);
// x = hit, X = accent, g = quiet. Two bars where it's 32 long. Lists grow at the END (params store the index)
export const BEATS = {
  'one drop': { lanes: { kick: '........X.......', stick: '........X.......', hat: 'x.g.X.g.x.g.X.g.', shaker: '..g...g...g...g.' }, ghosts: [['stick', 14], ['stick', 3], ['kick', 15]] },
  rockers: { lanes: { kick: 'X.......X.......', snare: '........X.......', hat: 'x.x.X.x.x.x.X.x.', open: '..............g.' }, ghosts: [['kick', 6], ['kick', 14], ['stick', 11], ['stick', 5]] },
  steppers: { lanes: { kick: 'X...X...X...X...', stick: '........x.....g.', hat: '..x...x...x...x.', shaker: 'g.x.g.x.g.x.g.x.' }, ghosts: [['stick', 3], ['stick', 6], ['high', 14]] },
  dancehall: { lanes: { kick: 'X...............X...............', snare: '......x.....X.........x.....X...', hat: 'x...g...x...g...x...g...x...g...', shaker: '..g...g...g...g...g...g...g...g.' }, ghosts: [['kick', 14], ['stick', 10], ['high', 13]] },
  'half-time': { lanes: { kick: 'X.....................x.........', snare: '................X...............', hat: 'x...g...x...g...x...g...x..gg...', open: '............................g...' }, ghosts: [['kick', 10], ['stick', 13], ['kick', 3]], slow: true },
};
// chords: [unit, steps of the half-tone scale above the key, minor?]; line: [unit, half-tones above the key, how many units long], both over two bars; turn: what the line does in the second bar of every other round.
// All of them written for this module
export const RIDDIMS = {
  harbour: { about: 'minor, two chords', chords: [[0, 0, 1], [16, 5, 1]], line: [[2, 0, 2], [4, 0, 2], [6, 3, 2], [8, 5, 3], [11, 3, 1], [12, 0, 3], [18, 5, 2], [20, 5, 2], [22, 3, 2], [24, 0, 4], [28, -5, 2], [30, -2, 2]], turn: [[18, 5, 2], [20, 8, 2], [22, 7, 2], [24, 5, 4], [28, 3, 2], [30, -2, 2]] },
  'night bus': { about: 'minor, rolling', chords: [[0, 0, 1], [16, -2, 0]], line: [[0, 0, 3], [4, 7, 2], [6, 7, 1], [7, 10, 1], [8, 7, 3], [12, 3, 2], [14, 0, 2], [16, -2, 3], [20, 5, 2], [22, 5, 2], [24, 2, 3], [28, -2, 3]], turn: [[16, -2, 3], [20, 2, 2], [22, 5, 2], [24, 10, 3], [28, 5, 2], [30, 2, 2]] },
  'long road': { about: 'minor, one chord', chords: [[0, 0, 1]], line: [[0, 0, 2], [3, 0, 2], [6, 0, 1], [8, -5, 2], [11, -2, 2], [14, -5, 1], [16, 0, 2], [19, 0, 2], [22, 3, 2], [26, -2, 2], [28, -5, 3]], turn: [[16, 0, 2], [19, 7, 2], [22, 5, 2], [24, 3, 2], [26, 0, 2], [28, -2, 3]] },
  salt: { about: 'major, two chords', chords: [[0, 0, 0], [16, 5, 0]], line: [[2, 0, 2], [4, 4, 2], [6, 7, 2], [10, 9, 2], [12, 7, 3], [18, 5, 2], [20, 9, 2], [22, 12, 2], [24, 9, 2], [26, 5, 2], [28, 7, 2], [30, -1, 2]], turn: [[18, 5, 2], [20, 5, 2], [22, 4, 2], [24, 2, 4], [30, -1, 2]] },
  lantern: { about: 'major, bittersweet', chords: [[0, 0, 0], [16, 2, 1]], line: [[0, 0, 4], [6, 7, 2], [8, 4, 3], [12, 0, 2], [14, 1, 2], [16, 2, 4], [22, 9, 2], [24, 5, 3], [28, 2, 2], [30, -1, 2]], turn: [[16, 2, 4], [22, 5, 2], [24, 9, 3], [28, 7, 2], [30, -1, 2]] },
  undertow: { about: 'minor, three chords', chords: [[0, 0, 1], [16, -4, 0], [24, -2, 0]], line: [[0, 0, 5], [6, 0, 2], [10, 3, 2], [12, 7, 3], [16, -4, 5], [22, 3, 2], [24, -2, 4], [30, -2, 2]], turn: [[16, -4, 3], [20, 0, 2], [22, 3, 2], [24, 5, 3], [28, 2, 2], [30, -2, 2]] },
};
export const CHOPS = ['guitar', 'piano', 'both'];
const LOUD = { X: 1, x: 0.75, g: 0.34 };
// ms behind the beat with LAZY all the way up
const LATE = { kick: 0, stick: 14, snare: 16, hat: 5, open: 5, shaker: 3, high: 12, low: 12, crash: 0, bass: 20, skank: 30, bubble: 14 };
const pct = (id, label, d) => ({ id, label, min: 0, max: 1, default: d, fmt: fmt.pct });

// who the engineer leaves in for the four bars number `four` of a riddim. → [drums, bass, skank, bubble]. The bass goes last, and never together with the drums
export function mix(four, dub) {
  if (four % 4 === 0 && dub < 0.95) return [1, 1, 1, 1];
  const r = k => hash(four, 40 + k), drums = r(0) < dub ** 1.5 * 0.4 ? 0 : 1, bass = drums && r(1) < dub ** 2 * 0.25 ? 0 : 1; return [drums, bass, r(2) < dub * 0.75 ? 0 : 1, r(3) < dub * 0.8 ? 0 : 1];
}
// everything that starts in unit u: [{ k, g, len (units), semis | chord, send, spring }]
export function unitAt(u, { beat, riddim, dub }) {
  const out = [], B = BEATS[beat], R = RIDDIMS[riddim], bar = Math.floor(u / 16), i = u % 16, eight = bar % 8, r = k => hash(u, k), echo = dub > 0 ? 1 : 0;
  const last = eight === 7, fills = last && hash(bar, 5) < 0.75, rolling = fills && i >= 10;
  if (u % 128 === 0 && u) out.push({ k: 'crash', g: 0.5, spring: 0.3 });
  for (const [k, p] of Object.entries(B.lanes)) { const c = p[u % p.length]; if (c === '.' || (rolling && k !== 'kick')) continue; const back = k === 'stick' || k === 'snare', far = back && c === 'X' && r(11) < echo * (0.06 + dub * 0.4); out.push({ k, g: LOUD[c] * (0.88 + 0.24 * r(1)), send: far ? 1 : 0, spring: far ? 0.9 : back ? 0.12 : 0 }); }
  B.ghosts.forEach(([k, at], n) => { if (at === i && hash(bar, 30 + n) < 0.3) out.push({ k, g: 0.4 + 0.25 * r(2), spring: 0.1 }); });
  // the fill: timbales tumbling into the next eight bars
  if (rolling && (i % 2 === 0 || hash(bar, 6) < 0.5)) out.push({ k: r(3) < 0.55 - (i - 10) * 0.06 ? 'high' : 'low', g: 0.6 + 0.07 * (i - 10), send: i === 15 || i === 14 ? 0.8 : 0.1, spring: 0.35 });
  // bass line, at half speed for a slow beat
  const slow = B.slow ? 2 : 1, v = u / slow, round = Math.floor(v / 32), w = v % 32;
  if (Number.isInteger(v)) { const line = round % 2 && w >= 16 ? R.turn : R.line, n = line.find(q => q[0] === w); if (n) out.push({ k: 'bass', semis: n[1], len: n[2] * slow * 0.86, g: 0.86 + 0.14 * r(4), send: r(12) < dub * 0.07 ? 0.7 : 0 }); }
  const here = Math.floor(v) % 32, chord = R.chords.filter(q => q[0] <= here).at(-1);
  if (i === 4 || i === 12) { const far = r(13) < echo * (0.05 + dub * 0.35); out.push({ k: 'skank', chord, len: 0.75, g: (i === 12 ? 1 : 0.92) * (0.9 + 0.1 * r(5)), send: far ? 1 : 0.08, spring: far ? 0.6 : 0.1 }); if (hash(bar >> 1, 7) < 0.3) out.push({ k: 'skank', chord, len: 0.4, g: 0.55, after: 1, send: 0.05, spring: 0.05 }); }
  if (i % 4 === 2) out.push({ k: 'bubble', chord, low: true, len: 0.9, g: 0.75 + 0.15 * r(6), send: r(14) < dub * 0.12 ? 0.9 : 0.04 });
  if (i % 8 === 4) out.push({ k: 'bubble', chord, len: 0.8, g: 0.9, send: 0.05 });
  return out;
}
// the band's own mix: leaves quiet things alone and never gets louder than 1.1. It is fed a quarter of the level
const GLUE = Float32Array.from({ length: 4097 }, (_, i) => Math.tanh((i / 2048 - 1) * 4 * 0.9) / 0.9);
const groupOf = k => (k === 'bass' ? 1 : k === 'skank' ? 2 : k === 'bubble' ? 3 : 0);

export class Riddim extends Device {
  static type = 'riddim';
  static family = 'instrument';
  static parts = PLAYERS;
  static partParams(p, k) { return { on: p[k], level: p[k + 'Vol'] }; }
  static params() {
    const on = (id, label) => ({ id, label, options: ['off', 'on'], default: 1 });
    return [
      on('on', 'plays'), ...NAMES.map(k => on(k, k)), ...NAMES.map(k => pct(k + 'Vol', k, 0.7)),
      { id: 'beat', label: 'beat', options: Object.keys(BEATS), default: 0 },
      { id: 'line', label: 'riddim', options: Object.keys(RIDDIMS), default: 0, detail() { return `${this.option} · ${RIDDIMS[this.option].about}`; } },
      { id: 'dub', label: 'dub', min: 0, max: 1, default: 0.35, fmt: v => (v < 0.01 ? 'plays it straight' : fmt.pct(v)) },
      pct('lazy', 'lazy', 0.4), pct('shuffle', 'shuffle', 0.3),
      { id: 'room', label: 'makes room', min: 0, max: 1, default: 0.6, fmt: v => (v ? fmt.pct(v) : 'never') },
      pct('echo', 'echo', 0.6), { id: 'time', label: 'echo time', options: Object.keys(TIMES), mod: true, default: 4 }, pct('again', 'repeats', 0.5), pct('spring', 'springs', 0.45),
      { id: 'weight', label: 'bass weight', min: 0, max: 1, default: 0.55, fmt: fmt.pct }, { id: 'chop', label: 'skank on', options: CHOPS, default: 0 }, pct('level', 'level', 0.7),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-riddim', { numberOfInputs: 0, numberOfOutputs: 5, outputChannelCount: [2, 2, 2, 2, 2], processorOptions: { set: this.knobs(), first: [{ gate: NAMES.map(k => p[k].value) }] } }));
    this.lvl = this.gain(0); this.outs.out = { kind: 'audio', node: this.lvl };
    this.desk = this.gain(0.25); const soft = this.ac.createWaveShaper(); soft.curve = GLUE; this.desk.connect(soft).connect(this.lvl); this.node.connect(this.desk, 4);
    // a player with a cable of its own leaves the others' mix; its volume and mute count there too
    this.parts = Object.fromEntries(NAMES.map((k, i) => { const out = this.gain(1), home = this.gain(1); this.node.connect(out, i); out.connect(home).connect(this.desk); return [k, { outs: { out: { kind: 'audio', node: out } }, home, p: Riddim.partParams(p, k) }]; }));
    this.seen = null; this.origin = 0; this.fillTo = 0; this.back = [false, false, false, false]; this.was = [1, 1, 1, 1];
    this.node.port.onmessage = ({ data: m }) => { this.seen = m; };
    NAMES.forEach((k, i) => this.unsubs.push(p[k].on(() => { if (p[k].value) this.back[i] = true; this.say({ gate: NAMES.map(n => p[n].value) }); })));
    this.watch(); this.unsubs.push(host.tempo?.on(() => this.apply()) ?? (() => {}));
  }
  knobs() { const { p } = this, get = k => p[k].value; return { ...Object.fromEntries(NAMES.map((k, i) => ['vol' + i, get(k + 'Vol')])), echo: get('echo'), again: get('again'), spring: get('spring'), weight: get('weight'), chop: get('chop'), time: TIMES[p.time.option] * 15 / (this.host.tempo?.value ?? 100) }; }
  say(m) { this.node.port.postMessage(m); }
  apply() {
    if (!this.lvl) return;
    this.to(this.lvl.gain, this.p.level.value ** 2 * 1.5, 0.04);
    if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; this.say({ set: this.knobs() }); }); }
  }
  split(out) { for (const k of NAMES) this.to(this.parts[k].home.gain, out.has(k) ? 0 : 1, 0.015); }

  // ---------- playing ----------
  // how many units go in one 16th of the rack
  get pace() { return (this.host.tempo?.value ?? 100) < 110 ? 2 : 1; }
  chord([, root, minor], low) { const home = 69 + 12 * Math.log2(this.host.home() / 440); return [0, minor ? 3 : 4, 7].map(x => { let m = home + root + x; const from = low ? 50 : 60; while (m < from) m += 12; while (m >= from + 12) m -= 12; return 440 * 2 ** ((m - 69) / 12); }).sort((a, b) => a - b); }
  step(s, t, dur) { if (s < (this.last ?? 0)) this.origin = 0; this.last = s; queueMicrotask(() => { if (!this.gone) this.play(s, t, dur); }); }      // after a DUB VOICE has said what it does on this step
  // the chord it plays on step s of the rack, root first, in half-tones above the key (for a GLITCHER)
  says(s) { if (!this.p.on.value || s < (this.origin ?? 0)) return null; const u = ((s - (this.origin ?? 0)) * this.pace) % 32, [, root, minor] = RIDDIMS[this.p.line.option].chords.filter(q => q[0] <= u).at(-1); return [root, root + (minor ? 3 : 4), root + 7]; }
  play(s, t, dur) {
    const { p, host } = this; if (!p.on.value || s < this.origin) return;
    const pace = this.pace, unit = dur / pace, set = { beat: p.beat.option, riddim: p.line.option, dub: p.dub.value }, hits = [], bass = host.home() / 4 < 38 ? host.home() / 2 : host.home() / 4, talks = p.room.value ? talking(host, t, dur * 4) : 0, room = p.room.value;
    for (let k = 0; k < pace; k++) {
      const u = (s - this.origin) * pace + k, i = u % 16, four = Math.floor(u / 64), now = mix(four, set.dub), then = mix(Math.floor((u + 1) / 64), set.dub), swing = i % 4 === 2 ? p.shuffle.value * 0.66 : i % 2 ? p.shuffle.value * 0.33 : 0;
      let all = unitAt(u, set);
      if (this.fillTo > s) all = [...all.filter(h => groupOf(h.k) || h.k === 'kick'), ...(u % 2 === 0 || hash(u, 9) < 0.45 ? [{ k: hash(u, 8) < (this.fillTo - s) / 9 ? 'high' : 'low', g: 0.65 + 0.35 * hash(u, 10), send: this.fillTo - s <= 1 ? 0.9 : 0.12, spring: 0.4 }] : [])];
      if (s === this.crash && k === 0) all.push({ k: 'crash', g: 0.8, send: 0.3, spring: 0.5 });
      for (const h of all) {
        const g = groupOf(h.k), quiet = !p[NAMES[g]].value; if (quiet || (!now[g] && h.k !== 'crash')) continue;
        if (talks === 2 && ((g > 1 && room > 0.05) || (g === 0 && room > 0.75))) continue;
        const e = { ...h, at: t + (k + swing + (h.after ?? 0)) * unit + LATE[h.k] / 1000 * p.lazy.value, len: (h.len ?? 1) * unit, g: h.g * (talks && g !== 1 ? 1 - room * (g ? 0.65 : 0.3) : 1) };
        // back in after a mute, or about to be taken out: that one flies into the echo
        if (g !== 1 && (this.back[g] || (!then[g] && now[g]) || (!this.was[g] && now[g]))) { e.send = 1; e.spring = 0.8; }
        this.back[g] = false;
        if (g === 1) e.hz = bass * 2 ** (h.semis / 12); if (h.chord) { e.notes = this.chord(h.chord, h.low); if (g === 2) { e.notes.reverse(); e.len = Math.min(0.13, Math.max(0.05, e.len)); } else e.len = Math.min(0.16, e.len); }
        delete e.chord; delete e.semis; hits.push(e);
        if (g === 0 && h.k !== 'crash') host.struck?.(h.k === 'kick' ? 'kick' : ['hat', 'open', 'shaker'].includes(h.k) ? 'hat' : 'snare', e.at, this.id);
      }
      now.forEach((v, g) => { if (all.some(h => groupOf(h.k) === g)) this.was[g] = v; });
    }
    if (hits.length) this.say({ hits });
  }
  // for the picture, at step s: the unit in the bar, and who the engineer has in
  now(s) { const u = Math.max(0, s - this.origin) * this.pace; return { unit: u % 16, bar: Math.floor(u / 16) % 8, mix: mix(Math.floor(u / 64), this.p.dub.value), waits: s < this.origin }; }
  // the keys: a fill up to the next bar, and the record pulled back: silence, then from the top
  get next() { let n = (Math.floor((this.last ?? 0) / 16) + 1) * 16; return n; }
  fill() { this.fillTo = this.next - (this.last ?? 0) < 3 ? this.next + 16 : this.next; this.crash = this.fillTo; }
  pull() {
    const dur = 15 / (this.host.tempo?.value ?? 100), now = this.ac.currentTime + 0.01; let to = this.next; const at = this.host.beat?.next ?? null, when = n => (at ?? now) + (n - (this.last + 1)) * dur;
    while (when(to) - now < 1) to += 16;
    this.origin = this.crash = to; this.fillTo = 0; this.back = [true, false, true, true]; this.say({ pull: { at: now, end: when(to) - 0.02 } });
    return when(to) - now;
  }
  // comes in exactly on step `at`, from the top of the riddim and with everybody in it; if it is on by then, a roll leads there
  enter(at) { this.origin = at - 256 / this.pace; this.fillTo = this.crash = at; }
  allNotesOff() { this.say('hush'); this.origin = 0; this.fillTo = 0; this.crash = -1; }
  dispose() { this.gone = true; for (const k of NAMES) { this.parts[k].outs.out.node.disconnect(); this.parts[k].home.disconnect(); } super.dispose(); }
}
