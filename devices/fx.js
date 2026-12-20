// Global FX library: insert effects on the master output, in two chainable slots.
// Each effect has three macros like the texture layers:
//   mix 0..1     how much of the effect (parallel ones blend in, insert ones crossfade)
//   motion 0..1  speed of its movement
//   tone 0..1    its character (depth, feedback, colour, ...)
// Interface: new F(engine, input, output) wires input → … → output (the wet path);
// set(motion, tone); control(now) every 50 ms; dispose().

const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const lerp = (a, b, x) => a + (b - a) * x;
const logLerp = (a, b, x) => a * (b / a) ** x;

export class Fx {
  parallel = false; // parallel: dry stays at full, wet is added; insert: dry/wet crossfade
  constructor(e, input, output) {
    this.e = e;
    this.ac = e.ac;
    this.input = input;
    this.output = output;
    this.motion = 0.4;
    this.tone = 0.5;
    this.persist = [];
    this.build();
  }
  set(motion, tone) { this.motion = motion; this.tone = tone; this.update?.(this.ac.currentTime); }
  gain(v = 1) { const g = this.ac.createGain(); g.gain.value = v; return g; }
  filter(type, f, q = 0.7) { const b = this.ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  delay(sec, max = 1) { const d = this.ac.createDelay(max); d.delayTime.value = sec; return d; }
  lfo(hz, phase = 0) {
    const o = this.ac.createOscillator();
    o.setPeriodicWave(this.ac.createPeriodicWave(new Float32Array([0, Math.sin(phase)]), new Float32Array([0, Math.cos(phase)]), { disableNormalization: true }));
    o.frequency.value = hz;
    o.start();
    this.persist.push(o);
    return o;
  }
  // tanh saturation with unity gain for small signals (slope 1 at zero), so it never adds
  // level, and in a feedback loop the loop gain stays the feedback amount (< 1 = stable)
  shaper(drive) {
    const w = this.ac.createWaveShaper();
    w.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh(((i / 2048) * 2 - 1) * drive) / drive);
    w.oversample = '2x';
    return w;
  }
  dispose() {
    for (const n of this.persist) { try { n.stop?.(); } catch {} n.disconnect(); }
  }
}

// 1. Phaser: six all-pass stages swept slowly, the classic spacey swoosh
class Phaser extends Fx {
  parallel = true;
  build() {
    this.osc = this.lfo(0.1);
    this.depths = [];
    let node = this.input;
    [1, 1.6, 2.5, 3.6, 5.2, 7].forEach(m => {
      const ap = this.filter('allpass', 300 * m, 0.7), d = this.gain(200 * m);
      this.osc.connect(d).connect(ap.frequency);
      node.connect(ap);
      node = ap;
      this.depths.push({ ap, d, m });
    });
    node.connect(this.gain(0.7)).connect(this.output);
  }
  update(t) {
    this.osc.frequency.setTargetAtTime(logLerp(0.02, 1.5, this.motion), t, 0.1);
    this.depths.forEach(({ ap, d, m }) => {
      ap.Q.setTargetAtTime(lerp(0.4, 4, this.tone), t, 0.1);
      ap.frequency.setTargetAtTime(lerp(200, 500, this.tone) * m, t, 0.1);
      d.gain.setTargetAtTime(lerp(150, 380, this.tone) * m, t, 0.1);
    });
  }
}

// 2. Flanger: two short swept delays with feedback, opposite phase left/right (jet sweep)
class Flanger extends Fx {
  parallel = true;
  build() {
    this.lfoOsc = this.lfo(0.08);
    this.fbs = [];
    [-0.8, 0.8].forEach((pos, i) => {
      const d = this.delay(0.0055, 0.05), fb = this.gain(0.5), depth = this.gain(i ? -0.0022 : 0.0022), pan = this.ac.createStereoPanner();
      pan.pan.value = pos;
      this.lfoOsc.connect(depth).connect(d.delayTime);
      this.input.connect(d);
      d.connect(fb).connect(d);
      d.connect(pan).connect(this.gain(0.45)).connect(this.output);
      this.fbs.push(fb);
    });
  }
  update(t) {
    this.lfoOsc.frequency.setTargetAtTime(logLerp(0.02, 0.8, this.motion), t, 0.1);
    this.fbs.forEach(fb => fb.gain.setTargetAtTime(lerp(0.1, 0.88, this.tone), t, 0.1));
  }
}

