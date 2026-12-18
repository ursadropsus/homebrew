// SAMPLER: records the music the rack is playing (the whole mix or one channel), then plays it
// back as notes and chords. Everything is built from short overlapping slices of the recording:
//   freeze      a cloud of slices around one spot: any moment becomes a pad
//   in time     slices follow the recording at its own speed: the pitch changes, the tempo doesn't
//   tape        the whole region loops, faster when higher, like a tape or an old sampler
//   once        the region plays one time
// Notes in by id, like the lead: noteOn(id, hz, at) / noteOff(id, at).
import { fmt } from '../kit/params.js';
import { capture } from '../kit/samples.js';
import { SCALES } from './melody.js';
import { CHORDS } from './chords.js';
import { Voices } from './voices.js';

export const BARS = { '1/2 bar': 8, '1 bar': 16, '2 bars': 32, '4 bars': 64 };
export const SIZES = { whole: 1, '1/2': 1 / 2, '1/4': 1 / 4, '1/8': 1 / 8, '1/16': 1 / 16, '1/32': 1 / 32 };
// new entries in these lists go at the END
const MODES = ['freeze', 'in time', 'tape', 'once'];
const TAIL = 0.15;               // s recorded past the end, for crossfading the loop point
const midiHz = m => 440 * 2 ** ((m - 69) / 12);

export class Sampler extends Voices {
  static type = 'sampler';
  static params() {
    return [
      { id: 'from', label: 'record from', min: 0, max: 24, step: 1, default: 0, fmt: v => (v ? 'mixer row ' + v : 'whole mix') },
      { id: 'bars', label: 'how long', options: Object.keys(BARS), default: 2 },
      { id: 'mode', label: 'playback', options: MODES, default: 0 },
      { id: 'start', label: 'position', min: 0, max: 1, default: 0.25, fmt: fmt.pct },
      { id: 'size', label: 'slice', options: Object.keys(SIZES), mod: true, default: 3 },
      { id: 'root', label: 'base note', min: 38, max: 72, step: 1, default: 57, fmt: v => fmt.note(midiHz(v)) },
      { id: 'chord', label: 'chord', options: Object.keys(CHORDS), mod: true, default: 0 },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 1 },
      { id: 'oct', label: 'octave', min: -2, max: 2, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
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
    this.setup(this.lp);
    this.state = 'empty';        // empty | recording | ready
    this.watch([p.tone, p.level]);
    if (opts.sample) this.recall();
  }
  // bring back the recording named in opts (after loading a rack, or an undo)
  recall() {
    const id = this.opts.sample;
    if (!id) { this.allNotesOff(); this.buf = null; this.peaks = null; this.state = 'empty'; return; }
    this.host.samples.get(id).then(s => s && this.opts.sample === id && this.use(s)).catch(() => {});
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

  // ---- notes (see voices.js) ----
  canPlay() { return !!this.buf; }
  voice(hz, t) { return { next: t, rate: hz / midiHz(this.p.root.value), srcs: new Set() }; }
  allNotesOff() { if (this.take) this.cancel(); super.allNotesOff(); }

  // ---- slices, scheduled a little ahead by the host's timer ----
  tick(now, until) {
    for (const v of this.voices) {
      while (v.next < until && !(v.end && v.next > v.end)) {
        if (v.next < now) v.next = now + 0.003;           // late: skip ahead, never bunch up
        v.next += this.slice(v, v.next);
      }
    }
    super.tick(now);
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
}
