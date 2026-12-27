// GAMEPAD: a game controller as an instrument. Every part a hand can move (HANDS) has two sockets, right where it is on the controller:
// one for notes, which goes to instruments, and one for its dial, which goes to a knob. One part can do both at once, and play
// several instruments; different parts can play different ones. Who plays whom is `opts.hands` = [[slot, id]...], next to `opts.target` / `also`
// (all of them together, which is what the rest of the studio asks); who turns what is `opts.links`, as on an LFO.
// Notes are from the scale of the instrument that is played. A finger that moves on takes the next note before it leaves the last: that is a slide.
// L1 and R1, as long as nothing is plugged into them: an octave down, up. A stick that is clicked in stays where it is, until it's clicked again.
// The controller itself is kit/pads.js; several modules can share one, or have one each (WHICH PAD).
import { fmt } from '../kit/params.js';
import { Player } from './sequencer.js';
import { pad, listen, rumble, grip } from '../kit/pads.js';

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v)), dead = v => (Math.abs(v) < .08 ? 0 : (v - Math.sign(v) * .08) / .92);
const FACE = ['cross', 'square', 'triangle', 'circle'], CROSS = ['down', 'left', 'up', 'right'];      // low to high: from the bottom clockwise
// the sockets. A slot number is saved: grows at the END. both: it goes to either side of the middle. touch: only a controller with a touchpad has it
export const HANDS = [
  { id: 'lx', name: 'left stick ↔', sign: '↔', both: true, of: s => dead(s.lx) }, { id: 'ly', name: 'left stick ↕', sign: '↕', both: true, of: s => dead(s.ly) },
  { id: 'rx', name: 'right stick ↔', sign: '↔', both: true, of: s => dead(s.rx) }, { id: 'ry', name: 'right stick ↕', sign: '↕', both: true, of: s => dead(s.ry) },
  { id: 'tx', name: 'touchpad ↔', sign: '↔', both: true, touch: true, of: (s, d) => d.finger.x * 2 - 1 }, { id: 'ty', name: 'touchpad ↕', sign: '↕', both: true, touch: true, of: (s, d) => d.finger.y * 2 - 1 },
  { id: 'l2', name: 'L2', sign: 'L2', of: s => s.l2 }, { id: 'r2', name: 'R2', sign: 'R2', of: s => s.r2 }, { id: 'l1', name: 'L1', sign: 'L1', of: s => (s.b.l1 ? 1 : 0) }, { id: 'r1', name: 'R1', sign: 'R1', of: s => (s.b.r1 ? 1 : 0) },
  { id: 'dpad', name: 'arrows', sign: '', both: true, of: (s, d) => d.walk }, { id: 'face', name: 'buttons', sign: '', of: s => (FACE.findLastIndex(k => s.b[k]) + 1) / 4 },
  { id: 'gx', name: 'tilt ↔', sign: 'tilt ↔', both: true, touch: true, of: (s, d) => clamp(d.lean[0] / .75, -1) }, { id: 'gy', name: 'tilt ↕', sign: 'tilt ↕', both: true, touch: true, of: (s, d) => clamp(d.lean[1] / .75, -1) },
  { id: 'shake', name: 'shake', sign: 'shake', touch: true, of: (s, d) => d.shaken },
  ...[['cross', 'cross / A'], ['square', 'square / X'], ['triangle', 'triangle / Y'], ['circle', 'circle / B'], ['down', 'arrow down'], ['left', 'arrow left'], ['up', 'arrow up'], ['right', 'arrow right']].map(([id, name]) => ({ id, name, sign: '', of: s => (s.b[id] ? 1 : 0) })),      // one key each; `face` and `dpad` are all four at once
];
export const GRIP = ['free', 'spring', 'notch', 'steps'], SHAPES = ['touchpad', 'no touchpad'];
export const slotOf = id => HANDS.findIndex(h => h.id === id);
export const FIRST = slotOf('face');      // what plays an instrument that was plugged in without saying by what
const N = Object.fromEntries(HANDS.map((h, i) => [h.id, i]));

