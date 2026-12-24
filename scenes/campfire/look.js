// CAMPFIRE: a clearing at night. The fire burns a little to the left and to the right of itself, so shadows dance.
// The air over it shimmers, its smoke goes up and drifts, fireflies blink over the grass.
import { SCREEN } from '../film.js';
export const film = true;
export const steady = ['burns'];
export const pictures = { sky: 'sky', far: 'far', trees: 'trees', treesA: 'trees-a', treesB: 'trees-b', ground: 'ground', groundA: 'ground-a', groundB: 'ground-b', near: 'near', nearA: 'near-a', nearB: 'near-b' };

export const frag = `
uniform vec2 fireAt, fireTop, burns; uniform vec4 meteor;
${SCREEN}
#define fire (burns * (1. - .38 * reel.y))      // it burns low while a film runs
const vec2 REEL = vec2(.806, .713);      // the projector, on the wood pile's log
vec3 add(sampler2D a, sampler2D b, vec2 q, vec2 gain) { return light(a, q) * gain.x * fire.x + light(b, q) * gain.y * fire.y; }
void main() {
  vec2 q = look(.03); vec3 s = texture(sky, q).rgb, c = s * s * g_sky;
  float milk = clamp(dot(c, vec3(9)) - .35, 0., 1.), low = 1. - smoothstep(.30, .58, q.y);
  c += (stars(q, 150., .13, .14, milk) + stars(q + 3.7, 260., .20, .06, milk) + stars(q + 9.1, 60., .08, .45, .2)) * low;
  if (meteor.w > 0.) {                                     // a shooting star: from meteor.xy, w = how far along
    vec2 d = normalize(vec2(meteor.z, .42)), p = (q - meteor.xy) * vec2(aspect, 1); float along = dot(p, d), off = abs(dot(p, vec2(-d.y, d.x)));
    float head = meteor.w * .42; c += vec3(.8, .9, 1) * .8 * exp(-off * off / (px * px * 1.1)) * smoothstep(head - .16, head, along) * step(along, head) * sin(min(1., meteor.w) * 3.14) * low; }
  // when the music has been going for a while: northern lights, in strokes, in the colour of the harmony
  float north = smoothstep(.12, .85, mood.y) * (.35 + .65 * mood.x);
  if (north > .01 && q.y < .5) {
    float x = q.x * 3.1 + (noise(vec2(q.x * 2.2, t * .035)) - .5) * 1.6, foot = .33 + .07 * sin(x * 1.3 + t * .03) + .05 * sin(x * 2.9 - t * .05), up = foot - q.y;
    foot += .05;  up += .05;
    float folds = .35 + .65 * noise(vec2(x * 5. + t * .10, t * .16)), ray_ = .55 + .45 * noise(vec2(x * 22., t * .5));
    vec3 d = dabs(vec2(q.x * aspect, q.y) * vec2(30., 13.), normalize(vec2(.10 + .30 * sin(x * 2. + t * .1), 1.)), 5.);
    float veil = smoothstep(-.015, .02, up) * exp(-max(0., up) * 13.) * smoothstep(.30, .85, folds) * ray_, band = d.y < .5 ? music.y : music.z;
    c += (mix(vec3(.10, .75, .42), tone(mood.zw), .25 + .5 * smoothstep(.02, .22, up)) * (.30 + 1.35 * d.x * (.45 + .55 * band))) * veil * north * .20; }
  // air shimmers over the fire: what is seen through it wavers
  vec2 hz = (look(.62) - fireTop) * vec2(aspect, 1) / (fireAt.y - fireTop.y); float heat = exp(-hz.x * hz.x * 2.5) * smoothstep(.6, -.3, hz.y) * smoothstep(-4., -.8, hz.y) * (fire.x + fire.y);
  vec2 wob = vec2(noise(vec2(uv.x * 90., uv.y * 60. + t * 2.6)) - .5, noise(vec2(uv.x * 70. + 7., uv.y * 50. + t * 2.1)) - .5) * .0028 * heat;
  over(c, far, look(.08) + wob, g_far, vec3(0));
  q = look(.28) + wob; over(c, trees, q, g_trees * 2.2, add(treesA, treesB, q, 2.5 * vec2(g_treesA, g_treesB)));
  bool showing = reel.x > .001; vec2 mid = sheet.xy + sheet.zw * .5;
  if (showing) {                                           // a film on a sheet between the trees: what it lights, then the sheet
    vec2 e = max(abs(q - mid) - sheet.zw * .5, 0.) * vec2(aspect, 1); float out_ = length(e); vec3 k = out_ < .7 ? light(treesA, q) * g_treesA + light(treesB, q) * g_treesB : vec3(0), ft = filmTone((q.x - sheet.x) / sheet.z);
    c += ft * (dot(k, vec3(.5, .8, 1.2)) * 9. * exp(-out_ * 5.) + .030 * exp(-out_ * 9.) + .008 * exp(-out_ * 2.5));
    bedsheet(c, look(.30), vec3(.010, .014, .028) + vec3(1, .40, .13) * (fire.x + fire.y) * .045 * exp(-length((look(.30) - fireTop) * vec2(aspect, 1)) * 2.6)); }
  q = look(.62); over(c, ground, q, g_ground * 2.2, add(groundA, groundB, q, vec2(g_groundA, g_groundB)));
  if (showing) { vec3 k = light(groundA, q) * g_groundA + light(groundB, q) * g_groundB + light(ground, q) * g_ground * 3.; vec2 e = (q - vec2(mid.x, .66)) * vec2(1., 1.6);      // what lies before the sheet
    c += filmTone((q.x - sheet.x) / sheet.z) * dot(k, vec3(.6, 1., 1.4)) * texture(ground, q).a * .6 * exp(-dot(e, e) * 14.); }

  // the fire, standing in the ground layer
  float tall = fireAt.y - fireTop.y, f = fire.x + fire.y; vec2 p = (q - fireAt) * vec2(aspect, -1) / tall;      // 1 = a metre
  vec2 g = p - vec2(0, .35); c += vec3(1, .33, .07) * f * (.030 * exp(-dot(g, g) * .9) + .0045 * exp(-dot(g, g) * .07));
  if (abs(p.x) < .8 && p.y > -.15 && p.y < 1.9) {
    float y = max(0., p.y), v = t * 1.55, lean = (fire.y - fire.x) * .22 * y * y + (fbm(vec2(p.y * 1.1 - v * .8, 4.)) - .5) * .55 * y;
    vec2 w = vec2(p.x - lean, p.y); float n = fbm(vec2(w.x * 4.2, w.y * 2.1 - v * 2.)), m = fbm(vec2(w.x * 9. + 5., w.y * 4. - v * 3.1));
    float tongues = .62 + .55 * noise(vec2(w.x * 3.6 + 11., v * 1.1)) , width = .36 * pow(max(0., 1. - y / (1.45 * tongues * (.75 + .3 * f))), .72);
    float body = (width - abs(w.x) + (n - .5) * (.20 + .30 * y) + (m - .5) * .13) * 5.2 * smoothstep(-.12, .10, p.y);
    float d = clamp(body, 0., 1.); d *= smoothstep(1.75, .5, y + (1. - n) * .5);
    vec3 col = mix(vec3(1., .12, .008), vec3(1., .42, .06), smoothstep(.15, .75, d)); col = mix(col, vec3(1., .74, .30), smoothstep(.62, 1., d) * smoothstep(1.0, .0, y));
    c = c * (1. - .35 * d) + col * d * d * (1.25 - .35 * y) * 1.15;
  }
  vec2 sm = p * vec2(1, 1) - vec2(0, 1.2); if (sm.y > -.3 && sm.y < 7.) {
    float drift = sm.y * sm.y * .07 + (fbm(vec2(sm.y * .45 - t * .15, 3.)) - .5) * 1.2 * sqrt(max(sm.y, 0.)), x = sm.x - drift, w = .22 + .22 * sm.y;
    float puff = exp(-x * x / (w * w)) * smoothstep(-.3, .6, sm.y) * smoothstep(4.8, 1.2, sm.y) * smoothstep(.45, .90, fbm(vec2(x * 2.2, sm.y * 1.3 - t * .45)));
    c += (vec3(1., .40, .14) * f * .010 * exp(-max(sm.y, 0.) * 1.1) + vec3(.010, .013, .022)) * puff; }
  if (showing) {                                           // the projector and its beam
    c += beam(look(.45), REEL) * .20; vec2 r = (look(.62) - REEL) * vec2(aspect, -1.) / .0215; float edge = px / .0215 * 1.4;
    if (abs(r.x) < 3. && abs(r.y) < 3.5) {
      vec2 b = abs(r - vec2(0, -.10)) - vec2(.78, .52); float body = max(b.x, b.y), feet = max(abs(abs(r.x) - .55) - .10, abs(r.y + .85) - .30), hole = 1e3;
      vec2 r1 = r - vec2(-.62, 1.05), r2 = r - vec2(.68, 1.15); float reels = min(length(r1) - .66, length(r2) - .66);
      vec2 rr = length(r1) < length(r2) ? r1 : r2; float an = atan(rr.y, rr.x) + t * 1.6 * reel.y; if (length(rr) > .20 && length(rr) < .50) hole = abs(sin(an * 1.5)) - .72;
      float dd = min(min(body, feet), reels), a = smoothstep(edge, -edge, dd) * (1. - step(length(rr), .50) * step(.20, length(rr)) * step(0., -hole) * step(.52, r.y) * .8), rim = smoothstep(.16, .0, -dd) * smoothstep(.5, -.9, r.x);
      vec3 paint = vec3(.012, .011, .010) + vec3(1, .42, .12) * (fire.x + fire.y) * (.035 + .16 * rim) + filmTone(.5) * .03 * smoothstep(-.2, 1.6, r.y); c = mix(c, paint, a); }
    vec2 lamp_ = r - vec2(0, .18); c += (vec3(1., .95, .85) * .35 + filmTone(.5) * 1.2) * reel.y * (exp(-dot(lamp_, lamp_) * 9.) * .8 + exp(-length(lamp_) * 1.5) * .06); }
  q = look(1.); over(c, near, q, g_near * 2., add(nearA, nearB, q, 2. * vec2(g_nearA, g_nearB)));
  o = finish(c, 2.6);
}`;

