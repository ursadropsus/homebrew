// Light in front of the scene, drawn in the scene's thread. Two pictures the page lays over everything:
//   cast   over the rack, multiplied onto it (color-dodge): the scene's lamp on the modules, each module's screen on its neighbours
//   gleam  over the rack too, added: what shiny things mirror of the lamp (nothing multiplied can show on black)
//   (a rack that is filmed, cinema.js, is moved and scaled as one: then `cast` is only there where a module is)
//   flare  over the window, added: what a lens does with the lamp
// Light is laid down in dabs, as a painter would: separate strokes of unmixed colour, warm towards the lamp, blue and
// violet away from it, and the lows, middles and highs of the music each move their own strokes.

import { RINGS } from './replay.js';
import { COPIES } from './hold.js';

// shared with the scenes. dabs(): strokes on a grid, p in cells, along = which way they run → how much paint, two numbers of its own
export const PAINT = `
uniform vec4 music, mood;                    // low, mid, high, hit · level, unfold, harmony x, y
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 dabs(vec2 p, vec2 along, float seed) {
  vec2 i = floor(p); vec3 o = vec3(0); float best = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = i + vec2(x, y); float a = hash(c + seed), b = hash(c + seed + 17.7), z = .2 + hash(c + seed + 41.3);
    vec2 r = p - c - .5 - (vec2(a, b) - .5) * .8; float w = (a - .5) * .9; vec2 d = normalize(along + w * vec2(-along.y, along.x)), q = vec2(dot(r, d), dot(r, vec2(-d.y, d.x)));
    float m = smoothstep(1., .62, length(q / vec2(1.02, .46))) * (.88 + .12 * sin(q.y * 19. + b * 40. + q.x * 1.5));        // the hairs of the brush
    if (m * z > best) { best = m * z; o = vec3(m, a, b); } }
  return o; }
// the colour of a harmony: round the circle of fifths once is round the colour wheel once; unclear harmony is nearly white
vec3 tone(vec2 h) { float a = atan(h.y, h.x + 1e-5); return mix(vec3(.75), .5 + .5 * cos(a - vec3(.4, 2.5, 4.6)), clamp(length(h) * 1.7, 0., .85)); }
`;
// one ring of light per repeat of a BEAT REPEAT (replay.js), far = px from the lamp
const ECHO = `
uniform vec2 rings[${RINGS}]; uniform float ringing;                  // radius, strength · the strongest of them
uniform vec4 copies[${COPIES}]; uniform float copying; uniform vec3 dim;      // a DELAY's echoes of the lamp (hold.js): x, y, strength, size · the strongest · what each one loses in colour
float echoes(float far, float wide) { float s = 0.; if (ringing > .01) for (int i = 0; i < ${RINGS}; i++) { float k = (far - rings[i].x) / wide; s += rings[i].y * exp(-k * k); } return min(s, 1.); }
`;
const HEAD = '#version 300 es\nprecision highp float;\n';
// a box in the rack's own pixels
const BOX_V = `${HEAD}in vec2 p; out vec2 P; uniform vec4 box; uniform vec2 size;
void main() { P = box.xy + (p * .5 + .5) * box.zw; vec2 q = P / size * 2. - 1.; gl_Position = vec4(q.x, -q.y, 0, 1); }`;
// the lamp on one module
const BODY_F = `${HEAD}in vec2 P; out vec4 o; uniform vec4 box, lamp, wave; uniform vec3 color, shade; uniform float t, amount, alone;       // lamp: x, y, reach, how much of it there is
${PAINT}${ECHO}
void main() {
  vec2 half_ = box.zw * .5, c = P - box.xy - half_, e = half_ - abs(c); float in_ = smoothstep(0., 7., min(e.x, e.y)); if (in_ <= 0.) discard;
  vec2 to = lamp.xy - P; float far = length(to), fall = 1. / (1. + pow(far / lamp.z, 2.) * 2.2); to /= far + 1.;
  // every stroke runs round the lamp, and is either there or not: fewer and fewer of them further out
  vec3 d = dabs(P / 27., vec2(-to.y, to.x), 3.); float turn = sin(t * (.35 + d.y * .5) + d.z * 40.);
  float band = d.y < .36 ? music.x : d.y < .72 ? music.y : music.z, lit = fall * lamp.w;
  vec3 c1 = d.y < .36 ? color * vec3(1.05, .72, .60) : d.y < .72 ? color : mix(color, vec3(1., .93, .80), .55);
  c1 = mix(c1, tone(mood.zw) * dot(color, vec3(.45)), .10 + .34 * mood.y * step(.55, d.z));                                        // the harmony's colour comes in over time
  float there = smoothstep(-.10, .16, lit * 1.25 - d.z * .82 + turn * .07 + band * .16);
  vec3 l = color * lit * .13 + c1 * d.x * there * (.12 + .36 * lit) * (.60 + .60 * band);
  l += shade * (.045 + .09 * d.x * step(.5, d.z) * (.6 + .4 * turn)) * (1. - lit) * (.5 + .5 * mood.x);                            // shadows are blue, never black
  // edges that face the lamp catch it
  float side = step(e.x, e.y), m = min(e.x, e.y); vec2 n = vec2(side, 1. - side) * sign(c);              // no ?: here: it crashed the shader compiler
  l += color * lit * max(0., dot(n, to)) * .55 * exp(-m * m / 60.);
  // a hit runs across the rack like a ripple: wave = radius, strength
  float k = (far - wave.x) / 70.; l += color * wave.y * .20 * exp(-k * k) * fall * (.4 + .6 * d.x);
  l += mix(color, vec3(1., .90, .72), .5) * echoes(far, 10.) * (.30 + .60 * d.x) * (.65 + .35 * fall);                               // repeats
  if (copying > .02) { vec3 k = color; for (int i = 0; i < ${COPIES}; i++) { k *= dim; vec2 g = P - copies[i].xy; float r = length(g) / copies[i].w;      // echoes
    l += k * copies[i].z * (exp(-r * r * 1.4) * (.40 + .60 * d.x) + exp(-pow((r - 1.) / .10, 2.)) * (.45 + .30 * d.x)); } }
  // glints: a few spots of metal that twinkle with the highs
  vec2 g = P / 74., gi = floor(g), gr = (g - gi - .2 - .6 * vec2(hash(gi + 5.), hash(gi + 9.))) * 74.; float gh = hash(gi + floor(t * .9 + hash(gi) * 7.) * 3.1);
  float star = exp(-abs(gr.x) * .9 - abs(gr.y) * .16) + exp(-abs(gr.y) * .9 - abs(gr.x) * .16); l += mix(color, vec3(1), .6) * star * step(.80, gh) * lit * music.z * sin(3.14 * fract(t * .9 + hash(gi) * 7.)) * .8;
  o = vec4(min(l * amount * in_, vec3(.62)), 1);
  if (alone > .5) o.a = in_;
}`;
// The same for a module whose front we know (relief.webp, made by make.py --only relief: faces right | faces up | how shiny | how high):
// what faces the lamp is lit, what turns away isn't, and what stands out throws a shadow that moves with the flame.
const RELIEF = `
uniform vec4 film; uniform vec3 filmL, filmR; uniform sampler2D map; uniform float high, small;                              // high: how far in front of the rack the lamp is, px · film: a film's screen as a second lamp: x, y, reach, how much; its colours left and right
float pane(vec2 q, float i) { q = clamp(q, .5 / box.zw, 1. - .5 / box.zw); return texture(map, vec2((q.x + i) * .25, q.y)).r; }
vec3 faces(vec2 q) { vec2 n = (vec2(pane(q, 0.), 1. - pane(q, 1.)) - .5) * 2.; n *= smoothstep(.012, .05, length(n)); n = clamp(n, -.98, .98); return normalize(vec3(n, sqrt(max(.03, 1. - dot(n, n))))); }
float height(vec2 q) { return pane(q, 3.) * 96. - 24.; }
float solid(vec2 q) { return smoothstep(.012, .04, pane(q, 2.)); }      // 0 = there's nothing here: many fronts aren't rectangles
float clearway(vec2 P, vec3 L) { if (small > .5) return 1.;                                        // 0 = something stands between here and the lamp (small: filmed from so far away that nobody would see it)
  float z = height((P - box.xy) / box.zw), run = max(length(L.xy), .001), up = L.z / run, dark = 0., j = hash(P); vec2 d = L.xy / run;
  for (int i = 0; i < 22; i++) { float s = 1.5 + (float(i) + j) * 5.2; vec2 q = (P + d * s - box.xy) / box.zw;      // steps no longer than the thinnest thing is wide, or its shadow falls into dots
    if (min(q.x, q.y) < 0. || max(q.x, q.y) > 1. || z + s * up > 74.) break; dark = max(dark, smoothstep(.5, 4. + s * .16, height(q) - z - s * up) * (1. - s / 150.)); }
  return 1. - dark; }
`;
const RELIEF_F = BODY_F.replace('void main() {', () => RELIEF + 'void main() {').replace(/  \/\/ edges that face the lamp catch it[^]*?exp\(-m \* m \/ 60\.\);\n/, '').replace(/  \/\/ glints:[^]*?\* \.8;\n/, () => `
  vec2 rq = (P - box.xy) / box.zw; vec3 N = faces(rq), Ll = normalize(vec3(lamp.xy - P, high)); float open = clearway(P, Ll);
  float rake = min(3.2, max(0., dot(N, Ll)) / max(.22, Ll.z)) * open;
  vec3 cool = shade * max(0., dot(N, normalize(vec3(-.55, -.65, .45))) - .45) * .30;                      // a little sky from the other side
  l = l * .45 * mix(.4, 1., open) * (.25 + .75 * rake) + color * lit * .52 * rake * (1. + .35 * music.x + .5 * music.w) + cool;
  if (film.w > .003) { vec2 v = film.xy - P; float r = length(v); vec3 Lf = normalize(vec3(v, film.z * .42)), fc = mix(filmL, filmR, clamp(.5 + N.x * .75, 0., 1.)) * film.w / (1. + pow(r / film.z, 2.) * 1.2);      // a large, soft light
    fc = max(mix(vec3(dot(fc, vec3(.33))), fc, 1.4), 0.) * 2.1; float peak = max(fc.r, max(fc.g, fc.b)); fc /= 1. + peak * .8; l = l * (1. - .3 * min(1., film.w)) + fc * (.16 + .84 * min(2.2, max(0., dot(N, Lf)) / max(.35, Lf.z)) * mix(.3, 1., clearway(P, Lf))) * .95; }
  l *= solid(rq);
`).replace('o.a = in_;', () => 'o.a = in_ * solid(rq);').replace('vec3(.62)', () => 'vec3(film.w > .003 ? .74 : .62)');
// a relief with its pointers and switches turned to where they stand: worked out only when one moves
const TURN_V = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
const TURN_F = `${HEAD}out vec4 o; uniform sampler2D map; uniform vec2 size; uniform vec4 turns[24]; uniform float many;
float at(vec2 q, float i) { q = clamp(q, vec2(.5), size - .5); return texture(map, vec2((q.x / size.x + i) * .25, q.y / size.y)).r; }
void main() {
  vec2 q = gl_FragCoord.xy; float i = floor(q.x / size.x); q.x -= i * size.x; float v = at(q, i);
  for (int k = 0; k < 24; k++) { if (float(k) >= many) break; vec4 T = turns[k]; vec2 d = q - T.xy; float in_ = smoothstep(T.z, T.z - 1.5, length(d)); if (in_ <= 0.) continue;
    float c = cos(T.w), s = sin(T.w); vec2 from = T.xy + vec2(d.x * c + d.y * s, d.y * c - d.x * s); float w = at(from, i);
    if (i < 1.5) { vec2 n = vec2(at(from, 0.), 1. - at(from, 1.)) - .5; n = vec2(n.x * c - n.y * s, n.x * s + n.y * c); if (i < .5) w = .5 + n.x; else w = .5 - n.y; }
    v = mix(v, w, in_); }
  o = vec4(v, 0., 0., 1.);
}`;
const GLEAM_F = `${HEAD}in vec2 P; out vec4 o; uniform vec4 box, lamp, wave; uniform vec3 color, shade, eye; uniform sampler2D show; uniform vec4 glass; uniform float t, amount, tongue;      // tongue: 1 = the lamp is a flame, 0 = a round one
${PAINT}${RELIEF}
// what a mirror shows of the lamp, d = px from its middle, soft = how blurred (px)
float image(vec2 d, float soft) {
  float up = -d.y; vec2 r = vec2(mix(46., 34. * smoothstep(150., -20., up) + 7., tongue), mix(46., 84., tongue)) + soft;
  d.x += tongue * (sin(up * .045 - t * 6.3) * 7. + sin(up * .10 - t * 9.7) * 3.) * smoothstep(-20., 90., up); d.y += tongue * 26.;
  float k = length(d / r); return smoothstep(1.15, .25, k) * (46. / (46. + soft)); }
void main() {
  vec2 q = (P - box.xy) / box.zw, ed = min(P - box.xy, box.xy + box.zw - P); float shiny = pane(q, 2.), in_ = smoothstep(0., 3., min(ed.x, ed.y));
  vec3 N = faces(q), Ll = normalize(vec3(lamp.xy - P, high)), V = normalize(vec3(eye.xy - P, eye.z)), R = reflect(-V, N);
  float far = length(lamp.xy - P), fall = lamp.w / (1. + pow(far / lamp.z, 2.) * 1.3), open = clearway(P, Ll), s = shiny * shiny, pulse = 1. + .35 * music.x + .8 * music.w;
  // where the mirrored ray gets to on the lamp's side of the room
  vec2 hit = P + R.xy / max(.08, R.z) * high * 1.6 - lamp.xy; float soft = pow(1. - shiny, 1.5) * 330. + 4.;
  float seen = image(hit, soft) * step(.05, R.z), core = image(hit * 1.9, soft);
  vec3 c = (color * seen + vec3(1., .86, .55) * core * .8) * s * 1.35 * lamp.w * mix(.35, 1., open) * pulse;
  c += color * s * fall * .20 * pow(max(0., R.z * .35 + dot(normalize(R.xy + 1e-4), Ll.xy) * length(R.xy) * .9), 2.) * open;                    // rims and ridges
  c += shade * s * .60 * pow(max(0., dot(R, normalize(vec3(-.55, -.62, .56)))), 14.) * (.6 + .4 * mood.x);                                  // the sky on the other side
  float k = (far - wave.x) / 80.; c += color * wave.y * .6 * exp(-k * k) * fall * s * (1. - N.z * .7);                                       // a hit runs over the edges
  // the film in black glass and chrome: glass = where its mirror image lies (x, y, w, h), far behind the front
  if (film.w > .003) { vec2 at = P + R.xy / max(.10, R.z) * 420., m = (at - glass.xy) / glass.zw, e = smoothstep(vec2(-.02), vec2(.12), m) * smoothstep(vec2(1.02), vec2(.88), m); vec3 k = textureLod(show, m, (1. - shiny) * 3.).rgb;
    c += k * k * film.w * s * s * .75 * e.x * e.y * step(.05, R.z); vec3 Lf = normalize(vec3(film.xy - P, film.z * .42));
    c += mix(filmL, filmR, .5 + .5 * N.x) * film.w * s * .9 * pow(max(0., dot(R, Lf)), 6.) * step(N.z, .985); }
  // and what the lamp doesn't get to: shadows behind what stands out, sides that turn away, and a little dusk far from it
  float near_ = smoothstep(.06, .55, fall), away = clamp(.5 - dot(N, Ll) / max(.3, Ll.z) * .5, 0., 1.) * step(N.z, .97);
  float dark = (1. - open) * .52 * near_ + away * .38 * near_ + .16 * (1. - near_);
  o = vec4(min(c * amount, vec3(.9)), dark * min(1., amount)) * in_;
}`;
// a module's screen on what is around it
const HALO_F = `${HEAD}in vec2 P; out vec4 o; uniform vec4 src; uniform vec3 color; uniform float t, amount;          // src: the screen
${PAINT}
void main() {
  vec2 h = src.zw * .5, c = P - src.xy - h, q = max(abs(c) - h, 0.); float r = length(q), deep = max(0., min(h.x - abs(c.x), h.y - abs(c.y)));      // it fades inwards too: some screens are round
  vec3 d = dabs(P / 15., normalize(vec2(-c.y, c.x) + .01), 11.); float f = exp(-r / 34. - deep / 22.) * smoothstep(120., 70., r);
  o = vec4(color * amount * f * (.42 + .75 * d.x * smoothstep(-.1, .2, f * 1.5 - d.z * .7 + .12 * sin(t * .8 + d.y * 30.))), 1);
}`;
const FULL_V = `${HEAD}in vec2 p; out vec2 P; uniform vec2 size; void main() { P = (p * vec2(.5, -.5) + .5) * size; gl_Position = vec4(p, 0, 1); }`;
const FLARE_F = `${HEAD}in vec2 P; out vec4 o; uniform vec2 size, axis; uniform vec4 lamp; uniform vec3 color; uniform float t, seen, amount, frost;
${PAINT}${ECHO}
// a ghost: a pale disc somewhere on the line from the lamp through the middle of the lens, its colours slightly apart, painted in strokes
vec3 ghost(float k, float r, vec3 c, vec3 d) {
  vec2 q = P - mix(lamp.xy, axis, k); r *= size.y; vec3 a = length(q) / (r * vec3(1.05, 1., .955));
  return c * smoothstep(1., .90, a) * (.30 + .70 * smoothstep(.35, 1., a)) * (.55 + .6 * d.x); }
void main() {
  vec2 q = P - lamp.xy; float r = length(q) / size.y; vec2 n = q / (length(q) + 1.); vec3 d = dabs(P / 26., vec2(-n.y, n.x), 23.);
  float a = atan(n.y, n.x), beat = 1. + .22 * music.w + .22 * music.x;
  vec3 c = color * (.24 * exp(-r * 8.) + .07 * exp(-r * 2.4)) * beat * (.94 + .12 * d.x);                                          // veil
  float rays = pow(.5 + .5 * sin(a * 7. + sin(a * 3. + t * .07) * 1.6 + t * .05), 5.) * .7 + pow(.5 + .5 * sin(a * 12. - t * .08), 9.) * .4;
  c += color * rays * .42 * exp(-r * 5.5) * beat * (.80 + .30 * d.x);
  c += mix(color, vec3(.55, .70, 1), .35) * .26 * exp(-abs(q.y) / size.y * 150.) * exp(-abs(q.x) / size.x * 3.6) * (.6 + .6 * music.y);      // a streak across
  vec3 ring = (r - .43 - vec3(.012, 0, -.012)) / .016; ring = exp(-ring * ring); c += ring * color * .09 * (.3 + d.x) * (.5 + music.z) * smoothstep(-.6, .7, dot(n, normalize(axis - lamp.xy + .01)));      // a piece of rainbow
  vec3 h = tone(mood.zw);
  c += (ghost(.52, .028, color, d) * .22 + ghost(.80, .060, mix(color, h, .6), d) * .13 + ghost(1.28, .038, h, d) * .19 + ghost(1.55, .105, mix(vec3(.45, .50, 1), h, .5), d) * .10 + ghost(1.86, .050, mix(vec3(1, .5, .6), h, .4), d) * .14)
     * (.55 + .55 * music.y + .35 * music.z) * (.6 + .4 * mood.x);
  c = c * seen + mix(color, vec3(1., .90, .72), .4) * echoes(length(q), 7.) * (.16 + .42 * d.x);                       // the same rings, out in the place
  if (copying > .02) { vec3 k = mix(color, vec3(1., .90, .72), .25); for (int i = 0; i < ${COPIES}; i++) { k *= dim; vec2 g = P - copies[i].xy; float r = length(g) / copies[i].w;
    c += k * copies[i].z * (exp(-r * r * 2.) * (.34 + .40 * d.x) + exp(-pow((r - 1.) / .07, 2.)) * (.30 + .36 * d.x)); } }
  // FREEZE: ice grows in from the edges of the window, in strokes that point inwards
  if (frost > .01) { vec2 m = min(P, size - P); float e = min(m.x, m.y); if (e < 190.) { vec2 in_ = m.x < m.y ? vec2(1., .25) : vec2(.25, 1.);
    vec3 f = dabs(P / vec2(17., 17.), in_, 51.), f2 = dabs(P / vec2(44., 44.), in_, 77.); float grown = frost * (45. + 130. * f2.y), ice = smoothstep(grown, grown * .25, e);
    c += vec3(.55, .82, 1.) * ice * (.10 + .30 * f.x * (.4 + .6 * f.y) + .14 * f2.x) * frost; } }
  o = vec4(c * amount + (hash(P + fract(t)) - .5) / 255., 1);
}`;

