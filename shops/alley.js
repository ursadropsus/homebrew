// The back alley under the CITY BALCONY (shops/alley): what shop.view.js needs there instead of a room. Light and colour come from Blender (shops/alley/page.py); what is alive is here:
// the sets in Pokko's shop (each draws its own programme, forty of them one large face that looks at whoever walks by), tubes and small lamps, the lit window with somebody behind it,
// wet asphalt, drops that fall into the puddles, steam over the noodles, cars far out on the avenue, and the haze round every lamp, one pass over the finished picture.
// A corner's `hang` = [0, how it behaves, where in its turn or how bright, how much it gleams]. Nothing large ever blinks: small lamps do, one tube stutters now and then, never more than twice a second.
const GLOWS = 64, DRIPS = 6, DROP = 3.4;

export const ALLEY_COMMON = THREE => ({ gaze: { value: new THREE.Vector2() }, glad: { value: 0 }, alive: { value: 1 }, toward: { value: new THREE.Vector2(0, 1) }, drips: { value: Array.from({ length: DRIPS }, () => new THREE.Vector4(0, 99, 0, 9)) } });

const SHARED = `uniform float flip, time, alive; uniform vec3 eye, boxes[6]; uniform vec2 toward; uniform vec4 drips[${DRIPS}]; uniform sampler2D around, around2, wool;
vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec2 over(vec3 d) { return vec2(.5 + atan(d.x, -d.z + (abs(d.x) + abs(d.z) < 1e-5 ? 1e-4 : 0.)) / 6.2831853, .5 + asin(clamp(d.y, -1., 1.)) / 3.14159265); }
// the all-round picture of where a thing is, looked up where the reflected line meets the walls
vec3 shine(vec3 p, vec3 d, float lod) { bool shop = p.x < -1.58; vec3 lo = shop ? boxes[3] : boxes[0], hi = shop ? boxes[4] : boxes[1], from = shop ? boxes[5] : boxes[2]; d += vec3(1e-4); vec3 q = clamp(p, lo + .01, hi - .01), t = (mix(lo, hi, step(0., d)) - q) / d; d = normalize(q + d * min(t.x, min(t.y, t.z)) - from); return lin(shop ? textureLod(around2, over(d), lod).rgb : textureLod(around, over(d), lod).rgb) * 4.; }
float rand(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
// a tube on its way out: steady, and every dozen seconds it dips twice
float stutter(float k) { float t = mod(time + k * 31., 12.7); return 1. - .75 * alive * (smoothstep(.0, .05, t) * smoothstep(.16, .11, t) + smoothstep(.5, .55, t) * smoothstep(.74, .66, t)); }
`;
export const ALLEY_VERT = `uniform float flip, time, alive; uniform vec3 eye; uniform vec2 toward; uniform vec4 drips[${DRIPS}]; uniform vec3 low, span; attribute vec4 ink, rough, hang; attribute vec2 spot; varying vec3 wp, wn, vo; varying vec4 vink, vhang; varying float vr; varying vec2 vspot, vuv2;
void main() {
  vo = low + position * span; vec3 q = vo, n = normal; vink = ink; vhang = vec4(hang.x, floor(hang.y * 255. + .5), hang.z, hang.w);
  #if KIND == 35      // the avenue: one lane comes, one goes
  if (vhang.y > 4.5) { float s = vhang.y < 5.5 ? -1. : 1.; q.z = -45. - mod(-q.z - 45. + s * time * 11. * alive, 330.); }
  #elif KIND == 40    // steam: a puff rises, widens and is gone. position.xy = its corner, normal = the pot, ink.x = where in its turn
  float t = fract(time * .13 * alive + ink.x), w = .07 + .2 * t; q = normal + vec3(.05 * sin(time * .6 + ink.x * 20.) * t, t * .85, .05 * sin(time * .47 + ink.x * 33.) * t) + vec3(toward.y * position.x * w, position.y * w * 1.4, -toward.x * position.x * w); n = vec3(0., 1., 0.); vink.w = smoothstep(0., .12, t) * pow(1. - t, 1.6);
  #elif KIND == 41    // a drop: hangs, falls, and is there as the ring begins
  vec4 d = drips[int(ink.x + .5)]; float left = d.w - mod(time + d.z, d.w), y = ${DROP.toFixed(1)} - 4.9 * pow(max(0., .833 - left), 2.) * step(left, .833); q = vec3(d.x, max(y, .0), d.y) + vec3(toward.y * position.x * .003, position.y * (left < .8 ? .035 : .005), -toward.x * position.x * .003); n = vec3(0., 1., 0.);
  #endif
  vec4 p = modelMatrix * vec4(q, 1.); gl_Position = projectionMatrix * viewMatrix * p; wp = p.xyz; wn = mat3(modelMatrix) * n; wp.y *= flip; wn.y *= flip; vr = rough.x; vspot = spot; vuv2 = uv;
}`;
export const ALLEY_FRAG = `${SHARED} uniform sampler2D map, pic, mirror; uniform float top, loud, all, HELD, glad; uniform vec2 res, gaze; uniform vec3 lamp, lampc; uniform vec4 road; varying vec3 wp, wn, vo; varying vec4 vink, vhang; varying float vr; varying vec2 vspot, vuv2;
float schlick(float f, float c) { return f + (1. - f) * pow(1. - c, 5.); }
#if KIND == 36
const vec3 CREAM = vec3(1., .87, .68), BUTTER = vec3(1., .47, .07), SKY = vec3(.12, .47, 1.), MINT = vec3(.11, .74, .39), PINK = vec3(1., .27, .48), CORAL = vec3(1., .16, .1), PLUM = vec3(.042, .007, .035);
float oval(vec2 p, vec2 r) { return step(pow(abs(p.x / r.x), 2.3) + pow(abs(p.y / r.y), 2.3), 1.); }
float blink(float k, float every) { return alive * smoothstep(.09, .0, abs(mod(time + k * 17., every) - .1)); }
float smile(vec2 p, float r, float w, float low) { return step(abs(length(p) - r), w) * step(low, p.y); }
// a programme on a set of 40 × 30 dots: g = the dot, p = the middle of the picture at 0, y down, height 1
vec3 programme(int k, vec2 g, vec2 p, float ph) {
  float t = time * alive + ph * 50.;
  if (k == 0 || k == 9) { float wink = k == 9 ? 1. : 0., b = blink(ph, 5.3); float e = oval(p - vec2(-.17, -.1), vec2(.055, .105 * (1. - .85 * b))) + mix(oval(p - vec2(.17, -.1), vec2(.055, .105 * (1. - .85 * b))), step(abs(p.y + .09), .025) * step(abs(p.x - .17), .08), wink * step(.5, fract(t * .11))); return mix(k == 0 ? BUTTER : MINT, PLUM, min(1., e + smile(p - vec2(0., .02), .29, .034, .08))); }
  if (k == 1) { float i = mod(floor(g.x / 40. * 7.) + floor(t * .25), 7.); return i < 1. ? CREAM : i < 2. ? BUTTER : i < 3. ? SKY : i < 4. ? MINT : i < 5. ? PINK : i < 6. ? CORAL : PLUM; }
  if (k == 2) { float r = rand(vec3(g, floor(t * 10.))); return vec3(.55, .7, .9) * (.06 + .32 * r * r) * (1. + .25 * sin(g.y * .2 - t * 2.)); }
  if (k == 3 || k == 10) { float f = k == 3 ? 2. : 3.3, y = .32 * sin(g.x / 40. * 6.28 * f + t * 2.2) * cos(g.x / 40. * 2.1 + t * .3), s = .32 * 6.28 * f / 30.; return vec3(.004, .018, .012) + .012 * (step(mod(g.x, 8.), .5) + step(mod(g.y, 6.), .5)) + (k == 3 ? MINT : BUTTER) * smoothstep(.09 + s * .3, .02, abs(p.y - y)); }
  if (k == 4) { float i = floor(g.x / 5.), h = .25 + .7 * abs(sin(t * (1.1 + .37 * i) + i * 2.)) * (.55 + .45 * sin(t * .9 + i)), y = .5 - p.y; return y < h && mod(g.x, 5.) < 3.5 && mod(g.y, 3.) < 1.5 ? (y < .5 ? MINT : y < .78 ? BUTTER : CORAL) : vec3(.008, .004, .01); }
  if (k < 8) { vec2 c = floor((p * vec2(1., 1.) + vec2(sin(t * .7) * .28, .05 * step(.5, fract(t * .9)))) * 14.); float on = abs(c.x + .5) < 4. && abs(c.y + .5) < 4. ? step(rand(vec3(abs(c.x + .5), c.y + step(.5, fract(t * .9)) * step(1.5, c.y) * 9., float(k) * 7.)), .56) : 0.; return mix(k == 5 ? vec3(.006, .018, .022) : vec3(.014, .006, .028), k == 5 ? MINT : k == 6 ? PINK : BUTTER, on); }
  if (k == 8) return mod(floor(length(g - vec2(20., 15.)) / 3. - t * 1.4), 2.) < 1. ? CORAL : CREAM;
  vec2 c = vec2(floor((g.x + floor(t * 4.)) / 11.), 0.), q = vec2(mod(g.x + floor(t * 4.), 11.), g.y - 9.); float on = 0.; for (int i = 0; i < 4; i++) { float r = rand(vec3(c.x, float(i), 3.)), a = floor(rand(vec3(c.x, float(i), 8.)) * 4.) * 2.6 + 1.; on += r < .5 ? step(abs(q.y - a), .8) * step(1., q.x) * step(q.x, 9. - r * 6.) : step(abs(q.x - a), .8) * step(0., q.y) * step(q.y, 11.); } return mix(vec3(.02, .05, .2), CREAM, min(on, 1.));
}
// forty sets, one face: it looks where you are, blinks, and is pleased when you have something in your hand
vec3 large(vec2 uv) {
  vec2 g = floor(uv * vec2(160., 85.)) + .5, p = vec2(g.x - 80., 42.5 - g.y) / 85.; vec3 c = mix(vec3(.012, .16, .39), BUTTER, step(length(p), .49)); float b = blink(.3, 6.7), e = 0., glint = 0.;
  for (int i = -1; i < 2; i += 2) { vec2 q = p - vec2(float(i) * .155, -.12) - gaze * vec2(.07, .045); e += mix(oval(q, vec2(.062, .125 * (1. - .9 * b))), smile(vec2(q.x, -q.y + .03) , .075, .024, .012), step(.5, glad)); glint += oval(q - vec2(-.018, -.045) - gaze * .012, vec2(.021, .03)) * step(glad, .5) * step(b, .4); }
  e += smile(p, .31, .042, .1 - .05 * glad); c = mix(c, vec3(.045, .005, .017), min(e, 1.)); c = mix(c, CREAM, glint); vec2 k = vec2(abs(p.x) - .34, p.y - .05); return mix(c, CORAL, step(length(k), .055 + .018 * glad)) * (.85 + .3 * rand(vec3(floor(uv * vec2(8., 5.)), 2.)));
}
#endif
void main() {
  vec3 n = wn / max(length(wn), 1e-5), e = vec3(eye.x, eye.y * flip, eye.z), v = normalize(e - wp); if (dot(n, v) < 0.) n = -n; float nv = clamp(dot(n, v), .001, 1.); vec3 r = reflect(-v, n), c = vec3(0.), nx = dFdx(wn), ny = dFdy(wn); float a = 1., bend = min(1., sqrt(dot(nx, nx) + dot(ny, ny))), fine = length(fwidth(vo)), m = vhang.y;
  if (flip < 0. && wp.y < .002) discard;
#if KIND == 30                                  // large things
  c = lin(texture2D(map, vspot).rgb) * top + shine(wp, r, 6.5 - 4. * vhang.w) * schlick(.04, nv) * vhang.w * vhang.w * .8;
#elif KIND == 31                                // small things, light at their corners
  c = lin(vink.rgb) * loud; c += shine(wp, r, min(7., 6.5 - 4. * vhang.w + bend * 3.)) * schlick(.04, nv) * vhang.w * vhang.w * .7;
#elif KIND == 32                                // metal: a = 1 brass
  vec3 f0 = mix(vec3(.5), vec3(.652, .361, .072), vink.a); c = lin(vink.rgb) * loud * .6 + f0 * shine(wp, r, 2. + bend * 4. + min(2.5, fine * 400.)) * .9;
#elif KIND == 33                                // the shop's floor, mopped this evening
  vec2 w = vec2(textureLod(wool, wp.xz * 1.3, 1.).r, textureLod(wool, wp.zx * 1.3 + .4, 1.).r) - .5; c = lin(texture2D(map, vspot).rgb) * top + textureLod(mirror, gl_FragCoord.xy / res + w * .02, 2.6).rgb * schlick(.05, nv) * .75;
#elif KIND == 34                                // asphalt: damp everywhere, and water where it sinks. What it mirrors is drawn out towards us and broken
  vec2 g = vec2(wp.x, -wp.z); float deep = smoothstep(.0085, .0045, wp.y), grit = textureLod(wool, g * 1.1, 0.).r + texture2D(wool, g * 4.3).b - 1., damp = smoothstep(.25, .75, textureLod(wool, g * .16 + .2, 1.).r + grit * .25); vec2 w = vec2(grit, textureLod(wool, g * 1.1 + .37, 0.).r - .5), ring = vec2(0.);
  for (int i = 0; i < ${DRIPS}; i++) { vec4 d = drips[i]; vec2 o = wp.xz - d.xy; float age = mod(time + d.z, d.w), l = length(o), x = l - age * .32; ring += o / max(l, .01) * sin(x * 75.) * exp(-x * x * 260.) * exp(-age * 1.7) * alive; }
  vec2 slow = vec2(textureLod(wool, g * .8 + time * .012, 1.).r, textureLod(wool, g * .8 - time * .01 + .5, 1.).r) - .5; vec2 off = mix(w * vec2(.05, .1), slow * vec2(.025, .05) + ring * .05, deep); vec3 m_ = vec3(0.); float s = mix(.055, .018, deep), lo = mix(4., 2.6, deep); for (int i = 0; i < 5; i++) m_ += textureLod(mirror, gl_FragCoord.xy / res + off + vec2(0., (float(i) - 2.) * s), lo).rgb; m_ /= 5.;
  c = lin(textureLod(map, (g - road.xy) / road.zw, 0.).rgb) * top * (1. + grit * .8) * mix(1., .45, deep) + m_ * mix((.012 + schlick(.02, nv) * .42) * mix(.3, 1., damp), .03 + schlick(.03, nv) * .62, deep) * 1.15;
#elif KIND == 35                                // tubes and lamps: hot in the middle, colour at the rim
  float on = 1.; if (m > 4.5) on = .8; else if (m > 2.5) on = mix(1., .12 + .88 * smoothstep(-.3, .2, sin(time * (.9 + 2.2 * fract(vhang.z * 7.3)) + vhang.z * 60.)), alive); else if (m > 1.5) on = .2 + .8 * smoothstep(.1, .6, sin((time * .5 * alive - vhang.z) * 6.2832) * .5 + .5); else if (m > .5) on = stutter(vhang.z);
  vec3 k = lin(vink.rgb); c = mix(k, vec3(dot(k, vec3(.4))) + k * .8, .22 * nv * nv) * vink.a * mix(1.8, 4., nv) * max(on, .03);
#elif KIND == 36                                // sets
  int k = int(m + .5); vec2 uv = vspot; if (k < 12) { vec2 g = floor(uv * vec2(40., 30.)) + .5; c = programme(k, g, vec2((g.x - 20.) / 30., .5 - g.y / 30.), vhang.z); } else c = large(uv);
  vec2 cell = k < 12 ? uv : fract(uv * vec2(8., 5.)), q = cell * 2. - 1.; float line = mix(.72 + .28 * sin(cell.y * 188.), .88, smoothstep(.15, .6, fwidth(cell.y) * 30.)); c *= .95 * line * (1. - .35 * dot(q * q, q * q)) * mix(.75, 1., nv); c += shine(wp, r, 3.) * schlick(.03, nv) * .5;
#elif KIND == 37                                // lit signs, windows, towers
  float on = m > .5 && m < 1.5 ? stutter(.2) : 1.; c = lin(texture2D(map, vspot).rgb) * vhang.z * 4. * on;
  if (m > 1.5 && m < 2.5) { vec2 q = vink.xy; float t = time * alive, who = -.35 + 1.7 * smoothstep(.25, .75, .5 + .5 * sin(t * .17 + .6)) + .02 * sin(t * 1.9); float b = max(smoothstep(1., .8, length((q - vec2(who, .18)) * vec2(4.2, 2.1))), smoothstep(1., .8, length((q - vec2(who + .01, .7)) * vec2(8., 7.)))); c *= 1. - .88 * b; }
#elif KIND == 38                                // glass
  a = .04 + schlick(.05, nv) * .7; c = shine(wp, r, 1.) * 1.2 + vec3(.01, .012, .012);
#elif KIND == 39                                // the sky over a city: its own light on low cloud
  vec3 d = normalize(wp - e); float cloud = textureLod(wool, d.xz / max(.16, d.y + .12) * .09 + time * .0006, 1.).r; c = mix(vec3(.017, .023, .04), vec3(.004, .008, .016), smoothstep(-.02, .5, d.y)) * (.6 + 1.1 * smoothstep(.35, .75, cloud));
#elif KIND == 40
  float q = length(vuv2 - .5) * 2., w = textureLod(wool, vuv2 * .22 + vec2(vink.x * 3., -time * .03), 0.).r; a = smoothstep(1., .1, q) * vink.w * .34 * smoothstep(.25, .7, w + .15); c = vec3(.62, .4, .2);
#elif KIND == 41
  a = .55; c = vec3(.5, .6, .62);
#elif KIND == 7 || KIND == 8 || KIND == 9      // a module, as in the other shops
  vec3 base = lin(vink.rgb), to = lamp - wp; float metal = vink.a, d2 = dot(to, to); to /= sqrt(d2); float nl = max(dot(n, to), 0.), rg = clamp(max(sqrt(vr * vr + bend * .8), metal * min(.62, fine * 34.)), .08, 1.);
  #if KIND == 7
  base = lin(texture2D(pic, vuv2).rgb); metal = 0.;
  #endif
  vec3 h = normalize(to + v), li = lampc / d2; float nh = max(dot(n, h), 0.), al = rg * rg + .003, dd = nh * nh * (al * al - 1.) + 1., spec = min(al * al / (3.14159 * dd * dd) * .25 / max(.25, nv + nl), 24.);
  vec3 f0 = mix(vec3(.04), base, metal), f = f0 + (1. - f0) * pow(1. - nv, 5.) * (1. - rg * .8), amb = shine(wp, n, 6.); amb = mix(amb, vec3(dot(amb, vec3(.3, .5, .2))), .4);
  c = base * (1. - metal) * (amb * 1.3 * all + li * nl) + shine(wp, r, 1. + rg * 5.) * f * mix(1., all, .5) * (.75 + .25 * metal) + li * nl * spec * f0;
  #if KIND == 9
  a = clamp(.07 + .75 * pow(1. - nv, 1.8) + dot(li * nl * spec * f0, vec3(.3)), 0., .85); c = shine(wp, r, .5) * (.7 + 1.6 * pow(1. - nv, 2.)) + li * nl * spec * f0;
  #endif
#elif KIND == 10                                // its little window: a slow wave in lamps
  vec2 g = vuv2 * res, q = floor(g), w = fract(g) - .5; float x = q.x / res.x, y = (sin(x * 11. + time * 1.4) * .5 + sin(x * 23. - time * .9) * .3) * .34 + .5, on = 1. - smoothstep(.0, 1.3, abs(q.y - floor(y * res.y))); c = vec3(.35, 1., .62) * (on * 1.4 + .012) * smoothstep(.5, .28, max(abs(w.x), abs(w.y)));
#elif KIND == 12
  vec2 q = abs(vuv2 - .5) * 2.; a = .6 * smoothstep(1., .35, q.x) * smoothstep(1., .2, q.y); c = vec3(.005, .004, .005);
#endif
  c = clamp(c, 0., 40.); c /= max(1., max(c.r, max(c.g, c.b)) / 5.); gl_FragColor = vec4(c, a);
}`;
const HAZE = `${SHARED} uniform sampler2D room, deep; uniform mat4 back; uniform vec3 glows[${GLOWS}], glowc[${GLOWS}]; uniform int many; varying vec2 vUv;
void main() {
  vec4 c = texture2D(room, vUv); float z = texture2D(deep, vUv).r; vec4 w = back * vec4(vUv * 2. - 1., z * 2. - 1., 1.); vec3 to = w.xyz / w.w - eye; float L = length(to); vec3 d = to / L; float far = L; L = min(L, 22.);
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), sum = 0.; for (int i = 0; i < 5; i++) { vec3 p = eye + d * L * (float(i) + j) / 5.; sum += (.35 + 1.3 * textureLod(wool, p.xz * .09 + vec2(time * .006, p.y * .08 - time * .004), 1.).r) * exp(-max(0., p.y) * .22) * L / 5.; }
  float T = exp(-sum * .026); vec3 lit = vec3(0.);
  for (int i = 0; i < many; i++) { vec3 g = glows[i] - eye; float s = dot(g, d), h2 = max(0., dot(g, g) - s * s) + .07, h = sqrt(h2); if (h > 3.) continue; lit += glowc[i] * (atan((L - s) / h) + atan(s / h)) / h * smoothstep(3., .6, h) * exp(-max(0., s) * .03); }
  vec3 air = mix(vec3(.007, .017, .023), vec3(.011, .019, .032), smoothstep(10., 22., L)); gl_FragColor = vec4(clamp(c.rgb * mix(T, 1., .55 * smoothstep(40., 90., far)) + air * (1. - T) + lit * .00032, 0., 12.), 1.);
}`;

