// The picture of RIDE (TINY GAME's second cartridge; rules, road and sound: ../ride.js): a wireframe race over the whole window. It opens out of the console's screen and goes back into it.
// One canvas, one kind of thing: glowing lines, drawn in a single call (WebGL2). The rest of the page rests meanwhile (body.riding), so this is less work than the rack.
// Speed is made of many small things: the road stretches with the energy, the lens widens, near things whip past, streaks run by, the craft leans into every move. No flashes, and nothing ever stops the time.
// Out again: esc, the key at the top right, another window in front, or the rack stopping. However it ends, close() puts everything back.
import { pixelText, textWidth } from '../../kit/pixel.js';
import { MARKS, SANDS } from './tinygame.marks.js';
import { EDGE, LANE, Ride, lane } from '../ride.js';
import { tuneName } from '../tinytunes.js';
import { byPad, createHands, everyone, nameOfKey } from './tinygame.pads.js';

const FAR = 180, MOST = 7000, SIZE = 12, OPEN = 0.55, SHUT = 0.42;
const rgb = c => [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16) / 255), GOOD = rgb('#ffe27a'), BAD = rgb('#ff3d62'), HOT = rgb('#ff9a24'), ICE = rgb('#c9f4ff'), GOLD = rgb('#ffd46b'), DUCK = rgb('#5dffb0');
// the colour and the mark of each box, as on the console
const BOX = Object.fromEntries(['tinydrums', 'tinytune', 'tinybass', 'tinyfx', 'tinynoise'].map((t, i) => [t, { c: rgb(SANDS[i][1]), mark: MARKS[i] }]));
// a colour for every step of the scale a chord can stand on
const TONES = ['#2fc4ee', '#7fd63a', '#a06bff', '#ff6ac1', '#ffb224', '#5f7bff', '#ff6a4a'].map(rgb);
const ARTS = [['......##.', '#....####', '#.#######', '.#######.', '.######..', '.#.#.#.#.'], ['..#...#..', '...###...', '..#####..', '.##.#.##.', '#########', '#.#...#.#', '...#.#...'], ['...##...', '..####..', '.######.', '##.##.##', '########', '..#..#..', '.#.##.#.', '#.#..#.#']];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, hash = n => { const h = Math.sin(n * 127.1 + 311.7) * 43758.5453; return h - Math.floor(h); };

const LINES = [`#version 300 es
layout(location=0) in vec2 q; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec4 c;
uniform mat3 turn; uniform vec3 eye; uniform vec4 lens;
out vec4 ink; out vec3 at;
void main() {
  vec3 p = turn * (a.xyz - eye), r = turn * (b.xyz - eye); float near = 0.35;
  if (p.z < near && r.z < near) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  if (p.z < near) p = mix(p, r, (near - p.z) / (r.z - p.z)); else if (r.z < near) r = mix(r, p, (near - r.z) / (p.z - r.z));
  vec2 s = vec2(lens.y, 1.0), u = p.xy * lens.x / p.z / s, v = r.xy * lens.x / r.z / s, px = vec2(lens.y, 1.0) * lens.z * 0.5, d = (v - u) * px; float l = length(d); d = l > 0.001 ? d / l : vec2(1.0, 0.0);
  float z = q.x < 0.5 ? p.z : r.z, flat_ = step(a.w, 0.0), w = abs(a.w) * lens.x / z * lens.z * 0.5; w = flat_ > 0.5 ? w : clamp(w, 1.1, 9.0);
  float halo = flat_ > 0.5 ? 0.0 : w * 2.2 + 3.0, wide = w * 0.5 + halo; vec2 e = (q.x < 0.5 ? u : v) * px + vec2(-d.y, d.x) * q.y * wide + d * (q.x * 2.0 - 1.0) * w * 0.4 * (1.0 - flat_);
  gl_Position = vec4(e / px, 0.0, 1.0); float f = clamp(z / lens.w, 0.0, 1.0); ink = vec4(c.rgb, b.w * (1.0 - f * f * (3.0 - 2.0 * f))); at = vec3(q.y * wide, w * 0.5, halo);
}`, `#version 300 es
precision mediump float; in vec4 ink; in vec3 at; out vec4 o;
void main() { float d = abs(at.x), core = 1.0 - smoothstep(at.y - 0.6, at.y + 0.6, d), glow = at.z > 0.0 ? exp(-max(0.0, d - at.y) / at.z * 4.0) * 0.32 * (1.0 - smoothstep(0.7, 1.0, d / (at.y + at.z))) : 0.0; o = vec4((ink.rgb + core * 0.25) * max(core, glow) * ink.a, 1.0); }`];
const SKY = [`#version 300 es
out vec2 p; void main() { p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }`, `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform mat3 turn; uniform vec4 lens; uniform vec3 tone; uniform vec3 power;
void main() {
  vec3 d = normalize(vec3(p.x * lens.y / lens.x, p.y / lens.x, 1.0) * turn); vec3 c = mix(vec3(0.012, 0.012, 0.045), vec3(0.03, 0.01, 0.075), clamp(0.5 - d.y, 0.0, 1.0));
  c += tone * (exp(-abs(d.y) * 11.0) * (0.16 + 0.2 * power.x) + exp(-abs(d.y) * 60.0) * 0.18);
  vec2 s = d.xy / max(d.z, 0.05) - vec2(0.0, 0.17); float r = length(s), slit = smoothstep(0.0, 0.004, abs(mod(s.y * 26.0, 1.0) - 0.5) / 26.0 - max(0.0, 0.10 - s.y) * 0.055);
  c += (tone * 0.75 + vec3(0.2, 0.08, 0.1)) * (1.0 - smoothstep(0.196, 0.2, r)) * slit * step(0.0, d.y) * (0.34 + 0.22 * power.y) * power.z; c += tone * exp(-r * 5.0) * 0.14 * step(0.0, d.y) * power.z;
  o = vec4(c * (1.0 - 0.35 * dot(p, p) * 0.5), 1.0);
}`];

