// MUSEUM, what happens: a tank in a drowned hall and somebody who won't be caught. Only numbers here: where everything is, a fresh list per frame, so that BEAT REPEAT and FREEZE can show an older one.
//   the big drums   fire its guns: stone chips off the pillars, water jumps, the hall lights up. While nobody drums it only searches
//   the beat        she runs from cover to cover and arrives exactly on a beat, more often the more is going on; between runs she waits, or leans out
//   the swell       with much going on it now and then turns round and its guns climb the tree on the end wall. They always stop short of the crown
//   hands           on a GAMEPAD (see hands()): a finger on the touchpad leads its light, tilting leans it, the triggers make it crouch and spin up, the left stick sends her running
//   a choir         slows the world: what falls floats, stones rise out of the water as high as the note and drop when it ends; the tank gets up and both look up (`sung`, from chorus.js)
// Metres: x right, y into the hall, z up from the water. She stands on the floor, FLOOR below it. Damage mends by itself, sooner when it's quiet.
export const FLOOR = -.35, SIZE = 1.2;                               // SIZE: the tank, against figures.py
export const HOLES = 28, RINGS = 10, PUFFS = 12, SHOTS = 6, HEATS = 5, STONES = 40;
const SELF = 1.06, TAU = Math.PI * 2, { sin, cos, min, max, abs, hypot, atan2, floor, exp, random, PI } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), rnd = (a, b) => a + random() * (b - a), mix = (a, b, k) => a + (b - a) * k, ease = (rate, dt) => 1 - exp(-rate * dt), turn = d => atan2(sin(d), cos(d)), soft = v => v * v * (3 - 2 * v);
// where she can hide, and where to from there. low: behind a fallen piece of pillar, on one knee
const SPOTS = [{ x: -6.72, y: 15.34, to: [1, 2] }, { x: -6.62, y: 21.94, to: [0, 2] }, { x: -1.3, y: 12.62, low: true, to: [0, 3, 1] }, { x: 3.5, y: 14.04, low: true, to: [2, 4, 5] }, { x: 6.55, y: 15.34, to: [3, 5] }, { x: 6.55, y: 21.94, to: [4, 3] }];
// her joints, for somebody 1.68 m tall who looks along -y: hips, knees, ankles, shoulders, elbows, hands (left, right each), then the head, the gun and where it points
export const JOINTS = ['hipl', 'hipr', 'knl', 'knr', 'anl', 'anr', 'shl', 'shr', 'ell', 'elr', 'hal', 'har', 'head', 'gun', 'aim'];
const pose = o => Float32Array.from(JOINTS.flatMap(j => o[j]));
const COVER = pose({ hipl: [-.095, .02, .80], hipr: [.095, 0, .80], knl: [-.17, -.30, .50], anl: [-.16, -.08, .09], knr: [.17, -.12, .47], anr: [.25, .08, .09], shl: [-.165, .05, 1.26], shr: [.165, .02, 1.27], ell: [-.23, -.12, 1.05], hal: [-.03, -.24, 1.16], elr: [.26, -.12, 1.03], har: [.05, -.24, 1.0], head: [.03, -.01, 1.49], gun: [.02, -.27, 1.10], aim: [-.02, -.12, 1] });
const KNEEL = pose({ hipl: [-.095, .02, .46], hipr: [.095, 0, .45], knl: [-.18, -.36, .56], anl: [-.17, -.30, .14], knr: [.17, -.26, .12], anr: [.15, .14, .10], shl: [-.165, .02, .90], shr: [.165, -.02, .90], ell: [-.24, -.16, .70], hal: [-.04, -.31, .84], elr: [.25, -.16, .67], har: [.05, -.29, .68], head: [.02, -.06, 1.11], gun: [.01, -.33, .78], aim: [-.05, -.15, 1] });
const LEAN = pose({ hipl: [-.10, 0, .78], hipr: [.10, .02, .78], knl: [-.18, -.20, .44], anl: [-.24, .0, .09], knr: [.20, -.22, .46], anr: [.26, -.10, .09], shl: [-.13, -.14, 1.20], shr: [.17, .02, 1.21], ell: [-.17, -.36, 1.10], hal: [.02, -.52, 1.21], elr: [.27, -.13, 1.03], har: [.09, -.26, 1.17], head: [.02, -.07, 1.44], gun: [.06, -.36, 1.23], aim: [0, -1, 0] });
const RISE = pose({ hipl: [-.10, 0, .62], hipr: [.10, .02, .61], knl: [-.18, -.36, .56], anl: [-.18, -.20, .09], knr: [.17, -.22, .30], anr: [.18, .16, .12], shl: [-.13, -.13, 1.07], shr: [.17, .02, 1.08], ell: [-.17, -.35, .97], hal: [.02, -.51, 1.08], elr: [.27, -.13, .90], har: [.09, -.26, 1.04], head: [.02, -.07, 1.31], gun: [.06, -.36, 1.10], aim: [0, -1, 0] });
function knee(h, a, l1, l2, f) { const d = [a[0] - h[0], a[1] - h[1], a[2] - h[2]], L = min(hypot(...d), l1 + l2 - .004), k = (l1 * l1 - l2 * l2 + L * L) / 2 / L, up = Math.sqrt(max(0, l1 * l1 - k * k)), n = hypot(...d) || 1, e = d.map(v => v / n), s = f[0] * e[0] + f[1] * e[1] + f[2] * e[2], o = f.map((v, i) => v - e[i] * s), m = hypot(...o) || 1; return h.map((v, i) => v + e[i] * k + o[i] / m * up); }
// running: q = how many steps so far (two make a stride), hop = 0..1 over something low
function running(q, hop) {
  const bob = .045 * cos(q * TAU), z = .80 + bob, tw = .10 * sin(q * PI), o = {}; o.hipl = [-.09, -tw * .5, z]; o.hipr = [.09, tw * .5, z];
  for (const [s, k] of [['l', 0], ['r', .5]]) { const p = (((q / 2 + k) % 1) + 1) % 1, st = .36, w = p < st ? p / st : (p - st) / (1 - st), y = p < st ? mix(-.40, .46, w) : mix(.46, -.40, soft(w)), zf = .09 + (p < st ? 0 : .52 * sin(w * PI) ** .8 * (1 - .35 * w)), side = s === 'l' ? -1 : 1, hopped = side < 0 ? [-.10, -.42, .50] : [.10, .52, .52]; const a = [side * .09, y + .02, zf].map((v, i) => mix(v, hopped[i], hop)); o['an' + s] = a; o['kn' + s] = knee(o['hip' + s], a, .41, .42, [0, -1, .25]); }
  o.shl = [-.165, -.20 + tw, 1.25 + bob]; o.shr = [.165, -.20 - tw, 1.25 + bob]; o.head = [0, -.33, 1.46 + bob]; const sw = .06 * sin(q * PI); o.hal = [-.06 + sw, -.52, 1.06 + bob]; o.har = [.12 + sw, -.30, .95 + bob]; o.ell = [-.25, -.31, 1.02 + bob]; o.elr = [.27, -.11, .99 + bob]; o.gun = [.03 + sw, -.40, 1.02 + bob]; o.aim = [-.62, -.55, .28]; return pose(o);
}

