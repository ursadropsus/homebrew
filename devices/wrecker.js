// WRECKER by Dead Shift: destroys whatever runs through it, on the beat. The worklet 'hb-wreck' does all of it; here are its settings, the clock and the key that is held.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

// all three grow at the END. The worklet knows the ways by number
export const WAYS = ['press', 'shredder', 'meltdown'];
export const GROWS = { off: 0, '2 bars': 2, '4 bars': 4, '8 bars': 8, '16 bars': 16 };      // in so many bars from whole to DAMAGE, then whole again
export const LOOPS = { '1 bar': 16, '2 bars': 32, '4 bars': 64, never: 0 };      // after how many steps the pattern comes back
const pct = (id, label, value, more) => ({ id, label, min: 0, max: 1, default: value, fmt: fmt.pct, ...more });

export class Wrecker extends Device {
  static type = 'wreck';
  static family = 'effect';
  static params() {
    return [
      { id: 'on', label: 'wrecker', options: ['off', 'on'], default: 1 },
      { id: 'way', label: 'machine', options: WAYS, mod: true, default: 0 },
      pct('damage', 'damage', 0.75),
      { id: 'grow', label: 'builds over', options: Object.keys(GROWS), default: 2 },
      { id: 'loop', label: 'repeats after', options: Object.keys(LOOPS), default: 1 },
      { id: 'seed', label: 'pattern', min: 0, max: 99, step: 1, default: 0, fmt: v => String(Math.round(v)), mod: false },
      pct('often', 'often', 0.5), pct('dirt', 'dirt', 0.5), pct('own', 'noise', 0.7), pct('wide', 'wide', 0.5), pct('bass', 'spare bass', 0), pct('mix', 'mix', 1),
      { id: 'level', label: 'level', min: 0, max: 1.5, default: 1, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts); this.held = false; this.seen = { d: 0, u: 0, hits: 0, kind: 0, step: -1 };
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-wreck', { outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit', processorOptions: { set: this.knobs() } }));
    this.node.port.onmessage = e => { this.seen = e.data; }; this.ins.in = { kind: 'audio', node: this.node }; this.outs.out = { kind: 'audio', node: this.node }; this.watch();
  }
  knobs() { const { p } = this; return { ...Object.fromEntries(['on', 'way', 'damage', 'often', 'seed', 'dirt', 'own', 'wide', 'bass', 'mix', 'level'].map(k => [k, p[k].value])), grow: GROWS[p.grow.option], loop: LOOPS[p.loop.option] }; }
  apply() { this.node.port.postMessage({ set: this.knobs() }); }
  hold(on) { this.held = on; this.node.port.postMessage({ hold: on }); }
  // where the beat is: every other step, so SWING (which moves the odd ones) can't shake it
  step(s, t, dur) { if (s % 2 === 0) this.node.port.postMessage({ s, t, dur }); }
}
