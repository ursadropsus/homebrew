// Lead patch library: the sounds the ribbon and computer keyboard play.
// Mono. The engine owns the note stack and calls:
//   play(hz, legato, opts)  opts = { glide, attack, at? }   (legato: slide, don't re-attack)
//   release(opts)           opts = { release, at? }          at: exact audio time (sequenced notes)
//   update({ wave, colour }) colour 0..1 is each patch's own timbre macro
// Vibrato (ribbon height) arrives through engine.vibG, wired to each oscillator's detune.

const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const NYQ_SAFE = 16000;

class Lead {
  minGlide = 0;
  minAttack = 0;
  percussive = false;
  constructor(e, out) {
    this.e = e;
    this.ac = e.ac;
    this.out = out;
    this.persist = [];
    this.freqs = [];
    this.detunes = [];
    this.amp = this.gain(0);
    this.amp.connect(out);
    this.gate = false;
    this.hz = 220;
    this.c = 0.5;
    this.build();
  }
  // ---- helpers ----
  gain(v = 1) { const g = this.ac.createGain(); g.gain.value = v; return g; }
  filter(type, f, q = 0.7, gainDb = 0) {
    const b = this.ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gainDb; return b;
  }
  osc(type, ratio, dest, { level = 1, detune = 0, vib = true } = {}) {
    const o = this.ac.createOscillator(), g = this.gain(level);
    o.type = type;
    o.detune.value = detune;
    o.frequency.value = this.hz * ratio;
    o.connect(g).connect(dest);
    o.start();
    this.persist.push(o);
    this.freqs.push({ p: o.frequency, ratio });
    if (vib) { this.e.vibG.connect(o.detune); this.detunes.push(o.detune); }
    return { o, g };
  }
  lfo(hz, depth, target) {
    const o = this.ac.createOscillator(), g = this.gain(depth);
    o.frequency.value = hz;
    o.connect(g).connect(target);
    o.start();
    this.persist.push(o);
    return g;
  }
  noise() {
    const b = this.ac.createBuffer(1, this.ac.sampleRate * 3, this.ac.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
    const s = this.ac.createBufferSource();
    s.buffer = b; s.loop = true; s.start();
    this.persist.push(s);
    return s;
  }
  ping(t, hz, amp, decay, partials) {
    const p = this.gain(1);
    p.connect(this.out);
    let end = t;
    for (const [ratio, a, dk] of partials) {
      const f = hz * ratio;
      if (f > NYQ_SAFE) continue;
      const o = this.ac.createOscillator(), g = this.gain(0);
      o.frequency.value = f;
      this.e.vibG.connect(o.detune);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(amp * a, t + 0.003);
      g.gain.setTargetAtTime(0, t + 0.003, (decay * dk) / 5);
      o.connect(g).connect(p);
      o.start(t);
      o.stop(t + decay * dk + 0.1);
      end = Math.max(end, t + decay * dk + 0.1);
      o.onended = () => { g.disconnect(); try { this.e.vibG.disconnect(o.detune); } catch {} };
    }
    setTimeout(() => p.disconnect(), (end - this.ac.currentTime + 0.5) * 1000);
  }

  // ---- note handling ----
  // freeze a param where it will be at time t, ready for a new ramp
  freeze(ap, t) {
    if (t > this.ac.currentTime && ap.cancelAndHoldAtTime) { ap.cancelAndHoldAtTime(t); return; }
    ap.cancelScheduledValues(t);
    ap.setValueAtTime(ap.value, t);
  }
  play(hz, legato, { glide, attack, at = 0 }) {
    const t = Math.max(at, this.ac.currentTime), tc = Math.max(0.004, glide / 3, this.minGlide);
    for (const { p, ratio } of this.freqs) {
      if (legato) p.setTargetAtTime(hz * ratio, t, tc);
      else { p.cancelScheduledValues(t); p.setValueAtTime(hz * ratio, t); }
    }
    if (!this.gate && !this.percussive) {
      const g = this.amp.gain;
      this.freeze(g, t);
      g.setTargetAtTime(1, t, Math.max(attack, this.minAttack) / 3);
    }
    this.onPlay?.(hz, t, legato && this.gate);
    this.gate = true;
    this.hz = hz;
  }
  release({ release, at = 0 }) {
    const t = Math.max(at, this.ac.currentTime), g = this.amp.gain;
    if (!this.percussive) {
      this.freeze(g, t);
      g.setTargetAtTime(0, t, release / 3);
    }
    this.gate = false;
    this.onRelease?.(t);
  }
  update({ wave, colour }) { this.wave = wave; this.c = colour; this.applyColour?.(colour, wave); }
  dispose() {
    for (const d of this.detunes) { try { this.e.vibG.disconnect(d); } catch {} }
    for (const n of this.persist) { try { n.stop?.(); } catch {} n.disconnect(); }
  }
}

// 1. Classic: the original single oscillator, wave from the wave knob
class Classic extends Lead {
  build() {
    this.lp = this.filter('lowpass', 3800);
    this.lp.connect(this.amp);
    this.main = this.osc('triangle', 1, this.lp).o;
  }
  applyColour(c, wave) {
    if (wave && this.main.type !== wave) this.main.type = wave;
    this.lp.frequency.setTargetAtTime(1000 + c * 5600, this.ac.currentTime, 0.05); // 50% = the original 3.8 kHz
  }
}

// 2. Theremin: near-sine with a few harmonics, always a little portamento and vibrato
class Theremin extends Lead {
  minGlide = 0.05;
  build() {
    const shape = this.ac.createWaveShaper();
    shape.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(((i / 1024) * 2 - 1) * 1.6) / Math.tanh(1.6));
    shape.connect(this.amp);
    this.osc('sine', 1, shape);
    this.h2 = this.osc('sine', 2, shape, { level: 0.06 }).g;
    this.h3 = this.osc('sine', 3, shape, { level: 0.02 }).g;
    this.detunes.forEach(d => this.lfo(6.1, 11, d));
  }
  applyColour(c) {
    const t = this.ac.currentTime;
    this.h2.gain.setTargetAtTime(0.02 + c * 0.25, t, 0.05);
    this.h3.gain.setTargetAtTime(c * 0.12, t, 0.05);
  }
}

