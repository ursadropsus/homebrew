// THE WALL: the first chapter, and the slowest (docs/wee-piper.md). A castle wall in the snow before dawn, and only him, asleep on his feet. Nothing is explained: a drawn controller moves its two sticks, each in the colour of its pipe.
// Each stick wakes one eye and moves one pipe, whichever way, with the wood's own weight (sticks.js). Awake, he shakes off the snow and begins to blow: at first the pipes only creak, then the bag wheezes, then what was a wiggle is a tune.
// The notes are the rack's own (RACK: GAMEPAD's sticks on BAGPIPES); here they are let through once there is air (`air`), sagging as long as the bag isn't full. Left alone he falls asleep again. No goal, no score; the longer it is played, the nearer the morning.
import * as THREE from '../kit/three/three.module.js';
import { Lens } from './battle.view.js';
import { NOISE, felt, piper, toy } from './battle.toys.js';
import { COLOURS } from './battle.js';
import { Sticks, Swing, dial } from './sticks.js';
import { rumble } from '../kit/pads.js';
import { slotOf } from '../devices/gamepad.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (dt, s) => 1 - Math.exp(-dt / s), rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2, DOTS = 260, FLAKES = 900;
const SPEAKS = .3, STARS = 150;      // from this much air on the pipes speak; s of playing until it is morning
const hands = [[slotOf('lx'), 'pipes1'], [slotOf('rx'), 'pipes1']];
export const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'pipes1', type: 'pipes', n: 1, x: 0, y: 0, opts: {}, params: { kind: 1, auto2: 0, tune: 1, bag: .05, drone: .4, orn: .35, tone: .4, room: .7, level: .82 } },
    { id: 'gamepad1', type: 'gamepad', n: 1, x: 0, y: 17, opts: { target: 'pipes1', hands }, params: { on: 0 } },
    { id: 'nebula1', type: 'nebula', n: 1, x: 0, y: 34, opts: { wetOnly: true }, params: {} },
  ],
  channels: [{ id: 'ch1', params: { level: .8, pan: 0, send: .5, mute: 0, solo: 0 } }], wires: [['pipes1', 'ch1']], spaceFx: ['nebula1'], masterFx: [], master: { tone: 0, volume: .75 }, panel: { key: 110, tempo: 80, swing: 0 },
};

// ---------- what is heard besides the pipes: wind, wood, leather and breath ----------
class Cold {
  constructor(studio) {
    const ac = this.ac = studio.ac, out = this.out = ac.createGain(), n = ac.sampleRate; out.gain.value = 0; out.gain.setTargetAtTime(.8 * studio.master.p.volume.value, ac.currentTime, .8); out.connect(studio.master.dev.ins.return.node);
    const b = this.hiss = ac.createBuffer(1, n * 3, n), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // one tick of dry wood: a few short tones. Many of them, as close together as the pipe is quick, are a creak
    const w = this.wood = ac.createBuffer(1, Math.round(n * .07), n), g = w.getChannelData(0); for (let i = 0; i < g.length; i++) { const t = i / n; g[i] = (Math.sin(TAU * 310 * t) * Math.exp(-t * 90) + .6 * Math.sin(TAU * 742 * t) * Math.exp(-t * 130) + .35 * Math.sin(TAU * 1530 * t) * Math.exp(-t * 210) + .25 * d[i] * Math.exp(-t * 420)) * Math.min(1, t * 4000) * .6; }
    this.winds = [[260, .9, .30, -.35], [620, 5, .075, .4], [980, 9, .035, -.1]].map(([hz, q, v, pan]) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(), p = ac.createStereoPanner(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q; a.gain.value = 0; p.pan.value = pan; s.connect(f).connect(a).connect(p).connect(out); s.start(0, Math.random() * 2); return { s, f, a, hz, v }; });
  }
  gust(k) { const t = this.ac.currentTime; this.winds.forEach((w, i) => { w.f.frequency.setTargetAtTime(w.hz * (.75 + .6 * k), t, .5); w.a.gain.setTargetAtTime(w.v * (i ? k * k : .35 + .65 * k), t, .4); }); }
  tick(side, y, loud) { const { ac } = this, s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = this.wood; s.playbackRate.value = (side ? 1.32 : .94) * 2 ** (y * .28) * rnd(.96, 1.05); g.gain.value = loud; p.pan.value = side ? .35 : -.35; s.connect(g).connect(p).connect(this.out); s.start(); s.onended = () => p.disconnect(); }
  air(from, to, q, long, loud, soft = .08) { const { ac } = this, t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.hiss; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + soft); g.gain.exponentialRampToValueAtTime(1e-4, t + long); s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * 2); s.stop(t + long + .02); s.onended = () => g.disconnect(); }
  // a reed that would like to, and hasn't the breath for it
  squeak(k) { const { ac } = this, t = ac.currentTime + .1, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), hz = rnd(210, 260) * (1 + k); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz * .8, t); o.frequency.linearRampToValueAtTime(hz, t + .1); o.frequency.exponentialRampToValueAtTime(hz * .55, t + .42); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.5; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 + .07 * k, t + .05); g.gain.exponentialRampToValueAtTime(1e-4, t + .42); o.connect(f).connect(g).connect(this.out); o.start(t); o.stop(t + .45); o.onended = () => g.disconnect(); }
  close() { this.out.gain.setTargetAtTime(0, this.ac.currentTime, .08); setTimeout(() => { this.winds.forEach(w => w.s.stop()); this.out.disconnect(); }, 600); }
}

