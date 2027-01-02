// How cables look (cables.js decides which there are): one see-through WebGL canvas over the whole page. A cable is a curve with two
// middle points on springs, so it has weight: it lags behind a hand, swings and settles. Drawn as a lit tube, with the light from the top
// left like the Blender bodies, plus the lamp of the place behind the rack. Its shadow falls only on what is there (stencil), further
// off where it hangs further out. What a sound cable carries runs through it: its level is kept for a moment and moves from OUT to IN.
// Nothing is drawn while nothing changes. Places are in px of the page; `cam` (pullback.js) is applied here, not with CSS.
const STEPS = 56, PAST = 16, FLOW = 17;           // points along a cable · how much of its level it remembers, and ms per piece
const SPARKS = 6;                                 // at most this many run in one cable
const COME = 0.42;                                 // s: a cable of a rack that just arrived, from its first socket into its second
const FALL = 0.5;                                 // s: a cable let go of drops and is gone
// half its width, how it is made (0 rubber, 1 woven, 2 thin and shiny, 3 a clear tube with a thread in it that lights up), how much shows
const LOOK = { audio: [3.9, 0, 1], 'audio row': [3.4, 0, .72], 'audio listen': [2.6, 0, 1], notes: [2.9, 1, 1], knobs: [2.5, 2, 1], wire: [3.7, 3, 1] };

