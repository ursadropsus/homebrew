// BAGPIPES by Blackthorn: two pipers with a bag, drones and a chanter each, made live in 'hb-pipes' (kit/worklets/pipes.js). Three kinds on a switch; the author picked all three from sketches (2026-12-28).
// WHO PLAYS WHAT: every player (a stick of a GAMEPAD, a SEQUENCER, the keyboard) gets a piper of its own; left stick = piper 1, right stick = piper 2. HARMONY keeps the two together: what the second one is given
// is moved to the nearest note of the scale that goes with the first one's, and again whenever the first one moves on. PIPER 2 BY ITSELF: goes along with piper 1 whoever plays that; its stick only says about where.
// PIPER 1 BY ITSELF: keeps a TUNE going (pipetunes.js) on the rack's clock; its stick moves the tune up and down the scale for as long as it's held (clicked in, it stays).
// The settings with `press` are switches for a controller's buttons: every press goes to the next one, and there it stays (params.js).
// A pipe never stops between two notes, so equal ones are kept apart by grace notes (`graces`), as real pipers do.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { SCALES } from './melody.js';
import { seven } from './harmony.js';
import { TUNES, tuneAt } from './pipetunes.js';
import { dice } from './hoedown.js';

const scaleNo = k => Object.keys(SCALES).indexOf(k), mod = (a, n) => ((a % n) + n) % n, SIDE = { l: 0, r: 1 };
// both lists grow at the END. A kind has a scale and a tune of its own: they come along when it is switched, unless somebody chose another
export const PIPES = { highland: { scale: 'mixolydian', tune: 'march' }, uilleann: { scale: 'mixolydian', tune: 'slow air' }, gaida: { scale: 'hidjaz', tune: 'in seven' } };
// what piper 2 does next to piper 1, in half-tones, the first that is in the scale. null = exactly what it is given
export const HARMONY = { 'thirds above': [4, 3, 5, 7], 'thirds below': [-3, -4, -5, -7], 'sixths below': [-8, -9, -7, -5], 'close, rubbing': [-1, -2, 1, 2, -3], 'octave below': [-12], 'as played': null };
// bored to the drones: every step as a pure ratio above the key
const PURE = { highland: [1, 16 / 15, 9 / 8, 6 / 5, 5 / 4, 4 / 3, 45 / 32, 3 / 2, 8 / 5, 5 / 3, 7 / 4, 15 / 8], uilleann: [1, 16 / 15, 9 / 8, 6 / 5, 5 / 4, 4 / 3, 45 / 32, 3 / 2, 8 / 5, 5 / 3, 16 / 9, 15 / 8] };

// another kind was chosen: its scale and tune come along, unless somebody had picked others. The device sees to it, and the panel as long as there is none (before the first START)
export function bring(p, was, by) {
  if (by === 'restore' || by === 'demo') return; const old = PIPES[Object.keys(PIPES)[was]], now = PIPES[p.kind.option];
  if (p.scale.base === scaleNo(old.scale)) p.scale.set(scaleNo(now.scale), 'quiet'); if (p.tune.option === old.tune) p.tune.set(Object.keys(TUNES).indexOf(now.tune), 'quiet');
}

