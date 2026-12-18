// TEXTURE (type 'sprout'): a texture layer. Loads one texture from the library (textures.js); textures
// play in the host's key (host.textureHz / host.textureScale).
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { Layer, LIBRARY, TEXTURE_NAMES, TEXTURE_LABELS } from './textures.js';

export class Sprout extends Device {
  static type = 'sprout';
  static family = 'instrument';
  static params({ n = 1, tex = 'glass', motion = 0.35 } = {}) {
    return [
      { id: 'on', label: `layer ${n}`, options: ['off', 'on'], default: 0 },
      { id: 'tex', label: `texture ${n}`, options: TEXTURE_NAMES, fmt: v => TEXTURE_LABELS[TEXTURE_NAMES[v]] ?? TEXTURE_NAMES[v], default: TEXTURE_NAMES.indexOf(tex),
        detail() { return `${this.option} · ${LIBRARY[this.option][1]}`; } },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'motion', label: 'motion', min: 0, max: 1, default: motion, fmt: fmt.pct },
      { id: 'tone', label: 'tone', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    const out = this.gain(1);
    this.layer = new Layer(host, out);
    this.meter = this.layer.meter;
    this.outs.out = { kind: 'audio', node: out };
    this.watch();
  }
  apply() {
    const { p } = this;
    this.layer.update(p.on.value, p.tex.option, p.level.value, p.motion.value, p.tone.value);
  }
  dispose() { super.dispose(); this.layer.update(0, null, 0, 0, 0); }
  tick(now, horizon) { this.layer.tick(now, horizon); }
}
