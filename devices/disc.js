// DISC PLAYER: an old pocket disc player with a few whole tracks on it (devices/discs: the project author's own, all rights
// reserved, see the README there). It plays while the rack runs, one track after another, so creatures have something to eat
// while you leave the studio alone. SYNC plays it at the rack's tempo instead of its own: faster or slower, and higher or lower
// with it, like the pitch slider of a real one. Only the track that plays is decoded and kept (a decoded track is ~60 MB).
// A FILE OF ONE'S OWN (to sing a second layer over a friend, say) is one more place after the last track: `own` = it plays, opts.sample = where it is kept, opts.wants = its name.
// It plays once, at its own speed (nobody knows its tempo), then waits at its start until the rack is started again or a key is pressed; REPEAT ONE plays it round and round.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

// grows at the END: params store the index. bpm = its own tempo (measured), trim = to about -24 LUFS
// beat: where one of its beats is (s), where that is clear: with SYNC on that one falls on the rack's
export const TRACKS = [
  { file: 'send-it-up.mp3', title: 'Send It Up', bpm: 140, trim: 0.37, beat: 0.12 },
  { file: 'eternity.mp3', title: 'eternity', bpm: 120, trim: 0.4 },
  { file: '35-sixtet.mp3', title: '35 Sixtet', bpm: 88, trim: 0.3, beat: 0.578 },
  { file: 'newbirth.mp3', title: 'newbirth on the soft range', bpm: 146.2, trim: 0.32, beat: 0.383 },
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

// a file as a recording (kit/samples.js) → its id. Of a video only the sound is kept, so it can be far longer than in a VIDEO. Works before the first start. Throws with words to show
const LONGEST = 30 * 60, fresh = new Map();      // fresh: the last one, in case the browser had no room to keep it
export async function keepFile(file, samples, rate = 48000) {
  if (file.size > 2e9) throw new Error('larger than 2 GB: too much to read at once');
  let b; try { b = await new OfflineAudioContext(2, 1, rate).decodeAudioData(await file.arrayBuffer()); } catch { throw new Error('this browser finds no sound in it'); }
  if (b.duration > LONGEST) throw new Error('longer than half an hour');
  const l = b.getChannelData(0), s = { l, r: b.numberOfChannels > 1 ? b.getChannelData(1) : l, rate: b.sampleRate, body: b.duration }, id = 'disc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  fresh.clear(); fresh.set(id, s); let kept = true; try { await samples.put(id, s); } catch { kept = false; }
  return { id, kept, seconds: b.duration };
}
// about as loud as the tracks: by its loud parts, since a singer rests a lot. The file itself stays as it is
export function trimOf({ l, r, rate }) {
  const n = Math.round(rate * 0.4), parts = []; let top = 1e-6;
  for (let a = 0; a < l.length; a += n) { let e = 0; const z = Math.min(l.length, a + n); for (let i = a; i < z; i++) { e += l[i] * l[i] + r[i] * r[i]; top = Math.max(top, Math.abs(l[i]), Math.abs(r[i])); } parts.push(e / 2 / (z - a)); }
  const most = Math.max(...parts), loud = parts.filter(e => e > most / 100), rms = Math.sqrt(loud.reduce((a, e) => a + e, 0) / (loud.length || 1));
  return Math.min(8, 0.9 / top, 0.06 / (rms || 1));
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
      { id: 'own', label: 'plays', options: ['the disc', 'your file'], mod: false, default: 0 },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.lvl = this.gain(0);
    this.lp = this.biquad('lowpass', 20000, -3.01);
    this.lp.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.src = null; this.buf = null; this.at = this.needle;      // at: where in the track it is (s), kept while stopped
    this.loading = false;
    this.watch([p.level, p.tone]);
    this.unsubs.push(p.on.on(v => { this.done = false; if (!v) this.halt(0.15); }), p.own.on(() => this.recall()),
      p.track.on((v, _, source) => { if (source !== 'next') this.at = this.needle; this.halt(0.08); this.fetch(); this.apply(); }),
      p.sync.on(v => { if (v && this.song.beat != null) this.halt(0.03); this.speed(); }), host.tempo.on(() => this.speed()));
    this.fetch();
  }
  // opts.needle: on the track opts.side the needle is dropped there (s) instead of at the start, for a rack that wants a certain passage; it then begins on a bar line, again too
  get needle() { return !this.mine && this.opts.side === this.p.track.value ? this.opts.needle || 0 : 0; }
  get mine() { return !!this.p.own.value && !!this.opts.sample; }
  get song() { return this.mine ? { title: this.opts.wants ?? 'your file', bpm: 0, trim: this.trim ?? 0 } : TRACKS[this.p.track.value] ?? TRACKS[0]; }
  // something else is in it now: another file, or an undo
  recall() { this.halt(0.08); this.at = 0; this.done = false; this.fetch(); this.apply(); }
  fetch() {
    const i = this.p.track.value, ask = this.ask = {}, now = f => b => { if (this.ask === ask) f(b); }, { sample } = this.opts;
    this.buf = null; this.loading = true; this.failed = false;
    (this.mine ? Promise.resolve(fresh.get(sample) ?? this.host.samples.get(sample)).then(s => {
      if (!s) throw new Error('gone'); if (this.ask !== ask) return null;
      const b = this.ac.createBuffer(2, s.l.length, s.rate); b.copyToChannel(s.l, 0); b.copyToChannel(s.r, 1); this.trim = trimOf(s); this.apply(); return b;
    }) : load(this.ac, i)).then(now(b => { this.buf = b; this.loading = false; }), now(() => { this.loading = false; this.failed = true; }));
  }
  apply() {
    this.to(this.lvl.gain, this.p.level.value * this.song.trim, 0.04);
    this.to(this.lp.frequency, 200 * 100 ** this.p.tone.value, 0.05);
  }
  // how fast it plays: 1, or the rack's tempo over the track's (taken half or double, whichever is nearest)
  get rate() {
    if (!this.p.sync.value || this.mine) return 1;
    const t = this.host.tempo.value, b = this.song.bpm, own = [b / 2, b, b * 2].reduce((a, x) => (Math.abs(Math.log(t / x)) < Math.abs(Math.log(t / a)) ? x : a));
    return Math.min(2, Math.max(0.5, t / own));
  }
  speed(r = this.rate) {
    const { src } = this;
    if (!src) return;
    const now = this.ac.currentTime;
    src.off = this.where(now); src.zero = now; src.rate = r;
    src.s.playbackRate.setTargetAtTime(r, now, 0.03);
  }
  // seconds into the track now
  where(now = this.ac.currentTime) { return this.src ? Math.min(this.buf?.duration ?? 0, this.src.off + Math.max(0, now - this.src.zero) * this.src.rate) : this.at; }

  // starts on a beat once the track is there; a track that ends hands over to the next
  step(s, t) {
    if (this.src && s % 4 === 0) this.steer(t);
    if (!this.buf || !this.p.on.value || this.src || this.done || s % (this.needle && this.at === this.needle ? 16 : 4)) return;
    this.play(t, this.onBeat(this.at, s));
  }
  // a finger on the edge of the disc: after a change of tempo it runs a hair faster or slower until its beats are on the rack's again
  steer(t) {
    const { src } = this, { beat, bpm } = this.song; if (!this.p.sync.value || this.mine || beat == null || t < src.zero) return;
    const n = (this.where(t) - beat) * bpm / 60, late = (Math.round(n) - n) * 60 / bpm, r = this.rate * (1 + (Math.abs(late) < 0.004 ? 0 : Math.max(-0.04, Math.min(0.04, late))));
    if (Math.abs(r - src.rate) > 1e-5) this.speed(r);
  }
  // the nearest place that is a beat of the track, so that whatever keeps time with the rack keeps time with it
  onBeat(at, s = 0) {
    const { beat, bpm } = this.song; if (!this.p.sync.value || beat == null) return at;
    const one = 60 / bpm, { needle } = this;
    if (needle) { const n = Math.round((at - needle) / one), off = (((s / 4 - n) % 4) + 4) % 4; return Math.max(beat, needle + (n + (off > 2 ? off - 4 : off)) * one); }      // and its bars on the rack's bars
    return beat + Math.max(0, Math.round((at - beat) / one)) * one;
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
    const { p } = this, n = TRACKS.length, i = p.track.value, o = p.order.value;
    if (this.mine) {
      this.at = 0; if (!this.skipping) { this.done = o !== 1; return; }      // its end: again, or wait
      p.track.set(dir > 0 ? 0 : n - 1, 'next'); p.own.set(0, 'next'); return;
    }
    if (this.skipping && this.opts.sample && o !== 2 && i === (dir > 0 ? n - 1 : 0)) { p.own.set(1, 'next'); return; }
    const to = o === 1 && dir === 1 && !this.skipping ? i : o === 2 ? (i + 1 + Math.floor(Math.random() * (n - 1))) % n : (i + dir + n) % n;
    this.at = to === i ? this.needle : 0;
    if (to === i) return;          // the same again: step() starts it on the next beat
    this.p.track.set(to, 'next');
  }
  // the keys: back to the start of this track (or the one before, near its start), or on to the next
  skip(dir) {
    const done = this.done; this.done = false; if (done && dir < 0) return;
    if (dir < 0 && this.where() > (this.mine ? 0.5 : 3)) { this.halt(0.05); this.at = 0; return; }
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
  allNotesOff() { this.halt(0.15); this.done = false; }
  dispose() { this.halt(0.05); super.dispose(); }
}
