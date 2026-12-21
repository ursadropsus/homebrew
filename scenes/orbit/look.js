// ORBIT: the observation window of a station, high over a ringed planet. Everything outside is drawn here, through the
// camera Blender used: the planet is a sphere one unit wide (its bands, storms, the shadow of the rings on it), the rings
// a flat disc around it (the planet's shadow on them), a small moon, stars behind. The station turns very slowly.
// Lightning flashes in the night side when the music hits; late in the music the poles glow in the harmony's colour.
// A shuttle leaves when the sound says so (pop), small ships cross now and then.
import { projector } from '../project.js';

export const pictures = { near: 'near', nearA: 'near-a', nearB: 'near-b' };
export const steady = ['bolt'];

export const frag = `
uniform vec3 sun, pole, center; uniform vec4 moon, bolt;          // center: of the planet, in its radii · moon: centre, size · bolt: where, how bright
// the rings, by distance from the middle (in radii): faint inner ring, the broad bright one, a gap, the outer one
float rings(float r, float fw) {
  float d = smoothstep(1.23, 1.27, r) * (1. - smoothstep(2.24, 2.28, r));
  d *= mix(mix(.20 + .06 * sin(r * 70.), .88, smoothstep(1.51, 1.55, r)), mix(.05, .58, smoothstep(2.02, 2.05, r)), smoothstep(1.93, 1.96, r));
  float fine = .72 + .28 * sin(r * 420.) * sin(r * 133. + 1.), mid = .78 + .22 * sin(r * 61. + 2.) * sin(r * 23.);
  d *= mid * mix(fine, .72, smoothstep(.0015, .008, fw)) * (.78 + .44 * noise(vec2(r * 95., .5)));
  d *= 1. - .92 * exp(-pow((r - 2.205) / .005, 2.));            // a narrow gap in the outer ring
  return clamp(d, 0., 1.); }
// the planet's clouds: bands by latitude, bent by eddies; the poles are cooler
vec3 bands(vec3 n, float lon) {
  float lat = dot(n, pole), e = fbm(vec2(lon * 3., lat * 16.) + vec2(t * .0015, 0.));
  float w = lat + (e - .5) * .045 + .012 * sin(lon * 6. + lat * 40. + t * .002);
  float b = .5 + .5 * sin(w * 36.), b2 = .5 + .5 * sin(w * 97. + 1.), b3 = noise(vec2(w * 260., lon * 1.5 - t * .001));
  vec3 c = mix(vec3(.82, .67, .46), vec3(.50, .34, .21), b * .80); c = mix(c, vec3(.93, .85, .68), b2 * .35); c *= .84 + .30 * b3;
  vec2 s = vec2((lon - 1.9) * 7., (lat + .33) * 30.); c = mix(c, vec3(.92, .86, .74), smoothstep(1., .55, length(s + .4 * (e - .5))) * .7);       // a white storm
  return mix(c, vec3(.44, .53, .60), smoothstep(.70, .93, abs(lat))); }
// how far a ray goes to reach a sphere (or -1)
float hit(vec3 o, vec3 d, vec3 c, float r) { vec3 p = o - c; float b = dot(p, d), k = b * b - dot(p, p) + r * r; return k < 0. ? -1. : -b - sqrt(k); }
uniform float glass;
float blink(vec2 i) { float h = hash(i); return mix(step(.4, hash(i + floor(t * (.2 + .9 * h) + h * 9.) * 3.1)), 1., step(.7, h)) * (.75 + .5 * step(.55, h) * music.w); }
void main() {
  vec2 q = look(0.); vec3 d = ray(q), C = center;
  // stars, and a band of the galaxy with dust in it
  float milk = fbm(vec2(dot(d, normalize(vec3(.6, .2, 1))) * 6., atan(d.x, d.y) * 3.));
  float band = exp(-pow(dot(d, normalize(vec3(-.35, .25, .9))) / .22, 2.)), dust = smoothstep(.45, .7, fbm(q * vec2(aspect, 1) * 9. + 3.));
  vec3 c = (vec3(.020, .018, .030) * milk + vec3(.030, .022, .020) * smoothstep(.4, .8, milk)) * band * (1. - .7 * dust) + vec3(.004, .005, .010);
  c += vec3(.014, .006, .018) * smoothstep(.55, .85, fbm(q * vec2(aspect, 1) * 2.5 + 11.));                     // a faint violet nebula
  c += (stars(q, 170., .16, .10, band) + stars(q + 5.3, 70., .07, .40, .2)) * (1. - .8 * dust * band);
  float glare = pow(max(dot(d, sun), 0.), 6.);
  c += vec3(1., .86, .66) * (glare * .10 + pow(max(dot(d, sun), 0.), 60.) * .5);
  // the planet
  float tp = hit(vec3(0), d, C, 1.), b = length(C - d * dot(C, d));
  vec3 u = normalize(cross(pole, vec3(0, 1, 0))), v = cross(pole, u);
  if (tp > 0.) {
    vec3 n = normalize(d * tp - C); float l = dot(n, sun), mu = max(dot(n, -d), 0.), lon = atan(dot(n, v), dot(n, u)) + t * .0035;
    vec3 k = bands(n, lon);
    float day = smoothstep(-.04, .30, l) * (.30 + .70 * max(l, 0.));
    vec3 lit = k * day * mix(vec3(1, .62, .42), vec3(1), smoothstep(0., .35, l));                          // redder towards the night
    float s = dot(C - d * tp, pole) / dot(sun, pole); vec3 R = d * tp + sun * s;                            // the rings' shadow
    if (s > 0.) lit *= 1. - .85 * rings(length(R - C), .004);
    lit *= .55 + .45 * pow(mu, .35);                                                                         // darker at the rim
    lit += vec3(.45, .62, 1.) * pow(1. - mu, 3.) * .45 * smoothstep(-.15, .3, l);                           // air at the edge
    vec3 dark = k * vec3(.55, .50, .42) * .010 * (.6 + .4 * smoothstep(-.6, .2, dot(n, pole)));             // light from the rings on the night side
    float night = 1. - smoothstep(-.10, .05, l), lat = dot(n, pole);
    dark += vec3(.75, .85, 1.) * bolt.w * (exp(-dot(n - bolt.xyz, n - bolt.xyz) * 2500.) * 2.5 + exp(-dot(n - bolt.xyz, n - bolt.xyz) * 120.) * .12);
    float north = smoothstep(.10, .80, mood.y) * (.35 + .65 * mood.x), curtain = .5 + .5 * sin(lon * 23. + t * .4 + 5. * noise(vec2(lon * 4., t * .1)));
    dark += mix(vec3(.20, 1., .55), tone(mood.zw), .55) * north * exp(-pow((abs(lat) - .93) / .022, 2.)) * curtain * (.35 + .65 * music.y) * .09;
    c = lit + dark * night;
  } else if (dot(C, d) > 0.) {
    vec3 m = normalize(d * dot(C, d) - C); float l = dot(m, sun), h = exp(-max(0., b - 1.) / .010);
    c += (vec3(.45, .62, 1.) * smoothstep(-.20, .35, l) + vec3(1., .45, .20) * exp(-l * l / .02)) * h * .35;           // the air seen edge on
  }
  // the rings, in front of the planet or around it
  float tr = dot(C, pole) / dot(d, pole);
  if (tr > 0. && (tp < 0. || tr < tp)) {
    vec3 P = d * tr; float r = length(P - C), dn = rings(r, fwidth(r));
    vec3 o = P - C; float bb = dot(o, sun), kk = bb * bb - dot(o, o) + 1., shade = kk > 0. && -bb - sqrt(kk) > 0. ? smoothstep(0., .03, -kk + .02) : 1.;
    vec3 col = mix(vec3(.66, .54, .40), vec3(.92, .80, .62), smoothstep(1.5, 2.1, r)) * (.85 + .3 * noise(vec2(r * 40., 2.)));
    vec3 ring = col * (shade * (.55 + .25 * pow(max(dot(-d, sun), 0.), 2.)) + .02);
    ring += col * vec3(1., .95, .9) * music.z * .10 * smoothstep(.55, 1., noise(vec2(r * 300., atan(dot(o, v), dot(o, u)) * 30. + t * 2.))) * shade;    // glints with the highs
    c = mix(c, ring, dn * .92);
  }
  // a small moon, grey, with craters
  float tm = hit(vec3(0), d, moon.xyz, moon.w);
  if (tm > 0.) { vec3 n = normalize(d * tm - moon.xyz); float cr = fbm(n.xy * 9. + n.z * 3.); c = vec3(.40, .38, .36) * (.7 + .5 * cr) * smoothstep(-.05, .3, dot(n, sun)) * (.4 + .6 * max(dot(n, sun), 0.)) + vec3(.004); }
  // the glass: dust that catches the sun, and the strips round it mirrored faintly
  q = look(1.); vec4 k = texture(near, q);
  float specks = smoothstep(.88, .97, noise(q * vec2(aspect, 1) * 420.)) * smoothstep(.5, .9, noise(q * vec2(aspect, 1) * 30. + 4.)), smudge = fbm(q * vec2(aspect, 1) * 7. + 1.);
  c += (vec3(1., .90, .76) * specks * (.004 + 1.5 * glare) + vec3(.6, .7, .8) * smoothstep(.55, .8, smudge) * (.004 + .03 * glare) + bloom(nearA, vec2(q.x, q.y)) * g_nearA * .05) * (1. - k.a) * glass;
  // the room
  vec2 p = q * vec2(60., 110.), i = floor(p), f = smoothstep(0., 1., fract(p));                                  // some lights blink, softly
  float on = mix(mix(blink(i), blink(i + vec2(1, 0)), f.x), mix(blink(i + vec2(0, 1)), blink(i + 1.), f.x), f.y);
  vec3 l = light(nearA, q) * g_nearA * (.55 + .06 * music.x) + light(nearB, q) * g_nearB * on;
  over(c, near, q, g_near * .32, l + bloom(nearA, q) * g_nearA * .10 + bloom(nearB, q) * g_nearB * .12);
  o = finish(c, 1.9);
}`;

