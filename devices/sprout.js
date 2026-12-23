// TEXTURE (type 'sprout'): a texture layer. Loads one texture from the library (textures.js); textures
// play in the host's key (host.textureHz / host.textureScale).
// SPEED runs it like tape (slower is lower). PLAYS says when it is heard: all the time, on a drum, a beat, a note, or
// as loud as a sound plugged into its IN; RISE and FALL shape how it comes and goes. Notes move it to their pitch
// in any case. CHOP cuts it up in time. Both sit after the texture: texture → gate → chop → out.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { Layer, LIBRARY, TEXTURE_NAMES, TEXTURE_LABELS } from './textures.js';

// both lists only grow at the END (params store the index)
export const PLAYS = ['all the time', 'kick', 'snare', 'hi-hat', 'any drum', 'every beat', 'every bar', 'on notes', 'with its in'];
export const [ALWAYS, NOTES, WITH_IN, ANY_DRUM] = ['all the time', 'on notes', 'with its in', 'any drum'].map(x => PLAYS.indexOf(x));
const DRUM = { kick: 'kick', snare: 'snare', hat: 'hi-hat' };
// each cut: [its length in 16th notes, where it starts in that many]
const CHOPS = { off: null, '1/4': [4, [0]], '1/8': [2, [0]], '1/16': [1, [0]], '3 + 3 + 2': [8, [0, 3, 6]] };

export class Sprout extends Device {
  static type = 'sprout';
  static family = 'instrument';
  static params({ n = 1, tex = 'glass', motion = 0.35 } = {}) {
    return [
      { id: 'on', label: `layer ${n}`, options: ['off', 'on'], default: 0 },
      { id: 'tex', label: `texture ${n}`, options: TEXTURE_NAMES, fmt: v => TEXTURE_LABELS[TEXTURE_NAMES[v]] ?? TEXTURE_NAMES[v], default: TEXTURE_NAMES.indexOf(tex),
        detail() { return `${this.option} · ${LIBRARY[this.option][1]}`; } },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.6, fmt: fmt.pct },
      { id: 'motion', label: 'motion', min: 0, max: 1, default: motion, fmt: fmt.pct },
      { id: 'tone', label: 'tone', min: 0, max: 1, default: 0.5, fmt: fmt.pct },
      { id: 'speed', label: 'speed', min: 0.25, max: 4, curve: 'log', default: 1, detent: v => (Math.abs(Math.log2(v)) < 0.06 ? 1 : v), fmt: v => v.toFixed(2) + '×' },
      { id: 'plays', label: 'plays', options: PLAYS, default: ALWAYS },
      { id: 'from', label: 'in', min: 0, max: 24, step: 1, mod: false, default: 0, fmt: v => (v ? 'channel ' + v : 'nothing') },
      { id: 'rise', label: 'rise', min: 0.002, max: 4, curve: 'log', default: 0.02, fmt: fmt.sec },
      { id: 'fall', label: 'fall', min: 0.05, max: 8, curve: 'log', default: 1, fmt: fmt.sec },
      { id: 'chop', label: 'chop', options: Object.keys(CHOPS), mod: true, default: 0 },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    const out = this.gain(1);
    this.gate = this.gain(p.plays.value === ALWAYS ? 1 : 0); this.chop = this.gain(1);
    this.gate.connect(this.chop).connect(out);
    this.layer = new Layer(host, this.gate);
    this.meter = this.ac.createAnalyser(); this.meter.fftSize = 512;
    out.connect(this.meter);
    this.outs.out = { kind: 'audio', node: out };
    this.ins.notes = { kind: 'note', node: this };
    this.held = [];              // [{ id, hz }], as on the lead
    this.loud = 0;
    this.buf = new Float32Array(512);
    this.unsubs.push(p.plays.on(() => this.reset()), p.chop.on(() => this.whole()));
    this.watch([p.on, p.tex, p.level, p.motion, p.tone, p.speed]);
  }
  apply() {
    const { p } = this;
    this.layer.tape.set(p.speed.value);
    this.layer.update(p.on.value, p.tex.option, p.level.value, p.motion.value, p.tone.value);
  }
  dispose() { super.dispose(); this.layer.update(0, null, 0, 0, 0); setTimeout(() => this.layer.tape.dispose(), 3000); }

