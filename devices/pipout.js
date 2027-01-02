// OUTPUT (class PipOut): the output stage. Volume (muted while the host isn't running), an insert
// point for master effects (send → ... → return, normalled straight through), tilt EQ,
// compressor, analyser and stereo meter taps. `end` = what comes out, for meters and recordings.
// In the studio it's also where the MASTERING DESK works (mastering.js): beside the compressor stands the desk's own worklet, built when it's first needed, and the sound
// fades from one to the other. While it's off nothing of it is in the way.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { masterParams, SOUNDING } from './mastering.js';

export class PipOut extends Device {
  static type = 'pipout';
  static family = 'master';
  static params({ desk = false } = {}) {
    return [
      // tilt EQ pivots around ~1 kHz, dark ↔ bright
      { id: 'tone', label: 'tone', min: -1, max: 1, bipolar: true, default: 0,
        fmt: v => (v > 0 ? 'bright ' : v < 0 ? 'dark ' : '') + Math.round(Math.abs(v) * 100) + '%' },
      { id: 'volume', label: 'volume', min: 0, max: 1, default: 0.75, fmt: fmt.pct },
      { id: 'bus', label: 'reverb', min: 0, max: 1.25, default: 1, mod: false, fmt: fmt.pct },      // how loud the reverb bus comes back (on the MIXING DESK)
      ...(desk ? masterParams() : []),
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
    this.gate = this.gain(1); this.pre = this.gain(1); this.old = this.gain(1); this.end = this.gain(1);      // gate: shut while the MASTERING DESK plays a recording instead of the rack
    ret.connect(this.tiltLo).connect(this.tiltHi).connect(this.gate).connect(this.pre).connect(this.comp).connect(this.old).connect(this.end).connect(this.analyser).connect(ac.destination);
    const split = ac.createChannelSplitter(2);
    this.end.connect(split);
    this.meters = [0, 1].map(ch => { const a = ac.createAnalyser(); a.fftSize = 1024; split.connect(a, ch); return a; });
    this.dip = this.gain(1);                  // what comes back from the reverb bus: DRUMS' PUMP pulls it down too
    this.back = this.gain(1); this.back.connect(this.dip);
    this.dip.connect(this.master);
    this.ins.in = { kind: 'audio', node: this.master };
    this.ins.space = { kind: 'audio', node: this.back };
    this.outs.send = { kind: 'audio', node: this.master };
    this.ins.return = { kind: 'audio', node: ret, normal };
    this.outs.rec = { kind: 'audio', node: this.end };
    this.watch();
  }
  // the desk's worklet: silent until MASTERED is on
  mastering() {
    if (this.desk) return this.desk;
    const d = this.desk = new AudioWorkletNode(this.ac, 'hb-master', { numberOfInputs: 2, numberOfOutputs: 2, outputChannelCount: [2, 2], channelCount: 2, channelCountMode: 'explicit', processorOptions: { set: this.sounding(), ...(this.host.quick && { ahead: Math.round(.0015 * this.ac.sampleRate) }) } });
    this.fresh = this.gain(0); this.pre.connect(d, 0, 0); this.comp.connect(d, 0, 1); d.connect(this.fresh, 0).connect(this.end); return d;
  }
  // the desk's BEFORE: the rack as it is without it, for as long as one compares. Never a setting
  hearBefore(on) { if (this.before === on) return; this.before = on; this.apply(); }
  sounding() { return Object.fromEntries(SOUNDING.map(k => [k, this.p[k].value])); }
  apply() {
    const { p } = this, on = this.host.running && !this.host.singing;
    if (p.mastered && (p.mastered.value || this.desk)) {
      const d = this.mastering(), now = !!p.mastered.value && !this.before; d.port.postMessage({ set: this.sounding() });
      if (now !== this.mastered) { const first = this.mastered == null && !this.host.running; this.mastered = now; if (first) { this.old.gain.value = now ? 0 : 1; this.fresh.gain.value = now ? 1 : 0; } else { this.to(this.old.gain, now ? 0 : 1, .025); this.to(this.fresh.gain, now ? 1 : 0, .025); } }
    }
    this.to(this.tiltLo.gain, -p.tone.value * 7, 0.1);
    this.to(this.tiltHi.gain, p.tone.value * 9, 0.1);
    this.to(this.back.gain, p.bus.value ** 2, 0.04);
    this.to(this.master.gain, on ? p.volume.value : 0, on ? 0.4 : this.host.singing ? 0.05 : 0.15);
  }
}
