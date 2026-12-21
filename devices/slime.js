// SLIME: a creature and an effect (docs/creatures.md). The sound goes through a blob of goo under a bell jar: hits shake it,
// lows weigh it down, and its shape is the vowel the sound comes out with. It eats hits and lows, and makes SLIME points.
// The sound is the worklet's (kit/worklets/slime.js); it also says how the blob moves, and the picture shows exactly that.
//   opts: { seed } (how this one looks: colour and eyes; set when it's added)
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { Taste, Belly, SPECIES } from './creature.js';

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
    // how the blob moves: [squash, speed, kick, vowel, time], newest last
    this.blob = { x: 0, v: 0, kick: 0, vowel: 1.3, at: 0 };
    this.node.port.onmessage = ({ data: [x, v, kick, vowel, at] }) => { Object.assign(this.blob, { x, v, vowel, at }); if (kick) this.blob.kick = Math.max(this.blob.kick, kick); };
    this.watch();
  }
  apply() {
    const { p } = this, P = this.node.parameters;
    this.to(P.get('mix'), p.on.value ? p.mix.value : 0, 0.05);
    for (const k of ['size', 'goo', 'wobble']) this.to(P.get(k), p[k].value, 0.08);
  }
}