  // ---- when it is heard ----
  hush(t) { const g = this.gate.gain; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); } return g; }
  reset() { this.loud = 0; this.hush(this.ac.currentTime).setTargetAtTime(this.p.plays.value === ALWAYS || (this.p.plays.value === NOTES && this.held.length) ? 1 : 0, this.ac.currentTime, 0.04); }
  open(t, to = 1) { if (this.p.on.value) this.layer.speak(t); this.hush(t).setTargetAtTime(to, t, this.p.rise.value / 3); }
  shut(t) { this.gate.gain.setTargetAtTime(0, t, this.p.fall.value / 4); }
  burst(t) { this.open(t); this.shut(t + this.p.rise.value); }
  // drums report their hits here. With a DRUMS plugged into its IN it only hears that one
  hit(track, t, from) {
    const want = this.p.plays.option, [mine] = this.opts.hears ?? [];
    if (mine && from && mine !== from && this.host.inst?.get(mine)?.type === 'drums') return;
    if (want === 'any drum' || (DRUM[track] && want === DRUM[track])) this.burst(t);
  }
  step(s, t, dur) {
    const want = this.p.plays.option, cut = CHOPS[this.p.chop.option];
    if ((want === 'every beat' && s % 4 === 0) || (want === 'every bar' && s % 16 === 0)) this.burst(t);
    if (!cut) return;
    const i = cut[1].indexOf(s % cut[0]), g = this.chop.gain;
    if (i < 0) return;
    g.setTargetAtTime(1, t, 0.002);
    g.setTargetAtTime(0, t + ((cut[1][i + 1] ?? cut[0]) - cut[1][i]) * dur * 0.55, 0.006);
  }
  whole() { if (CHOPS[this.p.chop.option]) return; const t = this.ac.currentTime, g = this.chop.gain; g.cancelScheduledValues(t); g.setTargetAtTime(1, t, 0.01); }

  // ---- notes ----
  noteOn(id, hz, at = 0, loud = 1) {
    if (!this.host.running) return false;
    const t = Math.max(at, this.ac.currentTime + 0.003);
    this.held = [...this.held.filter(h => h.id !== id), { id, hz }];
    this.layer.tape.play(hz / this.host.textureHz(0, 0), t);
    this.noted = true;
    if (this.p.plays.value === NOTES) this.open(t, loud ** 1.5);
    this.host.noted?.(this.id, true, t);
    return true;
  }
  noteOff(id, at = 0) {
    if (!this.held.some(h => h.id === id)) return;
    const t = Math.max(at, this.ac.currentTime), was = this.held.at(-1);
    this.held = this.held.filter(h => h.id !== id);
    const now = this.held.at(-1);
    if (now) { if (now !== was) this.layer.tape.play(now.hz / this.host.textureHz(0, 0), t); return; }
    if (this.p.plays.value === NOTES) { this.hush(t); this.shut(t); }
    this.host.noted?.(this.id, false, t);
  }
  allNotesOff() { for (const h of [...this.held]) this.noteOff(h.id); }
  vibrato() {}

  tick(now, horizon) {
    this.layer.tick(now, horizon);
    // nobody plays it any more: back to its own pitch
    if (this.noted && !this.held.length && this.p.plays.value !== NOTES && !this.host.played?.(this.id)) { this.noted = false; this.layer.tape.play(null, now, 0.2); }
    if (this.p.plays.value === WITH_IN) this.follow(now);
  }
  // as loud as what is plugged into its IN (nothing plugged in: silent)
  follow(now) {
    const tap = this.p.from.value ? this.host.listen(this.p.from.value, this.opts) : null;
    let loud = 0;
    if (tap) {
      tap.getFloatTimeDomainData(this.buf);
      let s = 0; for (const x of this.buf) s += x * x;
      loud = Math.min(1, Math.max(0, (10 * Math.log10(s / this.buf.length + 1e-9) + 45) / 26));
    }
    this.gate.gain.setTargetAtTime(loud, now, loud > this.loud ? this.p.rise.value / 3 : this.p.fall.value / 4);
    this.loud = loud;
  }
}
