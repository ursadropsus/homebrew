// Painted pieces that stand in a place (the stage's worker draws them, right over the place and under its sparks). A piece comes as a sheet of five pictures side by side, made by the pottery wheel (sheet() in
// devices/bodies/wheel.view.js): its colours, which way it faces, rough / metal / coat, its own light, and what it covers / how open it is. So the place's lamp lights it live, with the wheel's own light (wheel.light.js).
// Told: { id, pic, box: [left, right, bottom, top] in units, foot, x, y, u, up, depth, front, key, expo } (spotAt in grounds.js), { id, gone }, { id: 'hand', win: [x, y] } = held by the mouse, { probe: [x, y] } = what is under it, { hide }
import { LIGHT } from '../devices/bodies/wheel.light.js';
import { spotAt } from './grounds.js';

// its pictures lie in places 20 and 21 of the graphics chip: the first 16 belong to the scenes (STEPPE uses nearly all) and the GLITCHER
const V = `#version 300 es
uniform vec4 rect; out vec2 q; void main() { q = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(mix(rect.xy, rect.zw, q), 0, 1); }`;
const F = `#version 300 es
precision highp float; in vec2 q; out vec4 o; ${LIGHT}
uniform sampler2D sheet; uniform vec4 box; uniform float up, expo, frost, hot, swell;
vec4 part(float i) { return texture(sheet, vec2((i + clamp(q.x, .004, .996)) / 5., 1. - q.y)); }
void main() { vec4 k = part(4.); float a = k.r; if (a < .01) discard;
  vec3 base = part(0.).rgb / a, n = normalize(part(1.).rgb / a * 2. - 1.), m = part(2.).rgb / a, own = part(3.).rgb / a;
  vec3 w = vec3(mix(box.x, box.y, q.x), mix(box.z, box.w, q.y), 0.);
  vec3 c = lit(w, n, n, lin(clamp(base, 0., 1.)), clamp(m.r, .12, 1.), m.g, m.b, k.g / a) * expo + lin(clamp(own, 0., 1.)) * 1.6 * (.85 + .4 * swell); c += hot * vec3(.20, .15, .08) * (.4 + 1.4 * pow(1. - abs(n.z), 2.));
  c = mix(c, dot(c, vec3(.35, .45, .20)) * vec3(.42, .88, 1.62), .8 * frost); o = vec4(out_(c) * a, a); }`;
// its shadow: close round the foot, and a long one away from the lamp
const S = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform vec4 field; uniform vec3 shade; uniform float foot, up, lift;      // field: the quad in units · shade: which way it falls, how long, how dark
void main() { vec2 p = mix(field.xy, field.zw, q); p.y /= max(.16, sin(up)); float r = length(p) / foot, near = smoothstep(1.55 + lift, .55, r) * .74;
  float along = p.x * shade.x, len = shade.y; float side = abs(p.y - along * .12) / (foot * (1. + max(0., along) * .10)); float far = smoothstep(1.15, .35, side) * smoothstep(-foot * .3, foot * .4, along) * smoothstep(len, 0., along) * shade.z;
  o = vec4(0, 0, 0, max(near, far) * (1. - .55 * lift)); }`;
const SMALL = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform sampler2D from; void main() { o = vec4(textureLod(from, q, 4.6).rgb, 1); }`;

