// The picture of TRACK WORLD (rules, places and sound: ../world.js): a shallow lake at night that mirrors everything, seen on foot. three.js, one canvas, on the page; everything else rests meanwhile (body.riding, as for RIDE).
// The modules stand in it as monuments, cut out of their large pictures (<type>/thumb-large.webp: make.py -- <type> --only thumb --large --bare). Every note is a light that rises from its module and a ring on the water, every effect a gate on the way.
// How a frame is made: the world upside down into a small picture (the reflection), then the world with the water over it, then glow and film (`Lens`). All colours are linear light until the very last step.
// Loaded when the gadget's key is first pressed. Out again: esc twice (the browser takes the first one, to give the mouse back), the key at the top right, or the rack stopping. close() puts everything back.
// Light follows the sound, but softly: nothing here flashes. With reduced motion the view doesn't sway or lean in.
import * as THREE from '../../kit/three/three.module.js';
import { EYES, World, placesOf } from '../world.js';

const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', ArrowLeft: 'turnl', ArrowRight: 'turnr', KeyQ: 'turnl', KeyE: 'turnr' };
const RINGS = 20, LIGHTS = 420, LAYERS = 44, DEEP = 1.3, REEDS = 2600, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;

// ---------- shared by all shaders ----------
// flip: 1 = the world, -1 = the same upside down for the reflection. moon: where its light comes from
const COMMON = `
uniform float flip, time, awake, dawn; uniform vec3 tone, moon;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
// the air just over the water: everything far away goes into it
vec3 haze(vec3 d) { float m = max(0.0, dot(normalize(d.xz + 1e-5), normalize(moon.xz))); return vec3(0.016, 0.026, 0.052) + vec3(0.05, 0.055, 0.06) * pow(m, 6.0) + tone * (0.008 + 0.028 * awake) + vec3(0.20, 0.09, 0.07) * dawn * (0.35 + 0.65 * m); }
vec3 air(vec3 c, vec3 w) { vec3 d = w - cameraPosition; float l = length(d); return mix(haze(d), c, exp(-l * l * 0.000055 - l * 0.0016)); }`;

const SKY = { v: `varying vec3 d; void main() { d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }`,
  f: `varying vec3 d; ${COMMON}
  void main() {
    vec3 n = normalize(d); n.y *= flip; float up = max(n.y, 0.0), a = atan(n.x, n.z), h = 0.5 - 0.5 * cos(a);      // h: no seam where the angle starts again
    vec3 c = mix(haze(n), vec3(0.0022, 0.004, 0.013), 1.0 - exp(-up * 5.0));
    // the milky way: a slanting band of dust and light
    vec3 band = normalize(vec3(0.55, 0.62, 0.35)); float b = dot(n, band); vec3 q = n * 3.0; float dust = fbm(q.xz * 1.7 + q.y * 2.0), mist = fbm(q.xy * 2.6 + q.z * 1.3 + 9.0), way = exp(-b * b * 11.0) * smoothstep(0.03, 0.35, up);
    c += way * (vec3(0.016, 0.019, 0.032) * (0.3 + 1.6 * mist) + vec3(0.03, 0.014, 0.02) * mist * mist) * smoothstep(0.75, 0.3, dust);
    // stars, three sizes
    for (int k = 0; k < 3; k++) { float z = 46.0 + 38.0 * float(k); vec3 m = abs(n); vec2 u = m.y > m.x && m.y > m.z ? n.xz / m.y : m.x > m.z ? n.zy / m.x + 5.0 : n.xy / m.z + 11.0; u *= z; vec2 i = floor(u); float r = hash(i + float(k) * 7.0); vec2 o = (vec2(hash(i + 3.0), hash(i + 8.0)) - 0.5) * 0.7;
      float s = smoothstep(0.075, 0.0, length(fract(u) - 0.5 - o)) * step(0.925 - 0.14 * way, r) * (0.3 + 1.1 * pow(hash(i + 21.0), 3.0)); c += mix(vec3(0.6, 0.75, 1.0), vec3(1.0, 0.82, 0.6), hash(i + 1.0)) * s * (0.9 - 0.22 * float(k)) * (0.7 + 0.3 * sin(time * (0.5 + r * 2.0) + r * 90.0)) * smoothstep(0.02, 0.25, up) * (1.0 - 0.6 * dawn); }
    // northern lights in the colour of the chord, more of them the more is awake
    for (int k = 0; k < 3; k++) { float f = float(k), x = a * (k == 1 ? 2.0 : 1.0) + f * 1.9, w = noise(vec2(sin(x) * 2.0 + time * 0.03, cos(x) * 2.0 + f * 5.0)) * 0.3 + 0.14 + f * 0.09, y = up - w, fold = noise(vec2(sin(x) * 26.0 + time * 0.12, cos(x) * 26.0 + f * 3.0));
      c += mix(tone, tone.gbr, f * 0.25 + clamp(y * 1.6, 0.0, 0.5)) * smoothstep(-0.02, 0.10, y) * exp(-max(y, 0.0) * (6.0 + 3.0 * f)) * (0.25 + 0.75 * fold) * smoothstep(0.25, 0.7, noise(vec2(sin(x) * 1.6 + 4.0, cos(x) * 1.6 - time * 0.02))) * awake * 0.30; }
    // the moon and its glow
    float t = acos(clamp(dot(n, moon), -1.0, 1.0)); vec3 side = normalize(cross(moon, vec3(0, 1, 0))), top = cross(side, moon); vec2 e = vec2(dot(n, side), dot(n, top)) / 0.036; float disc = smoothstep(1.0, 0.95, length(e));
    c = mix(c, vec3(1.0, 0.94, 0.84) * (0.80 - 0.42 * smoothstep(0.40, 0.62, fbm(e * 1.6 + 3.0))) * (1.0 - 0.25 * dot(e, e)), disc); c += vec3(0.5, 0.58, 0.72) * (exp(-t * 26.0) * 0.24 + exp(-t * 5.0) * 0.045);
    // two rows of mountains
    vec2 r = vec2(sin(a), cos(a)) * 2.2; float far = 0.045 + 0.10 * fbm(r * 1.6 + 2.0) * (0.6 + 0.8 * noise(r * 7.0)), close = 0.012 + 0.075 * fbm(r * 2.6 + 30.0) * (0.55 + 0.7 * noise(r * 15.0));
    vec3 hz = haze(n); c = mix(c, mix(hz * 0.62, hz * 0.95, exp(-up * 38.0)), smoothstep(far + 0.0018, far, up)); c = mix(c, mix(hz * 0.26, hz * 0.95, exp(-up * 70.0)), smoothstep(close + 0.0015, close, up));
    gl_FragColor = vec4(c, 1.0); }` };