const pictures = new Map();
// painted modules (devices/paintwork.js): their own relief, by an address of their own (the plain one, # and a name), sent from the page part by part
const coats = new Map();
export function coat({ key, gone, w, h, x, y, data, ...part }) {
  if (gone) { coats.delete(key); return; }
  let c = coats.get(key); if (!c) { if (x || y || part.pw !== w || part.ph !== h) return; coats.set(key, c = { w, h, data: new Uint8Array(w * h * 4), v: 0 }); }
  for (let j = 0; j < part.ph; j++) for (let k = 0; k < 4; k++) c.data.set(data.subarray((j * 4 + k) * part.pw, (j * 4 + k + 1) * part.pw), ((y + j) * 4 + k) * w + x);
  c.v++;
}
const fetched = url => { if (!pictures.has(url)) pictures.set(url, fetch(url).then(r => (r.ok ? r.blob() : null)).then(b => b && createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).catch(() => null)); return pictures.get(url); };
function painter(canvas, shaders, over = false, arrived = null) {      // over: see-through, only ever adds
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) throw new Error('no WebGL');
  let progs, maps = new Map(), turned = new Map(), film = null;      // turned: by a module's id, its own copy of the relief
  const setup = () => {
    maps = new Map(); turned = new Map();
    progs = shaders.map(([v, f]) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      }
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
      const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) ?? 0; i--;) { const { name, type } = gl.getActiveUniform(p, i); u[name.replace('[0]', '')] = { at: gl.getUniformLocation(p, name), n: { [gl.FLOAT_VEC2]: 2, [gl.FLOAT_VEC3]: 3, [gl.FLOAT_VEC4]: 4 }[type] }; }
      return { p, u };
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.BLEND);
  };
  const smooth = () => { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  setup();
  canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', setup);
  return {
    gl,
    size(w, h, bare = over) { w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, bare ? 0 : 1); gl.clear(gl.COLOR_BUFFER_BIT); },
    use(i, values) { gl.useProgram(progs[i].p); this.set(i, values); },
    set(i, values) { for (const [k, v] of Object.entries(values)) { const u = progs[i].u[k]; if (u) { if (typeof v === 'number') gl.uniform1f(u.at, v); else gl[`uniform${u.n}fv`](u.at, v); } } },
    // a front's relief, by its address, with its parts turned (turns: [id, list]): null until it is there. It may use another program: before drawing
    map(url, turns) {
      const own = coats.get(url); if (!own) url = url.split('#')[0];
      let m = maps.get(url);
      if (own) {
        if (!m) maps.set(url, m = { tex: gl.createTexture(), w: own.w * 4, h: own.h, v: -1, own }); gl.bindTexture(gl.TEXTURE_2D, m.tex);
        if (m.v !== own.v) { m.v = own.v; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, m.w, m.h, 0, gl.RED, gl.UNSIGNED_BYTE, own.data); smooth(); }
      } else if (!m) {
        maps.set(url, m = { tex: null, w: 0, h: 0 }); const mine = maps;
        fetched(url).then(pic => { if (mine !== maps || !pic) return; m.w = pic.width; m.h = pic.height; m.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, pic);
          smooth(); arrived?.(); });
      }
      if (!m.tex || !turns) return m.tex;
      const [id, list] = turns; let c = turned.get(id);
      if (c?.of === m && c.list === list && c.v === m.v) return c.tex;
      if (c && c.of !== m) { gl.deleteTexture(c.tex); gl.deleteFramebuffer(c.fb); c = null; }
      if (!c) {
        turned.set(id, c = { of: m, tex: gl.createTexture(), fb: gl.createFramebuffer() }); gl.bindTexture(gl.TEXTURE_2D, c.tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, m.w, m.h); smooth();
        gl.bindFramebuffer(gl.FRAMEBUFFER, c.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c.tex, 0);
      }
      c.list = list; c.v = m.v; const view = gl.getParameter(gl.VIEWPORT);
      gl.bindFramebuffer(gl.FRAMEBUFFER, c.fb); gl.viewport(0, 0, m.w, m.h); gl.disable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, m.tex);
      this.use(shaders.length - 1, { size: [m.w / 4, m.h], turns: list, many: list.length / 4 }); this.draw();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(...view); gl.enable(gl.BLEND); return c.tex;
    },
    inside(on) { if (on) gl.blendFuncSeparate(gl.DST_ALPHA, gl.ONE, gl.ZERO, gl.ONE); else gl.blendFunc(gl.ONE, gl.ONE); },
    unit(name, n) { gl.uniform1i(gl.getUniformLocation(progs[0].p, name), n); },
    // the film's tiny picture, on unit 1
    picture(small, count) {
      if (film?.count === count && film.of === progs) return;
      gl.activeTexture(gl.TEXTURE1); if (film?.of !== progs) { film = { of: progs, tex: gl.createTexture() }; gl.bindTexture(gl.TEXTURE_2D, film.tex); smooth(); }
      film.count = count; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 16, 9, 0, gl.RGBA, gl.UNSIGNED_BYTE, small); gl.activeTexture(gl.TEXTURE0);
    },
    bind(tex) { gl.bindTexture(gl.TEXTURE_2D, tex); },
    // copies of modules that are gone
    forget(ids) { for (const [url, m] of maps) if (m.own && coats.get(url) !== m.own) { gl.deleteTexture(m.tex); maps.delete(url); }
      for (const [id, c] of turned) if (!ids.has(id)) { gl.deleteTexture(c.tex); gl.deleteFramebuffer(c.fb); turned.delete(id); } },
    draw() { gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
  };
}

