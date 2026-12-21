// BEACH: the sun just above the sea. The shader looks through Blender's camera: every pixel under the horizon is a spot on
// flat ground (P, in metres), and is sea, a wave, foam, wet sand or the picture of dry sand.
// A wave's life, by its age in seconds: it comes in (0–6), breaks, runs up the sand (6–8.4) and slides back (to 14.5).
// The sound tells when a wave starts (pop), so what you hear is what you see; without sound they come by themselves.
// The sun's rays fan out through the clouds, and now and then a few gulls cross.
import { projector } from '../project.js';

export const pictures = { far: 'far', sand: 'sand', things: 'things', near: 'near' };

export const frag = `
uniform vec3 waves[4], sun; uniform float wet, horizon; uniform vec2 lamp, sunAt; uniform vec4 birds[5];         // a wave: age, strength, a number of its own
const float SHORE = 13.;
vec3 air(vec3 d) {
  float e = max(d.z, 0.), s = max(dot(d, sun), 0.);
  vec3 c = mix(vec3(.66, .215, .070), vec3(.220, .085, .135), smoothstep(0., .18, e)); c = mix(c, vec3(.030, .040, .115), smoothstep(.08, .44, e));
  return c + vec3(1., .36, .09) * (pow(s, 7.) * (.22 + .06 * music.x) + pow(s, 70.) * (.55 + .20 * music.x + .14 * music.w)); }
vec3 sky(vec3 d) {
  vec3 c = air(d); float e = max(d.z, 0.), s = dot(d, sun);
  c += vec3(5., 2.5, .85) * smoothstep(.99976, .99984, s) + vec3(1., .45, .14) * .9 * exp(-(1. - max(s, 0.)) * 900.);
  vec2 p = d.xy / (e + .10) * vec2(.55, .50) + vec2(t * .004, 0.); float n = fbm(p + 1.7), m = fbm(p + 1.7 + vec2(.05, -.16));
  vec3 b = dabs(vec2(atan(d.x, d.y), e) * vec2(16., 34.), vec2(1, .12), 5.); float bloom_ = smoothstep(.05, .85, mood.y) * (.45 + .55 * mood.x);
  float thick = smoothstep(.47, .70, n), lit = clamp(.45 + (n - m) * 5., 0., 1.);               // lit from where the sun is
  vec3 k = mix(vec3(.105, .060, .105), vec3(1., .36, .17), lit * (1. - .55 * smoothstep(.1, .5, e)));
  k += mix(vec3(1., .42, .34), tone(mood.zw), .45) * bloom_ * .34 * (.25 + b.x * (.5 + .6 * (b.y < .5 ? music.x : music.y))) * (.35 + .65 * lit);       // clouds catch more and more colour, in strokes
  return mix(c, k, thick * .80 * smoothstep(.015, .09, e)); }
float ripple(vec2 p) { return noise(p * vec2(.55, 1.5) + vec2(t * .25, t * .55)) + .5 * noise(p * vec2(1.7, 3.6) - vec2(t * .35, -t * .8)); }
float lace(vec2 p) { vec2 w = p + .35 * vec2(noise(p * 2.1 + t * .12), noise(p * 2.3 + 9. - t * .1)); return 1. - smoothstep(.02, .15, abs(noise(w * 4.2) - .5)) * (.55 + .45 * smoothstep(.02, .2, abs(noise(w * 9.) - .5))); }
// where the front of a wave is, seen from the beach
float front(vec3 w, float x) {
  float run = 3.1 + 2.3 * w.y, a = w.x, f = a < 6. ? mix(46., SHORE, pow(a / 6., .85)) : SHORE - run * (1. - pow(1. - min(1., (a - 6.) / 2.4), 2.));
  f = mix(f, SHORE + 1.2, smoothstep(8.4, 14.5, a));
  return f + (noise(vec2(x * .33, w.z)) - .5) * (a < 6. ? 3.4 - .25 * a : 2.1) + (noise(vec2(x * 1.5, w.z + 5.)) - .5) * .55; }

void main() {
  vec2 q = look(.04); vec3 c = sky(ray(q));
  // the sun's rays fan out through gaps in the clouds
  vec2 sr = (q - sunAt) * vec2(aspect, 1); float ang = atan(sr.x, -sr.y), dist = length(sr);
  float rays = smoothstep(.45, .85, noise(vec2(ang * 9., t * .03))) * smoothstep(.40, .80, noise(vec2(ang * 23. + 4., t * .05 + 2.)));
  c += vec3(1., .50, .22) * rays * exp(-dist * 2.6) * smoothstep(.02, .10, dist) * step(q.y, horizon) * (.10 + .05 * music.x);
  // gulls gliding over the sea, wings beating now and then
  for (int i = 0; i < 5; i++) { vec4 b = birds[i]; if (b.w <= 0.) continue;
    vec2 g = (q - b.xy) * vec2(aspect, 1) / b.w; float flap = .45 * sin(b.z), x = abs(g.x), y = g.y + x * (flap * (1. - x) + .25 * x) * 1.6;
    c = mix(c, vec3(.06, .03, .05), smoothstep(.20, .10, abs(y) / max(.1, 1. - x) * (x < 1. ? 1. : 9.)) * step(x, 1.) * .85); }
  q = look(.40); vec3 d = ray(q);
  vec2 b = (q - vec2(.515 + .03 * sin(t * .011), horizon)) * vec2(aspect, -1) / .021; b.y += .03 * sin(t * .9);           // a sailing boat
  float hull = step(abs(b.x), .42 - .5 * max(0., .12 - b.y)) * step(0., b.y) * step(b.y, .12), sail = step(.16, b.y) * step(b.y, 1.1) * step(-.03 - .28 * (1.1 - b.y), b.x) * step(b.x, .36 * (1.1 - b.y));
  over(c, far, q, g_far, vec3(0));
  c = mix(c, vec3(.06, .022, .03), min(1., hull + sail) * .9);
  vec2 k = (q - lamp) * vec2(aspect, 1); c += vec3(1, .74, .38) * (.12 + 1.9 * pow(max(0., cos(t * .62)), 60.)) * (exp(-dot(k, k) * 2.2e5) * 2. + exp(-dot(k, k) * 9e3) * .16);

  if (d.z < -.0004) {
    float D = camera.x / -d.z, Y = SHORE + .5 + (noise(vec2(d.x * D * .4, t * .15)) - .5), foam = 0., face = 0., film = 0.; vec2 P = d.xy * D;
    float fine = 1. / (1. + D * D * .0035), net = mix(.42, lace(P), fine);
    for (int i = 0; i < 4; i++) {
      vec3 w = waves[i]; if (w.y <= 0.) continue;
      float a = w.x, f = front(w, P.x), e = P.y - f;
      if (a < 6.8) {                                                     // coming in: a dark face, then a breaking crest
        float h = smoothstep(0., 3.2, a) * (1. - smoothstep(6., 6.8, a)) * (.5 + .5 * w.y), br = smoothstep(3.4, 5.2, a + (noise(vec2(P.x * .45, w.z + 9.)) - .5) * 2.4);
        face += h * exp(-pow((e - .1) / (.55 + .02 * D), 2.));
        foam += br * h * (smoothstep(-.15, .25, e) * smoothstep(1.9, .5, e) * (.65 + .6 * net) + smoothstep(.6, 1.4, e) * exp(-max(0., e - 1.) * .42) * net * .75); }
      if (a > 5.6) {                                                     // on the sand: a bright edge, lace behind it
        float old = smoothstep(7.5, 14., a), in_ = smoothstep(5.6, 6.2, a); Y = min(Y, mix(SHORE, f, in_));
        foam += in_ * (smoothstep(-.02, .05, e) * exp(-max(0., e) * 5.) * (1. - .75 * old) + step(0., e) * exp(-max(0., e) * .55) * net * .80 * (1. - old)) * (1. - smoothstep(13., 14.5, a)); } }
    float water = smoothstep(-.03, .05, P.y - Y);
    // the sand, dry and wet
    vec3 s = light(sand, q) * g_sand; float shine = .03 + .97 * pow(1. + d.z, 5.), damp = smoothstep(-.35, .25, P.y - wet - (noise(P * vec2(.5, .2)) - .5) * .9);
    vec3 mirror = air(normalize(vec3(d.xy, -d.z + .01))); s = mix(s, s * .36 + mirror * shine * .75, damp);
    // the sea: small waves tilt the mirror, large ones are dark in front
    float g = .12 + D * .012, r0 = ripple(P), st = (.30 / (1. + D * .020)); vec2 slope = vec2(ripple(P + vec2(g, 0)) - r0, ripple(P + vec2(0, g)) - r0) / g * st;
    slope.y -= face * .35; vec3 n = normalize(vec3(-slope, 1.)), r = reflect(d, n); r.z = abs(r.z) + .06;
    float F = .03 + .97 * pow(1. - clamp(dot(-d, n), 0., 1.), 5.); r = normalize(r);
    vec3 sea = mix(mix(vec3(.030, .060, .072), vec3(.016, .030, .052), smoothstep(12., 60., D)), air(r) * .92, min(.82, F));
    sea = mix(sea, vec3(.050, .080, .075) + vec3(.30, .12, .04) * pow(max(dot(normalize(d.xy), normalize(sun.xy)), 0.), 6.), clamp(face, 0., 1.) * .55);        // light through the crest
    // the sun's path: glitter that gets denser towards the horizon, wider towards us
    float az = d.x / d.y - sun.x / sun.y, path = exp(-az * az / (.0016 + .05 / D)), gl = noise(P * vec2(2.2, 6.) / (1. + D * .045) + t * vec2(.9, 1.9)) * .6 + noise(P * vec2(5.1, 13.) / (1. + D * .07) - t * vec2(1.3, -2.6)) * .4;
    sea += vec3(1., .42, .13) * path * (.14 + (2.9 + 1.7 * music.z + .8 * music.w) * smoothstep(.60 - .16 * smoothstep(20., 200., D), .78, gl)) * (1. - .6 * face);
    float deep = 1. - exp(-max(0., P.y - Y) * .30); vec3 g2 = mix(s * .42 + mirror * shine * .9, sea, clamp(deep + .10, 0., 1.));
    s = mix(s, g2, water);
    s = mix(s, vec3(.64, .40, .34) + vec3(.55, .24, .10) * pow(max(dot(normalize(d.xy), normalize(sun.xy)), 0.), 8.), clamp(foam, 0., 1.) * .88);
    c = mix(c, s, smoothstep(.0004, .0022, -d.z));
    c = mix(c, vec3(.62, .235, .10), exp(-max(0., -d.z) * 130.) * .55);       // haze over the far water
  }
  over(c, things, q, g_things, vec3(0));
  over(c, near, look(1.), g_near, vec3(0));
  o = finish(c, 1.15);
}`;