const WATER = { v: `varying vec3 w; void main() { w = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
  f: `varying vec3 w; ${COMMON} uniform sampler2D mirror; uniform vec2 res; uniform vec4 rings[${RINGS}], inks[${RINGS}], lamps[24], hues[24]; uniform int many; uniform vec3 ahead;
  void main() {
    vec3 v = w - cameraPosition; float l = length(v); v /= l; float calmer = 1.0 / (1.0 + l * 0.035); vec2 p = w.xz, g = vec2(0.0); vec3 shine = vec3(0.0);
    // the breath of the lake
    for (int k = 0; k < 3; k++) { float f = 0.35 * pow(2.3, float(k)), o = 0.05; vec2 q = p * f + vec2(time * 0.10, time * 0.07) * (1.0 + float(k)) + float(k) * 9.0; float n0 = noise(q); g += vec2(noise(q + vec2(o, 0.0)) - n0, noise(q + vec2(0.0, o)) - n0) / o * 0.011 * calmer; }
    for (int k = 0; k < ${RINGS}; k++) { vec4 r = rings[k]; if (r.w <= 0.0) continue; vec2 o = p - r.xy; float d = length(o) + 1e-3, v0 = inks[k].w, x = d - r.z * v0, wide = 0.35 + v0 * 0.14 + r.z * 0.10, e = exp(-x * x / (wide * wide)) * r.w * exp(-r.z * 0.62) / (1.0 + d * 0.035);
      if (e < 0.001) continue; g += o / d * e * sin(x * (7.0 - v0 * 0.35)) * 0.17; shine += inks[k].rgb * e * 0.13 * (0.35 + 0.65 * smoothstep(0.0, 1.0, cos(x * (7.0 - v0 * 0.35)))); }
    vec3 n = normalize(vec3(-g.x, 1.0, -g.y)); vec2 fwd = normalize(ahead.xz), side = vec2(-fwd.y, fwd.x), uv = gl_FragCoord.xy / res; uv += vec2(dot(n.xz, side) * 0.35, -abs(dot(n.xz, fwd)) * 0.55 + dot(n.xz, fwd) * 0.25);
    vec3 r = texture2D(mirror, clamp(uv, 0.002, 0.998)).rgb; float f = 0.045 + 0.955 * pow(1.0 - max(0.0, dot(-v, n)), 4.2);
    // under the surface: dark sand, in the light of whatever is awake nearby
    vec3 bed = vec3(0.006, 0.013, 0.019) * (0.7 + 0.6 * fbm(p * 0.9)) * (0.8 + 0.5 * smoothstep(0.45, 0.75, noise(p * 1.7 + g * 9.0 + time * 0.12))), lit = vec3(0.0);
    for (int k = 0; k < 24; k++) { if (k >= many) break; float d = distance(p, lamps[k].xy); lit += hues[k].rgb * lamps[k].z * exp(-d * 0.16); } bed += lit * (0.05 + 0.13 * pow(noise(p * 1.9 + g * 14.0 + time * 0.2), 3.0));
    vec3 c = mix(bed, r * 0.94, f) + shine; vec3 hv = normalize(moon - v); c += vec3(0.8, 0.88, 1.0) * pow(max(0.0, dot(n, hv)), 900.0) * 1.2;
    gl_FragColor = vec4(mix(c, haze(v) * 0.9 + r * 0.1, 1.0 - exp(-l * l * 0.000012)), 1.0); }` };

// a module as a monument: its picture many times behind each other, so that whatever outline it has gets a body
const STONE = { v: `attribute float layer; varying vec2 u; varying vec3 w, n; varying float deep; void main() { u = uv; deep = layer; vec4 p = modelMatrix * vec4(position.xy, position.z - layer * ${DEEP.toFixed(2)}, 1.0); w = p.xyz; n = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0)); gl_Position = projectionMatrix * viewMatrix * p; }`,
  f: `varying vec2 u; varying vec3 w, n; varying float deep; ${COMMON} uniform sampler2D map; uniform vec3 ink; uniform float rise, gaze, loud;
  void main() {
    if (w.y * flip < 0.0) discard; vec4 t = texture2D(map, u); if (t.a < 0.5) discard; vec3 v = normalize(cameraPosition - w); float y = w.y * flip; vec3 up = vec3(n.x, n.y * flip, n.z), eye = vec3(v.x, v.y * flip, v.z);
    float m = max(0.0, dot(up, moon)) * 0.8 + 0.2, wet = smoothstep(1.6, 0.0, y - 0.25 * noise(w.xz * 3.0 + time * 0.2)); vec3 c, night = vec3(0.10, 0.135, 0.21);
    if (deep < 0.01 && gl_FrontFacing == (flip > 0.0) || deep < 0.01) {
      vec3 a = t.rgb; float sheen = pow(max(0.0, dot(reflect(-moon, up), eye)), 24.0);      // the front
      c = a * night * (0.55 + 0.9 * m) + a * (0.13 * gaze + 0.31 * rise) * (0.86 + 0.2 * loud) * (0.75 + 0.25 * smoothstep(0.0, 6.0, y)) + a * a * rise * 0.20 + vec3(0.5, 0.6, 0.8) * sheen * 0.05;
      c += ink * pow(noise(vec2(w.x + w.z, y) * 1.6 + time * 0.35), 3.0) * exp(-y * 0.7) * (0.08 + 0.22 * rise);      // light thrown up by the water
    } else { c = mix(vec3(dot(t.rgb, vec3(0.3))), t.rgb, 0.5) * (0.018 + 0.03 * m) + ink * (0.012 + 0.10 * rise) * (1.0 - deep); }
    c *= 1.0 - 0.55 * wet; c += ink * smoothstep(0.10, 0.0, y) * (0.15 + 0.5 * rise); gl_FragColor = vec4(air(c, vec3(w.x, y, w.z)), 1.0); }` };
const WOOD = { v: `varying vec3 w, n; void main() { vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.0); w = p.xyz; n = normalize(mat3(modelMatrix * instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * p; }`,
  f: `varying vec3 w, n; ${COMMON} uniform vec3 ink; uniform float loud; void main() { if (w.y * flip < 0.0) discard; float y = w.y * flip; vec3 m = vec3(n.x, n.y * flip, n.z); float grain = 0.75 + 0.5 * noise(vec2((w.x + w.z) * 9.0, y * 1.4));
    vec3 c = mix(ink, vec3(0.3, 0.07, 0.045), 0.35) * grain * (0.05 + 0.22 * max(0.0, dot(m, moon)) + 0.05 * loud) + vec3(0.02, 0.03, 0.05) * max(0.0, m.y); c *= 0.45 + 0.55 * smoothstep(0.0, 0.8, y); gl_FragColor = vec4(air(c, vec3(w.x, y, w.z)), 1.0); }` };
const REED = { v: `attribute vec4 at; attribute vec2 more; varying float h; varying vec3 w; ${COMMON} void main() { h = position.y; float s = sin(time * 0.9 + at.x * 0.3 + at.z * 0.2) * 0.12 + sin(time * 2.1 + more.x * 9.0) * 0.04, b = more.y + s; vec3 p = vec3(at.x, 0.0, at.z); float c = cos(more.x * 6.28), k = sin(more.x * 6.28);
    p += vec3(c, 0.0, k) * position.x * 0.035 * (1.0 - h * 0.85) + vec3(-k, 0.0, c) * b * h * h * at.y; p.y = h * at.y * (1.0 - 0.18 * abs(b)); vec4 q = modelMatrix * vec4(p, 1.0); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`,
  f: `varying float h; varying vec3 w; ${COMMON} uniform vec4 lamps[24], hues[24]; uniform int many; void main() { vec3 c = vec3(0.010, 0.016, 0.018) + vec3(0.035, 0.045, 0.05) * h * h; for (int k = 0; k < 24; k++) { if (k >= many) break; c += hues[k].rgb * lamps[k].z * exp(-distance(w.xz, lamps[k].xy) * 0.13) * 0.16 * h; } gl_FragColor = vec4(air(c, vec3(w.x, abs(w.y), w.z)), 1.0); }` };
const LIGHT = { v: `attribute vec4 ink; attribute float big; varying vec4 c; uniform float tall; void main() { c = ink; vec4 p = viewMatrix * modelMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = clamp(big * tall / max(0.3, -p.z), 1.5, tall * 0.35); }`,
  f: `varying vec4 c; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float core = smoothstep(0.26, 0.12, r), glow = pow(1.0 - r, 2.6); gl_FragColor = vec4((c.rgb * glow * 0.55 + mix(c.rgb, vec3(1.0, 0.95, 0.85), 0.55) * core * 1.7) * c.a, 1.0); }` };
const VEIL = { v: `varying vec2 u; varying vec3 w, n; void main() { u = uv; n = normal; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
  f: `varying vec2 u; varying vec3 w, n; ${COMMON} uniform vec3 ink; uniform float lit; void main() { if (w.y * flip < 0.0) discard; float a = u.x * 6.2832, k = noise(vec2(sin(a) * 3.0 + time * 0.09, cos(a) * 3.0 + u.y * 1.4 - time * 0.12)); float x = abs(dot(normalize((w - cameraPosition).xz), normalize(n.xz))); gl_FragColor = vec4(ink * lit * k * k * x * x * pow(1.0 - u.y, 2.2) * smoothstep(0.0, 0.05, u.y), 1.0); }` };

// ---------- the last steps of a frame: what is bright glows, then film ----------
class Lens {
  constructor(renderer) {
    this.r = renderer; const over = `varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`, make = (f, uniforms) => new THREE.ShaderMaterial({ vertexShader: over, fragmentShader: `varying vec2 u; ${f}`, uniforms, depthTest: false, depthWrite: false });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.Camera();
    this.blur = make(`uniform sampler2D a; uniform vec2 way; uniform float cut; void main() { vec3 c = vec3(0.0); float s = 0.0; for (int i = -6; i <= 6; i++) { float k = exp(-float(i * i) / 14.0); vec3 t = min(texture2D(a, u + way * float(i)).rgb, vec3(6.0)); c += t * smoothstep(cut, cut + 0.5, max(t.r, max(t.g, t.b)) + (cut > 0.0 ? 0.0 : 1.0)) * k; s += k; } gl_FragColor = vec4(c / s, 1.0); }`, { a: { value: null }, way: { value: new THREE.Vector2() }, cut: { value: 0 } });
    this.film = make(`uniform sampler2D a, b, c; uniform float time, open; void main() { vec3 x = texture2D(a, u).rgb + texture2D(b, u).rgb * 0.38 + texture2D(c, u).rgb * 0.30; vec2 q = u - 0.5; x *= 1.0 - dot(q, q) * 0.95; x *= 2.05 * open; x = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); x = pow(clamp(x, 0.0, 1.0), vec3(0.4545));
      float g = fract(sin(dot(gl_FragCoord.xy + fract(time) * 61.0, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor = vec4(x + (g - 0.5) * 0.016, 1.0); }`, { a: { value: null }, b: { value: null }, c: { value: null }, time: { value: 0 }, open: { value: 1 } });
    const t = (samples = 0, depthBuffer = false) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, depthBuffer }); this.main = t(4, true); this.mirror = t(0, true); this.b1 = t(); this.b2 = t(); this.c1 = t(); this.c2 = t();
  }
  size(w, h) { this.main.setSize(w, h); this.mirror.setSize(w >> 1, h >> 1); for (const t of [this.b1, this.b2]) t.setSize(w >> 2, h >> 2); for (const t of [this.c1, this.c2]) t.setSize(w >> 4, h >> 4); }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  soften(from, to, x, y, cut = 0) { const u = this.blur.uniforms; u.a.value = from.texture; u.way.value.set(x / from.width, y / from.height); u.cut.value = cut; this.pass(this.blur, to); }
  show(time, open) {
    this.soften(this.main, this.b1, 3, 0, 0.32); this.soften(this.b1, this.b2, 0, 1); this.soften(this.b2, this.c1, 3, 0); this.soften(this.c1, this.c2, 0, 1.4); this.soften(this.c2, this.c1, 1.6, 0);
    const u = this.film.uniforms; u.a.value = this.main.texture; u.b.value = this.b2.texture; u.c.value = this.c1.texture; u.time.value = time; u.open.value = open; this.pass(this.film, null);
  }
  free() { for (const t of [this.main, this.mirror, this.b1, this.b2, this.c1, this.c2]) t.dispose(); this.blur.dispose(); this.film.dispose(); this.quad.geometry.dispose(); }
}

