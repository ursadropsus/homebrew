// Two sticks, two pipes. `Sticks` = where both hands are: a controller's sticks, else W A S D and the arrow keys, else the mouse on a pipe. `Swing` = a pipe that follows one of them: wood with some weight,
// so it comes a little late, goes too far and settles. Used on the wall (wall.view.js) and in the battle.
import * as THREE from '../kit/three/three.module.js';
import { pad } from '../kit/pads.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), KEYS = [{ KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0] }, { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }];
export const calmed = (x, y) => { const r = Math.hypot(x, y); if (r < .12) return [0, 0]; const k = Math.min(1, (r - .12) / .83) / r; return [x * k, y * k]; };      // no stick rests quite in the middle

export class Sticks {
  held = new Set(); mouse = null;
  constructor(no = 0) { this.no = no; }
  get pad() { return pad(this.no); }
  key(code, on) { if (!KEYS.some(k => k[code])) return false; if (on) this.held.add(code); else this.held.delete(code); return true; }
  letGo() { this.held.clear(); this.mouse = null; }
  // [[x, y], [x, y]], up and right = 1. byHand = not from a controller, so nobody else plays the notes for it
  read() {
    const s = this.pad?.state, two = s ? [calmed(s.lx, s.ly), calmed(s.rx, s.ry)] : [[0, 0], [0, 0]]; this.byHand = [false, false];
    for (const i of [0, 1]) { let x = 0, y = 0; for (const [k, [a, b]] of Object.entries(KEYS[i])) if (this.held.has(k)) { x += a; y += b; } if (this.mouse?.side === i) [x, y] = this.mouse.at; const r = Math.hypot(x, y); if (r > .05) { two[i] = r > 1 ? [x / r, y / r] : [x, y]; this.byHand[i] = true; } }
    return two;
  }
}

const DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3(), Q = new THREE.Quaternion(), P = new THREE.Vector3();
export class Swing {
  x = 0; y = 0; vx = 0; vy = 0; out = 0; tx = 0; tz = 0; wx = 0; wz = 0;
  constructor(side) { this.side = side; }      // 0 = left
  get speed() { return Math.hypot(this.vx, this.vy); }
  // stiff: how fast it follows, loose: how long it goes on swinging
  follow([x, y], dt, stiff = 190, loose = 9.5) {
    const n = Math.ceil(dt / .006), h = dt / n, m = Math.min(1, Math.hypot(x, y)); const ox = this.vx, oy = this.vy;
    for (let i = 0; i < n; i++) { this.vx += ((x - this.x) * stiff - this.vx * loose) * h; this.vy += ((y - this.y) * stiff - this.vy * loose) * h; this.x += this.vx * h; this.y += this.vy * h; } this.out += (m - this.out) * (1 - Math.exp(-dt / .09));
    // its tassel hangs from the end and only feels the jerks
    this.wx += -(this.vx - ox) * .55 - (this.tx * 60 + this.wx * 2.6) * dt; this.wz += -(this.vy - oy) * .4 - (this.tz * 60 + this.wz * 2.6) * dt; this.wx = clamp(this.wx, -14, 14); this.wz = clamp(this.wz, -14, 14); this.tx = clamp(this.tx + this.wx * dt, -1.5, 1.5); this.tz = clamp(this.tz + this.wz * dt, -1.5, 1.5);
  }
  // puts pipe, tassel and arm of `who` (piper(..., { two: true })) where it is. right = where the picture's right is, as he stands: [ahead of him, to his left]
  pose(who, right = [0, -1]) {
    const { side } = this, pipe = who.pipes[side], arm = who.arms[side], own = side ? -1 : 1, x = this.x * 1.05; D.set(.52 + .2 * this.out + right[0] * x, -.8 + .66 * this.out + this.y * 1.1, .3 * own + right[1] * x); D.x = Math.max(D.x, .3); D.normalize(); pipe.quaternion.setFromUnitVectors(DOWN, D);
    pipe.tassel.quaternion.copy(Q.copy(pipe.quaternion).invert()); Q.setFromEuler(E.set(this.tx * -right[1], 0, this.tz)); pipe.tassel.quaternion.multiply(Q);
    P.copy(D).multiplyScalar(.2).add(pipe.position).sub(arm.position); arm.scale.set(1, P.length(), 1); arm.quaternion.setFromUnitVectors(UP, P.normalize());
  }
  // the end of the pipe, in the world
  end(who, to) { return who.pipes[this.side].localToWorld(to.set(0, -.67, 0)); }
}
const E = new THREE.Euler();
// a dial of eight notes, the first at the top, as GAMEPAD reads a stick
export const dial = ([x, y], was = null) => { const r = Math.hypot(x, y); if (r < .45 || (r < .62 && was == null)) return null; const a = (Math.atan2(x, y) / (Math.PI / 4) + 8) % 8, d = Math.round(a) % 8; return was != null && d !== was && Math.abs(((a - was + 12) % 8) - 4) < .6 ? was : d; };
export const angleOf = d => [Math.sin(d * Math.PI / 4), Math.cos(d * Math.PI / 4)];
