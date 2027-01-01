// The iron cathedral in the FOUNDRY (shops/foundry): what shop.view.js needs there instead of a room. The light that is always there comes from Blender (shops/foundry/page.py), and so does,
// as pictures of their own, the light of a flash through the rose window: lightning here is real light with real shadows, turned up and down. What moves is worked out live:
// the rays of the moon through the rose and the tall windows, which never go out, those of a flash, the storm outside with its rain, metal that runs, sparks, flames,
// and a ladle that travels under the roof and carries its glow along. One can climb here: `level` is the floor the mirror lies in, down in the nave or up in the chapel.
// A corner's `hang` = [1 the ladle, 2 a chain, 3 the crane; how it behaves; where in its turn; how much it gleams]; `rough` = its own colour, `dash` = what a flash does to it.
const GLOWS = 16, LOFT = 21.5, UP = 3.4, END = 29.5, ROSE = 8.6, RR = 2.75, WIDE = 2.9;      // the same numbers as in shops/foundry/make.py

export const FOUNDRY_COMMON = THREE => ({ alive: { value: 1 }, level: { value: 0 }, calmed: { value: 1 }, flash: { value: 0 }, bolt: { value: new THREE.Vector3() }, pivots: { value: [0, 1].map(() => new THREE.Vector3()) }, swing: { value: [0, 1].map(() => new THREE.Vector2()) }, haul: { value: 0 }, pot: { value: new THREE.Vector3() }, breath: { value: 0 },
  moon: { value: new THREE.Vector3(0, 0.5, -1) }, side: { value: new THREE.Vector3(1, 1, 0) }, dashed: { value: new THREE.Vector3(0, 0.5, -1) }, rose: { value: null }, around3: { value: null }, around4: { value: null }, around5: { value: null } });

