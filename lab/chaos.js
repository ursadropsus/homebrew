// Checks the demo CHAOS MACHINE (instruments/studio/demos/chaos.js) with a robot that mashes the controller at random moments, off the beat on purpose.
// In the console of lab/room.html:  const c = await import('./chaos.js'); await c.listen()  → how far notes are from the beat and the chord, and what the
// listening room hears. How: 'mash' (everything), 'play' (a few things at a time), 'rest' (nobody there).
import { HANDS, Gamepad } from '../devices/gamepad.js';
import { pad } from '../kit/pads.js';
import * as room from './room/room.js';
import demo from '../instruments/studio/demos/chaos.js';

export const RACK = demo.rack;

// ---------- the robot's hands: a state for every moment, the same each time ----------
const dice = seed => { let s = seed; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const KEYS = ['cross', 'circle', 'square', 'triangle', 'l1', 'r1', 'l2', 'r2', 'create', 'options', 'l3', 'r3', 'up', 'down', 'left', 'right', 'ps', 'pad'];
export function hands(how, seed) {
  const r = dice(seed), press = [], few = how === 'play' ? .45 : 1;
  for (const k of KEYS) if (k !== 'ps') for (let t = r() * 3; t < 60; t += (how === 'play' ? 2.6 : 1.1) * (.15 + r() * 2)) press.push([k, t, t + .05 + r() * .5]);
  const wave = (a, b, c) => t => Math.sin(t * a + c) * .7 + Math.sin(t * b + c * 2) * .5, f = Array.from({ length: 12 }, () => wave(.7 + r() * 3, 2 + r() * 5, r() * 7)), on = Array.from({ length: 8 }, () => [2.5 + r() * 4, r() * 6, few * .6]);
  const now = i => t => { const [per, at, part] = on[i]; return ((t + at) % per) / per < part; }, c = v => Math.max(-1, Math.min(1, v));
  return t => {
    const b = {}; for (const [k, a, z] of press) if (t >= a && t < z) b[k] = true; if (how === 'rest') return { ax: [0, 0, 0, 0], b: {}, l2: 0, r2: 0, touch: [{ on: false }, { on: false }], accel: [0, 1, 0] };
    const tilt = [now(4)(t) ? c(f[8](t) * 1.2) * .9 : 0, now(5)(t) ? c(f[9](t)) * .7 : 0], shake = Math.sin(t * 1.3) > .985 ? 1.6 : 0;
    return { ax: [now(0)(t) ? c(f[0](t) * 1.3) : 0, now(0)(t) ? c(f[1](t) * 1.3) : 0, now(1)(t) ? c(f[2](t) * 1.3) : 0, now(1)(t) ? c(f[3](t) * 1.3) : 0], b, l2: b.l2 ? 1 : 0, r2: b.r2 ? 1 : 0,
      touch: [{ on: now(2)(t), x: .5 + .5 * c(f[4](t)), y: .5 + .5 * c(f[5](t)) }, { on: now(3)(t), x: .5 + .5 * c(f[6](t)), y: .5 + .5 * c(f[7](t)) }], accel: [-tilt[0] + shake, 1, tilt[1]] };
  };
}
// In the studio's own console, with sound: the robot at the real rack. const l = c.live(studio.studio); l.how = 'mash' ('play', 'rest'); l.gaps = ms of sound
// lost in each second so far; l.stop(). START the rack yourself. A gap is a crackle: there should be none in a minute of 'play', next to none in 'mash'.
export function live(studio, seed = 1) {
  const all = Object.fromEntries(['rest', 'play', 'mash'].map(k => [k, hands(k, seed)])), t0 = performance.now(), real = navigator.getGamepads, it = { how: 'rest', gaps: [], stop() { clearInterval(tick); navigator.getGamepads = real; } };
  navigator.getGamepads = () => { const t = (performance.now() - t0) / 1000; return state(all[it.how](t % 55), t); }; dispatchEvent(new Event('gamepadconnected'));
  let was = null; const tick = setInterval(() => { const d = studio.ac?.playbackStats?.underrunDuration; if (d == null) return; if (was != null) it.gaps.push(Math.round((d - was) * 1000)); was = d; }, 1000); return it;
}
// what the browser would say of a controller held like this
function state(h, t) {
  const s = pad(0)?.state; if (s) { h.touch.forEach((q, i) => Object.assign(s.touch[i], q)); s.accel = h.accel; pad(0).full = true; }
  return [{ index: 0, id: 'robot', connected: true, timestamp: t + 1, axes: [h.ax[0], -h.ax[1], h.ax[2], -h.ax[3]], buttons: KEYS.map(k => ({ pressed: !!h.b[k], value: k === 'l2' ? h.l2 : k === 'r2' ? h.r2 : h.b[k] ? 1 : 0 })) }, null, null, null];
}
export async function listen({ how = 'mash', seed = 1, bars = 8, rack = { rack: RACK }, ...rest } = {}) {
  const hand = hands(how, seed), real = navigator.getGamepads, fire = Gamepad.prototype.fire, at = Gamepad.prototype.pitch, notes = [], off = []; let host;
  navigator.getGamepads = () => { const t = performance.now() / 1000; return state(hand(t), t); };
  Gamepad.prototype.fire = function (n, t, again) { host = this.host; const p = host.position(t), whole = Math.round(p), sw = whole % 2 ? host.swing.value * .66 : 0; off.push((p - whole - sw) * 15 / host.tempo.value * 1000); return fire.call(this, n, t, again); };
  Gamepad.prototype.pitch = function (to, d, t) { const hz = at.call(this, to, d, t), semi = 12 * Math.log2(hz / this.host.home()), chord = this.host.chordFor(null, Math.floor(this.host.position(t) + .3))?.chord ?? []; notes.push({ to: to.id, hz, slot: HANDS[this.slotNow]?.id, in: chord.some(c => Math.abs((((semi - c) % 12) + 18) % 12 - 6) < .05) }); return hz; };
  try {
    const said = await room.hear(rack, { bars, lead: 1, ...rest }), late = off.map(Math.abs).sort((a, b) => a - b), hz = notes.map(n => n.hz), by = {}; for (const n of notes) by[n.to] = (by[n.to] ?? 0) + 1;
    return { fired: off.length, ms: { half: +late[late.length >> 1]?.toFixed(1), most: +late[Math.floor(late.length * .95)]?.toFixed(1), worst: +late.at(-1)?.toFixed(1) }, notes: notes.length, inChord: notes.filter(n => n.in).length, range: hz.length ? [Math.round(Math.min(...hz)), Math.round(Math.max(...hz))] : 0, by, said };
  } finally { navigator.getGamepads = real; Gamepad.prototype.fire = fire; Gamepad.prototype.pitch = at; }
}
