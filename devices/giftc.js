// GAMELAN: a bronze orchestra in one case. Everything in it grows out of the CORE, a slow tune of long notes on the low keys:
//   the gongs mark where its round begins and turns, the high keys fill every core note with a figure that LEADS to the next one, split between two players who take turns so fast that neither plays the tune,
//   the kettles dance around it, the drums call the changes. No figure is written down: only the core tunes are (all our own), the rest is worked out from them by the rules in at().
// Two of everything, tuned a little apart: SHIMMER is how fast such a pair beats. Counting is in units: a 16th of the rack, half or twice of one by SPEED. Chance is a sum over the place, so a rack plays the same again.
// Sound: kit/worklets/giftc.js. Keys, kettles and gongs can be struck by hand (strike).
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

export const PLAYERS = { gongs: { label: 'gongs' }, low: { label: 'low keys' }, keys: { label: 'high keys' }, kettles: { label: 'kettles' }, drums: { label: 'drums' } };
const NAMES = Object.keys(PLAYERS), FIVE = { pelog: [0, 1.25, 2.85, 6.85, 8.05], slendro: [0, 2.4, 4.8, 7.2, 9.7] }, RACK = { pelog: [0, 1, 3, 7, 8], slendro: [0, 2, 5, 7, 10] };
// core: steps of the scale, one per beat of four units, 8 or 16 of them = one round of the gong. figure: how the two players share the work. drums: how the drummer thinks. All grow at the END
export const PIECES = {
  'first light': { about: 'a slow walk up to a temple, the mist still on the steps', scale: 'pelog', figure: 'three', core: [0, 1, 2, 4, 3, 2, 1, 0, 2, 3, 4, 3, 2, 1, 3, 0], drums: 'calm', ring: 2 },
  'water steps': { about: 'five notes far apart, and water running between them', scale: 'slendro', figure: 'four', core: [2, 1, 0, 1, 2, 3, 4, 3, 5, 4, 3, 4, 2, 1, 3, 2], drums: 'calm', ring: 2 },
  'the parade': { about: 'the whole street walks: short rounds, loud cymbals', scale: 'pelog', figure: 'shake', core: [0, 0, 3, 0, 1, 1, 4, 3], drums: 'march', ring: 1 },
  'masks': { about: 'someone with too many teeth comes on stage, and stops, and looks', scale: 'pelog', figure: 'by turns', core: [3, 4, 3, 1, 0, 1, 3, 0, 5, 4, 3, 4, 1, 3, 1, 0], drums: 'fierce', ring: 2 },
  'last lamp': { about: 'late, low and quiet: shadows on a cloth', scale: 'slendro', figure: 'three', core: [4, 3, 2, 0, 1, 2, 0, -1, 1, 2, 3, 1, 0, -1, 1, 0], drums: 'sparse', ring: 2 },
};
const ALL = Object.values(PIECES);
// a figure of eight units that ends on 0 = the core note it leads to; in steps from it. first: who takes which (0 the lower part, 1 the upper one, 2 both)
const FIGURES = {
  three: { lines: [[1, 0, 2, 1, 0, 2, 1, 0], [2, 1, 0, 2, 1, 2, 1, 0], [0, 2, 1, 0, 2, 1, 2, 0]], who: d => (d === 0 ? 0 : d === 2 ? 1 : 2) },
  four: { lines: [[1, 2, 0, 1, 2, 1, 3, 0], [0, 1, 3, 2, 1, 3, 2, 0], [2, 3, 1, 2, 0, 2, 1, 0]], who: d => (d < 2 ? 0 : 1) },
  shake: { lines: [[0, 1, 0, 1, 0, 1, 1, 0], [1, 0, 1, 0, 0, 1, 1, 0], [0, 1, 0, 1, 0, 2, 1, 0]], who: d => (d ? 1 : 0) },
  'by turns': { lines: [[0, 2, 1, 3, 2, 1, 1, 0], [2, 1, 3, 2, 1, 0, 1, 0], [-1, 0, 1, 2, 1, 2, 1, 0]], who: (d, i) => i & 1 },
};
const LOUD = { X: 1, x: .75, o: .5, '.': 0 }, SKIN = { D: 'dag', d: 'dug', t: 'tut', p: 'pak', k: 'tek' };
const DRUMS = {
  calm: ['D..t..d...t.d.t.', 'D..t..d.t.t.d.k.', 'D.t...d..t..dkt.'], march: ['D.kpD.kpD.kpdkpk', 'D.kpDkkpD.kpdtpk', 'DkkpD.kpdkkpdkpp'],
  fierce: ['D.k.p.kdD.p.kpkp', 'D.kdp.k.Dkp.dpkp', 'Dkp.kdk.D.ptkppp'], sparse: ['D.......d.......', 'D.....t.d.......', 'D.......d...t...'],
};
const CENG = { calm: '..o...o...o...o.', march: 'X.xxXxx.X.xxXxxx', fierce: 'x.xoxoxox.xoxoxo', sparse: '................' };
// the kettles: when the row strikes (r = runs along with the figure, b = all of them, a chord)
const KETTLES = { calm: 'r.rr.rr.r.rr.rr.', march: 'b..b..b.b..b..b.', fierce: 'rrbrrrb.rrbrrbrb', sparse: '....r.......r...' };
const hash = (...a) => { let h = 2166136261; for (const x of a) h = Math.imul(h ^ (x + 99), 16777619) ^ (h >>> 13); h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
export const SPEEDS = ['half', 'normal', 'double'];
// a break: all of them, together, on these units of a bar, silence between
const BREAKS = ['X..X..X.........', 'X.X.X......X.X..', 'X......X.XX.....'];

export class Gamelan extends Device {
  static type = 'giftc';
  static family = 'instrument';
  static worklets = ['giftc'];
  static parts = PLAYERS;
  static beats() { return true; }
  static partParams(p, k) { return { on: p[k], level: p[k + 'Vol'] }; }
  static params() {
    const on = (id, label) => ({ id, label, options: ['off', 'on'], default: 1 }), pct = (id, label, v, f) => ({ id, label, min: 0, max: 1, default: v, fmt: f ?? fmt.pct });
    return [
      on('on', 'plays'), ...NAMES.map(k => on(k, PLAYERS[k].label)), ...NAMES.map(k => pct(k + 'Vol', PLAYERS[k].label, 0.7)),
      { id: 'piece', label: 'piece', options: Object.keys(PIECES), default: 0, detail() { return `${this.option} · ${PIECES[this.option].about}`; } }, { id: 'speed', label: 'speed', options: SPEEDS, default: 1 },
      pct('dense', 'dense', 0.6), pct('waves', 'waves', 0.5, v => (v < 0.02 ? 'always the same' : fmt.pct(v))), pct('breaks', 'breaks', 0.3, v => (v < 0.02 ? 'only the key' : fmt.pct(v))),
      { id: 'shimmer', label: 'shimmer', min: 0, max: 14, default: 6.5, fmt: v => (v < 0.1 ? 'none' : `beats ${v.toFixed(1)} times a second`) }, pct('hard', 'mallets', 0.5, v => (v < 0.15 ? 'soft' : v > 0.85 ? 'hard' : fmt.pct(v))), pct('yard', 'courtyard', 0.35),
      { id: 'tuned', label: 'tuned', options: ['as cast', 'to the rack'], default: 1 }, pct('level', 'level', 0.7),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-giftc', { numberOfInputs: 0, numberOfOutputs: 6, outputChannelCount: [2, 2, 2, 2, 2, 2], processorOptions: { set: this.knobs(), first: [{ gate: NAMES.map(k => p[k].value || this.byHand(k)) }] } }));
    this.lvl = this.gain(0); this.outs.out = { kind: 'audio', node: this.lvl }; this.desk = this.gain(0.25); const soft = this.ac.createWaveShaper(); soft.curve = GLUE; this.desk.connect(soft).connect(this.lvl); this.node.connect(this.desk, 5);
    this.parts = Object.fromEntries(NAMES.map((k, i) => { const out = this.gain(1), home = this.gain(1); this.node.connect(out, i); out.connect(home).connect(this.desk); return [k, { outs: { out: { kind: 'audio', node: out } }, home, p: Gamelan.partParams(p, k) }]; }));
    this.seen = null; this.shown = []; this.breakAt = -1; this.node.port.onmessage = ({ data: m }) => { this.seen = m; };
    this.watch();
  }
  byHand(k) { return k !== 'drums' && k !== 'low' ? 1 : 0; }      // these can be struck by hand with their players out
  knobs() { const { p } = this, get = k => p[k].value; return { ...Object.fromEntries(NAMES.map((k, i) => ['vol' + i, get(k + 'Vol')])), shimmer: get('shimmer'), hard: get('hard'), yard: get('yard') }; }
  say(m) { this.node.port.postMessage(m); }
  apply() {
    if (!this.lvl) return; this.to(this.lvl.gain, this.p.level.value ** 2 * 1.75, 0.04);
    if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; this.say({ set: this.knobs(), gate: NAMES.map(k => this.p[k].value || this.byHand(k)) }); }); }
  }
  split(out) { for (const k of NAMES) this.to(this.parts[k].home.gain, out.has(k) ? 0 : 1, 0.015); }

  // ---------- what is played ----------
  get piece() { return ALL[this.p.piece.value]; }
  semi(d) { const s = (this.p.tuned.value ? RACK : FIVE)[this.piece.scale]; return s[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5); }
  // the case's own octave: its lowest high key is between 247 and 494 Hz
  get base() { let hz = this.host.home() * 2; while (hz >= 415) hz /= 2; while (hz < 207) hz *= 2; return hz; }
  hz(d, oct = 0) { return this.base * 2 ** (oct + this.semi(d) / 12); }
  // where unit u is: round, beat of the core (0..), the note there and the next one
  place(u) { const { core } = this.piece, n = core.length, beat = Math.floor(u / 4); return { beat: beat % n, round: Math.floor(beat / n), n, now: core[beat % n], next: core[(beat + 1) % n], after: core[(beat + 2) % n] }; }
  // how loud the whole band is: it comes and goes in long waves, over four rounds
  wave(u) { const w = this.p.waves.value, x = (u / (this.piece.core.length * 4)) / 4; return 1 - w * (0.5 - 0.5 * Math.cos((x * 2 + 1) * Math.PI)) * 0.62; }
  breaking(u) { const bar = Math.floor(u / 16), len = this.piece.core.length / 4, last = bar % len === len - 1, round = Math.floor(bar / len); return this.breakAt === bar || (last && round % 2 === 1 && hash(round, this.p.piece.value, 3) < this.p.breaks.value * 1.1); }
  // everything that starts at unit u
  at(u) {
    const { p } = this, out = [], P = this.piece, q = this.place(u), i = u % 16, four = u % 4, bar = Math.floor(u / 16), w = this.wave(u), dense = p.dense.value, D = P.drums, r = k => hash(u, k), round0 = q.beat === 0 && four === 0, F = FIGURES[P.figure];
    // gongs: the big one where the round begins, the middle one at its half and quarters, the small one between; and one that ticks the beat
    if (four === 0) { const part = q.beat / q.n; if (round0) out.push({ k: 'gong', hz: this.hz(0, -2), g: 1 }); else if (part === .5) out.push({ k: 'pur', hz: this.hz(3, -2), g: .85 }); else if (part === .25 || part === .75) out.push({ k: q.n > 8 ? 'mong' : 'pur', hz: q.n > 8 ? this.hz(3, 0) : this.hz(3, -2), g: .7 }); if (D !== 'sparse') out.push({ k: 'tick', hz: this.hz(1, 0), g: .55 + .2 * (q.beat % 2 === 0) }); }
    if (this.breaking(u)) {      // the break: one shape for everybody
      const shape = BREAKS[Math.floor(hash(bar, 8) * BREAKS.length)]; if (shape[i] === 'X') { for (const [k, d] of [['mid', 0], ['high', 5], ['high', 3]]) out.push({ k, hz: this.hz(q.next + d), g: .95, off: .16, side: d === 3 ? .5 : -.5 }); for (const d of [0, 2, 4, 6]) out.push({ k: 'kettle', hz: this.hz(q.now + d, 0), g: .8, off: .14, side: (d - 3) * .15 }); out.push({ k: 'dag', g: 1 }, { k: 'ceng', g: 1 }); if (i === 0) out.push({ k: 'deep', hz: this.hz(q.now, -2), g: .9 }); }
      else if (i >= 12 && D !== 'sparse') out.push({ k: i & 1 ? 'pak' : 'dug', g: .5 + .12 * (i - 12) }); return out;
    }
    // the core: a low key on every note, the deepest under every second one
    if (four === 0) { out.push({ k: 'low', hz: this.hz(q.now, -1), g: .72 * w + .1, side: .15, off: 4.3, unit: true }); if (q.beat % 2 === 0) out.push({ k: 'deep', hz: this.hz(q.now, -2), g: .8, side: -.1, off: 8.3, unit: true }); if (q.beat % 2 === 0 || dense > .5) out.push({ k: 'mid', hz: this.hz(q.now), g: .5 * w + .1, off: .9, side: 0 }); }
    // the high keys: a figure over two beats that arrives on the core note after them. Two players: left and right
    const eight = u % 8, start = u - eight, goal = this.place(start + 8).now, line = F.lines[Math.floor(hash(Math.floor(start / 8) % (q.n * 2), p.piece.value, 1) * F.lines.length)], d = line[(eight + 7) % 8] + (eight === 0 ? q.now : goal);
    if (eight === 0 || dense > .35 || !(u & 1)) {
      const who = eight === 0 ? 2 : F.who(line[(eight + 7) % 8], eight), step = 1.25 * (eight & 1 ? 1 : 1.05), g = (.5 + .32 * (four === 0) + .12 * r(1)) * w, thin = dense < .35 ? .8 : 1;
      if (who !== 1) out.push({ k: 'high', hz: this.hz(d, 1), g: g * thin, off: step, unit: true, side: -.62, key: d }); if (who !== 0) out.push({ k: 'high', hz: this.hz(who === 2 && P.figure === 'four' ? d + 3 : d, 1), g: g * thin * .95, off: step, unit: true, side: .62, key: d });
    }
    // the kettles
    const c = KETTLES[D][i]; if (c === 'b' || (c === 'r' && four === 2 && dense > .85 && r(4) < .3)) for (const x of [0, 2, 4]) out.push({ k: 'kettle', hz: this.hz(q.now + x, 0), g: .62 * w, off: 1.4, unit: true, side: (x - 2) * .2 });
    else if (c === 'r' && r(5) < .35 + dense * .65) { const x = q.now + [2, 1, 3, 2, 4, 3, 2, 1][(eight + Math.floor(hash(bar, 6) * 3)) % 8] - (eight > 4 ? 1 : 0); out.push({ k: 'kettle', hz: this.hz(x, 0), g: (.42 + .2 * r(7)) * w, off: 1.8, unit: true, side: ((x + 5) % 5 - 2) * .2 }); }
    // drums: busier towards the gong, and they answer the break
    const near = q.beat >= q.n - 2, line2 = DRUMS[D][near && D !== 'sparse' ? 2 : Math.floor(hash(bar, 9) * 2)], s = line2[i]; if (s !== '.') out.push({ k: SKIN[s], g: (s === 'D' ? .9 : .62 + .2 * r(11)) * (.55 + .45 * w), side: s === 'D' || s === 'd' ? -.1 : .15 }); else if (dense > .55 && D !== 'sparse' && r(12) < (dense - .5) * .7) out.push({ k: 'tek', g: .3, side: .15 });
    const z = LOUD[CENG[D][i]] ?? 0; if (z) out.push({ k: (near && i === 0) || (D === 'march' && i === 8) ? 'cengo' : 'ceng', g: z * (.35 + .5 * w) * (.6 + .4 * dense), side: .3 }); if (round0 && D !== 'sparse') out.push({ k: 'cengo', g: .7, side: .3 });
    return out;
  }
  // everything in it leans on the gong's note and the fifth above it (for a GLITCHER, an OVERTONE ORGAN)
  says() { return this.p.on.value ? [0, 7] : null; }
  step(s, t, dur) {
    this.last = s; queueMicrotask(() => {
      if (this.gone || !this.p.on.value) return; const v = this.p.speed.value;
      if (v === 0) { if (!(s & 1)) this.play(s >> 1, t, dur * 2); } else if (v === 1) this.play(s, t, dur); else { this.play(s * 2, t, dur / 2); this.play(s * 2 + 1, t + dur / 2, dur / 2); }
    });
  }
  play(u, t, dur) {
    const hits = [], { p, host } = this;
    for (const h of this.at(u)) {
      const g = GROUP[h.k] ?? 4; if (!p[NAMES[g]].value) continue; const at = t + (hash(u, h.k.length, g) - .5) * .008;
      hits.push({ k: h.k, hz: h.hz, g: h.g, at, side: h.side ?? 0, off: h.off ? (h.unit ? h.off * dur : h.off) : 0 }); this.shown.push({ k: h.k, hz: h.hz, t: at, g: h.g, side: h.side });
      if (g === 4) host.struck?.(h.k === 'dag' || h.k === 'dug' ? 'kick' : h.k.startsWith('ceng') || h.k === 'tek' ? 'hat' : 'snare', at, this.id);
    }
    if (this.shown.length > 160) this.shown.splice(0, 80); if (hits.length) this.say({ hits });
  }
  // the break key: the next whole bar
  stops() { const v = this.p.speed.value, u = v === 0 ? (this.last ?? 0) / 2 : v === 2 ? (this.last ?? 0) * 2 : this.last ?? 0; this.breakAt = Math.floor(u / 16) + 1; }
  // struck by hand: 'high' keys (0..9), 'kettle' (0..7), 'gong' (0 big, 1 middle, 2 small)
  strike(k, n, g = .9, after = 0) {
    const at = this.ac.currentTime + .004 + after, h = k === 'gong' ? [{ k: 'gong', hz: this.hz(0, -2), g: 1 }, { k: 'pur', hz: this.hz(3, -2), g }, { k: 'mong', hz: this.hz(3), g }][n] : k === 'kettle' ? { k, hz: this.hz(n - 1), g, side: (n - 3.5) * .15 } : { k, hz: this.hz(n, 1), g, side: (n - 4.5) * .1 };
    this.say({ hits: [{ ...h, at }] }); this.shown.push({ ...h, t: at });
  }
  allNotesOff() { this.say('hush'); this.breakAt = -1; this.shown.length = 0; }
  dispose() { this.gone = true; for (const k of NAMES) { this.parts[k].outs.out.node.disconnect(); this.parts[k].home.disconnect(); } super.dispose(); }
}
export const GROUP = { gong: 0, pur: 0, mong: 0, tick: 0, low: 1, deep: 1, high: 2, mid: 2, kettle: 3 };
// the band's own mix: leaves quiet things alone and never gets louder than 1.1. It is fed a quarter of the level
const GLUE = Float32Array.from({ length: 4097 }, (_, i) => Math.tanh((i / 2048 - 1) * 4 * 0.9) / 0.9);
