// Draws the place behind the rack, in its own thread. Here is what scenes have in common: pictures (made in Blender)
// that shift apart as the rack scrolls, stars, dots of light, and the way from light to screen colours.
// What is special about a place is in its folder: look.js has
//   pictures   { name in the shader: file }; each gets a sampler, and its brightness (place.json) as g_<name>
//   frag       GLSL main(): the place, ending in o = finish(light, exposure)
//   top        optional GLSL main(), drawn after the dots: what stands in front of them (o.a = how much it covers)
//   film       true: a film can be shown here (film.js); where, comes from `screen` in the scene's stand (scenes.js)
//   files      optional { name: file } + painter(gl, pictures, place) → { draw(values, unit, { music, mood }, all) → values for the shader }: a scene that
//              makes its own picture first, from what frame() returned (paris/painter.js). Its pictures are let go of once the graphics chip has them
//   discs      dots are out-of-focus discs instead of soft sparks
//   steady     optional: names of the values that are brightness (held while a short slice repeats, see replay.js)
//   create(place) → { frame(dt, t, at, m) → { values for the shader, dots, glow, lamp }, pop(v), beat(b) }, at = eased [scroll, mouse x, mouse y],
//              m = the music (ear.js): low, mid, high, hit, level, unfold, x, y; lamp = what lights the gear (light.js): x, y in the picture, depth,
//              beat: where the rack's beat is: { at: when a bar began, on clock(), dur: a 16th }, null once it stops
//              c: colour, power, reach, flare, shade: the colour of shadows
// See scenes.js for the page's side.
import { PAINT, createLight, coat } from './light.js';
import { Replay } from './replay.js';
import { Ice, Echo, COPIES } from './hold.js';
import { Brush } from './brush.js';
import { Glitch } from './glitch.js';
import { Dark } from './dark.js';
import { Brushwork } from './brushwork.js';
import { Film } from './film.js';
import { Pieces } from './pieces.js';
import { GROUNDS } from './grounds.js';
import { framed, askew, zoomed, glance } from './project.js';

const FPS = 30, WIDEST = 1920;
let gl, canvas, place, look, scene, main, top, last_, dots, buf, ready = false, still = false;
let size = [1, 1], goal = [0, 0, 0], at = [0, 0, 0], last = 0, time = 0, reportAt = 0;
let shine = null, room = null, amount = 0, heard = new Float32Array(8);        // the light in front, and the music

