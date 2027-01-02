// What shines on the MIXING DESK: the light of the place behind it (the fire, the neon, the moon, a flash of lightning), and what its inlay does by itself: once a bar a
// wave of light leaves the planet and runs out over orbits and stars, stars twinkle, a satellite goes round. One small WebGL canvas over the slab that only adds light.
// The light is rendered: make.py -- mixdesk --only lit = the slab under one lamp from the left, the right and below, and the inlay glowing alone; here they get colour and strength.
const VERT = `#version 300 es
in vec2 a; out vec2 p; uniform vec4 box; void main() { p = box.xy + (a * vec2(.5, -.5) + .5) * box.zw; gl_Position = vec4(a, 0, 1); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform vec4 box; uniform sampler2D left, right, low, inlay; uniform vec3 w, lampc; uniform vec4 planet, sat; uniform vec3 wave; uniform vec2 mouse; uniform float time; uniform vec4 under;
float hash(vec2 q) { return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5); }
void main() {
  vec2 uv = (p - box.xy) / box.zw; float l = dot(vec3(texture(left, uv).r, texture(right, uv).r, texture(low, uv).r), w), line = texture(inlay, uv).r;
  vec3 c = lampc * l;
  float d = length(p - planet.xy) - planet.z, k = (d - wave.x) / (d < wave.x ? 150. : 26.), run = exp(-k * k) * wave.y, twinkle = .5 + .5 * sin(time * (.5 + hash(floor(p / 15.)) * 1.3) + hash(floor(p / 15.) + 7.) * 6.283), free = (p.x > under.x && p.x < under.z && p.y > under.y && p.y < under.w) ? 0. : 1.;
  // the hand as a lamp: a groove shines where it lies across the light, not along it
  vec2 e = 1.3 / box.zw, m = mouse - p, h = abs(vec2(texture(inlay, uv + vec2(e.x, 0.)).r + texture(inlay, uv - vec2(e.x, 0.)).r, texture(inlay, uv + vec2(0., e.y)).r + texture(inlay, uv - vec2(0., e.y)).r) - 2. * line) + .001;
  float near = exp(-dot(m, m) / 26000.) * (.3 + .9 * dot(h / length(h), abs(m) / (length(m) + 1.)));
  c += line * (vec3(.10, .42, .62) * (.16 + wave.z * .3) * free + vec3(.32, .86, 1.) * run * mix(.14, .62, free) + vec3(.55, .9, 1.) * near * mix(1., .4, free) + vec3(.7, .9, 1.) * pow(twinkle, 6.) * .2 * free);
  vec2 s = p - sat.xy; float q = dot(s, s); c += sat.z * (vec3(1.) * exp(-q / 5.) * .9 + vec3(.25, .8, 1.) * exp(-q / 190.) * .38);
  o = vec4(c + (hash(p) - .5) / 255., 0.);
}`;

