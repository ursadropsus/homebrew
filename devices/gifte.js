// MUSIC BOX: a strip of paper with holes runs under a comb with twenty teeth, and every hole plucks one. The strips are in strips.js; `opts.paper` is the player's own (a list of column * TEETH + tooth).
// WITH THE RACK: a column of the paper lasts RATE, counted from the rack's first step. BY HAND: the paper goes as far as the crank is turned (`crank`), also backwards, and so does the tune.
// TURNED: people have always put these strips in the wrong way round. Upside down every high note is a low one, back to front the tune ends where it began.
// It sounds by itself and also sends its notes on, to whoever is plugged in. Sound: kit/worklets/gifte.js
import { Player } from './sequencer.js';
import { fmt } from '../kit/params.js';
import { SCALES } from './melody.js';
import { STRIPS, TEETH, load } from './strips.js';

export const NAMES = Object.keys(STRIPS), RATES = { '1/4': 4, '1/8': 2, '1/8 (3)': 4 / 3, '1/16': 1, '1/2': 8 }, WAYS = ['as punched', 'upside down', 'back to front', 'both'], LONGS = [16, 24, 32, 48, 64, 96, 128];      // these grow at the END
export const COMBS = ['as written', 'the rack', 'major', 'minor', 'major pent', 'minor pent'];
const EACH = Object.values(RATES), mod12 = x => ((x % 12) + 12) % 12, mod = (a, n) => ((a % n) + n) % n;
const hash = (a, b) => { let h = Math.imul(a + 77, 2654435761) ^ Math.imul(b + 13, 1597334677); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

// the strip that's in: { n, holes, scale, name, own }. Works without a device, for the panel
export const OWN = ['major', 'minor', 'dorian'];      // what a strip of the player's own is tuned to (opts.tuned): that of the one it was copied from
const mine = new WeakMap();
export function stripOf(p, opts) {
  const name = NAMES[p.strip.value], s = STRIPS[name]; if (s) return s;
  const list = opts.paper ?? []; let set = mine.get(list); if (!set) mine.set(list, set = new Set(list)); return { own: true, n: LONGS[p.long.value], holes: set, scale: OWN[opts.tuned ?? 0] ?? OWN[0], about: list.length ? '' : 'an empty strip: click on the paper to punch a hole' };
}
// a place on the comb's side of things → the place on the strip as it was punched, and back (it's the same sum)
export const turned = (way, n, c, r) => [way & 2 ? n - 1 - c : c, way & 1 ? TEETH - 1 - r : r];

export class MusicBox extends Player {
  static type = 'gifte';
  static family = 'instrument';
  static sends = true;                     // sounds by itself, and plays others too when it's plugged in
  static worklets = ['gifte'];
  static beats() { return false; }
  static params() {
    const pct = (id, label, v) => ({ id, label, min: 0, max: 1, default: v, fmt: fmt.pct });
    return [
      { id: 'on', label: 'runs', options: ['off', 'on'], default: 1 }, { id: 'strip', label: 'strip', options: NAMES, default: 1 }, { id: 'comb', label: 'comb', options: COMBS, default: 0 },
      { id: 'rate', label: 'speed', options: Object.keys(RATES), default: 1 }, { id: 'way', label: 'put in', options: WAYS, default: 0 }, { id: 'long', label: 'length', options: LONGS.map(n => `${n} columns`), default: 2 }, { id: 'turn', label: 'turned by', options: ['with the rack', 'by hand'], default: 0 },
      pct('ring', 'ring', .6), pct('bright', 'bright', .5), pct('wood', 'wood', .5), { ...pct('wear', 'wear', .12), fmt: v => (v < .03 ? 'new' : v > .95 ? 'an heirloom' : fmt.pct(v)) }, pct('room', 'room', .25), { id: 'oct', label: 'octave', min: -2, max: 1, step: 1, default: 0, fmt: v => (v > 0 ? '+' : '') + v }, pct('level', 'level', .7),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-gifte', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { set: this.knobs() } }));
    this.lvl = this.gain(0); this.node.connect(this.lvl); this.outs.out = { kind: 'audio', node: this.lvl };
    this.log = []; this.marks = []; this.pos = 0; this.watch(['ring', 'bright', 'wood', 'wear', 'room', 'level'].map(k => p[k])); const fetch = () => { if (STRIPS[NAMES[p.strip.value]]?.from) { this.loading = true; load(STRIPS[NAMES[p.strip.value]]).then(() => { this.loading = false; }); } }; fetch(); this.unsubs.push(p.strip.on(fetch));
  }
  knobs() { return Object.fromEntries(['ring', 'bright', 'wood', 'wear', 'room'].map(k => [k, this.p[k].value])); }
  say(m) { this.node.port.postMessage(m); }
  apply() {
    if (!this.lvl) return; this.to(this.lvl.gain, this.p.level.value ** 2 * 1.15, .03);
    if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; this.say({ set: this.knobs() }); }); }
  }
  get strip() { return stripOf(this.p, this.opts); }

  // how high tooth r is
  hzOf(r, strip = this.strip) {
    const own = SCALES[strip.scale] ?? SCALES.major, how = COMBS[this.p.comb.value]; let semi = own[r % 7] + 12 * Math.floor(r / 7);
    const want = how === 'as written' ? null : how === 'the rack' ? SCALES[this.host.harmony?.(this.id)?.option] : SCALES[how];
    if (want) semi = [0, -1, 1, -2, 2, -3, 3].map(x => semi + x).find(x => want.includes(mod12(x))) ?? semi;
    return this.host.home() * 2 ** (1 + this.p.oct.value + semi / 12);
  }
  // what the comb meets at column c (counted from the first, on and on): [tooth, ...]
  at(c, strip = this.strip) { const way = this.p.way.value, out = []; for (let r = 0; r < TEETH; r++) { const [a, b] = turned(way, strip.n, mod(c, strip.n), r); if (strip.holes.has(a * TEETH + b)) out.push(r); } return out; }
  // tooth r at time t; len: how long for somebody who is plugged in
  pluck(r, t, len, g, c = 0) {
    if (this.p.wear.value > .3 && hash(r, c) < (this.p.wear.value - .3) * .12) { this.log.push({ r, t, g: 0 }); return; }      // an old tooth slips now and then
    const hz = this.hzOf(r); this.say({ notes: [{ r, hz, g, at: t }] }); this.log.push({ r, t, g }); if (this.log.length > 120) this.log.splice(0, 60);
    if (this.host.seqTargets?.(this.id).length) this.ring(hz / 2, t, t + len, g); this.host.noted?.(this.id, true, t);
  }
  column(c, t, len, g) {
    const s = this.strip, rows = this.at(c, s), beat = mod(c, 8) === 0 ? 1 : mod(c, 4) === 0 ? .9 : .78 + .08 * hash(c, 3), top = Math.max(...rows);
    for (const r of rows) this.pluck(r, t + (r === top ? 0 : .004 * hash(r, c)), len * 1.6, Math.min(1, g * beat * (r === top || rows.length === 1 ? 1 : .74)), c);      // the highest one is the tune: a little louder than what goes with it
    this.say({ ticks: [[t, .006 + .05 * this.p.wear.value * this.p.level.value]] });
  }
  step(s, t, dur) {
    if (this.p.turn.value || !this.p.on.value) return; const each = EACH[this.p.rate.value];
    queueMicrotask(() => { if (this.gone || !this.p.on.value) return; for (let k = Math.ceil(s / each - 1e-6); k * each < s + 1 - 1e-6; k++) { const at = t + (k * each - s) * dur; this.marks.push([at, k, dur * each]); if (this.marks.length > 24) this.marks.splice(0, 12); this.column(k, at, dur * each, .85); } });
  }
  // the player turns the crank: by d columns, within the next `over` seconds
  crank(d, over = .016) {
    if (!this.p.on.value) { this.pos += d; return; } const from = this.pos, to = from + d, fast = Math.abs(d) / over, g = Math.min(1, .5 + fast / 26), now = this.ac.currentTime + .005; this.pos = to;
    for (let c = d > 0 ? Math.floor(from) + 1 : Math.ceil(from) - 1, n = 0; (d > 0 ? c <= to : c >= to) && n < 12; c += Math.sign(d), n++) this.column(c, now + (c - from) / d * over, Math.min(.6, 1 / Math.max(1, fast)), g);
  }
  // where the paper is right now, as heard (columns, on and on)
  place(now) {
    if (this.p.turn.value) return this.pos; let m = null; for (const q of this.marks) if (q[0] <= now) m = q; if (!m) return this.marks[0] ? this.marks[0][1] - Math.min(1, (this.marks[0][0] - now) / this.marks[0][2]) : this.pos; return this.pos = m[1] + Math.min(1, (now - m[0]) / m[2]);
  }
  allNotesOff() { super.allNotesOff?.(); this.say('hush'); this.log.length = this.marks.length = 0; }
  dispose() { this.gone = true; super.dispose(); }
}