// 3. Flute: soft tone, breath noise tracking the pitch, a chiff on each attack
class Flute extends Lead {
  minAttack = 0.04;
  build() {
    this.lp = this.filter('lowpass', 3000);
    this.lp.connect(this.amp);
    this.osc('triangle', 1, this.lp, { level: 0.55 });
    this.osc('sine', 1, this.lp, { level: 0.5 });
    const bp = this.filter('bandpass', 440, 1.5);
    this.freqs.push({ p: bp.frequency, ratio: 2 });
    this.breath = this.gain(0.08);
    this.noise().connect(bp).connect(this.breath).connect(this.amp);
    this.chiff = this.gain(0);
    const cbp = this.filter('bandpass', 2500, 1);
    this.noise().connect(cbp).connect(this.chiff).connect(this.amp);
  }
  applyColour(c) {
    const t = this.ac.currentTime;
    this.lp.frequency.setTargetAtTime(1500 + c * 5000, t, 0.05);
    this.breath.gain.setTargetAtTime(0.04 + c * 0.14, t, 0.05);
  }
  onPlay(hz, t, legato) {
    if (legato) return;
    const g = this.chiff.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(0.35, t);
    g.setTargetAtTime(0, t + 0.01, 0.03);
  }
}

// 4. Strings: a solo bowed voice, body resonances, vibrato that blooms after the attack
class Strings extends Lead {
  minAttack = 0.12;
  build() {
    this.lp = this.filter('lowpass', 4000, 0.5);
    const b1 = this.filter('peaking', 450, 1.2, 5), b2 = this.filter('peaking', 1600, 1.5, 3);
    b1.connect(b2).connect(this.lp).connect(this.amp);
    this.osc('sawtooth', 1, b1, { level: 0.35, detune: -5 });
    this.osc('sawtooth', 1, b1, { level: 0.35, detune: 5 });
    this.osc('sawtooth', 0.5, b1, { level: 0.12 });
    this.bloom = this.gain(0);
    const vib = this.ac.createOscillator();
    vib.frequency.value = 5.4;
    vib.connect(this.bloom);
    vib.start();
    this.persist.push(vib);
    this.detunes.forEach(d => this.bloom.connect(d));
  }
  applyColour(c) { this.lp.frequency.setTargetAtTime(1800 + c * 6500, this.ac.currentTime, 0.05); }
  onPlay(hz, t, legato) {
    if (legato) return;
    const g = this.bloom.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(0, t);
    g.setTargetAtTime(10, t + 0.35, 0.4);
  }
}

