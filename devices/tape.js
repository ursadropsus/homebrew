// VOICE RECORDER: short takes from the microphone (or, with a cable in its IN, from the rack), six of them side by side. Each is trimmed,
// looped, slowed down, moved in pitch, turned round, recorded on top of, or cut into pieces that notes play. The sound itself is made in
// 'hb-tape' (kit/worklets/tape.js); here are the takes, the microphone and what a key means.
// opts.takes: [ids of a take's recordings] or null, per place. The first id is the take, the rest are layers on top of it, so the last can come off again.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { keyOf, SCALES } from './melody.js';

export const TAKES = 6, LONGEST = 30;
// these grow at the END (the params store the index); CHARACTERS in the order of the worklet
export const CHARACTERS = ['none', 'radio', 'tape', 'crush', 'megaphone', 'helmet'];
export const LOOPS = ['once', 'loop', 'there and back'];
export const KEYS = ['notes', 'words', '4', '8', '16'];
const GAPS = { '1/16': 1, '1/8': 2, '1/8 dotted': 3, '1/4': 4, '1/4 dotted': 6, '1/2': 8, '1 bar': 16 };
const ROUNDS = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192, 256];      // how many 16ths a loop can last IN TIME
const IDLE = 20;                                              // s until the microphone is let go
const PLACES = Array.from({ length: TAKES }, (_, i) => i + 1);

