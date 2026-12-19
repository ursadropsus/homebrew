// Texture library: generative layers that sit on top of the drone.
// Nothing is sampled: every texture is synthesized live and stays in key by asking
// the engine for its home note and scale. Each texture has two macro controls:
//   motion 0..1  how busy / how fast it moves (event density, sweep speed)
//   tone   0..1  register / brightness
//
// Interface: new T(engine, out, tape) builds persistent nodes into `out`;
// set(motion, tone); tick(now, horizon) schedules events ahead of time; speak(t) makes it heard at time t;
// dispose() stops persistent nodes (event nodes clean themselves up).

const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const irand = (a, b) => Math.floor(rand(a, b + 1));
const NYQ_SAFE = 16000;
const cents = ratio => 1200 * Math.log2(ratio);

// What the textures "run on": a speed that bends everything they sound (like tape: slower is lower), and a note that
// moves the whole texture to another pitch. Nothing is wired until one of them is used, so an untouched texture
// costs and sounds the same as ever.
export class Tape {
  constructor(ac) {
    this.ac = ac;
    this.speed = 1;
    this.nodes = new Map();      // AudioParam (cents) → does it follow the notes too?
    this.notes = [];             // [{ t, ratio }] in time order; ratio: how far from the home note, null = back home
  }
  source() { const s = this.ac.createConstantSource(); s.offset.value = 0; s.start(); return s; }
  add(param, notes) { if (!param) return; this.nodes.set(param, notes); this.bend?.connect(param); if (notes) this.pitch?.connect(param); }
  drop(param) { if (!this.nodes.has(param)) return; if (this.nodes.get(param)) this.pitch?.disconnect(param); this.bend?.disconnect(param); this.nodes.delete(param); }
  set(speed) {
    if (speed === this.speed) return;
    this.speed = speed;
    if (!this.bend) { this.bend = this.source(); for (const p of this.nodes.keys()) this.bend.connect(p); }
    this.bend.offset.setTargetAtTime(cents(speed), this.ac.currentTime, 0.03);
  }
  play(ratio, t, glide = 0.006) {
    if (!this.pitch) { this.pitch = this.source(); for (const [p, notes] of this.nodes) if (notes) this.pitch.connect(p); }
    while (this.notes.length > 1 && this.notes[1].t < this.ac.currentTime) this.notes.shift();
    this.notes = [...this.notes.filter(n => n.t < t), { t, ratio }];
    this.pitch.offset.cancelScheduledValues(t);
    this.pitch.offset.setTargetAtTime(ratio ? cents(ratio) : 0, t, glide);
  }
  at(t) { return this.notes.findLast(n => n.t <= t + 1e-4)?.ratio ?? null; }
  dispose() { for (const s of [this.bend, this.pitch]) if (s) { s.stop(); s.disconnect(); } this.nodes.clear(); }
}