export class Gamepad extends Player {
  static type = 'gamepad';
  static family = 'mover';
  static sends = true;           // it also plays notes, but only what it is plugged into
  static hands = true;           // every slot has a socket for notes next to the one for a knob
  static slots = HANDS.length;
  static params() {
    return [
      { id: 'on', label: 'gamepad', options: ['off', 'on'], default: 1 },
      { id: 'shape', label: 'controller', options: SHAPES, default: 0 },
      { id: 'which', label: 'which pad', min: 1, max: 4, step: 1, default: 1, fmt: v => 'pad ' + v },
      { id: 'smooth', label: 'smooth', min: 0, max: 1, default: .15, fmt: fmt.pct },
      { id: 'oct', label: 'octave', min: -2, max: 2, step: 1, mod: true, bipolar: true, default: 0, fmt: v => (v > 0 ? '+' : '') + v },
      { id: 'feel', label: 'rumble', min: 0, max: 1, default: .5, fmt: v => (v < .02 ? 'off' : fmt.pct(v)) },
      { id: 'grip', label: 'triggers', options: GRIP, default: 0 },
      { id: 'span', label: 'notes', min: 3, max: 15, step: 1, default: 8, fmt: v => v + ' notes' },
      ...HANDS.map((h, i) => ({ id: `amt${i + 1}`, label: `${h.name} amount`, min: -1, max: 1, bipolar: true, default: .7, fmt: v => (v > 0 ? '+' : '') + fmt.pct(v) })),
    ];
  }
  value = 0; vals = Array(HANDS.length).fill(0);
  kept = { l: null, r: null }; walk = 0; count2 = 0;
  finger = { x: .5, y: .5 }; lean = [0, 0]; pull = [0, 1, 0]; shaken = 0; shookAt = 0; was = {}; sounding = new Map(); full = {}; last = null;
  constructor(host, p, opts) {
    super(host, p, opts);
    const mine = () => p.which.value - 1, thud = ({ detail: { t, track } }) => { const f = p.feel.value; if (f < .02 || !p.on.value || !pad(mine())) return; this.later(t + .012, () => rumble(mine(), track === 'kick' || track === 'tom' ? f : 0, f * .4, track === 'kick' ? 80 : 40)); };
    host.addEventListener?.('struck', thud);
    this.unsubs.push(listen(i => { if (i === mine()) this.moved(); }), () => host.removeEventListener?.('struck', thud), p.on.on(() => this.sounding.clear()), p.which.on(() => { this.letGo(); this.was = {}; }));
  }
  depth(slot) { const a = this.p[`amt${slot + 1}`].value; return a * Math.abs(a); }
  both(slot) { return !!HANDS[slot].both; }
  out(slot) { return this.vals[slot] ?? 0; }
  reach(d, slot) { return this.both(slot) ? [Math.abs(d), Math.abs(d)] : d > 0 ? [0, d] : [-d, 0]; }
  // the controller's state as this module takes it: a stick that was clicked stays where it was
  state() { const s = pad(this.p.which.value - 1)?.state; if (!s) return null; const { l, r } = this.kept; return l || r ? { ...s, ...(l && { lx: l[0], ly: l[1] }), ...(r && { rx: r[0], ry: r[1] }) } : s; }
  letGo() { for (const k of [...this.sounding.keys()]) this.up(k); }

