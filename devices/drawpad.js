// DRAWPAD: a big square played with the mouse. Cables like the LFO's, but each output says something else:
//   1 ACROSS (left → right), 2 UP (bottom → top), 3 WHEEL (the mouse wheel over the pad), 4 PRESS (the button held).
// ACROSS and UP sit in the middle of their knob when the hand is in the middle of the pad; WHEEL and PRESS only push one way.
// SPRING: the spot follows the hand on a spring, so it lags and swings past. LET GO: it stays where you leave it, or goes back
// to the middle. LOOP: what you draw while holding the button is written over the loop (in time with the bars) and plays back
// when you let go. The drawing is kept in opts.path: 4 bars of points, a few per 16th, as whole numbers 0..100.
import { fmt } from '../kit/params.js';
import { Mover } from './lfo.js';

export const LOOPS = ['off', '1 bar', '2 bars', '4 bars'];
const BARS = [0, 1, 2, 4];
export const RES = 4, POINTS = 4 * 16 * RES;     // points per 16th note; the longest loop

export class Drawpad extends Mover {
  static type = 'drawpad';
  static params() {
    return [
      { id: 'on', label: 'drawpad', options: ['off', 'on'], default: 1 },
      { id: 'x', label: 'across', min: 0, max: 1, default: 0.5, mod: false, fmt: fmt.pct },
      { id: 'y', label: 'up', min: 0, max: 1, default: 0.5, mod: false, fmt: fmt.pct },
      { id: 'z', label: 'wheel', min: 0, max: 1, default: 0, mod: false, fmt: fmt.pct },
      { id: 'spring', label: 'spring', min: 0, max: 1, default: 0, fmt: fmt.pct },
      { id: 'loop', label: 'loop', options: LOOPS, default: 0 },
      { id: 'back', label: 'let go', options: ['stays', 'returns'], default: 0 },
      { id: 'light', label: 'paints the scene', options: ['off', 'on'], default: 1 },
      ...this.amounts(),
    ];
  }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.pos = { x: p.x.value, y: p.y.value }; this.vel = { x: 0, y: 0 };
    this.press = 0;
    this.down = false;             // the button is held on the pad (the page says so)
    this.wrote = -1;               // the last point written while recording
    this.at = 0;                   // where the loop is now, in points (for the screen)
    this.last = null;
  }
  // how many points the loop has now (0 = no loop)
  get span() { return BARS[this.p.loop.value] * 16 * RES; }
  // the hand on the pad: the page moves p.x / p.y itself, this only says whether the button is down
  hold(down) { this.down = down; if (!down) this.wrote = -1; }
  clear() { delete this.opts.path; }
  point(i) { const a = this.opts.path; if (!a || a[i * 3] == null) return null; return { x: a[i * 3] / 100, y: a[i * 3 + 1] / 100, press: a[i * 3 + 2] / 100 }; }
  write(i, x, y, press) {
    const a = (this.opts.path ??= Array(POINTS * 3).fill(null));
    a[i * 3] = Math.round(x * 100); a[i * 3 + 1] = Math.round(y * 100); a[i * 3 + 2] = Math.round(press * 100);
  }
  // where the spot is heading now: the hand, or what the loop wrote here
  aim(pos) {
    const { p } = this, n = this.span, hand = { x: p.x.value, y: p.y.value, press: this.down ? 1 : 0 };
    if (!n) return hand;
    const i = ((Math.floor(pos * RES) % n) + n) % n;
    this.at = i;
    if (this.down) {
      // fill every point passed since the last write, so a fast hand leaves no gaps
      if (this.wrote < 0 || this.wrote === i) this.write(i, hand.x, hand.y, 1);      // still on the same point: never go round the whole loop
      else for (let k = (this.wrote + 1) % n, guard = 0; guard < n; k = (k + 1) % n, guard++) { this.write(k, hand.x, hand.y, 1); if (k === i) break; }
      this.wrote = i;
      return hand;
    }
    return this.point(i) ?? hand;
  }
  // the host calls this 50 times a second, the screen on every frame it draws: both move the same spot up to now,
  // so the picture is smooth and the knobs get exactly what is drawn
  advance() { this.sim(); }
  sim() {
    const t = performance.now() / 1000, dt = Math.min(0.1, t - (this.last ?? t));
    if (this.last != null && dt <= 0) return;
    this.last = t;
    const to = this.aim(this.host.position(this.ac.currentTime)), s = this.p.spring.value;
    if (s < 0.01) { this.pos = { x: to.x, y: to.y }; this.vel = { x: 0, y: 0 }; }
    else {
      // a damped spring, in small steps: softer and bouncier as SPRING goes up
      const f = 14 * (1 - s) + 1.4, w = 2 * Math.PI * f, zeta = 1 - 0.85 * s, steps = Math.max(1, Math.ceil(dt * 400)), h = dt / steps;
      for (let k = 0; k < steps; k++) for (const a of ['x', 'y']) {
        this.vel[a] += (w * w * (to[a] - this.pos[a]) - 2 * zeta * w * this.vel[a]) * h;
        this.pos[a] += this.vel[a] * h;
      }
    }
    // PRESS comes in quickly and lets go a little slower
    this.press += (to.press - this.press) * (1 - Math.exp(-dt / (to.press > this.press ? 0.015 : 0.12)));
    this.value = this.out(0);
  }
  // what output slot sends: -1..1 for ACROSS and UP, 0..1 for WHEEL and PRESS
  out(slot) {
    const v = [this.pos.x * 2 - 1, this.pos.y * 2 - 1, this.p.z.value, this.press][slot] ?? 0;
    return Math.min(1, Math.max(-1, v));          // the spring may swing past the edge: the knob doesn't
  }
  reach(d, slot) { return slot >= 2 ? (d > 0 ? [0, d] : [-d, 0]) : [Math.abs(d), Math.abs(d)]; }
  allNotesOff() { this.down = false; this.wrote = -1; }
}

