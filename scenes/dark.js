// What a TSALAL MACHINE does to the place behind the rack: while it is silent, the dark that is in the picture already grows. It starts in the shadows and spreads to what is lit;
// lamps and stars go last. In a long silence nothing is left, except that what was shadow has the faintest body now, and moves. Then the light comes back, the brightest first.
// Runs over the picture when it is done, so no scene has to know about it.
// Never a flicker: once the dark has begun to grow it can't shrink again for HOLD seconds, so the light can't come and go more than about twice a second, and a short silence
// only gets a little way (it needs time to grow). Silences in quick succession run together into dusk.
// tell({ c: how closed 0..1, share: how much of all that sounds is gone 0..1, much: the knob }), about 20 times a second.
const HOLD = 0.55, VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0, 1); }`;
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D pic; uniform vec2 size; uniform float dark, t; out vec4 o;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float lum(vec2 q) { return dot(texture(pic, clamp(q, vec2(1), size - 1.) / size).rgb, vec3(.35, .5, .15)); }
void main() {
  vec2 q = gl_FragCoord.xy, r = q / size.y; vec3 c = texture(pic, q / size).rgb; float own = dot(c, vec3(.35, .5, .15)), near = 0., px = size.y / 1000.;
  for (int i = 0; i < 10; i++) { float a = float(i) * 2.4, d = (5. + 4.5 * float(i)) * px; near += lum(q + vec2(cos(a), sin(a)) * d); } near /= 10.;      // how light it is around here, so the edge follows things and not the grain
  float l = mix(near, own, .35), drift = noise(r * 5. + vec2(t * .05, -t * .11)) * .6 + noise(r * 13. + vec2(-t * .09, -t * .17)) * .4;
  float edge = dark * 1.25 * (.72 + .56 * drift) - .10 * (1. - dark), keep = smoothstep(edge - .10, edge + .16, l + .02);
  keep = mix(1., keep, smoothstep(0., .12, dark));
  float deep = smoothstep(.72, 1., dark), body = deep * (1. - smoothstep(.0, .35, near)) * (.25 + .75 * smoothstep(.35, .75, drift));      // the shadows, and that they have a body
  vec3 k = c * keep * (1. - .25 * dark) + vec3(.030, .028, .040) * body;
  o = vec4(k + (hash(q + fract(t) * 61.) - .5) / 200., 1);
}`;
export class Dark {
  level = 0;                                                       // 0 to 1: how far it has grown
  #want = 0; #seen = 0; #lately = 0; #since = -9; #grows = false; #gl = null; #p = null; #u = {}; #tex = null; #size = '';
  tell(m, now) { this.#want = m ? Math.min(1, Math.max(0, m.c * m.share * m.much)) : 0; this.#seen = now; }
  get busy() { return this.level > 0.004; }
  step(now, dt) {
    if (now - this.#seen > 0.5) this.#want = 0;                      // nobody says anything any more
    this.#lately += (this.#want - this.#lately) * (1 - Math.exp(-dt / 0.7)); const w = this.#want * (0.35 + 0.65 * this.#lately);      // a groove with holes in it is dusk, only a long silence is night
    if (w > this.level + 0.02) { if (!this.#grows) { this.#grows = true; this.#since = now; } this.level += (w - this.level) * (1 - Math.exp(-dt / 0.42)); }
    else if (now - this.#since > HOLD) { this.#grows = false; this.level += (w - this.level) * (1 - Math.exp(-dt / 0.5)); if (w === 0 && this.level < 0.004) this.level = 0; }
    return this.level;
  }
  draw(gl, buf, now) {
    if (!this.busy) return;
    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
    if (this.#gl !== gl || !gl.isProgram(this.#p)) {
      this.#gl = gl; this.#tex = gl.createTexture(); this.#size = ''; const p = this.#p = gl.createProgram();
      for (const [k, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); }
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); this.#u = Object.fromEntries(['pic', 'size', 'dark', 't'].map(n => [n, gl.getUniformLocation(p, n)]));
    }
    const u = this.#u; gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, this.#tex);
    if (this.#size !== `${W} ${H}`) { this.#size = `${W} ${H}`; gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, W, H, 0); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
    else gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W, H);
    gl.disable(gl.BLEND); gl.useProgram(this.#p); gl.uniform1i(u.pic, 15); gl.uniform2f(u.size, W, H); gl.uniform1f(u.dark, this.level); gl.uniform1f(u.t, now % 1000);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
export { VERT as DARK_V, FRAG as DARK_F };
