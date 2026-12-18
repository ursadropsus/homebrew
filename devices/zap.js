// MULTI-FX (type 'zap'): an effect slot. Loads one effect from the library (fx.js): insert effects
// crossfade at equal power, parallel ones add on top of the dry signal.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { FxSlot, FX, FX_NAMES, FX_LABELS } from './fx.js';

export class Zap extends Device {
  static type = 'zap';
  static family = 'effect';
  static params({ n = 1, type = 'phaser', mix = 0.4 } = {}) {
    return [
      { id: 'on', label: `fx ${n}`, options: ['off', 'on'], default: 0 },
      { id: 'type', label: `effect ${n}`, options: FX_NAMES, fmt: v => FX_LABELS[FX_NAMES[v]] ?? FX_NAMES[v], default: FX_NAMES.indexOf(type),
        detail() { return `${this.option} · ${FX[this.option][1]}`; } },
      { id: 'mix', label: 'mix', min: 0, max: 1, default: mix, fmt: fmt.pct },
      { id: 'motion', label: 'speed', min: 0, max: 1, default: 0.3, fmt: fmt.pct },
      { id: 'tone', label: 'tone', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    const input = this.gain(1), output = this.gain(1);
    this.slot = new FxSlot(host, input, output);
    this.ins.in = { kind: 'audio', node: input };
    this.outs.out = { kind: 'audio', node: output };
    this.watch();
  }
  apply() {
    const { p } = this;
    this.slot.update(p.on.value, p.type.option, p.mix.value, p.motion.value, p.tone.value);
  }
  dispose() { super.dispose(); this.slot.update(0, null, 0, 0, 0); }
  tick(now) { this.slot.control(now); }
}
