// A shop under the open sky (the night market at the CAMPFIRE, shops/market): what shop.view.js needs there instead of a room.
// Light and colour were worked out together in Blender (shops/market/page.py); here come the things that move: the fire and its flicker, the lanterns that swing
// (`hang` = from which of `hangs`), stars, puddles, and the mist. The mist is one pass over the finished picture: it knows how far each pixel is, walks along that line
// through a few places of drifting fog, and adds what every lamp throws into it, which can be worked out exactly (`caught`).
const HANGS = 20, GLOWS = 73;

export const NIGHT_COMMON = THREE => ({ hangs: { value: Array.from({ length: HANGS }, () => new THREE.Vector4()) }, sway: { value: Array.from({ length: HANGS }, () => new THREE.Vector2()) }, flick: { value: 1 }, toward: { value: new THREE.Vector2(0, 1) }, wind: { value: 1 } });

const SHARED = `uniform float flip, time, flick; uniform vec3 eye; uniform vec2 toward; uniform sampler2D around, wool;
vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec2 over(vec3 d) { return vec2(.5 + atan(d.x, -d.z + (abs(d.x) + abs(d.z) < 1e-5 ? 1e-4 : 0.)) / 6.2831853, .5 + asin(clamp(d.y, -1., 1.)) / 3.14159265); }
vec3 shine(vec3 p, vec3 d, float lod) { return lin(textureLod(around, over(normalize(d + vec3(1e-4))), lod).rgb) * 4.; }
float rand(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
// stars of one size: a grid on the sky, in some of its cells one of them
vec3 stars(vec3 d, float n, float share, float big) {
  vec3 a = abs(d); vec2 q; float f; if (a.y > a.x && a.y > a.z) { q = d.xz / a.y; f = 1.; } else if (a.x > a.z) { q = d.yz / a.x; f = sign(d.x) + 3.; } else { q = d.xy / a.z; f = sign(d.z) + 7.; }
  q *= n; vec2 i = floor(q); vec3 k = vec3(i, f * 17. + n); float r = rand(k); if (r > share) return vec3(0.); vec2 c = vec2(rand(k + 3.1), rand(k + 7.7)) * .6 + .2; float s = length(fract(q) - c) / n, px = max(fwidth(d.x) + fwidth(d.y) + fwidth(d.z), 1e-5) * .55, w = max(px, big);
  float m = rand(k + 11.3), twinkle = .8 + .2 * sin(time * (1.2 + 3. * m) + m * 40.); return mix(vec3(1., .8, .62), vec3(.72, .84, 1.), rand(k + 5.)) * (.25 + 2.4 * m * m * m) * twinkle * smoothstep(w * 1.5, 0., s) * min(1., big * big / (px * px) * 3. + .25); }
vec3 heaven(vec3 d) {
  float b = dot(d, normalize(vec3(.75, .42, .35))), way = smoothstep(.36, 0., abs(b)); vec2 q = vec2(dot(d, vec3(-.4, .1, .9)), b) * .9; float n = textureLod(wool, q * .5 + .2, 0.).r, m = textureLod(wool, q * 1.3, 0.).b, dust = smoothstep(.42, .62, textureLod(wool, q * vec2(.6, 1.5) + .6, 0.).r) * smoothstep(.16, .0, abs(b + .03));
  vec3 c = mix(vec3(.0042, .0062, .016), vec3(.0012, .002, .0065), smoothstep(.0, .8, d.y)) + vec3(.05, .052, .078) * way * way * (.15 + 1.7 * smoothstep(.38, .7, n) * (.5 + m)) * (1. - .75 * dust);
  return c + (stars(d, 15., .1, .0016) * 1.6 + stars(d, 38., .14 + .1 * way, .001) * .75 + stars(d, 90., .1 + .26 * way, .0007) * .36) * smoothstep(-.02, .16, d.y); }
`;
export const NIGHT_VERT = `uniform float flip, time; uniform vec3 eye; uniform vec2 toward; uniform vec3 low, span; uniform vec4 hangs[${HANGS}]; uniform vec2 sway[${HANGS}]; attribute vec4 ink, rough, hang; attribute vec2 spot; attribute vec4 root; uniform float wind; varying vec3 wp, wn, vo; varying vec4 vink; varying float vr; varying vec2 vspot, vuv2;
void main() {
  vo = low + position * span; vec3 q = vo, n = normal;
  #if KIND == 20 || KIND == 21 || KIND == 22 || KIND == 6 || KIND == 15
  int i = int(hang.x * 255. + .5); if (i > 0) { vec4 h = hangs[i - 1]; vec2 s = sway[i - 1]; vec3 e = q - h.xyz; float cx = cos(s.x), sx = sin(s.x), cz = cos(s.y), sz = sin(s.y); e = vec3(e.x * cz - e.y * sz, e.x * sz + e.y * cz, e.z); e = vec3(e.x, e.y * cx - e.z * sx, e.y * sx + e.z * cx); q = h.xyz + e; }
  #elif KIND == 16      // the flames: a sheet that always stands across the line to the eye
  q = vec3(toward.y * position.x * 1.7, (position.y + .5) * 1.75 + .06, -toward.x * position.x * 1.7);
  #elif KIND == 25      // a blade of grass: bent by nature, and by gusts that run through all of it
  float y = position.y, far = length(root.xyz - eye), gust = .5 + .5 * sin(root.x * .55 + root.z * .38 - time * .8) * sin(root.z * .21 - time * .27 + 1.); vec2 a = vec2(cos(ink.x * 6.283), sin(ink.x * 6.283)), b = a * ink.y * .55 + wind * (vec2(.34, .14) * (gust * .9 + .1) + vec2(.07, .09) * sin(time * (2.2 + 1.5 * ink.z) + ink.z * 40.) * (.3 + gust));
  vec2 side = normalize(vec2(eye.z - root.z, root.x - eye.x) + 1e-4); q = root.xyz + vec3(b.x, 0., b.y) * root.w * y * y + vec3(0., root.w * y * (1. - .22 * dot(b, b) * y), 0.); q.xz += side * position.x * max(.0045, far * .0011) * (1. - y * .85); n = vec3(0., 1., 0.);
  #elif KIND == 17      // sparks: each rises, drifts, goes out and begins again
  float t = fract(time * (.16 + .2 * ink.x) + ink.y), a = ink.z * 6.283 + t * 2. * (ink.x - .5); q = vec3(cos(a) * (.16 + .5 * t * ink.x) + .25 * sin(t * 7. + ink.y * 30.) * t, .35 + t * (1.6 + 1.8 * ink.x), sin(a) * (.16 + .5 * t * ink.x) + .2 * cos(t * 6. + ink.z * 30.) * t); q += vec3(toward.y * position.x, position.y, -toward.x * position.x) * (.01 + .008 * ink.w);
  #endif
  vec4 p = modelMatrix * vec4(q, 1.); gl_Position = projectionMatrix * viewMatrix * p; wp = p.xyz; wn = mat3(modelMatrix) * n; wp.y *= flip; wn.y *= flip; vink = ink; vr = rough.x; vspot = spot; vuv2 = uv;
  #if KIND == 27
  vspot = position.xz;
  #endif
  #if KIND == 25
  vspot = root.xz; vr = y; vink.w = mod(ink.w, 2.); vink.x = floor(ink.w * .5) / 20.;
  #endif
  #if KIND == 17
  vink.w = smoothstep(0., .06, t) * smoothstep(1., .45, t);
  #endif
}`;
export const NIGHT_FRAG = `${SHARED} uniform sampler2D map, pic, mirror; uniform float top, loud, all, HELD; uniform vec2 res; uniform vec3 lamp, lampc; varying vec3 wp, wn, vo; varying vec4 vink; varying float vr; varying vec2 vspot, vuv2;
float schlick(float f, float c) { return f + (1. - f) * pow(1. - c, 5.); }
// how much of a place's light comes from the fire, and so goes up and down with it
float fires(vec3 n) { vec3 d = vec3(0., .6, 0.) - wp; float q = dot(d, d); return 1. + (flick - 1.) * clamp(5. / q, 0., 1.) * clamp(.35 + dot(n, d / sqrt(q)), 0., 1.); }
void main() {
  vec3 n = wn / max(length(wn), 1e-5), e = vec3(eye.x, eye.y * flip, eye.z), v = normalize(e - wp); if (dot(n, v) < 0.) n = -n; float nv = clamp(dot(n, v), .001, 1.); vec3 r = reflect(-v, n), c = vec3(0.), nx = dFdx(wn), ny = dFdy(wn); float a = 1., bend = min(1., sqrt(dot(nx, nx) + dot(ny, ny))), fine = length(fwidth(vo));
  if (flip < 0. && wp.y < -.004) discard;
#if KIND == 20                                  // large things: light and colour from their picture
  c = lin(texture2D(map, vspot).rgb) * top * fires(n);
#elif KIND == 21                                // small things: at their corners
  c = lin(vink.rgb) * loud * fires(n);
#elif KIND == 22                                // metal: a = 1 brass, 0 silver
  vec3 f0 = mix(vec3(.6), vec3(.652, .361, .072), vink.a); c = lin(vink.rgb) * loud * .6 * fires(n) + f0 * shine(wp, r, 1.5 + bend * 4. + min(2.5, fine * 400.)) * 1.2;
  if (dot(wn, v) < 0. && vink.a > .9) c = vec3(3.2, 1.25, .3) * (.55 + .45 * sin(vo.y * 90.));      // a pierced lamp from inside
#elif KIND == 23                                // the trodden ground, wetter the lower it lies
  vec2 g = vec2(wp.x, -wp.z); vec3 mud = lin(texture2D(map, g * top + .5).rgb) * loud; float grit = texture2D(wool, g * .9).r + texture2D(wool, g * 3.7).b - 1., wet = smoothstep(.075, .0, wp.y + grit * .03); n = normalize(n + vec3(grit, 0., textureLod(wool, g * .9 + .37, 1.).r - .5) * .22);
  c = mud * (1. + grit * .9) * fires(n) * mix(1., .72, wet); vec2 q = gl_FragCoord.xy / res + n.xz * .05; c += textureLod(mirror, q, 4.8).rgb * min(.3, schlick(.025, nv)) * wet * .55;
#elif KIND == 25                                // grass: it stands in the light that falls on the ground there
  vec3 here = lin(textureLod(map, vec2(vspot.x, -vspot.y) * top + .5, 2.).rgb) * loud * fires(vec3(0., 1., 0.)) * smoothstep(12., 10.5, length(vspot)) + vec3(.05, .021, .006) * vink.x * vink.x; float l = dot(here, vec3(.4, .5, .1)); c = (mix(here, vec3(l), .45) * mix(vec3(3., 3.5, 1.3), vec3(5., 4., 1.8), vink.w) + vec3(.0028, .0042, .0052)) * mix(.2, 1.5, vr);
#elif KIND == 26                                // a tent far out: pale cloth, a lamp behind it, in some of them somebody passing it
  vec2 q = vuv2; float lampy = exp(-dot((q - vec2(.5, .22)) * vec2(2.1, 1.7), (q - vec2(.5, .22)) * vec2(2.1, 1.7)) * 2.2), seam = smoothstep(.0, .05, abs(q.x - .5) + step(vink.y, .5)), who = .5 + .42 * sin(time * (.1 + .09 * vink.z) + vink.z * 30.) + .03 * sin(time * 2.3); vec2 b = (q - vec2(who, .3)) * vec2(10., 3.4), hd = (q - vec2(who, .66)) * vec2(19., 13.); float body = max(smoothstep(1.1, .75, length(b)), smoothstep(1.1, .7, length(hd))) * step(.45, vink.z) * vink.y;
  float rim = max(smoothstep(.045, .012, min(q.x - q.y * .5, 1. - q.x - q.y * .5)) * vink.y, smoothstep(.95, 1., q.y));      // its edges, pale
  c = (vec3(.11, .1, .1) + vec3(.8, .66, .5) * rim + vec3(17., 4.9, .5) * lampy * mix(.55, 1., vink.y) * (1. - .8 * body) * (.93 + .07 * sin(time * 5. + vink.z * 50.)) * mix(.5, 1., seam)) * vink.x * smoothstep(-.02, .12, q.y); c *= flip > 0. ? exp(clamp(length(wp - e) - 9., 0., 18.) * .13) : .1;      // carries through the mist, however far one stands
#elif KIND == 27                                // the slope they stand on
  float rough_ = textureLod(wool, vspot * .35, 0.).r + textureLod(wool, vspot * 1.9, 0.).b; c = (vec3(.0016, .002, .0026) + lin(vink.rgb) * vec3(.55, .4, .24)) * (.25 + rough_ * .8);
#elif KIND == 24                                // a puddle: still, with a slow shiver
  // muddy water a finger deep: its bed shows, the wind wrinkles it, and what it mirrors is broken and soft
  vec2 g = vec2(wp.x, -wp.z); float t1 = time * .035; vec2 w = vec2(textureLod(wool, g * .5 + vec2(t1, t1 * .4), 1.).r + .6 * textureLod(wool, g * vec2(1.7, 2.6) - vec2(t1 * 1.9, t1), 1.).b, textureLod(wool, g * .5 - vec2(t1 * .6, t1) + .4, 1.).r + .6 * textureLod(wool, g * vec2(2.6, 1.7) + vec2(t1, t1 * 2.1), 1.).b) - .8;
  vec3 bed = lin(texture2D(map, (g + w * .05) * top + .5).rgb) * loud * fires(vec3(0., 1., 0.)); n = normalize(vec3(w.x * .5, 1., w.y * .5)); c = bed * vec3(.5, .46, .4) + vec3(.0016, .0013, .001) + textureLod(mirror, gl_FragCoord.xy / res + w * vec2(.05, .11), 3.1).rgb * min(.5, schlick(.035, clamp(dot(n, v), .001, 1.))) * .8;
#elif KIND == 6                                 // what shines by itself
  c = lin(vink.rgb) * vink.a * mix(7., 11., nv);
#elif KIND == 15                                // the glass of jars and bottles
  a = .05 + schlick(.06, nv) * .8; c = shine(wp, r, 1.) * 1.3 + vec3(.06, .03, .012);
#elif KIND == 10                               // its little window: a slow wave in lamps
  vec2 g = vuv2 * res, q = floor(g), w = fract(g) - .5; float x = q.x / res.x, y = (sin(x * 11. + time * 1.4) * .5 + sin(x * 23. - time * .9) * .3) * .34 + .5, on = 1. - smoothstep(.0, 1.3, abs(q.y - floor(y * res.y)));
  c = vec3(1., .56, .2) * (on * 1.5 + .012) * smoothstep(.5, .28, max(abs(w.x), abs(w.y)));
#elif KIND == 11
  c = heaven(normalize(wp - e));
#elif KIND == 16                                // the fire: tongues out of slowly climbing noise
  vec2 q = vec2(vuv2.x * 2. - 1., vuv2.y); float h = q.y, t = time; q.x += (textureLod(wool, vec2(q.x * .12 + .3, h * .22 - t * .32), 1.).r - .5) * 1.5 * h + .05 * sin(t * 1.7) * h;
  float n1 = textureLod(wool, vec2(q.x * .34, h * .3 - t * .52), 0.).r, n2 = textureLod(wool, vec2(q.x * .8 + .5, h * .55 - t * .95), 0.).g, n3 = textureLod(wool, vec2(q.x * 1.7, h * .9 - t * 1.5), 0.).b, body = 1. - abs(q.x) / (.62 * pow(max(0., 1. - h * .92), .75) + .02), d = body * 1.45 + (n1 - .5) * 1.5 + (n2 - .6) * .9 + (n3 - .5) * .35 - h * .85;
  float core = smoothstep(.05, .95, d), edge = smoothstep(.0, .22, d) * smoothstep(.0, .07, h) * smoothstep(1., .8, h); c = mix(vec3(1.5, .2, .012), vec3(3.1, 1.15, .14), core) + vec3(2.2, 1.5, .5) * smoothstep(.75, 1.5, d); c *= flick; a = edge * mix(.5, .92, core);
#elif KIND == 17
  float q = length(vuv2 - .5) * 2.; a = pow(max(0., 1. - q), 1.5) * vink.a; c = vec3(6., 2., .3);
#elif KIND == 7 || KIND == 8 || KIND == 9      // a module, as indoors, with the fire as a second lamp
  vec3 base = lin(vink.rgb), to = lamp - wp, fi = vec3(0., .7, 0.) - wp; float metal = vink.a, d2 = dot(to, to), f2 = dot(fi, fi); to /= sqrt(d2); fi /= sqrt(f2); float nl = max(dot(n, to), 0.), rg = clamp(max(sqrt(vr * vr + bend * .8), metal * min(.62, fine * 34.)), .08, 1.);
  #if KIND == 7
  base = lin(texture2D(pic, vuv2).rgb); metal = 0.;
  #endif
  vec3 h = normalize(to + v), li = mix(lampc, vec3(dot(lampc, vec3(.3, .5, .2))), .35) / d2, sl = vec3(1.7, .8, .34) * flick / f2 * max(dot(n, fi), 0.) * (1. - HELD); float nh = max(dot(n, h), 0.), al = rg * rg + .003, dd = nh * nh * (al * al - 1.) + 1., spec = min(al * al / (3.14159 * dd * dd) * .25 / max(.25, nv + nl), 24.);
  vec3 f0 = mix(vec3(.04), base, metal), f = f0 + (1. - f0) * pow(1. - nv, 5.) * (1. - rg * .8);
  c = base * (1. - metal) * (shine(wp, n, 6.) * 1.5 * all + li * nl + sl) + shine(wp, r, 1. + rg * 5.) * f * mix(1., all, .5) * (.75 + .25 * metal) + li * nl * spec * f0;
  #if KIND == 9
  a = clamp(.07 + .75 * pow(1. - nv, 1.8) + dot(li * nl * spec * f0, vec3(.3)), 0., .85); c = shine(wp, r, .5) * (.7 + 1.6 * pow(1. - nv, 2.)) + li * nl * spec * f0;
  #endif
#elif KIND == 12
  vec2 q = abs(vuv2 - .5) * 2.; a = .6 * smoothstep(1., .35, q.x) * smoothstep(1., .2, q.y); c = vec3(.006, .003, .002);
#endif
  c = clamp(c, 0., 40.); c /= max(1., max(c.r, max(c.g, c.b)) / 5.); gl_FragColor = vec4(c, a);
}`;
const FOG = `${SHARED} uniform sampler2D room, deep; uniform mat4 back; uniform vec3 glows[${GLOWS}], glowc[${GLOWS}]; uniform int many; uniform vec2 res; varying vec2 vUv;
// how thick it is at a place: clear round the fire, thicker outwards, low, in drifting banks
float thick(vec3 p) {
  float r = length(p.xz), y = max(0., p.y), far = smoothstep(4.6, 11.5, r), low = exp(-y * mix(1.5, .46, far)); vec2 q = p.xz * .045 + vec2(time * .0042, time * -.0026); float n = textureLod(wool, q + vec2(0., y * .03), 1.).r, m = textureLod(wool, p.xz * .17 + vec2(-time * .011, time * .007) + y * .07, 1.).r;
  float edge = smoothstep(8., 14.5, r) * exp(-y * .2); return .7 * edge * (.55 + .9 * n) + (.011 + .25 * far) * low * (.18 + 2.3 * smoothstep(.34, .72, n * .68 + m * .32)) + .03 * exp(-y * 5.) * smoothstep(.42, .66, m) * smoothstep(1.2, 3., r); }
void main() {
  vec4 c = texture2D(room, vUv); float z = texture2D(deep, vUv).r; vec4 w = back * vec4(vUv * 2. - 1., z * 2. - 1., 1.); vec3 to = w.xyz / w.w - eye; float L = length(to); vec3 d = to / L; L = min(L, 34.);
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), sum = 0., t0 = 0.; vec3 got = vec3(0.); const int N = 14; float T = 1., near = 0.;
  for (int i = 0; i < N; i++) { float k = (float(i) + 1.) / float(N), t1 = L * k * mix(k, 1., .35), t = mix(t0, t1, j), q = thick(eye + d * t) * (t1 - t0), a = 1. - exp(-q); float r = length((eye + d * t).xz); vec3 w1 = eye + d * t; float bank = textureLod(wool, w1.xz * .03 + vec2(time * .005, w1.y * .09), 1.).r; got += T * a * (vec3(.0085, .0115, .0185) * (.6 + 1.5 * smoothstep(.34, .72, bank)) + vec3(.03, .0125, .0045) * flick * exp(-r * .3)); T *= 1. - a; sum += q; t0 = t1; }
  // a lamp in fog: light / distance², summed along the line of sight, which is an arc. Seen through what lies before it
  float mean = sum / max(L, .01); vec3 lit = vec3(0.);
  for (int i = 0; i < many; i++) { vec3 g = glows[i] - eye; float s = dot(g, d), h2 = max(.004, dot(g, g) - s * s), h = sqrt(h2); if (h > 6.) continue; float arc = (atan((L - s) / h) + atan(s / h)) / h; lit += glowc[i] * arc * smoothstep(6., 3., h) * exp(-mean * max(0., s)) * (.0005 + .05 * thick(glows[i] + vec3(0., -.1, 0.))) * (i == 0 ? flick : 1.); }
  gl_FragColor = vec4(clamp(c.rgb * T + got + lit * .055, 0., 12.), 1.);
}`;
export const MIST = FOG;

