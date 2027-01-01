// The settlement at the BEACH at first light (shops/beach): what shop.view.js needs there instead of a room. Light and colour come from Blender (shops/beach/page.py), the sun's too, which stands still here.
// Worked out live: the sea and its breakers, the sky, pines and grass in the wind, a flag, the strips in the milk bar's doorway (they part for whoever walks through), somebody waiting for a wave,
// kangaroos that lift their heads and hop off when one comes too close, and the sun's beams in the surf club. `gate` = the club as the sun sees it (page.py): what the beams and the modules in them go by.
// A corner's `hang` = [5 a strip, 6 the flag, 7 the surfer; how it shines; where in its turn; how much it gleams].
const GLOWS = 20, POOL = -2.1, SEA = -2.5;
export const BEACH_COMMON = THREE => ({ alive: { value: 1 }, wind: { value: 1 }, level: { value: POOL }, gate: { value: null }, clouds: { value: null }, around3: { value: null }, gatep: { value: new THREE.Vector4() }, gatez: { value: 0 }, sunk: { value: 0 } });

const SHARED = `uniform float flip, time, alive, level, gatez; uniform vec3 eye, sun; uniform vec4 gatep; uniform sampler2D around, around2, around3, wool, clouds, gate;
const vec3 SUNC = vec3(1.02, .51, .235);
vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec2 over(vec3 d) { return vec2(.5 + atan(d.x, -d.z + (abs(d.x) + abs(d.z) < 1e-5 ? 1e-4 : 0.)) / 6.2831853, .5 + asin(clamp(d.y, -1., 1.)) / 3.14159265); }
vec3 shine(vec3 p, vec3 d, float lod) {      // out in the open from far away, in the two houses from their walls
  vec3 lo = vec3(-1.), hi = vec3(1.), from = vec3(0.); int k = 0; d += 1e-4; if (p.x > -11.25 && p.x < -3.15 && p.z > -12.1 && p.z < -4.15 && p.y < 3.3) { lo = vec3(-11.1, 0., -11.9); hi = vec3(-3.3, 3.25, -4.2); from = vec3(-6.7, 1.5, -7.1); k = 1; } else if (p.x > 4.65 && p.x < 9.2 && p.z > -9.4 && p.z < -2.6 && p.y > -.1 && p.y < 2.95) { lo = vec3(4.6, 0., -9.3); hi = vec3(9.1, 2.9, -2.7); from = vec3(5.8, 1.5, -6.); k = 2; }
  vec3 q = clamp(p, lo + .01, hi - .01), t = (mix(lo, hi, step(0., d)) - q) / d; if (k > 0) d = q + d * min(t.x, min(t.y, t.z)) - from; vec2 uv = over(normalize(d)); return lin(k == 0 ? textureLod(around, uv, lod).rgb : k == 1 ? textureLod(around2, uv, lod).rgb : textureLod(around3, uv, lod).rgb) * 4.; }
// whether the sun gets to a place in the club: through the doors, and past whatever stands in its way
float beam(vec3 p) { float k = (gatez - p.z) / sun.z; if (k < 0.) return 0.; vec3 q = p + sun * k; vec2 uv = (q.xy - gatep.xz) / (gatep.yw - gatep.xz); if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return 0.; vec2 t = textureLod(gate, uv, 0.).rg; return t.r * step(k, t.g * 9. + .07); }
bool inclub(vec3 p) { return p.x > gatep.x && p.x < gatep.y && p.y < 3.2 && p.z > gatez && p.z < -4.2; }
float ex(float a, float b) { return exp(-a / b); }
vec3 heaven(vec3 d, float fine) {      // the same sums as sky() in shops/beach/make.py
  float el = max(degrees(asin(clamp(d.y, -1., 1.))), 0.), az = degrees(acos(clamp(dot(normalize(d.xz + 1e-6), normalize(sun.xz)), -1., 1.))), near = exp(-az * az / 2116.), wide = exp(-az * az / 9025.), s = dot(d, sun);
  vec3 c = vec3(.0085, .017, .046) + vec3(.018, .040, .075) * ex(el, 22.) * (.45 + .55 * wide) + vec3(.10, .062, .075) * ex(el, 11.) * (.35 + .65 * wide) + vec3(.52, .165, .060) * ex(el, 5.) * near + vec3(1.35, .42, .07) * ex(el, 1.9) * pow(near, 1.6) + vec3(.06, .032, .05) * exp(-(el - 9.) * (el - 9.) / 36.) * (1. - wide) + vec3(3.2, 1.15, .24) * exp(-(1. - s) * 900.) * .8;
  float cloud = textureLod(clouds, vec2(.5 - atan(-d.z, d.x) / 6.2831853 + time * alive * .00006, clamp(el / 60., .002, 1.)), 0.).r * step(el, 59.); c = c * (1. - .82 * cloud) + (vec3(.020, .022, .040) + vec3(1.25, .34, .15) * ex(el, 13.) * (near * .9 + .1 * wide) * .62 + vec3(.16, .07, .10) * ex(el, 16.) * wide) * cloud;
  float a = radians(az), bank = smoothstep(.9, .25, el + .10 * sin(a * 21.) + .07 * sin(a * 53. + 1.)) * .55; return c * (1. - bank) + vec3(.16, .055, .05) * bank; }
// the sea: shore = where the sand begins, land = how high it lies, swell = [height, where in a wave, how much it breaks there]
float shore(float x) { float e = max(0., x - 12.), w = max(0., -x - 16.); return 33. + 1.1 * sin(x * .09 + 1.) + .018 * min(e, 58.) * min(e, 58.) + .03 * w * w; }
float land(float x, float y) { float s = shore(x), g = s - 17.5, t = clamp((y - g - .2) / 17.5, 0., 1.6); return -2.45 * (1. - pow(1. - min(t, 1.), 1.35)) - 1.1 * max(0., t - 1.); }
float hash1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
vec3 swell(vec2 p) {
  float o = max(0., p.y - (shore(p.x) - 33.) * (1. - smoothstep(45., 120., p.y)) * .8 - 33.), t = time * mix(.25, 1., alive), s = 11. * log(1. + o / 9.), f = s / 6.2 + t / 9.5 + .22 * sin(p.x * .045 + 1.) + .09 * sin(p.x * .13 + 2.), n = floor(f); f -= n; float much = (.55 + .45 * sin(p.x * .045 + n * 2.3)) * (.55 + .45 * hash1(n)), w = pow(f, mix(.58, 1., smoothstep(12., 32., o))), h = pow(.5 - .5 * cos(6.2831853 * w), 2.6);
  float big = (.05 + .85 * smoothstep(1.5, 13., o)) * mix(1., .5, smoothstep(18., 70., o)) * (1. - .8 * smoothstep(150., 500., o)), white = smoothstep(13.5, 8., o) * smoothstep(.1, .24, f) * smoothstep(1.02, .3, f) * smoothstep(.12, .4, much);
  return vec3(${SEA.toFixed(2)} + big * much * h + (1. - smoothstep(0., 7., o)) * (.085 * sin(t * .6614 - 1.2 + .25 * sin(p.x * .13)) - .02), f, white); }
`;
export const BEACH_VERT = `${SHARED} uniform float wind, walker; uniform vec3 low, span, pose; attribute vec4 ink, rough, hang, root; attribute vec2 spot; attribute vec3 way; attribute vec4 m0, m1, m2; attribute vec2 lit; varying vec3 wp, wn, vo; varying vec4 vink, vhang; varying float vr; varying vec2 vspot, vuv2;
void main() {
  vo = low + position * span; vec3 q = vo, n = normal; vink = ink; vr = rough.x; vspot = spot; vuv2 = uv; vhang = vec4(floor(hang.xy * 255. + .5), hang.zw); float t = time * alive; int i = int(vhang.x);
  #if KIND == 31
  if (i == 5) { float k = clamp((2.18 - q.y) / 2.05, 0., 1.); vec2 to = q.xz - eye.xz; float near = smoothstep(.75, .15, length(to)); q.x += k * k * (.03 * sin(t * 1.1 + q.z * 9.) + near * sign(to.x + .001) * .3); q.z += k * k * (.02 * sin(t * .9 + q.z * 13.) + near * sign(to.y) * .16); }
  else if (i == 6) { float k = q.x + 9.2; q.z += .16 * k * sin(k * 6. - t * 4.) * wind; q.y += .04 * k * sin(k * 4. - t * 3.) * wind; }
  else if (i == 7) { float h = swell(vec2(3.9, 57.5)).x - (${SEA.toFixed(2)}); q.y += h - .08; }
  #elif KIND == 42      // a branch of a pine: cords that always turn their broad side to the eye
  vec4 p1 = vec4(position, 1.); q = vec3(dot(m0, p1), dot(m1, p1), dot(m2, p1)); vec3 d = vec3(dot(m0.xyz, way), dot(m1.xyz, way), dot(m2.xyz, way)); float long_ = length(vec3(m0.x, m1.x, m2.x)), k = ink.x; q.y += wind * long_ * k * k * (.035 * sin(t * .8 + m0.w * .31 + m2.w * .2) + .014 * sin(t * 2.1 + m1.w * 2. + m0.w)); q.x += wind * long_ * k * k * .02 * sin(t * .55 + m1.w * .4);
  vec3 to = eye - q; n = normalize(cross(d, to) + 1e-6); q += n * ink.y * max(ink.z * .02 * long_, length(to) * .00055); vink = vec4(mix(lit.x, lit.y, k), k, 0., 0.); n = to;
  #elif KIND == 45      // a blade of grass
  float y = position.y, far = length(root.xyz - eye), gust = .5 + .5 * sin(root.x * .45 + root.z * .3 + t * .9) * sin(root.z * .17 + t * .31 + 1.); vec2 a = vec2(cos(ink.x * 6.283), sin(ink.x * 6.283)), b = a * ink.y * .7 + wind * (vec2(-.12, .26) * (gust * .9 + .1) + vec2(.05, .07) * sin(t * (2. + 1.5 * ink.z) + ink.z * 40.) * (.3 + gust)); vec2 side = normalize(vec2(eye.z - root.z, root.x - eye.x) + 1e-4);
  q = root.xyz + vec3(b.x, 0., b.y) * root.w * y * y + vec3(0., root.w * y * (1. - .25 * dot(b, b) * y), 0.); q.xz += side * position.x * max(.0022 + .004 * root.w, far * .0009) * (1. - y * .85); n = vec3(0., 1., 0.); vspot = root.xz; vr = y;
  #elif KIND == 43      // the sea
  vec3 h = swell(q.xz * vec2(1., -1.)); vec2 g = q.xz * vec2(1., -1.); float e = .25 + .01 * g.y; n = normalize(vec3(h.x - swell(g + vec2(e, 0.)).x, e, swell(g + vec2(0., e)).x - h.x)); q.y = h.x; vo = h;
  #elif KIND == 46      // a kangaroo: pose = [how its head and chest turn and nod, how far it leans]
  { float k = smoothstep(.75, 1.25, q.y), c = cos(pose.x * k), s = sin(pose.x * k); q.xz = mat2(c, -s, s, c) * q.xz; n.xz = mat2(c, -s, s, c) * n.xz; float f = smoothstep(.35, .7, -q.z) * (1. - k); q.y += f * pose.y * .06; c = cos(pose.z); s = sin(pose.z); q.y -= .5; q.yz = mat2(c, s, -s, c) * q.yz; n.yz = mat2(c, s, -s, c) * n.yz; q.y += .5; }
  #endif
  vec4 p = modelMatrix * vec4(q, 1.); gl_Position = projectionMatrix * viewMatrix * p; wp = p.xyz; wn = mat3(modelMatrix) * n; if (flip < 0.) { wp.y = 2. * level - wp.y; wn.y = -wn.y; }
}`;
export const BEACH_FRAG = `${SHARED} uniform sampler2D map, pic, mirror; uniform float top, loud, all, HELD, sunk; uniform vec2 res; uniform vec3 lamp, lampc, hue; uniform vec4 rect; varying vec3 wp, wn, vo; varying vec4 vink, vhang; varying float vr; varying vec2 vspot, vuv2;
float schlick(float f, float c) { return f + (1. - f) * pow(1. - c, 5.); }
float soft(vec2 p) { return textureLod(wool, p, 0.).r; }
void main() {
  vec3 n = wn / max(length(wn), 1e-5), e = vec3(eye.x, flip < 0. ? 2. * level - eye.y : eye.y, eye.z), v = normalize(e - wp); if (dot(n, v) < 0.) n = -n; float nv = clamp(dot(n, v), .001, 1.); vec3 r = reflect(-v, n), c = vec3(0.), nx = dFdx(wn), ny = dFdy(wn); float a = 1., bend = min(1., sqrt(dot(nx, nx) + dot(ny, ny))), fine = length(fwidth(vo));
  if (flip < 0. && wp.y < level + .002) discard;
#if KIND == 30                                  // large things
  c = lin(texture2D(map, vspot).rgb) * top + shine(wp, r, 6.5 - 4. * vhang.w) * schlick(.05, nv) * vhang.w * vhang.w * .9;
#elif KIND == 31                                // small things, light and colour at their corners
  c = lin(vink.rgb) * loud + shine(wp, r, min(7., 6.5 - 4. * vhang.w + bend * 3.)) * schlick(.04, nv) * vhang.w * vhang.w * .9;
#elif KIND == 32                                // chrome, and gold paint (a = 1)
  c = lin(vink.rgb) * loud * .4 + mix(vec3(.55), vec3(.6, .38, .1), vink.a) * shine(wp, r, 1.6 + vink.a * 2.5 + bend * 4. + min(2.5, fine * 400.));
#elif KIND == 40                                // grass, sand and rock: wet ones shine, dully, for they are never smooth
  vec2 g = vec2(wp.x, -wp.z); float grit = soft(g * .9) + textureLod(wool, g * 3.7, 0.).b - 1., wet = vink.g * vink.g, far = length(e - wp); c = lin(texture2D(map, vspot).rgb) * top * (1. + grit * .7 * smoothstep(40., 8., far));
  vec3 m = normalize(n + vec3(soft(g * .7) - .5, 0., soft(g.yx * .7 + .4) - .5) * .1 + vec3(soft(g * vec2(.05, .4)) - .5, 0., 0.) * .1); c += shine(wp, reflect(-v, m), 3.6) * schlick(.025, clamp(dot(m, v), .02, 1.)) * wet * .6;
#elif KIND == 42                                // pine
  c = vec3(.010, .019, .010) * (vec3(.06, .075, .12) + SUNC * vink.x * (.06 + 1.5 * max(0., dot(v, sun)))) + SUNC * vink.x * (.004 + .03 * pow(max(0., dot(-v, sun)), 30.)) * pow(vink.y, 4.);
#elif KIND == 45                                // grass: it stands in the light that falls on the ground there
  vec2 uv = (vec2(vspot.x, -vspot.y) - rect.xy) / (rect.zw - rect.xy); float l = dot(lin(textureLod(map, uv, 2.5).rgb) * top, vec3(.4, .5, .1)); vec3 here = lin(textureLod(map, uv, 2.5).rgb) * top; here = mix(here, vec3(l), .4);
  c = here * mix(vec3(1.5, 1.75, .8), vec3(1.0, .78, .42), vink.w) * mix(.35, 1.7, vr) + vec3(.001, .0014, .0018) * vr + SUNC * vink.w * vr * (.012 + .04 * pow(max(0., dot(-v, sun)), 8.));
#elif KIND == 43                                // the sea
  vec2 g = vec2(wp.x, -wp.z); float t = time * mix(.25, 1., alive), far = length(e - wp), calm = smoothstep(260., 20., far); vec2 w = vec2(soft(g * vec2(.05, .09) + t * vec2(.006, -.011)) + .5 * soft(g * vec2(.19, .31) - t * vec2(.012, .02)) - .75, soft(g * vec2(.045, .1) + .4 - t * vec2(.005, .013)) + .5 * soft(g * vec2(.2, .33) + t * vec2(.014, -.01) + .2) - .75);
  n = normalize(wn + vec3(w.x, 0., w.y) * mix(.2, .4, calm)); n = normalize(n + v * max(0., .03 - dot(n, v))); nv = clamp(dot(n, v), .0, 1.); r = reflect(-v, n); r.y = abs(r.y) + .01; r = normalize(r); float deep = wp.y - land(g.x, g.y), fr = schlick(.02, max(nv, mix(.22, .06, calm)));
  c = mix(vec3(.0025, .010, .013), vec3(.012, .034, .032), smoothstep(${SEA.toFixed(2)}, ${(SEA + 0.8).toFixed(2)}, wp.y) * calm) + heaven(r, 0.) * fr * .8 + vec3(3.2, 2.1, 1.3) * fr * pow(max(0., dot(r, sun)), 300.);
  c += vec3(.02, .075, .06) * max(0., dot(-v, sun)) * smoothstep(${(SEA + 0.25).toFixed(2)}, ${(SEA + 0.9).toFixed(2)}, wp.y) * smoothstep(.1, .5, 1. - wn.y);      // the sun through the crest of a wave
  float web = soft(g * vec2(.11, .17) + vec2(0., t * .012)) * .5 + textureLod(wool, g * .31 + t * .006, 0.).b * .5, lace = 1. - abs(textureLod(wool, g * .16 + w * .03, 0.).g - .55) * 2.; float foam = smoothstep(1. - vo.z * 1.02, 1.3 - vo.z * .9, web + .32), edge = smoothstep(.13, .015, deep + (web - .5) * .12) * step(g.y, 48.), rock = smoothstep(4.6, 2.2, length((g - vec2(-10., 35.6)) * vec2(.55, 1.)) + web * 2.);
  foam = max(foam, max(edge * .75, rock * .7) * smoothstep(.25, .75, lace * web * 1.5)); c = mix(c, (vec3(.10, .115, .17) + SUNC * .24 * (.4 + max(0., dot(n, sun))) + heaven(vec3(0., .287, -.958), 0.) * .2) * (.38 + .45 * web + .45 * textureLod(wool, g * 1.1 + t * .01, 0.).b), foam * (1. - .55 * smoothstep(.52, .8, textureLod(wool, g * .45 + w * .1 + t * .004, 0.).g))); a = clamp(.15 + deep * 3.5 + foam, 0., 1.);
  c = mix(c, heaven(normalize(vec3(-v.x, .004, -v.z)), 0.) * .6, smoothstep(300., 1500., far) * .55);
#elif KIND == 44                                // the pool the sea has left: dark, wrinkled by the air, its bed showing at the edge
  vec2 g = vec2(wp.x, -wp.z); float t = time * alive * .03; vec2 w = vec2(soft(g * .35 + vec2(t, t * .4)) + .6 * textureLod(wool, g * vec2(1.3, 2.) - vec2(t * 1.9, t), 1.).b, soft(g * .35 - vec2(t * .6, t) + .4) + .6 * textureLod(wool, g * vec2(2., 1.3) + vec2(t, t * 2.1), 1.).b) - .8; n = normalize(vec3(w.x * .16, 1., w.y * .16)); float f = schlick(.03, clamp(dot(n, v), .02, 1.));
  c = vec3(.003, .008, .009) + textureLod(mirror, gl_FragCoord.xy / res + w * vec2(.02, .05), 2.4).rgb * f * .85; a = .55 + .45 * f;
#elif KIND == 46                                // fur
  c = vec3(.066, .042, .028) * (vec3(.05, .055, .08) * (.7 + .5 * n.y) + SUNC * .5 * max(0., dot(n, sun))) + SUNC * .03 * pow(1. - nv, 3.) * max(0., dot(n, sun) + .3) * max(0., dot(-v, sun));
#elif KIND == 35                                // lamps and tubes
  vec3 k = lin(vink.rgb); float on = 1.; if (vhang.y > 3.5) { float q = atan(eye.x - wp.x, eye.z - wp.z) - time * alive * .9; on = .25 + 2.5 * pow(max(0., cos(q * .5)), 24.); } c = mix(k, vec3(dot(k, vec3(.4))) + k * .8, .3 * nv * nv) * mix(1.6, 4., nv) * vink.a * on;
#elif KIND == 15                                // glass
  a = .04 + schlick(.06, nv) * .75; c = shine(wp, r, .8) * 1.1;
#elif KIND == 39                                // the sky, and the sun itself
  vec3 d = normalize(wp - e); c = heaven(d, 1.); float s = acos(clamp(dot(d, sun), -1., 1.)); c += vec3(5., 3.9, 2.7) * smoothstep(.0066, .0054, s) * smoothstep(-.0005, .0015, d.y);
  { vec3 b = abs(d); vec2 q = d.xz / max(b.y, .2) * 60., i = floor(q); float h = hash1(dot(i, vec2(1., 57.))), px = max(fwidth(d.x) + fwidth(d.z), 1e-5) * 60.; if (h > .985) c += vec3(.7, .8, 1.) * .35 * hash1(h * 91.) * smoothstep(px + .03, 0., length(fract(q) - .5)) * smoothstep(.3, .75, d.y) * (.8 + .2 * sin(time * alive * 2. + h * 900.)); }
#elif KIND == 7 || KIND == 8 || KIND == 9      // a module, as in the other shops; the sun falls on it where it gets there
  vec3 base = lin(vink.rgb), to = lamp - wp; float metal = vink.a, d2 = dot(to, to); to /= sqrt(d2); float nl = max(dot(n, to), 0.), rg = clamp(max(sqrt(vr * vr + bend * .8), metal * min(.62, fine * 34.)), .08, 1.);
  #if KIND == 7
  base = lin(texture2D(pic, vuv2).rgb); metal = 0.;
  #endif
  vec3 h = normalize(to + v), li = lampc / d2; float nh = max(dot(n, h), 0.), al = rg * rg + .003, dd = nh * nh * (al * al - 1.) + 1., spec = min(al * al / (3.14159 * dd * dd) * .25 / max(.25, nv + nl), 5.);
  vec3 f0 = mix(vec3(.04), base, metal), f = f0 + (1. - f0) * pow(1. - nv, 5.) * (1. - rg * .8), amb = shine(wp, n, 6.); amb = mix(amb, vec3(dot(amb, vec3(.3, .5, .2))), .4);
  c = base * (1. - metal) * (amb * 1.3 * all + li * nl) + shine(wp, r, 1. + rg * 5.) * f * mix(1., all, .5) * (.75 + .25 * metal) + li * nl * spec * f0;
  if (HELD < .5) { float s = max(0., dot(n, sun)) * (inclub(wp) ? beam(wp) : sunk); c += SUNC * s * (base + f0 * pow(max(0., dot(n, normalize(v + sun))), 60.) * 4.); }
  #if KIND == 9
  a = clamp(.07 + .75 * pow(1. - nv, 1.8) + dot(li * nl * spec * f0, vec3(.3)), 0., .85); c = shine(wp, r, .5) * (.7 + 1.6 * pow(1. - nv, 2.)) + li * nl * spec * f0;
  #endif
#elif KIND == 10                                // its little window: a slow wave in its maker's colour
  vec2 q = vuv2; float t = time * alive, k = res.x * .37, ev = pow(sin(3.14159 * q.x), 2.) * .36, f = 6. + mod(k, 5.) * 2.5, y = ev * sin(q.x * f * 3.14159 + t * 1.1 + k) * (.6 + .4 * sin(t * .31 + k)), y2 = ev * .8 * sin(q.x * f * 3.7 - t * .7), h = (q.y - .5), px = fwidth(q.y) * 1.2;
  float slope = ev * f * 3.14159 * res.y / res.x, w = .035 * 22. / res.y * (1. + .5 * slope) + px, on = smoothstep(w, w * .3, abs(h - y)) + .35 * smoothstep(w, w * .3, abs(h - y2)); c = (hue * on * 1.5 + on * on * .25 + hue * .014) * smoothstep(0., .03, min(q.x, 1. - q.x));
#elif KIND == 12
  vec2 q = abs(vuv2 - .5) * 2.; a = .6 * smoothstep(1., .35, q.x) * smoothstep(1., .2, q.y); c = vec3(.005, .004, .004);
#endif
  c = clamp(c, 0., 40.); c /= max(1., max(c.r, max(c.g, c.b)) / 5.); gl_FragColor = vec4(c, a);
}`;
const AIR = `${SHARED} uniform sampler2D room, deep; uniform mat4 back; uniform vec3 glows[${GLOWS}], glowc[${GLOWS}]; uniform int many; varying vec2 vUv;
float phase(float m) { float g = .55, k = 1. + g * g - 2. * g * m; return (1. - g * g) / (12.566 * k * sqrt(k)); }
void main() {
  vec4 c = texture2D(room, vUv); float z = texture2D(deep, vUv).r; vec4 w = back * vec4(vUv * 2. - 1., min(z, .999999) * 2. - 1., 1.); vec3 to = w.xyz / w.w - eye; float L = length(to); vec3 d = to / L + vec3(1e-5), sum = vec3(0.); bool sky = L > 1480.; float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), ahead = max(0., dot(d, sun));
  // the beams in the club: only the stretch that lies inside it is walked through
  { vec3 a = (vec3(gatep.x, 0., gatez) - eye) / d, b = (vec3(gatep.y, 3.15, -4.3) - eye) / d, lo = min(a, b), hi = max(a, b); float t0 = max(0., max(lo.x, max(lo.y, lo.z))), t1 = min(L, min(hi.x, min(hi.y, hi.z)));
    if (t1 > t0) { float k = (t1 - t0) / 30., s = 0.; for (int i = 0; i < 30; i++) { vec3 p = eye + d * (t0 + (float(i) + j) * k); float n = textureLod(wool, p.xz * .13 + vec2(time * .004, p.y * .17 - time * .005) * alive, 0.).r; s += beam(p) * (.3 + 2.8 * n * n); } sum += SUNC * 3.14159 * .0085 * s * k * phase(dot(d, sun)); } }
  // morning mist: low over the grass and the water, golden towards the sun, blue away from it
  float far = min(sky ? 1500. : L, 1500.), thick = (1. - exp(-far * .0011)) * exp(-max(0., eye.y + d.y * min(far, 120.) + 1.) * .09); vec3 haze = mix(vec3(.030, .034, .062), vec3(.30, .13, .075), pow(ahead, 3.)) + vec3(.3, .17, .09) * pow(ahead, 40.); if (!sky) c.rgb = mix(c.rgb, haze, clamp(thick * .8, 0., 1.));
  for (int i = 0; i < many; i++) { vec3 q = glows[i] - eye; float s = dot(q, d), h = sqrt(max(0., dot(q, q) - s * s) + .05); if (h > 2.) continue; sum += glowc[i] * (atan((L - s) / h) + atan(s / h)) / h * smoothstep(2., .3, h) * .00022; }
  gl_FragColor = vec4(clamp(c.rgb + sum, 0., 12.), 1.);
}`;

