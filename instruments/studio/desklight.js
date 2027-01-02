// What shines on the MIXING DESK and the MASTERING DESK (`warm`: in the sun's colours, one body without strips): the light of the place behind it (the fire, the neon, the moon, a flash of lightning), its own two screens, and the hand on it: a lamp at the
// mouse, in which edges, letters and the engraving flare up as it goes by. Once a bar a wave of light runs out from the planet, and a satellite goes round. One small WebGL
// canvas over the slab that only adds light. The light is rendered: make.py -- mixdesk --only lit = the desk under one lamp from the left, the right, below and above, with the
// screens as lamps, and the engraving glowing alone. Every dot takes from these what fits the way to a lamp from there.
const VERT = `#version 300 es
in vec2 a; out vec2 p; uniform vec4 box; void main() { p = box.xy + (a * vec2(.5, -.5) + .5) * box.zw; gl_Position = vec4(a, 0, 1); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform vec4 box; uniform sampler2D left, right, low, high, shown, inlay; uniform vec3 place, lampc, glow; uniform vec4 planet, sat; uniform vec3 wave; uniform vec2 mouse; uniform float time; uniform vec4 sign;
float hash(vec2 q) { return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5); }
void main() {
  vec2 uv = (p - box.xy) / box.zw; vec4 side = vec4(texture(left, uv).r, texture(right, uv).r, texture(high, uv).r, texture(low, uv).r); float line = texture(inlay, uv).r;
  vec2 m = place.xy - p, h = m / (length(m) + 320.); vec3 c = lampc * place.z * dot(side, max(vec4(-h.x, h.x, -h.y, h.y), 0.)) + glow * texture(shown, uv).r;
  m = mouse - p; float r = length(m), near = exp(-r * r / 52000.); h = m / (r + 30.); c += vec3(.8, .92, 1.) * near * .62 * dot(side, max(vec4(-h.x, h.x, -h.y, h.y), 0.));
  // a groove shines where it lies across the light, not along it
  vec2 e = 1.3 / box.zw, n = abs(vec2(texture(inlay, uv + vec2(e.x, 0.)).r + texture(inlay, uv - vec2(e.x, 0.)).r, texture(inlay, uv + vec2(0., e.y)).r + texture(inlay, uv - vec2(0., e.y)).r) - 2. * line) + .001;
  float d = length(p - planet.xy) - planet.z, k = (d - wave.x) / (d < wave.x ? 150. : 26.), run = exp(-k * k) * wave.y, twinkle = .5 + .5 * sin(time * (.5 + hash(floor(p / 15.)) * 1.3) + hash(floor(p / 15.) + 7.) * 6.283);
  c += line * (vec3(.10, .42, .62) * (.03 + wave.z * .07) + vec3(.32, .86, 1.) * run * .2 + vec3(.55, .9, 1.) * near * (.25 + .85 * dot(n / length(n), abs(m) / (r + 1.))) + vec3(.7, .9, 1.) * pow(twinkle, 8.) * .1);
  vec2 v = smoothstep(sign.zw + 14., sign.zw, abs(p - sign.xy)); c += line * v.x * v.y * vec3(.45, .85, 1.) * (.62 + .2 * wave.z);      // the V, written in stars, is part of the name: it always shines
  vec2 s = p - sat.xy; float q = dot(s, s); c += sat.z * (vec3(1.) * exp(-q / 4.) * .7 + vec3(.25, .8, 1.) * exp(-q / 150.) * .28);
  o = vec4(c + (hash(p) - .5) / 255., 0.);
}`;

