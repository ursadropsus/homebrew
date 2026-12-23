// VOLUME FOLLOWER: moves knobs by how loud something is. Cables like the LFO's. It only listens.
import { fmt } from '../kit/params.js';
import { Mover } from './lfo.js';

export class Follower extends Mover {
  static type = 'follow';
  static params() {
    return [
      { id: 'on', label: 'follower', options: ['off', 'on'], default: 1 },
      { id: 'from', label: 'listens to', min: 0, max: 24, step: 1, default: 0, fmt: v => (v ? 'channel ' + v : 'whole mix') },
      { id: 'sens', label: 'sensitivity', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'rise', label: 'rise', min: 0.005, max: 2, curve: 'log', default: 0.02, fmt: fmt.sec },
      { id: 'fall', label: 'fall', min: 0.02, max: 5, curve: 'log', default: 0.25, fmt: fmt.sec },
      ...this.amounts(),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.buf = new Float32Array(512);
    this.last = null;
  }
  allNotesOff() { this.value = 0; }
  advance(now) {
    const tap = this.host.listen(this.p.from.value, this.opts), dt = Math.min(0.25, now - (this.last ?? now));
    this.last = now;
    let loud = 0;
    if (tap) {
      tap.getFloatTimeDomainData(this.buf);
      let s = 0;
      for (const x of this.buf) s += x * x;
      const db = 10 * Math.log10(s / this.buf.length + 1e-9), floor = -28 - 34 * this.p.sens.value;
      loud = Math.min(1, Math.max(0, (db - floor) / 26));          // a 26 dB window above the floor
    }
    const tc = loud > this.value ? this.p.rise.value : this.p.fall.value;
    this.value += (loud - this.value) * (1 - Math.exp(-dt / (tc / 2)));
  }
  reach(d) { return d > 0 ? [0, d] : [-d, 0]; }                    // one way, like the envelope
}