const SHARED = `uniform float flip, time, alive, level, calmed, flash, breath; uniform vec3 eye, moon, side, dashed, pot, bolt; uniform sampler2D around, around2, around3, around4, around5, wool, rose;
const vec3 MOON = vec3(.55, .72, 1.) * 2.5, DASH = vec3(.75, .85, 1.) * 5.4;
vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec2 over(vec3 d) { return vec2(.5 + atan(d.x, -d.z + (abs(d.x) + abs(d.z) < 1e-5 ? 1e-4 : 0.)) / 6.2831853, .5 + asin(clamp(d.y, -1., 1.)) / 3.14159265); }
// what is all round, looked up where the reflected line meets the walls of the place one is in
vec3 shine(vec3 p, vec3 d, float lod) {
  vec3 lo = vec3(-3.6, 0., -29.5), hi = vec3(3.6, 12.5, .3), from = vec3(0., 2.2, -11.); int k = 0; d += 1e-4;
  if (p.y > 3.3 && p.z < -21.) { lo.y = UP_; from = vec3(0., 5., -24.1); k = 1; } else if (p.x < -3.65) { lo = vec3(-8., 0., -12.5); hi = vec3(-3.4, 4.3, -2.5); from = vec3(-5.1, 1.6, -7.5); k = 2; } else if (p.x > 3.65) { bool e = p.z > -7.5; lo = vec3(3.6, 0., e ? -7.35 : -12.45); hi = e ? vec3(7.1, 2.75, -2.65) : vec3(8.6, 3.1, -7.55); from = e ? vec3(4.8, 1.6, -5.) : vec3(5.9, 1.6, -10.3); k = e ? 4 : 3; }
  vec3 q = clamp(p, lo + .01, hi - .01), t = (mix(lo, hi, step(0., d)) - q) / d; vec2 uv = over(normalize(q + d * min(t.x, min(t.y, t.z)) - from));
  vec3 c = k == 0 ? textureLod(around, uv, lod).rgb : k == 1 ? textureLod(around2, uv, lod).rgb : k == 2 ? textureLod(around3, uv, lod).rgb : k == 3 ? textureLod(around4, uv, lod).rgb : textureLod(around5, uv, lod).rgb; c = lin(c) * 4.;
  return c + (k < 2 ? vec3(.02, .028, .04) * flash + c * c.b / (c.r + .02) * flash * 1.2 : vec3(0.)); }
// light from far away that comes through the rose: where the line towards it goes through the window, and whether the gallery is in its way
vec2 gable(vec3 p, vec3 s) { float k = (-END_ - p.z) / s.z; return vec2(p.x + s.x * k, p.y + s.y * k - ROSE_); }
float under(vec3 p, vec3 s) { if (p.y > UP_ - .02) return 1.; return smoothstep(-LOFT_ - .05, -LOFT_ + .05, p.z + s.z * (UP_ - p.y) / s.y); }
float rays(vec3 p, vec3 s, float wide) { vec2 q = gable(p, s) / (2. * WIDE_) + .5; if (abs(p.x) > 3.62 || q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return 0.; return textureLod(rose, q, max(0., log2(wide * (p.z + END_) * 88. + .5))).r * under(p, s); }
// the tall windows on the right, two to a bay
float panes(float y, float h) { float u = abs(abs(mod(y + 2.5, 5.) - 2.5) - .95), a = smoothstep(.56, .38, u) * smoothstep(5., 5.2, h); return (h > 7.577 ? smoothstep(1.03, .87, length(vec2(u + .475, h - 7.577))) : a) * step(.4, y) * step(y, 28.9); }
// the ladle's glow, from above its rim: hardly any of it gets down past its own belly. And the furnace, which breathes. Both stop at the walls of the nave
vec3 warm(vec3 p, vec3 n) {
  vec3 c = vec3(0.); { vec3 to = pot - p; float d2 = dot(to, to) + .3, l = sqrt(d2), nl = max(0., dot(n, to) / l), on = mix(.2, 1., smoothstep(.75, .2, to.y / l)); if (abs(p.x) > 3.65) { float k = (abs(p.x) - 3.6) / abs(to.x); on *= smoothstep(4.3, 4.1, p.y + to.y * k); } if (p.y < 3.3 && p.z < -LOFT_) on = 0.; c += vec3(3.3, 1.39, .4) * nl * on / d2; }
  { vec3 to = vec3(0., 1.3, -LOFT_ + .2) - p; float d2 = dot(to, to) + .5; if (abs(p.x) < 3.65 && p.z > -LOFT_) c += vec3(4.4, 1.6, .4) * breath * max(0., dot(n, to)) / (d2 * sqrt(d2)); } return c; }
`.replace(/(UP|LOFT|END|ROSE|WIDE)_/g, (_, k) => ({ UP, LOFT, END, ROSE, WIDE }[k].toFixed(3)));
export const FOUNDRY_VERT = `uniform float flip, time, level, haul; uniform vec3 pivots[2]; uniform vec2 swing[2]; uniform vec3 low, span; attribute vec4 ink, rough, dash, hang; attribute vec2 spot; varying vec3 wp, wn, vo; varying vec4 vink, vhang, vown, vdash; varying float vr; varying vec2 vspot, vuv2;
void swung(inout vec3 q, inout vec3 n, int i) { vec3 h = pivots[i], e = q - h; vec2 a = swing[i]; float cx = cos(a.x), sx = sin(a.x), cz = cos(a.y), sz = sin(a.y); mat3 m = mat3(cz, sz, 0., -sz, cz, 0., 0., 0., 1.) * mat3(1., 0., 0., 0., cx, sx, 0., -sx, cx); q = h + m * e; n = m * n; }
void main() {
  vo = low + position * span; vec3 q = vo, n = normal; vink = ink; vown = rough; vdash = dash; vhang = vec4(floor(hang.xy * 255. + .5), hang.zw); int i = int(vhang.x);
  #if KIND == 31 || KIND == 32 || KIND == 34
  if (i == 1) swung(q, n, 0); if (i == 2) swung(q, n, 1); if (i == 1 || i == 3) q.z += haul;
  #endif
  vec4 p = modelMatrix * vec4(q, 1.); gl_Position = projectionMatrix * viewMatrix * p; wp = p.xyz; wn = mat3(modelMatrix) * n; if (flip < 0.) { wp.y = 2. * level - wp.y; wn.y = -wn.y; } vr = rough.x; vspot = spot; vuv2 = uv;
}`;
export const FOUNDRY_FRAG = `${SHARED} uniform sampler2D map, own, strike, pic, mirror; uniform float top, topd, loud, all, HELD; uniform vec2 res; uniform vec3 lamp, lampc, hue; varying vec3 wp, wn, vo; varying vec4 vink, vhang, vown, vdash; varying float vr; varying vec2 vspot, vuv2;
float schlick(float f, float c) { return f + (1. - f) * pow(1. - c, 5.); }
float soft(vec2 p) { return textureLod(wool, p, 0.).r; }
void main() {
  vec3 n = wn / max(length(wn), 1e-5), e = vec3(eye.x, flip < 0. ? 2. * level - eye.y : eye.y, eye.z), v = normalize(e - wp); if (dot(n, v) < 0.) n = -n; float nv = clamp(dot(n, v), .001, 1.); vec3 r = reflect(-v, n), c = vec3(0.), nx = dFdx(wn), ny = dFdy(wn); float a = 1., bend = min(1., sqrt(dot(nx, nx) + dot(ny, ny))), fine = length(fwidth(vo)), m = vhang.y;
  if (flip < 0. && wp.y < level + .002) discard;
#if KIND == 30                                  // large things
  vec3 o = lin(texture2D(own, vspot).rgb); c = lin(texture2D(map, vspot).rgb) * top + lin(texture2D(strike, vspot).rgb) * topd * flash + o * warm(wp, n) + shine(wp, r, 6.5 - 4. * vhang.w) * schlick(.05, nv) * vhang.w * vhang.w * 1.1;
#elif KIND == 31                                // small things, light and colour at their corners
  c = lin(vink.rgb) * loud + lin(vdash.rgb) * loud * flash + lin(vown.rgb) * warm(wp, n) + shine(wp, r, min(7., 6.5 - 4. * vhang.w + bend * 3.)) * schlick(.04, nv) * vhang.w * vhang.w * .9;
#elif KIND == 32                                // brass (a = 1) and bare steel
  vec3 f0 = mix(vec3(.5), vec3(.78, .47, .14), vink.a); c = (lin(vink.rgb) + lin(vdash.rgb) * flash) * loud * .5 + f0 * shine(wp, r, 1.6 + bend * 4. + min(2.5, fine * 400.)) + f0 * warm(wp, n) * .4;
#elif KIND == 33                                // the floors: plates and flags with water standing on them here and there
  float w = smoothstep(.43, .56, soft(wp.xz * .12 + .37)), rough_ = mix(.85, .12, w); vec2 q = vec2(textureLod(wool, wp.xz * 1.1, 1.).r, textureLod(wool, wp.zx * 1.1 + .4, 1.).r) - .5; float here = (1. - smoothstep(.03, .2, abs(wp.y - level))) * calmed, g = .82 + .36 * soft(wp.xz * 2.3);
  vec3 back = mix(shine(wp, r, 1. + 5. * rough_), textureLod(mirror, gl_FragCoord.xy / res + q * mix(.05, .022, w), mix(5.2, 1.6, w)).rgb, here); c = lin(texture2D(map, vspot).rgb) * top * g + lin(texture2D(strike, vspot).rgb) * topd * flash * g + lin(texture2D(own, vspot).rgb) * warm(wp, n) + back * schlick(mix(.05, .07, w), nv) * mix(.55, 1.25, w);
#elif KIND == 34                                // metal: a dark skin that keeps tearing open
  float t = time * alive; vec2 q = m < .5 ? vec2(vo.x * .7, vo.z * .32 - t * .045) : m < 1.5 ? vec2(vo.x * .16, vo.y * .16 - t * .035) : m < 2.5 ? vo.xz * .8 + vo.y * .5 : vo.xz * 1.6 + vec2(0., t * .03); if (m < .5 && vo.x < -.36 && vo.z > -8.2) q = vec2(vo.z * .7, -vo.x * .32 - t * .045); if (vhang.x > .5) q = vo.xz * .5 + vec2(t * .012, vo.y * .4);
  float h = soft(q + (soft(q * 1.7 + t * .01) - .5) * .12) * .62 + textureLod(wool, q * 3.1, 0.).r * .38, k = smoothstep(.33, .55, h); k = m > 2.5 ? smoothstep(.3, .7, h + .12 * sin(t * (.7 + vhang.z) + vhang.z * 40.)) : m > 1.5 ? .35 + .5 * k + .12 * sin(t * .8 + vo.x * 2.) : k;
  c = mix(vec3(.95, .20, .012), (m < .5 ? vec3(1., .62, .15) : m < 1.5 ? vec3(1., .60, .13) : vec3(1., .46, .06)) * (m < .5 ? 3.6 : m < 1.5 ? 3.0 + 2. * breath : m < 2.5 ? 2.6 : 2.2), k * k);
#elif KIND == 35                                // flames, lamps and tubes
  float on = vink.a > .75 && vink.a < .9 ? .55 + .45 * smoothstep(-.2, .3, sin(time * alive * 1.7)) : 1.; vec3 k = lin(vink.rgb); c = mix(k, vec3(dot(k, vec3(.4))) + k * .8, .22 * nv * nv) * mix(1.8, 4.2, nv) * on;
#elif KIND == 39                                // the storm
  vec3 d = normalize(wp - e); float t = time * alive, up = max(d.y, .02); vec2 q = d.xz / (up + .25) * .16 + t * vec2(.006, .0035); float k = soft(q) * .6 + soft(q * 2.3 + vec2(t * .004, .3)) * .4; k = smoothstep(.38, .62, k); c = mix(vec3(.02, .03, .05), vec3(.34, .46, .66), k) * .6;
  float az = atan(d.x, -d.z), el = asin(d.y), da = az - bolt.x; c += (vec3(.5, .62, .9) * (.5 + k) + vec3(.9, .95, 1.) * 1.6 * exp(-da * da * 30.) * (.4 + k)) * flash;
  if (bolt.z > .01) { float jag = (soft(vec2(el * .9 + bolt.y, bolt.y)) - .5) * .5 + (soft(vec2(el * 5. + bolt.y, .3)) - .5) * .075, x = abs(da - jag), fork = abs(da - jag - max(0., bolt.y * .1 + .24 - el) * .55), px = fwidth(az) + 1e-4; c += vec3(.85, .92, 1.) * 9. * bolt.z * (smoothstep(.0035 + px, .001, x) + .5 * smoothstep(.0018 + px, .0004, fork) * step(.1, el)) * smoothstep(-.02, .05, el); }
  { float s = 0.; for (int i = 0; i < 2; i++) { float f = 210. + 190. * float(i); vec2 w = vec2(az * f + el * f * .12, el * 2.6 + t * (2.6 + float(i))); float id = floor(w.x), h = fract(sin(id * 12.9898 + float(i)) * 43758.5453); s += smoothstep(.5, .1, abs(fract(w.x) - .5)) * smoothstep(.8, 1., fract(w.y + h * 7.)) * step(.35, h); } c += vec3(.5, .6, .8) * s * (.07 + .6 * flash); }
#elif KIND == 7 || KIND == 8 || KIND == 9      // a module, as in the other shops; the moon, a flash and the ladle fall on it too
  vec3 base = lin(vink.rgb), to = lamp - wp; float metal = vink.a, d2 = dot(to, to); to /= sqrt(d2); float nl = max(dot(n, to), 0.), rg = clamp(max(sqrt(vr * vr + bend * .8), metal * min(.62, fine * 34.)), .08, 1.);
  #if KIND == 7
  base = lin(texture2D(pic, vuv2).rgb); metal = 0.;
  #endif
  vec3 h = normalize(to + v), li = lampc / d2; float nh = max(dot(n, h), 0.), al = rg * rg + .003, dd = nh * nh * (al * al - 1.) + 1., spec = min(al * al / (3.14159 * dd * dd) * .25 / max(.25, nv + nl), 5.);
  vec3 f0 = mix(vec3(.04), base, metal), f = f0 + (1. - f0) * pow(1. - nv, 5.) * (1. - rg * .8), amb = shine(wp, n, 6.); amb = mix(amb, vec3(dot(amb, vec3(.3, .5, .2))), .4);
  c = base * (1. - metal) * (amb * 1.3 * all + li * nl) + shine(wp, r, 1. + rg * 5.) * f * mix(1., all, .5) * (.75 + .25 * metal) + li * nl * spec * f0;
  if (HELD < .5) { c += base * warm(wp, n) * .8; float a1 = max(dot(n, moon), 0.), a2 = max(dot(n, dashed), 0.); if (a1 > 0.) c += MOON * rays(wp, moon, .02) * (base * a1 + f0 * pow(max(dot(n, normalize(v + moon)), 0.), 60.) * 4.); if (a2 * flash > 0.) c += DASH * flash * rays(wp, dashed, .004) * (base * a2 + f0 * pow(max(dot(n, normalize(v + dashed)), 0.), 60.) * 4.); }
  #if KIND == 9
  a = clamp(.07 + .75 * pow(1. - nv, 1.8) + dot(li * nl * spec * f0, vec3(.3)), 0., .85); c = shine(wp, r, .5) * (.7 + 1.6 * pow(1. - nv, 2.)) + li * nl * spec * f0;
  #endif
#elif KIND == 10                                // its little window: a slow wave in its maker's colour
  vec2 q = vuv2; float t = time * alive, k = res.x * .37, ev = pow(sin(3.14159 * q.x), 2.) * .36, f = 6. + mod(k, 5.) * 2.5, y = ev * sin(q.x * f * 3.14159 + t * 1.1 + k) * (.6 + .4 * sin(t * .31 + k)), y2 = ev * .8 * sin(q.x * f * 3.7 - t * .7), h = (q.y - .5), px = fwidth(q.y) * 1.2;
  float slope = ev * f * 3.14159 * res.y / res.x, w = .035 * 22. / res.y * (1. + .5 * slope) + px, on = smoothstep(w, w * .3, abs(h - y)) + .35 * smoothstep(w, w * .3, abs(h - y2)); c = (hue * on * 1.5 + on * on * .25 + hue * .014) * smoothstep(0., .03, min(q.x, 1. - q.x));
#elif KIND == 12
  vec2 q = abs(vuv2 - .5) * 2.; a = .6 * smoothstep(1., .35, q.x) * smoothstep(1., .2, q.y); c = vec3(.005, .004, .005);
#endif
  c = clamp(c, 0., 40.); c /= max(1., max(c.r, max(c.g, c.b)) / 5.); gl_FragColor = vec4(c, a);
}`;
// sparks: each goes its own way again and again, worked out from the time alone. born = where; way = how fast; kind = [when in its round, how long a round is, how long it lives, 1 = it falls from the ladle]
const SPARK_V = `uniform float time, flip, level, haul, tall; attribute vec3 way; attribute vec4 kind; varying float hot;
void main() { float t = mod(time + kind.x * kind.y, kind.y), n = floor((time + kind.x * kind.y) / kind.y), k = t / kind.z; float r = fract(sin(n * 12.9898 + kind.x * 78.233) * 43758.5453), q = fract(r * 17.3); vec3 w = way * (.6 + .8 * r), p = position + vec3(q - .5, 0., r - .5) * mix(.12, .015, kind.w); p.z += kind.w * haul;
  if (kind.w > .5) { p.y -= 4.9 * t * t; if (p.y < .03) { float s = t - sqrt((position.y - .03) / 4.9); p = vec3(p.x + w.x * s, max(.02, 2.2 * r * s - 4.9 * s * s), p.z + w.z * s); } } else { p += w * t * (1. - .25 * k) + vec3(sin(t * 5. + r * 30.), 0., cos(t * 4. + r * 20.)) * .05 * t; p.y -= .9 * t * t * step(.5, q); }
  hot = k < 1. ? (1. - k) * (1. - k) : 0.; vec4 s = viewMatrix * modelMatrix * vec4(p, 1.); gl_Position = projectionMatrix * s; gl_PointSize = hot > 0. ? clamp(tall * .011 / max(.1, -s.z), 1.3, 9.) : 0.; if (hot <= 0. || (flip < 0. && level > 1.)) gl_Position = vec4(2., 2., 2., 1.); }`, SPARK_F = `varying float hot; void main() { float q = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(mix(vec3(1., .2, .01), vec3(1., .62, .18), hot) * 5. * min(1., hot * 2.), max(0., 1. - q * q)); }`;