// EACH = how many numbers the page sends per module: x, y, w, h · its screen x, y, w, h · colour r, g, b · how bright
export const EACH = 12;
export function createLight(cast, flare, gleam, arrived) {      // arrived: a relief is there (without movement nothing else draws again)
  const rack = painter(cast, [[BOX_V, BODY_F], [BOX_V, HALO_F], [BOX_V, RELIEF_F], [TURN_V, TURN_F]], false, arrived), shine = gleam && painter(gleam, [[BOX_V, GLEAM_F], [TURN_V, TURN_F]], true, arrived), lens = painter(flare, [[FULL_V, FLARE_F]]);
  const near = new Float32Array(COPIES * 4), over = new Float32Array(COPIES * 4);      // the echoes, on the rack and in the window
  let kept = null, shone = false, seen = 0, wave = [0, 0, 0, 0], hit = 0, first = true;
  // room: { size: window, rack: [x, y, w, h] in it (zoom: drawn that much smaller than its boxes say; away: out in the place), covers: boxes nothing shines through, boxes: Float32Array } in CSS px
  // lamp: { x, y: in the window, c: colour, power, reach: share of the window's width, flare: how strong in the lens, shade }
  return (dt, t, room, lamp, music, mood, amount, mouse, { rings, ringing }, frost, echo) => {
    const { size: [W, H], rack: [rx, ry, sw, sh], boxes, zoom = 1, maps = [], turns = [], relief = true, filmed = false, away = false } = room, z = away ? 1 : zoom, rw = sw / z, rh = sh / z, n = boxes.length / EACH, L = [lamp.x * W, lamp.y * H], shared = { music, mood, t, rings, ringing, frost, copying: 0, dim: [1, 1, 1] };
    if (echo.set) {
      const { tone } = echo.set;
      for (let k = 0; k < COPIES; k++) {
        const [x, y] = echo.place(k), s = echo.s[k], r = 105 * .93 ** k;
        over.set([L[0] + x, L[1] + y, s, r], k * 4); near.set([(L[0] + x - rx) / z, (L[1] + y - ry) / z, s, r], k * 4);
      }
      Object.assign(shared, { copying: Math.max(...echo.s), dim: [1, .72 + .28 * tone, .50 + .50 * tone] });
    }
    if (music[3] > hit + 0.2) wave = [0, music[3], 0, 0]; hit = music[3];
    wave[0] += dt * 950; wave[1] *= Math.exp(-dt * 1.5);
    if (rw > 0 && rh > 0 && !away) {      // a rack that stands in the place (pullback.js) has its light from there
      const real = relief && shine && maps.some(Boolean), k = (real ? Math.min(1, 4000 / rh) : Math.min(0.75, 2048 / rh)) * Math.min(1, 2 ** (Math.ceil(Math.log2(z * 1.4) * 4) / 4)); rack.size(rw * k, rh * k, filmed);
      const seen_ = i => { const y = ry + boxes[i * EACH + 1] * z, m = filmed ? 60 : 500, x = rx + boxes[i * EACH] * z; return y < H + m && y + boxes[i * EACH + 3] * z > -m && (!filmed || (x < W + m && x + boxes[i * EACH + 2] * z > -m)); };      // only what is in the window, or nearly
      const at = [(L[0] - rx) / z, (L[1] - ry) / z, lamp.reach * W / Math.sqrt(Math.min(1, z)), lamp.power], box = i => boxes.subarray(i * EACH, i * EACH + EACH);
      if (turns !== kept) { kept = turns; const ids = new Set(turns.filter(Boolean).map(q => q[0])); rack.forget(ids); shine?.forget(ids); }
      const tex = maps.map((url, i) => (real && url && seen_(i) ? rack.map(url, turns[i]) : null));
      rack.use(0, { ...shared, copies: near, size: [rw, rh], lamp: at, color: lamp.c, shade: lamp.shade, wave, amount });
      const f = filmed ? lamp.film : null, reach = W * .8 / Math.sqrt(Math.min(1, z)), show = f?.small && f.power > .003 && real ? { film: [(f.at[0] * W - rx) / z, (f.at[1] * H - ry) / z, reach, f.power], filmL: f.l, filmR: f.r } : { film: [0, 0, 1, 0] }; show.small = filmed && z < .5 ? 1 : 0;
      rack.set(0, { alone: filmed ? 1 : 0 });
      const known = [];
      for (let i = 0; i < n; i++) { if (!seen_(i)) continue; if (tex[i]) { known.push(i); continue; } rack.set(0, { box: box(i).subarray(0, 4) }); rack.draw(); }
      const high = Math.max(110, at[2] * .30);
      if (known.length) {
        rack.use(2, { ...shared, ...show, alone: filmed ? 1 : 0, copies: near, size: [rw, rh], lamp: at, color: lamp.c, shade: lamp.shade, wave, amount, high });
        for (const i of known) { rack.bind(tex[i]); rack.set(2, { box: box(i).subarray(0, 4) }); rack.draw(); }
      }
      if (shine && (real || shone)) {
        shine.size(real ? rw * k : 1, real ? rh * k : 1); shone = real;
        const own = known.map(i => shine.map(maps[i], turns[i]));
        if (show.filmL) shine.picture(f.small, f.count);
        shine.use(0, { ...shared, ...show, glass: [(W * (.12 - mouse[0] * .05) - rx) / z, (H * .06 - ry) / z, W * .86 / z, H * .88 / z], size: [rw, rh], lamp: at, color: lamp.c, shade: lamp.shade, wave, amount, high, tongue: lamp.tongue ?? 0, eye: [(W * (.5 + mouse[0] * .30) - rx) / z, (H * (.5 + mouse[1] * .30) - ry) / z, 1500 / Math.min(1, z)] });
        shine.unit('show', 1);
        for (const [j, i] of known.entries()) if (own[j]) { shine.bind(own[j]); shine.set(0, { box: box(i).subarray(0, 4) }); shine.draw(); }
      }
      if (filmed) rack.inside(true);                       // a screen's light on what is there, not on the air between
      rack.use(1, { ...shared, size: [rw, rh] });
      for (let i = 0; i < n; i++) {
        const b = box(i); if (!(b[11] > 0.01 && b[6] > 0)) continue;
        rack.set(1, { src: b.subarray(4, 8), box: [b[4] - 120, b[5] - 120, b[6] + 240, b[7] + 240], color: b.subarray(8, 11), amount: b[11] * amount }); rack.draw();
      }
      rack.inside(false);
    }
    // how much of the lamp can be seen past the modules: nine spots on it
    let open = 0;
    const hides = (x, y, X, Y, w, h) => x > X && x < X + w && y > Y && y < Y + h, R = H * 0.035;
    for (let i = 0; i < 9; i++) {
      const x = L[0] + (i % 3 - 1) * R, y = L[1] + (Math.floor(i / 3) - 1) * R; let hid = room.covers.some(c => hides(x, y, ...c));
      for (let j = 0; j < n && !hid; j++) { const b = j * EACH; hid = hides(x, y, boxes[b] * zoom + rx, boxes[b + 1] * zoom + ry, boxes[b + 2] * zoom, boxes[b + 3] * zoom); }
      if (!hid) open++;
    }
    const goal = 0.22 + 0.78 * open / 9; seen = first ? goal : seen + (goal - seen) * (1 - Math.exp(-dt * 6)); first = false;
    const k = Math.min(0.5, 900 / W); lens.size(W * k, H * k);
    lens.use(0, { ...shared, copies: over, size: [W, H], lamp: [...L, 0, 0], axis: [W * (0.5 + mouse[0] * 0.03), H * (0.5 + mouse[1] * 0.03)], color: lamp.c, seen: seen * lamp.flare * lamp.power, amount });
    lens.draw();
    return { seen, wait: () => { for (const g of [rack.gl, lens.gl, shine?.gl]) if (g) g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); } };
  };
}
