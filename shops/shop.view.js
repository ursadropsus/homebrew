// A shop one can walk about in (docs/career.md): over the whole window, on foot, while the rack is quiet and the page rests (body.riding, as for TRACK WORLD).
// A tiny dot in the middle is where one looks: a module there says its name and price. A click takes it off its place, the real thing, to turn it round; another puts it back.
// The room's light was worked out in Blender once (shops/<id>/make.py --only light, rest) and lies on it as a picture; modules are never part of that: each brings its own shape
// and colours (shops/goods, made by goods.py) and is lit here, by the lamp over its place and by what is all round (`round`). So a module can go anywhere.
// How a frame is made: the room upside down into a small picture (the polished floor), then the room, then what is held, then both together with glow and film.
import * as THREE from '../kit/three/three.module.js';
import { NIGHT_COMMON, NIGHT_VERT, NIGHT_FRAG, fireside } from './night.js';      // a shop under the open sky: what is different there
import { ALLEY_COMMON, ALLEY_VERT, ALLEY_FRAG, backstreet } from './alley.js';
import { ORBIT_COMMON, ORBIT_VERT, ORBIT_FRAG, station } from './orbit.js';
import { FOUNDRY_COMMON, FOUNDRY_VERT, FOUNDRY_FRAG, cathedral } from './foundry.js';
import { BEACH_COMMON, BEACH_VERT, BEACH_FRAG, settlement } from './beach.js';
import { STRIP_COMMON, STRIP_VERT, STRIP_FRAG, lateshift } from './strip.js';

// shops that aren't rooms: their shaders, their pictures (beside room.bin and round.webp), and who puts them together
const OPEN = { market: { common: NIGHT_COMMON, vert: NIGHT_VERT, frag: NIGHT_FRAG, set: fireside, maps: ['ground', 'map0', 'map1'], exposure: 1.9, far: 260 }, alley: { common: ALLEY_COMMON, vert: ALLEY_VERT, frag: ALLEY_FRAG, set: backstreet, maps: ['street', 'map0', 'map1', 'signs'], second: true, exposure: 1.9, far: 520 },
  orbit: { common: ORBIT_COMMON, vert: ORBIT_VERT, frag: ORBIT_FRAG, set: station, maps: ['map0', 'map1', 'col0', 'col1', 'prints', 'round2', 'round3'], second: true, fine: true, exposure: 2.15, far: 520 },
  foundry: { common: FOUNDRY_COMMON, vert: FOUNDRY_VERT, frag: FOUNDRY_FRAG, set: cathedral, maps: [...['map', 'col', 'dash'].flatMap(k => [0, 1, 2].map(i => k + i)), 'round2', 'round3', 'round4'], second: true, fine: true, exposure: 1.95, far: 520 },
  beach: { common: BEACH_COMMON, vert: BEACH_VERT, frag: BEACH_FRAG, set: settlement, maps: ['ground', 'land', 'rock', 'map0', 'map1', 'map2', 'gate', 'clouds', 'round2'], second: true, fine: true, backs: true, exposure: 2.1, far: 1800 },
  strip: { common: STRIP_COMMON, vert: STRIP_VERT, frag: STRIP_FRAG, set: lateshift, maps: ['map0', 'map1', 'map2', 'floor', 'dash1', 'dashfloor', 'prints', 'round2'], second: true, fine: true, keen: true, backs: true, exposure: 1.95, far: 1900 } };

const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', ArrowLeft: 'left', ArrowRight: 'right', ShiftLeft: 'run', ShiftRight: 'run', KeyQ: 'turnl', KeyR: 'turnr' };      // Q and R: for whoever has no mouse
const REACH = 3.6, SEE = 6, PACE = 2.1, RUN = 1.8, SPEEDS = [0.35, 0.5, 0.7, 0.85, 1, 1.25, 1.6, 2, 2.6], MOUSE = 0.0013, BODY = 0.2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (dt, k) => 1 - Math.exp(-dt * k);
const TYPES = { uint16: Uint16Array, uint32: Uint32Array, uint8: Uint8Array, int8: Int8Array };

// ---------- files ----------
async function shapes(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url.pathname ?? url}: ${r.status}`);
  const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
  for (const p of head.parts) {
    const g = p.shape = new THREE.BufferGeometry(), arr = ([at, type, k], count) => new TYPES[type](b, 4 + n + at, count * k);
    for (const [name, d] of Object.entries(p.data)) g.setAttribute({ at: 'position', n: 'normal' }[name] ?? name, new THREE.BufferAttribute(arr(d, p.count), d[2], true));
    g.setIndex(new THREE.BufferAttribute(arr([p.index[0], p.index[1], 1], p.index[2]), 1));
    const [x, y, z, w, h, d] = p.box; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x + w / 2, y + h / 2, z + d / 2), Math.hypot(w, h, d) / 2);
  }
  return head;
}
async function picture(url, wrap = THREE.ClampToEdgeWrapping) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const t = new THREE.Texture(await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
  t.flipY = false; t.wrapS = t.wrapT = wrap; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t;
}

// ---------- how everything looks ----------
const COMMON = `uniform float flip, time, mixed; uniform vec3 eye, sun, sunc, high, oculus; uniform vec2 pane; uniform sampler2D around, around2, sky, sky2, wool; uniform vec3 boxes[6];
vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec2 over(vec3 d) { return vec2(.5 + atan(d.x, -d.z + (abs(d.x) + abs(d.z) < 1e-5 ? 1e-4 : 0.)) / 6.2831853, .5 + asin(clamp(d.y, -1., 1.)) / 3.14159265); }
// what shines back at a place: the all-round picture of the room it is in, looked up where the reflected line really meets the room's walls
vec3 shine(vec3 p, vec3 d, float lod) {
  bool far = p.z < boxes[4].z + .02; vec3 lo = far ? boxes[3] : boxes[0], hi = far ? boxes[4] : boxes[1], from = far ? boxes[5] : boxes[2]; d += vec3(1e-4);
  vec3 q = clamp(p, lo + .01, hi - .01), t = (mix(lo, hi, step(0., d)) - q) / d; d = normalize(q + d * min(t.x, min(t.y, t.z)) - from);
  return lin(far ? textureLod(around2, over(d), lod).rgb : textureLod(around, over(d), lod).rgb) * 4.; }
// the three arches of glass: pane = half their width and where their bow begins, high = the middle of each, oculus = the hole in the dome
vec2 thrown(vec3 p) { float k = (boxes[1].x - p.x) / sun.x; return vec2(-p.z - sun.z * k, p.y + sun.y * k); }
float sunny(vec3 p) { vec2 q = thrown(p); float a = 0.; for (int i = 0; i < 3; i++) { float u = abs(q.x - high[i]), d = q.y > pane.y ? length(vec2(u, q.y - pane.y)) : u; a += smoothstep(.02, -.02, d - pane.x); } return a * step(.62, q.y); }
// how much of the line from a to b lies in the sun. Seen along the sunlight it is a line across the windows, so this is exact and needs no steps
float within(vec2 o, vec2 d, vec2 lo, vec2 hi) { d += vec2(1e-5); vec2 a = (lo - o) / d, b = (hi - o) / d, n = min(a, b), f = max(a, b); return max(0., min(1., min(f.x, f.y)) - max(0., max(n.x, n.y))); }
float shafts(vec3 a, vec3 b) {
  vec2 o = thrown(a), d = thrown(b) - o + vec2(1e-5); float s = 0.;
  for (int i = 0; i < 3; i++) {
    s += within(o, d, vec2(high[i] - pane.x, .62), vec2(high[i] + pane.x, pane.y)); vec2 q = o - vec2(high[i], pane.y); float A = dot(d, d), B = dot(q, d), D = B * B - A * (dot(q, q) - pane.x * pane.x);
    if (D > 0.) { D = sqrt(D); float t0 = max(0., (-B - D) / A), t1 = min(1., (-B + D) / A), t = (pane.y - o.y) / d.y; if (d.y > 0.) t0 = max(t0, t); else t1 = min(t1, t); s += max(0., t1 - t0); }
  } return s * length(b - a); }
