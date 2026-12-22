// DUB VOICE: say something, and it mixes your words like a dub engineer: chops them, plays them on the beat, throws them into a tape echo and kicks the springs.
// It performs by itself: `cell()` writes two bars from a STYLE and the knobs, always the same ones from the same number, and `step()` plays them. All sound is in 'hb-dub' (kit/worklets/dub.js).
// The talk is one recording (opts.sample); the words in it are found again each time it's loaded, `skip` = the ones taken out (a bit each).
// TALK takes the microphone, or whatever is plugged into IN (opts.hears + from, as on VOICE RECORDER). The microphone is let go after a while.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { polish, wordsIn, pieceOf } from './tape.js';

export const WORDS = 24, LONGEST = 25, IDLE = 20;              // words, seconds of talk, seconds until the microphone is let go
// lists that only grow at the END (params store the index)
export const STYLES = ['dub', 'dubstep', 'radio', 'jungle'];
export const TIMES = { '1/16': 1, '1/8 triplet': 4 / 3, '1/8': 2, '1/4 triplet': 8 / 3, 'dotted 1/8': 3, '1/4': 4, 'dotted 1/4': 6, '1/2': 8 };
export const RATES = ['one a bar', 'two a bar', 'one a beat', '1/8', '1/16', '1/32'];
export const SIRENS = ['wail', 'two tones', 'lasers', 'rising'];
const pct = (id, label, d) => ({ id, label, min: 0, max: 1, default: d, fmt: fmt.pct });

