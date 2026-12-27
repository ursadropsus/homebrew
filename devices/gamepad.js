// GAMEPAD: a game controller as an instrument. Every part a hand can move (HANDS) has two sockets, right where it is on the controller:
// one for notes, which goes to instruments, and one for its dial, which goes to a knob. One part can do both at once, and play
// several instruments; different parts can play different ones. Who plays whom is `opts.hands` = [[slot, id]...], next to `opts.target` / `also`
// (all of them together, which is what the rest of the studio asks); who turns what is `opts.links`, as on an LFO.
// Notes are from the scale of the instrument that is played. A finger that moves on takes the next note before it leaves the last: that is a slide.
// IN TIME: notes wait for the beat. CHORD: they are the notes of the chord the rack is on, and held ones move along with it. So any mess stays a song.
// DRUMS can be played too: every part hits one of the six. Tilting one way (← → ↑ ↓) is a roll, always on the beat.
// L1 and R1, as long as nothing is plugged into them: an octave down, up. A stick that is clicked in stays where it is, until it's clicked again (unless its CLICK is plugged in).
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
  { id: 'l3', name: 'left stick click', sign: 'click', of: s => (s.b.l3 ? 1 : 0) }, { id: 'r3', name: 'right stick click', sign: 'click', of: s => (s.b.r3 ? 1 : 0) },
  { id: 'lpush', name: 'left stick push', sign: 'push', of: s => clamp(dead(Math.hypot(s.lx, s.ly))) }, { id: 'rpush', name: 'right stick push', sign: 'push', of: s => clamp(dead(Math.hypot(s.rx, s.ry))) },
  { id: 'lwind', name: 'left stick wind', sign: 'wind', both: true, of: (s, d) => d.wound.l.v }, { id: 'rwind', name: 'right stick wind', sign: 'wind', both: true, of: (s, d) => d.wound.r.v },
  { id: 'press', name: 'touchpad press', sign: 'press', touch: true, of: s => (s.b.pad ? 1 : 0) }, { id: 'create', name: 'small left key', sign: '', of: s => (s.b.create ? 1 : 0) }, { id: 'options', name: 'small right key', sign: '', of: s => (s.b.options ? 1 : 0) },
  { id: 'pinch', name: 'pinch', sign: 'pinch', touch: true, of: (s, d) => d.apart }, { id: 'tx2', name: 'second finger ↔', sign: '2↔', both: true, touch: true, of: (s, d) => d.finger2.x * 2 - 1 }, { id: 'ty2', name: 'second finger ↕', sign: '2↕', both: true, touch: true, of: (s, d) => d.finger2.y * 2 - 1 },
  // leaning one way only: the other three ways it is 0
  { id: 'gl', name: 'tilt left', sign: '←', touch: true, of: (s, d) => clamp(-d.lean[0] / .75) }, { id: 'gr', name: 'tilt right', sign: '→', touch: true, of: (s, d) => clamp(d.lean[0] / .75) },
  { id: 'gf', name: 'tilt forward', sign: '↑', touch: true, of: (s, d) => clamp(d.lean[1] / .75) }, { id: 'gb', name: 'tilt back', sign: '↓', touch: true, of: (s, d) => clamp(-d.lean[1] / .75) },
];
// IN TIME: a note waits for the next one of these (in steps of the rack). New ones at the END
export const TIMES = { free: 0, '1/16': 1, '1/8': 2, '1/4': 4 }, TUNES = ['scale', 'chord'];
const LATE = .025, EARLY = .03;      // s: this shortly after a beat still counts as on it, and this shortly before it's already the next one's
// which of DRUMS' six a part hits: 0 kick, 1 snare, 2 clap, 3 hi-hat, 4 open hat, 5 tom. What isn't here goes through all of them
const DRUM = { cross: 0, square: 1, triangle: 3, circle: 4, down: 5, left: 2, up: 3, right: 4, l1: 3, r1: 2, l2: 0, r2: 1, l3: 0, r3: 1, press: 0, create: 5, options: 2, shake: 4, gl: 4, gr: 5, gf: 2, gb: 1 }, FOUR = [0, 1, 3, 4, 5, 2, 3, 4];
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
  static sides = HANDS.map(({ id }) => (/^(l[xy123]|lpush|lwind|dpad|down|left|up|right|create)$/.test(id) ? 'l' : /^(r[xy123]|rpush|rwind|face|cross|square|triangle|circle|options)$/.test(id) ? 'r' : null));      // which hand it is under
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
      { id: 'time', label: 'in time', options: Object.keys(TIMES), default: 0 },
      { id: 'tune', label: 'notes from the', options: TUNES, default: 0 },
      ...HANDS.map((h, i) => ({ id: `amt${i + 1}`, label: `${h.name} amount`, min: -1, max: 1, bipolar: true, default: .7, fmt: v => (v > 0 ? '+' : '') + fmt.pct(v) })),
    ];
  }
  value = 0; vals = Array(HANDS.length).fill(0);
  kept = { l: null, r: null }; walk = 0; count2 = 0;
  finger = { x: .5, y: .5 }; finger2 = { x: .5, y: .5 }; apart = 0; wound = { l: { v: 0, d: 0, by: 0 }, r: { v: 0, d: 0, by: 0 } }; held = null; queue = new Set(); chord = ''; rolls = {}; lean = [0, 0]; pull = [0, 1, 0]; shaken = 0; shookAt = 0; was = {}; sounding = new Map(); full = {}; last = null;
  constructor(host, p, opts) {
    super(host, p, opts);
    const mine = () => p.which.value - 1, thud = ({ detail: { t, track } }) => { const f = p.feel.value; if (f < .02 || !p.on.value || !pad(mine())) return; this.later(t + .012, () => rumble(mine(), track === 'kick' || track === 'tom' ? f : 0, f * .4, track === 'kick' ? 80 : 40)); };
    host.addEventListener?.('struck', thud);
    this.unsubs.push(listen(i => { if (i === mine()) this.moved(); }), () => host.removeEventListener?.('struck', thud), p.on.on(() => { this.forget(); this.sounding.clear(); }), p.which.on(() => { this.letGo(); this.was = {}; }));
  }
  depth(slot) { const a = this.p[`amt${slot + 1}`].value; return a * Math.abs(a); }
  both(slot) { return !!HANDS[slot].both; }
  out(slot) { return this.vals[slot] ?? 0; }
  reach(d, slot) { return this.both(slot) ? [Math.abs(d), Math.abs(d)] : d > 0 ? [0, d] : [-d, 0]; }
  // the controller's state as this module takes it: a stick that was clicked stays where it was
  state() { const s = pad(this.p.which.value - 1)?.state; if (!s) return null; const { l, r } = this.kept; return l || r ? { ...s, ...(l && { lx: l[0], ly: l[1] }), ...(r && { rx: r[0], ry: r[1] }) } : s; }
  // for the place the rack stands in (studio.forHands)
  hands() {
    const s = this.state(); if (!s) return null; const t = s.touch.find(q => q.on), rx = dead(s.rx), ry = dead(s.ry), round = v => Math.round(v * 200) / 200;
    return { finger: t ? [round(t.x), round(t.y)] : Math.hypot(rx, ry) > .25 ? [round(.5 + rx * .5), round(.5 + ry * .5)] : null, lean: this.lean.map(v => round(clamp(v / .75, -1))), pull: [round(s.l2), round(s.r2)], stick: [round(dead(s.lx)), round(dead(s.ly))], shake: round(this.shaken) };
  }
  letGo() { for (const k of [...this.sounding.keys()]) this.up(k); this.forget(); }
  // nothing waits any more, and what the waiting ones still held stops
  forget() { for (const n of this.queue) { this.end(n.ids); n.ids = []; n.due = null; } this.queue.clear(); }

  // ---------- something moved ----------
  moved() {
    const s = pad(this.p.which.value - 1)?.state, { p } = this; if (!s) { this.letGo(); this.was = {}; this.held = this.first = null; return; }
    const now = performance.now() / 1000, hit = k => s.b[k] && !this.was[k];
    for (const [k, x, y, click] of [['l', s.lx, s.ly, 'l3'], ['r', s.rx, s.ry, 'r3']]) if (hit(click) && !this.plugged(click)) this.kept[k] = this.kept[k] ? null : [x, y];
    const [f, g] = s.touch, one = f.on ? f : g.on ? g : null; if (one) this.finger = { x: one.x, y: one.y }; if (g.on) this.finger2 = { x: g.x, y: g.y }; if (f.on && g.on) this.apart = clamp(Math.hypot(f.x - g.x, (f.y - g.y) * .45) * 1.25 - .1);
    // winding: round and round, two turns from the middle to the end; every eighth of a turn is a note
    for (const [k, x, y] of [['l', s.lx, s.ly], ['r', s.rx, s.ry]]) {
      const w = this.wound[k]; if (Math.hypot(x, y) < .5) { w.a = null; w.by = 0; continue; } const a = Math.atan2(x, y); if (w.a != null) { const by = Math.atan2(Math.sin(a - w.a), Math.cos(a - w.a)); w.v = clamp(w.v + by / (4 * Math.PI), -1); w.by += by / (Math.PI / 4); } w.a = a;
    }
    // on a knob the arrows walk: up and right a step more, down and left a step less, and there it stays
    this.walk = clamp(this.walk + ((hit('up') || hit('right') ? 1 : 0) - (hit('down') || hit('left') ? 1 : 0)) / 8, -1);
    // leaning = what pulls steadily, a shake = what comes on top of that
    const jolt = Math.hypot(...s.accel.map((v, i) => v - this.pull[i])), dt = Math.min(.05, now - (this.felt ?? now)); this.felt = now;
    this.pull = this.pull.map((v, i) => v + (s.accel[i] - v) * (1 - Math.exp(-dt / .12)));
    // nobody holds it flat: how it's held most of the time is the middle for front and back
    this.held ??= this.pull[2]; if (now - (this.first ??= now) < .6) this.held = this.pull[2]; else this.held += (this.pull[2] - this.held) * (1 - Math.exp(-dt / (Math.abs(this.pull[2] - this.held) < .25 ? 6 : 40)));
    this.lean = [-this.pull[0], this.pull[2] - this.held];
    // a rack with passages: an arrow with no cable in it calls one up, and it comes on the next bar
    if (this.host.running && p.on.value && !this.plugged('dpad')) for (const k of CROSS) if (hit(k) && !this.plugged(k)) this.host.callUp?.(k);
    if (this.host.running && p.on.value && hit('options') && !this.plugged('options')) this.host.callUp?.('centre');      // and the small right key its rest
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
      if (i && (has('tx2') || has('ty2'))) { this.up(`${N[id]}:1`); return; }      // the second finger has a part of its own
      const key = `${N[id]}:${i}`, at = this.sounding.get(key)?.d; if (!t.on) { if (at != null) this.bite(N[id], 0); this.up(key); return; }
      const n = this.p.span.value, v = t[pitch] * n - .5, d = clamp(Math.round(v), 0, n - 1); if (at == null || (d !== at && Math.abs(v - at) > .6)) go(N[id], i, d, .35 + .65 * t[loud]); if (!i) this.bite(N[id], t[loud]);
    });
    for (const [id, pitch, loud] of [['tx2', 'x', 'y'], ['ty2', 'y', 'x']]) if (has(id)) this.along(id, s.touch[1].on ? s.touch[1][pitch] : null, this.p.span.value, .35 + .65 * s.touch[1][loud], go);
    if (has('pinch')) this.along('pinch', s.touch[0].on && s.touch[1].on ? this.apart : null, 8, .8, go);
    for (const [id, x, y] of [['lpush', s.lx, s.ly], ['rpush', s.rx, s.ry]]) if (has(id)) { const r = Math.hypot(x, y); this.along(id, r < .3 ? null : (r - .3) / .7, 4, .5 + .5 * clamp(r), go); }
    for (const [id, k] of [['lwind', 'l'], ['rwind', 'r']]) if (has(id)) {
      const w = this.wound[k], key = `${N[id]}:at`; if (w.a == null) { this.up(key); continue; } const by = Math.trunc(w.by); if (!by) continue; w.by -= by; w.d = clamp(w.d + by, 0, 9); if (this.sounding.get(key)?.d !== w.d) go(N[id], 'at', w.d, .75);
    }
    for (const [id, k, d] of [['l3', 'l3', 0], ['r3', 'r3', 4], ['press', 'pad', 0], ['create', 'create', 2], ['options', 'options', 7]]) if (has(id)) { if (s.b[k] && !this.was[k]) go(N[id], 'key', d, .9); else if (!s.b[k]) this.up(`${N[id]}:key`); }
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
  // something that goes from 0 to 1 over n notes; null = not touched
  along(id, v, n, loud, go) {
    const key = `${N[id]}:at`, at = this.sounding.get(key)?.d; if (v == null) { this.up(key); return; }
    const x = v * n - .5, d = clamp(Math.round(x), 0, n - 1); if (at == null || (d !== at && Math.abs(x - at) > .6)) go(N[id], 'at', d, loud);
  }
  plugged(id) { return !!this.opts.links?.[N[id]] || this.host.handsOf(this.id).some(h => h[0] === N[id]); }

  // ---------- notes ----------
  // One for as long as something is held, on everybody this socket plays. With IN TIME it waits for its beat; whatever comes until then takes its place
  down(slot, sub, d, loud, shift = 0) {
    const key = `${slot}:${sub}`, n = this.sounding.get(key) ?? { ids: [] }; for (const q of this.queue) if (q.key === key && q !== n) { this.queue.delete(q); n.ids.push(...q.ids); q.ids = []; }      // what it still held ends when this one sounds
    Object.assign(n, { key, slot, d, due: { loud, shift } }); this.sounding.set(key, n);
    const at = this.when(this.ac.currentTime); if (at == null) this.queue.add(n); else { this.queue.delete(n); this.fire(n, at); }
  }
  // when a note that is played now may sound: at once, or null = with the next beat that is handed out
  when(now) {
    const every = TIMES[this.p.time.option]; if (!every) return now;
    const dur = 15 / this.host.tempo.value, past = (((this.host.position(now) % every) + every) % every) * dur, left = every * dur - past;
    return past < Math.min(LATE, .4 * every * dur) ? now : left < EARLY ? now + left : null;
  }
  // The old one is let go after the new one starts, so whoever can slide does. again: only the chord has changed, so nothing is hit
  fire(n, t, again = false) {
    const { host } = this, { loud, shift } = (n.last = n.due ?? n.last), old = n.ids, now = this.ac.currentTime; n.due = null; n.ids = []; t = Math.max(t, now);
    for (const to of this.plays?.get(n.slot) ?? []) {
      if (!to?.dev) continue;
      if (to.type === 'drums') { if (!again) { to.dev.hit(this.drum(n), Math.max(t, now + .004), .3 + .8 * loud); host.sent?.(this.id, to.id, t, loud, n.slot); } continue; }
      const id = `${this.id}:${n.key}:${this.count2 = (this.count2 + 1) % 10000}:${to.id}`; if (to.dev.noteOn(id, this.pitch(to, n.d, t) * 2 ** (this.p.oct.value + shift), t, loud) === false) continue;
      host.sent?.(this.id, to.id, t, loud, n.slot); this.live.set(id, to); n.ids.push(id);
    }
    this.end(old, t); if (n.gone) this.later(t + .14, () => this.end(n.ids, t + .14));
  }
  drum(n) { const { id } = HANDS[n.slot]; return id === 'face' || id === 'dpad' ? FOUR[n.d % 8] : DRUM[id] ?? n.d % 6; }
  // the pitch of step d: of the instrument's scale, or up the notes of the chord that is heard at t (its root, third, fifth, root...)
  pitch(to, d, t) {
    const { host } = this, chord = this.p.tune.value ? host.chordFor?.(null, Math.floor(host.position(t) + .3))?.chord : null; if (!chord?.length) return host.noteOf(to, d);
    const mod = x => ((x % 12) + 12) % 12, root = mod(chord[0]), up = [...new Set(chord.map(c => mod(c - root)))].sort((a, b) => a - b), n = up.length;
    return host.home() * 2 ** (host.tuning(to).oct.value + ((root > 6 ? root - 12 : root) + up[d % n] + 12 * Math.floor(d / n)) / 12);
  }
  end(ids, t = this.ac.currentTime) { for (const id of ids) { this.live.get(id)?.dev?.noteOff(id, t); this.live.delete(id); } }
  up(key) { const n = this.sounding.get(key); if (!n) return; this.sounding.delete(key); if (n.due) n.gone = true; else this.end(n.ids); }

  // the rack's clock: what waited for this beat, held notes that move on with the chord, and rolls: tilted one way it hits again and again, the further the faster
  step(s, t, dur) {
    if (!this.p.on.value) return; const every = TIMES[this.p.time.option];
    if (every && s % every === 0) this.later(t, () => { for (const n of [...this.queue]) { this.queue.delete(n); this.fire(n, t); } });
    if (this.p.tune.value) { const is = String(this.host.chordFor?.(null, s)?.chord ?? ''); if (is !== this.chord) { this.chord = is; this.later(t, () => { for (const n of this.sounding.values()) if (n.ids.length && !n.due) this.fire(n, t, true); }); } }
    if (!pad(this.p.which.value - 1) || !this.plays) return;
    for (const [id, a] of [['gl', -this.lean[0]], ['gr', this.lean[0]], ['gf', this.lean[1]], ['gb', -this.lean[1]]]) {
      if (!this.plays.has(N[id])) continue; const v = clamp(a / .75), div = v < .35 ? 0 : v < .6 ? 4 : v < .85 ? 2 : 1; if (!div) { this.rolls[id] = 0; continue; } if (s % div) continue;
      const n = { key: `${N[id]}:roll`, slot: N[id], d: [0, 2, 4, 5][(this.rolls[id] = (this.rolls[id] ?? 0) + 1) % 4], ids: [], due: { loud: clamp((s % 4 ? .35 : .55) + .4 * v), shift: 0 }, gone: true }; this.later(t, () => this.fire(n, t));
    }
  }

  // 50 times a second, for the knobs. A controller that isn't there leaves them where they were
  advance(now) {
    const s = this.state(), dt = Math.min(.1, now - (this.last ?? now)), soft = this.p.smooth.value; this.last = now; grip(this.p.which.value - 1, this.pedals && !this.p.grip.value ? 'spring' : this.p.grip.option); if (!s) return;      // pedals: while it drives RIDE (bodies/tinygame.pads.js)
    if (performance.now() / 1000 - (this.felt ?? 0) > .1) this.shaken *= Math.exp(-dt / .18);
    const by = soft < .01 ? 1 : 1 - Math.exp(-dt / (soft * soft * 1.5 + .004));
    HANDS.forEach((h, i) => { this.vals[i] += (clamp(h.of(s, this), -1) - this.vals[i]) * by; }); this.value = this.vals[0];
  }
  allNotesOff() { this.forget(); super.allNotesOff(); this.sounding.clear(); }
  dispose() { grip(this.p.which.value - 1, 'free'); super.dispose(); }
}