class Texture {
  constructor(e, out, tape = new Tape(e.ac)) {
    this.e = e;
    this.tape = tape;
    this.ac = e.ac;
    this.out = out;
    this.motion = 0.4;
    this.tone = 0.5;
    this.next = 0;
    this.persist = [];
    this.follow = [];            // pitches of the nodes that are always there
  }
  set(motion, tone) { this.motion = motion; this.tone = tone; this.update?.(); }
  // Poisson-ish event clock: rate() events per second
  tick(now, horizon) {
    this.control?.(now);
    if (!this.event) return;
    if (this.next < now) this.next = now + rand(0, 0.2);
    while (this.next < horizon) {
      this.fire(this.next);
      this.next += -Math.log(1 - Math.random()) / (this.rate() * this.tape.speed);
    }
  }
  fire(t) { this.note = this.tape.at(t); this.event(t); this.note = null; }
  // speak up now: a note, a drum hit or a beat set it off
  speak(t) { if (this.event) this.fire(t); }
  // an event's node follows the speed while it sounds (its note was chosen when it started)
  bent(node) { this.tape.add(node.detune, false); node.addEventListener('ended', () => this.tape.drop(node.detune)); return node; }
  dispose() {
    for (const p of this.follow) this.tape.drop(p);
    for (const n of this.persist) { try { n.stop?.(); } catch {} n.disconnect(); }
  }
  // helpers
  gain(v = 1) { const g = this.ac.createGain(); g.gain.value = v; return g; }
  filter(type, f, q = 0.7) { const b = this.ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return this.held(b); }
  held(node) { if (node.detune) { this.tape.add(node.detune, true); this.follow.push(node.detune); } return node; }
  osc(type, hz) { const o = this.ac.createOscillator(); o.type = type; o.frequency.value = hz; o.start(); this.persist.push(o); return this.held(o); }
  pan(v) { const p = this.ac.createStereoPanner(); p.pan.value = v; return p; }
  noise(sec = 6, pink = false) {
    const ac = this.ac, b = ac.createBuffer(1, (ac.sampleRate * sec) | 0, ac.sampleRate), x = b.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < x.length; i++) {
      const w = Math.random() * 2 - 1;
      if (!pink) { x[i] = w; continue; }
      b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
      x[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2;
    }
    const s = ac.createBufferSource();
    s.buffer = b; s.loop = true; s.loopStart = rand(0, sec / 2); s.start(0, rand(0, sec));
    this.persist.push(s);
    return this.held(s);
  }
  // a one-shot note: sines at partial ratios with their own decays, cleaned up after
  ping(t, hz, amp, decay, partials, panPos, dest = this.out) {
    decay = Math.min(14, decay / this.tape.speed);
    const p = this.pan(panPos);
    p.connect(dest);
    let end = t;
    for (const [ratio, a, dk] of partials) {
      const f = hz * ratio;
      if (f > NYQ_SAFE) continue;
      const o = this.bent(this.ac.createOscillator()), g = this.ac.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(amp * a, t + 0.004);
      g.gain.setTargetAtTime(0, t + 0.004, (decay * dk) / 5);
      o.connect(g).connect(p);
      o.start(t);
      o.stop(t + decay * dk + 0.1);
      end = Math.max(end, t + decay * dk + 0.1);
      o.onended = () => { g.disconnect(); };
    }
    setTimeout(() => p.disconnect(), (end - this.ac.currentTime + 0.5) * 1000);
  }
  // scale degree → Hz, `oct` octaves above the home note (home = voice 1 folded to 130–260 Hz)
  // an event that plays a note keeps to that note, in the octaves it would have picked
  hz(deg, oct = 0) { return this.note ? this.e.textureHz(0, oct + Math.floor(deg / this.span())) * this.note : this.e.textureHz(deg, oct); }
  span() { return this.e.textureScale().length; }
}

// 1. Glass: sparse crystalline pings with inharmonic partials
class Glass extends Texture {
  rate() { return 0.15 + this.motion ** 2 * 5; }
  event(t) {
    const n = this.span(), hz = this.hz(irand(0, n * 2), 1 + Math.floor(this.tone * 2.2));
    const decay = rand(1.5, 5) * (1.2 - this.tone * 0.5);
    this.ping(t, hz, rand(0.4, 1) * 0.05, decay, [[1, 1, 1], [2.76, 0.45, 0.6], [5.4, 0.22, 0.35], [8.93, 0.1, 0.2]], rand(-0.8, 0.8));
  }
}

// 2. Stars: a cloud of tiny sine grains, density from motion
class Stars extends Texture {
  rate() { return 4 + this.motion ** 2 * 70; }
  event(t) {
    const n = this.span(), hz = this.hz(irand(0, n * 2), 1 + Math.floor(this.tone * 2.99));
    const len = rand(0.04, 0.2) * (1 - this.motion * 0.5);
    const o = this.bent(this.ac.createOscillator()), g = this.ac.createGain(), p = this.pan(rand(-1, 1));
    o.frequency.value = Math.min(hz, NYQ_SAFE);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(rand(0.3, 1) * 0.03, t + len / 2);
    g.gain.linearRampToValueAtTime(0, t + len);
    o.connect(g).connect(p).connect(this.out);
    o.start(t); o.stop(t + len + 0.02);
    o.onended = () => p.disconnect();
  }
  speak(t) { for (let i = 0; i < 9; i++) this.fire(t + i * 0.018); }
}

