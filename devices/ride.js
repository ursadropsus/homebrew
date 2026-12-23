// RIDE: TINY GAME's second cartridge. You race over a road made of what the TINY boxes play, and how you ride is an effect on it. Here: the road, the rules and the sound; the picture is bodies/tinygame.ride.js.
// The boxes' patterns are known ahead, so the road is too: the tune's notes are lights to collect (low = left, high = right), snares are walls and hurdles, kicks are gates, the bass and the chords make hills,
// noises stand beside the road, and TINY EFFECTS' own cuts are marked on it. Speed is energy, never tempo: the road is only stretched, so everything stays on the beat.
// Everything is counted in the rack's steps. The effects are a chain of their own behind the row's last box, so neither the rack nor TINY EFFECTS' settings change.
import { cutAt, noteAt } from './tiny.js';

export const LANE = 1.7, EDGE = 4.4, lane = k => (k - 2) * LANE;
const REACH = 1.3, HIGH = 2.3, BACK = 14, ECHO = 14, STOP = 4, SPACE = 15;      // BACK: how fast the craft follows the hand; the others are effects of TINY EFFECTS
const luck = (a, b) => { let h = Math.imul(a * 131 + b, 2654435761) ^ 0x9e3779b9; h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, smooth = k => k * k * (3 - 2 * k);

// the road, bar by bar, worked out from the boxes when it is first looked at
export class Road {
  // from: the bar of the rack the ride begins with; bars: how long it is; dur: a step in seconds
  constructor(row, from, bars, dur) { const box = t => row.find(i => i.type === t && i.p.on.value); this.box = { drums: box('tinydrums'), tune: box('tinytune'), bass: box('tinybass'), noise: box('tinynoise'), fx: box('tinyfx') }; this.any = row[0]; this.from = from; this.bars = bars; this.dur = dur; this.made = new Map(); }
  get end() { return (this.from + this.bars) * 16; }
  // which of the four patterns bar b plays
  turn(b) { const p = this.any.p; return (p.song.value ? ((b % 4) + 4) % 4 : p.pat.value) + 1; }
  // what the ride is like there: it begins with lights only, has a stretch in the sky in the middle, and gets denser
  part(b) { const f = (b - this.from) / this.bars; return b < this.from ? 'before' : f >= 1 ? 'after' : f < 0.125 ? 'lights' : f < 0.3 ? 'walls' : f < 0.5 ? 'both' : f < 0.625 ? 'sky' : b === this.from + this.bars - 1 ? 'last' : 'full'; }
  root(b, half) { const t = this.box.tune; return t?.dev?.root(this.turn(b), half) ?? 0; }
  bar(b) {
    if (this.made.has(b)) return this.made.get(b); const { drums, tune, bass, noise, fx } = this.box, n = this.turn(b), part = this.part(b), all = [...Array(16).keys()], has = (d, i) => drums && drums.p[d + n].value >> i & 1;
    const out = { b, n, part, root: [this.root(b, 0), this.root(b, 1)], lights: [], walls: [], gates: all.filter(i => has('kick', i)).map(i => b * 16 + i), signs: noise ? all.filter(i => cutAt(noise.p, n, i)).map(i => ({ s: b * 16 + i, side: luck(b, i) < 0.5 ? -1 : 1, art: cutAt(noise.p, n, i) - 1 })) : [], cuts: fx ? all.filter(i => cutAt(fx.p, n, i)).map(i => b * 16 + i) : [] };
    this.made.set(b, out); if (this.made.size > 40) this.made.delete(this.made.keys().next().value);
    if (part === 'before' || part === 'after') return out;
    // lights: the melody, else the bass, else every other step
    const from = [tune, bass].find(q => q && all.some(i => noteAt(q.p, n, i))), every = from ? [1, 2, 3, 4].flatMap(m => all.map(i => noteAt(from.p, m, i))).filter(Boolean) : [1, 5], low = Math.min(...every), high = Math.max(low + 1, ...every);
    let last = -9, k = this.made.get(b - 1)?.lights.at(-1)?.k ?? 2;
    for (const i of all) {
      const v = from ? noteAt(from.p, n, i) : i % 2 ? 0 : 1 + (b + (i >> 1)) % 5, gap = i - last; if (!v || gap * this.dur < 0.17) continue;
      const want = Math.round((v - low) / (high - low) * 4), far = Math.max(1, Math.floor(gap * this.dur / 0.12)); k = clamp(want, k - far, k + far); out.lights.push({ s: b * 16 + i, k, up: 0 }); last = i;
    }
    // walls and hurdles stand on the snares. A wall never stands where the lights lead: who follows the tune gets through
    if (part === 'lights' || part === 'sky' || part === 'last') return out;
    let at = -9; const snares = all.filter(i => i % 2 === 0 && has('snare', i)); for (const i of snares.length ? snares : [8]) {
      if (i - at < 4 || (i - at) * this.dur < 0.6) continue; at = i; const s = b * 16 + i, round = out.lights.filter(l => Math.abs(l.s - s) * this.dur < 0.5).map(l => l.k), lo = Math.min(4, ...round), hi = Math.max(0, ...round), room = part === 'full' ? 1 : 2, left = Math.min(lo, 3) - room, right = Math.max(hi, 1) + room, fits = left >= 0 || right <= 4;
      const jump = part !== 'walls' && (!fits || luck(b, i + 40) < (part === 'full' ? 0.5 : 0.4)); if (!jump && !fits) continue;
      if (jump) { out.walls.push({ s, jump: true, a: 0, b: 4 }); for (const l of out.lights) if (Math.abs(l.s - s) <= 1) l.up = 1; continue; }
      out.walls.push(left < 0 || (right <= 4 && luck(b, i) < 0.5) ? { s, a: right, b: 4 } : { s, a: 0, b: left });
    }
    return out;
  }
  // everything of one kind between two steps
  *all(what, a, b) { for (let q = Math.floor(a / 16); q <= Math.floor(b / 16); q++) for (const x of this.bar(q)[what]) { const s = x.s ?? x; if (s >= a && s <= b) yield x; } }
  // how high the road is on step s (chords), and how far it has swung to the side
  hill(s) { const h = s / 8, i = Math.floor(h), at = j => { const b = Math.floor(j / 2); return this.bar(b).root[((j % 2) + 2) % 2] * 1.5 + luck(j, 3) * 2.5; }; return mix(at(i), at(i + 1), smooth(h - i)); }
  bend(s) { return 60 * Math.sin(s / 27) + 34 * Math.sin(s / 15 + 1); }
  lean(s) { return 60 / 27 * Math.cos(s / 27) + 34 / 15 * Math.cos(s / 15 + 1); }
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
  // energy 0..1.3 (over 1: overdrive), x -1..1 = where on the road
  set(e, x) { const t = this.ac.currentTime, k = clamp(e, 0, 1), d = 1 + 1.6 * k * k + (e > 1 ? 1.2 : 0); this.low.frequency.setTargetAtTime(Math.min(20000, 900 * 22 ** k), t, 0.12); this.pre.gain.setTargetAtTime(0.25 * d, t, 0.1); this.post.gain.setTargetAtTime(1 / d ** 0.72, t, 0.1); this.pan.pan.setTargetAtTime(x * 0.28, t, 0.05); }
  key(k, on, at = 0) { this.say({ k, go: on ? 1 : 0, by: 'ride', at }); }
  air(up, at = this.ac.currentTime) { this.high.frequency.setTargetAtTime(up ? 420 : 12, at, up ? 0.05 : 0.006); }
  close(long) {
    if (this.over) return; this.over = true; const { ac } = this, t = ac.currentTime, { thru } = this.box.dev; for (const k of [ECHO, STOP, SPACE]) this.key(k, 0); for (const p of [this.low.frequency, this.high.frequency, this.pre.gain, this.post.gain, this.pan.pan]) p.cancelScheduledValues(t);
    this.low.frequency.setTargetAtTime(20000, t, 0.04); this.high.frequency.setTargetAtTime(12, t, 0.02); this.pre.gain.setTargetAtTime(0.25, t, 0.04); this.post.gain.setTargetAtTime(1, t, 0.04); this.pan.pan.setTargetAtTime(0, t, 0.04);
    if (thru) this.fade(thru.gain, 0, 1, t + 0.02, long); this.fade(this.wet.gain, 1, 0, t + 0.02, long);
    setTimeout(() => { try { this.box.dev?.last?.disconnect(this.low); } catch {} this.wet.disconnect(); this.say('stop'); }, long * 1000 + 400);
  }
}

export class Ride {
  // seen(what, about): what the picture should show, at the moment it is heard
  constructor(host, match, seen = () => {}) {
    this.host = host; this.match = match; this.seen = seen; this.row = match.whole; this.chain = new Chain(host, this.row.at(-1)); this.x = this.goal = 0; this.v = 0; this.energy = 0.35; this.jump = null; this.over = null; this.later = []; this.halt = null; this.begin();
  }
  get dur() { return 15 / this.host.tempo.value; }
  // about a minute, in whole rounds of the four patterns
  begin() {
    const { host } = this, now = host.position(host.ac.currentTime), from = Math.ceil((now + 1.6 / this.dur) / 16), bars = clamp(Math.round(68 / (16 * this.dur) / 4) * 4, 16, 48);
    this.road = new Road(this.row, from, bars, this.dur); this.done = false; this.got = 0; this.all = 0; this.streak = 0; this.best = 0; this.seenTo = this.toldTo = now; this.result = null;
  }
  time(s) { const { host } = this, now = host.ac.currentTime, odd = Math.round(s) % 2 && Number.isInteger(s) ? host.swing.value * this.dur * 0.66 : 0; return Math.max(now, now + (s - host.position(now)) * this.dur + odd); }
  dev(type) { const b = this.row.find(i => i.type === type && i.p.on.value); return b?.dev ?? null; }
  height(s) { const j = this.jump; if (!j || s <= j.from || s >= j.to) return 0; const u = (s - j.from) / (j.to - j.from); return 4 * u * (1 - u) * HIGH; }
  // up at once, down exactly on an eighth
  leap(pos) {
    if (this.jump && pos < this.jump.to) { this.again = this.jump.to - pos < 1.6; return; } this.again = false; const long = clamp(0.52 / this.dur, 2.4, 6); let to = Math.round((pos + long) / 2) * 2; if ((to - pos) * this.dur < 0.36) to += 2;
    this.jump = { from: pos, to, beat: to % 4 === 0 }; this.chain.air(true); this.chain.key(SPACE, 1); const t = this.time(to); this.chain.air(false, t); this.chain.key(SPACE, 0, t); const drums = this.dev('tinydrums'), i = ((to % 16) + 16) % 16;
    this.later.push({ s: to - 0.9, go: () => { if (drums && !(drums.p['kick' + this.road.turn(Math.floor(to / 16))].value >> i & 1)) drums.hit(0, this.time(to), this.jump?.beat ? 1 : 0.75, this.dur); } }, { s: to, go: () => { this.seen('land', { beat: to % 4 === 0 }); if (to % 4 === 0) this.gain(0.02); if (this.again) this.leap(to); } }); this.seen('jump', {});
  }
  gain(e) { if (this.over) return; this.energy = clamp(this.energy + e, 0.06, 1); if (this.energy >= 1) { const to = Math.ceil((this.toldTo + 8) / 16) * 16 + 16; this.over = { to }; this.seen('over', {}); this.dev('tinynoise')?.hit(5, this.time(Math.ceil(this.toldTo)), 0.6); } }
  // pos: the step being heard; the picture is there too. dt in seconds
  tick(dt, pos) {
    const { road, host } = this, was = this.x; this.x += (this.goal - this.x) * (1 - Math.exp(-dt * BACK)); this.v += ((this.x - was) / Math.max(dt, 1e-3) - this.v) * (1 - Math.exp(-dt * 12)); this.pos = pos;
    // lights are decided a hair before they are heard, so their note comes exactly on the step
    const early = host.position(host.ac.currentTime) + 0.03 / this.dur;
    for (const l of road.all('lights', this.toldTo - 1, early)) if (l.on == null && l.s <= early) {
      const h = this.height(l.s); l.on = Math.abs(this.x - lane(l.k)) < REACH && (l.up ? h > 0.9 : h < 1.7); this.all++;
      if (l.on) { this.got++; this.streak++; this.best = Math.max(this.best, this.streak); this.gain(0.012 + Math.min(0.012, this.streak * 0.0005)); this.sing(l); } else { this.streak = 0; this.gain(-0.006); }
      this.later.push({ s: l.s, go: () => { l.gone = true; this.seen(l.on ? 'light' : 'missed', l); if (l.on && this.streak && this.streak % 25 === 0) this.seen('streak', { n: this.streak }); } });
    }
    for (const w of road.all('walls', pos - 4, pos)) if (w.on == null) {
      if (w.jump) { w.on = this.height(w.s) > 0.7 || !!this.over; if (w.on) { this.gain(0.04); this.seen('over it', w); } else this.crash(w); continue; }
      const a = lane(w.a) - LANE / 2, b = lane(w.b) + LANE / 2, inside = Math.min(this.x - a, b - this.x); w.on = inside < 0.35 || !!this.over; const free = w.a === 0 ? this.x - b : a - this.x;
      if (w.on) { this.gain(0.025); if (free > -0.4 && free < 0.8) { this.gain(0.025); this.seen('close', w); } } else this.clip(w, pos);
    }
    for (const l of this.later.filter(q => q.s <= pos)) l.go(); this.later = this.later.filter(q => q.s > pos);
    if (this.over && pos >= this.over.to) { this.over = null; this.energy = 0.55; this.seen('calm', {}); } this.toldTo = Math.max(this.toldTo, early);
    if (!this.done && pos >= road.end) { this.done = true; const share = Math.round(100 * this.got / Math.max(1, this.all)), o = this.match.o, best = share > (o.ride ?? 0); if (best) { o.ride = share; this.match.changed(); } this.result = { share, best: this.best, record: best, top: o.ride ?? share }; this.seen('done', this.result); }
    this.chain.set(this.over ? 1.3 : this.energy, this.x / EDGE);
  }
  // a light plays its note once more, an octave up; in overdrive also the fifth, half a step later
  sing(l) { const tune = this.dev('tinytune'); if (!tune || this.host.position(this.host.ac.currentTime) > l.s + 0.25) return;      // the page was busy: better no note than a late one
    const b = Math.floor(l.s / 16), i = l.s - b * 16, n = this.road.turn(b), v = noteAt(tune.p, n, i), d = (v ? v - 1 : tune.root(n, i >> 3)) + 7, t = this.time(l.s); tune.note(d, t, this.dur * 0.7, 0.4, i); if (this.over) tune.note(d + 4, t + this.dur / 2, this.dur * 0.4, 0.28, i); if (this.streak % 25 === 0) this.dev('tinynoise')?.hit(1, t, 0.5); }
  // into a wall: it throws you off, and the sound into an echo
  clip(w, pos) { this.streak = 0; this.gain(-0.1); this.chain.key(ECHO, 1); const to = Math.ceil(pos + 1.5); this.chain.key(ECHO, 0, this.time(to)); this.goal = w.a === 0 ? lane(w.b) + LANE : lane(w.a) - LANE; this.seen('clip', w); }
  // into a hurdle: the tape runs down, and is back on the beat
  crash(w) { this.streak = 0; this.gain(-0.2); const to = Math.ceil((w.s + 3) / 4) * 4; this.chain.key(STOP, 1); this.chain.key(STOP, 0, this.time(to)); this.halt = { to }; this.seen('crash', w); }
  step(s, t, dur) { this.chain.say({ s, t, dur }); }
  close() { this.chain.close(this.dur * 4); }
}