// the rose window as the light sees it: twelve lights round a thirteenth, one of them dark
const ROSE_F = `varying vec2 vUv; float ring(float d, float r, float t) { return smoothstep(t - .006, t + .006, abs(d - r)); }
void main() { vec2 p = (vUv - .5) * ${(2 * WIDE).toFixed(3)}; float d = length(p), g = smoothstep(${RR - 0.1} + .006, ${RR - 0.1} - .006, d) * ring(d, .62, .05) * ring(d, .5, .025) * ring(d, 1.28, .045) * ring(d, ${RR - 0.16}, .03), a = atan(p.y, p.x), s = 3.14159265 / 6., n = floor(a / s), b = (n + .5) * s; vec2 m = 1.98 * vec2(cos(b), sin(b)); float q = length(p - m); g *= ring(q, .5, .032); if (n == 5. && q < .5) g = 0.;
  float l = a - round(a / s) * s; if (d > .62) g *= smoothstep(.024, .036, abs(sin(l)) * d); gl_FragColor = vec4(g, g, g, 1.); }`;
const AIR = `${SHARED} uniform sampler2D room, deep; uniform mat4 back; uniform vec3 glows[${GLOWS}], glowc[${GLOWS}]; uniform int many; varying vec2 vUv;
float dusty(vec3 p) { float k = textureLod(wool, p.xz * .11 + vec2(time * .004, p.y * .13 - time * .005) * alive, 0.).r; return .35 + 2.6 * k * k; }
// how much of a line of sight lies in the light that comes through the rose: only the stretch inside the slanting cylinder behind the window is walked through
float shaft(vec3 d, float L, vec3 s, float wide, float j) {
  vec2 a = gable(eye, s), b = gable(eye + d, s) - a + 1e-5; float A = dot(b, b), B = dot(a, b), D = B * B - A * (dot(a, a) - ${(RR * RR).toFixed(3)}); if (D <= 0.) return 0.; D = sqrt(D); float t0 = max(0., (-B - D) / A), t1 = min(L, (-B + D) / A);
  float x0 = (-3.6 - eye.x) / d.x, x1 = (3.6 - eye.x) / d.x; t0 = max(t0, min(x0, x1)); t1 = min(t1, max(x0, x1)); if (t1 <= t0) return 0.; float k = (t1 - t0) / 26., sum = 0.; for (int i = 0; i < 26; i++) { vec3 p = eye + d * (t0 + (float(i) + j) * k); if (p.z < -29.45) break; sum += rays(p, s, wide) * dusty(p); } return sum * k; }
float tall(vec3 d, float L, float j) {
  float k0 = (3.7 - eye.x) / side.x, ya = eye.y + side.y * k0, yb = d.y - side.y * d.x / side.x + 1e-5, t0 = (5.05 - ya) / yb, t1 = (8.45 - ya) / yb; if (t0 > t1) { float s = t0; t0 = t1; t1 = s; } float x0 = (-3.6 - eye.x) / d.x, x1 = (3.6 - eye.x) / d.x; t0 = max(max(t0, 0.), min(x0, x1)); t1 = min(min(t1, L), max(x0, x1)); if (t1 <= t0) return 0.;
  float k = (t1 - t0) / 28., sum = 0.; for (int i = 0; i < 28; i++) { vec3 p = eye + d * (t0 + (float(i) + j) * k); float q = (3.7 - p.x) / side.x; if (p.y < 3.3 && p.z < -21.5) continue; sum += panes(-(p.z + side.z * q), p.y + side.y * q) * dusty(p); } return sum * k; }
float ahead(vec3 d, vec3 s) { float g = .55, k = 1. + g * g - 2. * g * dot(d, s); return (1. - g * g) / (k * sqrt(k)); }
void main() {
  vec4 c = texture2D(room, vUv); float z = texture2D(deep, vUv).r; vec4 w = back * vec4(vUv * 2. - 1., z * 2. - 1., 1.); vec3 to = w.xyz / w.w - eye; float L = length(to); vec3 d = to / L + vec3(1e-5), sum = vec3(0.); if (d.z < 0.) L = min(L, (-29.45 - eye.z) / d.z); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  float up = mix(1., .5, smoothstep(2., 4.8, eye.y));      // in the chapel one stands right before the window: thinner air there
  sum += MOON * shaft(d, L, moon, .011, j) * ahead(d, moon) * .0025 * up; sum += MOON * tall(d, L, j) * ahead(d, side) * .0026 * up; if (flash > .004) sum += DASH * flash * shaft(d, L, dashed, .004, j) * ahead(d, dashed) * .0025 * up;
  for (int i = 0; i < many; i++) { vec3 q = glows[i] - eye; float s = dot(q, d), h = sqrt(max(0., dot(q, q) - s * s) + .05); if (h > 2.5) continue; sum += glowc[i] * (atan((L - s) / h) + atan(s / h)) / h * smoothstep(2.5, .4, h) * .00022; }
  { vec3 q = pot - eye; float s = dot(q, d), h = sqrt(max(0., dot(q, q) - s * s) + .25); sum += vec3(1., .4, .1) * (atan((L - s) / h) + atan(s / h)) / h * .012 * smoothstep(7., .5, h); }
  { vec3 q = vec3(0., 1.3, -20.6) - eye; float s = dot(q, d), h = sqrt(max(0., dot(q, q) - s * s) + .5); sum += vec3(1., .36, .08) * (1. + breath) * (atan((L - s) / h) + atan(s / h)) / h * .016 * smoothstep(9., .5, h); }
  gl_FragColor = vec4(clamp(c.rgb + sum, 0., 12.), 1.);
}`;

