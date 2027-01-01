// The trading post in ORBIT (shops/orbit): what shop.view.js needs there instead of a room. The station's own light comes from Blender (shops/orbit/page.py); what moves is here:
// one beam of sun that wanders along the deck as the station turns (worked out live: a slit, a picture of what stands in its way, dust in it, and a little light from where it lands),
// planet, rings and stars behind the glass, the needles of Institut K, Vantis' things that bob where they hover, a mug on its string, and somebody outside who works now and then.
// A corner's `hang` = [what it swings with, how it behaves, where in its turn, how much it gleams]; `rough` = its own colour, which only the beam asks for.
const GLOWS = 24, WIDE = 0.475, TALL = 2.5, ROUND = 260;      // ROUND: seconds the beam takes there and back

export const ORBIT_COMMON = THREE => ({ alive: { value: 1 }, pivots: { value: [0, 1, 2].map(() => new THREE.Vector3()) }, swing: { value: [0, 1, 2].map(() => new THREE.Vector2()) }, hue: { value: new THREE.Vector3(0.35, 1, 0.62) }, sunat: { value: new THREE.Vector3() }, sunx: { value: new THREE.Vector3(1, 0, 0) }, suny: { value: new THREE.Vector3(0, 1, 0) }, suns: { value: new THREE.Vector3(0, 0, 1) }, shade: { value: null }, around3: { value: null }, around4: { value: null }, planet: { value: new THREE.Vector3(0, 0, -2.4) }, pole: { value: new THREE.Vector3(0, 1, 0) }, sunout: { value: new THREE.Vector3(1, 0, 0) } });

