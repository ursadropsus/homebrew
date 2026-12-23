// RADIO CHATTER: a ground station and a ship talk to each other, and the machines around them talk too. After Chatterer, a mod for Kerbal Space Program. Its sound is 'hb-chatter' (kit/worklets/chatter.js).
//   VOICES    real ones from NASA's own recordings (the TAPE PLAYER's first tape, public domain), the same ones backwards, or a language nobody speaks (kit/worklets/mumble.js)
//   DISTANCE  a longer wait between question and answer, as for real: and a radio that is narrower, noisier and full of holes
//   IN TIME   voices start on a beat and pips keep to the rack's 16ths. Off: everything comes when it likes
// The machines' tones are notes of the chord somebody else in the rack plays (`chordFor`), else of the key.
// What comes when is a hash of the bar, so a rack chatters the same again; only the calls are counted from the start.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { hash } from './dub.js';
import { tapeOf } from './cassette.js';
import { sentence } from '../kit/worklets/mumble.js';

export const SOURCES = { talk: 'voices', beeps: 'beeps', sonar: 'sonar', breath: 'breath', picture: 'picture', whistle: 'whistlers', dial: 'dial' };
const NAMES = Object.keys(SOURCES), VOL = [0.7, 0.6, 0.6, 0.5, 0.45, 0.5, 0.4];
export const VOICES = ['Apollo', 'backwards', 'made-up'];      // grows at the END
// where in the Apollo tape somebody speaks clearly (s): found by measuring how much of a phrase has a pitch
const SAID = [[13.4, 14.86], [23.77, 26.96], [30.1, 31.06], [73.95, 75.34], [76.52, 78.4], [91.77, 93.38], [115.45, 116.67], [116.95, 118.59], [128.98, 129.9], [138.31, 139.77], [140.14, 141.11], [148.12, 149.8], [166.43, 167.7], [168.8, 171.55], [174.2, 175.45], [178.8, 180.36], [184.79, 186.29], [186.34, 188.77], [188.84, 191.08], [191.13, 192.5], [212.96, 214.56], [229.82, 232.36]];
const LEAD = 0.36, PATTERNS = ['x..x..x...x.x...', 'x...x..x..x.....', 'x.x...x...x..x..', 'x......x..x...x.'];
const pct = (id, label, d, more = {}) => ({ id, label, min: 0, max: 1, default: d, fmt: fmt.pct, ...more });

