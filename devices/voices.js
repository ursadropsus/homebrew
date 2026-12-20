// Shared note handling for devices that play several notes at once (SAMPLER, POLY SYNTH):
// chords, hold, a voice limit, exact start and end times. Notes in by id, like the lead:
// noteOn(id, hz, at, loud) / noteOff(id, at). loud: 0..1, 1 = as loud as the knobs say.
// A subclass needs params chord, attack, release, hold, scale, oct; calls setup(node) in its
// constructor; and gives voice(hz, t, g) → extras for a new voice, incl. srcs: Set of sources.
import { Device } from '../kit/device.js';
import { chordHz } from './chords.js';

const MAX_VOICES = 12;

export class Voices extends Device {
  static family = 'instrument';
  many = true;                   // every note can have a voice of its own (MARBLES asks)
  setup(into) {
    this.into = into;            // voices plug in here
    this.voices = [];
    this.held = [];              // [{ id, hz }], as on the lead
    this.ins.notes = { kind: 'note', node: this };
    this.unsubs.push(this.p.hold.on(v => { if (!v) this.letGo(); }));
  }
  // how a voice's level starts: rises over the attack and stays
  swell(g, t, peak) {
    g.setValueAtTime(0, t);
    g.linearRampToValueAtTime(peak, t + this.p.attack.value);
  }
  noteOn(id, hz, at = 0, loud = 1) {
    if (!this.host.running || !this.canPlay()) return false;
    const t = Math.max(at, this.ac.currentTime + 0.003);
    // held notes give way to the next one; so does the same key played again
    for (const v of this.voices) if (!v.end && (v.id === id || (this.p.hold.value && !this.held.some(h => h.id === v.id)))) this.end(v, t);
    this.held = this.held.filter(h => h.id !== id);
    this.held.push({ id, hz });
    const notes = chordHz(this.p.chord.option, hz, this.host.home(), this.p);
    for (const f of notes) {
      const g = this.gain(0);
      this.swell(g.gain, t, loud ** 1.5 / Math.sqrt(notes.length));
      g.connect(this.into);
      this.voices.push({ id, g, t0: t, ...this.voice(f, t, g) });
    }
    this.host.noted?.(this.id, true, t);
    const live = this.voices.filter(v => !v.end);
    live.slice(0, Math.max(0, live.length - MAX_VOICES)).forEach(v => this.end(v, t, 0.08));
    this.tick(this.ac.currentTime, this.ac.currentTime + 0.15);
    return true;
  }
  canPlay() { return true; }
  noteOff(id, at = 0) {
    this.held = this.held.filter(h => h.id !== id);
    if (this.p.hold.value) return;
    for (const v of this.voices) if (v.id === id && !v.end) this.end(v, Math.max(at, this.ac.currentTime));
  }
  letGo() { for (const v of this.voices) if (!v.end && !this.held.some(h => h.id === v.id)) this.end(v, this.ac.currentTime); }
  allNotesOff() {
    this.held = [];
    for (const v of this.voices) if (!v.end) this.end(v, this.ac.currentTime, 0.1);
  }
  vibrato() {}
  end(v, t, release = this.p.release.value) {
    const g = v.g.gain;
    if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); }
    g.setTargetAtTime(0, t, release / 4);
    v.end = t + release * 1.6;
    for (const s of v.srcs) s.stop(v.end);
    if (!this.voices.some(x => !x.end)) this.host.noted?.(this.id, false, t);
  }
  // the host's timer: forget voices that have finished
  tick(now) {
    this.voices = this.voices.filter(v => { if (!v.end || now < v.end + 0.05) return true; v.g.disconnect(); return false; });
  }
  dispose() { this.allNotesOff(); const v = this.voices; super.dispose(); v.forEach(x => x.g.disconnect()); }
}