export function cathedral({ THREE, R, C, mat, boxOf, keep, all, maps, calm, quad, rt, SEEN, BOTH }) {
  const ground = new THREE.Group(); all.add(ground); const add = (shape, m, order = 0) => { const o = new THREE.Mesh(shape, m); o.renderOrder = order; o.frustumCulled = false; all.add(o); return o; }, V = a => new THREE.Vector3(...a);
  C.alive.value = calm ? 0 : 1; C.moon.value.set(...R.moon); C.side.value.set(...R.side); C.dashed.value.set(...R.flash); R.pivots.forEach((p, i) => C.pivots.value[i].set(...p)); for (const [k, t] of [['around3', maps.round2], ['around4', maps.round3], ['around5', maps.round4]]) { t.wrapS = THREE.RepeatWrapping; C[k].value = t; }
  for (const p of R.parts) {
    const u = boxOf(p), k = p.name, n = k.at(-1), baked = { ...u, map: { value: maps[`map${n}`] }, own: { value: maps[`col${n}`] }, strike: { value: maps[`dash${n}`] }, top: { value: R.tops[`map${n}`] }, topd: { value: R.tops[`dash${n}`] } }; keep(p.shape);
    if (k.startsWith('floor')) ground.add(add(p.shape, mat(33, baked, BOTH))); else if (k.startsWith('map')) add(p.shape, mat(30, baked, BOTH)); else add(p.shape, mat({ small: 31, metal: 32, neon: 35, melt: 34 }[k], u, BOTH));
  }
  const sky = add(keep(new THREE.SphereGeometry(440, 24, 12)), mat(39, {}, BOTH), 2), list = R.glows.slice(0, GLOWS), u = { ...C, room: { value: null }, deep: { value: null }, back: { value: new THREE.Matrix4() }, many: { value: list.length }, glows: { value: Array.from({ length: GLOWS }, (_, i) => V(list[i]?.slice(0, 3) ?? [0, 0, 0])) }, glowc: { value: Array.from({ length: GLOWS }, (_, i) => V(list[i]?.slice(3).map(v => Math.min(v, 20)) ?? [0, 0, 0])) } }, air = quad(AIR, u);
  const window_ = keep(rt(512, 512, { type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })), glass = quad(ROSE_F); C.rose.value = window_.texture; let drawn = false;

  // ---------- sparks: out of the furnace, off the smith's fire, and what drips from the ladle ----------
  const tall = { value: 900 }, [lx, ly, lz] = R.ladle;
  if (!calm) {
    const at = [], way = [], kind = []; let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, put = (p, w, k) => { at.push(...p); way.push(...w); kind.push(...k); };
    for (let i = 0; i < 90; i++) put([(rnd() - 0.5) * 1.8, 0.3 + rnd() * 1.2, -LOFT + 0.1], [(rnd() - 0.5) * 1.1, 0.7 + rnd() * 1.1, 0.5 + rnd() * 1.6], [rnd(), 3 + rnd() * 4, 1 + rnd() * 1.8, 0]);
    for (let i = 0; i < 26; i++) put([-7.1 + (rnd() - 0.5) * 0.4, 1, -9.05 + (rnd() - 0.5) * 0.6], [(rnd() - 0.5) * 0.3, 0.7 + rnd() * 0.6, (rnd() - 0.5) * 0.3], [rnd(), 3 + rnd() * 5, 0.7 + rnd() * 0.7, 0]);
    for (let d = 0; d < 3; d++) { const on = rnd(), round = 11 + 5 * d, x = lx + 0.7 * (d - 1) * 0.5, z = lz + 0.75; for (let i = 0; i < 14; i++) put([x, ly - 0.55, z], [(rnd() - 0.5) * 1.6, 0, (rnd() - 0.5) * 1.6], [on + (i ? 0.002 * rnd() : 0), round, 1.5 + rnd() * 0.25, 1]); }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3)); g.setAttribute('way', new THREE.BufferAttribute(new Float32Array(way), 3)); g.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(kind), 4));
    const o = new THREE.Points(g, keep(new THREE.ShaderMaterial({ uniforms: { time: C.time, flip: C.flip, level: C.level, haul: C.haul, tall }, vertexShader: SPARK_V, fragmentShader: SPARK_F, ...SEEN, blending: THREE.AdditiveBlending }))); o.frustumCulled = false; o.renderOrder = 5; all.add(o);
  }

  // ---------- lightning ----------
  // real lightning strikes twice or three times down the same way. Here at most twice within a second, then half a minute of peace: bright, never a strobe
  let when = 0, next = 9, strokes = [], floor = 0, been = false; const bolts = C.bolt.value;
  const strike = () => { if (calm) return; const a = 0.9 + Math.random() * 0.25, twice = Math.random() < 0.7; strokes = [[when, a], ...(twice ? [[when + 0.42 + Math.random() * 0.16, a * (0.75 + Math.random() * 0.3)]] : [])]; next = when + 24 + Math.random() * 38; bolts.x = (Math.random() - 0.5) * 0.15; bolts.y = Math.random() * 9; };
  return {
    ground, uniforms: u, strike, get level() { return C.level.value; }, set ladle(t) { when = t; }, get flash() { return C.flash.value; }, set flash(v) { this.fixed = v; },      // flash, ladle: for looking at a moment
    move(dt, cam, held) {
      when += dt; const t = when, p = cam.position; sky.position.set(p.x, 0, p.z); tall.value = C.res.value.y;
      const h = p.y - R.walk.eyes; C.level.value = h > UP / 2 ? UP : 0; C.calmed.value = Math.min(1, Math.max(0, (Math.abs(h - UP / 2) - 0.35) / 0.9));
      // how far it has gone: at the far end when one comes in, then to the door and back in four minutes
      const k = calm ? 0 : t / 240 * Math.PI * 2, far = 5.35 * (1 - Math.cos(k)), pace = Math.sin(k); C.haul.value = far; C.pot.value.set(lx, ly + 1.1, lz + far); C.breath.value = calm ? 0 : 0.35 * (Math.sin(t * 1.9) * 0.3 + Math.sin(t * 0.73 + 1) * 0.4 + Math.sin(t * 5.3) * 0.12);
      if (!calm) { const s = C.swing.value; s[0].set(0.012 * Math.sin(t * 1.9) + 0.01 * pace, 0.01 * Math.sin(t * 1.4 + 1)); s[1].set(0.035 * Math.sin(t * 1.15), 0.03 * Math.sin(t * 0.9 + 1)); }
      if (!calm && !held && !been && h > UP - 0.1 && p.z < -LOFT - 0.8 && Math.cos(cam.rotation.y) > 0.8 && !strokes.some(q => t - q[0] < 6)) { been = true; next = Math.min(next, t + 1.6); }      // the first time up there, in front of the window
      if (t > next) { if (held) next = t + 4; else strike(); }
      let f = 0, b = 0; for (const [s, a] of strokes) { const q = t - s; if (q < 0) continue; const up = Math.min(1, q / 0.03); f = Math.max(f, a * up * (0.72 * Math.exp(-q * 9) + 0.28 * Math.exp(-q * 2.1))); b = Math.max(b, a * up * Math.exp(-q * 11)); } C.flash.value = this.fixed ?? (f < 0.002 ? 0 : f * 1.25); bolts.z = this.fixed ? 1 : b;
    },
    mist(renderer, from, cam, flat) {
      if (!drawn) { drawn = true; const to = renderer.getRenderTarget(); renderer.setRenderTarget(window_); renderer.render(glass, flat); renderer.setRenderTarget(to); }
      u.room.value = from.texture; u.deep.value = from.depthTexture; u.back.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); renderer.render(air, flat);
    },
  };
}
