// Draws the creatures (docs/creatures.md) in their containers, in a thread of its own: one hidden WebGL canvas for all of them,
// a shader per species (devices/bodies/<species>/look.js: `frag`, a GLSL main()), copied into each creature's own canvas.
// The page sends what a creature is doing about 40 times a second (critters.js); a creature is drawn only when that arrives.
//
// Space, as in the bodies: layout px, x right, y UP (the layout's y goes down: y = -layout y), z towards you, the front at z = 0.
// The picture is the bodies' shifted view: a point at height z is seen moved by (-side * z, top * z). So a pixel looks along
// rd = normalize(-side, -top, -1) from where it is on the front (the camera is up, right and in front).
const items = new Map(), programs = new Map();
let gl = null, quad = null, failed = null;

export const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main() { uv = p * .5 + .5; gl_Position = vec4(p, 0, 1); }`;
export const COMMON = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform vec4 rect;                 // what the canvas covers: x, y (top left, layout px), w, h
uniform vec2 view, res;            // side, top · canvas pixels
uniform float t, seed, awake, full, hit, low, mid, high, level, on;
uniform float k[16];               // what the species needs besides
uniform vec4 f[32];                // the same, for many things (fireflies)
const vec3 KEY = normalize(vec3(-4.5, 6., 8.)), STRIP = normalize(vec3(7., -1., 5.));
// the point on the front this pixel shows, in layout px (y up), and which way it looks
vec3 front() { return vec3(rect.x + uv.x * rect.z, -(rect.y + (1. - uv.y) * rect.w), 0); }
vec3 look() { return normalize(vec3(-view.x, -view.y, -1)); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float hash3(vec3 p) { return hash(p.xy + p.z * 17.13); }
float noise(vec3 p) { vec3 i = floor(p), q = fract(p); q = q * q * (3. - 2. * q);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), q.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), q.x), q.y),
             mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), q.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + 1.), q.x), q.y), q.z); }
float fbm(vec3 p) { return noise(p) * .53 + noise(p * 2.03 + 7.) * .27 + noise(p * 4.1 + 3.) * .13 + noise(p * 8.3) * .07; }
float smin(float a, float b, float r) { float h = clamp(.5 + .5 * (b - a) / r, 0., 1.); return mix(b, a, h) - r * h * (1. - h); }
// the studio's soft boxes, as a reflection: a big warm one up left, a thin cool strip on the right
vec3 room(vec3 r) {
  float a = pow(max(dot(r, KEY), 0.), 60.) * 3.2 + pow(max(dot(r, KEY), 0.), 6.) * .25, b = pow(max(dot(r, STRIP), 0.), 90.) * 1.6;
  return vec3(1, .97, .92) * a + vec3(.8, .9, 1) * b + mix(vec3(.05, .045, .05), vec3(.32, .35, .42), clamp(r.y * .5 + .5, 0., 1.)) * .5; }
// light → screen colour, as the bodies' pictures were developed
vec3 develop(vec3 c) { c = max(c, 0.); c = c * (1. + c * .1) / (1. + c); return pow(c, vec3(1. / 2.2)); }
`;

function compile(name, frag) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, COMMON + frag]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`${name}: ${gl.getShaderInfoLog(s)}`);
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getProgramInfoLog(p)}`);
  const u = {};
  for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const { name: un } = gl.getActiveUniform(p, i); u[un.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, un); }
  return { p, u };
}
function start() {
  if (gl || failed) return !!gl;
  try {
    gl = new OffscreenCanvas(16, 16).getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) throw new Error('no WebGL2');
    quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); programs.clear(); });
    gl.canvas.addEventListener('webglcontextrestored', () => { gl.bindBuffer(gl.ARRAY_BUFFER, quad = gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); });
    return true;
  } catch (err) { failed = err.message; return false; }
}
async function program(species) {
  let pr = programs.get(species);
  if (!pr) programs.set(species, pr = import(`./${species}/look.js`).then(m => compile(species, m.frag)));
  return pr;
}

function draw(i) {
  const { canvas, s } = i, pr = i.program;
  if (!pr || gl.isContextLost()) return;
  const pw = Math.max(1, Math.round(s.rect[2] * s.scale)), ph = Math.max(1, Math.round(s.rect[3] * s.scale)), el = gl.canvas;
  if (el.width < pw || el.height < ph) { el.width = Math.max(el.width, pw); el.height = Math.max(el.height, ph); }
  if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
  gl.viewport(0, 0, pw, ph); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(pr.p);
  const u = pr.u, set = (n, ...v) => { if (u[n] != null) gl[`uniform${v.length}f`](u[n], ...v); };
  gl.uniform4f(u.rect, ...s.rect); set('view', ...s.view); set('res', pw, ph);
  for (const n of ['t', 'seed', 'awake', 'full', 'hit', 'low', 'mid', 'high', 'level', 'on']) set(n, s[n] ?? 0);
  if (u.k && s.k) gl.uniform1fv(u.k, s.k);
  if (u.f && s.f) gl.uniform4fv(u.f, s.f);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  const cx = i.cx ??= canvas.getContext('2d');
  cx.clearRect(0, 0, pw, ph);
  cx.drawImage(el, 0, el.height - ph, pw, ph, 0, 0, pw, ph);
}

onmessage = async ({ data: m }) => {
  if (m.attach) {
    const i = { canvas: m.canvas, species: m.species, s: null, program: null };
    items.set(m.attach, i);
    if (!start()) { postMessage({ broken: m.attach, error: failed }); return; }
    try { i.program = await program(m.species); } catch (err) { console.warn(err.message); postMessage({ broken: m.attach, error: err.message }); return; }
    if (i.s) draw(i);
  } else if (m.draw) {
    const i = items.get(m.draw);
    if (!i) return;
    i.s = m.s;
    try { draw(i); } catch (err) { postMessage({ drawn: m.draw, error: err.message }); return; }
    postMessage({ drawn: m.draw });
  } else if (m.detach) items.delete(m.detach);
};