// 3. Tape: wow and flutter (pitch wobble), saturation, worn-out top end
class Tape extends Fx {
  build() {
    this.d = this.delay(0.02, 0.1);
    this.wow = this.gain(0.001);
    this.flut = this.gain(0.00006);
    this.lfo(0.55).connect(this.wow).connect(this.d.delayTime);
    this.lfo(7.3).connect(this.flut).connect(this.d.delayTime);
    this.pre = this.gain(1);
    this.post = this.gain(1);
    this.lp = this.filter('lowpass', 9000, 0.5);
    this.input.connect(this.d).connect(this.pre).connect(this.shaper(1.6)).connect(this.post)
      .connect(this.filter('highpass', 35)).connect(this.lp).connect(this.output);
  }
  update(t) {
    this.wow.gain.setTargetAtTime(lerp(0.0001, 0.0028, this.motion), t, 0.2);
    this.pre.gain.setTargetAtTime(lerp(0.6, 2.4, this.tone), t, 0.1);
    this.post.gain.setTargetAtTime(1.05 / lerp(0.6, 2.4, this.tone), t, 0.1);
    this.lp.frequency.setTargetAtTime(logLerp(12000, 3500, this.tone), t, 0.1);
  }
}

// 4. Resonator: two tuned feedback combs singing the drone's root and fifth (metallic, in key)
// The input gain is set in update(); see the note there.
class Resonator extends Fx {
  parallel = true;
  build() {
    this.combs = [1, 1.5].map((ratio, i) => {
      // Q is in dB for Web Audio lowpass: anything ≥ 0 adds a peak that pushes loop gain past 1
      const d = this.delay(0.01, 0.1), lp = this.filter('lowpass', 3500, -6), fb = this.gain(0.9), pan = this.ac.createStereoPanner();
      const clip = this.shaper(1.2);
      pan.pan.value = i ? 0.5 : -0.5;
      const inG = this.gain(0.05);
      this.input.connect(inG).connect(d);
      d.connect(lp).connect(clip).connect(fb).connect(d);
      d.connect(pan).connect(this.gain(0.35)).connect(this.output);
      return { d, lp, fb, ratio, inG };
    });
    this.chords = [[1, 1.5], [1, 2], [1, 1.25], [0.75, 1]];
    this.ci = 0;
    this.nextChange = 0;
  }
  control(now) {
    if (now > this.nextChange) {
      if (this.nextChange) this.ci = Math.floor(rand(0, this.chords.length));
      this.nextChange = now + lerp(30, 4, this.motion) * rand(0.7, 1.3);
    }
    // feedback combs can't go above ~375 Hz (Web Audio delays in loops are ≥ 128 samples)
    let base = this.e.home() / 2;
    this.combs.forEach((c, i) => {
      let f = base * this.chords[this.ci][i];
      while (f > 360) f /= 2;
      c.d.delayTime.setTargetAtTime(1 / f, now, 0.4);
    });
  }
  update(t) {
    this.combs.forEach(c => {
      const fb = lerp(0.75, 0.97, this.tone);
      c.fb.gain.setTargetAtTime(fb, t, 0.1);
      // the combs sit on the drone's own harmonics, so they ring at their peak gain 1/(1-fb):
      // scale the input by (1-fb) to keep the effect level as feedback rises
      c.inG.gain.setTargetAtTime(0.7 * (1 - fb), t, 0.1);
      c.lp.frequency.setTargetAtTime(lerp(1800, 6000, this.tone), t, 0.1);
    });
  }
}

// 5. Ring: ring modulation against a carrier in key, drifting (alien radio voice)
class Ring extends Fx {
  build() {
    this.vca = this.gain(0);
    this.carrier = this.ac.createOscillator();
    this.carrier.start();
    this.persist.push(this.carrier);
    this.carrier.connect(this.vca.gain);
    this.drift = this.gain(0);
    this.lfo(0.07).connect(this.drift).connect(this.carrier.detune);
    this.input.connect(this.vca).connect(this.gain(1.3)).connect(this.output);
  }
  control(now) {
    const ratios = [0.5, 1, 1.5, 2, 3, 4, 6];
    this.carrier.frequency.setTargetAtTime(this.e.home() * ratios[Math.min(6, Math.floor(this.tone * 7))], now, 0.3);
  }
  update(t) { this.drift.gain.setTargetAtTime(lerp(0, 400, this.motion), t, 0.2); }
}

