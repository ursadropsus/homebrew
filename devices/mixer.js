// Mixer pieces: a channel strip (level, pan, mute, send to the space bus) and a plain bus.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

export class Channel extends Device {
  static type = 'channel';
  static family = 'mixer';
  static params() {
    return [
      { id: 'level', label: 'level', min: 0, max: 1.25, default: 0.8, fmt: v => Math.round(v * 100) + '%' },
      { id: 'pan', label: 'pan', min: -1, max: 1, bipolar: true, default: 0,
        fmt: v => (Math.abs(v) < 0.02 ? 'C' : (v < 0 ? 'L' : 'R') + Math.round(Math.abs(v) * 100)) },
      { id: 'send', label: 'reverb', min: 0, max: 1, default: 0.35, fmt: fmt.pct },
      { id: 'mute', label: 'mute', options: ['off', 'on'], default: 0 },
      { id: 'solo', label: 'solo', options: ['off', 'on'], default: 0 },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    const inp = this.gain(1), pan = this.ac.createStereoPanner();
    this.lvl = this.gain(0);
    this.sendG = this.gain(0);
    this.dip = this.gain(1);               // DRUMS' PUMP pulls this down for a moment (studio.duck)
    inp.connect(pan).connect(this.lvl).connect(this.dip);
    this.dip.connect(this.sendG);          // post-fader send
    this.meter = this.ac.createAnalyser();
    this.meter.fftSize = 512;
    this.dip.connect(this.meter);
    this.pan = pan;
    this.ins.in = { kind: 'audio', node: inp };
    this.outs.out = { kind: 'audio', node: this.dip };
    this.outs.send = { kind: 'audio', node: this.sendG };
    this.watch();
  }
  apply() {
    const { p } = this, on = !(this.host.hushed ? this.host.hushed(p) : p.mute.value);      // a studio also knows who is on SOLO
    this.to(this.lvl.gain, on ? p.level.value ** 2 : 0, 0.04);
    this.to(this.pan.pan, p.pan.value, 0.05);
    this.to(this.sendG.gain, p.send.value, 0.05);
  }
}

// a summing point: everything plugged into `in` comes out of `out`
export class Bus extends Device {
  static type = 'bus';
  static family = 'mixer';
  constructor(host, p, opts) {
    super(host, p, opts);
    const g = this.gain(1);
    this.meter = this.ac.createAnalyser(); this.meter.fftSize = 512; g.connect(this.meter);
    this.ins.in = { kind: 'audio', node: g };
    this.outs.out = { kind: 'audio', node: g };
  }
}
