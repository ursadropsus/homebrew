// DRUMS: a drum machine with six drums and four beats (A to D) of 16 steps, played by the host's clock.
// The sounds are in drumkit.js; a drum can also play a hit out of a beat that was grabbed from another sound (GRAB).
// A beat is two params per drum: which steps play (a 16-bit mask, bit 0 = step 1), and how (`Feel`: the low 16 bits
// are hard hits, the high 16 soft ones). Beat A keeps the ids from when there was only one.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { capture, level } from '../kit/samples.js';
import { findHits, clearest } from '../kit/hits.js';
import { SOUNDS, SOUND_NAMES, KITS } from './drumkit.js';

export { KITS, SOUND_NAMES };
export const STEPS = 16;
export const TRACKS = ['kick', 'snare', 'clap', 'hat', 'open', 'tom'];
export const TRACK_LABELS = ['kick', 'snare', 'clap', 'hi-hat', 'open hat', 'tom'];
export const BEATS = ['A', 'B', 'C', 'D'];
export const stepsId = (track, beat) => track + (beat ? BEATS[beat] : '');
export const feelId = (track, beat) => stepsId(track, beat) + 'Feel';
export const ALL_STEPS = BEATS.flatMap((_, b) => TRACKS.map(t => stepsId(t, b)));
export const maskOf = s => [...s.replace(/ /g, '')].reduce((m, ch, i) => (ch === 'x' ? m | (1 << i) : m), 0);
export const maskText = m => Array.from({ length: STEPS }, (_, i) => ((m >> i) & 1 ? 'x' : '.')).join('');
const START = ['x... .... ..x. ....', '.... x... .... x...', '.... .... .... ....', 'x.x. x.x. x.x. x.x.', '.... .... .... ..x.', '.... .... .... ....'].map(maskOf);
const FEEL = 2 ** 32 - 1, GRABBED = SOUND_NAMES.indexOf('grabbed');
// how a step is played: 0 as it comes, 1 hard, 2 soft
export const feelOf = (feel, i) => ((feel >>> i) & 1 ? 1 : (feel >>> (i + STEPS)) & 1 ? 2 : 0);
export const withFeel = (feel, i, how) => ((feel & ~((1 << i) | (1 << (i + STEPS)))) | (how === 1 ? 1 << i : how === 2 ? 1 << (i + STEPS) : 0)) >>> 0;
// which beat plays in which bar; new ones go at the END
export const ORDERS = { 'one beat': null, 'A B': [0, 1], 'A A A B': [0, 0, 0, 1], 'A B A C': [0, 1, 0, 2], 'A A B B': [0, 0, 1, 1], 'A B C D': [0, 1, 2, 3], random: 'random' };

// a random but sensible beat: chance of a hit per step, per drum. → [{ steps, feel }]
export function randomBeat() {
  const r = Math.random, busy = 0.5 + r() * 0.9;
  const roll = f => { let m = 0; for (let i = 0; i < STEPS; i++) if (r() < f(i)) m |= 1 << i; return m; };
  const eighths = r() < 0.6, beat = [
    roll(i => (i === 0 ? 1 : i === 8 ? 0.6 : i % 2 ? 0.04 : 0.17 * busy)),
    roll(i => (i === 4 || i === 12 ? 0.92 : i % 2 ? 0.05 * busy : 0.02)),
    roll(i => (i === 12 ? 0.3 : 0.015)),
    roll(i => (i % 4 === 0 ? 0.75 : i % 2 === 0 ? 0.85 : eighths ? 0.06 : 0.55 * busy)),
    roll(i => (i % 4 === 2 ? 0.13 * busy : 0)),
    roll(i => (i > 9 ? 0.13 * busy : 0.02)),
  ].map(steps => ({ steps, feel: 0 }));
  // the one and the backbeat land hard; quiet snares in between give it a roll
  beat[0].feel = withFeel(0, 0, 1);
  for (let i = 0; i < STEPS; i++) {
    if (i === 4 || i === 12) beat[1].feel = withFeel(beat[1].feel, i, 1);
    else if (i % 2 && r() < 0.16 * busy) { beat[1].steps |= 1 << i; beat[1].feel = withFeel(beat[1].feel, i, 2); }
    if (i % 2) beat[3].feel = withFeel(beat[3].feel, i, 2);
  }
  return beat;
}