const TUBE_V = `#version 300 es
layout(location=0) in vec2 at; uniform vec4 ab, pq; uniform vec2 size, off; uniform vec3 cam; uniform float wide, len[17];
out vec2 across; out float along; out float u; out vec2 P; out vec2 N;
void main() {
  float t = at.x, v = 1. - t; vec2 a = ab.xy, b = ab.zw, p = pq.xy, q = pq.zw;
  vec2 c = v*v*v*a + 3.*v*v*t*p + 3.*v*t*t*q + t*t*t*b, d = 3.*v*v*(p - a) + 6.*v*t*(q - p) + 3.*t*t*(b - q);
  vec2 e = 6.*v*(q - 2.*p + a) + 6.*t*(b - 2.*q + p); float l = max(length(d), .01), bent = (d.x * e.y - d.y * e.x) / (l * l * l);
  d = l < .02 ? vec2(0, 1) : d / l; N = vec2(-d.y, d.x);
  // inside a tight bend no wider than the bend itself, or the strip folds over
  float w = at.y * wide; if (w * bent > .9) w = .9 / bent;
  float k = t * 16.; int i = min(15, int(k)); along = mix(len[i], len[i + 1], k - float(i)); u = t;
  across = vec2(w, 0); P = c + N * w + off * (.30 + .70 * sin(3.14159 * t));
  vec2 s = (P * cam.z + cam.xy) / size * 2. - 1.; gl_Position = vec4(s.x, -s.y, 0, 1);
}`;
const HEAD = `#version 300 es
precision highp float; in vec2 across; in float along; in float u; in vec2 P; in vec2 N; out vec4 o;
uniform float r, total, kind, show, px, flow[17], drift; uniform vec3 col;
float level(float x) { float k = clamp(x, 0., 1.) * 15. + drift; int i = min(15, int(k)); return mix(flow[i], flow[i + 1], k - float(i)); }
// a moulded sleeve at both ends
float sleeve() { float e = min(along, total - along); return 1. - smoothstep(9., 17., e); }
float radius() { return r + sleeve() * 1.5; }`;
const TUBE_F = HEAD + `
uniform vec4 lamp; uniform vec3 lampc;
void main() {
  float R = radius(), d = across.x, a = smoothstep(R + .6 * px, R - .6 * px, abs(d)); if (a <= 0.) discard;
  float x = clamp(d / R, -1., 1.), z = sqrt(max(0., 1. - x * x)), end = sleeve(); vec3 n = normalize(vec3(N * x, z + .02));
  if (kind > 2.5) {                                                   // glass: light at its rims, the thread in the middle; whatever lies under it shows through
    vec3 m = normalize(vec3(N * x, z + .02)), K = normalize(vec3(-.42, -.62, 1.72)); float v = level(u), rim = pow(1. - z, 1.6), hi = pow(max(0., dot(m, K)), 60.), w = mix(1.05, 1.6, v), th = smoothstep(w + .6 * px, w - .6 * px, abs(d));
    vec3 g = vec3(.34, .42, .40) + vec3(.34, .40, .38) * rim + vec3(.9, 1., .96) * hi * .85 + col * v * .35; float cover = .26 + .50 * rim;
    vec3 t = mix(vec3(.07, .09, .085) + .30 * hi, mix(col, vec3(1), .72), v); g = mix(g, t, th); cover = mix(cover, .96, th); cover = max(cover, max(hi * .9, v * .4));
    float cap = 1. - smoothstep(11., 12., along); vec3 s = vec3(.20, .21, .22) + vec3(.75) * pow(max(0., dot(m, K)), 7.) ; g = mix(g, s * (along > 8. && along < 9. ? .4 : 1.), cap); cover = mix(cover, 1., cap);
    o = vec4(min(g, 1.) * cover, cover) * a * show; return; }
  vec3 c = col * col, base = c * .80; float gloss = 70., shine = .75;
  if (kind > .5 && kind < 1.5) {                                      // woven: two threads round the tube
    float w = asin(x) * 1.9, s = along * .62, k = sin(s + w) * sin(s - w); vec3 dark = c * .16 + vec3(.012, .014, .022);
    base = mix(dark, c * 1.12, smoothstep(-.22, .22, k)); base *= .82 + .30 * abs(sin(s * 2. + w * 2.)); gloss = 14.; shine = .12; }
  if (kind > 1.5) { gloss = 120.; shine = .9; }
  float rib = step(.5, end) * (.72 + .28 * smoothstep(-.3, .3, sin(along * 1.75)));
  base = mix(base, vec3(.016, .016, .022) + c * .05, end) * mix(1., rib, step(.5, end)); shine = mix(shine, .30, end);
  vec3 L = normalize(vec3(-.42, -.62, .72)), H = normalize(L + vec3(0, 0, 1));
  float diff = max(0., dot(n, L)), sp = pow(max(0., dot(n, H)), gloss), soft = pow(max(0., dot(n, H)), 9.);
  vec3 lit = base * (.12 + 1.02 * diff) + vec3(1., .97, .92) * (sp * shine + soft * .07 * (1. - end)) + base * vec3(.55, .7, 1.) * .16 * max(0., n.y);
  vec2 to = lamp.xy - P; float far = length(to) / max(1., lamp.z), fall = lamp.w * exp(-far * far * 1.1);      // the fire, the moon, the furnace
  vec3 F = normalize(vec3(to / max(1., length(to)), .42)); float warm = max(0., dot(n, F));
  lit += (base * 1.1 + .035) * lampc * warm * fall * 1.15 + lampc * pow(max(0., dot(n, normalize(F + vec3(0, 0, 1)))), 22.) * fall * .28;
  lit *= mix(.45, 1., smoothstep(0., .70, z));                       // darker where it turns away
  float e = level(u) * (1. - end); lit += (c * .95 + .05) * e * e * z * z;
  o = vec4(sqrt(clamp(lit, 0., 1.)), 1.) * a * show;
}`;
const SHADE_F = HEAD + `
void main() { float h = .30 + .70 * sin(3.14159 * u), R = radius(), soft = 1.2 + 4.2 * h;
  o = vec4(.02, .012, .03, 1.) * (1. - smoothstep(R - soft * .75, R + soft, abs(across.x))) * mix(.70, .50, h) * show; }`;
