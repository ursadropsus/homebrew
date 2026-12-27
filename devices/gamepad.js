// GAMEPAD: a game controller as an instrument. Whatever a hand can do on one is a source of its own (SOURCES), and the player picks: any of them
// can go out of any of the eight OUTs, to move a knob, and the same part of the pad can play notes too (NOTES FROM). Nothing excludes anything.
// Notes come from the scale of the instrument that is plugged in: the eight buttons are eight steps, a stick is a dial of eight, a finger on the
// touchpad runs over two octaves (two fingers are two notes), the triggers are root and fifth, as loud as they're pulled, a shake is a hit.
// L1 and R1 held: an octave down, up. The pad itself is kit/pads.js; several modules can share one, or have one each (WHICH PAD).
import { fmt } from '../kit/params.js';
import { Player } from './sequencer.js';
import { Mover, SLOTS } from './lfo.js';
import { pad, listen, rumble, grip } from '../kit/pads.js';

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v)), dead = v => (Math.abs(v) < .08 ? 0 : (v - Math.sign(v) * .08) / .92), far = (x, y) => Math.min(1, Math.hypot(dead(x), dead(y)));
const held = k => ({ of: s => (s.b[k] ? 1 : 0) });
// what can go out of an OUT. both: it goes to either side of the middle. OUTs store the number: grows at the END
export const SOURCES = [
  { name: 'nothing', of: () => 0 },
  { name: 'left across', both: true, of: s => dead(s.lx) }, { name: 'left up', both: true, of: s => dead(s.ly) }, { name: 'left push', of: s => far(s.lx, s.ly) }, { name: 'left crank', of: (s, d) => d.wound.l },
  { name: 'right across', both: true, of: s => dead(s.rx) }, { name: 'right up', both: true, of: s => dead(s.ry) }, { name: 'right push', of: s => far(s.rx, s.ry) }, { name: 'right crank', of: (s, d) => d.wound.r },
  { name: 'L2', of: s => s.l2 }, { name: 'R2', of: s => s.r2 },
  { name: 'finger across', both: true, of: (s, d) => d.finger.x * 2 - 1 }, { name: 'finger up', both: true, of: (s, d) => d.finger.y * 2 - 1 }, { name: 'finger on', of: s => (s.touch[0].on || s.touch[1].on ? 1 : 0) }, { name: 'pinch', of: (s, d) => d.pinch },
  { name: 'tilt side', both: true, of: (s, d) => clamp(d.lean[0] / .75, -1) }, { name: 'tilt front', both: true, of: (s, d) => clamp(d.lean[1] / .75, -1) }, { name: 'shake', of: (s, d) => d.shaken },
  ...[['cross', 'cross'], ['circle', 'circle'], ['square', 'square'], ['triangle', 'triangle'], ['up', 'pad up'], ['down', 'pad down'], ['left', 'pad left'], ['right', 'pad right'], ['l1', 'L1'], ['r1', 'R1'], ['l3', 'L3'], ['r3', 'R3'], ['create', 'create'], ['options', 'options'], ['pad', 'pad click']].map(([k, name]) => ({ name, key: k, ...held(k) })),
];
const XBOX = { cross: 'A', circle: 'B', square: 'X', triangle: 'Y', create: 'view', options: 'menu' };
export const nameFor = (i, kind) => (kind === 'Xbox' && XBOX[SOURCES[i]?.key]) || SOURCES[i]?.name || '';
export const OUTS = 8, FROM = ['buttons', 'left', 'right', 'touch', 'triggers', 'shake'], GRIP = ['free', 'spring', 'notch', 'steps'];
const STARTS = [1, 2, 5, 6, 9, 10, 11, 12];
const STEPS = ['down', 'left', 'up', 'right', 'cross', 'square', 'triangle', 'circle'];      // the eight buttons, low to high: left hand, then right, each from the bottom clockwise