const semis = v => (v > 0 ? '+' : '') + v + ' st', limit = k => Float32Array.from({ length: 4097 }, (_, i) => k((i / 2048 - 1) * 8));
const SOFT = limit(x => Math.tanh(x) * 0.95), PLAIN = limit(x => x);

export class Drums extends Device {
  static type = 'drums';
  static family = 'instrument';
  static params() {
    return [
      { id: 'on', label: 'drums', options: ['off', 'on'], default: 1 },
      { id: 'kit', label: 'kit', options: Object.keys(KITS), default: 0 },
      { id: 'tune', label: 'pitch', min: -12, max: 12, step: 1, mod: true, bipolar: true, default: 0, fmt: semis },
      { id: 'decay', label: 'length', min: 0.3, max: 2.5, curve: 'log', default: 1, fmt: fmt.pct },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'punch', label: 'punch', min: 0, max: 1, default: 0, fmt: fmt.pct },
      { id: 'pump', label: 'pump', min: 0, max: 1, default: 0, fmt: fmt.pct },
      { id: 'which', label: 'beat', options: BEATS, mod: true, default: 0 },
      { id: 'order', label: 'order', options: Object.keys(ORDERS), default: 0 },
      { id: 'from', label: 'grab from', min: 0, max: 24, step: 1, default: 0, fmt: v => (v ? 'mixer row ' + v : 'whole mix') },
      ...TRACKS.flatMap((t, i) => { const name = TRACK_LABELS[i]; return [
        { id: t + 'Sound', label: name + ' sound', options: SOUND_NAMES, mod: true, default: 0 },
        { id: t + 'Hit', label: name + ' grabbed hit', min: 1, max: 32, step: 1, mod: true, default: 1 },
        { id: t + 'Pitch', label: name + ' pitch', min: -24, max: 24, step: 1, mod: true, bipolar: true, default: 0, fmt: semis },
        { id: t + 'Length', label: name + ' length', min: 0.2, max: 4, curve: 'log', default: 1, fmt: fmt.pct },
        { id: t + 'Level', label: name + ' level', min: 0, max: 1.5, default: 1, fmt: fmt.pct },
      ]; }),
      ...BEATS.flatMap((b, n) => TRACKS.flatMap((t, i) => [
        { id: stepsId(t, n), label: `${TRACK_LABELS[i]} ${b}`, min: 0, max: 2 ** STEPS - 1, step: 1, default: n ? 0 : START[i], fmt: maskText },
        { id: feelId(t, n), label: `${TRACK_LABELS[i]} ${b} feel`, min: 0, max: FEEL, step: 1, mod: false, default: 0 },
      ])),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    const ac = this.ac, shaper = curve => { const w = ac.createWaveShaper(); w.curve = curve; w.oversample = '4x'; return w; };
    this.lvl = this.gain(0);
    this.lp = this.biquad('lowpass', 12000, 0.5);
    // each drum: its own volume, with a way in through a soft limit for the thick layers
    this.rows = TRACKS.map(() => {
      const into = this.gain(1), hot = this.gain(1 / 8), soft = shaper(SOFT);
      hot.connect(soft).connect(into).connect(this.lp);
      return { into, hot };
    });
    // PUNCH: more lows and bite, pushed into a soft limit. Both ways go through a shaper, so they stay exactly in step
    const low = this.biquad('lowshelf', 110), mud = this.biquad('peaking', 380, 0.8), bite = this.biquad('peaking', 3600, 0.7), clean = this.gain(1 / 8);
    this.eq = [[low, 6], [mud, -3], [bite, 4]];
    this.push = this.gain(1 / 8); this.wet = this.gain(0); this.dry = this.gain(1);
    this.lp.connect(clean).connect(shaper(PLAIN)).connect(this.dry).connect(this.lvl);
    this.lp.connect(low).connect(mud).connect(bite).connect(this.push).connect(shaper(SOFT)).connect(this.wet).connect(this.lvl);
    this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const x = this.noise.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.bars = new Map();              // bar → the beat it plays
    this.state = 'ready';               // ready | listening
    this.grabbed = null;                // { buf, hits }
    this.watch([p.tone, p.level, p.punch, ...TRACKS.map(t => p[t + 'Level'])]);
    this.recall();
  }
  apply() {
    const { p } = this, k = p.punch.value, wet = Math.min(1, k * 4), g = 1 + 3.5 * k;
    this.to(this.lvl.gain, p.level.value ** 2 * 1.1, 0.04);
    this.to(this.lp.frequency, 1500 * 12 ** p.tone.value, 0.05);
    this.rows.forEach((r, i) => this.to(r.into.gain, p[TRACKS[i] + 'Level'].value ** 2, 0.03));
    for (const [f, dB] of this.eq) this.to(f.gain, dB * Math.min(1, k * 1.5), 0.05);
    this.to(this.push.gain, g / 8, 0.05);
    // at full level it comes out as loud as it went in; everything quieter is pulled up
    this.to(this.wet.gain, wet * 0.9 / Math.tanh(0.9 * g) / 0.95, 0.05);
    this.to(this.dry.gain, 1 - wet, 0.05);
  }

