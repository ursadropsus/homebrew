// RIDE: TINY GAME's second cartridge. You race over a road made of what the TINY boxes play, and how you ride is an effect on it. Here: the road, the rules and the sound; the picture is bodies/tinygame.ride.js.
// The boxes' patterns are known ahead, so the road is too: the tune's notes are lights to collect (low = left, high = right), snares are walls and hurdles, kicks are gates, the bass and the chords make hills,
// noises stand beside the road, and TINY EFFECTS' own cuts are marked on it. Speed is energy, never tempo: the road is only stretched, so everything stays on the beat.
// A track goes through three tunes: the boxes change over one after another, each at a big gate, and a finished track opens the next one. Meanwhile the player's own parts are kept (`own`) and put back at the end.
// Everything is counted in the rack's steps. The effects are a chain of their own behind the row's last box, so neither the rack nor TINY EFFECTS' settings change.
import { TinyTune, cutAt, noteAt } from './tiny.js';
import { partsOfTune } from './tinytunes.js';

// tunes: which three it goes through; place: what stands beside the road (bodies/tinygame.ride.js); first: what one meets first; mix: how often a wall, a hurdle, a beam; turns, hills: how much the road winds and climbs. Grows at the END: how far the player is, is a number
export const TRACKS = [
  { name: 'city', place: 'city', tunes: [2, 5, 8], first: 'wall', mix: [0.55, 0.25, 0.2], turns: 1, hills: 1 },
  { name: 'canyon', place: 'canyon', tunes: [3, 7, 4], first: 'jump', mix: [0.35, 0.45, 0.2], turns: 1.7, hills: 1.8 },
  { name: 'tunnel', place: 'tunnel', tunes: [6, 1, 2], first: 'low', mix: [0.35, 0.15, 0.5], turns: 1.25, hills: 0.7 },
];
const FREE = { name: 'free ride', place: 'city', tunes: null, first: 'wall', mix: [0.45, 0.3, 0.25], turns: 1, hills: 1 };
export const trackOf = k => TRACKS[k] ?? FREE;
const BOXES = ['tinydrums', 'tinytune', 'tinybass', 'tinyfx', 'tinynoise'], CALLED = { tinydrums: 'drums', tinytune: 'tune', tinybass: 'bass', tinyfx: 'effects', tinynoise: 'noises' };

