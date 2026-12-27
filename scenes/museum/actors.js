// MUSEUM: the tank and the runner, drawn as solid things into pictures of their own that lie exactly over the hall's (Blender's camera): once as they are, once upside down for the water.
// Their light is worked out here: the same sun, with the shadows that roof, girders and pillars throw; the sky; the flash of the guns; the tank's own lamp.
// The pillars they pass behind are in the same picture as plain boxes nobody sees: whoever is behind one is hidden by it. Stored like the hall's: the root of the light, times how much is covered.
import { maskPicture } from './chorus.js';
import { SIZE, JOINTS } from './action.js';
const HERS = new Set(['hips', 'chest', 'head', 'arm2', 'fore', 'thigh2', 'shin2', 'foot', 'gun']), BRIGHT = 3;                                                   // the brightest light kept, as g_ of the other pictures
const FIG_V = `#version 300 es
in vec4 p; in vec4 n; in vec4 c; uniform mat4 model, view; uniform float mirror; out vec3 W, N, C; out float shine, sky;
void main() { vec4 w = model * vec4(p.xyz * ${(5 / 32000).toFixed(9)} * 32767., 1); W = w.xyz; N = mat3(model) * n.xyz; C = c.rgb * c.rgb; shine = c.a; sky = p.w; if (mirror > .5) w.z = -w.z; gl_Position = view * w; }`;
const FIG_F = `#version 300 es
precision highp float; in vec3 W, N, C; in float shine, sky; out vec4 o;
uniform vec3 eye, sun, gun, lampAt, lampTo, lampC; uniform float day, flash, alarm, hers; uniform vec2 pillars[9]; uniform vec3 roof;            // roof: half the hall's width, how high its walls, one bay
float block(vec2 c, float r) { vec2 d = sun.xy, a = (c - r - W.xy) / d, b = (c + r - W.xy) / d, lo = min(a, b), hi = max(a, b); float t0 = max(lo.x, lo.y), t1 = min(hi.x, hi.y); return step(t1, max(t0, 0.)); }
float sunlit() {
  vec3 q = W + sun * ((roof.y - W.z) / sun.z); float s = smoothstep(-roof.x - .2, -roof.x + .2, q.x) * smoothstep(.36, .46, abs(abs(q.x) - 6.9)); q = W + sun * ((roof.y + 4.6 - W.z) / sun.z);
  s *= smoothstep(.16, .26, abs(mod(q.y - 3. + roof.z * .5, roof.z) - roof.z * .5)); s *= .45 + .55 * smoothstep(.03, .11, abs(mod(q.y + 8.825, 1.65) - .825)); s *= .45 + .55 * smoothstep(.04, .12, abs(mod(q.x + 1.1, 2.2) - 1.1));
  for (int i = 0; i < 9; i++) if (s > .01) s *= block(pillars[i], .62); return s * (.62 + .38 * step(.5, fract(sin(floor(q.x / 2.2 + .5) * 12.9 + floor((q.y + 8.) / 1.65) * 78.2) * 43758.5))); }
void main() {
  if (W.z < .004) discard; vec3 n = normalize(N), v = normalize(eye - W); if (dot(n, v) < 0.) n = -n;
  if (C.r > .9 && C.g > .9) { vec3 l = mix(vec3(.45, .72, 1.), vec3(1., .20, .08), alarm) * 2.6; o = vec4(sqrt(min(l / ${BRIGHT}., 1.)), 1); return; }
  float wet = smoothstep(.55, .0, W.z), rough = 1. - shine; vec3 c = C * (1. - .45 * wet) * (.86 + .28 * fract(sin(dot(floor(W * 9.), vec3(12.9, 78.2, 37.7))) * 43758.5) * step(.2, shine) * step(shine, .27)), h; float g = mix(8., 90., shine * shine + .4 * wet), sp = mix(.05, .5, shine) + .25 * wet;
  float up = .5 + .5 * n.z, open = .25 + .75 * sky; vec3 light = mix(vec3(.030, .040, .044), vec3(.15, .21, .27), up) * open * 1.15 + vec3(.03, .045, .05) * max(0., -n.z) * open;
  float d = max(0., dot(n, sun)), s = d > 0. ? sunlit() * day : 0.; h = normalize(sun + v); light += vec3(.98, 1., 1.) * 1.9 * d * s; vec3 gloss = vec3(1.) * pow(max(0., dot(n, h)), g) * sp * s * 1.6;
  vec3 to = gun - W; float r = dot(to, to); to = normalize(to); light += vec3(1., .58, .26) * flash * mix(9., 26., hers) / (r + 3.) * (max(0., dot(n, to)) + .15); gloss += vec3(1., .6, .3) * flash * pow(max(0., dot(n, normalize(to + v))), g) * sp * 8. / (r + 6.);
  to = W - lampAt; vec3 way = normalize(lampTo - lampAt); float far = length(to), k = dot(to / far, way); light += lampC * smoothstep(.985, .998, k) * max(0., dot(n, -to / far)) * 1.3; 
  // she is small and stands in the shade: a little more sky for her, and a bright outline, or nobody would find her
  light += hers * mix(vec3(.10, .13, .15), vec3(.34, .44, .50), up) * (.4 + .6 * open);
  float edge = pow(1. - max(0., dot(n, v)), mix(4., 2.8, hers)) * open; c = c * light + gloss + vec3(.30, .42, .52) * edge * mix(mix(.12, .55, shine), .75, hers);
  float away = 1. - exp(-.0062 * length(eye - W)); c = c * (1. - away) + mix(vec3(.10, .14, .165), vec3(1., .6, .3), .5 * flash / (1. + flash)) * away * (.8 + .5 * day + flash);
  o = vec4(sqrt(clamp(c / ${BRIGHT}., 0., 1.)), 1); }`;