export class Bagpipes extends Device {
  static type = 'pipes';
  static family = 'instrument';
  static worklets = ['pipes'];
  static beats = i => i.p.auto1.value > 0;
  bowed = true;                  // a LOOM holds a note for as long as its thread stays up
  static params() {
    const pct = (id, label, d, f = fmt.pct) => ({ id, label, min: 0, max: 1, default: d, fmt: f });
    return [
      { id: 'kind', label: 'pipes', options: Object.keys(PIPES), press: true, default: 0 },
      { id: 'auto1', label: 'piper 1 by itself', options: ['off', 'on'], press: true, default: 0 },
      { id: 'auto2', label: 'piper 2 by itself', options: ['off', 'on'], press: true, default: 1 },
      { id: 'tune', label: 'tune', options: Object.keys(TUNES), press: true, default: 0 },
      { id: 'harmony', label: 'harmony', options: Object.keys(HARMONY), press: true, default: 0 },
      pct('orn', 'ornaments', .6), pct('vib', 'vibrato', .5), { id: 'bend', label: 'bend', min: -1, max: 1, bipolar: true, default: 0, fmt: v => (Math.abs(v) < .01 ? '0' : (v > 0 ? '+' : '') + (v * 2).toFixed(1) + ' half-tones') },
      pct('bag', 'bag', .6, v => (v < .12 ? 'empty' : v < .42 ? `slack ${fmt.pct(v)}` : v > .65 ? `squeezed ${fmt.pct(v)}` : 'full')), pct('drone', 'drones', .5, v => (v < .01 ? 'none' : fmt.pct(v))),
      { id: 'always', label: 'drones stay', options: ['off', 'on'], press: true, default: 0 },
      { id: 'pure', label: 'tuned to', options: ['the rack', 'the drones'], press: true, default: 1 },
      pct('tone', 'brightness', .5), pct('room', 'room', .5),
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: scaleNo('mixolydian') },
      { id: 'oct', label: 'octave', min: -1, max: 2, step: 1, mod: true, bipolar: true, default: 1, fmt: v => (v > 0 ? '+' : '') + v },
      pct('level', 'level', .7),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.hands = [[], []];                                   // who holds what: { id, hz, loud } per piper, the last one counts
    this.now = [null, null]; this.last = [null, null]; this.count = 0; this.from = new Map(); this.heard = [0, 0]; this.seen = null; this.was = p.kind.value; this.key = host.home();
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-pipes', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { set: this.knobs(), home: this.key } }));
    this.lvl = this.gain(0); this.node.connect(this.lvl); this.outs.out = { kind: 'audio', node: this.lvl }; this.ins.notes = { kind: 'note', node: this }; this.node.port.onmessage = ({ data }) => { this.seen = data; };
    this.watch(['bag', 'drone', 'vib', 'bend', 'tone', 'room', 'level', 'always', 'kind'].map(k => p[k]));
    const again = () => { if (this.host.running) this.along(this.ac.currentTime + .004, true); };
    this.unsubs.push(p.kind.on((v, _, by) => this.swap(v, by)), p.auto1.on(() => this.takes(0)), p.auto2.on(() => this.takes(1)), p.harmony.on(again), p.pure.on(() => { for (const v of [0, 1]) if (this.now[v]) this.sound(v, this.now[v].hz, this.ac.currentTime + .004, .8, true); }));
  }
  get held() { return [...this.hands[0], ...this.hands[1]].map(q => q.id); }
  knobs() { const o = Object.fromEntries(['kind', 'bag', 'drone', 'vib', 'bend', 'tone', 'room'].map(k => [k, this.p[k].value])); o.always = this.p.always.value && this.host.running ? 1 : 0; return o; }
  post(m) { this.node.port.postMessage(m); }
  apply() { if (!this.lvl) return; this.to(this.lvl.gain, this.p.level.value ** 2 * .9, .05); if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; if (!this.gone) this.post({ set: this.knobs() }); }); } }
  swap(v, by) { const was = this.was; this.was = v; bring(this.p, was, by); }

  // ---------- pitches: half-tones above the key an octave up or down as OCTAVE says ----------
  root() { return this.host.home() * 2 ** this.p.oct.value; }
  semi(hz) { return Math.round(12 * Math.log2(hz / this.root())); }
  hzOf(n) { return this.root() * 2 ** (n / 12); }
  steps() { const s = SCALES[this.p.scale.option]; return s ?? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]; }
  inside(n) { return this.steps().includes(mod(n, 12)); }
  above(n) { let k = n + 1; while (!this.inside(k)) k++; return k; }
  under(n) { let k = n - 1; while (!this.inside(k)) k--; return k; }
  // as the chanter is bored: a pure ratio above the drones, or as the rack has it
  bored(hz) {
    const t = PURE[this.p.kind.option]; if (!t || !this.p.pure.value) return hz; const home = this.host.home(), at = 12 * Math.log2(hz / home), n = Math.round(at); if (Math.abs(at - n) > .4) return hz;
    const o = Math.floor(n / 12), i = n - 12 * o, low = i === 10 && o === this.p.oct.value - 1; return home * 2 ** o * (low ? 16 / 9 : t[i]) * 2 ** ((at - n) / 12);
  }
  // what a tune's step d is, when the hand of piper 1 has moved it: nobody = where it was written. Over a fourth up it comes from below
  tuneNote(d) { const s = seven(this.p.scale.option) ?? SCALES.mixolydian, k = this.shift(), at = d + k; return s[mod(at, s.length)] + 12 * Math.floor(at / s.length); }
  shift() { const q = this.hands[0].at(-1); if (!q) return 0; const s = seven(this.p.scale.option) ?? SCALES.mixolydian, n = this.semi(q.hz), o = Math.floor(n / 12), r = mod(n, 12); let i = 0; s.forEach((x, j) => { if (Math.abs(x - r) < Math.abs(s[i] - r)) i = j; }); const k = i + 7 * o; return k > 3 ? k - 7 * Math.ceil((k - 3) / 7) : k; }
  // the note next to `lead` that is nearest to what was asked for: thirds and sixths first, then fifths and fourths
  fit(want, lead) {
    const way = HARMONY[this.p.harmony.option]; if (!way) return want; const rub = way[0] === -1, cost = { 0: rub ? 3 : 4.5, 12: 1.5, 3: 0, 4: 0, 8: .1, 9: .1, 7: .5, 5: .9, 1: rub ? -.6 : 9, 2: rub ? -.6 : 9 }; let best = want, low = 99;
    for (let n = want - 7; n <= want + 7; n++) { if (!this.inside(n)) continue; const far = Math.abs(n - lead), c = Math.abs(n - want) + (far === 0 ? cost[0] : cost[far > 12 && far % 12 ? far % 12 : far % 12 || 12] ?? 9) + Math.max(0, far - 16); if (c < low) { low = c; best = n; } } return best;
  }
  beside(lead) { const way = HARMONY[this.p.harmony.option]; if (!way) return lead; const s = SCALES[this.p.scale.option] ? seven(this.p.scale.option) ?? this.steps() : SCALES.mixolydian; return lead + (way.find(x => s.includes(mod(lead + x, 12))) ?? way[0]); }

  // ---------- hands ----------
  // who plays: a part of a GAMEPAD, another player, or the keyboard ('keys')
  source(id) {
    const [a, b, c] = String(id).split(':'), inst = this.host.inst?.get(a); if (inst?.type === 'gamepad' && b != null) return { name: `${a}:${b}${/^\d+$/.test(c) ? ':' + c : ''}`, pad: a, slot: +b }; return { name: inst ? a : 'keys' };
  }
  sideOf(pad, slot) { const id = this.host.inst.get(pad)?.dev?.constructor.sides?.[slot]; return SIDE[id]; }
  piper(id) {
    if (id === 'hand0' || id === 'hand1') return +id[4]; const q = this.source(id), t = this.ac.currentTime, mine = this.from.get(q.name);
    if (q.pad) { const side = this.sideOf(q.pad, q.slot), all = this.host.handsOf(q.pad).filter(h => h[1] === (this.id)).map(h => this.sideOf(q.pad, h[0])); if (side != null && all.includes(0) && all.includes(1)) { this.from.set(q.name, { v: side, t }); return side; } }
    let v = mine?.v; if (v == null) { const taken = [0, 1].map(k => Math.max(-99, ...[...this.from.values()].filter(x => x.v === k).map(x => x.t))); v = t - taken[0] > 6 ? 0 : t - taken[1] > 6 ? 1 : taken[0] <= taken[1] ? 0 : 1; } this.from.set(q.name, { v, t }); return v;
  }
  noteOn(id, hz, at = 0, loud = 1) {
    if (!this.host.running) return false; const t = Math.max(at, this.ac.currentTime + .003), v = this.piper(id); for (const k of [0, 1]) this.hands[k] = this.hands[k].filter(q => q.id !== id); this.hands[v].push({ id, hz, loud }); this.give(v, t); return true;
  }
  noteOff(id, at = 0) { const v = this.hands.findIndex(h => h.some(q => q.id === id)); if (v < 0) return; const top = this.hands[v].at(-1).id === id; this.hands[v] = this.hands[v].filter(q => q.id !== id); if (top) this.give(v, Math.max(at, this.ac.currentTime), true); }
  // a hand has moved: it plays its piper, or steers one that plays by itself. back = a key was let go
  give(v, t, back = false) {
    const q = this.hands[v].at(-1), { auto1, auto2 } = this.p;
    if (v === 0) { if (auto1.value) this.moved = !!this.now[0]; else if (q) this.sound(0, q.hz, t, q.loud, back); else this.quiet(0, t); }      // a tune that is steered moves on with the next step
    else if (this.now[0] && auto2.value) this.along(t, true); else if (q) this.sound(1, this.together(q.hz), t, q.loud, back); else this.quiet(1, t);
  }
  together(hz) { return this.now[0] && HARMONY[this.p.harmony.option] ? this.hzOf(this.fit(this.semi(hz), this.semi(this.now[0].hz))) : hz; }
  // piper 1 has gone on to another note (or a hand to another place): what piper 2 does about it. only = nothing has happened to piper 1, so an equal note just goes on
  along(t, only = false) {
    const lead = this.now[0], q = this.hands[1].at(-1), auto = this.p.auto2.value; if (!lead) { if (!q && this.now[1]) this.quiet(1, t); return; } if (!q && !auto) return;
    const hz = q ? this.together(q.hz) : this.hzOf(this.beside(this.semi(lead.hz))), same = this.now[1] && Math.abs(hz / this.now[1].hz - 1) < .002; if (same && (only || q && !auto)) return; this.sound(1, hz, t + (only ? 0 : .007), lead.loud, false);
  }
  takes(v) {      // BY ITSELF was switched
    if (!this.host.running) return; const t = this.ac.currentTime + .004; if (v === 0) { if (!this.p.auto1.value) { this.moved = false; this.give(0, t); } } else if (!this.p.auto2.value && !this.hands[1].length) this.quiet(1, t); else this.along(t, true);
  }

  // ---------- a piper plays a note ----------
  sound(v, hz, t, loud = .8, plain = false) {
    const last = this.last[v], n = this.count++, was = this.now[v], gap = last ? t - last.t : 9, same = !!was && Math.abs(hz / was.hz - 1) < .002; if (plain && same && gap > 0 && !this.retuned(v, hz)) return; const orn = plain ? { graces: [] } : this.graces(this.semi(hz), was && this.semi(was.hz), gap, same, n);
    this.now[v] = { hz, loud }; this.last[v] = { t, hz, bored: this.bored(hz) }; this.post({ on: { v, hz: this.last[v].bored, at: t, loud, ...orn, graces: orn.graces.map(k => this.bored(this.hzOf(k))) } }); this.host.noted?.(this.id, true, t); if (v === 0) this.along(t);
  }
  retuned(v, hz) { return Math.abs(this.bored(hz) / this.last[v].bored - 1) > 1e-4; }
  quiet(v, t) { if (!this.now[v]) return; this.now[v] = null; this.post({ off: { v, at: t } }); this.host.noted?.(this.id, false, t); if (v === 0) { const q = this.hands[1].at(-1); if (!q) this.quiet(1, t); } }
  // the little notes before a note, in half-tones. n = the note, was = the one before, gap = seconds since then
  graces(n, was, gap, same, k) {
    const o = this.p.orn.value, r = dice(k, 3), r2 = dice(k, 5), base = 12 * Math.floor((n + 2) / 12), i = n - base, at = x => { let q = base + x; while (!this.inside(q)) q--; return q; }, slow = gap > .3, none = { graces: [] }, need = same;      // an equal note can't be heard without one
    if (!need && r > o * 1.6) return none;
    switch (this.p.kind.option) {
      case 'uilleann': {
        if (!need && slow && i >= 4 && r2 < o * .6) return { graces: [], slide: true }; if (slow && i === 0 && r2 < o * 1.1) return { graces: [at(7), n, at(5), n, at(4), n] };
        return !need && !slow ? none : { graces: [i < 7 ? at(7) : this.above(n)], slide: slow && r2 < o * .4 };
      }
      case 'gaida': { if (slow && i === 0) return { graces: [this.above(n), n, this.above(n)] }; const trill = slow && r2 < o * .3 && this.above(n) - n < 3; return { graces: need || r < o * 1.1 ? [this.above(n)] : [], trill: trill ? 2 ** ((this.above(n) - n) / 12) : 0 }; }
      default: {
        const G = at(10), D = at(5), low = at(0); if (i >= 10) return { graces: [i >= 12 ? this.under(n) : base + 12] }; if (!slow || r2 > o * 1.3) return { graces: [G] };
        return { graces: i <= 0 ? [G, low, at(9), low] : i <= 2 ? [G, low, D] : i === 7 ? [G, n, at(9)] : i >= 8 ? [G, n, this.above(n)] : [G] };
      }
    }
  }

  // ---------- the rack's clock ----------
  step(s, t, dur) {
    const { p, host } = this, key = host.home(); if (Math.abs(key / this.key - 1) > 1e-4) { this.key = key; this.post({ home: key }); } if (!this.awake) { this.awake = true; this.apply(); }
    if (!p.auto1.value) return; const { now, on } = tuneAt(p.tune.option, s, host.tempo.value);
    for (const q of now) this.sound(0, this.hzOf(this.tuneNote(q.d)), Math.max(t + q.off * dur + (dice(s, 9) - .5) * .006, this.ac.currentTime + .003), q.first ? 1 : .8);
    if (!now.length && on != null && (this.moved || !this.now[0])) this.sound(0, this.hzOf(this.tuneNote(on)), Math.max(t, this.ac.currentTime + .003), .8); this.moved = false;
  }
  allNotesOff() { if (this.now[0] || this.now[1]) this.host.noted?.(this.id, false, this.ac.currentTime); this.hands = [[], []]; this.now = [null, null]; this.last = [null, null]; this.from.clear(); this.awake = false; this.post('hush'); this.post({ set: { always: 0 } }); }
  vibrato() {}
  dispose() { this.gone = true; super.dispose(); }
}
