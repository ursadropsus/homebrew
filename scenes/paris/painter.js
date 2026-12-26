// PARIS, the painting: takes a step of life.js and makes a picture of it, in a texture of its own.
//   1. some spots of the street are painted again, from another of its three paintings
//   2. the people, carriages and leaves are laid into it, far ones first: hidden by lamp posts and trees, lit by the shops and the gas lamps
//   3. all of it goes through one brush, together, so that nobody looks cut out: small strokes everywhere, broad ones where the eye shouldn't rest
//      (a painter's depth of field), the air between, and light that spills over what stands before it
// That is spread over two pictures of the scene, so that a slower computer has no long one twelve times a second.
import { PAINT } from '../light.js';
import { projector } from '../project.js';
import { LAMPS } from './life.js';

const W = 2048, H = 1296, SIZES = [['L', 1], ['M', .45], ['S', .2]], WHO = ['0', '1', '2', '3', '4', 'c'], COACH = 5;
export const files = Object.fromEntries([...[0, 1, 2].map(i => 'plate' + i), 'depth', 'flow', 'cover', ...WHO.flatMap(w => SIZES.map(([l]) => `sheet-${w}${l}`))].map(n => [n, n + '.webp']));
// how the figures lie on their sheets (paint/figure.py): 8 poses across, seen from these sides down (the others are mirrored), a metre in px, where the feet are
const SIDES = { person: [0, 45, 90, 135, 180], coach: [0, 20, 180, 200] }, METRE = { person: 120, coach: 130 }, FEET = { person: [300, 135, 60], coach: [348, 156, 70] };

const HEAD = '#version 300 es\nprecision highp float;\n';
const BOX_V = `${HEAD}in vec2 p; out vec2 q, P; uniform vec4 box; void main() { q = p; P = box.xy + p * box.zw; gl_Position = vec4(P / vec2(${W}., ${H}.) * 2. - 1., 0, 1); }`;
const SIZE = `const vec2 size = vec2(${W}., ${H}.);\n`;
const TOUCH_F = `${HEAD}${SIZE}in vec2 q, P; out vec4 o; uniform sampler2D pic; uniform float soft; void main() { float r = length(q - .5); o = vec4(texture(pic, P / size).rgb, 1) * mix(1., smoothstep(.5, .22, r), soft); }`;
// the street, and how far away every bit of it is
const BASE_F = `${HEAD}in vec2 q, P; layout(location = 0) out vec4 o; layout(location = 1) out vec4 d; uniform sampler2D pic, depth; void main() { o = vec4(texture(pic, q).rgb, 1); d = vec4(texture(depth, q).r, 0, 0, 1); }`;
const FIGURE_F = `${HEAD}${SIZE}in vec2 q, P; layout(location = 0) out vec4 o; layout(location = 1) out vec4 d; uniform sampler2D pic, cover; uniform vec4 cell; uniform vec3 dye; uniform vec2 warm, thin; uniform float flip, far, metres, foot, baked;
float open(vec2 s) { return step(far, texture(cover, (P + s) / size).r + .002); }
float body(vec2 u) { return texture(pic, cell.xy + clamp(u, .01, .99) * cell.zw).a; }
void main() { vec2 u = vec2(mix(q.x, 1. - q.x, flip), q.y); vec4 k = texture(pic, cell.xy + u * cell.zw); float full = k.a;
  k.a *= (open(vec2(0)) * 2. + open(vec2(1.5, 0)) + open(vec2(-1.5, 0))) * .25; if (k.a < .004) discard;
  const vec3 mist = vec3(.60, .51, .55), fire = vec3(1., .62, .27); float wet = step(foot, q.y);
  vec3 c = (k.rgb - mist * baked) / (1. - baked) * dye;                                          // the mist they were painted with, off again
  float lean = abs(warm.y); vec2 to = vec2(sign(warm.y) * mix(1., -1., flip) * thin.x, -thin.y);      // the side the light comes from has a warm edge
  float rim = max(0., full - body(u + to)) + .6 * max(0., full - body(u + to * 2.2)), across = .5 + sign(warm.y) * (q.x - .5) * 1.6;
  c += (1. - .55 * wet) * warm.x * fire * (rim * .46 * (.35 + lean) + (c + .02) * .50 * clamp(across, 0., 1.) * lean);
  c = mix(c, mix(vec3(dot(c, vec3(.3, .59, .11))), c, .80) * vec3(.88, .88, 1.02), .8 - warm.x * .3);
  c = mix(c, mix(mist, vec3(.80, .60, .47), warm.x * .45), (1. - exp(-max(metres - 9., 0.) / 85.)) * .60);
  o = vec4(clamp(c, 0., 1.), 1) * k.a; d = vec4(far, 1. - wet, 0, 1) * k.a; }`;
