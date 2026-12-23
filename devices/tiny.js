// The TINY boxes (Platinchen): sixteen keys, a screen and a few knobs each. Every one works alone; stood side by side they click together with a ribbon.
// A ribbon is an ordinary cable, OUT into IN (instruments/studio/ribbons.js): each box adds itself to what comes in and sends it on, so the last one carries the row's sound.
// What a row shares: which of the four patterns plays (or SONG, one after another, a bar each), the kick that ducks the tune, the tune's chords, and the one who walks through the screens.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

export const TINY = ['tinydrums', 'tinytune', 'tinyfx'];
const bits = (id, label, max, value) => ({ id, label, min: 0, max, step: 1, default: value, mod: false, fmt: () => 'changed' });
const shared = () => [{ id: 'on', label: 'on', options: ['off', 'on'], default: 1 }, { id: 'pat', label: 'pattern', options: ['1', '2', '3', '4'], default: 0, mod: false }, { id: 'song', label: 'song', options: ['off', 'on'], default: 1, mod: false }];
const steps = (...at) => at.reduce((a, k) => a | (1 << k), 0), EVEN = steps(0, 2, 4, 6, 8, 10, 12, 14);

// all boxes joined to this one, left to right: whatever cable leads from one TINY box into the next
export function rowOf(host, id) {
  const tiny = x => TINY.includes(host.inst.get(x)?.type), got = new Set([id]), list = [];
  for (let more = true; more;) { more = false; for (const [a, b] of host.wires) if (tiny(a) && tiny(b) && got.has(a) !== got.has(b)) { got.add(a); got.add(b); more = true; } }
  const put = x => { if (!got.has(x)) return; got.delete(x); for (const [a, b] of host.wires) if (b === x) put(a); list.push(host.inst.get(x)); };
  for (const x of [...got]) put(x);
  return list;
}

class Tiny extends Device {
  constructor(host, p, opts, worklet) {
    super(host, p, opts); this.now = null; this.log = [];
    this.box = this.track(new AudioWorkletNode(this.ac, worklet, { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] })); this.say = m => this.box.port.postMessage(m);
    this.ins.in = { kind: 'audio', node: this.gain(1) };
  }
  row() { return rowOf(this.host, this.id); }
  // the pattern that plays on step s: a new one starts with the bar
  turn(s) { if (this.now == null || s % 16 === 0) this.now = this.p.song.value ? Math.floor(s / 16) % 4 : this.p.pat.value; return this.now; }
  heard(m) { this.log.push(m); if (this.log.length > 48) this.log.shift(); }
  allNotesOff() { this.say({ hush: 1 }); this.log.length = 0; this.now = null; }
}