export class VoiceRecorder extends Device {
  static type = 'tape';
  static family = 'instrument';
  static params() {
    const on = { options: ['off', 'on'], mod: false };
    return [
      { id: 'take', label: 'take', options: PLACES.map(String), mod: false, default: 0 },
      { id: 'play', label: 'play', ...on, default: 0 },
      { id: 'from', label: 'records', min: 0, max: 24, step: 1, mod: false, default: 0, fmt: v => (v ? 'channel ' + v : 'microphone') },
      { id: 'speed', label: 'speed', min: 0.1, max: 4, curve: 'log', default: 1, fmt: v => v.toFixed(2) + '×' },
      { id: 'pitch', label: 'pitch', min: -24, max: 24, default: 0, bipolar: true, fmt: v => (v > 0 ? '+' : '') + v.toFixed(1) + ' semitones' },
      { id: 'clean', label: 'clean up', min: 0, max: 1, default: 0.3, fmt: fmt.pct },
      { id: 'loop', label: 'loop', options: LOOPS, default: 1 },
      { id: 'grid', label: 'in time', ...on, default: 0 },
      { id: 'back', label: 'backwards', ...on, default: 0 },
      { id: 'tape', label: 'like tape', ...on, default: 0 },
      { id: 'keys', label: 'keys play', options: KEYS, default: 0, fmt: v => ['the take, as notes', 'one word each', ...KEYS.slice(2).map(n => `one of ${n} pieces`)][v] },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 1 },
      { id: 'oct', label: 'octave', min: -2, max: 2, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'late', label: 'layer sync', min: -150, max: 250, step: 1, mod: false, bipolar: true, default: 0, fmt: v => (v ? (v > 0 ? '+' : '') + v + ' ms' : 'automatic') },
      { id: 'seam', label: 'crossfade', min: 0.006, max: 1, curve: 'log', default: 0.006, fmt: v => (v < 0.0065 ? 'just enough' : fmt.sec(v)) },
      { id: 'kind', label: 'character', options: CHARACTERS, default: 0 },
      { id: 'amount', label: 'amount', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'gap', label: 'echo time', options: Object.keys(GAPS), mod: true, default: 2 },
      { id: 'echo', label: 'echo', min: 0, max: 1, default: 0, fmt: fmt.pct },
      { id: 'again', label: 'repeats', min: 0, max: 1, default: 0.4, fmt: fmt.pct },
      { id: 'size', label: 'room size', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'room', label: 'room', min: 0, max: 1, default: 0.15, fmt: fmt.pct },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
      ...PLACES.flatMap(i => [{ id: 'a' + i, label: `take ${i} starts`, min: 0, max: 1, mod: false, default: 0, fmt: fmt.pct }, { id: 'b' + i, label: `take ${i} ends`, min: 0, max: 1, mod: false, default: 1, fmt: fmt.pct }]),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.book = bookOf(opts, host.samples);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-tape', { numberOfInputs: 1, channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [2] }));
    this.lvl = this.gain(0); this.node.connect(this.lvl);
    this.ear = this.gain(1); this.ear.connect(this.node);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.ins.notes = { kind: 'note', node: this };
    this.held = [];
    this.seen = { pos: 0, speed: 0, notes: [], level: 0, heard: 0, rec: 0, t: 0 };       // for the picture
    this.cutBy = null;                                        // a cut moved what plays by this much
    this.state = 'ready';                                     // ready | asking | recording | layering
    this.gains = { mic: 4, rack: 1 };                         // how much the last take was turned up: a layer gets the same
    this.node.port.onmessage = ({ data: m }) => {
      if (m.t !== undefined) this.seen = m;
      if (m.ended && this.p.play.base) this.p.play.set(0, 'capture');
      if (m.full) this.host.say?.('30 seconds', 'that is as long as a take gets', 2500);
      if (m.recorded) this.keep(m.recorded);
      if (m.layered) this.keepLayer(m.layered);
    };
    this.watch();
    this.unsubs.push(host.tempo?.on(() => this.apply()) ?? (() => {}));
    this.show();
  }
  get n() { return this.p.take.base; }
  get slot() { return this.book.slots[this.n]; }
  // the part of the take that plays, in seconds
  part(i = this.n) { const { p } = this, d = this.book.slots[i].body ?? 0, a = p['a' + (i + 1)].value, b = p['b' + (i + 1)].value; return { a: Math.min(a, b) * d, b: Math.max(a, b, Math.min(a, b) + 0.001) * d }; }
  knobs() {
    const { p } = this, get = k => p[k].value;
    return { ...this.part(), speed: get('speed'), pitch: 2 ** (get('pitch') / 12), back: get('back'), tape: get('tape'), loop: get('loop'), grid: get('grid'), play: get('play'), clean: get('clean'),
      kind: get('kind'), amount: get('amount'), gap: GAPS[p.gap.option] * 15 / (this.host.tempo?.value ?? 100), echo: get('echo'), again: get('again'), seam: get('seam'), size: get('size'), room: get('room') };
  }
  // several changes that must arrive as one: a cut and the ends that go with it. by: how much further on the take plays then (null: from the start)
  atOnce(change, by) { this.waits = true; try { change(); } finally { this.waits = false; } this.cutBy = by; this.apply(); }
  apply() {
    if (!this.lvl || this.waits) return;
    this.show();
    this.say({ set: this.knobs() });
    this.to(this.lvl.gain, this.p.level.value ** 2 * 0.9, 0.04);
  }
  say(m) { this.node.port.postMessage(m); }
  // hand the picked take to the worklet, if it has another one
  show() {
    const s = this.slot, want = s.key + ':' + !!s.mix;
    if (this.n === this.shown?.n && want === this.shown.want) return;
    const same = !!s.mix && this.shown?.n === this.n && this.shown.first === s.ids[0] && this.shown.mixed;
    this.shown = { n: this.n, want, first: s.ids[0], mixed: !!s.mix };
    this.say({ take: s.mix ? { l: s.mix.l, r: s.mix.r, rate: s.mix.rate } : null, same, shift: s.mix && this.cutBy !== null ? this.cutBy : undefined, set: this.knobs() });
    this.cutBy = null;
  }
  tick(now) {
    this.book.sync(); this.show();
    if (this.mic && !this.listening && this.state === 'ready' && now > (this.micUntil ?? 0)) this.closeMic();
  }