// 5. Vox: a sung "oo / ah / ee", colour sweeps the vowel
const VOWELS = [[325, 700, 2530], [450, 800, 2830], [800, 1150, 2900], [400, 1700, 2600], [300, 2100, 3000]];
class Vox extends Lead {
  minAttack = 0.06;
  build() {
    this.fm = [this.filter('bandpass', 800, 8), this.filter('bandpass', 1150, 10), this.filter('bandpass', 2900, 12)];
    const src = this.gain(1);
    this.fm.forEach((f, i) => src.connect(f).connect(this.gain([3, 1.8, 1][i])).connect(this.amp));
    this.osc('sawtooth', 1, src, { level: 0.5 });
    this.osc('sawtooth', 1, src, { level: 0.5, detune: 7 });
    this.detunes.forEach(d => this.lfo(5, 6, d));
  }
  applyColour(c) {
    const p = c * 3.999, i = Math.floor(p), f = p - i, t = this.ac.currentTime;
    this.fm.forEach((flt, k) => flt.frequency.setTargetAtTime(VOWELS[i][k] * (1 - f) + VOWELS[i + 1][k] * f, t, 0.08));
  }
}

// 6. Synth: classic analogue lead, two saws and a sub through a resonant filter with a pluck
class Synth extends Lead {
  build() {
    this.lp = this.filter('lowpass', 1200, 6);
    this.lp.connect(this.amp);
    this.osc('sawtooth', 1, this.lp, { level: 0.3, detune: -9 });
    this.osc('sawtooth', 1, this.lp, { level: 0.3, detune: 9 });
    this.osc('square', 0.5, this.lp, { level: 0.22 });
  }
  onPlay(hz, t, legato) {
    if (legato) return;
    const f = this.lp.frequency, peak = 400 + this.c * 6000;
    f.cancelScheduledValues(t);
    f.setValueAtTime(250, t);
    f.linearRampToValueAtTime(peak, t + 0.015);
    f.setTargetAtTime(250 + (peak - 250) * 0.4, t + 0.015, 0.25);
  }
  applyColour(c) {
    if (!this.gate) this.lp.frequency.setTargetAtTime(250 + c * 2400, this.ac.currentTime, 0.05);
  }
}

// percussive patches ring out on their own; on the ribbon they re-strike per new note
class Percussive extends Lead {
  percussive = true;
  build() { this.amp.gain.value = 1; }
  onPlay(hz, t, legato) {
    if (legato && Math.abs(12 * Math.log2(hz / this.last)) < 0.5) return;
    this.last = hz;
    this.strike(hz, t);
  }
}

// 7. Glass: glass harmonica / celesta strikes with long inharmonic tails
class Glass extends Percussive {
  strike(hz, t) {
    this.ping(t, hz, 0.5, 2.5 + this.c * 3, [[1, 1, 1], [2.76, 0.35 + this.c * 0.3, 0.5], [5.4, 0.15 + this.c * 0.2, 0.3], [8.93, 0.06 + this.c * 0.1, 0.2]]);
  }
}

// 8. Kalimba: warm thumb-piano tines with a soft click
class Kalimba extends Percussive {
  strike(hz, t) {
    this.ping(t, hz, 0.6, 0.8 + this.c * 1.8, [[1, 1, 1], [3.01, 0.08 + this.c * 0.12, 0.25], [6.1, 0.05 + this.c * 0.08, 0.12], [9.2, 0.03, 0.06]]);
    this.ping(t, hz * 13.2, 0.05, 0.03, [[1, 1, 1]]);
  }
}

// 9. Whale: long scooping glides, slow tremolo, a breathy edge; colour adds a growl
class Whale extends Lead {
  minGlide = 0.22;
  minAttack = 0.15;
  build() {
    this.trem = this.gain(0.8);
    this.trem.connect(this.amp);
    this.lfo(0.7, 0.2, this.trem.gain);
    this.main = this.osc('sine', 1, this.trem);
    this.growl = this.osc('sine', 2.01, this.trem, { level: 0.05 }).g;
    const lp = this.filter('lowpass', 900);
    this.sub = this.osc('square', 0.5, lp, { level: 0 }).g;
    lp.connect(this.trem);
    const bp = this.filter('bandpass', 600, 2);
    this.freqs.push({ p: bp.frequency, ratio: 1.5 });
    this.noise().connect(bp).connect(this.gain(0.05)).connect(this.trem);
  }
  applyColour(c) {
    const t = this.ac.currentTime;
    this.growl.gain.setTargetAtTime(0.03 + c * 0.25, t, 0.05);
    this.sub.gain.setTargetAtTime(c * c * 0.25, t, 0.05);
  }
  onPlay(hz, t, legato) {
    if (legato) return;
    for (const { p, ratio } of this.freqs) { // scoop up into the note
      p.cancelScheduledValues(t);
      p.setValueAtTime(hz * ratio * rand(0.9, 0.95), t);
      p.setTargetAtTime(hz * ratio, t, 0.18);
    }
  }
}