export class Gamepad extends Player {
  static type = 'gamepad';
  static family = 'mover';
  static sends = true;           // it also plays notes, but only what it is plugged into
  static slots = OUTS;
  static params() {
    const key = (id, label, v) => ({ id, label, options: ['off', 'on'], default: v });
    return [
      { id: 'on', label: 'gamepad', options: ['off', 'on'], default: 1 },
      { id: 'which', label: 'which pad', min: 1, max: 4, step: 1, default: 1, fmt: v => 'pad ' + v },
      { id: 'smooth', label: 'smooth', min: 0, max: 1, default: .15, fmt: fmt.pct },
      { id: 'oct', label: 'octave', min: -2, max: 2, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'feel', label: 'feel the beat', min: 0, max: 1, default: .5, fmt: v => (v < .02 ? 'off' : fmt.pct(v)) },
      { id: 'grip', label: 'triggers', options: GRIP, default: 0 },
      key('hold', 'stick click holds it', 1),
      ...FROM.map((k, i) => key('n' + k, `${k} play notes`, i ? 0 : 1)),
      ...Array.from({ length: OUTS }, (_, i) => ({ id: `src${i + 1}`, label: `out ${i + 1} is`, options: SOURCES.map(s => s.name), mod: false, default: STARTS[i] })),
      ...Mover.amounts(), ...Array.from({ length: OUTS - SLOTS }, (_, i) => ({ ...Mover.amounts()[0], id: `amt${SLOTS + i + 1}`, label: `amount ${SLOTS + i + 1}` })),
    ];
  }
  value = 0; vals = Array(OUTS).fill(0);
  wound = { l: 0, r: 0 }; turn = { l: null, r: null }; kept = { l: null, r: null };
  finger = { x: .5, y: .5 }; pinch = 0; lean = [0, 0]; pull = [0, 1, 0]; shaken = 0; shookAt = 0; was = {}; sounding = new Map(); full = {}; last = null;
  constructor(host, p, opts) {
    super(host, p, opts);
    const mine = () => p.which.value - 1, thud = ({ detail: { t, track } }) => { const f = p.feel.value; if (f < .02 || !p.on.value || !pad(mine())) return; this.later(t + .012, () => rumble(mine(), track === 'kick' || track === 'tom' ? f : 0, f * .4, track === 'kick' ? 80 : 40)); };
    host.addEventListener?.('struck', thud);
    this.unsubs.push(listen(i => { if (i === mine()) this.moved(); }), () => host.removeEventListener?.('struck', thud), p.which.on(() => { this.silence(); this.was = {}; this.sounding.clear(); }),
      ...FROM.map((k, i) => p['n' + k].on(v => { if (!v) for (const id of [...this.sounding.keys()]) if (id.startsWith(k)) this.up(id); })));
  }
  depth(slot) { const a = this.p[`amt${slot + 1}`].value; return a * Math.abs(a); }
  both(slot) { return !!SOURCES[this.p[`src${slot + 1}`].value].both; }
  out(slot) { return this.vals[slot] ?? 0; }
  reach(d, slot) { return this.both(slot) ? [Math.abs(d), Math.abs(d)] : d > 0 ? [0, d] : [-d, 0]; }
  // the pad's state as this module takes it: a stick that was clicked stays where it was
  state() { const s = pad(this.p.which.value - 1)?.state; if (!s) return null; const { l, r } = this.kept; return l || r ? { ...s, ...(l && { lx: l[0], ly: l[1] }), ...(r && { rx: r[0], ry: r[1] }) } : s; }
  from(i) { const s = this.state(); return s ? SOURCES[i].of(s, this) : 0; }