// everything but the modules. Gives the ground (the mirror leaves it out), what moves per frame, and the pass with the haze
export function backstreet({ THREE, R, C, mat, boxOf, keep, all, plane, maps, calm, quad, SEEN, BOTH }) {
  const ground = new THREE.Group(); all.add(ground); const add = (shape, m, order = 0) => { const o = new THREE.Mesh(shape, m); o.renderOrder = order; o.frustumCulled = false; all.add(o); return o; }, V = a => new THREE.Vector3(...a);
  R.boxes.forEach(([a, b, c, d, e, f], i) => { C.boxes.value[i * 3].set(a, b, c); C.boxes.value[i * 3 + 1].set(d, e, f); C.boxes.value[i * 3 + 2].set(...R.eyes[i]); }); C.alive.value = calm ? 0 : 1;
  for (const p of R.parts) {
    const u = boxOf(p), k = p.name; keep(p.shape);
    if (k === 'street') ground.add(add(p.shape, mat(34, { ...u, map: { value: maps.street }, top: { value: R.tops.street }, road: { value: new THREE.Vector4(...R.road) } }, BOTH)));
    else if (k === 'floor') ground.add(add(p.shape, mat(33, { ...u, map: { value: maps.map0 }, top: { value: R.tops.map0 } }, BOTH)));
    else if (k === 'map0' || k === 'map1') add(p.shape, mat(30, { ...u, map: { value: maps[k] }, top: { value: R.tops[k] } }, BOTH));
    else if (k === 'signs') add(p.shape, mat(37, { ...u, map: { value: maps.signs } }, BOTH)); else if (k === 'glass') add(p.shape, mat(38, u, { ...SEEN, ...BOTH }), 4); else add(p.shape, mat({ small: 31, metal: 32, neon: 35, screens: 36 }[k], u, BOTH));
  }
  const sky = add(keep(new THREE.SphereGeometry(440, 24, 12)), mat(39, {}, BOTH), 2);
  // quads that always stand across the line to the eye
  const quads = list => { const at = [], n = [], uv = [], ink = [], idx = []; list.forEach(([p, k], i) => { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { at.push(x, y, 0); n.push(...p); uv.push((x + 1) / 2, (y + 1) / 2); ink.push(k, 0, 0, 1); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }); const g = keep(new THREE.BufferGeometry()); for (const [k, v, s] of [['position', at, 3], ['normal', n, 3], ['uv', uv, 2], ['ink', ink, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); g.setIndex(idx); return g; };
  add(quads(R.steam.flatMap((p, i) => Array.from({ length: 8 }, (_, k) => [p, (k + i * 0.37) / 8]))), mat(40, {}, { ...SEEN, ...BOTH }), 6);
  // drops fall where water stands: the deepest places that lie well apart
  { const p = R.parts.find(q => q.name === 'street'), g = p.shape.attributes.position, { low, span } = boxOf(p), at = []; for (let i = 0; i < g.count; i += 3) { const x = low.value.x + g.getX(i) * span.value.x, y = low.value.y + g.getY(i) * span.value.y, z = low.value.z + g.getZ(i) * span.value.z; if (y < 0.004 && Math.abs(x) < 1.1 && z < 1 && z > -14) at.push([x, z, y]); } at.sort((a, b) => a[2] - b[2]); const got = []; for (const a of at) if (got.length < DRIPS && got.every(b => Math.hypot(a[0] - b[0], a[1] - b[1]) > 1.5)) got.push(a);
    got.forEach(([x, z], i) => C.drips.value[i].set(x, z, i * 1.37, 2.3 + (i * 0.618 % 1) * 3.1)); if (!calm && got.length) add(quads(got.map((_, i) => [[0, 1, 0], i])), mat(41, {}, { ...SEEN, ...BOTH }), 6); }
  const list = [...R.glows].filter((g, i, a) => a.findIndex(h => h[0] === g[0] && h[1] === g[1] && h[2] === g[2]) === i).sort((a, b) => b[3] + b[4] + b[5] - a[3] - a[4] - a[5]).slice(0, GLOWS).map(g => { const k = Math.min(1, 16 / Math.max(g[3], g[4], g[5])); return [g[0], g[1], g[2], g[3] * k, g[4] * k, g[5] * k]; });
  const u = { ...C, room: { value: null }, deep: { value: null }, back: { value: new THREE.Matrix4() }, many: { value: list.length }, glows: { value: Array.from({ length: GLOWS }, (_, i) => V(list[i]?.slice(0, 3) ?? [0, 0, 0])) }, glowc: { value: Array.from({ length: GLOWS }, (_, i) => V(list[i]?.slice(3) ?? [0, 0, 0])) } }, air = quad(HAZE, u), V_ = new THREE.Vector3(), face = V(R.face), wide = C.gaze.value;
  return {
    ground, uniforms: u,
    move(dt, cam, holding) {
      const p = cam.position, k = calm ? 1 : 1 - Math.exp(-dt * 5); sky.position.set(p.x, 0, p.z); let tx = 0, tz = 0; cam.getWorldDirection(V_); tx = -V_.x; tz = -V_.z; const d = Math.hypot(tx, tz) || 1; C.toward.value.set(tx / d, tz / d);
      // the face hangs on a wall that looks along +x: to its right, as one sees it, is -z
      const ax = Math.max(0.4, p.x - face.x), to = Math.max(-1, Math.min(1, -(p.z - face.z) / ax * 0.9)), up = Math.max(-1, Math.min(1, -(p.y - face.y) / ax * 1.5)); wide.x += (to - wide.x) * k; wide.y += (up - wide.y) * k; C.glad.value = holding ? 1 : 0;
    },
    mist(renderer, from, cam, flat) { u.room.value = from.texture; u.deep.value = from.depthTexture; u.back.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); renderer.render(air, flat); },
  };
}
