// OVERTONE ORGAN: twelve brass hollows, each tuned to one overtone of a low note, the GROUND. Any sound that goes through it starts to sing the way a throat singer does:
// one of the overtones it has anyway comes out as clear as a whistle. With nothing in its IN it sings on a low voice of its own.
// What it sings: a written line (TUNES, in overtone numbers), a note from whoever is plugged into NOTES (the nearest overtone), or the hollow under the mouse.
// The sound is kit/worklets/gifta.js. Notes of a line are decided when they are due, so a chord that changed just before still counts.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { SCALES } from './melody.js';

export const TONES = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16];      // as in the worklet
// A token lasts one step of RATE: overtones (a+b together), - goes on, . a breath. TUNES grows at the END
export const TUNES = {
  'by hand': { about: 'it only sings what you play', line: '.' },
  'river': { about: 'a long slow song over two breaths', line: '8 - - 9 10 - 12 - 10 - 9 - 8 - . . 6 - 8 - 9 - 10 9 8 - - - 6 - . .' },
  'horseman': { about: 'a short figure that trots', line: '8 9 10 9 12 - 10 9 8 9 10 8 9 - 6 - 8 9 10 9 12 - 13 12 10 9 8 6 8 - - .' },
  'choir': { about: 'three at a time, slowly', line: '4+6+8 - - - 5+8+10 - - - 6+9+12 - - - 6+8+10 - - -' },
  'ladder': { about: 'up and down all it has', line: '4 5 6 7 8 9 10 11 12 13 14 16 14 13 12 11 10 9 8 7 6 5' },
  'birds': { about: 'high and quick, with gaps to breathe', line: '12 13 12 16 . . 14 12 . 12 10 12 . . . . 16 14 16 12 . 10 12 . . . 9 10 12 . . .' },
  'two voices': { about: 'one asks low, one answers high', line: '6 - 8 6 . 12 13 12 5 - 6 - . 10 12 10 6 8 9 8 . 12 16 14 4 - 6 - . 10 9 8' },
  'bell tower': { about: 'every hollow left to ring into the next', line: '6+16 8 12 6+10 8 12 6+9 8 12 5+8 10 16 6+12 9 14 6+10' },
};
const LINES = Object.values(TUNES).map(t => t.line.split(' ').map(x => (x === '-' ? '-' : x === '.' ? [] : x.split('+').map(n => TONES.indexOf(+n))))), at = n => TONES.indexOf(n);
export const RATES = { '1/16': 1, '1/8': 2, '1/4': 4, '1/2': 8, '1 bar': 16 };
const STEPS = Object.values(RATES), MINOR = { 5: 6, 10: 9, 11: 12, 13: 12 };      // over a minor chord the sweet thirds would rub: the neighbour sings
export const GROUNDS = ['the chords', 'the key', 'a third up', 'a fourth up', 'a fifth up'];
const UP = [0, 0, 3, 5, 7], pct = (id, label, v, mod) => ({ id, label, min: 0, max: 1, default: v, fmt: fmt.pct, ...mod });
const mod12 = x => ((x % 12) + 12) % 12;

