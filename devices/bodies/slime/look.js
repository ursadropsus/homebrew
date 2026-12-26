// SLIME, drawn live (critter-worker.js): a lump of goo on the dish under the bell. Ray-marched: the goo is a soft shape you see into
// (the thicker, the deeper its colour), lit from inside when it eats, with bubbles that rise through it, two eyes and a mouth that
// makes the vowel it sings. Its squash is the worklet's spring, so it moves exactly as it sounds.
//   k: 0 squash (-1 tall .. 1 wide), 1 how far it leans over (- left, + right), 2 a hit (1, falls), 3 the vowel (0 u, 1 o, 2 a, 3 e, 4 i), 4 size, 5 goo,
//      6 eyes shut (0..1), 7 where it looks (-1..1), 8 colour (0..1), 9 seconds since the hit, 10 how loud it is, 11 a second lump (0..1),
//      f: 0 the sugar's colour, how much of it; 1 moon, iron, pink, mouth wide open; 2 the cube it swallowed, seconds since; 3 little ones, how high each hops; 4 burnt, sea, violet, steppe (sugars.js)
//      12 shivering, 13 how excited (blush), 14 turned to jelly, 15 eyes wide open (all 0..1; devices/tickle.js)
export const frag = `
const vec3 C = vec3(147., -207.5, -106.);
float R, RY, RX, SQ;
vec3 goo;

float ellipsoid(vec3 p, vec3 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / b; }
float smax(float a, float b, float r) { return -smin(-a, -b, r); }
// the eyes and the mouth: where they sit on the front of the lump
vec3 onFront(vec3 d) { return C + vec3(0, RY * .62, 0) + normalize(d) * vec3(RX, RY, RX) * .97; }
vec3 eye(float s) { return onFront(vec3(s * .34 + k[7] * .12, .3, .88)); }
// it leans from the foot up: undone here, so its shape and face are worked out upright
vec3 upright(vec3 p) { float h = clamp((p.y - C.y) / (RY * 1.6), 0., 1.3); p.x -= k[1] * RX * h * h; return p; }
// the little ones (plain sugar) sit on its head and hop when they say it again
float small(int i) { return R * (i == 0 ? .21 : i == 1 ? .17 : .14) * f[3].x; }
float hop(int i) { return i == 0 ? f[3].y : i == 1 ? f[3].z : f[3].w; }
vec3 kid(int i) { return C + vec3(0, RY * .62, 0) + normalize(i == 0 ? vec3(-.62, .9, .3) : i == 1 ? vec3(.6, .95, .3) : vec3(.02, 1., .15)) * vec3(RX, RY, RX) + vec3(0, small(i) * (.6 + 1.8 * hop(i)), 0); }
float kids(vec3 p) {
  float d = 1e9; if (f[3].x < .02) return d;
  p = upright(p);
  for (int i = 0; i < 3; i++) { float r = small(i), h = hop(i); d = min(d, ellipsoid(p - kid(i), vec3(r * (1.05 - .2 * h), r * (.85 + .3 * h), r))); }
  return d;
}
float lump(vec3 p) {
  float little = kids(p);
  p = upright(p);
  vec3 q = p - C - vec3(0, RY * .62, 0);
  float a = atan(q.z, q.x), r = length(q.xz);
  float wave = sin(a * 3. + t * 1.7 + seed * 6.) * .022 + sin(a * 5. - t * 1.1 + seed) * .012 + sin(q.y * .09 + t * 2.3) * .01;
  wave += k[2] * .09 * sin(r * .16 - k[9] * 34.) * exp(-k[9] * 2.5);              // a hit runs out from the middle as a ring
  wave += k[12] * (.016 * sin(q.y * .34 - t * 34.) + .01 * sin(a * 9. + t * 41.));            // a shiver runs up it
  wave += k[14] * (.075 * sin(a * 2. + t * 9.) * sin(q.y * .07 - t * 7.) + .05 * sin(q.y * .13 + a - t * 12.));     // jelly
  wave += f[4].z * .035 * sin((q.y / RY) * 17.) * smoothstep(.95, .5, q.y / RY);      // violet: the folds of an accordion
  wave += f[4].y * .05 * sin(q.x * .06 - t * 2.2) * sin(q.z * .05 + t * 1.3);              // sea: a swell runs through it
  float d = ellipsoid(q, vec3(RX, RY, RX) * (1. + wave));
  // a second, smaller lump that wanders round it and melts into it
  float o = t * .23 + seed * 9.;
  vec3 s = C + vec3(cos(o) * RX * 1.05, R * .22, sin(o) * RX * .7);
  d = smin(d, length(p - s) - R * .3 * k[11], R * .38);
  return min(little, smax(d, C.y - p.y, 5.));                                                  // it sits on the dish: flat underneath
}
float face(vec3 p, out float which) {
  p = upright(p);
  float sh = mix(1., .08, k[6]);                                                  // shut eyes are thin lines
  vec3 er = vec3(R * .14, R * .17 * sh, R * .1) * (1. + .4 * k[15]);
  float e = min(ellipsoid(p - eye(-1.), er), ellipsoid(p - eye(1.), er));
  // the mouth: its width and height follow the vowel (u small and round, a open, e and i wide and flat)
  float v = k[3], open = (.35 + .65 * clamp(k[10] * 2., 0., 1.)) * (1. - k[6] * .8 * (1. - k[14])) * (1. + .5 * k[14]); open = mix(open, 1., f[1].w);
  vec2 m = mix(mix(mix(vec2(.05, .05), vec2(.08, .09), clamp(v, 0., 1.)), vec2(.13, .1), clamp(v - 1., 0., 1.)), mix(vec2(.15, .05), vec2(.14, .025), clamp(v - 3., 0., 1.)), clamp(v - 2., 0., 1.)) * (1. + vec2(.75, 1.5) * f[1].w);
  float mo = ellipsoid(p - onFront(vec3(k[7] * .08, .1, .99)), vec3(m.x * R, m.y * R * open + .6, R * .06));
  which = e < mo ? 1. : 2.;
  return min(e, mo);
}
float map(vec3 p) { float w; return min(lump(p), face(p, w)); }
vec3 normal(vec3 p) { vec2 e = vec2(1.2, 0); return normalize(vec3(lump(p + e.xyy) - lump(p - e.xyy), lump(p + e.yxy) - lump(p - e.yxy), lump(p + e.yyx) - lump(p - e.yyx))); }
vec3 hue(float h) { return clamp(abs(fract(h + vec3(0, 2, 1) / 3.) * 6. - 3.) - 1., 0., 1.); }

void main() {
  R = mix(46., 68., k[4]); SQ = k[0];
  RX = R * (1. + .25 * SQ); RY = R * .86 * (1. - .35 * SQ);
  // its colour: lime by default; others come with the seed
  goo = mix(vec3(.45, .86, .18), hue(k[8]) * vec3(.9, .95, .8) + .1, step(.001, k[8]) * .85);
  goo = mix(goo, f[0].rgb, f[0].a * .88);
  vec3 rd = look(), ro = front() - rd * 160.;
  float px = rect.z / res.x, d = 1e9, near = 1e9, s = 0., end = 0.;
  // march only where the slime can be: inside a ball round it (the second lump included)
  vec3 bc = C + vec3(0, RY * .62, 0) - ro; float br = max(RX, RY) * 1.45 + R * (.4 + .35 * f[3].x) + abs(k[1]) * RX, bb = dot(bc, rd), bh = bb * bb - dot(bc, bc) + br * br;
  if (bh > 0.) { s = max(bb - sqrt(bh), 0.); end = bb + sqrt(bh); }
  for (int i = 0; i < 96; i++) { if (s > end) break; vec3 p = ro + rd * s; d = map(p); near = min(near, d); if (d < .02) break; s += d * .8; }
  if (d < 1.) for (int i = 0; i < 3; i++) { d = map(ro + rd * s); s += d; }       // settle onto the surface: stopping short leaves rings
  vec3 p = ro + rd * s;
  float cover = clamp(.5 - near / px, 0., 1.);
  cover = mix(cover, min(1., cover * 2.), f[0].a);                               // plain it lets half of what is behind it through; sugar makes it denser
  // what lies below on the dish: its shadow, and green light that comes through it
  float floorAt = (C.y - ro.y) / rd.y; vec3 fp = ro + rd * floorAt;
  vec2 off = fp.xz - (C.xz + vec2(RX * .3, -RX * .25));
  float shade = exp(-pow(max(length((fp.xz - C.xz) / vec2(RX, RX * .8)) - .55, 0.) * 2.2, 2.)) * on;
  float caustic = exp(-dot(off, off) / (RX * RX * .5)) * (.15 + .5 * awake + .6 * hit) * on;
  vec4 under = vec4(goo * caustic * .5, shade * .35);
  if (d > 1. && cover <= 0.) { o = under; return; }
  float which; float fd = face(p, which); bool isFace = fd < lump(p) + .05 && d < 1.;
  vec3 n = normal(p), v = -rd, col;
  float fres = pow(1. - max(dot(n, v), 0.), 4.);
  if (isFace) {
    // eyes: black glass with the room in them; the mouth: dark inside
    vec3 up = upright(p), en = normalize(which < 1.5 ? up - eye(up.x < C.x ? -1. : 1.) : n);
    col = which < 1.5 ? vec3(.012, .015, .01) + room(reflect(rd, en)) * .55 + vec3(1) * 2.5 * pow(max(dot(reflect(rd, en), KEY), 0.), 40.) : goo * .07 + vec3(.06, .01, .015);
  } else {
    // how thick the goo is along this ray: its colour gets deeper
    // (worked out on the plain ellipsoid: smooth, where stepping through it would leave rings)
    vec3 er = vec3(RX, RY, RX), qo = (upright(p) - C - vec3(0, RY * .62, 0)) / er, qd = rd / er;
    float qa = dot(qd, qd), qb = dot(qo, qd), qc = dot(qo, qo) - 1., qh = max(qb * qb - qa * qc, 0.);
    float thick = max((-qb + sqrt(qh)) / qa, 0.);
    float through = exp(-thick * .009);
    vec3 deep = goo * goo * .55, lit = goo * 1.7;
    float wrap = (dot(n, KEY) + .9) / 1.9, back = pow(max(dot(rd, KEY), 0.), 2.) * .0 + pow(clamp(1. - wrap, 0., 1.), 2.) * .35;
    col = mix(deep, lit, through) * (.45 + .7 * wrap) + goo * back + goo * .12;               // light scattered inside: it never goes dark
    // bubbles rising inside: rings of light where the ray passes through one
    for (int b = 0; b < 5; b++) {
      float fb = float(b), h = fract(t * (.04 + .02 * hash(vec2(fb, seed))) + hash(vec2(seed, fb)));
      vec3 c = C + vec3((hash(vec2(fb, 3.)) - .5) * RX, RY * (.15 + 1.4 * h), (hash(vec2(fb, 7.)) - .5) * RX * .6 + RX * .2);
      float r = R * (.05 + .06 * hash(vec2(fb, 11.))) * (1. + 1.3 * f[4].x), dl = length(cross(c - p, rd));
      if (lump(c) < -r) col += goo * .6 * smoothstep(r * .55, r, dl) * step(dl, r) + vec3(1) * .5 * smoothstep(r * .5, 0., length(cross(c + vec3(-r, r, 0) * .35 - p, rd)));
    }
    // a sugar cube on its way down, smaller and smaller, and its colour that spreads from there
    if (f[2].w < 5.) {
      float a = f[2].w, sunk = smoothstep(0., 1.4, a); vec3 c = C + vec3(k[1] * RX * .4, RY * mix(1.05, .5, sunk), RX * mix(.75, .1, sunk)), q = cross(c - p, rd);
      float cs = cos(a * 1.7), sn = sin(a * 1.7), big = R * .17 * (1. - smoothstep(.8, 5., a)); vec2 e = mat2(cs, sn, -sn, cs) * vec2(dot(q, vec3(0, 1, 0)), dot(q, vec3(1, 0, 0)));
      float inside = smoothstep(big + 1.5, big - 1.5, max(abs(e.x), abs(e.y))) * step(.5, big);
      col = mix(col, (f[2].rgb * .8 + .35) * (.75 + .25 * sign(e.x)), inside * .75); col += f[2].rgb * .7 * exp(-dot(q, q) / (R * R * (.05 + .25 * a))) * exp(-a * .7);
    }
    // moon: stars in it; iron: it shines like metal; pink: sugar crystals
    if (f[1].x > .01 || f[1].z > .01) { vec3 g = (upright(p) - C) * .16; float tw = hash3(floor(g)); vec3 h = fract(g) - .5; col += (vec3(.8, .9, 1.) * f[1].x + vec3(1., .85, .93) * f[1].z * .7) * step(.86, tw) * exp(-dot(h, h) * 22.) * (.6 + .6 * sin(t * (1. + tw * 3.) + tw * 50.)) * on; }
    if (f[1].y > .01) col = mix(col, goo * .5 + room(reflect(rd, n)) * 1.5, f[1].y * .55);
    // sea: the light nets of shallow water
    if (f[4].y > .01) { vec3 w = p * .05; float a = sin(w.x * 2.1 + t * .9 + 1.7 * sin(w.y * 1.6 + t * .7)), b = sin(w.y * 2.4 - t * .8 + 1.7 * sin(w.x * 1.5 - t * .5)); col += vec3(.75, 1., .95) * f[4].y * .45 * pow(1. - .5 * abs(a + b), 5.) * (.4 + .6 * max(n.y, 0.)); }
    // the little ones' eyes
    if (f[3].x > .3) { vec3 u = upright(p); for (int i = 0; i < 3; i++) { float r = small(i); vec3 m = u - kid(i); if (length(m) < r * 1.5) for (float e = -1.; e < 2.; e += 2.) col = mix(col, vec3(.01), smoothstep(r * .22, r * .14, length(m.xy - vec2(e * .34 - .06 + k[7] * .12, .12) * r)) * step(0., m.z)); } }
    // fed, it glows from inside; a hit lights it up
    col += goo * (.18 * awake + .55 * hit * on) * through;
    // tickled, it blushes under its eyes; at the very top it glows
    vec3 u = upright(p), c1 = onFront(vec3(-.52 + k[7] * .1, .12, .8)), c2 = onFront(vec3(.52 + k[7] * .1, .12, .8));
    float blush = exp(-dot(u - c1, u - c1) / (R * R * .045)) + exp(-dot(u - c2, u - c2) / (R * R * .045));
    col = mix(col, vec3(1.9, .3, .42), clamp(blush * k[13] * 1.1, 0., .88)) + goo * .4 * k[14] * on * through;
    // lower down and round the edges it is deeper; wet: a sharp highlight from the soft box and a broad sheen
    col *= mix(.62, 1.08, smoothstep(C.y, C.y + RY * 1.4, p.y)) * (1. - .35 * fres);
    vec3 hv = normalize(KEY - rd);
    col += room(reflect(rd, n)) * (.03 + .7 * fres) + vec3(1, .98, .92) * (pow(max(dot(n, hv), 0.), 36.) * 1.4 + pow(max(dot(n, hv), 0.), 8.) * .16);
  }
  col *= mix(.55, 1., on);
  o = vec4(develop(col) * cover, cover) + under * (1. - cover);
}`;
