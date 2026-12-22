// Light in front of the scene, drawn in the scene's thread. Two pictures the page lays over everything:
//   cast   over the rack, multiplied onto it (color-dodge): the scene's lamp on the modules, each module's screen on its neighbours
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
const BODY_F = `${HEAD}in vec2 P; out vec4 o; uniform vec4 box, lamp, wave; uniform vec3 color, shade; uniform float t, amount;       // lamp: x, y, reach, how much of it there is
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

function painter(canvas, shaders) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) throw new Error('no WebGL');
  let progs;
  const setup = () => {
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
  setup();
  canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', setup);
  return {
    gl,
    size(w, h) { w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); },
    use(i, values) { gl.useProgram(progs[i].p); this.set(i, values); },
    set(i, values) { for (const [k, v] of Object.entries(values)) { const u = progs[i].u[k]; if (u) { if (typeof v === 'number') gl.uniform1f(u.at, v); else gl[`uniform${u.n}fv`](u.at, v); } } },
    draw() { gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
  };
}

// EACH = how many numbers the page sends per module: x, y, w, h · its screen x, y, w, h · colour r, g, b · how bright
export const EACH = 12;
export function createLight(cast, flare) {
  const rack = painter(cast, [[BOX_V, BODY_F], [BOX_V, HALO_F]]), lens = painter(flare, [[FULL_V, FLARE_F]]);
  const near = new Float32Array(COPIES * 4), over = new Float32Array(COPIES * 4);      // the echoes, on the rack and in the window
  let seen = 0, wave = [0, 0, 0, 0], hit = 0, first = true;
  // room: { size: window, rack: [x, y, w, h] in it (zoom: drawn that much smaller than its boxes say), covers: boxes nothing shines through, boxes: Float32Array } in CSS px
  // lamp: { x, y: in the window, c: colour, power, reach: share of the window's width, flare: how strong in the lens, shade }
  return (dt, t, room, lamp, music, mood, amount, mouse, { rings, ringing }, frost, echo) => {
    const { size: [W, H], rack: [rx, ry, rw, rh], boxes, zoom = 1 } = room, n = boxes.length / EACH, L = [lamp.x * W, lamp.y * H], shared = { music, mood, t, rings, ringing, frost, copying: 0, dim: [1, 1, 1] };
    if (echo.set) {
      const { tone } = echo.set;
      for (let k = 0; k < COPIES; k++) {
        const [x, y] = echo.place(k), s = echo.s[k], r = 105 * .93 ** k;
        over.set([L[0] + x, L[1] + y, s, r], k * 4); near.set([L[0] + x - rx, L[1] + y - ry, s, r], k * 4);
      }
      Object.assign(shared, { copying: Math.max(...echo.s), dim: [1, .72 + .28 * tone, .50 + .50 * tone] });
    }
    if (music[3] > hit + 0.2) wave = [0, music[3], 0, 0]; hit = music[3];
    wave[0] += dt * 950; wave[1] *= Math.exp(-dt * 1.5);
    if (rw > 0 && rh > 0 && zoom === 1) {                  // a rack that stands in the place (pullback.js) has its light from there
      const k = Math.min(0.75, 2048 / rh); rack.size(rw * k, rh * k);
      const at = [L[0] - rx, L[1] - ry, lamp.reach * W, lamp.power], box = i => boxes.subarray(i * EACH, i * EACH + EACH);
      rack.use(0, { ...shared, copies: near, size: [rw, rh], lamp: at, color: lamp.c, shade: lamp.shade, wave, amount });
      for (let i = 0; i < n; i++) { rack.set(0, { box: box(i).subarray(0, 4) }); rack.draw(); }
      rack.use(1, { ...shared, size: [rw, rh] });
      for (let i = 0; i < n; i++) {
        const b = box(i); if (!(b[11] > 0.01 && b[6] > 0)) continue;
        rack.set(1, { src: b.subarray(4, 8), box: [b[4] - 120, b[5] - 120, b[6] + 240, b[7] + 240], color: b.subarray(8, 11), amount: b[11] * amount }); rack.draw();
      }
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
    return { seen, wait: () => { for (const g of [rack.gl, lens.gl]) g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); } };
  };
}