const GLOW_F = HEAD + `
uniform vec2 run[${SPARKS}];                                          // a spark: how far along (px), how loud
void main() {
  float d = abs(across.x), e = level(u) * (1. - sleeve() * .8); vec3 c = col * (exp(-d * d / 46.) * .34 * e);
  for (int i = 0; i < ${SPARKS}; i++) { if (run[i].y <= 0.) continue;
    float s = along - run[i].x, body = s < 0. ? exp(s / 26.) : exp(-s * s / 14.), head = exp(-(s * s + d * d) / 26.);
    c += col * run[i].y * (body * exp(-d * d / 16.) * .75 + head * .8) + vec3(1) * run[i].y * (head * .75 + body * exp(-d * d / 3.) * .5); }
  o = vec4(min(c, 1.) * show, 0.); }`;
// single things on a cable: 0 the end in a socket, 1 the plug in a hand, 2 a ring, 3 the bead of a movement, 4 nothing but a rectangle (for the stencil)
const DOT_V = `#version 300 es
layout(location=0) in vec2 at; uniform vec4 box; uniform vec2 size, turn; uniform vec3 cam; out vec2 q;
void main() { q = at * box.zw; vec2 P = box.xy + vec2(q.x * turn.x - q.y * turn.y, q.x * turn.y + q.y * turn.x), s = (P * cam.z + cam.xy) / size * 2. - 1.; gl_Position = vec4(s.x, -s.y, 0, 1); }`;
const DOT_F = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform float what, r, show, px; uniform vec3 col; uniform vec2 turn;
vec3 round_(vec2 n2, vec3 c, float shine) { vec3 n = vec3(n2, sqrt(max(0., 1. - dot(n2, n2)))), L = normalize(vec3(-.42, -.62, .72)); return c * (.22 + .95 * max(0., dot(n, L))) + shine * pow(max(0., dot(n, normalize(L + vec3(0, 0, 1)))), 50.); }
void main() {
  float d = length(q), a = 0.; vec3 c = vec3(0);
  if (what < .5) { a = smoothstep(r + .6 * px, r - .6 * px, d); c = round_(q / r * .92, vec3(.022, .022, .030), .35); c = mix(c, col * col * (.55 + .5 * smoothstep(r, -r, q.y + q.x)), smoothstep(1., .3, abs(d - r * .62) / px)); }
  else if (what < 1.5) {                                              // x runs out of the cable: a sleeve, a ring in the cable's colour, the metal
    float x = q.x, w = x < 13. ? 5.6 : x < 15.5 ? 5. : x < 27. ? 2.7 : 2.7 * sqrt(max(0., 1. - pow((x - 27.) / 4., 2.))), v = clamp(q.y / max(w, .1), -1., 1.);
    a = smoothstep(.6 * px, -.6 * px, abs(q.y) - w) * step(-1., x) * step(x, 31.);
    vec2 n2 = vec2(-turn.y, turn.x) * v; vec3 m = x < 13. ? vec3(.022, .022, .030) : x < 15.5 ? col * col : vec3(.62, .60, .58);
    if (x > 21.5 && x < 23.) m = vec3(.02); if (x < 13.) m *= .7 + .5 * smoothstep(-.2, .2, sin(x * 1.75)); c = round_(n2, m, x > 15.5 ? 1. : .35); }
  else if (what < 2.5) { a = 0.; float k = exp(-pow((d - r) / 1.5, 2.)) + .25 * exp(-pow((d - r) / 5., 2.)); o = vec4(mix(col, vec3(1), .35) * k * show, 0); return; }
  else if (what < 3.5) { a = smoothstep(r + .6 * px, r - .6 * px, d); c = mix(vec3(1), col * col, smoothstep(.35, 1., d / r) * .75); o = vec4(sqrt(c), 1) * a * show + vec4(col * exp(-d * d / 34.) * .55 * show, 0); return; }
  else { o = vec4(1); return; }
  o = vec4(sqrt(clamp(c, 0., 1.)), 1) * a * show;
}`;

// the hand at the end of a wire: two pictures (devices/bodies/finger), at rest and with light in it
const HAND_V = `#version 300 es
layout(location=0) in vec2 at; uniform vec4 box; uniform vec2 size, turn, tip; uniform vec3 cam; out vec2 uv;
void main() { vec2 q = (at * .5 + .5) * box.zw - tip, P = box.xy + vec2(q.x * turn.x - q.y * turn.y, q.x * turn.y + q.y * turn.x), s = (P * cam.z + cam.xy) / size * 2. - 1.; uv = at * .5 + .5; gl_Position = vec4(s.x, -s.y, 0, 1); }`;
const HAND_F = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D dark, lit; uniform float on, show; uniform vec3 col;
void main() { vec4 a = mix(texture(dark, uv), texture(lit, uv), on); vec2 q = (uv - vec2(.5, .42)) * vec2(1., 1.4); vec3 c = a.rgb * 1.3 + vec3(.62, .74, .70) * smoothstep(.0, .5, a.a) * (.10 + .12 * (1. - a.a)) + col * on * (a.a * .30 + .16 * exp(-dot(q, q) * 14.)); o = vec4(min(c, 1.), a.a) * show; }`;
const HAND = { size: [48, 68], tip: [24, 8] };
const rgb = new Map();
const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
function toRgb(css) {                             // any CSS colour as three numbers
  let c = rgb.get(css);
  if (!c) { paint.fillStyle = '#ccc'; paint.fillStyle = css; paint.fillRect(0, 0, 1, 1); c = [...paint.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v / 255); rgb.set(css, c); }
  return c;
}
export const SHADERS = { tube: [TUBE_V, TUBE_F], shade: [TUBE_V, SHADE_F], glow: [TUBE_V, GLOW_F], dot: [DOT_V, DOT_F], hand: [HAND_V, HAND_F] };      // lab/light-shaders.html

