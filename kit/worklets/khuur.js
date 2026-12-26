// HORSEHEAD FIDDLE's sound: two strings of horsehair under one bow, and a box. A string is two travelling waves, one on each side of the bow; the bow's hair holds the
// string, lets it slip and catches it again, once a round. Worked out at twice the rate. Two fiddles (KINDS): HERDER = a heavy, grainy bow and a skin over the box, CONCERT =
// a lighter bow and a box of wood. The author picked both from sketches made with these numbers: after a change compare them again (lab/khuur.js).
// Messages: { set: { kind, press, vib, drone, tone, room } } · { on: { id, hz, at, loud, tie (the bow goes on, the finger moves), grace (Hz: touched first), low (Hz of the second string) } }
//   · { off: { id, at } } · { stroke: { at, loud } } (the bow turns round, the note goes on; left out right beside a new note) · { hand: -1..1 or null } (the player's own bow: how fast) · 'hush' · 'stop'
// It reports about 30 times a second: { hz, amp, bow (where the bow is, in seconds of travel), speed, low, turns (strokes so far) }
import { Hall } from './space.js';
const TAU = Math.PI * 2, OVER = 2, FS = sampleRate * OVER, REF = 96000, pole = a => 1 - (1 - a) ** (REF / FS), lag = a => (1 - a) / a;
const WOOD = [[138, 9, .8], [212, 11, 1], [292, 13, -.9], [388, 14, 1.1], [470, 15, -.9], [585, 15, .95], [730, 15, -.7], [905, 14, .65], [1130, 12, -.6], [1420, 11, .55], [1800, 9, -.42], [2350, 7, .3], [3100, 5, -.18]];      // Hz, how sharp, how loud
const SKIN = [[122, 5, .7], [196, 6, 1], [305, 7, -1.15], [440, 7, 1.25], [610, 8, -1.2], [820, 7, 1.25], [1080, 7, -1.1], [1390, 6, .85], [1900, 5, -.5], [2700, 4, .25]];
const KINDS = [
  { beta: .085, bright: .42, finger: .3, keepB: .985, keepN: .975, grain: .3, rasp: .55, force: 2.1, vib: .2, vibHz: 5.1, wob: 5, box: SKIN, dry: .1, low: 1, out: .35 },
  { beta: .115, bright: .5, finger: .42, keepB: .99, keepN: .985, grain: .08, rasp: .18, force: 1.65, vib: .48, vibHz: 5.7, wob: 2, box: WOOD, dry: .06, low: .56, out: .74 },
];
const STRUCT = 2.2, SPEED = .2, STICK = .8, SLIP = .28, V0 = .09, SIZE = 8192;

class Line {
  constructor() { this.b = new Float32Array(SIZE); this.w = 0; }
  put(x) { this.b[this.w = (this.w + 1) & (SIZE - 1)] = x; }
  at(d) { const i = Math.floor(d), f = d - i, b = this.b, w = this.w, M = SIZE - 1, a = b[(w - i + 1) & M], y = b[(w - i) & M], c = b[(w - i - 1) & M], e = b[(w - i - 2) & M], c1 = (c - a) / 2, c2 = a - 2.5 * y + 2 * c - .5 * e, c3 = (e - a) / 2 + 1.5 * (y - c); return ((c3 * f + c2) * f + c1) * f + y; }
}
class Hair {
  constructor() { this.nut = new Line(); this.bri = new Line(); this.lb = this.ln = this.n = 0; this.stick = false; }
  // k: beta (where the bow is), bright, finger (poles of the losses at both ends), late, keepB, keepN, grain, rasp. vb = the bow's speed, F = how hard it presses
  run(hz, vb, F, k) {
    const L = Math.min(SIZE - 8, Math.max(24, FS / hz - k.late)), a = this.bri.at(Math.max(2, L * k.beta)), c = this.nut.at(L * (1 - k.beta));
    this.lb += k.bright * (a - this.lb); this.ln += k.finger * (c - this.ln);
    const fromB = -this.lb * k.keepB, fromN = -this.ln * k.keepN; let f = 0;
    if (F > 1e-4) {
      this.n += .25 * (Math.random() * 2 - 1 - this.n); const d = fromB + fromN - vb * (1 + this.n * k.grain), h = Math.abs(d), Fn = F * (1 + this.n * k.rasp * (this.stick ? .3 : 1)); let x = -1;
      if (!this.stick || h > Fn * STICK) { const p = V0 - h + Fn * SLIP, q = V0 * (Fn * STICK - h), D = p * p - 4 * q; if (D >= 0) x = (Math.sqrt(D) - p) / 2; }
      if (x <= 0) { f = -d; this.stick = true; } else { f = Math.sign(d) * (x - h); this.stick = false; }
    } else this.stick = false;
    this.bri.put(fromN + f); this.nut.put(fromB + f); return a;
  }
  clear() { this.nut.b.fill(0); this.bri.b.fill(0); this.lb = this.ln = this.n = 0; this.stick = false; }
}
class Box {
  constructor(modes) { this.m = modes.map(([f, q, g]) => { const w = TAU * f / sampleRate, al = Math.sin(w) / 2 / q, a = 1 + al; return { b: al / a * g, a1: -2 * Math.cos(w) / a, a2: (1 - al) / a, y1: 0, y2: 0 }; }); this.x1 = this.x2 = this.lp = 0; this.soft = 1 - .7 ** (48000 / sampleRate); }
  run(x, dry) { let s = 0; const d = x - this.x2; for (const m of this.m) { const y = m.b * d - m.a1 * m.y1 - m.a2 * m.y2; m.y2 = m.y1; m.y1 = y; s += y; } this.x2 = this.x1; this.x1 = x; this.lp += this.soft * (x - this.lp); return s + this.lp * dry; }
  clear() { for (const m of this.m) m.y1 = m.y2 = 0; this.x1 = this.x2 = this.lp = 0; }
}
// 2 x the rate → the rate
const TAPS = 31, FIR = Float32Array.from({ length: TAPS }, (_, i) => { const m = i - 15; return (m ? Math.sin(Math.PI * m * .46) / (Math.PI * m) : .46) * (.5 + .5 * Math.cos(Math.PI * m / 16)); });

