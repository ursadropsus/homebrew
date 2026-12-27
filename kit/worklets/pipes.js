// BAGPIPES' sound: two pipers, each with a chanter and drones on one bag. Every pipe is a reed's pulse, all overtones locked together, through the resonances of its bore (`bore`): one round of it is
// written down as a table (`Shelf`), at the pitch it is played at, because a bore stays where it is while the pitch moves. Three kinds (KINDS), all picked by the author from sketches made with these
// numbers (2026-12-28): after a change compare them again (lab/pipes.js).
// Messages: { set: { kind, bag, drone, always, vib, bend, tone, room } } · { home: Hz (the drones' key) } · { on: { v (piper 0 or 1), hz, at, loud, graces: [Hz...], slide, trill (ratio) } } · { off: { v, at } } · 'hush' · 'stop'
// It reports about 30 times a second: { hz: [a, b], amp: [a, b], drones: [a, b], bag, taps: [a, b] (notes and graces so far) }
import { Hall, Hiss } from './space.js';
const TAU = Math.PI * 2, SIZE = 4096, dt = 1 / sampleRate, ease = s => 1 - Math.exp(-dt / s), clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v)), smooth = p => p * p * (3 - 2 * p);
const HDRONE = { peaks: [[480, .6, 5], [1300, .5, 4], [2400, .4, 3]], tilt: 4.8, low: 2, even: .72, noise: .03 }, UDRONE = { peaks: [[330, .7, 5], [900, .5, 3]], tilt: 7, low: 1, even: .8, noise: .025 }, GDRONE = { peaks: [[260, .8, 6], [1000, .4, 5], [2100, .4, 3]], tilt: 5, low: 2, even: .6, noise: .04 };
// reed: [resonances: Hz, how wide (octaves), dB], dB an octave falling above 500 Hz, falling below 700. drones: [part of the tonic, how loud]
const KINDS = [
  { reed: { peaks: [[1500, .75, 9], [3100, .4, 5]], tilt: 4, low: 9, even: 1, noise: .035 }, amp: [.8, .66], drone: HDRONE, drones: [[1 / 2, .23], [1.0011 / 2, .22], [1 / 4, .33]], more: .8, grace: .036, glide: .002, dip: .45, vib: [5.2, .006], slide: .09, stay: .09, room: [1.7, 6500, .22] },
  { reed: { peaks: [[850, .8, 7], [2300, .4, 5]], tilt: 6.2, low: 3, even: 1, noise: .05 }, amp: [.72, .52], drone: UDRONE, drones: [[1 / 4, .34], [1 / 2, .22], [1, .09]], more: .7, grace: .04, glide: .006, dip: .35, vib: [5, .009], slide: .11, stay: .015, room: [2.6, 5500, .34] },
  { reed: { peaks: [[1150, .45, 11], [2700, .35, 8]], tilt: 4.5, low: 7, even: 1, noise: .06 }, amp: [.72, .55], drone: GDRONE, drones: [[1 / 4, .52]], more: .7, grace: .032, glide: .0035, dip: .4, vib: [6.2, .017], slide: .09, stay: .07, room: [1.3, 6500, .2] },
];
const PUFF = Float32Array.from({ length: 513 }, (_, i) => .35 + .65 * Math.max(0, Math.cos(TAU * i / 512)) ** 3), OUT = .3, PLACE = [[-.15, -.45], [.4, .6]], OWN = [1, 1.0012], PAN = PLACE.map(q => q.map(s => { const g = (s + 1) * Math.PI / 4, d = Math.round(Math.abs(s) * .0004 * sampleRate); return { l: Math.cos(g), r: Math.sin(g), dl: s > 0 ? d : 0, dr: s < 0 ? d : 0 }; }));      // how loud; where chanter and drones of each piper stand; the second one is a hair sharp
const bore = (f, r) => { let db = -r.tilt * Math.max(0, Math.log2(f / 500)) - r.low * Math.max(0, Math.log2(700 / f)); for (const [hz, wide, up] of r.peaks) db += up * Math.exp(-((Math.log2(f / hz) / wide) ** 2)); return 10 ** (db / 20); };