// everything but the modules. Gives the ground (the mirror leaves it out), what moves per frame, and the mist's pass
export function fireside({ THREE, R, C, mat, boxOf, keep, all, plane, maps, calm, quad, SEEN, BOTH }) {
  const ground = new THREE.Group(); all.add(ground); const add = (shape, m, order = 0) => { const o = new THREE.Mesh(shape, m); o.renderOrder = order; o.frustumCulled = false; all.add(o); return o; };
  for (const p of R.parts) {
    const u = boxOf(p); keep(p.shape);
    if (p.name === 'ground') ground.add(add(p.shape, mat(23, { ...u, map: { value: maps.ground }, top: { value: 0.5 / R.wide }, loud: { value: R.tops.ground } })));
    else if (maps[p.name]) add(p.shape, mat(20, { ...u, map: { value: maps[p.name] }, top: { value: R.tops[p.name] } }, BOTH));
    else if (p.name === 'small') add(p.shape, mat(21, u, BOTH)); else if (p.name === 'metal') add(p.shape, mat(22, u, BOTH)); else if (p.name === 'glow') add(p.shape, mat(6, u, BOTH)); else if (p.name === 'glass') add(p.shape, mat(15, u, SEEN), 4);
  }
  const water = new THREE.Mesh(keep(new THREE.PlaneGeometry(26, 26)), mat(24, { map: { value: maps.ground }, top: { value: 0.5 / R.wide }, loud: { value: R.tops.ground } })); water.rotation.x = -Math.PI / 2; ground.add(water);      // the mirror leaves both out
  const sky = add(keep(new THREE.SphereGeometry(200, 24, 12)), mat(11, {}, BOTH), 2);
  const fire = add(plane, mat(16, {}, { ...SEEN, ...BOTH, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), 5);
  { const n = calm ? 0 : 46, g = keep(new THREE.BufferGeometry()), at = [], uv = [], ink = [], idx = []; for (let i = 0; i < n; i++) { const k = [Math.random(), Math.random(), Math.random(), Math.random()]; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { at.push(x, y, 0); uv.push((x + 1) / 2, (y + 1) / 2); ink.push(...k); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('ink', new THREE.Float32BufferAttribute(ink, 4)); g.setIndex(idx); if (n) add(g, mat(17, {}, { ...SEEN, ...BOTH, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor }), 6); }
  // the others' tents, out in the mist where nobody gets: [degrees, how far, size, brightness, turned]
  const CAMP = [[8, 17, 1, 1, 0.3], [22, 15.5, 1, 1, 0.5], [31, 20, 1.2, 1.3, -0.2], [43, 18, 1.2, 1.2, -0.4], [56, 21, 1.2, 1.3, 0.2], [66, 16.5, 0.95, 1, 0.3], [75, 20, 1.25, 1.3, -0.2], [84, 23, 1.3, 1.6, 0.3], [92, 18, 1.1, 1.1, -0.4], [101, 21.5, 1.2, 1.4, 0.2], [112, 17, 1, 1, 0.5], [121, 21, 1.2, 1.3, 0.1], [133, 18, 1.1, 1.1, -0.2], [146, 16.5, 1.05, 1, -0.5], [158, 20, 1.2, 1.3, 0.2], [170, 17, 1.1, 1.1, 0.3], [188, 16, 1, 0.9, -0.3], [222, 17.5, 1.1, 1, 0.4], [262, 18, 1.1, 1, -0.3], [312, 17, 1, 1, 0.3], [345, 19, 1.2, 1.1, -0.4], [240, 20, 1.15, 1.2, -0.2], [252, 16.5, 1, 1, 0.3], [284, 19.5, 1.2, 1.2, 0.2], [298, 22, 1.25, 1.4, -0.3], [328, 16.5, 1, 1, 0.1]], lamps = [], slope = d => 0.02 + Math.max(0, d - 15) ** 2 / (d - 11) * 0.42;
  const warm = (x, z) => { let w = 0; for (const q of lamps) w += q[3] * 0.03 / (0.6 + (x - q[0]) ** 2 + (z - q[2]) ** 2); return Math.min(1, Math.sqrt(w)); };
  { const at = [], uv = [], ink = [], idx = []; for (const [deg, far, size, bright, turn] of CAMP) {
      const up = slope(far), a = deg * Math.PI / 180, x = far * Math.cos(a), z = -far * Math.sin(a), f = Math.atan2(-x, -z) + turn, c = Math.cos(f), s = Math.sin(f), w = 1.35 * size, h = 1.95 * size, d = 2.6 * size, one = (deg * 0.61803) % 1, put = (pts, uvs, front) => { const o = at.length / 3; for (const [px, py, pz] of pts) at.push(x + px * c + pz * s, py + up, z - px * s + pz * c); for (const q of uvs) { uv.push(...q); ink.push(bright, front, one, 1); } idx.push(o, o + 1, o + 2); if (pts.length > 3) idx.push(o, o + 2, o + 3); };
      put([[-w, -0.1, 0], [w, -0.1, 0], [0, h, 0]], [[0, 0], [1, 0], [0.5, 1]], 1); for (const k of [-1, 1]) put([[k * w, -0.1, 0], [k * w, -0.1, -d], [0, h, -d], [0, h, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]], 0); lamps.push([x + 0.3 * s, 0.7 * size + up, z + 0.3 * c, 20 * bright, 7.6 * bright, 1.9 * bright]);
    }
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('ink', new THREE.Float32BufferAttribute(ink, 4)); g.setIndex(idx); add(g, mat(26, {}, BOTH));
    const n = 200, m = 34, p = [], light = [], tri = [], shape = keep(new THREE.BufferGeometry()); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const d = 10.9 + 18.5 * (j / m) ** 1.3, b = i / n * 2 * Math.PI, x = d * Math.cos(b), z = -d * Math.sin(b), y = slope(d) - (j ? 0 : 0.1); p.push(x, y, z); const w = warm(x, z); light.push(w, w * 0.66, w * 0.34, 1); if (i < n && j < m) { const k = j * (n + 1) + i; tri.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); } }
    shape.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); shape.setAttribute('ink', new THREE.Float32BufferAttribute(light, 4)); shape.setIndex(tri); ground.add(add(shape, mat(27, {}, BOTH))); }
  // grass: on nobody's path, not in the puddles, not where something stands. How high the ground is comes from its own shape
  {
    const g = R.parts.find(p => p.name === 'ground').shape.attributes.position, { low, span } = boxOf(R.parts.find(p => p.name === 'ground')), cell = new Map(), key = (x, z) => Math.round(x * 5) * 1000 + Math.round(z * 5);
    for (let i = 0; i < g.count; i++) { const x = low.value.x + g.getX(i) * span.value.x, y = low.value.y + g.getY(i) * span.value.y, z = low.value.z + g.getZ(i) * span.value.z, k = key(x, z); if (!cell.has(k) || cell.get(k) > y) cell.set(k, y); }
    let seed = 7; const dice = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, W = R.walk, stands = (x, z) => W.round.some(([a, b, q]) => Math.hypot(x - a, -z - b) < q * 0.9) || W.turned.some(([a, b, t, w, d]) => { const c = Math.cos(t), s = Math.sin(t), u = (x - a) * c + (-z - b) * s, v = (-z - b) * c - (x - a) * s; return Math.abs(u) < w && Math.abs(v) < d; });
    const root = [], ink = []; for (let i = 0; i < 22000 && root.length < 4 * 34000; i++) {
      const r = 2.4 + 16 * dice() ** 0.6, a = dice() * 6.2832, x = r * Math.cos(a), z = r * Math.sin(a), out = r > 11.4, y = out ? Math.max(slope(r) + 0.02, cell.get(key(x, z)) ?? 0, 0.031) : cell.get(key(x, z)); if (y === undefined || y < 0.03 || stands(x, z) || (out && dice() > 0.45 + 0.5 * warm(x, z))) continue; const glow = out ? warm(x, z) : 0;
      const near = W.turned.some(([p, q, , w, d]) => Math.hypot(x - p, -z - q) < Math.hypot(w, d) + 0.35), patch = 0.5 + 0.5 * Math.sin(x * 1.3 + Math.sin(z * 0.9) * 2) * Math.sin(z * 1.1 + 1); if (dice() > (near ? 0.5 : 0.03) + Math.max(0, (r - 4) / 6) * (0.2 + patch)) continue;
      const n = 5 + Math.floor(dice() * 9), tall = (0.15 + 0.24 * dice()) * (0.75 + Math.min(1, Math.max(0, r - 5) / 5)), dry = dice(); for (let k = 0; k < n; k++) { const b = dice() * 6.2832, d = 0.11 * Math.sqrt(dice()); root.push(x + d * Math.cos(b), y - 0.01, z + d * Math.sin(b), tall * (0.55 + 0.7 * dice())); ink.push(dice(), 0.25 + dice(), dice(), dry + 2 * Math.round(glow * 20)); }
    }
    const shape = keep(new THREE.InstancedBufferGeometry()); shape.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 0.4, 0, 1, 0.4, 0, -1, 0.75, 0, 1, 0.75, 0, 0, 1, 0], 3)); shape.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]); shape.setAttribute('root', new THREE.InstancedBufferAttribute(new Float32Array(root), 4)); shape.setAttribute('ink', new THREE.InstancedBufferAttribute(new Float32Array(ink), 4)); shape.instanceCount = root.length / 4;
    C.wind.value = calm ? 0 : 1; ground.add(add(shape, mat(25, { map: { value: maps.ground }, top: { value: 0.5 / R.wide }, loud: { value: R.tops.ground } }, BOTH)));
  }
  R.hangs.forEach((h, i) => C.hangs.value[i].set(...h));
  const list = [[0, 0.75, 0, 95, 36, 10], [0, 1, 99, 9, 4.4, 1.5], [0, 1, 99, 8, 3.6, 1.2], ...lamps, ...R.glows.filter(g => Math.hypot(g[0], g[2]) > 0.3).map(g => { const k = Math.min(1, 14 / g[3]); return [g[0], g[1], g[2], g[3] * k, g[4] * k, g[5] * k]; })      // a strong lamp behind pierced brass or cloth doesn't fog up its own stall
      .sort((a, b) => b[3] - a[3])].slice(0, GLOWS), v3 = (a, k = 0) => new THREE.Vector3(a[k], a[k + 1], a[k + 2]), blank = () => new THREE.Vector3();
  const u = { ...C, room: { value: null }, deep: { value: null }, back: { value: new THREE.Matrix4() }, many: { value: list.length }, glows: { value: Array.from({ length: GLOWS }, (_, i) => list[i] ? v3(list[i]) : blank()) }, glowc: { value: Array.from({ length: GLOWS }, (_, i) => list[i] ? v3(list[i], 3) : blank()) } }, air = quad(FOG, u);
  let t = 0, glow = 1;
  return {
    ground, uniforms: u,
    move(dt, cam) {
      t += dt; const want = calm ? 1 : 1 + 0.1 * Math.sin(t * 7.3) * Math.sin(t * 2.1 + 1) + 0.09 * Math.sin(t * 12.7 + 2 * Math.sin(t * 1.3)) + 0.07 * Math.sin(t * 3.1); glow += (want - glow) * (1 - Math.exp(-dt * 14)); C.flick.value = glow;
      const x = cam.position.x, z = cam.position.z, d = Math.hypot(x, z) || 1; C.toward.value.set(x / d, z / d); sky.position.set(x, 0, z);
      // two people with a lantern each, going about between those tents: only the light is ever seen
      for (const [i, pace, r0, from] of [[1, 0.021, 14.2, 1.2], [2, -0.016, 16.4, 2.6]]) { const a = from + (calm ? 0 : t * pace + 0.12 * Math.sin(t * 0.11 + i)), r = r0 + 1.1 * Math.sin(t * 0.07 + i * 2), p = u.glows.value[i]; p.set(r * Math.cos(a), 0.85 + (calm ? 0 : 0.035 * Math.sin(t * 5.2 + i)), -r * Math.sin(a)); }
      // a breath of wind that wanders through: every lantern has the pace of its own length
      if (!calm) R.hangs.forEach(([hx, , hz, long], i) => { const w = Math.sqrt(9.8 / Math.max(0.12, long)) * 0.8, gust = 0.5 + 0.5 * Math.sin(t * 0.23 + hx * 0.35); C.sway.value[i].set(Math.sin(t * w + i * 1.7) * 0.035 * gust + 0.012 * Math.sin(t * 0.4 + i), Math.sin(t * w * 0.94 + i * 2.9) * 0.045 * gust); });
    },
    mist(renderer, from, cam, flat) { u.room.value = from.texture; u.deep.value = from.depthTexture; u.back.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); renderer.render(air, flat); },
  };
}