  // ---------- something moved ----------
  moved() {
    const s = pad(this.p.which.value - 1)?.state, { p } = this; if (!s) { this.silence(); this.sounding.clear(); this.was = {}; return; }
    const now = performance.now() / 1000;
    for (const [k, x, y, click] of [['l', s.lx, s.ly, 'l3'], ['r', s.rx, s.ry, 'r3']]) {
      if (s.b[click] && !this.was[click] && p.hold.value) this.kept[k] = this.kept[k] ? null : [x, y];
      const a = Math.hypot(x, y) > .55 ? Math.atan2(x, y) : null, b = this.turn[k];       // wound in circles: two turns are all the way, clockwise is up
      if (a != null && b != null) this.wound[k] = clamp(this.wound[k] + ((((a - b) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) / (4 * Math.PI)); this.turn[k] = a;
    }
    const [f, g] = s.touch, one = f.on ? f : g.on ? g : null; if (one) this.finger = { x: one.x, y: one.y }; if (f.on && g.on) this.pinch = clamp(Math.hypot(f.x - g.x, (f.y - g.y) * .56) / .8);
    // leaning = what pulls steadily, a shake = what comes on top of that
    const jolt = Math.hypot(...s.accel.map((v, i) => v - this.pull[i])), dt = Math.min(.05, now - (this.felt ?? now)); this.felt = now;
    this.pull = this.pull.map((v, i) => v + (s.accel[i] - v) * (1 - Math.exp(-dt / .12))); this.lean = [-this.pull[0], this.pull[2]];
    this.shaken = Math.max(this.shaken * Math.exp(-dt / .18), clamp((jolt - .25) / 2));
    if (this.host.running && p.on.value) this.notes(s, jolt, now);
    for (const k of Object.keys(s.b)) this.was[k] = s.b[k];
  }
  notes(s, jolt, now) {
    const { p } = this, up = (s.b.r1 ? 1 : 0) - (s.b.l1 ? 1 : 0);
    if (p.nbuttons.value) STEPS.forEach((k, i) => { if (s.b[k] && !this.was[k]) this.down('buttons' + k, i, .8, up); else if (!s.b[k]) this.up('buttons' + k); });
    // a stick as a dial of eight, the root at the top: pushed far it plucks, going round it plays the next one, let go it ends
    for (const [k, x, y] of [['left', s.lx, s.ly], ['right', s.rx, s.ry]]) if (p['n' + k].value) {
      const r = Math.hypot(x, y), at = this.sounding.get(k)?.d; if (r < .45) { this.up(k); continue; } if (r < .62 && at == null) continue;
      const a = ((Math.atan2(x, y) / (Math.PI / 4)) + 8) % 8, d = Math.round(a) % 8, off = Math.abs(((a - (at ?? d) + 12) % 8) - 4); if (at == null || (d !== at && off > .6)) this.down(k, d, .8, up);
    }
    if (p.ntouch.value) s.touch.forEach((t, i) => { const id = 'touch' + i, at = this.sounding.get(id)?.d; if (!t.on) { this.up(id); return; } const v = t.x * 15 - .5, d = clamp(Math.round(v), 0, 14); if (at == null || (d !== at && Math.abs(v - at) > .6)) this.down(id, d, .35 + .65 * t.y, up); });
    // pulled past a third it sounds, as loud as it was pulled fast
    if (p.ntriggers.value) for (const [k, d] of [['l2', 0], ['r2', 4]]) {
      const v = s[k], q = this.full[k] ??= { v: 0, t: now }; if (v < .02) { q.v = v; q.t = now; }
      if (v > .33 && !this.sounding.has('triggers' + k)) this.down('triggers' + k, d, clamp(1.1 - (now - q.t) * 4, .3), up); else if (v < .2) this.up('triggers' + k);
    }
    if (p.nshake.value) { if (jolt > .9 && now - this.shookAt > .11) { this.shookAt = now; this.down('shake', [0, 2, 4, 2][this.shakes = ((this.shakes ?? -1) + 1) % 4], clamp(jolt / 3, .3), up); } else if (now - this.shookAt > .16) this.up('shake'); }
  }
  // a note for as long as something is held, on everybody it's plugged into
  down(key, d, loud, up = 0) {
    const { host } = this, first = host.seqTarget(this.id); this.up(key); if (!first) { this.lost = performance.now(); return; }
    const t = this.ac.currentTime, ids = []; for (const { to, hz } of this.everyone(host.noteOf(first, d) * 2 ** (this.p.oct.value + up))) { const id = `${this.id}:${key}:${to.id}`; if (to.dev.noteOn(id, hz, t, loud) === false) continue; host.sent?.(this.id, to.id, t, loud); this.live.set(id, to); ids.push(id); }
    this.sounding.set(key, { d, ids });
  }
  up(key) { const n = this.sounding.get(key); if (!n) return; this.sounding.delete(key); for (const id of n.ids) { this.live.get(id)?.dev?.noteOff(id, this.ac.currentTime); this.live.delete(id); } }

  // 50 times a second, for the knobs. A pad that isn't there leaves them where they were
  advance(now) {
    const s = this.state(), dt = Math.min(.1, now - (this.last ?? now)), soft = this.p.smooth.value; this.last = now; grip(this.p.which.value - 1, this.p.grip.option); if (!s) return;
    if (performance.now() / 1000 - (this.felt ?? 0) > .1) this.shaken *= Math.exp(-dt / .18);
    const by = soft < .01 ? 1 : 1 - Math.exp(-dt / (soft * soft * 1.5 + .004));
    for (let i = 0; i < OUTS; i++) this.vals[i] += (clamp(SOURCES[this.p[`src${i + 1}`].value].of(s, this), -1) - this.vals[i]) * by;
    this.value = this.vals[0];
  }
  allNotesOff() { super.allNotesOff(); this.sounding.clear(); }
  dispose() { grip(this.p.which.value - 1, 'free'); super.dispose(); }
}