const SHARED = `uniform float flip, time, alive; uniform vec3 eye, sunat, sunx, suny, suns; uniform sampler2D around, around2, around3, around4, wool, shade;
const vec3 SUN = vec3(2.9, 2.4, 1.8);
vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec2 over(vec3 d) { return vec2(.5 + atan(d.x, -d.z + (abs(d.x) + abs(d.z) < 1e-5 ? 1e-4 : 0.)) / 6.2831853, .5 + asin(clamp(d.y, -1., 1.)) / 3.14159265); }
// what is all round: on the deck far away, in a pocket looked up where the reflected line meets its walls
vec3 shine(vec3 p, vec3 d, float lod) {
  float a = atan(p.x, -p.z); if (dot(p.xz, p.xz) > 145.5 || abs(a) > .62) return lin(textureLod(around, over(d), lod).rgb) * 4.;
  float k = a < -.2094 ? -.41888 : a < .2094 ? 0. : .41888, c = cos(k), s = sin(k); vec2 g = vec2(p.x, -p.z) - 12. * vec2(s, c), X = vec2(-c, s), Z = vec2(-s, -c), h = vec2(d.x, -d.z);
  vec3 q = clamp(vec3(dot(g, X), p.y, dot(g, Z)), vec3(-1.97, .01, -.19), vec3(1.97, 2.94, 3.19)), e = vec3(dot(h, X), d.y, dot(h, Z)) + 1e-4, t = (mix(vec3(-1.98, 0., -.2), vec3(1.98, 2.95, 3.2), step(0., e)) - q) / e; q += e * min(t.x, min(t.y, t.z)); q -= vec3(0., 1.6, .9);
  vec2 w = q.x * X + q.z * Z; vec2 uv = over(normalize(vec3(w.x, q.y, -w.y))); return lin(k < 0. ? textureLod(around3, uv, lod).rgb : k == 0. ? textureLod(around2, uv, lod).rgb : textureLod(around4, uv, lod).rgb) * 4.; }
float rand(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
// is this place in the beam: inside the slit, and nothing nearer to the sun
float lit(vec3 p, float soft_) { vec3 q = p - sunat; float x = dot(q, sunx), y = dot(q, suny), s = dot(q, suns), on = smoothstep(${WIDE} + .025, ${WIDE} - .025, abs(x)) * smoothstep(${TALL}, ${TALL} - .06, abs(y)); if (on <= 0. || s > 11.5) return 0.;
  vec2 uv = vec2(x / .6, y / 2.8) * .5 + .5; if (soft_ <= 0.) return on * step(textureLod(shade, uv, 0.).r, s + .03);
  float n = 0.; for (int i = 0; i < 5; i++) { vec2 o = i == 0 ? vec2(0.) : vec2(i < 3 ? 1. : -1., mod(float(i), 2.) * 2. - 1.); n += step(textureLod(shade, uv + o * vec2(.0075, .0016) * soft_, 0.).r, s + .035); } return on * n / 5.; }
// the beam on something of this colour, and what it throws back from where it lands
vec3 sunny(vec3 p, vec3 n, vec3 own) { float nl = max(dot(n, suns), 0.); vec3 to = sunat - p; float d2 = dot(to, to); return own * (SUN * (nl > 0. ? nl * lit(p, 1.) : 0.) + SUN * vec3(1., .86, .66) * .05 * (.55 + .45 * dot(n, to / sqrt(d2 + .01))) / (d2 + .5)); }
`;
export const ORBIT_VERT = `uniform float flip, time; uniform vec3 pivots[3]; uniform vec2 swing[3]; uniform vec3 low, span; attribute vec4 ink, rough, hang; attribute vec2 spot; varying vec3 wp, wn, vo; varying vec4 vink, vhang, vown; varying float vr; varying vec2 vspot, vuv2;
void swung(inout vec3 q, inout vec3 n, int i) { vec3 h = pivots[i], e = q - h; vec2 a = swing[i]; float cx = cos(a.x), sx = sin(a.x), cz = cos(a.y), sz = sin(a.y); mat3 m = mat3(cz, sz, 0., -sz, cz, 0., 0., 0., 1.) * mat3(1., 0., 0., 0., cx, sx, 0., -sx, cx); q = h + m * e; n = m * n; }
void main() {
  vo = low + position * span; vec3 q = vo, n = normal; vink = ink; vown = rough; vhang = vec4(floor(hang.xy * 255. + .5), hang.zw); int i = int(vhang.x);
  #if KIND == 31 || KIND == 32 || KIND == 35 || KIND == 20
  if (i == 1) swung(q, n, 0); if (i == 3) swung(q, n, 2); if (i == 2 || i == 3) swung(q, n, 1);
  #endif
  vec4 p = modelMatrix * vec4(q, 1.); gl_Position = projectionMatrix * viewMatrix * p; wp = p.xyz; wn = mat3(modelMatrix) * n; wp.y *= flip; wn.y *= flip; vr = rough.x; vspot = spot; vuv2 = uv;
}`;
export const ORBIT_FRAG = `${SHARED} uniform sampler2D map, own, pic, mirror; uniform float top, loud, all, HELD; uniform vec2 res; uniform vec3 lamp, lampc, hue, planet, pole, sunout; varying vec3 wp, wn, vo; varying vec4 vink, vhang, vown; varying float vr; varying vec2 vspot, vuv2;
float schlick(float f, float c) { return f + (1. - f) * pow(1. - c, 5.); }
#if KIND == 39
float soft(vec2 p) { return textureLod(wool, p, 0.).r; }
// how dense the rings are, by distance from the middle (the planet is 1)
float rings(float r) { float d = smoothstep(1.23, 1.27, r) * (1. - smoothstep(2.24, 2.28, r)), fw = fwidth(r); d *= mix(mix(.20 + .06 * sin(r * 70.), .88, smoothstep(1.51, 1.55, r)), mix(.05, .58, smoothstep(2.02, 2.05, r)), smoothstep(1.93, 1.96, r)); d *= (.78 + .22 * sin(r * 61. + 2.) * sin(r * 23.)) * mix(.74 + .26 * sin(r * 420.) * sin(r * 133. + 1.), .74, smoothstep(.0015, .008, fw)); return clamp(d * (1. - .9 * exp(-pow((r - 2.205) / .006, 2.))), 0., 1.); }
vec3 bands(vec3 n, float lon) {
  float lat = dot(n, pole), u = lon / 6.2831853, e = soft(vec2(u * 2., lat * 1.3)) * .6 + soft(vec2(u * 5., lat * 4.)) * .4, w = lat + (e - .5) * .085 + .010 * sin(lon * 6. + lat * 40.), a = .5 + .5 * sin(w * 36.), b = .5 + .5 * sin(w * 97. + 1.);
  vec3 c = mix(vec3(.80, .58, .34), vec3(.36, .18, .085), a * .85); c = mix(c, vec3(.92, .79, .58), b * .4); c *= .74 + .5 * soft(vec2(u * 7., w * 9.));
  vec2 s = vec2((lon - 1.9) * 5., (lat + .30) * 24.); c = mix(c, vec3(.9, .79, .62), .75 * smoothstep(1.1, .55, length(s + .5 * (e - .5)))); return mix(c, vec3(.27, .35, .45), smoothstep(.62, .92, abs(lat))); }
float stars(vec3 d, float s, float big, float few) { vec3 q = d * s, i = floor(q); float r = rand(i), k = rand(i + 7.3); if (k < few) return 0.; vec3 o = vec3(rand(i + 1.1), rand(i + 2.7), rand(i + 5.9)) - .5; return smoothstep(big, big * .25, length(fract(q) - .5 - o * .7)) * (.25 + 2.6 * r * r * r); }
#endif
void main() {
#if KIND == 20                                  // what stands in the sun's way: how far towards it
  gl_FragColor = vec4(dot(wp - sunat, suns), 0., 0., 1.); return;
#endif
  vec3 n = wn / max(length(wn), 1e-5), e = vec3(eye.x, eye.y * flip, eye.z), v = normalize(e - wp); if (dot(n, v) < 0.) n = -n; float nv = clamp(dot(n, v), .001, 1.); vec3 r = reflect(-v, n), c = vec3(0.), nx = dFdx(wn), ny = dFdy(wn); float a = 1., bend = min(1., sqrt(dot(nx, nx) + dot(ny, ny))), fine = length(fwidth(vo)), m = vhang.y;
  if (flip < 0. && wp.y < .002) discard;
#if KIND == 30                                  // large things. What gleams like black glass mirrors sharply
  c = lin(texture2D(map, vspot).rgb) * top + sunny(wp, n, lin(texture2D(own, vspot).rgb)) + shine(wp, r, 6.5 - 5. * vhang.w) * schlick(.05, nv) * vhang.w * vhang.w * 1.9; if (dot(wp.xz, wp.xz) > 300.) { vec3 o = lin(texture2D(own, vspot).rgb); c += o * vec3(1.1, 1.5, 3.4) * smoothstep(1.3, 2.5, o.b / (o.r + .002)); }      // solar cells shine blue
#elif KIND == 31                                // small things, light and colour at their corners
  c = lin(vink.rgb) * loud + sunny(wp, n, lin(vown.rgb)) + shine(wp, r, min(7., 6.5 - 4. * vhang.w + bend * 3.)) * schlick(.04, nv) * vhang.w * vhang.w * .7;
#elif KIND == 32                                // metal: a = 1 gold, a half the visor, dark with a little gold in it
  float gold = step(.75, vink.a), visor = step(.25, vink.a) - gold; vec3 f0 = mix(mix(vec3(.45), vec3(.86, .43, .06), gold), vec3(.16, .085, .025), visor), h = normalize(v + suns); float rg = .2, hh = pow(max(dot(n, h), 0.), 90.) * 9.; c = lin(vink.rgb) * loud * mix(.6, .2, gold + visor) + f0 * (shine(wp, r, 1.5 + bend * 4. + min(2.5, fine * 400.)) * .9 + SUN * (hh + .1 * max(dot(n, suns), 0.)) * lit(wp, 1.)) + sunny(wp, n, f0) * .35;
#elif KIND == 33                                // floors: the deck dull, Vantis' like a black lake
  vec2 w = vec2(textureLod(wool, wp.xz * 1.3, 1.).r, textureLod(wool, wp.zx * 1.3 + .4, 1.).r) - .5; float g = vhang.w; c = lin(texture2D(map, vspot).rgb) * top + sunny(wp, n, lin(texture2D(own, vspot).rgb)) + textureLod(mirror, gl_FragCoord.xy / res + w * .03 * (1. - g), mix(6.4, 1.1, g)).rgb * schlick(.045, nv) * mix(.35, 1.1, g * g);
#elif KIND == 35                                // lines of light, tubes, lamps
  float on = m > 2.5 ? mix(1., .12 + .88 * smoothstep(-.3, .2, sin(time * (.5 + 1.6 * fract(vhang.z * 7.3)) + vhang.z * 60.)), alive) : 1.; vec3 k = lin(vink.rgb); c = mix(k, vec3(dot(k, vec3(.4))) + k * .8, .22 * nv * nv) * vink.a * mix(1.8, 4., nv) * on;
#elif KIND == 36                                // a meter: its needle trembles at what it measures, and now and then it jumps
  vec2 q = vspot * 2. - 1.; float h = vhang.z * 40., t = time * alive, l = .5 + .33 * sin(t * (.21 + .2 * fract(h)) + h * 3.) + .05 * sin(t * 2.3 + h * 7.) + .018 * sin(t * 11. + h) + .22 * exp(-mod(t + h * 5., 9. + 7. * fract(h * 1.7)) * 2.2), an = radians(140. - 100. * clamp(l, .03, .97)); vec2 f = vec2(0., -.34), d = vec2(.75 * cos(an), -.23 + .97 * sin(an)) - f; float k = clamp(dot(q - f, d) / dot(d, d), 0., 1.), w = length(q - f - d * k), px = fwidth(q.x) + 1e-4;
  c = vec3(1., .81, .48) * .5 * (1. - .25 * dot(q, q)); { vec2 o = q - vec2(0., -.23); float z = length(o / vec2(.75, .97)), b = degrees(atan(o.y / .97, o.x / .75)), g = (b - 40.) / 10., s = abs(fract(g + .5) - .5) * .17, px2 = fwidth(q.x) + 1e-4, long_ = mod(floor(g + .5), 5.) < .5 ? .80 : .88; if (b > 35. && b < 145.) c *= 1. - .85 * (1. - smoothstep(.010, .010 + px2 * 1.5, s)) * step(long_, z) * step(z, .97); } c = mix(c, vec3(.35, .012, .02), smoothstep(.022 + px, .022, w)) + sunny(wp, n, vec3(.8, .7, .5));
#elif KIND == 37                                // cards and photos
  vec3 k = lin(texture2D(map, vspot).rgb); c = k * lin(vink.rgb) * loud + sunny(wp, n, k);
#elif KIND == 38                                // glass: a = 1 the window
  float w = vink.a; a = mix(.06, .012, w) + schlick(mix(.05, .02, w), nv) * mix(.7, .5, w); c = shine(wp, r, mix(1., 2.6, w)) * mix(1.2, .7, w);
#elif KIND == 39                                // outside
  vec3 d = normalize(wp - e), C = planet, u = normalize(cross(pole, vec3(0., 1., .2))), w = cross(pole, u); float band = exp(-pow(dot(d, normalize(vec3(-.35, .9, -.25))) / .25, 2.)), milk = soft(d.xy * .7 + d.z * .3);
  c = vec3(.0016, .0018, .0032) + vec3(.014, .011, .012) * band * milk * milk + vec3(.9, .95, 1.) * (stars(d, 130., .15, .62 - .3 * band) + stars(d, 48., .078, .74) * 2.4);
  float b = dot(C, d), k = b * b - dot(C, C) + 1., t = k > 0. ? b - sqrt(k) : 1e5, edge = length(C - d * b), tr = dot(C, pole) / dot(d, pole); vec3 R = d * tr - C; float rr = length(R), dens = tr > 0. ? rings(rr) : 0.;
  if (b > 0. && edge < 1.003) { vec3 q = normalize(d * (k > 0. ? t : b) - C); float l = dot(q, sunout), mu = max(dot(q, -d), 0.), lon = atan(dot(q, w), dot(q, u)) + time * .004 * alive; vec3 g = bands(q, lon); float s = -dot(q, pole) / dot(sunout, pole), day = smoothstep(-.05, .28, l) * (.25 + .75 * max(l, 0.)); if (s > 0.) day *= 1. - .8 * rings(length(q + sunout * s));
    vec3 p = g * day * mix(vec3(1., .6, .4), vec3(1.), smoothstep(0., .35, l)) * 1.25 * (.6 + .4 * pow(mu, .35)) + vec3(.42, .6, 1.) * pow(1. - mu, 3.5) * .35 * smoothstep(-.1, .35, l) + g * vec3(.5, .42, .34) * .035; c = mix(c, p, smoothstep(1.003, .999, edge)); }
  if (dens > 0. && (tr < t || edge >= 1.)) { float s = dot(R, sunout), dark = s < 0. ? smoothstep(.985, 1.01, length(R - sunout * s)) : 1.; c = mix(c, vec3(.34, .25, .165) * (.8 + .25 * sin(rr * 30.)) * (.03 + .97 * dark), dens * .96); }
#elif KIND == 7 || KIND == 8 || KIND == 9      // a module, as in the other shops, and the beam on it
  vec3 base = lin(vink.rgb), to = lamp - wp; float metal = vink.a, d2 = dot(to, to); to /= sqrt(d2); float nl = max(dot(n, to), 0.), rg = clamp(max(sqrt(vr * vr + bend * .8), metal * min(.62, fine * 34.)), .08, 1.);
  #if KIND == 7
  base = lin(texture2D(pic, vuv2).rgb); metal = 0.;
  #endif
  vec3 h = normalize(to + v), li = lampc / d2; float nh = max(dot(n, h), 0.), al = rg * rg + .003, dd = nh * nh * (al * al - 1.) + 1., spec = min(al * al / (3.14159 * dd * dd) * .25 / max(.25, nv + nl), 5.);
  vec3 f0 = mix(vec3(.04), base, metal), f = f0 + (1. - f0) * pow(1. - nv, 5.) * (1. - rg * .8), amb = shine(wp, n, 6.); amb = mix(amb, vec3(dot(amb, vec3(.3, .5, .2))), .4);
  c = base * (1. - metal) * (amb * 1.3 * all + li * nl) + shine(wp, r, 1. + rg * 5.) * f * mix(1., all, .5) * (.75 + .25 * metal) + li * nl * spec * f0;
  float sl = max(dot(n, suns), 0.); if (HELD < .5 && sl > 0.) { float on = lit(wp, 1.); vec3 hs = normalize(v + suns); c += SUN * on * (base * sl + f0 * pow(max(dot(n, hs), 0.), 60.) * 5.); }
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
const AIR = `${SHARED} uniform sampler2D room, deep; uniform mat4 back; uniform vec3 glows[${GLOWS}], glowc[${GLOWS}]; uniform int many; varying vec2 vUv;
void main() {
  vec4 c = texture2D(room, vUv); float z = texture2D(deep, vUv).r; vec4 w = back * vec4(vUv * 2. - 1., z * 2. - 1., 1.); vec3 to = w.xyz / w.w - eye; float L = length(to); vec3 d = to / L, sum = vec3(0.);
  // the beam in the air: only where the line of sight is in the slit
  float o = dot(eye - sunat, sunx), g = dot(d, sunx); g = abs(g) < 1e-4 ? 1e-4 : g; float t0 = (-${WIDE} - o) / g, t1 = (${WIDE} - o) / g; if (t0 > t1) { float s = t0; t0 = t1; t1 = s; } t0 = max(t0, 0.); t1 = min(t1, min(L, 14.));
  if (t1 > t0) { float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), k = (t1 - t0) / 12., s = 0.; for (int i = 0; i < 12; i++) { vec3 p = eye + d * (t0 + (float(i) + j) * k); if (dot(p.xz, p.xz) > 266. || p.y < 0. || p.y > 4.3) continue; float dust = textureLod(wool, p.xz * .17 + vec2(time * .006, p.y * .21 - time * .004), 0.).r; s += lit(p, 0.) * (.45 + 1.1 * dust * dust * 2.); } sum += SUN * s * k * .0024 * (.55 + 1.6 * pow(max(dot(d, suns), 0.), 4.)); }
  for (int i = 0; i < many; i++) { vec3 q = glows[i] - eye; float s = dot(q, d), h = sqrt(max(0., dot(q, q) - s * s) + .05); if (h > 2.5) continue; sum += glowc[i] * (atan((L - s) / h) + atan(s / h)) / h * smoothstep(2.5, .4, h) * .00022; }
  gl_FragColor = vec4(clamp(c.rgb + sum, 0., 12.), 1.);
}`;

export function station({ THREE, R, C, mat, boxOf, keep, all, maps, calm, quad, rt, SEEN, BOTH }) {
  const ground = new THREE.Group(), dark = new THREE.Scene(); all.add(ground); const add = (shape, m, order = 0) => { const o = new THREE.Mesh(shape, m); o.renderOrder = order; o.frustumCulled = false; all.add(o); return o; }, V = a => new THREE.Vector3(...a);
  C.alive.value = calm ? 0 : 1; C.pole.value.set(...R.pole); C.sunout.value.set(...R.sunout); R.pivots.forEach((p, i) => C.pivots.value[i].set(...p)); for (const [k, t] of [['around3', maps.round2], ['around4', maps.round3]]) { t.wrapS = THREE.RepeatWrapping; C[k].value = t; }
  for (const p of R.parts) {
    const u = boxOf(p), k = p.name, n = k.at(-1), baked = { ...u, map: { value: maps[`map${n}`] }, own: { value: maps[`col${n}`] }, top: { value: R.tops[`map${n}`] } }; keep(p.shape);
    if (k.startsWith('floor')) ground.add(add(p.shape, mat(33, baked, BOTH))); else if (k.startsWith('map')) add(p.shape, mat(30, baked, BOTH)); else if (k === 'prints') add(p.shape, mat(37, { ...u, map: { value: maps.prints } }, BOTH)); else if (k === 'glass') add(p.shape, mat(38, u, { ...SEEN, ...BOTH }), 4); else add(p.shape, mat({ small: 31, metal: 32, neon: 35, dials: 36 }[k], u, BOTH));
    if (k.startsWith('map') || k === 'small' || k === 'metal') { const o = new THREE.Mesh(p.shape, mat(20, u, BOTH)); o.frustumCulled = false; dark.add(o); }
  }
  const sky = add(keep(new THREE.SphereGeometry(440, 24, 12)), mat(39, {}, BOTH), 2), shade = rt(512, 1536, { depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); C.shade.value = shade.texture;
  const list = R.glows.slice(0, GLOWS), u = { ...C, room: { value: null }, deep: { value: null }, back: { value: new THREE.Matrix4() }, many: { value: list.length }, glows: { value: Array.from({ length: GLOWS }, (_, i) => V(list[i]?.slice(0, 3) ?? [0, 0, 0])) }, glowc: { value: Array.from({ length: GLOWS }, (_, i) => V(list[i]?.slice(3).map(v => Math.min(v, 14)) ?? [0, 0, 0])) } }, air = quad(AIR, u);
  // the beam: always the same one, carried round the ring. At the start it lies on the old suit in Perigee
  const sun = new THREE.OrthographicCamera(-0.6, 0.6, 2.8, -2.8, 0.1, 26), [bx, by, bz, off, up] = R.beam, UP = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), rad = Math.PI / 180;
  function shines(t) {
    const k = calm ? 0 : 0.5 - 0.5 * Math.cos(t / ROUND * Math.PI * 2), a = (-24 + 51 * k) * rad, b = Math.PI - a, x = 12 * Math.sin(a) + Math.cos(b) * bx - Math.sin(b) * by, y = 12 * Math.cos(a) + Math.sin(b) * bx + Math.cos(b) * by, z = a + off * rad;
    C.sunat.value.set(x, bz, -y); C.suns.value.set(Math.sin(z), Math.tan(up * rad), -Math.cos(z)).normalize(); C.sunx.value.crossVectors(UP, C.suns.value).normalize(); C.suny.value.crossVectors(C.suns.value, C.sunx.value);
    sun.position.copy(C.sunat.value).addScaledVector(C.suns.value, 12); M.makeBasis(C.sunx.value, C.suny.value, C.suns.value); sun.quaternion.setFromRotationMatrix(M); sun.updateMatrixWorld(true);
  }
  let n = 0, when = 0, now = 0; shines(0); const clear = new THREE.Color(); let guests = false;
  return {
    ground, uniforms: u, get beam() { return now; }, set beam(t) { now = t; n = 0; },      // beam: seconds into its way (for looking at a moment)
    move(dt, cam) {
      when += dt; now += dt; const t = when, p = cam.position; sky.position.set(p.x, 0, p.z);
      const a = (19 + (calm ? 0 : 3.5 * Math.sin(t * 0.011))) * rad, e = (1.8 + (calm ? 0 : 1.2 * Math.sin(t * 0.008))) * rad; C.planet.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).multiplyScalar(2.366); if (calm) return;
      const s = C.swing.value, busy = Math.max(0, Math.min(1, (6 - Math.abs(t % 23 - 9)) / 1.2)); s[0].set(0.07 * Math.sin(t * 0.8) + 0.03 * Math.sin(t * 0.31), 0.09 * Math.sin(t * 0.53 + 1)); s[1].set(0.02 * Math.sin(t * 0.4), 0.03 * Math.sin(t * 0.27)); const arm = (0.13 * Math.sin(t * 5.2) + 0.1) * busy + 0.05 * Math.sin(t * 0.6); s[2].set(arm * 0.85, arm * 0.52);
    },
    // Vantis' things bob, each in its own time; and everything for sale stands in the sun's way too
    things(list, held) {
      if (!guests) { guests = true; for (const it of list) for (const o of it.children) if (o.geometry.attributes.ink || o.geometry.attributes.uv) { if (!o.material.uniforms.low || o.material.defines.KIND > 8) continue; const q = new THREE.Mesh(o.geometry, mat(20, { low: o.material.uniforms.low, span: o.material.uniforms.span }, BOTH)); q.matrixAutoUpdate = false; q.matrix.compose(it.home.p, it.home.q, new THREE.Vector3().setScalar(it.home.s)); q.frustumCulled = false; q.it = it; dark.add(q); } }
      if (!calm) list.forEach((it, i) => { if (it.hover && it !== held) { it.position.y = it.home.p.y + 0.011 * Math.sin(when * (0.7 + 0.13 * (i % 3)) + i * 1.9); } });
      for (const o of dark.children) if (o.it) o.visible = o.it !== held;
    },
    mist(renderer, from, cam, flat) {
      u.room.value = from.texture; u.deep.value = from.depthTexture; u.back.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); renderer.render(air, flat);
      if (n++ % 2) return; const to = renderer.getRenderTarget(); shines(now); renderer.getClearColor(clear); const a = renderer.getClearAlpha(); renderer.setRenderTarget(shade); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(dark, sun); renderer.setClearColor(clear, a); renderer.setRenderTarget(to);
    },
  };
}
