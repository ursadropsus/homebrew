// Draws the place behind the rack, in its own thread: layers of pictures (made in Blender) that shift apart as the
// rack scrolls, lit by a fire that moves, with stars, flames and sparks drawn live. See scenes.js for the page's side.
// Light is added up as light and only turned into screen colours at the end.
const FPS = 30, WIDEST = 1920;
let gl, canvas, place, tex = {}, prog, dots, buf, ready = false, still = false;
let size = [1, 1], goal = [0, 0, 0], at = [0, 0, 0], last = 0, time = 0, sparks = [], shoot = null, nextShoot = 12, burst = 0;
let reportAt = 0;

const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main() { uv = p * vec2(.5, -.5) + .5; gl_Position = vec4(p, 0, 1); }`;
const FRAG = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D sky, far, trees, treesA, treesB, ground, groundA, groundB, near, nearA, nearB;
uniform float gSky, gFar, gTrees, gGround, gNear; uniform vec2 gTreesF, gGroundF, gNearF;
uniform vec2 res, crop, offset, fireAt, fireTop, mouse; uniform float t, scroll, aspect, px; uniform vec2 fire; uniform vec4 meteor;

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * .53 + noise(p * 2.03 + 7.) * .27 + noise(p * 4.1 + 3.) * .13 + noise(p * 8.3) * .07; }

// where a layer is looked at: depth 0 = infinitely far, 1 = right here
vec2 look(float depth) { return offset + uv * crop + vec2(mouse.x * depth * .012, scroll * depth * .085 + mouse.y * depth * .004); }
vec3 add(sampler2D a, sampler2D b, vec2 q, vec2 gain) { vec3 x = texture(a, q).rgb, y = texture(b, q).rgb; return x * x * gain.x * fire.x + y * y * gain.y * fire.y; }
void over(inout vec3 c, sampler2D s, vec2 q, float gain, vec3 extra) {
  vec4 k = texture(s, q); float a = k.a; vec3 l = a > .003 ? k.rgb * k.rgb / a : vec3(0); c = c * (1. - a) + l * gain + extra; }

// stars: one per cell of a grid, some cells empty; they flicker more towards the horizon
vec3 stars(vec2 q, float cells, float share, float bright, float milk) {
  vec2 p = q * vec2(aspect, 1) * cells, i = floor(p); float h = hash(i);
  if (h > share * (.5 + 2.5 * milk)) return vec3(0);
  vec2 c = i + .2 + .6 * vec2(hash(i + 31.), hash(i + 57.)); float r = length(p - c) / cells / px, m = hash(i + 91.), big = pow(m, 9.);
  float tw = 1. + (.16 + .4 * uv.y) * sin(t * (2. + 5. * m) + m * 90.) * sin(t * 1.7 + m * 40.);
  vec3 tint = mix(vec3(1, .80, .62), vec3(.72, .84, 1), hash(i + 13.));
  return tint * tw * bright * (.25 + 5. * big) * exp(-r * r / (.45 + 1.3 * big)); }

void main() {
  vec2 q = look(.03); vec3 s = texture(sky, q).rgb, c = s * s * gSky;
  float milk = clamp(dot(c, vec3(9)) - .35, 0., 1.), low = 1. - smoothstep(.30, .58, q.y);
  c += (stars(q, 150., .13, .14, milk) + stars(q + 3.7, 260., .20, .06, milk) + stars(q + 9.1, 60., .08, .45, .2)) * low;
  if (meteor.w > 0.) {                                     // a shooting star: from meteor.xy, w = how far along
    vec2 d = normalize(vec2(meteor.z, .42)), p = (q - meteor.xy) * vec2(aspect, 1); float along = dot(p, d), off = abs(dot(p, vec2(-d.y, d.x)));
    float head = meteor.w * .42; c += vec3(.8, .9, 1) * .8 * exp(-off * off / (px * px * 1.1)) * smoothstep(head - .16, head, along) * step(along, head) * sin(min(1., meteor.w) * 3.14) * low; }
  over(c, far, look(.08), gFar, vec3(0));
  q = look(.28); over(c, trees, q, gTrees, add(treesA, treesB, q, gTreesF));
  q = look(.62); over(c, ground, q, gGround, add(groundA, groundB, q, gGroundF));

  // the fire, standing in the ground layer
  float tall = fireAt.y - fireTop.y, f = fire.x + fire.y; vec2 p = (q - fireAt) * vec2(aspect, -1) / tall;      // 1 = a metre
  vec2 g = p - vec2(0, .35); c += vec3(1, .33, .07) * f * (.030 * exp(-dot(g, g) * .9) + .0045 * exp(-dot(g, g) * .07));
  if (abs(p.x) < .8 && p.y > -.15 && p.y < 1.9) {
    float y = max(0., p.y), v = t * 1.55, lean = (fire.y - fire.x) * .22 * y * y + (fbm(vec2(p.y * 1.1 - v * .8, 4.)) - .5) * .55 * y;
    vec2 w = vec2(p.x - lean, p.y); float n = fbm(vec2(w.x * 4.2, w.y * 2.1 - v * 2.)), m = fbm(vec2(w.x * 9. + 5., w.y * 4. - v * 3.1));
    float tongues = .62 + .55 * noise(vec2(w.x * 3.6 + 11., v * 1.1)) , width = .36 * pow(max(0., 1. - y / (1.45 * tongues * (.75 + .3 * f))), .72);
    float body = (width - abs(w.x) + (n - .5) * (.20 + .30 * y) + (m - .5) * .13) * 5.2 * smoothstep(-.12, .10, p.y);
    float d = clamp(body, 0., 1.); d *= smoothstep(1.75, .5, y + (1. - n) * .5);
    vec3 col = mix(vec3(1., .12, .008), vec3(1., .42, .06), smoothstep(.15, .75, d)); col = mix(col, vec3(1., .74, .30), smoothstep(.62, 1., d) * smoothstep(1.0, .0, y));
    c = c * (1. - .35 * d) + col * d * d * (1.25 - .35 * y) * 1.15;
  }
  q = look(1.); over(c, near, q, gNear, add(nearA, nearB, q, gNearF));
  c *= 2.6;                                               // how long the film was exposed
  c = c * (1. + c * .12) / (1. + c); vec2 e = uv - .5; c *= 1. - .55 * dot(e, e);
  o = vec4(pow(c, vec3(1. / 2.1)) + (hash(gl_FragCoord.xy + fract(t) * 61.) - .5) / 160., 1);      // a little grain hides steps in dark gradients
}`;
const DOT_V = `#version 300 es
in vec4 d; out float a; void main() { gl_Position = vec4(d.xy, 0, 1); gl_PointSize = d.z; a = d.w; }`;
const DOT_F = `#version 300 es
precision highp float; in float a; out vec4 o; void main() { vec2 p = gl_PointCoord * 2. - 1.; float k = exp(-dot(p, p) * 4.) * a; o = vec4(vec3(1., .55 * k + .22, .12 * k) * k, 0); }`;

