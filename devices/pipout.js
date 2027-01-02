// OUTPUT (class PipOut): the output stage. Volume (muted while the host isn't running), an insert
// point for master effects (send → ... → return, normalled straight through), tilt EQ,
// compressor, analyser and stereo meter taps.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

export class PipOut extends Device {
  static type = 'pipout';
  static family = 'master';
  static params() {
    return [
      // tilt EQ pivots around ~1 kHz, dark ↔ bright
      { id: 'tone', label: 'tone', min: -1, max: 1, bipolar: true, default: 0,
        fmt: v => (v > 0 ? 'bright ' : v < 0 ? 'dark ' : '') + Math.round(Math.abs(v) * 100) + '%' },
      { id: 'volume', label: 'volume', min: 0, max: 1, default: 0.75, fmt: fmt.pct },
      { id: 'bus', label: 'reverb', min: 0, max: 1.25, default: 1, mod: false, fmt: fmt.pct },      // how loud the reverb bus comes back (on the MIXING DESK)
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    const ac = this.ac;
    this.master = this.gain(0);
    const ret = this.gain(1), normal = this.gain(1);
    this.master.connect(normal).connect(ret); // insert normalled: dry through until patched
    this.tiltLo = this.biquad('lowshelf', 280);
    this.tiltHi = this.biquad('highshelf', 3200);
    // defaults: the loudness v0 was tuned against. With a small sound buffer (somebody plays live) one that doesn't wait 6 ms to look ahead
    this.comp = host.quick ? new AudioWorkletNode(ac, 'hb-quickcomp', { outputChannelCount: [2] }) : ac.createDynamicsCompressor();
    this.analyser = ac.createAnalyser();
    this.analyser.fftSize = 2048;
    ret.connect(this.tiltLo).connect(this.tiltHi).connect(this.comp).connect(this.analyser).connect(ac.destination);
    const split = ac.createChannelSplitter(2);
    this.comp.connect(split);
    this.meters = [0, 1].map(ch => { const a = ac.createAnalyser(); a.fftSize = 1024; split.connect(a, ch); return a; });
    this.dip = this.gain(1);                  // what comes back from the reverb bus: DRUMS' PUMP pulls it down too
    this.back = this.gain(1); this.back.connect(this.dip);
    this.dip.connect(this.master);
    this.ins.in = { kind: 'audio', node: this.master };
    this.ins.space = { kind: 'audio', node: this.back };
    this.outs.send = { kind: 'audio', node: this.master };
    this.ins.return = { kind: 'audio', node: ret, normal };
    this.outs.rec = { kind: 'audio', node: this.comp };
    this.watch();
  }
  apply() {
    const { p } = this, on = this.host.running && !this.host.singing;
    this.to(this.tiltLo.gain, -p.tone.value * 7, 0.1);
    this.to(this.tiltHi.gain, p.tone.value * 9, 0.1);
    this.to(this.back.gain, p.bus.value ** 2, 0.04);
    this.to(this.master.gain, on ? p.volume.value : 0, on ? 0.4 : this.host.singing ? 0.05 : 0.15);
  }
}
