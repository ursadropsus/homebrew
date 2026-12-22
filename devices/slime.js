// SLIME: a creature and an effect (docs/creatures.md). The sound goes through a blob of goo under a bell jar: hits shake it,
// lows weigh it down, and its shape is the vowel the sound comes out with. It eats hits and lows, and makes SLIME points.
// The sound is the worklet's (kit/worklets/slime.js); it also says how the blob moves, and the picture shows exactly that.
//   opts: { seed } (how this one looks: colour and eyes; set when it's added)
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { Taste, Belly, SPECIES } from './creature.js';
import { Tickle, pitchOf } from './tickle.js';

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
    this.watch();
  }
  // the till's tasting calls this about 40 times a second while it is fed
  feel(dt) { this.ear.getFloatTimeDomainData(this.wave); this.tickle.feel(this.taste.level > 0.03 ? pitchOf(this.wave, this.ac.sampleRate) : null, dt); }
  apply() {
    const { p } = this, P = this.node.parameters;
    this.to(P.get('mix'), p.on.value ? p.mix.value : 0, 0.05);
    for (const k of ['size', 'goo', 'wobble']) this.to(P.get(k), p[k].value, 0.08);
  }
}