  // ---------- the beats ----------
  has(beat) { return TRACKS.some(t => this.p[stepsId(t, beat)].value); }
  // which beat a bar plays; it changes only where a bar starts
  beatOf(bar) {
    const order = ORDERS[this.p.order.option];
    if (!order) return this.p.which.value;
    if (order !== 'random') return order[bar % order.length];
    const full = BEATS.map((_, b) => b).filter(b => this.has(b));
    return full[Math.floor(Math.random() * full.length)] ?? this.p.which.value;
  }
  // the beat that is heard at step s
  heard(s) { return this.bars.get(Math.floor(s / STEPS)) ?? this.p.which.value; }
  // the host's clock calls this once per 16th note, a little ahead of time
  step(s, t, dur) {
    if (!this.p.on.value) return;
    const i = s % STEPS, bar = Math.floor(s / STEPS);
    if (i === 0 || !this.bars.has(bar)) {
      this.bars.set(bar, this.beatOf(bar));
      if (this.bars.size > 4) this.bars.delete(this.bars.keys().next().value);
    }
    if (this.quiet) return;                                 // someone is tapping a beat
    const beat = this.bars.get(bar);
    TRACKS.forEach((tr, n) => {
      if (!((this.p[stepsId(tr, beat)].value >> i) & 1)) return;
      const how = feelOf(this.p[feelId(tr, beat)].value, i);
      this.hit(n, t, how === 1 ? 1.3 : how === 2 ? 0.34 + Math.random() * 0.08 : i % 4 === 0 ? 1 : 0.72 + Math.random() * 0.12, dur);
    });
  }
  allNotesOff() { this.bars.clear(); if (this.take) this.cancel(); }

