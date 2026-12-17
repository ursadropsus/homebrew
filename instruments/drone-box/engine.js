// Drone box audio engine. Knows nothing about the DOM: it reads params and exposes
// start/stop, recording, and a mono lead voice (noteOn/noteOff by source id).
//
//  4 voices × 4 oscs (panned) → bus → filter (LP/BP/HP, breath LFO) ─┐
//  lead osc (vibrato) → env → level → lp ─────────────────────────────┤
//  air: looped noise → band → slow swell ─────────────────────────────┴→ post
//  post → ensemble (3 modulated delays, 120° apart) → fx
//  fx → dry ────────────────────────────────────────────────────────────┐
//  fx → pre-delay → verbIn → convolver A/B (crossfaded on decay change) → verbOut → verbG ─┤
//                     ↑ shimmer: verbOut → hp → octave-up shifter → lp → soft clip → gain ┘ (loop)
//  fx → delay ⟲ (lp + fb) → echo gain ─────────────────────────────────┤ (+ echoes into reverb)
//  master → tilt EQ (low/high shelves) → compressor → analyser → out (+ recorder)
import { P, SCALES } from './params.js';
import { createRecorder } from '../../kit/recorder.js';
import { Layer } from './textures.js';
import { LEADS } from './leads.js';
import { FxSlot } from './fx.js';

const voiceIds = [1, 2, 3, 4];

