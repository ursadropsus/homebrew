// THE POTTERY WHEEL (the shapes, the wheel and its numbers: ../wheel.js; kept pots: instruments/studio/pots.js): a pot turning in time with the rack, in front of the place, and the brush of paint.js to paint it with.
// Opened with WHEEL on the palette. The page is hidden (body.potting), the place stays and the rack plays on; the notes keys still play. close() puts everything back.
// Paint: `Glaze` lays the dabs of paintwork.js round the pot, into two pictures on the graphics card (colour; how thick and when), so nothing is ever copied back. A pot is only its strokes: undo, another shape and WATCH lay them anew.
// Everything is worked out for exact moments: a frame is cut in pieces where a beat or a hit falls (`advance`), so a dab lands where the pot was then and not where the screen showed it.
import * as THREE from '../../kit/three/three.module.js';
import { COLS, EACH, Hand, MARKS, PAINTS, ROOM, ROW, SIZES, Strokes, marks, read, sizeCode, tint } from '../paintwork.js';
import { DABS, FINISHES, HANDS, MOST, SHAPES, STAMPS, TOOLS, TURNS, WAYS, Wheel, cut } from '../wheel.js';
import { build, hex, turned } from './wheel.parts.js';
import { LIGHT } from './wheel.light.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const WETFOR = 900;      // s that are counted for wet paint

// ---------- paint round a pot ----------
const DAB = { v: `in vec2 c; in vec4 a, b, d; uniform vec2 whole; out vec2 q; flat out vec4 A, B, D;
void main() { float over = 1. + abs(b.y) * a.w / b.x * .7; q = vec2(c.x, c.y * over); vec2 p = vec2(q.x * a.w, q.y * b.x); float s = sin(a.z), o = cos(a.z);
  p = a.xy + vec2((p.x * o - p.y * s) * d.w, p.x * s + p.y * o); A = a; B = b; D = d; gl_Position = vec4(p / whole * 2. - 1., 0., 1.); }`,
f: `precision highp float; in vec2 q; flat in vec4 A, B, D; uniform sampler2D marks; uniform float when; uniform vec2 grid; uniform vec3 finish; layout(location = 0) out vec4 color; layout(location = 1) out vec4 high; layout(location = 2) out vec4 stuff;
vec4 mark(vec2 p) { p.y -= B.y * A.w / B.x * (p.x * p.x - .33); vec2 u = (p + 1.) * .5; if (min(u.x, u.y) < 0. || max(u.x, u.y) > 1.) return vec4(0.);
  u = clamp(u, .012, .988); return texture(marks, (vec2(mod(B.z, grid.x), floor(B.z / grid.x)) + u) / grid); }
void main() { vec4 m = mark(q); float al = m.r; if (al < .004) discard; vec2 l = vec2(-.62, -.78) * 1.1; float s = sin(A.z), c = cos(A.z); l = vec2(l.x * c + l.y * s, l.y * c - l.x * s) / vec2(A.w, B.x);
  float shade = clamp(1. + (m.g - mark(q + l).g) * .4 * B.w, .8, 1.2); color = vec4(clamp(D.rgb * (1. + .22 * (m.b - .5)) * shade, 0., 1.) * al, al); high = vec4(vec3(m.g * B.w / 1.2, when, 0.) * al, al); stuff = vec4(finish * al, al); }` };
// pictures of the stamps, side by side: red = where there's paint, green = how thick (a stamp leaves a rim), blue = lighter and darker
const CUT = 160, DRAWN = [
  x => { x.moveTo(0, -.92); x.bezierCurveTo(.62, -.5, .62, .28, .05, .62); x.lineTo(.05, .94); x.lineTo(-.05, .94); x.lineTo(-.05, .62); x.bezierCurveTo(-.62, .28, -.62, -.5, 0, -.92); },
  x => { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? .38 : .94; x[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, -Math.cos(a) * r); } },
  x => { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; x.moveTo(Math.sin(a) * .22, -Math.cos(a) * .22); x.ellipse(Math.sin(a) * .56, -Math.cos(a) * .56, .25, .36, a, 0, TAU); } x.moveTo(.17, 0); x.arc(0, 0, .17, 0, TAU); },
  x => { x.moveTo(-.95, -.30); x.bezierCurveTo(-.55, -.62, -.22, -.42, -.06, -.02); x.bezierCurveTo(.12, -.52, .50, -.78, .95, -.62); x.bezierCurveTo(.62, -.44, .44, -.12, .30, .16); x.bezierCurveTo(.22, .42, -.02, .52, -.22, .44); x.lineTo(-.62, .66); x.lineTo(-.42, .30); x.bezierCurveTo(-.34, .02, -.55, -.24, -.95, -.30); },
  x => { x.moveTo(-.98, .52); x.bezierCurveTo(-.62, .50, -.60, -.62, .10, -.62); x.bezierCurveTo(.62, -.62, .72, -.06, .34, .02); x.bezierCurveTo(.48, -.26, .10, -.36, -.06, -.06); x.bezierCurveTo(-.22, .28, .30, .50, .98, .52); x.closePath(); },
  x => { x.moveTo(0, -.95); x.bezierCurveTo(.16, -.45, .52, -.1, .52, .34); x.arc(0, .34, .52, 0, Math.PI); x.bezierCurveTo(-.52, -.1, -.16, -.45, 0, -.95); }], DROP = DRAWN.length - 1;      // the last one: what hangs at the end of a run