export function createWorld({ studio, isSource, sizeOf, nameOf, color, power, rest, say }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)'); let show = null, busy = false;

  async function open(from) {
    if (show || busy) return; busy = true;
    try {
      if (!studio.running) await power(true);
      const places = placesOf(studio, isSource, sizeOf).slice(0, 24); if (!places.length) { say('nothing to walk to', 'add something that makes a sound first', 3000); return; }
      begin(places, from);
    } catch (err) { console.warn('no world:', err); say('TRACK WORLD did not open', err.message.includes('WebGL') ? 'it needs WebGL, which is off in this browser' : 'try again in a moment', 3500); document.querySelector('.world')?.remove(); } finally { busy = false; }
  }

  function begin(places, from) {
    const calm = still.matches, box = document.createElement('div'); box.className = 'ride world'; box.tabIndex = -1; box.setAttribute('role', 'application'); box.setAttribute('aria-label', 'TRACK WORLD: W A S D or the arrows walk, the mouse or Q and E look, esc leaves');
    box.innerHTML = '<canvas></canvas><div class="whint"></div><div class="wpause"><b>click to walk</b><span>W A S D to walk, the mouse to look</span></div><button class="rideback" title="back to the rack (esc)">esc · back</button>';
    const renderer = new THREE.WebGLRenderer({ canvas: box.firstChild, antialias: false, powerPreference: 'high-performance' }); renderer.autoClear = true; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    document.body.append(box); const $ = s => box.querySelector(s), scene = new THREE.Scene(), all = new THREE.Group(), cam = new THREE.PerspectiveCamera(66, 1, 0.1, 1800), lens = new Lens(renderer); scene.add(all);
    const world = new World(studio, places, { calm, on: event }), hue = places.map(p => { const c = new THREE.Color(color(p.lead)), h = {}; c.getHSL(h); return new THREE.Color().setHSL(h.h, clamp(h.s, 0.5, 0.9), 0.58); }), v3 = c => new THREE.Vector3(c.r, c.g, c.b);
    const tone = new THREE.Vector3(0.1, 0.3, 0.5), aim = tone.clone(), C = { flip: { value: 1 }, time: { value: 0 }, awake: { value: 0 }, dawn: { value: 0 }, tone: { value: tone }, moon: { value: new THREE.Vector3(-0.42, 0.33, 0.85).normalize() } };
    const four = n => ({ value: Array.from({ length: n }, () => new THREE.Vector4()) }), lamps = four(24), hues = four(24), many = { value: places.length }, mat = (s, uniforms, more) => new THREE.ShaderMaterial({ vertexShader: s.v, fragmentShader: s.f, uniforms: { ...C, ...uniforms }, ...more }), GLOW = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };
    // the moon stands beside the first module one sees, so its path lies on the water there
    { const a = world.me.look + 0.42; C.moon.value.set(Math.sin(a), 0.36, Math.cos(a)).normalize(); }

    // ---------- things ----------
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat(SKY, {}, { side: THREE.BackSide, depthWrite: false })); sky.frustumCulled = false; sky.renderOrder = -2; scene.add(sky);
    const wet = { mirror: { value: lens.mirror.texture }, res: { value: new THREE.Vector2() }, rings: four(RINGS), inks: four(RINGS), lamps, hues, many, ahead: { value: new THREE.Vector3(0, 0, 1) } }, disc = new THREE.CircleGeometry(1500, 64); disc.rotateX(-Math.PI / 2); const water = new THREE.Mesh(disc, mat(WATER, wet)); water.frustumCulled = false; scene.add(water);
    const slab = new THREE.InstancedBufferGeometry(), one = new THREE.PlaneGeometry(1, 1); slab.index = one.index; for (const k of ['position', 'uv']) slab.setAttribute(k, one.attributes[k]); slab.setAttribute('layer', new THREE.InstancedBufferAttribute(Float32Array.from({ length: LAYERS }, (_, i) => i / (LAYERS - 1)), 1)); slab.instanceCount = LAYERS;
    const beams = new THREE.BoxGeometry(1, 1, 1), veil = new THREE.CylinderGeometry(3.4, 2.2, 34, 36, 1, true), loader = new THREE.TextureLoader(), pic = (type, name) => new URL(`./${type}/${name}.webp`, import.meta.url).href;
    const sights = places.map((p, i) => {
      const ink = { value: v3(hue[i]) }, own = { ink, map: { value: null }, rise: { value: 0 }, gaze: { value: 0 }, loud: { value: 0 } }, stone = new THREE.Mesh(slab, mat(STONE, own, { side: THREE.DoubleSide })); stone.visible = false; stone.frustumCulled = false; all.add(stone);
      const s = { own, stone, w: 10, h: 6, gates: [], mist: null };
      const got = t => { if (over) return t.dispose(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; own.map.value = t; const { width: w, height: h } = t.image, k = Math.min(12 / w, 8.5 / h); s.w = w * k; s.h = h * k; p.wide = s.w / 2; stone.scale.set(s.w, s.h, 1); stone.visible = true; };
      loader.load(pic(p.lead.type, 'thumb-large'), got, undefined, () => loader.load(pic(p.lead.type, 'thumb'), got, undefined, () => {}));
      if (p.kind === 'lift') { s.mist = new THREE.Mesh(veil, mat(VEIL, { ink, lit: { value: 0 } }, { ...GLOW, side: THREE.DoubleSide })); s.mist.position.set(p.x, 16.8, p.z); all.add(s.mist); }      // a drone has no notes to send up: it glows
      // a gate for every effect its sound goes through, on the way there: two posts, a bar and a wider beam
      const r = Math.hypot(p.x, p.z) || 1; p.fx.forEach((f, n) => {
        const d = r - 13 - n * 4; if (d < 5) return; const own = { ink: { value: v3(new THREE.Color(color(f))) }, loud: { value: 0 } }, g = new THREE.InstancedMesh(beams, mat(WOOD, own), 7), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), put = (k, x, y, w, h, z, tilt = 0) => g.setMatrixAt(k, M.compose(new THREE.Vector3(x, y, 0), Q.setFromEuler(E.set(0, 0, tilt)), new THREE.Vector3(w, h, z)));
        put(0, -2.3, 2.1, 0.34, 5, 0.34, -0.03); put(1, 2.3, 2.1, 0.34, 5, 0.34, 0.03); put(2, 0, 3.75, 5.2, 0.24, 0.2); put(3, 0, 4.72, 6.1, 0.3, 0.42); put(4, -3.2, 4.8, 0.9, 0.26, 0.42, -0.2); put(5, 3.2, 4.8, 0.9, 0.26, 0.42, 0.2); put(6, 0, 4.25, 0.3, 0.8, 0.16);
        g.position.set(p.x / r * d, 0, p.z / r * d); g.rotation.y = Math.atan2(p.x, p.z); g.frustumCulled = false; all.add(g); s.gates.push(own);
      });
      return s;
    });
    // reeds in clumps, never on a way or in front of a module
    { const g = new THREE.InstancedBufferGeometry(), at = new Float32Array(REEDS * 4), more = new Float32Array(REEDS * 2); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, .4, 0, 1, .4, 0, -1, .75, 0, 1, .75, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
      const free = (x, z) => places.every(p => { const r = Math.hypot(p.x, p.z), k = clamp((x * p.x + z * p.z) / (r * r)); return Math.hypot(x - p.x * k, z - p.z * k) > 4.5 && Math.hypot(x - p.x, z - p.z) > 9; }) && Math.hypot(x, z) > 7; let n = 0;
      for (let tries = 0; n < REEDS && tries < 900; tries++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (world.edge + 26), x = Math.cos(a) * r, z = Math.sin(a) * r; if (!free(x, z)) continue; const size = 0.5 + Math.random() * 1.6, count = 14 + Math.random() * 38; for (let k = 0; k < count && n < REEDS; k++, n++) { const b = Math.random() * 6.283, q = Math.random() * size; at.set([x + Math.cos(b) * q, 0.7 + Math.random() * 1.5, z + Math.sin(b) * q, 0], n * 4); more.set([Math.random(), (Math.random() - 0.3) * 0.7], n * 2); } }
      g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('more', new THREE.InstancedBufferAttribute(more, 2)); g.instanceCount = n; const reeds = new THREE.Mesh(g, mat(REED, { lamps, hues, many }, { side: THREE.DoubleSide })); reeds.frustumCulled = false; all.add(reeds); }
    // the lights that notes send up; the splashes are the same thing, smaller and falling
    const at = new Float32Array(LIGHTS * 3), ink = new Float32Array(LIGHTS * 4), big = new Float32Array(LIGHTS), motes = Array.from({ length: LIGHTS }, () => ({ t: 9, long: 1 })), cloud = new THREE.BufferGeometry(), tall = { value: 700 }; let next = 0;
    cloud.setAttribute('position', new THREE.BufferAttribute(at, 3)); cloud.setAttribute('ink', new THREE.BufferAttribute(ink, 4)); cloud.setAttribute('big', new THREE.BufferAttribute(big, 1)); const lights = new THREE.Points(cloud, mat(LIGHT, { tall }, GLOW)); lights.frustumCulled = false; lights.renderOrder = 3; all.add(lights);
    const send = o => { Object.assign(motes[next++ % LIGHTS], { t: 0, fall: 0, sway: Math.random() * 9, vx: 0, vz: 0, ...o }); };

    // ---------- hands ----------
    const keys = new Set(), taps = new Set(), hands = { x: 0, z: 0 }; let locked = false, drag = null, over = false, frame = 0, last = performance.now(), began = false, hinted = 0, told = 0, fov = 66, slow = 0, sharp = 1, look = world.me.look, tilt = world.me.tilt, lift = 0;
    const walk = () => { began = true; if (told < 1) { told = 1; hint('follow a sound', 6); } box.classList.add('on'); box.focus({ preventScroll: true }); try { Promise.resolve($('canvas').requestPointerLock?.()).catch(() => {}); } catch {} };
    const turn = (dx, dy) => { const { me } = world; me.look -= dx * 0.0021; me.tilt = clamp(me.tilt - dy * 0.0019, -1.2, 1.3); };
    const down = e => {
      e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); close(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Space') { if (!e.target.closest?.('button')) e.preventDefault(); return; } const k = KEYS[e.code]; if (!k) return; e.preventDefault(); if (!began) walk(); keys.add(k); taps.add(k);      // a tap shorter than a frame counts too
    }, up = e => { e.stopImmediatePropagation(); keys.delete(KEYS[e.code]); }, move = e => { if (locked) turn(clamp(e.movementX, -200, 200), clamp(e.movementY, -200, 200)); else if (drag) { turn((e.clientX - drag[0]) * 1.6, (e.clientY - drag[1]) * 1.6); drag = [e.clientX, e.clientY]; } };
    const press = e => { if (e.target.closest('button')) return; e.preventDefault(); if (!locked) { walk(); drag = [e.clientX, e.clientY]; } }, let_ = () => { drag = null; }, lock = () => { locked = document.pointerLockElement === $('canvas'); if (locked) drag = null; box.classList.toggle('locked', locked); if (!locked) { keys.clear(); if (began) box.classList.remove('on'); } }, away = () => keys.clear();
    addEventListener('keydown', down, true); addEventListener('keyup', up, true); addEventListener('blur', away); box.addEventListener('pointermove', move); box.addEventListener('pointerdown', press); addEventListener('pointerup', let_); document.addEventListener('pointerlockchange', lock); $('.rideback').addEventListener('click', () => close());

    // ---------- what happens ----------
    function hint(text, s = 5) { $('.whint').textContent = text; $('.whint').classList.add('on'); hinted = s; }
    function event(what, p, v) {
      if (!p) return; const s = sights[p.i], c = hue[p.i], sn = Math.sin(p.face), cs = Math.cos(p.face), front = (x, y, z) => ({ x: p.x + x * cs + z * sn, y, z: p.z - x * sn + z * cs });
      if (what === 'note') { const x = clamp((v - 36) / 52) * 2 - 1, warm = c.clone().offsetHSL((x + 1) * 0.05 - 0.05, 0, 0.06); send({ ...front(x * s.w * 0.46, 0.3 + (s.stone.position.y + s.h * 0.3 - 0.3) * p.rise, 0.8), c: warm, vy: 0.55 + 0.5 * p.rise + (x + 1) * 0.12, vx: sn * 0.25, vz: cs * 0.25, long: 7 + 8 * p.rise, size: 0.34 + 0.4 * p.rise, a: 0.45 + 0.55 * p.rise }); }
      if (what === 'hit') for (let k = 0; k < 5 + 9 * p.rise; k++) { const a = Math.random() * 6.283, q = 1 + Math.random() * 2.4; send({ ...front(Math.cos(a) * s.w * 0.45, 0.1, 0.6 + Math.sin(a) * 1.4), c, vx: Math.cos(a) * q, vz: Math.sin(a) * q, vy: 2.4 + Math.random() * (1.6 + 2 * p.rise), fall: 7, long: 1.3, size: 0.13, a: 0.35 + 0.4 * p.rise }); }
      if (what === 'wake') { for (let k = 0; k < 90; k++) { const a = Math.random() * 6.283; send({ ...front((Math.random() - 0.5) * s.w, 0.2 + Math.random() * s.h, 0.8), c, vx: Math.cos(a) * 0.7, vz: Math.sin(a) * 0.7, vy: 0.5 + Math.random() * 1.8, long: 6 + Math.random() * 8, size: 0.18 + Math.random() * 0.3, a: 0.8 }); } told = 3; hint(nameOf(p.lead).toLowerCase(), 4); }
      if (what === 'done') { hint('all of it is awake', 9); }
    }
    function build(dt) {
      const { me } = world, soft = (v, to, k) => v + (to - v) * (1 - Math.exp(-dt * k)); C.time.value = world.time; C.awake.value = soft(C.awake.value, world.awake / Math.max(1, world.count), 0.5); C.dawn.value = soft(C.dawn.value, +world.done, 0.12);
      if (world.tone != null) { const c = new THREE.Color().setHSL((world.tone * 7 % 12) / 12, 0.65, 0.5); aim.set(c.r, c.g, c.b); } tone.lerp(aim, 1 - Math.exp(-dt * 0.9));      // the chord's colour: neighbours in the circle of fifths are neighbours here
      for (let i = 0; i < RINGS; i++) { const r = world.rings[i], c = r?.p ? hue[r.p.i] : null, a = r ? world.time - r.at : 9; wet.rings.value[i].set(r?.x ?? 0, r?.z ?? 0, a, r && a < 9 ? r.k : 0); wet.inks.value[i].set(c?.r ?? 0.1, c?.g ?? 0.13, c?.b ?? 0.18, r?.v ?? 1); }
      places.forEach((p, i) => {
        const s = sights[i], { own, stone } = s, e = p.rise * p.rise * (3 - 2 * p.rise); own.rise.value = soft(own.rise.value, p.awake ? 1 : e * 0.6, 2.5); own.gaze.value = p.gaze * clamp(1.6 - p.far / 45); own.loud.value = soft(own.loud.value, p.level, 7); const k = own.rise.value * (0.75 + 0.35 * own.loud.value);
        lamps.value[i].set(p.x, p.z, 0.12 + k, 0); hues.value[i].set(hue[i].r, hue[i].g, hue[i].b, 0);
        // asleep it leans back in the water with only its upper part out; awake it hangs just over it and breathes
        stone.position.set(p.x, s.h * mix(-0.08, 0.5, e) + 0.55 * e + (calm ? 0 : Math.sin(world.time * 0.7 + i * 2) * 0.10 * (0.4 + e)), p.z); stone.rotation.set(mix(-0.24, 0, e), p.face, mix(i % 2 ? 0.13 : -0.13, 0, e), 'YXZ');
        if (s.mist) s.mist.material.uniforms.lit.value = 0.03 + 0.32 * k; for (const g of s.gates) g.loud.value = own.loud.value * (0.3 + k);
        if (told === 1 && p.heard && !p.awake && p.far < 26) { told = 2; hint('keep looking at it', 6); }
      });
      motes.forEach((m, i) => {
        if ((m.t += dt) >= m.long) { big[i] = 0; ink[i * 4 + 3] = 0; at[i * 3 + 1] = -50; return; } m.vy -= (m.fall || 0) * dt; if (!m.fall) { m.vx *= 1 - 0.25 * dt; m.vz *= 1 - 0.25 * dt; } m.x += (m.vx + (m.fall ? 0 : Math.sin(world.time * 0.6 + m.sway) * 0.16)) * dt; m.y += m.vy * dt; m.z += (m.vz + (m.fall ? 0 : Math.cos(world.time * 0.5 + m.sway) * 0.16)) * dt; if (m.y < 0) m.t = 99;
        const a = m.a * Math.min(1, m.t * 5) * Math.min(1, (m.long - m.t) / (m.long * 0.4)); at.set([m.x, m.y, m.z], i * 3); ink.set([m.c.r, m.c.g, m.c.b, Math.max(0, a)], i * 4); big[i] = m.size;
      }); for (const k of ['position', 'ink', 'big']) cloud.attributes[k].needsUpdate = true;
      if (hinted > 0 && (hinted -= dt) <= 0) $('.whint').classList.remove('on');
    }
    function paint(now = performance.now()) {
      const gone = (now - last) / 1000, dt = clamp(gone, 0, 0.1); last = now; const has = k => +(keys.has(k) || taps.has(k)), { me } = world; hands.x = has('right') - has('left'); hands.z = has('up') - has('down'); me.look += (has('turnl') - has('turnr')) * 1.7 * dt; taps.clear(); world.tick(dt, hands); build(dt);
      // too slow for a while: fewer pixels, three times at most
      if (gone < 0.3 && !document.hidden) { slow = slow * 0.98 + gone * 0.02; if (slow > 0.027 && world.time > 5 && sharp > 0.7) { sharp -= 0.12; slow = 0.012; } }
      const W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, Math.sqrt(2.3e6 / (W * H))) * sharp; if (box.dataset.size !== `${W} ${H} ${k}`) { box.dataset.size = `${W} ${H} ${k}`; renderer.setPixelRatio(k); renderer.setSize(W, H, false); const { width: w, height: h } = renderer.domElement; lens.size(w, h); wet.res.value.set(w, h); cam.aspect = w / h; }
      // the head follows the hand a little late, sways as one walks, and leans in on what one looks at
      const quick = 1 - Math.exp(-dt * 24), watched = Math.max(0, ...places.map(p => (p.awake || p.far > 26 ? 0 : p.gaze))); look += (me.look - look) * quick; tilt += (me.tilt - tilt) * quick; fov += ((calm ? 66 : 66 - 9 * watched) - fov) * (1 - Math.exp(-dt * 1.3)); cam.fov = fov; const speed = Math.hypot(me.vx, me.vz); lift += ((calm ? 0 : Math.min(1, speed / 5)) - lift) * (1 - Math.exp(-dt * 6)); const st = me.gone / 2.1 * Math.PI, y = EYES + Math.abs(Math.sin(st)) * 0.055 * lift - 0.03 * lift, sx = Math.sin(st) * 0.03 * lift, c = Math.cos(tilt), dir = wet.ahead.value.set(Math.sin(look) * c, Math.sin(tilt), Math.cos(look) * c);
      cam.position.set(me.x - Math.cos(look) * sx, y, me.z + Math.sin(look) * sx); cam.lookAt(cam.position.x + dir.x, y + dir.y, cam.position.z + dir.z); cam.updateProjectionMatrix();
      C.flip.value = -1; all.scale.y = -1; water.visible = false; tall.value = lens.mirror.height / (2 * Math.tan(fov * Math.PI / 360)); renderer.setRenderTarget(lens.mirror); renderer.render(scene, cam);
      C.flip.value = 1; all.scale.y = 1; water.visible = true; tall.value *= 2; renderer.setRenderTarget(lens.main); renderer.render(scene, cam); lens.show(world.time, clamp(world.time / 2.5));
    }
    function run(now) { if (over) return; if (!studio.running) { close(); return; } frame = requestAnimationFrame(run); paint(now); }
    function close() {
      if (over) return; over = true; cancelAnimationFrame(frame); world.close(); if (locked) document.exitPointerLock?.(); removeEventListener('keydown', down, true); removeEventListener('keyup', up, true); removeEventListener('blur', away); removeEventListener('pointerup', let_); document.removeEventListener('pointerlockchange', lock);
      rest(false); show = null; scene.traverse(o => { o.geometry?.dispose(); o.material?.uniforms?.map?.value?.dispose(); o.material?.dispose?.(); }); lens.free(); renderer.dispose();
      const end = () => { renderer.forceContextLoss(); box.remove(); }; if (calm || document.hidden) end(); else { box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }); setTimeout(end, 360); } from?.focus?.({ preventScroll: true });
    }
    show = { world, paint, close, keys, renderer, get sharp() { return sharp; }, get over() { return over; } }; paint(last); box.focus({ preventScroll: true });
    if (calm) rest(true); else { box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600 }); setTimeout(() => { if (!over) rest(true); }, 620); } frame = requestAnimationFrame(run);
  }
  return { open, get show() { return show; }, close: () => show?.close() };
}