const DOT_F = `${HEAD}in vec2 q, P; out vec4 o; uniform vec4 ink; void main() { o = vec4(ink.rgb, 1) * ink.a * smoothstep(1., .15, length(q * 2. - 1.)); }`;
const LAST_V = `${HEAD}in vec2 p; out vec2 q; void main() { q = p; gl_Position = vec4(p * 2. - 1., 0, 1); }`;
const LAST_F = `${HEAD}${SIZE}in vec2 q; out vec4 o; uniform sampler2D pic, data, flow; uniform vec4 lamps[8]; uniform float turn;
${PAINT}
vec3 three(vec2 p) { vec3 a = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); a += dot(a, a.yxz + 33.33); return fract((a.xxy + a.yzz) * a.zyx); }
float line(float x, float s) { float i = floor(x), f = fract(x); return mix(three(vec2(i, s)).x, three(vec2(i + 1., s)).x, f * f * (3. - 2. * f)); }
// a stroke takes its colour from what lies under its middle, and runs as things run there → its colour, how thick the paint is
vec4 stroke(vec2 P, float cell, float seed, float lod) { vec2 g = floor(P / cell); float best = -1., h = .5; vec3 c = textureLod(pic, P / size, 1.).rgb;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 id = g + vec2(i, j); vec3 r = three(id + seed); vec2 at = (id + .15 + .7 * r.xy) * cell; if (r.z < best) continue;
    vec2 f = textureLod(flow, at / size, 0.).rg * 2. - 1.; f = mix(f, vec2(-1., .15), step(.5, textureLod(data, at / size, 1.).g)); float a = .5 * atan(f.y, f.x) + (r.x - .5) * .5, ca = cos(a), sa = sin(a);
    vec2 d = P - at; float bend = (r.y - .5) * .5, u = (d.x * ca + d.y * sa) / (cell * 1.22), v = (d.y * ca - d.x * sa) / (cell * .60) + bend * (u * u - .3);
    float b = line(v * 6. + 40., r.x * 91.) * .6 + line(v * 13. + 90., r.y * 57.) * .4; if (abs(v) > .92 + .1 * b || u < -.98 + .2 * b || u > 1.02 - .45 * b) continue;
    best = r.z; c = textureLod(pic, at / size, lod).rgb * (.955 + .09 * b) + (r.xyz - .5) * .022; h = b * (1. - .3 * u) + .35 * smoothstep(.6, .9, abs(v)); }
  return vec4(c, h); }
vec3 soft(vec2 q, float l) { vec2 e = exp2(l) * .5 / size; return (textureLod(pic, q + e, l).rgb + textureLod(pic, q - e, l).rgb + textureLod(pic, q + vec2(e.x, -e.y), l).rgb + textureLod(pic, q + vec2(-e.x, e.y), l).rgb) * .25; }
void main() { vec2 P = q * size, w = vec2(q.x, (P.y - 72.) / 1152.);                         // w: in the part of the picture a window shows
  vec3 c = textureLod(pic, q, 0.).rgb; vec4 D = textureLod(data, q, 2.); float m = 5. * exp2(D.r * 7.), h = .5, who = D.g, sky = step(480., m);
  float back = smoothstep(38., 130., m) * (1. - sky), edge = max(smoothstep(10.5, 7.5, m), .9 * smoothstep(.50, .92, length((w - vec2(.5, .60)) * vec2(1., 1.1))));
  { vec4 f = stroke(P, 7.5, 3., 1.1); float k = mix(.40, .56, who); c = mix(c, f.rgb, k); h = mix(h, f.a, k); }
  if (back > .02) { vec4 f = stroke(P, 10., 17., 1.9); float k = back * .62; c = mix(c, f.rgb, k); h = mix(h, f.a, k); }
  if (edge > .02) { vec4 f = stroke(P, 19., 29., 2.7); float k = smoothstep(0., .9, edge) * .80 * (1. - .35 * who); c = mix(c, f.rgb, k); h = mix(h, f.a, k); }
  // the longer the music goes on, the more of its harmony is in the sky, and in the wet road under it
  float lift = smoothstep(.05, .8, mood.y) * (.4 + .6 * mood.x); if (lift > .01) { vec3 b = dabs(P / vec2(78., 30.), vec2(1., .12), 5.), hue = tone(mood.zw); float where = max(sky, .55 * smoothstep(.66, .80, w.y) * smoothstep(.42, .10, abs(w.x - .5)));
    c = mix(c, c * (.62 + .85 * hue) + hue * .05, where * lift * b.x * step(.35, b.z) * (.40 + .35 * (b.y < .5 ? music.x : music.y))); }
  // the air between here and there, in the colour of the sky at the end of the street
  float low = exp(-pow((w.y - .60) / .19, 2.)); vec3 haze = mix(vec3(.72, .53, .55), vec3(.90, .62, .42), smoothstep(.60, .70, w.y) * .5); c = mix(c, haze, low * (1. - exp(-max(m - 14., 0.) / 120.)) * .42 * (1. - sky));
  vec3 g = soft(q, 4.) * .45 + soft(q, 5.2) * .35 + soft(q, 6.4) * .20; g = max(g - .30, 0.) * vec3(1.15, .92, .62); c = 1. - (1. - c) * (1. - clamp(g * .46, 0., 1.));
  float bright = .75 * (1. + .22 * music.x + .30 * music.w);
  for (int i = 0; i < 8; i++) { vec4 l = lamps[i]; if (l.z <= 0.) continue; float r = length(P - l.xy) / l.z; c += vec3(1., .60, .27) * l.w * bright * (exp(-r * r * 9.) * .26 + exp(-r * 3.2) * .11); }
  // the last of the rain: a few thin strokes, others on every step
  for (int i = 0; i < 2; i++) { float s = float(i); vec2 R = vec2(P.x + P.y * (.13 + .03 * s), P.y) / vec2(38. - 12. * s, 170. - 60. * s) + turn * vec2(7.31, 3.77), n = floor(R); vec3 r = three(n + s * 50.); vec2 f = fract(R) - vec2(.2 + .6 * r.x, .5);
    c += vec3(.80, .78, .90) * step(.90, r.z) * smoothstep(.034, .0, abs(f.x)) * smoothstep(.45, .1, abs(f.y)) * (.085 - .035 * s); }
  // one light over the paint, one range of colours
  c *= 1. + clamp(dFdx(h) - dFdy(h), -.35, .35) * -.10; float y = dot(c, vec3(.3, .59, .11)); vec3 k = mix(vec3(y), c, .90); k += vec3(.008, -.004, .034) * (1. - smoothstep(0., .45, y)) + vec3(.035, .012, -.045) * smoothstep(.45, .95, y);
  k = mix(k, k * k * (3. - 2. * k), .38); k *= 1. - .34 * smoothstep(.45, 1.05, length((w - vec2(.5, .58)) * vec2(1., 1.05))); o = vec4(clamp(k, 0., 1.), 1); }`;