const BOX_V = `#version 300 es
in vec4 p; uniform vec3 mid, half_; uniform mat4 view; uniform float mirror; void main() { vec3 w = mid + half_ * p.xyz; if (mirror > .5) w.z = -w.z; gl_Position = view * vec4(w, 1); }`;
const BOX_F = `#version 300 es
precision mediump float; out vec4 o; void main() { o = vec4(0); }`;
export const SHADERS = { figure: [FIG_V, FIG_F], box: [BOX_V, BOX_F] };

// ---------- matrices, column by column ----------
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const axes = (x, y, z, at) => Float32Array.of(...x, 0, ...y, 0, ...z, 0, ...at, 1), move = (x, y, z) => axes([1, 0, 0], [0, 1, 0], [0, 0, 1], [x, y, z]), scale = (x, y = x, z = x) => axes([x, 0, 0], [0, y, 0], [0, 0, z], [0, 0, 0]);
const rx = a => axes([1, 0, 0], [0, Math.cos(a), Math.sin(a)], [0, -Math.sin(a), Math.cos(a)], [0, 0, 0]), ry = a => axes([Math.cos(a), 0, -Math.sin(a)], [0, 1, 0], [Math.sin(a), 0, Math.cos(a)], [0, 0, 0]), rz = a => axes([Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1], [0, 0, 0]);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return a.map(v => v / l); };
const on = (m, p) => [0, 1, 2].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
// a limb from a to b, drawn `long` for its length; front = which way its front (-y) looks, thick = how much wider than drawn
function limb(a, b, long, front, thick = 1) { const d = sub(b, a), z = unit(d), f = unit(add(front, z, -dot(front, z))), y = f.map(v => -v), x = cross(y, z), l = len(d) / long; return axes(x.map(v => v * thick), y.map(v => v * thick), z.map(v => v * l), a); }
// something with a middle, an up and a front
const facing = (at, up, front, k = 1) => { const z = unit(up), f = unit(add(front, z, -dot(front, z))), y = f.map(v => -v), x = cross(y, z); return axes(x.map(v => v * k), y.map(v => v * k), z.map(v => v * k), at); };

