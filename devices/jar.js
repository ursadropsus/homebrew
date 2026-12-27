// JAR: a whole rack, recorded and kept as one loop, so all that runs is the jar itself. The rack it came from is kept
// too (opts.recipe, a rack doc): OPEN goes inside it (instruments/studio/inside.js). The loop plays in step with the rack's bars, so a rack that turns into
// a jar carries on exactly where it was.
//   opts: { sample, recipe, bars, bpm (the tempo it was recorded at), phase (the step it started on), redo (1 = the rack was changed: record it again, refill.js) }
// It stays as it was recorded: a different tempo doesn't stretch it, it only starts it again on the bar.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';

export const LENGTHS = [2, 4, 8, 16];          // bars a jar can hold
export const SEAM = 0.15;                       // s recorded past the end, folded over the start so the loop has no seam

export class Jar extends Device {
  static type = 'jar';
  static family = 'instrument';
  static params() {
    return [
      { id: 'on', label: 'on', options: ['off', 'on'], default: 1 },
      { id: 'level', label: 'level', min: 0, max: 1.25, default: 1, fmt: fmt.pct },
      { id: 'tone', label: 'brightness', min: 0, max: 1, default: 1, fmt: fmt.pct },
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.lvl = this.gain(0);
    this.lp = this.biquad('lowpass', 20000, -3.01);
    this.lp.connect(this.lvl);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.src = null;
    this.watch([p.level, p.tone]);
    this.unsubs.push(p.on.on(v => (v ? this.resume() : this.halt(0.3))));
    this.recall();
  }
  // bring back the recording named in opts (after loading a rack, or an undo)
  recall() {
    const id = this.opts.sample, change = s => { if (this.gone || this.opts.sample !== id) return; this.halt(0.08); this.buf = null; if (s) this.use(s); };      // the old one plays until the new one is there
    if (id) this.host.samples.get(id).then(change).catch(() => {}); else change(null);
  }
  use({ l, r, rate }) {
    const b = this.ac.createBuffer(2, l.length, rate);
    b.copyToChannel(l, 0); b.copyToChannel(r, 1);
    this.buf = b;
    this.peaks = Float32Array.from({ length: 128 }, (_, k) => {
      let m = 0;
      for (let i = Math.floor(k / 128 * l.length), z = Math.floor((k + 1) / 128 * l.length); i < z; i += 8) m = Math.max(m, Math.abs(l[i]), Math.abs(r[i]));
      return m;
    });
    this.resume();
  }
  // start straight away, at the place in the loop where the rack's bars are now (a rack that just became this jar goes on without a gap)
  resume() {
    const { host } = this;
    if (!this.buf || this.src || !this.p.on.value || !host.running || host.beat.next == null) return;
    const t = this.ac.currentTime + 0.03, n = this.steps, k = host.position(t) - (this.opts.phase ?? 0);
    this.play(t, Math.min((((k % n) + n) % n) * 15 / host.tempo.value, this.buf.duration - 0.01));
  }
  apply() {
    this.to(this.lvl.gain, this.p.level.value, 0.04);
    this.to(this.lp.frequency, 200 * 100 ** this.p.tone.value, 0.05);
  }
  get steps() { return Math.max(2, Math.round((this.opts.bars ?? 4) * 16)); }
  // where in the loop the rack is now, 0..1 (for the picture)
  where(now) { return this.src ? (((now - this.src.zero) % this.buf.duration) + this.buf.duration) % this.buf.duration / this.buf.duration : null; }

  // on every other 16th (never a swung one): start if it should be playing, and on each new round check it's still in step
  step(s, t, dur) {
    if (!this.buf || !this.p.on.value || s % 2) return;
    const n = this.steps, k = (((s - (this.opts.phase ?? 0)) % n) + n) % n, len = this.buf.duration;
    if (this.src) {
      if (k) return;
      const off = (((t - this.src.zero) % len) + len) % len;
      if (Math.min(off, len - off) < 0.004) return;       // still in step
    }
    this.play(t, Math.min(k * dur, len - 0.01));
  }
  play(t, offset) {
    this.halt(0.03, t);
    const s = this.ac.createBufferSource(), g = this.gain(0);
    s.buffer = this.buf;
    s.loop = true;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + 0.03);
    s.connect(g).connect(this.lp);
    s.start(t, offset);
    this.src = { s, g, zero: t - offset };
  }
  halt(fade = 0.1, t = this.ac.currentTime) {
    const { src } = this;
    if (!src) return;
    this.src = null;
    src.g.gain.cancelScheduledValues(t);
    src.g.gain.setValueAtTime(src.g.gain.value, t);
    src.g.gain.linearRampToValueAtTime(0, t + fade);
    try { src.s.stop(t + fade + 0.01); } catch {}
    src.s.onended = () => src.g.disconnect();
  }
  allNotesOff() { this.halt(0.1); }
  dispose() { this.gone = true; this.halt(0.05); super.dispose(); }
}

// a recording of body + SEAM seconds → exactly body seconds that loop without a seam: what came after the end fades into the start
export function seal(l, r, rate, body) {
  const n = Math.min(l.length, Math.round(body * rate)), x = Math.min(Math.round(SEAM * rate), l.length - n);
  return [l, r].map(c => {
    const o = c.slice(0, n);
    for (let i = 0; i < x; i++) { const a = i / x; o[i] = c[i] * a + c[n + i] * (1 - a); }
    return o;
  });
}

// the recordings one module keeps: its own, or a VOICE RECORDER's takes with their layers
export const recordingsOf = opts => [...(opts?.sample ? [opts.sample] : []), ...(opts?.takes ?? []).flatMap(t => t ?? [])];
// every recording a rack needs, jars inside jars included
export function samplesOf(doc, out = []) {
  for (const d of doc?.devices ?? []) {
    out.push(...recordingsOf(d.opts));
    if (d.opts?.recipe) samplesOf(d.opts.recipe, out);
  }
  return out;
}