export function create(place) {
  const F = place.fire, A = place.size[0] / place.size[1], tall = F.at[1] - F.top[1];
  let sparks = [], shoot = null, nextShoot = 12, burst = 0, was = 0;
  const bugs = Array.from({ length: 14 }, () => ({ x: Math.random(), y: .48 + Math.random() * .2, a: Math.random() * 6.3, s: Math.random(), d: .28 + Math.random() * .34 }));       // fireflies
  const spark = (n, strong = 0) => { for (let i = 0; i < n && sparks.length < 90; i++) sparks.push({ x: (Math.random() - .5) * .35, y: .15 + Math.random() * .3, vx: (Math.random() - .5) * (.5 + strong), vy: .8 + Math.random() * (1.1 + strong), age: 0, life: 1 + Math.random() * 2.4, w: Math.random() * 9, s: .6 + Math.random() }); };
  return {
    pop(v) { spark(2 + Math.round(v * 9), v); burst = Math.max(burst, v); },
    frame(dt, t, at, m) {
      const wave = (a, s) => Math.sin(t * a + s);
      burst *= Math.exp(-dt * 7);
      if (m.hit > was + .2) spark(1 + Math.round(m.hit * 4), m.hit * .5);             // the wood cracks in time
      was = m.hit;
      if (Math.random() < dt * (1.6 + 2.5 * m.high)) spark(1);
      if (shoot) { shoot.k += dt * 1.5; if (shoot.k > 1.15) shoot = null; }
      else if ((nextShoot -= dt) < 0) { nextShoot = 35 + Math.random() * 70; shoot = { x: .15 + Math.random() * .6, y: .03 + Math.random() * .12, d: Math.random() < .5 ? 1 : -1, k: 0.001 }; }
      // how bright the fire burns, and how much of it on each side
      const breathe = 1 + 0.10 * wave(1.3, 0) * wave(0.37, 2) + 0.07 * wave(5.1, 1) * wave(2.3, 4) + 0.05 * wave(11.7, 3) * wave(3.9, 0) + burst * 0.35 + 0.16 * m.low + 0.14 * m.hit + 0.10 * m.unfold;
      const side = 0.5 + 0.24 * wave(1.9, 1) * wave(0.83, 5) + 0.12 * wave(7.3, 2) * wave(2.9, 1);
      // sparks, in metres around the fire
      const dots = sparks.map(s => {
        s.age += dt; s.vy += dt * .12; s.vx += Math.sin(s.w + t * 3 + s.y * 4) * dt * 1.1; s.x += s.vx * dt; s.y += s.vy * dt;
        const k = Math.max(0, 1 - s.age / s.life) * (.75 + .25 * Math.sin(t * 20 + s.w));
        return { x: F.at[0] + s.x * tall / A, y: F.at[1] - s.y * tall, depth: .62, size: s.s * .0034, c: [k, .5 * k, .16 * k] };
      });
      sparks = sparks.filter(s => s.age < s.life);
      for (const b of bugs) {
        b.a += (Math.random() - .5) * dt * 3; b.x += Math.cos(b.a) * dt * .006; b.y += Math.sin(b.a) * dt * .003 + Math.sin(t * .7 + b.s * 9) * dt * .002;
        if (b.x < .02 || b.x > .98 || b.y < .44 || b.y > .72) b.a += Math.PI;
        const k = Math.max(0, Math.sin(t * (.6 + b.s * .5) + b.s * 30)) ** 6 * .55;
        if (k > .01) dots.push({ x: b.x, y: b.y, depth: b.d, size: .0026, c: [k * .55, k, k * .22] });
      }
      return { values: { fireAt: F.at, fireTop: F.top, burns: [breathe * (1 - side), breathe * side], meteor: shoot ? [shoot.x, shoot.y, shoot.d, shoot.k] : [0, 0, 1, 0] }, dots, glow: breathe,
        lamp: { x: F.at[0] + (side - .5) * .02, y: F.at[1] - tall * .4, depth: .62, c: [1, .50, .17], power: Math.min(1.25, breathe * .85), reach: .34, flare: .8, tongue: 1, shade: [.22, .26, .62] } };
    },
  };
}
