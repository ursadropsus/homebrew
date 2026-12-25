// TRACK WORLD: the rack's own track as a place to walk about in (the picture and the hands: bodies/world.view.js, the panel: bodies/world.js).
// A shallow lake at night. Every sound is its module, huge, sunk in the water and asleep: quiet, dull, and from its own side.
// There is only walking and looking (the user, 2026-12-26: no jumping, nothing to climb). One hears what one looks at; walk up to a sleeper, keep looking at it, and it rises and wakes. With all awake the whole track plays.
// No settings, and nothing of the rack is changed: distance and gaze are heard through nodes spliced into the cables (`Ears`), taken out again by close().
// No DOM here. World.tick(dt, hands) is the whole game, so it can be run without a picture.
import { Device } from '../kit/device.js';

export class TrackWorld extends Device {
  static type = 'world';
  static family = 'tool';
  static params() { return []; }
}

// NEAR: from how far a look wakes; LONG: how long it takes from close by (s)
export const NEAR = 24, LONG = 4.5, EYES = 1.7;
const APART = 38, CLEAR = 26, WALK = 5, BRISK = 8.5, STRIDE = 2.1;
const BEATS = ['drums', 'house', 'tabla', 'tinydrums', 'riddim', 'ethio', 'chicha', 'industrial', 'pinball', 'giftc'];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// ---------- who stands where ----------
// studio: isSource(type) and nameOf(inst) come from the page
export function placesOf(studio, isSource, sizeOf) {
  const heard = i => isSource(i.type) && i.dev && i.p.on?.value !== 0 && !studio.silent(i.id), all = [...studio.inst.values()].filter(heard);
  // sound that runs through another source (a row of TINY boxes) can't be told apart behind it: they are one place
  const root = new Map(all.map(i => [i.id, i.id])), of = id => { while (root.get(id) !== id) id = root.get(id); return id; }, base = id => id.split(':')[0];
  for (const i of all) for (const u of studio.upstream(i.id)) if (root.has(base(u))) root.set(of(base(u)), of(i.id));
  const groups = new Map(); for (const i of all) { const r = of(i.id); groups.set(r, [...(groups.get(r) ?? []), i]); }
  const places = [...groups.values()].map(list => {
    const mid = k => list.reduce((s, i) => s + (i[k] ?? 0) + sizeOf(i)[k === 'x' ? 0 : 1] / 2, 0) / list.length, lead = list[0], fx = [];
    for (let id = list.at(-1).id, n = 0; n < 9; n++) { const to = studio.outsOf(id).find(o => studio.inst.has(o)); if (!to) break; if (!list.some(i => i.id === to)) fx.push(studio.inst.get(to)); id = to; }
    const kind = list.some(i => BEATS.includes(i.type)) ? 'beat' : list.every(i => i.type === 'blip' || i.type === 'air' || i.type === 'sprout' || i.type === 'tanpura') ? 'lift' : 'notes';
    return { ids: list.map(i => i.id), lead, list, fx, kind, x: mid('x') * 2.4, z: mid('y') * 2.4 };
  });
  spread(places); return places;
}
// as on the rack, but with room between them and round the middle, where one comes in
function spread(places) {
  const n = places.length || 1, cx = places.reduce((s, p) => s + p.x, 0) / n, cz = places.reduce((s, p) => s + p.z, 0) / n;
  places.forEach((p, i) => { p.x = (p.x - cx) * 0.6 + Math.cos(i * 2.4) * 2; p.z = (p.z - cz) * 0.6 + Math.sin(i * 2.4) * 2; });
  for (let k = 0; k < 400; k++) for (const p of places) {
    const r = Math.hypot(p.x, p.z) || 1; if (r < CLEAR) { p.x *= CLEAR / r; p.z *= CLEAR / r; } else { p.x *= 0.999; p.z *= 0.999; }
    for (const q of places) if (q !== p) { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1, o = (APART - d) / 2; if (o > 0) { p.x -= dx / d * o; p.z -= dz / d * o; q.x += dx / d * o; q.z += dz / d * o; } }
  }
}