export class Chatter extends Device {
  static type = 'chatter';
  static family = 'instrument';
  static params() {
    return [
      { id: 'on', label: 'on the air', options: ['off', 'on'], default: 1 }, { id: 'voices', label: 'voices', options: VOICES, default: 1 },
      ...NAMES.map((k, i) => pct(k + 'Vol', SOURCES[k], VOL[i], { fmt: v => (v ? fmt.pct(v) : 'off') })),
      pct('busy', 'talk', 0.55), pct('often', 'machines', 0.5), pct('far', 'distance', 0.35, { fmt: v => (v < 0.05 ? 'next door' : v < 0.3 ? 'in orbit' : v < 0.65 ? 'at the Moon' : v < 0.9 ? 'near Mars' : 'far out') }), pct('noise', 'static', 0.35),
      pct('echo', 'echo', 0.35), pct('hall', 'space', 0.4), { id: 'grid', label: 'in time', options: ['off', 'on'], default: 1, mod: false }, pct('level', 'level', 0.7),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts); this.node = this.track(new AudioWorkletNode(this.ac, 'hb-chatter', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { set: this.knobs() } }));
    this.lvl = this.gain(0); this.node.connect(this.lvl); this.outs.out = { kind: 'audio', node: this.lvl }; this.seen = null; this.log = []; this.count = 0; this.nextCall = 0; this.nextBreath = 0; this.inhale = true; this.port = this.node.port; this.port.onmessage = ({ data }) => { this.seen = data; };
    this.unsubs.push(p.voices.on(() => this.fetch())); this.fetch(); this.watch();
  }
  // the real voices are only loaded once somebody wants to hear them
  async fetch() { if (this.p.voices.value === 2 || this.clip) return; const t = await tapeOf(0).wait; if (t && !this.gone && !this.clip) { this.clip = true; this.say({ clip: t.x, rate: t.x.length / t.long }); } }
  knobs() { const { p } = this, get = k => p[k].value; return { ...Object.fromEntries(NAMES.map((k, i) => ['vol' + i, get(k + 'Vol')])), far: get('far'), noise: get('noise') * get('on'), echo: get('echo'), hall: get('hall'), time: (this.dur ?? 0.18) * 3 }; }
  say(m) { this.node.port.postMessage(m); }
  apply() { if (!this.lvl) return; this.to(this.lvl.gain, this.p.level.value ** 2 * 1.5, 0.04); if (!this.p.on.value && this.wasOn) { this.say('hush'); this.log = this.log.filter(q => q.t <= this.ac.currentTime); this.nextCall = 0; } this.wasOn = !!this.p.on.value; if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; if (!this.gone) this.say({ set: this.knobs() }); }); } }

  // ---------- what comes when ----------
  // the call number n: { k, who, a, b, back | seed, len (s, with its beeps) }
  call(n, who) {
    const kind = this.p.voices.value; if (kind === 2 || !this.clip) { const seed = n * 7 + 3 + who, pace = who ? 0.95 : 1.05; return { k: 'call', who, seed, pace, len: LEAD + sentence(seed, pace).len + 0.4 }; }
    // every phrase once before one comes again
    const N = SAID.length, round = Math.floor(n / N), [a, b] = SAID[((n % N) * 7 + Math.floor(hash(round, 3) * N)) % N]; return { k: 'call', who, a, b, back: kind === 1, len: LEAD + (b - a) / (who ? 1.1 : 1) + 0.4 };
  }
  // the chord as pitches around 880 Hz, for everything that beeps
  notes(s) { const q = this.host.chordFor?.(this.id, s)?.chord ?? [0, 7, 12, 14], home = this.host.home(); return [...new Set(q.map(x => ((x % 12) + 12) % 12))].map(x => { let hz = home * 2 ** (x / 12); while (hz < 780) hz *= 2; return hz; }).sort((a, b) => a - b); }
  step(s, t, dur) {
    this.last = s; if (dur !== this.dur) { this.dur = dur; this.say({ set: { time: dur * 3 } }); } const { p } = this; if (!p.on.value) return;
    const hits = this.at(s, t, dur), add = h => hits.push({ at: t, ...h }), beat = dur * 4;
    // the conversation: two to four calls, then a rest
    if (p.talkVol.value > 0.01 && (s % 4 === 0 || !p.grid.value)) {
      if (t > this.nextCall + 30 || !this.nextCall) this.nextCall = t + 0.5;
      const start = p.grid.value ? t + beat * Math.ceil(LEAD / beat) - LEAD : Math.max(t, this.nextCall); if (start >= this.nextCall && start < t + beat * 4) if (p.grid.value || start < t + dur) this.place(start);
    }
    // breathing goes on by itself: a breath is a whole number of beats in time, or about four seconds
    if (p.breathVol.value > 0.01 && (s % 4 === 0 || !p.grid.value) && t + 0.01 >= this.nextBreath) { const long = p.grid.value ? beat * Math.max(1, Math.round(1.85 / beat)) : 1.7 + 0.4 * hash(s, 8); add({ k: 'breath', in: this.inhale, len: Math.min(this.inhale ? 1.3 : 1.55, long * 0.85) }); this.inhale = !this.inhale; this.nextBreath = t + long; }
    if (hits.length) this.send(hits);
  }
  place(at, hand = false) {
    const { p } = this, n = this.count++, who = this.who = hand ? 0 : n && this.left > 0 ? 1 - this.who : 0; if (!(this.left > 0)) this.left = 2 + 2 * Math.floor(hash(n, 40) * 2); this.left--;
    const c = this.call(n, who), far = p.far.value, wait = 0.3 + 3 * far ** 1.5 + 0.5 * hash(n, 41), rest = 0.8 + (1 - p.busy.value) ** 2 * 22 * (0.6 + 0.8 * hash(n, 42)); this.send([{ at, ...c }]); this.nextCall = at + c.len + (this.left > 0 ? wait : rest); return c;
  }
  // the machines at step s
  at(s, t, dur) {
    const { p } = this, out = [], bar = Math.floor(s / 16), i = s % 16, often = p.often.value, on = k => p[k + 'Vol'].value > 0.01, r = k => hash(bar, k), loose = p.grid.value ? 0 : 1, when = k => t + loose * dur * 3 * hash(s, k), some = (k, chance) => r(k) < chance * (0.15 + 1.7 * often) && i === 4 * Math.floor(r(k + 1) * 4);
    const four = Math.floor(bar / 2), pattern = PATTERNS[Math.floor(hash(four, 20) * PATTERNS.length)], notes = on('beeps') || on('sonar') ? this.notes(s) : [];
    if (on('beeps')) {
      if (hash(four, 21) < 0.5 + often * 0.6 && pattern[i] === 'x' && hash(s, 22) < 0.45 + often * 0.7) out.push({ k: 'pip', at: when(23), hz: notes[Math.floor(hash(i + four * 16, 24) * notes.length)], pan: 0.55 });
      if (hash(four, 25) < 0.15 + often * 0.5 && bar % 2 && i >= 8 && i < 8 + 6 * hash(four, 26)) out.push(this.data(s, when(27)));
    }
    const every = often > 0.75 ? 1 : often > 0.25 ? 2 : 4; if (on('sonar') && i === 0 && bar % every === 0) out.push({ k: 'ping', at: when(28), hz: notes[0] / 2 < 420 ? notes[0] : notes[0] / 2 });
    if (on('picture') && some(30, 0.28)) out.push({ k: 'picture', at: when(32), lines: 14 + 10 * r(33), seed: 6 * r(34) });
    if (on('whistle') && some(35, 0.35)) { out.push(this.fall(bar * 3, when(37))); if (r(38) < 0.5) out.push(this.fall(bar * 3 + 1, when(37) + 0.7 + r(39))); }
    if (on('dial') && some(43, 0.2)) out.push({ k: 'dial', at: when(45), len: 3.5 + 3 * r(46), seed: 6 * r(47) }); return out;
  }
  data(n, at) { return { k: 'data', at, list: [0, 1, 2, 3].map(k => [1200, 1500, 1800, 2200, 2400][Math.floor(hash(n, 50 + k) * 5)]) }; }
  fall(n, at) { return { k: 'whistle', at, len: 1.7 + hash(n, 60), from: 3800 + 1700 * hash(n, 61), pan: 1.4 * hash(n, 62) - 0.7 }; }
  send(hits) {
    this.say({ hits }); for (const h of hits) { const len = h.len ?? { pip: 0.12, data: 0.1, ping: 1.4, picture: (h.lines ?? 0) * 0.135 }[h.k] ?? 1; this.log.push({ k: h.k, t: h.at, len, who: h.who, hz: h.hz, seed: h.seed ?? 0 }); if (h.k === 'ping' || h.k === 'pip') this.host.struck?.(h.k === 'ping' ? 'kick' : 'hat', h.at, this.id); }
    if (this.log.length > 60) this.log = this.log.filter(q => q.t + q.len > this.ac.currentTime - 6);
  }
  // one of them now, by hand
  now(k) {
    const at = this.ac.currentTime + 0.01, n = (this.hands = (this.hands ?? 0) + 1), s = this.last ?? 0;
    if (k === 'talk') { this.say({ quiet: true }); for (const q of this.log) if (q.k === 'call' && q.t + q.len > at) q.len = Math.max(0, at - q.t); this.left = 0; this.place(at + 0.02, true); return; }
    this.send(k === 'beeps' ? [0, 1, 2, 3].map(j => ({ k: 'pip', at: at + j * (this.dur ?? 0.15), hz: this.notes(s)[(j * 2 + n) % this.notes(s).length], pan: 0.55 })) : k === 'sonar' ? [{ k: 'ping', at, hz: this.notes(s)[0] }] : k === 'breath' ? [{ k: 'breath', at, in: true, len: 1.2 }, { k: 'breath', at: at + 1.4, in: false, len: 1.5 }] : k === 'picture' ? [{ k: 'picture', at, lines: 18, seed: n }] : k === 'whistle' ? [this.fall(n * 5 + 2, at)] : [{ k: 'dial', at, len: 4.5, seed: n }]);
  }
  allNotesOff() { this.say('hush'); this.log = []; this.nextCall = 0; this.nextBreath = 0; this.left = 0; this.count = 0; this.inhale = true; }
  dispose() { this.gone = true; super.dispose(); }
}