const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main() { uv = p * vec2(.5, -.5) + .5; gl_Position = vec4(p, 0, 1); }`;
const COMMON = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform vec2 crop, offset, mouse; uniform float t, scroll, aspect, px, frost; uniform vec3 camera, lens; uniform vec2 dolly, roll;      // camera: height, pitch, width seen at 1 m · dolly: how close it is, the horizon · lens: the part of the window that is seen, its middle and size

${PAINT}
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * .53 + noise(p * 2.03 + 7.) * .27 + noise(p * 4.1 + 3.) * .13 + noise(p * 8.3) * .07; }

// where a layer is looked at: depth 0 = infinitely far, 1 = right here
vec2 level() { vec2 A = vec2(crop.x / crop.y * aspect, 1), c = (uv - .5) * A; return vec2(c.x * roll.x + c.y * roll.y, c.y * roll.x - c.x * roll.y) / A; }      // roll: cos, sin of how askew it stands (tip)
vec2 look(float depth) { vec2 v = vec2(.5, dolly.y); return v + (offset + (lens.xy + level() * lens.z) * crop + vec2(mouse.x * depth * .012, scroll * depth * .085 + mouse.y * depth * .004) - v) * (1. - dolly.x * depth); }
// which way that is from the camera: x right, y ahead, z up
vec3 ray(vec2 q) { vec2 p = vec2(q.x - .5, (.5 - q.y) / aspect) * camera.z; float c = cos(camera.y), s = sin(camera.y); return normalize(vec3(p.x, c - p.y * s, s + p.y * c)); }
// the light in a picture, and that light blurred, for a glow around lamps
vec3 light(sampler2D s, vec2 q) { vec3 k = texture(s, q).rgb; return k * k; }
vec3 bloom(sampler2D s, vec2 q) { vec3 c = vec3(0); for (int i = 0; i < 8; i++) { float a = float(i) * 2.4, r = .004 + .0035 * float(i); vec3 k = textureLod(s, q + vec2(cos(a), sin(a) * aspect) * r, 4.5).rgb; c += k * k * (1. - float(i) * .1); } return c / 5.2; }
void over(inout vec3 c, sampler2D s, vec2 q, float gain, vec3 extra) {
  vec4 k = texture(s, q); float a = k.a; vec3 l = a > .003 ? k.rgb * k.rgb / a : vec3(0); c = c * (1. - a) + l * gain + extra; }

// stars: one per cell of a grid, some cells empty; they flicker more towards the horizon
vec3 stars(vec2 q, float cells, float share, float bright, float milk) {
  vec2 p = q * vec2(aspect, 1) * cells, i = floor(p); float h = hash(i);
  if (h > share * (.5 + 2.5 * milk)) return vec3(0);
  vec2 c = i + .2 + .6 * vec2(hash(i + 31.), hash(i + 57.)); float r = length(p - c) / cells / px, m = hash(i + 91.), big = pow(m, 9.);
  float tw = 1. + (.16 + .4 * uv.y) * sin(t * (2. + 5. * m) + m * 90.) * sin(t * 1.7 + m * 40.);
  vec3 tint = mix(vec3(1, .80, .62), vec3(.72, .84, 1), hash(i + 13.));
  return tint * tw * bright * (.25 + 5. * big) * exp(-r * r / (.45 + 1.3 * big)); }
// light → screen, with a little grain that hides steps in dark gradients
vec3 develop(vec3 c, float exposure) {
  c = mix(max(c, 0.), dot(max(c, 0.), vec3(.35, .45, .20)) * vec3(.42, .88, 1.62), .80 * frost) * exposure;         // frost: FREEZE holds the place
  c = c * (1. + c * .12) / (1. + c); vec2 e = uv - .5; c *= 1. - .55 * dot(e, e);
  return pow(c, vec3(1. / 2.1)) + (hash(gl_FragCoord.xy + fract(t) * 61.) - .5) / 160.; }
vec4 finish(vec3 c, float exposure) { return vec4(develop(c, exposure), 1); }
`;
// a dot: x, y, size (px), red, green, blue
const DOT_V = `#version 300 es
in vec3 d; in vec3 c; out vec3 k; void main() { gl_Position = vec4(d.xy, 0, 1); gl_PointSize = d.z; k = c; }`;
const DOT_F = `#version 300 es
precision highp float; in vec3 k; out vec4 o; uniform float disc;
void main() { vec2 p = gl_PointCoord * 2. - 1.; float r = length(p);
  o = vec4(k * (disc > .5 ? (1. - smoothstep(.82, .98, r)) * (.72 + .28 * smoothstep(.3, .85, r)) : exp(-r * r * 4.)), 0); }`;

