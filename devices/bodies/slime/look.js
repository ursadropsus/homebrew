// SLIME, drawn live (critter-worker.js): a lump of goo on the dish under the bell. Ray-marched: the goo is a soft shape you see into
// (the thicker, the deeper its colour), lit from inside when it eats, with bubbles that rise through it, two eyes and a mouth that
// makes the vowel it sings. Its squash is the worklet's spring, so it moves exactly as it sounds.
//   k: 0 squash (-1 tall .. 1 wide), 1 how fast it moves, 2 a hit (1, falls), 3 the vowel (0 u, 1 o, 2 a, 3 e, 4 i), 4 size, 5 goo,
//      6 eyes shut (0..1), 7 where it looks (-1..1), 8 colour (0..1), 9 seconds since the hit, 10 how loud it is, 11 a second lump (0..1)
export const frag = `
const vec3 C = vec3(147., -207.5, -106.);
float R, RY, RX, SQ;
vec3 goo;

float ellipsoid(vec3 p, vec3 r) { float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / b; }
float smax(float a, float b, float r) { return -smin(-a, -b, r); }
// the eyes and the mouth: where they sit on the front of the lump
vec3 onFront(vec3 d) { return C + vec3(0, RY * .8, 0) + normalize(d) * vec3(RX, RY, RX) * .96; }
vec3 eye(float s) { return onFront(vec3(s * .36 + k[7] * .1, .38, .84)); }
float lump(vec3 p) {
  vec3 q = p - C - vec3(0, RY * .8, 0);
  float a = atan(q.z, q.x), r = length(q.xz);
  float wave = sin(a * 3. + t * 1.7 + seed * 6.) * .035 + sin(a * 5. - t * 1.1 + seed) * .02 + sin(q.y * .09 + t * 2.3) * .015;
  wave += k[2] * .09 * sin(r * .16 - k[9] * 34.) * exp(-k[9] * 2.5);              // a hit runs out from the middle as a ring
  float d = ellipsoid(q, vec3(RX, RY, RX) * (1. + wave));
  // a second, smaller lump that wanders round it and melts into it
  float o = t * .23 + seed * 9.;
  vec3 s = C + vec3(cos(o) * RX * 1.05, R * .22, sin(o) * RX * .7);
  d = smin(d, length(p - s) - R * .3 * k[11], R * .38);
  return smax(d, C.y - p.y, 5.);                                                  // it sits on the dish: flat underneath
}
float face(vec3 p, out float which) {
  float sh = mix(1., .08, k[6]);                                                  // shut eyes are thin lines
  vec3 er = vec3(R * .11, R * .13 * sh, R * .09);
  float e = min(ellipsoid(p - eye(-1.), er), ellipsoid(p - eye(1.), er));
  // the mouth: its width and height follow the vowel (u small and round, a open, e and i wide and flat)
  float v = k[3], open = (.35 + .65 * clamp(k[10] * 2., 0., 1.)) * (1. - k[6] * .8);
  vec2 m = mix(mix(mix(vec2(.05, .05), vec2(.08, .09), clamp(v, 0., 1.)), vec2(.13, .1), clamp(v - 1., 0., 1.)), mix(vec2(.15, .05), vec2(.14, .025), clamp(v - 3., 0., 1.)), clamp(v - 2., 0., 1.));
  float mo = ellipsoid(p - onFront(vec3(k[7] * .08, .1, .99)), vec3(m.x * R, m.y * R * open + .6, R * .06));
  which = e < mo ? 1. : 2.;
  return min(e, mo);
}
float map(vec3 p) { float w; return min(lump(p), face(p, w)); }
vec3 normal(vec3 p) { vec2 e = vec2(.6, 0); return normalize(vec3(lump(p + e.xyy) - lump(p - e.xyy), lump(p + e.yxy) - lump(p - e.yxy), lump(p + e.yyx) - lump(p - e.yyx))); }
vec3 hue(float h) { return clamp(abs(fract(h + vec3(0, 2, 1) / 3.) * 6. - 3.) - 1., 0., 1.); }

void main() {
  R = mix(38., 62., k[4]); SQ = k[0];
  RX = R * (1. + .28 * SQ); RY = R * .62 * (1. - .4 * SQ);
  // its colour: lime by default; others come with the seed
  goo = mix(vec3(.45, .86, .18), hue(k[8]) * vec3(.9, .95, .8) + .1, step(.001, k[8]) * .85);
  vec3 rd = look(), ro = front() - rd * 160.;
  float px = rect.z / res.x, d = 1e9, near = 1e9, s = 0.;
  for (int i = 0; i < 90; i++) { vec3 p = ro + rd * s; d = map(p); near = min(near, d); if (d < .15 || s > 560.) break; s += d * .85; }
  vec3 p = ro + rd * s;
  float cover = clamp(.5 - near / px, 0., 1.);
  // what lies below on the dish: its shadow, and green light that comes through it
  float floorAt = (C.y - ro.y) / rd.y; vec3 fp = ro + rd * floorAt;
  vec2 off = fp.xz - (C.xz + vec2(RX * .3, -RX * .25));
  float shade = exp(-pow(max(length((fp.xz - C.xz) / vec2(RX, RX * .8)) - .55, 0.) * 2.2, 2.)) * on;
  float caustic = exp(-dot(off, off) / (RX * RX * .5)) * (.15 + .5 * awake + .6 * hit) * on;
  vec4 under = vec4(goo * caustic * .5, shade * .35);
  if (d > 1. && cover <= 0.) { o = under; return; }
  float which; float f = face(p, which); bool isFace = f < lump(p) + .05 && d < 1.;
  vec3 n = normal(p), v = -rd, col;
  float fres = pow(1. - max(dot(n, v), 0.), 4.);
  if (isFace) {
    // eyes: black glass with the room in them; the mouth: dark inside
    vec3 en = normalize(p - (which < 1.5 ? eye(p.x < C.x ? -1. : 1.) : p - n));
    col = which < 1.5 ? vec3(.012, .015, .01) + room(reflect(rd, en)) * .55 : goo * .07 + vec3(.06, .01, .015);
  } else {
    // how thick the goo is along this ray: its colour gets deeper
    float thick = 0.; vec3 q = p + rd * 1.5;
    for (int i = 0; i < 10; i++) { float l = lump(q); if (l > 0.) break; thick += 7.; q += rd * 7.; }
    float through = exp(-thick * .022);
    vec3 deep = goo * goo * .22, lit = goo * 1.25;
    float wrap = (dot(n, KEY) + .7) / 1.7, back = pow(max(dot(rd, KEY), 0.), 2.) * .0 + pow(clamp(1. - wrap, 0., 1.), 2.) * .35;
    col = mix(deep, lit, through) * (.35 + .75 * wrap) + goo * back;
    // bubbles rising inside: rings of light where the ray passes through one
    for (int b = 0; b < 5; b++) {
      float fb = float(b), h = fract(t * (.04 + .02 * hash(vec2(fb, seed))) + hash(vec2(seed, fb)));
      vec3 c = C + vec3((hash(vec2(fb, 3.)) - .5) * RX, RY * (.15 + 1.4 * h), (hash(vec2(fb, 7.)) - .5) * RX * .6 + RX * .2);
      float r = R * (.05 + .06 * hash(vec2(fb, 11.))), dl = length(cross(c - p, rd));
      if (lump(c) < -r) col += goo * .6 * smoothstep(r * .55, r, dl) * step(dl, r) + vec3(1) * .5 * smoothstep(r * .5, 0., length(cross(c + vec3(-r, r, 0) * .35 - p, rd)));
    }
    // fed, it glows from inside; a hit lights it up
    col += goo * (.18 * awake + .55 * hit * on) * through;
    col += room(reflect(rd, n)) * (.03 + .9 * fres);
  }
  col *= mix(.55, 1., on);
  o = vec4(develop(col) * cover, cover) + under * (1. - cover);
}`;
