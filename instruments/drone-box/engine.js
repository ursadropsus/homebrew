// Drone box audio engine. Knows nothing about the DOM: it reads params and exposes
// start/stop and a mono lead voice (noteOn/noteOff by source id).
//
//  4 voices × 4 oscillators (detuned pair, centre, octave up), each panned
//    → bus → lowpass (breathing LFO on cutoff) ─┐
//  lead osc (vibrato) → envelope → level → lp ──┴→ post → dry ─────────────┐
//                                                    ├→ convolver reverb ──┤→ master → comp → analyser → out
//                                                    └→ delay ⟲ (lp + fb) ─┘
import { P, SCALES } from './params.js';

const voiceIds = [1, 2, 3, 4];

function impulse(ac, sec) {
  const r = ac.sampleRate, n = (r * sec) | 0, b = ac.createBuffer(2, n, r);
  for (let c = 0; c < 2; c++) {
    const x = b.getChannelData(c);
    for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  }
  return b;
}

export class Engine {
  constructor() {
    this.ac = null;
    this.running = false;
    this.held = []; // lead note stack: [{ id, hz }], last = sounding
    this.gate = false;
  }

  init() {
    const ac = (this.ac = new AudioContext({ latencyHint: 'interactive' }));
    const gain = v => { const g = ac.createGain(); g.gain.value = v; return g; };

    this.master = gain(0);
    const comp = ac.createDynamicsCompressor();
    this.analyser = ac.createAnalyser();
    this.analyser.fftSize = 2048;
    this.master.connect(comp).connect(this.analyser).connect(ac.destination);

    this.bus = gain(1);
    this.filt = ac.createBiquadFilter();
    this.filt.type = 'lowpass';
    this.post = gain(1);
    this.bus.connect(this.filt).connect(this.post);

    this.dry = gain(1);
    this.post.connect(this.dry).connect(this.master);
    const conv = ac.createConvolver();
    conv.buffer = impulse(ac, 4.5);
    this.verbG = gain(0);
    this.post.connect(conv).connect(this.verbG).connect(this.master);
    this.delay = ac.createDelay(2);
    const fb = gain(0.5), dlp = ac.createBiquadFilter();
    dlp.frequency.value = 2200;
    this.dlyG = gain(0);
    this.post.connect(this.delay).connect(dlp).connect(fb).connect(this.delay);
    dlp.connect(this.dlyG).connect(this.master);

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
      return { g, oscs, dr: [0, 0, 0, 0] };
    });

    // lead: mono, vibrato from the ribbon's y axis
    this.lead = ac.createOscillator();
    this.leadEnv = gain(0);
    this.leadLvl = gain(0);
    const leadLp = ac.createBiquadFilter();
    leadLp.frequency.value = 3800;
    leadLp.Q.value = 0.7;
    this.lead.connect(this.leadEnv).connect(this.leadLvl).connect(leadLp).connect(this.post);
    this.vib = ac.createOscillator();
    this.vib.frequency.value = 5.2;
    this.vibG = gain(0);
    this.vib.connect(this.vibG).connect(this.lead.detune);
    this.lead.start();
    this.vib.start();

    for (const p of Object.values(P)) p.on(() => this.apply());
    this.apply();
    setInterval(() => this.driftTick(), 120);
  }

  async start() {
    if (!this.ac) this.init();
    await this.ac.resume();
    this.running = true;
    this.apply();
  }
  stop() {
    this.running = false;
    this.allNotesOff();
    this.apply();
    setTimeout(() => !this.running && this.ac.suspend(), 600);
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
    to(this.filt.frequency, P.cutoff.value, 0.08);
    to(this.filt.Q, P.res.value, 0.08);
    to(this.lfo.frequency, P.breath.value, 0.1);
    to(this.lfoG.gain, P.cutoff.value * P.depth.value * 0.85, 0.1);
    to(this.verbG.gain, P.reverb.value * 1.5, 0.1);
    to(this.dry.gain, 1 - P.reverb.value * 0.55, 0.1);
    to(this.dlyG.gain, P.echo.value, 0.1);
    // slow time constant: moving the time knob bends the echoes like tape
    to(this.delay.delayTime, P.time.value, 0.25);
    if (this.lead.type !== P['lead.wave'].option) this.lead.type = P['lead.wave'].option;
    to(this.leadLvl.gain, P['lead.level'].value * 0.14, 0.05);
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
    const t = this.ac.currentTime, f = this.lead.frequency, env = this.leadEnv.gain;
    if (legato) f.setTargetAtTime(hz, t, Math.max(0.004, P['lead.glide'].value / 3));
    else { f.cancelScheduledValues(t); f.setValueAtTime(hz, t); }
    if (!this.gate) {
      env.cancelScheduledValues(t);
      env.setValueAtTime(env.value, t);
      env.setTargetAtTime(1, t, P['lead.attack'].value / 3);
      this.gate = true;
    }
  }
  release() {
    if (!this.ac) return;
    const t = this.ac.currentTime, env = this.leadEnv.gain;
    env.cancelScheduledValues(t);
    env.setValueAtTime(env.value, t);
    env.setTargetAtTime(0, t, P['lead.release'].value / 3);
    this.gate = false;
  }
  vibrato(amount) {
    if (this.ac) this.vibG.gain.setTargetAtTime(amount * 40, this.ac.currentTime, 0.12);
  }
}
