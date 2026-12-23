// ETHIO JAZZ BAND: drums, bass, chords, vibraphone and horns in one box, after the clubs of Addis Ababa around 1970. Its sound is 'hb-ethio' (kit/worklets/ethio.js).
// What it plays is worked out step by step from tables and rules, with chance as a hash of the bar, so a rack plays the same again:
//   TUNES     a scale (one of the Ethiopian qenet), chords, a bass line and a melody that belong together, in the rack's key. All written for this module
//   BEATS     which drums go where. `lilt` 1 = three to a beat (the 6/8 lope): places 0, 1, 2, 3 of a beat fall on 0, 1/3, 2/3 and just before the next
//   SOLO      how many of the eight-bar rounds one of them improvises: a short idea, the idea again a little changed, a climb, a landing
//   ROOM      makes way for a DUB VOICE in the same rack (`talking` in dub.js)
// 16 places to a bar = the rack's steps. Each player is a part with a socket of its own (`ethio1:horns`); without a cable there they all go through OUT.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { hash, talking } from './dub.js';

export const PLAYERS = { drums: { label: 'drums' }, bass: { label: 'bass' }, chords: { label: 'chords' }, vibes: { label: 'vibraphone' }, horns: { label: 'horns' } };
const NAMES = Object.keys(PLAYERS);
// lists grow at the END (params store the index). X accent, x hit, g quiet
export const BEATS = {
  'six-eight': { lilt: 1, lanes: { kick: 'X.....x.X.......', rim: '....x.......x.g.', hat: 'X.g.x.g.X.g.x.g.', low: 'x.....g.......x.', high: '..g...x...g.x...', clap: '............g...' }, comp: '..x...x...x...x.', ghosts: [['slap', 4], ['kick', 14], ['high', 10]] },
  funk: { lilt: 0, lanes: { kick: 'X..x......x.....', snare: '....X..g.g..X..g', hat: 'X.x.X.x.X.x.X.x.', high: '......x.......x.', slap: '....g.......g...' }, comp: '..x..x....x..x..', ghosts: [['kick', 7], ['high', 11], ['low', 9]] },
  boogaloo: { lilt: 0, lanes: { kick: 'X.....x...x.....', rim: 'x...x...x.x...x.', hat: 'g.x.g.x.g.x.g.x.', slap: '....X.......g...', high: '............x.x.', low: '......x.........' }, comp: '..xx..x...x.x...', ghosts: [['clap', 12], ['low', 10], ['kick', 14]] },
  shuffle: { lilt: 1, lanes: { kick: 'X.......x.....g.', snare: '....X.......X...', ride: 'X...x.g.X...x.g.', hat: '....x.......x...' }, comp: '..x.......x.....', ghosts: [['snare', 6], ['snare', 10], ['kick', 6]] },
  ballad: { lilt: 0.8, lanes: { kick: 'x.........g.....', brush: 'g...X...g...X...', ride: 'x...g.g.x...g...' }, comp: 'L...............', ghosts: [['rim', 14], ['low', 12], ['high', 14]] },
};
const Q = { tizitaMinor: [0, 2, 3, 7, 8], batiMinor: [0, 3, 5, 7, 10], ambassel: [0, 1, 5, 7, 8], anchihoye: [0, 1, 5, 6, 9], tizitaMajor: [0, 2, 4, 7, 9], batiMajor: [0, 4, 5, 7, 11] };
// two bars each: chords [place, half-tones above the key]; bass [place, half-tones, length]; song and turn (its answer) [place, step of the scale, length]
export const TUNES = {
  'coffee smoke': { about: 'tizita minor, wistful', scale: Q.tizitaMinor, chords: [[0, [0, 3, 7]], [16, [0, 3, 8]], [24, [0, 3, 7]]], bass: [[0, 0, 3], [3, 0, 1], [6, 3, 2], [8, 7, 4], [14, 8, 2], [16, 7, 3], [20, 3, 2], [22, 2, 2], [24, 0, 4], [28, -5, 2], [30, -4, 2]], song: [[2, 3, 2], [4, 4, 2], [6, 3, 2], [8, 5, 6], [18, 2, 2], [20, 1, 2], [22, 2, 2], [24, 0, 7]], turn: [[2, 3, 2], [4, 4, 2], [6, 5, 2], [8, 7, 6], [18, 6, 2], [20, 5, 2], [22, 4, 2], [24, 3, 7]] },
  'blue taxi': { about: 'bati minor, on the move', scale: Q.batiMinor, chords: [[0, [0, 3, 7, 10]], [24, [3, 5, 10]]], bass: [[0, 0, 3], [6, 0, 1], [8, 3, 2], [10, 5, 2], [14, -2, 2], [16, 0, 3], [22, 7, 2], [24, 5, 2], [26, 3, 2], [30, -2, 2]], song: [[0, 5, 2], [2, 5, 1], [6, 4, 2], [8, 3, 3], [12, 2, 3], [16, 3, 2], [18, 2, 2], [20, 0, 7]], turn: [[0, 5, 2], [2, 5, 1], [6, 6, 2], [8, 7, 4], [14, 6, 2], [16, 5, 2], [18, 4, 2], [20, 3, 7]] },
  'lion gate': { about: 'ambassel, solemn', scale: Q.ambassel, chords: [[0, [0, 5, 7]], [16, [1, 5, 8]], [24, [0, 5, 7]]], bass: [[0, 0, 5], [6, 0, 2], [8, 7, 4], [14, 5, 2], [16, 1, 5], [22, 5, 2], [24, 0, 4], [28, -4, 2], [30, -5, 2]], song: [[0, 0, 5], [6, 1, 2], [8, 2, 7], [16, 3, 2], [18, 4, 2], [20, 3, 2], [22, 2, 2], [24, 1, 4], [28, 0, 4]], turn: [[0, 5, 5], [6, 6, 2], [8, 5, 5], [14, 4, 2], [16, 3, 2], [18, 4, 2], [20, 3, 2], [22, 1, 2], [24, 0, 7]] },
  'old radio': { about: 'anchihoye, mysterious', scale: Q.anchihoye, chords: [[0, [0, 5, 9]], [16, [1, 6, 9]], [28, [0, 5, 9]]], bass: [[0, 0, 3], [4, -3, 2], [6, 0, 2], [8, 5, 4], [14, 0, 2], [16, 1, 3], [20, 6, 2], [22, 9, 2], [24, 6, 3], [28, 5, 2], [30, -3, 2]], song: [[2, 4, 2], [4, 5, 4], [8, 4, 2], [10, 3, 2], [12, 2, 4], [18, 1, 2], [20, 3, 2], [22, 1, 2], [24, 0, 7]], turn: [[2, 4, 2], [4, 5, 4], [8, 6, 2], [10, 7, 2], [12, 6, 4], [18, 5, 2], [20, 4, 2], [22, 3, 2], [24, 4, 7]] },
  'highland rain': { about: 'tizita major, open sky', scale: Q.tizitaMajor, chords: [[0, [0, 4, 7]], [16, [0, 4, 9]], [24, [2, 7, 9]]], bass: [[0, 0, 4], [6, 4, 2], [8, 7, 4], [12, 9, 3], [16, -3, 4], [22, 0, 2], [24, 2, 4], [28, -5, 2], [30, -3, 2]], song: [[0, 4, 3], [4, 5, 2], [6, 4, 2], [8, 3, 6], [16, 2, 3], [20, 3, 2], [22, 2, 2], [24, 1, 4], [28, 0, 4]], turn: [[0, 4, 3], [4, 5, 2], [6, 6, 2], [8, 7, 6], [16, 6, 3], [20, 5, 2], [22, 4, 2], [24, 3, 7]] },
  eucalyptus: { about: 'bati major, bright and odd', scale: Q.batiMajor, chords: [[0, [0, 4, 7, 11]], [16, [0, 5, 7]], [24, [4, 7, 11]]], bass: [[0, 0, 3], [6, 7, 2], [8, 11, 3], [12, 7, 2], [14, 4, 2], [16, 5, 4], [22, 5, 2], [24, 7, 3], [28, 4, 2], [30, -1, 2]], song: [[2, 3, 2], [4, 4, 2], [6, 5, 5], [12, 4, 4], [18, 3, 2], [20, 2, 2], [22, 1, 2], [24, 3, 7]], turn: [[2, 3, 2], [4, 4, 2], [6, 6, 5], [12, 5, 4], [18, 4, 2], [20, 3, 2], [22, 1, 2], [24, 0, 7]] },
};
export const SOUNDS = ['organ', 'electric piano', 'wah guitar'];
export const WHO = ['in turn', 'vibes', 'horns', 'chords'];
const SOLOISTS = ['vibes', 'horns', 'chords'], LOUD = { X: 1, x: 0.72, g: 0.36 }, LATE = { snare: 6, bass: 5, chords: 9, vibes: 6, horns: 16 };      // ms
const pct = (id, label, d) => ({ id, label, min: 0, max: 1, default: d, fmt: fmt.pct });