// the picture of a controller: only what is needed is lit. Without one: the keys that do the same
const PICTURE = `<svg class="wsticks" viewBox="0 0 320 190" aria-hidden="true">
  <g class="body"><path d="M88 26 C70 22 50 27 42 46 C28 78 14 128 22 156 C27 174 48 176 60 160 C72 144 82 130 100 130 L220 130 C238 130 248 144 260 160 C272 176 293 174 298 156 C306 128 292 78 278 46 C270 27 250 22 232 26 Z"/><path d="M118 30 H202 L196 70 H124 Z"/><path d="M66 58 v24 M54 70 h24"/><circle cx="254" cy="58" r="5"/><circle cx="254" cy="82" r="5"/><circle cx="242" cy="70" r="5"/><circle cx="266" cy="70" r="5"/></g>
  <g class="stick l"><circle class="well" cx="116" cy="104" r="25"/><circle class="cap" cx="116" cy="104" r="16"/></g><g class="stick r"><circle class="well" cx="204" cy="104" r="25"/><circle class="cap" cx="204" cy="104" r="16"/></g></svg>
  <svg class="wkeys" viewBox="0 0 320 120" aria-hidden="true">${[['l', 78, 'WASD'], ['r', 242, '↑←↓→']].map(([c, x, k]) => `<g class="${c}">${[[0, 34], [-40, 74], [0, 74], [40, 74]].map(([dx, y], i) => `<g data-k="${i}"><rect x="${x + dx - 17}" y="${y - 17}" width="34" height="34" rx="7"/><text x="${x + dx}" y="${y + 6}">${k[i]}</text></g>`).join('')}</g>`).join('')}</svg>`;