  // ---------- what comes in ----------
  // the microphone, exactly as it hears: what cleans up a phone call ruins music
  async openMic() {
    this.micUntil = this.ac.currentTime + IDLE;
    if (this.mic) return true;
    if (!navigator.mediaDevices?.getUserMedia) return false;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    if (this.gone) { stream.getTracks().forEach(t => t.stop()); return false; }
    this.mic = { stream, node: this.ac.createMediaStreamSource(stream) };
    this.mic.node.connect(this.ear);
    stream.getAudioTracks()[0]?.addEventListener('ended', () => this.closeMic());
    return true;
  }
  closeMic() {
    if (!this.mic) return;
    this.listen(false);
    this.mic.node.disconnect(); this.mic.stream.getTracks().forEach(t => t.stop()); this.mic = null;
  }
  // hear yourself, through the effects. Never remembered: with speakers on it howls
  listen(on) { this.listening = !!on; this.say({ listen: on ? 1 : 0 }); if (!on) this.micUntil = this.ac.currentTime + IDLE; }
  // IN: a module's own sound, or a whole mixer channel. Nothing that this recorder itself is part of
  tapped() {
    const { host, p } = this, [source] = this.opts.hears ?? [], from = source ?? `ch${p.from.value}`;
    if (from === this.id || host.upstream?.(from).includes(this.id)) return null;
    return (source ? host.inst.get(source)?.dev?.outs.out?.node : host.listen(p.from.value)) ?? null;
  }
  // → 'ok', or why not
  async source() {
    if (this.p.from.value) { const n = this.tapped(); if (!n) return 'loop'; this.untap(); (this.tap = n).connect(this.ear); return 'ok'; }
    try { return (await this.openMic()) ? 'ok' : 'none'; } catch (e) { return e?.name === 'NotAllowedError' ? 'refused' : 'none'; }
  }
  untap() { if (this.tap) { try { this.tap.disconnect(this.ear); } catch {} this.tap = null; } this.micUntil = this.ac.currentTime + IDLE; }

  // ---------- recording ----------
  // where the next take goes: the picked place if it's empty, else the next empty one; -1: all are full
  room() { const free = i => !this.book.slots[i].ids.length; return free(this.n) ? this.n : PLACES.map((_, k) => (this.n + k) % TAKES).find(free) ?? -1; }
  async record() {
    if (this.state !== 'ready') return 'busy';
    const at = this.room();
    if (at < 0) return 'full';
    this.state = 'asking'; this.want = true;
    const how = await this.source();
    if (how !== 'ok' || !this.want) { this.state = 'ready'; this.untap(); return how !== 'ok' ? how : 'granted'; }
    this.at = at; this.state = 'recording'; this.kind = this.p.from.value ? 'rack' : 'mic';
    if (this.p.play.base) this.p.play.set(0, 'capture');       // or the microphone hears the last take
    this.say({ rec: true });
    return 'ok';
  }
  finish() { this.want = false; if (this.state === 'recording') this.say({ rec: false }); }
  async keep({ l, r }) {
    const at = this.at, rate = this.ac.sampleRate, done = (what, sub) => { this.state = 'ready'; this.untap(); this.host.say?.(what, sub, 2600); };
    if (this.gone) return;
    if (l.length < rate * 0.12) return done('too short', 'hold rec while you talk, or click it once to start and once to stop');
    const got = polish(l, r, rate, this.kind === 'mic' ? 0.12 : 0);
    if (!got) return done('nothing recorded', this.kind === 'mic' ? 'that was silent: is the right microphone on?' : 'that was silent');
    this.gains[this.kind] = got.gain;
    const body = l.length / rate, p = this.p;
    p['a' + (at + 1)].set(got.a / body, 'capture'); p['b' + (at + 1)].set(got.b / body, 'capture');
    done(`take ${at + 1}`, `${(got.b - got.a).toFixed(1)} seconds`);
    p.take.set(at, 'capture');
    const saved = this.book.add(at, { l, r, rate, body, gain: got.gain });
    this.show(); p.play.set(1, 'capture');
    this.host.changed();
    if (!(await saved)) this.host.say?.('not saved', 'storage is full: it is gone after a reload', 3000);
  }