// rhythms of an improvised bar: [place, length]. The later ones are busier
const CELLS = [[[0, 6], [8, 6]], [[2, 2], [4, 8]], [[0, 4], [6, 2], [8, 6]], [[2, 2], [4, 2], [6, 2], [8, 6]], [[0, 2], [4, 2], [6, 2], [8, 2], [10, 4]], [[0, 3], [3, 1], [4, 4], [10, 2], [12, 4]], [[0, 2], [2, 2], [4, 2], [6, 2], [8, 3], [12, 4]], [[2, 1], [3, 1], [4, 2], [6, 2], [8, 2], [10, 2], [12, 2], [14, 2]], [[0, 2], [2, 1], [3, 1], [4, 2], [6, 1], [7, 1], [8, 6]]];
const WALK = [-1, 1, -1, 1, -2, 2, 1, -1, 0];
// one bar of a solo: [[place, step of the scale, length, accent]]. Four bars belong together: idea, idea again, climb, landing
export function soloAt(bar, busy) {
  const four = Math.floor(bar / 4), w = bar % 4, r = (a, b) => hash(four * 7 + a, 60 + b), of = a => CELLS[Math.min(CELLS.length - 1, Math.floor((busy * 0.62 + r(a, 1) * 0.42) * CELLS.length))];
  const line = (a, from) => { let d = from; return of(a).map(([at, len], n) => { if (n) d += WALK[Math.floor(r(a, 10 + n) * WALK.length)]; if (d > 9) d = 16 - d; if (d < 0) d = -d; return [at, d, len, n === 0 || at % 8 === 0]; }); }, home = 2 + Math.floor(r(0, 2) * 4);
  if (w === 0) return line(0, home);
  if (w === 1) return line(0, home).map((q, n, all) => (n === all.length - 1 ? [q[0], q[1] + (r(1, 3) < 0.5 ? 1 : -1), q[2], q[3]] : q)).map(q => [q[0], Math.max(0, q[1]), q[2], q[3]]);
  if (w === 2) return line(2, Math.min(8, home + 3));
  const end = r(3, 4) < 0.6 ? 5 : r(3, 5) < 0.5 ? 0 : 3; return [[0, end + 2, 2, true], [2, end + 1, 2, false], ...(busy > 0.55 ? [[4, end + 2, 2, false], [6, end + 1, 2, false]] : []), [busy > 0.55 ? 8 : 4, end, 7, true]];
}
// who improvises in the eight bars number `round`: null = the band plays the tune
export function soloist(round, share, who) {
  const upTo = n => Math.floor(n * share + 0.0001), n = upTo(round + 1); if (n === upTo(round)) return null; return who ? WHO[who] : SOLOISTS[(n - 1) % 3];
}