// ---------- the engineer ----------
// where a style likes to put something in two bars (32 steps), and how BUSY it must be for that
const SLOTS = [
  [[6, 0], [22, 0.12], [14, 0.25], [0, 0.35], [30, 0.5], [10, 0.6], [18, 0.7], [26, 0.8], [12, 0.86], [4, 0.92]],
  [[0, 0], [16, 0.1], [6, 0.28], [22, 0.38], [11, 0.46], [26, 0.55], [29, 0.65], [3, 0.72], [19, 0.78], [13, 0.88]],
  [[0, 0], [16, 0.3], [26, 0.5], [10, 0.6], [22, 0.74], [6, 0.82], [30, 0.92]],
  [[0, 0], [16, 0.08], [6, 0.12], [3, 0.18], [22, 0.22], [10, 0.28], [19, 0.32], [12, 0.38], [26, 0.4], [28, 0.46], [14, 0.52], [30, 0.56], [24, 0.6], [8, 0.66], [27, 0.7], [29, 0.76], [31, 0.84], [4, 0.9], [20, 0.95]],
];
// semitones a style moves words by, how it stutters ([gap in steps, how often]), and how much of each word goes into echo and springs when it isn't thrown
const WAYS = [
  { semis: [0, 0, 0, 0, -5], rolls: [[2, 3], [1, 4], [4 / 3, 3], [3, 3]], send: 0.16, spring: 0.18, line: 0.8 },
  { semis: [-12, -7, -5, -12, 0], rolls: [[2 / 3, 6], [1, 4], [0.5, 8], [4 / 3, 3]], send: 0.08, spring: 0.12, line: 0.45 },
  { semis: [0, 0, 0, -2, 0], rolls: [[1, 3], [2, 2], [1, 5]], send: 0.1, spring: 0.05, line: 1 },
  { semis: [3, 5, 0, 7, 3], rolls: [[1, 4], [0.5, 6], [2 / 3, 6], [1, 6]], send: 0.08, spring: 0.08, line: 0.3 },
];
export const hash = (a, b = 0) => { let h = (a * 374761393 + b * 668265263 + 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return ((Math.imul(h, 2246822519) ^ (h >>> 7)) >>> 0) / 4294967296; };
// which two bars are played as pair number `pair`: SURPRISE at 0 is the same two for good, in the middle it's a phrase with a turn in it, at 1 always new ones
export function seedOf(pair, surprise) {
  if (hash(pair, 71) < surprise ** 3) return 1000 + pair;
  let g = pair >> 2; while (g > 0 && (pair >> 2) - g < 40 && hash(g, 23) >= surprise * 1.3) g--;
  return (pair & 3) === 2 && surprise > 0.12 ? g * 2 + 1 : g * 2;
}
// two bars: [{ i: step, w: word, n: words in a row, semis, send, spring, late, len: steps it may last, slice, back, pan }], and { i, tune } / { i, kick }. words = how many there are
export function cell({ style, busy, chop, stutter }, seed, words, last) {
  const out = [], W = WAYS[style], draw = (k, q) => hash(seed * 64 + k, q + style * 16), hook = Math.floor(draw(0, 1) * words); let at = Math.floor(draw(0, 2) * words);
  const used = SLOTS[style].filter(([, b]) => b <= busy + 0.001).map(([i]) => i).sort((a, b) => a - b), end = last && style < 2 ? 24 : 32;
  used.forEach((i, k) => {
    if (i >= end) return;
    const room = Math.max(1, Math.min(end, used[k + 1] ?? 32) - i), own = draw(i, 3) < (style === 3 ? 0.35 : 0.5), w = own ? hook : at++ % words, final = k === used.length - 1 || used[k + 1] >= end, half = i < 16 && (used[k + 1] ?? 32) >= 16;
    const far = final || (half && draw(i, 4) < 0.4), base = { i, w, n: 1, semis: W.semis[Math.floor(draw(i, 5) * W.semis.length)], send: far ? 1 : W.send, spring: far && draw(i, 6) < 0.6 ? 0.8 : W.spring, late: far ? 0.45 : 0, len: room, pan: style === 0 || style === 3 ? (draw(i, 7) - 0.5) * 1.2 : 0 };
    const cut = draw(i, 8), rolls = draw(i, 9) < stutter * 0.9 && room >= 2;
    if (rolls) {
      const [want, times] = W.rolls[Math.floor(draw(i, 10) * W.rolls.length)], gap = Math.min(want, room / 2), n = Math.max(2, Math.min(times, Math.floor(room / gap))), way = style === 3 ? 1 : style === 1 ? -1 : 0, move = draw(i, 11) < 0.5 ? way : 0;
      for (let r = 0; r < n; r++) out.push({ ...base, i: i + r * gap, semis: base.semis + move * r, len: r < n - 1 ? gap : Math.max(gap, room - r * gap), slice: r < n - 1, send: r < n - 1 ? W.send : base.send, late: 0, gain: 0.72 + 0.28 * (r + 1) / n });
    } else if (cut >= chop && room >= 4 && draw(i, 12) < W.line) out.push({ ...base, n: 8, semis: style === 1 ? Math.max(-5, base.semis) : 0, late: far ? 0.75 : 0 });          // a whole line, as it was said
    else out.push({ ...base, slice: cut < chop - 0.55, back: chop > 0.6 && draw(i, 13) < (chop - 0.6) * 0.5 });
  });
  if (last && style < 2) { out.push({ i: 24, w: hook, n: 1, semis: style ? -12 : 0, send: 1, spring: 1, late: 0, len: 8, pan: 0, gain: 1.1 }); if (style === 0 && busy > 0.3) out.push({ i: 28, kick: 0.6 }); }
  if (style === 2 && draw(0, 14) < 0.35 + busy * 0.5) out.push({ i: draw(0, 15) < 0.5 ? 14 : 30, tune: 2 });
  return out;
}

// for a band in the same rack: what a DUB VOICE (or CAPTIVE) does at t. 0 nothing, 1 it talks, 2 the tail of a word that was thrown
export function talking(host, t, beat) {
  let is = 0; for (const i of host.inst?.values?.() ?? []) if ((i.type === 'dub' || i.type === 'captive') && i.dev?.log) for (const q of i.dev.log) { if (t >= q.t - 0.02 && t < q.t + q.len) is = Math.max(is, 1); if (q.send > 0.9 && t >= q.t + q.len * 0.7 && t < q.t + q.len + beat * 1.5) is = 2; }
  return is;
}

export class DubVoice extends Device {
  static type = 'dub';
  static family = 'instrument';
  static params() {
    return [
      { id: 'on', label: 'plays by itself', options: ['off', 'on'], default: 1 },
      { id: 'style', label: 'style', options: STYLES, mod: true, default: 0 },
      pct('busy', 'busy', 0.4), pct('chop', 'chop', 0.4), pct('stutter', 'stutter', 0.3), pct('surprise', 'surprise', 0.4),
      { id: 'pitch', label: 'pitch', min: -12, max: 12, default: 0, bipolar: true, detent: v => (Math.abs(v) < 0.4 ? 0 : v), fmt: v => (v > 0 ? '+' : '') + v.toFixed(1) },
      { id: 'wobble', label: 'wobble', min: 0, max: 1, default: 0, fmt: v => (v ? fmt.pct(v) : 'off') },
      { id: 'rate', label: 'wobble speed', options: RATES, mod: true, default: 2 },
      { id: 'radio', label: 'radio', min: 0, max: 1, default: 0, fmt: v => (v ? fmt.pct(v) : 'off') },
      pct('echo', 'echo', 0.7),
      { id: 'time', label: 'echo time', options: Object.keys(TIMES), mod: true, default: 4 },
      { id: 'again', label: 'repeats', min: 0, max: 1, default: 0.6, fmt: v => (v > 0.95 ? 'never ends' : fmt.pct(v)) },
      pct('wear', 'worn tape', 0.4), pct('spring', 'springs', 0.5), pct('length', 'length', 0.5), pct('level', 'level', 0.7),
      { id: 'add', label: 'add', options: ['off', 'on'], mod: false, default: 0 },
      { id: 'skip', label: 'words left out', min: 0, max: 2 ** WORDS - 1, step: 1, mod: false, default: 0 },
      { id: 'from', label: 'in', min: 0, max: 24, step: 1, mod: false, default: 0, fmt: v => (v ? 'channel ' + v : 'the microphone') },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-dub', { outputChannelCount: [2], processorOptions: { set: this.knobs() } }));
    this.lvl = this.gain(0); this.node.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl }; this.ins.notes = { kind: 'note', node: this };
    this.ear = this.ac.createDelay(0.05); this.ear.delayTime.value = 0.003; this.ear.connect(this.node);      // a moment of delay, in case cables ever go in a circle
    this.words = []; this.talk = null; this.state = 'ready'; this.held = []; this.seen = null; this.log = [];     // log: what was given out, for the picture
    this.node.port.onmessage = ({ data: m }) => {
      if (m.t !== undefined) this.seen = m;
      if (m.full) host.say?.(`${LONGEST} seconds`, 'that is as long as a talk gets', 2500);
      if (m.recorded) this.keep(m.recorded);
    };
    this.watch(); this.unsubs.push(host.tempo?.on(() => this.apply()) ?? (() => {}));
    if (opts.sample) this.recall();
  }
  knobs() {
    const { p } = this, get = k => p[k].value;
    return { echo: get('echo'), time: TIMES[p.time.option] * 15 / (this.host.tempo?.value ?? 100), again: get('again'), wear: get('wear'), spring: get('spring'), length: get('length'), wobble: get('wobble'), rate: get('rate'), radio: Math.max(get('radio'), p.style.option === 'radio' ? 0.6 : 0),
      pitch: 2 ** (get('pitch') / 12), muted: this.state === 'recording' && this.kind === 'mic' ? 1 : 0 };
  }
  say(m) { this.node.port.postMessage(m); }
  apply() {
    if (!this.lvl) return;
    this.to(this.lvl.gain, this.p.level.value ** 2 * 2.1, 0.04);
    if (!this.due) { this.due = true; queueMicrotask(() => { this.due = false; this.say({ set: this.knobs() }); }); }
  }

  // ---------- the talk ----------
  recall() {
    const id = this.opts.sample; if (this.id0 === id) return; this.id0 = id;
    if (!id) return this.use(null);
    this.host.samples.get(id).then(s => { if (this.opts.sample === id && !this.gone) this.use(s ?? null); }).catch(() => {});
  }
  use(s) {
    this.talk = s; this.words = [];
    if (s) {
      const { l, r, rate } = s, mono = l === r ? l : l.map((v, i) => (v + r[i]) / 2);
      this.words = wordsIn(l, r, rate).slice(0, WORDS).map(([a, b]) => {
        // where it really starts to sound: that is what falls on the beat. bars: its outline
        const n = 40, bars = Array.from({ length: n }, (_, k) => { let m = 0; for (let i = Math.floor((a + (b - a) * k / n) * rate), z = Math.floor((a + (b - a) * (k + 1) / n) * rate); i < z; i += 3) m = Math.max(m, Math.abs(mono[i] ?? 0)); return m; }), top = Math.max(...bars, 0.001);
        return { a, b, bars: bars.map(v => v / top), lead: Math.min(0.09, (b - a) * bars.findIndex(v => v > top * 0.45) / n) };
      });
      this.say({ clip: mono, rate });
    } else this.say({ clip: null });
    this.log = [];
  }
  get playing() { const skip = this.p.skip.value; return this.words.map((_, i) => i).filter(i => !(Math.floor(skip / 2 ** i) % 2)); }

  async source() {
    if (this.p.from.value) {
      const { host, p } = this, [source] = this.opts.hears ?? [], from = source ?? `ch${p.from.value}`, node = from === this.id || host.upstream?.(from).includes(this.id) ? null : (source ? host.inst.get(source)?.dev?.outs.out?.node : host.listen(p.from.value)) ?? null;
      if (!node) return 'loop'; this.untap(); (this.tap = node).connect(this.ear); return 'ok';
    }
    if (this.mic) return 'ok';
    if (!navigator.mediaDevices?.getUserMedia) return 'none';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (this.gone) { stream.getTracks().forEach(t => t.stop()); return 'none'; }
      this.mic = { stream, node: this.ac.createMediaStreamSource(stream) }; this.mic.node.connect(this.ear);
      stream.getAudioTracks()[0]?.addEventListener('ended', () => this.closeMic());
      return 'ok';
    } catch (e) { return e?.name === 'NotAllowedError' ? 'refused' : 'none'; }
  }
  untap() { if (this.tap) { try { this.tap.disconnect(this.ear); } catch {} } this.tap = null; }
  closeMic() { if (!this.mic) return; this.mic.node.disconnect(); this.mic.stream.getTracks().forEach(t => t.stop()); this.mic = null; }
  // → 'ok', 'granted' (allowed, but the key was let go meanwhile), or why not
  async record() {
    if (this.state !== 'ready') return 'busy';
    this.state = 'asking'; this.want = true;
    const how = await this.source();
    if (how !== 'ok' || !this.want) { this.state = 'ready'; this.untap(); this.idle = this.ac.currentTime + IDLE; return how !== 'ok' ? how : 'granted'; }
    this.kind = this.p.from.value ? 'rack' : 'mic'; this.state = 'recording'; this.say({ forget: true }); this.apply(); this.say({ rec: true });
    return 'ok';
  }
  finish() { this.want = false; if (this.state === 'recording') this.say({ rec: false }); }
  async keep({ l, r }) {
    if (this.gone) return;
    const rate = this.ac.sampleRate, done = (what, sub) => { this.state = 'ready'; this.untap(); this.idle = this.ac.currentTime + IDLE; this.apply(); this.host.say?.(what, sub, 2800); };
    if (l.length < rate * 0.15) return done('too short', 'hold talk while you speak, or click it once to start and once to stop');
    const got = polish(l, r, rate, this.kind === 'mic' ? 0.12 : 0);
    if (!got) return done('nothing heard', this.kind === 'mic' ? 'that was silent: is the right microphone on?' : 'that was silent');
    let [L, R] = [l, r].map(x => x.slice(Math.floor(got.a * rate), Math.ceil(got.b * rate))); const old = this.p.add.value ? this.talk : null;
    if (old && old.rate === rate) {
      const gap = Math.round(rate * 0.16);
      if (old.l.length + gap + L.length > LONGEST * rate) return done('full', 'turn add off: the next talk starts afresh');
      [L, R] = [[old.l, L], [old.r, R]].map(([x, y]) => { const z = new Float32Array(x.length + gap + y.length); z.set(x); z.set(y, x.length + gap); return z; });
    } else this.p.skip.set(0, 'capture');
    const s = { l: L, r: R, rate, body: L.length / rate }, id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    this.opts.sample = this.id0 = id; this.use(s);
    done(`${this.words.length} word${this.words.length === 1 ? '' : 's'}`, 'a click plays one, its lamp takes it out');
    const saved = this.host.samples.put(id, s).then(() => true, () => false); this.host.changed();
    if (!(await saved)) this.host.say?.('not saved', 'storage is full: it is gone after a reload', 3000);
  }

  // ---------- playing ----------
  // e: an entry of cell(), or by hand. room: seconds until something else comes
  give(e, t, dur, hand) {
    const ok = hand ? null : this.playing, i = ok ? ok[e.w % ok.length] : e.w, w = this.words[i]; if (!w) return;
    const rate = 2 ** ((e.semis ?? 0) / 12), all = rate * 2 ** (this.p.pitch.value / 12), room = e.len * dur; let b = w.b, last = i;
    // a line goes on through the words that follow, as long as there is room and none is left out
    if (e.n > 1) while (last - i + 1 < e.n && this.words[last + 1] && (!ok || ok.includes(last + 1)) && this.words[last + 1].a - this.words[last].b < 0.5 && (this.words[last + 1].b - w.a) / all < room + 0.15) b = this.words[++last].b;
    if (e.slice) b = Math.min(b, w.a + w.lead + Math.max(0.07, Math.min(0.2, room * all * 0.92)));
    const at = Math.max(this.ac.currentTime + 0.003, t - (e.back ? 0 : w.lead / all));
    this.say({ play: { at, a: w.a, b, rate, gain: e.gain ?? 1, pan: e.pan, send: e.send, spring: e.spring, late: e.late, back: e.back, hand } });
    const q = { t: at, len: (b - w.a) / all, w: i, last, send: e.send, bars: w.bars }; this.log = [...this.log.filter(x => x.t > at - 14), q].slice(-60);
    if (!hand) this.host.struck?.('voice', at, this.id);
    return q;
  }
  step(s, t, dur) {
    this.say({ beat: { at: t, dur, s } });
    const { p } = this, words = this.playing.length; if (!p.on.value || !words || this.state !== 'ready') return;
    const pair = Math.floor(s / 32), k = s % 32, style = p.style.value, set = { style, busy: p.busy.value, chop: p.chop.value, stutter: p.stutter.value }, seed = seedOf(pair, p.surprise.value), last = (pair & 3) === 3, key = [seed, last, words, ...Object.values(set)].join();
    if (key !== this.key) { this.key = key; this.cell = cell(set, seed, words, last); }
    for (const e of this.cell) {
      if (Math.floor(e.i + 1e-6) !== k) continue;
      const at = t + (e.i - k) * dur;
      if (e.tune) this.say({ tune: { at, len: e.tune * dur } }); else if (e.kick) this.kick(e.kick * p.spring.value, at); else this.give(e, at, dur);
    }
  }
  // by hand
  word(i) { return this.give({ w: i, n: 1, semis: 0, send: 0.8, spring: 0.4, late: 0.5, len: 64, pan: 0 }, this.ac.currentTime, 0.15, true); }
  hold(what, on) { this.say({ [what]: on }); }
  kick(force = 1, at = 0) { this.say({ kick: force, at }); }
  // notes: each step of the keyboard is the next word
  noteOn(id, hz, at = 0, loud = 1) {
    const ok = this.playing; if (!ok.length) return;
    const t = Math.max(at, this.ac.currentTime), root = this.host.home?.() ?? 220;
    this.held = [...this.held.filter(h => h.id !== id), { id, hz }];
    this.give({ w: ok[pieceOf(hz, root, null, ok.length)], n: 1, semis: 0, send: 0.35, spring: 0.25, late: 0.4, len: 64, pan: 0, gain: 0.4 + 0.6 * loud }, t, 0.15, true);
    this.host.noted?.(this.id, true, t);
  }
  noteOff(id, at = 0) { this.held = this.held.filter(h => h.id !== id); if (!this.held.length) this.host.noted?.(this.id, false, Math.max(at, this.ac.currentTime)); }
  vibrato() {}
  get many() { return true; }
  allNotesOff() { this.held = []; this.finish(); this.say('hush'); this.log = []; }
  tick(now) { if (this.mic && this.state === 'ready' && now > (this.idle ?? 0)) this.closeMic(); }
  dispose() { this.gone = true; this.untap(); this.closeMic(); this.ear.disconnect(); super.dispose(); }
}