const VEINS = [x => { x.moveTo(0, -.62); x.lineTo(0, .56); for (const y of [-.32, -.06, .2]) for (const s of [-1, 1]) { x.moveTo(0, y + .14); x.lineTo(s * .27, y - .1); } }, () => {}, x => { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; x.moveTo(Math.sin(a) * .34, -Math.cos(a) * .34); x.lineTo(Math.sin(a) * .72, -Math.cos(a) * .72); } }, x => { x.moveTo(-.05, .06); x.bezierCurveTo(.12, -.24, .36, -.46, .66, -.54); }, x => { x.moveTo(-.62, .42); x.bezierCurveTo(-.40, .1, -.34, -.38, .08, -.44); }, () => {}];
function stamps() {
  const n = DRAWN.length, make = blur => { const c = document.createElement('canvas'); c.width = CUT * n; c.height = CUT; const x = c.getContext('2d', { willReadFrequently: true }); DRAWN.forEach((draw, i) => { x.save(); x.beginPath(); x.rect(i * CUT, 0, CUT, CUT); x.clip(); x.filter = blur ? `blur(${blur}px)` : 'none'; x.translate((i + .5) * CUT, CUT / 2); x.scale(CUT * .46, CUT * .46); x.beginPath(); draw(x); x.fillStyle = '#fff'; x.fill(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = .055; x.lineCap = 'round'; x.beginPath(); VEINS[i](x); x.stroke(); x.restore(); }); return x.getImageData(0, 0, c.width, c.height).data; };
  const a = make(0), b = make(5), out = new Uint8Array(a.length); let seed = 7; const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < a.length; i += 4) { const on = a[i + 3] / 255, deep = b[i + 3] / 255, spot = dice(); out[i] = on * (spot > .985 ? 90 : 255); out[i + 1] = on * (150 + 95 * (1 - deep) * 1.6 - 40 * deep + spot * 26); out[i + 2] = 128 + (spot - .5) * 70; out[i + 3] = 255; }      // a rim where the paint was pressed out, and a few pinholes
  return { W: CUT * n, H: CUT, out };
}
const STUFF = { '': [0, 0, 0], m: [1, 0, 0], g: [0, 1, 0], r: [0, 0, 1] };
class Press {
  constructor(renderer) {
    this.r = renderer; const m = marks(), t = this.marks = new THREE.DataTexture(new Uint8Array(m.out), m.W, m.H); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    renderer.initTexture(t); const gl = renderer.getContext(); gl.bindTexture(gl.TEXTURE_2D, renderer.properties.get(t).__webglTexture); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 2); renderer.resetState();
    const c = stamps(), k = this.cuts = new THREE.DataTexture(c.out, c.W, c.H); k.generateMipmaps = true; k.minFilter = THREE.LinearMipmapLinearFilter; k.magFilter = THREE.LinearFilter; k.anisotropy = 4; k.needsUpdate = true;
    this.list = new Float32Array(ROOM * 3 * EACH); this.buffer = new THREE.InstancedInterleavedBuffer(this.list, EACH); this.buffer.setUsage(THREE.DynamicDrawUsage);
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); g.setAttribute('c', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 2)); g.setIndex([0, 1, 2, 2, 1, 3]);
    ['a', 'b', 'd'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buffer, 4, i * 4)));
    const make = wipe => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'precision highp float;\n' + DAB.v, fragmentShader: DAB.f, uniforms: this.u, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: wipe ? THREE.ZeroFactor : THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    this.u = { marks: { value: t }, whole: { value: new THREE.Vector2() }, when: { value: 0 }, grid: { value: new THREE.Vector2(COLS, MARKS / COLS) }, finish: { value: new THREE.Vector3() } }; this.lays = make(false); this.wipes = make(true);
    this.mesh = new THREE.Mesh(g, this.lays); this.mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.mesh); this.cam = new THREE.Camera();
  }
  // n dabs of `from` into a target; what reaches over the seam is there twice
  lay(target, g, n, from, wipe, when, finish, cut) {
    const { u } = this; u.marks.value = cut ? this.cuts : this.marks; cut ? u.grid.value.set(DRAWN.length, 1) : u.grid.value.set(COLS, MARKS / COLS); u.finish.value.set(...(STUFF[finish] ?? STUFF['']));
    let m = 0; const { list } = this, put = (i, dx) => { list.set(from.subarray(i * EACH, i * EACH + EACH), m * EACH); list[m * EACH] += dx; m++; };
    for (let i = 0; i < n; i++) { const x = from[i * EACH], reach = Math.max(42, from[i * EACH + 3] * 1.5) * from[i * EACH + 11]; put(i, 0); if (g.wrap) { if (x < reach) put(i, g.w); if (x > g.w - reach) put(i, -g.w); } }
    this.buffer.clearUpdateRanges(); this.buffer.addUpdateRange(0, m * EACH); this.buffer.needsUpdate = true; this.g.instanceCount = m; this.mesh.material = wipe ? this.wipes : this.lays; this.u.whole.value.set(g.w, g.h); this.u.when.value = when;
    const { r } = this; r.setRenderTarget(target); r.render(this.scene, this.cam); r.setRenderTarget(null);
  }
  dispose() { this.g.dispose(); this.lays.dispose(); this.wipes.dispose(); this.marks.dispose(); this.cuts.dispose(); }
}
class Glaze extends Strokes {
  constructor(press, { g, fine }) {
    super(g); this.press = press; const t = this.target = new THREE.WebGLRenderTarget(Math.round(g.w * fine), Math.round(g.h * fine), { count: 3, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    for (const x of t.textures) { if (g.wrap) x.wrapS = THREE.RepeatWrapping; x.anisotropy = 8; } const { r } = press; r.setRenderTarget(t); r.setClearColor(0, 0); r.clear(); r.setRenderTarget(null);
  }
  flush() { if (!this.n) return; this.press.lay(this.target, this.g, this.n, this.list, this.wipes, this.when ?? 1, this.finish, this.cut); this.n = 0; this.box = null; }
  with(finish = '', cut = false) { if (finish !== this.finish || cut !== this.cut) { this.flush(); this.finish = finish; this.cut = cut; } }
  // one print of a stamp
  print(kind, R, x, y, turn, paint) { const wipe = paint === 0; if (wipe !== this.wipes) { this.flush(); this.wipes = wipe; } if (y < 0 || y >= this.g.h) return; const { w, wrap } = this.g, X = wrap ? ((x % w) + w) % w : x, wide = this.g.wide?.(y) ?? 1, list = this.list ??= new Float32Array(ROOM * EACH), c = wipe ? [1, 1, 1] : tint(this.g, paint, X, y); list.set([X, y, turn, R, R, 0, kind, .9, ...c, wide], this.n++ * EACH); this.box ??= []; if (this.n === ROOM) this.flush(); }
  dispose() { this.target.dispose(); }
}
// the paint on every part of a thing
class Coats { constructor(press, parts) { this.all = parts.map(p => new Glaze(press, p)); } set when(v) { for (const g of this.all) g.when = v; } flush() { for (const g of this.all) g.flush(); } dispose() { for (const g of this.all) g.dispose(); } }
// one stroke by `n` hands spread over the part (spread in wheel.parts.js); all of them share one row of dabs, so laid again they lie over each other the same way. A comb: each hand has five fine lines
const TEETH = [-2, -1, 0, 1, 2], stampSize = size => SIZES[size] * 1.15 + 5;
class Lay {
  constructor(glaze, part, { paint, size, finish, tool, hands }, dice, x, y) {
    this.g = glaze; glaze.with(finish); const to = part.spread(hands, y); this.to = to; if (tool === 'c') { const gap = SIZES[size] * .42 + 2.5; this.to = to.flatMap(f => TEETH.map(t => (x, y) => { const [X, Y] = f(x, y), [a, b] = (part.teeth ?? part.down ?? (() => [0, 1]))(X, Y); return [X + a * t * gap, Y + b * t * gap]; })); size = 3; }
    this.open = this.to.map((f, i) => { glaze.start(paint, size, (dice + (tool ? i * 7 : 0)) % 64, ...f(x, y)); return glaze.open; });
  }
  go(x, y) { this.g.with(this.g.finish); this.open.forEach((o, i) => { this.g.open = o; this.g.go(...this.to[i](x, y)); }); }
  end() { for (const o of this.open) { this.g.open = o; this.g.end(); } }
}
function stamp(glaze, part, { paint, size, finish, tool, hands }, x, y) { glaze.with(finish, true); for (const f of part.spread(hands, y)) { const [X, Y] = f(x, y), d = part.of === 'plate' ? part.down(X, Y) : null; glaze.print(STAMPS.indexOf(tool), stampSize(size), X, Y, d ? Math.atan2(d[0], -d[1]) : 0, paint); } }
// RUNNY paint: once the button is let go, thin runs start under what was painted and creep on, each a little slower than the one before. Worked out from the strokes alone, so they come out the same whenever they are laid again;
// they go on side by side, a step at a time, and are all there before anything else is painted. → runs: next() = one more step of all, true = there are none left
const RUNS = 70, seeded = n => { let a = (n * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
function runs(press, coats, parts) {
  const all = []; for (const t of press.split(' ')) { const c = cut(t), part = parts[c.part]; if (c.finish !== 'r' || !part?.down) continue; const s = read(c.stroke); if (!s.paint) continue; const dice = seeded(s.dice * 31 + s.places.length + Math.round(s.places[0][0])), R = STAMPS.includes(c.tool) && c.tool ? stampSize(s.size) * .6 : SIZES[s.size] * (c.tool ? 1 : .8), to = part.spread(c.hands, s.places[0][1]);
    for (let i = Math.floor(dice() * 6); i < s.places.length || i === 0; i += 5 + Math.floor(dice() * 12)) { const [x, y] = s.places[Math.min(i, s.places.length - 1)], side = (dice() - .5) * R, d = dice(), long = (26 + 190 * d * d) * (.55 + R / 40), thick = 4.2 + dice() * 3.4, w = dice(); for (const f of to) { const [X, Y] = f(x, y), [a, b] = part.down(X, Y); all.push({ glaze: coats.all[c.part], paint: s.paint, x: X + a * R - b * side, y: Y + b * R + a * side, a, b, long, thick, w, dice: Math.floor(dice() * 64), at: 0 }); } } }
  const list = all.length > RUNS ? all.filter((_, i) => Math.floor(i * RUNS / all.length) !== Math.floor((i - 1) * RUNS / all.length)) : all; let left = list.length;
  return { next() { for (const q of list) { if (q.done) continue; const { glaze: g } = q; g.with('r'); if (!q.open) { g.start(q.paint, 3, q.dice, q.x, q.y); g.open.R = q.thick; q.open = g.open; } g.open = q.open; q.at += 5; const sway = Math.sin(q.at * .05 + q.w * 6) * 1.2 * Math.min(1, q.at / 40), x = q.x + q.a * q.at - q.b * sway, y = q.y + q.b * q.at + q.a * sway; g.go(x, y);
      if (q.at >= q.long) { g.end(); g.with('r', true); g.print(DROP, q.thick * 2.1, x, y, Math.atan2(-q.a, q.b), q.paint); q.done = true; left--; } } return left === 0; }, get none() { return list.length === 0; } };      // its drop hangs at the end
}
// everything on a thing again, a place at a time
function* again(presses, coats, parts) { for (const press of presses) {
  for (const t of press.split(' ')) { const { stroke, ...c } = cut(t), part = parts[c.part]; if (!part) continue; const s = read(stroke), tell = { s, part: c.part }, how = { ...c, paint: s.paint, size: s.size }; if (c.tool && STAMPS.includes(c.tool)) { stamp(coats.all[c.part], part, how, ...s.places[0]); tell.at = s.places[0]; yield tell; continue; } const lay = new Lay(coats.all[c.part], part, how, s.dice, ...s.places[0]); for (let i = 1; i < s.places.length; i++) { lay.go(...s.places[i]); tell.at = s.places[i]; yield tell; } lay.end(); tell.at = s.places.at(-1); yield tell; }
  const run = runs(press, coats, parts); if (!run.none) while (!run.next()) yield { s: null }; } }

// ---------- what it looks like ----------
// for a sheet (scenes/pieces.js) the shaders give what they know instead of what it looks like, one thing at a time
const SHEET = `uniform float dump; vec3 sheet(vec3 c, vec3 n, float rough, float metal, float coat, float ao, vec3 own) { return dump < 1.5 ? clamp(c, 0., 1.) : dump < 2.5 ? normalize(n) * .5 + .5 : dump < 3.5 ? vec3(rough, metal, coat) : dump < 4.5 ? pow(clamp(own / 1.6, 0., 1.), vec3(1. / 2.2)) : vec3(1., clamp(ao, 0., 1.), 0.); }`;
const POT = { v: `attribute float round, down, wide; attribute vec3 tangent3, side3; varying vec2 u; varying vec3 w, n, t, b, own; varying float wd;
void main() { u = vec2(round, down); own = position; wd = wide; mat3 m = mat3(modelMatrix); n = m * normal; t = m * tangent3; b = m * side3; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
f: `varying vec2 u; varying vec3 w, n, t, b, own; varying float wd; ${LIGHT} ${SHEET}
uniform sampler2D color, high, stuff; uniform vec3 clay; uniform vec2 strip; uniform sampler2D board; uniform float glaze, now, glow, inner, alone, boards, swell; uniform vec4 aim; uniform vec3 aimC;
float up(vec2 p) { return texture2D(high, p).r; }
void main() {
  vec3 N = normalize(n); if (!gl_FrontFacing) N = -N; vec3 S = N; float ground = smoothstep(0., .5, w.y), ao = mix(mix(.45, 1., ground), 1., clamp(N.y, 0., 1.) * .7), rings = noise(vec2(own.y * 46., atan(own.x, own.z) * .7)) - .5, spots = smoothstep(.86, .95, noise(vec2(own.y * 52., atan(own.x, own.z) * 44.)));
  vec3 c = clay * (1. + .10 * rings + .10 * (noise(own.xz * 5. + own.y * 4.) - .5)); c = mix(c, clay * .66, spots * .22); N = normalize(N + normalize(b) * rings * .05); float rough = .82, coat = glaze * .9, thin = 1., metal = 0.; vec3 shine = vec3(0.);
  if (boards > .5) { vec4 q = texture2D(board, u); vec2 e = (q.rg - .5) * 4.; c = clay * (1. + .07 * (noise(own.xy * vec2(26., 1.6)) - .5)); N = normalize(normalize(n) - normalize(t) * e.x - normalize(b) * e.y); S = N; ao = mix(.35, 1.05, q.b) * mix(.6, 1., smoothstep(0., .6, w.y)); rough = .5; }
  if (inner < .5) {
    vec4 p = texture2D(color, u), h = texture2D(high, u); vec2 e = 1. / strip;
    float x = (up(u + vec2(e.x, 0.)) - up(u - vec2(e.x, 0.))) * wd, y = up(u + vec2(0., e.y)) - up(u - vec2(0., e.y)), soft = textureLod(high, u, 4.).r, wet = h.a > .01 ? exp(-max(0., now - h.g / h.a) * ${WETFOR}. / 14.) * smoothstep(1., .96, now) : 0.;
    N = normalize(N - (normalize(t) * x + normalize(b) * y) * 1.15); c = c * (1. - p.a) + p.rgb; rough = mix(rough, mix(.52, .2, wet), p.a); ao *= clamp(1. - (soft - h.r) * .9, .55, 1.12); thin = 1. - .34 * p.a * (.5 + .5 * h.r); S = normalize(mix(S, N, .22));
    vec4 f = texture2D(stuff, u); if (f.r > .01) { metal = min(1., f.r); vec3 q = c / max(max(c.r, max(c.g, c.b)), .05); q *= mix(vec3(1.), vec3(1.05, .90, .82), clamp((1. - min(q.r, min(q.g, q.b))) * 1.4, 0., 1.)); c = mix(c, mix(q, vec3(1.), .12) * (.72 + .28 * c), metal); rough = mix(rough, .27, metal); coat *= 1. - .6 * metal;
      vec3 R = reflect(-normalize(eye - w), N); shine += lin(clamp(c, 0., 1.)) * metal * (.10 + .42 * smoothstep(-.1, .75, R.y) + .55 * smoothstep(.16, .0, abs(R.x + .42)) * smoothstep(-.5, .4, R.y)); }      // metal is what it mirrors: a pale sky and a tall window, so it's never black at night
    rough = mix(rough, .13, f.b * .9); coat = max(coat, f.b * .75);      // runny paint stays glossy
    float dark = dot(textureLod(place, vec2(.5, .5), 6.).rgb, vec3(.3, .5, .2)), near = textureLod(stuff, u, 5.).g * .55 + textureLod(stuff, u, 6.5).g * .6; if (near + f.g > .004) { vec4 z = textureLod(color, u, 5.5); vec3 halo = lin(z.rgb / max(z.a, .02)); shine += (lin(clamp(p.rgb / max(p.a, .02), 0., 1.)) * f.g * 1.5 + halo * near * .42 * (1. - f.g * .7)) * mix(1.7, .7, smoothstep(.05, .5, dark)) * (.85 + .3 * swell); }
  } else { ao *= mix(.25, 1., smoothstep(-1.2, 0., own.y - strip.y)); rough = .7; }
  if (dump > .5) { if (glow > 0.) shine += lin(clamp(c, 0., 1.)) * vec3(1., .66, .34) * glow * thin * (.55 + .75 * exp(-pow((own.y - .85) * 1.7, 2.))); gl_FragColor = vec4(sheet(c, N, rough, metal, coat, ao, shine), 1.); return; }
  vec3 L = lit(w, N, S, lin(clamp(c, 0., 1.)), rough, metal, coat, ao) + shine;
  if (glow > 0.) L += lin(clamp(c, 0., 1.)) * vec3(1., .66, .34) * glow * thin * (.55 + .75 * exp(-pow((own.y - .85) * 1.7, 2.)));
  // where the brush will be: a thin ring, and its shadow
  if (inner < .5 && aim.z > 0. && alone < .5) { vec2 o = vec2(abs(fract(u.x - aim.x + .5) - .5) * strip.x / wd, (u.y - aim.y) * strip.y); float r = length(o); L *= 1. - .3 * smoothstep(aim.z * 1.5, 0., r) * aim.w; L = mix(L, vec3(1.), smoothstep(1.5, .4, abs(r - aim.z)) * .38); }
  gl_FragColor = vec4(out_(L), 1.); }` };
const THING = { v: `varying vec3 w, n, own; void main() { own = position; n = mat3(modelMatrix) * normal; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
f: `varying vec3 w, n, own; ${LIGHT} ${SHEET} uniform vec3 base, tone; uniform float rough, metal, kind, foot, studs, pulse, front, swell;
void main() { vec3 N = normalize(n), c = lin(base); float r = rough, m = metal, ao = 1.; vec3 add = vec3(0.);
  if (kind > .5 && kind < 1.5) {      // the wheel: turned oak, brass studs on its edge that say how a time round is cut up
    float d = length(own.xz), a = atan(own.x, own.z), g = noise(vec2(own.x * 2.2, own.z * 26.)), grain = noise(vec2(own.x * 5. + g, own.z * 70.)); c = mix(lin(vec3(.50, .33, .19)), lin(vec3(.27, .16, .09)), g * .6 + grain * .5); r = .5 - .12 * g;
    float cut = fract(d * 9.); if (N.y > .5) { N = normalize(N + vec3(own.x, 0., own.z) / max(d, .01) * (smoothstep(.0, .07, cut) - smoothstep(.07, .14, cut)) * .0 ); c *= 1. - .5 * smoothstep(.05, .0, abs(cut - .5)) * step(d, 1.42); ao = 1. - .82 * exp(-max(0., d - foot) * 5.5); }
    float k = a / (2. * PI) * studs, i = floor(k + .5), at = (k - i) / studs * 2. * PI * d, y = N.y > .5 ? d - 1.60 : (own.y + .085) * 1.6, big = mod(i, 4.) < .5 ? 1. : .62, s = length(vec2(at, y)) / (.047 * big);
    if (s < 1.) { c = lin(vec3(.86, .63, .30)); m = .55; r = .3; ao = 1.; vec3 o = N.y > .5 ? normalize(vec3(sin(a) * y - 0., 0., cos(a) * y) + vec3(cos(a), 0., -sin(a)) * at + vec3(0., 1e-4, 0.)) : vec3(0.); N = normalize(N + o * s * .7);
      float wa = atan(w.x, w.z); add = tone * (1.6 * exp(-wa * wa * 90.) * big + .10 * pulse); }
    else if (s < 1.35) c *= .4;
  } else if (kind > 1.5 && kind < 2.5) { c *= .75 + .5 * noise(w.xy * vec2(3., 40.)); ao = smoothstep(-2.6, -.1, w.y) * .8 + .1; }
  else if (kind > 3.5) { add = lin(vec3(1., .66, .30)) * (.34 + .26 * swell) * (.35 + .9 * noise(own.xy * 2.6 + w.xy * 1.3) + .5 * smoothstep(.45, -.4, own.y)); r = .15; }      // a window with a lamp behind it
  else if (kind > 2.5) { float y = own.y; float hair = noise(vec2(atan(own.x, own.z) * 14., y * 3.)); c *= .72 + .56 * hair; }      // bristles
  if (dump > .5) { gl_FragColor = vec4(sheet(pow(c, vec3(1. / 2.2)), N, r, m, 0., ao, add), 1.); return; }
  gl_FragColor = vec4(out_(lit(w, normalize(N), normalize(n), c, r, m, 0., ao) + add), 1.); }` };

// a hard edge: the place twice
const hard = pts => pts.flatMap((p, i) => { if (!i || i === pts.length - 1) return [p]; const a = pts[i - 1], b = pts[i + 1], q = (to, k) => { const d = Math.hypot(to[0] - p[0], to[1] - p[1]), e = Math.min(k, d * .3); return [p[0] + (to[0] - p[0]) / d * e, p[1] + (to[1] - p[1]) / d * e]; }; return [q(a, .012), q(b, .012)]; });

// ---------- the room ----------
export function createWheel({ studio, backdrop, palette, pots, outside: outside_, say: outside, power, rest, kept, locked = () => false }) {      // locked(dial, i): a career hasn't bought this one yet (instruments/studio/colours.js)
  let show = null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function open({ paint = 1, size = 1 } = {}, back = null) {
    if (show) return;
    const box = document.createElement('section'); box.className = 'pottery'; box.tabIndex = -1; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'pottery wheel');
    box.innerHTML = `<canvas class="potview" aria-hidden="true"></canvas><div class="potdials"></div><aside class="potshelf" aria-label="painted pots"><b>shelf</b><div></div></aside><p class="potsays" role="status"></p><button class="potback" title="back to the studio (esc)">back</button>`;
    const $ = q => box.querySelector(q), canvas = $('.potview'); document.body.append(box);
    let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { box.remove(); outside('the wheel did not open', 'the browser has no WebGL', 2500); return; }
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false; renderer.setClearColor(0, 0);
    rest(true); backdrop.dolly(0); box.focus({ preventScroll: true });

    let hush = 0; const say = (a, b = '', ms = 1600) => { const p = $('.potsays'); p.innerHTML = `<b>${a}</b> ${b}`; p.classList.add('on'); clearTimeout(hush); hush = setTimeout(() => p.classList.remove('on'), ms); };
    // ---- settings: how the wheel was left
    const set = { turn: calm.matches ? 0 : 3, way: 0, dab: 0, hands: 0, finish: 0, tool: 0, ...(() => { try { return JSON.parse(localStorage.getItem(kept)) ?? {}; } catch { return {}; } })() };
    for (const [k, l] of [['turn', TURNS], ['way', WAYS], ['dab', DABS], ['hands', HANDS], ['finish', FINISHES], ['tool', TOOLS]]) if (!Number.isInteger(set[k]) || !l[set[k]] || locked(k, set[k])) set[k] = 0;
    const wheel = new Wheel(), born = performance.now(), press = new Press(renderer);
    let pot = { s: 0, g: .25, p: [], id: null }, shape = null, glaze = null, job = null, over = false, frame = 0, shelf = [], letters = 0, bare = false;

    // ---- the scene
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 60), ray = new THREE.Raycaster(), V = (...a) => new THREE.Vector3(...a);
    const view = document.createElement('canvas'); view.width = 64; view.height = 32; const vx = view.getContext('2d'), place = new THREE.CanvasTexture(view); place.generateMipmaps = true; place.minFilter = THREE.LinearMipmapLinearFilter; place.wrapS = place.wrapT = THREE.ClampToEdgeWrapping; vx.fillStyle = '#2a2530'; vx.fillRect(0, 0, 64, 32);
    const shared = { place: { value: place }, lampAt: { value: V(-4, 4, 5) }, lampC: { value: V(0, 0, 0) }, eye: { value: cam.position }, inside: { value: 0 }, keyC: { value: V(1, .95, .88).multiplyScalar(.62) }, dump: { value: 0 } };
    const potU = { ...shared, color: { value: null }, high: { value: null }, clay: { value: V(1, 1, 1) }, strip: { value: new THREE.Vector2(1, 1) }, glaze: { value: 0 }, now: { value: 0 }, glow: { value: 0 }, inner: { value: 0 }, alone: { value: 0 }, swell: { value: 0 }, boards: { value: 0 }, board: { value: null }, aim: { value: new THREE.Vector4() }, aimC: { value: V(1, 1, 1) } };
    const within = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ vertexShader: POT.v, fragmentShader: POT.f, uniforms: { ...potU, inner: { value: 1 }, strip: { value: new THREE.Vector2(1, 1) } }, side: THREE.DoubleSide }));
    let skins = [], props = [];      // the parts that take paint · what stands with them and doesn't
    const body = new THREE.Group(); body.add(within); scene.add(body);
    const tone = V(1, .62, .25), wheelU = { foot: { value: .6 }, studs: { value: 32 }, pulse: { value: 0 }, front: { value: 0 }, swell: { value: 0 }, tone: { value: tone } };
    const thing = (line, base, rough, metal, kind = 0, seg = 64) => new THREE.Mesh(turned(line, seg), new THREE.ShaderMaterial({ vertexShader: THING.v, fragmentShader: THING.f, side: THREE.DoubleSide, uniforms: { ...shared, ...wheelU, base: { value: V(...hex(base)) }, rough: { value: rough }, metal: { value: metal }, kind: { value: kind } } }));
    const slab = (w, h, d, base, rough, metal, kind = 0) => { const m = thing([[0, 0], [1, 0]], base, rough, metal, kind, 3), e = Math.min(.015, h * .2, d * .3), x = w / 2 - e, y = h / 2 - e, s = new THREE.Shape(); s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath(); m.geometry.dispose(); m.geometry = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, d - e * 2), bevelSize: e, bevelThickness: e, bevelSegments: 2 }); m.geometry.translate(0, 0, -d / 2 + e); return m; };
    const disc = thing(hard([[0, 0], [1.72, 0], [1.74, -.02], [1.74, -.16], [1.66, -.2], [.4, -.2]]), '#7a5230', .5, 0, 1, 160), stand = new THREE.Group(); body.add(disc);
    stand.add(thing(hard([[.62, -.2], [.62, -.3], [.30, -.36], [.24, -.6], [.24, -4]]), '#2b2a30', .38, .8, 2), thing(hard([[.25, -.62], [.34, -.64], [.34, -.74], [.25, -.76]]), '#c8944a', .25, 1)); scene.add(stand);
    // the brush: its tip is at 0, it goes up
    const brush = new THREE.Group(), hair = thing([[0, 0], [.35, .12], [.72, .5], [.92, 1.2], [.80, 2.6]], '#d8b27a', .55, 0, 3, 32), cloth = thing([[0, -.1], [.8, .1], [1.15, .6], [.9, 1.2], [.35, 1.6], [.5, 2.1], [.0, 2.2]], '#e9e1d0', .95, 0, 3, 24), grip = new THREE.Group();
    grip.add(thing(hard([[.86, 2.4], [.92, 2.42], [.84, 3.8], [.62, 4.1]]), '#c9a35e', .22, 1, 0, 32), thing([[.60, 4], [.76, 5.4], [.62, 8], [.40, 12], [.33, 17], [.42, 18.6], [.28, 19.3], [0, 19.4]], '#5a1720', .16, 0, 0, 32)); brush.add(hair, grip, cloth); scene.add(brush);

    // ---- a pot on the wheel
    const clear = m => { m.removeFromParent(); m.geometry.dispose(); if (!m.shared) m.material.dispose(); };
    function form(i) {
      skins.forEach(clear); props.forEach(clear); shape?.parts.forEach(p => p.board?.dispose()); shape = build(SHAPES[i]); const { of, top } = shape, clay = V(...hex(of.clay)); potU.clay.value.copy(clay); wheelU.foot.value = shape.foot; disc.visible = stand.visible = !shape.still;
      skins = shape.parts.map(p => { const m = new THREE.Mesh(p.geo, new THREE.ShaderMaterial({ vertexShader: POT.v, fragmentShader: POT.f, side: THREE.DoubleSide, uniforms: { ...potU, color: { value: null }, high: { value: null }, stuff: { value: null }, strip: { value: new THREE.Vector2(p.g.w, p.g.h) }, aim: { value: new THREE.Vector4() }, boards: { value: p.board ? 1 : 0 }, board: { value: p.board ?? null } } })); body.add(m); return m; });
      props = shape.props({ thing, slab }); for (const m of props) body.add(m);
      within.visible = shape.kind === 'round' && !of.shut; if (within.visible) { const { line } = shape.parts[0].profile, { most } = shape.parts[0].profile, wall = of.wall, L = line.map(q => [q.r, q.y]);
        const ins = [[L[0][0], L[0][1]], [L[0][0] - wall * .3, top + wall * .32], [L[0][0] - wall * .8, top + wall * .22], [L[0][0] - wall, top - wall * .2]]; for (const [r, y] of L) if (y < top - wall * .5 && y > (of.light ? 0 : wall * 1.6)) ins.push([Math.max(.02, r - wall), y]); if (!of.light) ins.push([Math.max(.02, ins.at(-1)[0] - .04), wall * 1.2], [0, wall * 1.2]);
        within.geometry.dispose(); within.geometry = turned(ins, 128, { most, at: ins.map(() => 0) }); within.material.uniforms.strip.value.set(1, top); }
      for (const k of ['turn', 'way']) dials[k].el.classList.toggle('idle', !!shape.still); see();
    }
    function see() { const W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, Math.sqrt(3.2e6 / (W * H))); renderer.setPixelRatio(k); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
    const lens = { far: 9, at: 1, up: .2, side: 0, lay: 0, set: false };
    function look(dt) {
      const w = shape.see, hi = w ? w.hi : shape.top + (bare ? .42 : .55), lo = w ? w.lo - (bare ? 0 : w.room) : -.75 - (bare ? 0 : .55), tan = Math.tan(cam.fov * Math.PI / 360), need = Math.max((hi - lo) / 2 / tan, (w?.half ?? 2.3) / tan / cam.aspect), t = (performance.now() - born) / 1000, move = job?.watch && !calm.matches, e = 1 - Math.exp(-dt * (lens.set ? 1.6 : 99)), up = w?.up ?? .2; lens.set = true;
      lens.far += (need * (move ? .97 + .05 * Math.sin(t * .23) : 1) - lens.far) * e; lens.at += ((hi + lo) / 2 + (move ? .12 * Math.sin(t * .31) : 0) - lens.at) * e; lens.up += ((move ? up + (w ? .03 : .04) + (w ? .05 : .14) * Math.sin(t * .19) : up) - lens.up) * e; lens.side += ((move ? .16 * Math.sin(t * .27) : 0) - lens.side) * e;
      lens.lay += ((w ? 1 : 0) - lens.lay) * e; const s = Math.sin(lens.up), c = Math.cos(lens.up), y = lens.at * (1 + (c - 1) * lens.lay), z = -lens.at * s * lens.lay;      // seen from above, up in the picture is away from us
      cam.position.set(Math.sin(lens.side) * c * lens.far, y + s * lens.far, z + Math.cos(lens.side) * c * lens.far); cam.lookAt(0, y, z); cam.updateMatrixWorld();
    }
    const use = g => { if (glaze !== g) glaze?.dispose(); glaze = g; skins.forEach((m, i) => { [m.material.uniforms.color.value, m.material.uniforms.high.value, m.material.uniforms.stuff.value] = g.all[i].target.textures; }); };
    // everything laid anew: hidden until it's all there (undo, another shape), or to be watched
    function relay(watch = false) {
      running = null;
      if (job && job.g !== glaze) job.g.dispose(); const g = new Coats(press, shape.parts); g.when = watch ? null : 0; let places = 0; for (const p of pot.p) for (const s of p.split(' ')) places += Math.max(1, (s.split('.')[0].length - 8) / 2 + 1);
      job = { g, it: again(pot.p, g, shape.parts), watch, places, done: 0, from: Math.ceil(pos / 4) * 4, long: places < 1500 ? 64 : places < 6000 ? 128 : 256, at: null }; if (watch) { g.when = age(); use(g); }
    }
    const finish = () => { if (!job) return; const j = job; job = null; for (const _ of j.it); j.g.flush(); use(j.g); buttons(); };
    function put(p, keep = true) { pot = { s: p.s, g: p.g ?? .25, p: [...p.p], id: p.id ?? null }; letters = pot.p.join('').length; dials.shape.set(pot.s, false); dials.glaze.set(Math.round(pot.g * 8), false); potU.glaze.value = pot.g; form(pot.s); if (job && job.g !== glaze) job.g.dispose(); job = null; use(new Coats(press, shape.parts)); if (pot.p.length) relay(); shine(); if (!keep) return; buttons(); }

    // ---- time: the rack's 16ths while it runs, else its tempo goes on by itself
    let pos = 0, queue = [], kick = 0;
    const age = () => Math.min(1, (performance.now() - born) / 1000 / WETFOR), heardNow = () => studio.ac.currentTime - (studio.ac.outputLatency || 0);
    function clock(dt) {
      const dur = 15 / studio.tempo.value, on = pos + dt / dur; if (!studio.running || !studio.ac) return [on, dt / dur];
      const t = heardNow(), e = studio.beat.heard.filter(h => h.s % 2 === 0 && h.t <= t).at(-1); if (!e) return [on, dt / dur]; const want = e.s + (t - e.t) / dur, off = want - on;
      if (Math.abs(off) > 1.5) { pos = want - dt / dur; return [want, dt / dur]; }      // the beat was moved
      const d = Math.max(0, dt / dur + off * .15); return [pos + d, d];
    }
    const struck = e => queue.push({ t: e.detail.t, kind: 'hits' }), sent = e => queue.push({ t: e.detail.t, kind: 'notes' }); studio.addEventListener('struck', struck); studio.addEventListener('sent', sent);

    // ---- the hand
    const mouse = { x: innerWidth / 2, y: innerHeight / 2, px: 0, py: 0, on: false, down: false, wipe: false, hit: null }, pick = { paint: paint === 1 ? 2 : paint, size };      // clay in its own colours says little: DUSK first
    let hand = null, lay = null, text = null, on = 0, lastX = 0;      // on = the part the stroke is on, lastX = where it was, not cut back to one time round
    // what is under the mouse: the line of sight is turned back by as much as the wheel has turned. World places as W, faces as F
    const spun = (v, r) => { const s = Math.sin(r * TAU), c = Math.cos(r * TAU); return [v[0] * c + v[2] * s, v[1], v[2] * c - v[0] * s]; }, rot = () => (shape.still ? 0 : wheel.rot);
    const inWorld = h => h && Object.assign(h, { W: spun(h.p, rot()), F: spun(h.n, rot()) });
    const under = (x, y) => { ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, cam); const o = spun(ray.ray.origin.toArray(), -rot()), d = spun(ray.ray.direction.toArray(), -rot()); let best = null; shape.parts.forEach((p, i) => { const h = p.hit(o, d); if (h && (!best || h.t < best.t)) best = Object.assign(h, { part: i }); }); return inWorld(best); };
    const colorNow = () => (mouse.wipe ? 0 : pick.paint), partOf = i => shape.parts[i];
    const note = t => { text.push(t); letters += t.length + 1; };
    let printed = null, running = null, ranAt = 0; const finishNow = () => FINISHES[set.finish][0], toolNow = () => TOOLS[set.tool][0], stamping = () => set.tool > 1, how = () => ({ paint: colorNow(), size: pick.size, finish: finishNow(), tool: toolNow(), hands: HANDS[set.hands] });
    const head = () => HANDS[set.hands] + (on ? `~${on}` : '') + (finishNow() ? `*${finishNow()}` : '') + (toolNow() ? `+${toolNow()}` : ''), settle = () => { if (!running) return; while (!running.next()); running = null; glaze.flush(); };      // what still runs is there at once
    function begin(h) { on = h.part; const p = partOf(on), { w, wrap } = p.g; lastX = wrap ? ((h.x % w) + w) % w : h.x; hand = new Hand(colorNow(), sizeCode(pick.size), lastX, h.y); if (stamping()) { stamp(glaze.all[on], p, how(), hand.x, hand.y); note(head() + hand.text); printed = { part: on, x: hand.x, y: hand.y }; hand = null; return; } lay = new Lay(glaze.all[on], p, how(), read(hand.text).dice, hand.x, hand.y); }
    function lift() { if (!hand) return; lay.end(); note(head() + hand.text); hand = lay = null; }
    function drag(h) { if (stamping()) { if (printed?.part === h.part) { const { w, wrap, wide } = partOf(h.part).g; let dx = h.x - printed.x; if (wrap) dx -= Math.round(dx / w) * w; if (Math.hypot(dx / (wide?.(h.y) ?? 1), h.y - printed.y) < stampSize(pick.size) * 2.15) return; } begin(h); return; }
      if (hand && h.part !== on) lift(); if (!hand) return begin(h); const { w, wrap } = partOf(on).g; lastX = wrap ? h.x + Math.round((lastX - h.x) / w) * w : h.x; for (const p of hand.move(lastX, h.y)) lay.go(...p); if (hand.full) { lift(); begin(h); } }
    // a dab: the brush goes once round in a tiny circle, so it's round like a petal
    function tap(h) { if (!h) return; begin(h); if (!hand) return; const { x, y } = hand, r = SIZES[pick.size] * .42, a0 = letters % 7, wide = partOf(on).g.wide?.(y) ?? 1, n = Math.max(7, Math.ceil(r * TAU / 5)); for (let i = 1; i <= n; i++) { const a = a0 + i / n * TAU * 1.1; for (const p of hand.move(x + Math.cos(a) * r * wide, y + Math.sin(a) * r)) lay.go(...p); } lift(); }
    const full = () => { if (letters < MOST) return false; say('no more paint fits', 'the rag makes no room: UNDO does, or take a new one', 2600); return true; };
    function down(e) { if (job?.watch) { finish(); return; } if (e.button > 2 || e.button === 1) return; if (job) finish(); if (full()) return; const h = under(e.clientX, e.clientY); e.preventDefault(); canvas.setPointerCapture(e.pointerId); Object.assign(mouse, { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, down: true, wipe: e.button === 2, since: performance.now() }); settle(); printed = null; text = []; glaze.when = age(); if (h && DABS[set.dab][0] === 0) begin(h); }
    function up() { if (!mouse.down) return; lift(); const [grid] = DABS[set.dab], held = performance.now() - mouse.since;
      if (!text.length && grid) { if (held < 400) tap(under(mouse.x, mouse.y)); else if (typeof grid === 'string' && held > 1200) say(grid === 'hits' ? 'no drums right now' : 'no notes right now', `this brush waits for ${grid === 'hits' ? 'drum hits' : 'notes'} from the rack`, 2600); }      // a click is one dab, whatever the brush waits for
      mouse.down = mouse.wipe = false; if (text.length) { const press = text.join(' '); pot.p.push(press); running = runs(press, glaze, shape.parts); if (running.none) running = null; ranAt = 0; changed(); } text = null; }
    const move = e => { mouse.on = true; mouse.x = e.clientX; mouse.y = e.clientY; };
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('lostpointercapture', up); canvas.addEventListener('pointerleave', () => { if (!mouse.down) mouse.on = false; }); canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => { e.preventDefault(); dials.turn.by((e.deltaY || e.deltaX) < 0 ? 1 : -1); }, { passive: false });

    // the time of one frame, cut where something falls
    function advance(to, d, secs) {
      const from = to - d, dur = 15 / studio.tempo.value, cuts = [], [grid] = DABS[set.dab], now = studio.ac ? heardNow() : 0;
      if (typeof grid === 'number' && grid) for (let k = Math.floor(from / grid) + 1; k * grid <= to; k++) cuts.push({ at: k * grid, dab: true });
      queue = queue.filter(q => { const at = to + ((q.t || now) - now) / dur; if (at > to) return true; if (at > to - 4) cuts.push({ at: Math.max(from, at), dab: q.kind === grid, hit: q.kind === 'hits' }); return false; });
      cuts.sort((a, b) => a.at - b.at); let p = from; const go = q => { const k = q - p; if (k > 0) wheel.go(p, k, secs * k / Math.max(d, 1e-9)); p = q; }, held = mouse.down && !job;
      let last = -1; for (const c of cuts) { go(Math.min(to, c.at)); if (c.hit) { wheel.hit(); kick = 1; } if (c.dab && held && c.at - last > .2) { last = c.at; const f = d ? clamp((c.at - from) / d) : 1; if (letters < MOST) tap(under(mouse.px + (mouse.x - mouse.px) * f, mouse.py + (mouse.y - mouse.py) * f)); } } go(to);
      if (held && grid === 0) { const h = under(mouse.x, mouse.y); if (!h || letters + (hand?.text.length ?? 0) > MOST) lift(); else drag(h); }
      mouse.px = mouse.x; mouse.py = mouse.y; pos = to;
    }

    // ---- WATCH: the strokes again in the order they were made, over some bars; the wheel turns so that the brush is in front
    function watch(d) {
      const j = job; if (pos < j.from - 8 || pos > j.from + j.long + 64) j.from = pos; j.g.when = age(); const n = Math.floor((pos - j.from) / j.long * j.places); let end = false; const t0 = performance.now(); while (j.done < n && performance.now() - t0 < 9) { const v = j.it.next(); if (v.done) { end = true; break; } if (v.value.s) j.at = v.value; j.done++; } j.g.flush();
      if (j.at) { const { p } = partOf(j.at.part).point(...j.at.at), goal = .04 - Math.atan2(p[0], p[2]) / TAU, diff = goal - wheel.rot, off = diff - Math.round(diff); wheel.rot += clamp(off * .22, -.05, .05); }
      if (end) { j.g.flush(); job = null; buttons(); }
    }

    // ---- the picture
    const dirUp = V(0, 1, 0), q = new THREE.Quaternion(), tip = V(), lean = V(), level = new Float32Array(256); let last = performance.now(), seenAt = 0, swell = 0, hover = 1, bright = 0;
    function brushTo(dt) {
      let h = null, R = SIZES[pick.size], color = colorNow(), on = mouse.on || mouse.down; if (job?.watch) { const a = job.at; on = !!a; if (a) { const { g } = partOf(a.part); h = inWorld({ part: a.part, x: a.at[0], y: clamp(a.at[1], 0, g.h - 1), ...partOf(a.part).point(a.at[0], clamp(a.at[1], 0, g.h - 1)) }); on = (cam.position.x - h.W[0]) * h.F[0] + (cam.position.y - h.W[1]) * h.F[1] + (cam.position.z - h.W[2]) * h.F[2] > 0; R = SIZES[a.s.size]; color = a.s.paint; } } else if (on) h = under(mouse.x, mouse.y);
      brush.visible = on; hover += ((mouse.down || job?.watch ? 0 : 1) - hover) * (1 - Math.exp(-dt * 16)); for (const m of skins) m.material.uniforms.aim.value.set(0, 0, 0, 0); if (!on) return; const s = (R * .72 + 4) / (h ? partOf(h.part).k : shape.parts[0].k) * .8; brush.scale.setScalar(s); hair.visible = grip.visible = color !== 0; cloth.visible = color === 0;
      if (h) { const { g } = partOf(h.part); lean.set(...h.F); tip.set(...h.W).addScaledVector(lean, s * (hover * .9 - .25)); lean.multiplyScalar(.5).add(V(.78, .85, shape.still ? .5 : .12)).normalize(); skins[h.part].material.uniforms.aim.value.set(h.x / g.w, h.y / g.h, job?.watch ? 0 : R, 1 - hover * .6);
      } else { ray.setFromCamera({ x: mouse.x / innerWidth * 2 - 1, y: 1 - mouse.y / innerHeight * 2 }, cam); const { origin: o, direction: e } = ray.ray, t = (.7 - o.z) / e.z; tip.set(o.x + e.x * t, o.y + e.y * t, .7); lean.set(.55, .72, .42).normalize(); }
      brush.position.copy(tip); q.setFromUnitVectors(dirUp, lean); brush.quaternion.slerp(q, 1 - Math.exp(-dt * 18));
      const P = PAINTS[color], c = P.show ? hex(P.show[1]) : P.ramp?.[2] ?? [.9, .88, .8]; hair.material.uniforms.base.value.set(...c);
    }
    function light(now, dt) {
      const from = backdrop.picture; if (from && now - seenAt > 90) { seenAt = now; try { vx.globalAlpha = .35; vx.drawImage(from, 0, 0, 64, 32); place.needsUpdate = true; } catch {} }      // it may just be changing
      const l = backdrop.lamp, k = 1 - Math.exp(-dt * 6), a = shared.lampAt.value, c = shared.lampC.value; if (l) { const m = Math.max(1e-3, ...l.c); a.lerp(V((l.x / innerWidth - .5) * 9, lens.at + (.5 - l.y / innerHeight) * 6 + .6, 3.4), k); c.lerp(V(...l.c.map(x => (x / m) ** 1.6)).multiplyScalar(clamp(l.power, 0, 1.6) * 1.9), k); } else c.lerp(V(0, 0, 0), k);
      let s = 0; if (studio.running && studio.analyser) { studio.analyser.getFloatTimeDomainData(level); for (const x of level) s += x * x; s = clamp((20 * Math.log10(Math.sqrt(s / 256) + 1e-6) + 42) / 36); } swell += (s - swell) * (1 - Math.exp(-dt * (s > swell ? 9 : 2.5))); bright += ((shape.of.light ? 1 : 0) - bright) * (1 - Math.exp(-dt * 3)); potU.glow.value = bright * (.62 + .3 * swell); kick *= Math.exp(-dt * 5); wheelU.pulse.value = kick; wheelU.swell.value = potU.swell.value = swell;
    }
    function draw(now) {
      frame = requestAnimationFrame(draw); if (out) { last = now; return; } const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now; if (dt === 0) return;
      wheel.turn = set.turn; wheel.way = set.way; const [to, d] = clock(dt), quiet = job?.watch; if (quiet) { const r = wheel.rot; advance(to, d, dt); wheel.rot = r; watch(d); } else advance(to, d, dt);
      if (job && !job.watch) { const t0 = performance.now(); let end = false; while (performance.now() - t0 < 10) if (job.it.next().done) { end = true; break; } if (end) { job.g.flush(); use(job.g); job = null; if (relit) { relit = false; shine(); } } }
      if (running && !job) { ranAt += dt; while (running && ranAt > .035) { ranAt -= .035; if (running.next()) running = null; } }
      glaze.flush(); look(dt); body.rotation.y = rot() * TAU; const long = TURNS[set.turn][0]; wheelU.studs.value = long ? (long > 32 ? long / 4 : long) : 16; potU.now.value = age(); brushTo(dt); light(now, dt);
      renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, cam); swellKey();
    }
    // a small picture of it, for the shelf
    function portrait() {
      const w = 200, h = 240, t = new THREE.WebGLRenderTarget(w, h, { samples: 4 }), c = new THREE.PerspectiveCamera(20, w / h, .1, 90), all = [disc, stand, brush].map(o => [o, o.visible]), { mid, half, side, up } = shape.thumb, tan = Math.tan(10 * Math.PI / 180), far = Math.max((half + .05) / tan, side / tan / (w / h)) * 1.06; c.position.set(mid[0], mid[1] + Math.sin(up) * far, mid[2] + Math.cos(up) * far); c.lookAt(...mid);
      for (const [o] of all) o.visible = false; const old = shared.eye.value, turnedBy = body.rotation.y; if (shape.still || shape.parts.length > 1) body.rotation.y = 0; body.updateMatrixWorld(true); for (const m of [...skins, ...props, within]) m.material.uniforms.eye.value = c.position; potU.alone.value = 1; renderer.setRenderTarget(t); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, c); const data = new Uint8Array(w * h * 4); renderer.readRenderTargetPixels(t, 0, 0, w, h, data); renderer.setRenderTarget(null); t.dispose(); for (const [o, v] of all) o.visible = v; shared.eye.value = old; body.rotation.y = turnedBy; for (const m of [...skins, ...props, within]) m.material.uniforms.eye.value = old; potU.alone.value = 0;
      const out = document.createElement('canvas'); out.width = w; out.height = h; const x = out.getContext('2d'), im = x.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(data.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); x.putImageData(im, 0, 0); return out.toDataURL('image/webp', .86);
    }

    // ---- out in the place: a piece as a sheet (scenes/pieces.js), seen from as far above as it is seen there
    const pegs = new THREE.Group(); for (const x of [-.8, .8]) { const m = slab(.13, .30, 1.0, '#6b4225', .5, 0); m.position.set(x, .15, .05); pegs.add(m); } pegs.visible = false; scene.add(pegs);      // what a plate leans on
    function sheet({ u, up }, turn) {
      const plate = shape.kind === 'plate', door = !!shape.still, tilt = 1.3, R = (plate ? .75 : shape.most) + .06, wide = plate ? shape.most + .06 : door ? 1.45 : R, tall = plate ? 2 * shape.most * Math.sin(tilt) + .05 : shape.top + (door ? .22 : .06), s = Math.sin(up), c = Math.cos(up), frame = [-wide, wide, -R * s - .06, tall * c + R * s + .06], k = clamp(u * 1246 * 1.7, 24, 700 / (frame[3] - frame[2])), w = Math.ceil(wide * 2 * k), h = Math.ceil((frame[3] - frame[2]) * k);
      const from = new THREE.OrthographicCamera(frame[0], frame[1], frame[3], frame[2], .1, 60), t = new THREE.WebGLRenderTarget(w, h, { samples: 4 }), hidden = [disc, stand, brush, ...props.filter(m => m.deep)].map(o => [o, o.visible]), was = [body.rotation.y, potU.now.value, potU.glow.value, potU.swell.value]; from.position.set(0, s * 20, c * 20); from.lookAt(0, 0, 0);
      for (const [o] of hidden) o.visible = false; pegs.visible = plate; body.rotation.set(plate ? tilt : 0, turn * TAU, 0); body.position.y = plate ? shape.most * Math.sin(tilt) + .04 : door ? .2 : 0; shared.eye.value = from.position; potU.alone.value = 1; potU.now.value = 1; potU.swell.value = .4; potU.glow.value = shape.of.light ? .8 : 0; body.updateMatrixWorld(true);
      const out = document.createElement('canvas'), data = new Uint8Array(w * h * 4); out.width = w * 5; out.height = h; const x = out.getContext('2d'); renderer.setRenderTarget(t); renderer.setClearColor(0, 0);
      for (let i = 0; i < 5; i++) { shared.dump.value = i + 1; renderer.setRenderTarget(t); renderer.clear(); renderer.render(scene, from); renderer.readRenderTargetPixels(t, 0, 0, w, h, data); const im = x.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(data.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let j = 3; j < im.data.length; j += 4) im.data[j] = 255; x.putImageData(im, i * w, 0); }
      shared.dump.value = 0; renderer.setRenderTarget(null); t.dispose(); for (const [o, v] of hidden) o.visible = v; pegs.visible = false; body.rotation.set(0, was[0], 0); body.position.y = 0; shared.eye.value = cam.position; potU.alone.value = 0; [, potU.now.value, potU.glow.value, potU.swell.value] = was;
      return { canvas: out, box: frame, foot: plate ? .95 : door ? 1.35 : shape.foot };
    }
    const file = c => new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('no picture'))), 'image/png'));
    let out = null, repainted = false;      // out: { at: [x, y] in the window, hold: is one in the hand, back: the kept piece it was, turn, spot, shown: the spot its sheet was made for, hot }
    // what stands outside and was painted on since looks like it again
    async function renew() { if (!repainted) return; repainted = false; if (!pot.id || !pot.p.length) return; finish(); settle(); const p = [...pot.p]; await Promise.all(outside_.of(pot.id).map(async r => { const { canvas: c, box: b, foot } = sheet(r, r.turn); await outside_.keep({ ...r, s: pot.s, g: pot.g, p, box: b, foot, sheet: await file(c) }); })).catch(() => {}); }
    const HOW = 'click sets it down · the mouse wheel turns it · right click takes it in';
    async function goOut() {
      if (out) return; if (!backdrop.picture || !backdrop.grounds) return say('no place to put it', 'choose one with SCENE first', 2600); if (mouse.down) up(); finish(); settle(); if (saving || (pot.p.length && !pot.id)) await save(true); await renew(); if (over || out) return;
      out = { at: [mouse.x / innerWidth, mouse.y / innerHeight], hold: false, back: null, turn: (rot() % 1 + 1) % 1 }; if (!mouse.on) out.at = [.5, .8]; pal.el.hidden = true; box.classList.add('placing'); backdrop.placed(heard); grab(); say(SHAPES[pot.s].name, HOW, 5000); box.focus({ preventScroll: true });
    }
    function grab(back = null) { out.hold = true; out.back = back; out.shown = null; out.hot = null; if (back) out.turn = back.turn; outWords(); aim(); }
    const aim = () => { if (!out) return; backdrop.stand(out.hold ? { id: 'hand', win: out.at, door: shape.kind === 'door' } : { probe: out.at }); };
    const hold = () => { if (!out?.hold || !out.spot || job) return; const { canvas: c, box: b, foot } = sheet(out.spot, out.turn); out.shown = { ...out.spot, turn: out.turn }; createImageBitmap(c).then(pic => { if (out?.hold) backdrop.stand({ id: 'hand', pic, box: b, foot }, [pic]); else pic.close(); }); };
    function heard(m) { if (!out) return; if (m.hot !== undefined) { out.hot = m.hot; box.classList.toggle('hot', !!m.hot); } if (m.hand && out.hold) { out.spot = m.hand; const { shown: o } = out; if (!o || Math.abs(o.up - m.hand.up) > .035 || Math.abs(Math.log(o.u / m.hand.u)) > .2) hold(); } }
    const free = () => { backdrop.stand({ id: 'hand', gone: true }); out.hold = false; out.back = null; out.spot = null; outWords(); aim(); };
    async function touch() {      // set it down, or pick one up
      if (out.busy) return; if (out.hold) {
        if (!out.spot || job) return; const scene = backdrop.scene.id, { back, spot: at, turn } = out; if (!back && outside_.in(scene).length >= outside_.ROOM) return say('this place is full', 'take one in first', 2400);
        out.busy = true; const { canvas: c, box: b, foot } = sheet(at, turn); try { const r = { id: back?.id ?? `out:${Date.now().toString(36)}`, scene, s: pot.s, g: pot.g, p: [...pot.p], of: pot.id, turn, ...at, box: b, foot, sheet: await file(c), d: Date.now() }; await outside_.keep(r, { fell: true }); if (out) { free(); box.dispatchEvent(new CustomEvent('hb-notch', { bubbles: true })); say('there it stands', 'click it to pick it up again', 2400); } } catch { say('it was not kept', 'the browser has no room left', 2600); } if (out) out.busy = false; return; }
      const r = out.hot && outside_.get(out.hot); if (!r) return; out.busy = true; try { if (r.of !== pot.id || !pot.id) await swap({ s: r.s, g: r.g, p: r.p, id: shelf.some(s => s.id === r.of) ? r.of : null }); finish(); settle(); if (out) { backdrop.stand({ id: r.id, gone: true }); backdrop.stand({ probe: null }); grab(r); } } finally { if (out) out.busy = false; }
    }
    async function takeIn() { if (!out || out.busy) return; const r = out.hold ? out.back : outside_.get(out.hot); if (r) await outside_.take(r.id).catch(() => {}); if (out?.hold) free(); if (r) say('taken in', pot.id || shelf.some(s => s.id === r.of) ? 'it is on the shelf' : '', 1800); }
    function letGo() { if (out.back) { const r = out.back; free(); outside_.keep(r).catch(() => {}); } else free(); }      // back to where it stood
    function comeIn() { if (!out) return; if (out.hold) letGo(); backdrop.stand({ probe: null }); backdrop.placed(null); out = null; box.classList.remove('placing', 'hot'); pal.el.hidden = bare; last = performance.now(); buttons(); }
    const outBar = document.createElement('div'); outBar.className = 'potout'; outBar.innerHTML = '<span></span><button data-out="in" title="take it in again (delete)">take it in</button><button data-out="done" title="back to the wheel (esc)">done</button>'; box.append(outBar);
    function outWords() { outBar.firstChild.textContent = out.hold ? HOW : 'click a piece to pick it up · right click takes it in'; outBar.children[1].hidden = !out.hold; }
    outBar.addEventListener('click', e => { const { out: k } = e.target.dataset; if (k === 'in') takeIn(); if (k === 'done') comeIn(); });
    function outKey(e) {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code], turn = { BracketLeft: -1, BracketRight: 1 }[e.code]; if (e.code === 'Escape') { if (out.back) letGo(); else comeIn(); return true; }
      if (step) { const k = e.shiftKey ? .002 : .012; out.at = [clamp(out.at[0] + step[0] * k), clamp(out.at[1] + step[1] * k * 1.6)]; aim(); return true; } if (turn) { spinBy(turn); return true; } if (e.code === 'Delete' || e.code === 'Backspace') { takeIn(); return true; } if (e.code === 'Enter' && !e.target.closest?.('button')) { touch(); return true; } return false;
    }
    const spinBy = n => { if (!out.hold) return; out.turn = (out.turn + n / 24 + 1) % 1; hold(); };
    box.addEventListener('pointermove', e => { if (out) { out.at = [e.clientX / innerWidth, e.clientY / innerHeight]; aim(); } });
    box.addEventListener('pointerdown', e => { if (!out || e.target !== box) return; e.preventDefault(); out.at = [e.clientX / innerWidth, e.clientY / innerHeight]; if (e.button === 0) touch(); else if (e.button === 2) takeIn(); });
    box.addEventListener('contextmenu', e => { if (out) e.preventDefault(); }); box.addEventListener('wheel', e => { if (!out) return; e.preventDefault(); spinBy((e.deltaY || e.deltaX) < 0 ? 1 : -1); }, { passive: false });

    // ---- keeping: a pot with paint on it is on the shelf by itself
    let relit = false, saving = 0;
    function changed() { repainted = true; buttons(); clearTimeout(saving); saving = setTimeout(save, 700); }
    async function save(hurry = false) {
      clearTimeout(saving); saving = 0; if (running) { if (!over && !hurry) { saving = setTimeout(save, 700); return; } settle(); } if (job && !job.watch) finish();
      if (!pot.p.length) { if (pot.id) { const id = pot.id; pot.id = null; shelf = shelf.filter(s => s.id !== id); shine(); await pots.dropPot(id).catch(() => {}); } return; }
      if (!pot.id && shelf.length >= pots.MOST) { say('the shelf is full', 'throw one away to keep this one', 2600); return; }
      pot.id ??= `pot${Date.now().toString(36)}`; const old = shelf.find(s => s.id === pot.id), kept = { id: pot.id, s: pot.s, g: pot.g, p: [...pot.p], t: portrait(), d: old?.d ?? Date.now() }; if (old) shelf[shelf.indexOf(old)] = kept; else shelf.push(kept); if (!over) shine();
      try { await pots.keepPot(kept); } catch { say('the pot was not kept', 'the browser has no room left', 2600); }
    }
    const swap = async p => { if (mouse.down) up(); if (saving || (pot.p.length && !pot.id)) await save(true); await renew(); put(p); };

    // ---- dials and keys
    const dials = {}; let missedAt = 0, told = false;      // told: once each time, that there is more to be had
    const missed = word => { const t = performance.now(); if (t - missedAt > 1500) say(word, 'the paint seller in Paris has it, for sugar', 2600); missedAt = t; };
    function dial(id, label, words, at, tip, on) {
      const el = document.createElement('div'); el.className = 'potdial'; el.innerHTML = `<div class="potknob" role="slider" tabindex="0" aria-label="${label}" aria-valuemin="0" aria-valuemax="${words.length - 1}" title="${tip}"><svg viewBox="0 0 80 80" aria-hidden="true">${words.map((_, i) => { const a = (-135 + 270 * i / (words.length - 1)) * Math.PI / 180, p = r => `${(40 + Math.sin(a) * r).toFixed(1)} ${(40 - Math.cos(a) * r).toFixed(1)}`; return `<path d="M${p(33)}L${p(38)}"/>`; }).join('')}</svg><i><u></u></i></div><b>${label}</b><span></span>`;
      const knob = el.firstElementChild, i = knob.querySelector('i'), word = el.lastElementChild, marks = [...knob.querySelectorAll('path')]; let v = at, held = null;
      const api = dials[id] = { el, get v() { return v; }, fresh() { marks.forEach((m, k) => m.classList.toggle('shut', locked(id, k))); },
        set(n, tell = true) { n = clamp(Math.round(n), 0, words.length - 1); if (locked(id, n)) { const d = n < v ? -1 : 1, m = n; while (words[n] && locked(id, n)) n += d; if (tell) { told = true; missed(words[m]); } if (!words[n]) { if (tell || !locked(id, v)) return; n = 0; } } const same = n === v && word.textContent; v = n; i.style.transform = `rotate(${-135 + 270 * n / (words.length - 1)}deg)`; word.textContent = words[n]; knob.setAttribute('aria-valuenow', n); knob.setAttribute('aria-valuetext', words[n]); marks.forEach((m, k) => m.classList.toggle('on', k === n)); if (tell && !same) { on(n); knob.dispatchEvent(new CustomEvent('hb-notch', { bubbles: true })); } }, by(n) { api.set(v + n); } };
      knob.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); knob.focus({ preventScroll: true, focusVisible: false }); knob.setPointerCapture(e.pointerId); held = { y: e.clientY, x: e.clientX, v, moved: false }; });
      knob.addEventListener('pointermove', e => { if (!held) return; const m = held.y - e.clientY + (e.clientX - held.x); if (Math.abs(m) > 4) held.moved = true; if (held.moved) api.set(held.v + m / Math.max(12, 150 / words.length)); });
      const end = e => { if (held && !held.moved && e.type === 'pointerup') { let n = v; do n = (n + 1) % words.length; while (n !== v && locked(id, n)); const next = (v + 1) % words.length; if (n === v) missed(words[next]); else { api.set(n); if (locked(id, next) && !told) { told = true; missed(words[next]); } } } held = null; }; knob.addEventListener('pointerup', end); knob.addEventListener('pointercancel', end);      // a click = the next one
      knob.addEventListener('wheel', e => { e.preventDefault(); api.by((e.deltaY || e.deltaX) < 0 ? 1 : -1); }, { passive: false }); knob.addEventListener('keydown', e => { const n = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, Home: -99, End: 99 }[e.key]; if (n) { e.preventDefault(); e.stopPropagation(); api.by(n); } });
      api.set(at, false); api.fresh(); return el;
    }
    const store = () => { try { localStorage.setItem(kept, JSON.stringify(set)); } catch {} }, plate = $('.potdials'), group = (...els) => { const g = document.createElement('div'); g.className = 'potgroup'; g.append(...els); plate.append(g); return g; };
    group(dial('turn', 'turn', TURNS.map(t => t[1]), set.turn, 'how long the wheel takes for one time round, in bars and beats of the rack · the mouse wheel over the pot turns this too', v => { set.turn = v; store(); }),
      dial('way', 'move', WAYS.map(w => w[0]), set.way, WAYS.map(w => `${w[0]}: ${w[1]}`).join(' · '), v => { set.way = v; store(); if (v === 3) say('pushed', WAYS[3][1], 1800); }));
    group(dial('dab', 'brush', DABS.map(w => w[1]), set.dab, 'what the brush does while you hold the button: a line, or a dab on every beat, drum hit or note', v => { if (hand) lift(); set.dab = v; store(); }),
      dial('hands', 'hands', HANDS.map(n => `${n}`), set.hands, 'how many hands paint the same thing, spread evenly round the pot', v => { if (hand) lift(); set.hands = v; store(); }));
    group(dial('finish', 'paint', FINISHES.map(f => f[1]), set.finish, FINISHES.map(f => `${f[1]}: ${f[2]}`).join(' · '), v => { if (hand) lift(); set.finish = v; store(); say(FINISHES[v][1], FINISHES[v][2], 2200); }),
      dial('tool', 'tool', TOOLS.map(f => f[1]), set.tool, 'the brush, a comb or a stamp. A stamp goes on once for each press, on every beat (BRUSH), or side by side as you move', v => { if (hand) lift(); set.tool = v; store(); say(TOOLS[v][1], TOOLS[v][2], 2200); }));
    group(dial('shape', 'shape', SHAPES.map(s => s.name), 0, 'what stands on the wheel · pots, kettle and mug keep the paint when you change between them; a plate or a door starts bare', v => { if (mouse.down) up(); if (pot.p.length && (SHAPES[v].kind ?? 'round') !== shape.kind) { say(SHAPES[v].name, 'a bare one: the painted one is on the shelf', 2400); swap({ s: v, g: pot.g, p: [] }); return; } pot.s = v; const had = pot.p.length; running = null; if (job && job.g !== glaze) job.g.dispose(); job = null; form(v); use(new Coats(press, shape.parts)); if (had) { relay(); changed(); } }),
      dial('glaze', 'glaze', ['none', ...Array.from({ length: 7 }, (_, i) => `${Math.round((i + 1) / 8 * 100)}%`), 'full'], 2, 'a layer of glass over it all: how much it shines', v => { pot.g = v / 8; potU.glaze.value = pot.g; if (pot.p.length) changed(); }));
    const keys = document.createElement('div'); keys.className = 'potkeys'; keys.innerHTML = `<button data-do="play" title="start or stop the rack (space)">start</button><button data-do="undo" title="take the last stroke off (ctrl+Z)">undo</button><button data-do="watch" title="watch it being painted again, in time with the rack">watch</button><button data-do="new" title="a bare one · this one stays on the shelf">new one</button><button data-do="hide" title="only the wheel, for filming · esc or a click on EXIT brings the rest back">hide all</button><button data-do="out" title="set this one down in the place behind it, where it stays">set it out</button>`; plate.append(keys);
    const key = k => keys.querySelector(`[data-do=${k}]`); let ran = null; function swellKey() { if (ran !== studio.running) { ran = studio.running; key('play').textContent = ran ? 'stop' : 'start'; } }
    function buttons() { const none = !pot.p.length; key('undo').disabled = none; key('watch').disabled = none; key('watch').textContent = job?.watch ? 'stop it' : 'watch'; }
    const undo = () => { if (job?.watch) finish(); if (mouse.down) up(); if (!pot.p.length) return; letters -= pot.p.pop().length; relay(); changed(); };
    const hide = on => { bare = on; box.classList.toggle('bare', on); pal.el.hidden = on; $('.potback').textContent = on ? 'exit' : 'back'; };
    const act = { play: () => power(!studio.running), undo, watch: () => { if (job?.watch) finish(); else if (pot.p.length) { if (saving) save(true); relay(true); } buttons(); }, new: () => swap({ s: pot.s, g: pot.g, p: [] }), hide: () => hide(true), out: goOut };
    keys.addEventListener('click', e => { const b = e.target.closest('button'); if (b) act[b.dataset.do](); });
    $('.potback').addEventListener('click', () => (bare ? hide(false) : close()));
    const pal = palette({ paint: pick.paint, size: pick.size, say, done: () => close(), pick: p => Object.assign(pick, p) }); pal.el.classList.add('onwheel'); box.append(pal.el);
    const board = $('.potshelf div'); let sure = null;
    function shine() { board.replaceChildren(...[...shelf].reverse().map(p => { const b = document.createElement('span'); b.className = 'potkept'; b.innerHTML = `<button data-id="${p.id}" aria-pressed="${p.id === pot.id}" title="put it back on the wheel"><img alt="${SHAPES[p.s].name}" src="${p.t ?? ''}" draggable="false"></button><button class="potgone" data-gone="${p.id}" title="throw it away" aria-label="throw it away">${sure === p.id ? 'sure?' : '×'}</button>`; return b; })); $('.potshelf').hidden = !shelf.length; }
    board.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; const { id, gone } = b.dataset; if (id) { sure = null; if (id !== pot.id) { const p = shelf.find(s => s.id === id); await swap(p); } return; }
      if (sure !== gone) { sure = gone; shine(); setTimeout(() => { if (sure === gone) { sure = null; if (!over) shine(); } }, 2500); return; } sure = null; shelf = shelf.filter(s => s.id !== gone); await pots.dropPot(gone).catch(() => {}); if (pot.id === gone) { clearTimeout(saving); saving = 0; put({ s: pot.s, g: pot.g, p: [] }); } else shine(); });

    // ---- keys: the ones that play notes and the space bar go through to the studio, everything else stops here
    const typed = e => {
      if (out) { if (outKey(e)) { e.preventDefault(); e.stopImmediatePropagation(); } else if (!/^(Key[^B]|Space|Tab|Enter)$/.test(e.code) || e.ctrlKey || e.metaKey) e.stopImmediatePropagation(); return; }
      const mod = e.ctrlKey || e.metaKey; if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (job?.watch) finish(); else if (bare) hide(false); else close(); return; }
      if (mod && e.code === 'KeyZ') { e.preventDefault(); e.stopImmediatePropagation(); undo(); return; } if (e.code === 'BracketLeft' || e.code === 'BracketRight') { pal.set({ size: ROW[clamp(ROW.indexOf(pick.size) + (e.code === 'BracketLeft' ? -1 : 1), 0, ROW.length - 1)] }); e.stopImmediatePropagation(); return; }
      if (e.code === 'Tab' || e.target.closest?.('.potdial, button') && ['Enter', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.code)) return;
      if (mod || e.shiftKey || e.altKey || !/^(Key[^B]|Space|Comma|Period|Semicolon)$/.test(e.code)) { e.stopImmediatePropagation(); if (mod && /^Key[SYO]$/.test(e.code)) e.preventDefault(); }
    };
    // tab stays in the room
    box.addEventListener('keydown', e => { if (e.code !== 'Tab') return; const all = [...box.querySelectorAll('button, [tabindex="0"]')].filter(x => !x.disabled && x.checkVisibility()), i = all.indexOf(document.activeElement); if (!all.length) return; e.preventDefault(); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus(); });
    const away = () => up(); addEventListener('keydown', typed, true); addEventListener('blur', away); addEventListener('resize', see);
    function close() {
      if (over) return; comeIn(); up(); if (job) finish(); settle(); if (repainted && pot.id) renew(); const late = saving || (pot.p.length && !pot.id) ? save(true) : null; over = true; cancelAnimationFrame(frame); clearTimeout(saving); try { localStorage.setItem(kept + '.pot', pot.id ?? ''); } catch {} removeEventListener('keydown', typed, true); removeEventListener('blur', away); removeEventListener('resize', see); studio.removeEventListener('struck', struck); studio.removeEventListener('sent', sent);
      if (job && job.g !== glaze) job.g.dispose(); glaze?.dispose(); shape.parts.forEach(p => p.board?.dispose()); press.dispose(); scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); place.dispose(); renderer.dispose(); renderer.forceContextLoss(); box.remove(); backdrop.dolly(1); rest(false); show = null; back?.(pick); void late;
    }
    show = { close, wheel, set, dials, get pot() { return pot; }, get job() { return job; }, get shelf() { return shelf; }, get pos() { return pos; }, draw, renderer, cam, under, get glaze() { return glaze; }, get out() { return out; }, goOut };
    put({ s: 0, g: .25, p: [] }); frame = requestAnimationFrame(t => { last = t; draw(t + 1); });
    pots.allPots().then(all => { if (over) return; shelf = [...all, ...shelf.filter(s => !all.some(a => a.id === s.id))]; const was = shelf.find(s => s.id === localStorage.getItem(kept + '.pot')); if (was && !pot.p.length && !mouse.down) put(was); else shine(); }).catch(() => {});
  }
  return { open, get show() { return show; }, close: () => show?.close() };
}
