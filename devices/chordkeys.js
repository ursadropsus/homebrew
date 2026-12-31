// CHORDS: seven keys, one chord of the scale each, and an order they come round in. It makes no sound of its own: a BASS (or the low strings) gets the
// root, an instrument with one voice the top note, everything else the whole chord. An ARPEGGIATOR on the same instrument takes the chord as its keys.
// SEQUENCERs that FIT follow its chords (host.chordsNow(); scale, chordAt, sounds, starts and chords below are what they ask).
import { fmt } from '../kit/params.js';
import { SCALES } from './melody.js';
import { Player } from './sequencer.js';
import { chordOf, seven, STRONG } from './harmony.js';

// the maps below grow at the END (params store the index)
export const KINDS = { plain: [0, 2, 4], seventh: [0, 2, 4, 6], ninth: [0, 2, 4, 6, 8], sixth: [0, 2, 4, 5], 'sus 2': [0, 1, 4], 'sus 4': [0, 3, 4], 'open fifth': [0, 4] };      // steps of the scale above the root
export const LAYINGS = ['from the root', 'smooth', 'open', 'wide'];
export const EVERY = { '1 beat': 4, '2 beats': 8, '1 bar': 16, '2 bars': 32, '4 bars': 64 };       // in 16th notes
// how it's played: hits in a bar, [16th, how long, how loud]. null = it lies until the next one
const row = (steps, long, loud = () => 0.8) => steps.map((s, i) => [s, long, loud(i)]);
export const WAYS = {
  held: null,
  'every bar': row([0], 16),
  quarters: row([0, 4, 8, 12], 4, i => [0.9, 0.7, 0.8, 0.7][i]),
  eighths: row([0, 2, 4, 6, 8, 10, 12, 14], 2, i => (i % 2 ? 0.5 : i % 4 ? 0.7 : 0.9)),
  'off-beats': row([2, 6, 10, 14], 2),
  push: [[0, 6, 0.9], [6, 10, 0.75]],
  rolling: row([0, 3, 6, 9, 12, 14], 2.6, i => (i ? 0.65 : 0.9)),
  clave: row([0, 3, 6, 10, 12], 1.8, i => (i % 2 ? 0.65 : 0.85)),
};
export const SLOTS = 8, CHORDS_IN = 7, NONE = -1;
const FIRST = [0, 5, 2, 6, 0, 5, 3, 4], mod = (a, n) => ((a % n) + n) % n;

// an order of chords that goes somewhere: fourths and fifths are likely, staying put and the shrill chord aren't
export function newOrder(name, n = SLOTS) {
  const dim = Array.from({ length: CHORDS_IN }, (_, i) => /dim/.test(chordOf(name, i).kind)), out = [Math.random() < 0.75 ? 0 : 5];
  while (out.length < SLOTS) {
    const odds = dim.map((d, i) => Math.exp(1.5 * STRONG[mod(i - out.at(-1), 7)]) * (d ? 0.12 : 1) * (i === out.at(-1) ? 0.1 : 1) * (out.length === n - 1 && i === out[0] ? 0.1 : 1));
    let r = Math.random() * odds.reduce((a, b) => a + b, 0);
    out.push(Math.max(0, odds.findIndex(o => (r -= o) <= 0)));
  }
  return out;
}
// the notes of a chord, laid out so that the hand moves little from the last one (semitones above the key note, low to high)
export function lay(semis, how, last) {
  if (how === 0) return semis;
  const pcs = [...new Set(semis.map(x => mod(x, 12)))].sort((a, b) => a - b), n = pcs.length, mean = v => v.reduce((a, b) => a + b, 0) / v.length;
  let best = null, low = Infinity;
  for (let turn = 0; turn < n; turn++) for (const up of [-12, 0, 12]) {
    let v = pcs.map((_, i) => pcs[(i + turn) % n] + (i + turn >= n ? 12 : 0) + up);
    if (how === 2 && n > 2) v[n - 2] -= 12;                       // open: the second from the top goes down an octave
    if (how === 3) v = v.map((x, i) => x + (i % 2 ? 12 : i ? 0 : -12));      // wide: over three octaves
    v.sort((a, b) => a - b);
    const move = !last ? 0 : last.length === n ? v.reduce((s, x, i) => s + Math.abs(x - last[i]), 0) / n : Math.abs(mean(v) - mean(last)), cost = move + 0.35 * Math.abs(mean(v) - 7) + (last ? 0 : turn * 0.3);
    if (cost < low - 1e-9) { low = cost; best = v; }
  }
  return best;
}

