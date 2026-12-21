// NEON COAST: the pool deck on the roof of an old hotel by the sea, just after sunset. Drawn here through Blender's
// camera: the sky in bands of violet, pink and orange, a sun cut by stripes, mountains of glowing wire, the sea far
// below with the sun's path broken into bars, the water of the pool (it mirrors the sky over its grid of light),
// palms that move in the wind and neon that hums. Fireworks go up when the sound says so (pop).
import { projector } from '../project.js';

export const pictures = { deck: 'deck', deckN: 'deck-n', deckW: 'deck-w', palms: 'palms', palmsN: 'palms-n' };
export const steady = ['neon', 'burst'];

export const frag = `
uniform vec3 sun; uniform vec2 sunAt, sign; uniform float neon, horizon, burst, water; uniform vec4 pool;          // pool: x0, x1, y0, y1 in metres
vec3 sky(vec3 d, vec2 q) {
  float e = d.z, s = max(dot(d, sun), 0.);
  vec3 c = mix(vec3(1., .40, .18) * .85, vec3(.95, .16, .40) * .55, smoothstep(-.01, .07, e));
  c = mix(c, vec3(.26, .04, .28) * .30, smoothstep(.04, .20, e)); c = mix(c, vec3(.005, .003, .016), smoothstep(.14, .45, e));
  c += vec3(1., .35, .30) * pow(s, 40.) * .30 + vec3(1., .55, .3) * pow(s, 400.) * .5;
  c += vec3(.25, .12, .22) * burst * smoothstep(-.05, .3, e);                                  // fireworks light the sky
  return c; }
vec3 clouds(vec3 d, vec2 q, vec3 c) {
  float e = max(d.z, 0.); vec2 p = vec2(d.x / (e + .08), e * 26.) + vec2(t * .01, 0.);
  float n = fbm(p * vec2(.8, 1.) + 3.), band = smoothstep(.52, .70, n) * smoothstep(.0, .03, e) * smoothstep(.32, .06, e);
  float under = smoothstep(.1, -.05, fbm(p * vec2(.8, 1.) + 3. + vec2(0., .25)) - n);                               // lit from below
  vec3 b = dabs(vec2(q.x * aspect, q.y) * vec2(10., 30.), vec2(1, .05), 3.); float late = smoothstep(.05, .85, mood.y) * (.4 + .6 * mood.x);
  vec3 k = mix(vec3(.10, .03, .12), vec3(1., .35, .42) * (.5 + .5 * pow(max(dot(d, sun), 0.), 3.)), under * .8);
  k += mix(vec3(1., .4, .6), tone(mood.zw), .6) * late * .20 * b.x * (.5 + .5 * music.y);
  return mix(c, k, band * .85); }
void main() {
  vec2 q = look(.03); vec3 d = ray(q), c = sky(d, q);
  c += stars(q, 140., .12, .10, .1) * smoothstep(.08, .35, d.z);
  // the sun: yellow above, pink below, cut by stripes that drift down and get wider
  vec2 r = (q - sunAt) * vec2(aspect, 1) / .085; float in_ = length(r);
  float bars = step(-.7, r.y) * step(fract(r.y * 7. - t * .15), smoothstep(-.8, .4, r.y) * .6);
  if (in_ < 1.) c = mix(c, mix(vec3(1.4, 1.05, .35), vec3(1.3, .20, .55), smoothstep(-.8, .9, r.y)) * (1.15 + .15 * music.x), smoothstep(1., .985, in_) * (1. - bars));
  c += vec3(1., .35, .40) * exp(-max(0., in_ - 1.) * 2.2) * .22;
  // mountains on the left, drawn in wire
  float x = q.x, ridge = horizon - (.10 * pow(max(0., 1. - x / .52), .8)) * (.55 + .45 * fbm(vec2(x * 7., 1.))) - .012 * noise(vec2(x * 40., 2.));
  if (q.y > ridge && q.y < horizon + .002) {
    float h = (horizon - q.y) / max(horizon - ridge, .001), u = (x - .30) / (q.y - horizon - .3);
    float wire = max(exp(-pow(fract(h * 7. + .5) - .5, 2.) * 900.), exp(-pow(fract(u * 9.) - .5, 2.) * 300.)) * (1. - h * .4);
    c = mix(c, vec3(.012, .004, .022), .96) + vec3(1., .15, .65) * wire * (.30 + .25 * music.x) + vec3(1., .2, .6) * exp(-(q.y - ridge) / px * .25) * .8; }
  c = clouds(d, q, c);
  // the sea, far below the roof: the sky in it, and the sun's path in bars
  if (d.z < -.0003) {
    float D = (camera.x + 30.) / -d.z; vec2 P = d.xy * D;
    vec2 g = vec2(noise(P * vec2(.05, .12) + t * vec2(.10, .25)), noise(P * vec2(.07, .16) - t * vec2(.12, -.2))) - .5;
    vec3 n = normalize(vec3(g * .25, 1.)), m = reflect(d, n); m.z = abs(m.z) + .01;
    vec3 s = sky(normalize(m), q) * .24 + vec3(.002, .001, .006);
    float az = d.x / d.y - sun.x / sun.y, path = exp(-az * az / (.0006 + 2. / D)), stripe = step(.5, fract(log(D) * 9. - t * .2 + noise(vec2(P.x * .02, D * .01)) * .6));
    s += mix(vec3(1., .55, .25), vec3(1., .2, .5), smoothstep(400., 4000., -D + 4400.)) * path * (.15 + 1.6 * stripe) * (.8 + .4 * music.z);
    c = mix(c, s, smoothstep(.0003, .002, -d.z)); c = mix(c, vec3(.9, .3, .35), exp(-max(0., -d.z) * 300.) * .4); }
  // the deck: dusk, neon, windows; the sign's letters flicker now and then
  q = look(.45);
  vec2 sg = (q - sign) * vec2(aspect, 1); float letter = floor((q.y - sign.y) * 70.), fl = step(.86, noise(vec2(letter * 3.1, t * 4.)));
  float n_ = neon * (.92 + .08 * music.x) * (1. - .7 * fl * step(abs(sg.x), .03) * step(abs(sg.y), .12));
  float win = .9 + .1 * sin(t * .3);
  vec3 l = light(deckN, q) * g_deckN * n_ * .07 + light(deckW, q) * g_deckW * win * .25;
  over(c, deck, q, g_deck * .45, l + bloom(deckN, q) * g_deckN * n_ * .025);
  // the pool's water: where the eye meets its surface, the floor seen through it (bent by ripples) and the sky in it
  d = ray(q); float D = (camera.x - water) / max(-d.z, .001); vec2 P = d.xy * D;
  if (d.z < 0. && P.x > pool.x && P.x < pool.y && P.y > pool.z && P.y < pool.w) {
    vec2 w = vec2(noise(P * 2.2 + t * vec2(.5, .8)), noise(P * 2.6 + 9. - t * vec2(.6, -.4))) - .5, w2 = vec2(noise(P * 7. - t * 1.3), noise(P * 6.3 + 4. + t * 1.1)) - .5;
    vec2 off = (w * .010 + w2 * .003) * vec2(1., aspect) / (1. + D * .05);
    vec4 u = texture(deck, q + off); vec3 under = (u.a > .003 ? u.rgb * u.rgb / u.a : vec3(0)) * g_deck * .45 + light(deckN, q + off) * g_deckN * n_ * .055 * (1.1 + .5 * music.w);
    float caus = pow(1. - abs(noise(P * 3.5 + t * .4) - .5) * 2., 8.) * .08;
    under = under * vec3(.40, .90, 1.05) + vec3(.03, .20, .30) * caus + vec3(.004, .02, .03);
    vec3 nn = normalize(vec3((w + w2 * .5) * .18, 1.)), m = reflect(d, nn); m.z = abs(m.z);
    float F = .02 + .98 * pow(1. - clamp(dot(-d, nn), 0., 1.), 5.);
    c = mix(under, sky(normalize(m), q) * .9, F);
    c += vec3(.5, .9, 1.) * .015 * smoothstep(.7, .9, noise(P * 9. + t)) * F; }
  // palms, bending in the wind: more at the top
  q = look(.45); float sway = (sin(t * .55 + q.x * 3.) * .6 + sin(t * 1.3 + q.x * 9.) * .25) * .0035 * smoothstep(.75, .05, q.y);
  q.x += sway;
  over(c, palms, q, g_palms * .45, light(palmsN, q) * g_palmsN * n_ * .8);
  o = finish(c, 1.5);
}`;