// a line that wanders, about -1..1
class Wander {
  constructor(hz, n = 1) { this.step = hz * n / sampleRate; this.t = Math.random(); this.a = this.dice(); this.b = this.dice(); }
  dice() { return (Math.random() + Math.random() + Math.random() - 1.5) * 1.2; }
  next() { if ((this.t += this.step) >= 1) { this.t -= 1; this.a = this.b; this.b = this.dice(); } return this.a + (this.b - this.a) * smooth(this.t); }
}
// the tables: one round of a pipe at a pitch, and two of how its overtones waver against each other
class Shelf {
  constructor() { this.kept = new Map(); }
  get(kind, drone, hz) {
    const step = Math.round(24 * Math.log2(hz / 55)), key = `${kind}${drone ? 'd' : 'c'}${step}`, old = this.kept.get(key); if (old) return old;
    const f = 55 * 2 ** (step / 24), r = drone ? KINDS[kind].drone : KINDS[kind].reed, a = new Float32Array(SIZE + 1), b = new Float32Array(SIZE + 1), c = new Float32Array(SIZE + 1); let sum = 0;
    for (let k = 1; k < 150 && k * f < 19000; k++) {
      const g = bore(k * f, r) * (k % 2 ? 1 : r.even) / k ** .25 * clamp((19000 - k * f) / 3000), q = .05 * (Math.random() + Math.random() + Math.random() - 1.5) * 2, w = .05 * (Math.random() + Math.random() + Math.random() - 1.5) * 2, turn = 2 * Math.cos(TAU * k / SIZE), p = .35 * k ** 1.1;
      let y1 = g * Math.cos(p - TAU * k / SIZE), y2 = g * Math.cos(p - 2 * TAU * k / SIZE); sum += g * g / 2; for (let i = 0; i <= SIZE; i++) { const y = turn * y1 - y2; y2 = y1; y1 = y; a[i] += y; b[i] += y * q; c[i] += y * w; }
    }
    const n = 1 / Math.sqrt(sum); for (let i = 0; i <= SIZE; i++) { a[i] *= n; b[i] *= n; c[i] *= n; } const t = { a, b, c }; if (this.kept.size > 160) this.kept.delete(this.kept.keys().next().value); this.kept.set(key, t); return t;
  }
}
class Pipe {
  constructor() { this.ph = Math.random(); this.was = this.is = null; this.mix = 1; this.w1 = new Wander(9, 32); this.w2 = new Wander(9, 32); this.j1 = new Wander(14, 32); this.j2 = new Wander(60, 32); this.a = this.b = this.j = 0; this.near = 0; }
  take(t) { if (t !== this.is) { this.was = this.is ?? t; this.is = t; this.mix = 0; } }
  slow() { this.a = this.w1.next(); this.b = this.w2.next(); this.j = 1 + .0006 * this.j1.next() + .0004 * this.j2.next(); }      // every 32nd time
  run(hz) {
    this.ph += hz * this.j * dt; this.ph -= Math.floor(this.ph); const x = this.ph * SIZE, i = x | 0, f = x - i, at = t => (t.a[i] + (t.a[i + 1] - t.a[i]) * f) + this.a * t.b[i] + this.b * t.c[i];
    if (this.mix < 1) { this.mix = Math.min(1, this.mix + dt / .003); return at(this.was) * (1 - this.mix) + at(this.is) * this.mix; } return at(this.is);
  }
  // how open the reed is: its hiss comes in puffs
  open() { return PUFF[this.ph * 512 | 0]; }
}
class Piper {
  constructor(v) { this.v = v; this.reed = new Pipe(); this.drones = [0, 1, 2].map(() => ({ pipe: new Pipe(), p: 0, t: null })); this.clear(); this.hiss = new Hiss(1200, 7000); this.hum = new Hiss(1200, 7000); this.sway = [new Wander(1.1, 32), new Wander(4, 32)]; this.w = 1; this.late = [new Float32Array(64), new Float32Array(64)]; this.k = 0; }
  clear() { this.on = false; this.left = 0; this.air = this.gap = this.dark = this.tilt = 0; this.lf = Math.log(300); this.hz = 300; this.goal = this.lf; this.list = []; this.t = 9; this.slide = 0; this.trill = 0; this.loud = 1; this.turn = 0; this.first = 9; this.quiet = 99; this.taps ??= 0; }
}

