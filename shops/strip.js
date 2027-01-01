// The late shift at NEON COAST (shops/strip): what shop.view.js needs there instead of a room. The hotel's arcade by the sea at four in the morning, Fosforo's print shop and Veloura's club.
// Light and colour come from Blender (shops/strip/page.py); what lives is here: the mirror ball, whose dots travel over walls, velvet and whatever is picked up, and through the smoke as faint rays
// (where they can't get to was worked out once: `dash`), the floor that lights up under one's feet and goes out again slowly, prints that swing when somebody walks past, whoever is still washing up
// behind the kitchen door, the sea with its moon, the town across the bay, palms in the wind, poured stone floors drawn sharp from close by.
// A corner's `hang` = [1 velvet (for prints: how far it is below its line), how it behaves, where in its turn or how bright, how much it gleams]. Nothing flashes: the ball turns once in a minute or so.
const GLOWS = 24, TILES = 45, BEAMS = 3, DOOR = 5.4, FAR = 1750;

export const STRIP_COMMON = THREE => ({ alive: { value: 1 }, turn: { value: 0 }, ball: { value: new THREE.Vector3() }, moon: { value: new THREE.Vector3(0, 0, -1) }, wind: { value: new THREE.Vector4(0, 0, 0, 0) }, around3: { value: null }, floorAt: { value: new THREE.Vector4() }, tilesAt: { value: new THREE.Vector4() }, tiles: { value: Array.from({ length: TILES }, () => new THREE.Vector3()) } });

