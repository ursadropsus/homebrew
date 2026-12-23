// CHICHA BAND: hand drums, güiro, bass, combo organ and an electric guitar in one box, after the Peruvian cumbia of about 1970: jungle, mountains and surf guitar.
// Its sound is 'hb-chicha' (kit/worklets/chicha.js). What it plays is worked out from tables and rules, with chance as a hash of the bar, so a rack plays the same again:
//   TUNES     five notes, chords and a guitar melody that belong together, in the rack's key. All written for this module
//   GROOVES   which drums go where, how the güiro scrapes, and how the bass walks through each half bar
//   SOLO      how many of the eight-bar rounds guitar, organ or drums improvise
//   pedals    WAH, FUZZ, TREMOLO and ECHO lie under the guitar, also under the one you play by hand
//   ROOM      makes way for a DUB VOICE in the same rack (`talking` in dub.js)
// It counts in units, 16 to a bar of cumbia: one per step of the rack, but two below 66 BPM and half of one from 132 BPM on, so it keeps a pace people dance to.
// Each player is a part with a socket of its own (`chicha1:guitar`); without a cable there they all go through OUT.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { hash, talking } from './dub.js';

export const PLAYERS = { drums: { label: 'drums' }, guiro: { label: 'güiro' }, bass: { label: 'bass' }, organ: { label: 'organ' }, guitar: { label: 'guitar' } };
const NAMES = Object.keys(PLAYERS);
// lists grow at the END (params store the index). X accent, x hit, g quiet; güiro: L a long scrape, s a short one
// walk: [place in the half bar, which note of the chord (0 root, 1 third, 2 fifth, 3 the root above), length]
export const GROOVES = {
  cumbia: { lean: 0.3, guiro: 'L.ssL.ssL.ssL.ss', lanes: { kick: 'x.......x.......', slap: '....X.......X...', quinto: '......g.......xx', tumba: '..............x.', bell: 'X...x...X...x...' }, organ: '..x...x...x...x.', walk: [[0, 0, 3], [4, 1, 1.8], [6, 2, 1.8]], ghosts: [['quinto', 7], ['tumba', 10], ['tim', 11]] },
  jungle: { lean: 0.1, guiro: 'L.ssL.ssL.ssL.ss', lanes: { kick: 'X...x...X...x...', tim: '..x..x....x..x..', low: '......x.......x.', bell: 'X.xxx.x.X.xxx.x.', slap: '....x.......x...' }, organ: '..xx..x...xx..x.', walk: [[0, 0, 1.8], [2, 0, 0.9], [3, 2, 0.9], [4, 3, 1.8], [6, 2, 1.8]], ghosts: [['quinto', 9], ['tim', 15], ['low', 12]] },
  gallop: { lean: 0, guiro: 'L.ssL.ssL.ssL.ss', lanes: { kick: 'X..xX...X..xX...', tim: 'x.gxx.gxx.gxx.gx', bell: '..x...x...x...x.' }, organ: '..x...x...x...x.', walk: [[0, 0, 1.8], [2, 2, 0.9], [3, 2, 0.9], [4, 0, 1.8], [6, 2, 1.8]], ghosts: [['slap', 4], ['slap', 12], ['low', 14]] },
  clave: { lean: 0, guiro: 'L...L.s.L...L.s.', lanes: { rim: 'X..x..X...x.x...', slap: '....x.......x...', quinto: '......xx......xx', bell: 'x.x.xxx.x.x.xxx.', kick: 'x.....x...x.....' }, organ: 'x..x..x..x..x.x.', walk: [[0, 0, 2.6], [3, 2, 2.6], [6, 3, 1.8]], ghosts: [['tumba', 14], ['tim', 9], ['tim', 13]] },
  slow: { lean: 0.35, guiro: 's.s.s.s.s.s.s.s.', lanes: { kick: 'x.........x.....', quinto: 'X.g.x.g.X.g.x.gg', rim: '....x.......x...' }, organ: 'L...............', walk: [[0, 0, 5.5], [6, 2, 1.8]], ghosts: [['tumba', 14], ['bell', 0], ['tumba', 7]] },
};
const MINOR = [0, 3, 7], m = (r, q = MINOR) => q.map(x => x + r), MAJOR = [0, 4, 7], FIVE = [0, 3, 5, 7, 10];
// two bars each: chords [place, half-tones above the key]; song and turn (its answer) [place, step of the scale, length]
export const TUNES = {
  'river boat': { about: 'minor, easy, for a long way down', scale: FIVE, chords: [[0, m(0)], [16, m(3, MAJOR)], [24, m(0)]],
    song: [[0, 5, 2], [3, 4, 1], [4, 5, 2], [6, 6, 2], [8, 5, 2], [10, 4, 2], [12, 3, 3], [18, 3, 2], [20, 4, 2], [22, 3, 2], [24, 2, 1], [25, 1, 1], [26, 0, 5]], turn: [[0, 3, 2], [3, 4, 1], [4, 5, 2], [6, 6, 2], [8, 7, 2], [10, 6, 2], [12, 5, 3], [16, 6, 1], [17, 6, 1], [18, 5, 2], [20, 4, 2], [22, 3, 2], [24, 4, 2], [26, 5, 5]] },
  'night market': { about: 'minor, going down the stairs', scale: FIVE, chords: [[0, m(0)], [8, m(10, MAJOR)], [16, m(8, MAJOR)], [24, m(7)]],
    song: [[2, 8, 2], [4, 8, 1], [5, 7, 1], [6, 6, 2], [8, 7, 4], [14, 6, 2], [16, 6, 2], [18, 5, 2], [20, 4, 1], [21, 5, 1], [22, 4, 2], [24, 3, 7]], turn: [[2, 8, 2], [4, 8, 1], [5, 9, 1], [6, 8, 2], [8, 7, 4], [14, 6, 2], [16, 6, 2], [18, 7, 1], [19, 6, 1], [20, 5, 2], [22, 4, 2], [24, 3, 3], [28, 4, 1], [29, 3, 1], [30, 2, 2]] },
  'green parrot': { about: 'major, sunny', scale: [0, 2, 4, 7, 9], chords: [[0, m(0, MAJOR)], [8, m(9)], [16, m(5, MAJOR)], [24, m(7, MAJOR)]],
    song: [[0, 7, 1], [1, 7, 1], [2, 6, 2], [4, 5, 2], [6, 6, 2], [8, 7, 2], [10, 5, 2], [12, 4, 3], [16, 5, 1], [17, 5, 1], [18, 4, 2], [20, 3, 2], [22, 4, 2], [24, 3, 2], [26, 1, 5]], turn: [[0, 7, 1], [1, 7, 1], [2, 6, 2], [4, 5, 2], [6, 6, 2], [8, 7, 2], [10, 8, 2], [12, 9, 3], [16, 9, 1], [17, 8, 1], [18, 7, 2], [20, 5, 2], [22, 6, 2], [24, 6, 2], [26, 3, 2], [28, 4, 1], [29, 3, 2]] },
  'cactus moon': { about: 'minor with a bright sixth, dreamy', scale: [0, 2, 3, 7, 9], chords: [[0, m(0)], [8, m(5, MAJOR)], [16, m(0)]],
    song: [[0, 3, 3], [4, 4, 1], [5, 5, 1], [6, 4, 2], [8, 4, 3], [12, 5, 1], [13, 4, 1], [14, 3, 2], [16, 2, 3], [20, 3, 2], [22, 2, 1], [23, 1, 1], [24, 0, 6]], turn: [[0, 5, 3], [4, 6, 1], [5, 7, 1], [6, 6, 2], [8, 5, 3], [12, 4, 1], [13, 5, 1], [14, 4, 2], [16, 3, 2], [18, 2, 2], [20, 3, 2], [22, 1, 2], [24, 0, 6]] },
  'high road': { about: 'from the mountains, between major and minor', scale: FIVE, chords: [[0, m(3, MAJOR)], [16, m(7)], [24, m(0)]],
    song: [[0, 4, 2], [2, 4, 1], [3, 5, 1], [4, 6, 2], [6, 5, 1], [7, 4, 1], [8, 6, 2], [10, 5, 1], [11, 4, 1], [12, 3, 3], [16, 3, 2], [18, 3, 1], [19, 4, 1], [20, 5, 2], [22, 4, 1], [23, 3, 1], [24, 2, 1], [25, 1, 1], [26, 0, 5]], turn: [[0, 8, 2], [2, 8, 1], [3, 7, 1], [4, 6, 2], [6, 7, 1], [7, 6, 1], [8, 8, 2], [10, 7, 1], [11, 6, 1], [12, 5, 3], [16, 3, 2], [18, 4, 1], [19, 5, 1], [20, 4, 2], [22, 3, 1], [23, 2, 1], [24, 1, 2], [26, 0, 5]] },
  'snake oil': { about: 'dark and winding', scale: [0, 1, 4, 7, 8], chords: [[0, m(0, MAJOR)], [8, m(1, MAJOR)], [24, m(0, MAJOR)]],
    song: [[0, 3, 1], [1, 3, 1], [2, 4, 1], [3, 3, 1], [4, 2, 2], [6, 3, 2], [8, 4, 3], [12, 1, 3], [16, 1, 1], [17, 2, 1], [18, 1, 2], [20, 4, 2], [22, 3, 2], [24, 2, 2], [26, 1, 1], [27, 0, 4]], turn: [[0, 5, 1], [1, 5, 1], [2, 6, 1], [3, 5, 1], [4, 7, 2], [6, 5, 2], [8, 6, 3], [12, 4, 3], [16, 6, 1], [17, 5, 1], [18, 4, 2], [20, 6, 2], [22, 4, 2], [24, 3, 2], [26, 1, 1], [27, 0, 4]] },
};
export const WHO = ['in turn', 'guitar', 'organ', 'drums'];
export const TIMES = ['short', 'dotted', 'long'];
const SPANS = [2, 3, 4], SOLOISTS = ['guitar', 'organ', 'drums'], LOUD = { X: 1, x: 0.72, g: 0.36 }, LATE = { slap: 5, bass: 3, organ: 6, guitar: 8, guiro: 0 };      // ms
const pct = (id, label, d) => ({ id, label, min: 0, max: 1, default: d, fmt: fmt.pct });

