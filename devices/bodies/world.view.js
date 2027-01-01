// The picture of TRACK WORLD (the land and the walking: ../world.js, its sound: ../world/song.js): a canyon of basalt columns that is the song, standing in a shallow lake at night that mirrors it, seen on foot. three.js, one canvas, on the page; everything else rests meanwhile (body.riding, as for RIDE).
// First there is only the lake, while the song is rendered and the rack plays on; then the rock comes up from where one stands outwards, the rack stops and the round begins. Leaving starts the rack again.
// The line = where the song is: columns surge as it passes, and over it hangs a curtain: what sounds right now, as a sheet of light.
// How a frame is made: the world upside down into a small picture (the reflection), then the world with the water over it, then glow and film (`Lens`). All colours are linear light until the very last step.
// Out again: esc shows the controls, esc once more leaves (kit/controls.js). close() puts everything back.
// Light follows the sound, but softly: nothing here flashes. With reduced motion the view doesn't sway and the rock doesn't surge.
import { createControls, mouse, byKey } from '../../kit/controls.js';
import * as THREE from '../../kit/three/three.module.js';
import { COLS, EYES, Land, WIDE, World, dice } from '../world.js';
import { Round, ahead, songOf } from '../world/song.js';

const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', ArrowLeft: 'turnl', ArrowRight: 'turnr', KeyQ: 'turnl', KeyE: 'turnr' };
const RINGS = 20, LIGHTS = 360, FAR = 150, REEDS = 1500, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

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
  f: `varying vec3 w; ${COMMON} uniform sampler2D mirror; uniform vec2 res; uniform vec4 rings[${RINGS}], inks[${RINGS}]; uniform float line, lineOn; uniform vec3 ahead;
  void main() {
    vec3 v = w - cameraPosition; float l = length(v); v /= l; float calmer = 1.0 / (1.0 + l * 0.035); vec2 p = w.xz, g = vec2(0.0); vec3 shine = vec3(0.0);
    // the breath of the lake
    for (int k = 0; k < 3; k++) { float f = 0.35 * pow(2.3, float(k)), o = 0.05; vec2 q = p * f + vec2(time * 0.10, time * 0.07) * (1.0 + float(k)) + float(k) * 9.0; float n0 = noise(q); g += vec2(noise(q + vec2(o, 0.0)) - n0, noise(q + vec2(0.0, o)) - n0) / o * 0.011 * calmer; }
    for (int k = 0; k < ${RINGS}; k++) { vec4 r = rings[k]; if (r.w <= 0.0) continue; vec2 o = p - r.xy; float d = length(o) + 1e-3, v0 = inks[k].w, x = d - r.z * v0, wide = 0.35 + v0 * 0.14 + r.z * 0.10, e = exp(-x * x / (wide * wide)) * r.w * exp(-r.z * 0.62) / (1.0 + d * 0.035);
      if (e < 0.001) continue; g += o / d * e * sin(x * (7.0 - v0 * 0.35)) * 0.17; shine += inks[k].rgb * e * 0.13 * (0.35 + 0.65 * smoothstep(0.0, 1.0, cos(x * (7.0 - v0 * 0.35)))); }
    vec3 n = normalize(vec3(-g.x, 1.0, -g.y)); vec2 fwd = normalize(ahead.xz), side = vec2(-fwd.y, fwd.x), uv = gl_FragCoord.xy / res; uv += vec2(dot(n.xz, side) * 0.35, -abs(dot(n.xz, fwd)) * 0.55 + dot(n.xz, fwd) * 0.25);
    vec3 r = texture2D(mirror, clamp(uv, 0.002, 0.998)).rgb; float f = 0.045 + 0.955 * pow(1.0 - max(0.0, dot(-v, n)), 4.2);
    // under the surface: dark sand, and the light of the line passing over it
    float e = p.y - line, band = exp(-e * e * 0.35) + 0.35 * exp(-abs(e) * 0.14); vec3 bed = vec3(0.006, 0.013, 0.019) * (0.7 + 0.6 * fbm(p * 0.9)) * (0.8 + 0.5 * smoothstep(0.45, 0.75, noise(p * 1.7 + g * 9.0 + time * 0.12))) + (tone * 0.5 + vec3(0.16, 0.10, 0.05)) * band * lineOn * (0.10 + 0.35 * pow(noise(p * 1.9 + g * 14.0 + time * 0.2), 2.0));
    vec3 c = mix(bed, r * 0.94, f) + shine; vec3 hv = normalize(moon - v); c += vec3(0.8, 0.88, 1.0) * pow(max(0.0, dot(n, hv)), 900.0) * 1.2;
    gl_FragColor = vec4(mix(c, haze(v) * 0.9 + r * 0.1, 1.0 - exp(-l * l * 0.000012)), 1.0); }` };

