// BALCONY: high over a city at night. The eye is on the railing, so every light down there is a disc.
// Searchlights sweep the clouds; now and then a train crosses far away.
import { projector } from '../project.js';

export const pictures = { far: 'far', farA: 'far-a', farB: 'far-b', city: 'city', cityA: 'city-a', cityB: 'city-b', cityS: 'city-s', near: 'near', nearB: 'near-b' };
export const discs = true;

export const frag = `
uniform vec4 beams[2];                                   // a searchlight: where it stands, which way it points, how bright
// half of the windows: somebody switches a light on or off now and then
float on(vec2 i) { float dark = .42 - .30 * mood.y, h = hash(i), k = t / (50. + 90. * h) + h * 9.; return mix(step(dark, hash(i + floor(k) * 7.3)), step(dark, hash(i + floor(k + 1.) * 7.3)), smoothstep(.985, 1., fract(k))); }
float windows(vec2 q) { vec2 p = q * vec2(80, 52), i = floor(p), f = smoothstep(.25, .75, fract(p)); return mix(mix(on(i), on(i + vec2(1, 0)), f.x), mix(on(i + vec2(0, 1)), on(i + 1.), f.x), f.y); }
void main() {
  vec2 q = look(.02); vec3 d = ray(q); float e = max(0., d.z);
  vec3 c = mix(vec3(.050, .025, .030), vec3(.0040, .0050, .015), smoothstep(-.02, .42, e));
  vec2 p = d.xy / (e + .16) * .9 + vec2(t * .006, 0); float n = fbm(p * vec2(1., .8) + 3.);          // low clouds, lit by the city
  c = mix(c, vec3(.050, .027, .031) * (1.2 - 1.8 * e), smoothstep(.44, .76, n) * .7);
  // the city's light on the clouds takes on the colour of the harmony, in strokes, the longer the music goes on
  vec3 b = dabs(vec2(q.x * aspect, q.y) * vec2(13., 24.), vec2(1, .10), 5.); float lift = smoothstep(.05, .8, mood.y) * (.4 + .6 * mood.x);
  c += tone(mood.zw) * smoothstep(.40, .74, n) * exp(-e * 2.6) * lift * .075 * (.30 + b.x * (.5 + .7 * (b.y < .5 ? music.x : music.y)));
  c += stars(q, 110., .10, .10, .1) * smoothstep(.1, .4, e) * (1. - smoothstep(.40, .58, n));
  // two searchlights somewhere in the city sweep the clouds
  for (int i = 0; i < 2; i++) {
    vec2 b = beams[i].xy, k = (q - b) * vec2(aspect, 1); float a = beams[i].z, along = dot(k, vec2(sin(a), -cos(a))), off = abs(dot(k, vec2(cos(a), sin(a))));
    float w = .004 + along * .05, beam = exp(-off * off / (w * w)) * step(0., along) * exp(-along * 2.4);
    c += vec3(.55, .62, .75) * beam * beams[i].w * (.025 + .10 * smoothstep(.42, .72, n)); }
  q = look(.05); vec3 l = light(farA, q) * g_farA * (.80 + .40 * noise(q * vec2(420, 300) + t * 1.3)) + light(farB, q) * g_farB * windows(q + .3);
  over(c, far, q, g_far * 2.5, l + bloom(farA, q) * g_farA * (.22 + .14 * music.y));
  q = look(.12);
  float buzz = 1. - .55 * step(.955, noise(vec2(t * 8., floor(q.x * 13.) * 5.)));
  l = light(cityA, q) * g_cityA + light(cityB, q) * g_cityB * windows(q) + light(cityS, q) * g_cityS * buzz;
  over(c, city, q, g_city * 2.5, l + bloom(cityA, q) * g_cityA * (.20 + .16 * music.x + .10 * music.w) + bloom(cityS, q) * g_cityS * .3 * buzz);
  o = finish(c, 2.3);
}`;

