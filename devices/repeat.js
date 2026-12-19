// BEAT REPEAT: catches a slice of whatever runs through it, exactly on the beat, and plays it again and again.
// By itself it does so at the end of every few beats or bars, as a fill; REPEAT does it by hand for as long as it's held.
// The slice is heard live the first time, so nothing is late. Needs the 'hb-repeat' worklet.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

// all in 16th notes; new ones go at the END
export const SIZES = { '1/4': 4, '1/8': 2, '1/8 triplet': 4 / 3, '1/16': 1, '1/16 triplet': 2 / 3, '1/32': 0.5, '1/64': 0.25 };
export const EVERY = { 'by hand': 0, 'every beat': 4, 'every 2 beats': 8, 'every bar': 16, 'every 2 bars': 32, 'every 4 bars': 64 };
export const LENGTHS = { '1/2 beat': 2, '1 beat': 4, '2 beats': 8, '3 beats': 12, '1 bar': 16 };
// where the next one by itself starts and how long it is: it ends when the next round begins
export const fill = p => { const every = EVERY[p.every.option]; return every && { every, length: Math.min(every, LENGTHS[p.length.option]) }; };

export class BeatRepeat extends Device {
  static type = 'repeat';
  static family = 'effect';
  static params() {
    return [
      { id: 'hold', label: 'repeat', options: ['off', 'on'], default: 0 },
      { id: 'size', label: 'slice', options: Object.keys(SIZES), mod: true, default: 3 },
      { id: 'every', label: 'when', options: Object.keys(EVERY), default: 3 },
      { id: 'length', label: 'how long', options: Object.keys(LENGTHS), default: 2 },
      { id: 'chance', label: 'chance', min: 0, max: 1, default: 1, fmt: fmt.pct },
      { id: 'style', label: 'style', options: ['steady', 'faster', 'slower', 'backwards'], default: 0 },
      { id: 'pitch', label: 'pitch', min: -12, max: 12, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v + ' st' },
      { id: 'fade', label: 'fade', min: 0, max: 1, default: 0, fmt: fmt.pct },
      { id: 'dry', label: 'original', min: 0, max: 1, default: 0, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-repeat', { outputChannelCount: [2] }));
    this.ins.in = { kind: 'audio', node: this.node };
    this.outs.out = { kind: 'audio', node: this.node };
    this.tap = this.ac.createAnalyser(); this.tap.fftSize = 1024; this.node.connect(this.tap);      // for the screen
    this.heard = [];                             // the last repeats: [{ t, size, n, … }] or { end }
    this.node.port.onmessage = ({ data }) => { this.heard.push(data); if (this.heard.length > 80) this.heard.shift(); host.repeated?.(this, data); };
    this.unsubs.push(p.hold.on(v => this.byHand(v)), p.size.on(() => this.send({ size: this.size() })), p.style.on(v => this.send({ style: v })));
    this.send({ style: p.style.value });
    this.wants = !!p.hold.value;                 // saved while held: from the first beat on
    this.watch([p.pitch, p.fade, p.dry]);
  }
  send(m) { this.node.port.postMessage(m); }
  sixteenth() { return 15 / this.host.tempo.value; }
  // a slice, in seconds; inside a fill it fits at least twice
  size(length = Infinity) { return Math.min(SIZES[this.p.size.option], length / 2) * this.sixteenth(); }
  byHand(on) {
    const now = this.ac.currentTime;
    if (!on) { this.wants = false; this.send({ end: now }); return; }
    if (!this.host.running) { this.wants = true; return; }
    // the slice being heard now; pressed just before the next one starts: that one
    const size = this.size(), into = (this.host.position(now) * this.sixteenth()) % size, early = size - into < Math.min(0.045, size * 0.3);
    this.begin(now - into + (early ? size : 0), null);
  }
  begin(at, length) { this.send({ at, size: this.size(length ? length / this.sixteenth() : Infinity), length, span: length ?? 16 * this.sixteenth() }); }
  step(s, t, dur) {
    if (this.p.hold.value) { if (this.wants) { this.wants = false; this.begin(t, null); } return; }
    const f = fill(this.p);
    if (f && s % f.every === f.every - f.length && Math.random() < this.p.chance.value) this.begin(t, f.length * dur);
  }
  apply() { const { p } = this; for (const k of ['pitch', 'fade', 'dry']) this.to(this.node.parameters.get(k), p[k].value, 0.005); }
}
