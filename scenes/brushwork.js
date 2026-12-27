// One brush over the finished picture, for a place that asks for it (`brushwork` in its look): what was rendered, drawn live and lit by the shader becomes one painting.
//   smear   what moves drags its colour behind it, and light longer than anything: sparks and lamps write lines, as on a long exposure. Never when the camera moves, or all of it would swim
//   paint   every place takes the calmest colour near it, looked for along the way things run (an anisotropic Kuwahara filter): flat facets melt together, edges stay
//   light   what is bright glows into what is round it, and bristles leave their lines
// brushwork = { size: of a stroke as a share of the picture's height, smear: 0..1, glow: 0..1, bristle: 0..1 }. It works in the canvas's own px and remembers one picture.
const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0, 1); }`;
const SMEAR = `#version 300 es
precision highp float; uniform sampler2D pic, old; uniform vec2 size; uniform float keep; out vec4 o; const vec3 L = vec3(.3, .55, .15);
void main() { vec2 q = gl_FragCoord.xy / size; vec3 c = texture(pic, q).rgb, h = texture(old, q).rgb; float left = dot(h - c, L);
  float k = keep * mix(.34, .84, smoothstep(.05, .32, left)); o = vec4(max(vec3(0), mix(c, h, k) - .004 * step(.001, left)), 1); }`;
const PAINT = `#version 300 es
precision highp float; uniform sampler2D pic; uniform vec2 size; uniform float R, glow, bristle, t; out vec4 o; const vec3 L = vec3(.3, .55, .15);
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
vec3 at(vec2 q, float lod) { return textureLod(pic, q / size, lod).rgb; }
float lum(vec2 q) { return dot(at(q, 1.), L); }
void main() {
  vec2 q = gl_FragCoord.xy; vec3 T = vec3(0);
  for (int i = 0; i < 5; i++) { vec2 e = q + (i == 4 ? vec2(0) : vec2(i & 1, i >> 1) * 2. - 1.) * R * 1.1; float r = R * .6; vec2 g = vec2(lum(e + vec2(r, 0)) - lum(e - vec2(r, 0)), lum(e + vec2(0, r)) - lum(e - vec2(0, r))); T += vec3(g * g, g.x * g.y); }
  float an = noise(q / size.y * 5.) * 6.283; vec2 idle = vec2(cos(an), sin(an)); T += vec3(idle.y * idle.y, idle.x * idle.x, -idle.x * idle.y) * .0012;      // where nothing runs anywhere the brush has a way of its own
  float d = sqrt((T.x - T.y) * (T.x - T.y) + 4. * T.z * T.z), big = .5 * (T.x + T.y + d), A = d / (T.x + T.y + 1e-6); vec2 n = abs(T.z) > 1e-6 ? normalize(vec2(big - T.y, T.z)) : T.x > T.y ? vec2(1, 0) : vec2(0, 1), way = vec2(-n.y, n.x);
  float a = R * (1. + 1.5 * A), b = R / (1. + .7 * A); vec3 sum = vec3(0), mid = at(q, 0.); float all = 0.;
  for (int s = 0; s < 8; s++) { float w = float(s) * .7854; vec3 m = mid, v = mid * mid; for (int k = 0; k < 4; k++) { float f = w + (float(k & 1) - .5) * .55, r = k < 2 ? .5 : 1.; vec3 c = at(q + (way * cos(f) * a + n * sin(f) * b) * r, .5); m += c; v += c * c; } m /= 5.; v = abs(v / 5. - m * m); float g = 1. / (1. + pow(dot(v, vec3(1)) * 900., 3.)) + 1e-4; sum += m * g; all += g; }
  vec3 c = sum / all; c += (mid - at(q, 1.6)) * .45; float hair = 0.; for (int i = -4; i <= 4; i++) hair += hash(floor((q + way * float(i) * R * .7) / 1.7) + 7.); hair = hair / 9. - .5;
  float l = dot(c, L); c *= 1. + hair * bristle * (.35 + .65 * smoothstep(.02, .4, l));
  vec3 near = at(q, 4.), far = at(q, 6.); c += (near * near * .55 + far * far * .6) * glow * (1. - c);      // screened: it fills up, it never burns out
  c += (hash(q + fract(t) * 61.) - .5) * .022; o = vec4(c, 1);
}`;
export const BRUSHWORK = { smear: [VERT, SMEAR], paint: [VERT, PAINT] };
export class Brushwork {
  #gl = null; #p = null; #tex = []; #fb = []; #size = ''; #turn = 0; #was = null;
  #make(gl) { this.#gl = gl; this.#size = ''; this.#tex = [0, 1, 2].map(() => gl.createTexture()); this.#fb = [1, 2].map(() => gl.createFramebuffer()); this.#p = Object.fromEntries(Object.entries(BRUSHWORK).map(([k, [v, f]]) => { const p = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('brushwork: ' + gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return [k, { p, u: new Proxy({}, { get: (o, n) => (o[n] ??= gl.getUniformLocation(p, n)) }) }]; })); }
  // set: the look's `brushwork`; view: numbers that change when the camera does; still: one picture alone (reduced motion)
  draw(gl, buf, now, set, view, still) {
    const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight; if (this.#gl !== gl || !gl.isProgram(this.#p.paint.p)) this.#make(gl); const [pic, ...both] = this.#tex; gl.activeTexture(gl.TEXTURE15);
    let fresh = still; if (this.#size !== `${W} ${H}`) {
      this.#size = `${W} ${H}`; fresh = true; const levels = Math.floor(Math.log2(Math.max(W, H))) + 1; for (const t of this.#tex) gl.deleteTexture(t); this.#tex = [0, 1, 2].map(i => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, i ? Math.min(levels, 8) : 1, i ? gl.RGBA8 : gl.RGB8, W, H); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, i ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; });
      this.#fb.forEach((f, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.#tex[i + 1], 0); }); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return this.draw(gl, buf, now, set, view, still || 'first');
    }
    const moved = this.#was ? Math.max(...view.map((v, i) => Math.abs(v - this.#was[i]))) * H : 0; this.#was = [...view]; const to = this.#turn = 1 - this.#turn;
    gl.bindTexture(gl.TEXTURE_2D, pic); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W, H); gl.disable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    let { p, u } = this.#p.smear; gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, this.#fb[to]); gl.activeTexture(gl.TEXTURE14); gl.bindTexture(gl.TEXTURE_2D, both[1 - to]); gl.uniform1i(u.pic, 15); gl.uniform1i(u.old, 14); gl.uniform2f(u.size, W, H); gl.uniform1f(u.keep, fresh ? 0 : set.smear / (1 + moved * 1.6)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, both[to]); gl.generateMipmap(gl.TEXTURE_2D); ({ p, u } = this.#p.paint); gl.useProgram(p); gl.uniform1i(u.pic, 14); gl.uniform2f(u.size, W, H); gl.uniform1f(u.R, set.size * H); gl.uniform1f(u.glow, set.glow); gl.uniform1f(u.bristle, set.bristle); gl.uniform1f(u.t, now % 1000); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