class Pipes extends AudioWorkletProcessor {
  constructor({ processorOptions = {} } = {}) {
    super(); this.set = { kind: 0, bag: .6, drone: .5, always: 0, vib: .5, bend: 0, tone: .5, room: .5, ...processorOptions.set }; this.kind = this.set.kind; this.home = processorOptions.home ?? 235; this.v = { bag: this.set.bag, drone: this.set.drone, vib: this.set.vib, bend: this.set.bend, tone: this.set.tone, room: this.set.room };
    this.shelf = new Shelf(); this.two = [new Piper(0), new Piper(1)]; this.hall = new Hall(2); this.hall.set(...KINDS[this.kind].room.slice(0, 2)); this.q = []; this.at = this.tell = this.count = 0; this.gate = 1; this.rest = 0;
    this.port.onmessage = ({ data }) => this.hear(data); for (const m of processorOptions.notes ?? []) this.hear(m);
  }
  hear(m) {
    if (m === 'stop') this.dead = true; else if (m === 'hush') { this.q = []; for (const p of this.two) { p.on = false; p.left = 0; p.quiet = 99; } }
    else if (m.set) Object.assign(this.set, m.set); else if (m.home) { if (Math.abs(m.home / this.home - 1) > 1e-4) { this.home = m.home; this.retune = true; } }
    else { const kind = m.on ? 'on' : 'off', q = m[kind]; if (q) { this.q.push({ ...q, kind, frame: (q.at ?? 0) * sampleRate }); this.q.sort((a, b) => a.frame - b.frame); } }
  }
  take(m) {
    const p = this.two[m.v ? 1 : 0], k = KINDS[this.kind]; if (m.kind === 'off') { if (p.on) { p.on = false; p.left = k.stay; } return; }
    const goal = clamp(m.hz, 60, 3000), fresh = !p.on && p.air < .05; p.list = (m.graces ?? []).map(hz => [clamp(hz, 60, 3000), k.grace * (.85 + Math.random() * .35)]); p.main = goal; p.on = true; p.left = 0; p.loud = .8 + .2 * clamp(m.loud ?? 1); p.slide = m.slide ? 1 : 0; p.trill = m.trill || 0; p.own = (Math.random() + Math.random() - 1) * .3; if (p.quiet > 20) p.first = 0; p.quiet = 0;
    if (p.list.length) { const [hz, s] = p.list.shift(); this.hole(p, hz, true, fresh); p.wait = s; } else { this.hole(p, goal, false, fresh); p.wait = 0; }
  }
  // the air goes over to the next hole
  hole(p, hz, grace, fresh) {
    const goal = Math.log(hz * OWN[p.v]); if (Math.abs(goal - p.goal) > .012) p.gap = 1; p.goal = goal; if (fresh) { p.lf = goal; p.gap = 0; } p.grace = grace; if (!grace) p.t = 0; p.reed.take(this.shelf.get(this.kind, false, hz)); p.taps++;
  }
  // one table at a time: this is work, and there is time (the drones come in one after another)
  stock() { const k = KINDS[this.kind]; if (this.retune) { this.retune = false; for (const p of this.two) for (const d of p.drones) d.t = null; } for (const p of this.two) for (let i = 0; i < k.drones.length; i++) { const d = p.drones[i]; if (!d.t) { d.t = this.shelf.get(this.kind, true, this.home * 2 * k.drones[i][0]); d.pipe.take(d.t); return; } } }
  process(_, [out]) {
    if (this.dead) return false; const L = out[0], R = out[1] ?? out[0], n = L.length, { v, set } = this, k = KINDS[this.kind]; this.at = Math.max(this.at + n, currentFrame); const start = this.at - n, soft = 1 - Math.exp(-n * dt / .025);
    for (const q in v) v[q] += (set[q] - v[q]) * (q === 'bag' ? 1 - Math.exp(-n * dt / .06) : soft); if (this.kind !== set.kind && this.gate < .01) { this.kind = set.kind; for (const p of this.two) { p.air = 0; p.reed.is = null; p.reed.mix = 1; for (const d of p.drones) { d.t = null; d.p = 0; d.g = 0; d.pipe.is = null; d.pipe.mix = 1; } if (p.on) p.reed.take(this.shelf.get(this.kind, false, p.main)); } this.hall.set(...KINDS[this.kind].room.slice(0, 2)); return true; }
    this.stock(); const door = this.kind === set.kind ? 1 : 0, shut = ease(.006), glide = ease(k.glide), gapfall = Math.exp(-dt / .0035), airs = ease(.004), split = 1 - Math.exp(-TAU * 1600 * dt), knob = (v.tone - .5) * 2, tilt = knob > 0 ? knob * 1.3 - .1 : knob * .65 - .1;
    // the bag: enough at 60 %. Less and the drones sag, then the chanter; more and everything goes sharp and bites
    const full = clamp((v.bag - .12) / .33), sung = clamp((v.bag - .04) / .22), over = clamp((v.bag - .6) / .4), sharp = 1 - .05 * (1 - sung) ** 1.5 + .014 * over * over, bend = 2 ** (v.bend * 2 / 12) * sharp, level = v.drone * 2, [vibHz, vibBy] = k.vib, wide = vibBy * v.vib * 2, wet = k.room[2] * 2 * v.room, dry = OUT * (1 - Math.min(.8, wet) * .4); let top = 0;
    const busy = this.two.some(p => p.on || p.left > 0 || p.air > 1e-4 || p.quiet < 3 || p.drones.some(d => d.p > 0)) || set.always || (this.q.length && this.q[0].frame < start + n); if (busy) this.rest = 0; else if ((this.rest += n * dt) > 9) { this.said(n, full); return true; }
    if (!busy) { L.fill(0); R.fill(0); this.gate = door; }
    else for (let f = 0; f < n; f++) {
      while (this.q.length && this.q[0].frame <= start + f) this.take(this.q.shift()); this.gate += (door - this.gate) * shut; const tick = (this.count = (this.count + 1) & 31) === 0; let l = 0, r = 0;
      for (const p of this.two) {
        if (p.on || p.left > 0) { p.quiet = 0; if (!p.on) p.left -= dt; } else p.quiet += dt; const goes = p.on || p.left > 0; if (p.quiet > 3 && !set.always) continue;
        if (tick) { p.reed.slow(); const s0 = p.sway[0].next(), s1 = p.sway[1].next(); p.w = 1 + .012 * s0 + .006 * s1; }
        // drones: one after another, half a second each, climbing into tune. They stay for a while after the last note
        const want = (p.quiet < 2.2 || (set.always && !p.v)) && level > .001 ? full : 0; p.first += dt; let hum = 0, any = false;
        for (let i = 0; i < k.drones.length; i++) {
          const d = p.drones[i]; if (!d.t) continue; if (d.p < want) { if (p.first > i * .13) d.p = Math.min(want, d.p + dt / .5); } else if (d.p > want) d.p = Math.max(want, d.p - dt / .55); if (d.p <= 0) { d.g = 0; continue; } any = true;
          if (tick || !d.f) { d.pipe.slow(); const q = smooth(d.p), [part, amp] = k.drones[i]; d.f = this.home * 2 * part * (p.v ? 1.0013 : 1) * (1 + (p.w - 1) * (.1 + .05 * i) + .0008 * (i - 1) + .004 * over * over) * (1 - .11 * (1 - q) ** 1.5); d.to = amp * q ** 1.2 * p.w; }
          d.g = (d.g ?? 0) + ((d.to ?? 0) - (d.g ?? 0)) * .03; hum += d.pipe.run(d.f) * d.g;
        }
        if (any) { const d = p.drones[0], q = smooth(d.p); hum = (hum + p.hum.run() * 3.6 * d.pipe.open() * k.drone.noise * k.drones[0][1] * q) * level * (p.v ? k.more : 1); }
        // chanter
        let x = 0; p.air += ((goes ? sung : 0) - p.air) * airs;
        if (p.air > 1e-5 && p.reed.is) {
          if (p.wait > 0 && (p.wait -= dt) <= 0) { if (p.list.length) { const [hz, s] = p.list.shift(); this.hole(p, hz, true); p.wait = s; } else this.hole(p, p.main, false); }
          p.t += dt; p.turn += dt * vibHz; let goal = p.goal; if (p.trill && !p.grace && p.t < .32 && Math.sin(TAU * 9.5 * p.t) > .1) goal += Math.log(p.trill); if (p.slide && !p.grace) goal += Math.log(1 - .055 * Math.exp(-p.t / k.slide)); const far = goal - p.lf; p.lf += far * glide;
          if (tick || far > 1e-5 || far < -1e-5) { const deep = p.grace ? 0 : wide * clamp((p.t - .18) / .25); p.hz = Math.exp(p.lf) * (1 + deep * Math.sin(TAU * p.turn)) * bend * (1 + (p.w - 1) * .04); }
          p.gap *= gapfall; p.tilt += ((p.grace ? .45 : p.own ?? 0) + tilt + over * .5 - p.tilt) * airs; let y = p.reed.run(p.hz) + p.hiss.run() * 3.6 * p.reed.open() * k.reed.noise; p.dark += split * (y - p.dark); y += (y - p.dark) * Math.max(-.75, p.tilt); x = y * p.air * (1 - k.dip * p.gap) * k.amp[p.v] * p.loud * (1 + .2 * over) / (1 + .35 * Math.max(0, p.tilt));
        }
        const w = p.k = (p.k + 1) & 63, [c, h] = PAN[p.v], [one, two] = p.late; one[w] = x; two[w] = hum; l += one[(w - c.dl) & 63] * c.l + two[(w - h.dl) & 63] * h.l; r += one[(w - c.dr) & 63] * c.r + two[(w - h.dr) & 63] * h.r;
      }
      L[f] = l * this.gate; R[f] = r * this.gate; top = Math.max(top, Math.abs(l), Math.abs(r));
    }
    if (!Number.isFinite(top)) { for (const p of this.two) { p.clear(); for (const d of p.drones) { d.p = 0; d.pipe.ph = 0; } p.hiss = new Hiss(1200, 7000); p.hum = new Hiss(1200, 7000); p.reed.ph = 0; } L.fill(0); R.fill(0); }
    for (let f = 0; f < n; f++) { this.hall.run(L[f] * .5, R[f] * .5); L[f] = L[f] * dry + this.hall.l * wet * OUT; R[f] = R[f] * dry + this.hall.r * wet * OUT; } if (!this.hall.ok) this.hall.clear();
    this.said(n, full); return true;
  }
  said(n) { if ((this.tell += n) < sampleRate / 30) return; this.tell = 0; const [a, b] = this.two; this.port.postMessage({ hz: [a.hz, b.hz], amp: [a.air, b.air], drones: [a.drones[0].p, b.drones[0].p], bag: this.v.bag, taps: [a.taps, b.taps] }); }
}
registerProcessor('hb-pipes', Pipes);