export class ChordKeys extends Player {
  static type = 'chords';
  static params() {
    return [
      { id: 'on', label: 'chords', options: ['off', 'on'], default: 1 },
      { id: 'kind', label: 'colour', options: Object.keys(KINDS), mod: true, default: 0 },
      { id: 'lay', label: 'laid out', options: LAYINGS, mod: true, default: 1 },
      { id: 'play', label: 'rhythm', options: Object.keys(WAYS), mod: true, default: 0 },
      { id: 'every', label: 'each lasts', options: Object.keys(EVERY), mod: true, default: 2 },
      { id: 'length', label: 'how many', min: 1, max: SLOTS, step: 1, mod: true, default: 4, fmt: v => v + (v === 1 ? ' chord' : ' chords') },
      { id: 'gate', label: 'note length', min: 0.1, max: 1, default: 0.8, fmt: fmt.pct },
      { id: 'strum', label: 'strum', min: 0, max: 0.12, default: 0.012, fmt: v => Math.round(v * 1000) + ' ms' },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 4 },
      { id: 'oct', label: 'octave', min: -2, max: 2, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'loop', label: 'loop', options: ['off', 'on'], default: 1 },
      { id: 'hold', label: 'hold', options: ['off', 'on'], default: 0 },
      ...FIRST.map((d, i) => ({ id: `s${i + 1}`, label: `chord ${i + 1}`, min: NONE, max: CHORDS_IN - 1, step: 1, default: d, fmt: v => (v < 0 ? 'the one before' : `chord ${v + 1}`) })),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.ringing = [];             // what it holds down: [{ to, id }] or [{ arp, id }]
    this.hand = null;              // the chord of the key pressed last, until the order goes on
    this.down = false;
    this.now = NONE;               // the chord being heard, and where the order is (for the panel)
    this.slot = -1;
    this.last = NONE;
    this.laid = null;
    this.unsubs.push(p.loop.on(v => { if (!v && this.hand == null) this.hush(); this.slot = -1; }), p.hold.on(v => { if (!v && !this.down && !p.loop.value) { this.hand = null; this.hush(); } }));
  }
  // ---------- what others ask ----------
  scale() { return this.p.scale.option; }
  order(s) {                       // the order's chord at 16th s: an empty place goes on with the one before it
    const { p } = this, div = EVERY[p.every.option], n = p.length.value, i = mod(Math.floor(s / div), n);
    for (let j = 0; j < n; j++) { const d = p[`s${mod(i - j, n) + 1}`].value; if (d >= 0) return { i, d, fresh: j === 0 && s % div === 0 }; }
    return { i, d: NONE, fresh: false };
  }
  chordAt(s) { return chordOf(this.scale(), Math.max(0, this.hand ?? (this.p.loop.value ? this.order(s).d : this.last))); }
  says(s) { return this.p.on.value ? this.chordAt(s).pcs : null; }      // the same for a GLITCHER
  starts() { return null; }        // it has no tune anybody could get in the way of
  sounds() { return null; }
  chords() { return { gaps: false }; }
  // ---------- playing ----------
  semis(d) { const s = seven(this.scale()); return KINDS[this.p.kind.option].map(k => s[(d + k) % 7] + 12 * Math.floor((d + k) / 7)); }
  // chord d at time t; end = null: until something else comes
  hit(d, t, end, loud) {
    const { host, p } = this, old = this.ringing, mine = this.ringing = [], home = host.home(), strum = p.strum.value, arps = new Set();
    const notes = this.laid = lay(this.semis(d), p.lay.value, this.laid), root = seven(this.scale())[d], deep = root > 6 ? root - 12 : root;
    for (const e of old) e.arp?.lift(e.id);
    for (const to of host.seqTargets(this.id)) {
      if (!to.dev) continue;
      const real = host.behind(to), arp = to.type === 'arp' && to.p.on.value ? to.dev : host.arpFor(to), lead = arp ? host.seqTarget(arp.id) ?? to : to, up = host.tuning(lead).oct.value + p.oct.value, hz = x => home * 2 ** (up + x / 12);
      if (arp) {
        if (arps.has(arp)) continue;
        arps.add(arp);
        (arp.p.chord.value ? [root] : notes).forEach((x, i) => { const id = `${this.id}:${i}`; arp.press(id, hz(x)); mine.push({ arp, id }); });
        if (to.dev === arp) host.sent?.(this.id, to.id, t, loud);
        continue;
      }
      const low = ['bass', 'robot', 'upright'].includes(real?.type) || real?.part === 'low', one = low || !real?.dev?.many;
      (low ? [deep] : one ? [notes.at(-1)] : notes).forEach((x, i) => {
        const id = one ? this.id : `${this.id}:${this.count = (this.count + 1) % 100000}`, at = t + i * strum;
        if (to.dev.noteOn(id, hz(x), at, loud) === false) return;
        host.sent?.(this.id, to.id, at, loud);
        mine.push({ to, id, at });
      });
    }
    for (const e of old) if (e.to && !mine.some(m => m.to === e.to && m.id === e.id)) e.to.dev?.noteOff(e.id, t);
    this.now = this.last = d;
    if (end != null) this.later(end, () => { if (this.ringing === mine) this.hush(end); });
  }
  hush(t = 0) {
    for (const e of this.ringing) if (e.arp) e.arp.lift(e.id); else e.to.dev?.noteOff(e.id, Math.max(t, (e.at ?? 0) + 0.04));
    this.ringing = [];
  }
  step(s, t, dur) {
    if (this.p.on.value) this.later(t, () => this.due(s, t, dur));      // decided at the last moment, so a key pressed just before still counts
  }
  due(s, t, dur) {
    const { p } = this, o = p.loop.value ? this.order(s) : null, was = this.now;
    if (o) { this.slot = o.i; if (s % EVERY[p.every.option] === 0 && !this.down) this.hand = null; }
    const d = this.hand ?? o?.d ?? NONE, way = WAYS[p.play.option];
    if (d < 0) { if (this.ringing.length && this.hand == null) this.hush(t); this.now = NONE; return; }
    if (!way) { if (d !== was || !this.ringing.length || (o?.fresh && this.hand == null)) this.hit(d, t, null); return; }
    this.now = d;
    for (const [at, long, loud] of way) if (s % 16 === at) this.hit(d, t, t + long * dur * p.gate.value, loud);
  }
  // a key under a finger
  press(d) {
    if (!this.host.running || !this.p.on.value) return false;
    this.hand = d; this.down = true;
    this.hit(d, this.ac.currentTime + 0.005, null);
    return true;
  }
  lift() {
    this.down = false;
    if (this.p.loop.value || this.p.hold.value) return;      // the order goes on at its next place; HOLD keeps it
    this.hand = null; this.now = NONE; this.hush(this.ac.currentTime);
  }
  leave(to) { for (const e of this.ringing) if (e.to === to) to.dev?.noteOff(e.id); this.ringing = this.ringing.filter(e => e.to !== to); super.leave(to); }
  drop() { super.drop(); this.hush(); }
  silence() { super.silence(); this.hand = null; this.down = false; this.now = NONE; this.slot = -1; this.laid = null; }
}
