// FIREFLIES: a creature that listens and moves knobs (docs/creatures.md). A swarm in a lantern: each fly flashes at its own pace,
// a little apart from the others. A steady beat in what it hears pulls them into step, one by one, until the whole swarm flashes
// together on the beat; without one they drift apart again. Like the LFO it has four cables:
//   1 GLOW (how much light there is), 2 TOGETHER (how much in step they are), 3 HEIGHT (where the swarm hangs, -1..1),
//   4 FLASH (a short pulse each time most of them flash at once).
// Fed by a maker of dark things (`turned` in creature.js) the flies go out one after the other and come back black: `shade` is how far
// that has got, `share` how many have turned. GLOW turns with them: it is high between the flashes and dips on them.
// It eats a steady beat and high sounds, and makes LIGHT points. Its IN works like VOLUME FOLLOWER's (opts.hears + from).
import { fmt } from '../kit/params.js';
import { Mover } from './lfo.js';
import { Taste, Belly, SPECIES } from './creature.js';

export const EVERY = { 'every beat': 1, 'every 2 beats': 2, 'every bar': 4, 'every 1/2 beat': 0.5 };      // grows at the END
export const MOST = 24;                                     // flies at most
const TAU = Math.PI * 2;

// what its four outputs are, named on the knob that sets how far each moves
export const OUTS = ['glow', 'together', 'height', 'flash'];

export class Fireflies extends Mover {
  static type = 'fireflies';
  static creature = SPECIES.fireflies;
  static params() {
    return [
      { id: 'on', label: 'fireflies', options: ['off', 'on'], default: 1 },
      { id: 'from', label: 'listens to', min: 0, max: 24, step: 1, default: 0, fmt: v => (v ? 'channel ' + v : 'nothing') },
      { id: 'pull', label: 'pull', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'every', label: 'how often', options: Object.keys(EVERY), default: 0 },
      { id: 'count', label: 'flies', min: 4, max: MOST, step: 1, default: 14, fmt: v => v + ' flies' },
      ...this.amounts().map((a, i) => ({ ...a, label: OUTS[i] })),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.taste = new Taste(this.ac);
    this.belly = new Belly(SPECIES.fireflies.diet, SPECIES.fireflies.kind);
    // each fly: where it is in its own cycle (0..1, it flashes at 0) and how much faster or slower than the others it goes
    let h = 1 + Math.round((opts.seed ?? 0) * 1000);
    const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822519) + 1013904223 | 0) >>> 0) / 4294967296;
    this.flies = Array.from({ length: MOST }, () => { const own = 1 + (rnd() - 0.5) * 0.22; return { phase: rnd(), own, speed: own, glow: 0, dark: 0 }; });
    this.turned = false; this.shade = 0; this.share = 0;      // turned: dark food is plugged in (the till says so)
    this.together = 0; this.glow = 0; this.flash = 0; this.height = 0; this.last = null; this.wasUp = false;
  }
  // how many flashes a second, when in step with the rack
  rate() { return this.host.tempo.value / 60 / EVERY[this.p.every.option]; }
  // brightness of a fly at this place of its cycle: on quickly, off a little slower, about a sixth of a second in all
  static shine(phase, rate) {
    const d = phase > 0.5 ? phase - 1 : phase, w = Math.min(0.2, 0.09 * rate);
    return d < 0 ? Math.exp(-((d / (w * 0.35)) ** 2)) : Math.exp(-((d / w) ** 2));
  }
  advance(now, pos) {
    const dt = Math.min(0.1, now - (this.last ?? now)); this.last = now;
    if (!dt) return;
    const n = this.p.count.value, rate = this.rate(), fed = this.belly.fed, beat = this.taste.pulse;
    // where the rack's beat is in a flash's cycle: what they are pulled towards
    const target = (pos / 4 / EVERY[this.p.every.option]) % 1;
    let cx = 0, cy = 0;
    for (let i = 0; i < n; i++) { cx += Math.cos(this.flies[i].phase * TAU); cy += Math.sin(this.flies[i].phase * TAU); }
    const mean = Math.atan2(cy, cx) / TAU, order = Math.hypot(cx, cy) / n;
    // pulled by the beat (only when they hear one and are awake), and a little by each other
    const learn = this.p.pull.value * beat * fed, toBeat = this.p.pull.value * 1.2 * beat * fed, toSwarm = 0.12 * fed * (0.3 + this.p.pull.value);
    // they turn only while the dark can be heard, and wait in its silences; back in the light they recover faster
    if (this.turned) { if (this.taste.level > 0.06) this.shade = Math.min(1, this.shade + dt / 14); } else this.shade = Math.max(0, this.shade - dt / 6);
    let glow = 0, lit = 0, dark = 0;
    for (let i = 0; i < n; i++) {
      const f = this.flies[i], awake = 0.35 + 0.65 * fed;
      // hearing a beat, each slowly takes on its tempo; without one it goes back to its own
      f.speed += ((learn > 0.05 ? 1 : f.own) - f.speed) * (1 - Math.exp(-dt * (learn > 0.05 ? 0.12 * learn : 0.05)));
      let d = rate * f.speed * awake;
      d += toBeat * Math.sin(TAU * (target - f.phase)) / TAU * rate * 2;
      d += toSwarm * Math.sin(TAU * (mean - f.phase)) / TAU * rate;
      f.phase = (((f.phase + d * dt) % 1) + 1) % 1;
      f.glow = Fireflies.shine(f.phase, rate) * (0.15 + 0.85 * fed);
      f.dark += ((this.shade * n > i ? 1 : 0) - f.dark) * (1 - Math.exp(-dt * 2.5)); dark += f.dark;
      glow += f.glow; if (f.glow > 0.5) lit++;
    }
    this.together += (order - this.together) * (1 - Math.exp(-dt * 3));
    this.glow = Math.min(1, glow / Math.max(1, n * 0.45));
    this.share = !this.shade && dark < 0.01 * n ? 0 : dark / n;
    // FLASH: most of them light up at once
    const up = lit >= n * 0.6;
    if (up && !this.wasUp) this.flash = 1;
    this.wasUp = up;
    this.flash *= Math.exp(-dt * 7);
    // the swarm rises the more it is in step, and sinks as it falls asleep
    this.height += ((this.together * 1.4 - 0.4) * (0.3 + 0.7 * fed) - (1 - fed) * 0.5 - this.height) * (1 - Math.exp(-dt * 0.6));
    this.value = this.out(0);
  }
  out(slot) { return [this.glow + (1 - 2 * this.glow) * this.share, this.together, Math.max(-1, Math.min(1, this.height)), this.flash][slot] ?? 0; }
  reach(d, slot) { return slot === 2 ? [Math.abs(d), Math.abs(d)] : d > 0 ? [0, d] : [-d, 0]; }
  allNotesOff() { this.flash = 0; }
}