export function settlement({ THREE, R, C, mat, boxOf, keep, all, maps, calm, quad, SEEN, BOTH }) {
  const ground = new THREE.Group(); all.add(ground); const add = (shape, m, order = 0) => { const o = new THREE.Mesh(shape, m); o.renderOrder = order; o.frustumCulled = false; all.add(o); return o; }, V = a => new THREE.Vector3(...a), F = (a, n) => new THREE.Float32BufferAttribute(a, n), G = (a, n) => new THREE.InstancedBufferAttribute(new Float32Array(a), n);
  C.alive.value = C.wind.value = calm ? 0 : 1; C.sun.value.copy(V(R.sun).normalize()); maps.round2.wrapS = THREE.RepeatWrapping; C.around3.value = maps.round2; maps.clouds.wrapS = THREE.RepeatWrapping; C.clouds.value = maps.clouds; C.gate.value = maps.gate; maps.gate.generateMipmaps = false; maps.gate.minFilter = THREE.LinearFilter; C.gatep.value.set(...R.gate.slice(0, 4)); C.gatez.value = R.gate[4];
  let seed = 11; const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647, roo = {};
  for (const p of R.parts) {
    const k = p.name, u = boxOf(p), baked = { ...u, map: { value: maps[k] }, top: { value: R.tops[k] } }; keep(p.shape); if (k.startsWith('roo-')) { roo[k] = { shape: p.shape, u }; continue; }
    if (['ground', 'land', 'rock'].includes(k)) add(p.shape, mat(40, baked, BOTH)); else if (k.startsWith('map')) add(p.shape, mat(30, baked, BOTH)); else if (k === 'glass') add(p.shape, mat(15, u, SEEN), 4); else add(p.shape, mat({ small: 31, metal: 32, neon: 35 }[k.split('-')[0]], u, BOTH));
  }
  const sky = add(keep(new THREE.SphereGeometry(1700, 32, 16)), mat(39, {}, BOTH), 2);

  // ---------- the sea: a net that is finer the nearer it lies ----------
  { const nx = 240, ny = 260, at = [], tri = [], xs = Array.from({ length: nx + 1 }, (_, i) => { const s = i / nx * 2 - 1; return s < 0 ? -230 * Math.abs(s) ** 1.9 : 300 * s ** 1.9; }), ys = Array.from({ length: ny + 1 }, (_, j) => j < 190 ? 29 + j * 0.24 : 74.36 + ((j - 189) / (ny - 189)) ** 3 * 1500);
    for (const y of ys) { const wide = 1 + Math.max(0, y - 90) / 160; for (const x of xs) at.push(x * wide, 0, -y); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; tri.push(k, k + 1, k + nx + 2, k, k + nx + 2, k + nx + 1); }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', F(at, 3)); g.setIndex(tri); add(g, mat(43, {}, { ...BOTH, transparent: true }), 3); }
  { const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', F([-15, POOL, -24.8, -5.4, POOL, -24.8, -5.4, POOL, -31, -15, POOL, -31], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); ground.add(add(g, mat(44, {}, { ...SEEN, ...BOTH }), 3)); }

  // ---------- pines: one branch, as often as there are branches ----------
  { const at = [], way = [], ink = [], tri = [], cord = (pts, r0, r1, t0) => { const o = at.length / 3, n = pts.length; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], w = b.map((v, k) => v - a[k]), r = r0 + (r1 - r0) * i / (n - 1); for (const s of [-1, 1]) { at.push(p[0], p[2], -p[1]); way.push(w[0], w[2], -w[1]); ink.push(t0 ?? i / (n - 1), s, r / 0.02, 0); } if (i) tri.push(o + i * 2 - 2, o + i * 2 - 1, o + i * 2, o + i * 2, o + i * 2 - 1, o + i * 2 + 1); }); };
    const spine = t => [t, 0.02 * Math.sin(t * 5), -0.05 * Math.sin(t * 3.1) + 0.15 * t ** 3]; cord(Array.from({ length: 7 }, (_, i) => spine(i / 6)), 0.012, 0.006);
    for (let i = 0; i < 96; i++) { const t = 0.12 + 0.87 * i / 95, s = i % 2 ? 1 : -1, l = (0.3 * (1 - 0.72 * t) + 0.03) * (0.7 + 0.5 * dice()), [x, y, z] = spine(t); cord([0, 0.5, 1].map(k => [x + l * 0.62 * k, y + s * l * k, z + l * 0.5 * k * k - 0.02 * k]), 0.0085, 0.004, t); }
    const g = keep(new THREE.InstancedBufferGeometry()), L = R.pines, cut = (a, b) => G(L.flatMap(p => p.slice(a, b)), b - a); g.setAttribute('position', F(at, 3)); g.setAttribute('way', F(way, 3)); g.setAttribute('ink', F(ink, 4)); g.setIndex(tri); g.setAttribute('m0', cut(0, 4)); g.setAttribute('m1', cut(4, 8)); g.setAttribute('m2', cut(8, 12)); g.setAttribute('lit', cut(12, 14)); g.instanceCount = L.length; add(g, mat(42, {}, BOTH), 1); }

  // ---------- grass ----------
  { const root = [], ink = [], tuft = (list, n, tall, wide, wild) => { for (const [x, y, z, k] of list) for (let i = 0; i < n; i++) { const a = dice() * 6.283, d = wide * k * Math.sqrt(dice()); root.push(x + d * Math.cos(a), y - 0.01, z + d * Math.sin(a), tall * k * (0.55 + 0.55 * dice())); ink.push(a / 6.283, 0.15 + dice(), dice(), wild); } }; tuft(R.lawn, 9, 0.085, 0.2, 0); tuft(R.wild, 34, 0.62, 0.1, 1);
    const g = keep(new THREE.InstancedBufferGeometry()); g.setAttribute('position', F([-1, 0, 0, 1, 0, 0, -1, 0.5, 0, 1, 0.5, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); g.setAttribute('root', G(root, 4)); g.setAttribute('ink', G(ink, 4)); g.instanceCount = root.length / 4; add(g, mat(45, { map: { value: maps.ground }, top: { value: R.tops.ground }, rect: { value: new THREE.Vector4(...R.rects.ground) } }, BOTH), 1); }

  // ---------- kangaroos: each [x, y, turned, how large, up]. They eat, lift their heads, and keep their distance ----------
  const floor = (x, y) => { const m = R.walk.map, i = Math.round((x - m.x) / m.step), j = Math.round((y - m.y) / m.step); return (m.z[Math.min(j, m.z.length / m.w - 1) * m.w + Math.min(i, m.w - 1)] % 10000) / 100; }, open = (x, y) => x > 15 && x < 28.6 && y > -3 && y < 14 && !R.walk.round.some(([a, b, r]) => Math.hypot(x - a, y - b) < r + 0.7);
  const roos = R.roos.map(([x, y, a, k, up], i) => { const pose = { value: new THREE.Vector3() }, both = ['roo-up', 'roo-down'].map(n => add(roo[n].shape, mat(46, { ...roo[n].u, pose }, BOTH))); return { x, y, a, k, up, pose, both, head: 0, to: null, next: 3 + i * 2.3, t: 0, hop: 0, lift: 0 }; });
  const stir = (q, dt, t, cam) => {
    const mx = cam.position.x - q.x, my = -cam.position.z - q.y, d = Math.hypot(mx, my); if (!calm && !q.to) {
      if (d < 4.2) { let best = null; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, x = q.x + 7 * Math.cos(a), y = q.y + 7 * Math.sin(a); if (!open(x, y) || !open(q.x + 3.5 * Math.cos(a), q.y + 3.5 * Math.sin(a)) || roos.some(o => o !== q && Math.hypot((o.to?.[0] ?? o.x) - x, (o.to?.[1] ?? o.y) - y) < 1.5)) continue; const f = Math.hypot(cam.position.x - x, -cam.position.z - y) - 0.4 * Math.cos(a - q.a - Math.PI / 2); if (!best || f > best[0]) best = [f, x, y]; } if (best && best[0] > d + 1) { q.to = [best[1], best[2]]; q.up = 1; q.t = 0; } }
      else if (d < 9) { q.up = 1; q.next = Math.max(q.next, t + 4); } else if (t > q.next) { q.up = 1 - q.up; q.next = t + (q.up ? 4 : 9) + dice() * 8; } }
    let y = 0, lean = 0; if (q.to) { const dx = q.to[0] - q.x, dy = q.to[1] - q.y, left = Math.hypot(dx, dy), want = Math.atan2(dy, dx) - Math.PI / 2; let da = (want - q.a + Math.PI * 5) % (Math.PI * 2) - Math.PI; q.a += da * (1 - Math.exp(-dt * 9)); q.t += dt / 0.46; const h = q.t % 1; if (Math.abs(da) < 0.9) { const go = Math.min(left, dt * 4.6 * (h < 0.8 ? 1 : 0.3)); q.x += dx / (left || 1) * go; q.y += dy / (left || 1) * go; } y = 0.42 * Math.sin(Math.min(1, h / 0.8) * Math.PI); lean = 0.55; if (left < 0.1 && h > 0.8) { q.to = null; q.next = t + 6; } }
    q.lift += (lean - q.lift) * (1 - Math.exp(-dt * 8)); const face = q.up && d < 14 ? Math.max(-1.1, Math.min(1.1, (Math.atan2(my, mx) - Math.PI / 2 - q.a + Math.PI * 5) % (Math.PI * 2) - Math.PI)) : q.up ? 0.5 * Math.sin(t * 0.23 + q.k * 20) : 0; q.head += (face - q.head) * (1 - Math.exp(-dt * 4)); q.pose.value.set(q.head, calm ? 0 : Math.sin(t * 2.6 + q.k * 9), q.lift);
    q.both.forEach((o, i) => { o.visible = (i === 0) === !!q.up; o.position.set(q.x, floor(q.x, q.y) + y * q.k, -q.y); o.rotation.y = q.a; o.scale.setScalar(q.k); o.updateMatrixWorld(); });
  };

  const list = R.glows.slice(0, GLOWS), u = { ...C, room: { value: null }, deep: { value: null }, back: { value: new THREE.Matrix4() }, many: { value: list.length }, glows: { value: Array.from({ length: GLOWS }, (_, i) => V(list[i]?.slice(0, 3) ?? [0, 0, 0])) }, glowc: { value: Array.from({ length: GLOWS }, (_, i) => V(list[i]?.slice(3).map(v => Math.min(v, 20)) ?? [0, 0, 0])) } }, air = quad(AIR, u); let when = 0;
  return {
    ground, uniforms: u, roos, level: POOL, get dull() { const p = this.at; return !p || Math.hypot(p.x + 10, p.z + 27.5) > 13 || p.y > 1; },      // dull: nothing here mirrors, so the world needn't be drawn upside down
    move(dt, cam) { when += dt; this.at = cam.position; sky.position.set(cam.position.x, 0, cam.position.z); for (const q of roos) stir(q, dt, when, cam); },
    mist(renderer, from, cam, flat) { u.room.value = from.texture; u.deep.value = from.depthTexture; u.back.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); renderer.render(air, flat); },
  };
}
