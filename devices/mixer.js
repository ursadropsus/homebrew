// Mixer pieces: a channel strip (level, pan, mute, send to the space bus, low cut) and a plain bus.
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
      { id: 'mute', label: 'mute', options: ['off', 'on'], default: 0, wired: true },
      { id: 'solo', label: 'solo', options: ['off', 'on'], default: 0, wired: true },
      // everything below this is taken away; all the way down = off. Only the MIXING DESK has a knob for it, so no cable moves it
      { id: 'cut', label: 'low cut', min: 20, max: 1000, curve: 'log', default: 20, mod: false, fmt: v => (v < 20.5 ? 'off' : fmt.hz(v)) },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    const inp = this.gain(1), pan = this.ac.createStereoPanner();
    this.lvl = this.gain(0);
    this.open = false; this.turns = [];      // is it let through; and the changes a wire has asked for that aren't heard yet: [time, let through]
    this.sendG = this.gain(0);
    this.dip = this.gain(1);               // DRUMS' PUMP pulls this down for a moment (studio.duck)
    this.pre = this.gain(1);               // what the channel gets, before pan and fader: the MIXING DESK measures here
    this.thru = this.gain(1);              // the way without LOW CUT; the other one is only there once it's needed
    inp.connect(this.thru).connect(this.pre).connect(pan).connect(this.lvl).connect(this.dip);
    this.inp = inp;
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
    const now = this.ac.currentTime, when = this.host.when ?? 0, { turns } = this, v = p.level.value ** 2, g = this.lvl.gain;
    while (turns[0]?.[0] <= now) this.open = turns.shift()[1];
    if (on !== (turns.at(-1)?.[1] ?? this.open)) {
      if (when > now + 0.01) turns.push([when, on]);
      else { if (turns.length) { turns.length = 0; g.cancelScheduledValues(now); } this.open = on; }
    }
    this.to(g, this.open ? v : 0, 0.04);
    for (const [t, o] of turns) g.setTargetAtTime(o ? v : 0, Math.max(now, t - 0.008), 0.0016);      // on the step: all there, or all gone, as it begins
    this.to(this.pan.pan, p.pan.value, 0.05);
    this.to(this.sendG.gain, p.send.value, 0.05);
    const cut = p.cut.value > 20.5;
    if (cut && !this.hp) { this.hp = this.biquad('highpass', p.cut.value); this.hp.Q.value = -3; this.cutG = this.gain(0); this.inp.connect(this.hp).connect(this.cutG).connect(this.pre); }
    if (!this.hp) return;
    if (cut) this.to(this.hp.frequency, p.cut.value, 0.03);
    this.to(this.thru.gain, cut ? 0 : 1, 0.02); this.to(this.cutG.gain, cut ? 1 : 0, 0.02);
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
