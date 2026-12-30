// The fort round the wall (wall.view.js): towers, houses, a yard, all of it asleep until he plays. Every note lights another window (`light`), chimneys begin to smoke, birds go up at the first note (`birds`), and the folk come out into the yard to see who that is.
// Measures: he stands at 0, 0, 0 on the wall, looking along +x, over the yard; the camera goes out that way, so everybody in the yard has their back to it.
import * as THREE from '../kit/three/three.module.js';
import { clansman, toy } from './battle.toys.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a), H = Math.PI / 2, YARD = -3.3, FOLK = 26, BIRDS = 18;
const STONE = ['#59606f', '#4c5362', '#666b78', '#535a69', '#5f6270'], stone = () => STONE[Math.floor(Math.random() * 5)], SNOW = '#eef4fd', box = (a, b, c) => new THREE.BoxGeometry(a, b, c), round = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), blob = (n = 12) => new THREE.SphereGeometry(1, n, Math.round(n * .7));

// smoke: throws one puff, as wall.view.js has them. knock(near, where) = a shutter, somewhere
export function createFort({ scene, put, mat, smoke, knock }) {
  const windows = [], chimneys = [], doors = [], pane = (x, y, z, turn, w = .26, h = .4) => windows.push({ x, y, z, turn, w, h, to: 0, v: 0, own: Math.random() * 9 });
  // the wall: what he walks on, a parapet with a gap where he stands (so that he has the sky behind him), its face down to the yard
  const w = []; for (let z = -9; z < 9; z += .62) for (let r = 0; r < 4; r++) w.push([box(.7, .1, .57), stone(), 0, -.72 + r * .74, -.055 + rnd(-.012, .012), z + (r % 2) * .3, { r: [0, rnd(-.02, .02), 0] }]);
  for (let z = -9; z < 9; z += .46) w.push([box(.36, .24, .43), stone(), 0, -1.32 + rnd(-.015, .015), .12, z]); for (let z = -9; z < 9; z += .46) w.push([box(.36, .24, .43), stone(), 0, -1.32 + rnd(-.015, .015), .37, z + .23]);
  const teeth = [-7.4, -5.85, -4.3, -2.75, -1.2, 1.2, 2.75, 4.3, 5.85, 7.4]; for (const z of teeth) for (let r = 0; r < 3; r++) for (const s of [-1, 1]) w.push([box(.4, .25, .4), stone(), 0, -1.32 + rnd(-.015, .015), .62 + r * .26, z + s * .21 + (r % 2 ? .02 : -.02)]);
  for (let y = -.32, r = 0; y > YARD - .3; y -= .42, r++) for (let z = -9; z < 9; z += .9) w.push([box(.3, .4, .87), stone(), 0, 1.72 + rnd(-.03, .03), y, z + (r % 2) * .45]); put(w);
  const d = [[blob(16), SNOW, 0, -.02, -.03, 0, { s: [.34, .075, .42] }]]; for (let i = 0; i < 34; i++) d.push([blob(10), '#e9f0fb', 0, i % 2 ? -1.05 : rnd(-1, 1.2), -.035, i % 2 ? rnd(-8, 8) : (i % 4 ? 1 : -1) * rnd(1.1, 8), { s: [rnd(.15, .4), rnd(.05, .12), rnd(.3, .8)] }]);
  for (const z of teeth) d.push([blob(), SNOW, 0, -1.32, 1.27, z, { s: [.24, .1, .43] }]); for (let i = 0; i < teeth.length - 1; i++) d.push([blob(10), SNOW, 0, -1.32, .5, (teeth[i] + teeth[i + 1]) / 2, { s: [.21, .07, i === 4 ? .75 : .34] }]); put(d);

  // a tower at either end: the prince's is the tall one
  const tower = (x, z, r, top, n) => { const t = []; for (let y = YARD, k = 0; y < top; y += .5, k++) for (let i = 0; i < n; i++) { const a = (i + (k % 2) / 2) / n * Math.PI * 2; t.push([box(.34, .47, 2 * Math.PI * r / n * .97), stone(), 0, Math.cos(a) * r, y + .25, -Math.sin(a) * r, { r: [0, a, 0] }]); } t.push([round(r + .32, r + .1, .4, 20), '#4a5264', 0, 0, top + .15, 0], [new THREE.ConeGeometry(r + .5, r * 1.75, 20), '#3f3757', 0, 0, top + .35 + r * .87, 0], [round(.02, .02, .9, 5), '#23272e', 1, 0, top + .8 + r * 1.75, 0], [box(.02, .3, .55), '#c8362c', 0, 0, top + 1.05 + r * 1.75, .3]); put(t, x, 0, z); };
  tower(-1, 8.6, 1.75, 5.4, 18); tower(-1, -8.4, 1.45, 3.1, 16); for (const [y, a] of [[4.1, .15], [2.5, -.25], [.7, .3], [-1, -.1]]) pane(-1 + Math.cos(a + .35) * 1.95, y, 8.6 - Math.sin(a + .35) * 1.95, a + .35 + H, .3, .52); for (const [y, a] of [[2.1, -.3], [.3, -.05]]) pane(-1 + Math.cos(a) * 1.64, y, -8.4 - Math.sin(a) * 1.64, a + H, .28, .46);

  // houses along both sides of the yard, leaning on whatever is next to them. Their fronts look at the middle
  const PLASTER = ['#8a7f78', '#7d7486', '#94867a', '#75788a'], homes = [[3.6, 1, 1.9, 2.5], [6.3, 1, 2.2, 2.1], [9.3, 1, 2, 2.7], [3.4, -1, 2.1, 2], [6.2, -1, 1.8, 2.8], [9, -1, 2.3, 2.2]];
  homes.forEach(([x, s, long, tall], i) => {
    const z0 = s * (6 + (i % 3) * .28), deep = 2.4, h = [], lean = rnd(-.025, .025), colour = PLASTER[i % 4]; h.push([box(long, tall, deep), colour, 0, 0, tall / 2, s * deep / 2, { r: [0, 0, lean] }]); for (const q of [-1, 1]) h.push([box(.1, tall, .1), '#3d2c26', 0, q * long / 2, tall / 2, -s * .02], [box(long + .1, .09, .1), '#3d2c26', 0, 0, tall * (q > 0 ? .97 : .52), -s * .03]);
    const tilt = .85, side = Math.hypot(deep / 2 + .2, (deep / 2 + .2) * Math.tan(tilt)); for (const q of [-1, 1]) h.push([box(long + .4, .12, side), '#463a4c', 0, 0, tall + (deep / 2) * Math.tan(tilt) / 2 - .06, s * deep / 2 + q * (deep / 4 + .05), { r: [q * tilt, 0, 0] }], [box(long + .32, .13, side * .93), SNOW, 0, 0, tall + (deep / 2) * Math.tan(tilt) / 2 + .06, s * deep / 2 + q * (deep / 4 + .08), { r: [q * tilt, 0, 0] }]);      // roof and the snow on it
    for (const q of [-1, 1]) h.push([box(.06, deep * .45, deep * .8), colour, 0, q * (long / 2 - .03), tall + deep * .16, s * deep / 2]); h.push([box(.42, 1.5, .42), stone(), 0, long * .28, tall + 1.35, s * deep * .6], [blob(8), SNOW, 0, long * .28, tall + 2.1, s * deep * .6, { s: [.27, .1, .27] }]); chimneys.push({ x: x + long * .28, y: YARD + tall + 2.2, z: z0 + s * deep * .6, on: 0, own: Math.random() });
    h.push([box(.62, 1.15, .08), '#2e211c', 0, -long * .22, .57, -s * .03]); doors.push([x - long * .22, z0 - s * .3]); put(h, x, YARD, z0); const face = s > 0 ? Math.PI : 0; for (const [a, b] of [[.28, .28], [-.26, .76], [.24, .76]]) pane(x + long * a, YARD + tall * b, z0 - s * .07, face, .34, .42);
    pane(x + long / 2 + .035, YARD + tall * .72, z0 + s * .8, H, .32, .42); pane(x + long / 2 + .035, YARD + tall + .45, z0 + s * 1.2, H, .24, .28);      // the gable, which the camera sees
  });
  // the yard, trodden, and a well
  const g = [[box(26, .3, 20), '#b9c3d6', 0, 11, -.15, 0]]; for (let i = 0; i < 34; i++) g.push([blob(9), '#dfe8f5', 0, rnd(2, 20), 0, rnd(-6.5, 6.5), { s: [rnd(.4, 1.3), rnd(.05, .16), rnd(.4, 1.3)] }]); g.push([round(.5, .55, .55, 12), stone(), 0, 4.2, .28, 2.6], [round(.56, .56, .08, 12), SNOW, 0, 4.2, .58, 2.6], [box(.07, 1.3, .07), '#3d2c26', 0, 4.2, .9, 2.1], [box(.07, 1.3, .07), '#3d2c26', 0, 4.2, .9, 3.1], [new THREE.ConeGeometry(.75, .5, 4), SNOW, 0, 4.2, 1.75, 2.6, { r: [0, .785, 0] }]); put(g, 0, YARD, 0);

  // ---------- what moves ----------
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), S = new THREE.Vector3(), ink = new THREE.Color();
  const panes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), windows.length); windows.forEach((q, i) => { M.compose(V.set(q.x, q.y, q.z), Q.setFromEuler(E.set(0, q.turn, 0)), S.set(q.w, q.h, 1)); panes.setMatrixAt(i, M); panes.setColorAt(i, ink.set('#10131f')); }); panes.frustumCulled = false; scene.add(panes);
  const HAIR = ['#c8501e', '#a33a14', '#dd7a2a', '#7a4326', '#3a2820', '#d9a35a', '#b9b2a6'], geo = clansman(), tint = new Float32Array(FOLK * 3); for (let i = 0; i < FOLK; i++) { ink.set(HAIR[i % 7]); tint.set([ink.r, ink.g, ink.b], i * 3); } geo.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 3)); const crowd = new THREE.InstancedMesh(geo, mat, FOLK); crowd.castShadow = crowd.receiveShadow = true; crowd.frustumCulled = false; crowd.count = 0; scene.add(crowd);
  // where each comes from and stands in the end: nobody in the middle, between him and us
  const folk = Array.from({ length: FOLK }, (_, i) => { const s = i % 2 ? 1 : -1, row = Math.floor(i / 2), [x, z] = doors[(s > 0 ? 0 : 3) + row % 3], far = 5.5 + (row % 7) * 1.35 + rnd(-.3, .3); return { x, z, tx: far, tz: s * ((row > 6 ? 3.3 : 1.7) + rnd(-.35, .6)), at: .16 + .5 * ((i * 7) % FOLK) / FOLK, go: 0, big: rnd(.8, 1.08), own: Math.random() * 6 }; });
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .07, 0, 0, -.07, .34, .16, -.02, 0, 0, .07, 0, 0, -.07, -.34, .16, -.02], 3)); const flock = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ color: '#131726', side: THREE.DoubleSide }), BIRDS); flock.frustumCulled = false; flock.count = 0; scene.add(flock); let flown = 99;
  const birds = Array.from({ length: BIRDS }, (_, i) => ({ z: rnd(-6, 6), y: rnd(-.5, 1), vy: rnd(1.3, 2.4), vz: rnd(-1.1, 1.1) - 1, vx: rnd(-1.6, -.5), beat: rnd(13, 19), late: rnd(0, .7), own: i }));

  let lit = 0; const order = windows.map((q, i) => i).sort((a, b) => Math.hypot(windows[a].x, windows[a].z * .7) + rnd(0, 3) - Math.hypot(windows[b].x, windows[b].z * .7) - rnd(0, 3));
  return {
    windows, teeth,
    get lit() { return lit / windows.length; },
    light(n = 1) { while (n-- > 0 && lit < order.length) { const q = windows[order[lit++]]; q.to = 1; knock(clamp(1 - Math.hypot(q.x, q.z) / 16), clamp(-q.z / 8, -1)); } },
    birds() { flown = 0; },
    // song: how far the song is, 0..1; hop: a note, fading
    move(dt, t, song, hop) {
      let changed = false; windows.forEach((q, i) => { if (q.v === q.to && !q.to) return; q.v += (q.to - q.v) * (1 - Math.exp(-dt / .35)); const f = q.v * (1 + .1 * Math.sin(t * 7 + q.own) * Math.sin(t * 4.3 + q.own * 2)); ink.setRGB(.012 + 2.1 * f, .016 + 1.02 * f, .035 + .3 * f); panes.setColorAt(i, ink); changed = true; }); if (changed) panes.instanceColor.needsUpdate = true;
      for (const c of chimneys) { if (song > .1 + .45 * c.own && Math.random() < dt * 5) smoke({ x: c.x + rnd(-.08, .08), y: c.y, z: c.z }); }
      let n = 0; for (const q of folk) { if (song < q.at) continue; q.go = clamp(q.go + dt / 5.5); const u = q.go * q.go * (3 - 2 * q.go), walking = q.go < 1, step = Math.abs(Math.sin(t * 7 + q.own)), x = q.x + (q.tx - q.x) * u, z = q.z + (q.tz - q.z) * u, way = Math.atan2(-(q.tz - q.z), q.tx - q.x), home = Math.PI - Math.atan2(-z, x) * .8, turn = clamp((q.go - .85) / .15); E.set(0, way + (home - way) * turn, walking ? 0 : .13 + .03 * Math.sin(t * 1.3 + q.own)); M.compose(V.set(x, YARD + (walking ? step * .07 : hop * .1 * (.4 + .6 * Math.abs(Math.sin(q.own * 9)))), z), Q.setFromEuler(E), S.setScalar(q.big)); crowd.setMatrixAt(n++, M); } if (n || crowd.count) { crowd.count = n; crowd.instanceMatrix.needsUpdate = true; }
      flown += dt; if (flown < 16) { birds.forEach((q, i) => { const s = Math.max(0, flown - q.late), k = s * (1 - .02 * s); E.set(.2 * Math.sin(s + q.own), H + .9, 0); M.compose(V.set(-2.2 + q.vx * k, q.y + q.vy * k * (1 - .035 * s) + .15 * Math.sin(s * 3 + q.own), q.z + q.vz * k), Q.setFromEuler(E), S.set(1, 1.5 * Math.sin(s * q.beat), s > 0 ? 1 : .001)); flock.setMatrixAt(i, M); }); flock.count = BIRDS; flock.instanceMatrix.needsUpdate = true; } else flock.count = 0;
    },
  };
}