function program(v, f) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
  }
  gl.linkProgram(p);
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) ?? 0;
  for (let i = 0; i < n; i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
  return { p, u };
}
const NAMES = { sky: 'sky', far: 'far', trees: 'trees', treesA: 'trees-a', treesB: 'trees-b', ground: 'ground', groundA: 'ground-a', groundB: 'ground-b', near: 'near', nearA: 'near-a', nearB: 'near-b' };
async function load(base) {
  const get = async f => { const r = await fetch(base + f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r; };
  const [p, ...pics] = await Promise.all([get('place.json').then(r => r.json()),
    ...Object.values(NAMES).map(f => get(f + '.webp').then(r => r.blob()).then(b => createImageBitmap(b, { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' })))]);
  place = p;
  return pics;
}
function build(pics) {
  prog = program(VERT, FRAG); dots = program(DOT_V, DOT_F);
  gl.useProgram(prog.p);
  Object.keys(NAMES).forEach((k, i) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[k] = gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pics[i]);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
    gl.uniform1i(prog.u[k], i);
  });
  const g = place.gain, u = prog.u;
  gl.uniform1f(u.gSky, g.sky); gl.uniform1f(u.gFar, g.far); gl.uniform1f(u.gTrees, g.trees * 2.2); gl.uniform1f(u.gGround, g.ground * 2.2); gl.uniform1f(u.gNear, g.near * 2);
  gl.uniform2f(u.gTreesF, g['trees-a'] * 2.5, g['trees-b'] * 2.5); gl.uniform2f(u.gGroundF, g['ground-a'], g['ground-b']); gl.uniform2f(u.gNearF, g['near-a'] * 2, g['near-b'] * 2);
  gl.uniform2fv(u.fireAt, place.fire.at); gl.uniform2fv(u.fireTop, place.fire.top); gl.uniform1f(u.aspect, place.size[0] / place.size[1]);
  buf = [gl.createBuffer(), gl.createBuffer()];
  gl.bindBuffer(gl.ARRAY_BUFFER, buf[0]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
}

// the part of the picture that fills the window. There is picture left below for scrolling, and a little at the sides
function frameOf() {
  const [w, h] = size, A = place.size[0] / place.size[1], tall = 0.89;       // share of the height in view in a 16:9 window
  let cw = 0.975, ch = cw * A * h / w;
  if (ch > tall) { cw *= tall / ch; ch = tall; }
  // keep the fire in view in narrow windows; in very wide ones cut the sky rather than the ground
  const x = Math.min(1 - cw - 0.0125, Math.max(0.0125, (1 - cw) * 0.5 + (0.975 - cw) * 0.24));
  return { cw, ch, x, y: tall - ch + 0.01 };
}
const wave = (a, s) => Math.sin(time * a + s);
// how bright the fire burns, and how much of it on each side
function flicker() {
  const breathe = 1 + 0.10 * wave(1.3, 0) * wave(0.37, 2) + 0.07 * wave(5.1, 1) * wave(2.3, 4) + 0.05 * wave(11.7, 3) * wave(3.9, 0) + burst * 0.35;
  const side = 0.5 + 0.24 * wave(1.9, 1) * wave(0.83, 5) + 0.12 * wave(7.3, 2) * wave(2.9, 1);
  return [breathe * (1 - side), breathe * side];
}
function spark(n, strong = 0) { for (let i = 0; i < n && sparks.length < 90; i++) sparks.push({ x: (Math.random() - .5) * .35, y: .15 + Math.random() * .3, vx: (Math.random() - .5) * (.5 + strong), vy: .8 + Math.random() * (1.1 + strong), age: 0, life: 1 + Math.random() * 2.4, w: Math.random() * 9, s: .6 + Math.random() }); }

function draw(dt) {
  const { cw, ch, x, y } = frameOf(), u = prog.u, f = flicker();
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.disable(gl.BLEND); gl.useProgram(prog.p);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf[0]); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.uniform2f(u.crop, cw, ch); gl.uniform2f(u.offset, x, y); gl.uniform1f(u.px, ch / canvas.height);
  gl.uniform1f(u.t, time); gl.uniform1f(u.scroll, at[0]); gl.uniform2f(u.mouse, at[1], at[2]); gl.uniform2f(u.fire, ...f);
  gl.uniform4f(u.meteor, ...(shoot ? [shoot.x, shoot.y, shoot.d, shoot.k] : [0, 0, 1, 0]));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  // sparks, in metres around the fire
  const A = place.size[0] / place.size[1], F = place.fire, tall = F.at[1] - F.top[1], D = 0.62, pts = [];
  for (const s of sparks) {
    s.age += dt; s.vy += dt * .12; s.vx += Math.sin(s.w + time * 3 + s.y * 4) * dt * 1.1; s.x += s.vx * dt; s.y += s.vy * dt;
    const px = F.at[0] + s.x * tall / A, py = F.at[1] - s.y * tall, k = 1 - s.age / s.life;
    const X = (px - x - at[1] * D * .012) / cw, Y = (py - y - at[0] * D * .085 - at[2] * D * .004) / ch;
    pts.push(X * 2 - 1, 1 - Y * 2, Math.max(2, s.s * canvas.height / 1080 * 6.5), Math.max(0, k) * (.75 + .25 * Math.sin(time * 20 + s.w)));
  }
  sparks = sparks.filter(s => s.age < s.life);
  if (pts.length) {
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(dots.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf[1]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.POINTS, 0, pts.length / 4);
  }
  return f;
}
function loop(now) {
  if (still) return;
  requestAnimationFrame(loop);
  if (!ready || now - last < 1000 / FPS - 4) return;
  const dt = Math.min(0.1, (now - last) / 1000); last = now; time += dt;
  goal.forEach((g, i) => { at[i] += (g - at[i]) * (1 - Math.exp(-dt * (i ? 2.5 : 7))); });
  burst *= Math.exp(-dt * 7);
  if (Math.random() < dt * 1.6) spark(1);
  if (shoot) { shoot.k += dt * 1.5; if (shoot.k > 1.15) shoot = null; } else if ((nextShoot -= dt) < 0) { nextShoot = 35 + Math.random() * 70; shoot = { x: .15 + Math.random() * .6, y: .03 + Math.random() * .12, d: Math.random() < .5 ? 1 : -1, k: 0.001 }; }
  const f = draw(dt);
  if (now - reportAt > 66) { reportAt = now; postMessage({ glow: f[0] + f[1] }); }      // the same light falls on the gear
}
const fit = () => { const k = Math.min(1, WIDEST / size[0]); canvas.width = Math.max(1, Math.round(size[0] * k)); canvas.height = Math.max(1, Math.round(size[1] * k)); };

onmessage = async ({ data: m }) => {
  try {
    if (m.canvas) {
      canvas = m.canvas; size = m.size; still = m.still; fit();
      gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
      if (!gl) throw new Error('no WebGL');
      const pics = await load(m.base); build(pics);
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; });
      canvas.addEventListener('webglcontextrestored', () => { build(pics); ready = true; });
      ready = true; time = 40;
      if (still) draw(0); else requestAnimationFrame(loop);
      postMessage({ ready: true });
    }
    if (m.resize) { size = m.resize; if (canvas) { fit(); if (ready && still) draw(0); } }
    if (m.scroll != null) goal[0] = m.scroll;
    if (m.mouse) [goal[1], goal[2]] = m.mouse;
    if (m.pop && !still) { spark(2 + Math.round(m.pop * 9), m.pop); burst = Math.max(burst, m.pop); }
    if (m.time && ready) {                                // for measuring: the cost of n frames, waiting for the graphics chip
      const px = new Uint8Array(4), t0 = performance.now(); for (let i = 0; i < m.time; i++) { time += 1 / FPS; draw(1 / FPS); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
      const d = gl.getExtension('WEBGL_debug_renderer_info');
      postMessage({ cost: (performance.now() - t0) / m.time, size: [canvas.width, canvas.height], on: d && gl.getParameter(d.UNMASKED_RENDERER_WEBGL) });
    }
  } catch (err) { postMessage({ error: err.message }); }
};