float column(vec3 a, vec3 b) { vec2 o = a.xz - vec2(oculus.x, -oculus.y), d = b.xz - a.xz + vec2(1e-5); float A = dot(d, d), B = dot(o, d), s = 0.; for (int i = 0; i < 4; i++) { float R = oculus.z * (.55 + .2 * float(i)), D = B * B - A * (dot(o, o) - R * R); if (D > 0.) { D = sqrt(D); s += max(0., min(1., (-B + D) / A) - max(0., (-B - D) / A)); } } return s * .25 * length(b - a); }
vec3 haze(vec3 a, vec3 b) {      // dust in the light: denser here and there, slowly moving
  vec3 w = normalize(b - a); float streak = 0., to = max(0., dot(w, sun)); for (int i = 0; i < 4; i++) { vec2 q = thrown(mix(a, b, (float(i) + .5) / 4.)); streak += textureLod(wool, q * vec2(.16, .11) + time * vec2(.0017, .0006), 1.).g; }      // streaks that run along the light
  return sunc * shafts(a, b) * (.12 + 2.2 * smoothstep(.5, .74, streak / 4.)) * (.0005 + .0017 * pow(to, 5.)) + vec3(.5, .56, 1.) * column(a, b) * .026; }
vec3 heaven(vec3 d) {
  vec2 q = d.xz / max(.3, d.y), u = vec2(.5 + atan(d.z, d.x) / 3.6, .5 + asin(clamp(d.y, -1., 1.)) / 1.8); float w = textureLod(wool, q * .5 + time * vec2(.0022, .0013), 0.).r * .65 + textureLod(wool, q * 1.7 - time * vec2(.003, .001), 0.).g * .35;
  return mix(mix(textureLod(sky, u, 0.).rgb, textureLod(sky2, u, 0.).rgb, mixed), mix(vec3(.13, .2, .55), vec3(1., .74, .76), smoothstep(.5, .78, w)) * 1.1, step(.68, d.y)); }
`;
const VERT = `${COMMON} uniform vec3 low, span; attribute vec4 ink, rough; attribute vec2 spot, tile; varying vec3 wp, wn, vo; varying vec4 vink; varying float vr; varying vec2 vspot, vtile, vuv2;
void main() { vo = low + position * span; vec4 p = modelMatrix * vec4(low + position * span, 1.); gl_Position = projectionMatrix * viewMatrix * p; wp = p.xyz; wn = mat3(modelMatrix) * normal; wp.y *= flip; wn.y *= flip; vink = ink; vr = rough.x; vspot = spot; vtile = tile * 40. - 20.; vuv2 = uv; }`;
const FRAG = `${COMMON} uniform sampler2D light, tiles, pic, mirror; uniform float top, loud, all; uniform vec2 res; uniform vec3 lamp, lampc; uniform float HELD; varying vec3 wp, wn, vo; varying vec4 vink; varying float vr; varying vec2 vspot, vtile, vuv2;
float schlick(float f, float c) { return f + (1. - f) * pow(1. - c, 5.); }
void main() {
  vec3 n = wn / max(length(wn), 1e-5), e = vec3(eye.x, eye.y * flip, eye.z), v = normalize(e - wp); if (dot(n, v) < 0.) n = -n; float nv = clamp(dot(n, v), .001, 1.); vec3 r = reflect(-v, n), c = vec3(0.), nx = dFdx(wn), ny = dFdy(wn); float a = 1., bend = min(1., sqrt(dot(nx, nx) + dot(ny, ny))), fine = length(fwidth(vo));      // bend: how much the surface turns within a pixel. What turns a lot shines broadly, or thin rims look like rope; fine: how much of the thing one pixel covers, for the same reason
#if KIND == 0 || KIND == 1 || KIND == 2 || KIND == 14        // the room: 0 plain, 1 wood, 2 the floor, 14 marble (ROUND: its light lies at its corners)
  #ifdef ROUND
  vec3 li = lin(vink.rgb) * loud;
  #else
  vec3 li = lin(texture2D(light, vspot).rgb) * top;
  #endif
   float open = clamp(dot(li, vec3(.5)), 0., 1.);
  #if KIND == 0
  c = lin(vink.rgb) * li + shine(wp, r, 4.5) * schlick(.03, nv) * SATIN * open;
  #elif KIND == 1
  c = lin(texture2D(tiles, vtile / 2.).rgb) * li + shine(wp, r, 2.2) * schlick(.045, nv) * .8 * clamp(.2 + open, 0., 1.);
  #elif KIND == 14
  vec3 w = pow(abs(n), vec3(5.)); w /= w.x + w.y + w.z; vec3 q = vo * .62; c = lin(texture2D(tiles, q.zy + .31).rgb * w.x + texture2D(tiles, q.xz).rgb * w.y + texture2D(tiles, q.xy + .17).rgb * w.z) * li;
  c += shine(wp, r, 1.6 + bend * 5.) * schlick(.05, nv) * .8 * clamp(.25 + open, 0., 1.);
  #else
  float far = length(e - wp); c = lin(texture2D(tiles, vtile / 2.).rgb) * li;
  c = mix(c, textureLod(mirror, vec2(gl_FragCoord.x, gl_FragCoord.y) / res, clamp(2.3 - far * .2, .5, 2.3)).rgb, schlick(.085, nv) * .9);
  #endif
#elif KIND == 3                                // small things that carry their light with them
  c = lin(vink.rgb) * loud;
#elif KIND == 4                                // a drawing in ink on paper
  c = lin(vink.rgb) * loud * mix(vec3(.88, .78, .58), vec3(.024, .007, .009), texture2D(pic, vuv2).a);
#elif KIND == 5                                // brass
  c = vec3(.652, .361, .072) * (shine(wp, r, 2.2 + bend * 4. + min(2.5, fine * 400.)) * 1.15 + .02) + (1. - vec3(.652, .361, .072)) * shine(wp, r, 2.2 + bend * 4. + min(2.5, fine * 400.)) * pow(1. - nv, 5.);
#elif KIND == 6                                // what shines by itself
  c = lin(vink.rgb) * mix(2.2, 3.4, nv);
#elif KIND == 7 || KIND == 8 || KIND == 9      // a module: 7 its front picture, 8 one colour, 9 glass
  vec3 base = lin(vink.rgb), to = lamp - wp; float metal = vink.a, d2 = dot(to, to); to /= sqrt(d2); float nl = max(dot(n, to), 0.), rg = clamp(max(sqrt(vr * vr + bend * .8), metal * min(.62, fine * 34.)), .08, 1.);
  #if KIND == 7
  base = lin(texture2D(pic, vuv2).rgb); metal = 0.;
  #endif
  vec3 h = normalize(to + v), li = lampc / d2, sl = sunc * sunny(wp) * max(dot(n, sun), 0.) * (1. - HELD) * .32; float nh = max(dot(n, h), 0.), al = rg * rg + .003, dd = nh * nh * (al * al - 1.) + 1., spec = min(al * al / (3.14159 * dd * dd) * .25 / max(.25, nv + nl), 24.);
  vec3 f0 = mix(vec3(.04), base, metal), f = f0 + (1. - f0) * pow(1. - nv, 5.) * (1. - rg * .8);
  c = base * (1. - metal) * (shine(wp, n, 6.) * 1.5 * all + li * nl + sl) + shine(wp, r, 1. + rg * 5.) * f * mix(1., all, .5) * (.75 + .25 * metal) + li * nl * spec * f0;
  #if KIND == 9
  a = clamp(.07 + .75 * pow(1. - nv, 1.8) + dot(li * nl * spec * f0, vec3(.3)), 0., .85); c = shine(wp, r, .5) * (.7 + 1.6 * pow(1. - nv, 2.)) + vec3(.05, .07, .06) * pow(1. - nv, 2.) + li * nl * spec * f0;
  #endif
#elif KIND == 10                               // its little window: a slow wave in lamps
  vec2 g = vuv2 * res, q = floor(g), w = fract(g) - .5; float x = q.x / res.x, y = (sin(x * 11. + time * 1.4) * .5 + sin(x * 23. - time * .9) * .3) * .34 + .5, on = 1. - smoothstep(.0, 1.3, abs(q.y - floor(y * res.y)));
  c = vec3(1., .56, .2) * (on * 1.5 + .012) * smoothstep(.5, .28, max(abs(w.x), abs(w.y)));
#elif KIND == 11                               // what is outside: clouds, and the sun itself
  vec3 d = normalize(wp - e); c = heaven(d); float q = dot(d, sun); c += vec3(5., 3.2, 1.6) * smoothstep(.99955, .99975, q) * smoothstep(1.2, .35, dot(c, vec3(.33))) + vec3(1., .5, .22) * (.5 * pow(max(0., q), 400.) + .16 * pow(max(0., q), 24.));
#elif KIND == 15                               // the glass in the windows: the lamps of the room in it
  a = schlick(.05, nv) * .9; c = shine(wp, r, .6);
#elif KIND == 12                               // the soft shadow a module stands in
  vec2 q = abs(vuv2 - .5) * 2.; a = .62 * smoothstep(1., .35, q.x) * smoothstep(1., .2, q.y); c = vec3(.012, .006, .004);
#elif KIND == 13                               // fireflies
  float q = length(vuv2 - .5) * 2.; a = pow(max(0., 1. - q), 2.) * vink.a; c = vec3(1.6, 2.2, .45);
#endif
  #ifndef NOAIR
  c += haze(vec3(eye.x, eye.y * flip, eye.z), wp) * (1. - HELD) * a;
  #endif
  c = clamp(c, 0., 40.); c /= max(1., max(c.r, max(c.g, c.b)) / 5.); gl_FragColor = vec4(c, a);      // nothing impossible may get into the glow: it would spread as black blocks
}`;
// the clouds outside: a real volume, walked through once per pixel. Far too dear for every frame, so a picture of the whole view is renewed in small tiles, and the last two are mixed: they drift without a seam
const WOOL = `varying vec2 vUv; vec2 h2(vec2 p, float n) { p = mod(p, n); vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float ns(vec2 p, float n, float s) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i + s * 0. , n).x, h2(i + vec2(1, 0), n).x, f.x), mix(h2(i + vec2(0, 1), n).x, h2(i + vec2(1, 1), n).x, f.x), f.y); }
float wl(vec2 p, float n) { vec2 i = floor(p), f = fract(p); float d = 1.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y); d = min(d, length(g + h2(i + g, n) - f)); } return 1. - d; }
void main() { float a = 0., b = 0., c = 0., k = .5, n = 4.; for (int i = 0; i < 6; i++) { a += k * ns(vUv * n, n, 0.); b += k * wl(vUv * n, n); c += k * ns(vUv * n * 3. + 7., n * 3., 0.); k *= .5; n *= 2.; } gl_FragColor = vec4(a, b, c, wl(vUv * 32., 32.)); }`;
const CLOUDS = `uniform sampler2D wool; uniform vec3 sun; uniform float when; varying vec2 vUv;
float puff(vec3 p) {      // how dense it is there: a sea of cloud below us, out of which towers grow
  vec2 w = p.xz + vec2(when * 7., when * 3.); float big = smoothstep(.45, .68, textureLod(wool, w / 15000. + .15, 0.).r), tall = smoothstep(.4, .7, textureLod(wool, w / 4200. + .3, 1.).g), top = -400. + 170. * textureLod(wool, w / 2300., 1.).g + (big * tall * 900. + 60.) * smoothstep(900., 4200., length(p.xz)) - 60., d = (top - p.y) / 260.;
  if (d < -.75) return 0.; float y = p.y / 330.; vec2 q = w / 1500.; float fine = mix(textureLod(wool, q + floor(y) * vec2(.37, .17), 1.).g, textureLod(wool, q + (floor(y) + 1.) * vec2(.37, .17), 1.).g, smoothstep(0., 1., fract(y))), tiny = textureLod(wool, w / 420. + y * .31, 1.).g;
  return clamp((d + (fine - .6) * 2. + (tiny - .6) * .45) * 2.5, 0., 1.); }
