// A film thrown on something in a place (campfire cinema): runs in the scene's thread. The page sends pictures (instruments/studio/cinema.js),
// here they are kept as a texture for the look's shader, and as a few colours: the light the film gives to the place and to the rack (light.js).
// Fast strong flashes can trigger seizures: after three in a second the picture may only change slowly, by the same rule as kit/picture.js.
const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main() { uv = p * vec2(.5, .5) + .5; gl_Position = vec4(p, 0, 1); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D pic; uniform float a; void main() { o = vec4(texture(pic, uv).rgb, a); }`;
export const SMALL = [16, 9];                                  // the film once more, tiny: what the page works its colours out of
const W = 512, H = 288;

export class Film {
  constructor() { this.hang = 0; this.goal = 0; this.fall = 0; this.light = 0; this.l = [0, 0, 0]; this.r = [0, 0, 0]; this.to = null; this.next = null; this.blocks = 0; this.flips = []; this.mean = 0; this.way = 0; this.small = null; this.count = 0; }
  get busy() { return this.hang > 0.001 || this.goal > 0; }
  // m: { hang: 1 = let the sheet down, 0 = away } or { pic, small, blocks } = a picture, or { dark: true } = the film stands still, its lamp is out
  tell(m, now) {
    if (m.hang != null) this.goal = m.hang;
    if (m.dark) this.to = null;
    if (!m.pic) return;
    this.next?.pic.close(); this.next = m; this.blocks = m.blocks ?? 0;
    const [w, h] = SMALL, l = [0, 0, 0], r = [0, 0, 0]; let mean = 0;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) for (let k = 0; k < 3; k++) {
      const v = (m.small[i + k] / 255) ** 2, s = (x + .5) / w; l[k] += v * (1 - s) * 2 / (w * h); r[k] += v * s * 2 / (w * h); mean += v * [.3, .59, .11][k] / (w * h); }
    if (Math.abs(mean - this.mean) > .07) { const dir = Math.sign(mean - this.mean); if (dir !== this.way) { this.way = dir; this.flips.push(now); } this.mean = mean; }
    this.to = { l, r }; this.small = m.small; this.count++;
  }
  step(dt, now) {
    this.flips = this.flips.filter(t => now - t < 1);
    this.calm = this.flips.length > 6;
    // the sheet falls open, and swings a little before it hangs
    if (this.goal) { this.fall += (this.goal - this.hang) * 60 * dt; this.fall *= Math.exp(-dt * 7); this.hang = Math.max(0, this.hang + this.fall * dt); } else { this.fall = 0; this.hang = Math.max(0, this.hang - dt * 1.6); }
    const on = this.to && this.hang > .5 ? 1 : 0, k = 1 - Math.exp(-dt / (this.calm ? .8 : .045));
    this.light += (on - this.light) * (1 - Math.exp(-dt * (on ? 5 : 2.2)));
    if (this.to) for (const s of ['l', 'r']) this[s] = this[s].map((v, i) => v + (this.to[s][i] - v) * k);
  }
  // the texture, on unit `at`. Drawn into a frame of its own, so a new picture can come in slowly
  draw(gl, buf, at, dt) {
    if (this.gl !== gl) {
      this.gl = gl; const p = this.p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
      const tex = () => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + at); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
      this.pic = tex(); this.out = tex(); gl.texStorage2D(gl.TEXTURE_2D, 7, gl.RGBA8, W, H); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.out, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.activeTexture(gl.TEXTURE0 + at);
    if (this.next) {
      gl.bindTexture(gl.TEXTURE_2D, this.pic); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.next.pic); this.next.pic.close(); this.next = null;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, W, H); gl.useProgram(this.p);
      gl.uniform1i(gl.getUniformLocation(this.p, 'pic'), at); gl.uniform1f(gl.getUniformLocation(this.p, 'a'), this.calm ? 1 - Math.exp(-.04 / 1.2) : 1);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, this.out); gl.generateMipmap(gl.TEXTURE_2D);
    }
    gl.bindTexture(gl.TEXTURE_2D, this.out);
  }
  // for the look's shader: SCREEN below
  values(at, { x, y, w, h }) { return { film: at, sheet: [x, y, w, h], reel: [this.hang, this.light, this.blocks, this.fall], filmL: this.l, filmR: this.r }; }
}
// what a look's shader needs for it: names, and the cloth itself. sheet = where it hangs in the picture · reel: how far it's down, how bright the film, blocks across (0 = fine), how it swings
export const SCREEN = `
uniform sampler2D film; uniform vec4 sheet, reel; uniform vec3 filmL, filmR;
vec3 filmTone(float x) { return mix(filmL, filmR, clamp(x, 0., 1.)) * reel.y; }
vec3 filmAt(vec2 f, float lod) { if (reel.z > 1.) { vec2 n = vec2(reel.z, reel.z * .5625); f = (floor(f * n) + .5) / n; } vec3 k = textureLod(film, f, lod).rgb; return k * k; }
// a bedsheet pegged to a rope: folds, a weave, the film on it. ambient = the light of the place on white cloth
void bedsheet(inout vec3 c, vec2 q, vec3 ambient) {
  vec2 s = (q - sheet.xy) / sheet.zw; if (s.x < -1.4 || s.x > 1.6 || s.y < -.3 || s.y > 1.3) return;
  float d = px * lens.z / sheet.w, sag = .16 * s.x * (1. - s.x), slack = .014 * abs(sin(s.x * 18.85)), top = sag + slack;      // d: a pixel, in heights of the sheet
  float rope = smoothstep(1.6, .3, abs(s.y - sag + .004 + max(0., -s.x) * .10 + max(0., s.x - 1.) * .5) / d) * step(s.x, 1.13);
  c = mix(c, ambient * .5, rope * .85);
  float low = clamp((s.y - top) / (1. - top), 0., 1.), swing = (sin(t * .83 + s.x * 2.) + .5 * sin(t * 1.7 + s.x * 5.)) * .010 + reel.w * .02;
  s.x += swing * low * low; float side = .006 * sin(s.y * 7. + t * .6);
  float hem = reel.x * (1. + .010 * sin(s.x * 11. + t * .9) * low); vec2 f = vec2(s.x + side, (s.y - top) / (1. - top));
  float a = smoothstep(0., d * 1.5, f.x) * smoothstep(0., d * 1.5, 1. - f.x) * smoothstep(0., d * 1.5, f.y) * smoothstep(0., d * 1.5, hem - f.y); if (a <= 0.) return;
  float w = f.x * 21. + sin(f.x * 6.3 + 1.) * 2.6 + f.y * 1.1 + swing * 40., fold = sin(w) * .55 + sin(w * 2.3 + f.y * 2.4 + 1.) * .3 + sin(f.x * 118. + f.y * 3.) * .15;
  fold *= .35 + .65 * smoothstep(.0, 1., abs(f.y - .45) * 1.7);                             // drawn flat in the middle by its own weight
  float shade_ = 1. + .13 * fold - .10 * smoothstep(.94, 1., f.y), weave = 1. + .10 * (hash(floor(f * vec2(560., 315.))) - .5);
  vec2 m = (f - .5) * 1.045 + .5; m.x += cos(w) * .0022; float in_ = smoothstep(0., .010, min(min(m.x, 1. - m.x), min(m.y, 1. - m.y) * .56));
  vec3 cloth = ambient * shade_ * (1. - .25 * reel.y) + filmAt(m, 0.) * in_ * reel.y * shade_ * 1.15 + filmTone(f.x) * .05;
  float peg = smoothstep(.0045, .0030, abs(abs(fract(s.x * 6. + .5) - .5) / 6.)) * step(f.y, .045); cloth = mix(cloth * weave, ambient * vec3(.55, .32, .16), peg);
  c = mix(c, cloth, a); }
// the beam from the projector at S: how much of the way from S to the sheet lies behind this point, in the colours that go there
vec3 beam(vec2 q, vec2 S) {
  vec2 v = q - S, A = sheet.xy - S, B = A + sheet.zw, k0 = v / A, k1 = v / B, lo = min(k0, k1), hi = max(k0, k1);
  if (A.x * B.x < 0.) { lo.x = hi.x; hi.x = 9.; }                                              // it stands under the sheet, not beside it: to the sides the beam only has a near end
  float a = max(max(lo.x, lo.y), .02), b = min(min(hi.x, hi.y), 1.); if (b <= a || reel.y < .01) return vec3(0);
  float k = (a + b) * .5, dust = .45 + .9 * fbm(vec2(q.x * 16. - t * .10, q.y * 11. + t * .16));
  return filmAt((S + v / k - sheet.xy) / sheet.zw, 4.5) * reel.y * dust * smoothstep(0., .16, b - a) * (.35 + .65 * exp(-k * 2.2)); }
`;