  // ---------- on top ----------
  // how late the player hears it and the recorder hears the player, in seconds (a browser that doesn't say how long the microphone takes: 12 ms, as measured in Chrome)
  get delay() { return this.p.from.value ? 0 : Math.max(0, Math.min(0.6, (this.ac.baseLatency || 0) + (this.ac.outputLatency || 0) + (this.mic?.stream.getAudioTracks()[0]?.getSettings?.().latency || 0.012) + this.p.late.value / 1000)); }
  async layer() {
    if (this.state === 'layering') { this.endLayer(); return 'stopped'; }
    if (this.state !== 'ready') return 'busy';
    if (!this.slot.mix) return 'empty';
    if (this.slot.ids.length > 7) return 'thick';
    this.state = 'asking'; const how = await this.source();
    if (how !== 'ok' || !this.slot.mix) { this.state = 'ready'; this.untap(); return how; }
    this.kind = this.p.from.value ? 'rack' : 'mic';
    if (!this.p.loop.base) this.p.loop.set(1, 'capture');
    if (!this.p.play.base) this.p.play.set(1, 'capture');
    this.on = { at: this.n, first: this.slot.ids[0], length: this.slot.mix.l.length, rate: this.slot.mix.rate }; this.state = 'layering';
    this.say({ layer: { late: this.delay, gain: this.gains[this.kind] } });
    return 'ok';
  }
  endLayer() { const wait = this.delay * 1000; clearTimeout(this.ending); this.ending = setTimeout(() => this.say({ layer: null }), wait); }      // the last word is still on its way
  async keepLayer({ l, r }) {
    if (this.gone) return;
    const { at, first, length, rate } = this.on, s = this.book.slots[at];
    clearTimeout(this.ending); this.state = 'ready'; this.untap();
    let top = 0; for (let i = 0; i < l.length; i += 2) top = Math.max(top, Math.abs(l[i]), Math.abs(r[i]));
    if (top < 0.004 || s.ids[0] !== first || l.length !== length) { this.shown = { ...this.shown, want: '' }; this.show(); this.host.say?.('no layer', 'that was silent', 2200); return; }
    const saved = this.book.add(at, { l, r, rate, body: length / rate, gain: 1 });
    this.show(); this.host.say?.(`layer ${s.ids.length - 1}`, 'take off removes it again', 2400);
    this.host.changed();
    if (!(await saved)) this.host.say?.('not saved', 'storage is full: it is gone after a reload', 3000);
  }

  // ---------- the disc ----------
  hand(pos, thrown = 0) { this.say({ hand: pos, throw: thrown }); }
  jump(pos) { this.say({ jump: pos }); }
  // IN TIME: a loop lasts a whole number of 16ths, the nearest to what it would last by itself
  steps() { const { a, b } = this.part(), n = (b - a) / this.p.speed.value / (15 / this.host.tempo.value); return ROUNDS.reduce((x, y) => (Math.abs(Math.log(y / n)) < Math.abs(Math.log(x / n)) ? y : x)); }
  step(s, t) { const { p } = this; if (p.play.value && p.grid.value && p.loop.value && this.slot.mix && s % this.steps() === 0) this.say({ round: t }); }

  // ---------- notes ----------
  // the pieces the keys play: [[from, to], ...] in seconds, or null when they play the whole take as notes
  pieces() { return this.book.pieces(this.n, this.part(), this.p.keys.value); }
  noteOn(id, hz, at = 0, loud = 1) {
    if (!this.host.running || !this.slot.mix) return false;
    const { p } = this, t = Math.max(at, this.ac.currentTime + 0.003), all = this.pieces();
    let on = { id, at: t, loud, ratio: hz / this.host.home(), ...this.part(), once: false };
    if (all?.length) { const [a, b] = all[pieceOf(hz, keyOf(this.host.home(), p).root, SCALES[p.scale.option], all.length)]; on = { ...on, ratio: 1, a, b, once: true }; }
    this.held = [...this.held.filter(h => h.id !== id), { id, hz }];
    this.say({ on });
    this.host.noted?.(this.id, true, t);
    return true;
  }
  noteOff(id, at = 0) {
    if (!this.held.some(h => h.id === id)) return;
    const t = Math.max(at, this.ac.currentTime);
    this.held = this.held.filter(h => h.id !== id);
    this.say({ off: { id, at: t } });
    if (!this.held.length) this.host.noted?.(this.id, false, t);
  }
  allNotesOff() {
    if (this.held.length) this.host.noted?.(this.id, false, this.ac.currentTime);
    this.held = []; this.finish(); if (this.state === 'layering') { clearTimeout(this.ending); this.say({ layer: null }); }
    this.say('hush');
  }
  vibrato() {}
  get many() { return true; }
  dispose() { this.gone = true; clearTimeout(this.ending); this.untap(); this.closeMic(); this.ear.disconnect(); super.dispose(); }
}

