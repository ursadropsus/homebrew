// LEAD (type 'melody'): a mono lead. Swappable patches (leads.js) → level → out; vibrato from the
// ribbon's height. Last-note priority with legato, optional hold. Notes in by id:
// noteOn(id, hz) / noteOff(id), also exposed as the 'notes' input port.
// Plays in the host's key: root = host.home() shifted by the octave knob.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { LEADS, LEAD_NAMES } from './leads.js';
import { WAVES, waveFmt } from './blip.js';

export const SCALES = {
  'free': null,
  'minor pent': [0, 3, 5, 7, 10],
  'major pent': [0, 2, 4, 7, 9],
  'dorian': [0, 2, 3, 5, 7, 9, 10],
  'minor': [0, 2, 3, 5, 7, 8, 10],
  'major': [0, 2, 4, 5, 7, 9, 11],
  // raags (their notes going up; ornaments and the way a raag moves are the player's)
  'yaman': [0, 2, 4, 6, 7, 9, 11],
  'bhairav': [0, 1, 4, 5, 7, 8, 11],
  'todi': [0, 1, 3, 6, 7, 8, 11],
  'kafi': [0, 2, 3, 5, 7, 9, 10],
  'bhupali': [0, 2, 4, 7, 9],
  'malkauns': [0, 3, 5, 8, 10],
  // dark, with the half step right above the key note: the CHOIR's own is the six-note one
  'phrygian': [0, 1, 3, 5, 7, 8, 10],
  'ritual': [0, 1, 5, 7, 8, 10],
  // what bagpipes are bored to: Highland and Irish ones, and the Balkan gaida
  'mixolydian': [0, 2, 4, 5, 7, 9, 10],
  'hidjaz': [0, 1, 4, 5, 7, 8, 10],
  // the church modes that were missing (major is the Ionian, minor the Aeolian one), and minor pent with the blue note
  'lydian': [0, 2, 4, 6, 7, 9, 11],
  'locrian': [0, 1, 3, 5, 6, 8, 10],
  'blues': [0, 3, 5, 6, 7, 10],
};

// the lead's key, from the host's key centre (home, Hz) and the lead's params: works
// before any audio exists (panels label their ribbons at load)
export function keyOf(home, p) {
  const root = home * 2 ** p.oct.value, scale = SCALES[p.scale.option];
  return {
    root, scale,
    degreeHz(d) {
      const s = scale || SCALES['minor pent'], n = s.length, o = Math.floor(d / n);
      return root * 2 ** ((s[((d % n) + n) % n] + 12 * o) / 12);
    },
    semiHz: semi => root * 2 ** (semi / 12),
  };
}

export class Melody extends Device {
  static type = 'melody';
  static family = 'instrument';
  static params() {
    return [
      { id: 'patch', label: 'sound', options: LEAD_NAMES, default: 0,
        detail() { return `${this.option} · ${LEADS[this.option][1]}`; } },
      { id: 'colour', label: 'colour', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 1 },
      { id: 'oct', label: 'octave', min: -2, max: 2, step: 1, mod: true, bipolar: true, default: 0,
        fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'glide', label: 'glide', min: 0, max: 1, default: 0.08, fmt: fmt.sec },
      { id: 'attack', label: 'attack', min: 0.003, max: 3, curve: 'log', default: 0.04, fmt: fmt.sec },
      { id: 'release', label: 'release', min: 0.03, max: 6, curve: 'log', default: 0.8, fmt: fmt.sec },
      { id: 'wave', label: 'wave', options: WAVES, default: 1, fmt: waveFmt },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'hold', label: 'hold', options: ['off', 'on'], default: 0 },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    const ac = this.ac;
    this.held = []; // note stack: [{ id, hz }], last = sounding
    this.gate = false;
    this.leadLvl = this.gain(0);
    this.vel = this.gain(1);      // how loud this note is, for players that say so
    this.vel.connect(this.leadLvl);
    this.vib = ac.createOscillator();
    this.vib.frequency.value = 5.2;
    this.vibG = this.gain(0); // patches wire this into their oscillators' detune
    this.vib.connect(this.vibG);
    this.vib.start();
    this.track(this.vib);
    this.patch = null;
    this.patchName = null;
    this.outs.out = { kind: 'audio', node: this.leadLvl };
    this.ins.notes = { kind: 'note', node: this };
    this.watch();
  }
  apply() {
    const { p } = this;
    if (p.patch.option !== this.patchName) this.switchPatch(p.patch.option);
    this.patch.update({ wave: p.wave.option, colour: p.colour.value });
    this.to(this.leadLvl.gain, p.level.value * 0.14 * LEADS[this.patchName][2], 0.05);
    if (!p.hold.value && !this.held.length && this.gate) this.release();
  }

  // ---- key ----
  // root follows the host's key centre (130–260 Hz), shifted by the octave knob
  root() { return keyOf(this.host.home(), this.p).root; }
  scale() { return SCALES[this.p.scale.option]; }
  degreeHz(d) { return keyOf(this.host.home(), this.p).degreeHz(d); }
  semiHz(semi) { return keyOf(this.host.home(), this.p).semiHz(semi); }

  // ---- notes ----
  // at: exact audio time to start or end (the sequencer's); omitted = now
  noteOn(id, hz, at, loud = 1) {
    if (!this.host.running) return false;
    if (loud !== this.loud) { this.loud = loud; this.vel.gain.setTargetAtTime(loud ** 1.5, at ?? this.ac.currentTime, 0.004); }
    const legato = this.gate;
    this.held = this.held.filter(h => h.id !== id);
    this.held.push({ id, hz });
    this.sound(hz, legato, at);
    this.host.noted?.(this.id, true, at);
    return true;
  }
  noteOff(id, at) {
    const wasTop = this.held.at(-1)?.id === id;
    this.held = this.held.filter(h => h.id !== id);
    if (!wasTop) return;
    if (this.held.length) this.sound(this.held.at(-1).hz, true, at);
    else if (!this.p.hold.value) this.release(at);
  }
  allNotesOff() { this.held = []; this.release(); }
  sound(hz, legato, at) {
    this.patch.play(hz, legato, { glide: this.p.glide.value, attack: this.p.attack.value, at });
    this.gate = true;
  }
  release(at) {
    if (!this.patch) return;
    this.patch.release({ release: this.p.release.value, at });
    this.host.noted?.(this.id, false, at);
    this.gate = false;
  }
  // swap patch: fade the old one out (its tail keeps ringing), carry a held note over
  switchPatch(name) {
    const old = this.patch, t = this.ac.currentTime, p = this.p;
    if (old) {
      old.out.gain.setTargetAtTime(0, t, 0.15);
      setTimeout(() => { old.dispose(); setTimeout(() => old.out.disconnect(), 6000); }, 1200);
    }
    const out = this.ac.createGain();
    out.connect(this.vel);
    this.patch = new LEADS[name][0](this, out);
    this.patchName = name;
    this.patch.update({ wave: p.wave.option, colour: p.colour.value });
    const top = this.held.at(-1);
    if (this.gate && top) this.patch.play(top.hz, false, { glide: 0, attack: p.attack.value });
  }
  dispose() { this.allNotesOff(); super.dispose(); const old = this.patch; setTimeout(() => old?.dispose(), 3000); }
  vibrato(amount) { this.vibG.gain.setTargetAtTime(amount * 40, this.ac.currentTime, 0.12); }
}
