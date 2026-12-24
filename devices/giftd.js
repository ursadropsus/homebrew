// SNOW GLOBE: it remembers the last eight seconds of what goes through it. Shaken, they whirl up as flakes of sound, thin out and come down; whatever lands rings like ice, on a note of the chord.
// Shaken by hand (devices/bodies/giftd.js), by EVERY on the beat, or by a note. The sound is kit/worklets/giftd.js; it says how much is in the air, and the picture shows that.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { SCALES } from './melody.js';

export const EVERY = { 'by hand': 0, '1 bar': 16, '2 bars': 32, '4 bars': 64, '8 bars': 128, '16 bars': 256 };      // grows at the END
const STEPS = Object.values(EVERY), mod12 = x => ((x % 12) + 12) % 12;

export class SnowGlobe extends Device {
  static type = 'giftd';
  static family = 'instrument';
  static passes = true;                     // sound goes in as well; with nothing in it only the ice rings
  static worklets = ['giftd'];
  static beats(i) { return i.p.every.value > 0; }
  static params() {
    const pct = (id, label, v) => ({ id, label, min: 0, max: 1, default: v, fmt: fmt.pct });
    return [
      { id: 'on', label: 'on', options: ['off', 'on'], default: 1 },
      { ...pct('mix', 'mix', 0.5), fmt: v => (v < 0.02 ? 'no snow' : v > 0.98 ? 'only snow' : fmt.pct(v)) },
      { ...pct('always', 'falls', 0.15), fmt: v => (v < 0.02 ? 'only when shaken' : fmt.pct(v)) },
      { id: 'settle', label: 'settle', min: 1, max: 24, default: 7, curve: 'log', fmt: v => `${v < 10 ? v.toFixed(1) : Math.round(v)} s` },
      { ...pct('flake', 'flake', 0.4), fmt: v => (v < 0.05 ? 'dust' : v > 0.95 ? 'large' : fmt.pct(v)) },
      pct('up', 'octave', 0.45), pct('ice', 'ice', 0.5), pct('far', 'far', 0.35),
      { id: 'every', label: 'itself', options: Object.keys(EVERY), default: 0 },
      { id: 'time', label: 'beat', options: ['anywhen', 'on the beat'], default: 1 },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-giftd', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { set: this.knobs(), tones: this.tonesAt(0) } }));
    this.ins.in = { kind: 'audio', node: this.gain(1) }; this.ins.in.node.connect(this.node); this.outs.out = { kind: 'audio', node: this.node };
    this.seen = { e: 0, lv: 0, inn: 0 }; this.lands = []; this.shaken = null; this.told = '';
    this.node.port.onmessage = ({ data: m }) => { this.seen = m; for (const l of m.land) this.host.noted?.(this.id, true, l[0]); this.lands.push(...m.land); if (this.lands.length > 60) this.lands.splice(0, 30); };
    this.watch();
  }
  knobs() { return Object.fromEntries(['on', 'mix', 'always', 'settle', 'flake', 'up', 'ice', 'far', 'time'].map(k => [k, this.p[k].value])); }
  say(m) { this.node.port.postMessage(m); }
  apply() { if (!this.node || this.due) return; this.due = true; queueMicrotask(() => { this.due = false; this.say({ set: this.knobs() }); }); }
  // what ice may ring on: the chord, and the notes of the scale that sit well on it, two and three octaves up
  tonesAt(s) {
    const { host } = this, home = host.home(), chord = host.running ? host.chordFor?.(this.id, s)?.chord : null, scale = SCALES[host.harmony?.(this.id)?.option] ?? SCALES['minor pent'];
    const low = (chord ?? scale.filter(x => [0, 2, 3, 4, 7, 9].includes(x))).map(mod12), add = chord ? scale.map(mod12).filter(x => !low.includes(x) && low.every(y => ![1, 11].includes(mod12(x - y)))).slice(0, 1) : [];
    let base = home; while (base < 700) base *= 2; while (base >= 1400) base /= 2;
    return [...new Set([...low, ...low, ...add])].flatMap(x => [base * 2 ** (x / 12), base * 2 ** (x / 12 + 1)]).filter(hz => hz < 4200);
  }
  step(s, t, dur) {
    queueMicrotask(() => {      // after everybody said which chord comes now
      if (this.gone) return; const tones = this.tonesAt(s), text = tones.map(Math.round).join(); if (text !== this.told) { this.told = text; this.say({ tones }); }
      if (s % 4 === 0) this.say({ grid: { t, dur } });
      const each = STEPS[this.p.every.value]; if (each && s % each === 0 && s > 0 && this.p.on.value) this.shake(0.9, t, true);
    });
  }
  // by: 0..1 how hard. itself: not by hand, so the picture has to move
  shake(by, t = 0, itself = false) { if (!this.p.on.value) return; this.say({ shake: by, t }); if (itself) this.shaken = { t, by }; this.host.struck?.('hat', t || this.ac.currentTime, this.id); }
  allNotesOff() { this.say('hush'); this.lands.length = 0; }
  dispose() { this.gone = true; super.dispose(); }
}
