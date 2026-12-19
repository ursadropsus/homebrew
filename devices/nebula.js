// REVERB (type 'nebula'): the space. Convolution reverb with a shimmer loop, plus a tape-ish echo.
//
//  in → dry ─────────────────────────────────────────────────────────────────┐
//  in → pre-delay → verbIn → convolver A/B (crossfaded on decay change) → verbOut → verbG ─┤→ out
//                     ↑ shimmer: verbOut → hp → octave-up shifter → lp → soft clip → gain ┘ (loop)
//  in → delay ⟲ (lp + fb) → echo gain ────────────────────────────────────────┘ (+ echoes into reverb)
// Needs the 'hb-shifter' worklet loaded on the context.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { noiseBuffer } from './air.js';

// Reverb impulse: decorrelated stereo noise, -60 dB at `decay`, highs fading faster
// than lows (a lowpass that closes over time), short fade-in to avoid a hard click.
async function renderImpulse(rate, decay) {
  const len = Math.ceil(rate * Math.min(decay * 1.05, 22));
  const oc = new OfflineAudioContext(2, len, rate);
  const src = oc.createBufferSource();
  src.buffer = noiseBuffer(oc, len / rate);
  const lp = oc.createBiquadFilter();
  lp.type = 'lowpass'; lp.Q.value = 0.2;
  lp.frequency.setValueAtTime(15000, 0);
  lp.frequency.exponentialRampToValueAtTime(2800, decay);
  const g = oc.createGain();
  g.gain.setValueAtTime(0, 0);
  g.gain.linearRampToValueAtTime(1, 0.02);
  g.gain.setTargetAtTime(0, 0.02, decay / 6.9);
  src.connect(lp).connect(g).connect(oc.destination);
  src.start();
  return oc.startRendering();
}

export class Nebula extends Device {
  static type = 'nebula';
  static family = 'effect';
  static params() {
    return [
      { id: 'reverb', label: 'reverb', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'decay', label: 'decay', mod: false,   // each change renders a new impulse: too heavy to sweep
        min: 1.5, max: 20, curve: 'log', default: 7, fmt: v => v.toFixed(1) + ' s' },
      // octave-up pitch shift fed back through the reverb: the tail rises into a halo
      { id: 'shimmer', label: 'shimmer', min: 0, max: 1, default: 0.2, fmt: fmt.pct },
      { id: 'echo', label: 'echo', min: 0, max: 0.8, default: 0.25, fmt: fmt.pct },
      { id: 'time', label: 'echo time', min: 0.08, max: 1.6, curve: 'log', default: 0.62, fmt: fmt.sec },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    const ac = this.ac, gain = v => this.gain(v), biquad = (...a) => this.biquad(...a);
    const fx = gain(1), out = gain(1);
    this.ins.in = { kind: 'audio', node: fx };
    this.outs.out = { kind: 'audio', node: out };

    this.dry = gain(1);
    fx.connect(this.dry).connect(out);

    const pre = ac.createDelay(0.2);
    pre.delayTime.value = 0.045;
    this.verbIn = gain(1);
    this.verbOut = gain(1);
    fx.connect(pre).connect(this.verbIn);
    this.convs = [0, 1].map(() => {
      const c = ac.createConvolver(), g = gain(0);
      this.verbIn.connect(c).connect(g).connect(this.verbOut);
      return { c, g };
    });
    this.activeConv = 0;
    this.verbG = gain(0);
    // ear care: the more shimmer, the more the wet tail is tamed in the highs (see apply)
    this.verbShelf = biquad('highshelf', 3200);
    this.verbOut.connect(this.verbShelf).connect(this.verbG).connect(out);

    this.shifter = this.track(new AudioWorkletNode(ac, 'hb-shifter', { outputChannelCount: [2] }));
    const clip = ac.createWaveShaper();
    clip.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(((i / 1024) * 2 - 1) * 2) / Math.tanh(2));
    this.shimG = gain(0);
    const loopDelay = ac.createDelay(0.5); // Web Audio needs a delay in every feedback cycle
    loopDelay.delayTime.value = 0.08;
    this.shimLp = biquad('lowpass', 7500);
    this.verbOut.connect(biquad('highpass', 350)).connect(this.shifter).connect(this.shimLp)
      .connect(clip).connect(this.shimG).connect(loopDelay).connect(this.verbIn);

    this.delay = ac.createDelay(2);
    const fb = gain(0.5), dlp = this.dlp = biquad('lowpass', 2600);
    this.dlyG = gain(0);
    fx.connect(this.delay).connect(dlp).connect(fb).connect(this.delay);
    dlp.connect(this.dlyG).connect(out);
    this.dlyG.connect(gain(0.5)).connect(this.verbIn); // echoes bloom into the reverb

    // aux use (on a send bus): wet only, no dry through
    this.wetOnly = !!opts.wetOnly;
    let decayTimer;
    this.unsubs.push(p.decay.on(() => { clearTimeout(decayTimer); decayTimer = setTimeout(() => this.setDecay(p.decay.value), 250); }));
    this.watch([p.reverb, p.shimmer, p.echo, p.time, p.decay]);
  }
  // call once after construction: renders the first impulse
  ready() { return this.setDecay(this.p.decay.value, true); }

  // render a new impulse into the idle convolver, then crossfade to it (no clicks)
  async setDecay(sec, instant = false) {
    const buf = await renderImpulse(this.ac.sampleRate, sec);
    const next = this.convs[1 - this.activeConv], cur = this.convs[this.activeConv];
    next.c.buffer = buf;
    const t = this.ac.currentTime, tc = instant ? 0.001 : 0.4;
    next.g.gain.setTargetAtTime(1, t, tc);
    cur.g.gain.setTargetAtTime(0, t, tc);
    this.activeConv = 1 - this.activeConv;
  }
  // a worklet keeps running (and everything that feeds it) even when it leads nowhere: take the loops apart, or every
  // removed REVERB goes on costing two convolvers
  dispose() {
    super.dispose();
    for (const n of [this.verbIn, this.verbOut, this.dlp, this.delay, this.dlyG, this.shimG, ...this.convs.flatMap(v => [v.c, v.g])]) n.disconnect();
  }
  apply() {
    const { p } = this, r = p.reverb.value, sh = p.shimmer.value;
    const long = (p.decay.value - 1.5) / 18.5;   // 0..1
    // ear care: shimmer stacks octaves, so a high, long halo gets darker and a little quieter
    // instead of piercing (measured: cathedral settings went +6.6 dB, 81% of energy above 3 kHz)
    this.to(this.verbG.gain, r * 1.4 * (1 - 0.5 * sh * (0.6 + 0.4 * long)), 0.15);
    this.to(this.verbShelf.gain, -6 * sh * sh, 0.15);
    this.to(this.shimLp.frequency, 7500 - 2800 * sh, 0.15);
    this.to(this.dry.gain, this.wetOnly ? 0 : 1 - r * 0.6, 0.1);
    this.to(this.shimG.gain, sh * 0.56, 0.15);
    this.to(this.dlyG.gain, p.echo.value, 0.1);
    // slow time constant: moving the time knob bends the echoes like tape
    this.to(this.delay.delayTime, p.time.value, 0.25);
  }
}
