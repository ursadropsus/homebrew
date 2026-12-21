// DISC PLAYER: an old pocket disc player with a few whole tracks on it (devices/discs: the project author's own, all rights
// reserved, see the README there). It plays while the rack runs, one track after another, so creatures have something to eat
// while you leave the studio alone. SYNC plays it at the rack's tempo instead of its own: faster or slower, and higher or lower
// with it, like the pitch slider of a real one. Only the track that plays is decoded and kept (a decoded track is ~60 MB).
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

// grows at the END: params store the index. bpm = its own tempo (measured), trim = to about -24 LUFS
export const TRACKS = [
  { file: 'send-it-up.mp3', title: 'Send It Up', bpm: 140, trim: 0.37 },
  { file: 'eternity.mp3', title: 'eternity', bpm: 120, trim: 0.4 },
  { file: '35-sixtet.mp3', title: '35 Sixtet', bpm: 88, trim: 0.3 },
  { file: 'newbirth.mp3', title: 'newbirth on the soft range', bpm: 146.5, trim: 0.32 },
];
export const ORDERS = ['in order', 'repeat one', 'shuffle'];

// decoded tracks, shared by every player: the one asked for last is kept, older ones are let go
const decoded = new Map();
function load(ac, i) {
  if (!decoded.has(i)) {
    decoded.set(i, fetch(new URL(`discs/${TRACKS[i].file}`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)));
    decoded.get(i).catch(() => decoded.delete(i));
  }
  for (const k of [...decoded.keys()]) if (k !== i && decoded.size > 2) decoded.delete(k);
  return decoded.get(i);
}

export class Disc extends Device {
  static type = 'disc';
  static family = 'instrument';
  static params() {
    return [
      { id: 'on', label: 'play', options: ['stop', 'play'], default: 1 },
      { id: 'track', label: 'track', options: TRACKS.map(t => t.title), default: 0 },
      { id: 'order', label: 'order', options: ORDERS, default: 0 },
      { id: 'sync', label: 'sync', options: ['own speed', 'rack tempo'], default: 0 },
      { id: 'level', label: 'level', min: 0, max: 1.25, default: 0.8, fmt: fmt.pct },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 1, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.lvl = this.gain(0);
    this.lp = this.biquad('lowpass', 20000, -3.01);
    this.lp.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.src = null; this.buf = null; this.at = 0;      // at: where in the track it is (s), kept while stopped
    this.loading = false;
    this.watch([p.level, p.tone]);
    this.unsubs.push(p.on.on(v => { if (!v) this.halt(0.15); }),
      p.track.on((v, _, source) => { if (source !== 'next') this.at = 0; this.halt(0.08); this.fetch(); this.apply(); }),
      p.sync.on(() => this.speed()), host.tempo.on(() => this.speed()));
    this.fetch();
  }
  get song() { return TRACKS[this.p.track.value] ?? TRACKS[0]; }
  fetch() {
    const i = this.p.track.value;
    this.buf = null; this.loading = true;
    load(this.ac, i).then(b => { if (this.p.track.value !== i) return; this.buf = b; this.loading = false; }).catch(() => { this.loading = false; this.failed = i; });
  }
  apply() {
    this.to(this.lvl.gain, this.p.level.value * this.song.trim, 0.04);
    this.to(this.lp.frequency, 200 * 100 ** this.p.tone.value, 0.05);
  }
  // how fast it plays: 1, or the rack's tempo over the track's (taken half or double, whichever is nearest)
  get rate() {
    if (!this.p.sync.value) return 1;
    const t = this.host.tempo.value, b = this.song.bpm, own = [b / 2, b, b * 2].reduce((a, x) => (Math.abs(Math.log(t / x)) < Math.abs(Math.log(t / a)) ? x : a));
    return Math.min(2, Math.max(0.5, t / own));
  }
  speed() {
    const { src } = this;
    if (!src) return;
    const now = this.ac.currentTime, r = this.rate;
    src.off = this.where(now); src.zero = now; src.rate = r;
    src.s.playbackRate.setTargetAtTime(r, now, 0.03);
  }
  // seconds into the track now
  where(now = this.ac.currentTime) { return this.src ? Math.min(this.buf?.duration ?? 0, this.src.off + Math.max(0, now - this.src.zero) * this.src.rate) : this.at; }

  // starts on a beat once the track is there; a track that ends hands over to the next
  step(s, t) {
    if (!this.buf || !this.p.on.value || this.src || s % 4) return;
    this.play(t, this.at);
  }
  play(t, offset) {
    const s = this.ac.createBufferSource(), g = this.gain(0), rate = this.rate;
    s.buffer = this.buf; s.playbackRate.value = rate;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.04);
    s.connect(g).connect(this.lp);
    s.start(t, Math.min(offset, this.buf.duration - 0.05));
    const src = this.src = { s, g, zero: t, off: offset, rate };
    s.onended = () => { g.disconnect(); if (this.src === src) { this.src = null; this.next(); } };
  }
  // the next track by ORDER, from its start
  next(dir = 1) {
    const n = TRACKS.length, i = this.p.track.value, o = this.p.order.value;
    const to = o === 1 && dir === 1 && !this.skipping ? i : o === 2 ? (i + 1 + Math.floor(Math.random() * (n - 1))) % n : (i + dir + n) % n;
    this.at = 0;
    if (to === i) return;          // the same again: step() starts it on the next beat
    this.p.track.set(to, 'next');
  }
  // the keys: back to the start of this track (or the one before, near its start), or on to the next
  skip(dir) {
    if (dir < 0 && this.where() > 3) { this.halt(0.05); this.at = 0; return; }
    this.halt(0.05); this.skipping = true; this.next(dir); this.skipping = false;
  }
  halt(fade = 0.1, t = this.ac.currentTime) {
    const { src } = this;
    if (!src) return;
    this.at = this.where(t); this.src = null;
    src.g.gain.cancelScheduledValues(t); src.g.gain.setValueAtTime(src.g.gain.value, t); src.g.gain.linearRampToValueAtTime(0, t + fade);
    src.s.onended = () => src.g.disconnect();
    try { src.s.stop(t + fade + 0.01); } catch {}
  }
  allNotesOff() { this.halt(0.15); }
  dispose() { this.halt(0.05); super.dispose(); }
}