// ---------- hearing by distance ----------
// every cable that leaves a place gets: how dull, which side, how loud. The same nodes tell what is playing there
class Ears {
  constructor(studio, places) {
    const { ac, graph } = this.studio = studio; Object.assign(this, { ac, graph, cuts: [] });
    for (const p of places) {
      p.tap = ac.createAnalyser(); p.tap.fftSize = 4096; p.tap.smoothingTimeConstant = 0; p.wave = new Float32Array(1024); p.bins = new Float32Array(p.tap.frequencyBinCount); p.cuts = [];
      const from = new Set(p.list.flatMap(i => [i.dev, ...[...(i.parts?.values() ?? [])].map(q => q.dev)]).filter(Boolean)), within = new Set(p.list.map(i => i.dev));
      for (const cable of graph.cables) if (cable.g && from.has(cable.from) && !within.has(cable.to)) {
        const dull = ac.createBiquadFilter(), side = ac.createStereoPanner(), loud = ac.createGain(); dull.type = 'lowpass'; dull.frequency.value = 20000; dull.Q.value = -3;
        dull.channelCount = 2; dull.channelCountMode = 'explicit'; dull.connect(side).connect(loud); const cut = { cable, dull, side, loud, to: cable.to.ins[cable.inName].node };
        this.swap(cut, true); cable.g.connect(p.tap); p.cuts.push(cut); this.cuts.push({ ...cut, tap: p.tap });
      }
    }
  }
  // in or out of the cable, inside a gap too short to hear as one
  swap({ cable, dull, loud, to }, on) {
    const t = this.ac.currentTime, g = cable.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.006);
    setTimeout(() => { if (!this.graph.cables.includes(cable)) return; try { if (on) { cable.g.disconnect(to); cable.g.connect(dull); loud.connect(to); } else { cable.g.disconnect(dull); cable.g.connect(to); } } catch (err) { console.warn('world:', err.message); } g.setTargetAtTime(1, this.ac.currentTime, 0.01); }, 45);
  }
  set(p, loud, side, hz, tc = 0.08) { const t = this.ac.currentTime; for (const c of p.cuts) { c.loud.gain.setTargetAtTime(loud, t, tc); c.side.pan.setTargetAtTime(side, t, tc); c.dull.frequency.setTargetAtTime(hz, t, tc); } }
  close() {
    for (const c of this.cuts) { const t = this.ac.currentTime; c.loud.gain.setTargetAtTime(1, t, 0.05); c.side.pan.setTargetAtTime(0, t, 0.05); c.dull.frequency.setTargetAtTime(20000, t, 0.05); }
    setTimeout(() => { for (const c of this.cuts) { this.swap(c, false); setTimeout(() => { for (const n of [c.dull, c.side, c.loud]) n.disconnect(); try { c.cable.g.disconnect(c.tap); } catch {} }, 200); } }, 260);
  }
}

