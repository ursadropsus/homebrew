// TYPEWRITER: what is written on its paper is the groove. Every character is one step, and the same words always give the same tune.
//   a e i o u y   steel tines, tuned to the rack's scale (over a chord, on the beat, to that chord)     m n   the low tine: the root, and the fifth
//   b p d g       thumps on the desk     t k c q j   type on the roller     s z f x h v w   paper     l r   the ratchet
//   CAPITALS      struck hard     space  a rest     .  the bell     ,  two clicks of the ratchet     !  the stamp     ?  a run up the tines     -  silence, not even the space bar
//   a number      the letter before it, that many times in one step     (ab)  all of them at once     a new line  the bell, and the carriage runs back
// TYPOS lets a finger land on the key beside the right one now and then; which ones is a sum over the place in the text and the round, so a rack plays the same again.
// It sounds by itself and also sends its tines on, to whoever is plugged in. Sound: kit/worklets/giftb.js
import { Player } from './sequencer.js';
import { fmt } from '../kit/params.js';
import { SCALES } from './melody.js';

export const FIRST = 'But the moon has\nbeen by the tea.\nBoth times, two\nbig mice danced!';
export const LONGEST = 400;
export const MACHINES = ['office', 'toy', 'cellar', 'night shift'];           // grows at the END, as the worklet's do
export const RATES = { '1/8': 2, '1/16': 1, '1/16 (3)': 2 / 3, '1/32': 0.5 };
const EACH = Object.values(RATES), VOWEL = { a: 0, o: 1, e: 2, u: 3, i: 4, y: 5, 'ä': 2, 'ö': 1, 'ü': 3, 'å': 5, 'é': 2, 'è': 2, 'ı': 4, 'ø': 1, 'æ': 0 };
export const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const mod12 = x => ((x % 12) + 12) % 12, hash = (...a) => { let h = 2166136261; for (const x of a) h = Math.imul(h ^ (x + 77), 16777619) ^ (h >>> 13); h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const plainly = c => { const low = c.toLowerCase(); return VOWEL[low] !== undefined || /[a-z]/.test(low) ? low : low.normalize('NFD')[0]; };

// the text as steps: [{ keys: [letter, ...], hard, times, at: [from, to] in the text, line }]. whole: every line filled up to whole bars (16 steps)
export function compile(text, whole = true) {
  const steps = []; let from = 0;
  text.slice(0, LONGEST).split('\n').forEach((line, n) => {
    const row = []; let group = null;
    [...line].forEach((c, i) => {
      const at = [from + i, from + i + 1], low = plainly(c);
      if (c === '(') { group = { keys: [], hard: false, times: 1, at, line: n }; return; }
      if (c === ')') { if (group?.keys.length) { group.at = [group.at[0], at[1]]; row.push(group); } group = null; return; }
      if (/[1-9]/.test(c)) { const last = group ? null : row.at(-1); if (last?.keys.length && last.keys[0] !== ' ') { last.times = +c; last.at = [last.at[0], at[1]]; } return; }
      const known = /[a-z .,!?-]/.test(low) || VOWEL[low] !== undefined; if (!known) return; const hard = c !== low && c !== ' ';
      if (group) { if (group.keys.length < 5) group.keys.push(low); group.hard ||= hard; } else row.push({ keys: [low], hard, times: 1, at, line: n });
    });
    if (group?.keys.length) row.push(group);
    if (row.length) { if (whole) while (row.length % 16) row.push({ keys: [], hard: false, times: 1, at: null, line: n }); else row.push({ keys: [], hard: false, times: 1, at: null, line: n }); row.at(-1).back = true; steps.push(...row); }
    from += line.length + 1;
  });
  return steps;
}
const beside = (c, r) => { for (const row of ROWS) { const i = row.indexOf(c); if (i >= 0) return row[i + (i === 0 || (i < row.length - 1 && r < 0.5) ? 1 : -1)]; } return c; };

export class Typewriter extends Player {
  static type = 'giftb';
  static family = 'instrument';
  static sends = true;                     // sounds by itself, and plays others too when it's plugged in
  static worklets = ['giftb'];
  static beats() { return true; }
  static params() {
    const pct = (id, label, v) => ({ id, label, min: 0, max: 1, default: v, fmt: fmt.pct });
    return [
      { id: 'on', label: 'types', options: ['off', 'on'], default: 1 },
      { id: 'machine', label: 'machine', options: MACHINES, default: 0 }, { id: 'rate', label: 'a letter lasts', options: Object.keys(RATES), default: 1 },
      { id: 'lines', label: 'a line', options: ['as long as it is', 'whole bars'], default: 1 },
      pct('type', 'type', 0.7), pct('tines', 'tines', 0.7), pct('low', 'low', 0.7), pct('bell', 'bell', 0.55), { ...pct('ribbon', 'ribbon', 0.5), fmt: v => (v < 0.1 ? 'worn out' : v > 0.9 ? 'fresh' : fmt.pct(v)) },
      pct('ring', 'ring', 0.4), pct('room', 'room', 0.25), { ...pct('typos', 'typos', 0), fmt: v => (v ? fmt.pct(v) : 'none') }, { id: 'oct', label: 'octave', min: -1, max: 1, step: 1, default: 0, fmt: v => (v > 0 ? '+' : '') + v }, pct('level', 'level', 0.7),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-giftb', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { set: this.knobs() } }));
    this.lvl = this.gain(0); this.node.connect(this.lvl); this.outs.out = { kind: 'audio', node: this.lvl };
    this.log = []; this.steps = null; this.watch(['on', 'machine', 'type', 'tines', 'low', 'bell', 'ribbon', 'ring', 'room', 'level'].map(k => p[k])); this.unsubs.push(p.lines.on(() => this.reword()));
  }
  knobs() { return Object.fromEntries(['machine', 'type', 'tines', 'low', 'bell', 'ribbon', 'ring', 'room'].map(k => [k, this.p[k].value])); }
  say(m) { this.node.port.postMessage(m); }
  apply() {
    if (!this.lvl) return; this.to(this.lvl.gain, this.p.level.value ** 2 * 2.04, 0.03);
    if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; this.say({ set: this.knobs() }); }); }
  }
  get text() { return this.opts.words ?? FIRST; }
  reword() { this.steps = null; }
  recue() { this.steps = null; }
  get page() { if (!this.steps || this.was !== this.text) { this.was = this.text; this.steps = compile(this.text, !!this.p.lines.value); } return this.steps; }

  // ---------- notes ----------
  // five notes of the rack's scale: with these any two letters go together
  five() {
    const s = SCALES[this.host.harmony?.(this.id)?.option] ?? SCALES['minor pent']; if (s.length <= 5) return s;
    const want = s.includes(4) && !s.includes(3) ? [0, 2, 4, 7, 9] : [0, 3, 5, 7, 10], got = want.map(w => [w, w + 1, w - 1].find(x => s.includes(x))).filter(x => x !== undefined); return [...new Set(got)];
  }
  hzOf(c, s, hard) {
    const { host } = this, chord = host.chordFor?.(this.id, s)?.chord ?? null;
    if (c === 'm' || c === 'n') { let hz = host.home() / 4 * 2 ** (mod12((chord?.[0] ?? 0) + (c === 'n' ? 7 : 0)) / 12); while (hz < 41) hz *= 2; while (hz > 92) hz /= 2; return hz; }
    const five = this.five(), d = VOWEL[c]; let semi = five[d % five.length] + 12 * Math.floor(d / five.length);
    if (chord && s % 4 === 0) { const tones = chord.map(mod12); semi = [0, -1, 1, -2, 2, -3, 3].map(x => semi + x).find(x => tones.includes(mod12(x))) ?? semi; }
    return host.home() * 2 ** (this.p.oct.value + 1 + (semi + (hard ? 12 : 0)) / 12);
  }
  // what one key does: [{ k, g, hz, at }] with at in parts of a step
  key(c, s, hard, soft = 1) {
    const g = (hard ? 1 : 0.72) * soft;
    if (VOWEL[c] !== undefined) return [{ k: 'tine', hz: this.hzOf(c, s, hard), g, at: 0 }];
    if (c === 'm' || c === 'n') return [{ k: 'low', hz: this.hzOf(c, s), g, at: 0 }];
    if (c === '?') return ['a', 'e', 'i', 'y'].map((v, i) => ({ k: 'tine', hz: this.hzOf(v, 1, false), g: 0.45 + 0.1 * i, at: i * 0.25 }));
    if (c === '.') return [{ k: 'bell', hz: this.host.home() * 8, g, at: 0 }];
    if (c === 'r' || c === ',') return Array.from({ length: c === 'r' ? 3 : 2 }, (_, i) => ({ k: 'l', g: g * (0.6 + 0.2 * i), at: i / 3 }));
    if (c === 'q') return [{ k: 'k', g: g * 0.6, at: -0.12 }, { k: 'q', g, at: 0 }];
    if (c === '!') return [{ k: '!', g: 1, at: 0 }, { k: 'b', g: 1, at: 0 }];
    return c === '-' ? [] : [{ k: c, g, at: 0 }];
  }
  step(s, t, dur) {
    const each = EACH[this.p.rate.value]; queueMicrotask(() => {      // after everybody said which chord comes now
      if (this.gone || !this.p.on.value) return;
      for (let k = Math.ceil(s / each - 1e-6); k * each < s + 1 - 1e-6; k++) this.write(k, s, t + (k * each - s) * dur, dur * each);
    });
  }
  write(k, s, t, len) {
    const page = this.page, n = page.length; if (!n) return; const at = k % n, round = Math.floor(k / n), cell = page[at], hits = [], typos = this.p.typos.value;
    for (const c0 of cell.keys) {
      let c = c0; if (typos && /[a-z]/.test(c) && hash(at, round, 5) < typos * 0.45) c = beside(c, hash(at, round, 6));
      if (typos > 0.3 && /[a-z]/.test(c) && hash(at, round, 7) < (typos - 0.3) * 0.3) hits.push(...this.key(c, s, false, 0.6).map(h => ({ ...h, at: h.at + 0.5 })));      // a key that sticks and strikes twice
      for (let i = 0; i < cell.times; i++) hits.push(...this.key(c, s, cell.hard, cell.times > 1 ? 0.62 + 0.38 * (i + 1) / cell.times : 1).map(h => ({ ...h, at: (h.at + i) / cell.times })));
      this.log.push({ c, t, hard: cell.hard, cell: at, wrong: c !== c0 });
    }
    if (!cell.keys.length || cell.back) this.log.push({ c: '', t, cell: at });
    if (cell.back) { hits.push({ k: 'back', g: 0.6, at: 0, len }); if (n > 16 || !this.p.lines.value) hits.push({ k: 'bell', hz: this.host.home() * 8, g: 0.4, at: 0 }); this.log.push({ back: cell.line, t, cell: at }); }
    this.strike(hits, t, len); if (this.log.length > 160) this.log.splice(0, 80);
  }
  strike(hits, t, len) {
    const list = hits.map(h => ({ k: h.k, g: h.g, hz: h.hz, at: t + h.at * len, len: h.len })); if (list.length) this.say({ hits: list });
    for (const h of list) {
      if (h.k === 'tine' || h.k === 'low') { if (this.host.seqTargets?.(this.id).length) this.ring(h.hz / (h.k === 'tine' ? 2 : 0.5), h.at, h.at + len * 0.9, h.g); this.host.noted?.(this.id, true, h.at); }
      else if (h.k !== ' ') this.host.struck?.('bpdg!'.includes(h.k) ? 'kick' : 'tkcqj'.includes(h.k) ? 'snare' : 'hat', h.at, this.id);
    }
  }
  // a key under the player's own finger: now
  tap(c, hard) { const low = plainly(c), t = this.ac.currentTime + 0.004, len = 15 / this.host.tempo.value; if (/[a-z .,!?]/.test(low) || VOWEL[low] !== undefined) { this.strike(this.key(low, 1, hard).filter(h => h.at >= 0), t, len); this.log.push({ c: low, t, hard, mine: true }); } }
  back() { this.strike([{ k: 'back', g: 0.6, at: 0, len: 0.2 }, { k: 'bell', hz: this.host.home() * 8, g: 0.5, at: 0 }], this.ac.currentTime + 0.004, 0.1); }
  allNotesOff() { super.allNotesOff?.(); this.say('hush'); this.log.length = 0; }
  dispose() { this.gone = true; super.dispose(); }
}