export const SHADERS = { touch: [BOX_V, TOUCH_F], base: [BOX_V, BASE_F], figure: [BOX_V, FIGURE_F], dot: [BOX_V, DOT_F], last: [LAST_V, LAST_F] };

const enc = d => Math.min(1, Math.max(0, Math.log2(Math.max(d, 5) / 5) / 7));      // how far away, as a brightness (paint/maps.py)

// pics: { name: ImageBitmap } as in files; they can be thrown away afterwards
export function createPainter(gl, pics, place) {
  const at = projector(place), { x: cx = 0, height, pitch, lens } = place.camera;
  const spot = (x, y, z) => { const [u, v] = at(x - cx, y, z); return [u * W, v * H, lens / 36 * W / (y * Math.cos(pitch) + (z - height) * Math.sin(pitch))]; };
  const make = ([v, f]) => {
    const p = gl.createProgram(), u = {};
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) ?? 0; i < n; i++) { const { name, type } = gl.getActiveUniform(p, i); u[name.replace('[0]', '')] = [gl.getUniformLocation(p, name), type]; }
    return { p, u };
  };
  const { touch, base, figure, dot, last } = Object.fromEntries(Object.entries(SHADERS).map(([k, s]) => [k, make(s)]));
  const set = (prog, o) => { gl.useProgram(prog.p); for (const k in o) { const u = prog.u[k], v = o[k]; if (!u) continue; if (u[1] === gl.SAMPLER_2D) gl.uniform1i(u[0], v); else if (u[1] === gl.FLOAT) gl.uniform1f(u[0], v); else gl[{ [gl.FLOAT_VEC2]: 'uniform2fv', [gl.FLOAT_VEC3]: 'uniform3fv', [gl.FLOAT_VEC4]: 'uniform4fv' }[u[1]]](u[0], v); } };
  const U = 1, bind = (i, t) => { gl.activeTexture(gl.TEXTURE0 + U + i); gl.bindTexture(gl.TEXTURE_2D, t); }, quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);      // unit 0 is the scene's
  // im: a picture; else an empty one of the painting's size, `mips` = with smaller versions of itself
  const tex = (im, { near = false, mips = false } = {}) => {
    const t = gl.createTexture(), mag = near ? gl.NEAREST : gl.LINEAR; bind(0, t);
    if (im) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); else gl.texStorage2D(gl.TEXTURE_2D, mips ? 9 : 1, gl.RGBA8, W, H);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : mag]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const onto = (...ts) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); ts.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); return f; };
  const sheets = WHO.map(w => SIZES.map(([l]) => { const im = pics[`sheet-${w}${l}`]; return { t: tex(im), w: im.width, h: im.height }; }));
  const plates = [0, 1, 2].map(i => tex(pics['plate' + i])), depth = tex(pics.depth), flow = tex(pics.flow), cover = tex(pics.cover, { near: true });
  const street = tex(), pic = tex(null, { mips: true }), data = tex(null, { mips: true }), out = [tex(), tex()], toStreet = onto(street), toPic = onto(pic, data), toOut = out.map(t => onto(t));
  const shape = gl.createVertexArray(), corners = gl.createBuffer(); gl.bindVertexArray(shape); gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const BOTH = [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1], ONE = [gl.COLOR_ATTACHMENT0, gl.NONE];
  gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, toStreet); bind(0, plates[1]); set(touch, { box: [0, 0, W, H], pic: U, soft: 0 }); quad();
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null);
  let shown = 0, done = null, doing = null, touched = 0;

  function lay(o) {
    const k = o.who === COACH ? 'coach' : 'person', [x, y, m0] = spot(o.x, o.y, Math.abs(o.x) > 8.5 ? .15 : 0), m = m0 * o.size, px = METRE[k], lev = m > px * .66 ? 0 : m > px * .3 ? 1 : 2, { t, w, h } = sheets[o.who][lev], sides = SIDES[k];
    // the side we see of them, out of those that are painted
    const rel = (Math.atan2(o.dx, -o.dy) - Math.atan2(-o.x + cx, o.y)) * 180 / Math.PI; let best = 999, row = 0, flip = 0;
    sides.forEach((q, i) => { for (const f of [0, 1]) { const d = Math.abs(((rel - (f ? -q : q)) % 360 + 540) % 360 - 180); if (d < best - .01) { best = d; row = i; flip = f; } } });
    const f = SIZES[lev][1], cw = w / 8, ch = h / sides.length, s = m / (px * f), foot = FEET[k][lev];
    // what lights them: the shop windows on their side, and the gas lamps near them
    let lamp = 0, from = 0; for (const [X, Y] of LAMPS) { const near = 1 / (1 + ((X - o.x) ** 2 + (Y - o.y) ** 2) / 9); lamp += near; from += near * Math.sign(spot(X, Y, 0)[0] - x); }
    const shop = Math.min(1, Math.max(0, (Math.abs(o.x) - 5) / 7)), side = shop * 1.2 * Math.sign(o.x) + from;
    bind(0, t); set(figure, { box: [x - cw / 2 * s, y - foot * s, cw * s, ch * s], cell: [o.pose / 8, row / sides.length, 1 / 8, 1 / sides.length], flip, far: enc(o.y), metres: o.y, foot: foot / ch, baked: [0, .12, .30][lev], dye: o.dye,
      warm: [Math.min(1.4, shop * .8 + lamp), Math.max(-1, Math.min(1, side))], thin: [5 / cw * Math.max(.5, f), 3 / ch] }); quad();
  }
  function compose(s) {
    gl.viewport(0, 0, W, H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (s.n > touched) { touched = s.n; gl.bindFramebuffer(gl.FRAMEBUFFER, toStreet); for (const [x, y, w, h, v] of s.touches) { bind(0, plates[v]); set(touch, { box: [x - w / 2, y - h / 2, w, h], pic: U, soft: 1 }); quad(); } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, toPic); gl.drawBuffers(BOTH); gl.disable(gl.BLEND);
    bind(0, street); bind(1, depth); set(base, { box: [0, 0, W, H], pic: U, depth: U + 1 }); quad(); gl.enable(gl.BLEND);
    gl.drawBuffers(ONE); for (const o of s.about) { const [x, y, m] = spot(o.x, o.y, Math.abs(o.x) > 8.5 ? .15 : 0), k = o.who === COACH, w = m * (k ? 1.7 : .62), h = m * (k ? .42 : .15); set(dot, { box: [x - w, y - h, w * 2, h * 2], ink: [.07, .045, .12, .62] }); quad(); }
    gl.drawBuffers(BOTH); bind(1, cover); set(figure, { pic: U, cover: U + 1 }); for (const o of s.about) lay(o);
    gl.drawBuffers(ONE); for (const l of s.leaves) { const [x, y, m] = spot(l.x, l.y, l.z), w = m * .09, h = m * l.flat; set(dot, { box: [x - w, y - h, w * 2, h * 2], ink: [...l.c, 1] }); quad(); }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); bind(0, pic); gl.generateMipmap(gl.TEXTURE_2D); bind(1, data); gl.generateMipmap(gl.TEXTURE_2D);
  }
  function brush(s, part, music, mood) {
    const lamps = new Float32Array(32); s.lamps.slice(0, 8).forEach((l, i) => lamps.set(l, i * 4));
    gl.bindFramebuffer(gl.FRAMEBUFFER, toOut[1 - shown]); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, part ? H / 2 : 0, W, H / 2);
    bind(0, pic); bind(1, data); bind(2, flow); set(last, { pic: U, data: U + 1, flow: U + 2, lamps, turn: s.n % 512, music, mood }); quad(); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  return {
    // once per picture of the scene. all: finish it now (the first one, and when nothing moves). → values for the look's shader; unit = where its texture is
    draw({ street: s }, unit, { music, mood }, all) {
      gl.bindVertexArray(shape);
      if (!doing && s !== done) { doing = { s, music, mood }; compose(s); brush(s, 0, music, mood); if (all || !done) { brush(s, 1, music, mood); shown = 1 - shown; done = s; doing = null; } }
      else if (doing) { brush(doing.s, 1, doing.music, doing.mood); shown = 1 - shown; done = doing.s; doing = null; }
      gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, out[shown]);
      return { painting: unit };
    },
  };
}