// which piece a pitch plays: the steps of the scale one after another, round and round
export function pieceOf(hz, root, scale, n) {
  const semis = Math.round(12 * Math.log2(hz / root)), o = Math.floor(semis / 12), r = semis - 12 * o;
  const step = scale ? o * scale.length + scale.reduce((best, s, i) => (Math.abs(s - r) < Math.abs(scale[best] - r) ? i : best), 0) : semis;
  return ((step % n) + n) % n;
}

// ---------- a fresh recording ----------
// loudness of every 10 ms
const FRAME = 0.01;
function frames(l, r, rate) {
  const n = Math.round(FRAME * rate), out = new Float32Array(Math.floor(l.length / n));
  for (let k = 0; k < out.length; k++) { let e = 0; for (let i = k * n; i < (k + 1) * n; i++) e += l[i] * l[i] + r[i] * r[i]; out[k] = Math.sqrt(e / (2 * n)); }
  return out;
}
// how loud it is while something sounds (not in the pauses). A single click doesn't count: 50 ms at least must be that loud
const loudness = f => { const top = [...f].sort((a, b) => b - a)[Math.min(4, f.length - 1)], on = f.filter(v => v > top * 0.2); return { top, loud: Math.sqrt(on.reduce((s, v) => s + v * v, 0) / Math.max(1, on.length)) }; };
const peakOf = (l, r, a = 0, b = l.length) => { let m = 0; for (const x of [l, r]) for (let i = a; i < b; i++) m = Math.max(m, Math.abs(x[i])); return m; };
// brings it to the common level and finds where it begins and ends. hand: this much at either end may be the mouse button, not the voice. null: silence
export function polish(l, r, rate, hand = 0) {
  const all = frames(l, r, rate), skip = all.length * FRAME > 0.5 ? Math.round(hand / FRAME) : 0, f = all.subarray(skip, all.length - skip), { top, loud } = loudness(f);
  if (top < 0.0012) return null;
  const n = Math.round(rate * FRAME), gain = Math.min(0.15 / loud, 0.92 / peakOf(l, r, skip * n, l.length - skip * n), 60), heard = v => v > loud * 0.1;
  for (const x of [l, r]) for (let i = 0; i < x.length; i++) x[i] = Math.max(-1, Math.min(1, x[i] * gain));
  const first = f.findIndex(heard) + skip, last = f.length - 1 - [...f].reverse().findIndex(heard) + skip;
  return { gain, a: Math.max(skip * FRAME, first * FRAME - 0.04), b: Math.min(l.length / rate - skip * FRAME, (last + 1) * FRAME + 0.12) };
}
// where words are: stretches of sound between pauses, long ones cut again where the voice dips. → [[from, to], ...] in seconds
export function wordsIn(l, r, rate) {
  const raw = frames(l, r, rate), f = raw.map((_, i) => (raw[Math.max(0, i - 1)] + raw[i] + raw[Math.min(raw.length - 1, i + 1)]) / 3), top = [...f].sort((a, b) => b - a)[Math.floor(f.length * 0.05)] || 0, runs = [];
  if (!top) return [];
  let from = -1, quiet = 0;
  for (let i = 0; i <= f.length; i++) {
    if (i < f.length && f[i] > top * 0.11) { if (from < 0) from = i; quiet = 0; }
    else if (from >= 0 && (++quiet >= 5 || i >= f.length)) { if (i - quiet - from >= 5) runs.push([from, i - quiet + 1]); from = -1; }
  }
  const cut = ([a, b]) => {                                   // the deepest dip, if both sides of it are clearly louder
    if (b - a < 45) return [[a, b]];
    let at = -1, deep = 0.42;
    for (let i = a + 14; i < b - 14; i++) { const side = Math.min(Math.max(...f.subarray(a, i)), Math.max(...f.subarray(i, b))), q = f[i] / side; if (q < deep) { deep = q; at = i; } }
    return at < 0 ? [[a, b]] : [...cut([a, at]), ...cut([at, b])];
  };
  const all = runs.flatMap(cut), end = l.length / rate;
  return all.map(([a, b], i) => [Math.max(0, a * FRAME - 0.012), Math.min(end, all[i + 1] ? all[i + 1][0] * FRAME - 0.004 : end, b * FRAME + 0.05)]).slice(0, 32);
}