// in front of the traffic: the balcony, the glow of the bulbs, steam from the mug
export const top = `
uniform vec2 mug, bulbs[16];
void main() {
  vec2 q = look(1.); vec4 k = texture(near, q); float a = k.a;
  float sway = 1. + .03 * sin(t * 1.1 + q.x * 20.); vec3 l = (a > .003 ? k.rgb * k.rgb / a : vec3(0)) * g_near * 1.5 + light(nearB, q) * g_nearB * .5 * sway;
  float halo = 0.; for (int i = 0; i < 16; i++) { vec2 b = (q - bulbs[i]) * vec2(aspect, 1); halo += exp(-length(b) * 34.); }
  vec3 glow = vec3(1, .56, .24) * halo * (.15 + .08 * music.y + .07 * music.w) * sway;
  vec2 p = (q - mug) * vec2(aspect, -1) / .075; float y = p.y;                   // steam: 1 = a hand high
  if (y > 0. && y < 2.6 && abs(p.x) < 1.2) {
    float x = p.x - (fbm(vec2(y * 1.3 - t * .42, 2.)) - .5) * 1.1 * y, w = .16 + .20 * y, s = exp(-x * x / (w * w)) * smoothstep(0., .25, y) * smoothstep(2.6, .6, y);
    glow += vec3(1, .80, .62) * .020 * s * smoothstep(.22, .85, fbm(vec2(x * 2.0, y * 1.0 - t * .60))); }
  o = vec4(develop(l / max(a, .004), 2.3) * a + (develop(glow, 2.3) - develop(vec3(0), 2.3)) , a);
}`;