// where every part is. t = tankNow, h = herNow (action.js) → [[part, matrix]...], where its lamp and its guns are
export function assemble(F, t, h) {
  const list = [], [x, y, z, yaw, pitch, roll, eyeYaw, eyeUp, armYaw, armUp, turnL, turnR] = t, body = [move(x, y, z), rz(yaw), ry(roll), rx(pitch), scale(SIZE)].reduce(mul); list.push(['body', body]);
  const head = [body, move(...F.neck), rz(eyeYaw), rx(-eyeUp)].reduce(mul); list.push(['eye', head]); const guns = [];
  [-1, 1].forEach((s, i) => { const arm = [body, move(s * F.shoulder[0], F.shoulder[1], F.shoulder[2]), rz(armYaw), rx(-armUp)].reduce(mul), b = t[12 + i]; const kicked = mul(arm, move(0, .22 * b, 0)); list.push(['arm', arm], ['drum', mul(kicked, ry(i ? turnR : turnL))]); guns.push(on(arm, [0, -2.95, 0])); });
  const T = F.thigh * SIZE, S = F.shin * SIZE;
  [-1, 1].forEach((s, j) => F.hips.forEach(([hx, hy], i) => {
    const a = on(body, [s * hx, hy, .02]), k = 14 + (j * 3 + i) * 3, foot = [t[k], t[k + 1], t[k + 2]], d = sub(foot, a), L = Math.min(len(d), T + S - .01), e = unit(d), q = (T * T - S * S + L * L) / 2 / L, up = Math.sqrt(Math.max(0, T * T - q * q)), out = unit([d[0], d[1], 0]), lift = add([0, 0, 1], out, .15), o = unit(add(lift, e, -dot(lift, e))), knee = add(add(a, e, q), o, up);
    const inward = add([0, 0, -1], out, .2); list.push(['thigh', limb(a, knee, F.thigh, inward, SIZE)], ['shin', limb(knee, foot, F.shin, out, SIZE)]);
  }));
  // her
  const J = Object.fromEntries(JOINTS.map((n, i) => [n, [h[i * 3], h[i * 3 + 1], h[i * 3 + 2]]])), look = [h[JOINTS.length * 3], h[JOINTS.length * 3 + 1], h[JOINTS.length * 3 + 2]], half = (a, b, k = .5) => add(a, sub(b, a), k), K = 1.06;
  const hips = half(J.hipl, J.hipr), sh = half(J.shl, J.shr), up = unit(sub(sh, hips)), side = unit(sub(J.hipr, J.hipl)), side2 = unit(sub(J.shr, J.shl)), front = cross(up, side).map(v => v), chest = cross(up, side2), fwd = v => v.map(q => -q);
  list.push(['hips', facing(hips, up, fwd(front), K)], ['chest', facing(add(hips, up, len(sub(sh, hips)) - .30 * K), up, fwd(chest), K)]);
  const f = fwd(chest), gaze = unit([look[0], look[1], look[2] || 0]), turned = dot(gaze, f) < -.2 ? unit(add(gaze, f, 1.2)) : gaze; list.push(['head', facing(J.head, add([0, 0, 1], up, .6), turned, K)]);
  for (const q of ['l', 'r']) { const kneeOut = sub(J['kn' + q], half(J['hip' + q], J['an' + q])), kf = len(kneeOut) > .04 ? kneeOut : f, leg = sub(J['an' + q], J['kn' + q]), toe = unit(add(f, unit(leg), .25)); list.push(['thigh2', limb(J['hip' + q], J['kn' + q], .40, kf, K)], ['shin2', limb(J['kn' + q], J['an' + q], .41, kf, K)], ['foot', facing(J['an' + q], add([0, 0, 1], unit(leg), -1.2), toe, K)], ['arm2', limb(J['sh' + q], J['el' + q], .27, f, K)], ['fore', limb(J['el' + q], J['ha' + q], .24, f, K)]); }
  list.push(['gun', facing(J.gun, Math.abs(unit(J.aim)[2]) > .8 ? f.map(v => -v) : [0, 0, 1], J.aim, K)]);
  return { list, lamp: on(head, [0, -1.26, 0]), ahead: unit(sub(on(head, [0, -2, 0]), on(head, [0, -1, 0]))), guns };
}
export function view(place) {      // as projector() in project.js, but for WebGL, and the picture's first line is its top
  const { height, pitch, lens, x } = place.camera, A = place.size[0] / place.size[1], w = 36 / lens / 2, c = Math.cos(pitch), s = Math.sin(pitch), n = 2, f = 70;
  const P = Float32Array.of(1 / w, 0, 0, 0, 0, -A / w, 0, 0, 0, 0, (f + n) / (f - n), 1, 0, 0, -2 * f * n / (f - n), 0), V = Float32Array.of(1, 0, 0, 0, 0, -s, c, 0, 0, c, s, 0, -x, -c * height, -s * height, 1); return mul(P, V);
}