export function create(place) {
  const at = projector(place), H = place.camera.height, toPic = v => at(v[0] * 1e6, v[1] * 1e6, v[2] * 1e6 + H);
  const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
  const AXIS = norm([.30, -.19, 1]), AWAY = 4.2, AIM = norm([.25, 1, -.05]);
  const ships = []; let next = 6, bolt = [0, 0, 1, 0], storm = 0, was = 0, shuttle = null;
  // a small ship crossing: a white light that flashes, a coloured one beside it
  const crossing = () => { const s = Math.random() < .5 ? 1 : -1; ships.push({ x: s > 0 ? -.05 : 1.05, y: .18 + Math.random() * .45, vx: s * (.006 + Math.random() * .008), vy: (Math.random() - .5) * .002, age: 0, k: .6 + Math.random() * .6, ph: Math.random() * 9 }); };
  return {
    pop() { shuttle = { age: 0 }; },                             // heard: the clamps let go, a shuttle leaves the station
    frame(dt, t, look, m) {
      // the station turns slowly: the planet drifts a little in the window
      const a = .045 * Math.sin(t * .006) + .02 * Math.sin(t * .017 + 1), e = .025 * Math.sin(t * .009 + 2);
      const dir = norm([AIM[0] + a, AIM[1], AIM[2] + e]), center = dir.map(v => v * AWAY);
      // the moon goes once across in about twenty minutes
      const mp = ((t / 1200) % 1) * 2 - 1, mdir = norm([-.55 + 1.2 * mp, 1, -.02 + .14 * mp * mp]), moon = [...mdir.map(v => v * 9), .085];
      // lightning in the night side, on the beat
      if (m.hit > was + .25 && Math.random() < .7) { const p = norm([-.7 - Math.random() * .4, -Math.random() * .6, (Math.random() - .45) * 1.1]); bolt = [...p, .5 + m.hit]; storm = 1; }
      was = m.hit; storm *= Math.exp(-dt * 7); bolt[3] = storm > .01 ? storm * (.5 + .5 * Math.sin(t * 50) ** 2) : 0;
      if ((next -= dt) < 0) { crossing(); next = 25 + Math.random() * 50 - 15 * m.unfold; }
      const dots = [];
      for (const s of ships) {
        s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt;
        const f = ((t + s.ph) % 1.6) < .06 ? 1 : 0;
        dots.push({ x: s.x, y: s.y, depth: 0, size: .0016, c: [.22 * s.k, .22 * s.k, .20 * s.k].map(v => v + f * .9) });
        dots.push({ x: s.x - .0025 * Math.sign(s.vx), y: s.y, depth: 0, size: .0016, c: s.vx > 0 ? [.05, .45 * s.k, .15 * s.k] : [.5 * s.k, .04, .03] });
      }
      for (let i = ships.length; i--;) if (ships[i].x < -.1 || ships[i].x > 1.1) ships.splice(i, 1);
      if (shuttle) {                                              // from under the window, out towards the planet, getting smaller
        const s = shuttle; s.age += dt; const k = Math.min(1, s.age / 40), x = .30 + .30 * k ** .7, y = .95 - .45 * k ** .55, z = 1 / (1 + s.age * .35);
        const burn = s.age < 3 ? s.age / 3 : 1, blink = ((t * 1.3) % 1) < .08 ? 1 : 0;
        dots.push({ x, y, depth: .3 * z, size: .016 * z + .002, c: [.25 * burn, .55 * burn, 1 * burn] });
        dots.push({ x: x - .010 * z, y: y - .003 * z, depth: .3 * z, size: .004 * z + .0015, c: [.6 * blink + .25, .03, .02] }, { x: x + .010 * z, y: y - .003 * z, depth: .3 * z, size: .004 * z + .0015, c: [.03, .5 * blink + .2, .08] });
        if (s.age > 60) shuttle = null;
      }
      const near = shuttle && shuttle.age < 10 ? 1 - shuttle.age / 10 : 0;
      return { values: { sun: place.sun, pole: AXIS, center, moon, bolt, glass: 1 }, dots, glow: .9 + .15 * m.mid + .2 * near,
        // the sun is to the right, high and a little behind: it comes in past the window's edge; shadows are the planet's cream turned blue
        lamp: { x: 1.02, y: .14, depth: 0, c: [1, .93, .82 + .3 * near], power: .78 + .08 * m.mid + .12 * m.hit, reach: .55, flare: .45, shade: [.26, .30, .62] } };
    },
  };
}