export class OvertoneOrgan extends Device {
  static type = 'gifta';
  static family = 'instrument';
  static passes = true;                     // sound can go in as well
  static playable = true;                   // takes notes, but never by itself
  static worklets = ['gifta'];
  static beats(i) { return i.p.tune.value > 0; }
  static params() {
    return [
      { id: 'on', label: 'on', options: ['off', 'on'], default: 1 },
      { id: 'tune', label: 'sings', options: Object.keys(TUNES), default: 1, detail() { return `${this.option} · ${TUNES[this.option].about}`; } },
      { id: 'rate', label: 'a note lasts', options: Object.keys(RATES), default: 1 },
      { id: 'ground', label: 'ground', options: GROUNDS, default: 0 },
      { id: 'oct', label: 'octave', min: -1, max: 1, step: 1, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      pct('amt', 'overtones', 0.7), pct('dry', 'what goes in', 0.6), { ...pct('focus', 'focus', 0.65), fmt: v => (v < 0.05 ? 'breath' : v > 0.95 ? 'whistle' : fmt.pct(v)) }, pct('growl', 'growl', 0.12), pct('cave', 'cave', 0.35), pct('glide', 'glide', 0.35),
      pct('voice', 'own voice', 0.6), { id: 'always', label: 'its voice sings', options: ['when alone', 'always'], default: 0 },
      pct('level', 'level', 0.7),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-gifta', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { set: this.knobs(), ground: this.groundAt(0).hz } }));
    this.ins.in = { kind: 'audio', node: this.gain(1) }; this.ins.in.node.connect(this.node);
    this.lvl = this.gain(0); this.node.connect(this.lvl); this.outs.out = { kind: 'audio', node: this.lvl };
    this.seen = null; this.held = new Map(); this.hz = 0; this.minor = false;
    this.node.port.onmessage = ({ data: m }) => { this.seen = m; };
    this.unsubs.push(host.onKey?.(() => this.move(host.beat?.step ?? 0, 0)) ?? (() => {}), p.ground.on(() => this.move(host.beat?.step ?? 0, 0)), p.oct.on(() => this.move(host.beat?.step ?? 0, 0)), p.tune.on(() => { if (!p.tune.value) this.say({ line: { t: 0, to: [] } }); }));
    this.watch(['on', 'amt', 'dry', 'focus', 'growl', 'cave', 'glide', 'voice', 'always', 'level'].map(k => p[k]));
  }
  knobs() { return Object.fromEntries(['on', 'amt', 'dry', 'focus', 'growl', 'cave', 'glide', 'voice', 'always'].map(k => [k, this.p[k].value])); }
  say(m) { this.node.port.postMessage(m); }
  apply() {
    if (!this.lvl) return; this.to(this.lvl.gain, this.p.on.value ? this.p.level.value ** 2 * 2.04 : 1, 0.03);
    if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; this.say({ set: this.knobs() }); }); }
  }
  // the low note on step s, and whether what is on top should stay clear of the major third
  groundAt(s) {
    const { host, p } = this, follow = p.ground.value === 0, chord = follow && host.running ? host.chordFor(this.id, s)?.chord : null, root = chord ? chord[0] : UP[p.ground.value];
    let hz = host.home() / 2 * 2 ** (mod12(root) / 12); while (hz >= 147) hz /= 2; while (hz < 73.5) hz *= 2;
    const scale = SCALES[host.harmony?.(this.id)?.option] ?? SCALES['minor pent'], minor = chord?.length > 1 ? chord.some(x => mod12(x - root) === 3) && !chord.some(x => mod12(x - root) === 4) : !scale.some(x => mod12(x - root) === 4);
    return { hz: hz * 2 ** p.oct.value, minor };
  }
  move(s, t) { const g = this.groundAt(s); this.minor = g.minor; if (g.hz !== this.hz) { this.hz = g.hz; this.say({ ground: { t, hz: g.hz } }); } }
  fits(list) { return this.minor ? [...new Set(list.map(i => at(MINOR[TONES[i]] ?? TONES[i])))] : list; }
  step(s, t, dur) {
    const { p } = this; queueMicrotask(() => {
      if (this.gone) return; this.move(s, t);
      const each = STEPS[p.rate.value], line = LINES[p.tune.value]; if (!p.on.value || !p.tune.value || this.held.size || s % each) return;
      const k = s / each, to = line[k % line.length]; if (to === '-') return;
      this.say({ line: { t, to: this.fits(to), g: k % 4 ? 0.88 : 1 } }); if (to.length) this.host.noted?.(this.id, true, t);
    });
  }
  // the nearest overtone to a note, in whatever octave
  nearest(hz) {
    let best = 4, far = 9; for (let i = 0; i < TONES.length; i++) for (let o = -3; o <= 3; o++) { const d = Math.abs(12 * Math.log2(TONES[i] * this.hz * 2 ** o / hz)) + Math.abs(o) * 0.12 + (i < 2 ? 0.3 : 0); if (d < far) { far = d; best = i; } }
    return best;
  }
  noteOn(id, hz, t = 0, loud = 1) { if (!this.p.on.value) return; if (!this.hz) this.move(0, 0); const i = this.nearest(hz); this.held.set(id, i); this.say({ line: { t: t || 0, to: [...new Set(this.held.values())].slice(-4), g: 0.5 + 0.5 * loud } }); this.host.noted?.(this.id, true, t); }
  noteOff(id, t = 0) { if (!this.held.delete(id)) return; this.say({ line: { t: t || 0, to: [...new Set(this.held.values())].slice(-4), g: 1 } }); this.host.noted?.(this.id, false, t); }
  // the hollows under the mouse (null = let go)
  hand(list) { this.say({ hand: list }); }
  allNotesOff() { this.held.clear(); this.say('hush'); }
  dispose() { this.gone = true; super.dispose(); }
}