// 3. Choir: sawtooth voices through a formant bank that drifts between vowels
const VOWELS = [ // u o a e i : F1 F2 F3
  [325, 700, 2530], [450, 800, 2830], [800, 1150, 2900], [400, 1700, 2600], [300, 2100, 3000],
];
class Choir extends Texture {
  constructor(...a) {
    super(...a);
    this.vib = this.osc('sine', 4.7);
    const vibD = this.gain(7);
    this.vib.connect(vibD);
    this.formants = [this.filter('bandpass', 800, 9), this.filter('bandpass', 1150, 11), this.filter('bandpass', 2900, 13)];
    const sum = this.gain(0.9);
    this.formants.forEach((f, i) => f.connect(this.gain([1, 0.55, 0.3][i])).connect(sum));
    sum.connect(this.out);
    this.voices = [1, 1.5, 2].map((r, i) => {
      const v = this.gain(0.35), pan = this.pan([-0.5, 0.5, 0][i]);
      v.connect(pan);
      this.formants.forEach(f => pan.connect(f));
      const oscs = [-6, 6].map(c => { const o = this.osc('sawtooth', 100); o.detune.value = c; vibD.connect(o.detune); o.connect(v); return o; });
      return { r, oscs };
    });
    this.pos = rand(0, 2);
    this.target = this.pos;
  }
  control(now) {
    const dt = 0.05, lo = this.tone * 2, speed = (0.03 + this.motion * 0.5) * this.tape.speed;
    if (Math.abs(this.target - this.pos) < 0.02) this.target = rand(lo, lo + 2);
    this.pos += Math.sign(this.target - this.pos) * Math.min(Math.abs(this.target - this.pos), speed * dt);
    const i = Math.min(3, Math.floor(this.pos)), f = this.pos - i;
    this.formants.forEach((flt, k) => flt.frequency.setTargetAtTime(VOWELS[i][k] * (1 - f) + VOWELS[i + 1][k] * f, now, 0.15));
    const base = this.hz(0, -1);
    this.voices.forEach(v => v.oscs.forEach(o => o.frequency.setTargetAtTime(base * v.r, now, 0.3)));
  }
}

// 4. Bowl: a singing bowl, beating partial pairs, rubbed with occasional strikes
class Bowl extends Texture {
  constructor(...a) {
    super(...a);
    this.rub = this.gain(0.3);
    this.strike = this.gain(0.4);
    this.rub.connect(this.strike).connect(this.out);
    this.parts = [[1, 1, 0.6], [2.71, 0.5, 1.1], [5.15, 0.28, 1.7], [8.4, 0.14, 2.4]].map(([ratio, amp, beat]) => {
      const g = this.gain(amp * 0.5);
      g.connect(this.rub);
      return { ratio, beat, a: this.osc('sine', 100), b: this.osc('sine', 100), g };
    });
    this.parts.forEach(p => { p.a.connect(p.g); p.b.connect(p.g); });
  }
  rate() { return 0.03 + this.motion * 0.35; }
  event(t) {
    const g = this.strike.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(1, t, 0.008);
    g.setTargetAtTime(0.4, t + 0.05, 2.5);
  }
  control(now) {
    const f0 = this.hz(0, -1 + Math.floor(this.tone * 2.99));
    this.parts.forEach(p => {
      const f = f0 * p.ratio;
      p.a.frequency.setTargetAtTime(f, now, 0.4);
      p.b.frequency.setTargetAtTime(f + p.beat, now, 0.4);
    });
    this.rub.gain.setTargetAtTime(0.25 + 0.15 * Math.sin(now * 0.21) + 0.1 * Math.sin(now * 0.077), now, 0.5);
  }
}

// 5. Overtones: throat-singing whistle, resonant filters gliding between harmonics
class Overtones extends Texture {
  constructor(...a) {
    super(...a);
    this.src = this.osc('sawtooth', 100);
    this.body = this.filter('lowpass', 300);
    this.src.connect(this.body).connect(this.gain(0.12)).connect(this.out);
    this.bands = [0, 1].map(i => {
      const f = this.filter('bandpass', 800, 28), g = this.gain(1), p = this.pan(i ? 0.35 : -0.35);
      this.src.connect(f).connect(g).connect(p).connect(this.out);
      return { f, g, h: 6 + i * 3 };
    });
  }
  rate() { return 0.1 + this.motion * 1.2; }
  event() {
    const b = this.bands[irand(0, 1)], top = 8 + Math.round(this.tone * 16);
    b.h = irand(4, top);
  }
  control(now) {
    const f0 = this.hz(0, -1);
    this.src.frequency.setTargetAtTime(f0, now, 0.3);
    const glide = 0.4 / (this.motion + 0.25);
    this.bands.forEach(b => {
      b.f.frequency.setTargetAtTime(Math.min(f0 * b.h, NYQ_SAFE), now, glide);
      b.g.gain.setTargetAtTime(Math.sqrt(b.h) * 1.4, now, glide); // higher harmonics are weaker in a saw
    });
  }
}

