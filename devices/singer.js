// SINGER: sings or says the words you type. The voice is made live in 'hb-singer' (kit/worklets/singer.js), the words become sounds in speech.js.
// Every note takes the next syllable; notes that start together (a chord) sing it together; a ~ in the words holds the vowel on another note.
// By itself (SPEAK, or SPEAKS every so many bars) it says the whole line with a melody of its own: MOOD draws it, SNAP pulls it onto the notes of
// the scale, RHYTHM puts the syllables on the rack's grid. Notes in by id: noteOn(id, hz, at, loud) / noteOff(id, at).
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { SCALES, keyOf } from './melody.js';
import { speech } from './speech.js';
import { lasts, shape } from '../kit/worklets/phones.js';

// these grow at the END (the params store the index)
// how a sentence goes, in semitones: start, end, how much a stressed syllable stands out, how fast
export const MOODS = {
  calm: { from: 2.5, to: -2, up: 2, end: -3.5, pace: 1, line: 'settles at the end' }, curious: { from: 0, to: 1.5, up: 2.2, end: 6, pace: 1, line: 'everything is a question' },
  cheerful: { from: 4, to: 1, up: 4, end: 2, pace: 0.92, line: 'up and down, a little too much' }, weary: { from: 0, to: -4, up: 1, end: -4, pace: 1.3, line: 'sinks and drags' },
  cold: { from: 0, to: 0, up: 0.6, end: -5, pace: 1.08, line: 'level, then the last word drops' },
};
export const SPEAKS = ['when asked', 'every bar', 'every 2 bars', 'every 4 bars', 'every 8 bars'];
export const RHYTHMS = ['free', '1/16', '1/8', '1/4'];
const BARS = [0, 1, 2, 4, 8], GRID = [0, 1, 2, 4];
export const FIRST = 'Hello. I am a voice without a body. Please, sing along.';

// a line as a list of notes in seconds from its start: [{ at, off, semi, to, syl, k, pace }]
export function tell(line, { mood = 'calm', speed = 1, grid = 0, snap = 0, scale = null } = {}) {
  const { words, syl } = speech(line), M = MOODS[mood], out = [], notes = [...(scale ?? Array.from({ length: 12 }, (_, i) => i)), 12], pace = M.pace / speed, body = Math.min(1.5, pace ** 0.7);
  const near = v => { const o = Math.floor(v / 12), r = v - o * 12; return o * 12 + notes.reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a)); };
  let t = 0, first = 0;
  while (first < syl.length) {
    let last = first; while (last < syl.length - 1 && !(syl[last + 1].word !== syl[last].word && /[.?!]/.test(words[syl[last].word].end))) last++;
    const mark = words[syl[last].word].end, n = last - first;
    // the last stressed syllable is where the sentence turns
    let turn = last; while (turn > first && !syl[turn].stress && turn > last - 3) turn--;
    for (let k = first; k <= last; k++) {
      const s = syl[k], w = words[s.word], x = n ? (k - first) / n : 1, end = s.last !== false && w.end, strong = s.stress && !s.small;
      let semi = M.from + (M.to - M.from) * x + (strong ? M.up * (1 - 0.4 * x) * (mark === '!' ? 1.5 : 1) : 0), to = semi - 0.8;
      const fall = mark === '?' && mood !== 'cold' ? 6 : M.end;
      if (k >= turn) { to = semi + fall * (fall > 0 ? 1 : 0.8); if (k > turn) semi += fall * 0.5; } else if (end === ',') to = semi + 1.5;
      const q = near(semi), p = semi + (q - semi) * snap, e = p + (to - semi) * (1 - snap) ** 1.3;
      if (s.hold) { if (out.length) { const at = grid ? t : out.at(-1).off; out.push({ ...out.at(-1), at, off: at + (grid || 0.22 * pace), semi: out.at(-1).semi + (snap > 0.5 ? 0 : -1), to: e, k, tie: true }); if (grid) t += grid; else t = out.at(-1).off + 0.05; } continue; }
      const sh = shape(s, body), head = lasts(sh.head), tail = lasts(sh.tail), long = (/^(AY|EY|OW|AW|OY)$/.test(s.v) ? (strong ? 0.05 : 0.025) : strong ? 0.13 : s.small ? 0.05 : 0.075) * pace * (end ? 1.7 : s.last ? 1.15 : 1);
      if (grid) { out.push({ at: t, off: t + grid * (end ? 0.9 : 0.97), semi: p, to: e, syl: s, k, pace: Math.min(1, grid / 0.3) }); t += grid * (end ? (end === ',' ? 2 : 3) : 1); }
      else { const at = t + head; out.push({ at, off: at + long, semi: p, to: e, syl: s, k, pace: body }); t = at + long + tail + (end ? (end === ',' ? 0.16 : 0.42) * pace : 0); }
    }
    first = last + 1;
    if (grid) t = Math.ceil(t / (grid * 4) - 1e-6) * grid * 4;
  }
  return out;
}