export function create(place) {
  const [sx, sy] = projector(place)(...place.sun.map((v, i) => v * 1e6 + (i === 2 ? place.camera.height : 0)));
  const waves = [{ age: 2.6, v: .8, id: 3 }, { age: 9.0, v: .6, id: 11 }];
  let flock = [], nextFlock = 15;
  let wet = 8.9, quiet = 5, count = 20;
  const start = v => { if (waves.length >= 4) waves.sort((a, b) => a.age - b.age).pop(); waves.push({ age: 0, v, id: (count += 7.3) }); };
  return {
    pop(v) { start(v); quiet = 16; },                        // heard: so the next ones are announced too
    frame(dt, t, at, m) {
      if ((quiet -= dt) < 0) { start(.35 + Math.random() * .65); quiet = 6.5 + Math.random() * 4; }
      for (const w of waves) {
        w.age += dt;
        if (w.age > 6 && w.age < 8.5) wet = Math.min(wet, 13 - (3.1 + 2.3 * w.v) * (1 - (1 - Math.min(1, (w.age - 6) / 2.4)) ** 2));
      }
      wet += dt * .07;                                       // the sand dries, slowly
      for (let i = waves.length; i--;) if (waves[i].age > 14.5) waves.splice(i, 1);
      const list = [0, 1, 2, 3].flatMap(i => { const w = waves[i]; return w ? [w.age, w.v, w.id] : [0, 0, 0]; });
      // a few gulls cross the sky together, gliding and beating their wings
      if (!flock.length && (nextFlock -= dt) < 0) {
        const v = Math.random() < .5 ? 1 : -1, n = 2 + Math.floor(Math.random() * 4), y = .12 + Math.random() * .16;
        flock = Array.from({ length: n }, (_, i) => ({ x: (v > 0 ? -.05 : 1.05) - v * i * (.02 + Math.random() * .02), y: y + (Math.random() - .5) * .05, v: v * (.020 + Math.random() * .004), s: .007 + Math.random() * .004, p: Math.random() * 6, beat: 0 }));
        nextFlock = 50 + Math.random() * 80;
      }
      for (const b of flock) { b.x += b.v * dt; b.y += Math.sin(t * .4 + b.p) * dt * .002; b.beat = Math.max(0, b.beat - dt); if (Math.random() < dt * .25) b.beat = 1.2; b.p += dt * (b.beat > 0 ? 9 : .6); }
      flock = flock.filter(b => b.x > -.12 && b.x < 1.12);
      const birds = [0, 1, 2, 3, 4].flatMap(i => { const b = flock[i]; return b ? [b.x, b.y, b.p, b.s] : [0, 0, 0, 0]; });
      return { values: { waves: list, wet, sun: place.sun, horizon: place.horizon, lamp: place.lamp, sunAt: [sx, sy], birds }, glow: .85 + .25 * m.low + .2 * m.hit,
        lamp: { x: sx, y: sy, depth: .04, c: [1, .48, .22], power: .92 + .10 * m.low + .08 * m.hit, reach: .42, flare: 1, shade: [.42, .24, .58] } };
    },
  };
}