const warm = s => [['vec3(.10, .42, .62)', 'vec3(.62, .34, .10)'], ['vec3(.32, .86, 1.)', 'vec3(1., .66, .26)'], ['vec3(.55, .9, 1.)', 'vec3(1., .8, .5)'], ['vec3(.7, .9, 1.)', 'vec3(1., .88, .66)'], ['vec3(.25, .8, 1.)', 'vec3(1., .6, .2)'], ['vec3(.8, .92, 1.)', 'vec3(1., .93, .82)']].reduce((t, [a, b]) => t.replaceAll(a, b), s);
export function createDeskLight({ L, url, strips }) {
  const el = document.createElement('canvas'), M = L.margin, W = L.size[0] + M.left + M.right, H = L.size[1] + M.top + M.bottom, gl = el.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
  el.className = 'shine'; el.style.cssText = `left:${-M.left}px;top:${-M.top}px;width:${W}px;height:${H}px`;
  if (!gl) return { el, strips() {}, size() {}, draw() {} };
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, L.warm ? warm(s) : s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; }, P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(P); gl.useProgram(P);
  const U = n => gl.getUniformLocation(P, n); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'a'); gl.linkProgram(P); gl.useProgram(P); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(['box', 'left', 'right', 'low', 'high', 'shown', 'inlay', 'place', 'lampc', 'glow', 'planet', 'sat', 'wave', 'mouse', 'time', 'sign'].map(n => [n, U(n)])), NAMES = ['left', 'right', 'low', 'high', 'screen', 'inlay'];
  gl.uniform4f(at.box, -M.left, -M.top, W, H); const [, vx, vy, vh] = L.names?.[0] ?? [0, -9e3, 0, 1]; gl.uniform4f(at.sign, vx + vh * .6, vy - vh / 2, vh * .75, vh * .6); gl.uniform4f(at.planet, ...L.planet.at, L.planet.r, 0); NAMES.forEach((n, i) => { gl.uniform1i(at[n] ?? at.shown, i); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); });
  const pics = Promise.all(NAMES.map(n => Promise.all((L.warm ? [0] : [0, 1, 2]).map(v => { const i = new Image(); i.src = url(`light-${n}-${v}.webp`); return i.decode().then(() => i); })))).catch(e => (console.error(e), null));
  let count = -1, ready = false; const patch = L.variants[2]?.rect;
  // the slab as it stands: the empty one, with as many strips as there are in use
  async function dress(n) {
    if (n === count) return; count = n; const all = await pics; if (!all || n !== count) return; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    all.forEach(([full, bare, piece], i) => {
      g.drawImage(bare ?? full, 0, 0, W, H); if (bare && n > 8) g.drawImage(piece, patch[0] + M.left, patch[1] + M.top, patch[2] - patch[0], patch[3] - patch[1]);
      if (bare && n) { const x = L.strip.x + M.left, y = strips[0] + M.top, w = n * L.strip.w; g.drawImage(full, x, y, w, strips[1], x, y, w, strips[1]); }
      gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c);
    }); ready = true;
  }
  const lit = { x: 900, y: 400, p: 0, c: [1, 1, 1], g: [0, 0, 0] }, [oa, ob, ot] = L.orbits[0], turn = ot * Math.PI / 180; let wave = 1e5, force = 0, bar = null, around = 0, before = 0, zoom = 1;
  return {
    el, strips: dress, size(k) { zoom = k; const q = Math.min(1, k * (devicePixelRatio || 1)); el.width = Math.round(W * q); el.height = Math.round(H * q); gl.viewport(0, 0, el.width, el.height); },
    // lamp: what the place says (backdrop.lamp) · glow: what colour the screens are now · level 0..1: how loud the music is · at: which bar it is · mouse: px of the slab · still: nothing moves by itself
    draw(now, { lamp, glow, level, at: b, mouse, still }) {
      if (!ready) return; const dt = Math.min(.1, (now - before) / 1000); before = now;
      const k = 1 - Math.exp(-dt * 14), to = (n, v, q = k) => { lit[n] += (v - lit[n]) * q; }; to('p', lamp ? Math.min(1.5, lamp.power) * 2.1 : 0);
      if (lamp) { to('x', (lamp.x - innerWidth / 2) / zoom + L.size[0] / 2); to('y', (lamp.y - innerHeight / 2) / zoom + L.size[1] / 2); lit.c = lit.c.map((v, i) => v + (lamp.c[i] - v) * k); } lit.g = lit.g.map((v, i) => v + (glow[i] - v) * k * .5);
      if (b !== bar && b != null && !still) { if (bar != null && level > .05) { wave = -L.planet.r * .5; force = .35 + .65 * level; } bar = b; } wave += dt * 620; force *= Math.exp(-dt * .55); around += dt * .07;
      const u = around * 6.283, a = oa * Math.cos(u), h = ob * Math.sin(u), sx = L.planet.at[0] + a * Math.cos(turn) - h * Math.sin(turn), sy = L.planet.at[1] - (L.warm ? 0 : 330) + a * Math.sin(turn) + h * Math.cos(turn), hid = covered(sx, sy) || (h < 0 && Math.hypot(sx - L.planet.at[0], sy - L.planet.at[1]) < L.planet.r);
      gl.uniform3f(at.place, lit.x, lit.y, lit.p); gl.uniform3f(at.glow, ...lit.g); gl.uniform3f(at.lampc, ...lit.c); gl.uniform3f(at.wave, wave, force, still ? 0 : level); gl.uniform4f(at.sat, sx, sy, hid || still ? 0 : 1, 0); gl.uniform2f(at.mouse, ...(mouse ?? [-9e3, 0])); gl.uniform1f(at.time, still ? 0 : now / 1000 % 3600); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    get now() { return { ...lit, ready }; },
  };
  function covered(x, y) { if (L.warm) return x < 14 || x > L.size[0] - 14 || y < 484 || y > L.size[1] - 14; const [, top, left, low] = L.plates.side; return x < left || x > L.plates.bus[0] || y < top + 14 || y > low - 18 || (x > L.strip.x && x < L.strip.x + count * L.strip.w); }
}