export class Singer extends Device {
  static type = 'singer';
  static family = 'instrument';
  static params() {
    return [
      { id: 'size', label: 'size', min: 0, max: 1, default: 0.45, fmt: v => (v < 0.15 ? 'a child' : v < 0.38 ? 'small' : v < 0.62 ? 'grown up' : v < 0.85 ? 'large' : 'a giant') + ' · ' + fmt.pct(v) },
      { id: 'snap', label: 'snap', min: 0, max: 1, default: 0.6, fmt: v => (v < 0.05 ? 'like speech' : v > 0.95 ? 'locked on the notes' : fmt.pct(v)) },
      { id: 'machine', label: 'machine', min: 0, max: 1, default: 0.25, fmt: fmt.pct },
      { id: 'breath', label: 'breath', min: 0, max: 1, default: 0.15, fmt: fmt.pct },
      { id: 'steady', label: 'steady', min: 0, max: 1, default: 0.75, fmt: fmt.pct },
      { id: 'choir', label: 'choir', min: 0, max: 1, default: 0, fmt: fmt.pct },
      { id: 'glitch', label: 'glitch', min: 0, max: 1, default: 0, fmt: fmt.pct },
      { id: 'mood', label: 'mood', options: Object.keys(MOODS), default: 0, detail() { return `${this.option} · ${MOODS[this.option].line}`; } },
      { id: 'speed', label: 'speed', min: 0.4, max: 2, curve: 'log', default: 1, fmt: v => v.toFixed(2) + '×' },
      { id: 'rhythm', label: 'rhythm', options: RHYTHMS, default: 0, fmt: v => (v ? `a syllable every ${RHYTHMS[v]}` : 'as people talk') },
      { id: 'auto', label: 'speaks', options: SPEAKS, mod: false, default: 0 },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 1 },
      { id: 'oct', label: 'octave', min: -2, max: 2, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-singer', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { set: this.knobs() } }));
    this.lvl = this.gain(0); this.node.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.ins.notes = { kind: 'note', node: this };
    this.held = [];                                           // [{ id, slot }]
    this.next = 0; this.group = { at: -1, n: 0, k: 0 };       // the syllable the next note takes · the notes that started together
    this.until = 0; this.asked = false;                       // it says the line by itself until then
    this.seen = { k: -1, p: '', amp: 0, F: [500, 1500, 2500], n: 0, hz: 220 };
    this.node.port.onmessage = ({ data }) => { this.seen = data; };
    this.watch();
  }
  get line() { return this.opts.words ?? FIRST; }
  knobs() { return Object.fromEntries(['size', 'snap', 'machine', 'breath', 'steady', 'choir', 'glitch'].map(k => [k, this.p[k].value])); }
  apply() { this.node.port.postMessage({ set: this.knobs() }); this.to(this.lvl.gain, this.p.level.value ** 2 * 1.4, 0.05); }
  say(m) { this.node.port.postMessage(m); }
  // the words changed: start from the first one
  reword() { this.next = 0; this.group.at = -1; this.quiet(); }
  // the next note takes this syllable
  from(k) { this.next = k; this.group.at = -1; }

  noteOn(id, hz, at = 0, loud) {
    if (!this.host.running) return false;
    const now = this.ac.currentTime, t = Math.max(at, now + 0.003), g = this.group, { syl } = speech(this.line);
    if (this.until > now) this.quiet();
    if (Math.abs(t - g.at) < 0.045 && g.n < 5) g.n++;
    else { g.at = t; g.n = 1; g.k = syl.length ? this.next % syl.length : -1; this.next = g.k + 1; }
    const slot = g.n - 1, s = syl[g.k];
    this.held = [...this.held.filter(h => h.id !== id && h.slot !== slot), { id, slot }];
    this.say({ on: { slot, id, hz, at: t, loud, k: g.k, ...(s?.hold ? { tie: true } : { syl: s ? { on: s.on, v: s.v, off: s.off } : { on: [], v: 'AA', off: [] } }) } });
    this.host.noted?.(this.id, true, t);
    return true;
  }
  noteOff(id, at = 0) {
    const h = this.held.find(h => h.id === id); if (!h) return;
    this.held = this.held.filter(x => x !== h);
    const t = Math.max(at, this.ac.currentTime); this.say({ off: { slot: h.slot, id, at: t } });
    if (!this.held.length) this.host.noted?.(this.id, false, t);
  }
  allNotesOff() { if (this.held.length) this.host.noted?.(this.id, false, this.ac.currentTime); this.held = []; this.quiet(); }
  quiet() { this.until = 0; this.asked = false; this.say('hush'); }
  vibrato() {}

  // says the whole line, from t on
  speak(t = this.ac.currentTime + 0.05) {
    const { p } = this, key = keyOf(this.host.home(), p), beat = 15 / (this.host.tempo?.value ?? 100);
    const all = tell(this.line, { mood: p.mood.option, speed: p.speed.value, grid: GRID[p.rhythm.value] * beat, snap: p.snap.value, scale: SCALES[p.scale.option] });
    if (!all.length) return;
    this.say('hush'); this.held = [];
    const hz = s => key.root * 2 ** (s / 12);
    for (const n of all) {
      this.say({ on: { slot: 0, id: 'line' + n.at, at: t + n.at, hz: hz(n.semi), to: hz(n.to), over: n.off - n.at, k: n.k, pace: n.pace, ...(n.tie ? { tie: true } : { syl: { on: n.syl.on, v: n.syl.v, off: n.syl.off } }) } });
      this.say({ off: { slot: 0, id: 'line' + n.at, at: t + n.off } });
      this.host.noted?.(this.id, true, t + n.at); this.host.noted?.(this.id, false, t + n.off);
    }
    this.until = t + all.at(-1).off + 0.3; this.next = 0;
  }
  // SPEAK: at once, or on the next beat when it speaks in rhythm. Once more: stops
  ask() { if (this.until > this.ac.currentTime || this.asked) { this.quiet(); return false; } if (this.p.rhythm.value) this.asked = true; else this.speak(); return true; }
  step(s, t) {
    if (this.asked && s % 4 === 0) { this.asked = false; this.speak(t); return; }
    const bars = BARS[this.p.auto.base]; if (bars && s % (16 * bars) === 0 && this.until < t && !this.held.length) this.speak(t);
  }
}
