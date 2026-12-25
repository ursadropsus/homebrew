// TRACK WORLD: the rack's own track as a place to walk about in (the picture and the hands: bodies/world.view.js, the panel: bodies/world.js).
// Every sound stands somewhere as a tower and is asleep: quiet, dull, and from its own direction. Climb it and it wakes; with all awake the whole track plays.
// What the tower gives to climb is the sound itself. notes: each pitch owns some of the steps round it, there only while (and a little after) that pitch sounds;
// beat: pads that throw whoever stands on them at each kick; lift: a drone carries you up by itself.
// No settings, and nothing of the rack is changed: distance is heard through nodes spliced into the cables (`Ears`), taken out again by close().
// No DOM here. World.tick(dt, hands) is the whole game, so it can be run without a picture.
import { Device } from '../kit/device.js';

export class TrackWorld extends Device {
  static type = 'world';
  static family = 'tool';
  static params() { return []; }
}

export const STEPS = 10, RISE = 1.15, ROUND = 4.4, STEP = 1.15, CORE = 2, CROWN = 2.8, TOP = STEPS * RISE + 1.1;
const PADS = 4, PAD = 1.7, PADRISE = 3.4, PADROUND = 5, THROW = 12.4, APART = 36, CLEAR = 24;
const WALK = 6.5, RUN = 10, JUMP = 7.6, FALL = 18, GLIDE = 2.3, BODY = 0.35;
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
  // on(what, place): 'wake', 'done', 'throw', 'land'
  constructor(studio, places, { on = () => {}, calm = false } = {}) {
    Object.assign(this, { studio, places, on, calm, time: 0, rings: [], queue: [], tone: null, done: false });
    this.edge = Math.max(46, ...places.map(p => Math.hypot(p.x, p.z) + 26));
    places.forEach((p, i) => Object.assign(p, { i, y: this.hill(p.x, p.z), turn: Math.atan2(-p.z, -p.x), awake: false, glow: 0, level: 0, heard: false, pitches: new Map(), last: -99, kick: -99, kicks: -99, floor: 0, note: null }));
    for (const p of places) p.steps = this.stepsOf(p);
    const near = [...places].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0], look = near ? Math.atan2(near.x, near.z) : 0;
    this.me = { x: 0, y: this.ground(0, 0), z: 0, vx: 0, vy: 0, vz: 0, look, tilt: 0.06, on: null, air: 0, want: 9, glide: false };
    this.ears = new Ears(studio, places); this.listen();
  }
  get awake() { return this.places.filter(p => p.awake).length; }
  get count() { return this.places.filter(p => p.heard || p.awake).length; }

  // ---------- the land ----------
  hill(x, z) { return Math.sin(x * 0.045 + 1) * Math.cos(z * 0.038) * 1.3 + Math.sin(x * 0.11 + z * 0.07) * 0.35; }
  wave(x, z) { if (this.calm) return 0; let h = 0; for (const r of this.rings) { const a = this.time - r.at; if (a > 0 && a < 3) { const d = (Math.hypot(x - r.x, z - r.z) - a * 22) / 2.6; h += Math.exp(-d * d - a * 1.3) * r.k * 0.55; } } return h; }
  ground(x, z) { return this.hill(x, z) + this.wave(x, z); }
  stepsOf(p) {
    const at = (a, r, y, w, i) => ({ p, i, a, x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, y: p.y + y, r: w, until: -1, lit: 0, own: null });
    if (p.kind === 'beat') return Array.from({ length: PADS }, (_, i) => at(p.turn + i * 1.2, PADROUND, 0.35 + i * PADRISE, PAD, i));
    if (p.kind === 'lift') return [at(p.turn, ROUND, 0.3, 1.8, 0)];
    return Array.from({ length: STEPS }, (_, i) => at(p.turn + i * 0.62, ROUND, (i + 1) * RISE, STEP, i));
  }
  solid(s) { return s.p.awake || s.p.kind !== 'notes' || this.time < s.until; }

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
    // level: 0..1 against the loudest it has been lately, so a quiet rack's towers move as much as a loud one's
    p.peak = Math.max(rms, 0.002, (p.peak ?? 0) * Math.exp(-dt * 0.04)); const q = rms / p.peak; p.level += (q - p.level) * (1 - Math.exp(-dt * (q > p.level ? 30 : 6))); p.floor += (rms - p.floor) * (1 - Math.exp(-dt * 5)); if (rms > 0.0008) p.heard = true;
    if (up && this.time - (p.rose ?? -9) > 0.14) { p.rose = this.time; if (this.time - p.read > 3 || p.read == null) p.kind === 'beat' ? this.hit(p, 'any') : this.sounded(p, this.pitchIn(p)); }
  }
  pitchIn(p) {
    p.tap.getFloatFrequencyData(p.bins); const per = this.studio.ac.sampleRate / p.tap.fftSize; let best = -1e9, hz = 220;
    for (let i = Math.ceil(70 / per); i < 1800 / per; i++) { const v = p.bins[i] - 4 * Math.log2(i * per / 200); if (v > best) { best = v; hz = i * per; } } return hz;
  }
  hit(p, track) {
    if (track === 'kick') p.kicks = this.time; else if (this.time - p.kicks < 4) return;      // with a kick, only the kick throws
    if (this.time - p.kick < 0.4) return; p.kick = this.time; this.ring(p, 1); for (const s of p.steps) s.lit = 1;
    const { me } = this; if (me.on?.p === p && me.on.r === PAD) { me.vy = THROW; me.on = null; me.air = 1; me.thrown = true; this.on('throw', p); }
  }
  ring(p, k) { this.rings.unshift({ x: p.x, z: p.z, p, at: this.time, k }); this.rings.length = Math.min(this.rings.length, 12); }
  sounded(p, hz) {
    const n = Math.round(69 + 12 * Math.log2(hz / 440)), had = p.pitches.get(n);
    if (this.time - p.last > 0.25) this.ring(p, 0.28); p.last = this.time; p.note = n; this.tone = n % 12;
    p.pitches.set(n, { last: this.time }); for (const [k, v] of p.pitches) if (this.time - v.last > 14) p.pitches.delete(k);
    if (p.kind !== 'notes') return; this.share(p, !had);
    // a pitch without steps of its own (a tune with many) lights those of the nearest that has some. They stay until it is likely to come again
    const near = p.steps.reduce((m, q) => (q.own != null && Math.abs(q.own - n) < Math.abs(m - n) ? q.own : m), 1e3);
    for (const q of p.steps) if (q.own === near) { const wait = this.time - (q.last ?? this.time - 3); if (wait > 0.3) q.gap = (q.gap ?? 3) + (Math.min(wait, 12) - (q.gap ?? 3)) * 0.4; q.last = this.time; q.hold = clamp((q.gap ?? 3) * 0.9 + 0.9, 2.4, 10); q.until = Math.max(q.until, this.time + q.hold); q.lit = 1; }
  }
  // which pitch has which steps: low to high, again and again up the tower. While somebody is climbing only steps whose pitch is gone change hands
  share(p, fresh) {
    const live = [...p.pitches.keys()].sort((a, b) => p.pitches.get(b).last - p.pitches.get(a).last).slice(0, 5).sort((a, b) => a - b), { me } = this, busy = Math.hypot(me.x - p.x, me.z - p.z) < 8 && me.y > p.y + 0.9;
    p.steps.forEach((s, i) => { const gone = !p.pitches.has(s.own); if (gone || (fresh && !busy)) s.own = live[i % live.length]; });
  }

  // ---------- a moment ----------
  // hands: { x, z (-1..1: right, forward), jump (held), run }
  tick(dt, hands) {
    const { ac } = this.studio; this.time += dt; const now = ac.currentTime - (ac.outputLatency || 0);
    this.queue = this.queue.filter(e => { if (e.t > now) return true; if (now - e.t < 0.5) { e.p.read = this.time; if (e.hit) { if (e.p.kind === 'beat') this.hit(e.p, e.hit); } else this.sounded(e.p, e.hz); } return false; });
    for (const p of this.places) this.live(p, dt);
    for (let left = Math.min(dt, 0.1); left > 1e-5; left -= 1 / 120) this.move(Math.min(left, 1 / 120), hands);
    this.mix(); const c = this.chord(); if (c != null) this.tone = c;
  }
  live(p, dt) {
    this.hear(p, dt); p.glow += ((p.awake ? 1 : 0) - p.glow) * (1 - Math.exp(-dt * 1.4));
    // something sustained or unreadable that should have steps: they come by themselves, one after the other
    if (p.kind === 'notes' && !p.awake && p.heard && p.level > 0.05 && this.time - p.last > 6) { const i = Math.floor(this.time / 0.8) % (STEPS + 2); if (p.steps[i] && p.auto !== i) { p.steps[i].until = this.time + 2.8; p.steps[i].hold = 2.8; p.steps[i].lit = 1; } p.auto = i; }
    for (const s of p.steps) s.lit *= Math.exp(-dt * 3);
    if (p.kind === 'lift') {      // up, a rest, down, a rest: once round the tower on the way
      const s = p.steps[0], q = (this.time / 20 + p.i * 0.37) % 1, k = clamp(q < 0.5 ? (q - 0.08) / 0.34 : (0.92 - q) / 0.34), e = k * k * (3 - 2 * k), a = p.turn + e * Math.PI * 2, x = p.x + Math.cos(a) * ROUND, z = p.z + Math.sin(a) * ROUND, y = p.y + 0.3 + e * (TOP - 0.5), { me } = this;
      if (me.on === s) { me.x += x - s.x; me.z += z - s.z; me.y = y; } Object.assign(s, { x, y, z, a, lit: 0.3 + p.level * 0.5 });
    }
  }
  move(dt, h) {
    const { me } = this, speed = h.run ? RUN : WALK, len = Math.max(1, Math.hypot(h.x, h.z)), sn = Math.sin(me.look), cs = Math.cos(me.look), tx = (sn * h.z - cs * h.x) / len * speed, tz = (cs * h.z + sn * h.x) / len * speed, k = 1 - Math.exp(-dt * (me.on ? 14 : 5));
    me.vx += (tx - me.vx) * k; me.vz += (tz - me.vz) * k; me.want = h.jump && !me.held ? 0 : me.want + dt; me.held = h.jump; me.air = me.on ? 0 : me.air + dt;
    if (me.on && me.on !== true && me.on.i != null && !this.solid(me.on)) me.on = null;      // the note is over
    if (me.want < 0.13 && (me.on || me.air < 0.12) && !me.thrown) { me.vy = JUMP; me.on = null; me.air = 1; me.want = 9; }
    if (!me.on) { me.vy -= FALL * dt; me.glide = h.jump && me.vy < -GLIDE; if (me.glide) me.vy += (-GLIDE - me.vy) * (1 - Math.exp(-dt * 9)); } else me.glide = false;
    const was = me.y; me.x += me.vx * dt; me.z += me.vz * dt; if (!me.on) me.y += me.vy * dt;
    const r = Math.hypot(me.x, me.z), far = this.edge - 2; if (r > far) { me.x *= far / r; me.z *= far / r; }
    let floor = this.ground(me.x, me.z), on = true;
    for (const p of this.places) {
      const dx = me.x - p.x, dz = me.z - p.z, d = Math.hypot(dx, dz), top = p.y + TOP; if (d > 9) continue;
      if (d < CORE + BODY && me.y < top - 0.3) { const o = (CORE + BODY) / (d || 1); me.x = p.x + dx * o; me.z = p.z + dz * o; }
      const lands = (x, z, y, w, s) => { if (Math.hypot(me.x - x, me.z - z) < w + 0.2 && was >= y - 0.12 && me.y <= y + 0.02 && me.vy <= 0.01 && y > floor) { floor = y; on = s; } };
      for (const s of p.steps) if (this.solid(s)) lands(s.x, s.z, s.y, s.r, s); lands(p.x, p.z, top, CROWN, { p, crown: true });
    }
    if (me.vy <= 0.01 && (me.y <= floor + 0.001 || (me.on === true && on === true && me.y - floor < 0.35))) {
      const hard = -me.vy; if (!me.on && hard > 4) this.on('land', null, hard); me.y = floor; me.vy = 0; me.on = on === true ? true : on.crown && me.on?.crown && me.on.p === on.p ? me.on : on; me.thrown = false; if (on.crown) this.wake(on.p);
    } else me.on = null;
  }
  wake(p) {
    if (p.awake) return; p.awake = p.heard = true; this.ring(p, 1.6); this.on('wake', p);
    if (this.places.every(q => q.awake || !q.heard)) { this.done = true; this.on('done', p); }
  }
  // the ones asleep: only near them really there. The ones awake: always there. All of them: the track as it is, whichever way one looks
  mix() {
    const { me } = this;
    for (const p of this.places) {
      const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz), near = 1 / (1 + (Math.max(0, d - 4) / 9) ** 1.7), right = (-Math.cos(me.look) * dx + Math.sin(me.look) * dz) / (d || 1), side = right * (1 - near) * (p.awake ? 0.45 : 0.85);
      if (this.done) this.ears.set(p, 1, 0, 20000, 0.8); else if (p.awake) this.ears.set(p, 0.6 + 0.4 * near, side, 20000, 0.3); else this.ears.set(p, 0.05 + 0.75 * near, side, 500 + 9000 * near ** 0.8);
    }
  }
  chord() { try { const c = this.studio.chordFor(null, this.studio.heardStep())?.chord; return c?.length ? ((c[0] % 12) + 12) % 12 : null; } catch { return null; } }
  close() { this.undo.splice(0).reverse().forEach(f => f()); this.ears.close(); }
}
