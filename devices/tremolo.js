// TREMOLO: turns the volume up and down, in time with the rack or at its own speed. Needs the 'hb-trem' worklet (it keeps to the beat by the sample).
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

// one turn, in 16th notes; both lists grow at the END. The worklet knows the shapes by number
export const TURNS = { '1/16': 1, '1/8 triplet': 4 / 3, '1/8': 2, '1/8 dotted': 3, '1/4': 4, '1/2': 8, '1 bar': 16, '2 bars': 32 };
export const SHAPES = ['smooth', 'chopped', 'falling', 'rising', 'heartbeat', 'random'];

export class Tremolo extends Device {
  static type = 'trem';
  static family = 'effect';
  static params() {
    return [
      { id: 'on', label: 'tremolo', options: ['off', 'on'], default: 1 },
      { id: 'sync', label: 'in time', options: ['off', 'on'], default: 1 },
      { id: 'rate', label: 'speed', min: 0.1, max: 20, curve: 'log', default: 5, fmt: v => v.toFixed(v < 1 ? 2 : 1) + ' Hz' },
      { id: 'time', label: 'one turn', options: Object.keys(TURNS), mod: true, default: 2 },
      { id: 'depth', label: 'depth', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
      { id: 'shape', label: 'shape', options: SHAPES, mod: true, default: 0 },
      { id: 'width', label: 'left / right', min: 0, max: 1, default: 0, fmt: fmt.pct },
      { id: 'keep', label: 'keep bass', min: 0, max: 1, default: 0, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-trem', { outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit' }));
    this.seen = { l: 1, r: 1, turn: 0 };
    this.node.port.onmessage = e => { this.seen = e.data; };
    this.ins.in = { kind: 'audio', node: this.node };
    this.outs.out = { kind: 'audio', node: this.node };
    this.watch();
  }
  apply() {
    const { p } = this;
    this.node.port.postMessage({ on: p.on.value, sync: p.sync.value, rate: p.rate.value, turn: TURNS[p.time.option], depth: p.depth.value, shape: p.shape.value, width: p.width.value, keep: p.keep.value });
  }
  // where the beat is: every other step, so SWING (which moves the odd ones) can't shake it
  step(s, t, dur) { if (s % 2 === 0) this.node.port.postMessage({ s, t, dur }); }
}
