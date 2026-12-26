// SLIME: a creature and an effect (docs/creatures.md). The sound goes through a blob of goo under a bell jar: hits shake it,
// lows weigh it down, and its shape is the vowel the sound comes out with. It eats hits and lows, and makes SLIME points.
// The sound is the worklet's (kit/worklets/slime.js); it also says how the blob moves, and the picture shows exactly that.
// SUGAR (sugars.js, sugar.js): a cube turns its setting up (moon, iron, burnt..., one per sugar). They are settings, so codes and files carry them; after 32 bars (`left`, counted in 16ths while the rack runs) the last four fade
// and they are 0 again, unless KEEP is on. `rush` = it earns twice the points, never kept.
//   opts: { seed } (how this one looks: colour and eyes; set when it's added)
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { Taste, Belly, SPECIES } from './creature.js';
import { Tickle, pitchOf } from './tickle.js';
import { SUGARS, LASTS, FADES } from './sugars.js';
import { SCALES } from './melody.js';

const SWEET = ['moon', 'iron', 'pink', 'street', 'burnt', 'sea', 'violet', 'steppe'];      // new ones go at the END
const listener = ac => { const a = ac.createAnalyser(); a.fftSize = 4096; return a; };

export class Slime extends Device {
  static type = 'slime';
  static family = 'effect';
  static creature = SPECIES.slime;
  static params() {
    return [
      { id: 'on', label: 'slime', options: ['off', 'on'], default: 1 },
      { id: 'mix', label: 'amount', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'size', label: 'size', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'goo', label: 'goo', min: 0, max: 1, default: 0.45, fmt: fmt.pct },
      { id: 'wobble', label: 'wobble', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'keep', label: 'keep', options: ['off', 'on'], default: 0, mod: false },
      ...SWEET.map(id => ({ id, label: `${id === 'street' ? 'plain' : id} sugar`, min: 0, max: 1, default: 0, fmt: fmt.pct, mod: false })),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    const inp = this.gain(1);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-slime', { outputChannelCount: [2] }));
    inp.connect(this.node);
    this.ins.in = { kind: 'audio', node: inp };
    this.outs.out = { kind: 'audio', node: this.node };
    this.taste = new Taste(this.ac);
    inp.connect(this.taste.node);
    this.belly = new Belly(SPECIES.slime.diet, SPECIES.slime.kind);
    // its spot (tickle.js): a stroke over it shakes the goo a little, so it is heard as well as seen, and an EARGASM a lot
    this.tickle = new Tickle(opts.seed ?? 0);
    this.ear = listener(this.ac); inp.connect(this.ear); this.wave = new Float32Array(4096);
    this.tickle.onStroke = (shiver, excited) => { if (excited > 0.15) this.node.port.postMessage({ shake: 0.05 + 0.22 * excited * shiver }); };
    this.tickle.onBliss = () => { [0, 0.34, 0.7, 1.1, 1.6, 2.2].forEach((t, i) => setTimeout(() => this.node.port.postMessage({ shake: 0.8 * 0.78 ** i }), t * 1000)); };
    // how the blob moves: [squash, speed, kick, vowel, time], newest last
    this.blob = { x: 0, v: 0, kick: 0, vowel: 1.3, at: 0 };
    this.node.port.onmessage = ({ data: [x, v, kick, vowel, at] }) => { Object.assign(this.blob, { x, v, vowel, at }); if (kick) this.blob.kick = Math.max(this.blob.kick, kick); };
    this.left = this.rush = 0; this.ate = null;      // ate: the last bite, for the picture
    const more = () => { if (this.sweet && !this.left) this.left = LASTS; }; more(); for (const k of SWEET) this.unsubs.push(p[k].on(more));
    this.watch();
  }
  get sweet() { return SWEET.some(k => this.p[k].value > 0); }
  // how much of it is still felt: 1, and down to 0 over the last bars
  get felt() { return this.p.keep.value ? 1 : Math.min(1, this.left / FADES); }
  // a cube (a mix, sugars.js). Another one adds to what is there
  eat(mix) {
    const { p } = this;
    if (!p.keep.value && this.left < FADES) { const f = this.felt; for (const k of SWEET) p[k].set(p[k].base * f, 'ui'); }      // it had nearly worn off: only what was left counts
    for (const [i, much] of mix) { const { sound } = SUGARS[i]; if (sound) p[sound].set(p[sound].base + much, 'ui'); }
    this.left = this.rush = LASTS; this.ate = { t: performance.now(), mix }; this.belly.full = 0; this.apply();
    [0, 0.9, 1.25].forEach((t, i) => setTimeout(() => this.node.port.postMessage({ shake: [0.35, 0.7, 0.4][i] }), t * 1000));      // it gulps
  }
  step(s, t, dur) {
    if (this.rush) this.rush--;
    if (!this.sweet) return;
    if (!this.p.keep.value && this.left && --this.left <= FADES) { if (this.left) this.apply(); else { this.left = 1; for (const k of SWEET) this.p[k].set(0, 'quiet'); this.left = 0; } }
    if (s % 4) return;
    this.node.port.postMessage({ clock: { s, t, dur } });      // little ones, waves and hooves keep time with the rack
    // what rings and squeaks is in tune with what plays
    const { host } = this, told = host.chordFor?.(this.id, s)?.chord, own = SCALES[host.harmony?.(this.id)?.option] ?? [0, 3, 7, 10], root = told ? ((told[0] % 12) + 12) % 12 : 0, up = told ? [...new Set(told.map(x => (((x - told[0]) % 12) + 12) % 12))] : own.includes(3) || !own.includes(4) ? [0, 3, 7, 10] : [0, 4, 7];
    const tune = { hz: host.home() / 2 * 2 ** ((root > 7 ? root - 12 : root) / 12), third: 2 ** ((up.includes(4) ? 4 : 3) / 12), notes: [0, 1, 2, 3].map(i => 2 ** ((up[i] ?? up[i - up.length] + 12) / 12)) }, text = JSON.stringify(tune);
    if (text !== this.tuned) { this.tuned = text; this.node.port.postMessage({ tune }); }
  }
  // the till's tasting calls this about 40 times a second while it is fed
  feel(dt) { this.ear.getFloatTimeDomainData(this.wave); this.tickle.feel(this.taste.level > 0.03 ? pitchOf(this.wave, this.ac.sampleRate) : null, dt); }
  apply() {
    const { p } = this, P = this.node.parameters;
    this.to(P.get('mix'), p.on.value ? p.mix.value : 0, 0.05);
    for (const k of ['size', 'goo', 'wobble']) this.to(P.get(k), p[k].value, 0.08);
    for (const k of SWEET) this.to(P.get(k), p[k].value * this.felt, 0.5);      // it takes hold over about a bar
  }
}
