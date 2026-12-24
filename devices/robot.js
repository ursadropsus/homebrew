// ROBOT VOICE: a bass with a mouth, made in 'hb-robot' (kit/worklets/robot.js): a sub that never lets go under a voice of saws. The user heard three mouths and
// wanted all of them, so MOUTH is a switch: THROAT (a growl whose vowels slide), WORDS (what is typed: SINGER's speech.js), DRIP (one wet filter).
// VOICE / RHYTHM (`morph`) turns one held voice into a mouth snapping on the 16ths, without ever changing the sound.
// The page says what the mouth does and when ({ say }), the worklet how it gets there. In WORDS every new note takes the next syllable, and so does every beat of a
// long one; the vowel falls on the beat, its consonants before it when there is time. WAIT is held, no setting: let go, and it drops on the next bar line.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { SCALES } from './melody.js';
import { speech } from './speech.js';
import { shape, lasts } from '../kit/worklets/phones.js';

// lists grow at the END (params store the index); MOUTHS in the order the worklet knows them
export const MOUTHS = { throat: 'a growl whose vowels slide', words: 'says what is on the card, more or less', drip: 'one wet filter, with drops' };
export const WAHS = { off: 0, '2 bars': 32, '1 bar': 16, '1/2': 8, '1/4': 4, '1/8': 2, '1/16': 1 };
export const FIRST = 'You want more. We want more. All night long.';
// shapes of a mouth, and how a voice without words goes through them in two bars: [16th, shape]
const SHAPES = { oo: [310, 700, 2300], oh: [450, 820, 2500], aw: [620, 980, 2550], ah: [760, 1250, 2600], eh: [560, 1750, 2550], ee: [290, 2250, 3000], er: [470, 1300, 1650] };
const ROUND = [[0, 'oh'], [3, 'aw'], [6, 'ee'], [8, 'oo'], [10, 'ah'], [12, 'oh'], [14, 'er'], [16, 'aw'], [19, 'oh'], [22, 'eh'], [24, 'oo'], [27, 'ah'], [30, 'ee']];
const pct = (id, label, d) => ({ id, label, min: 0, max: 1, default: d, fmt: fmt.pct }), DIVE = 0.32;

