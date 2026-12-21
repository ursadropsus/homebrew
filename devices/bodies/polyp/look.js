// POLYP, drawn live (critter-worker.js): a fleshy lump on the floor of a specimen tube, with a mouth on a stalk for each voice it
// can sing with. Ray-marched: wet skin with veins, light coming through where it is thin, a slow wave climbing up it as it breathes.
// A mouth that sings opens, rises and glows warm inside. All of it sits in amber fluid with specks drifting through.
//   k: 0..3 how far each mouth is open, 4 how many mouths, 5 the fluid's top (y up), 6 the floor (y up), 7 middle x, 8 middle z,
//      9 the tube's inside radius, 10 its heartbeat (0..1, a pulse)
export const frag = `
vec3 C; float FLOOR, TOP, RT;
vec3 tip[4]; vec3 dir[4]; float rb[4];

float capsule(vec3 p, vec3 a, vec3 b, float r0, float r1) {
  vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return length(pa - ba * h) - mix(r0, r1, h);
}
void stalks() {
  for (int i = 0; i < 4; i++) {
    float fi = float(i), a = fi * 2.17 + seed * 3. + .4, open = k[i];
    float lean = .38 + .14 * sin(fi * 1.7 + seed) + .05 * sin(t * .7 + fi * 2.);
    a += .18 * sin(t * .43 + fi * 1.3);
    float len = 46. + 10. * sin(fi * 3.1 + seed * 2.) + 12. * open;
    dir[i] = normalize(vec3(cos(a) * sin(lean), cos(lean), sin(a) * sin(lean) * .8));
    tip[i] = C + vec3(0, 26. + 6. * k[10], 0) + dir[i] * len;
    rb[i] = 8.5 + 1.5 * open;
  }
}
// the body: a lump and its stalks, flesh breathing in a slow wave up from the floor
float flesh(vec3 p, out float mouth) {
  float wave = sin((p.y - FLOOR) * .16 - t * (1.6 + 2. * awake)) * (.8 + .6 * awake);
  vec3 q = p - C; q.y -= 14.;
  float d = max(-(p.y - FLOOR), length(q / vec3(30., 20., 26.)) * 22. - 22. - wave - 1.5 * k[10]);
  mouth = 1e9;
  int n = int(k[4]);
  for (int i = 0; i < 4; i++) {
    if (i >= n) break;
    vec3 a = C + vec3(0, 18, 0), m = mix(a, tip[i], .55) + vec3(0, 6, 0);
    float s = min(capsule(p, a, m, 9., 7.), capsule(p, m, tip[i], 7., 5.5)) - wave * .5;
    s = smin(s, length(p - tip[i]) - rb[i], 5.);
    // the mouth: a hole at the end of the stalk, as wide as it is open
    float hole = length(p - tip[i] - dir[i] * rb[i] * .95) - (1.2 + 6.5 * k[i]);
    if (-hole > s) mouth = min(mouth, -hole);
    s = max(s, -hole);
    d = smin(d, s, 7.);
  }
  return d;
}
float map(vec3 p) { float m; return flesh(p, m); }
vec3 normal(vec3 p) { vec2 e = vec2(.5, 0); return normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx))); }

void main() {
  C = vec3(k[7], k[6], k[8]); FLOOR = k[6]; TOP = k[5]; RT = k[9];
  stalks();
  vec3 rd = look(), ro = front() - rd * 160.;
  float px = rect.z / res.x;
  // the fluid: where this ray is inside the tube and below the surface
  vec2 oc = ro.xz - C.xz, dx = rd.xz; float qa = dot(dx, dx), qb = dot(oc, dx), qc = dot(oc, oc) - RT * RT, h = qb * qb - qa * qc;
  float s0 = 0., s1 = -1.;
  if (h > 0.) { s0 = (-qb - sqrt(h)) / qa; s1 = (-qb + sqrt(h)) / qa;
    float sy0 = (TOP - ro.y) / rd.y, sy1 = (FLOOR - ro.y) / rd.y; s0 = max(s0, min(sy0, sy1)); s1 = min(s1, max(sy0, sy1)); }
  float inFluid = max(0., s1 - s0);
  // march the creature, only where the fluid is
  float s = max(s0, 0.), d = 1e9, near = 1e9;
  if (inFluid > 0.) for (int i = 0; i < 80; i++) { d = map(ro + rd * s); near = min(near, d); if (d < .12 || s > s1) break; s += d * .8; }
  bool hit = inFluid > 0. && d < .12 && s < s1;
  float cover = hit ? 1. : clamp(.5 - near / px, 0., 1.) * step(0., inFluid);
  vec3 amber = vec3(.93, .58, .2), col = vec3(0);
  float fluidA = clamp(inFluid * .0042, 0., .55);
  if (hit || cover > 0.) {
    vec3 p = ro + rd * s, n = normal(p), v = -rd; float mouth;
    flesh(p, mouth);
    // veins: dark lines in the skin, and the flesh itself a little mottled
    float vn = abs(noise(p * .09 + seed) - .5) + abs(noise(p * .21 + 3.) - .5) * .5, vein = smoothstep(.07, 0., vn);
    vec3 skin = mix(vec3(.93, .55, .56), vec3(.98, .72, .66), noise(p * .05));
    skin = mix(skin, vec3(.45, .13, .3), vein * .7);
    float diff = max(dot(n, KEY), 0.), wrap = (dot(n, KEY) + .5) / 1.5;
    float thin = pow(1. - max(dot(n, v), 0.), 2.);
    col = skin * (.15 + .7 * wrap) + vec3(1., .25, .15) * thin * (.35 + .3 * awake);            // light through the thin edges
    col += room(reflect(rd, n)) * (.05 + .8 * pow(1. - max(dot(n, v), 0.), 5.)) + vec3(1) * pow(max(dot(reflect(rd, n), KEY), 0.), 90.) * 1.6;
    // inside a singing mouth: dark, and warm light deep in it
    for (int i = 0; i < 4; i++) {
      if (i >= int(k[4])) break;
      float din = length(p - tip[i] - dir[i] * rb[i] * .5);
      float inside = smoothstep(rb[i] * 1.05, rb[i] * .55, din) * smoothstep(-.2, .3, dot(normalize(p - tip[i]), dir[i]) - .35);
      col = mix(col, vec3(.12, .015, .02) + vec3(1., .45, .12) * k[i] * 1.3 * (.6 + .4 * sin(t * 9. + float(i))), inside * (.25 + .75 * k[i]));
    }
    col *= mix(.5, 1., on);
    col = mix(col, col * amber * 1.25, .35);                                    // seen through the fluid
  }
  // specks drifting in the fluid
  float specks = 0.;
  if (inFluid > 0.) for (int j = 0; j < 4; j++) {
    float rise = t * (2. + float(j));
    vec3 p = ro + rd * mix(s0, s1, (float(j) + .5) / 4.); p.y += rise;               // the specks rise slowly: look where they were
    vec3 g = floor(p / 9.), c = (g + .5 + (vec3(hash3(g), hash3(g + 5.), hash3(g + 9.)) - .5) * .8) * 9.;
    c.y -= rise;
    specks += step(.82, hash3(g + 17.)) * smoothstep(1.4, .3, length(cross(c - ro, rd)));
  }
  vec3 fluid = amber * (.55 + .45 * awake) * .9 + amber * specks * .6 + vec3(1, .6, .25) * .25 * k[10];
  vec3 c = develop(col);
  float a = max(cover, fluidA);
  vec3 outc = c * cover + develop(fluid) * fluidA * (1. - cover);
  o = vec4(outc, a);
}`;