// the canvas and its two programs; a list of lines is filled anew for every frame
class Glow {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('no WebGL'); this.canvas = canvas;
    const make = ([v, f]) => { const p = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join(' ')); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); } return { p, u }; };
    this.lines = make(LINES); this.sky = make(SKY); this.data = new Float32Array(MOST * SIZE); this.n = 0; this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW); for (const k of [1, 2, 3]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, SIZE * 4, (k - 1) * 16); gl.vertexAttribDivisor(k, 1); }
    this.none = gl.createVertexArray();
  }
  // width in units of the road; below 0 = an even, see-through surface that wide
  line(x, y, z, x2, y2, z2, c, a = 1, w = 0.07) { if (this.n >= MOST) return; const i = this.n++ * SIZE, d = this.data; d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = w; d[i + 4] = x2; d[i + 5] = y2; d[i + 6] = z2; d[i + 7] = a; d[i + 8] = c[0]; d[i + 9] = c[1]; d[i + 10] = c[2]; }
  fit() { const k = Math.min(devicePixelRatio || 1, Math.sqrt(2.1e6 / (innerWidth * innerHeight))), w = Math.max(2, Math.round(innerWidth * k)), h = Math.max(2, Math.round(innerHeight * k)); if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } }
  draw({ turn, eye, focus, tone, power }) {
    const { gl, canvas } = this, lens = [focus, canvas.width / canvas.height, canvas.height, FAR]; gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND); gl.useProgram(this.sky.p); gl.bindVertexArray(this.none); let { u } = this.sky; gl.uniformMatrix3fv(u.turn, false, turn); gl.uniform4fv(u.lens, lens); gl.uniform3fv(u.tone, tone); gl.uniform3fv(u.power, power); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(this.lines.p); ({ u } = this.lines); gl.uniformMatrix3fv(u.turn, false, turn); gl.uniform3fv(u.eye, eye); gl.uniform4fv(u.lens, lens); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * SIZE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n); this.drawn = this.n; this.n = 0;
  }
  free() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}