const SHARED = `uniform float flip, time, alive, turn; uniform vec3 eye, ball, moon; uniform sampler2D around, around2, around3, wool;
const vec3 DOTS = vec3(1., .86, .95) * 66.;
vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec2 over(vec3 d) { return vec2(.5 + atan(d.x, -d.z + (abs(d.x) + abs(d.z) < 1e-5 ? 1e-4 : 0.)) / 6.2831853, .5 + asin(clamp(d.y, -1., 1.)) / 3.14159265); }
bool club(vec3 p) { return p.z < -${DOOR.toFixed(2)} && abs(p.x) < 5.3; }
// what is all round, looked up where the reflected line meets the walls of the place one is in
vec3 shine(vec3 p, vec3 d, float lod) {
  vec3 lo = vec3(-1.75, 0., -5.4), hi = vec3(1.75, 3.5, 3.6), from = vec3(0., 1.7, -1.4); int k = 0; d += 1e-4; if (club(p)) { lo = vec3(-5.2, 0., -19.6); hi = vec3(5.2, 4.5, -5.4); from = vec3(.3, 1.7, -13.); k = 1; } else if (p.x < -1.77) { lo = vec3(-8.15, 0., -4.7); hi = vec3(-1.75, 3.2, .5); from = vec3(-3.15, 1.6, -2.2); k = 2; }
  vec3 q = clamp(p, lo + .01, hi - .01), t = (mix(lo, hi, step(0., d)) - q) / d; vec2 uv = over(normalize(q + d * min(t.x, min(t.y, t.z)) - from)); return lin(k == 0 ? textureLod(around, uv, lod).rgb : k == 1 ? textureLod(around2, uv, lod).rgb : textureLod(around3, uv, lod).rgb) * 4.; }
// the ball's light is one lamp, cut by direction into as many pieces as it has mirrors: the same sum as in shops/strip/veloura.py, only that it turns
float dots(vec3 p, float hard) {
  vec3 d = normalize(p - ball); float el = asin(clamp(d.y, -1., 1.)) * 4.7746483, row = floor(el), num = max(1., floor(cos((row + .5) * .20943951) * 30. + .5)), ph = fract((atan(-d.z, d.x) - turn) / 6.2831853 + fract(row * .377)) * num, id = floor(ph);
  return clamp((.115 + .5 / hard - max(abs(ph - id - .5) * 1.15, abs(el - row - .5))) * hard, 0., 1.) * step(.3, fract(sin(row * 12.99 + id * 7.23) * 437.5)); }
float soft(vec2 p) { return textureLod(wool, p, 0.).r; }
vec3 heaven(vec3 d) {
  float el = max(degrees(asin(clamp(d.y, -1., 1.))), 0.), s = dot(d, moon); vec3 c = vec3(.0035, .0035, .011) + vec3(.020, .011, .046) * exp(-el / 26.) + vec3(.085, .022, .070) * exp(-el / 8.) + vec3(.10, .030, .034) * exp(-el / 2.6) + vec3(.20, .15, .16) * exp((s - 1.) * 260.) + vec3(.05, .035, .06) * exp((s - 1.) * 28.);
  vec2 q = d.xz / (max(d.y, 0.) + .09); float k = smoothstep(.5, .74, soft(q * .045 + time * alive * .0004) * .6 + soft(q * .13 - time * alive * .0003) * .4) * smoothstep(1., 6., el) * smoothstep(55., 20., el);
  return c * (1. - .7 * k) + k * (vec3(.016, .010, .026) + vec3(.15, .10, .13) * exp((s - 1.) * 22.) + vec3(.05, .012, .035) * exp(-el / 10.)); }
`;
export const STRIP_VERT = `uniform float flip, time, alive, turn; uniform vec3 ball; uniform vec4 wind; uniform vec3 low, span; attribute vec4 ink, rough, dash, hang; attribute vec2 spot; varying vec3 wp, wn, vo; varying vec4 vink, vhang, vdash; varying float vr; varying vec2 vspot, vuv2;
void main() {
  vo = low + position * span; vec3 q = vo, n = normal; vink = ink; vdash = dash; vhang = vec4(floor(hang.xy * 255. + .5), hang.zw);
  #if KIND == 36      // a print on its line: a little always, and more when somebody has just gone past
  { float k = hang.x * hang.x, ph = hang.w * 50., near = wind.w * exp(-dot(q.xz - wind.xz, q.xz - wind.xz) * .8); q.x += alive * k * (.007 * sin(time * .8 + ph) + near * .17 * sin(time * 2.9 + ph * .1 + q.z * .8)); q.z += alive * k * near * .03 * sin(time * 2.1 + ph); }
  #elif KIND == 37    // the ball turns
  { float c = cos(turn), s = sin(turn); vec3 e = q - ball; q = ball + vec3(e.x * c + e.z * s, e.y, e.z * c - e.x * s); n = vec3(n.x * c + n.z * s, n.y, n.z * c - n.x * s); }
  #elif KIND == 43    // palms in the wind from the sea
  if (q.y > 4.9) { float k = q.y - 4.9; q.x += alive * k * .03 * sin(time * .8 + q.z * .35); q.y += alive * .05 * k * sin(time * 1.3 + q.x * 1.7 + q.z); }
  #endif
  vec4 p = modelMatrix * vec4(q, 1.); gl_Position = projectionMatrix * viewMatrix * p; wp = p.xyz; wn = mat3(modelMatrix) * n; wp.y *= flip; wn.y *= flip; vr = rough.x; vspot = spot; vuv2 = uv;
  #if KIND == 41      // the town: each lamp a small round dot, however far
  gl_PointSize = max(2.2, ink.w * 900. * projectionMatrix[1][1] / gl_Position.w);
  #endif
}`;
export const STRIP_FRAG = `${SHARED} uniform sampler2D map, strike, pic, mirror; uniform float top, topd, loud, all, HELD; uniform vec2 res; uniform vec3 lamp, lampc, hue, tiles[${TILES}]; uniform vec4 floorAt, tilesAt; varying vec3 wp, wn, vo; varying vec4 vink, vhang, vdash; varying float vr; varying vec2 vspot, vuv2;
float schlick(float f, float c) { return f + (1. - f) * pow(1. - c, 5.); }
vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
// chips of stone in a poured floor: each of its own size and a little angular. Where they are finer than the picture they become their average
float chips(vec2 p, float much, float px) { vec2 i = floor(p), f = fract(p); float a = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y), h = hash2(i + g), d = g + h - f; float w = h.x * 40., l = length(d) * (1. + .22 * sin(atan(d.y, d.x) * 3. + w) + .12 * sin(atan(d.y, d.x) * 5. + w * 2.)), r = .05 + .23 * h.y * h.y; a = max(a, smoothstep(px * 1.2, -px * 1.2, l - r)); } return mix(a, much, smoothstep(.14, .5, px)); }
// the picture in a polished floor (as large as the window, keen in shop.view.js, or thin tubes flicker in it): four looks half a step apart, or its coarse squares crawl as one walks
vec3 pool(vec2 uv, float lod) { lod += 1.; vec2 o = exp2(lod) * .5 / res; return (textureLod(mirror, uv + o, lod).rgb + textureLod(mirror, uv - o, lod).rgb + textureLod(mirror, uv + vec2(o.x, -o.y), lod).rgb + textureLod(mirror, uv + vec2(-o.x, o.y), lod).rgb) * .25; }
float stutter(float k) { float t = mod(time + k * 31., 12.7); return 1. - .7 * alive * (smoothstep(.0, .06, t) * smoothstep(.2, .13, t) + smoothstep(.55, .62, t) * smoothstep(.84, .75, t)); }
void main() {
  vec3 n = wn / max(length(wn), 1e-5), e = vec3(eye.x, eye.y * flip, eye.z), v = normalize(e - wp); if (dot(n, v) < 0.) n = -n; float nv = clamp(dot(n, v), .001, 1.); vec3 r = reflect(-v, n), c = vec3(0.), nx = dFdx(wn), ny = dFdy(wn); float a = 1., bend = min(1., sqrt(dot(nx, nx) + dot(ny, ny))), fine = length(fwidth(vo)), m = vhang.y;
  #if KIND != 40 && KIND != 39
  if (flip < 0. && wp.y < (wp.y < .05 && wp.x > tilesAt.x - .1 && wp.x < -tilesAt.x + .1 && -wp.z > tilesAt.y - .1 && -wp.z < tilesAt.y + 9. * tilesAt.z + .1 ? .045 : .002)) discard;      // the floor that lights up stands a little higher: upside down it would hide the room from its own reflection
  #endif
#if KIND == 30                                  // large things
  c = lin(texture2D(map, vspot).rgb) * top; if (topd > 0.) c += lin(texture2D(strike, vspot).rgb) * topd * 6.5 * dots(wp, 24.); if (vhang.x > .5) c *= .8 + 2.4 * pow(1. - nv, 2.5); c += shine(wp, r, 6.5 - 5. * vhang.w) * schlick(.04, nv) * vhang.w * vhang.w;
#elif KIND == 31 || KIND == 43                  // small things, their light at their corners
  c = lin(vink.rgb) * loud; if (club(wp)) c += lin(vdash.rgb) * loud * 6.5 * dots(wp, 24.); if (vhang.x > .5) c *= .8 + 2.4 * pow(1. - nv, 2.5); c += shine(wp, r, min(7., 6.5 - 5. * vhang.w + bend * 3.)) * schlick(.04, nv) * vhang.w * vhang.w;
#elif KIND == 32                                // chrome, and brass (a = 1)
  vec3 f0 = mix(vec3(.68, .68, .73), vec3(.57, .32, .07), vink.a); c = lin(vink.rgb) * loud * .45 + f0 * shine(wp, r, .8 + bend * 4. + vink.a * 1.4 + min(2.5, fine * 400.)); if (club(wp)) c += lin(vdash.rgb) * loud * 3. * dots(wp, 24.);
#elif KIND == 33                                // the floors: two poured stones, polished, and the printers' own, which has seen some ink
  vec2 g = vec2(wp.x, -wp.z); float px = max(length(dFdx(g)), length(dFdy(g))), L = length(e - wp), f = .05, lo = clamp(2.9 - L * .16, 1.2, 2.9), k = 1.; vec3 b;
  if (m < .5) { b = mix(mix(mix(vec3(.095, .056, .077), vec3(.27, .15, .17), chips(g * 26., .08, px * 26.)), vec3(.018, .012, .021), chips(g * 34. + 7., .07, px * 34.)), vec3(.42, .29, .23), chips(g * 47. + 3., .07, px * 47.)); }
  else if (m < 1.5) { b = mix(mix(vec3(.0065, .0052, .0097), vec3(.042, .025, .072), chips(g * 30., .08, px * 30.)), vec3(.098, .08, .162), chips(g * 52. + 5., .07, px * 52.)); }
  else { b = mix(vec3(.019, .016, .022), vec3(.042, .036, .045), soft(g * .5)) * (.8 + .4 * soft(g * 3.1)); lo = 5.; k = .35; }
  c = b * lin(texture2D(map, vspot).rgb) * top; if (m > .5 && m < 1.5) c += b * lin(texture2D(strike, vspot).rgb) * topd * 6.5 * dots(wp, 24.);
  float wl = max(1., log2(px * .9 * float(textureSize(wool, 0).x)) + .5); vec2 w = (vec2(textureLod(wool, g * .9, wl).r, textureLod(wool, g.yx * .9 + .4, wl).r) - .5) * smoothstep(7., 2., wl); c += pool(gl_FragCoord.xy / res + w * .012, lo) * schlick(f, nv) * k;
#elif KIND == 34                                // the floor that lights up: tiles of glass
  vec2 g = (vec2(wp.x, -wp.z) - tilesAt.xy) / tilesAt.z, i = clamp(floor(g), vec2(0.), vec2(4., 8.)), q = (vspot - .5) * 2.; float s = max(abs(q.x), abs(q.y)); c = tiles[int(i.y * 5. + i.x + .5)] * (.42 + .58 * exp(-dot(q, q) * 2.)) * mix(.8, 1.05, nv);
  c += vec3(.02, .017, .026) * DOTS / max(1., dot(wp - ball, wp - ball)) * .35 * dots(wp, 24.) + pool(gl_FragCoord.xy / res, 1.6) * schlick(.05, nv);
  c = mix(vec3(.68, .68, .73) * shine(wp, r, .8 + min(2.5, fine * 400.)), c, smoothstep(1., 1. - max(.05, 2.5 * fwidth(s)), s));      // towards its edge it becomes the metal it lies in: a hard step there would jump from pixel to pixel
#elif KIND == 35                                // tubes and lamps: hot in the middle, colour at the rim
  float on = m > 3.5 ? .9 + .1 * alive * sin(time * 7. + vhang.z * 40.) * sin(time * 4.3) : m > 1.5 ? .25 + .75 * smoothstep(.1, .6, sin((time * .4 * alive - vhang.z) * 6.2832) * .5 + .5) : m > .5 ? stutter(vhang.z) : 1.;
  vec3 k = lin(vink.rgb); c = mix(k, vec3(dot(k, vec3(.4))) + k * .8, .22 * nv * nv) * vink.a * mix(1.8, 4.2, nv) * on; if (flip < 0.) c /= max(1., max(c.r, max(c.g, c.b)) / 2.5);
#elif KIND == 36                                // prints, and pictures that glow. ink = the light on them; on the kitchen's round window, where one is on it
  vec3 k = lin(texture2D(map, vspot).rgb); float glows = vhang.z * 2.; if (m > 1.5) {
    vec2 q = vink.xy; float t = time * alive, x = mix(.22, .66, smoothstep(.3, .7, .5 + .5 * sin(t * .21 + .9 * sin(t * .083)))) + .012 * sin(t * 2.3), up = .012 * abs(sin(t * 1.7)); float b = max(smoothstep(1.06, .94, length((q - vec2(x, .6 + up)) / vec2(.115, .15))), smoothstep(1.05, .95, length((q - vec2(x, .08 + up)) / vec2(.27, .37)))); b = max(b, smoothstep(.055, .035, length((q - vec2(x + .2 + .05 * sin(t * 2.3), .3 + .05 * cos(t * 2.3))) * vec2(.6, 1.)))); c = k * glows * (1. - .93 * b);
  } else c = k * (glows + lin(vink.rgb) * 3.) + shine(wp, r, 5.) * schlick(.03, nv) * .15;
#elif KIND == 37                                // the ball: every little mirror shows another piece of the room, and now and then the lamp
  if (m < .5) c = vec3(.01); else { c = shine(wp, r, 1.) * vec3(.85, .84, .9) + .012; vec3 to = normalize(vec3(-2.6, 4., -${(DOOR + 2.6).toFixed(2)}) - wp); c += vec3(1., .85, .93) * (9. * smoothstep(.972, .992, dot(r, to)) + (m > 1.5 ? 3.5 * smoothstep(.3, 1., nv) : 0.)); }
#elif KIND == 38                                // glass: a tumbler hardly shows, a bottle lets through its own colour
  vec3 k = lin(vink.rgb); float tint = 1. - smoothstep(.35, .9, min(k.r, min(k.g, k.b))); a = clamp(mix(.07, .8, tint) + .6 * pow(1. - nv, 2.), 0., .95); c = mix(vec3(0.), k * shine(wp, normalize(-v - n * .35), 2.) * 1.5, tint) + shine(wp, r, .6) * (.35 + 1.3 * pow(1. - nv, 2.));
#elif KIND == 39                                // the sky, and the moon just over the water
  vec3 d = normalize(wp - e); c = heaven(d); float s = dot(d, moon); vec2 q = vec2(dot(d, normalize(vec3(-moon.z, 0., moon.x))), d.y - moon.y) * 60.; c = mix(c, vec3(3.6, 3., 2.2) * (.72 + .45 * soft(q * .13 + .3)), smoothstep(.999862 - .00001, .999862 + .00001, s)); vec2 u = over(d) * vec2(620., 310.), h = hash2(floor(u)); c += vec3(.8, .85, 1.) * step(.987, h.x) * smoothstep(.3, .05, length(fract(u) - .5)) * h.y * h.y * .7 * smoothstep(.12, .45, d.y);
#elif KIND == 40                                // the sea: small waves, the moon's road on it, and the town's lamps drawn out
  vec3 d = e - wp; float L = length(d); vec2 g = wp.xz; float t = time * alive, lod = clamp(log2(L * .02), 0., 5.), h1 = textureLod(wool, g * .011 + t * vec2(.0016, .003), lod).r, h2 = textureLod(wool, g * .045 - t * vec2(.004, .007), lod).g, h3 = textureLod(wool, g.yx * .03 + t * vec2(.005, -.002), lod).r;
  vec2 tilt = (vec2(h1 + h2, h3 + h1) - vec2(.95, .95)) * .22 * mix(1., .35, smoothstep(60., 900., L)); vec3 w = normalize(vec3(tilt.x, 1., tilt.y)); vec3 q = reflect(-v, w); q.y = abs(q.y) + .012; q = normalize(q); float f = schlick(.02, max(dot(w, v), .03)); c = vec3(.0016, .0024, .005) + heaven(q) * f * .8;
  vec3 h = normalize(v + moon); vec2 s = h.xz / h.y; float path = exp(-dot(s, s) / .016), bits = smoothstep(.5, .72, h2 * .6 + textureLod(wool, g * .12 + t * vec2(.011, -.008), lod).r * .4); c += vec3(1., .82, .66) * path * (.1 + 1.5 * bits) * 1.5;
  float az = atan(q.x, -q.z), cell = floor(az * 130. + (h2 - .5) * 1.4), lit = hash2(vec2(cell, 3.)).x; c += mix(vec3(1., .5, .16), vec3(1., .2, .42), step(.86, hash2(vec2(cell, 9.)).y)) * step(.45, lit) * lit * smoothstep(.12, .2, az) * smoothstep(1.85, 1.7, az) * exp(-q.y * 18.) * .2 * (.35 + h2);
#elif KIND == 41
  float q = length(gl_PointCoord - .5) * 2.; a = smoothstep(1., .25, q); c = lin(vink.rgb) * 2.4 * (.85 + .15 * alive * sin(time * 1.3 + wp.x * 3.));
#elif KIND == 42                                // hills: nothing but dark against the sky
  c = vec3(.005, .004, .009);
#elif KIND == 7 || KIND == 8 || KIND == 9      // a module, as in the other shops; the ball's dots wander over it too
  vec3 base = lin(vink.rgb), to = lamp - wp; float metal = vink.a, d2 = dot(to, to); to /= sqrt(d2); float nl = max(dot(n, to), 0.), rg = clamp(max(sqrt(vr * vr + bend * .8), metal * min(.62, fine * 34.)), .08, 1.);
  #if KIND == 7
  base = lin(texture2D(pic, vuv2).rgb); metal = 0.;
  #endif
  vec3 h = normalize(to + v), li = lampc / d2; float nh = max(dot(n, h), 0.), al = rg * rg + .003, dd = nh * nh * (al * al - 1.) + 1., spec = min(al * al / (3.14159 * dd * dd) * .25 / max(.25, nv + nl), 24.);
  vec3 f0 = mix(vec3(.04), base, metal), f = f0 + (1. - f0) * pow(1. - nv, 5.) * (1. - rg * .8), amb = shine(wp, n, 6.); amb = mix(amb, vec3(dot(amb, vec3(.3, .5, .2))), .35);
  c = base * (1. - metal) * (amb * 1.3 * all + li * nl) + shine(wp, r, 1. + rg * 5.) * f * mix(1., all, .5) * (.75 + .25 * metal) + li * nl * spec * f0;
  c += f0 * metal * li * .34 * smoothstep(.25, .95, dot(r, to));                                // a broad soft lamp beside the small one: or chrome letters on black lacquer mirror the dark, and nobody can read them
  c += HELD * f0 * metal * (.16 + .5 * smoothstep(-.2, .9, dot(r, normalize(vec3(0., 1.1, 0.) + v * .8))));       // in the hand: something pale above and behind whoever holds it
  if (HELD < .5 && club(wp)) { vec3 o = ball - wp; float l2 = dot(o, o); c += (base * (1. - metal) + f0 * .2) * DOTS / l2 * max(0., dot(n, o / sqrt(l2))) * dots(wp, 24.) * .6; }
  #if KIND == 9
  a = clamp(.07 + .75 * pow(1. - nv, 1.8) + dot(li * nl * spec * f0, vec3(.3)), 0., .85); c = shine(wp, r, .5) * (.7 + 1.6 * pow(1. - nv, 2.)) + li * nl * spec * f0;
  #endif
#elif KIND == 10                                // its little window: a slow wave in lamps
  vec2 g = vuv2 * res, q = floor(g), w = fract(g) - .5; float x = q.x / res.x, y = (sin(x * 11. + time * 1.4) * .5 + sin(x * 23. - time * .9) * .3) * .34 + .5, on = 1. - smoothstep(.0, 1.3, abs(q.y - floor(y * res.y))); c = hue * (on * 1.4 + .012) * smoothstep(.5, .28, max(abs(w.x), abs(w.y)));
#elif KIND == 12
  vec2 q = abs(vuv2 - .5) * 2.; a = .6 * smoothstep(1., .35, q.x) * smoothstep(1., .2, q.y); c = vec3(.004, .003, .005);
#endif
  c = clamp(c, 0., 40.); c /= max(1., max(c.r, max(c.g, c.b)) / 5.); gl_FragColor = vec4(c, a);
}`;
const SMOKE = `${SHARED} uniform sampler2D room, deep; uniform mat4 back; uniform vec3 glows[${GLOWS}], glowc[${GLOWS}], from[${BEAMS}], to[${BEAMS}], beamc[${BEAMS}]; uniform vec2 wide[${BEAMS}]; uniform int many; varying vec2 vUv;
void main() {
  vec4 c = texture2D(room, vUv); float z = texture2D(deep, vUv).r; vec4 w = back * vec4(vUv * 2. - 1., z * 2. - 1., 1.); vec3 way = w.xyz / w.w - eye; float L = length(way); vec3 d = way / L + 1e-5, lit = vec3(0.); L = min(L, 24.);
  // the part of the line of sight that lies in the club, where there is still smoke in the air
  vec3 a = (vec3(-5.2, 0., -19.6) - eye) / d, b = (vec3(5.2, 4.4, -5.6) - eye) / d, n = min(a, b), f = max(a, b); float t0 = max(0., max(n.x, max(n.y, n.z))), t1 = min(L, min(f.x, min(f.y, f.z))), inside = max(0., t1 - t0), T = exp(-inside * .016);
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  // the ball's rays, step by step in angle and not in metres: nearer to it the light is stronger by just as much as there is less of the line in it, so even steps are exact
  if (inside > .01) { float s0 = dot(ball - eye, d), h = max(.12, length(eye + d * s0 - ball)), u0 = atan((t0 - s0) / h), u1 = atan((t1 - s0) / h), N = clamp(ceil((u1 - u0) / .06), 4., 48.), s = (u1 - u0) / N, sum = 0.; for (int i = 0; i < 48; i++) { if (float(i) >= N) break; vec3 p = eye + d * (s0 + h * tan(u0 + (float(i) + j) * s)); sum += dots(p, 6.) * (.3 + 1.4 * textureLod(wool, p.xz * .11 + vec2(time * .006, p.y * .1 - time * .004) * alive, 1.).r); } lit += DOTS * vec3(1., .86, 1.) * sum * s / h * .0011;
    for (int k = 0; k < ${BEAMS}; k++) { float b0 = dot(from[k] - eye, d), g = max(.1, length(eye + d * b0 - from[k])), v0 = atan((t0 - b0) / g), v1 = atan((t1 - b0) / g), q = 0.; for (int i = 0; i < 20; i++) { vec3 p = eye + d * (b0 + g * tan(mix(v0, v1, (float(i) + j) / 20.))) - from[k]; float l = length(p); q += l < wide[k].y ? smoothstep(wide[k].x, mix(wide[k].x, 1., .5), dot(p / l, to[k])) : 0.; } lit += beamc[k] * q * (v1 - v0) / 20. / g * .00009; } }
  for (int i = 0; i < many; i++) { vec3 g = glows[i] - eye; float s = dot(g, d), h2 = max(0., dot(g, g) - s * s) + .05, h = sqrt(h2); if (h > 2.) continue; lit += glowc[i] * (atan((L - s) / h) + atan(s / h)) / h * smoothstep(2., .3, h) * .00016; }
  gl_FragColor = vec4(clamp(c.rgb * T + vec3(.012, .006, .018) * (1. - T) + lit, 0., 12.), 1.);
}`;