// the land, read by the row. at: which row one stands in; line: where the song is (both in m, near the eye, never wrapped)
const GROUND = `uniform sampler2D rock, trail; uniform float cells, line, lineOn, rise, calm; uniform vec3 inks[24];
int turned(float z) { return int(mod(z, cells) + 0.5) % int(cells); }
float bend(float z) { float a = z / cells * 6.2831853; return 13.0 * sin(a) + 9.0 * sin(2.0 * a + 1.3) + 4.5 * sin(5.0 * a + 0.4); }`;
const ROCK = { v: `attribute vec3 corner; attribute vec2 who; uniform float at; varying vec3 w, n; varying float top, rim, v, lit, surge, face; varying vec2 id; flat varying vec3 ink; ${COMMON} ${GROUND}
  void main() {
    float z = at + who.y; int f = turned(z), c = int(who.x); vec4 r = texelFetch(rock, ivec2(c, f), 0); float odd = float(f % 2), gone = line - z, far = abs(z - cameraPosition.z);
    ink = mix(inks[int(r.y + 0.5)], inks[int(r.a)], fract(r.a)); v = r.z; lit = texelFetch(trail, ivec2(f, 0), 0).r; id = vec2(float(c), float(f)); surge = lineOn * (gone > 0.0 ? exp(-gone * 0.30) : exp(gone * 1.1));
    float h = r.x < 0.0 ? r.x : r.x * mix(0.66 + 0.24 * lit + 0.22 * surge * v, 1.0, calm); h *= smoothstep(${FAR.toFixed(1)}, ${(FAR * 0.72).toFixed(1)}, far) * smoothstep(0.0, 1.0, (rise * 210.0 - far) / 40.0); top = h; face = corner.y; rim = position.y;
    vec3 p = vec3(corner.x * 0.655 + bend(z) + (who.x - ${((COLS - 1) / 2).toFixed(1)} + (odd > 0.5 ? 0.25 : -0.25)) * ${WIDE}, mix(-0.5, h, corner.y > 0.0 ? 1.0 : 0.0), corner.z * 0.655 + z); if (h < 0.05) p.y = -2.0;
    // tops are a little broken: no two stand level
    if (corner.y > 1.5) p.y += dot(corner.xz, vec2(hash(id) - 0.5, hash(id + 7.0) - 0.5)) * 0.35; n = normal; vec4 q = modelMatrix * vec4(p, 1.0); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`,
  f: `varying vec3 w, n; varying float top, rim, v, lit, surge, face; varying vec2 id; flat varying vec3 ink; ${COMMON} ${GROUND}
  void main() {
    float y = w.y * flip; if (y < 0.0) discard; vec3 d = w - cameraPosition; bool flat_ = face > 1.5; float r = hash(id + 3.0), near = smoothstep(60.0, 8.0, length(d)); vec2 q = vec2(dot(w.xz, vec2(1.0, 0.73)), y);
    // basalt: cross joints, a grain, darker and wet at the water
    float joint = flat_ ? 1.0 : smoothstep(0.0, 0.10, abs(fract(y * (0.32 + 0.2 * r) + r * 5.0) - 0.5) * 2.0), grain = mix(0.8, 0.35 + 0.55 * noise(q * vec2(5.0, 1.8) + id) + 0.45 * mix(0.5, noise((flat_ ? w.xz * 9.0 : q * vec2(21.0, 9.0)) + id), smoothstep(13.0, 3.0, length(d))), near), crack = smoothstep(0.016, 0.0, abs(fbm((flat_ ? w.xz * 1.7 : q * vec2(1.9, 0.6)) + id * 3.7) - 0.47)) * near * smoothstep(0.35, 0.7, noise(q * 0.8 + id));
    vec3 stone = mix(vec3(0.046, 0.050, 0.062), ink * 0.11 + 0.028, 0.18 + 0.22 * lit) * grain * (1.0 - 0.6 * crack) * (0.72 + 0.56 * r) * mix(0.45, 1.0, joint) * (0.5 + 0.5 * smoothstep(0.0, 1.0, y));
    float under = flat_ ? 1.0 : mix(0.16, 1.0, smoothstep(5.5, 0.0, top - y)); float m = max(0.0, dot(n, moon));
    vec3 c = stone * (vec3(0.50, 0.62, 0.95) * m * 2.3 * under + vec3(0.10, 0.14, 0.24) * (0.45 + 0.55 * n.y) * under * 1.6 + tone * 0.5 * awake * (0.3 + 0.7 * n.y) + vec3(1.0, 0.45, 0.3) * dawn * (0.3 + m) * under);
    vec3 half_ = normalize(moon - normalize(d)); c += vec3(0.6, 0.7, 0.95) * pow(max(0.0, dot(n, half_)), 40.0) * 0.16 * under * grain;
    // its own light: from the top down, and in the seams between the columns
    float seam = smoothstep(0.90, 1.0, rim), down = flat_ ? 0.05 + 0.85 * seam + 0.35 * crack : exp(-(top - y) * mix(0.42, 0.13, surge)) * (0.07 + 0.75 * seam + 0.55 * crack) + 0.9 * exp(-(top - y) * 16.0), glow = v * v * (0.02 + 0.27 * lit + 1.7 * surge) + 0.02 * surge; c += mix(ink, ink * ink * 1.6, 0.4) * glow * down;
    gl_FragColor = vec4(air(c, vec3(w.x, y, w.z)), 1.0); }` };