// 10. Rubber: a deep, hollow bass that opens and closes on every note, with a quick bright edge. Made for tied notes: it
// slides on and squelches again, and a tied note of the same pitch just goes on. Colour = how far it opens
class Rubber extends Lead {
  build() {
    const body = this.gain(0.5), hp = this.filter('highpass', 500, -3);
    this.lp = this.filter('lowpass', 260, 15);
    this.lp.connect(body).connect(this.amp);
    this.osc('sine', 1, this.amp, { level: 0.6 });
    this.osc('square', 1, this.lp, { level: 0.5 });
    this.tip = this.filter('lowpass', 900, 9);
    this.edge = this.gain(0);
    hp.connect(this.tip).connect(this.edge).connect(this.amp);
    this.osc('sawtooth', 1, hp);
    this.osc('square', 2.003, hp, { level: 0.5 });
  }
  onPlay(hz, t, legato) {
    if (legato && Math.abs(12 * Math.log2(hz / this.hz)) < 0.5) return;
    const c = this.c, f = this.lp.frequency, tip = this.tip.frequency, e = this.edge.gain, bite = (0.5 + 1.5 * c) * (legato ? 0.6 : 1);
    for (const p of [f, tip, e]) this.freeze(p, t);
    f.setTargetAtTime(legato ? 260 : 130, t, 0.003);
    f.setTargetAtTime(700 + 1700 * c, t + 0.012, 0.022);
    f.setTargetAtTime(260, t + 0.078, 0.05);
    e.setTargetAtTime(bite, t, 0.002);
    e.setTargetAtTime(bite * 0.12, t + 0.015, 0.035);
    tip.setTargetAtTime(2200 + 4200 * c, t, 0.002);
    tip.setTargetAtTime(700, t + 0.012, 0.04);
  }
}

// 11. Toy: a tiny struck toy piano, over in a blink. Colour makes it brighter and a little longer
class Toy extends Percussive {
  strike(hz, t) {
    const ac = this.ac, c = ac.createOscillator(), m = ac.createOscillator(), mod = this.gain(0), g = this.gain(0), end = t + 0.35 + this.c * 0.5;
    c.frequency.value = hz; m.frequency.value = hz * 2;
    mod.gain.setValueAtTime(hz * (1 + 5 * this.c), t);
    mod.gain.setTargetAtTime(0, t, 0.015 + 0.02 * this.c);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.6, t + 0.002);
    g.gain.setTargetAtTime(0, t + 0.02, 0.014 + 0.05 * this.c ** 2);
    m.connect(mod).connect(c.frequency);
    c.connect(g).connect(this.out);
    for (const o of [c, m]) { this.e.vibG.connect(o.detune); o.start(t); o.stop(end); o.onended = () => { try { this.e.vibG.disconnect(o.detune); } catch {} if (o === c) { g.disconnect(); mod.disconnect(); } }; }
  }
}

// name → [class, description, level trim]. Trims measured against classic (RMS for
// sustained patches, peaks for percussive ones) at 330 Hz, colour 50%.
export const LEADS = {
  classic: [Classic, 'single oscillator', 1],
  theremin: [Theremin, 'eerie sine glide', 0.75],
  flute: [Flute, 'breathy pipe', 1],
  strings: [Strings, 'solo bowed', 1.25],
  vox: [Vox, 'sung vowel', 2.4],
  synth: [Synth, 'analogue lead', 1.5],
  glass: [Glass, 'struck glass', 2.2],
  kalimba: [Kalimba, 'thumb piano', 3],
  whale: [Whale, 'whale song', 1],
  rubber: [Rubber, 'squelchy sliding bass', 1],
  toy: [Toy, 'tiny toy piano', 4.5],
};
export const LEAD_NAMES = Object.keys(LEADS);