export class Pieces {
  constructor(tell) { this.all = new Map(); this.say = tell; this.hidden = false; this.hot = null; this.said = ''; this.gl = null; }
  get busy() { return this.all.size > 0 || !!this.probe; }
  tell(m) {
    if (m.hide != null) this.hidden = m.hide;
    if (m.probe !== undefined) this.probe = m.probe;
    if (!m.id) return; const old = this.all.get(m.id);
    if (m.gone) { old?.pic?.close?.(); if (old?.tex && this.gl) this.gl.deleteTexture(old.tex); this.all.delete(m.id); return; }
    if (old && m.pic) { old.pic?.close?.(); old.stale = true; } this.all.set(m.id, { lift: m.id === 'hand' ? 1 : m.fell ? 1 : 0, ...old, ...m });
  }
  lost() { this.gl = null; for (const p of this.all.values()) p.tex = null; }
  make(gl) {
    this.gl = gl; const program = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); const u = {}; for (let i = 0; i < (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) ?? 0); i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); } return { p, u }; };
    this.body = program(V, F); this.shadow = program(V, S); this.small = program(V, SMALL);
    const tex = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (w) gl.texStorage2D(gl.TEXTURE_2D, 7, gl.RGBA8, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; };
    gl.activeTexture(gl.TEXTURE21); this.full = tex(); this.env = tex(64, 32); this.fb = gl.createFramebuffer(); this.seen = -9; this.tex = tex;
  }
  // the place as it looks now, tiny: what the pieces mirror and are lit by all round
  look(gl, W, H) {
    gl.activeTexture(gl.TEXTURE21); gl.bindTexture(gl.TEXTURE_2D, this.full); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, W, H, 0); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.env, 0); gl.viewport(0, 0, 64, 32); gl.useProgram(this.small.p); gl.uniform1i(this.small.u.from, 21); gl.uniform4f(this.small.u.rect, -1, -1, 1, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.bindTexture(gl.TEXTURE_2D, this.env); gl.generateMipmap(gl.TEXTURE_2D);
  }
  // v: { W, H = the canvas, seenAt, back = a place in the window → in the picture (for a depth), tall(depth) = the picture's height in px, lamp, id = the scene, frost, level, dt, time }
  draw(gl, v) {
    if (this.gl !== gl) this.make(gl); const { W, H, dt } = v; const hand = this.all.get('hand');
    if (hand?.win) { let at = v.back(...hand.win, .6), s = spotAt(v.id, ...at, hand.door); if (s) { at = v.back(...hand.win, s.depth); s = spotAt(v.id, ...at, hand.door); Object.assign(hand, s); const t = [s.x, s.y, s.u].map(n => n.toFixed(5)).join(); if (t !== this.said) { this.said = t; this.say({ hand: s }); } } } else if (!hand) this.said = '';
    const list = [...this.all.values()].filter(p => p.pic && p.u).sort((a, b) => a.y - b.y); let hot = null;
    for (const p of list) { const [x, y] = v.seenAt(p.x, p.y, p.depth), k = p.u * v.tall(p.depth); Object.assign(p, { px: x * W, py: H - y * H, k }); if (this.probe && p.id !== 'hand') { const X = (this.probe[0] * W - p.px) / k, Y = (H - this.probe[1] * H - p.py) / k, [l, r, b, t] = p.box; if (X > l * .9 && X < r * .9 && Y > b && Y < t) hot = p.id; } }
    if (hot !== this.hot && this.probe !== undefined) { this.hot = hot; this.say({ hot }); }
    if (this.hidden || !list.length) return;
    if (v.time - this.seen > .5 || v.time < this.seen || !dt) { this.seen = v.time; gl.disable(gl.BLEND); this.look(gl, W, H); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const at = (u, p, l, r, b, t) => gl.uniform4f(u.rect, (p.px + l * p.k) / W * 2 - 1, (p.py + b * p.k) / H * 2 - 1, (p.px + r * p.k) / W * 2 - 1, (p.py + t * p.k) / H * 2 - 1);
    const { lamp } = v, [lx, ly] = v.seenAt(lamp.x, lamp.y, lamp.depth), top = Math.max(1e-3, ...lamp.c);
    for (const p of list) {
      if (!p.tex || p.stale) { gl.activeTexture(gl.TEXTURE21); p.tex ??= this.tex(); gl.bindTexture(gl.TEXTURE_2D, p.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.pic); gl.generateMipmap(gl.TEXTURE_2D); p.stale = false; }
      const goal = p.id === 'hand' ? 1 : 0; p.lift += (goal - p.lift) * (dt ? 1 - Math.exp(-dt * 14) : 1); const [l, r, b, t] = p.box;
      // which way the lamp is, in units, never further than a few: a sun would be out of reach
      let dx = (lx * W - p.px) / p.k, dy = (H - ly * H - p.py) / p.k; const far = Math.hypot(dx, dy) || 1, dz = p.front ?? (lamp.depth < .2 ? -.35 : Math.max(-.5, Math.min(.6, (lamp.y + .06 - p.y) * 5))), d = Math.hypot(1, dz), long = Math.min(6, Math.max(3, far)), away = Math.abs(lx * W - p.px) / W / (lamp.reach || .4), power = lamp.power * (.30 + .9 * Math.exp(-away * away * .8));
      const s = this.shadow.u, side = dx > 0 ? -1 : 1, len = Math.min(9, 1.5 + Math.abs(dx) * .8); gl.useProgram(this.shadow.p); const field = [-11, -1.6, 11, 1.6]; at(s, p, field[0], field[2], field[1], field[3]); gl.uniform4f(s.field, ...field); gl.uniform3f(s.shade, side, len, Math.min(.5, power * .42) * Math.min(1, Math.abs(dx) / 2)); gl.uniform1f(s.foot, p.foot); gl.uniform1f(s.up, p.up); gl.uniform1f(s.lift, p.lift); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const { u } = this.body; gl.useProgram(this.body.p); const rise = p.lift * .16; at(u, p, l, r, b + rise, t + rise); gl.uniform4f(u.box, l, r, b, t);
      gl.activeTexture(gl.TEXTURE21); gl.bindTexture(gl.TEXTURE_2D, p.tex); gl.uniform1i(u.sheet, 21); gl.activeTexture(gl.TEXTURE20); gl.bindTexture(gl.TEXTURE_2D, this.env); gl.uniform1i(u.place, 20);
      gl.uniform3f(u.lampAt, dx / far / d * long, dy / far / d * long + .4, dz / d * long); gl.uniform3f(u.lampC, ...lamp.c.map(c => (c / top) ** 1.6 * Math.min(1.6, power) * 2.1)); gl.uniform3f(u.keyC, p.key, p.key * .96, p.key * .92); gl.uniform3f(u.eye, 0, Math.sin(p.up) * 20, Math.cos(p.up) * 20);
      gl.uniform1f(u.expo, p.expo); gl.uniform1f(u.frost, v.frost); gl.uniform1f(u.swell, v.level); gl.uniform1f(u.hot, p.id === this.hot ? 1 : 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
}