void main() {
  float az = (vUv.x - .5) * 3.6, el = (vUv.y - .5) * 1.8; vec3 d = vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el)); float q = max(0., dot(d, sun)), h = d.y;
  vec3 low = mix(vec3(.62, .3, .46), vec3(1.25, .56, .26), pow(q, 2.5)), air = mix(low, vec3(.34, .24, .55), smoothstep(.02, .3, h)); air = mix(air, vec3(.09, .12, .4), smoothstep(.25, .9, h)); air += vec3(1.3, .6, .22) * pow(q, 14.) * .5;
  float thin = textureLod(wool, d.xz / max(.12, h + .14) * .16 + when * .0006, 0.).r * .7 + textureLod(wool, d.xz / max(.12, h + .14) * vec2(.5, .9), 0.).b * .3; air += vec3(.75, .36, .34) * smoothstep(.5, .8, thin) * smoothstep(.04, .3, h) * (.35 + q);
  vec3 c = vec3(0.); float through = 1., ph = .12 + .55 * pow(q, 8.) + .25 * pow(q, 2.), t = 180. + 17. * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); float away = 0., got = 0.;
  if (h < .35) for (int i = 0; i < 140; i++) {
    vec3 p = d * t; float st = 14. + t * .018; if (t > 15000. || through < .02 || (h > 0. && p.y > 620.)) break; if (p.y < 620.) { float n = puff(p);
      if (n > .01) { float dark = 0., l = 40.; for (int k = 0; k < 5; k++) { dark += puff(p + sun * l) * l * .8; l *= 1.8; } float lit = exp(-dark * .011) + .22 * exp(-dark * .0018), a = 1. - exp(-n * st * .02); float up = smoothstep(-420., 260., p.y);
        vec3 g = vec3(3.6, 1.6, .8) * lit * (ph + .16) * (1. - .55 * exp(-n * 5.)) + mix(vec3(.05, .035, .12), vec3(.15, .12, .32), up); c += through * a * g; away += through * a * t; got += through * a; through *= 1. - a; } }
    t += st; }
  float fog = got > 0. ? 1. - exp(-away / got / 9000.) : 0.; vec3 rim = mix(low, air, .35); gl_FragColor = vec4(mix(c, rim * (1. - through), fog) + through * (h < .0 ? rim : air), 1.); gl_FragColor.rgb *= .62; }`;
const LENS = `uniform sampler2D room, held; uniform float blur, dim, fade, time, ratio; uniform vec2 res; varying vec2 vUv;
#include <tonemapping_pars_fragment>
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  vec3 c = texture2D(room, vUv).rgb;
  if (blur > .002) { vec3 s = vec3(0.); for (int i = 0; i < 20; i++) { float k = sqrt((float(i) + .5) / 20.), a = float(i) * 2.39996; s += textureLod(room, vUv + vec2(cos(a), sin(a) * ratio) * k * .02 * blur, 1. + 2.4 * blur).rgb; } c = mix(c, s / 20., min(1., blur * 6.)); }
  vec3 g = vec3(0.); for (int i = 3; i < 7; i++) { float l = float(i), o = exp2(l) * .5; vec2 p = o / res; g += max(vec3(0.), (textureLod(room, vUv + p, l).rgb + textureLod(room, vUv - p, l).rgb + textureLod(room, vUv + vec2(p.x, -p.y), l).rgb + textureLod(room, vUv + vec2(-p.x, p.y), l).rgb) * .25 - .7); }
  c = (c + g * .11) * dim; vec4 h = texture2D(held, vUv); c = c * (1. - h.a) + h.rgb;
  c = AgXToneMapping(c); c = pow(max(c, vec3(0.)), vec3(1. / 2.2)); c = pow(c, vec3(1.27)); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.14);
  vec2 q = vUv - .5; c *= 1. - dot(q, q) * .34; c += (hash(gl_FragCoord.xy + fract(time) * 91.) - .5) * .013; gl_FragColor = vec4(c * fade, 1.);
}`;

// what(type) → { name, line (what it is, one short sentence), price (html, seen from afar), rows ([resource, cost, have] of the table), state (words instead of it: yours, on the house), free, can (it can be bought now) }: what the page knows of a module. buy(type) → { ok, text, more }, left(): one goes out (what was bought goes on the rack then). rest(on): the page rests; quiet(): the rack stops, and gives a function that starts it again
// what is held: how far from the eye (m), and from how near on the words make way for it
const AWAY = 1.05, NEAR = 1.12;
export function createStore({ what, failed = null, buy = null, left = () => {}, rest = () => {}, quiet = async () => () => {}, say = () => {} }) {
  let show = null;
  async function open(id, from = document.activeElement) {
    if (show) return; const here = new URL(`./${id}/`, import.meta.url), goods = new URL('./goods/', import.meta.url), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const box = document.createElement('div'); box.className = 'ride store'; box.tabIndex = -1; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'a shop to walk about in');
    box.innerHTML = `<canvas></canvas><i class="sdot"></i><p class="sglance" aria-live="polite"><b></b><em></em><span></span></p><div class="sinfo"><h2></h2><p class="sline"></p><table><thead><tr><td></td><th scope="col">Cost</th><th scope="col">Have</th><th scope="col">Left</th></tr></thead><tbody></tbody></table><p class="sstate"></p><p class="sbuy"><span></span><u></u></p></div>
      <p class="shint"></p><div class="sload" role="progressbar" aria-label="opening the shop"><span>the lights are coming on</span><i><u></u></i></div><div class="smenu" role="group" aria-label="controls"><dl>${[['Look', 'Mouse'], ['Walk', 'W A S D'], ['Faster', 'Shift'], ['Pick up, put back', 'Click or E'], ['Bring closer', 'Wheel'], ['Buy', 'Hold E'], ['Mouse speed', '<button data-by="-1" aria-label="slower">−</button><output></output><button data-by="1" aria-label="faster">+</button>']].map(([what, how]) => `<div><dt>${what}</dt><dd>${how}</dd></div>`).join('')}</dl><button class="sleave">Esc again to leave</button></div>`;
    document.body.append(box); const $ = q => box.querySelector(q), canvas = $('canvas');
    let over = false, start = null; const mine = []; const keep = x => (mine.push(x), x);
    let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' }); } catch { box.remove(); say('no 3D here', 'this browser has no WebGL for it', 3500); failed?.(); return; }
    renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false; renderer.info.autoReset = false;

    // ---------- hands ----------
    const keys = new Set(), taps = new Set(), me = { x: 0, z: 0, vx: 0, vz: 0, look: 0, tilt: -0.04, gone: 0 }; let locked = false, loose = false, had = false, asking = false, menu = false, freed = 0, edge = 0, frame = 0, last = performance.now(), sharp = 1, slow = 0, ready = false, hinted = 0;
    const hold = { it: null, t: 0, on: false, x: 0, y: 0, vx: 0, vy: 0, near: 1, close: 0, can: false }; let aim = null, buying = null, card = 0.62;
    // the mouse is caught as in any first-person game: asked for on the way in, and by any click or step after esc gave it back. `loose`: this browser never gives it
    // (the desktop app's own pane), so the mouse steers uncaught, and at the edge of the window one goes on turning
    let pace = 4; try { pace = clamp(Math.round(+(localStorage.getItem('homebrew.studio.store.mouse') ?? 4)), 0, SPEEDS.length - 1) || 0; } catch {}
    const live = () => (locked || loose) && !menu, shown = () => { box.classList.toggle('locked', live()); box.classList.toggle('loose', loose); box.classList.toggle('paused', ready && !live()); };
    // esc: the mouse is free and the controls are there to read; esc once more leaves, a click or a step goes on
    const controls = on => { if (menu === on) return; menu = on; if (on) { keys.clear(); edge = 0; buying = null; fill(0); back(); $('.smenu output').textContent = pace + 1; } box.classList.toggle('menu', on); shown(); };
    const quicker = by => { pace = clamp(pace + by, 0, SPEEDS.length - 1); try { localStorage.setItem('homebrew.studio.store.mouse', pace); } catch {} $('.smenu output').textContent = pace + 1; if (!menu) hint(`mouse speed ${pace + 1} of ${SPEEDS.length}`, 2); };
    async function grab(clicked = true) {
      if (live() || asking || over) return; asking = true; let raw = true;
      for (let i = 0; i < 9 && !over && !menu && document.pointerLockElement !== canvas; i++) {      // Chrome says no for about a second after esc
        try { await canvas.requestPointerLock(raw ? { unadjustedMovement: true } : undefined); await new Promise(ok => setTimeout(ok, 30)); if (document.pointerLockElement === canvas) break; }
        catch (err) { if (err.name === 'NotSupportedError' && raw) { raw = false; continue; } if (err.name === 'WrongDocumentError' || !canvas.requestPointerLock) { loose = true; break; } if (!clicked) break; }
        await new Promise(ok => setTimeout(ok, 180)); if (!document.hasFocus()) break;
      }
      if (clicked && !had && !over && !menu && document.pointerLockElement !== canvas && document.hasFocus()) loose = true; asking = false; shown();
    }
    const turn = (dx, dy) => { if (hold.on) { hold.vx += dx * 0.011; hold.vy += dy * 0.011; } else { const k = MOUSE * SPEEDS[pace]; me.look -= dx * k; me.tilt = clamp(me.tilt - dy * k, -1.35, 1.35); } };
    // with something in the hand that can be bought, a short press puts it back and a long one buys it (never by a stray click); `buying` = how long it has been pressed (s)
    const act = () => { if (hold.on) { if (hold.near > NEAR) hold.near = 1; else if (hold.can) buying = 0; else back(); return; } aim = look(); if (aim && aim.far <= REACH) take(aim.it); };
    const letgo = () => { if (buying === null) return; const short = buying < 0.28; buying = null; fill(0); if (short) back(); }, fill = k => { $('.sbuy u').style.transform = `scaleX(${k})`; };
    const pressed = dt => { if (buying === null) return; if (!hold.on) { buying = null; fill(0); return; } buying += dt; fill(clamp((buying - 0.15) / 0.85)); if (buying < 1) return; buying = null; fill(0); const r = buy(hold.it.type); tells(hold.it.type); told = null; if (r.text) hint([r.text, r.more].filter(Boolean).join(' · '), 7); };
    const down = e => {
      e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); if (e.repeat || performance.now() - freed < 60) return; if (menu || !ready) close(); else { controls(true); if (locked) document.exitPointerLock(); } return; }      // `freed`: the press that freed the mouse may arrive as a key too
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('button')) return;
      if (e.code === 'Minus' || e.code === 'Equal' || e.code === 'NumpadAdd' || e.code === 'NumpadSubtract') { e.preventDefault(); quicker(/Equal|Add/.test(e.code) ? 1 : -1); return; }
      if (['Space', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); if (e.repeat) return; if (menu) { controls(false); grab(); } else act(); return; } const k = KEYS[e.code]; if (!k) return; e.preventDefault(); controls(false); keys.add(k); taps.add(k); if (ready) grab();
    }, up = e => { e.stopImmediatePropagation(); keys.delete(KEYS[e.code]); if (['Space', 'Enter', 'KeyE'].includes(e.code)) letgo(); }, move = e => {
      if (live()) turn(clamp(e.movementX, -700, 700), clamp(e.movementY, -700, 700)); const x = e.clientX / innerWidth * 2 - 1; edge = loose && Math.abs(x) > 0.86 ? Math.sign(x) * (Math.abs(x) - 0.86) / 0.14 : 0;
    }, press = e => { if (e.target.closest('button')) return; e.preventDefault(); if (!ready) return; if (menu) { controls(false); grab(); } else if (!live()) { if (!e.button) grab(); } else if (!e.button) { act(); if (loose && buying === null) try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} } else if (e.button === 2 && hold.on) back(); }, gone_ = () => { edge = 0; }, noMenu = e => e.preventDefault();
    const lock = () => { locked = document.pointerLockElement === canvas; if (locked) { had = true; loose = false; controls(false); } else if (!over) { freed = performance.now(); controls(true); } shown(); }, away = () => { keys.clear(); edge = 0; buying = null; fill(0); }, wheel = e => { if (hold.on) hold.near = clamp(hold.near * Math.exp(-e.deltaY * 0.0012), 0.7, 2.2); };
    addEventListener('keydown', down, true); addEventListener('keyup', up, true); addEventListener('blur', away); box.addEventListener('pointermove', move); box.addEventListener('pointerdown', press); box.addEventListener('pointerup', e => { if (!e.button) letgo(); }); box.addEventListener('pointerleave', gone_); box.addEventListener('contextmenu', noMenu); document.addEventListener('pointerlockchange', lock); box.addEventListener('wheel', wheel, { passive: true }); $('.sleave').addEventListener('click', () => close()); for (const b of box.querySelectorAll('.smenu [data-by]')) b.addEventListener('click', () => quicker(+b.dataset.by));
    const sound = type => document.dispatchEvent(new CustomEvent('hb-small', { detail: { type, x: innerWidth / 2 } }));
    const hint = (text, s = 7) => { $('.shint').textContent = text; $('.shint').classList.add('on'); hinted = s; };

    // ---------- the room ----------
    const scene = new THREE.Scene(), all = new THREE.Group(), cam = new THREE.PerspectiveCamera(58, 1, 0.04, 140), hand = new THREE.Scene(), things = []; scene.add(all); for (const s of [scene, hand]) s.matrixWorldAutoUpdate = true;
    const open = OPEN[id], C = { ...(open?.common(THREE) ?? {}), flip: { value: 1 }, time: { value: 0 }, eye: { value: cam.position }, around: { value: null }, light: { value: null }, mirror: { value: null }, top: { value: 1 }, loud: { value: 4 }, around2: { value: null }, sky: { value: null }, sky2: { value: null }, wool: { value: null }, mixed: { value: 0 }, sun: { value: new THREE.Vector3() }, sunc: { value: new THREE.Vector3(9, 4.6, 2.1) }, high: { value: new THREE.Vector3() }, pane: { value: new THREE.Vector2() }, oculus: { value: new THREE.Vector3() }, boxes: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, HELD: { value: 0 }, res: { value: new THREE.Vector2() } };
    const mat = (KIND, u = {}, o = {}, SATIN = '.35') => keep(new THREE.ShaderMaterial({ defines: { KIND, SATIN, ...(open ? { NOAIR: 1 } : {}), ...(KIND === 11 || KIND === 12 || KIND === 13 || KIND === 15 ? { NOAIR: 1 } : {}), ...(SATIN === 'round' ? { ROUND: 1 } : {}) }, uniforms: { ...C, low: { value: new THREE.Vector3() }, span: { value: new THREE.Vector3(1, 1, 1) }, all: { value: 1 }, ...u }, vertexShader: open?.vert ?? VERT, fragmentShader: open?.frag ?? FRAG, ...o }));
    const boxOf = p => ({ low: { value: new THREE.Vector3(...p.box.slice(0, 3)) }, span: { value: new THREE.Vector3(...p.box.slice(3)) } }), SEEN = { transparent: true, depthWrite: false }, BOTH = { side: THREE.DoubleSide };
    const target = o => keep(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, ...o }));
    const T = {      // what is held is drawn twice as large instead: its thin brass rims reflect more than a pixel can hold
      mirror: target({ samples: open?.fine ? 4 : 0 }), room: target({ samples: 4 }), held: target({ samples: 0, generateMipmaps: false, minFilter: THREE.LinearFilter }) }; C.mirror.value = T.mirror.texture;
    const lens = keep(new THREE.ShaderMaterial({ uniforms: { room: { value: T.room.texture }, held: { value: T.held.texture }, blur: { value: 0 }, dim: { value: 1 }, fade: { value: 0 }, time: C.time, ratio: { value: 1 }, res: { value: new THREE.Vector2() }, toneMappingExposure: { value: 1.6 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: LENS, depthTest: false, depthWrite: false }));
    const film = new THREE.Scene(), sheet = keep(new THREE.PlaneGeometry(2, 2)); { const m = new THREE.Mesh(sheet, lens); m.frustumCulled = false; film.add(m); } const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const plane = keep(new THREE.PlaneGeometry(1, 1)); let ground = null, walk = null, night = null, lost = 0;

    // ---------- the sky ----------
    const SKY = [1792, 896], TILES = [8, 8], rt = (w, h, o = {}) => keep(new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false, ...o })), skies = [0, 1, 2].map(() => rt(...SKY));
    const quad = (fragmentShader, uniforms = {}) => { const m = keep(new THREE.ShaderMaterial({ uniforms, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader, depthTest: false, depthWrite: false })), o = new THREE.Mesh(sheet, m), v = new THREE.Scene(); o.frustumCulled = false; v.add(o); return v; };
    const wool = rt(1024, 1024, { type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }), when = { value: 40 }, clouds = quad(CLOUDS, { wool: { value: wool.texture }, sun: C.sun, when }); C.wool.value = wool.texture;
    const heaven = { tile: 0, due: 0, ms: 0 }, tile = (to, i) => { const w = SKY[0] / TILES[0], h = SKY[1] / TILES[1]; to.scissorTest = true; to.scissor.set((i % TILES[0]) * w, Math.floor(i / TILES[0]) * h, w, h); renderer.setRenderTarget(to); renderer.render(clouds, flat); renderer.setRenderTarget(null); };
    // `LASTS` seconds lie between two pictures; the next one is drawn meanwhile, a tile now and then, and shown from the moment the last mix is done
    const LASTS = 6, N = TILES[0] * TILES[1];
    function drift(dt) {
      if (calm || night) return; heaven.ms += dt; const k = Math.min(1, heaven.ms / LASTS), want = Math.min(N, Math.ceil(k * 1.15 * N)); if (heaven.tile < want) tile(skies[2], heaven.tile++); C.mixed.value = k;
      if (k >= 1 && heaven.tile >= N) { skies.push(skies.shift()); C.sky.value = skies[0].texture; C.sky2.value = skies[1].texture; C.mixed.value = 0; heaven.ms = heaven.tile = 0; when.value += LASTS; }
    }
    async function firstSky() {
      renderer.setRenderTarget(wool); renderer.render(quad(WOOL), flat); renderer.setRenderTarget(null); for (const s of [0, 1]) { for (let i = 0; i < N; i++) { tile(skies[s], i); if (i % 8 === 7) await new Promise(ok => setTimeout(ok)); if (over) return; } when.value += LASTS; }
      C.sky.value = skies[0].texture; C.sky2.value = skies[1].texture;
    }

    async function build() {
      const R0 = open ? shapes(new URL('room.bin', here)) : null; if (R0) { await outdoors(R0); return; }
      let n = 0, total = 8; const bar = k => { n += k; const s = Math.round(n / total * 100); $('.sload').ariaValueNow = s; $('.sload u').style.transform = `scaleX(${n / total})`; }, tick = p => p.then(v => (bar(1), v));
      const files = u => new URL(u, here); const [R, light, walnut, floor, round, marble, round2] = await Promise.all([shapes(files('room.bin')), picture(files('light.webp')), picture(files('walnut.webp'), THREE.MirroredRepeatWrapping), picture(files('floor.webp'), THREE.MirroredRepeatWrapping), picture(files('round.webp'), THREE.RepeatWrapping), picture(files('marble.webp'), THREE.MirroredRepeatWrapping), picture(files('round1.webp'), THREE.RepeatWrapping)].map(tick)); if (over) return;
      for (const t of [light, walnut, floor, round, marble, round2]) keep(t); C.around2.value = round2; C.light.value = light; C.around.value = round; C.top.value = R.light; C.loud.value = R.loud; walk = R.walk; me.x = walk.from[0]; me.z = -walk.from[1]; me.look = walk.from[2];
      { const v = ([x, y, z]) => new THREE.Vector3(x, z, -y), W = R.windows; C.sun.value.copy(v(R.sun).normalize()); C.high.value.set(...W.at); C.pane.value.set(W.half, W.spring); C.oculus.value.set(...R.oculus.slice(0, 3)); R.rooms.forEach(([x0, y0, z0, x1, y1, z1], i) => { C.boxes.value[i * 3].set(x0, z0, -y1); C.boxes.value[i * 3 + 1].set(x1, z1, -y0); C.boxes.value[i * 3 + 2].copy(v(R.eyes[i])); }); }
      await firstSky(); if (over) return; bar(1);
      for (const p of R.parts) {
        const u = boxOf(p), k = p.name; keep(p.shape); let m;
        if (k === 'plain') m = mat(0, u, BOTH); else if (k === 'plain-satin') m = mat(0, u, BOTH, '1.'); else if (k === 'walnut') m = mat(1, { ...u, tiles: { value: walnut } }, BOTH); else if (k === 'floor') m = mat(2, { ...u, tiles: { value: floor } });
        else if (k === 'marble') m = mat(14, { ...u, tiles: { value: marble } }, BOTH); else if (k === 'marble-round') m = mat(14, { ...u, tiles: { value: marble } }, BOTH, 'round'); else if (k === 'small') m = mat(3, u, BOTH); else if (k === 'metal') m = mat(5, u, BOTH); else if (k === 'glow') m = mat(6, u); else { const pic = { value: null }; m = mat(4, { ...u, pic }, BOTH); picture(new URL(`../devices/bodies/${k.slice(8)}/sketch.webp`, import.meta.url)).then(t => { pic.value = keep(t); }).catch(() => {}); }
        const o = new THREE.Mesh(p.shape, m); if (k === 'floor') ground = o; all.add(o);
      }
      const sky = new THREE.Mesh(keep(new THREE.SphereGeometry(100, 24, 12)), mat(11, {}, BOTH)); sky.renderOrder = 2; all.add(sky);
      for (const y of R.windows.at) { const q = R.windows, f = new THREE.Shape(); f.moveTo(-q.half, q.low); f.lineTo(q.half, q.low); f.lineTo(q.half, q.spring); f.absarc(0, q.spring, q.half, 0, Math.PI); const o = new THREE.Mesh(keep(new THREE.ShapeGeometry(f, 24)), mat(15, {}, { ...SEEN, ...BOTH })); o.rotation.y = -Math.PI / 2; o.position.set(q.x + 0.2, 0, -y); o.renderOrder = 3; all.add(o); }
      await goodsOf(R, n_ => { total += n_; }, bar); if (over) return; await openUp();
    }
    // the modules: each kind once, as often as it stands here
    async function goodsOf(R, more, bar) {
      const kinds = [...new Set(R.spots.map(s => s.type))]; more(kinds.length); const got = {};
      await Promise.all(kinds.map(async k => { const g = await shapes(new URL(`${k}.bin`, goods)); g.pic = g.picture ? keep(await picture(new URL(`${k}.webp`, goods))) : null; for (const p of g.parts) keep(p.shape); got[k] = g; bar(1); })); if (over) return;
      for (const s of R.spots) {
        const g = got[s.type], it = new THREE.Group(), [w, h, d] = g.size.map(v => v / 100), lamp = { value: new THREE.Vector3(...s.lamp) }, lampc = { value: new THREE.Vector3(...s.color) }, round_ = { value: s.round }, held = { value: 0 }, u = { lamp, lampc, all: round_, HELD: held, sunk: { value: s.sun ?? 0 } };
        for (const p of g.parts) { const m = p.name === 'pic' ? mat(7, { ...boxOf(p), ...u, pic: { value: g.pic } }, BOTH) : p.name === 'glass' ? mat(9, { ...boxOf(p), ...u }, { ...SEEN }) : mat(8, { ...boxOf(p), ...u }, BOTH), o = new THREE.Mesh(p.shape, m); o.renderOrder = p.name === 'glass' ? 3 : 1; it.add(o); }
        // where one can walk round behind them: a plain back of steel, for the shapes are open there (only where all of them are boxes)
        if (open?.backs) { const f = new THREE.Shape(), a = w / 2 - 0.012, b = h / 2 - 0.012, r = 0.15; f.moveTo(-a + r, -b); f.lineTo(a - r, -b); f.absarc(a - r, -b + r, r, -Math.PI / 2, 0); f.lineTo(a, b - r); f.absarc(a - r, b - r, r, 0, Math.PI / 2); f.lineTo(-a + r, b); f.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); f.lineTo(-a, -b + r); f.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
          const back_ = keep(new THREE.ShapeGeometry(f, 5)), n = back_.attributes.position.count; back_.setAttribute('ink', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [0.3, 0.29, 0.28, 0]).flat(), 4)); back_.setAttribute('rough', new THREE.Float32BufferAttribute(new Float32Array(n).fill(0.55), 1)); const o = new THREE.Mesh(back_, mat(8, { ...u }, BOTH)); o.position.z = -d + 0.03; o.renderOrder = 1; it.add(o); }
        const window_ = s.screen ?? g.screen; if (window_) { const [x, y, a, b] = window_, o = new THREE.Mesh(plane, mat(10, { res: { value: new THREE.Vector2(Math.round(a / 4), Math.round(b / 4)) }, ...(s.hue ? { hue: { value: new THREE.Vector3(...s.hue) } } : {}) })); o.position.set((x + a / 2 - g.size[0] / 2) / 100, (g.size[1] / 2 - y - b / 2) / 100, 0.012); o.scale.set((a - 4) / 100, (b - 4) / 100, 1); it.add(o); }
        if (s.type === 'jar') it.flies = Array.from({ length: 9 }, (_, i) => { const q = new Float32Array(16), o = new THREE.Mesh(keep(plane.clone()), mat(13, {}, { ...SEEN, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor })); o.geometry.setAttribute('ink', new THREE.BufferAttribute(q.fill(1), 4)); o.scale.setScalar(0.09); o.renderOrder = 2; it.add(o); return { o, q, k: i * 2.4 + s.m[14] }; });
        new THREE.Matrix4().fromArray(s.m).decompose(it.position, it.quaternion, it.scale); it.home = { p: it.position.clone(), q: it.quaternion.clone(), s: it.scale.x, lamp: lamp.value.clone(), color: lampc.value.clone(), round: s.round };
        Object.assign(it, { type: s.type.split('-')[0], kind: s.type, half: new THREE.Vector3(w / 2, h / 2, d / 2 + 0.12), size: [w, h, d], lit: { lamp, lampc, round: round_, held } }); it.updateMatrixWorld(true); it.back = it.matrixWorld.clone().invert(); it.deep = !['pianos-1', 'piano', 'pianos'].includes(s.type); all.add(it); things.push(it);
        const sh = it.shade = new THREE.Mesh(plane, mat(12, {}, { ...SEEN, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
        if (s.hung) { sh.position.copy(new THREE.Vector3(0, -0.12, -d + 0.02).applyMatrix4(it.matrixWorld)); sh.quaternion.copy(it.quaternion); sh.scale.set(w * it.scale.x * 1.35, h * it.scale.x * 1.35, 1); }
        else { const foot = new THREE.Vector3(0, -h / 2, -d / 2).applyMatrix4(it.matrixWorld), across = new THREE.Vector3(1, 0, 0).applyQuaternion(it.quaternion); sh.position.copy(foot).setY(new THREE.Vector3(0, -h / 2, 0).applyMatrix4(it.matrixWorld).y + 0.003); sh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, new THREE.Vector3(0, 1, 0).cross(across), new THREE.Vector3(0, 1, 0))); sh.scale.set(w * it.scale.x * 1.14, 0.26, 1); }
        if (s.hover) { sh.scale.setScalar(1e-5); it.hover = true; } all.add(sh);      // what hovers stands on nothing
      }
    }
    async function openUp() {
      size(); renderer.compile(scene, cam); if (over) return; start = await quiet(); if (over) { start?.(); return; } ready = true; $('.sload').classList.add('gone'); box.classList.add('ready'); last = performance.now(); shown();
    }

    // ---------- under the open sky ----------
    async function outdoors(R0) {
      let n = 0, total = open.maps.length + 3; const bar = k => { n += k; $('.sload').ariaValueNow = Math.round(n / total * 100); $('.sload u').style.transform = `scaleX(${n / total})`; }, tick = p => p.then(v => (bar(1), v)), files = u => new URL(u, here);
      const [R, round, round2, ...got] = await Promise.all([R0, picture(files('round.webp'), THREE.RepeatWrapping), open.second ? picture(files('round1.webp'), THREE.RepeatWrapping) : null, ...open.maps.map(m => picture(files(`${m}.webp`)))].map(p => tick(Promise.resolve(p)))); for (const t of [round, round2, ...got]) if (t) keep(t); if (over) return; C.around2.value = round2;
      C.around.value = round; C.loud.value = R.loud; walk = R.walk; me.x = walk.from[0]; me.z = -walk.from[1]; me.look = walk.from[2]; me.tilt = walk.tilt ?? me.tilt; lens.uniforms.toneMappingExposure.value = open.exposure; cam.far = open.far; cam.updateProjectionMatrix();
      renderer.setRenderTarget(wool); renderer.render(quad(WOOL), flat); renderer.setRenderTarget(null); bar(1);
      night = open.set({ THREE, R, C, mat, boxOf, keep, all, plane, maps: Object.fromEntries(open.maps.map((m, i) => [m, got[i]])), calm, quad, rt, SEEN, BOTH }); ground = night.ground; T.room.depthTexture = keep(new THREE.DepthTexture(4, 4, THREE.UnsignedIntType)); T.seen = target({ samples: 0, depthBuffer: false }); lens.uniforms.room.value = T.seen.texture;
      await goodsOf(R, k => { total += k; }, bar); if (over) return; await openUp();
    }

    // ---------- looking, taking, putting back ----------
    const ray = new THREE.Ray(), near_ = new THREE.Ray(), hit = new THREE.Vector3(), B = new THREE.Box3(), way = new THREE.Vector3();
    function look() {
      if (hold.on || !ready) return null; way.set(0, 0, 0.5).unproject(cam).sub(cam.position).normalize(); ray.set(cam.position, way); let best = null;
      for (const it of things) { if (it === hold.it || veiled(it)) continue; near_.copy(ray).applyMatrix4(it.back); B.min.copy(it.half).negate(); B.max.copy(it.half); B.min.z = -it.size[2]; B.max.z = 0.12; if (!near_.intersectBox(B, hit)) continue; const d = hit.applyMatrix4(it.matrixWorld).distanceTo(cam.position); if (d < SEE && (!best || d < best.far)) best = { it, far: d }; }
      return best;
    }
    // behind a wall (lines on the ground) or on another floor than one's own: not seen, though the line of sight would reach it
    const veiled = it => { if (!walk.walls) return false; const a = cam.position.x, b = -cam.position.z, c = it.home.p.x, d = -it.home.p.z, turn_ = (ax, ay, bx, by, px, py) => (bx - ax) * (py - ay) - (by - ay) * (px - ax); return Math.abs(height(c, d) - height(a, b)) > 1.5 || walk.walls.some(([p, q, r, s]) => turn_(p, q, r, s, a, b) * turn_(p, q, r, s, c, d) < 0 && turn_(a, b, c, d, p, q) * turn_(a, b, c, d, r, s) < 0); };
    let told = null;
    function glance() {
      const a = look(); aim = a; const key = a ? `${a.it.type} ${a.far <= REACH}` : ''; if (key === told) return; told = key; box.classList.toggle('can', !!a && a.far <= REACH); const p = $('.sglance'); p.classList.toggle('on', !!a); if (!a) return;
      const w = what(a.it.type); p.querySelector('b').textContent = w.name; p.querySelector('em').textContent = w.line ?? ''; p.querySelector('span').innerHTML = w.price;
    }
    function take(it) {
      if (hold.it) { settle(); } hold.it = it; hold.on = true; hold.x = 0.36; hold.y = 0.12; hold.vx = hold.vy = 0; hold.near = 1; hold.close = 0; hand.add(it); it.shade.visible = false; sound('up'); tells(it.type); box.classList.add('holding'); $('.shint').classList.remove('on');
    }
    function tells(type) {
      const w = what(type), q = $('.sinfo'); hold.can = !!(buy && w.can); box.classList.toggle('buyable', hold.can); box.classList.toggle('priced', !!w.rows?.length);
      q.querySelector('h2').textContent = w.name; q.querySelector('.sline').textContent = w.line ?? ''; q.querySelector('.sstate').textContent = w.state ?? ''; q.querySelector('.sbuy span').textContent = `Hold E to ${w.free ? 'take it' : 'buy'}`;
      q.querySelector('tbody').innerHTML = (w.rows ?? []).map(([name, cost, have]) => `<tr><th scope="row">${name}</th><td>${cost}</td><td>${have}</td><td class="${have < cost ? 'short' : ''}">${have < cost ? `−${cost - have}` : have - cost}</td></tr>`).join(''); framed();
    }
    // where the words begin (0 = top of the window, 1 = bottom): what is held stays above that
    const framed = () => { card = $('.sinfo').offsetTop / (box.clientHeight || 1) || 0.62; };
    function back() { if (!hold.on) return; hold.on = false; box.classList.remove('holding'); }
    function settle() { const it = hold.it; if (!it) return; hold.it = null; hold.t = 0; all.add(it); it.position.copy(it.home.p); it.quaternion.copy(it.home.q); it.scale.setScalar(it.home.s); it.updateMatrixWorld(true); it.shade.visible = true; Object.assign(it.lit.round, { value: it.home.round }); it.lit.lamp.value.copy(it.home.lamp); it.lit.lampc.value.copy(it.home.color); it.lit.held.value = 0; sound('down'); }
    const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), P = new THREE.Vector3(), L = new THREE.Vector3();
    // how far up and down the window it reaches, turned as it is (Q): its eight corners as the camera sees them
    const corner = new THREE.Vector3(), reach_ = (it, s, lift, tall) => { let a = 9, b = -9; for (let i = 0; i < 8; i++) { corner.set((i & 1 ? 0.5 : -0.5) * it.size[0], (i & 2 ? 0.5 : -0.5) * it.size[1], i & 4 ? it.size[2] / 2 + 0.03 : -it.size[2] / 2).multiplyScalar(s).applyQuaternion(Q); const y = 0.5 - (corner.y + lift) * AWAY / (AWAY - corner.z) / tall; a = Math.min(a, y); b = Math.max(b, y); } return [a, b]; };
    function carry(dt) {
      const it = hold.it; if (!it) return; hold.t = clamp(hold.t + (hold.on ? dt : -dt) / (calm ? 0.01 : 0.55)); if (!hold.on && hold.t <= 0) { settle(); return; }
      hold.x += hold.vx * dt * 5; hold.y = clamp(hold.y + hold.vy * dt * 5, -1.45, 1.45); const slowing = Math.exp(-dt * 7); hold.vx *= slowing; hold.vy *= slowing;
      const k = hold.t * hold.t * (3 - 2 * hold.t), h = it.home, tall = 2 * AWAY * Math.tan(cam.fov * Math.PI / 360); hold.close += ((hold.on && hold.near > NEAR ? 1 : 0) - hold.close) * (calm ? 1 : soft(dt, 9)); box.classList.toggle('close', hold.on && hold.near > NEAR);
      // the room it has: above the words, or, brought close, all of the window (the words are gone then)
      const top = 0.085 * (1 - hold.close), low = card - 0.045 + (1 - card + 0.045) * hold.close, room = (low - top) * tall; let s = Math.min(0.42 * tall * cam.aspect / it.size[0], 0.9 * room / it.size[1]) * hold.near, lift = (0.5 - (top + low) / 2) * tall;
      Q.setFromEuler(E.set(hold.y, hold.x, 0)); { const [a, b] = reach_(it, s, lift, tall), much = Math.min(1, (low - top) / (b - a)); s *= 1 + (much - 1) * (1 - hold.close); const [c, d] = reach_(it, s, lift, tall); lift += (Math.max(0, d - low) - Math.max(0, top - c)) * tall * (1 - hold.close); }
      P.set(0, lift, -AWAY).applyQuaternion(cam.quaternion).add(cam.position); Q.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromEuler(E.set(hold.y, hold.x, 0))); L.set(-0.75, 0.8, -0.1).applyQuaternion(cam.quaternion).add(cam.position);
      // it turns round its own middle, not round its front
      const mid = new THREE.Vector3(0, 0, it.size[2] / 2 * s).applyQuaternion(Q); it.position.lerpVectors(h.p, P.add(mid), k); it.position.y += Math.sin(k * Math.PI) * 0.05; it.quaternion.slerpQuaternions(h.q, Q, k); it.scale.setScalar(h.s + (s - h.s) * k); it.updateMatrixWorld(true);
      it.lit.lamp.value.lerpVectors(h.lamp, L, k); it.lit.lampc.value.copy(h.color).lerp(way.set(1.7, 1.4, 1.08), k); it.lit.round.value = h.round + (1.5 - h.round) * k; it.lit.held.value = k;
    }
    // ---------- walking ----------
    // a piece of a ring (distance and degrees), and pockets off it that narrow: [x, y, turned, half in front, half behind, from, to]
    const ring = (x, y) => { const d = Math.hypot(x, y), [a, b, w] = walk.ring; return d > a && d < b && Math.abs(Math.atan2(x, y)) < w * Math.PI / 180 || walk.pockets.some(([px, py, t, f, g, y0, y1]) => { const c = Math.cos(t), q = Math.sin(t), u = (x - px) * c + (y - py) * q, v = (y - py) * c - (x - px) * q; return v > y0 && v < y1 && Math.abs(u) < f + (g - f) * clamp(v / y1); }); };
    // ground that goes up and down by itself: a grid of heights (cm; from 5000 on nobody gets there), what lies between is worked out
    const cell = (x, y) => { const m = walk.map, a = clamp((x - m.x) / m.step, 0, m.w - 1.001), b = clamp((y - m.y) / m.step, 0, m.z.length / m.w - 1.001), i = Math.floor(a), j = Math.floor(b), at = (p, q) => m.z[(j + q) * m.w + i + p]; return [at, a - i, b - j]; }, barred = (x, y) => { if (!walk.map) return false; const [at, u, v] = cell(x, y); return at(+(u > 0.5), +(v > 0.5)) > 5000; }, hills = (x, y) => { const [at, u, v] = cell(x, y), h = (p, q) => at(p, q) - (at(p, q) > 5000 ? 10000 : 0); return ((h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v) / 100; };
    const inside = (x, y) => walk.ring ? ring(x, y) && clear(x, y) : walk.plain ? walk.rooms.some(([a, b, c, d]) => x > a && x < c && y > b && y < d) && !barred(x, y) && clear(x, y) : walk.rooms.some(([a, b, c, d]) => x > a + BODY && x < c - BODY && y > b + (b > 1 ? 0 : BODY) && y < d - (d < 8.5 ? 0 : BODY));
    const clear = (x, y) => !walk.round.some(([a, b, q]) => (x - a) ** 2 + (y - b) ** 2 < (q + BODY * 0.6) ** 2) && !walk.turned.some(([a, b, t, w, d]) => { const c = Math.cos(t), q = Math.sin(t), u = (x - a) * c + (y - b) * q, v = (y - b) * c - (x - a) * q; return Math.abs(u) < w + BODY * 0.6 && Math.abs(v) < d + BODY * 0.6; });
    const free = (x, y) => walk.far ? Math.hypot(x, y) < walk.far + 0.6 && clear(x, y) : inside(x, y) && !walk.round.some(([a, b, r]) => (x - a) ** 2 + (y - b) ** 2 < (r + BODY * 0.6) ** 2) && !walk.boxes.some(([a, b, c, d]) => x > a - BODY * 0.6 && x < c + BODY * 0.6 && y > b - BODY * 0.6 && y < d + BODY * 0.6);
    // how high the floor is there: stairs along both walls from y0 to y1, and all beyond y1 is upstairs. No floor lies over another
    const height = (x, y) => { if (walk.map) return hills(x, y); if (!walk.rise) return 0; const [side, y0, y1, up] = walk.rise; return y >= y1 ? up : Math.abs(x) > side && y > y0 ? up * (y - y0) / (y1 - y0) : 0; }; let stand = 0;
    function step(dt) {
      const has = k => +(keys.has(k) || taps.has(k)); let f = has('up') - has('down'), s = has('right') - has('left'); if (hold.on) f = s = 0; else me.look += ((has('turnl') - has('turnr')) * 1.9 - edge * 2.2) * dt; const n = Math.hypot(f, s) || 1, sn = Math.sin(me.look), cs = Math.cos(me.look), k = soft(dt, 14), go = PACE * (has('run') ? RUN : 1); taps.clear();
      me.vx += ((-sn * f + cs * s) / n * go - me.vx) * k; me.vz += ((-cs * f - sn * s) / n * go - me.vz) * k; let dx = me.vx * dt, dz = me.vz * dt; if (walk.far) strayed(dt); if (Math.hypot(dx, dz) < 1e-6) return;
      // against something: along it, whichever way is free
      const at = (x, z) => free(x, -z); if (at(me.x + dx, me.z + dz)) { me.x += dx; me.z += dz; me.gone += Math.hypot(dx, dz); return; }
      for (const a of [0.35, -0.35, 0.8, -0.8, 1.25, -1.25]) { const c = Math.cos(a), q = Math.sin(a), x = (dx * c - dz * q) * c, z = (dx * q + dz * c) * c; if (at(me.x + x, me.z + z)) { me.x += x; me.z += z; me.gone += Math.hypot(x, z); return; } } me.vx = me.vz = 0;
    }
    // too far out the mist closes, and one comes out of it again with the market in front
    function strayed(dt) {
      const d = Math.hypot(me.x, me.z); if (lost < 1 && d > walk.far) lost = 1; if (lost < 1) { lost = Math.max(0, lost - dt / (calm ? 0.01 : 1.6)); return; }
      lost += dt / (calm ? 0.01 : 0.9); if (lost < 2) return; lost = 0.999; let k = (walk.far - 1.3) / d; for (let i = 0; i < 24 && !clear(me.x * k, -me.z * k); i++) { const c = Math.cos(0.13), q = Math.sin(0.13), x = me.x; me.x = x * c - me.z * q; me.z = x * q + me.z * c; } me.x *= k; me.z *= k; me.look = Math.atan2(me.x, me.z); me.vx = me.vz = 0; keys.clear();
    }
    function size() {
      const W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, Math.sqrt(2.6e6 / (W * H))) * sharp, id = `${W} ${H} ${k}`; if (box.dataset.size === id) return; box.dataset.size = id; renderer.setPixelRatio(k); renderer.setSize(W, H, false); const { width: w, height: h } = canvas;
      T.room.setSize(w, h); T.held.setSize(w * 2, h * 2); T.mirror.setSize(w >> (open?.keen ? 0 : 1), h >> (open?.keen ? 0 : 1)); T.seen?.setSize(w, h); C.res.value.set(w, h); lens.uniforms.res.value.set(w, h); lens.uniforms.ratio.value = w / h; cam.aspect = w / h; cam.fov = cam.aspect > 1.5 ? 56 : 64; cam.updateProjectionMatrix(); if (hold.on) framed();
    }
    let sway = 0, seen = 0;
    function paint(now = performance.now()) {
      const gone = (now - last) / 1000, dt = clamp(gone, 0, 0.1); last = now; if (!ready) return; C.time.value += dt; if (hinted > 0 && (hinted -= dt) <= 0) $('.shint').classList.remove('on');
      if (gone < 0.3 && !document.hidden) { slow = slow * 0.98 + gone * 0.02; if (slow > 0.027 && C.time.value > 5 && sharp > 0.6) { sharp -= 0.12; slow = 0.012; } } size(); step(dt); pressed(dt); drift(dt);
      const v = Math.hypot(me.vx, me.vz); sway += ((calm ? 0 : Math.min(1, v / PACE)) - sway) * soft(dt, 6); const st = me.gone / 0.72 * Math.PI;
      cam.position.set(me.x, walk.eyes + (stand += (height(me.x, -me.z) - stand) * (Math.abs(height(me.x, -me.z) - stand) > 1 ? 1 : soft(dt, 12))) + (Math.abs(Math.sin(st)) - 0.6) * 0.022 * sway, me.z); cam.rotation.set(me.tilt, me.look, 0, 'YXZ'); cam.updateMatrixWorld(true); night?.things?.(things, hold.it); carry(dt); glance();
      for (const it of things) if (it.flies) for (const y of it.flies) { const t = C.time.value * 0.35 + y.k; y.o.position.set(Math.sin(t * 1.3 + y.k) * 0.42, 0.1 + Math.sin(t * 0.9 + y.k * 2) * 0.35, -0.98 + Math.cos(t + y.k * 3) * 0.42); y.o.quaternion.copy(it.quaternion).invert().multiply(cam.quaternion); y.q.fill(Math.max(0, Math.sin(C.time.value * 0.8 + y.k * 5)) ** 2); y.o.geometry.attributes.ink.needsUpdate = true; }
      seen = Math.min(1, seen + dt / (calm ? 0.01 : 0.9)); const k = hold.t * hold.t * (3 - 2 * hold.t); lens.uniforms.fade.value = seen * (lost > 0 ? 1 - Math.min(1, lost) ** 2 : 1); night?.move(dt, cam, hold.on); lens.uniforms.blur.value = k; lens.uniforms.dim.value = 1 - 0.95 * k; renderer.info.reset();
      if (night || k < 1 || hold.moved !== hold.it) {      // while something is held nobody walks: the room behind it stays as it is
        if (!night?.dull) { C.flip.value = -1; all.scale.y = -1; all.position.y = 2 * (night?.level ?? 0); if (ground) ground.visible = false; for (const it of things) if (it.deep) it.visible = false; renderer.setRenderTarget(T.mirror); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, cam); }
        C.flip.value = 1; all.scale.y = 1; all.position.y = 0; if (ground) ground.visible = true; for (const it of things) it.visible = true; renderer.setRenderTarget(T.room); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, cam); hold.moved = k === 1 ? hold.it : null;
        if (night) { renderer.setRenderTarget(T.seen); night.mist(renderer, T.room, cam, flat); }
      }
      renderer.setRenderTarget(T.held); renderer.setClearColor(0x000000, 0); renderer.clear(); if (hold.it) renderer.render(hand, cam); renderer.setRenderTarget(null); renderer.render(film, flat);
    }
    const run = now => { if (over) return; frame = requestAnimationFrame(run); paint(now); };
    function close() {
      if (over) return; over = true; cancelAnimationFrame(frame); if (locked) document.exitPointerLock?.(); removeEventListener('keydown', down, true); removeEventListener('keyup', up, true); removeEventListener('blur', away); document.removeEventListener('pointerlockchange', lock);
      rest(false); show = null; left(); start?.(); const end = () => { for (const x of mine) { x.image?.close?.(); x.dispose?.(); } renderer.dispose(); renderer.forceContextLoss(); box.remove(); }; if (calm || document.hidden) end(); else { box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' }); setTimeout(end, 360); } from?.focus?.({ preventScroll: true });
    }
    // how long the graphics card takes for a frame: it is asked for a pixel at the end, so it has to be done
    async function cost(n = 60) { const gl = renderer.getContext(), px = new Uint8Array(4); paint(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = performance.now(); for (let i = 0; i < n; i++) { paint(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return { ms: +((performance.now() - t) / n).toFixed(2), triangles: renderer.info.render.triangles, calls: renderer.info.render.calls, size: [canvas.width, canvas.height] }; }
    show = { me, hold, get place() { return night; }, sky: { drift, get mixed() { return C.mixed.value; } }, things, cam, renderer, lens, keys, paint, step, cost, close, take: t => take(things.find(i => i.kind === t || i.type === t)), back, free: (x, y) => free(x, y), get live() { return live(); }, get aim() { return aim; }, get ready() { return ready; }, get sharp() { return sharp; } };
    box.focus({ preventScroll: true }); grab(false); if (calm) rest(true); else { box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450 }); setTimeout(() => { if (!over) rest(true); }, 470); } frame = requestAnimationFrame(run);
    try { await build(); } catch (err) { console.warn('the shop did not open:', err); close(); say('the shop did not open', 'here is what it sells', 3500); failed?.(); }
  }
  return { open, get show() { return show; }, close: () => show?.close() };
}