export function createDeskLight({ L, url, strips }) {
  const el = document.createElement('canvas'), M = L.margin, W = L.size[0] + M.left + M.right, H = L.size[1] + M.top + M.bottom, gl = el.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
  el.className = 'shine'; el.style.cssText = `left:${-M.left}px;top:${-M.top}px;width:${W}px;height:${H}px`;
  if (!gl) return { el, strips() {}, size() {}, draw() {} };
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; }, P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(P); gl.useProgram(P);
  const U = n => gl.getUniformLocation(P, n); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'a'); gl.linkProgram(P); gl.useProgram(P); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(['box', 'left', 'right', 'low', 'inlay', 'w', 'lampc', 'planet', 'sat', 'wave', 'mouse', 'time', 'under'].map(n => [n, U(n)])), NAMES = ['left', 'right', 'low', 'inlay'];
  gl.uniform4f(at.box, -M.left, -M.top, W, H); gl.uniform4f(at.planet, ...L.planet.at, L.planet.r, 0); NAMES.forEach((n, i) => { gl.uniform1i(at[n], i); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); });
  const pics = Promise.all(NAMES.map(n => Promise.all([0, 1, 2].map(v => { const i = new Image(); i.src = url(`light-${n}-${v}.webp`); return i.decode().then(() => i); })))).catch(e => (console.error(e), null));
  let count = -1, ready = false; const patch = L.variants[2].rect;
  // the slab as it stands: the empty one, with as many strips as there are in use
  async function dress(n) {
    if (n === count) return; count = n; const all = await pics; if (!all || n !== count) return; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    all.forEach(([full, bare, piece], i) => {
      g.drawImage(bare, 0, 0, W, H); if (n > 8) g.drawImage(piece, patch[0] + M.left, patch[1] + M.top, patch[2] - patch[0], patch[3] - patch[1]);
      if (n) { const x = L.strip.x + M.left, y = strips[0] + M.top, w = n * L.strip.w; g.drawImage(full, x, y, w, strips[1], x, y, w, strips[1]); }
      gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c);
    }); gl.uniform4f(at.under, L.strip.x, strips[0], L.strip.x + n * L.strip.w, strips[0] + strips[1]); ready = true;
  }
  const lit = { l: 0, r: 0, d: 0, c: [1, 1, 1] }, [oa, ob, ot] = L.orbits[0], turn = ot * Math.PI / 180; let wave = 1e5, force = 0, bar = null, around = 0, before = 0;
  return {
    el, strips: dress, size(k) { const q = Math.min(1, k * (devicePixelRatio || 1)); el.width = Math.round(W * q); el.height = Math.round(H * q); gl.viewport(0, 0, el.width, el.height); },
    // lamp: what the place says (backdrop.lamp) · level 0..1: how loud the music is · at: which bar it is · mouse: px of the slab · still: nothing moves by itself
    draw(now, { lamp, level, at: b, mouse, still }) {
      if (!ready) return; const dt = Math.min(.1, (now - before) / 1000); before = now;
      const x = lamp ? clamp(lamp.x / innerWidth) : .5, y = lamp ? clamp(lamp.y / innerHeight) : .5, p = lamp ? Math.min(1.5, lamp.power) : 0, side = smooth(.2, .8, x), low = smooth(.25, .8, y), all = p * 1.5 / (1 + low), k = 1 - Math.exp(-dt * 14);
      for (const [n, v] of [['l', (1 - side) * all], ['r', side * all], ['d', low * all]]) lit[n] += (v - lit[n]) * k; if (lamp) lit.c = lit.c.map((v, i) => v + (lamp.c[i] - v) * k);
      if (b !== bar && b != null && !still) { if (bar != null && level > .05) { wave = -L.planet.r * .5; force = .35 + .65 * level; } bar = b; } wave += dt * 620; force *= Math.exp(-dt * .55); around += dt * .07;
      const u = around * 6.283, a = oa * Math.cos(u), h = ob * Math.sin(u), sx = L.planet.at[0] + a * Math.cos(turn) - h * Math.sin(turn), sy = L.planet.at[1] - 330 + a * Math.sin(turn) + h * Math.cos(turn), hid = covered(sx, sy) || (h < 0 && Math.hypot(sx - L.planet.at[0], sy - L.planet.at[1]) < L.planet.r);
      gl.uniform3f(at.w, lit.l, lit.r, lit.d); gl.uniform3f(at.lampc, ...lit.c); gl.uniform3f(at.wave, wave, force, still ? 0 : level); gl.uniform4f(at.sat, sx, sy, hid || still ? 0 : 1, 0); gl.uniform2f(at.mouse, ...(mouse ?? [-9e3, 0])); gl.uniform1f(at.time, still ? 0 : now / 1000 % 3600); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    get now() { return { ...lit, ready }; },
  };
  function covered(x, y) { return x < 6 || y < 6 || x > L.size[0] - 6 || y > L.size[1] - 6 || (y > strips[0] && y < strips[0] + strips[1] && x > L.strip.x && x < L.strip.x + count * L.strip.w) || Object.values(L.screens).some(([a, b, w, h]) => x > a - 10 && x < a + w + 10 && y > b - 10 && y < b + h + 10) || L.keys.some(q => Math.abs(x - q[2]) < q[4] / 2 + 6 && Math.abs(y - q[3]) < q[5] / 2 + 6); }
}
const clamp = x => Math.min(1, Math.max(0, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