// rhythms of an improvised bar: [place, length]. The later ones are busier; notes picked twice are part of the style
const CELLS = [[[0, 3], [4, 2], [6, 6]], [[2, 2], [4, 2], [6, 2], [8, 6]], [[0, 2], [2, 1], [3, 1], [4, 2], [6, 2], [8, 4]], [[0, 1], [1, 1], [2, 2], [4, 1], [5, 1], [6, 2], [8, 2], [10, 4]], [[0, 2], [2, 2], [4, 1], [5, 1], [6, 2], [8, 2], [10, 2], [12, 3]], [[0, 1], [1, 1], [2, 1], [3, 1], [4, 2], [6, 2], [8, 1], [9, 1], [10, 1], [11, 1], [12, 3]], [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 2], [10, 1], [11, 1], [12, 1], [13, 1], [14, 2]]];
const WALK = [0, -1, 1, 0, -1, 1, 2, -2, 1, -1];
// one bar of a solo: [[place, step of the scale, length, accent]]. Four bars belong together: idea, idea again, climb, landing
export function soloAt(bar, busy) {
  const four = Math.floor(bar / 4), w = bar % 4, r = (a, b) => hash(four * 11 + a, 160 + b), of = a => CELLS[Math.min(CELLS.length - 1, Math.floor((busy * 0.7 + r(a, 1) * 0.36) * CELLS.length))];
  const line = (a, from) => { let d = from; return of(a).map(([at, len], n) => { if (n) d += WALK[Math.floor(r(a, 10 + n) * WALK.length)]; if (d > 11) d = 20 - d; if (d < 0) d = -d; return [at, d, len, at % 4 === 0]; }); }, home = 4 + Math.floor(r(0, 2) * 4);
  if (w === 0) return line(0, home);
  if (w === 1) return line(0, home).map((q, n, all) => (n >= all.length - 2 ? [q[0], Math.max(0, q[1] + (r(1, 3) < 0.5 ? 1 : -1)), q[2], q[3]] : q));
  if (w === 2) return line(2, Math.min(9, home + 3));
  const end = r(3, 4) < 0.7 ? 5 : 0; return [[0, end + 3, 1, true], [1, end + 3, 1, false], [2, end + 2, 1, false], [3, end + 2, 1, false], [4, end + 1, 2, true], [6, end + 2, 2, false], [8, end, 7, true]];
}
// one step of a drum solo: timbales over the bell, denser towards the end of four bars
export function drumsAt(bar, i, busy) {
  const w = bar % 4, r = k => hash(bar * 16 + i, 200 + k), motif = hash(Math.floor(bar / 2) * 16 + i, 210), dense = 0.3 + busy * 0.35 + w * 0.08, out = [];
  if (w === 3 && i >= 8) return [{ k: i < 12 ? (i % 2 ? 'tim' : 'low') : 'tim', g: 0.5 + (i - 8) * 0.07 }, ...(i === 8 ? [{ k: 'ride', g: 0.8 }] : [])];
  if (motif < dense + (i % 4 === 0 ? 0.25 : 0)) out.push({ k: ['tim', 'low', 'tim', 'quinto', 'rim'][Math.floor(hash(Math.floor(bar / 2) * 16 + i, 211) * 5)], g: (i % 4 ? 0.62 : 0.95) * (0.85 + 0.3 * r(1)) });
  if (r(2) < busy * 0.2) out.push({ k: 'slap', g: 0.6 }); return out;
}
// who improvises in the eight bars number `round`: null = the band plays the tune
export function soloist(round, share, who) { const upTo = n => Math.floor(n * share + 0.0001), n = upTo(round + 1); if (n === upTo(round)) return null; return who ? WHO[who] : SOLOISTS[(n - 1) % 3]; }