// everything but the modules. Gives the ground (the mirror leaves it out), what moves per frame, and the pass with the smoke
export function lateshift({ THREE, R, C, mat, boxOf, keep, all, maps, calm, quad, SEEN, BOTH }) {
  const ground = new THREE.Group(); all.add(ground); const add = (shape, m, order = 0) => { const o = new THREE.Mesh(shape, m); o.renderOrder = order; o.frustumCulled = false; all.add(o); return o; }, V = a => new THREE.Vector3(...a);
  C.alive.value = calm ? 0 : 1; C.around3.value = maps.round2; maps.round2.wrapS = THREE.RepeatWrapping; C.ball.value.set(...R.ball); C.moon.value.set(...R.moon).normalize(); C.tilesAt.value.set(R.tiles.x, R.tiles.y, R.tiles.size, R.tiles.nx); const dark = { value: 0 };
  for (const p of R.parts) {
    const u = boxOf(p), k = p.name; keep(p.shape);
    if (k === 'floor') ground.add(add(p.shape, mat(33, { ...u, map: { value: maps.floor }, top: { value: R.tops.floor }, strike: { value: maps.dashfloor }, topd: { value: R.tops.dashfloor } }, BOTH)));
    else if (k === 'tiles') ground.add(add(p.shape, mat(34, u, BOTH)));
    else if (k.startsWith('map')) add(p.shape, mat(30, { ...u, map: { value: maps[k] }, top: { value: R.tops[k] }, strike: { value: maps.dash1 }, topd: k === 'map1' ? { value: R.tops.dash1 } : dark }, BOTH));
    else if (k === 'prints') add(p.shape, mat(36, { ...u, map: { value: maps.prints } }, BOTH)); else if (k === 'glass') add(p.shape, mat(38, u, SEEN), 4); else add(p.shape, mat({ small: 31, out: 43, metal: 32, neon: 35, ball: 37, far: 42 }[k], u, BOTH));
  }
  const sky = add(keep(new THREE.SphereGeometry(FAR, 32, 16)), mat(39, {}, BOTH), 2), sea = add(keep(new THREE.CircleGeometry(FAR, 48)), mat(40, {}, BOTH), 1); sea.rotation.x = -Math.PI / 2; sea.position.y = -3.4;
  { const g = keep(new THREE.BufferGeometry()), at = [], ink = [], tint = [[1, .62, .3], [.6, .8, 1], [1, .25, .55]]; for (const [x, y, z, k, r] of R.town) { at.push(x, y, z); ink.push(...tint[k], r); } g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('ink', new THREE.Float32BufferAttribute(ink, 4)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => +(i % 3 === 1)), 3)); const o = new THREE.Points(g, mat(41, {}, SEEN)); o.frustumCulled = false; o.renderOrder = 3; all.add(o); }
  // the floor: what each tile gives by itself, and what a foot wakes in it
  const lin = h => V([1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2)), rosy = lin('#ff3f9c'), purple = lin('#8b45ff'), dusk = lin('#6a4aa8'), rest = R.tiles.lit.map(k => [[rosy, 2.6], [purple, 2.9], [rosy, 0.22], [dusk, 0.035]][k]).map(([c, s]) => c.clone().multiplyScalar(s)), woken = R.tiles.lit.map((k, i) => (k === 0 || k === 3 && i % 2 ? rosy : purple).clone().multiplyScalar(2.3)), warm = new Float32Array(TILES);
  const glows = R.glows.slice(0, GLOWS).map(g => { const k = Math.min(1, 16 / Math.max(g[3], g[4], g[5])); return [g[0], g[1], g[2], g[3] * k, g[4] * k, g[5] * k]; }), B = Array.from({ length: BEAMS }, (_, i) => R.beams[i] ?? [0, -99, 0, 0, -1, 0, 1, 0, 0, 0]);
  const u = { ...C, room: { value: null }, deep: { value: null }, back: { value: new THREE.Matrix4() }, many: { value: glows.length }, glows: { value: Array.from({ length: GLOWS }, (_, i) => V(glows[i]?.slice(0, 3) ?? [0, 0, 0])) }, glowc: { value: Array.from({ length: GLOWS }, (_, i) => V(glows[i]?.slice(3) ?? [0, 0, 0])) },
    from: { value: B.map(b => V(b.slice(0, 3))) }, to: { value: B.map(b => V(b.slice(3, 6)).normalize()) }, beamc: { value: B.map(b => V(b.slice(7, 10))) }, wide: { value: B.map(b => { const a = V(b.slice(0, 3)), o = C.ball.value.clone().sub(a), l = o.length(); return new THREE.Vector2(b[6], o.normalize().dot(V(b.slice(3, 6)).normalize()) > 0.999 ? l - 0.3 : 30); }) } }, air = quad(SMOKE, u), was = new THREE.Vector3(0, -1, 0);
  const at = new THREE.Vector3(), wind = C.wind.value;
  return {
    ground, uniforms: u, warm,
    move(dt, cam) {
      const p = at.copy(cam.position), fast = was.y < 0 || !dt ? 0 : Math.min(2, Math.hypot(p.x - was.x, p.z - was.z) / dt); was.copy(p); sky.position.set(p.x, 0, p.z); sea.position.x = p.x; sea.position.z = p.z; if (!calm) C.turn.value = (C.turn.value + dt * 0.085) % (Math.PI * 2);
      // the air one pushes along: there at once, gone after a few seconds, and it stays a little behind
      const near = 1 - Math.exp(-dt * 2.5); wind.x += (p.x - wind.x) * near; wind.z += (p.z - wind.z) * near; const want = fast / 2; wind.w += (want - wind.w) * (1 - Math.exp(-dt * (want > wind.w ? 4 : 0.55)));
      const gx = (p.x - R.tiles.x) / R.tiles.size, gy = (-p.z - R.tiles.y) / R.tiles.size;
      for (let i = 0; i < TILES; i++) { const x = i % 5 + 0.5 - gx, y = Math.floor(i / 5) + 0.5 - gy, l = Math.max(Math.abs(x), Math.abs(y)) < 0.5 ? 1 : Math.max(0, 0.9 - Math.hypot(x, y) * 0.6); warm[i] += (l - warm[i]) * (1 - Math.exp(-dt * (l > warm[i] ? 7 : 0.6))); C.tiles.value[i].copy(rest[i]).lerp(woken[i], warm[i] * 0.9); }
    },
    mist(renderer, from, cam, flat) { u.room.value = from.texture; u.deep.value = from.depthTexture; u.back.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); renderer.render(air, flat); },
  };
}