  // ---------- something moved ----------
  moved() {
    const s = pad(this.p.which.value - 1)?.state, { p } = this; if (!s) { this.letGo(); this.was = {}; return; }
    const now = performance.now() / 1000, hit = k => s.b[k] && !this.was[k];
    for (const [k, x, y, click] of [['l', s.lx, s.ly, 'l3'], ['r', s.rx, s.ry, 'r3']]) if (hit(click)) this.kept[k] = this.kept[k] ? null : [x, y];
    const [f, g] = s.touch, one = f.on ? f : g.on ? g : null; if (one) this.finger = { x: one.x, y: one.y };
    // on a knob the arrows walk: up and right a step more, down and left a step less, and there it stays
    this.walk = clamp(this.walk + ((hit('up') || hit('right') ? 1 : 0) - (hit('down') || hit('left') ? 1 : 0)) / 8, -1);
    // leaning = what pulls steadily, a shake = what comes on top of that
    const jolt = Math.hypot(...s.accel.map((v, i) => v - this.pull[i])), dt = Math.min(.05, now - (this.felt ?? now)); this.felt = now;
    this.pull = this.pull.map((v, i) => v + (s.accel[i] - v) * (1 - Math.exp(-dt / .12))); this.lean = [-this.pull[0], this.pull[2]];
    this.shaken = Math.max(this.shaken * Math.exp(-dt / .18), clamp((jolt - .25) / 2));
    if (this.host.running && p.on.value) this.notes(s, jolt, now); else if (this.sounding.size) this.letGo();
    for (const k of Object.keys(s.b)) this.was[k] = s.b[k];
  }
  notes(s, jolt, now) {
    const plays = new Map(); for (const [slot, id] of this.host.handsOf(this.id)) plays.set(slot, [...(plays.get(slot) ?? []), this.host.inst.get(id)]);
    for (const [all, keys] of [['dpad', CROSS], ['face', FACE]]) for (const k of keys) { const own = plays.get(N[k])?.filter(t => !plays.get(N[all])?.includes(t)); if (own?.length) plays.set(N[k], own); else plays.delete(N[k]); }      // who gets all four doesn't get one of them twice
    this.plays = plays; if (!plays.size) { this.letGo(); return; }
    const has = k => plays.has(N[k]), shift = (s.b.r1 && !has('r1') ? 1 : 0) - (s.b.l1 && !has('l1') ? 1 : 0), go = (slot, sub, d, loud) => this.down(slot, sub, d, loud, shift);
    for (const key of [...this.sounding.keys()]) if (!plays.has(this.sounding.get(key).slot)) this.up(key);
    // four keys each, low to high; both on the same instrument: the buttons go on where the arrows end
    const same = has('face') && ['dpad', ...CROSS].some(k => plays.get(N[k])?.some(t => plays.get(N.face).includes(t)));
    for (const [id, keys, from] of [['dpad', CROSS, 0], ['face', FACE, same ? 4 : 0]]) if (has(id)) keys.forEach((k, i) => { if (s.b[k] && !this.was[k]) go(N[id], k, from + i, .8); else if (!s.b[k]) this.up(`${N[id]}:${k}`); });
    // one key by itself plays the note it has among its four.
    for (const k of [...CROSS, ...FACE]) if (has(k)) { if (s.b[k] && !this.was[k]) go(N[k], 'key', this.stepOf(k, plays), .8); else if (!s.b[k]) this.up(`${N[k]}:key`); }
    // a stick is a dial of eight, the root at the top: pushed out it plucks, going round it slides to the next one, let go it ends
    for (const [ids, x, y] of [[['lx', 'ly'], s.lx, s.ly], [['rx', 'ry'], s.rx, s.ry]]) for (const id of ids) if (has(id)) {
      const key = `${N[id]}:dial`, r = Math.hypot(x, y), at = this.sounding.get(key)?.d; if (r < .45) { this.up(key); continue; } if (r < .62 && at == null) continue;
      const a = ((Math.atan2(x, y) / (Math.PI / 4)) + 8) % 8, d = Math.round(a) % 8, off = Math.abs(((a - (at ?? d) + 12) % 8) - 4); if (at == null || (d !== at && off > .6)) go(N[id], 'dial', d, .8);
    }
    // a finger runs over as many notes as NOTES says (fewer = wider ones), one way or the other; the other way is how loud, and on a BASS how hard it bites. Two fingers: two notes
    for (const [id, pitch, loud] of [['tx', 'x', 'y'], ['ty', 'y', 'x']]) if (has(id)) s.touch.forEach((t, i) => {
      const key = `${N[id]}:${i}`, at = this.sounding.get(key)?.d; if (!t.on) { if (at != null) this.bite(N[id], 0); this.up(key); return; }
      const n = this.p.span.value, v = t[pitch] * n - .5, d = clamp(Math.round(v), 0, n - 1); if (at == null || (d !== at && Math.abs(v - at) > .6)) go(N[id], i, d, .35 + .65 * t[loud]); if (!i) this.bite(N[id], t[loud]);
    });
    // pulled past a third it sounds, as loud as it was pulled fast: root and fifth. L1 and R1: root and the octave
    for (const [id, d] of [['l2', 0], ['r2', 4]]) if (has(id)) {
      const v = s[id], q = this.full[id] ??= { v: 0, t: now }, key = `${N[id]}:pull`; if (v < .02) { q.v = v; q.t = now; }
      if (v > .33 && !this.sounding.has(key)) go(N[id], 'pull', d, clamp(1.1 - (now - q.t) * 4, .3)); else if (v < .2) this.up(key);
    }
    for (const [id, d] of [['l1', 0], ['r1', 5]]) if (has(id)) { if (s.b[id] && !this.was[id]) go(N[id], 'key', d, .8); else if (!s.b[id]) this.up(`${N[id]}:key`); }
    // leaning: held level it's silent, further over it climbs, one way or the other
    for (const [id, v] of [['gx', this.lean[0]], ['gy', this.lean[1]]]) if (has(id)) {
      const key = `${N[id]}:lean`, at = this.sounding.get(key)?.d, a = clamp(v / .75, -1) * 7; if (Math.abs(a) < (at == null ? 1.6 : 1)) { this.up(key); continue; }
      const d = Math.round(a) + 7; if (at == null || (d !== at && Math.abs(a + 7 - at) > .65)) go(N[id], 'lean', d, .7);
    }
    if (has('shake')) { if (jolt > .9 && now - this.shookAt > .11) { this.shookAt = now; go(N.shake, 'hit', [0, 2, 4, 2][this.shakes = ((this.shakes ?? -1) + 1) % 4], clamp(jolt / 3, .3)); } else if (now - this.shookAt > .16) this.up(`${N.shake}:hit`); }
  }
  // the step of the scale a single key plays. Arrows and buttons on the same instrument, whichever way they are plugged in: eight steps in a row
  stepOf(k, plays) {
    const i = FACE.indexOf(k); if (i < 0) return CROSS.indexOf(k); const mine = plays.get(N[k]) ?? [];
    return i + ([...CROSS, 'dpad'].some(c => plays.get(N[c])?.some(t => mine.includes(t))) ? 4 : 0);
  }
  bite(slot, v) { if (Math.abs(v - (this.bit ?? 0)) < .02) return; this.bit = v; for (const to of this.plays.get(slot) ?? []) to.dev?.bite?.(v); }
  // a note for as long as something is held, on everybody this socket plays. The old one is let go after the new one starts, so whoever can slide does
  down(slot, sub, d, loud, shift = 0) {
    const { host } = this, key = `${slot}:${sub}`, old = this.sounding.get(key), t = this.ac.currentTime, ids = [];
    for (const to of this.plays.get(slot) ?? []) {
      if (!to?.dev) continue; const id = `${this.id}:${key}:${this.count2 = (this.count2 + 1) % 10000}:${to.id}`;
      if (to.dev.noteOn(id, host.noteOf(to, d) * 2 ** (this.p.oct.value + shift), t, loud) === false) continue;
      host.sent?.(this.id, to.id, t, loud, slot); this.live.set(id, to); ids.push(id);
    }
    if (old) this.end(old); this.sounding.set(key, { slot, d, ids });
  }
  end(n) { for (const id of n.ids) { this.live.get(id)?.dev?.noteOff(id, this.ac.currentTime); this.live.delete(id); } }
  up(key) { const n = this.sounding.get(key); if (n) { this.sounding.delete(key); this.end(n); } }

  // 50 times a second, for the knobs. A controller that isn't there leaves them where they were
  advance(now) {
    const s = this.state(), dt = Math.min(.1, now - (this.last ?? now)), soft = this.p.smooth.value; this.last = now; grip(this.p.which.value - 1, this.p.grip.option); if (!s) return;
    if (performance.now() / 1000 - (this.felt ?? 0) > .1) this.shaken *= Math.exp(-dt / .18);
    const by = soft < .01 ? 1 : 1 - Math.exp(-dt / (soft * soft * 1.5 + .004));
    HANDS.forEach((h, i) => { this.vals[i] += (clamp(h.of(s, this), -1) - this.vals[i]) * by; }); this.value = this.vals[0];
  }
  allNotesOff() { super.allNotesOff(); this.sounding.clear(); }
  dispose() { grip(this.p.which.value - 1, 'free'); super.dispose(); }
}