// ---------- the game ----------
export class World {
  // on(what, place, value): 'note' (value = the note), 'hit', 'step', 'wake', 'done'
  constructor(studio, places, { on = () => {}, calm = false } = {}) {
    Object.assign(this, { studio, places, on, calm, time: 0, rings: [], queue: [], tone: null, done: false });
    this.edge = Math.max(52, ...places.map(p => Math.hypot(p.x, p.z) + 24));
    places.forEach((p, i) => Object.assign(p, { i, wide: 5, face: Math.atan2(-p.x, -p.z), awake: false, rise: 0, gaze: 0, near: 0, level: 0, heard: false, last: -99, kick: -99, kicks: -99, floor: 0 }));
    const first = [...places].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0];
    this.me = { x: 0, z: 0, vx: 0, vz: 0, look: first ? Math.atan2(first.x, first.z) + 0.35 : 0, tilt: 0.02, gone: 0, pace: WALK };
    this.ears = new Ears(studio, places); this.listen();
  }
  get awake() { return this.places.filter(p => p.awake).length; }
  get count() { return this.places.filter(p => p.heard || p.awake).length; }

  // ---------- what is playing ----------
  // notes are read off as the players hand them out, with their exact time; whatever has no notes to read is heard (`hear`)
  listen() {
    const { studio } = this, undo = this.undo = [], put = (o, k, f) => { const own = Object.hasOwn(o, k), was = o[k]; o[k] = f(was); undo.push(() => { if (own) o[k] = was; else delete o[k]; }); };
    for (const p of this.places) for (const q of p.list.flatMap(i => [i, ...(i.parts?.values() ?? [])])) if (q.dev?.noteOn) {
      put(q.dev, 'noteOn', was => (id, hz, at = 0, ...more) => { if (hz > 0 && this.queue.length < 400) this.queue.push({ p, hz, t: Math.max(at || 0, studio.ac.currentTime) }); return was.call(q.dev, id, hz, at, ...more); });
    }
    put(studio, 'struck', was => (track, t, from) => { const p = this.places.find(p => p.ids.includes(from?.split?.(':')[0])); if (p && this.queue.length < 400) this.queue.push({ p, hit: track, t: t || studio.ac.currentTime }); return was.call(studio, track, t, from); });
  }
  hear(p, dt) {
    p.tap.getFloatTimeDomainData(p.wave); let s = 0; for (const v of p.wave) s += v * v; const rms = Math.sqrt(s / p.wave.length), up = rms > p.floor * 1.5 + 0.0015;
    // level: 0..1 against the loudest it has been lately, so a quiet rack moves as much as a loud one
    p.peak = Math.max(rms, 0.002, (p.peak ?? 0) * Math.exp(-dt * 0.04)); const q = rms / p.peak; p.level += (q - p.level) * (1 - Math.exp(-dt * (q > p.level ? 30 : 6))); p.floor += (rms - p.floor) * (1 - Math.exp(-dt * 5)); if (rms > 0.0008) p.heard = true;
    if (up && this.time - (p.rose ?? -9) > 0.14) { p.rose = this.time; if (this.time - p.read > 3 || p.read == null) p.kind === 'beat' ? this.hit(p, 'any') : this.sounded(p, this.pitchIn(p)); }
  }
  pitchIn(p) {
    p.tap.getFloatFrequencyData(p.bins); const per = this.studio.ac.sampleRate / p.tap.fftSize; let best = -1e9, hz = 220;
    for (let i = Math.ceil(70 / per); i < 1800 / per; i++) { const v = p.bins[i] - 4 * Math.log2(i * per / 200); if (v > best) { best = v; hz = i * per; } } return hz;
  }
  hit(p, track) {
    if (track === 'kick') p.kicks = this.time; else if (this.time - p.kicks < 4) return;      // with a kick, only the kick makes waves
    if (this.time - p.kick < 0.2) return; p.kick = this.time; this.ring(p.x, p.z, 0.4 + 0.6 * p.rise, 8, p); this.on('hit', p);
  }
  sounded(p, hz) { const n = Math.round(69 + 12 * Math.log2(hz / 440)); if (this.time - p.last > 0.12) this.ring(p.x, p.z, 0.22 + 0.3 * p.rise, 5, p); p.last = this.time; this.tone = n % 12; this.on('note', p, n); }
  // a ring on the water: how strong, how fast it runs (m/s), whose colour
  ring(x, z, k, v, p = null) { this.rings.unshift({ x, z, k, v, p, at: this.time }); this.rings.length = Math.min(this.rings.length, 20); }

  // ---------- a moment ----------
  // hands: { x, z } (-1..1: right, forward)
  tick(dt, hands) {
    const { ac } = this.studio; this.time += dt; const now = ac.currentTime - (ac.outputLatency || 0);
    this.queue = this.queue.filter(e => { if (e.t > now) return true; if (now - e.t < 0.5) { e.p.read = this.time; if (!e.hit) this.sounded(e.p, e.hz); else if (e.p.kind === 'beat') this.hit(e.p, e.hit); } return false; });
    this.move(dt, hands); for (const p of this.places) { this.hear(p, dt); this.look(p, dt); } this.mix(); const c = this.chord(); if (c != null) this.tone = c;
  }
  move(dt, h) {
    const { me } = this, len = Math.max(1, Math.hypot(h.x, h.z)), sn = Math.sin(me.look), cs = Math.cos(me.look), going = h.x || h.z, k = 1 - Math.exp(-dt * 6);
    me.pace += ((going ? BRISK : WALK) - me.pace) * (1 - Math.exp(-dt * (going ? 0.55 : 4)));      // whoever keeps walking gets faster by themselves: no key for it
    const tx = (sn * h.z - cs * h.x) / len * me.pace, tz = (cs * h.z + sn * h.x) / len * me.pace; me.vx += (tx - me.vx) * k; me.vz += (tz - me.vz) * k; me.x += me.vx * dt; me.z += me.vz * dt;
    for (const p of this.places) {      // round a module: a wall as wide as it is
      const c = Math.cos(p.face), s = Math.sin(p.face), dx = me.x - p.x, dz = me.z - p.z, along = clamp(dx * c - dz * s, -p.wide, p.wide), ox = dx - along * c, oz = dz + along * s, d = Math.hypot(ox, oz) || 1e-3; if (d < 2.6) { me.x += ox / d * (2.6 - d); me.z += oz / d * (2.6 - d); }
    }
    const r = Math.hypot(me.x, me.z); if (r > this.edge) { me.x *= this.edge / r; me.z *= this.edge / r; }
    const was = me.gone; me.gone += Math.hypot(me.vx, me.vz) * dt; if (Math.floor(me.gone / STRIDE) !== Math.floor(was / STRIDE)) { const side = Math.floor(me.gone / STRIDE) % 2 ? 0.16 : -0.16; this.ring(me.x - cs * side, me.z + sn * side, 0.16, 2.2); this.on('step'); }
  }
  // how much one looks at it (gaze) and how close it is; both together wake it. What is won stays when one looks away
  look(p, dt) {
    const { me } = this, dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz) || 1, ahead = (Math.sin(me.look) * dx + Math.cos(me.look) * dz) / d, off = Math.acos(clamp(ahead, -1, 1)), half = Math.atan2(p.wide, d), seen = clamp(1 - (off - half * 0.7) / 0.3) * clamp(1.6 - Math.abs(me.tilt) * 1.2);
    p.far = d; p.near = 1 / (1 + (Math.max(0, d - 5) / 10) ** 1.7); p.gaze += (seen - p.gaze) * (1 - Math.exp(-dt * 5));
    let turn = Math.atan2(-dx, -dz) - p.face; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); p.face += turn * (1 - Math.exp(-dt * (0.25 + 0.5 * p.rise)));      // it slowly turns to whoever is there
    if (p.awake || !p.heard || p.gaze < 0.5 || d > NEAR) return; p.rise = Math.min(1, p.rise + dt / LONG * (0.45 + 0.55 * clamp((NEAR - d) / (NEAR - 9)))); if (p.rise >= 1) this.wake(p);
  }
  wake(p) {
    p.awake = true; this.ring(p.x, p.z, 1.4, 9, p); this.on('wake', p);
    if (this.places.every(q => q.awake || !q.heard)) { this.done = true; this.on('done', p); }
  }
  // asleep: a whisper, clearer near it and where one looks. Awake: always there. All awake: the track as it is, whichever way one looks
  mix() {
    const { me } = this;
    for (const p of this.places) {
      const dx = p.x - me.x, dz = p.z - me.z, right = (-Math.cos(me.look) * dx + Math.sin(me.look) * dz) / (p.far || 1), side = right * (1 - p.near) * 0.85, ear = clamp(p.near * 0.8 + p.gaze * (0.18 + 0.3 * p.near) + p.rise * 0.25);
      if (this.done) this.ears.set(p, 1, 0, 20000, 0.8); else if (p.awake) this.ears.set(p, 0.62 + 0.38 * Math.max(p.near, p.gaze), side * 0.5, 20000, 0.3); else this.ears.set(p, 0.05 + 0.75 * ear, side, 420 + 9500 * ear ** 1.2, 0.12);
    }
  }
  chord() { try { const c = this.studio.chordFor(null, this.studio.heardStep())?.chord; return c?.length ? ((c[0] % 12) + 12) % 12 : null; } catch { return null; } }
  close() { this.undo.splice(0).reverse().forEach(f => f()); this.ears.close(); }
}