// 6. Waves: two independent streams of pink-noise surf, left and right
class Waves extends Texture {
  constructor(...a) {
    super(...a);
    this.streams = [-0.6, 0.6].map(pos => {
      const lp = this.filter('lowpass', 400, 0.5), g = this.gain(0.1);
      this.noise(10, true).connect(lp).connect(g).connect(this.pan(pos)).connect(this.out);
      return { lp, g, next: 0 };
    });
  }
  control(now) {
    for (const s of this.streams) {
      if (s.next > now + 0.2) continue;
      const t = Math.max(now, s.next), period = (14 - this.motion * 9) * rand(0.7, 1.3) / this.tape.speed, rise = period * rand(0.3, 0.45);
      const peak = rand(0.5, 1) * 0.9, bright = 700 + this.tone * 4500;
      s.g.gain.setTargetAtTime(peak, t, rise / 2.5);
      s.lp.frequency.setTargetAtTime(bright * rand(0.7, 1.2), t, rise / 2.5);
      s.g.gain.setTargetAtTime(0.12, t + rise, (period - rise) / 3);
      s.lp.frequency.setTargetAtTime(250 + this.tone * 500, t + rise, (period - rise) / 3);
      s.next = t + period;
    }
  }
  speak(t) {                                               // a wave breaks here
    for (const s of this.streams) {
      for (const [p, high, low] of [[s.g.gain, 0.8, 0.12], [s.lp.frequency, 900 + this.tone * 4500, 250 + this.tone * 500]]) {
        p.cancelScheduledValues(t); p.setTargetAtTime(high, t, 0.05); p.setTargetAtTime(low, t + 0.3, 0.8 / this.tape.speed);
      }
      s.next = t + 3 / this.tape.speed;
    }
  }
}

// 7. Radio: shortwave noise wandering the band, a drifting heterodyne whistle, distant morse
class Radio extends Texture {
  constructor(...a) {
    super(...a);
    this.bp = this.filter('bandpass', 1200, 5);
    this.fade = this.gain(0.6);
    this.noise(6).connect(this.bp).connect(this.fade).connect(this.gain(0.9)).connect(this.out);
    this.whistle = this.osc('sine', 900);
    this.whistle.connect(this.gain(0.01)).connect(this.fade);
    this.beepBus = this.gain(1);
    this.beepBus.connect(this.filter('bandpass', 750, 2)).connect(this.fade);
    this.center = 1200;
    this.wf = 900;
  }
  rate() { return 0.05 + this.motion * 0.4; }
  event(t) {
    const hz = rand(620, 820) * (this.note ?? 1), unit = rand(0.05, 0.08) / this.tape.speed, o = this.bent(this.ac.createOscillator()), g = this.ac.createGain();
    o.frequency.value = hz;
    g.gain.value = 0;
    let at = t;
    for (let i = 0, n = irand(4, 12); i < n; i++) {
      const len = unit * (Math.random() < 0.35 ? 3 : 1);
      g.gain.setValueAtTime(0.05, at);
      g.gain.setValueAtTime(0, at + len);
      at += len + unit * (Math.random() < 0.2 ? 3 : 1);
    }
    o.connect(g).connect(this.beepBus);
    o.start(t); o.stop(at + 0.05);
    o.onended = () => g.disconnect();
  }
  control(now) {
    const lo = 400 + this.tone * 1200, hi = 1500 + this.tone * 2500, step = 20 + this.motion * 120;
    this.center = Math.max(lo, Math.min(hi, this.center + rand(-step, step)));
    this.bp.frequency.setTargetAtTime(this.center, now, 0.3);
    this.wf = Math.max(300, Math.min(2500, this.wf + rand(-15, 15) * (1 + this.motion * 3)));
    this.whistle.frequency.setTargetAtTime(this.wf, now, 0.2);
    this.fade.gain.setTargetAtTime(0.45 + 0.4 * Math.sin(now * 0.31) * Math.sin(now * 0.053), now, 0.3);
  }
}

// 8. Crackle: tape hiss and vinyl crackle
class Crackle extends Texture {
  constructor(...a) {
    super(...a);
    this.hissLp = this.filter('lowpass', 6000);
    this.noise(5).connect(this.filter('highpass', 1800)).connect(this.hissLp).connect(this.gain(0.035)).connect(this.out);
    this.clicks = [0.002, 0.004, 0.009].map(len => {
      const n = (this.ac.sampleRate * len) | 0, b = this.ac.createBuffer(1, n, this.ac.sampleRate), x = b.getChannelData(0);
      for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
      return b;
    });
  }
  update() { this.hissLp?.frequency.setTargetAtTime(2500 + this.tone * 9000, this.ac.currentTime, 0.1); }
  rate() { return 2 + this.motion ** 2 * 60; }
  event(t) {
    const s = this.bent(this.ac.createBufferSource()), g = this.ac.createGain(), p = this.pan(rand(-0.6, 0.6));
    const pop = Math.random() < 0.08;
    s.buffer = this.clicks[pop ? 2 : irand(0, 1)];
    s.playbackRate.value = (pop ? rand(0.3, 0.6) : rand(0.6, 1.6)) * (this.note ?? 1);
    g.gain.value = (pop ? 0.35 : 0.25) * Math.random() ** 2.5;
    s.connect(g).connect(p).connect(this.out);
    s.start(t);
    s.onended = () => p.disconnect();
  }
  speak(t) { for (let i = 0; i < 6; i++) this.fire(t + rand(0, 0.05)); }
}