// exit: as for the battle. on: the way on
export function createWall({ studio, rest, say, exit, on }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)'); let show = null; const find = id => studio.inst.get(id);

  function open(onClose) {
    if (show) return; const calm = still.matches, box = document.createElement('div'); box.className = 'battle wall'; box.tabIndex = -1; box.setAttribute('role', 'application'); box.setAttribute('aria-label', `A wee piper asleep on a castle wall. Two sticks, or W A S D and the arrow keys, or the mouse, move his two pipes; esc goes ${exit[1]}`);
    box.innerHTML = `<canvas></canvas><p class="ballad" role="status"></p>${PICTURE}<button class="rideback" title="${exit[1]} (esc)">esc: ${exit[0]}</button><button class="wayon" title="on to the battle (enter, or the small right key of the controller)">the battle</button>`;
    const $ = s => box.querySelector(s); let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: box.firstChild, antialias: false, powerPreference: 'high-performance' }); } catch (err) { console.warn('no wall:', err); say('it needs WebGL', 'which is off in this browser'); onClose?.(); return; }
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; document.body.append(box); rest(true); box.focus({ preventScroll: true });

    // ---------- the wall ----------
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .3, 120), lens = new Lens(renderer, cam), cold = new Cold(studio), sticks = new Sticks(), swings = [new Swing(0), new Swing(1)];
    const cloth = document.createElement('canvas'); cloth.width = cloth.height = 64; { const x = cloth.getContext('2d'); x.fillStyle = '#6b2a2a'; x.fillRect(0, 0, 64, 64); for (const [c, at, w, a] of [['#1f3d3a', 8, 14, .75], ['#1f3d3a', 40, 14, .75], ['#e8b03a', 30, 2, .8], ['#efe6d2', 60, 2, .6]]) { x.globalAlpha = a; x.fillStyle = c; x.fillRect(at, 0, w, 64); x.fillRect(0, at, 64, w); } }
    const tartan = new THREE.CanvasTexture(cloth); tartan.colorSpace = THREE.SRGBColorSpace; tartan.wrapS = tartan.wrapT = THREE.RepeatWrapping; const C = c => new THREE.Color(c);
    const L = { tartan: { value: tartan }, up: { value: C('#1a2850') }, low: { value: C('#46597f') }, sunny: { value: C('#8fb0e8') }, cloudy: { value: 0 }, snow: { value: 1 }, time: { value: 0 } }, his = { value: .7 }, mat = felt(L), hisMat = felt({ ...L, snow: his });
    const NIGHT = { up: C('#101b3d'), low: C('#3b4c74'), key: C('#9fbcf0') }, DAWN = { up: C('#5b7fc0'), low: C('#f0a888'), key: C('#ffc794') };
    const box3 = (a, b, c) => new THREE.BoxGeometry(a, b, c), put = (parts, x = 0, y = 0, z = 0, m = mat) => { const o = new THREE.Mesh(toy(parts), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; }, STONE = ['#59606f', '#4c5362', '#666b78', '#535a69', '#5f6270'], stone = () => STONE[Math.floor(Math.random() * 5)];
    const stones = []; for (let z = -6; z < 6; z += .62) for (let r = 0; r < 4; r++) stones.push([box3(.7, .1, .57), stone(), 0, -.72 + r * .74, -.055 + rnd(-.012, .012), z + (r % 2) * .3, { r: [0, rnd(-.02, .02), 0] }]);      // what he stands on
    for (let z = -6.2; z < 6.4; z += .46) for (let r = 0; r < 2; r++) stones.push([box3(.36, .24, .43), stone(), 0, -1.32 + rnd(-.015, .015), .12 + r * .25, z + (r % 2) * .23]);
    for (let k = -4; k <= 4; k++) for (let r = 0; r < 3; r++) for (const s of [-1, 1]) stones.push([box3(.4, .25, .4), stone(), 0, -1.32 + rnd(-.015, .015), .62 + r * .26, k * 1.5 + .75 + s * .21 + (r % 2 ? .02 : -.02)]);
    put(stones); const drift = []; drift.push([new THREE.SphereGeometry(1, 16, 9), '#eef4fd', 0, -.02, -.03, 0, { s: [.34, .075, .42] }]); for (let i = 0; i < 26; i++) drift.push([new THREE.SphereGeometry(1, 10, 7), '#e9f0fb', 0, i % 2 ? -1.05 : rnd(-1, 1.2), -.035, i % 2 ? rnd(-5, 5) : (i % 4 ? 1 : -1) * rnd(1.1, 5), { s: [rnd(.15, .4), rnd(.05, .12), rnd(.3, .8)] }]); for (let k = -4; k <= 4; k++) drift.push([new THREE.SphereGeometry(1, 12, 8), '#eef4fd', 0, -1.32, 1.27, k * 1.5 + .75, { s: [.24, .1, .43] }]); for (let k = -4; k <= 4; k++) drift.push([new THREE.SphereGeometry(1, 10, 7), '#eef4fd', 0, -1.32, .5, k * 1.5, { s: [.21, .07, .34] }]); put(drift);
    // the prince's tower, where somebody has forgotten a candle, and a lantern on a pole
    const tower = [[new THREE.CylinderGeometry(1.5, 1.7, 9, 18), '#3f4759', 0, 0, 1.5, 0], [new THREE.CylinderGeometry(1.75, 1.6, .5, 18), '#4a5264', 0, 0, 6, 0], [new THREE.ConeGeometry(1.95, 2.9, 18), '#3a3350', 0, 0, 7.7, 0]]; put(tower, -9, 0, 4.6); const pane = new THREE.Mesh(new THREE.PlaneGeometry(.3, .52), new THREE.MeshBasicMaterial({ color: '#ffb75a' })); pane.position.set(-7.42, 3.5, 4.1); pane.rotation.y = Math.PI / 2 + .3; scene.add(pane);
    put([[new THREE.CylinderGeometry(.022, .028, 1.7, 7), '#3a2a22', 0, 0, .85, 0], [box3(.02, .02, .34), '#23272e', 1, 0, 1.66, .16], [new THREE.CylinderGeometry(.075, .085, .018, 8), '#23272e', 1, 0, 1.31, .3], [new THREE.ConeGeometry(.1, .09, 8), '#23272e', 1, 0, 1.56, .3], ...[0, 1, 2, 3].map(i => [box3(.01, .2, .01), '#23272e', 1, .062 * Math.cos(i * 1.57 + .78), 1.41, .3 + .062 * Math.sin(i * 1.57 + .78)]), [new THREE.SphereGeometry(1, 10, 8), '#ffb347', 5, 0, 1.39, .3, { s: [.035, .055, .035] }]], -.62, 0, -1.5);
    const him = piper(hisMat, ['#d95a1c', '#b63f12'], false, { two: true, wide: true }); scene.add(him.all);
    const key = new THREE.DirectionalLight('#9fbcf0', 2), sky = new THREE.HemisphereLight('#fff', '#3a4258', 1), lamp = new THREE.PointLight('#ffb060', 5, 7, 1.7), face = new THREE.PointLight('#ffd8b0', 1.6, 5, 1.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -3, near: .5, far: 20 }); key.shadow.bias = -.0008; key.shadow.normalBias = .02; key.position.set(4, 5.5, 4.5); lamp.position.set(-.5, 1.4, -1.15); face.position.set(2.2, 1.7, -.9); scene.add(key, key.target, sky, lamp, face); scene.fog = new THREE.FogExp2('#3b4c74', .035);
    const W = { time: L.time, dawn: { value: 0 }, up: L.up, low: L.low, wind: { value: 0 }, tall: { value: 900 } };
    const back = new THREE.Mesh(new THREE.PlaneGeometry(90, 46), new THREE.ShaderMaterial({ depthWrite: false, uniforms: W, vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform vec3 up, low; uniform float time, dawn; varying vec2 at; ${NOISE}
      float ridge(float x, float k) { return noise(vec2(x * .09, k)) * 5. + noise(vec2(x * .27, k + 4.)) * 1.9 + noise(vec2(x * .9, k + 7.)) * .5; }
      void main() { float h = at.y; vec3 c = mix(low, up, smoothstep(-3., 13., h)); vec2 g = floor(at * 2.2); float n = hash(g); c += vec3(.8, .88, 1.) * step(.972, n) * smoothstep(.3, .05, length(fract(at * 2.2) - .5)) * (.5 + .4 * sin(time * 1.6 + n * 90.)) * smoothstep(1., 9., h) * (1. - dawn); float cl = noise(at * vec2(.07, .2) + vec2(time * .02, 0.)) * .6 + noise(at * vec2(.2, .5) + vec2(time * .035, 3.)) * .4; c = mix(c, low * 1.12, smoothstep(.45, .8, cl) * .5);
        c += vec3(1., .55, .25) * dawn * .5 * exp(-length((at - vec2(7., -2.)) * vec2(.5, 1.)) * .22);
        for (int i = 0; i < 3; i++) { float k = float(i), y = ridge(at.x + k * 17., k * 3. + 1.) - 3.2 - k * 2.4; vec3 r = mix(up, low, .55 - k * .16) * (.95 - k * .12); r = mix(r, mix(vec3(.55, .66, .9), vec3(1., .74, .62), dawn) * (.55 + .35 * dawn), smoothstep(.42, .72, noise(vec2(at.x * 1.1 + k * 9., h * 1.6)) + .1 * (h - y) + .28) * .75); c = mix(c, r, smoothstep(.09, -.09, h - y)); }
        gl_FragColor = vec4(mix(c, low, smoothstep(-2., -10., h) * .85), 1.); }` })); back.position.set(-32, 3, 0); back.rotation.y = Math.PI / 2; back.renderOrder = -5; scene.add(back);
    // the snow that falls, on the graphics card; and what is thrown up or breathed out, by hand
    const fall = new THREE.BufferGeometry(), seed = new Float32Array(FLAKES * 3), more = new Float32Array(FLAKES); for (let i = 0; i < FLAKES; i++) { seed.set([Math.random(), Math.random(), Math.random()], i * 3); more[i] = Math.random(); } fall.setAttribute('position', new THREE.BufferAttribute(seed, 3)); fall.setAttribute('own', new THREE.BufferAttribute(more, 1));
    const snowing = new THREE.Points(fall, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: W, vertexShader: 'attribute float own; uniform float time, wind, tall; varying float v; void main() { vec3 p = position; p.y = fract(p.y - time * (.075 + .05 * own)); p.z = fract(p.z - wind * (.8 + .4 * own) + .012 * sin(time * 1.3 + own * 40.)); vec4 m = viewMatrix * vec4(mix(vec3(-7., -.2, -4.5), vec3(2.6, 4.2, 4.5), p), 1.); v = .35 + .55 * own; gl_Position = projectionMatrix * m; gl_PointSize = min(26., (.014 + .016 * own) * tall / -m.z); }', fragmentShader: 'uniform vec3 low; varying float v; void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(mix(vec3(.75, .84, 1.), low * 1.3, .3), v * smoothstep(.5, .15, d)); }' })); snowing.frustumCulled = false; scene.add(snowing);
    const dots = Array.from({ length: DOTS }, () => ({ t: 9, long: 1 })), cloud = new THREE.BufferGeometry(), at = new Float32Array(DOTS * 3), ink = new Float32Array(DOTS * 4), big = new Float32Array(DOTS); cloud.setAttribute('position', new THREE.BufferAttribute(at, 3)); cloud.setAttribute('ink', new THREE.BufferAttribute(ink, 4)); cloud.setAttribute('big', new THREE.BufferAttribute(big, 1)); let nextDot = 0;
    const puffs = new THREE.Points(cloud, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: W, vertexShader: 'attribute vec4 ink; attribute float big; uniform float tall; varying vec4 c; void main() { vec4 m = viewMatrix * vec4(position, 1.); c = ink; gl_Position = projectionMatrix * m; gl_PointSize = big * tall / -m.z; }', fragmentShader: 'varying vec4 c; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c.rgb, c.a * pow(max(0., 1. - d), 1.4)); }' })); puffs.frustumCulled = false; scene.add(puffs);
    const puff = (p, o) => { Object.assign(dots[nextDot = (nextDot + 1) % DOTS], { t: 0, x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, g: 0, drag: 1, size: .1, grow: 0, long: 1, a: .3, c: [.8, .87, 1] }, o); }, V = new THREE.Vector3(), ends = [new THREE.Vector3(), new THREE.Vector3()], colour = COLOURS.map(c => { const q = new THREE.Color(c); return [q.r, q.g, q.b]; });

    // ---------- him ----------
    // woken = how awake each eye is, done = how much each stick has been moved (the picture goes when it's enough), air = in the bag, shaken = s since he shook off the snow
    const woken = [0, 0], lids = [0, 0], done = [0, 0], travel = [0, 0], notes = [null, null], heard = [null, null], lent = [null, null]; let air = 0, up = false, shaken = 99, idle = 0, puffing = 0, breath = 0, breathT = 2, played = 0, dawn = 0, blink = 3, twang = 0, spoke = false, gust = .4, hintT = 0, line = 0, over = false, frame = 0, last = performance.now(), sharp = Math.min(devicePixelRatio, 1.5), slow = 0, wasOn = true, creakT = 0;
    const words = t => { const p = $('.ballad'); if (t) p.textContent = t; p.classList.toggle('on', !!t); line = t ? 7 : 0; }, feel = (h, l, ms) => { const f = find('gamepad1')?.p.feel.value ?? 0; if (f > .02) rumble(sticks.no, h * f * 1.6, l * f * 1.6, ms); };
    const lift = i => { const p = find('pipes1'); if (lent[i] != null && p) studio.lift(p, `hand${i}`); lent[i] = null; };
    function sound(two) {      // air decides what comes out; a controller's notes are GAMEPAD's own, the others are played from here
      const p = find('pipes1'), g = find('gamepad1'); if (!p || !g) return; const speaks = up && air > SPEAKS; if (!!g.p.on.value !== speaks) { g.p.on.set(speaks ? 1 : 0, 'quiet'); if (speaks) g.dev?.moved(); else p.dev?.noteOff && [0, 1].forEach(lift); }
      const full = clamp((air - SPEAKS) / (1 - SPEAKS)), bag = .1 + .5 * full ** .8 + .03 * breath; if (Math.abs(p.p.bag.value - bag) > .004) p.p.bag.set(bag, 'quiet');
      for (const i of [0, 1]) { const d = speaks && sticks.byHand[i] ? dial(two[i], lent[i]) : null; if (d === lent[i]) continue; if (d == null) lift(i); else { lent[i] = d; studio.press(p, `hand${i}`, studio.noteOf(p, d)); } }
    }
    function listen() {      // what the pipes really play: a mote of its colour from the pipe that played it
      const dev = find('pipes1')?.dev, now = studio.ac.currentTime; if (!dev) return; for (const i of [0, 1]) { const q = dev.last[i]; notes[i] = !!dev.now[i]; if (!q || q.t === heard[i] || q.t > now) continue; heard[i] = q.t; twang = 1; const c = colour[((Math.round(12 * Math.log2(q.hz / studio.home()) * 7 / 12) % 8) + 8) % 8]; for (let k = 0; k < 4; k++) puff(ends[i], { vx: rnd(0, .3), vy: rnd(.25, .6), vz: (i ? -1 : 1) * rnd(0, .3), g: -.05, size: rnd(.03, .06), long: rnd(1.6, 3), a: .9, c: c.map(v => v * 1.9 + .1), drag: .9 }); feel(.1, .3, 40); }
    }
    function live(dt, t, two) {
      const go = two.map(q => Math.hypot(...q)), busy = go[0] > .2 || go[1] > .2, fast = swings.map(s => s.speed); idle = busy ? 0 : idle + dt;
      for (const i of [0, 1]) { if (go[i] > .2 || fast[i] > 1) { woken[i] = clamp(woken[i] + dt * (.4 + .12 * Math.min(6, fast[i]))); done[i] += dt * (.3 + .14 * Math.min(6, fast[i])); } else if (idle > 16) woken[i] = Math.max(0, woken[i] - dt * .12); }
      if (!up && woken[0] > .95 && woken[1] > .95) { up = true; shaken = 0; puffing = -1.3; cold.air(900, 2600, .8, .5, .16, .05); feel(.5, .5, 260); }
      if (up && woken[0] <= 0 && woken[1] <= 0) { up = false; done.fill(0); }
      // he blows as long as somebody moves; a bag that is left alone sags, but never quite as far as it was
      if (up && (busy || puffing < 0)) { puffing += dt; if (puffing > .95) { puffing = 0; breath = 1; const was = air; air = clamp(air + (air < SPEAKS ? .055 : .09)); if (was < SPEAKS) { cold.air(420, 1300, 2.2, .55, .15 + .1 * air); if (air > .12) cold.squeak(air / SPEAKS); } else if (was < .95) cold.air(500, 900, 1.4, .3, .035); feel(.15, 0, 90); } } else air = Math.max(Math.min(air, up ? SPEAKS + .06 : .16), air - dt * (idle > 5 ? .045 : .004));
      breath *= Math.exp(-dt / .3); twang *= Math.exp(-dt / .14); shaken += dt; if (notes[0] || notes[1]) played += dt * clamp((air - .3) * 2); dawn += (clamp(played / STARS) - dawn) * ease(dt, 2);
      if (shaken < .8) { his.value *= Math.exp(-dt / .22); if (Math.random() < dt * 120) { him.head.getWorldPosition(V); V.y += rnd(.1, .6); V.z += rnd(-.35, .35); V.x += rnd(-.2, .3); puff(V, { vx: rnd(-.6, 1.4), vy: rnd(.2, 1.8), vz: rnd(-2.2, 2.2), g: 4.5, size: rnd(.03, .08), long: rnd(.5, 1.1), a: .9, drag: .6 }); } } else if (!up) his.value += (.7 - his.value) * ease(dt, 30);
      // the wood: a tick for every bit of way the end of a pipe has come
      creakT -= dt; for (const i of [0, 1]) { travel[i] += fast[i] * dt; if (travel[i] > .17 && creakT <= 0) { travel[i] = rnd(0, .06); creakT = .012; const v = clamp(fast[i] / 9) ** .7 * (1 - .8 * clamp((air - SPEAKS) * 3)); cold.tick(i, swings[i].y, .03 + .2 * v); if (air < SPEAKS) feel(0, .1 + .25 * v, 22); } travel[i] = Math.min(travel[i], .3); }
    }
    function pose(dt, t, two) {
      const [a, b] = swings, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, sleepy = 1 - (lids[0] + lids[1]) / 2, slack = 1 - clamp(air * 1.15), playing = notes[0] || notes[1], sway = calm ? .3 : 1, nod = sleepy * (.32 + .07 * Math.sin(t * 1.15)), shake = shaken < 1.1 ? Math.sin(shaken * 34) * .55 * Math.sin(clamp(shaken / 1.1) * Math.PI) : 0;
      // the hips go the other way, the feet stay
      him.body.rotation.set(-.13 * mx * sway - .02 * sleepy * Math.sin(t * .8), .16 * (b.y - a.y) * sway, .05 * my * sway - .05 * sleepy); him.body.position.set(0, -.015 * Math.abs(mx) + .012 * breath, .05 * mx * sway); him.body.scale.set(1 + .035 * breath, 1 + .012 * Math.sin(t * 1.15) + .02 * breath, 1 + .03 * breath);
      him.head.rotation.set(.1 * mx * sway + shake * .25, -.24 * mx * sway + shake, .16 * my * sway - nod + .05 * breath + .03 * twang); him.cheeks.forEach(c => c.scale.setScalar(.5 + .65 * breath + (playing ? .4 + .06 * Math.sin(t * 13) : .15 * (1 - sleepy)))); him.brows.position.y = .335 + .035 * (1 - sleepy) + .03 * twang + .05 * Math.max(0, my); him.brows.rotation.x = .12 * (b.y - a.y);
      // half-shut lids even when he's awake: the user loves these goofy eyes (2026-12-30), don't "fix" them
      blink -= dt; if (blink < -.13) blink = rnd(2.5, 6); him.balls.forEach((e, i) => { const s = swings[i], want = woken[i] < .12 ? 0 : clamp(.25 + .75 * woken[i]) * (up ? 1 : .8); lids[i] += (want - lids[i]) * ease(dt, want > lids[i] ? .12 : .8); const shut = blink < 0 && up ? 1 : 0, open = lids[i] * (1 - shut) * (shaken < .75 ? .15 : 1) * (1 + .12 * Math.max(0, s.y)); e.lid.rotation.z = -1.5 + 1.5 * open; const y = clamp(s.y, -1.2, 1.2) * .62 - .25 * (1 - lids[i]), z = -clamp(s.x, -1.2, 1.2) * .68; V.set(1, y, z).normalize(); e.pupil.position.copy(V).multiplyScalar(.066); e.pupil.rotation.set(0, Math.atan2(-V.z, V.x), Math.asin(clamp(V.y, -1))); });
      him.bag.scale.set(1.05 - .15 * slack + .1 * breath, 1.35 - .95 * slack + .18 * breath, 1.2 - .25 * slack + .1 * breath); him.bag.position.y = .5 - .09 * slack; him.drones.rotation.set(-.04 * mx, 0, -.42 * slack + .1 * breath + (playing ? .014 * Math.sin(t * 39) : 0) - .03 * my); him.cords.rotation.z = .3 * Math.sin(t * 1.4) * gust - .2 * mx;
      him.legs.forEach((l, i) => { l.rotation.z = 0; l.rotation.x = -.1 * mx * sway; l.position.y = .27 + .02 * Math.max(0, (i ? -1 : 1) * mx) * sway; });
      him.all.updateMatrixWorld(); swings.forEach((s, i) => { s.pose(him); s.end(him, ends[i]); });
      // his breath: slow and white while he sleeps
      breathT -= dt; if (breathT < 0) { breathT = sleepy > .5 ? 3.6 : 1.9; if (!playing && breath < .2) him.head.localToWorld(V.set(.4, .06, .02)) && Array.from({ length: 9 }, (_, i) => puff(V, { vx: rnd(.12, .4), vy: rnd(.02, .14), vz: rnd(-.12, .06), size: rnd(.08, .16), grow: .2, long: rnd(1, 2), a: .11, drag: 1.1 })); }
      if (air < SPEAKS && breath > .75) for (const i of [0, 1]) puff(ends[i], { vx: rnd(.1, .5), vy: rnd(-.4, 0), vz: rnd(-.2, .2), size: .08, grow: .3, long: .9, a: .1, drag: 1.5 });
    }
    function light(dt, t) {
      const d = dawn * dawn * (3 - 2 * dawn), f = .85 + .15 * Math.sin(t * 9.1) * Math.sin(t * 5.7); L.up.value.lerpColors(NIGHT.up, DAWN.up, d); L.low.value.lerpColors(NIGHT.low, DAWN.low, d); L.sunny.value.lerpColors(NIGHT.key, DAWN.key, d).multiplyScalar(.8 + .3 * d); W.dawn.value = d; key.color.copy(L.sunny.value); key.intensity = 2.3 + 1.6 * d; sky.color.copy(L.up.value).lerp(L.low.value, .5); sky.intensity = 2.6 + .4 * d; lamp.intensity = 6 * f * (1 - .5 * d); face.intensity = 2.2; scene.fog.color.copy(L.low.value); pane.material.color.setRGB(2.4 * f, 1.25 * f, .42 * f);
    }
    function picture(dt, t, two) {      // the drawing: its sticks do what one's own do; as long as nobody has touched them they show what they can do
      hintT += dt; const p = !!sticks.pad; if (box.classList.contains('withpad') !== p) box.classList.toggle('withpad', p); const far = done[0] > 3.2 && done[1] > 3.2; box.classList.toggle('shown', hintT > 2.6 && !far);
      if (hintT > 5 && !spoke) { spoke = true; words('Before ye even think about blowing on that: give each a wee wiggle.'); } if (line > 0 && (line -= dt) <= 0) words('');
      for (const [i, c] of [[0, 'l'], [1, 'r']]) {
        const ghost = done[i] < .15 && hintT > 3, turn = ((t * .42 + i * .5) % 1) < .5, a = t * 5.3, [x, y] = ghost ? (turn ? [Math.sin(a) * .8, Math.cos(a) * .8] : [0, 0]) : two[i]; const cap = $(`.stick.${c} .cap`); cap.setAttribute('transform', `translate(${(x * 12).toFixed(1)} ${(-y * 12).toFixed(1)})`); for (const q of box.querySelectorAll(`.stick.${c}, .wkeys .${c}`)) q.classList.toggle('known', done[i] > 3.2);
        const k = [y > .4, x < -.4, y < -.4, x > .4]; box.querySelectorAll(`.wkeys .${c} g`).forEach((g, n) => g.classList.toggle('down', k[n]));
      }
    }
    const eye = new THREE.Vector3(3.3, 1.2, 0), aim = new THREE.Vector3(0, .69, 0); let away = 0, low = 1;
    const size = () => { const w = box.clientWidth, h = box.clientHeight; renderer.setPixelRatio(sharp); renderer.setSize(w, h, false); lens.size(Math.round(w * sharp), Math.round(h * sharp)); W.tall.value = h * sharp / (2 * Math.tan(cam.fov * Math.PI / 360)); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    function camera(dt, t) {      // close to him; it draws back a little as the bag fills, and never cuts
      away += (clamp(air) - away) * ease(dt, 3); low += ((done[0] > 3.2 && done[1] > 3.2 ? 0 : 1) - low) * ease(dt, 1.6); const d = 3.85 + .45 * away, s = calm ? 0 : 1; cam.position.set(d, 1.25 + .12 * away + .012 * s * Math.sin(t * .6), -.22 + .09 * s * Math.sin(t * .17)); cam.lookAt(aim.set(0, .56 + .02 * away - .13 * low, 0)); cam.updateMatrixWorld(); const u = lens.u; u.time.value = t; u.focus.value = d - .35; u.wide.value = .85; u.shafts.value = 0; u.sunny.value.copy(L.sunny.value); V.set(.2, .8, 0).project(cam); u.at0.value.set(V.x * .5 + .5, V.y * .5 + .5); u.breath.value = 0; u.warm.value = .3 * dawn;
    }
    function step(dt) {
      const t = L.time.value += dt, two = sticks.read(); gust += (.42 + .4 * Math.sin(t * .23) + .2 * Math.sin(t * .71) - gust) * ease(dt, 1); W.wind.value += dt * (.03 + .1 * gust); cold.gust(clamp(gust)); swings.forEach((s, i) => s.follow(two[i], dt)); live(dt, t, two); sound(two); listen(); pose(dt, t, two); light(dt, t); camera(dt, t); picture(dt, t, two);
      dots.forEach((q, i) => { q.t += dt; const u = q.t / q.long; if (u >= 1) { big[i] = 0; return; } const k = Math.exp(-q.drag * dt); q.vx *= k; q.vz = q.vz * k - .5 * gust * dt; q.vy = q.vy * k - q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; at.set([q.x, q.y, q.z], i * 3); ink.set([...q.c, q.a * Math.sin(Math.min(1, u * 5 + .1) * 1.57) * (1 - u)], i * 4); big[i] = q.size + q.grow * q.t; }); for (const k of ['position', 'ink', 'big']) cloud.attributes[k].needsUpdate = true;
      const o = !!sticks.pad?.state.b.options; if (o && !wasOn) onward(); wasOn = o;
    }
    function draw(ms) { if (over) return; frame = requestAnimationFrame(draw); const raw = ms - last; last = ms; step(clamp(raw / 1000, .001, .05)); if (over) return; lens.draw(scene, cam); slow = raw > 24 && raw < 200 ? slow + 1 : Math.max(0, slow - .5); if (slow > 70 && sharp > .7) { sharp *= .82; slow = 0; size(); } }

    // ---------- hands without a controller ----------
    const down = e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Escape') { e.preventDefault(); close(); return; } if (e.code === 'Enter' && !e.target.closest?.('button') && !e.repeat) { e.preventDefault(); onward(); return; } if (sticks.key(e.code, true)) e.preventDefault(); }, upKey = e => sticks.key(e.code, false), gone = () => sticks.letGo();
    const point = e => { const r = innerHeight * .2, s = sticks.mouse.side; him.pipes[s].getWorldPosition(V).project(cam); const x = (e.clientX - (V.x * .5 + .5) * innerWidth) / r, y = -(e.clientY - (.5 - V.y * .5) * innerHeight) / r, k = Math.max(1, Math.hypot(x, y)); sticks.mouse.at = [x / k, y / k]; }, press = e => { if (e.button || e.target.closest('button')) return; e.preventDefault(); sticks.mouse = { side: e.clientX > innerWidth / 2 ? 1 : 0, at: [0, 0] }; point(e); }, move = e => { box.classList.add('pointing'); clearTimeout(move.t); move.t = setTimeout(() => box.classList.remove('pointing'), 2000); if (sticks.mouse) point(e); }, let0 = () => { sticks.mouse = null; };
    addEventListener('keydown', down); addEventListener('keyup', upKey); addEventListener('blur', gone); addEventListener('pointerup', let0); addEventListener('pointercancel', let0); addEventListener('resize', size); box.addEventListener('pointerdown', press); box.addEventListener('pointermove', move); $('.rideback').addEventListener('click', () => close()); $('.wayon').addEventListener('click', () => onward());
    size(); frame = requestAnimationFrame(draw); show = { step, box, renderer, scene, cam, him, swings, sticks, cold, paint: (s = 1 / 60) => { step(s); if (!over) lens.draw(scene, cam); }, close, onward, get now() { return { woken: [...woken], air, up, done: [...done], played, dawn, notes: [...notes], bag: find('pipes1')?.p.bag.value, spoken: !!find('gamepad1')?.p.on.value }; }, set air(v) { air = v; } };

    function shut() {
      over = true; show = null; cancelAnimationFrame(frame); clearTimeout(move.t); [0, 1].forEach(lift); cold.close(); removeEventListener('keydown', down); removeEventListener('keyup', upKey); removeEventListener('blur', gone); removeEventListener('pointerup', let0); removeEventListener('pointercancel', let0); removeEventListener('resize', size);
      lens.dispose(); tartan.dispose(); scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); key.shadow.map?.dispose(); renderer.dispose(); renderer.forceContextLoss(); box.remove();
    }
    function close() { if (over) return; shut(); rest(false); onClose?.(); }
    function onward() { if (over) return; shut(); on(); }
  }
  return { open, get show() { return show; } };
}