// studio, power(on): starts the rack, rest(on): the page behind stops drawing, say: the display
// borrow: the rack's own state is about to change for a while (true) or is back (false)
export function createRide({ studio, power, rest, say, borrow = () => {} }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'); let made = null, show = null;
  // while the player holds the key: the picture is prepared, so that nothing stutters when it opens
  function ready() {
    if (made) return made; const box = document.createElement('div'); box.className = 'ride'; box.tabIndex = -1; box.setAttribute('role', 'application'); box.setAttribute('aria-label', 'RIDE: the mouse, A and D or a GAMEPAD steer, a click or space jumps, S or the right button dives, W is a boost, escape goes back to the rack');
    box.innerHTML = '<canvas class="ridepicture"></canvas><canvas class="ridewords"></canvas><button class="rideback" title="back to the rack (esc)">esc · back</button>';
    try { made = { box, glow: new Glow(box.firstChild), words: box.children[1].getContext('2d') }; } catch (err) { console.warn('no ride:', err.message); say('RIDE needs WebGL', 'this browser has it switched off', 3500); return null; }
    made.box.hidden = true; document.body.append(box); made.glow.canvas.width = made.glow.canvas.height = 8; made.glow.draw({ turn: [1, 0, 0, 0, 1, 0, 0, 0, 1], eye: [0, 0, 0], focus: 1, tone: [0, 0, 0], power: [0, 0, 0] }); return made;
  }
  function forget() { if (!made || show) return; made.glow.free(); made.box.remove(); made = null; }

  // from: the rectangle on the page it opens out of
  async function open(inst, screen) {
    if (show || !inst.match || inst.match.whole.length < 5) return false; if (!ready()) return false; if (!studio.running) await power(true); if (!studio.running || show || !inst.match.whole.length) { forget(); return false; }
    const { box, glow, words } = made, match = inst.match, still = calm.matches, from = () => { const r = screen.isConnected ? screen.getBoundingClientRect() : { top: innerHeight / 2, bottom: innerHeight / 2, left: innerWidth / 2, right: innerWidth / 2 }; return `inset(${Math.max(0, r.top)}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${Math.max(0, r.left)}px round 8px)`; };
    const keys = new Set(), s = show = { over: false, bits: [], pops: [], shake: 0, dip: 0, dv: 0, roll: 0, v: 30, far: 0, tone: [...TONES[0]], hint: 9, gap: 5, tilt: 0, trail: [], energy: 0.35 }; let frame = 0, last = performance.now(), off = 0, told = 0, full = false, since = last, held = 0;
    const pop = (text, c = '#ffd46b', big = 1) => { s.pops = [{ text, c, big, t: 0 }]; };
    const burst = (x, y, c, n, v) => { for (let i = 0; i < (still ? n / 4 : n) && s.bits.length < 260; i++) { const a = Math.random() * 6.283, b = Math.random() * 2 - 1, q = Math.sqrt(1 - b * b) * v * (0.4 + Math.random()); s.bits.push({ x, y, z: 0.5, vx: Math.cos(a) * q, vy: Math.sin(a) * q * 0.8 + 2, vz: s.v * (0.55 + Math.random() * 0.5), c, t: 0.3 + Math.random() * 0.45 }); } };
    borrow(true); const ride = s.ride = match.ride = new Ride(studio, match, (what, w) => {
      if (FEEL[what] && byPad()) grips.feel(...FEEL[what]);
      if (what === 'light') { burst(lane(w.k), w.up ? 2 : 0.7, GOOD, 9, 7); s.kick = 1; } else if (what === 'land') { s.dv -= 15; s.shake = Math.max(s.shake, w.beat ? 0.7 : 0.35); burst(ride.x - 1, 0.1, ICE, w.beat ? 16 : 7, 9); burst(ride.x + 1, 0.1, ICE, w.beat ? 16 : 7, 9); if (w.beat) pop('on the beat', '#c9f4ff'); }
      else if (what === 'jump') s.dv += 6; else if (what === 'dive') s.dv -= 7; else if (what === 'under it') burst(ride.x, 1.2, DUCK, 10, 7); else if (what === 'bump') { s.shake = 1.2; burst(ride.x, 1.4, DUCK, 50, 14); pop('crunch', '#5dffb0', 2); }
      else if (what === 'boost') { pop('boost', '#ffffff', 2); s.shake = 0.5; burst(ride.x, 0.6, ICE, 30, 12); } else if (what === 'new') { pop(ride.track.tunes ? `new ${w.names}` : `${w.names} back`, '#ffffff', 2); s.shake = 0.6; for (const t of w.types) for (const x of [-4, 0, 4]) burst(x, 4, BOX[t].c, 22, 15); studio.inst.get(inst.id)?.match?.cheer(); } else if (what === 'clip') { s.shake = 1; burst(ride.x, 1, BAD, 40, 13); pop('echo', '#ff5b7a'); } else if (what === 'crash') { s.shake = 1.5; burst(ride.x, 1, HOT, 60, 15); pop('tape stop', '#ff9a24', 2); } else if (what === 'over it') burst(ride.x, 0.9, HOT, 8, 6);
      else if (what === 'close') { pop('close'); burst(ride.x, 0.8, GOLD, 10, 8); } else if (what === 'over') { pop('overdrive', '#ffffff', 3); s.shake = 0.8; burst(ride.x, 1, GOLD, 70, 18); } else if (what === 'calm') pop('phew', '#c9f4ff'); else if (what === 'streak') pop(`${w.n} in a row`, '#ffe27a', 2);
      else if (what === 'done') { s.end = 0; for (const x of [-3, 0, 3]) burst(x, 3, GOLD, 40, 16); }
    });
    // ---------- hands ----------
    // every GAMEPAD on the rack drives. down / up are the same as on the keyboard: jump, dive, boost, back
    const DIVE = ['circle', 'l2', 'l1', 'down'], RUSH = ['r2', 'r1', 'triangle', 'up'], grips = createHands({ host: studio, pads: () => everyone(studio), touch: x => { ride.goal = clamp((x * 2 - 1) * 1.35, -1, 1) * (EDGE - 0.7); },
      down(k) { if (s.over) return; if (k === 'create' || k === 'options' || (k === 'circle' && ride.done && s.end > 0.8)) close(); else if (k === 'cross' || k === 'pad') press(); else if (DIVE.includes(k)) ride.under(true); else if (RUSH.includes(k)) ride.boost(true); },
      up(k) { if (s.over) return; if (DIVE.includes(k)) ride.under(false); else if (RUSH.includes(k)) ride.boost(false); } }); grips.pedals(true);
    // what a hand feels of it
    const FEEL = { light: [0, 0.22, 35], land: [0.5, 0.2, 90], bump: [0.8, 0.6, 260], clip: [0.5, 0.8, 220], crash: [1, 0.7, 420], boost: [0.35, 0.5, 260], close: [0, 0.6, 90], over: [0.7, 0.7, 500], new: [0.5, 0.4, 200], done: [0.6, 0.6, 600] };
    const press = () => { if (ride.done) { if (s.end > 0.8) { ride.begin(); s.end = null; s.hint = 2; pop(ride.track.name, '#ffffff', 3); } return; } ride.leap(ride.pos ?? 0); };
    const BOOST = ['KeyW', 'ArrowUp', 'ShiftLeft', 'ShiftRight'], down = e => {
      e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); close(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.target === back && (e.code === 'Enter' || e.code === 'Space')) return; if (e.code === 'Tab' || /^F\d+$/.test(e.code)) return; e.preventDefault(); if (e.repeat) return;
      if (['KeyA', 'ArrowLeft'].includes(e.code)) keys.add('l'); else if (['KeyD', 'ArrowRight'].includes(e.code)) keys.add('r'); else if (['Space', 'Enter'].includes(e.code)) press(); else if (['KeyS', 'ArrowDown'].includes(e.code)) ride.under(true); else if (BOOST.includes(e.code)) ride.boost(true);
    }, up = e => { e.stopImmediatePropagation(); if (['KeyA', 'ArrowLeft'].includes(e.code)) keys.delete('l'); if (['KeyD', 'ArrowRight'].includes(e.code)) keys.delete('r'); if (['KeyS', 'ArrowDown'].includes(e.code)) ride.under(false); if (BOOST.includes(e.code)) ride.boost(false); };
    const back = box.querySelector('.rideback'), aim = e => { ride.goal = clamp((e.clientX / innerWidth * 2 - 1) * 1.35, -1, 1) * (EDGE - 0.7); held = performance.now(); box.classList.toggle('pointing', e.clientY < 70 && e.clientX > innerWidth - 220); }, stop = e => e.stopPropagation(), click = e => { if (e.target === back) return; aim(e); if (e.button === 2) ride.under(true); else if (!e.button) press(); }, unclick = e => { if (e.button === 2) ride.under(false); };      // mouse events: they come for every button, also while another one is down
    const away = () => { keys.clear(); ride.under(false); ride.boost(false); setTimeout(() => { if (show === s && !document.hasFocus() && performance.now() - since > 1500) close(); }, 250); }, hid = () => { if (document.hidden) close(); }, wide = () => { if (document.fullscreenElement === box) full = true; else if (full) close(); }, menu = e => e.preventDefault();
    addEventListener('keydown', down, true); addEventListener('keyup', up, true); addEventListener('blur', away); document.addEventListener('visibilitychange', hid); document.addEventListener('fullscreenchange', wide); box.addEventListener('pointermove', aim); box.addEventListener('pointerdown', stop); box.addEventListener('mousedown', click); box.addEventListener('mouseup', unclick); box.addEventListener('contextmenu', menu); back.onclick = () => close();

    // ---------- the picture ----------
    function build(pos, dt) {
      const g = glow, { road } = ride, gap = s.gap, first = pos - 6 / gap, end = pos + FAR / gap, C0 = road.bend(pos), C1 = road.lean(pos), H0 = road.hill(pos), swing = still ? 0.25 : 0.55;
      const X = p => (road.bend(p) - C0 - C1 * (p - pos)) * swing, Y = p => road.hill(p) - H0, tones = new Map(), tone = p => { const h = Math.floor(p / 8); if (!tones.has(h)) tones.set(h, TONES[road.bar(Math.floor(h / 2)).root[((h % 2) + 2) % 2] % 7]); return tones.get(h); };
      const seg = (x, y, p, x2, y2, p2, c, a, w) => g.line(X(p) + x, Y(p) + y, (p - pos) * gap, X(p2) + x2, Y(p2) + y2, (p2 - pos) * gap, c, a, w), sky = p => road.part(Math.floor(p / 16)) === 'sky';
      const { place } = ride.track, city = place === 'city', canyon = place === 'canyon', tube = place === 'tunnel', beat = 1 - ((pos % 4) + 4) % 4 / 4, cuts = new Set(road.all('cuts', first, end)); s.goal = tone(pos + 1);
      // the road
      const fine = gap > 6.5 ? 2 : 1;
      for (let q = Math.floor(first * fine) / fine; q < end; q += 1 / fine) {
        const c = tone(q), up = sky(q), n = q + 1 / fine; for (const x of [-EDGE, EDGE]) seg(x, 0, q, x, 0, n, c, 1, 0.13); for (const x of [-1.5, -0.5, 0.5, 1.5]) if (!up || Math.floor(q) % 2) seg(x * LANE, 0, q, x * LANE, 0, n, c, up ? 0.35 : 0.24, 0.035);
        if (!up && city) for (const x of [-1, 1]) for (const [d, a] of [[7.5, 0.3], [13, 0.2], [24, 0.14]]) seg(x * d, -0.8 - d * 0.05, q, x * d, -0.8 - d * 0.05, n, c, a, 0.05);
      }
      for (let q = Math.ceil(first); q < end; q++) {
        const c = tone(q), m = ((q % 16) + 16) % 16, up = sky(q), cut = cuts.has(q); if (!up || m % 4 === 0) seg(-EDGE, 0, q, EDGE, 0, q, cut ? BAD : c, cut ? 0.95 : m === 0 ? 1 : m % 4 === 0 ? 0.7 : 0.22, cut ? 0.16 : m % 4 === 0 ? 0.09 : 0.04);
        if (cut) for (const x of [-1, 1]) { seg(x * EDGE, 0, q, x * (EDGE + 1), 1.6, q + 0.5, BAD, 0.9, 0.09); seg(x * (EDGE + 1), 1.6, q + 0.5, x * EDGE, 0, q + 1, BAD, 0.9, 0.09); }
        for (const x of [-1, 1]) { seg(x * (EDGE + 0.9), 0, q, x * (EDGE + 0.9), m % 4 ? 0.8 : 2.2, q, c, m % 4 ? 0.5 : 0.9, 0.07); if (!up && city && m % 2 === 0) seg(x * EDGE, 0, q, x * 40, -2.8, q, c, 0.13, 0.05); }
        // the canyon: ragged walls of rock, close by
        if (!up && canyon) for (const x of [-1, 1]) {
          const at = (p, k) => { const r = hash(p * 3.7 + x * 11 + k * 5.1), far = 0.75 + 0.35 * Math.sin(p / 9 + x); return k === 0 ? [x * (EDGE + 1.6 + r * 1.5), -0.6] : k === 1 ? [x * (EDGE + 3 + r * 3), (2.6 + r * 3.4) * far] : k === 2 ? [x * (EDGE + 6 + r * 4), (7 + r * 6) * far] : [x * (EDGE + 13 + r * 7), (10 + r * 9) * far]; };
          for (let k = 0; k < 4; k++) { const a = at(q, k), b = at(q + 1, k); seg(...a, q, ...b, q + 1, c, 0.55 - k * 0.08, 0.06); if (k < 3) { seg(...a, q, ...at(q, k + 1), q, c, 0.42, 0.05); if ((q + k) % 2) seg(...a, q, ...at(q + 1, k + 1), q + 1, c, 0.24, 0.04); } }
        }
        // the tunnel: ribs all round, one on every beat brighter
        if (!up && tube) { const R = 8.4, pt = k => { const a = (k + 0.5) / 8 * Math.PI * 2 - Math.PI / 2; return [Math.cos(a) * R, 3.4 + Math.sin(a) * R * 0.78]; }; for (let k = 0; k < 8; k++) { if (m % 2 === 0) seg(...pt(k), q, ...pt(k + 1), q, c, m % 4 ? 0.3 : 0.75, m % 4 ? 0.05 : 0.09); seg(...pt(k), q, ...pt(k), q + 1, c, 0.34, 0.05); if (m % 4 === 0 && k % 2) seg(...pt(k), q, ...pt(k + 1), q + 4, c, 0.2, 0.04); } }
        // the town: higher where the tune is higher; its roofs jump with the beat
        if (!up && city && m % 2 === 0) for (const x of [-1, 1]) { const r = hash(q * 2 + x), w = 3 + hash(q + 9) * 4, a = x * (10 + r * 15), b = a + x * w, h = 1.5 + r * r * 17 * (0.86 + 0.14 * beat * (still ? 0 : 1)), y = -1.6, e = q + 1.3, al = 0.5; seg(a, y, q, a, h, q, c, al, 0.06); seg(b, y, q, b, h, q, c, al, 0.06); seg(a, h, q, b, h, q, c, al, 0.06); seg(a, h, q, a, h, e, c, al, 0.06); seg(a, y, e, a, h, e, c, al * 0.7, 0.05); seg(b, h, q, b, h, e, c, al * 0.5, 0.05); seg(a, h, e, b, h, e, c, al * 0.5, 0.05); if (r > 0.5) for (let k = 1; k < h / 2.4; k++) seg(a, k * 2.4, q, a, k * 2.4, e, c, 0.28, 0.04); }
      }
      // kicks: gates over the road
      for (const p of road.all('gates', first, end)) { const c = tone(p), near = clamp(1 - Math.abs(p - pos) * gap / 24), a = 0.55 + near * 0.45, pts = [[-5.6, 0], [-7.2, 3], [-5.6, 6.4], [-2.4, 7.8], [2.4, 7.8], [5.6, 6.4], [7.2, 3], [5.6, 0]]; for (let k = 0; k < 7; k++) seg(...pts[k], p, ...pts[k + 1], p, c, a, 0.13); }
      // the big gates: there a box changes over. In its colour, with its mark on top
      for (const w of road.swaps) if (w.s > first && w.s < end) w.types.forEach((t, j) => { const { c, mark } = BOX[t], z = w.s + j * 0.7, R = 1.45 + j * 0.12, pts = [[-5.6, 0], [-7.2, 3], [-5.6, 6.4], [-2.4, 7.8], [2.4, 7.8], [5.6, 6.4], [7.2, 3], [5.6, 0]].map(([x, y]) => [x * R, y * R]); for (const d of [0, 0.3]) for (let k = 0; k < 7; k++) seg(...pts[k], z + d, ...pts[k + 1], z + d, c, 1, 0.24); for (const k of [1, 2, 3, 4, 5, 6]) seg(...pts[k], z, ...pts[k], z + 0.3, c, 0.8, 0.1); const x0 = (j - (w.types.length - 1) / 2) * 5 - 1.6; mark.forEach((r, i) => { for (let k = 0; k < 5; k++) if (r[k] === '#') { let e = k; while (r[e + 1] === '#') e++; seg(x0 + k * 0.7, 16 - i * 0.7, w.s, x0 + (e + 0.8) * 0.7, 16 - i * 0.7, w.s, c, 1, 0.36); k = e; } }); });
      // lights, joined by a thin line: the way of the tune
      let was = null; for (const l of road.all('lights', first, end)) {
        const x = lane(l.k), y = l.up ? 2.1 : 0.75; if (was && l.s - was.s <= 6 && !was.gone) seg(lane(was.k), was.up ? 2.1 : 0.75, was.s, x, y, l.s, GOOD, 0.3, 0.045); was = l; if (l.gone || l.s < pos - 2 / gap) continue;
        const r = 0.46, t = pos * 0.5 + l.s, w = Math.cos(t) * r, z = Math.sin(t) * r / gap, tall = 0.62; for (const [i, j] of [[w, z], [-w, -z], [-z * gap, w / gap], [z * gap, -w / gap]]) { seg(x + i, y, l.s + j, x, y + tall, l.s, GOOD, 1, 0.09); seg(x + i, y, l.s + j, x, y - tall, l.s, GOOD, 1, 0.09); } seg(x - 0.5, 0.02, l.s, x + 0.5, 0.02, l.s, GOOD, 0.6, 0.06);
      }
      // walls and hurdles
      for (const w of road.all('walls', first, end)) {
        if (w.low) { const a = -EDGE - 0.6, b = EDGE + 0.6, lo = 1.35, hi = 3.5, dim = w.on === true && w.s < pos ? 0.4 : 1, c = DUCK; g.line(X(w.s) + a, Y(w.s) + (lo + hi) / 2, (w.s - pos) * gap, X(w.s) + b, Y(w.s) + (lo + hi) / 2, (w.s - pos) * gap, c, 0.15 * dim, -(hi - lo)); seg(a, lo, w.s, b, lo, w.s, c, dim, 0.18); seg(a, hi, w.s, b, hi, w.s, c, dim, 0.12); for (const x of [a, b]) seg(x, 0, w.s, x, hi, w.s, c, dim, 0.15); for (let x = a + 0.8; x < b - 0.8; x += 1.6) { seg(x, 2.8, w.s, x + 0.45, 2, w.s, c, dim * 0.9, 0.1); seg(x + 0.45, 2, w.s, x + 0.9, 2.8, w.s, c, dim * 0.9, 0.1); } continue; }
        const a = lane(w.a) - LANE / 2, b = lane(w.b) + LANE / 2, c = w.jump ? HOT : BAD, h = w.jump ? 1.05 : 3.4, dim = w.on === true && w.s < pos ? 0.4 : 1; g.line(X(w.s) + a, Y(w.s) + h / 2, (w.s - pos) * gap, X(w.s) + b, Y(w.s) + h / 2, (w.s - pos) * gap, c, 0.16 * dim, -h);
        seg(a, 0, w.s, a, h, w.s, c, dim, 0.15); seg(b, 0, w.s, b, h, w.s, c, dim, 0.15); seg(a, h, w.s, b, h, w.s, c, dim, 0.17); seg(a, 0.03, w.s, b, 0.03, w.s, c, dim, 0.12);
        if (w.jump) { for (let x = a + 0.7; x < b - 0.6; x += 1.4) { seg(x, 0.3, w.s, x + 0.45, 0.72, w.s, c, dim * 0.9, 0.09); seg(x + 0.45, 0.72, w.s, x + 0.9, 0.3, w.s, c, dim * 0.9, 0.09); } } else { for (let x = a; x < b - 0.1; x += LANE) { seg(x, 0, w.s, x + LANE, h, w.s, c, dim * 0.5, 0.06); seg(x + LANE, 0, w.s, x, h, w.s, c, dim * 0.5, 0.06); } seg(a, 0.03, w.s - 1.2, a, 0.03, w.s, c, 0.6, 0.08); seg(b, 0.03, w.s - 1.2, b, 0.03, w.s, c, 0.6, 0.08); }
      }
      // noises: somebody stands beside the road
      for (const n of road.all('signs', first, end)) { const rows = ARTS[n.art % 3], k = 0.55, x0 = n.side * 9.4 - rows[0].length * k / 2, hop = still ? 0 : Math.abs(Math.sin(pos * 0.785 + n.s)) * 0.7; rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') { let e = i; while (r[e + 1] === '#') e++; const y = 1 + (rows.length - j) * k + hop; seg(x0 + i * k, y, n.s, x0 + (e + 0.8) * k, y, n.s, HOT, 0.95, 0.3); i = e; } }); }
      if (road.end > first && road.end < end) for (const [k, c] of [[0, GOLD], [0.5, ICE], [1, GOLD]]) { const p = road.end + k; seg(-6, 0, p, -6, 8, p, c, 1, 0.2); seg(-6, 8, p, 6, 8, p, c, 1, 0.2); seg(6, 8, p, 6, 0, p, c, 1, 0.2); }
      // streaks in the air, longer the faster it goes
      if (!still) { const n = 40 + Math.round((s.energy + s.rush * 0.6) * 70), long = s.v * (0.02 + 0.055 * (s.energy + s.rush * 0.4) ** 2); for (let i = 0; i < n; i++) { const a = hash(i) * 3.5 - 0.18, r = 7 + hash(i + 50) * 19, z = FAR * 0.8 - ((s.far * (0.9 + hash(i + 7) * 0.3) + hash(i + 99) * FAR) % (FAR * 0.85)); g.line(Math.cos(a) * r, Math.sin(a) * r, z, Math.cos(a) * r, Math.sin(a) * r, z + long, i % 3 ? ICE : s.tone, 0.16 + s.energy * 0.5, 0.05); } }
      // the craft: a paper dart of light that leans into every move, its trail, and its shadow while it's in the air
      const h = ride.height(pos) + 0.35 - ride.low * 0.2 + s.dip * 0.12, x = ride.x, bank = clamp(-ride.v * 0.045, -0.75, 0.75), up = clamp((ride.height(pos + 0.3) - ride.height(pos)) * 0.35, -0.5, 0.5), cb = Math.cos(bank), sb = Math.sin(bank), wing = 0.92, P = (a, b, z) => [x + a * cb - b * sb, h + a * sb + b * cb + z * up * 0.4, z], N = P(0, 0, 1.5), A = P(-wing, 0, -0.8), B = P(wing, 0, -0.8), T = P(0, 0.42 - ride.low * 0.28, -0.7), K = P(0, 0.05, -0.35), hot = ride.over ? GOLD : ride.dive ? DUCK : ICE;
      for (const [a, b, w] of [[N, A, 0.055], [N, B, 0.055], [N, T, 0.04], [A, K, 0.05], [B, K, 0.05], [A, T, 0.05], [B, T, 0.05], [T, K, 0.05]]) g.line(...a, ...b, hot, 1, w); const flame = 0.8 + s.energy * 1.6 + s.rush * 2.2 + (still ? 0 : Math.random() * 0.5); for (const k of [-0.4, 0.4]) { const f = P(k, 0.08, -0.7), e = P(k * 0.8, 0.08, -0.7 - flame); g.line(...f, ...e, s.tone, 1, 0.09); }
      s.trail.unshift([x, h, s.far]); while (s.trail.length > 2 && s.far - s.trail.at(-1)[2] > 9) s.trail.pop(); for (const k of [-wing, wing]) for (let i = 1; i < s.trail.length; i++) { const [a, b, f] = s.trail[i - 1], [c, d, e] = s.trail[i]; g.line(a + k * 0.95, b - 0.05, f - s.far - 0.9, c + k * 0.95, d - 0.05, e - s.far - 0.9, s.tone, 0.7 * (1 - i / s.trail.length), 0.06); }
      if (h > 0.6) { g.line(x - 0.9, 0.02, -0.5, x, 0.02, 1.6, ICE, 0.35, 0.05); g.line(x + 0.9, 0.02, -0.5, x, 0.02, 1.6, ICE, 0.35, 0.05); }
      for (const b of s.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy -= 18 * dt; b.z += (b.vz - s.v) * dt; b.t -= dt; if (b.y < 0.03 && b.vy < 0) { b.y = 0.03; b.vy *= -0.45; } g.line(b.x, b.y, b.z, b.x - b.vx * 0.03, b.y - b.vy * 0.03, b.z - (b.vz - s.v) * 0.03, b.c, clamp(b.t * 4), 0.05); } s.bits = s.bits.filter(b => b.t > 0 && b.z > -5);
    }
    // the words, in dots as on the console: only what one needs
    const K = id => nameOfKey(id, grips.letters);
    function write(dt) {
      const cv = words.canvas, k = Math.max(2, Math.round(innerHeight / 300)), W = Math.ceil(innerWidth / k), H = Math.ceil(innerHeight / k), cx = words; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } cx.clearRect(0, 0, W, H); const text = (t, x, y, n, c, how) => { pixelText(cx, t, x + 1, y + 1, n, 'rgba(4, 4, 18, .8)', how); pixelText(cx, t, x, y, n, c, how); };
      const { tunes } = ride.track, b = ride.road, bar = Math.floor(ride.pos / 16); text(ride.track.name, 8, 8, 2, '#c9f4ff'); if (tunes) { const on = tunes.indexOf(b.state('tinytune', bar).n); let x = 8; tunes.forEach((n, i) => { text(tuneName(n), x, 22, 1, i === on ? '#ffd46b' : i < on ? '#8d7bd0' : '#5c6796'); x += textWidth(tuneName(n)) + 8; }); } else text(s.own, 8, 22, 1, '#ffd46b'); if (ride.points) { text(`${ride.points}`, W >> 1, 8, 2, ride.times > 1 ? '#ffffff' : '#ffe27a', 'center'); if (ride.times > 1) text(`x${ride.times}`, (W >> 1) + textWidth(`${ride.points}`, 2) / 2 + 6, 8, 2, '#ff6ac1'); } const part = clamp((ride.pos - b.from * 16) / (b.bars * 16)); cx.fillStyle = 'rgba(200, 220, 255, .2)'; cx.fillRect(8, 31, 84, 2); cx.fillStyle = '#ffd46b'; cx.fillRect(8, 31, 84 * part, 2); for (const w of b.swaps) { cx.fillStyle = `rgb(${BOX[w.types[0]].c.map(v => v * 255 | 0)})`; cx.fillRect(8 + Math.round((w.s - b.from * 16) / (b.bars * 16) * 84), 30, 2, 4); }
      // energy: sixteen lamps along the lower edge
      const e = ride.over ? 1 : s.energy, x0 = Math.round(W / 2 - 64); for (let i = 0; i < 16; i++) { const on = e * 16 > i + 0.25; cx.fillStyle = on ? (ride.over ? '#ffffff' : i > 12 ? '#ff6ac1' : i > 7 ? '#ffd46b' : '#2fc4ee') : 'rgba(160, 190, 255, .16)'; const h = 3 + (i >> 2); cx.fillRect(x0 + i * 8, H - 9 - h, 6, h); } text('speed', x0 - 4, H - 14, 1, '#9fb4e6', 'right'); if (ride.streak > 2) text(`${ride.streak}`, x0 + 133, H - 19, 2, '#ffe27a');
      for (const p of s.pops) { p.t += dt; const n = p.big + 1, y = Math.round(H * 0.3 - ease(p.t / 0.9) * 14), a = clamp((0.95 - p.t) * 4); cx.globalAlpha = a; text(p.text, Math.round(W / 2), y, p.t < 0.08 && !still ? n + 1 : n, p.c, 'center'); cx.globalAlpha = 1; } s.pops = s.pops.filter(p => p.t < 0.95);
      if (s.hint > 0 && ride.result == null) { cx.globalAlpha = clamp(s.hint); (byPad() ? [[grips.full ? 'stick, touchpad or tilt: steer' : 'stick or arrows: steer', '#ffffff'], [`${K('cross')}: jump the orange`, '#ff9a24'], [`${K('circle')} or L2: dive under the green`, '#5dffb0'], ['R2: boost, while you have speed', '#2fc4ee'], ['small keys: back to the rack', '#9fb4e6']] : [['mouse or A D: steer', '#ffffff'], ['click or space: jump the orange', '#ff9a24'], ['right button or S: dive under the green', '#5dffb0'], ['W: boost, while you have speed', '#2fc4ee'], ['esc: back to the rack', '#9fb4e6']]).forEach(([t, c], i) => text(t, W >> 1, (H * 0.15 | 0) + i * 9, 1, c, 'center')); cx.globalAlpha = 1; }
      if (ride.result && s.end != null) { const r = ride.result, y = Math.round(H * 0.2), a = clamp(s.end * 2); cx.globalAlpha = a; cx.fillStyle = 'rgba(5, 5, 20, .72)'; cx.fillRect((W >> 1) - 96, y - 9, 192, 96); text(r.record ? 'new record' : 'you made it', W >> 1, y, 3, r.record ? '#ffd46b' : '#c9f4ff', 'center'); text(`${Math.round(r.points * ease(s.end / 0.9))} points`, W >> 1, y + 24, 2, '#ffe27a', 'center'); text(`${r.share}% of the lights · ${r.best} in a row · best ${r.top}`, W >> 1, y + 40, 1, '#cfd8ff', 'center'); if (r.fresh.length) text(`now in your tunes: ${r.fresh.map(tuneName).join(', ')}`, W >> 1, y + 50, 1, '#7fd63a', 'center'); if (r.opens) text(`new track: ${r.next}`, W >> 1, y + 60, 1, '#ff6ac1', 'center'); if (s.end > 0.8) text(`${byPad() ? K('cross') : 'space or click'}: ${r.on ? 'on to the ' + r.next : 'again'} · ${byPad() ? K('circle') : 'esc'}: back`, W >> 1, y + 74, 1, '#ffffff', 'center'); cx.globalAlpha = 1; }
    }
    function paint(now = performance.now()) {
      const dt = clamp((now - last) / 1000, 0, 0.1); last = now; const { ac } = studio, raw = ac.currentTime - (ac.outputLatency || 0) - now / 1000; off = !off || Math.abs(raw - off) > 0.06 ? raw : off + (raw - off) * 0.06; const pos = Math.max(s.pos ?? -1e9, studio.position(now / 1000 + off)); s.pos = pos;
      if (keys.size) ride.goal = clamp(ride.goal + (keys.has('r') - keys.has('l')) * 15 * dt, -(EDGE - 0.7), EDGE - 0.7); const by = grips.steer; if (by) ride.goal = clamp(ride.goal + by * 19 * dt, -(EDGE - 0.7), EDGE - 0.7); ride.tick(dt, pos); s.energy += ((ride.over ? 1.25 : ride.energy) - s.energy) * (1 - Math.exp(-dt * 1.7));
      s.rush = (s.rush ?? 0) + ((ride.rush ? 1 : 0) - (s.rush ?? 0)) * (1 - Math.exp(-dt * 5)); s.sun = (s.sun ?? 1) + ((ride.track.place === 'tunnel' && ride.road.part(Math.floor(pos / 16)) !== 'sky' ? 0.12 : 1) - (s.sun ?? 1)) * (1 - Math.exp(-dt * 2)); const halt = ride.halt && pos < ride.halt.to ? 1 : 0; s.slow = (s.slow ?? 0) + (halt - (s.slow ?? 0)) * (1 - Math.exp(-dt * (halt ? 5 : 9))); s.v = (still ? 30 : 34 + 46 * s.energy + 32 * s.rush) * (1 - 0.35 * s.slow); s.gap = Math.max(1.6, s.v * ride.dur); s.far += s.v * dt; s.hint -= (now - (s.clock ?? now)) / 1000; s.clock = now; if (s.end != null) s.end += dt;
      for (let i = 0; i < 3; i++) { s.dv += (-s.dip * 190 - s.dv * 13) * dt / 3; s.dip += s.dv * dt / 3; } s.shake *= Math.exp(-dt * 5.5); s.roll += (clamp(-ride.v * 0.011, -0.2, 0.2) - ride.road.lean(pos) * 0.012 - s.roll) * (1 - Math.exp(-dt * 7)); for (const k of [0, 1, 2]) s.tone[k] += ((s.goal ?? TONES[0])[k] - s.tone[k]) * (1 - Math.exp(-dt * 6));
      glow.fit(); build(pos, dt); const j = still ? 0 : s.shake * 0.13, h = ride.height(pos), rise = (ride.road.hill(pos + 14 / s.gap) - ride.road.hill(pos)) / 14, roll = still ? 0 : s.roll + Math.sin(now / 23) * j * 0.12, pitch = -0.17 + ride.low * 0.13 - h * 0.035 + rise * 0.75 + (still ? 0 : s.dip * 0.006), yaw = still ? 0 : ride.v * 0.0035;
      const cr = Math.cos(roll), sr = Math.sin(roll), cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw), R = [cy, 0, -sy], U = [-sy * sp, cp, -cy * sp], F = [sy * cp, sp, cy * cp], r = R.map((v, i) => v * cr + U[i] * sr), u = U.map((v, i) => v * cr - R[i] * sr), turn = [r[0], u[0], F[0], r[1], u[1], F[1], r[2], u[2], F[2]];      // rows: right, up, forward (stored by columns)
      s.lens = mix(s.lens ?? 1.2, still ? 1.2 : 1.42 - 0.5 * s.energy - 0.22 * s.rush, 1 - Math.exp(-dt * 3)); glow.draw({ turn, eye: [ride.x * 0.72 + Math.sin(now / 17) * j, 2.95 - ride.low * 1.95 + h * 0.62 + s.dip * 0.05 + Math.cos(now / 13) * j, -5.2], focus: s.lens, tone: s.tone, power: [s.energy, still || !(pos > 0) ? 0 : (1 - pos % 4 / 4) * 0.8, s.sun] });
      if (now - told > 30) { write((now - told) / 1000 > 0.2 ? 0.03 : (now - told) / 1000); told = now; }
    }
    function run(now) { if (show !== s) return; if (!studio.running || !studio.inst.has(inst.id)) close(); frame = requestAnimationFrame(run); paint(now); }
    // ---------- in and out ----------
    async function close() {
      if (s.over) return; s.over = true; grips.pedals(false); grips.stop(); ride.close(); match.ride = null; borrow(false); match.changed(); removeEventListener('keyup', up, true); removeEventListener('blur', away); document.removeEventListener('visibilitychange', hid); document.removeEventListener('fullscreenchange', wide); box.removeEventListener('pointermove', aim); box.removeEventListener('pointerdown', stop); box.removeEventListener('mousedown', click); box.removeEventListener('mouseup', unclick); box.classList.remove('open'); rest(false);
      if (document.fullscreenElement === box) await document.exitFullscreen().catch(() => {}); const end = () => { if (show !== s) return; removeEventListener('keydown', down, true); box.removeEventListener('contextmenu', menu); cancelAnimationFrame(frame); show = null; forget(); if (screen.isConnected) screen.focus({ preventScroll: true }); };
      if (document.hidden || still) { end(); return; } setTimeout(end, SHUT * 1000 + 250); try { await box.animate([{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: from() }], { duration: SHUT * 1000, easing: 'cubic-bezier(.6, 0, .3, 1)', fill: 'forwards' }).finished; } catch {} end();
    }
    const n = match.playing; s.own = n ? tuneName(n) : 'your own tune'; s.close = close; s.paint = paint; box.hidden = false; box.focus({ preventScroll: true }); paint(last); frame = requestAnimationFrame(run);
    const opened = () => { if (s.over) return; rest(true); box.classList.add('open'); box.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); }; if (still) opened(); else box.animate([{ clipPath: from() }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration: OPEN * 1000, easing: 'cubic-bezier(.7, 0, .2, 1)' }).finished.then(opened, () => {}); return true;
  }
  return { ready, forget, open, get show() { return show; }, close: () => show?.close() };
}