// what sounds right now: a sheet across the canyon, as bright as each column is loud
const SHEET = { v: `varying vec2 u; varying vec3 w; ${COMMON} ${GROUND} void main() { u = vec2((position.x + 0.5) * ${COLS.toFixed(1)}, position.y); vec4 q = modelMatrix * vec4(bend(line) + (u.x - ${(COLS / 2).toFixed(1)}) * ${WIDE}, u.y * 44.0, line, 1.0); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`,
  f: `varying vec2 u; varying vec3 w; ${COMMON} ${GROUND} uniform float part;
  vec4 at(float c, int f) { return texelFetch(rock, ivec2(clamp(int(c), 0, ${COLS - 1}), f), 0); }
  void main() {
    float y = w.y * flip; if (y < 0.0) discard; float x = u.x - 0.5, a = floor(x), k = smoothstep(0.0, 1.0, x - a); int f = turned(floor(line + 0.5)), g = turned(floor(line + 0.5) - 1.0); vec4 p = mix(at(a, g), at(a, f), part), q = mix(at(a + 1.0, g), at(a + 1.0, f), part); p.y = at(a, f).y; q.y = at(a + 1.0, f).y;
    float v = mix(p.z, q.z, k), h = max(0.0, mix(p.x, q.x, k)); vec3 ink = mix(inks[int(p.y + 0.5)], inks[int(q.y + 0.5)], k); float over = y - h * 0.9, fold = 0.65 + 0.35 * noise(vec2(u.x * 0.9 + time * 0.25, y * 0.10 - time * 0.55));
    float s = v * v * exp(-max(over, 0.0) * mix(0.30, 0.075, v)) * fold * smoothstep(44.0, 26.0, y), l = length(w - cameraPosition); gl_FragColor = vec4(mix(ink, vec3(1.0, 0.62, 0.26), 0.28) * s * lineOn * 0.55 * smoothstep(3.0, 22.0, l) * exp(-l * l * 0.00004), 1.0); }` };
const REED = { v: `attribute vec4 at; attribute vec2 more; uniform float here; varying float h; varying vec3 w; ${COMMON} ${GROUND} void main() { h = position.y; float z = here + mod(at.z - here + cells * 0.5, cells) - cells * 0.5, s = sin(time * 0.9 + at.x * 0.3 + z * 0.2) * 0.12 + sin(time * 2.1 + more.x * 9.0) * 0.04, b = more.y + s, c = cos(more.x * 6.28), k = sin(more.x * 6.28); vec3 p = vec3(at.x + bend(z), 0.0, z);
    p += vec3(c, 0.0, k) * position.x * 0.035 * (1.0 - h * 0.85) + vec3(-k, 0.0, c) * b * h * h * at.y; p.y = h * at.y * (1.0 - 0.18 * abs(b)) * smoothstep(0.6, 1.0, rise) * smoothstep(120.0, 90.0, abs(z - here)); vec4 q = modelMatrix * vec4(p, 1.0); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`,
  f: `varying float h; varying vec3 w; ${COMMON} ${GROUND} void main() { float e = w.z - line; vec3 c = vec3(0.010, 0.016, 0.018) + vec3(0.035, 0.045, 0.05) * h * h + (tone * 0.3 + vec3(0.12, 0.08, 0.04)) * lineOn * exp(-abs(e) * 0.25) * h; gl_FragColor = vec4(air(c, vec3(w.x, abs(w.y), w.z)), 1.0); }` };