export class Action {
  her = { spot: 0, x: SPOTS[0].x, y: SPOTS[0].y, z: 0, yaw: 0, run: null, lean: 0, leaning: 0, pose: COVER.slice(), next: 4, last: -1, shot: 0, side: 0 };
  tank; feet; aim = [-3, 15, 1]; seen = [-6.5, 15, 1]; swing = 0; bang = [0, 0]; spin = [0, 0]; turnBy = [0, 0]; flash = 0; alarm = 0; jolt = 0; side = 0;
  holes = []; rings = []; puffs = []; shots = []; heats = []; stones = []; cracked = 0; stare = 0; todo = []; chips = []; told = []; drums = []; firedAt = -9; hitAt = -9; act = 0; now = 0; beat = null; unit = null; hand = null; climb = 0; back = 0; nextBack = 24; stir = .3; heard = -99;
  constructor(place, at) {
    this.place = place; this.at = at; const F = place.figures, [x, y] = place.tank; this.tank = { x, y, z: 3.0, yaw: -.2, pitch: 0, roll: 0, gx: x, gy: y, goal: -.2 };
    this.eye = [place.camera.x, .3, place.camera.height]; this.home = [-1, 1].flatMap(s => F.hips.map(([hx, hy], i) => [s * [3.35, 3.95, 3.45][i], hy + [-2.1, .25, 2.4][i]])); this.feet = this.home.map(h => { const [a, b] = this.#stands(h); return { x: a, y: b, z: FLOOR, k: 1 }; });
  }
  #stands([a, b]) { const { x, y, yaw } = this.tank, c = cos(yaw) * SIZE, s = sin(yaw) * SIZE; return [x + a * c - b * s, y + a * s + b * c]; }
  // a drum was hit: kind as host.struck() says it, at = when it's heard
  strike(kind, at) { if (this.told.length < 64) this.told.push({ big: kind === 'kick' || kind === 'tom' ? 1 : kind === 'snare' || kind === 'clap' ? .6 : .2, at }); }
  // { finger: [x, y] or null, lean: [right, forward], pull: [L2, R2], stick: [x, y], shake }, null without a controller
  hands(h) { if (h?.stick && abs(h.stick[0]) > .6 && !(abs(this.hand?.stick?.[0] ?? 0) > .6)) this.wish = Math.sign(h.stick[0]); if (h?.shake > .5 && !(this.hand?.shake > .5)) this.shower(); this.hand = h; }
  ring(x, y, k) { this.rings.push({ x, y, age: 0, k }); if (this.rings.length > RINGS) this.rings.shift(); }
  puff(p, size, wet) { this.puffs.push({ p, size, age: 0, wet, s: random() * 40 }); if (this.puffs.length > PUFFS) this.puffs.shift(); }
  chip(p, n, wet, hot = 0) { for (let i = 0; i < n && this.chips.length < 130; i++) this.chips.push({ p: [...p], v: [rnd(-1.6, 1.6), rnd(-2.4, .6), rnd(.8, wet ? 4.6 : 3.4)], age: 0, life: rnd(.5, 1.3), wet, hot: random() < hot, s: rnd(.5, 1) }); }
  // a block comes off: tumbles, falls into the water, lies there a while and is gone
  stone(p, size, v) { this.stones.push({ p: [...p], v, turn: [rnd(0, 6), rnd(0, 6), rnd(0, 6)], spin: [rnd(-5, 5), rnd(-5, 5), rnd(-3, 3)], size, kind: floor(random() * 3), age: 0, down: false }); if (this.stones.length > STONES) this.stones.splice(max(0, this.stones.findIndex(q => !q.big)), 1); }
  // leaned over: a pillar on that side gives way
  crack(s, k) {
    const all = this.place.pillars.filter(q => q[0] * s > 0 && q[1] < 30), [px, py] = all[floor(random() * all.length)], p = [px - s * .66, py + rnd(-.35, .35), rnd(2.4, 6.8)]; this.holes.push({ p: [px - s * .63, p[1], p[2]], r: rnd(.34, .5) * (.7 + .5 * k), kind: 2, age: 0, left: 1, s: 0 }); if (this.holes.length > HOLES) this.holes.shift();
    this.stone(p, rnd(.32, .5) * (.7 + .4 * k), [-s * rnd(1.2, 2.4), rnd(-1.6, -.2), rnd(.2, 1.4)]); for (let i = 0; i < 4; i++) this.stone(p.map(v => v + rnd(-.3, .3)), rnd(.09, .22), [-s * rnd(.6, 3.4), rnd(-2.4, .6), rnd(0, 2.6)]); this.puff(p, 1.5, false); this.chip(p, 12, false); this.jolt = max(this.jolt, .3);
  }
  // shaken: glass and dust come down from the roof
  shower() { this.jolt = max(this.jolt, .8); for (let i = 0; i < 5; i++) { const x = rnd(-7, 7), y = rnd(11, 26); this.chip([x, y, rnd(6, 11)], 5, false); this.todo.push({ in: rnd(.7, 1.2), do: () => this.ring(x, y, .5) }); } }

  // ---------- the guns ----------
  fire(k) {
    this.firedAt = this.now; this.side = 1 - this.side; const n = k > .8 ? 4 : 2; this.bang[this.side] = 1; if (k > .8) this.bang[1 - this.side] = .8; this.flash = max(this.flash, .5 + .5 * k); this.spin = this.spin.map(v => max(v, 16)); this.jolt = max(this.jolt, k * .5);
    for (let i = 0; i < n; i++) this.todo.push({ in: i * .055, do: () => this.round((this.side + i) % 2, i) });
  }
  round(side, i) {
    const { her } = this; let p, hole = null;
    if (this.back > 0 && abs(turn(this.tank.yaw - PI)) < .9) {                     // up the tree, a little further with every round, never as far as the crown
      const B = this.place.tree.burst, f = this.climb * (B.length - 1), a = B[floor(f)], b = B[min(B.length - 1, floor(f) + 1)], k = f % 1; this.climb = min(1, this.climb + .022); if (this.climb >= 1) this.climb = .35;
      p = [mix(a[0], b[0], k) + rnd(-.9, .9), this.place.tree.y - .5, this.place.tree.foot + mix(a[1], b[1], k) + rnd(-.5, .5)]; hole = { p, r: rnd(.28, .46), kind: 1 };
    } else {
      const r = her.run, late = r ? rnd(.7, 1.9) : 0, dir = r ? r.dir : [0, 0], x = her.x - dir[0] * late + rnd(-.5, .5) * (r ? .6 : 1.6), y = her.y - dir[1] * late + rnd(-.4, .4); p = [x, y, 0];
      const by = this.place.pillars.map(q => [hypot(q[0] - x, q[1] - y), q]).sort((a, b) => a[0] - b[0])[0], low = this.place.low.find(([c, h]) => abs(x - c[0]) < h[0] + .3 && abs(y - c[1]) < 1.7);
      if (by[0] < 2.3) { const [px, py] = by[1], s = -Math.sign(px); p = [px + s * .63, py + rnd(-.5, .5), rnd(.4, 1) * (i % 2 ? 4.2 : 2.6)]; hole = { p, r: rnd(.20, .38), kind: 2 }; }      // the side towards the middle of the hall, which is the one we see
      else if (low) p = [clamp(x, low[0][0] - low[1][0], low[0][0] + low[1][0]), low[0][1], low[0][2] + low[1][2]];
    }
    if (hole) { this.holes.push({ ...hole, age: 0, left: 1, s: random() * 9 }); if (this.holes.length > HOLES) this.holes.shift(); }
    if (hole) for (let i = 0; i < 2; i++) this.stone(p, rnd(.07, .2), [-Math.sign(p[0]) * rnd(.4, 2.4), rnd(-2, .2), rnd(.4, 2.6)]); this.heats.push({ side, p, age: 0 }); if (this.heats.length > HEATS) this.heats.shift();
    const wet = p[2] < .05; this.chip(p, wet ? 5 : 7, wet, wet ? 0 : .35); this.puff(p, wet ? .8 : hole?.kind === 1 ? 1.7 : 1, wet); if (wet) this.ring(p[0], p[1], .8); this.shots.push({ side, p, age: 0 }); if (this.shots.length > SHOTS) this.shots.shift();
  }
  // ---------- her ----------
  go(to, start, len) {
    const h = this.her, a = SPOTS[h.spot], b = SPOTS[to], along = abs(a.x - b.x) < 1, dx = b.x - a.x, dy = b.y - a.y, d = hypot(dx, dy); h.last = h.spot; h.leaning = 0;
    h.run = { to, a: [h.x, h.y], b: [b.x, b.y], start, len, d, bend: along ? -Math.sign(a.x) * 1.9 : 0, steps: max(3, Math.round(d / 1.25)), dir: [dx / d, dy / d], foot: 0 };
  }
  onUnit(n, len, at, busy) {
    const h = this.her, { act } = this; if (h.run) return;
    const wish = this.wish; this.wish = 0;
    if (wish || n >= h.next) {
      const S = SPOTS[h.spot], open = S.to.filter(i => i !== h.last || random() < .3); let to = wish ? S.to.slice().sort((a, b) => (SPOTS[b].x - SPOTS[a].x) * wish)[0] : (open.length ? open : S.to)[floor(random() * (open.length || S.to.length))];
      if (wish && (SPOTS[to].x - S.x) * wish < .5) to = S.to.find(i => abs(SPOTS[i].x - S.x) < 1) ?? to;
      const d = hypot(SPOTS[to].x - S.x, SPOTS[to].y - S.y), k = max(1, Math.ceil(d / 9.5 / len - .15)); this.go(to, at, k * len); h.next = n + k + (act > .62 ? 1 : act > .4 ? 2 : act > .2 ? 4 : 8);
    } else h.leaning = random() < (busy ? .45 : .2) ? 1 : 0;
    if (this.back < 1 && random() < (busy ? .09 : .16)) this.stare = busy ? 1.2 : 2.2;      // now and then it looks at us
    // the tank shifts its ground now and then
    const T = this.tank; if (n % 4 === 0 && random() < .6) { T.gx = rnd(-1.2, 2.8); T.gy = rnd(24.4, 27.2); }
    if (this.back > 0) this.back--; else if (busy && act > .55 && --this.nextBack <= 0) { this.back = 12; this.nextBack = 40; }
  }
  // a voice swells: what lies under the water comes loose
  wake() { for (let i = this.stones.filter(q => q.big).length; i < 24; i++) { const x = rnd(-5.6, 5.8), y = rnd(11, 25); this.stone([x, y, FLOOR], .2 + .75 * random() ** 1.8, [0, 0, 0]); Object.assign(this.stones.at(-1), { far: rnd(.35, 1.15), big: true }); this.todo.push({ in: rnd(0, .8), do: () => this.ring(x, y, .7) }); } }
  // ---------- one frame ----------
  step(dt, now, m) {
    this.now += dt; const t = this.now, h = this.her, T = this.tank, hand = this.hand, F = this.place.figures; for (const q of this.todo) q.in -= dt; for (const q of this.todo.filter(q => q.in <= 0)) q.do(); this.todo = this.todo.filter(q => q.in > 0);
    const V = this.sung ?? { s: 0, p: 0, rise: 0, waver: 0 }, lift = clamp((V.s - .22) / .4), slow = 1 - .6 * lift; if (lift > .15 && !this.lifted) { this.lifted = true; this.wake(); } else if (lift < .05) this.lifted = false;
    if (lift > .1) for (let i = 0; i < 2; i++) if (random() < lift * .6 && this.chips.length < 90) { const x = rnd(-6, 6), y = rnd(11, 30); this.chips.push({ p: [x, y, .02], v: [0, 0, rnd(.5, 1.4) + 2.4 * V.p], age: 0, life: rnd(1.6, 3.4), wet: true, hot: false, s: rnd(.4, 1), up: true }); }      // drops that fall upwards
    // what is heard: drums by their exact time, or whatever jumps out of the low end when nobody says so
    let hit = 0; this.told = this.told.filter(q => { if (q.at > now) return true; if (now - q.at < .3) hit = max(hit, q.big); return false; }); if (hit) this.heard = t; else if (t - this.heard > 3 && m.hit > .55 && t - this.hitAt > .4) hit = .3 + .7 * m.hit;
    if (hit > .3) { this.hitAt = t; this.drums.push(t); } this.drums = this.drums.filter(q => t - q < 6); const busy = !!this.beat && (m.level > .1 || this.drums.length > 0), act = busy ? clamp(.12 * m.level + this.drums.length / 6 * .13 + .22 * m.mid + .12 * m.high) : 0; this.act += (act - this.act) * ease(.7, dt);
    const quiet = t - this.firedAt, sure = h.run || this.back > 0; if (hit > .5 && !(hit < .8 && !sure && quiet < 1.4) && quiet > .32 && (quiet > .85 || sure || floor(t / 4) % 2 === 0)) this.fire(hit);
    else if (hit > .15 && h.lean > .7 && t - h.shot > .2 && this.back < 1) { h.shot = t; this.puff([T.x + rnd(-1.2, 1.2), T.y - 3, T.z + rnd(-.3, .5)], .35, false); this.chip([T.x + rnd(-1.4, 1.4), T.y - 3.2, T.z + rnd(-.4, .6)], 3, false, 1); }      // her answer
    // the beat: units of about a second
    if (this.beat) { const { at, dur } = this.beat, U = dur * 4 < .62 ? 8 : 4, n = floor((now - at) / dur / U); if (n !== this.unit) { this.unit = n; this.onUnit(this.count = (this.count ?? 0) + 1, U * dur, at + n * U * dur, busy); } }
    else { this.unit = null; if ((this.idle = (this.idle ?? 3) - dt) < 0) { this.idle = 1.6; this.onUnit(this.count = (this.count ?? 0) + 1, .9, now, false); h.next = max(h.next, this.count + 5); } }

    // her way: from cover to cover, over whatever lies there
    let want, facing = 0; const S = SPOTS[h.spot];
    if (h.run) {
      const r = h.run, k = clamp((now - r.start) / r.len), s = mix(k, soft(k), .45), ox = h.x, oy = h.y; h.x = mix(r.a[0], r.b[0], s) + r.bend * sin(min(1, s) * PI); h.y = mix(r.a[1], r.b[1], s);
      let hop = 0; for (const [c, q] of this.place.low) { const a = (h.x - c[0]) / (q[0] + .45), b = (h.y - c[1]) / (q[1] + .75); hop = max(hop, clamp((1 - max(abs(a), abs(b))) * 2.2)); } h.z += (soft(hop) * 1.02 - h.z) * ease(16, dt);
      const vx = h.x - ox, vy = h.y - oy; if (hypot(vx, vy) > .002) r.dir = [vx, vy].map(v => v / hypot(vx, vy)); facing = atan2(r.dir[0], -r.dir[1]); const q = s * r.steps; want = running(q, clamp(h.z * 1.2)); const f = floor(q + .5); if (f > r.foot && h.z < .2) { r.foot = f; this.ring(h.x, h.y, .35); this.chip([h.x, h.y, 0], 3, true); }
      if (k >= 1) { h.spot = r.to; h.run = null; this.ring(h.x, h.y, .5); }
    } else {
      h.lean += (h.leaning - h.lean) * ease(7, dt); const out = -Math.sign(S.x) * .62; h.x += (S.x + (S.low ? 0 : out * h.lean) - h.x) * ease(9, dt); h.y += (S.y - h.y) * ease(9, dt); h.z += -h.z * ease(12, dt);
      want = h.lean > .4 ? (S.low ? RISE : LEAN) : S.low ? KNEEL : COVER; facing = h.lean > .4 ? atan2(T.x - h.x, -(T.y - h.y)) : 0;
    }
    if (h.run) h.lean = 0; h.yaw += turn(facing - h.yaw) * ease(h.run ? 14 : 10, dt); const kp = ease(h.run ? 26 : 12, dt); h.pose = h.pose.map((v, i) => v + (want[i] - v) * kp);

    // what the tank knows: where she was when it last saw her, always a moment late
    const exposed = h.run || h.lean > .5; this.alarm += ((exposed ? 1 : 0) - this.alarm) * ease(exposed ? 2.5 : .5, dt); if (exposed) this.seen = this.seen.map((v, i) => v + ([h.x, h.y, 1 + h.z][i] - v) * ease(3.2, dt));
    let look; this.swing += dt * (.45 + .5 * m.mid); const w = 1 - this.alarm; look = [this.seen[0] + w * (3.4 * sin(this.swing) + 1.6 * sin(this.swing * .37 + 1)), this.seen[1] - w * 1.0, this.seen[2] + w * (.4 + .9 * sin(this.swing * .71))];
    if (this.back > 0) { const B = this.place.tree.burst, b = B[floor(this.climb * (B.length - 1))]; look = [b[0], this.place.tree.y, this.place.tree.foot + b[1]]; }
    if ((this.stare -= dt) > 0 && !h.run) look = this.eye; if (lift > .25 && this.back < 1) look = [.6 + 3 * sin(t * .5), 9, 3 + 15 * V.p];      // towards the voice
    if (hand?.finger) look = [mix(-9.5, 9.5, hand.finger[0]), 13.5, mix(-.5, 5.5, hand.finger[1])]; this.aim = this.aim.map((v, i) => v + (look[i] - v) * ease(hand?.finger ? 9 : 4, dt));
    const to = atan2(this.aim[0] - T.x, -(this.aim[1] - T.y)), off = turn(to - T.yaw); T.yaw += clamp(off - clamp(off, -.32, .32), -1, 1) * ease(this.back > 0 || abs(off) > 1.4 ? 2.4 : 1.1, dt);
    T.x += (T.gx - T.x) * ease(.55, dt); T.y += (T.gy - T.y) * ease(.55, dt);
    // it breathes with the low end, rises in a swell, crouches when the triggers are pulled, leans with the hands
    const pull = hand ? max(...hand.pull) : 0, tall = 2.75 + .10 * sin(t * .9) + .16 * m.low + .75 * clamp(this.act * 1.3 - .35) * (.6 + .4 * m.mid) - .95 * pull + lift * (.25 + 1.15 * V.p); T.z += (tall - T.z) * ease(3.4, dt);
    const lx = hand?.lean[0] ?? 0, ly = hand?.lean[1] ?? 0, kick = max(...this.bang); T.roll += (lx * .30 + .02 * sin(t * .7) + lift * (.05 * sin(t * 1.3) + .10 * V.waver * sin(t * 9)) - T.roll) * ease(5, dt); T.pitch += (.05 + ly * .24 - kick * .11 - T.pitch) * ease(kick > .3 ? 18 : 5, dt);
    // six feet: one of two sets of three moves when it has fallen too far behind
    const busyFeet = this.feet.map((f, i) => (f.k < 1 ? i % 2 ^ (i > 2) : -1)).filter(v => v >= 0);
    this.feet.forEach((f, i) => {
      const [x, y] = this.#stands(this.home[i]), set = i % 2 ^ (i > 2), d = hypot(f.x - x, f.y - y); if (f.k >= 1 && d > .85 && !busyFeet.some(v => v !== set)) { Object.assign(f, { k: 0, fx: f.x, fy: f.y, tx: x + (x - f.x) * .25, ty: y + (y - f.y) * .25 }); busyFeet.push(set); this.ring(f.x, f.y, .5); }
      if (f.k < 1) { f.k = min(1, f.k + dt / .42); const s = soft(f.k); f.x = mix(f.fx, f.tx, s); f.y = mix(f.fy, f.ty, s); f.z = FLOOR + sin(f.k * PI) * 1.05; if (f.k >= 1) { f.z = FLOOR; this.ring(f.x, f.y, 1); this.chip([f.x, f.y, 0], 4, true); this.jolt = max(this.jolt, .12); } }
    });
    // leaned over far enough the hall comes down on that side, piece by piece
    this.cracked -= dt; if (abs(lx) > .42 && this.cracked < 0) { this.crack(Math.sign(lx), abs(lx)); this.cracked = .62 - .22 * abs(lx); } else if (abs(lx) < .3) this.cracked = 0;
    for (const q of this.stones) {
      if (lift > .02) {      // carried: each has a height of its own under the note, and they turn slowly round the middle of the hall
        q.far ??= rnd(.35, 1.15); q.down = false; q.age = 0; const z = q.p[2], to = FLOOR + lift * (.8 + q.far * (1.2 + 8.6 * clamp(V.p))), dx = q.p[0] - .4, dy = q.p[1] - 24, r = hypot(dx, dy) || 1, pull = min(1, lift * 1.6); if (z < 0 && z + q.v[2] * dt >= 0) { this.ring(q.p[0], q.p[1], .5 + q.size); this.chip([q.p[0], q.p[1], 0], 4, true); }
        q.v[2] += (mix(-9, (to - z) * 5 - q.v[2] * 3.2, pull) + V.waver * lift * 5 * sin(t * 9 + q.far * 20)) * dt; q.v[0] += (-dy / r * .9 * lift - q.v[0]) * ease(1.4, dt); q.v[1] += (dx / r * .9 * lift - q.v[1]) * ease(1.4, dt); q.p = q.p.map((v, i) => v + q.v[i] * dt); q.p[2] = max(q.p[2], FLOOR); q.turn = q.turn.map((v, i) => v + q.spin[i] * dt * .22); q.wet = q.p[2] < 0; continue;
      }
      q.age += dt; if (q.down) { q.p[2] -= q.age > 5 ? dt * .16 : 0; continue; } q.v[2] -= 9 * dt; q.p = q.p.map((v, i) => v + q.v[i] * dt); q.turn = q.turn.map((v, i) => v + q.spin[i] * dt);
      if (!q.wet && q.p[2] < 0) { q.wet = true; q.v = q.v.map(v => v * .35); q.spin = q.spin.map(v => v * .3); this.ring(q.p[0], q.p[1], min(1.3, .3 + q.size * 2.4)); if (q.size > .14) { this.puff([q.p[0], q.p[1], .05], .35 + q.size * 1.9, true); this.chip([q.p[0], q.p[1], 0], 4 + floor(q.size * 14), true); } }
      if (q.p[2] < FLOOR + q.size * .55) { q.p[2] = FLOOR + q.size * .55; q.down = true; q.age = 0; }
    } this.stones = this.stones.filter(q => q.p[2] > FLOOR - q.size);
    // the drums of its guns turn when a trigger is pulled or they fire
    for (const i of [0, 1]) { this.spin[i] += ((hand?.pull[i] ?? 0) * 22 - this.spin[i]) * ease(1.6, dt); this.turnBy[i] += this.spin[i] * dt; this.bang[i] *= exp(-dt * 11); }
    this.flash *= exp(-dt * 8.5); this.jolt *= exp(-dt * 6); this.stir += (.25 + .75 * m.mid + .5 * (hand?.shake ?? 0) + .5 * hypot(lx, ly) - this.stir) * ease(2, dt);
    const mend = dt / (busy ? 70 : 16); for (const q of this.holes) { q.age += dt; q.left -= q.age > 6 ? mend : 0; } this.holes = this.holes.filter(q => q.left > 0); if (!busy) this.climb = max(0, this.climb - dt * .03);
    for (const q of this.rings) q.age += dt; this.rings = this.rings.filter(q => q.age < 4); for (const q of this.puffs) q.age += dt * slow / (q.wet ? .75 : 2.2); this.puffs = this.puffs.filter(q => q.age < 1); for (const q of this.shots) q.age += dt / .16; this.shots = this.shots.filter(q => q.age < 1); for (const q of this.heats) q.age += dt / 1.1; this.heats = this.heats.filter(q => q.age < 1);
    for (const c of this.chips) { c.age += dt * (c.up ? 1 : slow); if (c.up) { c.v[2] += lift > .05 ? V.rise * 3 * dt : -9 * dt; c.v[0] = V.waver * lift * 1.2 * sin(t * 8 + c.p[1]); } else c.v[2] -= 9 * slow * slow * dt; c.p = c.p.map((v, i) => v + c.v[i] * dt * (c.up ? 1 : slow)); if (c.p[2] < 0) { c.age = 99; if (!c.wet && random() < .15) this.ring(c.p[0], c.p[1], .2); } } this.chips = this.chips.filter(c => c.age < c.life);
  }
  // ---------- for whoever draws it (actors.js) ----------
  get tankNow() { const T = this.tank, off = turn(atan2(this.aim[0] - T.x, -(this.aim[1] - T.y)) - T.yaw), d = hypot(this.aim[0] - T.x, this.aim[1] - T.y), up = atan2(this.aim[2] - T.z, d); return Float32Array.of(T.x, T.y, T.z, T.yaw, T.pitch, T.roll, clamp(off, -.8, .8), clamp(up - T.pitch, -.45, .5), clamp(off, -1, 1), clamp(up - T.pitch, -.4, .7), this.turnBy[0] % TAU, this.turnBy[1] % TAU, ...this.bang, ...this.feet.flatMap(f => [f.x, f.y, f.z])); }
  get stonesNow() { const o = new Float32Array(this.stones.length * 8); this.stones.forEach((q, i) => o.set([...q.p, ...q.turn, q.size, q.kind], i * 8)); return o; }
  // every joint where it is in the hall, then the way she looks
  get herNow() { const h = this.her, c = cos(h.yaw) * SELF, s = sin(h.yaw) * SELF, out = new Float32Array(JOINTS.length * 3 + 3), n = JOINTS.length - 1; for (let i = 0; i <= n; i++) { const [x, y, z] = h.pose.subarray(i * 3, i * 3 + 3), a = i === n ? 0 : 1; out.set([h.x * a + x * c - y * s, h.y * a + x * s + y * c, (FLOOR + h.z) * a + z * SELF], i * 3); }
    const T = this.tank, d = h.run ? [h.run.dir[0] + .25 * Math.sign(T.x - h.x), h.run.dir[1] + .25, 0] : [T.x - h.x, (T.y - h.y) * (h.lean > .4 ? 1 : .12), .2]; { const S = this.sung, k = S ? clamp((S.s - .22) / .4) : 0; if (k > .05 && !h.run) { const to = [.4 - h.x, 31 - h.y, 1.5 + 13 * S.p], l = hypot(...to), m = hypot(...d) || 1; d.forEach((v, i) => { d[i] = mix(v / m, to[i] / l * (i === 1 ? .5 : 1), k * .9); }); } } out.set(d, (n + 1) * 3); return out; }
}