export class EthioBand extends Device {
  static type = 'ethio';
  static family = 'instrument';
  static parts = PLAYERS;
  static partParams(p, k) { return { on: p[k], level: p[k + 'Vol'] }; }
  static params() {
    const on = (id, label) => ({ id, label, options: ['off', 'on'], default: 1 });
    return [
      on('on', 'plays'), ...NAMES.map(k => on(k, PLAYERS[k].label)), ...NAMES.map(k => pct(k + 'Vol', PLAYERS[k].label, 0.7)),
      { id: 'tune', label: 'tune', options: Object.keys(TUNES), default: 0, detail() { return `${this.option} · ${TUNES[this.option].about}`; } }, { id: 'beat', label: 'beat', options: Object.keys(BEATS), default: 0 },
      { id: 'solo', label: 'solos', min: 0, max: 1, default: 0.5, fmt: v => (v < 0.02 ? 'only the tune' : v > 0.98 ? 'only solos' : fmt.pct(v)) }, { id: 'who', label: 'solo by', options: WHO, default: 0 },
      pct('busy', 'busy', 0.45), pct('swing', 'swing', 0.2), { id: 'sound', label: 'chords on', options: SOUNDS, default: 0 }, pct('motor', 'tremolo', 0.45),
      { id: 'space', label: 'makes room', min: 0, max: 1, default: 0.6, fmt: v => (v ? fmt.pct(v) : 'never') }, pct('wear', 'old tape', 0.4), pct('room', 'club', 0.35), pct('level', 'level', 0.7),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-ethio', { numberOfInputs: 0, numberOfOutputs: 6, outputChannelCount: [2, 2, 2, 2, 2, 2], processorOptions: { set: this.knobs(), first: [{ gate: NAMES.map(k => (k === 'vibes' ? 1 : p[k].value)) }] } }));
    this.lvl = this.gain(0); this.outs.out = { kind: 'audio', node: this.lvl }; this.desk = this.gain(0.25); const soft = this.ac.createWaveShaper(); soft.curve = GLUE; this.desk.connect(soft).connect(this.lvl); this.node.connect(this.desk, 5);
    this.parts = Object.fromEntries(NAMES.map((k, i) => { const out = this.gain(1), home = this.gain(1); this.node.connect(out, i); out.connect(home).connect(this.desk); return [k, { outs: { out: { kind: 'audio', node: out } }, home, p: EthioBand.partParams(p, k) }]; }));
    this.seen = null; this.breakAt = -1; this.call = null; this.shown = [];
    this.node.port.onmessage = ({ data: m }) => { this.seen = m; };
    // the vibraphone's gate stays open: with its player out, the bars are still there to be struck by hand
    for (const k of NAMES) this.unsubs.push(p[k].on(() => this.say({ gate: NAMES.map(n => (n === 'vibes' ? 1 : p[n].value)) })));
    this.watch();
  }
  knobs() { const { p } = this, get = k => p[k].value; return { ...Object.fromEntries(NAMES.map((k, i) => ['vol' + i, get(k + 'Vol')])), room: get('room'), wear: get('wear'), motor: get('motor'), sound: get('sound') }; }
  say(m) { this.node.port.postMessage(m); }
  apply() {
    if (!this.lvl) return; this.to(this.lvl.gain, this.p.level.value ** 2 * 1.5, 0.04);
    if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; this.say({ set: this.knobs() }); }); }
  }
  split(out) { for (const k of NAMES) this.to(this.parts[k].home.gain, out.has(k) ? 0 : 1, 0.015); }

  // ---------- playing ----------
  get lilt() { const b = BEATS[this.p.beat.option].lilt; return Math.min(1, b + this.p.swing.value * (b ? 0.2 : 1)); }
  get scale() { return TUNES[this.p.tune.option].scale; }
  hz(semis, oct = 1) { return this.host.home() * oct * 2 ** (semis / 12); }
  deg(d) { const s = this.scale, n = s.length; return s[((d % n) + n) % n] + 12 * Math.floor(d / n); }
  chord(semis) { const home = 69 + 12 * Math.log2(this.host.home() / 440); return semis.map(x => { let m = home + x; while (m < 57) m += 12; while (m >= 69) m -= 12; return 440 * 2 ** ((m - 69) / 12); }).sort((a, b) => a - b); }
  // what goes on in the bar with step s: { solo: null | who, bar (0..7 in its round), stops }
  now(s) { const bar = Math.floor(s / 16), c = this.call; return { solo: this.able(c && s >= c.from && s < c.to ? c.who : soloist(Math.floor(bar / 8), this.p.solo.value, this.p.who.value)), bar: bar % 8, stops: this.breakAt === bar }; }
  // whoever is muted can't take a solo: the next one does
  able(who) { if (!who) return null; const n = SOLOISTS.indexOf(who); return [0, 1, 2].map(k => SOLOISTS[(n + k) % 3]).find(k => this.p[k].value) ?? null; }
  step(s, t, dur) { this.last = s; this.dur = dur; queueMicrotask(() => { if (!this.gone) this.play(s, t, dur); }); }      // after a DUB VOICE has said what it does on this step
  // everything that starts at step s: [{ k, g, len (steps), hz | notes | semis }]
  at(s) {
    const { p } = this, out = [], B = BEATS[p.beat.option], T = TUNES[p.tune.option], bar = Math.floor(s / 16), i = s % 16, two = s % 32, now = this.now(s), eight = now.bar, r = k => hash(s, k), busy = p.busy.value, fills = eight === 7 && hash(bar, 5) < 0.8, rolling = fills && i >= 10, chord = T.chords.filter(q => q[0] <= two).at(-1)[1];
    const note = (d, len, g, x = {}) => ({ k: 'horns', hz: this.hz(this.deg(d)), len, g, kind: 0, ...x });
    if (now.stops) {                                                                            // the break: one hit together, then nothing until the drums roll back in
      if (i === 0) return [{ k: 'kick', g: 1 }, { k: 'snare', g: 0.8 }, { k: 'ride', g: 0.9 }, { k: 'bass', semis: 0, len: 1.6, g: 1 }, { k: 'chords', notes: this.chord(chord), len: 1.2, g: 1.1 }, { k: 'vibes', hz: this.hz(this.deg(5), 2), len: 1, g: 0.8 }, ...[0, 1, 2].map(k => note([5, 8, 3][k], 1.3, 1, { kind: k }))];
      if (i >= 12) return [{ k: ['high', 'low', 'high', 'snare'][i - 12], g: 0.6 + 0.12 * (i - 12) }]; return i % 4 === 0 ? [{ k: 'hat', g: 0.5 }] : [];
    }
    if (s % 128 === 0 && s) out.push({ k: 'ride', g: 1.1 });
    for (const [k, line] of Object.entries(B.lanes)) { const c = line[i]; if (c !== '.' && !(rolling && !['kick', 'hat', 'ride'].includes(k))) out.push({ k, g: LOUD[c] * (0.85 + 0.3 * r(1 + k.length)) }); }
    B.ghosts.forEach(([k, at], n) => { if (at === i && hash(bar, 30 + n) < 0.15 + busy * 0.5) out.push({ k, g: 0.4 + 0.25 * r(2) }); });
    if (rolling && (i % 2 === 0 || hash(bar, 6 + i) < 0.4)) out.push({ k: ['high', 'high', 'low', 'snare', 'low', 'snare'][i - 10], g: 0.55 + 0.07 * (i - 10) });
    const b = T.bass.find(q => q[0] === two); if (b) out.push({ k: 'bass', semis: b[1], len: b[2] * 0.92, g: 0.85 + 0.15 * r(4) }); else if (i % 2 && i > 8 && r(5) < busy * 0.12) out.push({ k: 'bass', semis: 0, len: 0.7, g: 0.5 });
    // chords, unless that player has the solo (then only the left hand, now and then)
    const c = B.comp[i], alone = now.solo === 'chords'; if (c === 'L' ? true : c === 'x' && (alone ? r(6) < 0.3 : r(6) < 0.62 + busy * 0.38)) out.push({ k: 'chords', notes: this.chord(chord), len: c === 'L' ? 14 : p.sound.value === 1 ? 2.4 : 1.1, g: (c === 'L' ? 0.62 : 0.8) * (alone ? 0.55 : 1) * (0.85 + 0.15 * r(7)) });
    const answer = eight % 4 >= 2, melody = (answer ? T.turn : T.song).find(q => q[0] === two);
    if (now.solo) {
      for (const [at, d, len, strong] of soloAt(bar, busy)) if (at === i) {
        const g = (strong ? 0.95 : 0.74) * (0.9 + 0.1 * r(8)), grace = r(9) < 0.34, L = len * 0.94;
        if (now.solo === 'horns') out.push(note(d, L, g, { from: grace ? this.hz(this.deg(d + (r(10) < 0.6 ? 1 : -1))) : 0, trill: len >= 4 && r(11) < 0.4 ? this.hz(this.deg(d + 1)) : 0 }));
        else if (now.solo === 'vibes') { if (grace) out.push({ k: 'vibes', hz: this.hz(this.deg(d + 6)), len: 0.3, g: g * 0.5, early: 0.4 }); out.push({ k: 'vibes', hz: this.hz(this.deg(d + 5)), len: L, g }); if (len >= 6 && r(12) < 0.5) out.push({ k: 'vibes', hz: this.hz(this.deg(d + 3)), len: L, g: g * 0.6 }); }
        else out.push({ k: 'chords', notes: len >= 6 && r(12) < 0.6 ? [this.hz(this.deg(d), 2), this.hz(this.deg(d + 2), 2)] : [this.hz(this.deg(d), 2)], len: L, g: g * 1.25 });
      }
      // the horns behind it: long notes that swell in the fourth bars
      if (now.solo !== 'horns' && eight % 4 === 3 && i === 8) [0, 1, 2].forEach(k => out.push(note([3, 7, 0][k], 7.5, 0.4, { kind: k })));
      if (now.solo !== 'vibes' && i % 8 === 6 && r(13) < 0.3 + busy * 0.4) out.push({ k: 'vibes', hz: this.hz(chord[Math.floor(r(14) * chord.length)], 2), len: 2, g: 0.4 });
    } else {
      if (melody) { const [, d, len] = melody, g = 0.74 + 0.14 * r(8), grace = len >= 3 && hash(two, 21) < 0.5; out.push(note(d, len * 0.93, g, { from: grace ? this.hz(this.deg(d + 1)) : 0, trill: len >= 6 && r(11) < 0.35 ? this.hz(this.deg(d + 1)) : 0 })); if (eight >= 2) out.push(note(d, len * 0.9, g * 0.8, { kind: 1, hz: this.hz(this.deg(d) + (this.host.home() < 175 ? 12 : 0)) })); if (eight >= 4) out.push(note(d - 2, len * 0.9, g * 0.75, { kind: 2 })); if (eight >= 6) out.push({ k: 'vibes', hz: this.hz(this.deg(d + 5)), len, g: 0.6 }); }
      else if (eight < 6 && i % 4 === 2 && r(15) < 0.35 + busy * 0.5) out.push({ k: 'vibes', hz: this.hz(chord[(i >> 2) % chord.length], 2), len: 2, g: 0.42 });
    }
    return out;
  }
  // the chord it plays on step s of the rack, root first, in half-tones above the key (for a GLITCHER)
  says(s) { return this.p.on.value ? TUNES[this.p.tune.option].chords.filter(q => q[0] <= s % 32).at(-1)[1] : null; }
  play(s, t, dur) {
    const { p, host } = this; if (!p.on.value) return;
    const low = host.home() / 4 < 41 ? 0.5 : 0.25, room = p.space.value, talks = room ? talking(host, t, dur * 4) : 0, lead = this.now(s).solo, late = this.lilt * [0, 1 / 3, 2 / 3, 1 / 3][s % 4] * dur, hits = [];
    for (const h of this.at(s)) {
      const g = h.k === 'bass' ? 1 : NAMES.indexOf(h.k) > 1 ? NAMES.indexOf(h.k) : 0; if (!p[NAMES[g]].value) continue;
      if (talks === 2 && room > 0.05 && g > 1) continue; if (talks && room > 0.3 && (g === 4 || NAMES[g] === lead) && s % 4) continue;
      const e = { k: h.k, at: t + late + ((LATE[h.k] ?? 0) + (hash(s, 90 + g) - 0.5) * 6) / 1000 - (h.early ?? 0) * dur, g: h.g * (talks && g !== 1 ? 1 - room * (g ? 0.6 : 0.25) : 1), len: Math.max(0.04, (h.len ?? 1) * dur) };
      if (h.semis !== undefined) e.hz = host.home() * low * 2 ** (h.semis / 12); else if (h.hz) e.hz = h.hz; for (const k of ['notes', 'from', 'trill', 'kind']) if (h[k] !== undefined) e[k] = h[k];
      hits.push(e); if (g === 3) this.shown.push({ hz: e.hz, t: e.at, g: e.g }); if (g === 2) for (const hz of e.notes) this.shown.push({ hz, t: e.at, g: e.g, keys: true });
      if (!g) host.struck?.(h.k === 'kick' || h.k === 'low' ? 'kick' : ['hat', 'ride', 'brush'].includes(h.k) ? 'hat' : 'snare', e.at, this.id);
    }
    if (this.shown.length > 80) this.shown.splice(0, 40); if (hits.length) this.say({ hits });
  }
  // the keys: a break in the next bar, and the next player's solo from there on
  get next() { return Math.floor((this.last ?? 0) / 16) + 1; }
  stops() { this.breakAt = this.next; }
  give() { const from = this.next * 16, was = this.now(this.last ?? 0).solo, who = this.able(SOLOISTS[(SOLOISTS.indexOf(this.call && this.call.from > (this.last ?? 0) ? this.call.who : was) + 1) % 3]); if (who) this.call = { from, to: from + 128, who }; return who; }
  // a bar of the vibraphone struck by hand: n = step of the scale from the left
  strike(n, g = 0.85, after = 0) { const hz = this.hz(this.deg(n)), at = this.ac.currentTime + 0.004 + after; this.say({ hits: [{ k: 'vibes', at, hz, g, len: 1.2 }] }); this.shown.push({ hz, t: at, g }); }
  barOf(hz) { const semis = Math.round(12 * Math.log2(hz / this.host.home())), n = this.scale.indexOf(((semis % 12) + 12) % 12); return n < 0 ? -1 : n + 5 * Math.floor(semis / 12); }
  allNotesOff() { this.say('hush'); this.breakAt = -1; this.call = null; }
  dispose() { this.gone = true; for (const k of NAMES) { this.parts[k].outs.out.node.disconnect(); this.parts[k].home.disconnect(); } super.dispose(); }
}
// the band's own mix: leaves quiet things alone and never gets louder than 1.1. It is fed a quarter of the level
const GLUE = Float32Array.from({ length: 4097 }, (_, i) => Math.tanh((i / 2048 - 1) * 4 * 0.9) / 0.9);