// 9. Data: bursts of computer bleeps in key
class Data extends Texture {
  constructor(...a) {
    super(...a);
    this.lp = this.filter('lowpass', 2600);
    this.lp.connect(this.out);
    this.persist.push(this.lp);
  }
  rate() { return 0.15 + this.motion * 0.9; }
  event(t) {
    const n = this.span(), step = rand(0.05, 0.11) / this.tape.speed, count = irand(3, 10), oct = 1 + Math.floor(this.tone * 2.2);
    const p = this.pan(rand(-0.7, 0.7)), type = Math.random() < 0.5 ? 'square' : 'triangle';
    p.connect(this.lp);
    for (let i = 0; i < count; i++) {
      const at = t + i * step, o = this.bent(this.ac.createOscillator()), g = this.ac.createGain();
      o.type = type;
      o.frequency.value = this.hz(irand(0, n * 2), oct);
      if (Math.random() < 0.15) o.frequency.exponentialRampToValueAtTime(o.frequency.value * rand(1.5, 3), at + step * 0.7);
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.025, at + 0.004);
      g.gain.setTargetAtTime(0, at + step * 0.5, step / 6);
      o.connect(g).connect(p);
      o.start(at); o.stop(at + step + 0.05);
    }
    setTimeout(() => p.disconnect(), (t + count * step - this.ac.currentTime + 0.5) * 1000);
  }
}

// name → [class, short description for the display, level trim]; order = knob order.
// Trims were measured (analyser RMS/peak, voices muted) so every texture sits about
// 9 dB under a 2-voice drone at level 60%; sparse ones are matched by peaks instead.
export const LIBRARY = {
  glass: [Glass, 'crystal pings', 3],
  stars: [Stars, 'grain cloud', 6],
  choir: [Choir, 'drifting vowels', 1],
  bowl: [Bowl, 'singing bowl', 0.55],
  overtones: [Overtones, 'harmonic whistle', 0.28],
  waves: [Waves, 'surf', 0.4],
  radio: [Radio, 'shortwave', 2],
  crackle: [Crackle, 'tape + vinyl', 2],
  data: [Data, 'computer bleeps', 6],
};
// what panels call them, where the library key alone doesn't say it
export const TEXTURE_LABELS = { stars: 'sparkles', bowl: 'singing bowl', data: 'bleeps' };
export const TEXTURE_NAMES = Object.keys(LIBRARY);

// One layer slot: crossfades between textures when you change the selection.
export class Layer {
  constructor(e, dest) {
    this.e = e;
    this.bus = e.ac.createGain();
    this.bus.gain.value = 0;
    this.bus.connect(dest);
    this.meter = e.ac.createAnalyser(); // activity light on the panel
    this.meter.fftSize = 512;
    this.bus.connect(this.meter);
    this.name = null;
    this.tex = null;
    this.tape = new Tape(e.ac);
  }
  update(on, name, level, motion, tone) {
    const t = this.e.ac.currentTime, want = on ? name : null;
    if (want !== this.name) {
      const old = this.tex;
      if (old) {
        old.out.gain.setTargetAtTime(0, t, 0.4);
        setTimeout(() => { old.dispose(); setTimeout(() => old.out.disconnect(), 8000); }, 2500);
      }
      this.tex = null;
      if (want) {
        const out = this.e.ac.createGain();
        out.gain.value = 0;
        out.gain.setTargetAtTime(LIBRARY[want][2], t, 0.6);
        out.connect(this.bus);
        this.tex = new LIBRARY[want][0](this.e, out, this.tape);
      }
      this.name = want;
    }
    this.tex?.set(motion, tone);
    this.bus.gain.setTargetAtTime(level * level * 1.6, t, 0.1);
  }
  tick(now, horizon) { this.tex?.tick(now, horizon); }
  speak(t) { this.tex?.speak(t); }
}