// the whole number of 16ths (`one` = how much of the take a 16th is) nearest to `len` seconds that fits into `room` seconds of the take. → seconds, or null if none does
export function inSteps(len, one, room) {
  const can = ROUNDS.filter(k => k * one <= room + 0.0005);
  return can.length ? Math.min(room, one * can.reduce((x, y) => (Math.abs(Math.log(y * one / len)) < Math.abs(Math.log(x * one / len)) ? y : x))) : null;
}
// stretches of a recording one after another; where two meet that weren't neighbours they go over into each other for 5 ms
function cutUp({ l, r, rate }, keep) {
  const n = Math.round(rate * 0.005), all = keep.map(([a, b]) => [Math.max(0, Math.round(a * rate)), Math.min(l.length, Math.round(b * rate))]).filter(([a, b]) => b > a);
  const size = all.reduce((s, [a, b]) => s + b - a, 0), out = [l, r].map(x => {
    const y = new Float32Array(size); let at = 0;
    all.forEach(([a, b], k) => {
      y.set(x.subarray(a, b), at);
      if (k) { const m = Math.min(n, b - a), from = all[k - 1][1]; for (let i = 0; i < m; i++) { const f = i / m; y[at + i] = y[at + i] * f + (x[from + i] ?? 0) * (1 - f); } }
      at += b - a;
    });
    return y;
  });
  return { l: out[0], r: out[1], body: size / rate };
}
// the place near b (up to `reach` seconds away) where the take looks most like it does at a: a loop from a to there has no bump. → { b, like } (like: 1 = the same)
export function seamNear({ l, r, rate }, a, b, reach) {
  const A = Math.round(a * rate), B = Math.round(b * rate), W = Math.round(0.009 * rate), R = Math.round(reach * rate), n = l.length, x = i => (i < 0 || i >= n ? 0 : l[i] + r[i]);
  const off = (p, hop) => { let d = 0, e = 1e-9; for (let k = -W; k <= W; k += hop) { const u = x(p + k), v = x(A + k); d += (u - v) * (u - v); e += u * u + v * v; } return d / e; };
  let best = B, least = Infinity;
  const look = (p, hop) => { if (p <= A + W || p > n) return; const o = off(p, hop) + 0.06 * Math.abs(p - B) / R; if (o < least) { least = o; best = p; } };
  for (let p = B - R; p <= B + R; p += 3) look(p, 5);
  const mid = best; least = Infinity; for (let p = mid - 4; p <= mid + 4; p++) look(p, 1);
  return { b: best / rate, like: 1 - off(best, 1) };
}

