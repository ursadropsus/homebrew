// POLYP: a creature that sings (docs/creatures.md). A fleshy thing in a specimen tube with a few mouths on stalks. Fed long notes
// and warm middle sounds, it wakes, and now and then a mouth opens and hums a note of the chord that's playing: soft, slow,
// with a little vibrato once it has settled. It eats long notes and the middle, and makes WARMTH points.
// Its IN works like VOLUME FOLLOWER's (opts.hears + from); its OUT is a sound like any other. Notes are scheduled on the
// rack's clock (step), in the scale that is heard (host.harmony), never two mouths on one note.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { SCALES, keyOf } from './melody.js';
import { Taste, Belly, SPECIES } from './creature.js';

export const MOUTHS = 4;
const OCTAVES = [-2, -1, 0, 1];

export class Polyp extends Device {
  static type = 'polyp';
  static family = 'instrument';
  static creature = SPECIES.polyp;
  static params() {
    return [
      { id: 'on', label: 'polyp', options: ['off', 'on'], default: 1 },
      { id: 'from', label: 'listens to', min: 0, max: 24, step: 1, default: 0, fmt: v => (v ? 'channel ' + v : 'nothing') },
      { id: 'level', label: 'level', min: 0, max: 1.25, default: 0.8, fmt: fmt.pct },
      { id: 'mouths', label: 'mouths', min: 1, max: MOUTHS, step: 1, default: 3, fmt: v => v + (v === 1 ? ' mouth' : ' mouths') },
      { id: 'often', label: 'how often', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'oct', label: 'octave', options: OCTAVES.map(o => (o > 0 ? '+' : '') + o), default: 1 },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 1 },
      { id: 'open', label: 'open', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.bus = this.gain(0);
    this.outs.out = { kind: 'audio', node: this.bus };
    this.taste = new Taste(this.ac);
    this.belly = new Belly(SPECIES.polyp.diet, SPECIES.polyp.kind);
    // what each mouth is doing: { hz, start, end, voice } or null; the picture reads open(i)
    this.mouths = Array(MOUTHS).fill(null);
    this.watch([p.level, p.on]);
  }
  apply() { this.to(this.bus.gain, this.p.on.value ? this.p.level.value * 0.5 : 0, 0.1); }
  // how far mouth i is open now, 0..1
  open(i, now = this.ac.currentTime) {
    const m = this.mouths[i];
    if (!m || now < m.start) return 0;
    if (now < m.start + 0.45) return (now - m.start) / 0.45;
    if (now < m.end) return 1;
    return Math.max(0, 1 - (now - m.end) / 1.4);
  }
  // the notes it may sing: the chord tones of the scale that's heard (root, third, fifth, and the seventh now and then)
  notes() {
    const scale = this.host.harmony(this.id), s = SCALES[scale.option] ?? SCALES['minor pent'];
    const key = keyOf(this.host.home(), { oct: { value: OCTAVES[this.p.oct.value] }, scale: { option: SCALES[scale.option] ? scale.option : 'minor pent' } });
    const tones = s.map((st, i) => [st, i]).filter(([st]) => [0, 3, 4, 7].includes(st) || (Math.random() < 0.25 && [10, 11].includes(st))).map(([, i]) => i);
    return tones.flatMap(d => [d, d + s.length]).map(d => key.degreeHz(d));
  }
  step(s, t, dur) {
    if (!this.p.on.value || s % 4) return;
    const fed = this.belly.fed, n = this.p.mouths.value;
    for (let i = 0; i < MOUTHS; i++) if (this.mouths[i] && t > this.mouths[i].end + 1.6) this.mouths[i] = null;
    // on a beat, now and then: more often the better fed and the higher HOW OFTEN is
    if (fed < 0.12 || Math.random() > this.p.often.value * fed * (s % 16 ? 0.25 : 0.7)) return;
    const free = [...Array(n).keys()].filter(i => !this.mouths[i]);
    if (!free.length) return;
    const taken = this.mouths.filter(Boolean).map(m => m.hz), choice = this.notes().filter(hz => !taken.some(h => Math.abs(Math.log2(h / hz)) < 0.02));
    if (!choice.length) return;
    const hz = choice[Math.floor(Math.random() * choice.length)], i = free[Math.floor(Math.random() * free.length)];
    // long notes it hears make it hold its own longer: 2 to 8 beats
    const beats = 2 + Math.round(6 * Math.min(1, this.taste.held * 1.3) * Math.random() + 1);
    this.sing(i, hz, t, t + beats * 4 * dur);
  }
  // one mouth: two soft saws a hair apart and a sine below, through a mouth that opens from "mm" to "ah"
  sing(i, hz, start, end) {
    const ac = this.ac, open = this.p.open.value, g = ac.createGain(), lp = this.biquad('lowpass', 300, 3), formant = this.biquad('peaking', 850 + 400 * open, 2.5), pan = ac.createStereoPanner();
    formant.gain.value = 6;
    pan.pan.value = [-0.5, 0.5, -0.2, 0.2][i];
    const oscs = [[-6, 'sawtooth', 0.32], [6, 'sawtooth', 0.32], [0, 'sine', 0.5]].map(([cents, type, v]) => {
      const o = ac.createOscillator(), og = ac.createGain();
      o.type = type; o.frequency.value = type === 'sine' ? hz / 2 : hz; o.detune.value = cents; og.gain.value = v;
      o.connect(og).connect(lp); return o;
    });
    // vibrato that comes in once the note has settled
    const vib = ac.createOscillator(), depth = ac.createGain();
    vib.frequency.value = 4.6 + Math.random() * 0.8; depth.gain.setValueAtTime(0, start); depth.gain.linearRampToValueAtTime(14, start + 1.2);
    vib.connect(depth); oscs.forEach(o => depth.connect(o.detune));
    lp.connect(formant).connect(g).connect(pan).connect(this.bus);
    const peak = 0.22, stop = end + 1.6;
    g.gain.setValueAtTime(0, start); g.gain.linearRampToValueAtTime(peak, start + 0.45); g.gain.setValueAtTime(peak, end); g.gain.setTargetAtTime(0, end, 0.4);
    lp.frequency.setValueAtTime(260, start); lp.frequency.setTargetAtTime(500 + 1600 * open, start, 0.25); lp.frequency.setTargetAtTime(260, end, 0.4);
    for (const o of [...oscs, vib]) { o.start(start); o.stop(stop); }
    oscs[0].onended = () => { g.disconnect(); pan.disconnect(); };
    this.mouths[i] = { hz, start, end, nodes: [...oscs, vib], g };
    this.host.noted?.(this.id, true, start);
  }
  allNotesOff() {
    const now = this.ac.currentTime;
    for (const m of this.mouths) if (m && m.end > now) { m.end = now; m.g.gain.cancelScheduledValues(now); m.g.gain.setTargetAtTime(0, now, 0.15); for (const o of m.nodes) try { o.stop(now + 0.8); } catch {} }
  }
  dispose() { this.allNotesOff(); super.dispose(); }
}
