// SPLITTER: one sound in, four outs with a level each. OUT A is its own; B, C and D are parts (`split1:b`) that sound only where they're plugged in.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

export const OUTS = ['a', 'b', 'c', 'd'];
export class Splitter extends Device {
  static type = 'split';
  static family = 'effect';
  static parts = { b: { label: 'B' }, c: { label: 'C' }, d: { label: 'D' } };
  static partParams(p, k) { return { level: p[k], on: p[k + 'On'] }; }
  static params() { return [...OUTS.map(k => ({ id: k, label: 'level ' + k, min: 0, max: 1.5, default: 1, fmt: fmt.pct })), ...OUTS.map(k => ({ id: k + 'On', label: 'out ' + k, options: ['off', 'on'], default: 1 }))]; }
  constructor(host, p, opts) {
    super(host, p, opts); const way = this.gain(1); this.ins.in = { kind: 'audio', node: way }; this.parts = {};
    this.ways = OUTS.map((k, i) => { const g = this.gain(1), tap = this.ac.createAnalyser(), out = { kind: 'audio', node: g }; tap.fftSize = 2048; way.connect(g); g.connect(tap); if (i) this.parts[k] = { outs: { out }, p: Splitter.partParams(p, k) }; else this.outs.out = out; if (i) this.parts[k].tap = tap; return { k, g, tap }; });
    this.watch();
  }
  apply() { const { p } = this; for (const { k, g } of this.ways) this.to(g.gain, p[k + 'On'].value ? p[k].value : 0, 0.015); }
  dispose() { for (const { g } of this.ways) g.disconnect(); super.dispose(); }
}