  // ---------- sounds ----------
  env(t, peak, len, { hot = false, rise = 0.0015 } = {}) {           // a percussive envelope into this drum
    const g = this.gain(0), row = this.rows[this.now];
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + rise);
    g.gain.setTargetAtTime(0, t + rise, len / 4);
    g.connect(hot ? row.hot : row.into);
    this.made.push(g);
    return g;
  }
  tone(t, f0, f1, sweep, peak, len, { type = 'sine', ...how } = {}) {
    const o = this.ac.createOscillator(), g = this.env(t, peak, len, how);
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.setTargetAtTime(f1, t, sweep);
    o.connect(g);
    o.start(t); o.stop(t + len * 2 + 0.05);
    o.onended = () => g.disconnect();
  }
  tones(t, pitches, peak, len, type, [kind, f]) {           // several steady tones through one filter: metal
    const g = this.env(t, peak, len), filter = this.biquad(kind, f, 0.9);
    filter.connect(g);
    pitches.forEach((hz, i) => {
      const o = this.ac.createOscillator();
      o.type = type; o.frequency.value = hz;
      o.connect(filter); o.start(t); o.stop(t + len * 2 + 0.05);
      if (!i) o.onended = () => g.disconnect();
    });
  }
  burst(t, type, f, q, peak, len, how) {
    const s = this.ac.createBufferSource(), g = this.env(t, peak, len, how), long = len * 2 + 0.05 + (how?.rise ?? 0);
    s.buffer = this.noise; s.loop = long > 0.55;
    s.connect(this.biquad(type, f, q)).connect(g);
    s.start(t, Math.random() * 0.4); s.stop(t + long);
    s.onended = () => g.disconnect();
  }
  // a hit out of the grabbed beat
  cut(t, n, { v, r, len }) {
    const { buf, hits } = this.grabbed ?? {}, h = hits?.[Math.min(hits.length, n) - 1];
    if (!h) return;
    const s = this.ac.createBufferSource(), g = this.gain(0), long = Math.max(0.03, Math.min(Math.min(h.len, 0.5) * len, buf.duration - h.at) / r);
    s.buffer = buf; s.playbackRate.value = r;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(h.gain * v, t + 0.001);
    g.gain.setValueAtTime(h.gain * v, t + long * 0.7);
    g.gain.linearRampToValueAtTime(0, t + long);
    s.connect(g).connect(this.rows[this.now].into);
    s.start(t, h.at); s.stop(t + long + 0.01);
    s.onended = () => g.disconnect();
    this.made.push(g);
  }
  // the sound a drum plays now
  soundOf(track) { const n = this.p[TRACKS[track] + 'Sound'].value; return n ? SOUND_NAMES[n] : KITS[this.p.kit.option][track]; }
  hit(track, t = this.ac.currentTime + 0.005, v = 1, dur = 15 / this.host.tempo.value) {
    const tr = TRACKS[track], { p } = this, name = this.soundOf(track);
    this.host.struck?.(tr, t, this.id);
    if (tr === 'kick' && p.pump.value) this.host.duck?.(this.id, t, p.pump.value * Math.min(1, v), dur);
    this.now = track; this.made = [];
    const how = { v, r: 2 ** ((p.tune.value + p[tr + 'Pitch'].value) / 12), len: p.decay.value * p[tr + 'Length'].value, home: this.host.home() };
    if (tr === 'hat') for (const g of this.choke ?? []) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.008); }      // a closed hat cuts the open one
    if (name === 'grabbed') this.cut(t, p[tr + 'Hit'].value, how); else SOUNDS[name](this, t, how);
    if (tr === 'hat') this.choke = null;
    if (tr === 'open') this.choke = this.made;
  }

  // ---------- grabbing a beat: one bar of another sound, cut into its hits ----------
  // from a VIDEO the clip itself is read, so it takes no time; anything else is recorded for one bar.
  async grab() {
    if (this.take) { this.cancel(); return 'stopped'; }
    const { host, ac } = this, dur = 15 / host.tempo.value, video = host.inst?.get(this.opts.hears?.[0]), clip = video?.type === 'video' && video.dev?.clip;
    let got;
    if (clip) {
      if (clip.silent) return 'silent';
      got = this.fromClip(video.dev, dur);
    } else {
      const src = host.sampleSource(this.p.from.value);
      if (!src) return 'no such row';
      const at = host.nextBar(), take = (this.take = capture(ac, src, at, STEPS * dur + 0.35));
      this.clock = { at, len: STEPS * dur };
      this.state = 'listening';
      const { l, r } = await take.done;
      if (this.take !== take) return 'stopped';
      this.take = null; this.state = 'ready';
      got = { l, r, rate: ac.sampleRate, dur, steps: STEPS, first: 0 };
    }
    const { l, r, rate, dur: step, steps, first } = got;
    if (!level(l, r)) return 'silent';
    const body = steps * step, hits = findHits(l, r, rate, body - step / 2);
    if (!hits.length) return 'no hits';
    const sample = { l, r, rate, body, hits }, id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    this.use(sample);
    this.write(hits, step, steps, first);
    try { await host.samples.put(id, sample); this.opts.sample = id; } catch { host.say?.('beat', 'not saved: storage full', 2500); }
    host.changed();
    return 'ok';
  }
  // one bar of a VIDEO's loop, as fast as it plays now
  fromClip(dev, dur) {
    const { clip } = dev, reg = dev.region(), speed = Math.abs(reg.speed) > 0.05 ? Math.abs(reg.speed) : 1, long = (reg.b - reg.a) / speed;
    let step = dur, steps = STEPS;
    if (reg.beats) steps = Math.min(STEPS, Math.max(1, Math.round(reg.beats * 4)));
    else if (reg.tight) {                                  // a loop set by hand: as many steps as fit the rack's tempo best
      const n = [4, 8, 16, 32, 64].reduce((a, b) => (Math.abs(Math.log(long / b / dur)) < Math.abs(Math.log(long / a / dur)) ? b : a));
      step = long / n; steps = Math.min(STEPS, n);
    }
    const rate = Math.round(Math.min(96000, Math.max(8000, clip.rate * speed))), a = Math.round(reg.a * clip.rate), n = Math.round((steps * step + 0.35) * rate);
    const part = x => { const y = new Float32Array(n); y.set(x.subarray(a, a + n)); return y; };
    return { l: part(clip.l), r: part(clip.r), rate, dur: step, steps, first: reg.beats ? (((Math.round(reg.from * 4) % STEPS) + STEPS) % STEPS) : 0 };
  }
  cancel() { this.take?.cancel(); this.take = null; this.state = 'ready'; }
  use({ l, r, rate, body, hits }) {
    const buf = this.ac.createBuffer(2, l.length, rate);
    buf.copyToChannel(l, 0); buf.copyToChannel(r, 1);
    for (const h of hits) {                                // all hits come out about as loud as the built sounds
      let top = 0;
      for (let i = Math.round(h.at * rate), z = Math.min(l.length, i + Math.round(Math.min(h.len, 0.2) * rate)); i < z; i++) top = Math.max(top, Math.abs(l[i]), Math.abs(r[i]));
      h.gain = Math.min(12, 0.85 / (top || 1));
    }
    this.grabbed = { buf, hits, body };
  }
  recall() {
    const id = this.opts.sample;
    if (!id) { this.grabbed = null; return; }
    this.host.samples?.get(id).then(s => s && this.opts.sample === id && this.use(s)).catch(() => {});
  }
  // the rhythm goes into the first empty beat (else the one you see), the clearest hits onto kick, snare and hi-hat
  write(hits, step, steps, first) {
    const { p } = this, empty = BEATS.findIndex((_, b) => !this.has(b)), beat = empty < 0 ? p.which.base : empty, best = clearest(hits);
    const masks = Object.fromEntries(TRACKS.map(t => [t, 0])), feels = { ...masks };
    for (const h of hits) for (const k of h.kinds) {
      for (let i = Math.round(h.at / step) % steps; i < STEPS; i += steps) {
        const s = (i + first) % STEPS;
        masks[k] |= 1 << s;
        feels[k] = withFeel(feels[k], s, h[{ kick: 'low', snare: 'mid', hat: 'high' }[k]] < 0.4 ? 2 : 0);
      }
    }
    for (const t of TRACKS) { p[stepsId(t, beat)].set(masks[t], 'grab'); p[feelId(t, beat)].set(feels[t], 'grab'); }
    for (const [k, i] of Object.entries(best)) { p[k + 'Sound'].set(GRABBED, 'grab'); p[k + 'Hit'].set(i + 1, 'grab'); }
    p.which.set(beat, 'grab');
    this.got = { beat, hits: hits.length };
  }
  dispose() { this.cancel(); super.dispose(); }
}