function noiseBuffer(ac, sec, ch = 2) {
  const b = ac.createBuffer(ch, (ac.sampleRate * sec) | 0, ac.sampleRate);
  for (let c = 0; c < ch; c++) { const x = b.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
  return b;
}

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

// sine LFO with a phase offset (native oscillators all start at phase 0)
function phasedSine(ac, hz, phase) {
  const o = ac.createOscillator();
  o.setPeriodicWave(ac.createPeriodicWave(new Float32Array([0, Math.sin(phase)]), new Float32Array([0, Math.cos(phase)]), { disableNormalization: true }));
  o.frequency.value = hz;
  o.start();
  return o;
}

export class Engine {
  constructor() {
    this.ac = null;
    this.running = false;
    this.held = []; // lead note stack: [{ id, hz }], last = sounding
    this.gate = false;
  }

  async init() {
    const ac = (this.ac = new AudioContext({ latencyHint: 'interactive' }));
    await Promise.all(['shifter', 'crusher'].map(w => ac.audioWorklet.addModule(new URL(`../../kit/worklets/${w}.js`, import.meta.url))));
    const gain = v => { const g = ac.createGain(); g.gain.value = v; return g; };
    const biquad = (type, f, q = 0.7) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };

    // ---- output: master → tilt → compressor → analyser → speakers ----
    this.master = gain(0);
    this.tiltLo = biquad('lowshelf', 280);
    this.tiltHi = biquad('highshelf', 3200);
    const comp = ac.createDynamicsCompressor(); // defaults: the loudness v0 was tuned against
    this.analyser = ac.createAnalyser();
    this.analyser.fftSize = 2048;
    // two global FX slots sit between the master mix and the tone tilt
    const fxA = gain(1), fxB = gain(1);
    this.master.connect(fxA);
    this.fxSlots = [new FxSlot(this, fxA, fxB), new FxSlot(this, fxB, this.tiltLo)];
    this.tiltLo.connect(this.tiltHi).connect(comp).connect(this.analyser).connect(ac.destination);
    this.out = comp;
    // stereo meter taps (read by the panel's output meter)
    const split = ac.createChannelSplitter(2);
    comp.connect(split);
    this.meters = [0, 1].map(ch => { const a = ac.createAnalyser(); a.fftSize = 1024; split.connect(a, ch); return a; });

    // ---- sources → post ----
    this.bus = gain(1);
    this.filt = ac.createBiquadFilter();
    this.post = gain(1);
    this.bus.connect(this.filt).connect(this.post);

    this.lfo = ac.createOscillator();
    this.lfoG = gain(0);
    this.lfo.connect(this.lfoG).connect(this.filt.frequency);
    this.lfo.start();

    this.voices = voiceIds.map(() => {
      const g = gain(0);
      g.connect(this.bus);
      const oscs = [0, 1, 2, 3].map(() => {
        const o = ac.createOscillator(), pan = ac.createStereoPanner();
        o.connect(pan).connect(g);
        o.start();
        return { o, pan };
      });
      const meter = ac.createAnalyser(); // for the voice card's creature and LED ladder
      meter.fftSize = 512;
      g.connect(meter);
      return { g, oscs, dr: [0, 0, 0, 0], meter };
    });

    // lead: a swappable patch (leads.js) → level → post; vibrato from the ribbon's height
    this.leadLvl = gain(0);
    this.leadLvl.connect(this.post);
    this.vib = ac.createOscillator();
    this.vib.frequency.value = 5.2;
    this.vibG = gain(0);
    this.vib.connect(this.vibG);
    this.vib.start();
    this.patch = null;
    this.patchName = null;

    // air: filtered noise that swells slowly, like wind in an antenna
    const noise = ac.createBufferSource();
    noise.buffer = noiseBuffer(ac, 8);
    noise.loop = true;
    noise.start();
    const swell = gain(0.65), swellLfo = ac.createOscillator(), swellD = gain(0.35);
    swellLfo.frequency.value = 0.09;
    swellLfo.connect(swellD).connect(swell.gain);
    swellLfo.start();
    this.airG = gain(0);
    noise.connect(biquad('highpass', 3200)).connect(biquad('lowpass', 11000)).connect(swell).connect(this.airG).connect(this.post);

    // texture layers join after the main filter, so the drone's filter never muffles them
    this.layers = [1, 2, 3].map(() => new Layer(this, this.post));

    // ---- ensemble: three short delays swept by slow + fast LFOs, 120° apart ----
    const fx = gain(1);
    this.ensDry = gain(1);
    this.ensWet = gain(0);
    this.post.connect(this.ensDry).connect(fx);
    [-0.75, 0, 0.75].forEach((panPos, k) => {
      const d = ac.createDelay(0.05);
      d.delayTime.value = 0.011;
      const pan = ac.createStereoPanner();
      pan.pan.value = panPos;
      const ph = (k * 2 * Math.PI) / 3;
      phasedSine(ac, 0.55, ph).connect(gain(0.0035)).connect(d.delayTime);
      phasedSine(ac, 6.3, ph).connect(gain(0.00035)).connect(d.delayTime);
      this.post.connect(d).connect(pan).connect(this.ensWet);
    });
    this.ensWet.connect(fx);

    // ---- dry ----
    this.dry = gain(1);
    fx.connect(this.dry).connect(this.master);

    // ---- reverb with shimmer loop ----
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
    this.verbOut.connect(this.verbG).connect(this.master);

    this.shifter = new AudioWorkletNode(ac, 'hb-shifter', { outputChannelCount: [2] });
    const clip = ac.createWaveShaper();
    clip.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(((i / 1024) * 2 - 1) * 2) / Math.tanh(2));
    this.shimG = gain(0);
    const loopDelay = ac.createDelay(0.5); // Web Audio needs a delay in every feedback cycle
    loopDelay.delayTime.value = 0.08;
    this.verbOut.connect(biquad('highpass', 350)).connect(this.shifter).connect(biquad('lowpass', 7500))
      .connect(clip).connect(this.shimG).connect(loopDelay).connect(this.verbIn);

    // ---- echo ----
    this.delay = ac.createDelay(2);
    const fb = gain(0.5), dlp = biquad('lowpass', 2600);
    this.dlyG = gain(0);
    fx.connect(this.delay).connect(dlp).connect(fb).connect(this.delay);
    dlp.connect(this.dlyG).connect(this.master);
    this.dlyG.connect(gain(0.5)).connect(this.verbIn); // echoes bloom into the reverb

    await this.setDecay(P.decay.value, true);
    let decayTimer;
    P.decay.on(() => { clearTimeout(decayTimer); decayTimer = setTimeout(() => this.setDecay(P.decay.value), 250); });

    this.recorder = await createRecorder(ac, this.out);

    for (const p of Object.values(P)) p.on(() => this.apply());
    this.apply();
    setInterval(() => this.driftTick(), 120);
    // event scheduler for layers: look 150 ms ahead; pauses with the context
    setInterval(() => {
      const now = this.ac.currentTime;
      this.layers.forEach(l => l.tick(now, now + 0.15));
      this.fxSlots.forEach(f => f.control(now));
    }, 50);
  }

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

  async start() {
    this._init ??= this.init(); // guard against double-clicks during async setup
    await this._init;
    await this.ac.resume();
    this.running = true;
    this.apply();
  }
  stop() {
    this.running = false;
    this.allNotesOff();
    this.apply();
    setTimeout(() => !this.running && !this.recorder.recording && this.ac.suspend(), 600);
  }

  apply() {
    if (!this.ac) return;
    const t = this.ac.currentTime, to = (ap, v, tc = 0.06) => ap.setTargetAtTime(v, t, tc);
    const w = P.width.value;
    this.voices.forEach((V, i) => {
      const n = i + 1, on = P[`v${n}.on`].value, hz = P[`v${n}.pitch`].value, type = P[`v${n}.wave`].option;
      // detuned pair spread left/right, centre osc in the middle, octave alternates sides per voice
      const pans = [-w * 0.8, w * 0.8, 0, (i % 2 ? 0.5 : -0.5) * w];
      V.oscs.forEach(({ o, pan }, k) => {
        if (o.type !== type) o.type = type;
        to(o.frequency, hz, 0.04);
        to(pan.pan, pans[k], 0.1);
      });
      to(V.g.gain, on ? P[`v${n}.level`].value * 0.11 : 0, on ? 1.1 : 0.7);
    });
    if (this.filt.type !== P.fmode.option) this.filt.type = P.fmode.option;
    to(this.filt.frequency, P.cutoff.value, 0.08);
    // bandpass/highpass need gentler Q to stay musical
    to(this.filt.Q, P.fmode.value ? 0.5 + P.res.value * 0.6 : P.res.value, 0.08);
    to(this.lfo.frequency, P.breath.value, 0.1);
    to(this.lfoG.gain, P.cutoff.value * P.depth.value * 0.85, 0.1);

    to(this.airG.gain, P.air.value ** 2 * 0.09, 0.15);
    const e = P.ensemble.value;
    to(this.ensWet.gain, e * 0.75, 0.1);
    to(this.ensDry.gain, 1 - e * 0.4, 0.1);

    const r = P.reverb.value;
    to(this.verbG.gain, r * 1.4, 0.1);
    to(this.dry.gain, 1 - r * 0.6, 0.1);
    to(this.shimG.gain, P.shimmer.value * 0.62, 0.15);
    to(this.dlyG.gain, P.echo.value, 0.1);
    // slow time constant: moving the time knob bends the echoes like tape
    to(this.delay.delayTime, P.time.value, 0.25);

    to(this.tiltLo.gain, -P.tone.value * 7, 0.1);
    to(this.tiltHi.gain, P.tone.value * 9, 0.1);

    this.layers.forEach((L, i) => {
      const n = i + 1;
      L.update(P[`L${n}.on`].value, P[`L${n}.tex`].option, P[`L${n}.level`].value, P[`L${n}.motion`].value, P[`L${n}.tone`].value);
    });

    this.fxSlots.forEach((F, i) => {
      const n = i + 1;
      F.update(P[`FX${n}.on`].value, P[`FX${n}.type`].option, P[`FX${n}.mix`].value, P[`FX${n}.motion`].value, P[`FX${n}.tone`].value);
    });
    if (P['lead.patch'].option !== this.patchName) this.switchPatch(P['lead.patch'].option);
    this.patch.update({ wave: P['lead.wave'].option, colour: P['lead.colour'].value });
    to(this.leadLvl.gain, P['lead.level'].value * 0.14 * LEADS[this.patchName][2], 0.05);
    to(this.master.gain, this.running ? P.volume.value : 0, this.running ? 0.4 : 0.15);
    if (!P['lead.hold'].value && !this.held.length && this.gate) this.release();
  }

  // each oscillator wanders slowly, like warm analogue circuits
  driftTick() {
    if (!this.running) return;
    const t = this.ac.currentTime, d = P.drift.value, s = P.spread.value, lim = 4 + d * 30;
    this.voices.forEach(V => V.oscs.forEach(({ o }, k) => {
      V.dr[k] = Math.max(-lim, Math.min(lim, (V.dr[k] + (Math.random() - 0.5) * d * 5) * 0.985));
      o.detune.setTargetAtTime([0, s, -s, 1200 + s / 2][k] + V.dr[k], t, 0.35);
    }));
  }

  // ---------- lead ----------
  // root follows voice 1, folded into 130–260 Hz, then shifted by the octave knob
  root() {
    let r = P['v1.pitch'].value;
    while (r < 130) r *= 2;
    while (r >= 260) r /= 2;
    return r * 2 ** P['lead.oct'].value;
  }
  scale() { return SCALES[P['lead.scale'].option]; }
  // textures stay in key: voice 1 folded to 130–260 Hz (ignores the lead octave), lead's scale
  home() {
    let r = P['v1.pitch'].value;
    while (r < 130) r *= 2;
    while (r >= 260) r /= 2;
    return r;
  }
  textureScale() { return this.scale() || SCALES['minor pent']; }
  textureHz(d, oct = 0) {
    const s = this.textureScale(), n = s.length, o = Math.floor(d / n);
    return this.home() * 2 ** (oct + (s[((d % n) + n) % n] + 12 * o) / 12);
  }
  degreeHz(d) {
    const s = this.scale(), n = s.length, o = Math.floor(d / n);
    return this.root() * 2 ** ((s[((d % n) + n) % n] + 12 * o) / 12);
  }
  semiHz(semi) { return this.root() * 2 ** (semi / 12); }

  noteOn(id, hz) {
    if (!this.running) return false;
    const legato = this.gate;
    this.held = this.held.filter(h => h.id !== id);
    this.held.push({ id, hz });
    this.sound(hz, legato);
    return true;
  }
  noteOff(id) {
    const wasTop = this.held.at(-1)?.id === id;
    this.held = this.held.filter(h => h.id !== id);
    if (!wasTop) return;
    if (this.held.length) this.sound(this.held.at(-1).hz, true);
    else if (!P['lead.hold'].value) this.release();
  }
  allNotesOff() { this.held = []; this.release(); }

  sound(hz, legato) {
    this.patch.play(hz, legato, { glide: P['lead.glide'].value, attack: P['lead.attack'].value });
    this.gate = true;
  }
  release() {
    if (!this.ac || !this.patch) return;
    this.patch.release({ release: P['lead.release'].value });
    this.gate = false;
  }
  // swap lead patch: fade the old one out (its tail keeps ringing), carry a held note over
  switchPatch(name) {
    const old = this.patch, t = this.ac.currentTime;
    if (old) {
      old.out.gain.setTargetAtTime(0, t, 0.15);
      setTimeout(() => { old.dispose(); setTimeout(() => old.out.disconnect(), 6000); }, 1200);
    }
    const out = this.ac.createGain();
    out.connect(this.leadLvl);
    this.patch = new LEADS[name][0](this, out);
    this.patchName = name;
    this.patch.update({ wave: P['lead.wave'].option, colour: P['lead.colour'].value });
    const top = this.held.at(-1);
    if (this.gate && top) this.patch.play(top.hz, false, { glide: 0, attack: P['lead.attack'].value });
  }
  vibrato(amount) {
    if (this.ac) this.vibG.gain.setTargetAtTime(amount * 40, this.ac.currentTime, 0.12);
  }
}