// 6. Crush: bit depth and sample-rate reduction, wobbling (broken probe transmission)
class Crush extends Fx {
  build() {
    this.node = new AudioWorkletNode(this.ac, 'hb-crusher', { outputChannelCount: [2] });
    this.persist.push(this.node);
    this.lp = this.filter('lowpass', 9000);
    // drive up before quantizing so a quiet drone isn't rounded down to silence, back down after
    this.input.connect(this.gain(3)).connect(this.node).connect(this.lp).connect(this.gain(0.42)).connect(this.output);
  }
  control(now) {
    const p = this.node.parameters, wob = 1 + Math.sin(now * lerp(0.1, 3, this.motion) * 2 * Math.PI) * 0.5 * this.motion;
    p.get('bits').setValueAtTime(lerp(12, 4, this.tone), now);
    p.get('hold').setValueAtTime(Math.max(1, Math.round(lerp(1, 24, this.tone) * wob)), now);
  }
  update(t) { this.lp.frequency.setTargetAtTime(logLerp(12000, 4000, this.tone), t, 0.1); }
}

// 7. Orbit: the whole sound circles your head, darker as it passes behind
class Orbit extends Fx {
  build() {
    this.pan = this.ac.createStereoPanner();
    this.lp = this.filter('lowpass', 8000, 0.5);
    this.sideA = this.lfo(0.1, 0);
    this.sideB = this.lfo(0.1, Math.PI / 2);
    this.panD = this.gain(0.8);
    this.lpD = this.gain(3000);
    this.sideA.connect(this.panD).connect(this.pan.pan);
    this.sideB.connect(this.lpD).connect(this.lp.frequency);
    this.input.connect(this.lp).connect(this.pan).connect(this.output);
  }
  update(t) {
    const hz = logLerp(0.02, 1.2, this.motion);
    this.sideA.frequency.setTargetAtTime(hz, t, 0.1);
    this.sideB.frequency.setTargetAtTime(hz, t, 0.1);
    this.panD.gain.setTargetAtTime(lerp(0.2, 1, this.tone), t, 0.1);
    this.lp.frequency.setTargetAtTime(lerp(9000, 5000, this.tone), t, 0.1);
    this.lpD.gain.setTargetAtTime(lerp(1000, 4000, this.tone), t, 0.1);
  }
}

// name → [class, description]; order = knob order
export const FX = {
  phaser: [Phaser, 'swirling sweep'],
  flanger: [Flanger, 'jet sweep'],
  tape: [Tape, 'wow + saturation'],
  resonator: [Resonator, 'tuned metal combs'],
  ring: [Ring, 'alien ring mod'],
  crush: [Crush, 'bit crusher'],
  orbit: [Orbit, 'circles your head'],
};
// what panels call them, where the library key alone doesn't say it
export const FX_LABELS = { tape: 'old tape', ring: 'ring mod', crush: 'bitcrush', orbit: 'auto-pan' };
export const FX_NAMES = Object.keys(FX);

// One FX slot on the master chain: input → (dry + wet) → output, crossfading on changes.
export class FxSlot {
  // table: where its effects come from (FX, or the plug-ins of a desk)
  constructor(e, input, output, table = FX) {
    this.e = e;
    this.table = table;
    this.dry = e.ac.createGain();
    input.connect(this.dry).connect(output);
    this.input = input;
    this.output = output;
    this.name = null;
    this.fx = null;
    this.wet = null;
  }
  update(on, name, mix, motion, tone) {
    const ac = this.e.ac, t = ac.currentTime, want = on ? name : null;
    if (want !== this.name) {
      if (this.fx) {
        const old = this.fx, oldWet = this.wet;
        oldWet.gain.setTargetAtTime(0, t, 0.15);
        setTimeout(() => { old.dispose(); oldWet.disconnect(); }, 1500);
      }
      this.fx = null;
      this.wet = null;
      if (want) {
        this.wet = ac.createGain();
        this.wet.gain.value = 0;
        this.wet.connect(this.output);
        const send = ac.createGain();
        this.input.connect(send);
        this.fx = new this.table[want][0](this.e, send, this.wet);
        this.fx.send = send;
        this.fx.persist.push(send);
      }
      this.name = want;
    }
    const par = this.fx?.parallel, m = this.fx ? mix : 0;
    // insert effects crossfade at equal power; parallel ones add on top of a full dry signal
    this.dry.gain.setTargetAtTime(par || !this.fx ? 1 : Math.cos(m * Math.PI / 2), t, 0.08);
    this.wet?.gain.setTargetAtTime(par ? m : Math.sin(m * Math.PI / 2), t, 0.08);
    this.fx?.set(motion, tone);
  }
  control(now) { this.fx?.control?.(now); }
}
