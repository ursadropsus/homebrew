// SAMPLER: records the music the rack is playing (the whole mix or one channel), then plays it
// back as notes and chords. Everything is built from short overlapping slices of the recording:
//   freeze      a cloud of slices around one spot: any moment becomes a pad
//   in time     slices follow the recording at its own speed: the pitch changes, the tempo doesn't
//   tape        the whole region loops, faster when higher, like a tape or an old sampler
//   once        the region plays one time
// Notes in by id, like the lead: noteOn(id, hz, at) / noteOff(id, at).
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { capture } from '../kit/samples.js';
import { SCALES, keyOf } from './melody.js';

export const BARS = { '1/2 bar': 8, '1 bar': 16, '2 bars': 32, '4 bars': 64 };
export const SIZES = { whole: 1, '1/2': 1 / 2, '1/4': 1 / 4, '1/8': 1 / 8, '1/16': 1 / 16, '1/32': 1 / 32 };
// chords: steps of the scale ('d') or semitones ('s'). New entries in these lists go at the END.
const CHORDS = {
  'one note': ['s', 0], octave: ['s', 0, 12], fifth: ['s', 0, 7],
  'scale chord': ['d', 0, 2, 4], 'scale chord +': ['d', 0, 2, 4, 6],
  major: ['s', 0, 4, 7], minor: ['s', 0, 3, 7], 'sus 4': ['s', 0, 5, 7], 'minor 7': ['s', 0, 3, 7, 10], 'major 7': ['s', 0, 4, 7, 11],
};
const MODES = ['freeze', 'in time', 'tape', 'once'];
const TAIL = 0.15;               // s recorded past the end, for crossfading the loop point
const MAX_VOICES = 12;
const midiHz = m => 440 * 2 ** ((m - 69) / 12);