// ---------- the takes: shared by the device and the panel, which shows them before there is any sound ----------
class Book {
  constructor(opts, store) { this.opts = opts; this.store = store; this.recent = new Map(); this.slots = PLACES.map(() => ({ key: '', ids: [], parts: [], mix: null, body: 0, version: 0 })); this.sync(); }
  // read what opts name now (a rack was loaded, or something undone)
  sync() {
    this.slots.forEach((s, i) => {
      const ids = this.opts.takes?.[i] ?? [], key = ids.join();
      if (key === s.key) return;
      const have = new Map(s.ids.map((id, k) => [id, s.parts[k]]));
      Object.assign(s, { key, ids: [...ids], lost: false });
      if (!ids.length) { this.mix(s, []); return; }
      Promise.all(ids.map(id => have.get(id) ?? this.recent.get(id) ?? this.store.get(id))).then(all => {
        if (s.key !== key) return;
        if (!all[0]) { s.lost = true; this.mix(s, []); return; }
        this.mix(s, all.map((q, k) => q ?? { ...all[0], l: new Float32Array(all[0].l.length), r: new Float32Array(all[0].l.length), missing: ids[k] }));
      }).catch(() => { s.lost = true; });
    });
  }
  mix(s, parts) {
    s.parts = parts; s.version++; s.words = null;
    if (!parts.length) { s.mix = null; s.body = 0; return; }
    const [{ l, r, rate, body }, ...more] = parts, L = more.length ? l.slice() : l, R = more.length ? r.slice() : r;
    for (const q of more) for (let i = 0; i < L.length; i++) { L[i] += q.l[i] ?? 0; R[i] += q.r[i] ?? 0; }
    s.mix = { l: L, r: R, rate }; s.body = body;
    s.peaks = Float32Array.from({ length: 600 }, (_, k) => { let m = 0; for (let i = Math.floor(k / 600 * L.length), z = Math.floor((k + 1) / 600 * L.length); i < z; i += 2) m = Math.max(m, Math.abs(L[i]), Math.abs(R[i])); return m; });
  }
  write(i, ids) { const all = PLACES.map((_, k) => (k === i ? ids : this.opts.takes?.[k]) ?? null); if (all.some(Boolean)) this.opts.takes = all; else delete this.opts.takes; }
  // one more recording at place i: the take, or a layer. → was it stored?
  add(i, sample) {
    const s = this.slots[i], id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    s.ids = [...s.ids, id]; s.key = s.ids.join(); s.lost = false; this.write(i, s.ids);
    this.mix(s, [...s.parts, sample]);
    return this.store.put(id, sample).then(() => true, () => false);
  }
  // cut the take: keep = the stretches that stay, in seconds, joined up in this order. Its layers are cut along with it, so they still come off.
  // Nothing is lost: the old recordings stay until the page is loaded again, so undo has them
  // level: what is left is brought to the common level, if it is far from it
  cut(i, keep, level) {
    const t = this.slots[i], s = { ids: t.ids, parts: t.parts }, parts = s.parts.map(q => ({ ...q, ...cutUp(q, keep) }));
    if (!parts.length) return null;
    if (level) {
      this.mix(t, parts); const { l, r, rate } = t.mix, { top, loud } = loudness(frames(l, r, rate)), k = top > 0.0012 ? Math.min(0.15 / loud, 0.92 / peakOf(l, r), 30) : 1;
      if (k > 1.25 || k < 0.8) for (const q of parts) for (const x of [q.l, q.r]) for (let n = 0; n < x.length; n++) x[n] *= k;
    }
    const ids = parts.map((_, k) => (Date.now() + k).toString(36) + Math.random().toString(36).slice(2, 6));
    ids.forEach((id, k) => this.recent.set(id, parts[k])); s.ids.forEach((id, k) => this.recent.set(id, s.parts[k]));
    while (this.recent.size > 24) this.recent.delete(this.recent.keys().next().value);
    Object.assign(t, { ids, key: ids.join(), lost: false }); this.write(i, ids); this.mix(t, parts);
    return Promise.all(ids.map((id, k) => this.store.put(id, parts[k]))).then(() => true, () => false);
  }
  peel(i) { const s = this.slots[i]; if (s.ids.length < 2) return false; s.ids = s.ids.slice(0, -1); s.key = s.ids.join(); this.write(i, s.ids); this.mix(s, s.parts.slice(0, -1)); return true; }
  clear(i) { const s = this.slots[i]; if (!s.ids.length) return false; Object.assign(s, { ids: [], key: '', lost: false }); this.write(i, null); this.mix(s, []); return true; }
  pieces(i, { a, b }, how) {
    const s = this.slots[i];
    if (!how || !s.mix) return null;
    if (how === 1) { s.words ??= wordsIn(s.mix.l, s.mix.r, s.mix.rate); const all = s.words.filter(([x, y]) => (x + y) / 2 > a && (x + y) / 2 < b); return all.length ? all : [[a, b]]; }
    const n = +KEYS[how]; return Array.from({ length: n }, (_, k) => [a + (b - a) * k / n, a + (b - a) * (k + 1) / n]);
  }
}
const books = new WeakMap();
export function bookOf(opts, store) { if (!books.has(opts)) books.set(opts, new Book(opts, store)); return books.get(opts); }