class Khuur extends AudioWorkletProcessor {
  constructor({ processorOptions = {} } = {}) {
    super();
    this.set = { kind: 0, press: .5, vib: .5, drone: .5, tone: .5, room: .4, ...processorOptions.set }; this.kind = this.set.kind;
    this.one = new Hair(); this.two = new Hair(); this.boxes = KINDS.map(k => new Box(k.box)); this.hall = new Hall(1.5); this.hall.set(1.5, 3200);
    this.q = []; this.at = 0; this.tell = 0; this.past = new Float32Array(TAPS); this.w = 0;
    this.id = null; this.on = false; this.t = 9; this.long = 0; this.hz = this.goal = 220; this.grace = 0; this.tie = false; this.loud = .7; this.low = this.lowGoal = 87; this.dir = 1; this.last = -9; this.hand = null; this.turns = 0; this.again = 0; this.stroke = 1;
    this.amp = this.vel = this.lowF = this.wob = this.time = this.env = this.pos = this.sway = this.dull = 0; this.gate = 1; this.v = { press: this.set.press, vib: this.set.vib, drone: this.set.drone, tone: this.set.tone, room: this.set.room };
    this.a = {}; this.b = {}; this.shape();
    this.port.onmessage = ({ data }) => {
      if (data === 'stop') this.dead = true;
      else if (data === 'hush') { this.q = []; this.on = false; this.id = null; this.hand = null; }
      else if (data.set) Object.assign(this.set, data.set);
      else if ('hand' in data) this.hand = data.hand;
      else for (const kind of ['on', 'off', 'stroke']) if (data[kind]) this.queue(data[kind], kind);
    };
    for (const m of processorOptions.notes ?? []) for (const kind of ['on', 'off', 'stroke']) if (m[kind]) this.queue(m[kind], kind);
  }
  queue(m, kind) { this.q.push({ ...m, kind, frame: (m.at ?? 0) * sampleRate }); this.q.sort((a, b) => a.frame - b.frame); }
  // what a string is like now, from the fiddle and the knobs
  shape() {
    const k = KINDS[this.kind], { tone, press } = this.v, br = Math.min(.95, k.bright * 2 ** ((tone - .5) * 1.7)), fi = Math.min(.95, k.finger * 2 ** ((tone - .5) * 1.1)), rough = .4 + 1.2 * press;
    const all = { beta: k.beta * 2 ** ((.5 - tone) * .7), grain: k.grain * rough, rasp: k.rasp * rough, keepB: k.keepB };
    Object.assign(this.a, all, { bright: pole(br), finger: pole(fi), keepN: k.keepN }); this.a.late = lag(this.a.bright) + lag(this.a.finger) + STRUCT;
    Object.assign(this.b, all, { bright: pole(br), finger: pole(.6), keepN: .992 }); this.b.late = lag(this.b.bright) + lag(this.b.finger) + STRUCT; this.force = k.force * 2 ** ((press - .5) * (press > .5 ? 1.1 : 1.7));      // harder still and the note goes flat
  }
  take(m, now) {
    if (m.kind === 'on') {
      const tie = m.tie && this.on; this.id = m.id; this.goal = Math.min(2200, Math.max(45, m.hz)); this.grace = m.grace || 0; this.loud = Math.max(.05, Math.min(1, m.loud ?? 1)); this.tie = tie; this.t = 0;
      if (m.low) this.lowGoal = m.low; if (!tie) { this.turn(now); if (this.amp < .02) this.hz = this.grace || this.goal; } this.on = true;
    } else if (m.kind === 'off') { if (m.id === this.id) { this.on = false; this.id = null; } }
    else if (this.on && this.hand == null && now - this.last > .03 * sampleRate && !this.q.some(o => o.kind === 'on' && o.frame - now < .03 * sampleRate)) { this.turn(now); this.tie = false; this.again = 0; if (m.loud != null) this.stroke = m.loud; }
  }
  turn(now) { this.dir = -this.dir; this.last = now; this.again = 0; this.stroke = 1; this.turns++; }
  process(_, [out]) {
    if (this.dead) return false;
    const L = out[0], R = out[1] ?? out[0], n = L.length, v = this.v, ease = 1 - Math.exp(-n / sampleRate / .03); this.at = Math.max(this.at + n, currentFrame);
    for (const k in v) v[k] += (this.set[k] - v[k]) * ease; if (this.kind !== this.set.kind && this.gate < .01) { this.kind = this.set.kind; this.one.clear(); this.two.clear(); this.boxes.forEach(b => b.clear()); this.amp = this.vel = this.lowF = 0; } this.shape();
    const k = KINDS[this.kind], dt = 1 / FS, start = this.at - n, box = this.boxes[this.kind], soft = 1 - Math.exp(-dt / .012), round = 1 - Math.exp(-dt / .016), slow = 1 - Math.exp(-dt / .025), quick = 1 - Math.exp(-dt / .005), door = this.kind !== this.set.kind ? 0 : 1, shut = 1 - Math.exp(-1 / sampleRate / .006), edge = 1 - Math.exp(-TAU * 1100 / sampleRate), lift = 2 ** ((v.tone - .5) * 3.6) - 1;      // BRIGHTNESS: also what is above 1100 Hz, 1 = as in the sketches
    this.wob = this.wob * .98 + (Math.random() - .5) * .2; const own = this.hand != null, drift = this.wob * k.wob * .02 / 12, drone = v.drone * 2 * k.low;
    let top = 0; if (this.on || own || this.amp > 1e-3 || this.env > 1e-6 || (this.q.length && this.q[0].frame < start + n)) for (let f = 0; f < n; f++) {
      while (this.q.length && this.q[0].frame <= start + f) this.take(this.q.shift(), start + f);
      const goal = this.grace && this.t < .055 ? this.grace : this.goal, rate = this.tie ? slow : quick, deep = Math.min(1, Math.max(0, (this.t - .22) / .35)) * k.vib * v.vib, sing = this.on || own; this.sway += (deep - this.sway) * .0005;
      const bend = 2 ** (Math.sin(TAU * k.vibHz * this.time) * this.sway / 12 + drift), loud = own ? Math.min(1, Math.abs(this.hand)) : this.loud * this.stroke, age = this.again;
      const push = own ? Math.min(1, loud * 1.4) : sing ? (.55 + .45 * Math.min(1, age / .07)) * (.88 + .12 * Math.min(1, age / .35)) : 0, way = own ? Math.sign(this.hand) || this.dir : this.dir;
      const bite = !this.tie && !own && age < .05 ? 1.35 : 1, wantV = way * SPEED * (.55 + .65 * loud) * push, wantF = sing && push > .01 ? this.force * (.5 + .7 * loud) * bite : 0; let y = 0;
      for (let o = 0; o < OVER; o++) {
        this.hz += (goal - this.hz) * rate; this.low += (this.lowGoal - this.low) * quick; this.vel += (wantV - this.vel) * round; this.amp += (wantF - this.amp) * soft; this.lowF += ((v.drone > .01 ? wantF * .75 : 0) - this.lowF) * soft;
        this.past[this.w = (this.w + 1) % TAPS] = this.one.run(this.hz * bend, this.vel, this.amp, this.a) + this.two.run(this.low, this.vel * .8, this.lowF, this.b) * drone;
      }
      for (let i = 0, j = this.w; i < TAPS; i++) { y += FIR[i] * this.past[j]; if (--j < 0) j = TAPS - 1; }
      this.t += 1 / sampleRate; this.again += 1 / sampleRate; this.time += 1 / sampleRate; this.pos += this.vel / sampleRate; this.gate += (door - this.gate) * shut; const w = box.run(y, k.dry), x = (w + (w - (this.dull += edge * (w - this.dull))) * lift) * k.out * this.gate; L[f] = x; top = Math.max(top, Math.abs(x));
    } else this.gate = door;
    this.env = Math.max(top, this.env * .98);
    if (!Number.isFinite(top)) { this.one.clear(); this.two.clear(); this.boxes.forEach(b => b.clear()); this.hall.clear(); this.past.fill(0); this.dull = this.amp = this.vel = this.lowF = this.env = this.pos = 0; L.fill(0); }
    const wet = v.room * .9; for (let f = 0; f < n; f++) { const x = L[f]; this.hall.run(x * .35, x * .35); L[f] = x + this.hall.l * wet; R[f] = x + this.hall.r * wet; } if (!this.hall.ok) this.hall.clear();
    if ((this.tell += n) >= sampleRate / 30) { this.tell = 0; this.port.postMessage({ hz: this.hz, amp: this.env, bow: this.pos, speed: this.vel / SPEED, low: this.lowF > .05 ? v.drone : 0, turns: this.turns }); }
    return true;
  }
}
registerProcessor('hb-khuur', Khuur);