export function create(place) {
  const at = projector(place), H = place.camera.height, [sx, sy] = at(place.sun[0] * 1e6, place.sun[1] * 1e6, place.sun[2] * 1e6 + H);
  let rockets = [], sparks = [], burst = 0, neon = 1, flick = 0;
  const COLORS = [[1, .2, .65], [.15, 1, .95], [1, .75, .25], [.7, .35, 1]];
  return {
    pop(v = 1) { const n = 1 + (Math.random() < .5) + (v > .8); for (let i = 0; i < n; i++) rockets.push({ x: .18 + Math.random() * .7, y: place.horizon - .02, top: .10 + Math.random() * .16, age: -i * .35, c: COLORS[Math.floor(Math.random() * 4)] }); },
    frame(dt, t, look, m) {
      // the neon hums along, and sometimes stutters
      if ((flick -= dt) < 0) flick = Math.random() < .05 ? -.25 : 0;
      neon += ((flick < 0 && Math.random() < .5 ? .55 : 1) - neon) * (1 - Math.exp(-dt * 30));
      const dots = [];
      for (const r of rockets) {
        r.age += dt; if (r.age < 0) continue;
        const k = Math.min(1, r.age / 1.6), y = r.y + (r.top - r.y) * (1 - (1 - k) ** 2);
        if (k < 1) dots.push({ x: r.x, y, depth: 0, size: .0018, c: [.8, .55, .3] });
        else if (!r.done) {
          r.done = true; burst = 1;
          const n = 70, s = .045 + Math.random() * .04;
          for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, z = Math.random() * 2 - 1, v = s * Math.sqrt(1 - z * z); sparks.push({ x: r.x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 1.1, age: 0, life: 1.6 + Math.random() * 1.4, c: Math.random() < .2 ? [1, .9, .7] : r.c }); }
        }
      }
      rockets = rockets.filter(r => !r.done);
      burst *= Math.exp(-dt * 3);
      for (const p of sparks) {
        p.age += dt; p.vy += dt * .018; p.vx *= Math.exp(-dt * 1.2); p.vy *= Math.exp(-dt * 1.0); p.x += p.vx * dt; p.y += p.vy * dt;
        const k = Math.max(0, 1 - p.age / p.life) ** 1.5 * (p.age > p.life * .6 ? .6 + .4 * Math.sin(t * 40 + p.x * 900) : 1);
        dots.push({ x: p.x, y: p.y, depth: 0, size: .0022, c: p.c.map(v => v * k * 1.2) });
      }
      sparks = sparks.filter(p => p.age < p.life);
      return { values: { sun: place.sun, sunAt: [sx, sy], sign: place.tower, neon, horizon: place.horizon, burst, pool: place.pool.slice(0, 4), water: place.pool[4] },
        dots, glow: .9 + .2 * m.low + .3 * burst,
        // the setting sun lights the gear from ahead; the neon turns the shadows violet
        lamp: { x: sx, y: sy, depth: .03, c: [1, .45 + .2 * burst, .45 + .2 * burst], power: .85 + .10 * m.low + .10 * m.hit + .2 * burst, reach: .45, flare: .9, shade: [.55, .18, .75] } };
    },
  };
}
