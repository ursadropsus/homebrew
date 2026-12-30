// THE WALL: the first chapter, and the slowest (docs/wee-piper.md). A castle wall in the snow before dawn, and only him, asleep on his feet. Nothing is explained: a drawn controller moves its two sticks, each in the colour of its pipe.
// Each stick wakes one eye and moves one pipe, whichever way, with the wood's own weight (sticks.js). Awake, he shakes off the snow and begins to blow.
// It is one long shot, the film's opening (the user, 2026-12-30: "like the intro shot"): see `live` for its parts. The first note is a big deal: until then only wood and breath, then a hush, then he wakes the whole fort (fort.js) while the camera pulls away, until he's a dark shape in the rising sun, and the title.
// The notes are the rack's own (RACK: GAMEPAD's sticks on BAGPIPES), let through for the song only. No goal, no score: all of it happens whatever is played.
import * as THREE from '../kit/three/three.module.js';
import { Lens } from './battle.view.js';
import { NOISE, felt, piper, toy } from './battle.toys.js';
import { COLOURS } from './battle.js';
import { createFort } from './fort.js';
import { Sticks, Swing, dial } from './sticks.js';
import { rumble } from '../kit/pads.js';
import { slotOf } from '../devices/gamepad.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (dt, s) => 1 - Math.exp(-dt / s), rnd = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2, DOTS = 520, FLAKES = 1700;
const SONG = 62;      // s of playing until the scene is over; half as fast while nobody plays, so it always ends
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
  // the first note's own weight: snow that comes off a wall all at once
  whump() { const { ac } = this, t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(34, t + .5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.55, t + .008); g.gain.exponentialRampToValueAtTime(1e-4, t + .9); o.connect(g).connect(this.out); o.start(t); o.stop(t + .92); o.onended = () => g.disconnect(); this.air(2400, 500, .6, 1.3, .26, .02); }
  // a shutter somewhere in the fort
  knock(near, pan) { const { ac } = this, t = ac.currentTime + Math.random() * .1; for (const [d, v] of [[0, 1], [rnd(.09, .16), .55]]) { const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = this.wood; s.playbackRate.value = rnd(.42, .6); g.gain.value = (.05 + .1 * near) * v; p.pan.value = pan; s.connect(g).connect(p).connect(this.out); s.start(t + d); s.onended = () => p.disconnect(); } }
  gust(k, all = 1) { const t = this.ac.currentTime; this.winds.forEach((w, i) => { w.f.frequency.setTargetAtTime(w.hz * (.75 + .6 * k), t, .5); w.a.gain.setTargetAtTime(all * w.v * (i ? k * k : .35 + .65 * k), t, .4); }); }
  tick(side, y, loud) { const { ac } = this, s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = this.wood; s.playbackRate.value = (side ? 1.32 : .94) * 2 ** (y * .28) * rnd(.96, 1.05); g.gain.value = loud; p.pan.value = side ? .35 : -.35; s.connect(g).connect(p).connect(this.out); s.start(); s.onended = () => p.disconnect(); }
  air(from, to, q, long, loud, soft = .08) { const { ac } = this, t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.hiss; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + soft); g.gain.exponentialRampToValueAtTime(1e-4, t + long); s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * 2); s.stop(t + long + .02); s.onended = () => g.disconnect(); }
  // a reed that would like to, and hasn't the breath for it
  squeak(k) { const { ac } = this, t = ac.currentTime + .1, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), hz = 190 * 2 ** (k * 1.1) * rnd(.97, 1.03); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz * .8, t); o.frequency.linearRampToValueAtTime(hz, t + .1); o.frequency.exponentialRampToValueAtTime(hz * .55, t + .42); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.5; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 + .07 * k, t + .05); g.gain.exponentialRampToValueAtTime(1e-4, t + .42); o.connect(f).connect(g).connect(this.out); o.start(t); o.stop(t + .45); o.onended = () => g.disconnect(); }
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
    box.innerHTML = `<canvas></canvas><p class="ballad" role="status"></p>${PICTURE}<h1 class="wtitle">The Wee Piper</h1><button class="wlook" title="another look: what if all of it were clay? (C)"></button><button class="wagain" title="from the beginning">again</button><button class="rideback" title="${exit[1]} (esc)">esc: ${exit[0]}</button><button class="wayon" title="on to the battle (enter, or the small right key of the controller)">the battle</button>`;
    const $ = s => box.querySelector(s); let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: box.firstChild, antialias: false, powerPreference: 'high-performance' }); } catch (err) { console.warn('no wall:', err); say('it needs WebGL', 'which is off in this browser'); onClose?.(); return; }
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; document.body.append(box); rest(true); box.focus({ preventScroll: true });

    // ---------- the wall ----------
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .3, 120), lens = new Lens(renderer, cam), cold = new Cold(studio), sticks = new Sticks(), swings = [new Swing(0), new Swing(1)];
    const cloth = document.createElement('canvas'); cloth.width = cloth.height = 64; { const x = cloth.getContext('2d'); x.fillStyle = '#6b2a2a'; x.fillRect(0, 0, 64, 64); for (const [c, at, w, a] of [['#1f3d3a', 8, 14, .75], ['#1f3d3a', 40, 14, .75], ['#e8b03a', 30, 2, .8], ['#efe6d2', 60, 2, .6]]) { x.globalAlpha = a; x.fillStyle = c; x.fillRect(at, 0, w, 64); x.fillRect(0, at, 64, w); } }
    const tartan = new THREE.CanvasTexture(cloth); tartan.colorSpace = THREE.SRGBColorSpace; tartan.wrapS = tartan.wrapT = THREE.RepeatWrapping; const C = c => new THREE.Color(c);
    const L = { tartan: { value: tartan }, up: { value: C('#1a2850') }, low: { value: C('#46597f') }, sunny: { value: C('#8fb0e8') }, cloudy: { value: 0 }, snow: { value: 1 }, time: { value: 0 }, clay: { value: 0 }, took: { value: 0 } }, his = { value: .7 }, mat = felt(L), own = { up: { value: C('#000') }, low: { value: C('#000') }, sunny: { value: C('#000') } }, hisMat = felt({ ...L, ...own, snow: his });
    const NIGHT = { up: C('#101b3d'), low: C('#3b4c74'), key: C('#9fbcf0') }, DAWN = { up: C('#5b7fc0'), low: C('#f0a888'), key: C('#ffc794') };
    const box3 = (a, b, c) => new THREE.BoxGeometry(a, b, c), put = (parts, x = 0, y = 0, z = 0, m = mat) => { const o = new THREE.Mesh(toy(parts), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
    put([[new THREE.CylinderGeometry(.022, .028, 1.7, 7), '#3a2a22', 0, 0, .85, 0], [box3(.02, .02, .34), '#23272e', 1, 0, 1.66, .16], [new THREE.CylinderGeometry(.075, .085, .018, 8), '#23272e', 1, 0, 1.31, .3], [new THREE.ConeGeometry(.1, .09, 8), '#23272e', 1, 0, 1.56, .3], ...[0, 1, 2, 3].map(i => [box3(.01, .2, .01), '#23272e', 1, .062 * Math.cos(i * 1.57 + .78), 1.41, .3 + .062 * Math.sin(i * 1.57 + .78)]), [new THREE.SphereGeometry(1, 10, 8), '#ffb347', 5, 0, 1.39, .3, { s: [.035, .055, .035] }]], -.62, 0, -1.5);
    const him = piper(hisMat, ['#d95a1c', '#b63f12'], false, { two: true, wide: true }); scene.add(him.all);
    const key = new THREE.DirectionalLight('#9fbcf0', 2), sky = new THREE.HemisphereLight('#fff', '#3a4258', 1), lamp = new THREE.PointLight('#ffb060', 5, 7, 1.7), face = new THREE.PointLight('#ffd8b0', 1.6, 5, 1.6); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 }); key.shadow.bias = -.0008; key.shadow.normalBias = .02; lamp.position.set(-.5, 1.4, -1.15); face.position.set(2.2, 1.7, -.9); scene.add(key, key.target, sky, lamp, face); scene.fog = new THREE.FogExp2('#3b4c74', .035);
    const W = { time: L.time, dawn: { value: 0 }, sunAt: { value: new THREE.Vector2(0, -12) }, up: L.up, low: L.low, wind: { value: 0 }, tall: { value: 900 }, lo: { value: new THREE.Vector3() }, hi: { value: new THREE.Vector3() }, large: { value: 1 } };
    const back = new THREE.Mesh(new THREE.PlaneGeometry(90, 46), new THREE.ShaderMaterial({ depthWrite: false, uniforms: W, vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform vec3 up, low; uniform float time, dawn; uniform vec2 sunAt; varying vec2 at; ${NOISE}
      float ridge(float x, float k) { return noise(vec2(x * .09, k)) * 5. + noise(vec2(x * .27, k + 4.)) * 1.9 + noise(vec2(x * .9, k + 7.)) * .5; }
      void main() { float h = at.y; vec3 c = mix(low, up, smoothstep(-3., 13., h)); vec2 g = floor(at * 2.2); float n = hash(g); c += vec3(.8, .88, 1.) * step(.972, n) * smoothstep(.3, .05, length(fract(at * 2.2) - .5)) * (.5 + .4 * sin(time * 1.6 + n * 90.)) * smoothstep(1., 9., h) * (1. - dawn); float cl = noise(at * vec2(.07, .2) + vec2(time * .02, 0.)) * .6 + noise(at * vec2(.2, .5) + vec2(time * .035, 3.)) * .4; c = mix(c, low * 1.12, smoothstep(.45, .8, cl) * .5);
        float sd = length(at - sunAt); c += vec3(1., .52, .22) * dawn * (.75 * exp(-sd * .13) + .35 * exp(-abs(h - sunAt.y) * .3)); c += vec3(3.2, 2.1, 1.05) * smoothstep(3.7, 3.45, sd) * smoothstep(.02, .3, dawn);
        for (int i = 0; i < 3; i++) { float k = float(i), y = ridge(at.x + k * 17., k * 3. + 1.) - 3.2 - k * 2.4; vec3 r = mix(up, low, .55 - k * .16) * (.95 - k * .12); r = mix(r, mix(vec3(.55, .66, .9), vec3(1., .74, .62), dawn) * (.55 + .35 * dawn), smoothstep(.42, .72, noise(vec2(at.x * 1.1 + k * 9., h * 1.6)) + .1 * (h - y) + .28) * .75); c = mix(c, r, smoothstep(.09, -.09, h - y)); }
        gl_FragColor = vec4(mix(c, low, smoothstep(-2., -10., h) * .85), 1.); }` })); back.position.set(-32, 3, 0); back.rotation.y = Math.PI / 2; back.renderOrder = -5; scene.add(back);
    // the snow that falls, on the graphics card; and what is thrown up or breathed out, by hand
    const fall = new THREE.BufferGeometry(), seed = new Float32Array(FLAKES * 3), more = new Float32Array(FLAKES); for (let i = 0; i < FLAKES; i++) { seed.set([Math.random(), Math.random(), Math.random()], i * 3); more[i] = Math.random(); } fall.setAttribute('position', new THREE.BufferAttribute(seed, 3)); fall.setAttribute('own', new THREE.BufferAttribute(more, 1));
    const snowing = new THREE.Points(fall, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: W, vertexShader: 'attribute float own; uniform float time, wind, tall, large; uniform vec3 lo, hi; varying float v; void main() { vec3 p = position; p.y = fract(p.y - time * (.075 + .05 * own)); p.z = fract(p.z - wind * (.8 + .4 * own) + .012 * sin(time * 1.3 + own * 40.)); vec4 m = viewMatrix * vec4(mix(lo, hi, p), 1.); v = .35 + .55 * own; gl_Position = projectionMatrix * m; gl_PointSize = min(26., (.014 + .016 * own) * large * tall / -m.z); }', fragmentShader: 'uniform vec3 low; varying float v; void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(mix(vec3(.75, .84, 1.), low * 1.3, .3), v * smoothstep(.5, .15, d)); }' })); snowing.frustumCulled = false; scene.add(snowing);
    const dots = Array.from({ length: DOTS }, () => ({ t: 9, long: 1 })), cloud = new THREE.BufferGeometry(), at = new Float32Array(DOTS * 3), ink = new Float32Array(DOTS * 4), big = new Float32Array(DOTS); cloud.setAttribute('position', new THREE.BufferAttribute(at, 3)); cloud.setAttribute('ink', new THREE.BufferAttribute(ink, 4)); cloud.setAttribute('big', new THREE.BufferAttribute(big, 1)); let nextDot = 0;
    const puffs = new THREE.Points(cloud, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: W, vertexShader: 'attribute vec4 ink; attribute float big; uniform float tall; varying vec4 c; void main() { vec4 m = viewMatrix * vec4(position, 1.); c = ink; gl_Position = projectionMatrix * m; gl_PointSize = big * tall / -m.z; }', fragmentShader: 'varying vec4 c; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c.rgb, c.a * pow(max(0., 1. - d), 1.4)); }' })); puffs.frustumCulled = false; scene.add(puffs);
    const puff = (p, o) => { Object.assign(dots[nextDot = (nextDot + 1) % DOTS], { t: 0, x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, g: 0, drag: 1, size: .1, grow: 0, long: 1, a: .3, c: [.8, .87, 1] }, o); }, V = new THREE.Vector3(), ends = [new THREE.Vector3(), new THREE.Vector3()], colour = COLOURS.map(c => { const q = new THREE.Color(c); return [q.r, q.g, q.b]; });

    const fort = createFort({ scene, put, mat, smoke: p => puff(p, { vx: rnd(-.05, .05), vy: rnd(.35, .6), size: .22, grow: .28, long: rnd(2.4, 4), a: .16, c: [.62, .6, .68], drag: .25 }), knock: (near, side) => cold.knock(near, side) });

    // ---------- him ----------
    // woken = how awake each eye is, done = how much each stick has been moved (the picture goes when it's enough), air = in the bag, shaken = s since he shook off the snow
    const woken = [0, 0], lids = [0, 0], done = [0, 0], travel = [0, 0], notes = [null, null], heard = [null, null], lent = [null, null]; let phase = 'sleep', since = 0, song = 0, alone = 0, ready = false, told = false, knocked = 0, boom = 0, pulled = 0, clock = 0, held = 1, air = 0, shaken = 99, idle = 0, puffing = 0, breath = 0, breathT = 2, dawn = 0, blink = 3, twang = 0, spoke = false, gust = .4, hintT = 0, line = 0, over = false, frame = 0, last = performance.now(), sharp = Math.min(devicePixelRatio, 1.5), slow = 0, wasOn = true, creakT = 0;
    const words = t => { const p = $('.ballad'); if (t) p.textContent = t; p.classList.toggle('on', !!t); line = t ? 7 : 0; }, feel = (h, l, ms) => { const f = find('gamepad1')?.p.feel.value ?? 0; if (f > .02) rumble(sticks.no, h * f * 1.6, l * f * 1.6, ms); };
    const lift = i => { const p = find('pipes1'); if (lent[i] != null && p) studio.lift(p, `hand${i}`); lent[i] = null; };
    function sound(two) {      // the notes are let through for the song only; a controller's are GAMEPAD's own, the others are played from here
      const p = find('pipes1'), g = find('gamepad1'); if (!p || !g) return; const speaks = phase === 'song'; if (!!g.p.on.value !== speaks) { g.p.on.set(speaks ? 1 : 0, 'quiet'); if (speaks) g.dev?.moved(); else { [0, 1].forEach(lift); g.dev?.letGo(); } }
      const drones = speaks || (phase === 'end' && since < 2.7) ? 1 : 0; if (p.p.always.value !== drones) p.p.always.set(drones, 'quiet'); const bag = speaks ? .6 + .03 * breath : phase === 'end' ? .02 + .58 * clamp(1 - since / 2.6) : .1; if (Math.abs(p.p.bag.value - bag) > .004) p.p.bag.set(bag, 'quiet');
      for (const i of [0, 1]) { const d = speaks && sticks.byHand[i] ? dial(two[i], lent[i]) : null; if (d === lent[i]) continue; if (d == null) lift(i); else { lent[i] = d; studio.press(p, `hand${i}`, studio.noteOf(p, d)); } }
    }
    function listen() {      // what the pipes really play: a mote of its colour from the pipe that played it
      const dev = find('pipes1')?.dev, now = studio.ac.currentTime; if (!dev) return; for (const i of [0, 1]) { const q = dev.last[i]; notes[i] = !!dev.now[i]; if (!q || q.t === heard[i] || q.t > now) continue; heard[i] = q.t; twang = 1; if (fort.lit < song * 1.35) fort.light(); const c = colour[((Math.round(12 * Math.log2(q.hz / studio.home()) * 7 / 12) % 8) + 8) % 8]; for (let k = 0; k < 4; k++) puff(ends[i], { vx: rnd(0, .3), vy: rnd(.25, .6), vz: (i ? -1 : 1) * rnd(0, .3), g: -.05, size: rnd(.03, .06), long: rnd(1.6, 3), a: .9, c: c.map(v => v * 1.9 + .1), drag: .9 }); feel(.1, .3, 40); }
    }
    // the scene as a shot: sleep → blow (the bag fills, each breath higher, the wind dies down) → hush (everything holds its breath, as long as it takes) → song (from the first note on a loose clock: SONG s of playing, longer with rests, never for good) → end (the bag sinks, the drones with it)
    const goTo = p => { phase = p; since = 0; };
    function live(dt, t, two) {
      const go = two.map(q => Math.hypot(...q)), busy = go[0] > .2 || go[1] > .2, fast = swings.map(s => s.speed); idle = busy ? 0 : idle + dt; since += dt; const early = phase === 'sleep' || phase === 'blow' || phase === 'hush';
      for (const i of [0, 1]) { if (go[i] > .2 || fast[i] > 1) { woken[i] = clamp(woken[i] + dt * (.4 + .12 * Math.min(6, fast[i]))); done[i] += dt * (.3 + .14 * Math.min(6, fast[i])); } else if (idle > 22 && early) woken[i] = Math.max(0, woken[i] - dt * .12); }
      if (phase === 'sleep') { alone = Math.max(...woken) > .95 ? alone + dt : 0; if (alone > 6) woken[0] = woken[1] = Math.min(1, Math.min(...woken) + dt * .4); if (woken[0] > .95 && woken[1] > .95) { goTo('blow'); alone = 0; shaken = 0; puffing = -1.5; cold.air(900, 2600, .8, .5, .16, .05); feel(.5, .5, 260); } else air = Math.max(0, air - dt * .12); }
      else if (early && woken[0] <= 0 && woken[1] <= 0) { goTo('sleep'); done.fill(0); words(''); }
      if (phase === 'blow') { puffing += dt * (busy ? 1 : .7); if (puffing > .92) { puffing = 0; breath = 1; air = clamp(air + .145); cold.air(380 + 300 * air, 1100 + 900 * air, 2.2, .6, .12 + .1 * air); cold.squeak(air); feel(.15 + .35 * air, 0, 80 + 60 * air); if (air >= 1) { goTo('hush'); ready = false; } } }
      if (phase === 'hush') { if (since > 1.3 && go[0] < .35 && go[1] < .35) ready = true; if (since > 5) ready = true; if (since > 1.1 && !told) { told = true; words('Now. Wake them all.'); } if (ready && (dial(two[0]) != null || dial(two[1]) != null)) first(); }
      if (phase === 'song') {
        const playing = notes[0] || notes[1]; song += dt * (playing ? 1 : .45) / SONG; puffing += dt; if (puffing > 2.3) { puffing = 0; breath = .8; } knocked -= dt; if (knocked < 0 && fort.lit < song * 1.15) { knocked = .35; fort.light(); }
        if (song >= 1 && (!playing || song > 1.12)) { goTo('end'); cold.air(700, 180, 1.2, 2.4, .16, .3); }
      }
      if (phase === 'end') { air = clamp(1 - since / 2.6); if (since > 3.4 && !box.classList.contains('ended')) box.classList.add('ended'); }
      box.classList.toggle('titled', song > .72); breath *= Math.exp(-dt / .3); twang *= Math.exp(-dt / .14); boom *= Math.exp(-dt / .5); shaken += dt; dawn += (clamp(song * 1.08) - dawn) * ease(dt, 1);
      if (shaken < .8) { his.value *= Math.exp(-dt / .22); if (Math.random() < dt * 120) { him.head.getWorldPosition(V); V.y += rnd(.1, .6); V.z += rnd(-.35, .35); V.x += rnd(-.2, .3); puff(V, { vx: rnd(-.6, 1.4), vy: rnd(.2, 1.8), vz: rnd(-2.2, 2.2), g: 4.5, size: rnd(.03, .08), long: rnd(.5, 1.1), a: .9, drag: .6 }); } } else if (phase === 'sleep') his.value += (.7 - his.value) * ease(dt, 30);
      // the wood: a tick for every bit of way the end of a pipe has come
      creakT -= dt; for (const i of [0, 1]) { travel[i] += fast[i] * dt; if (travel[i] > .17 && creakT <= 0) { travel[i] = rnd(0, .06); creakT = .012; const v = clamp(fast[i] / 9) ** .7 * (phase === 'song' ? .15 : phase === 'hush' ? .5 : 1); cold.tick(i, swings[i].y, (.03 + .2 * v) * (phase === 'song' ? .3 : 1)); if (phase !== 'song') feel(0, .1 + .25 * v, 22); } travel[i] = Math.min(travel[i], .3); }
    }
    // the first note: whatever lay still jumps
    function first() {
      goTo('song'); song = 0; puffing = 0; boom = 1; breath = 1; words(''); cold.whump(); feel(1, .7, 380); fort.birds(); fort.light(2);
      for (let i = 0; i < 230; i++) { const z = fort.teeth[i % fort.teeth.length] + rnd(-.42, .42); puff({ x: -1.32 + rnd(-.2, .25), y: 1.3, z }, { vx: rnd(-.8, 1.5), vy: rnd(.5, 2.6), vz: rnd(-.9, .9), g: 3.4, size: rnd(.04, .13), long: rnd(.8, 1.9), a: .85, drag: .9 }); }
    }
    function pose(dt, t, two) {
      const [a, b] = swings, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, sleepy = 1 - (lids[0] + lids[1]) / 2, slack = 1 - clamp(air * 1.15), playing = notes[0] || notes[1], sway = calm ? .3 : 1, nod = sleepy * (.32 + .07 * Math.sin(t * 1.15)), shake = shaken < 1.1 ? Math.sin(shaken * 34) * .55 * Math.sin(clamp(shaken / 1.1) * Math.PI) : 0;
      // the hips go the other way, the feet stay
      him.body.rotation.set(-.13 * mx * sway - .02 * sleepy * Math.sin(t * .8), .16 * (b.y - a.y) * sway, .05 * my * sway - .05 * sleepy); him.body.position.set(0, -.015 * Math.abs(mx) + .012 * breath, .05 * mx * sway); him.body.scale.set(1 + .035 * breath, 1 + .012 * Math.sin(t * 1.15) + .02 * breath, 1 + .03 * breath);
      him.head.rotation.set(.1 * mx * sway + shake * .25, -.24 * mx * sway + shake, .16 * my * sway - nod + .05 * breath + .03 * twang); him.cheeks.forEach(c => c.scale.setScalar(.5 + .65 * breath + (playing ? .4 + .06 * Math.sin(t * 13) : .15 * (1 - sleepy)))); him.brows.position.y = .335 + .035 * (1 - sleepy) + .03 * twang + .05 * Math.max(0, my); him.brows.rotation.x = .12 * (b.y - a.y);
      // half-shut lids even when he's awake: the user loves these goofy eyes (2026-12-30), don't "fix" them
      blink -= dt; if (blink < -.13) blink = rnd(2.5, 6); him.balls.forEach((e, i) => { const s = swings[i], want = woken[i] < .12 ? 0 : clamp(.25 + .75 * woken[i]) * (phase === 'sleep' ? .8 : 1); lids[i] += (want - lids[i]) * ease(dt, want > lids[i] ? .12 : .8); const shut = blink < 0 && phase !== 'sleep' ? 1 : 0, open = lids[i] * (1 - shut) * (shaken < .75 ? .15 : 1) * (1 + .12 * Math.max(0, s.y)); e.lid.rotation.z = -1.5 + 1.5 * open; const y = clamp(s.y, -1.2, 1.2) * .62 - .25 * (1 - lids[i]), z = -clamp(s.x, -1.2, 1.2) * .68; V.set(1, y, z).normalize(); e.pupil.position.copy(V).multiplyScalar(.066); e.pupil.rotation.set(0, Math.atan2(-V.z, V.x), Math.asin(clamp(V.y, -1))); });
      him.bag.scale.set(1.05 - .15 * slack + .1 * breath, 1.35 - .95 * slack + .18 * breath, 1.2 - .25 * slack + .1 * breath); him.bag.position.y = .5 - .09 * slack; him.drones.rotation.set(-.04 * mx, 0, -.42 * slack + .1 * breath + (playing ? .014 * Math.sin(t * 39) : 0) - .03 * my); him.cords.rotation.z = .3 * Math.sin(t * 1.4) * gust - .2 * mx;
      him.legs.forEach((l, i) => { l.rotation.z = 0; l.rotation.x = -.1 * mx * sway; l.position.y = .27 + .02 * Math.max(0, (i ? -1 : 1) * mx) * sway; });
      him.all.updateMatrixWorld(); swings.forEach((s, i) => { s.pose(him); s.end(him, ends[i]); });
      // his breath: slow and white while he sleeps
      breathT -= dt; if (breathT < 0) { breathT = sleepy > .5 ? 3.6 : 1.9; if (!playing && breath < .2 && phase !== 'song' && phase !== 'hush') him.head.localToWorld(V.set(.4, .06, .02)) && Array.from({ length: 9 }, (_, i) => puff(V, { vx: rnd(.12, .4), vy: rnd(.02, .14), vz: rnd(-.12, .06), size: rnd(.08, .16), grow: .2, long: rnd(1, 2), a: .11, drag: 1.1 })); }
      if (phase === 'blow' && breath > .75) for (const i of [0, 1]) puff(ends[i], { vx: rnd(.1, .5), vy: rnd(-.4, 0), vz: rnd(-.2, .2), size: .08, grow: .3, long: .9, a: .1, drag: 1.5 });
    }
    function light(dt, t) {      // moonlight from the front becomes a sun right behind him, so in the end he is a dark shape in it, whatever way the camera has come
      const sm = v => { v = clamp(v); return v * v * (3 - 2 * v); }, d = sm(dawn), f = .85 + .15 * Math.sin(t * 9.1) * Math.sin(t * 5.7), back2 = sm((song - .3) / .5), rise = sm((song - .32) / .6), e = pulled; L.up.value.lerpColors(NIGHT.up, DAWN.up, d); L.low.value.lerpColors(NIGHT.low, DAWN.low, d); L.sunny.value.lerpColors(NIGHT.key, DAWN.key, d).multiplyScalar(.8 + .3 * d); W.dawn.value = d;
      for (const q of ['up', 'low', 'sunny']) own[q].value.copy(L[q].value).multiplyScalar(1 - .93 * rise);      // nothing glows on him in the end
      const k = (cam.position.x + 32) / cam.position.x; W.sunAt.value.set(-cam.position.z * (1 - k), cam.position.y + (1.15 - cam.position.y) * k - 3 - 12 * (1 - rise)); key.color.copy(L.sunny.value); key.intensity = 2.3 * (1 - back2) + 5.5 * back2 * rise; key.position.set(4, 5.5, 4.5).lerp(V.set(-9, 4.6, -1.8), back2).normalize().multiplyScalar(28); sky.color.copy(L.up.value).lerp(L.low.value, .5); sky.intensity = 2.6 - 1.7 * e; lamp.intensity = 6 * f * (1 - .5 * d); face.intensity = 2.2 * (1 - e) + 1.6 * boom; scene.fog.color.copy(L.low.value); scene.fog.density = .035 - .024 * e;
    }
    function picture(dt, t, two) {      // the drawing: its sticks do what one's own do; as long as nobody has touched them they show what they can do. It comes back for the first note
      hintT += dt; const p = !!sticks.pad, hush = phase === 'hush' && since > 1.1; if (box.classList.contains('withpad') !== p) box.classList.toggle('withpad', p); box.classList.toggle('shown', hush || (phase === 'sleep' && hintT > 2.6 && !(done[0] > 3.2 && done[1] > 3.2)));
      if (hintT > 5 && !spoke) { spoke = true; if (phase === 'sleep') words('Before ye even think about blowing on that: give each a wee wiggle.'); } if (line > 0 && (line -= dt) <= 0) words('');
      for (const [i, c] of [[0, 'l'], [1, 'r']]) {
        const ghost = hush ? ready && idle > .5 : done[i] < .15 && hintT > 3, turn = ((t * .42 + i * .5) % 1) < .5, a = t * 5.3, [x, y] = !ghost ? two[i] : hush ? [0, clamp(Math.sin(t * 3.4) * 3) * .9] : turn ? [Math.sin(a) * .8, Math.cos(a) * .8] : [0, 0]; $(`.stick.${c} .cap`).setAttribute('transform', `translate(${(x * 12).toFixed(1)} ${(-y * 12).toFixed(1)})`); for (const q of box.querySelectorAll(`.stick.${c}, .wkeys .${c}`)) q.classList.toggle('known', !hush && done[i] > 3.2);
        const k = [y > .4, x < -.4, y < -.4, x > .4]; box.querySelectorAll(`.wkeys .${c} g`).forEach((g, n) => g.classList.toggle('down', k[n]));
      }
    }
    const aim = new THREE.Vector3(0, .69, 0); let away = 0, low = 1;
    const size = () => { const w = box.clientWidth, h = box.clientHeight; renderer.setPixelRatio(sharp); renderer.setSize(w, h, false); lens.size(Math.round(w * sharp), Math.round(h * sharp)); W.tall.value = h * sharp / (2 * Math.tan(cam.fov * Math.PI / 360)); cam.aspect = w / h; cam.updateProjectionMatrix(); };
    // one shot, never a cut: close while he sleeps, closer with every breath, and from the first note on out, evenly (so many times as far in every second), over the edge of the wall and down among the folk in the yard
    function camera(dt, t) {
      const u = clamp(song / .82), e = u * u * (3 - 2 * u), s = calm ? 0 : 1, n = lens.u; pulled = e; away += (clamp(air) * (phase === 'end' ? 0 : 1) - away) * ease(dt, 1.2); low += ((box.classList.contains('shown') ? 1 : 0) - low) * ease(dt, 1.6);
      const d0 = 3.85 - .4 * away * (1 - e), d = d0 * (20.5 / d0) ** e; cam.position.set(d, 1.25 + (-1.5 - 1.25) * e + .35 * Math.sin(e * Math.PI) + .012 * s * Math.sin(t * .6), -.22 * (1 - e) + (.09 + .5 * e) * s * Math.sin(t * .17) * (1 - e) + 1.1 * Math.sin(e * Math.PI)); cam.lookAt(aim.set(0, .58 - .13 * low * (1 - e) + 1.75 * e, 0)); const fov = 30 + 2.2 * boom * s; if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
      n.time.value = t; n.focus.value = d - .35 * (1 - e); n.wide.value = .85 - .62 * e; n.shafts.value = .3 * clamp((song - .4) * 2.5); n.sunny.value.copy(L.sunny.value); V.set(.2, .8, 0).project(cam); n.at0.value.set(V.x * .5 + .5, V.y * .5 + .5 + 2 * e * e); V.set(-32, W.sunAt.value.y + 3, -W.sunAt.value.x).project(cam); n.sun.value.set(V.x * .5 + .5, V.y * .5 + .5); n.breath.value = 0; n.warm.value = .3 * dawn;
      W.lo.value.set(-7 - 3 * e, -.2 - 3.2 * e, -4.5 - 9 * e); W.hi.value.set(2.6 + 20 * e, 4.2 + 5 * e, 4.5 + 9 * e); W.large.value = 1 + e;
    }
    function step(dt) {
      clock += dt; const t = clock, two = sticks.read(), clay = L.clay.value > .5; gust += (.42 + .4 * Math.sin(t * .23) + .2 * Math.sin(t * .71) - gust) * ease(dt, 1); W.wind.value += dt * (.03 + .1 * gust); cold.gust(clamp(gust) * (phase === 'blow' ? 1 - .8 * air : phase === 'hush' ? .04 : phase === 'song' ? .5 : 1), phase === 'hush' ? .12 : 1); swings.forEach((s, i) => s.follow(two[i], dt)); live(dt, t, two); if (over) return; sound(two); listen();
      // clay is moved by hand, twelve pictures a second (a new note never waits for its picture); the camera, the light and all that is heard go on smoothly
      held += dt; if (!clay || held >= 1 / 12 || twang === 1) { L.time.value = t; if (clay) L.took.value = (L.took.value + .5) % 64; pose(held, t, two); fort.move(held, t, song, twang); held = 0; }
      light(dt, t); camera(dt, t); picture(dt, t, two);
      dots.forEach((q, i) => { q.t += dt; const u = q.t / q.long; if (u >= 1) { big[i] = 0; return; } const k = Math.exp(-q.drag * dt); q.vx *= k; q.vz = q.vz * k - .5 * gust * dt; q.vy = q.vy * k - q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; at.set([q.x, q.y, q.z], i * 3); ink.set([...q.c, q.a * Math.sin(Math.min(1, u * 5 + .1) * 1.57) * (1 - u)], i * 4); big[i] = q.size + q.grow * q.t; }); for (const k of ['position', 'ink', 'big']) cloud.attributes[k].needsUpdate = true;
      const o = !!sticks.pad?.state.b.options; if (o && !wasOn) onward(); wasOn = o;
    }
    function draw(ms) { if (over) return; frame = requestAnimationFrame(draw); const raw = ms - last; last = ms; step(clamp(raw / 1000, .001, .05)); if (over) return; lens.draw(scene, cam); slow = raw > 24 && raw < 200 ? slow + 1 : Math.max(0, slow - .5); if (slow > 70 && sharp > .7) { sharp *= .82; slow = 0; size(); } }

    // ---------- hands without a controller ----------
    const down = e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Escape') { e.preventDefault(); close(); return; } if (e.code === 'Enter' && !e.target.closest?.('button') && !e.repeat) { e.preventDefault(); onward(); return; } if (e.code === 'KeyC' && !e.repeat) { look(!L.clay.value); return; } if (sticks.key(e.code, true)) e.preventDefault(); }, upKey = e => sticks.key(e.code, false), gone = () => sticks.letGo();
    const point = e => { const r = innerHeight * .2, s = sticks.mouse.side; him.pipes[s].getWorldPosition(V).project(cam); const x = (e.clientX - (V.x * .5 + .5) * innerWidth) / r, y = -(e.clientY - (.5 - V.y * .5) * innerHeight) / r, k = Math.max(1, Math.hypot(x, y)); sticks.mouse.at = [x / k, y / k]; }, press = e => { if (e.button || e.target.closest('button')) return; e.preventDefault(); sticks.mouse = { side: e.clientX > innerWidth / 2 ? 1 : 0, at: [0, 0] }; point(e); }, move = e => { box.classList.add('pointing'); clearTimeout(move.t); move.t = setTimeout(() => box.classList.remove('pointing'), 2000); if (sticks.mouse) point(e); }, let0 = () => { sticks.mouse = null; };
    addEventListener('keydown', down); addEventListener('keyup', upKey); addEventListener('blur', gone); addEventListener('pointerup', let0); addEventListener('pointercancel', let0); addEventListener('resize', size); box.addEventListener('pointerdown', press); box.addEventListener('pointermove', move); $('.rideback').addEventListener('click', () => close()); $('.wayon').addEventListener('click', () => onward()); $('.wagain').addEventListener('click', () => { if (over) return; shut(); studio.load(RACK); open(onClose); }); $('.wlook').addEventListener('click', () => { look(!L.clay.value); box.focus({ preventScroll: true }); });
    function look(clay) { L.clay.value = clay ? 1 : 0; held = 1; $('.wlook').textContent = clay ? 'look: clay' : 'look: wool'; try { localStorage.setItem('homebrew.piper.clay', clay ? 1 : ''); } catch {} } look(!!localStorage.getItem('homebrew.piper.clay'));
    size(); frame = requestAnimationFrame(draw); show = { step, box, renderer, scene, cam, him, swings, sticks, cold, paint: (s = 1 / 60) => { step(s); if (!over) lens.draw(scene, cam); }, close, onward, get now() { return { woken: [...woken], phase, since, song, lit: fort.lit, air, done: [...done], dawn, notes: [...notes], bag: find('pipes1')?.p.bag.value, spoken: !!find('gamepad1')?.p.on.value }; }, look, set song(v) { song = v; } };

    function shut() {
      over = true; show = null; cancelAnimationFrame(frame); clearTimeout(move.t); [0, 1].forEach(lift); cold.close(); removeEventListener('keydown', down); removeEventListener('keyup', upKey); removeEventListener('blur', gone); removeEventListener('pointerup', let0); removeEventListener('pointercancel', let0); removeEventListener('resize', size);
      lens.dispose(); tartan.dispose(); scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); key.shadow.map?.dispose(); renderer.dispose(); renderer.forceContextLoss(); box.remove();
    }
    function close() { if (over) return; shut(); rest(false); onClose?.(); }
    function onward() { if (over) return; shut(); on(); }
  }
  return { open, get show() { return show; } };
}