const join = (a, b) => { const o = new Uint8Array(a.byteLength + b.byteLength); o.set(new Uint8Array(a)); o.set(new Uint8Array(b), a.byteLength); return o.buffer; };
// three broken blocks, about as large as 1: pale outside, brick where they came off. Corners as in figures.bin
function rocks(first, start) {
  const n = 3, corners = new ArrayBuffer(n * 24 * 16), v = new DataView(corners), tris = new Uint16Array(n * 36), parts = {}; let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, FACES = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
  for (let k = 0; k < n; k++) {
    const P = Array.from({ length: 8 }, (_, i) => [(i & 1 ? .5 : -.5) * (.65 + .6 * rnd()), (i & 2 ? .42 : -.42) * (.6 + .7 * rnd()), (i & 4 ? .36 : -.36) * (.5 + .9 * rnd())]); parts['rock' + k] = [start + k * 36, 36, first + k * 24];
    FACES.forEach((f, i) => { const at = k * 24 + i * 4, N = unit(cross(sub(P[f[1]], P[f[0]]), sub(P[f[3]], P[f[0]]))), out = dot(N, P[f[0]]) < 0 ? -1 : 1, c = i % 3 === k ? [122, 82, 68] : [186, 188, 184].map(q => q * (.9 + .1 * rnd()));
      f.forEach((p, j) => { const b = (at + j) * 16; P[p].forEach((q, a) => v.setInt16(b + a * 2, q * 6400, true)); v.setInt16(b + 6, 27000, true); N.forEach((q, a) => v.setInt8(b + 8 + a, q * out * 127)); c.forEach((q, a) => v.setUint8(b + 12 + a, q)); v.setUint8(b + 15, 12); });
      [0, 1, 2, 0, 2, 3].forEach((q, j) => { tris[k * 36 + i * 6 + j] = first + at + q; }); });
  }
  return { corners, tris, parts };
}
export function createActors(gl, place, data) {
  const F = place.figures, W = 1536, H = 972, link = ([v, f], names) => {
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('museum: ' + gl.getShaderInfoLog(q)); gl.attachShader(p, q); }
    names.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); return { p, u: new Proxy({}, { get: (o, k) => (o[k] ??= gl.getUniformLocation(p, k)) }) };
  };
  const fig = link(SHADERS.figure, ['p', 'n', 'c']), box = link(SHADERS.box, ['p']), corners = data.slice(0, F.corners * 16), tris = new Uint16Array(data.slice(F.corners * 16)); for (const [at, n, base] of Object.values(F.parts)) for (let i = at; i < at + n; i++) tris[i] += base;
  const parts = { ...F.parts }, rock = rocks(F.corners, tris.length); Object.assign(parts, rock.parts);
  // vertex arrays, so the scene's own attributes stay as they were
  const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, join(corners, rock.corners), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(join(tris.buffer, rock.tris.buffer)), gl.STATIC_DRAW);
  for (const [i, type, at] of [[0, gl.SHORT, 0], [1, gl.BYTE, 8], [2, gl.UNSIGNED_BYTE, 12]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, type, true, 16, at); }
  const cube = gl.createVertexArray(), cb = gl.createBuffer(), ci = gl.createBuffer(); gl.bindVertexArray(cube); gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: 32 }, (_, i) => { const v = i >> 2, a = i & 3; return a === 3 ? 1 : v >> a & 1 ? 1 : -1; }), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ci); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, Uint16Array.of(0, 1, 3, 0, 3, 2, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 3, 7, 1, 7, 5), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  const texture = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const target = (w, h, many) => { const tex = texture(w, h), out = gl.createFramebuffer(), fb = gl.createFramebuffer(), col = gl.createRenderbuffer(), dep = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, out); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.bindRenderbuffer(gl.RENDERBUFFER, col); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, col); gl.bindRenderbuffer(gl.RENDERBUFFER, dep); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dep); return { tex, out, fb, w, h }; };
  gl.activeTexture(gl.TEXTURE0 + 12); const face = maskPicture(), mask = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, mask); gl.texStorage2D(gl.TEXTURE_2D, 8, gl.RGBA8, face.W, face.H); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, face.W, face.H, gl.RGBA, gl.UNSIGNED_BYTE, face.data); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const seen = target(W, H, 2), wet = target(640, 405, 0);      // no larger: at 2048 px and 4 samples the graphics card was busy enough to make the sound drop out now and then (measured), and the brush softens the edges anyway
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const cam = view(place), HW = place.hall, sun = unit(place.sun), boxes = [...place.pillars.map(([x, y]) => [[x, y, 8], [.62, .62, 8.6]]), [[-6.9, 9.6, .6], [.62, .62, .7]], ...place.low], eye = [place.camera.x, 0, place.camera.height];
  return {
    draw(v, unit0) {
      const { list, lamp, guns } = assemble(F, v.tank, v.her), stones = v.stones ?? []; for (let i = 0; i < stones.length; i += 8) { const [x, y, z, a, b, c, s, k] = stones.subarray(i, i + 8); list.push(['rock' + k, [move(x, y, z), rz(c), ry(b), rx(a), scale(s)].reduce(mul)]); } const gun = guns[0].map((q, i) => (q + guns[1][i]) / 2);
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
      for (const [to, mirror] of [[seen, 0], [wet, 1]]) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb); gl.viewport(0, 0, to.w, to.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(box.p); gl.bindVertexArray(cube); gl.colorMask(false, false, false, false); gl.uniformMatrix4fv(box.u.view, false, cam); gl.uniform1f(box.u.mirror, mirror); for (const [m, h] of boxes) { gl.uniform3fv(box.u.mid, m); gl.uniform3fv(box.u.half_, h); gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0); } gl.colorMask(true, true, true, true);
        gl.useProgram(fig.p); gl.bindVertexArray(vao); const u = fig.u; gl.uniformMatrix4fv(u.view, false, cam); gl.uniform1f(u.mirror, mirror); gl.uniform3fv(u.eye, eye); gl.uniform3fv(u.sun, sun); gl.uniform3fv(u.gun, gun); gl.uniform3fv(u.lampAt, lamp); gl.uniform3fv(u.lampTo, v.aim); gl.uniform3fv(u.lampC, v.beamC); gl.uniform1f(u.day, v.day); gl.uniform1f(u.flash, v.flash); gl.uniform1f(u.alarm, v.alarm); gl.uniform2fv(u.pillars, place.pillars.flat()); gl.uniform3f(u.roof, HW.wide / 2, HW.top, HW.bay);
        for (const [name, m] of list) { const [at, n] = parts[name]; gl.uniform1f(u.hers, HERS.has(name) ? 1 : 0); gl.uniformMatrix4fv(u.model, false, m); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, at * 2); }
        gl.bindVertexArray(null); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, to.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.out); gl.blitFramebuffer(0, 0, to.w, to.h, 0, 0, to.w, to.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); [seen, wet, { tex: mask }].forEach((q, i) => { gl.activeTexture(gl.TEXTURE0 + unit0 + i); gl.bindTexture(gl.TEXTURE_2D, q.tex); });
      return { actors: unit0, actorsWet: unit0 + 1, mask: unit0 + 2, g_actors: BRIGHT };
    },
  };
}