export class Sampler extends Device {
  static type = 'sampler';
  static family = 'instrument';
  static params() {
    return [
      { id: 'from', label: 'record from', min: 0, max: 16, step: 1, default: 0, fmt: v => (v ? 'channel ' + v : 'whole mix') },
      { id: 'bars', label: 'how long', options: Object.keys(BARS), default: 2 },
      { id: 'mode', label: 'playback', options: MODES, default: 0 },
      { id: 'start', label: 'position', min: 0, max: 1, default: 0.25, fmt: fmt.pct },
      { id: 'size', label: 'slice', options: Object.keys(SIZES), default: 3 },
      { id: 'root', label: 'base note', min: 38, max: 72, step: 1, default: 57, fmt: v => fmt.note(midiHz(v)) },
      { id: 'chord', label: 'chord', options: Object.keys(CHORDS), default: 0 },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 1 },
      { id: 'oct', label: 'octave', min: -2, max: 2, step: 1, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'attack', label: 'attack', min: 0.003, max: 4, curve: 'log', default: 0.08, fmt: fmt.sec },
      { id: 'release', label: 'release', min: 0.03, max: 8, curve: 'log', default: 1.2, fmt: fmt.sec },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 0.75, fmt: fmt.pct },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'hold', label: 'hold', options: ['off', 'on'], default: 0 },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.lvl = this.gain(0);
    this.lp = this.biquad('lowpass', 12000, 0);
    this.lp.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.ins.notes = { kind: 'note', node: this };
    this.voices = [];
    this.held = [];              // [{ id, hz }], as on the lead
    this.state = 'empty';        // empty | waiting | recording | ready
    this.watch([p.tone, p.level]);
    this.unsubs.push(p.hold.on(v => { if (!v) this.letGo(); }));
    if (opts.sample) host.samples.get(opts.sample).then(s => s && this.use(s)).catch(() => {});
  }
  apply() {
    this.to(this.lvl.gain, this.p.level.value ** 2, 0.04);
    this.to(this.lp.frequency, 300 * 60 ** this.p.tone.value, 0.05);
  }

  // ---- recording ----
  async record() {
    if (this.take) { this.cancel(); return 'stopped'; }
    const src = this.host.sampleSource(this.p.from.value);
    if (!src) return 'no such channel';
    const len = BARS[this.p.bars.option] * 15 / this.host.tempo.value, at = this.host.nextBar();
    const take = (this.take = capture(this.ac, src, at, len + TAIL));
    this.clock = { at, len };
    this.state = 'recording';
    const root = this.host.sampleRoot(this.p.from.value);
    const { l, r } = await take.done;
    if (this.take !== take) return 'stopped';
    this.take = null;
    if (!this.level(l, r)) { this.state = this.buf ? 'ready' : 'empty'; return 'silent'; }
    this.p.root.set(root, 'capture');
    await this.keep({ l, r, rate: this.ac.sampleRate, body: len });
    return 'ok';
  }
  cancel() {
    this.take?.cancel();
    this.take = null;
    this.state = this.buf ? 'ready' : 'empty';
  }
  // a sound file instead of the rack (up to 30 s)
  async loadFile(bytes) {
    const b = await this.ac.decodeAudioData(bytes), n = Math.min(b.length, 30 * b.sampleRate);
    const l = b.getChannelData(0).slice(0, n), r = b.getChannelData(b.numberOfChannels > 1 ? 1 : 0).slice(0, n);
    if (n < b.sampleRate * 0.1) return 'too short';
    if (!this.level(l, r)) return 'silent';
    this.p.root.set(Math.round(69 + 12 * Math.log2(this.host.home() / 440)), 'capture');
    await this.keep({ l, r, rate: b.sampleRate, body: Math.max(0.05, n / b.sampleRate - (n > b.sampleRate ? TAIL : 0)) });
    return 'ok';
  }
  // bring a recording to a common level; false if there is nothing in it
  level(l, r) {
    let sum = 0, peak = 0;
    for (const x of [l, r]) for (let i = 0; i < x.length; i++) { sum += x[i] * x[i]; peak = Math.max(peak, Math.abs(x[i])); }
    const rms = Math.sqrt(sum / (2 * l.length));
    if (rms < 0.0005) return false;
    const g = Math.min(0.12 / rms, 0.95 / peak);
    for (const x of [l, r]) for (let i = 0; i < x.length; i++) x[i] *= g;
    return true;
  }
  async keep(s) {
    this.use(s);
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    try { await this.host.samples.put(id, s); this.opts.sample = id; } catch { this.host.say?.('sample', 'not saved: storage full', 2500); }
    this.host.changed();
  }
  use({ l, r, rate, body }) {
    const b = this.ac.createBuffer(2, l.length, rate);
    b.copyToChannel(l, 0); b.copyToChannel(r, 1);
    this.buf = b;
    this.body = body;
    this.state = 'ready';
    // outline for the screen
    this.peaks = Float32Array.from({ length: 256 }, (_, k) => {
      let m = 0;
      const a = Math.floor(k / 256 * body * rate), z = Math.floor((k + 1) / 256 * body * rate);
      for (let i = a; i < z; i += 4) m = Math.max(m, Math.abs(l[i] ?? 0));
      return m;
    });
  }

  // ---- notes ----
  chordOf(hz) {
    const [kind, ...steps] = CHORDS[this.p.chord.option];
    if (kind === 's') return steps.map(s => hz * 2 ** (s / 12));
    const K = keyOf(this.host.home(), this.p);       // which step of the scale is this note?
    let best = 0, miss = Infinity;
    for (let d = -21; d < 42; d++) { const e = Math.abs(Math.log2(K.degreeHz(d) / hz)); if (e < miss) { miss = e; best = d; } }
    return steps.map(s => K.degreeHz(best + s));
  }
  noteOn(id, hz, at = 0) {
    if (!this.host.running || !this.buf) return false;
    const t = Math.max(at, this.ac.currentTime + 0.003);
    // held notes give way to the next one; so does the same key played again
    for (const v of this.voices) if (!v.end && (v.id === id || (this.p.hold.value && !this.held.some(h => h.id === v.id)))) this.end(v, t);
    this.held = this.held.filter(h => h.id !== id);
    this.held.push({ id, hz });
    const notes = this.chordOf(hz);
    for (const f of notes) {
      const g = this.gain(0), a = this.p.attack.value;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(1 / Math.sqrt(notes.length), t + a);
      g.connect(this.lp);
      this.voices.push({ id, g, t0: t, next: t, rate: f / midiHz(this.p.root.value), srcs: new Set(), seen: 0 });
    }
    const live = this.voices.filter(v => !v.end);
    live.slice(0, Math.max(0, live.length - MAX_VOICES)).forEach(v => this.end(v, t, 0.08));
    this.tick(this.ac.currentTime, this.ac.currentTime + 0.15);
    return true;
  }
  noteOff(id, at = 0) {
    this.held = this.held.filter(h => h.id !== id);
    if (this.p.hold.value) return;
    for (const v of this.voices) if (v.id === id && !v.end) this.end(v, Math.max(at, this.ac.currentTime));
  }
  letGo() { for (const v of this.voices) if (!v.end && !this.held.some(h => h.id === v.id)) this.end(v, this.ac.currentTime); }
  allNotesOff() {
    this.held = [];
    if (this.take) this.cancel();
    for (const v of this.voices) if (!v.end) this.end(v, this.ac.currentTime, 0.1);
  }
  vibrato() {}
  end(v, t, release = this.p.release.value) {
    const g = v.g.gain;
    if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); }
    g.setTargetAtTime(0, t, release / 4);
    v.end = t + release * 1.6;
    for (const s of v.srcs) s.stop(v.end);
  }

  // ---- slices, scheduled a little ahead by the host's timer ----
  tick(now, until) {
    for (const v of this.voices) {
      while (v.next < until && !(v.end && v.next > v.end)) {
        if (v.next < now) v.next = now + 0.003;           // late: skip ahead, never bunch up
        v.next += this.slice(v, v.next);
      }
    }
    this.voices = this.voices.filter(v => { if (!v.end || now < v.end + 0.05) return true; v.g.disconnect(); return false; });
  }
  // plays one slice at t; returns the time until the next one
  slice(v, t) {
    const mode = this.p.mode.value, len = Math.max(0.03, this.body * SIZES[this.p.size.option]);
    const from = this.p.start.value * (this.body - len), total = this.buf.duration;
    if (mode < 2) {
      const dur = mode === 0 ? 0.26 : 0.12, span = dur * v.rate;
      const at = mode === 0 ? from + Math.random() * Math.max(0.02, len) : from + ((t - v.t0) % len);
      this.play(v, t, Math.max(0, Math.min(at, total - span)), dur, dur / 2, mode === 0 ? 0.62 : 1);
      return mode === 0 ? dur * (0.2 + Math.random() * 0.1) : dur / 2;
    }
    const dur = len / v.rate, x = Math.min(0.03, dur / 4, (TAIL * 0.9) / v.rate);
    this.play(v, t, from, dur + x, x, 1);
    return mode === 3 ? Infinity : dur;
  }
  play(v, t, offset, dur, fade, peak) {
    const s = this.ac.createBufferSource(), g = this.gain(0);
    s.buffer = this.buf;
    s.playbackRate.value = v.rate;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + fade);
    if (dur > fade * 2) g.gain.setValueAtTime(peak, t + dur - fade);
    g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(g).connect(v.g);
    s.start(t, offset);
    s.stop(t + dur);
    v.srcs.add(s);
    v.at = offset / this.body;                             // for the screen
    s.onended = () => { v.srcs.delete(s); g.disconnect(); };
  }
  dispose() { this.allNotesOff(); const v = this.voices; super.dispose(); v.forEach(x => x.g.disconnect()); }
}