function program(v, f, names) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
  }
  names.forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p);
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) ?? 0;
  for (let i = 0; i < n; i++) { const { name, type } = gl.getActiveUniform(p, i); u[name.replace('[0]', '')] = { at: gl.getUniformLocation(p, name), type }; }
  return { p, u };
}
function set(prog, values) {
  for (const [k, v] of Object.entries(values)) {
    const u = prog.u[k];
    if (!u) continue;                                       // not every shader uses everything
    const list = typeof v === 'number' ? [v] : v;
    if (u.type === gl.SAMPLER_2D) gl.uniform1i(u.at, v);
    else gl[{ [gl.FLOAT]: 'uniform1fv', [gl.FLOAT_VEC2]: 'uniform2fv', [gl.FLOAT_VEC3]: 'uniform3fv', [gl.FLOAT_VEC4]: 'uniform4fv' }[u.type]](u.at, list);
  }
}
async function load(base) {
  const get = async f => { const r = await fetch(base + f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r; };
  look = await import(base + 'look.js');
  const [p, ...pics] = await Promise.all([get('place.json').then(r => r.json()),
    ...Object.values(look.pictures).map(f => get(f + '.webp').then(r => r.blob()).then(b => createImageBitmap(b, { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' })))]);
  place = p;
  { const { pitch = 0, lens = 26 } = p.camera ?? {}; vanish = .5 + Math.tan(pitch) / (36 / lens) * p.size[0] / p.size[1]; }
  scene = look.create(place);
  return pics;
}
// a look with `sets` can show other pictures in some places of its shader ({ set: n } in what the page tells): they are fetched and laid over the ones before
// what a look with a painter needs; again after the graphics chip has forgotten everything (the browser still has the files)
let painter = null;
async function hire() {
  if (!look.painter) return;
  const got = await Promise.all(Object.entries(look.files).map(async ([k, f]) => { const r = await fetch(folder + f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return [k, await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })]; }));
  painter = look.painter(gl, Object.fromEntries(got), place); for (const [, p] of got) p.close();
}
let sceneId = '', folder = '', worn = 0, order = Promise.resolve(), laid = null, wears = {};
async function wear(n, pics) {
  const files = look.sets?.[n]; if (!files || n === worn) return;
  const names = Object.keys(look.pictures), got = await Promise.all(Object.entries(files).map(async ([k, f]) => { const r = await fetch(`${folder}${f}.webp`); if (!r.ok) throw new Error(`${f}: ${r.status}`); return [names.indexOf(k), f, await createImageBitmap(await r.blob(), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' })]; }));
  for (const [i, , pic] of got) pics[i] = pic; worn = n; wears = files; if (gl.isContextLost()) return;
  gl.useProgram(main.p); for (const [i, f, pic] of got) { gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic); gl.generateMipmap(gl.TEXTURE_2D); set(main, { ['g_' + names[i]]: place.gain[f] }); }
}
function build(pics) {
  const names = Object.keys(look.pictures), heads = COMMON + names.map(n => `uniform sampler2D ${n}; uniform float g_${n};\n`).join('');
  main = program(VERT, heads + look.frag, ['p']); top = look.top && program(VERT, heads + look.top, ['p']); last_ = look.last && program(VERT, heads + look.last, ['p']); dots = program(DOT_V, DOT_F, ['d', 'c']);
  const { height = 1.5, pitch = 0, lens = 26 } = place.camera ?? {}, fixed = { aspect: place.size[0] / place.size[1], camera: [height, pitch, 36 / lens] };
  names.forEach((k, i) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pics[i]);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
    fixed[k] = i; fixed['g_' + k] = place.gain[wears[k] ?? look.pictures[k]];
  });
  for (const p of [main, top, last_]) if (p) { gl.useProgram(p.p); set(p, fixed); }
  buf = [gl.createBuffer(), gl.createBuffer()];
  gl.bindBuffer(gl.ARRAY_BUFFER, buf[0]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
}

// the camera close to the rack (near = 1) or back where the whole place is seen (0): the closer a layer, the larger it is from near by.
// It grows from the point everything runs towards, on the horizon (vanish)
const DOLLY = 0.36;
let near = 0, nearGoal = 0, vanish = 0.5, eye = [.5, .5, 1], screen = null, tip = [0, 0, 0], tipGoal = [0, 0, 0], led = null;      // led: how the pull-back's camera is tipped, [angle, how far in]
function fill(prog, values) {
  gl.useProgram(prog.p); set(prog, values);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf[0]); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
// where a DRAWPAD's square hangs in the picture, unless the scene's look says (look.paint): its middle, width, how far away
const PAINTS = { x: 0.5, y: 0.36, w: 0.26, depth: 0.6 };
const now = new Float32Array(8), replay = new Replay(), ice = new Ice(), echo = new Echo(), brush = new Brush(), glitch = new Glitch(), dark = new Dark(), brushwork = new Brushwork(), pieces = new Pieces(piece => postMessage({ piece })), film = new Film(), clock = () => (performance.timeOrigin + performance.now()) / 1000; let lit = null;
function draw(dt) {
  // the music, eased once more: light is slower than sound
  heard.forEach((v, i) => { now[i] += (v - now[i]) * (1 - Math.exp(-dt * (i === 3 ? 22 : i > 3 ? 2 : 9))); });
  const m = { low: now[0], mid: now[1], high: now[2], hit: now[3], level: now[4], unfold: now[5], x: now[6], y: now[7] };
  const shape = size[0] / size[1], r = led ? led[0] : still ? 0 : askew(tip, performance.now()), cr = Math.cos(r), sr = Math.sin(r), lens = [eye[0], eye[1], eye[2] * (led ? led[1] : zoomed(r, tip, shape))];
  const { cw, ch, x, y } = framed(size, place.size[0] / place.size[1]), when = clock(), world = still ? { dt, jump: 0 } : ice.step(when, dt);
  for (let i = 0; i < world.jump; i++) { time += 1 / FPS; scene.frame(1 / FPS, time, at, m); }                  // a new moment: the world catches up
  time += world.dt;
  brush.step(world.dt);
  const made = scene.frame(world.dt, time, at, m), painted = brush.busy ? brush.dots(look.paint ?? PAINTS, place.size[0] / place.size[1]) : null;
  if (painted) made.dots = [...(made.dots ?? []), ...painted];
  const live = { ...made, music: now.slice(0, 4), mood: now.slice(4), time }, seen = still ? live : ice.look(live);
  // while a BEAT REPEAT repeats, what's seen is the moment that's heard again
  if (!still) replay.keep(when, seen);
  const gone = still ? 0 : dark.step(when, dt);      // a TSALAL MACHINE takes the light too, off the rack as well
  const { values: own, dots: shown = [], glow, lamp: lit_, music, mood, time: t } = (!still && replay.look(when, dt, look.steady)) || seen;
  const values = { ...own, frost: ice.frost }, list = [...shown], cold = ice.frost * 0.8, white = lit_.c[0] * .35 + lit_.c[1] * .45 + lit_.c[2] * .2;
  const lamp = { ...lit_, c: lit_.c.map((v, i) => (v + (white * [.45, .88, 1.55][i] - v) * cold) * (1 - .85 * gone)) };
  // a DELAY echoes the small lights too: where they were one, two, three echo times ago, to the left and the right
  if (!still && echo.step(when, dt) > 0.02) for (let k = 0; k < COPIES; k++) {
    const s = echo.s[k], old = s > 0.03 && replay.before(when - (k + 1) * echo.set.secs), side = (k % 2 ? 1 : -1) * echo.set.width * .010 * (k + 1);
    if (old) for (const d of old.dots ?? []) list.push({ ...d, x: d.x + side, y: d.y - (1 - echo.set.width) * .012 * (k + 1), c: d.c.map(v => v * s) });
  }
  Object.assign(values, { crop: [cw, ch], offset: [x, y], px: ch / canvas.height * lens[2], lens, roll: [cr, sr], dolly: [near * DOLLY, vanish], t, scroll: at[0], mouse: [at[1], at[2]], music, mood });
  // where a point of the picture is in the window
  const seenAt = (X, Y, depth) => { const m = 1 - near * DOLLY * depth; const s = [(.5 + (X - .5) / m - x - at[1] * depth * .012) / cw, (vanish + (Y - vanish) / m - y - at[0] * depth * .085 - at[2] * depth * .004) / ch]; const [X_, Y_] = s.map((v, i) => (v - lens[i]) / lens[2]); return [.5 + (X_ * shape * cr - Y_ * sr) / shape, .5 + X_ * shape * sr + Y_ * cr]; };
  // a film on its screen: into the picture, and as a second lamp for the rack
  if (film.busy && look.film && screen) { const unit = Object.keys(look.pictures).length; film.step(dt, when); film.draw(gl, buf[0], unit); Object.assign(values, film.values(unit, screen)); }
  else if (look.film) Object.assign(values, { film: Object.keys(look.pictures).length, reel: [0, 0, 0, 0] });
  if (painter) Object.assign(values, painter.draw(own, Object.keys(look.pictures).length, { music, mood }, still));
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.disable(gl.BLEND);
  fill(main, values);
  const stood = () => { if (!pieces.busy) return; const zoom = d => 1 - near * DOLLY * d; pieces.draw(gl, { W: canvas.width, H: canvas.height, dt: still ? 0 : dt, time: when, id: sceneId, seenAt, tall: d => canvas.height / ch / lens[2] / zoom(d), lamp, frost: ice.frost, level: m.level, back: (X, Y, d) => { const a = (X - .5) * shape, b = Y - .5, s = [(a * cr + b * sr) / shape * lens[2] + lens[0], (b * cr - a * sr) * lens[2] + lens[1]], k = zoom(d); return [.5 + (s[0] * cw + x + at[1] * d * .012 - .5) * k, vanish + (s[1] * ch + y + at[0] * d * .085 + at[2] * d * .004 - vanish) * k]; } }); };
  const { over } = GROUNDS[sceneId] ?? {}; if (!over) stood();
  gl.enable(gl.BLEND);
  if (list.length) {
    // dots are given in the picture: { x, y, depth, size (share of the picture's width), c: [r, g, b] }
    const pts = new Float32Array(list.length * 6);
    list.forEach((d, i) => {
      const [X, Y] = seenAt(d.x, d.y, d.depth);
      pts.set([X * 2 - 1, 1 - Y * 2, Math.max(2, d.size / cw / lens[2] * canvas.width), ...d.c], i * 6);
    });
    gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(dots.p); set(dots, { disc: look.discs ? 1 : 0 });
    gl.bindBuffer(gl.ARRAY_BUFFER, buf[1]); gl.bufferData(gl.ARRAY_BUFFER, pts, gl.DYNAMIC_DRAW);
    for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
    gl.drawArrays(gl.POINTS, 0, list.length);
  }
  if (top) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); fill(top, values); }
  if (over) stood();
  if (look.brushwork && plainTill < performance.now()) brushwork.draw(gl, buf[0], when, look.brushwork, [x, y, at[1] * .004, near * DOLLY * .3, r * .5, ...lens.map(v => v * .5)], still);      // one brush over all of it
  if (last_ && values.sung > .003) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); fill(last_, values); gl.disable(gl.BLEND); }      // what isn't painted: a look's `last`, while its `sung` is up
  if (!still && glitch.busy) { glitch.step(when); glitch.draw(gl, buf[0], when); }      // a GLITCHER, over all of it
  if (!still) dark.draw(gl, buf[0], when);      // a TSALAL MACHINE, over that
  // the page tells where the rack is in pieces (scrolling sends only the rack): no light until it has told everything
  const [lx, ly] = seenAt(lamp.x, lamp.y, lamp.depth);
  lampNow = { at: [lx, ly], c: lamp.c, power: lamp.power, reach: lamp.reach };
  if (shine && room?.boxes && amount > 0) lit = shine(dt, t, plainTill > performance.now() ? { ...room, relief: false } : room, { ...lamp, x: lx, y: ly, film: film.busy && look.film && screen ? { at: seenAt(screen.x + screen.w / 2, screen.y + screen.h / 2, screen.depth), l: film.l, r: film.r, power: film.light, small: film.small, count: film.count } : null }, music, mood, amount, [at[1], at[2]], replay, ice.frost, echo);
  return glow;
}
let beat = null;
const waiting = [];      // told before the place was there
let lampNow = null;       // the same lamp for the cables, which the page draws
let late = 0, plainTill = 0;      // real light (relief.webp) eases off for a minute on a computer that has been under 18 pictures a second for some five seconds
let resting = false;      // something covers the whole page (RIDE)
function loop(now) {
  if (still) return;
  requestAnimationFrame(loop);
  if (!ready || resting || now - last < 1000 / FPS - 4) return;
  const gap = now - last; if (gap < 4000) late = gap > 55 ? late + gap : Math.max(0, late - gap * 2);      // longer: nobody was looking
  if (late > 5000) { late = 0; plainTill = now + 60000; }
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  tip.forEach((v, i) => { tip[i] += (tipGoal[i] - v) * (1 - Math.exp(-dt * (i === 2 ? 14 : 5))); });
  goal.forEach((g, i) => { if (i) g = glance(g, tipGoal[i - 1] * (i === 1 ? 1 : -1)); at[i] += (g - at[i]) * (1 - Math.exp(-dt * (i ? 2.5 : 7))); });
  near += (nearGoal - near) * (1 - Math.exp(-dt * 4));
  const glow = draw(dt);
  if (glow != null && now - reportAt > 66) { reportAt = now; postMessage({ glow, lamp: lampNow }); }      // the same light falls on the gear
}
const fit = () => { const k = Math.min(1, WIDEST / size[0]); canvas.width = Math.max(1, Math.round(size[0] * k)); canvas.height = Math.max(1, Math.round(size[1] * k)); };

onmessage = async ({ data: m }) => {
  try {
    if (m.canvas) {
      canvas = m.canvas; sceneId = m.id; size = m.size; still = m.still; near = nearGoal = m.near ?? 0; screen = m.screen ?? null; fit();
      gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
      if (!gl) throw new Error('no WebGL');
      const pics = laid = await load(folder = m.base); build(pics); await hire(); for (const w of waiting) { if (w.set != null) await wear(w.set, pics).catch(err => console.warn('the scene:', err.message)); scene.tell?.(w); }
      try { shine = createLight(m.cast, m.flare, m.gleam, () => { if (still && ready) draw(0); }); } catch (err) { postMessage({ dull: err.message }); }      // the scene works without it
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ready = false; pieces.lost(); });
      canvas.addEventListener('webglcontextrestored', async () => { try { build(pics); await hire(); ready = true; } catch (err) { postMessage({ error: err.message }); } });
      ready = true; time = 40; scene.beat?.(beat);
      if (still) draw(0); else requestAnimationFrame(loop);
      postMessage({ ready: true });
    }
    if (m.coat) { coat(m.coat); if (still && ready) draw(0); }
    if (m.piece) { pieces.tell(m.piece); if (still && ready) draw(0); }
    if (m.resize) { size = m.resize; if (canvas) { fit(); if (ready && !resting) draw(0); } }
    if (m.scroll != null) goal[0] = m.scroll;
    if (m.near != null) { nearGoal = m.near; if (m.now || still) near = m.near; if (still && ready) draw(0); }
    if (m.tip) tipGoal = m.tip;
    if (m.led !== undefined) led = m.led;
    if (m.lens) { eye = m.lens; if (m.cut && ready && !resting) draw(0); }                // a cut: the picture changes with the rack, not a moment later
    if (m.film) { film.tell(m.film, clock()); if (still && ready) { film.hang = film.goal; if (film.to) Object.assign(film, film.to); draw(.2); } }
    if (m.rest != null) resting = m.rest;
    if (m.mouse) [goal[1], goal[2]] = m.mouse;
    if (m.heard) heard = m.heard;
    if (m.beat !== undefined) { beat = m.beat; scene?.beat?.(beat); }
    if (m.repeat) replay.tell(m.repeat);
    if (m.hold !== undefined) ice.tell(m.hold);
    if (m.echo !== undefined) echo.tell(m.echo, clock());
    if (m.paint) brush.tell(m.paint, clock());
    if (m.glitch) glitch.tell(m.glitch);
    if (m.dark !== undefined) dark.tell(m.dark, clock());
    if (m.room) room = { ...room, ...m.room };
    if (m.amount != null) amount = m.amount;
    if (still && ready && (m.room || m.amount != null || m.scroll != null)) { if (m.scroll != null) at[0] = m.scroll; draw(0); }
    if (m.pop && scene && !still && !ice.frozen) scene.pop?.(m.pop);       // something was heard
    if (m.tell && !scene) waiting.push(m.tell);
    if (m.tell && scene) { const say = () => { scene.tell?.(m.tell); if (still && ready) draw(0); }; if (m.tell.set != null && m.tell.set !== worn && ready) order = order.then(() => wear(m.tell.set, laid)).then(say, err => console.warn('the scene:', err.message)); else order = order.then(say); }      // the page has something to say that only this place understands
    if (m.time && ready) {                                // for measuring: the cost of n frames, waiting for the graphics chip
      const px = new Uint8Array(4), t0 = performance.now(); for (let i = 0; i < m.time; i++) { draw(1 / FPS); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); lit?.wait(); }
      const d = gl.getExtension('WEBGL_debug_renderer_info');
      postMessage({ cost: (performance.now() - t0) / m.time, size: [canvas.width, canvas.height], on: d && gl.getParameter(d.UNMASKED_RENDERER_WEBGL) });
    }
    if (m.test && ready && m.test.skip) { for (let i = 0; i < m.test.skip * FPS; i++) { time += 1 / FPS; scene.frame(1 / FPS, time, at, { low: 0, mid: 0, high: 0, hit: 0, level: 0, unfold: 0, x: 0, y: 0 }); } draw(0); }      // jump ahead
  } catch (err) { postMessage({ error: err.message }); }
};
