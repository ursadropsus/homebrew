// THE MODEL HOUSE as seen: the pictures from make.py are light, added up here as bright as each one is right now (the far lamp, the hearth,
// what is let out when the roof is off). Flames, the light over the open house and its dust are drawn; the roof and the two caps are moved.
const HERE = new URL('./', import.meta.url), PICS = ['main', 'main-fire', 'main-open', 'roof', 'cap'];
const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main() { uv = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0, 1); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D tMain, tFire, tOpen, tRoof, tCap; uniform vec4 gain; uniform float gCap, time, dim, fire, open, lift, tilt, heat, dread, pulse, dust;
uniform vec4 hearth, slots[2], capBox; uniform vec2 eave, caps[2]; uniform vec3 tint, wins; uniform vec2 cam; uniform float rail;
float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return n2(p) * .55 + n2(p * 2.1 + 7.) * .3 + n2(p * 4.3 + 3.) * .15; }
vec3 pic(sampler2D t, vec2 q, float g) { vec3 c = texture(t, q).rgb; return c * c * g; }
void main() {
  vec2 q = (uv - vec2(.5, cam.y)) / cam.x + vec2(.5, .874); float A = 16. / 9.;      // the camera: how large, and how low the bench is
  vec3 warm = mix(vec3(1., .5, .4), vec3(1.), smoothstep(0., .5, heat));
  vec3 c = pic(tMain, q, gain.x) * dim * mix(vec3(1.), vec3(.82, .95, 1.12), dread) + pic(tFire, q, gain.y) * fire * warm + pic(tOpen, q, gain.z) * open * tint;
  for (int k = 0; k < 3; k++) { vec2 a = abs(q - vec2(k == 0 ? .3247 : k == 1 ? .4969 : .6695, .532)); c += pic(tOpen, q, gain.z) * wins[k] * vec3(1., .62, .3) * smoothstep(.029, .027, a.x) * smoothstep(.062, .058, a.y); }      // somebody is up
  // flames in the hearth
  vec2 f = vec2((q.x - hearth.x) / (hearth.z - hearth.x) * 2. - 1., (hearth.w - q.y) / (hearth.w - hearth.y)); f.y -= .2;
  if (abs(f.x) < 1. && f.y > -.1 && f.y < 1. && heat > .01) {
    float tall = .3 + .75 * heat, n = fbm(vec2(f.x * 2.6 + sin(time * .7) * .15, f.y * 1.9 - time * 1.5)), s = 1. - abs(f.x) * 1.35 - f.y / tall + (n - .5) * 1.5 * (.35 + f.y);
    float k = smoothstep(.1, .75, s) * smoothstep(-.1, .03, f.y) * smoothstep(1., .8, f.y); c += (vec3(1., .3, .06) * k + vec3(1., .75, .35) * k * k * k * 1.4) * 1.1 * smoothstep(0., .25, heat) * (.5 + .5 * fire);
  }
  // the light over the open house: rays from between the walls, and dust in them
  if (open > .002 && q.y < eave.y + .02) {
    float up = (eave.y - q.y), wide = .285 + up * .75, x = (q.x - .5) / wide, ray = fbm(vec2(x * 5. + 3., time * .12)) * .8 + fbm(vec2(x * 13., time * .2 + 9.)) * .4;
    float b = smoothstep(1., .35, abs(x)) * exp(-up * 2.6) * smoothstep(-.02, .015, up); c += tint * vec3(1., .86, .64) * b * ray * open * .42;
    vec2 g = vec2(q.x * A, q.y) * 46. + vec2(sin(time * .13) * 1.5, time * .55), i = floor(g); float r = h1(i), tw = .5 + .5 * sin(time * (.6 + r) + r * 40.);
    c += tint * vec3(1., .9, .7) * smoothstep(.09, .0, length(fract(g) - .5 - (vec2(r, h1(i + 9.)) - .5) * .7)) * step(.86, r) * tw * b * open * dust * 1.6;
  }
  // the roof, wherever it is now
  vec2 e = vec2(.5, eave.y), rq = q - vec2(0, -lift); float a = tilt; rq = e + mat2(cos(a), -sin(a) / A, sin(a) * A, cos(a)) * (rq - e);
  if (rq.y > 0. && rq.y < eave.y + .02) { vec4 r = texture(tRoof, rq); vec3 l = r.rgb * r.rgb * gain.w * dim * 1.5 * mix(vec3(1.), vec3(.82, .95, 1.12), dread); float under = smoothstep(eave.y - .035, eave.y + .004, rq.y); l += tint * vec3(1., .75, .45) * open * (under * .5 + .012) * r.a; c = mix(c, l, r.a); }
  // how far dread has really come: a thread of light in its slot. Then the caps
  if (rail > .01) for (int k = 0; k < 2; k++) { vec4 s = slots[k]; if (s.w > 0.) { float x = (q.x - s.x) / (s.z - s.x); c += vec3(1., .3, .1) * smoothstep(.0022, .0004, abs(q.y - s.y)) * step(0., x) * smoothstep(s.w + .004, s.w, x) * (.12 + .25 * s.w + .15 * pulse); }
    vec2 b = (q - caps[k] - capBox.xy) / capBox.zw; if (b.x > 0. && b.x < 1. && b.y > 0. && b.y < 1.) { vec4 t = texture(tCap, b); c = mix(c, t.rgb * t.rgb * gCap * (dim * vec3(1.) + open * .5 * tint + fire * .08 * vec3(1., .5, .2)), t.a); } }
  // the room leans in with dread
  float v = length((q - vec2(.5, .58)) * vec2(1.05, 1.)); c *= 1. - smoothstep(.42 - .14 * dread, .78 - .12 * dread, v) * (.75 + .25 * dread) * (1. - .35 * min(1., open));
  c *= mix(smoothstep(.8875, .866, q.y), 1., rail) * smoothstep(.62, .47, abs(q.x - .5)); vec2 edge = min(uv, 1. - uv); c *= smoothstep(0., .035, edge.x) * smoothstep(0., .03, uv.y);
  c *= 8.5; c = c * (1. + c * .1) / (1. + c); c = pow(clamp(c, 0., 1.), vec3(1. / 2.1)); c += (h1(uv * 913. + fract(time) * 7.) - .5) * .018; o = vec4(c, 1);
}`;
export class View {
  constructor(canvas) { this.canvas = canvas; this.k = { time: 0, dim: 0, fire: 0, open: 0, lift: 0, tilt: 0, heat: 0, dread: 0, pulse: 0, dust: 1, rail: 1 }; this.caps = [0.5, 0]; this.tint = [1, 1, 1]; this.wins = [0, 0, 0]; this.cam = [1, 0.874]; }
  async load() {
    this.place = await (await fetch(new URL('place.json', HERE))).json(); const g = this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!g) throw new Error('this page needs WebGL 2');
    this.images = await Promise.all(PICS.map(async n => createImageBitmap(await (await fetch(new URL(`${n}.webp`, HERE))).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))); this.setup();
    this.canvas.addEventListener('webglcontextlost', e => e.preventDefault()); this.canvas.addEventListener('webglcontextrestored', () => this.setup());
  }
  setup() { const g = this.gl, prog = this.prog = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(x)); g.attachShader(prog, x); } g.linkProgram(prog); g.useProgram(prog);
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW); const at = g.getAttribLocation(prog, 'p'); g.enableVertexAttribArray(at); g.vertexAttribPointer(at, 2, g.FLOAT, false, 0, 0); this.at = {}; const u = n => (this.at[n] ??= g.getUniformLocation(prog, n)); this.u = u;
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); this.images.forEach((im, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); g.uniform1i(u(['tMain', 'tFire', 'tOpen', 'tRoof', 'tCap'][i]), i); });
    const p = this.place, G = p.gain; g.uniform4f(u('gain'), G.main, G['main-fire'], G['main-open'], G.roof); g.uniform1f(u('gCap'), G.cap); g.uniform4f(u('hearth'), ...p.hearth); g.uniform2f(u('eave'), p.eave[0][0], p.eave[0][1]); g.uniform4f(u('capBox'), ...p.cap.at, ...p.cap.size); }
  size(w, h) { this.canvas.width = w; this.canvas.height = h; }
  // `shown` = how far dread has really come (the thread in its slot)
  draw(shown) { const g = this.gl, { u, place: p, k } = this; if (g.isContextLost()) return; g.viewport(0, 0, this.canvas.width, this.canvas.height); for (const n in k) g.uniform1f(u(n), k[n]); g.uniform3f(u('tint'), ...this.tint); g.uniform3f(u('wins'), ...this.wins); g.uniform2f(u('cam'), ...this.cam);
    ['road', 'dread'].forEach((n, i) => { const [a, b] = p.sliders[n]; g.uniform4f(u(`slots[${i}]`), a[0], a[1], b[0], i ? shown : 0); g.uniform2f(u(`caps[${i}]`), a[0] + (b[0] - a[0]) * this.caps[i], a[1]); }); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
}