export function create(place) {
  let train = null, nextTrain = 40;
  const at = projector(place), LANES = [[-9.3, -1], [-3.5, -1], [3.5, 1], [9.3, 1]], NEAR = 104, FAR = 1250, DISC = 0.0118;
  const CROSS = [[243, 260], [417, 434]];                       // crossings with traffic lights: from, to
  const go = (t, i) => ((t + i * 9) % 46) < 27;                 // green?
  const lanes = LANES.map(([x, dir]) => ({ x, dir, cars: [], wait: 0 }));
  const speedy = () => 11 + Math.random() * 4;
  for (const l of lanes) for (let y = NEAR; y < FAR; y += 22 + Math.random() * 80) l.cars.push({ y, v: 10, want: speedy() });
  let siren = null, plane = null, nextPlane = 9;

  function drive(l, dt, t) {
    l.cars.sort((a, b) => (b.y - a.y) * l.dir);                 // the first one leads
    l.cars.forEach((c, i) => {
      let free = i ? (l.cars[i - 1].y - c.y) * l.dir - 8 : 1e3;
      CROSS.forEach(([a, b], k) => { const stop = ((l.dir > 0 ? a : b) - c.y) * l.dir; if (!go(t, k) && stop > 0 && stop < 90) free = Math.min(free, stop); });
      const v = Math.min(c.want, Math.max(0, free * 0.55)), dv = Math.max(-7 * dt, Math.min(2.4 * dt, v - c.v));
      c.brake = dv < -0.01 || c.v < 0.5; c.v = Math.max(0, c.v + dv); c.y += c.v * dt * l.dir;
    });
    l.cars = l.cars.filter(c => (l.dir > 0 ? c.y < FAR : c.y > NEAR));
    if ((l.wait -= dt) < 0) { const from = l.dir > 0 ? NEAR : FAR; if (!l.cars.some(c => Math.abs(c.y - from) < 16)) l.cars.push({ y: from, v: 10, want: speedy() }); l.wait = 1.2 + Math.random() ** 2 * 9; }
  }
  return {
    pop() { siren = { y: FAR * .8, age: 0 }; },                 // a siren was heard: there it comes
    frame(dt, t, at_, m) {
      let flash = [0, 0, 0];
      const dots = [], dot = (x, y, z, c, k, depth = 0.12, size = DISC) => { const [X, Y] = at(x, y, z); dots.push({ x: X, y: Y, depth: depth - 0.07 * Math.min(1, y / 900), size, c: c.map(v => v * k) }); };
      for (const l of lanes) {
        drive(l, dt, t);
        for (const c of l.cars) {
          const k = Math.min(0.62, (190 / c.y) ** 1.25 * 0.62), col = l.dir > 0 ? [1, .10, .05] : [1, .88, .66], s = l.dir > 0 ? (c.brake ? 1 : .55) : 1;
          for (const w of [-0.8, 0.8]) { dot(l.x + w, c.y, 0.7, col, k * s); if (c.y < 420) dot(l.x + w, c.y, -1.3, col, k * s * .16); }       // and in the wet street
        }
      }
      CROSS.forEach(([a], i) => { const g = go(t, i), amber = !g && ((t + i * 9) % 46) < 30; for (const x of [-12, 12]) dot(x, a, 5.5, g ? [.10, 1, .50] : amber ? [1, .55, .05] : [1, .08, .05], .42 * (243 / a)); });
      (place.tops ?? []).forEach(([x, y, z], i) => dot(x, y, z, [1, .06, .05], .5 * Math.max(0, Math.sin(t * 1.9 + i * 1.7)) ** 3, .12, DISC * .8));
      if (siren) {
        siren.age += dt; siren.y -= 21 * dt;
        const b = Math.sin(siren.age * 11), near = Math.min(1, 170 / siren.y) * .22; flash = [Math.max(0, b) * near, 0, Math.max(0, -b) * near * 1.2];
                           // under two flashes a second of each colour, and small
        dot(-6.4 - .8, siren.y, 1.7, [1, .05, .08], Math.max(0, b) * .9); dot(-6.4 + .8, siren.y, 1.7, [.10, .25, 1], Math.max(0, -b) * .9);
        for (const w of [-.8, .8]) dot(-6.4 + w, siren.y, .7, [1, .92, .8], Math.min(.8, (190 / siren.y) * .7));
        if (siren.y < NEAR) siren = null;
      }
      if (plane) {
        plane.x += plane.v * dt; const X = plane.x, Y = plane.y - X * .05, f = (t % 1.3) < .07 ? 1 : 0;
        dots.push({ x: X, y: Y, depth: .02, size: DISC * .6, c: [.28, .03, .03] }, { x: X + .006 * Math.sign(plane.v), y: Y, depth: .02, size: DISC * .6, c: [.30 + .6 * f, .30 + .6 * f, .28 + .6 * f] });
        if (X < -.05 || X > 1.05) plane = null;
      } else if ((nextPlane -= dt) < 0) { const v = Math.random() < .5 ? 1 : -1; plane = { x: v > 0 ? -.04 : 1.04, y: .10 + Math.random() * .12, v: v * .016 }; nextPlane = 30 + Math.random() * 60; }
      // an elevated train crosses far away now and then: a row of lit windows
      if (train) { train.x += train.v * dt; for (let i = 0; i < 9; i++) { const x = train.x - Math.sign(train.v) * i * .0055; dots.push({ x, y: train.y, depth: .05, size: DISC * .45, c: i ? [.55, .42, .26] : [.9, .85, .7] }); } if (train.x < -.1 || train.x > 1.1) train = null; }
      else if ((nextTrain -= dt) < 0) { const v = Math.random() < .5 ? 1 : -1; train = { x: v > 0 ? -.06 : 1.06, y: .30 + Math.random() * .04, v: v * .028 }; nextTrain = 70 + Math.random() * 90; }
      const sweep = (k, s) => [.25 + .55 * k, .41, Math.sin(t * (.09 + .03 * k) + s) * .55 + .05 * Math.sin(t * .31 + s), .8 + .2 * Math.sin(t * .05 + s)];
      return { values: { mug: place.mug, bulbs: place.bulbs.flat(), beams: [...sweep(0, 0), ...sweep(1, 2.4)] }, dots, glow: .8 + .3 * m.mid + .2 * m.hit,
        // the string of bulbs lights the gear from above; a siren down in the street passes over it
        lamp: { x: place.bulbs[8][0], y: place.bulbs[8][1], depth: 1, c: [1 + flash[0], .62, .30 + flash[2]], power: .80 + .10 * m.mid + .10 * m.hit, reach: .36, flare: .55, shade: [.30 + flash[0] * 2, .22, .60 + flash[2] * 2] } };
    },
  };
}