export class ChichaBand extends Device {
  static type = 'chicha';
  static family = 'instrument';
  static parts = PLAYERS;
  static partParams(p, k) { return { on: p[k], level: p[k + 'Vol'] }; }
  static params() {
    const on = (id, label, d = 1) => ({ id, label, options: ['off', 'on'], default: d });
    return [
      on('on', 'plays'), ...NAMES.map(k => on(k, PLAYERS[k].label)), ...NAMES.map(k => pct(k + 'Vol', PLAYERS[k].label, 0.7)),
      { id: 'tune', label: 'tune', options: Object.keys(TUNES), default: 0, detail() { return `${this.option} · ${TUNES[this.option].about}`; } }, { id: 'groove', label: 'groove', options: Object.keys(GROOVES), default: 0 },
      { id: 'solo', label: 'solos', min: 0, max: 1, default: 0.5, fmt: v => (v < 0.02 ? 'only the tune' : v > 0.98 ? 'only solos' : fmt.pct(v)) }, { id: 'who', label: 'solo by', options: WHO, default: 0 },
      pct('busy', 'busy', 0.45), pct('swing', 'swing', 0.25), { id: 'space', label: 'makes room', min: 0, max: 1, default: 0.6, fmt: v => (v ? fmt.pct(v) : 'never') },
      on('wah', 'wah', 0), pct('wahHow', 'sweep', 0.6), on('fuzz', 'fuzz', 0), pct('fuzzHow', 'dirt', 0.45), on('trem', 'tremolo', 0), pct('tremHow', 'speed', 0.45), on('echo', 'echo', 1), pct('echoHow', 'repeats', 0.4), { id: 'time', label: 'time', options: TIMES, default: 1 },
      pct('spring', 'springs', 0.35), pct('wear', 'old radio', 0.3), pct('level', 'level', 0.7),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts); this.dur = 0.15;
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-chicha', { numberOfInputs: 0, numberOfOutputs: 6, outputChannelCount: [2, 2, 2, 2, 2, 2], processorOptions: { set: this.knobs(), first: [{ gate: this.gates() }] } }));
    this.lvl = this.gain(0); this.outs.out = { kind: 'audio', node: this.lvl }; this.desk = this.gain(0.25); const soft = this.ac.createWaveShaper(); soft.curve = GLUE; this.desk.connect(soft).connect(this.lvl); this.node.connect(this.desk, 5);
    this.parts = Object.fromEntries(NAMES.map((k, i) => { const out = this.gain(1), home = this.gain(1); this.node.connect(out, i); out.connect(home).connect(this.desk); return [k, { outs: { out: { kind: 'audio', node: out } }, home, p: ChichaBand.partParams(p, k) }]; }));
    this.seen = null; this.breakAt = -1; this.call = null; this.shown = []; this.rate = 1;
    this.node.port.onmessage = ({ data }) => { this.seen = data; };
    for (const k of NAMES) this.unsubs.push(p[k].on(() => this.say({ gate: this.gates() })));
    this.watch();
  }
  // the guitar's own gate stays open: taken out, it's yours to play, and only its own notes stop
  gates() { return NAMES.map(k => this.p[k].value); }
  knobs() { const { p } = this, get = k => p[k].value; return { ...Object.fromEntries(NAMES.map((k, i) => ['vol' + i, get(k + 'Vol')])), ...Object.fromEntries(['wah', 'wahHow', 'fuzz', 'fuzzHow', 'trem', 'tremHow', 'echo', 'echoHow', 'spring', 'wear'].map(k => [k, get(k)])), time: Math.min(3.5, SPANS[get('time')] * this.dur) }; }
  say(q) { this.node.port.postMessage(q); }
  apply() {
    if (!this.lvl) return; this.to(this.lvl.gain, this.p.level.value ** 2 * 1.75, 0.04);
    if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; this.say({ set: this.knobs() }); }); }
  }
  split(out) { for (const k of NAMES) this.to(this.parts[k].home.gain, out.has(k) ? 0 : 1, 0.015); }

  // ---------- playing ----------
  get scale() { return TUNES[this.p.tune.option].scale; }
  hz(semis, oct = 1) { return this.host.home() * oct * 2 ** (semis / 12); }
  deg(d) { const s = this.scale, n = s.length; return s[((d % n) + n) % n] + 12 * Math.floor(d / n); }
  chord(semis) { const home = 69 + 12 * Math.log2(this.host.home() / 440); return semis.map(x => { let k = home + x; while (k < 60) k += 12; while (k >= 72) k -= 12; return 440 * 2 ** ((k - 69) / 12); }).sort((a, b) => a - b); }
  unit(s) { return Math.floor(s * this.rate); }
  now(u) { const bar = Math.floor(u / 16), c = this.call; return { solo: this.able(c && u >= c.from && u < c.to ? c.who : soloist(Math.floor(bar / 8), this.p.solo.value, this.p.who.value)), bar: bar % 8, stops: this.breakAt === bar }; }
  able(who) { if (!who) return null; const n = SOLOISTS.indexOf(who); return [0, 1, 2].map(k => SOLOISTS[(n + k) % 3]).find(k => this.p[k].value) ?? null; }      // whoever is out can't take a solo: the next one does
  step(s, t, dur) {
    const bpm = 15 / dur, rate = bpm < 66 ? 2 : bpm >= 132 ? 0.5 : 1; if (rate !== this.rate) { this.rate = rate; this.breakAt = -1; this.call = null; }
    if (Math.abs(dur / rate - this.dur) > 1e-5) { this.dur = dur / rate; this.apply(); }
    queueMicrotask(() => { if (this.gone) return; if (rate === 0.5) { if (s % 2 === 0) this.play(s / 2, t, dur * 2); } else for (let k = 0; k < rate; k++) this.play(s * rate + k, t + k * dur / rate, dur / rate); });      // after a DUB VOICE has said what it does on this step
  }
  // everything that starts at unit u: [{ k, g, len (units), hz | notes | semis }]
  at(u) {
    const { p } = this, out = [], G = GROOVES[p.groove.option], T = TUNES[p.tune.option], bar = Math.floor(u / 16), i = u % 16, two = u % 32, now = this.now(u), eight = now.bar, r = k => hash(u, 100 + k), busy = p.busy.value, chord = T.chords.filter(q => q[0] <= two).at(-1)[1], rolling = eight === 7 && now.solo !== 'drums' && i >= 12 && hash(bar, 105) < 0.8;
    const lead = (d, len, g, x = {}) => ({ k: 'guitar', hz: this.hz(this.deg(d)), len, g, ...x });
    if (now.stops) {                                                                            // the break: one hit together, then nothing until the timbales roll back in
      if (i === 0) return [{ k: 'kick', g: 1 }, { k: 'tim', g: 1 }, { k: 'ride', g: 0.9 }, { k: 'bass', semis: chord[0], len: 1.6, g: 1 }, { k: 'organ', notes: this.chord(chord), len: 1.2, g: 1.1 }, lead(5, 1.6, 1), lead(3, 1.6, 0.8)];
      if (i >= 12) return [{ k: i === 14 ? 'low' : 'tim', g: 0.6 + 0.13 * (i - 12) }]; return i === 8 ? [{ k: 'guiro', len: 3.4, g: 0.9 }] : [];
    }
    if (u % 128 === 0 && u) out.push({ k: 'ride', g: 0.9 });
    const sc = G.guiro[i]; if (sc !== '.' && !(p.busy.value < 0.12 && sc === 's' && i % 4 === 3)) out.push({ k: 'guiro', len: sc === 'L' ? 1.75 : 0.62, g: (sc === 'L' ? (i % 8 === 4 ? 1 : 0.86) : 0.6) * (0.9 + 0.2 * r(1)) });
    for (const [k, line] of Object.entries(G.lanes)) { const c = line[i]; if (c === '.' || (rolling && k !== 'kick' && k !== 'bell') || (now.solo === 'drums' && (k === 'tim' || k === 'low' || k === 'slap'))) continue; out.push({ k, g: LOUD[c] * (0.88 + 0.24 * r(1 + k.length)) }); }
    G.ghosts.forEach(([k, at], n) => { if (at === i && hash(bar, 130 + n) < 0.12 + busy * 0.55) out.push({ k, g: 0.42 + 0.25 * r(2) }); });
    if (rolling) out.push({ k: i === 14 ? 'low' : 'tim', g: 0.6 + 0.1 * (i - 12) });
    if (now.solo === 'drums') out.push(...drumsAt(bar, i, busy));
    // the bass walks through the chord, and leans into the next one now and then
    const b = G.walk.find(q => q[0] === i % 8), next = T.chords.find(q => q[0] === (two + 2) % 32); if (b) { const low = chord[0] > 7 ? chord[0] - 12 : chord[0], semis = b[0] === 6 && next && next[1] !== chord && hash(bar, 107 + i) < 0.5 ? (next[1][0] > 7 ? next[1][0] - 12 : next[1][0]) + (next[1][0] > chord[0] ? -2 : 2) : low + [0, chord[1] - chord[0], 7, 12][b[1]]; out.push({ k: 'bass', semis: this.fits(semis, chord), len: b[2] * 0.9, g: (b[0] ? 0.82 : 1) * (0.92 + 0.08 * r(4)) }); }
    const c = G.organ[i], alone = now.solo === 'organ'; if (c === 'L' ? true : c === 'x' && r(6) < (alone ? 0.35 : 0.8 + busy * 0.2)) out.push({ k: 'organ', notes: this.chord(chord), len: c === 'L' ? 14 : 0.9, g: (c === 'L' ? 0.55 : 0.8) * (alone ? 0.5 : 1) * (0.88 + 0.12 * r(7)) });
    if (now.solo) {
      const who = now.solo; if (who !== 'drums') for (const [at, d, len, strong] of soloAt(bar, busy)) if (at === i) {
        const g = strong ? 0.98 : 0.76, L = len * 0.96, slide = len >= 2 && r(9) < 0.45;
        if (who === 'guitar') { out.push(lead(d, L, g, { from: slide ? this.hz(this.deg(d + (r(10) < 0.7 ? -1 : 1))) : 0 })); if (len >= 4 && r(12) < 0.5) out.push(lead(d + 2, L, g * 0.7)); }
        else out.push({ k: 'organ', notes: len >= 4 && r(12) < 0.6 ? [this.hz(this.deg(d), 2), this.hz(this.deg(d + 2), 2)] : [this.hz(this.deg(d), 2)], len: L, g: g * 1.15, trill: len >= 4 && r(11) < 0.4 ? this.hz(this.deg(d + 1), 2) : 0 });
      }
      // the guitar behind the others: short damped notes out of the chord
      if (who !== 'guitar' && [0, 3, 6, 8, 11, 14].includes(i)) { const q = this.chord(chord); out.push({ k: 'guitar', hz: q[[0, 1, 2, 1, 2, 1][[0, 3, 6, 8, 11, 14].indexOf(i)]], len: 1, g: 0.55, mute: 1 }); }
      return out;
    }
    const melody = (eight % 4 >= 2 ? T.turn : T.song).find(q => q[0] === two);
    if (melody) {
      const [, d, len] = melody, g = (i % 4 === 0 ? 0.92 : 0.76) * (0.95 + 0.1 * r(8)), slide = len >= 2 && hash(two, 121) < 0.4;
      out.push(lead(d, len * 0.95, g, { from: slide ? this.hz(this.deg(d - 1)) : 0 })); if (eight >= 4) out.push(lead(d - 2, len * 0.95, g * 0.62, { from: slide ? this.hz(this.deg(d - 3)) : 0 })); if (eight >= 6) out.push({ k: 'organ', notes: [this.hz(this.deg(d), 2)], len: len * 0.9, g: 0.55 });
    } else if (r(15) < busy * 0.3 && i % 2) out.push({ k: 'guitar', hz: this.chord(chord)[u % 3], len: 0.8, g: 0.32, mute: 1 });
    return out;
  }
  // the third of a major chord a bass takes, or the fifth, instead of anything outside chord and scale
  fits(semis, chord) { const pc = x => ((x % 12) + 12) % 12, ok = x => chord.some(q => pc(q) === pc(x)) || this.scale.includes(pc(x)); return [0, 1, -1, 2, -2].map(k => semis + k).find(ok) ?? semis; }
  // the chord it plays on step s of the rack, root first, in half-tones above the key (for a GLITCHER)
  says(s) { if (!this.p.on.value) return null; const u = Math.floor(s * (this.rate ?? 1)) % 32; return TUNES[this.p.tune.option].chords.filter(q => q[0] <= u).at(-1)[1]; }
  play(u, t, dur) {
    const { p, host } = this; if (!p.on.value) return; this.last = u;
    const low = host.home() / 4 < 41 ? 0.5 : 0.25, room = p.space.value, talks = room ? talking(host, t, dur * 4) : 0, lead = this.now(u).solo ?? 'guitar', lean = GROOVES[p.groove.option].lean * p.swing.value * 1.6 + p.swing.value * 0.15, late = lean * [0, 0.12, 0, 0.42][u % 4] * dur, hits = [];
    for (const h of this.at(u)) {
      const g = Math.max(0, NAMES.indexOf(h.k)); if (!p[NAMES[g]].value) continue;
      if (talks === 2 && room > 0.05 && g > 2) continue; if (talks && room > 0.3 && NAMES[g] === lead && u % 4) continue;
      const e = { k: h.k, at: t + late + ((LATE[h.k] ?? 0) + (hash(u, 190 + g) - 0.5) * (g === 1 ? 2 : 6)) / 1000, g: h.g * (talks && g !== 2 ? 1 - room * (g > 2 ? 0.6 : 0.25) : 1), len: Math.max(0.03, (h.len ?? 1) * dur) };
      if (h.semis !== undefined) e.hz = host.home() * low * 2 ** (h.semis / 12); else if (h.hz) e.hz = h.hz; for (const k of ['notes', 'from', 'trill', 'mute']) if (h[k]) e[k] = h[k];
      hits.push(e); if (g === 4) this.shown.push({ hz: e.hz, t: e.at, g: e.g, len: e.len }); else if (g === 3) for (const hz of e.notes) this.shown.push({ hz, t: e.at, g: e.g, keys: true }); else if (g === 1) this.shown.push({ t: e.at, g: e.g, len: e.len, scrape: true });
      if (g < 2) host.struck?.(h.k === 'kick' || h.k === 'tumba' || h.k === 'low' ? 'kick' : ['bell', 'ride', 'guiro'].includes(h.k) ? 'hat' : 'snare', e.at, this.id);
    }
    if (this.shown.length > 80) this.shown.splice(0, 40); if (hits.length) this.say({ hits });
  }
  // the keys: a break in the next bar, and the next player's solo from there on
  get next() { return Math.floor((this.last ?? 0) / 16) + 1; }
  stops() { this.breakAt = this.next; }
  give() { const from = this.next * 16, last = this.last ?? 0, was = this.now(last).solo, who = this.able(SOLOISTS[(SOLOISTS.indexOf(this.call && this.call.from > last ? this.call.who : was) + 1) % 3]); if (who) this.call = { from, to: from + 128, who }; return who; }
  // the guitar by hand: n = step of the scale from the headstock, bend in half-tones. While it's held, another n slides there; null lets go
  hand(n, bend = 0, g = 0.95) { if (n === null) { this.say({ hand: null }); return; } this.say({ hand: { hz: this.hz(this.deg(n) + bend), g } }); }
  fretOf(hz) { const semis = Math.round(12 * Math.log2(hz / this.host.home())), n = this.scale.indexOf(((semis % 12) + 12) % 12); return n < 0 ? -1 : n + 5 * Math.floor(semis / 12); }
  allNotesOff() { this.say('hush'); this.breakAt = -1; this.call = null; }
  dispose() { this.gone = true; for (const k of NAMES) { this.parts[k].outs.out.node.disconnect(); this.parts[k].home.disconnect(); } super.dispose(); }
}
// the band's own mix: leaves quiet things alone and never gets louder than 1.1. It is fed a quarter of the level
const GLUE = Float32Array.from({ length: 4097 }, (_, i) => Math.tanh((i / 2048 - 1) * 4 * 0.9) / 0.9);