export const LANE = 1.7, EDGE = 4.4, lane = k => (k - 2) * LANE;
const REACH = 1.3, HIGH = 2.3, BACK = 14, ECHO = 14, STOP = 4, SPACE = 15, CRUSH = 10;      // BACK: how fast the craft follows the hand; the others are effects of TINY EFFECTS
const luck = (a, b) => { let h = Math.imul(a * 131 + b, 2654435761) ^ 0x9e3779b9; h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, smooth = k => k * k * (3 - 2 * k);

// the road, bar by bar, worked out from what the boxes will be playing there
export class Road {
  // own: the boxes' settings before the ride, by type; from: the bar of the rack it begins with; dur: a step in seconds; base: what the boxes play until then
  constructor(track, own, from, dur, base = null) {
    this.track = track; this.own = own; this.from = from; this.dur = dur; this.made = new Map(); this.views = new Map(); const four = 64 * dur < 5.5 ? 8 : 4, t = track.tunes;      // a stretch: once or twice round the four patterns, 6 to 14 seconds
    this.long = four; this.parts = t ? ['walls', 'walls', 'both', 'both', 'sky', 'full', 'full', 'full'] : ['walls', 'both', 'both', 'sky', 'full', 'full']; this.bars = this.parts.length * four; const at = (k, half = 0) => from + k * four + half * four / 2;
    this.plan = [...BOXES.map(type => ({ bar: -Infinity, type, n: 0, on: null, ...base?.[type] })), ...(t ? [...BOXES.map(type => ({ bar: from, type, n: t[0], on: 1 })), ...[[1, t[1], ['tinydrums']], [2, t[1], ['tinybass', 'tinynoise']], [3, t[1], ['tinytune', 'tinyfx']]].flatMap(([k, n, l]) => l.map(type => ({ bar: at(k), type, n, on: 1, gate: true }))),
      { bar: at(4), type: 'tinydrums', n: t[2], on: 0 }, { bar: at(4, 1), type: 'tinydrums', n: t[2], on: 1, gate: true }, ...[[5, ['tinybass', 'tinynoise']], [6, ['tinytune', 'tinyfx']]].flatMap(([k, l]) => l.map(type => ({ bar: at(k), type, n: t[2], on: 1, gate: true })))]
      : [{ bar: at(3), type: 'tinydrums', n: 0, on: 0 }, { bar: at(3, 1), type: 'tinydrums', n: 0, on: null, gate: true }])];
    this.swaps = []; for (const e of this.plan) if (e.gate) { const s = e.bar * 16, g = this.swaps.find(q => q.s === s); if (g) g.types.push(e.type); else this.swaps.push({ s, types: [e.type] }); }
  }
  get end() { return (this.from + this.bars) * 16; }
  // what a box plays in bar b: { n: the tune (0 = the player's own), on: null = as the player has it }
  state(type, b) { return this.plan.findLast(e => e.type === type && e.bar <= b); }
  // its settings there, to be read like a box's own; null when it is silent or not there
  view(type, b) {
    const { n, on } = this.state(type, b), own = this.own[type]; if (!own || !(on ?? own.on)) return null; const key = type + n; if (!this.views.has(key)) this.views.set(key, Object.fromEntries(Object.entries({ ...own, ...(n ? partsOfTune(n)[type] : {}) }).map(([k, v]) => [k, { base: v, value: v }]))); return this.views.get(key);
  }
  // which of the four patterns bar b plays
  turn(b) { const p = this.own.tinytune; return (this.track.tunes || p.song ? ((b % 4) + 4) % 4 : p.pat) + 1; }
  // what the ride is like there: it begins with lights only, has a stretch in the sky (without drums at first), and gets denser
  part(b) { const k = b - this.from; return k < 0 ? 'before' : k >= this.bars ? 'after' : k < 2 ? 'lights' : k === this.bars - 1 ? 'last' : this.parts[Math.floor(k / this.long)]; }
  root(b, half) { const p = this.view('tinytune', b); return p ? TinyTune.prototype.root.call({ p }, this.turn(b), half) : 0; }
  bar(b) {
    if (this.made.has(b)) return this.made.get(b); const [drums, tune, bass, fx, noise] = BOXES.map(t => this.view(t, b)), n = this.turn(b), part = this.part(b), all = [...Array(16).keys()], has = (d, i) => drums && drums[d + n].value >> i & 1;
    const out = { b, n, part, root: [this.root(b, 0), this.root(b, 1)], lights: [], walls: [], gates: all.filter(i => has('kick', i)).map(i => b * 16 + i), signs: noise ? all.filter(i => cutAt(noise, n, i)).map(i => ({ s: b * 16 + i, side: luck(b, i) < 0.5 ? -1 : 1, art: cutAt(noise, n, i) - 1 })) : [], cuts: fx ? all.filter(i => cutAt(fx, n, i)).map(i => b * 16 + i) : [] };
    this.made.set(b, out); if (this.made.size > 40) this.made.delete(this.made.keys().next().value);
    if (part === 'before' || part === 'after') return out;
    // lights: the melody, else the bass, else every other step
    const from = [tune, bass].find(q => q && all.some(i => noteAt(q, n, i))), every = from ? [1, 2, 3, 4].flatMap(m => all.map(i => noteAt(from, m, i))).filter(Boolean) : [1, 5], low = Math.min(...every), high = Math.max(low + 1, ...every);
    let last = -9, k = this.made.get(b - 1)?.lights.at(-1)?.k ?? 2;
    for (const i of all) {
      const v = from ? noteAt(from, n, i) : i % 2 ? 0 : 1 + (b + (i >> 1)) % 5, gap = i - last; if (!v || gap * this.dur < 0.17) continue;
      const want = Math.round((v - low) / (high - low) * 4), far = Math.max(1, Math.floor(gap * this.dur / 0.12)); k = clamp(want, k - far, k + far); out.lights.push({ s: b * 16 + i, k, up: 0 }); last = i;
    }
    // walls and hurdles stand on the snares. A wall never stands where the lights lead: who follows the tune gets through
    if (part === 'lights' || part === 'sky' || part === 'last') return out;
    let at = -9; const snares = all.filter(i => i % 2 === 0 && has('snare', i)); for (const i of snares.length ? snares : [8]) {
      if (i - at < 4 || (i - at) * this.dur < 0.6) continue; at = i; const s = b * 16 + i, round = [...(this.made.get(b - 1)?.lights ?? []), ...out.lights].filter(l => Math.abs(l.s - s) * this.dur < 0.5).map(l => l.k), lo = Math.min(4, ...round), hi = Math.max(0, ...round), room = part === 'full' ? 1 : 2, left = Math.min(lo, 3) - room, right = Math.max(hi, 1) + room, fits = (left >= 0 || right <= 4) && (16 - i) * this.dur >= 0.5;      // near the end of a bar the next one's lights aren't known yet
      const { first, mix: m } = this.track, r = luck(b, i + 40); let kind = part === 'walls' ? (luck(b, i + 70) < 0.75 ? first : 'wall') : r < m[0] ? 'wall' : r < m[0] + m[1] ? 'jump' : 'low'; if (kind === 'wall' && !fits) kind = part === 'walls' && first === 'wall' ? null : r < 0.5 ? 'jump' : 'low'; if (!kind) continue;
      if (kind === 'low') { out.walls.push({ s, low: true, a: 0, b: 4 }); continue; }
      if (kind === 'jump') { out.walls.push({ s, jump: true, a: 0, b: 4 }); for (const l of out.lights) if (Math.abs(l.s - s) <= 1) l.up = 1; continue; }
      out.walls.push(left < 0 || (right <= 4 && luck(b, i) < 0.5) ? { s, a: right, b: 4 } : { s, a: 0, b: left });
    }
    return out;
  }
  // everything of one kind between two steps
  *all(what, a, b) { for (let q = Math.floor(a / 16); q <= Math.floor(b / 16); q++) for (const x of this.bar(q)[what]) { const s = x.s ?? x; if (s >= a && s <= b) yield x; } }
  // how high the road is on step s (chords), and how far it has swung to the side
  hill(s) { const h = s / 8, i = Math.floor(h), at = j => { const b = Math.floor(j / 2); return (this.bar(b).root[((j % 2) + 2) % 2] * 1.5 + luck(j, 3) * 2.5) * this.track.hills; }; return mix(at(i), at(i + 1), smooth(h - i)); }
  bend(s) { return (60 * Math.sin(s / 27) + 34 * Math.sin(s / 15 + 1)) * this.track.turns; }
  lean(s) { return (60 / 27 * Math.cos(s / 27) + 34 / 15 * Math.cos(s / 15 + 1)) * this.track.turns; }
}

// the effects of the ride, behind the last box of the row: filters for energy and jumps, TINY EFFECTS' own worklet for what one runs into, drive, and the side one is on
class Chain {
  constructor(host, box) {
    this.host = host; this.box = box; const ac = this.ac = host.ac, dev = box.dev, f = type => Object.assign(ac.createBiquadFilter(), { type }), g = () => ac.createGain(); this.low = f('lowpass'); this.low.frequency.value = 20000; this.low.Q.value = -3; this.high = f('highpass'); this.high.frequency.value = 12; this.high.Q.value = -3;
    this.fx = new AudioWorkletNode(ac, 'hb-tiny-fx', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] }); this.say = m => this.fx.port.postMessage(m); this.say({ on: 1, amount: 1, rate: 1 });
    this.pre = g(); this.post = g(); this.shape = ac.createWaveShaper(); const curve = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 4; curve[i] = Math.tanh(x); } this.shape.curve = curve; this.pre.gain.value = 0.25; this.post.gain.value = 1;      // the curve covers -4..4
    this.pan = ac.createStereoPanner(); this.wet = g(); this.wet.gain.value = 0; dev.last.connect(this.low).connect(this.high).connect(this.fx).connect(this.pre).connect(this.shape).connect(this.post).connect(this.pan).connect(this.wet).connect(dev.tail);
    const t = ac.currentTime; this.fade(dev.thru.gain, 1, 0, t + 0.05, 0.08); this.fade(this.wet.gain, 0, 1, t + 0.05, 0.08);
  }
  fade(p, a, b, t, long) { p.cancelScheduledValues(t); p.setValueAtTime(a, t); p.linearRampToValueAtTime(b, t + long); }
  // energy 0..1.3 (over 1: overdrive), x -1..1 = where on the road, under: diving
  set(e, x, under) { const t = this.ac.currentTime, k = clamp(e, 0, 1), d = 1 + 1.6 * k * k + (e > 1 ? 1.2 : 0); this.low.frequency.setTargetAtTime(under ? 330 : Math.min(20000, 900 * 22 ** k), t, under || this.deep ? 0.035 : 0.12); this.deep = under; this.pre.gain.setTargetAtTime(0.25 * d, t, 0.1); this.post.gain.setTargetAtTime(1 / d ** 0.72, t, 0.1); this.pan.pan.setTargetAtTime(x * 0.28, t, 0.05); }
  key(k, on, at = 0, by = 'ride') { this.say({ k, go: on ? 1 : 0, by, at }); }
  air(up, at = this.ac.currentTime) { this.high.frequency.setTargetAtTime(up ? 420 : 12, at, up ? 0.05 : 0.006); }
  close(long) {
    if (this.over) return; this.over = true; const { ac } = this, t = ac.currentTime, { thru } = this.box.dev; for (const k of [ECHO, STOP, SPACE, CRUSH]) this.key(k, 0); this.key(ECHO, 0, 0, 'boost'); for (const p of [this.low.frequency, this.high.frequency, this.pre.gain, this.post.gain, this.pan.pan]) p.cancelScheduledValues(t);
    this.low.frequency.setTargetAtTime(20000, t, 0.04); this.high.frequency.setTargetAtTime(12, t, 0.02); this.pre.gain.setTargetAtTime(0.25, t, 0.04); this.post.gain.setTargetAtTime(1, t, 0.04); this.pan.pan.setTargetAtTime(0, t, 0.04);
    if (thru) this.fade(thru.gain, 0, 1, t + 0.02, long); this.fade(this.wet.gain, 1, 0, t + 0.02, long);
    setTimeout(() => { try { this.box.dev?.last?.disconnect(this.low); } catch {} this.wet.disconnect(); this.say('stop'); }, long * 1000 + 400);
  }
}

