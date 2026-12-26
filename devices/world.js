// TRACK WORLD: the rack's own track as a canyon to walk through (its sound: world/song.js, the picture and the hands: bodies/world.view.js, the panel: bodies/world.js).
// The song itself is the land: along the canyon is time (a row of columns per 16th), across it pitch (from the water outwards: down to the bass on the left, up to the treble on the right), and a column is as high as the sound is loud there. A kick reaches into the water from both sides.
// There is only walking and looking (the user, 2026-12-26). The music is a line of light that runs through at about walking pace. Where one has walked the rock keeps its light; with all of it lit, dawn.
// The canyon is a round, as the song is: whoever walks on comes back to the start.
// No DOM here. Land and World can be run without a picture or a sound.
import { Device } from '../kit/device.js';

export class TrackWorld extends Device {
  static type = 'world';
  static family = 'tool';
  static params() { return []; }
}

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), turn = (v, n) => ((v % n) + n) % n;
// a row is 1 m long, a column WIDE across; SIDE columns on each bank, POOL to each side of the middle of the water
export const EYES = 1.7, WIDE = 1.155, SIDE = 40, POOL = 8, COLS = 2 * (SIDE + POOL), GAP = 3.1, TALL = 27;
const BEATS = ['drums', 'house', 'tabla', 'tinydrums', 'riddim', 'ethio', 'chicha', 'industrial', 'pinball', 'giftc', 'crowd'], SIGHT = 17, STRIDE = 2.1;
export const dice = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// ---------- the rock ----------
// data: [height in m, which sound, how loud 0..1, the second sound there + how much of it (0..0.5)] for every column of every row; wet: 1 = it stands in the water
export class Land {
  constructor(song) {
    const { rock, rows, cells } = song, n = rock.length; Object.assign(this, { song, cells, long: cells }); this.data = new Float32Array(cells * COLS * 4); this.wet = new Uint8Array(cells * COLS);
    // the stretch of pitch that is really there, and its middle: that is where the water runs
    const top = new Float32Array(rows), sum = new Float32Array(rows); for (const m of rock) for (let f = 0; f < cells; f++) for (let r = 0; r < rows; r++) { const v = m[f * rows + r]; if (v > top[r]) top[r] = v; sum[r] += v * v; }
    let lo = top.findIndex(v => v > 0.3), hi = rows - 1; while (hi > 0 && top[hi] <= 0.3) hi--; if (lo < 0) { lo = 10; hi = 70; } if (hi - lo < 24) { lo = Math.max(0, lo - 12); hi = Math.min(rows - 1, hi + 12); }
    let all = 0, half = 0; for (let r = lo; r <= hi; r++) all += sum[r]; let mid = lo; while (mid < hi && (half += sum[mid]) < all / 2) mid++; mid = clamp(mid, lo + (hi - lo) * 0.3, lo + (hi - lo) * 0.7); Object.assign(this, { lo, hi, mid });
    this.side = new Float32Array(n); const weight = new Float32Array(n);
    const kicks = this.kicks = this.beats(song);
    for (let f = 0; f < cells; f++) for (let c = 0; c < COLS; c++) {
      const u = this.across(c, f), k = c < SIDE ? c - SIDE : c >= COLS - SIDE ? c - (COLS - SIDE) + 1 : 0, at = (f * COLS + c) * 4, d = dice(f, c); let h = -1.5, who = 0, v = 0, two = 0, v2 = 0, wet = 0;
      if (k) {
        // u > 0 is the left bank as one walks forward: the low notes
        const out = Math.abs(k) / SIDE, row = k > 0 ? mid - out * (mid - lo) : mid + out * (hi - mid), a = Math.floor(row), w = row - a;
        for (let i = 0; i < n; i++) { const m = rock[i], x = m[f * rows + a] * (1 - w) + (m[f * rows + Math.min(rows - 1, a + 1)] ?? 0) * w; if (x > v) { v2 = v; two = who; v = x; who = i; } else if (x > v2) { v2 = x; two = i; } }
        const shore = 0.30 + 0.70 * clamp((Math.abs(k) - 0.5) / 7); h = 0.35 + 3.2 * out + d * 0.7 + v ** 1.7 * TALL * shore * (0.9 + 0.2 * dice(c, f + 0.5)); this.side[who] += Math.sign(k) * v * v; weight[who] += v * v;
      } else if (kicks[f] && Math.abs(u) > GAP) { wet = 1; who = kicks[f].who; v = 0.35 + 0.65 * kicks[f].v; h = (0.5 + (Math.abs(u) - GAP) * 1.15) * v + d * 0.35; }
      this.data[at] = h; this.data[at + 1] = who; this.data[at + 2] = v; this.data[at + 3] = two + 0.5 * (v2 / (v || 1)) ** 5; this.wet[f * COLS + c] = wet;
    }
    for (let i = 0; i < n; i++) this.side[i] /= weight[i] || 1;
  }
  // where a drum's low end sets in; of a beat without a low drum, nothing stands in the water
  beats({ rock, rows, cells, sounds }) {
    const out = new Array(cells).fill(null); sounds.forEach((s, who) => { if (![s.lead.type].some(t => BEATS.includes(t))) return; const low = f => { let v = 0; for (let r = 6; r < 27; r++) v = Math.max(v, rock[who][turn(f, cells) * rows + r]); return v; }; for (let f = 0; f < cells; f++) { const v = low(f); if (v > 0.45 && v - low(f - 1) > 0.09 && v >= (out[f]?.v ?? 0)) out[f] = { who, v }; } }); return out;
  }
  across(c, f) { return (c - (COLS - 1) / 2 + (f & 1 ? 0.25 : -0.25)) * WIDE; }
  // the canyon winds, and comes back to where it was
  bend(z) { const a = z / this.long * Math.PI * 2; return 13 * Math.sin(a) + 9 * Math.sin(2 * a + 1.3) + 4.5 * Math.sin(5 * a + 0.4); }
  height(x, z) { const f = turn(Math.round(z), this.cells), u = x - this.bend(z), c = Math.round(u / WIDE + (COLS - 1) / 2 - (f & 1 ? 0.25 : -0.25)); return c < 0 || c >= COLS ? 9 : this.data[(f * COLS + c) * 4]; }
}

