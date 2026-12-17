// DB-4 engine: a fixed rack of devices (devices/*.js), patched as in params.js CABLES.
// Knows nothing about the DOM. It hosts the devices (audio context, running state, key)
// and keeps the API the panel uses: start/stop, recording, lead notes, meters.
//
//  4 × BLIP → PUFF (filter, breath LFO) ─┐
//  MELODY (lead) ────────────────────────┤
//  AIR (noise swell) ────────────────────┼→ ENSEMBLE → NEBULA (reverb · shimmer · echo) → PIP-OUT
//  3 × SPROUT (texture layers) ──────────┘
//  PIP-OUT: volume → send → ZAP 1 → ZAP 2 → return → tilt EQ → compressor → speakers
import { P, RACK, CABLES } from './params.js';
import { Graph } from '../../kit/device.js';
import { createRecorder } from '../../kit/recorder.js';
import { SCALES } from '../../devices/melody.js';

export class Engine {
  constructor() {
    this.ac = null;
    this.running = false;
  }

  async init() {
    const ac = (this.ac = new AudioContext({ latencyHint: 'interactive' }));
    await Promise.all(['shifter', 'crusher'].map(w => ac.audioWorklet.addModule(new URL(`../../kit/worklets/${w}.js`, import.meta.url))));

    // build every device, then patch
    this.devices = {};
    for (const d of RACK) {
      const dev = new d.cls(this, d.p, d.opts);
      Object.assign(dev, { id: d.id, type: d.type, prefix: d.prefix });
      this.devices[d.id] = dev;
    }
    this.graph = new Graph(ac);
    for (const [a, out, b, inp] of CABLES) this.graph.connect(this.devices[a], out, this.devices[b], inp);
    await this.devices.nebula.ready();

    const dv = this.devices;
    this.voices = [1, 2, 3, 4].map(n => dv[`blip${n}`]);
    this.layers = [1, 2, 3].map(n => dv[`sprout${n}`]);
    this.lead = dv.melody;
    this.analyser = dv.pipout.analyser;
    this.meters = dv.pipout.meters;
    this.out = dv.pipout.comp;
    this.recorder = await createRecorder(ac, this.out);

    // event scheduler for layers and effects: look 150 ms ahead; pauses with the context
    const ticking = Object.values(dv).filter(d => d.tick);
    setInterval(() => {
      const now = this.ac.currentTime;
      ticking.forEach(d => d.tick(now, now + 0.15));
    }, 50);
  }

  async start() {
    this._init ??= this.init(); // guard against double-clicks during async setup
    await this._init;
    await this.ac.resume();
    this.running = true;
    this.devices.pipout.apply();
  }
  stop() {
    this.running = false;
    this.allNotesOff();
    this.devices.pipout.apply();
    setTimeout(() => !this.running && !this.recorder.recording && this.ac.suspend(), 600);
  }

  // ---------- key (a host service: textures and the lead play in it) ----------
  // key centre: voice 1 folded into 130–260 Hz
  home() {
    let r = P['v1.pitch'].value;
    while (r < 130) r *= 2;
    while (r >= 260) r /= 2;
    return r;
  }
  scale() { return SCALES[P['lead.scale'].option]; }
  textureScale() { return this.scale() || SCALES['minor pent']; }
  textureHz(d, oct = 0) {
    const s = this.textureScale(), n = s.length, o = Math.floor(d / n);
    return this.home() * 2 ** (oct + (s[((d % n) + n) % n] + 12 * o) / 12);
  }

  // lead notes: works before the audio exists (the panel labels the ribbon at load)
  root() { return this.home() * 2 ** P['lead.oct'].value; }
  degreeHz(d) {
    const s = this.scale(), n = s.length, o = Math.floor(d / n);
    return this.root() * 2 ** ((s[((d % n) + n) % n] + 12 * o) / 12);
  }
  semiHz(semi) { return this.root() * 2 ** (semi / 12); }

  // ---------- lead (delegates to the MELODY device) ----------
  get held() { return this.lead?.held ?? []; }
  noteOn(id, hz) { return this.running && !!this.lead?.noteOn(id, hz); }
  noteOff(id) { this.lead?.noteOff(id); }
  allNotesOff() { this.lead?.allNotesOff(); }
  vibrato(amount) { this.lead?.vibrato(amount); }
}