const LIGHT = { v: `attribute vec4 ink; attribute float big; varying vec4 c; uniform float tall; void main() { c = ink; vec4 p = viewMatrix * modelMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = clamp(big * tall / max(0.3, -p.z), 1.5, tall * 0.35); }`,
  f: `varying vec4 c; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float core = smoothstep(0.26, 0.12, r), glow = pow(1.0 - r, 2.6); gl_FragColor = vec4((c.rgb * glow * 0.55 + mix(c.rgb, vec3(1.0, 0.95, 0.85), 0.55) * core * 1.7) * c.a, 1.0); }` };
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

export function createWorld({ studio, isSource, nameOf, color, power, rest, say }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)'); let show = null;

  function open(from) {
    if (show) return; const ran = studio.running;
    try { begin(from, ran); } catch (err) { console.warn('no world:', err); say('TRACK WORLD did not open', err.message.includes('WebGL') ? 'it needs WebGL, which is off in this browser' : 'try again in a moment', 3500); document.querySelector('.world')?.remove(); show = null; }
  }

  function begin(from, ran) {
    const calm = still.matches, box = document.createElement('div'); box.className = 'ride world'; box.tabIndex = -1; box.setAttribute('role', 'application'); box.setAttribute('aria-label', 'TRACK WORLD: W A S D or the arrows walk, the mouse or Q and E look, esc shows the controls, esc again leaves');
    box.innerHTML = '<canvas></canvas><div class="whint" role="status"></div><div class="wload" role="progressbar" aria-label="turning your track into a canyon" aria-valuemin="0" aria-valuemax="100"><b>turning your track into a canyon</b><i><u></u></i><span></span></div>';
    const renderer = new THREE.WebGLRenderer({ canvas: box.firstChild, antialias: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    document.body.append(box); const $ = s => box.querySelector(s), scene = new THREE.Scene(), all = new THREE.Group(), cam = new THREE.PerspectiveCamera(68, 1, 0.1, 1800), lens = new Lens(renderer), world = new World({ on: event }); scene.add(all);
    let over = false, far = 0, shown = 0, round = null, song = null, land = null, hue = [], quiet = false;
    const tone = new THREE.Vector3(0.1, 0.3, 0.5), aim = tone.clone(), blank = (w, h, d, format) => { const t = new THREE.DataTexture(d ?? new Float32Array(w * h * (format === THREE.RedFormat ? 1 : 4)), w, h, format ?? THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
    const C = { flip: { value: 1 }, time: { value: 0 }, awake: { value: 0 }, dawn: { value: 0 }, tone: { value: tone }, moon: { value: new THREE.Vector3(-0.45, 0.40, 0.80).normalize() } };
    const G = { rock: { value: blank(COLS, 16) }, trail: { value: blank(16, 1, null, THREE.RedFormat) }, cells: { value: 16 }, line: { value: 0 }, lineOn: { value: 0 }, rise: { value: 0 }, calm: { value: +calm }, inks: { value: Array.from({ length: 24 }, () => new THREE.Vector3(0.5, 0.5, 0.5)) } };
    const four = n => ({ value: Array.from({ length: n }, () => new THREE.Vector4()) }), mat = (s, uniforms, more) => new THREE.ShaderMaterial({ vertexShader: s.v, fragmentShader: s.f, uniforms: { ...C, ...uniforms }, ...more }), GLOW = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };

    // ---------- things ----------
    const add = (o, to = all, order = 0) => { o.frustumCulled = false; o.renderOrder = order; to.add(o); return o; };
    add(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat(SKY, {}, { side: THREE.BackSide, depthWrite: false })), scene, -2);
    const wet = { mirror: { value: lens.mirror.texture }, res: { value: new THREE.Vector2() }, rings: four(RINGS), inks: four(RINGS), line: G.line, lineOn: G.lineOn, ahead: { value: new THREE.Vector3(0, 0, 1) } }, disc = new THREE.CircleGeometry(1500, 64); disc.rotateX(-Math.PI / 2); const water = add(new THREE.Mesh(disc, mat(WATER, wet)), scene, 1);
    // one column: six sides and a top. corner.y: 0 = its foot, 1 = its head, 2 = the top; position.y: 1 at an edge, 0 in the middle
    const hex = new THREE.InstancedBufferGeometry(), at = { value: 0 }, here = { value: 0 };
    { const P = [], K = [], N = [], c = i => [Math.sin(i * Math.PI / 3), Math.cos(i * Math.PI / 3)], put = (x, y, z, e, n) => { P.push(x, e, z); K.push(x, y, z); N.push(...n); };
      for (let i = 0; i < 6; i++) { const [ax, az] = c(i), [bx, bz] = c(i + 1), n = [(ax + bx) / 1.7320508, 0, (az + bz) / 1.7320508], mx = (ax + bx) / 2, mz = (az + bz) / 2; for (const [x0, z0, x1, z1, e0, e1] of [[ax, az, mx, mz, 1, 0], [mx, mz, bx, bz, 0, 1]]) { put(x0, 0, z0, e0, n); put(x1, 0, z1, e1, n); put(x1, 1, z1, e1, n); put(x0, 0, z0, e0, n); put(x1, 1, z1, e1, n); put(x0, 1, z0, e0, n); } put(0, 2, 0, 0, [0, 1, 0]); put(ax, 2, az, 1, [0, 1, 0]); put(bx, 2, bz, 1, [0, 1, 0]); }
      hex.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); hex.setAttribute('corner', new THREE.Float32BufferAttribute(K, 3)); hex.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      const rows = []; for (let z = -FAR; z <= FAR; z++) rows.push(z); rows.sort((a, b) => Math.abs(a) - Math.abs(b)); const who = new Float32Array(rows.length * COLS * 2); let i = 0; for (const z of rows) for (let x = 0; x < COLS; x++) { who[i++] = x; who[i++] = z; } hex.setAttribute('who', new THREE.InstancedBufferAttribute(who, 2)); hex.instanceCount = rows.length * COLS; }      // the near ones first: what they hide needn't be painted
    const columns = add(new THREE.Mesh(hex, mat(ROCK, { ...G, at }))), sheet = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), mat(SHEET, { ...G, part: { value: 0 } }, { ...GLOW, side: THREE.DoubleSide })), all, 2); columns.visible = sheet.visible = false;
    let reeds = null;
    function plant() {      // along the shore, in clumps, never in the way
      const g = new THREE.InstancedBufferGeometry(), a = new Float32Array(REEDS * 4), more = new Float32Array(REEDS * 2); let n = 0;
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, .4, 0, 1, .4, 0, -1, .75, 0, 1, .75, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
      for (let k = 0; n < REEDS && k < 400; k++) { const z0 = dice(k, 1) * land.long, side = dice(k, 2) < 0.5 ? -1 : 1, count = 10 + dice(k, 3) * 26; for (let i = 0; i < count && n < REEDS; i++, n++) { a.set([side * (6.9 + dice(k, i + 9) * 1.9), 0.6 + dice(i, k + 5) * 1.4, z0 + (dice(i, k) - 0.5) * 3.4, 0], n * 4); more.set([dice(n, 4), (dice(n, 6) - 0.3) * 0.7], n * 2); } }
      g.setAttribute('at', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('more', new THREE.InstancedBufferAttribute(more, 2)); g.instanceCount = n; reeds = add(new THREE.Mesh(g, mat(REED, { ...G, here }, { side: THREE.DoubleSide })));
    }
    // lights that notes send up as the line comes to them
    const spot = new Float32Array(LIGHTS * 3), ink = new Float32Array(LIGHTS * 4), big = new Float32Array(LIGHTS), motes = Array.from({ length: LIGHTS }, () => ({ t: 9, long: 1 })), cloud = new THREE.BufferGeometry(), tall = { value: 700 }; let next = 0;
    cloud.setAttribute('position', new THREE.BufferAttribute(spot, 3)); cloud.setAttribute('ink', new THREE.BufferAttribute(ink, 4)); cloud.setAttribute('big', new THREE.BufferAttribute(big, 1)); add(new THREE.Points(cloud, mat(LIGHT, { tall }, GLOW)), all, 3);
    const send = o => { Object.assign(motes[next++ % LIGHTS], { t: 0, sway: Math.random() * 9, vx: 0, vz: 0, ...o }); };

    // ---------- hands ----------
    const keys = new Set(), taps = new Set(), hands = { x: 0, z: 0 }; let locked = false, drag = null, frame = 0, last = performance.now(), began = false, menu = false, freed = 0, hinted = 0, slow = 0, sharp = 1, look = world.me.look, tilt = world.me.tilt, lift = 0;
    const walk = () => { began = true; box.classList.add('on'); box.focus({ preventScroll: true }); try { Promise.resolve($('canvas').requestPointerLock?.()).catch(() => {}); } catch {} };
    // esc: the mouse is free and the controls are there to read, while the song goes on; esc once more leaves, a click or a step walks on
    const controls = on => { if (menu === on) return; menu = on; if (on) { keys.clear(); drag = null; } list.show(on); }, list = createControls({ box, leave: () => close(), rows: [['Look', 'Mouse, or Q and E'], ['Walk', 'W A S D']] });
    const turn = (dx, dy) => { const { me } = world, k = mouse.speed; me.look -= dx * 0.0021 * k; me.tilt = clamp(me.tilt - dy * 0.0019 * k, -1.2, 1.3); };
    const down = e => {
      e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); if (e.repeat || performance.now() - freed < 60) return; if (menu || !quiet) close(); else { controls(true); if (locked) document.exitPointerLock(); } return; } if (e.ctrlKey || e.metaKey || e.altKey) return; if (byKey(e)) { e.preventDefault(); list.quicker(byKey(e)); if (!menu) hint(mouse.words, 2); return; } if (e.code === 'Space') { if (!e.target.closest?.('button')) e.preventDefault(); return; } const k = KEYS[e.code]; if (!k) return; e.preventDefault(); if (!began || menu) { controls(false); walk(); } keys.add(k); taps.add(k);      // a tap shorter than a frame counts too
    }, up = e => { e.stopImmediatePropagation(); keys.delete(KEYS[e.code]); }, move = e => { if (locked) turn(clamp(e.movementX, -200, 200), clamp(e.movementY, -200, 200)); else if (drag) { turn((e.clientX - drag[0]) * 1.6, (e.clientY - drag[1]) * 1.6); drag = [e.clientX, e.clientY]; } };
    const press = e => { if (e.target.closest('button')) return; e.preventDefault(); if (!locked) { controls(false); walk(); drag = [e.clientX, e.clientY]; } }, let_ = () => { drag = null; }, lock = () => { locked = document.pointerLockElement === $('canvas'); if (locked) { drag = null; controls(false); } else if (!over && quiet) { freed = performance.now(); controls(true); } box.classList.toggle('locked', locked); if (!locked) { keys.clear(); if (began) box.classList.remove('on'); } }, away = () => keys.clear();
    addEventListener('keydown', down, true); addEventListener('keyup', up, true); addEventListener('blur', away); box.addEventListener('pointermove', move); box.addEventListener('pointerdown', press); addEventListener('pointerup', let_); document.addEventListener('pointerlockchange', lock);

    // ---------- what happens ----------
    function hint(text, s = 5) { $('.whint').textContent = text; $('.whint').classList.add('on'); hinted = s; }
    async function build() {
      const bar = $('.wload'), soon = setTimeout(() => bar.classList.add('on'), 150);      // a song that is still there comes at once, without it
      try {
        song = await songOf(studio, isSource, k => (far = Math.max(far, k))); clearTimeout(soon); if (over) return; if (!song.stems.length) throw new Error('silent');
        land = new Land(song); round = new Round(song);
        hue = []; for (const s of song.sounds) { const h = {}; new THREE.Color(color(s.lead)).getHSL(h); let at = h.h; for (let k = 0; k < 6 && hue.some(o => Math.abs(((o.h - at + 1.5) % 1) - 0.5) < 0.07); k++) at = (at + 0.17) % 1; const c = new THREE.Color().setHSL(at, clamp(h.s, 0.45, 0.72), 0.58); hue.push(Object.assign(c, { h: at })); }      // no two sounds in the same colour
        hue.slice(0, 24).forEach((c, i) => G.inks.value[i].set(c.r, c.g, c.b));
        G.rock.value.dispose(); G.trail.value.dispose(); G.rock.value = blank(COLS, land.cells, land.data); G.cells.value = land.cells; world.begin(land); G.trail.value = blank(land.cells, 1, world.walked, THREE.RedFormat); look = world.me.look; plant(); columns.visible = sheet.visible = true;
        // the moon stands over the end of the first stretch, so that its path lies on the water there
        { const a = world.me.look + 0.12; C.moon.value.set(Math.sin(a), 0.40, Math.cos(a)).normalize(); }
        if (studio.running) await power(false); if (over) return; quiet = true; far = shown = 1; bar.classList.remove('on'); round.start(); hint(song.sounds.map(s => nameOf(s.lead).toLowerCase()).slice(0, 5).join(' · '), 7);
      } catch (err) { if (over) return; console.warn('no canyon:', err); close(); say(err.message === 'silent' ? 'nothing to walk through' : 'TRACK WORLD did not open', err.message === 'silent' ? 'add something that makes a sound first' : 'try again in a moment', 3500); }
    }
    function event(what, v) {
      if (what === 'round') { for (const m of motes) m.z += v; }
      if (what === 'done') hint('all of the song is lit', 9);
      if (what === 'cell') {      // whatever sets in here sends a light up
        const D = land.data, was = ((v - 1 + land.cells) % land.cells) * COLS * 4, now = v * COLS * 4, tops = []; for (let c = 1; c < COLS - 1; c++) { const x = D[now + c * 4 + 2]; if (land.wet[v * COLS + c] || x < 0.4 || x - D[was + c * 4 + 2] < 0.14 || x < D[now + c * 4 - 2] || x < D[now + c * 4 + 6]) continue; tops.push([x, c]); } tops.sort((a, b) => b[0] - a[0]);
        const z = world.me.z + world.way(world.me.z, v); for (const [x, c] of tops.slice(0, 6)) send({ x: land.bend(z) + land.across(c, v), y: D[now + c * 4] + 0.3, z, c: hue[D[now + c * 4 + 1]] ?? hue[0], vy: 0.9 + x * 0.9, long: 5 + 6 * x, size: 0.3 + 0.35 * x, a: 0.5 + 0.5 * x });
      }
    }
    function dress(dt) {
      const { me } = world, soft = (v, to, k) => v + (to - v) * (1 - Math.exp(-dt * k)); C.time.value = world.time; C.awake.value = soft(C.awake.value, world.share, 0.5); C.dawn.value = soft(C.dawn.value, +world.done, 0.12); if (land) { G.rise.value = Math.min(1.3, G.rise.value + dt / 5); G.lineOn.value = soft(G.lineOn.value, 1, 0.8); }
      if (land) {
        const z = me.z + world.way(me.z, world.line); G.line.value = z; at.value = Math.round(me.z); here.value = me.z; G.trail.value.needsUpdate = true; sheet.material.uniforms.part.value = clamp((((world.line + 0.5) % 1) + 1) % 1 * 2.5);
        // the colour of the air: what is loudest right now
        const D = land.data, row = Math.max(0, world.row) * COLS * 4; let r = 0, g = 0, b = 0, s = 1e-3; for (let c = 0; c < COLS; c++) { const v = D[row + c * 4 + 2] ** 2, h = hue[D[row + c * 4 + 1]]; if (!h) continue; r += h.r * v; g += h.g * v; b += h.b * v; s += v; } if (s > 0.2) aim.set(r / s, g / s, b / s); tone.lerp(aim, 1 - Math.exp(-dt * 0.9));
      }
      for (let i = 0; i < RINGS; i++) { const r = world.rings[i], c = r && r.who >= 0 ? hue[r.who] : null, a = r ? world.time - r.at : 9; wet.rings.value[i].set(r?.x ?? 0, r?.z ?? 0, a, r && a < 9 ? r.k : 0); wet.inks.value[i].set(c?.r ?? 0.1, c?.g ?? 0.13, c?.b ?? 0.18, r?.v ?? 1); }
      motes.forEach((m, i) => {
        if ((m.t += dt) >= m.long || !m.c) { big[i] = 0; ink[i * 4 + 3] = 0; spot[i * 3 + 1] = -50; return; } m.x += Math.sin(world.time * 0.6 + m.sway) * 0.2 * dt; m.y += m.vy * dt; m.z += Math.cos(world.time * 0.5 + m.sway) * 0.2 * dt;
        const a = m.a * Math.min(1, m.t * 5) * Math.min(1, (m.long - m.t) / (m.long * 0.4)); spot.set([m.x, m.y, m.z], i * 3); ink.set([m.c.r, m.c.g, m.c.b, Math.max(0, a)], i * 4); big[i] = m.size;
      }); for (const k of ['position', 'ink', 'big']) cloud.attributes[k].needsUpdate = true;
      if (!quiet) {      // the bar follows softly, and creeps a little where nothing can be told (the page and its recordings loading)
        far = Math.min(far < 0.1 ? 0.1 : far, far + dt * 0.012); shown += (far - shown) * (1 - Math.exp(-dt * 6)); const n = Math.round(shown * 100), b = $('.wload'); if (b.ariaValueNow !== `${n}`) { b.ariaValueNow = `${n}`; b.querySelector('u').style.transform = `scaleX(${shown})`; b.querySelector('span').textContent = far < 0.1 ? 'fetching its instruments' : far < 0.92 ? `listening to it · ${n}%` : 'cutting the rock'; }
      }
      if (hinted > 0 && (hinted -= dt) <= 0) $('.whint').classList.remove('on');
    }
    function paint(now = performance.now()) {
      const gone = (now - last) / 1000, dt = clamp(gone, 0, 0.1); last = now; const has = k => +(keys.has(k) || taps.has(k)), { me } = world; hands.x = has('right') - has('left'); hands.z = has('up') - has('down'); me.look += (has('turnl') - has('turnr')) * 1.7 * dt; taps.clear(); world.tick(dt, hands, round?.at ?? 0); if (quiet) world.mix((i, ...v) => round.set(i, ...v)); dress(dt);
      // too slow for a while: fewer pixels
      if (gone < 0.3 && !document.hidden) { slow = slow * 0.98 + gone * 0.02; if (slow > 0.027 && quiet && world.time > 8 && sharp > 0.7) { sharp -= 0.12; slow = 0.012; } }
      const W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, Math.sqrt(2.3e6 / (W * H))) * sharp; if (box.dataset.size !== `${W} ${H} ${k}`) { box.dataset.size = `${W} ${H} ${k}`; renderer.setPixelRatio(k); renderer.setSize(W, H, false); const { width: w, height: h } = renderer.domElement; lens.size(w, h); wet.res.value.set(w, h); cam.aspect = w / h; }
      // the head follows the hand a little late, and sways as one walks
      const quick = 1 - Math.exp(-dt * 24); look += (me.look - look) * quick; tilt += (me.tilt - tilt) * quick; const speed = Math.hypot(me.vx, me.vz); lift += ((calm ? 0 : Math.min(1, speed / 5)) - lift) * (1 - Math.exp(-dt * 6)); const st = me.gone / 2.1 * Math.PI, y = EYES + Math.abs(Math.sin(st)) * 0.055 * lift - 0.03 * lift, sx = Math.sin(st) * 0.03 * lift, c = Math.cos(tilt), dir = wet.ahead.value.set(Math.sin(look) * c, Math.sin(tilt), Math.cos(look) * c);
      cam.position.set(me.x - Math.cos(look) * sx, y, me.z + Math.sin(look) * sx); cam.lookAt(cam.position.x + dir.x, y + dir.y, cam.position.z + dir.z); cam.updateProjectionMatrix();
      C.flip.value = -1; all.scale.y = -1; water.visible = false; tall.value = lens.mirror.height / (2 * Math.tan(cam.fov * Math.PI / 360)); renderer.setRenderTarget(lens.mirror); renderer.render(scene, cam);
      C.flip.value = 1; all.scale.y = 1; water.visible = true; tall.value *= 2; renderer.setRenderTarget(lens.main); renderer.render(scene, cam); lens.show(world.time, clamp(world.time / 2.5));
    }
    function run(now) { if (over) return; frame = requestAnimationFrame(run); paint(now); }
    function close() {
      if (over) return; over = true; cancelAnimationFrame(frame); round?.close(); if (locked) document.exitPointerLock?.(); removeEventListener('keydown', down, true); removeEventListener('keyup', up, true); removeEventListener('blur', away); removeEventListener('pointerup', let_); document.removeEventListener('pointerlockchange', lock);
      rest(false); show = null; if (ran && !studio.running) power(true); scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); G.rock.value.dispose(); G.trail.value.dispose(); lens.free(); renderer.dispose();
      const end = () => { renderer.forceContextLoss(); box.remove(); }; if (calm || document.hidden) end(); else { box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }); setTimeout(end, 360); } from?.focus?.({ preventScroll: true });
    }
    show = { world, paint, close, keys, renderer, get song() { return song; }, get round() { return round; }, get land() { return land; }, get sharp() { return sharp; }, get over() { return over; } }; paint(last); box.focus({ preventScroll: true }); build();
    if (calm) rest(true); else { box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600 }); setTimeout(() => { if (!over) rest(true); }, 620); } frame = requestAnimationFrame(run);
  }
  return { ahead: () => { if (!show) ahead(studio); }, open, get show() { return show; }, close: () => show?.close() };
}