export class Ride {
  // seen(what, about): what the picture should show, at the moment it is heard
  constructor(host, match, seen = () => {}) {
    this.host = host; this.match = match; this.seen = seen; this.row = match.whole; this.chain = new Chain(host, this.row.at(-1)); this.x = this.goal = 0; this.v = 0; this.energy = 0.35; this.jump = null; this.over = null; this.later = []; this.halt = null; this.low = 0; this.dive = null; this.rush = false;
    this.own = {}; this.kept = this.row.map(i => [i, Object.fromEntries(Object.entries(i.p).map(([k, p]) => [k, p.base]))]); for (const [i, set] of this.kept) this.own[i.type] ??= set; this.begin();
  }
  get dur() { return 15 / this.host.tempo.value; }
  // the track that is chosen, from the next bar on
  begin() {
    const { host, match: { o } } = this, now = host.position(host.ac.currentTime), from = Math.ceil((now + 1.6 / this.dur) / 16), was = this.road; this.at = Math.min(o.at ?? 0, TRACKS.length); this.track = trackOf(this.at);
    this.road = new Road(this.track, this.own, from, this.dur, was && Object.fromEntries(BOXES.map(t => { const { n, on } = was.state(t, was.from + was.bars); return [t, { n, on }]; })));
    this.done = false; this.got = 0; this.all = 0; this.points = 0; this.streak = 0; this.best = 0; this.toldTo = now; this.result = null; this.passed = 0;
  }
  // from the rack's clock, before any box plays step s: the changes that are due in this bar
  before(s) { for (const e of this.road.plan) if (!e.done && e.bar >= this.road.from && s >= e.bar * 16) { e.done = true; this.give(e); } }
  give({ type, n, on }) {
    const parts = n ? partsOfTune(n)[type] : {}; for (const [i, own] of this.kept) { if (n && i.p.song) i.p.song.set(1, 'restore'); if (i.type !== type) continue; for (const [k, v] of Object.entries(parts)) i.p[k]?.set(v, 'restore'); i.p.on?.set(on ?? own.on, 'restore'); }
    if (type === 'tinytune' && n) for (const [i] of this.kept) i.p.major?.set(parts.major, 'restore');      // one scale for the whole row
  }
  time(s) { const { host } = this, now = host.ac.currentTime, odd = Math.round(s) % 2 && Number.isInteger(s) ? host.swing.value * this.dur * 0.66 : 0; return Math.max(now, now + (s - host.position(now)) * this.dur + odd); }
  dev(type) { const b = this.row.find(i => i.type === type && i.p.on.value); return b?.dev ?? null; }
  height(s) { const j = this.jump; if (!j || s <= j.from || s >= j.to) return 0; const u = (s - j.from) / (j.to - j.from); return 4 * u * (1 - u) * HIGH; }
  // up at once, down exactly on an eighth
  leap(pos) {
    this.under(false); if (this.jump && pos < this.jump.to) { this.again = this.jump.to - pos < 1.6; return; } this.again = false; const long = clamp(0.52 / this.dur, 2.4, 6); let to = Math.round((pos + long) / 2) * 2; if ((to - pos) * this.dur < 0.36) to += 2;
    this.jump = { from: pos, to, beat: to % 4 === 0 }; this.chain.air(true); this.chain.key(SPACE, 1); const t = this.time(to); this.chain.air(false, t); this.chain.key(SPACE, 0, t); const drums = this.dev('tinydrums'), i = ((to % 16) + 16) % 16;
    this.later.push({ s: to - 0.9, go: () => { if (drums && !(this.road.view('tinydrums', Math.floor(to / 16))?.['kick' + this.road.turn(Math.floor(to / 16))].value >> i & 1)) drums.hit(0, this.time(to), this.jump?.beat ? 1 : 0.75, this.dur); } }, { s: to, go: () => { this.seen('land', { beat: to % 4 === 0 }); if (to % 4 === 0) this.gain(0.02); if (this.again) this.leap(to); else if (this.held) this.under(true); } }); this.seen('jump', {});
  }
  // dive: as long as it is held, and long enough to be seen; in the air it waits for the landing
  under(on) {
    this.held = on; if (on && this.jump && (this.pos ?? 0) < this.jump.to) return; if (on && !this.dive) { this.dive = { from: this.pos ?? 0 }; this.seen('dive', {}); } else if (!on && this.dive) this.dive.out = true;
  }
  // boost: faster as long as there is speed to burn; every light counts double
  boost(on) { if (on === this.rush || (on && (this.energy < 0.16 || this.done))) return; this.rush = on; this.chain.key(ECHO, on, 0, 'boost'); this.seen(on ? 'boost' : 'spent', {}); }
  get times() { return 1 + (this.over ? 1 : 0) + (this.rush ? 1 : 0); }
  gain(e) { if (this.over) return; this.energy = clamp(this.energy + e, 0.06, 1); if (this.energy >= 1) { const to = Math.ceil((this.toldTo + 8) / 16) * 16 + 16; this.over = { to }; this.seen('over', {}); this.dev('tinynoise')?.hit(5, this.time(Math.ceil(this.toldTo)), 0.6); } }
  // pos: the step being heard; the picture is there too. dt in seconds
  tick(dt, pos) {
    const { road, host } = this, was = this.x; this.x += (this.goal - this.x) * (1 - Math.exp(-dt * BACK)); this.v += ((this.x - was) / Math.max(dt, 1e-3) - this.v) * (1 - Math.exp(-dt * 12)); this.pos = pos;
    if (this.dive?.out && (pos - this.dive.from) * this.dur > 0.26) this.dive = null; this.low += ((this.dive ? 1 : 0) - this.low) * (1 - Math.exp(-dt * 24));
    if (this.rush && !this.over) { this.energy = Math.max(0.06, this.energy - dt * 0.17); if (this.energy < 0.08) this.boost(false); }
    for (const w of road.swaps) if (!w.gone && pos >= w.s) { w.gone = true; this.seen('new', { ...w, names: w.types.map(t => CALLED[t]).join(' + ') }); }
    // lights are decided a hair before they are heard, so their note comes exactly on the step
    const early = host.position(host.ac.currentTime) + 0.03 / this.dur;
    for (const l of road.all('lights', this.toldTo - 1, early)) if (l.on == null && l.s <= early) {
      const h = this.height(l.s); l.on = Math.abs(this.x - lane(l.k)) < REACH && (l.up ? h > 0.9 : h < 1.7); this.all++;
      if (l.on) { this.got++; this.streak++; this.points += 10 * this.times; this.best = Math.max(this.best, this.streak); this.gain(0.012 + Math.min(0.012, this.streak * 0.0005)); this.sing(l); } else { this.streak = 0; this.gain(-0.006); }
      this.later.push({ s: l.s, go: () => { l.gone = true; this.seen(l.on ? 'light' : 'missed', l); if (l.on && this.streak && this.streak % 25 === 0) this.seen('streak', { n: this.streak }); } });
    }
    for (const w of road.all('walls', pos - 4, pos)) if (w.on == null) {
      if (w.low) { w.on = this.low > 0.5 || !!this.over; if (w.on) { this.points += 25 * this.times; this.gain(0.04); this.seen('under it', w); } else this.bump(w); continue; }
      if (w.jump) { w.on = this.height(w.s) > 0.7 || !!this.over; if (w.on) { this.points += 25 * this.times; this.gain(0.04); this.seen('over it', w); } else this.crash(w); continue; }
      const a = lane(w.a) - LANE / 2, b = lane(w.b) + LANE / 2, inside = Math.min(this.x - a, b - this.x); w.on = inside < 0.35 || !!this.over; const free = w.a === 0 ? this.x - b : a - this.x;
      if (w.on) { this.points += 15 * this.times; this.gain(0.025); if (free > -0.4 && free < 0.8) { this.points += 25; this.gain(0.025); this.seen('close', w); } } else this.clip(w, pos);
    }
    for (const l of this.later.filter(q => q.s <= pos)) l.go(); this.later = this.later.filter(q => q.s > pos);
    if (this.over && pos >= this.over.to) { this.over = null; this.energy = 0.55; this.seen('calm', {}); } this.toldTo = Math.max(this.toldTo, early);
    if (!this.done && pos >= road.end) this.finish();
    this.chain.set(this.over || this.rush ? 1.3 : this.energy, this.x / EDGE, !!this.dive);
  }
  // through the last gate: the best result is kept, the tunes on the way are the player's, and the next track is open
  finish() {
    const { match, match: { o }, points, at } = this, name = this.track.name, top = o.tops?.[name] ?? 0, tunes = this.track.tunes ?? [], fresh = tunes.filter(n => !match.has(n)), opens = at < TRACKS.length && at + 1 > (o.tracks ?? 0) && at + 1 < TRACKS.length; this.done = true; this.boost(false);
    o.tops = { ...o.tops, [name]: Math.max(top, points) }; for (const n of tunes) o.tunes = (o.tunes ?? 0) | 1 << n; if (at < TRACKS.length) { o.tracks = Math.max(o.tracks ?? 0, at + 1); if (at + 1 < TRACKS.length) o.at = at + 1; }
    this.result = { points, share: Math.round(100 * this.got / Math.max(1, this.all)), best: this.best, record: points > top, top: Math.max(top, points), fresh, next: trackOf(o.at ?? 0).name, on: (o.at ?? 0) !== at, opens }; match.changed(); this.seen('done', this.result);
  }
  // a light plays its note once more, an octave up; in overdrive also the fifth, half a step later
  sing(l) { const tune = this.dev('tinytune'); if (!tune || this.host.position(this.host.ac.currentTime) > l.s + 0.25) return; const p = this.road.view('tinytune', Math.floor(l.s / 16)); if (!p || p.major.value !== tune.p.major.value) return;      // the page was busy: better no note than a late one
    const b = Math.floor(l.s / 16), i = l.s - b * 16, n = this.road.turn(b), v = noteAt(p, n, i), d = (v ? v - 1 : this.road.root(b, i >> 3)) + 7, t = this.time(l.s); tune.note(d, t, this.dur * 0.7, 0.4, i); if (this.times > 1) tune.note(d + 4, t + this.dur / 2, this.dur * 0.4, 0.28, i); if (this.streak % 25 === 0) this.dev('tinynoise')?.hit(1, t, 0.5); }
  // into a wall: it throws you off, and the sound into an echo
  clip(w, pos) { this.streak = 0; this.gain(-0.1); this.chain.key(ECHO, 1); const to = Math.ceil(pos + 1.5); this.chain.key(ECHO, 0, this.time(to)); this.goal = w.a === 0 ? lane(w.b) + LANE : lane(w.a) - LANE; this.seen('clip', w); }
  // into a hurdle: the tape runs down, and is back on the beat
  crash(w) { this.streak = 0; this.gain(-0.2); const to = Math.ceil((w.s + 3) / 4) * 4; this.chain.key(STOP, 1); this.chain.key(STOP, 0, this.time(to)); this.halt = { to }; this.seen('crash', w); }
  // into a beam: few bits until the next beat
  bump(w) { this.streak = 0; this.gain(-0.15); this.chain.key(CRUSH, 1); this.chain.key(CRUSH, 0, this.time(Math.ceil((w.s + 3) / 4) * 4)); this.seen('bump', w); }
  step(s, t, dur) { this.chain.say({ s, t, dur }); }
  // the boxes get back what they had
  close() { this.boost(false); this.chain.close(this.dur * 4); for (const [i, own] of this.kept) for (const [k, v] of Object.entries(own)) i.p[k]?.set(v, 'restore'); }
}