export class RobotVoice extends Device {
  static type = 'robot';
  static family = 'instrument';
  static worklets = ['robot'];
  static params() {
    return [
      { id: 'morph', label: 'voice / rhythm', min: 0, max: 1, default: 0, fmt: v => (v < 0.02 ? 'one long voice' : v > 0.98 ? 'all rhythm' : fmt.pct(v)) },
      { id: 'mouth', label: 'mouth', options: Object.keys(MOUTHS), default: 0, detail() { return `${this.option} · ${MOUTHS[this.option]}`; } },
      { id: 'wah', label: 'wah', options: Object.keys(WAHS), mod: true, default: 0 },
      pct('wet', 'wet', 0.65), pct('split', 'split', 0.7), pct('grit', 'grit', 0.4), pct('sub', 'sub', 0.6),
      { id: 'slide', label: 'slide', min: 0, max: 0.6, default: 0.03, fmt: fmt.sec },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 1 },
      { id: 'oct', label: 'octave', min: -3, max: 1, step: 1, mod: true, bipolar: true, default: -2, fmt: v => (v > 0 ? '+' : '') + v },
      pct('level', 'level', 0.7),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-robot', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { set: this.knobs() } }));
    this.lvl = this.gain(0); this.node.connect(this.lvl); this.outs.out = { kind: 'audio', node: this.lvl }; this.ins.notes = { kind: 'note', node: this };
    this.held = []; this.seen = { jaw: 0, amp: 0, bright: 0, wait: false, rise: 0, hits: 0 }; this.node.port.onmessage = ({ data }) => { this.seen = data; };
    this.next = 0; this.said = []; this.last = null; this.since = 0; this.tail = null; this.waiting = false; this.dropS = null; this.was = p.mouth.value; this.watch();
  }
  get line() { return this.opts.words ?? FIRST; }
  knobs() { const { p } = this; return { ...Object.fromEntries(['mouth', 'morph', 'wet', 'split', 'grit', 'sub', 'slide'].map(k => [k, p[k].value])), wah: WAHS[p.wah.option] ?? 0 }; }
  apply() {
    if (!this.lvl) return; const { p } = this; this.to(this.lvl.gain, p.level.value ** 2 * 0.5, 0.05);      // measured: 3 dB over BASS's growl with the same tune
    if (p.mouth.value !== this.was) { this.was = p.mouth.value; this.tail = null; this.settle(this.ac.currentTime); }
    if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; if (!this.gone) this.post({ set: this.knobs() }); }); }      // several knobs at once are one message
  }
  post(m) { this.node.port.postMessage(m); }
  say(at, F, { av = 1, no = 0, hiss = 4000 } = {}) { this.post({ say: { at, F, av, no, hiss } }); }
  // a voice without words: where in its round the mouth is now
  settle(at) { const i = (this.last?.s ?? 0) % 32; this.say(at, SHAPES[ROUND.findLast(r => r[0] <= i)[1]]); }

  // ---------- words ----------
  moments(list, t, squeeze = 1) { for (const m of list) { if (m.rest) break; this.say(t, m.F, { av: Math.min(1, m.av ?? 0), no: (m.fa ?? 0) + (m.ah ?? 0) * 0.5, hiss: m.hiss?.[0]?.[0] || m.F[1] }); if (m.d === Infinity) break; t += m.d * squeeze; } return t; }
  speak(t) {
    const { syl } = speech(this.line); if (!syl.length) { this.settle(t); return; }
    let k = this.next % syl.length; for (let i = 0; i < syl.length && syl[k].rest; i++) k = (k + 1) % syl.length; this.next = k + 1; if (syl[k].hold) return;
    const now = this.ac.currentTime, { head, vowel, tail } = shape({ on: syl[k].on ?? [], v: syl[k].v ?? 'AA', off: syl[k].off ?? [] }, 0.75), before = lasts(head), start = Math.max(now, t - before), old = this.tail, left = start - now;
    if (old && left > 0.03) { const long = lasts(old), fits = Math.min(1, left / long); this.moments(old, start - long * fits, fits); }      // how the last one ended
    this.moments(head, start, before ? Math.max(0.35, Math.min(1, (t + 0.03 - start) / before)) : 1); this.moments([vowel], Math.max(t, start)); this.tail = tail;
    this.said = [...this.said.filter(q => q.t > now - 1), { k, t: start }];
  }
  reword() { this.next = 0; this.tail = null; }

  // ---------- the rack's clock ----------
  step(s, t, dur) {
    if (this.last && s < this.last.s) this.dropS = null; this.last = { s, t, dur }; this.post({ beat: { s, at: t, dur } });
    if (this.p.mouth.value === 1) { if (this.held.length && s - this.since >= 4) { this.since = s; this.speak(t); } }
    else { const r = ROUND.find(q => q[0] === s % 32); if (r) this.say(t, SHAPES[r[1]]); }
    if (this.dropS !== null && s >= this.dropS) { this.post({ drop: t }); this.dropS = null; this.waiting = false; }      // the bar line itself, in case the tempo moved
  }
  // WAIT: true = hold it back, false = let go, it drops on the next bar line there is still time for. Says how long that is (s)
  hold(on) {
    if (on) { this.waiting = true; this.dropS = null; this.post({ drop: null }); this.post({ wait: true }); return 0; }
    if (!this.waiting) return 0; const now = this.ac.currentTime, l = this.last; if (!l || l.t < now - 1) { this.waiting = false; this.post({ drop: now }); return 0; }
    let s = Math.floor(l.s / 16) * 16 + 16; const when = q => l.t + (q - l.s) * l.dur; while (when(s) < now + DIVE) s += 16; this.dropS = s; this.post({ drop: when(s) }); return when(s) - now;
  }

  // ---------- notes ----------
  noteOn(id, hz, at = 0, loud) {
    if (!this.host.running) return false; const t = Math.max(at, this.ac.currentTime + 0.003), top = this.held.at(-1), tie = !!top, same = top && Math.abs(Math.log2(hz / top.hz)) < 0.0005;
    this.held = [...this.held.filter(h => h.id !== id), { id, hz, loud }]; this.post({ on: { hz, at: t, loud, tie } }); this.host.noted?.(this.id, true, t);
    if (this.p.mouth.value === 1 && !same) { this.since = this.last && this.last.t < t - 0.02 ? this.last.s + 1 : this.last?.s ?? 0; this.speak(t); } return true;
  }
  noteOff(id, at = 0) {
    const top = this.held.at(-1)?.id === id; this.held = this.held.filter(h => h.id !== id); if (!top) return; const t = Math.max(at, this.ac.currentTime), under = this.held.at(-1);
    if (under) { this.post({ on: { hz: under.hz, at: t, loud: under.loud, tie: true } }); return; } this.post({ off: { at: t } }); this.host.noted?.(this.id, false, t);
  }
  allNotesOff() { if (this.held.length) this.host.noted?.(this.id, false, this.ac.currentTime); this.held = []; this.waiting = false; this.dropS = null; this.last = null; this.tail = null; this.said = []; this.next = 0; this.post('hush'); }
  vibrato() {}
  dispose() { this.gone = true; super.dispose(); }
}