// ---------- TINY DRUMS ----------
export const DRUMS = ['kick', 'snare', 'hat', 'click'], KITS = ['chip', 'tape', 'scrap', 'boom'];      // KITS grows at the END, as the worklet's do
const BEATS = { kick: [steps(0, 8, 10), steps(0, 7, 10), steps(0, 8, 10), steps(0, 6, 8, 10)], snare: [steps(4, 12), steps(4, 12), steps(4, 12), steps(4, 12, 14, 15)], hat: [EVEN, EVEN | steps(15), EVEN, EVEN | steps(7)], click: [steps(3, 11), steps(14), steps(3, 6, 11), steps(3, 11)] };
export class TinyDrums extends Tiny {
  static type = 'tinydrums';
  static family = 'instrument';
  static passes = true;      // sound can go in as well
  static params() {
    return [...shared(), { id: 'kit', label: 'kit', options: KITS, default: 0 }, { id: 'tone', label: 'punch', min: 0, max: 1, default: 0.45, fmt: fmt.pct }, { id: 'level', label: 'volume', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
      ...DRUMS.flatMap(d => [1, 2, 3, 4].map(n => bits(d + n, `${d}, pattern ${n}`, 65535, BEATS[d][n - 1])))];
  }
  constructor(host, p, opts) {
    super(host, p, opts, 'hb-tiny-drums'); this.sum = this.gain(1); this.own = this.gain(0); this.ins.in.node.connect(this.sum); this.box.connect(this.own).connect(this.sum); this.outs.out = { kind: 'audio', node: this.sum };
    this.watch([p.on, p.kit, p.tone, p.level]);
  }
  apply() { const { p } = this; this.to(this.own.gain, p.on.value ? p.level.value ** 1.5 * 1.7 : 0, 0.015); this.say({ kit: p.kit.value, tone: p.tone.value }); }
  step(s, t, dur) {
    const n = this.turn(s) + 1, i = s % 16; if (!this.p.on.value) return;
    for (const [k, d] of DRUMS.entries()) if (this.p[d + n].value >> i & 1) this.hit(k, t, k === 2 ? [1, 0.5, 0.75, 0.5][i % 4] : k === 3 ? 0.8 : i % 4 ? 0.85 : 1, dur);
  }
  hit(k, t, loud = 1, dur = 0.15) {
    this.say({ d: k, t, loud }); this.heard({ k, t }); this.host.struck?.(['kick', 'snare', 'hat', 'hat'][k], t, this.id);
    if (k === 0) for (const i of this.row()) i.dev?.duck?.(t, dur);
  }
  fresh(n) {      // a new beat in pattern n (1..4): kick on the one, snare where one expects it, the rest is luck
    const r = Math.random, some = (at, c) => at.reduce((a, k) => a | (r() < c ? 1 << k : 0), 0), { p } = this;
    p['kick' + n].set(1 | some([3, 6, 7, 10, 11, 14], 0.3) | (r() < 0.6 ? 1 << 8 : 0), 'ui'); p['snare' + n].set((r() < 0.2 ? 1 << 8 : steps(4, 12)) | some([7, 9, 15], 0.15), 'ui');
    p['hat' + n].set(r() < 0.25 ? 65535 : r() < 0.3 ? steps(2, 6, 10, 14) : EVEN | some([3, 7, 11, 15], 0.25), 'ui'); p['click' + n].set(some([1, 3, 5, 6, 9, 11, 13, 14], 0.27), 'ui');
  }
}

// ---------- TINY TUNE ----------
export const SOUNDS = ['pulse', 'soft', 'organ', 'bell', 'pluck', 'buzz'], WAYS = ['tune', 'arp', 'chords'];      // both grow at the END
const SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] }, TOP = 15;
const TUNES = [[1, 0, 0, 5, 0, 0, 8, 0, 8, 0, 7, 0, 5, 0, 3, 0], [6, 0, 0, 8, 0, 0, 10, 0, 6, 0, 8, 0, 10, 0, 8, 0], [3, 0, 0, 5, 0, 0, 10, 0, 10, 0, 9, 0, 7, 0, 5, 0], [7, 0, 0, 9, 0, 0, 11, 0, 14, 0, 11, 0, 9, 11, 9, 7]];
// four steps share a setting, as digits: sixteen steps a pattern would be a lot of settings
const pack = (list, base) => list.reduceRight((a, v) => a * base + v, 0), digit = (v, k, base) => Math.floor(v / base ** k) % base;
const cells = (what, base, value) => [1, 2, 3, 4].flatMap(n => [1, 2, 3, 4].map(q => bits(`${what}${n}${q}`, `pattern ${n}, beat ${q}`, base ** 4 - 1, pack(value[n - 1].slice(q * 4 - 4, q * 4), base))));
const read = (p, what, base, n, i) => digit(p[`${what}${n}${(i >> 2) + 1}`].base, i & 3, base);
const write = (p, what, base, n, i, v) => { const q = p[`${what}${n}${(i >> 2) + 1}`]; q.set(q.base + (v - digit(q.base, i & 3, base)) * base ** (i & 3), 'ui'); };
export const noteAt = (p, n, i) => read(p, 'n', 16, n, i), setNote = (p, n, i, v) => write(p, 'n', 16, n, i, Math.max(0, Math.min(TOP, v)));
export class TinyTune extends Tiny {
  static type = 'tinytune';
  static family = 'instrument';
  static passes = true;
  static params() {
    return [...shared(), { id: 'sound', label: 'sound', options: SOUNDS, default: 0 }, { id: 'tone', label: 'bright', min: 0, max: 1, default: 0.5, fmt: fmt.pct }, { id: 'level', label: 'volume', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
      { id: 'way', label: 'plays', options: WAYS, default: 0 }, { id: 'major', label: 'major', options: ['off', 'on'], default: 0 }, ...cells('n', 16, TUNES)];
  }
  constructor(host, p, opts) {
    super(host, p, opts, 'hb-tiny-tune'); this.sum = this.gain(1); this.own = this.gain(0); this.dip = this.gain(1); this.ins.in.node.connect(this.sum); this.box.connect(this.dip).connect(this.own).connect(this.sum); this.outs.out = { kind: 'audio', node: this.sum };
    this.watch([p.on, p.sound, p.tone, p.level]);
  }
  apply() { const { p } = this; this.to(this.own.gain, p.on.value ? p.level.value ** 1.5 * 1.7 : 0, 0.015); this.say({ sound: p.sound.value, tone: p.tone.value }); }
  semis(d) { const s = SCALE[this.p.major.value ? 'major' : 'minor']; return s[d % 7] + 12 * Math.floor(d / 7); }
  hz(d) { return this.host.home() * 2 ** (1 + this.semis(d) / 12); }
  // the first note of each half bar says its chord (a step of the scale); an empty half goes on with the one before
  root(n, half) { for (const h of half ? [1, 0] : [0, 1]) for (let i = h * 8; i < h * 8 + 8; i++) { const v = noteAt(this.p, n, i); if (v) return (v - 1) % 7; } return 0; }
  says(s) { if (!this.p.on.value || s < 0) return null; const n = (this.p.song.value ? Math.floor(s / 16) % 4 : this.now ?? this.p.pat.value) + 1, r = this.root(n, s % 16 >> 3), low = this.semis(r); return [0, 2, 4].map(k => (k ? this.semis(r + k) : low)); }
  duck(t, dur) { const g = this.dip.gain; g.setTargetAtTime(0.4, t, 0.005); g.setTargetAtTime(1, t + 0.05, dur * 0.7); }
  step(s, t, dur) {
    const { p } = this, n = this.turn(s) + 1, i = s % 16; if (!p.on.value) return;
    const v = noteAt(p, n, i), r = this.root(n, i >> 3), any = v || [...Array(16).keys()].some(k => noteAt(p, n, k)); let long = 1; while (long < 4 && i + long < 16 && !noteAt(p, n, i + long)) long++;
    if (p.way.value === 1) { if (any) this.note(r + [0, 2, 4, 7][i % 4], t, dur * 0.9, v ? 0.85 : 0.5, i); }      // a note that's lit is an accent
    else if (!v) return;
    else if (p.way.value === 2) for (const k of [0, 2, 4]) this.note(r + k, t, dur * (long - 0.15), 0.5, i);
    else this.note(v - 1, t, dur * (Math.min(3, long) - 0.12), 0.85, i);
  }
  note(d, t, len, loud, i) { this.say({ hz: this.hz(d), t, len, loud }); this.heard({ d, t, len, i }); }
  fresh(n) {      // a new tune: a chord for each half, then small steps between its notes
    const { p } = this, r = Math.random, pickOne = a => a[Math.floor(r() * a.length)], roots = [pickOne([[1], [6], [3], [7]][n - 1].concat(1, 4, 6)), pickOne([1, 3, 4, 5, 6])], full = p.way.value === 2 ? 0.16 : 0.5; let at = 0;
    for (let i = 0; i < 16; i++) { const root = roots[i >> 3]; if (i % 8 === 0) at = root; else if (r() < full * (i % 2 ? 0.45 : 1.15)) { at += pickOne([-2, -1, 1, 2, 2, 4]); if (at < 1) at += 4; if (at > TOP) at -= 5; if (i % 4 === 0) { const c = [0, 2, 4, 7, 9, 11].map(k => root + k).filter(k => k <= TOP); at = c.reduce((a, b) => (Math.abs(b - at) < Math.abs(a - at) ? b : a)); } } else { setNote(p, n, i, 0); continue; } setNote(p, n, i, at); }
  }
}

// ---------- TINY EFFECTS ----------
// In the worklet's order; grows at the END. Eight that play with time (one at a time), eight that colour (any number)
export const EFFECTS = [['loop 4', 'the last beat, again and again'], ['loop 8', 'the last half beat, again and again'], ['loop 16', 'a sixteenth, again and again'], ['loop 32', 'so short that it buzzes'], ['stop', 'the tape runs down'], ['back', 'backwards'], ['half', 'half as fast, an octave lower'], ['spin', 'a hand on the record'],
  ['low', 'closes until only the bass is left'], ['high', 'thins out until the bass is gone'], ['crush', 'few bits, a low rate'], ['radio', 'out of a small radio'], ['chop', 'cut into sixteenths'], ['wobble', 'a filter that opens and closes'], ['echo', 'throws it into an echo that goes on'], ['space', 'throws it into a big hall']];
const NONE = Array(16).fill(0), CUTS = [NONE, NONE, NONE, [...Array(12).fill(0), 3, 3, 4, 4]];
export const cutAt = (p, n, i) => read(p, 'c', 17, n, i), setCut = (p, n, i, v) => write(p, 'c', 17, n, i, v);
export class TinyEffects extends Tiny {
  static type = 'tinyfx';
  static family = 'effect';
  static params() {
    return [...shared(), { id: 'amount', label: 'amount', min: 0, max: 1, default: 1, fmt: fmt.pct }, { id: 'rate', label: 'speed', options: ['slow', 'normal', 'fast'], default: 1 }, { id: 'hold', label: 'hold', options: ['off', 'on'], default: 0 }, ...cells('c', 17, CUTS)];
  }
  constructor(host, p, opts) {
    super(host, p, opts, 'hb-tiny-fx'); this.ins.in.node.connect(this.box); this.outs.out = { kind: 'audio', node: this.box }; this.down = new Set(); this.auto = 0; this.rec = false;
    this.watch([p.on, p.amount, p.rate]);
  }
  apply() { const { p } = this; this.say({ on: p.on.value, amount: p.amount.value, rate: [2, 1, 0.5][p.rate.value] }); }
  press(k, on) { if (on === this.down.has(k)) return; if (on) this.down.add(k); else this.down.delete(k); this.say({ k, go: on ? 1 : 0, by: 'hand' }); this.last = k; }
  step(s, t, dur) {
    const n = this.turn(s) + 1, i = s % 16; this.say({ s, t, dur });
    if (this.rec && this.down.size) setCut(this.p, n, i, (this.down.has(this.last) ? this.last : [...this.down].at(-1)) + 1);
    const c = this.p.on.value && !this.down.size ? cutAt(this.p, n, i) : 0; if (c === this.auto) return;
    if (this.auto) this.say({ k: this.auto - 1, go: 0, by: 'pattern', at: t }); if (c) this.say({ k: c - 1, go: 1, by: 'pattern', at: t }); this.auto = c; this.heard({ c, t });
  }
  wipe(n) { for (let i = 0; i < 16; i++) setCut(this.p, n, i, 0); }
  fresh(n) {      // new cuts: something at the end of the bar, now and then something in its middle
    const r = Math.random, one = a => a[Math.floor(r() * a.length)] + 1; this.wipe(n); const from = r() < 0.5 ? 12 : 14, a = one([1, 2, 2, 5, 7, 10, 12]), b = r() < 0.5 ? a : one([3, 2, 4, 14]);
    for (let i = from; i < 16; i++) setCut(this.p, n, i, i < (from + 16) / 2 ? a : b); if (r() < 0.45) { const c = one([1, 5, 10, 11, 13, 14]); for (const i of [6, 7]) setCut(this.p, n, i, c); }
  }
  allNotesOff() { super.allNotesOff(); this.down.clear(); this.auto = 0; this.rec = false; }
}