// bend(a, b) = the four points of a cable at rest
export function createCords({ bend, calm }) {
  const el = document.createElement('canvas');
  el.className = 'cords'; el.setAttribute('aria-hidden', 'true');
  const gl = el.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: true, powerPreference: 'low-power' });
  if (!gl) throw new Error('no WebGL');
  let progs, strip, square, alive = true, dirty = true;
  function setup() {
    progs = Object.fromEntries(Object.entries(SHADERS).map(([name, pair]) => {
      const p = gl.createProgram();
      pair.forEach((src, i) => { const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`${name}: ${gl.getShaderInfoLog(s)}`); });
      gl.linkProgram(p);
      const at = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) ?? 0; i--;) { const { name: n, size, type } = gl.getActiveUniform(p, i), k = n.replace('[0]', ''); at[k] = [gl.getUniformLocation(p, n), { [gl.FLOAT]: 1, [gl.FLOAT_VEC2]: 2, [gl.FLOAT_VEC3]: 3, [gl.FLOAT_VEC4]: 4 }[type], size]; }
      return [name, { p, at }];
    }));
    const pts = []; for (let i = 0; i <= STEPS; i++) pts.push(i / STEPS, -1, i / STEPS, 1);
    [strip, square] = [pts, [-1, -1, 1, -1, -1, 1, 1, 1]].map(d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); return b; });
    gl.enableVertexAttribArray(0); gl.enable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  const pictures = ['hand', 'hand-on'].map(f => { const i = new Image(); i.onload = () => { if (alive) skin(); }; i.src = new URL(`../../devices/bodies/finger/${f}.webp`, import.meta.url).href; return i; });
  let hands = null;
  function skin() {                               // both pictures are there: onto the graphics card
    if (!pictures.every(i => i.complete && i.naturalWidth)) return;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    hands = pictures.map(i => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; });
    gl.useProgram(progs.hand.p); gl.uniform1i(gl.getUniformLocation(progs.hand.p, 'dark'), 0); gl.uniform1i(gl.getUniformLocation(progs.hand.p, 'lit'), 1); dirty = true;
  }
  setup();
  el.addEventListener('webglcontextlost', e => { e.preventDefault(); alive = false; });
  el.addEventListener('webglcontextrestored', () => { setup(); alive = dirty = true; skin(); });
  const use = (name, values) => { const { p, at } = progs[name]; gl.useProgram(p); for (const k in values) if (at[k]) { const [loc, n] = at[k], v = values[k]; if (typeof v === 'number') gl.uniform1f(loc, v); else gl[`uniform${n}fv`](loc, v); } };
  const from = b => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); };

  // ---------- weight ----------
  let comes = 0;                                  // until then a new cable falls into its socket (`arrive`)
  const was = new Map();                          // key → the cable as it moves: { a, b, p, q, vp, vq, len, past, ... }
  let falls = [];
  const V = (x = 0, y = 0) => ({ x, y }), near = (a, b, d = 5) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < d;
  function pull(m, v, to, w, z, dt) { v.x += ((to.x - m.x) * w * w - 2 * z * w * v.x) * dt; v.y += ((to.y - m.y) * w * w - 2 * z * w * v.y) * dt; m.x += v.x * dt; m.y += v.y * dt; }
  // the two middle points follow where they'd hang at rest; true while it still moves
  function swing(s, dt, stiff) {
    const [, p, q] = bend(s.a, s.b), L = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);
    const gone = Math.max(Math.abs(p.x - s.p.x) + Math.abs(p.y - s.p.y), Math.abs(q.x - s.q.x) + Math.abs(q.y - s.q.y)), v = Math.abs(s.vp.x) + Math.abs(s.vp.y) + Math.abs(s.vq.x) + Math.abs(s.vq.y);
    if (stiff || gone > 900 || (gone < .15 && v < 3)) { const moved = gone > 0; Object.assign(s, { p: V(p.x, p.y), q: V(q.x, q.y), vp: V(), vq: V() }); return moved; }
    const w = 6.283 * Math.max(1.25, 2.7 - L / 600);
    for (let left = dt; left > 0; left -= .006) { const h = Math.min(.006, left); pull(s.p, s.vp, p, w, .24, h); pull(s.q, s.vq, q, w * 1.13, .24, h); }
    return true;
  }
  function measure(s) {                           // its length up to 17 places along it
    const { a, p, q, b } = s, l = s.len; let x = a.x, y = a.y, sum = 0;
    for (let i = 1; i <= 16; i++) { const t = i / 16, v = 1 - t, k = v * v * v, m = 3 * v * v * t, n = 3 * v * t * t, o = t * t * t, X = k * a.x + m * p.x + n * q.x + o * b.x, Y = k * a.y + m * p.y + n * q.y + o * b.y; sum += Math.hypot(X - x, Y - y); l[i] = sum; x = X; y = Y; }
  }
  const at = (s, t) => { const { a, p, q, b } = s, v = 1 - t, k = v * v * v, m = 3 * v * v * t, n = 3 * v * t * t, o = t * t * t; return V(k * a.x + m * p.x + n * q.x + o * b.x, k * a.y + m * p.y + n * q.y + o * b.y); };
  const fresh = (c, a, b) => { const [, p, q] = bend(a, b); return { a, b, p: V(p.x, p.y), q: V(q.x, q.y), vp: V(), vq: V(), len: new Float32Array(17), past: new Float32Array(PAST + 1), wait: 0, show: 0, col: c.col, kind: c.kind }; };

  // a hit or a note gives its cable a little push
  function nudge(key, much, end) { const s = was.get(key); if (!s || calm.matches) return; const v = end ? s.vq : s.vp; v.y += 34 * much; v.x += (s.b.x > s.a.x ? 1 : -1) * 12 * much; }
  // the cables of this moment: [{ key, a, b, col, kind, lv, bead (0..1 or null), held, inside }]
  function move(list, dt, stiff, shift) {
    const now = new Map(list.map(c => [c.key, c])), freed = [], now0 = performance.now(), order = now0 < comes ? [...list].sort((a, b) => a.a.y - b.a.y || a.a.x - b.a.x).map(c => c.key) : [];
    for (const [k, s] of was) if (!now.has(k)) { was.delete(k); freed.push([k, s]); dirty = true; }
    for (const c of list) {
      let s = was.get(c.key);
      if (!s) {
        s = fresh(c, c.a, c.b); dirty = true;
        // picked up or plugged in: it goes on moving as it did in the hand
        const i = freed.findIndex(([k, f]) => (c.key === 'hand' || k === 'hand') && [[f.a, c.a], [f.b, c.a], [f.a, c.b], [f.b, c.b]].some(([x, y]) => near(x, y, 14)));
        if (i >= 0) { const [, f] = freed.splice(i, 1)[0], same = near(f.a, c.a, 14) || near(f.b, c.b, 14); Object.assign(s, same ? { p: f.p, q: f.q, vp: f.vp, vq: f.vq } : { p: f.q, q: f.p, vp: f.vq, vq: f.vp }); s.show = 1; }
        else if (now0 < comes && c.key !== 'hand' && !stiff) s.come = { wait: order.indexOf(c.key) * Math.min(.09, .8 / list.length), t: 0 };
        was.set(c.key, s);
      }
      // the rack was scrolled: its cables go with it, they don't swing
      if (shift.x || shift.y) { if (near(V(s.a.x + shift.x, s.a.y + shift.y), c.a, 3)) { s.p.x += shift.x; s.p.y += shift.y; } if (near(V(s.b.x + shift.x, s.b.y + shift.y), c.b, 3)) { s.q.x += shift.x; s.q.y += shift.y; } }
      if (!near(s.a, c.a, .01) || !near(s.b, c.b, .01) || s.col !== c.col || s.bead !== c.bead || s.hand?.show !== c.hand?.show) dirty = true;
      Object.assign(s, { a: c.a, b: c.b, col: c.col, kind: c.kind, bead: c.bead, held: c.held, inside: c.inside, hand: c.hand });
      // its other end is on its way from above the first one to its own socket
      if (s.come) {
        const m = s.come; if (m.wait > 0) { m.wait -= dt; s.show = -dt / .14; } else m.t = Math.min(1, m.t + dt / COME);
        const t = m.t * m.t * (3 - 2 * m.t), up = 90 * (1 - t) * t * 2; s.b = V(c.a.x + (c.b.x - c.a.x) * t, c.a.y + 34 * (1 - t) + (c.b.y - c.a.y) * t - up); dirty = true;
        if (!m.t) { const [, p, q] = bend(s.a, s.b); s.p = V(p.x, p.y); s.q = V(q.x, q.y); }
        if (m.t >= 1) { s.come = null; s.b = c.b; s.vq.y += 60; api.landed?.(c.b.x); }
      }
      if (swing(s, dt, stiff)) dirty = true;
      if (s.show < 1) { s.show = stiff ? 1 : Math.min(1, s.show + dt / .14); dirty = true; }
      // its level a moment ago, piece by piece further along
      s.wait += dt * 1000; if (s.wait > FLOW * PAST) s.wait = 0;
      while (s.wait >= FLOW) { s.wait -= FLOW; s.past.copyWithin(1, 0); s.past[0] = c.lv; }
      s.past[0] = c.lv; s.loud = 0; for (const v of s.past) if (v > s.loud) s.loud = v;
      if (s.loud > .004) dirty = true; else if (s.lit) dirty = true;
      s.lit = s.loud > .004;
    }
    for (const [k, s] of freed) if (!stiff && s.kind !== 'audio row' && falls.length < 24) falls.push(Object.assign(s, { age: 0, vb: V(0, 60), past: new Float32Array(PAST + 1), held: k === 'hand', bead: null, hand: null }));
    for (const s of falls) { s.age += dt; s.vb.y += 2600 * dt; s.b = V(s.b.x + s.vb.x * dt, s.b.y + s.vb.y * dt); swing(s, dt); s.show = Math.max(0, 1 - s.age / FALL) ** .7; dirty = true; }
    falls = falls.filter(s => s.age < FALL);
  }

  // ---------- drawing ----------
  let W = 0, H = 0, D = 1, lampSeen = '', camSeen = '';
  function fit() {
    const d = Math.min(2, devicePixelRatio || 1); if (W === innerWidth && H === innerHeight && D === d) return;
    [W, H, D] = [innerWidth, innerHeight, d]; el.width = Math.round(W * D); el.height = Math.round(H * D); dirty = true;
  }
  // only this part of the window: [left, top, right, bottom]
  const only = ([l, t, r, b]) => { const y = Math.max(0, H - b); gl.scissor(Math.round(l * D), Math.round(y * D), Math.max(0, Math.round((r - l) * D)), Math.max(0, Math.round((H - t - y) * D))); };
  const runs = new Float32Array(SPARKS * 2);
  // cam as in pullback.js · lamp = { x, y (px), reach (px), power, c } · solid = what shadows fall on, [x, y, w, h] each · clip = where the rack shows · sparks = [{ key, run, ring, loud, lands }]
  function draw({ list, dt, cam, lamp, solid, clip, top, shift, sparks }) {
    fit();
    move(list, Math.min(.05, dt / 1000), calm.matches || !!cam, shift);
    const L = lamp && [Math.round(lamp.x), Math.round(lamp.y), Math.round(lamp.power * 40), ...lamp.c.map(v => Math.round(v * 20))].join(), C = cam ? [cam.x, cam.y, cam.k].join() : '';
    if (L !== lampSeen || C !== camSeen) { lampSeen = L; camSeen = C; dirty = true; }
    if (sparks.length) dirty = true;
    if (!dirty || !alive) return false;
    dirty = false;
    const view = cam ? [cam.x, cam.y, cam.k] : [0, 0, 1], size = [W, H], px = 1 / (D * view[2]), all = [0, cam ? 0 : top, W, H], rack = [clip[0], Math.max(top, clip[1]), clip[2], clip[3]];
    gl.viewport(0, 0, el.width, el.height); gl.stencilMask(255); gl.scissor(0, 0, el.width, el.height); gl.clearColor(0, 0, 0, 0); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    const cords = [...was.values(), ...falls];
    if (!cords.length) return true;
    for (const name in SHADERS) use(name, { size, cam: view, px, turn: [1, 0] });
    use('tube', { lamp: lamp ? [lamp.x, lamp.y, lamp.reach, lamp.power] : [0, 0, 1, 0], lampc: lamp?.c ?? [0, 0, 0] });
    // where there is something for a shadow to fall on
    only(all); from(square); gl.colorMask(false, false, false, false); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    use('dot', { what: 4, turn: [1, 0] });
    for (const [x, y, w, h] of solid) { use('dot', { box: [x + w / 2, y + h / 2, Math.max(0, w / 2 - 2), Math.max(0, h / 2 - 2)] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.colorMask(true, true, true, true); gl.stencilMask(0);
    const tube = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, (STEPS + 1) * 2), scale = view[2];
    for (const s of cords) {
      const x0 = Math.min(s.a.x, s.b.x, s.p.x, s.q.x) - 30, x1 = Math.max(s.a.x, s.b.x, s.p.x, s.q.x) + 30, y0 = Math.min(s.a.y, s.b.y, s.p.y, s.q.y) - 30, y1 = Math.max(s.a.y, s.b.y, s.p.y, s.q.y) + 30;
      s.seen = (x1 * scale + view[0] > 0) && (x0 * scale + view[0] < W) && (y1 * scale + view[1] > all[1]) && (y0 * scale + view[1] < H); if (!s.seen) continue;
      only(s.inside && !cam ? rack : all); measure(s);
      const [r, kind, much] = LOOK[s.kind], col = toRgb(s.col), show = much * s.show, total = s.len[16], own = { ab: [s.a.x, s.a.y, s.b.x, s.b.y], pq: [s.p.x, s.p.y, s.q.x, s.q.y], len: s.len, r, kind, col, show, total, flow: s.past, drift: 1 - s.wait / FLOW };
      s.own = own; from(strip);
      gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 1, 255); use('shade', { ...own, wide: r + 9, off: [12, 15] }); tube(); gl.disable(gl.STENCIL_TEST);
      use('tube', { ...own, wide: r + 3, off: [0, 0] }); tube();
      from(square);
      if (s.kind === 'wire') {      // steel at a socket, a hand at a button
        if (s.hand && hands) { hands.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.activeTexture(gl.TEXTURE0); const { k } = s.hand; use('hand', { box: [s.hand.x, s.hand.y, HAND.size[0] * k, HAND.size[1] * k], tip: HAND.tip.map(v => v * k), turn: [Math.cos(s.hand.turn), Math.sin(s.hand.turn)], on: s.past[PAST], show: show * s.hand.show, col }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        continue;
      }
      const cap = s.kind === 'knobs' ? 4.4 : 5.8;
      use('dot', { what: 0, r: cap, col, show, turn: [1, 0], box: [s.a.x, s.a.y, 8, 8] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (s.held) { const e = at(s, .94), d = Math.hypot(s.b.x - e.x, s.b.y - e.y) || 1, turn = [(s.b.x - e.x) / d, (s.b.y - e.y) / d]; use('dot', { what: 1, turn, box: [s.b.x - turn[0] * 4, s.b.y - turn[1] * 4, 33, 33] }); }
      else use('dot', { what: 0, r: cap, box: [s.b.x, s.b.y, 8, 8] });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    // light last, on top of all of them
    for (const [key, s] of was) {
      if (!s.seen) continue;
      const mine = sparks.filter(k => k.key === key); if (!mine.length && !s.lit && s.bead == null) continue;
      only(s.inside && !cam ? rack : all);
      runs.fill(0); mine.filter(k => k.run >= 0 && k.run <= 1).slice(-SPARKS).forEach((k, i) => runs.set([k.run * s.len[16], .35 + .65 * k.loud], i * 2));
      if (s.lit || runs[1]) { from(strip); use('glow', { ...s.own, wide: 18, off: [0, 0], run: runs }); tube(); }
      from(square);
      for (const k of mine) if (k.ring >= 0 && k.ring <= 1) { const e = k.lands ? s.b : s.a, R = calm.matches ? 9 : 6 + k.ring * (10 + 12 * k.loud); use('dot', { what: 2, r: R, col: toRgb(s.col), turn: [1, 0], show: (1 - k.ring) ** 2 * (.45 + .55 * k.loud) * s.own.show, box: [e.x, e.y, R + 12, R + 12] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      if (s.bead != null) { const e = at(s, s.bead); use('dot', { what: 3, r: 4, col: toRgb(s.col), turn: [1, 0], show: s.own.show, box: [e.x, e.y, 17, 17] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    }
    return true;
  }
  // the cables that show up now fall into place one after another; plugged(x) as each one gets there
  function arrive(plugged) { api.landed = plugged; comes = performance.now() + 400; was.clear(); falls = []; dirty = true; }
  const api = { el, draw, nudge, arrive, landed: null, clear() { was.clear(); falls = []; dirty = true; }, again() { dirty = true; }, get alive() { return alive; }, cords: was };
  return api;
}