// ---------- being in it ----------
export class World {
  // land comes later: until then there is only the lake. on(what, value): 'step', 'cell' (the line has come to a row), 'done'
  constructor({ on = () => {} } = {}) { Object.assign(this, { on, land: null, time: 0, rings: [], line: 0, row: -1, done: false, share: 0, walked: new Float32Array(0), pace: 5.5 }); this.me = { x: 0, z: 0, vx: 0, vz: 0, look: 0, tilt: 0.05, gone: 0, pace: 5.5 }; }
  begin(land) {
    const { me } = this; this.land = land; this.walked = new Float32Array(land.cells); this.speed = land.long / land.song.seconds; this.pace = clamp(this.speed, 4.2, 9); me.z = 6; me.x = land.bend(6); me.look = Math.atan2(land.bend(18) - me.x, 12); me.vx = me.vz = 0; this.rings = []; this.line = 0;
  }
  ring(x, z, k, v, who = -1) { this.rings.unshift({ x, z, k, v, who, at: this.time }); this.rings.length = Math.min(this.rings.length, 20); }
  // from a to b the short way round
  way(a, b) { const L = this.land.long; return turn(b - a + L / 2, L) - L / 2; }
  // hands: { x, z } (-1..1: right, forward); at: where the song is, 0..1
  tick(dt, hands, at = 0) {
    this.time += dt; this.move(dt, hands); const { land, me } = this; if (!land) return;
    this.line = at * land.long; const row = turn(Math.floor(this.line + 0.5), land.cells);
    if (row !== this.row) { const from = this.row; this.row = row; if (from >= 0) { const k = land.kicks[row]; if (k && Math.abs(this.way(me.z, row)) < 90) { const z = me.z + this.way(me.z, row); this.ring(land.bend(z) + 5.5, z, 0.35 + 0.4 * k.v, 6, k.who); this.ring(land.bend(z) - 5.5, z, 0.35 + 0.4 * k.v, 6, k.who); } this.on('cell', row); } }
    // light stays where one has been
    let lit = 0; for (let f = 0; f < land.cells; f++) { const d = Math.abs(this.way(me.z, f)), v = clamp(1.25 - d / SIGHT); if (v > this.walked[f]) this.walked[f] = Math.min(v, this.walked[f] + dt * 0.9); lit += this.walked[f]; }
    this.share = lit / land.cells; if (!this.done && this.share > 0.96) { this.done = true; this.on('done'); }
  }
  move(dt, h) {
    const { me, land } = this, len = Math.max(1, Math.hypot(h.x, h.z)), sn = Math.sin(me.look), cs = Math.cos(me.look), going = h.x || h.z, k = 1 - Math.exp(-dt * 6);
    me.pace += ((going ? this.pace * 1.45 : this.pace) - me.pace) * (1 - Math.exp(-dt * (going ? 0.4 : 4)));      // whoever keeps walking gets faster by themselves, and so catches up with the line: no key for it
    const tx = (sn * h.z - cs * h.x) / len * me.pace, tz = (cs * h.z + sn * h.x) / len * me.pace; me.vx += (tx - me.vx) * k; me.vz += (tz - me.vz) * k; const dx = me.vx * dt, dz = me.vz * dt;
    if (land) {
      // rock stops one; along it one slides. Whoever leans on it is led round, towards the middle of the water
      const free = (x, z) => [[0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55]].every(([a, b]) => land.height(x + a, z + b) < 0.3);
      const u = me.x - land.bend(me.z), in_ = -Math.sign(u) * Math.min(Math.abs(u), 3.2 * dt);
      if (free(me.x + dx, me.z + dz)) { me.x += dx; me.z += dz; } else if (free(me.x + dx + in_, me.z + dz)) { me.x += dx + in_; me.z += dz; } else if (free(me.x, me.z + dz)) me.z += dz; else if (free(me.x + dx, me.z)) me.x += dx; else if (Math.abs(u) > 1 && (going || !free(me.x, me.z))) me.x += in_;
      if (me.z >= land.long || me.z < 0) { const by = me.z < 0 ? land.long : -land.long; me.z += by; for (const r of this.rings) r.z += by; this.on('round', by); }
    } else { me.x += dx; me.z += dz; const r = Math.hypot(me.x, me.z); if (r > 60) { me.x *= 60 / r; me.z *= 60 / r; } }
    const was = me.gone; me.gone += Math.hypot(me.vx, me.vz) * dt; if (Math.floor(me.gone / STRIDE) !== Math.floor(was / STRIDE)) { const side = Math.floor(me.gone / STRIDE) % 2 ? 0.16 : -0.16; this.ring(me.x - cs * side, me.z + sn * side, 0.16, 2.2); this.on('step'); }
  }
  // how every sound is heard from here: near the line clear and all round one, far from it dull and from where it is. Its own bank is a little louder. What one has lit stays clear
  mix(set) {
    const { me, land } = this, dz = this.way(me.z, this.line), near = Math.exp(-((dz / 42) ** 2)), clear = this.done ? 1 : Math.max(near, this.share * 0.8), u = clamp((me.x - land.bend(me.z)) / 8, -1, 1), n = land.song.stems.length;
    for (let i = 0; i <= n; i++) {
      const side = i < n ? land.side[i] : 0, x = land.bend(me.z + dz) + side * 14 - me.x, d = Math.hypot(x, dz) || 1, right = (-Math.cos(me.look) * x + Math.sin(me.look) * dz) / d;
      if (this.done) set(i, 1, 0, 20000); else set(i, (0.35 + 0.65 * clear) * (1 + 0.22 * side * u), right * clamp(d / 30) * (0.75 - 0.35 * clear), 600 * (20000 / 600) ** clear);
    }
  }
}
