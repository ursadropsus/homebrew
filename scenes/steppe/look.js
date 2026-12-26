// STEPPE: a camp on the open plain by starlight. A low fire under a cauldron, a horse tied to its stall, felt tents, and far out the fires of a whole army. Now and then a troop comes thundering
// across the plain: riders with lances, bows and torches, a wall of dust behind them. The horse here hears them before we do: it lifts its head and turns its ears.
// Sound leads: pop(2 + s) = a troop is nearest in s seconds, riding to the right (100 + s: to the left), pop(0..1) = the fire cracks. Without sound a troop passes by itself every minute or so.
import { projector } from '../project.js';
export const pictures = { sky: 'sky', far: 'far', plain: 'plain', camp: 'camp', campL: 'camp-l', ground: 'ground', groundA: 'ground-a', groundB: 'ground-b', horse: 'horse', horseA: 'horse-a', horseB: 'horse-b', near: 'near', nearA: 'near-a', nearB: 'near-b', riders: 'riders' };
export const steady = ['burns'];
export const paint = { x: .30, y: .30, w: .24, depth: .3 };
const MANY = 32, FIRES = 30;

export const frag = `
uniform vec2 fireAt, fireTop, burns, pot, neck, poll, ear, ear2, nose, tail, tip; uniform vec4 meteor, herd[${MANY}], dust, moves; uniform float skyline, warmth, breath;
// herd: where a rider's horse stands (x, y), how large (share of the width; minus = riding to the left), which picture (+ .5 = its light flickers) · dust: front x, rear x, y of the ground, how much
// moves: the horse's head (turn), its ear, its tail, ears turned
vec3 add(sampler2D a, sampler2D b, vec2 q, vec2 gain) { return light(a, q) * gain.x * burns.x + light(b, q) * gain.y * burns.y; }
vec2 turned(vec2 q, vec2 o, float a) { vec2 d = (q - o) * vec2(aspect, 1); return o + vec2(d.x * cos(a) - d.y * sin(a), d.x * sin(a) + d.y * cos(a)) / vec2(aspect, 1); }
// dust: rolling, higher and thinner the longer ago they passed. v = 0 at its foot
float cloud(vec2 q, float shift) {
  float way = sign(dust.x - dust.y + 1e-5), along = (dust.x - q.x) * way * aspect, len = abs(dust.x - dust.y) * aspect; if (along < -.02) return 0.;
  float age = clamp(along / .55, 0., 1.5), up = (dust.z - q.y), tall = .012 + .120 * sqrt(age), v = up / tall; if (v < -.25 || v > 1.6) return 0.;
  vec2 p = vec2(q.x * aspect * 11. + way * t * .10, q.y * 17. + t * .22) + shift; float n = fbm(p + .7 * fbm(p * 1.7 - t * .12)), soft = smoothstep(-.02, .05, along) * smoothstep(len + .75, len * .4 + .1, along);
  return clamp((n - .30 - .34 * max(0., v)) * 3., 0., 1.) * smoothstep(-.25, .12, v) * soft * dust.w; }
void main() {
  vec2 q = look(.02); vec3 s = texture(sky, q).rgb, c = s * s * g_sky * vec3(1.05, 1., 1.); float milk = clamp(dot(c, vec3(9)) - .30, 0., 1.), low = 1. - smoothstep(skyline - .16, skyline - .01, q.y), deep = 1. + .8 * mood.y;
  c += c * milk * .9 * mood.y;                             // the longer the music goes on, the deeper the sky
  c += (stars(q, 150., .085, .16, milk) + stars(q + 3.7, 300., .17, .050, milk) + stars(q + 9.1, 60., .075, .60, .2)) * low * deep;
  if (meteor.w > 0.) { vec2 d = normalize(vec2(meteor.z, .36)), p = (q - meteor.xy) * vec2(aspect, 1); float along = dot(p, d), off = abs(dot(p, vec2(-d.y, d.x))), head = meteor.w * .46;
    c += vec3(.8, .9, 1) * .8 * exp(-off * off / (px * px * 1.1)) * smoothstep(head - .16, head, along) * step(along, head) * sin(min(1., meteor.w) * 3.14) * low; }
  vec2 hz = (look(.62) - fireTop) * vec2(aspect, 1) / (fireAt.y - fireTop.y); float f = burns.x + burns.y, heat = exp(-hz.x * hz.x * 3.5) * smoothstep(.6, -.2, hz.y) * smoothstep(-3., -.6, hz.y) * f;      // the air over the fire
  vec2 wob = vec2(noise(vec2(uv.x * 90., uv.y * 60. + t * 2.6)) - .5, noise(vec2(uv.x * 70. + 7., uv.y * 50. + t * 2.1)) - .5) * .0022 * heat;
  over(c, far, look(.05) + wob, g_far, vec3(0));
  // the plain, and who crosses it
  q = look(.12) + wob; over(c, plain, q, g_plain * 2.2, vec3(0)); float veil = exp(-pow((q.y - skyline - .004) * 60., 2.)); c += vec3(.0035, .0052, .0062) * veil * (.6 + .8 * fbm(vec2(q.x * 9. + t * .02, q.y * 40.)));      // mist lies low
  if (dust.w > .001 && q.y > skyline - .24 && q.y < skyline + .12) {
    vec3 torch = vec3(0), pale = vec3(.026, .032, .036); for (int i = 0; i < ${MANY}; i++) { float w = abs(herd[i].z); if (w < 1e-4 || herd[i].w < 24.) continue; vec2 e = (q - herd[i].xy) * vec2(aspect, 1) / w + vec2(0., .62); torch += vec3(1., .42, .12) * exp(-dot(e, e) * .55) * .16 + vec3(1., .34, .08) * exp(-dot(e, e) * .08) * .030; }
    torch *= smoothstep(skyline - .24, skyline - .08, q.y) * smoothstep(skyline + .12, skyline + .06, q.y); float back = cloud(q, 0.); c = mix(c, pale + torch * 1.1, back * .80); c += torch * .10;
    for (int i = 0; i < ${MANY}; i++) {
      vec4 h = herd[i]; float w = abs(h.z); if (w < 1e-4) continue; vec2 e = (q - h.xy) * vec2(aspect, 1) / w; e.x *= sign(h.z);      // e: in heights of a picture, from the hooves
      float pic = floor(h.w), kind = floor(pic / 12.), step_ = pic - kind * 12.;
      if (abs(e.x) < .485 && e.y < .03 && e.y > -.95) { vec2 k = (vec2(step_, kind) + vec2(.5 + e.x, .96 + e.y)) / vec2(12., 3.); vec4 r = textureLod(riders, k, clamp(log2(px * 160. / w) - .6, 0., 2.)); if (r.a > .01) { vec2 l = r.rg * r.rg / r.a * g_riders;
        vec3 body = vec3(.0016, .0022, .0030) + vec3(.16, .20, .22) * l.x * .55 + (torch * .42 + vec3(1., .42, .12) * (kind > 1.5 ? .07 : .004)) * l.y * 2.6; c = mix(c, body, r.a); } }
      if (kind > 1.5) { vec2 u = e - vec2(.055, -.705); u.x += max(0., -u.y) * .0 + clamp(-u.y, -.05, .4) * .9; float lick = noise(vec2(t * 9. + h.w * 7., u.y * 14.)); float fl = exp(-dot(u * vec2(1.5, .85), u * vec2(1.5, .85)) * 260. / (.6 + lick)); c += vec3(1., .52, .16) * fl * 1.5 + vec3(1., .36, .09) * exp(-dot(u, u) * 9.) * .10; } }
    float front = cloud(q + vec2(0., -.006), 5.3); c = mix(c, pale * 1.15 + torch * 1.2, front * .42 * smoothstep(skyline - .03, skyline + .05, q.y)); }
  // the tents, with a light in them
  q = look(.26) + wob; vec3 inside = light(campL, q) * g_campL; over(c, camp, q, g_camp * 2.2, inside * warmth * .8); c += bloom(campL, q) * g_campL * warmth * .035;
  q = look(.62); over(c, ground, q, g_ground * 2.2, add(groundA, groundB, q, vec2(g_groundA, g_groundB) * 1.05));

  // the horse: its neck and head turn round the withers, ears and tail by themselves
  vec2 z = q; { vec2 up = (poll - neck) * vec2(aspect, 1); float l = length(up); up /= l; vec2 d = (q - neck) * vec2(aspect, 1); float k = smoothstep(.10, .85, dot(d, up) / l) * smoothstep(2.6, 1.9, length(d) / l); z = turned(q, neck, -moves.x * k);
    vec2 e1 = (z - ear) * vec2(aspect, 1), e2 = (z - ear2) * vec2(aspect, 1); float m = exp(-dot(e1, e1) * 16000.), m2 = exp(-dot(e2, e2) * 16000.); z.x += (moves.y * m + moves.w * (m + m2)) * .0035;
  }
  // the tail is cut out of the same picture and drawn by itself, over the hind legs: HAIR = where the gap between them runs, and how high up it begins
  const vec2 HAIR = vec2(.8589, .6134); float hang = max(0., q.y - HAIR.y) / (tip.y - HAIR.y); vec2 y_ = q + vec2(moves.z * min(hang * hang, 1.2) * .016, 0.);
  if (!(q.x > HAIR.x && q.y > HAIR.y)) over(c, horse, z, g_horse * 2.4, add(horseA, horseB, z, vec2(g_horseA, g_horseB) * 1.1));
  if (y_.x > HAIR.x && q.y > HAIR.y) over(c, horse, y_, g_horse * 2.4, add(horseA, horseB, y_, vec2(g_horseA, g_horseB) * 1.1));
  { vec2 n = turned(nose, neck, moves.x), b = (q - n) * vec2(aspect, 1) * 26.; b.x += breath * .9; b.y -= breath * .35; float w = .25 + breath * .9; c += (vec3(.02, .024, .03) + vec3(1., .5, .2) * f * .020) * exp(-dot(b, b) / (w * w)) * (.4 + fbm(b * 1.8 - t * .6)) * sin(min(1., breath) * 3.14); }

  // the fire, low and wide under the cauldron
  float tall = fireAt.y - fireTop.y; vec2 p = (q - fireAt) * vec2(aspect, -1) / tall, g = p - vec2(0, .25); c += vec3(1, .33, .07) * f * (.034 * exp(-dot(g, g) * 1.1) + .0045 * exp(-dot(g, g) * .09));
  if (abs(p.x) < .7 && p.y > -.15 && p.y < 1.) {
    vec2 pt = (q - pot) * vec2(aspect, -1) / tall; float y = max(0., p.y), v = t * 1.5, lean = (burns.y - burns.x) * .25 * y + (fbm(vec2(p.y * 1.6 - v * .8, 4.)) - .5) * .40 * y; vec2 w = vec2(p.x - lean, p.y * 1.75); w.x *= 1. - .45 * smoothstep(.40, .62, p.y);
    float n = fbm(vec2(w.x * 4.6, w.y * 2.1 - v * 2.)), m = fbm(vec2(w.x * 9.5 + 5., w.y * 4. - v * 3.1)), tongues = .50 + .62 * noise(vec2(w.x * 4.2 + 11., v * 1.1)), width = .40 * pow(max(0., 1. - w.y / (1.30 * tongues * (.72 + .32 * f))), .70);
    float d = clamp((width - abs(w.x) + (n - .5) * (.20 + .30 * w.y) + (m - .5) * .13) * 5.2 * smoothstep(-.12, .10, p.y), 0., 1.); d *= smoothstep(1.5, .45, w.y + (1. - n) * .5); d *= 1. - .85 * smoothstep(.27, .20, length(pt * vec2(1., 1.15) + vec2(0., .06))) * step(.45, p.y);      // the pot is in the way
    vec3 col = mix(vec3(1., .12, .008), vec3(1., .42, .06), smoothstep(.15, .75, d)); col = mix(col, vec3(1., .74, .30), smoothstep(.62, 1., d) * smoothstep(1.0, .0, w.y)); c = c * (1. - .35 * d) + col * d * d * (1.20 - .35 * w.y) * 1.1; }
  // steam from the cauldron, smoke further up
  vec2 sm = (q - pot) * vec2(aspect, -1) / tall; if (sm.y > -.05 && sm.y < 5.) {
    float drift = sm.y * sm.y * .09 + (fbm(vec2(sm.y * .55 - t * .15, 3.)) - .5) * 1.1 * sqrt(max(sm.y, 0.)), x = sm.x - drift, w = .16 + .20 * sm.y, puff = exp(-x * x / (w * w)) * smoothstep(-.05, .25, sm.y) * smoothstep(3.6, .8, sm.y) * smoothstep(.40, .85, fbm(vec2(x * 2.6, sm.y * 1.5 - t * .5)));
    c += (vec3(1., .44, .17) * f * .018 * exp(-max(sm.y, 0.) * 1.3) + vec3(.010, .013, .018)) * puff; }
  q = look(1.); q.x += .0016 * sin(t * .9 + q.x * 9.) * smoothstep(1., .75, q.y); over(c, near, q, g_near * 2., add(nearA, nearB, q, 1.4 * vec2(g_nearA, g_nearB)));
  o = finish(c, 2.7);
}`;

export function create(place) {
  const F = place.fire, A = place.size[0] / place.size[1], tall = F.at[1] - F.top[1], at_ = projector(place), rnd = (a, b) => a + Math.random() * (b - a), H = place.horse, S = place.riders, wide = 36 / place.camera.lens;
  let sparks = [], shoot = null, nextShoot = 9, burst = 0, was = 0, beat = null;
  let troop = null, coming = null, idle = 12;       // coming: heard already, but the one before is still about · idle: s until one passes by itself
  const horse = { head: 0, want: 0, ear: 0, tail: 0, tailV: 0, next: 4, flick: 3, swish: 5, alert: 0, breath: 0, puff: 2 };
  const fires = Array.from({ length: FIRES }, (_, i) => { const y = rnd(420, 900), x = rnd(-.155, .03) * y * wide, [X, Y] = at_(x, y, rnd(0, 3)); return { X, Y, s: rnd(.4, 1), w: rnd(0, 9), on: i / FIRES }; }).filter(f => f.X > .345 && f.X < .53);
  // a troop: where everybody is in it, in metres. It is nearest (its middle before us) `lead` seconds from now
  function ride(lead, far, now, dir = Math.random() < .5 ? 1 : -1) {
    const speed = rnd(11.5, 13), near = rnd(27, 34) * far, n = Math.round(rnd(.62, 1) * (MANY - 2)) + 2, long = n * 2.5;
    const who = Array.from({ length: n }, (_, i) => ({ x: -(i / n - .5) * long + rnd(-2, 2), y: near + rnd(0, 1) ** 1.3 * 26, p: Math.random(), pace: rnd(.93, 1.07), sway: rnd(0, 6), k: i % 6 === 2 ? 2 : Math.random() < .55 ? 0 : 1, size: rnd(.94, 1.06) }));
    if (!who.some(w => w.k === 2)) who[0].k = 2; who.sort((a, b) => b.y - a.y);
    idle = rnd(55, 95); return { dir, speed, near, who, at: now + lead, long };
  }
  const spark = (n, strong = 0) => { for (let i = 0; i < n && sparks.length < 90; i++) { const s = Math.random() < .5 ? -1 : 1; sparks.push({ x: s * rnd(.12, .34), y: .1 + Math.random() * .3, vx: s * Math.random() * (.35 + strong), vy: .8 + Math.random() * (1 + strong), age: 0, life: 1 + Math.random() * 2.2, w: Math.random() * 9, s: .6 + Math.random() }); } };
  let time = 0;
  return {
    beat(b) { beat = b; },
    pop(v) { if (v >= 2) { coming = v >= 100 ? ride(v - 100, 1, time, -1) : ride(v - 2, 1, time, 1); idle = 130; return; } spark(2 + Math.round(v * 8), v); burst = Math.max(burst, v); if (v > .7) horse.ear = 1; },
    frame(dt, t, at, m) {
      time = t; const wave = (a, s) => Math.sin(t * a + s); burst *= Math.exp(-dt * 7);
      if (m.hit > was + .2) { spark(1 + Math.round(m.hit * 4), m.hit * .5); if (m.hit > .75 && Math.random() < .3) horse.ear = 1; } was = m.hit;
      if (Math.random() < dt * (1.4 + 2.5 * m.high)) spark(1);
      if (shoot) { shoot.k += dt * 1.5; if (shoot.k > 1.15) shoot = null; } else if ((nextShoot -= dt) < 0) { nextShoot = rnd(25, 70); shoot = { x: .12 + Math.random() * .7, y: .03 + Math.random() * .14, d: Math.random() < .5 ? 1 : -1, k: .001 }; }
      const breathe = 1 + .10 * wave(1.3, 0) * wave(.37, 2) + .08 * wave(5.1, 1) * wave(2.3, 4) + .05 * wave(11.7, 3) * wave(3.9, 0) + burst * .35 + .16 * m.low + .14 * m.hit + .10 * m.unfold, side = .5 + .24 * wave(1.9, 1) * wave(.83, 5) + .12 * wave(7.3, 2) * wave(2.9, 1);
      const dots = sparks.map(s => { s.age += dt; s.vy += dt * .12; s.vx += Math.sin(s.w + t * 3 + s.y * 4) * dt * 1.1; s.x += s.vx * dt; s.y += s.vy * dt; const k = Math.max(0, 1 - s.age / s.life) * (.75 + .25 * Math.sin(t * 20 + s.w)); return { x: F.at[0] + s.x * tall / A, y: F.at[1] - s.y * tall, depth: .62, size: s.s * .0032, c: [k, .5 * k, .16 * k] }; }); sparks = sparks.filter(s => s.age < s.life);
      // an army's fires, far out: more of them the longer the music goes on
      for (const f of fires) { const k = Math.min(1, Math.max(0, (.45 + m.unfold * .8 - f.on) * 6)) * (.72 + .28 * Math.sin(t * (3 + f.s * 3) + f.w) * Math.sin(t * 1.3 + f.w * 2)) * f.s; if (k > .02) dots.push({ x: f.X, y: f.Y, depth: .08, size: .0021 + .0012 * f.s, c: [k * .75, k * .34, k * .09] }); }

      // the riders. One stride of a gallop is about half a second: if the rack has a beat near that, they ride in time with it
      const herd = new Float32Array(MANY * 4); let dust = [0, 0, 0, 0], alert = 0;
      if (coming && (!troop || t > coming.at - 6)) { troop = coming; coming = null; } if (!troop && (idle -= dt) < 0) troop = ride(10, rnd(1, 1.5), t);
      if (troop) {
        const { dir, speed, near, who, long } = troop, gone = t - troop.at, reach = near * wide * .5; let stride = .46; if (beat) { const b = beat.dur * 4; stride = [b / 4, b / 3, b / 2, b, b * 2].reduce((a, s) => (Math.abs(Math.log(s / .46)) < Math.abs(Math.log(a / .46)) ? s : a)); }
        const clock = beat ? ((performance.timeOrigin + performance.now()) / 1000 - beat.at) / stride : t / stride;
        who.forEach((w, i) => {
          const x = dir * (gone * speed + w.x + Math.sin(t * .5 * w.pace + w.sway) * 1.6), pic = Math.floor((((clock + (beat ? Math.round(w.p * 6) / 6 : w.p)) % 1 + 1) % 1) * S.steps) % S.steps, z = .55 * Math.sin(x * .021 + 1.3) * Math.sin(w.y * .024) * Math.min(1, Math.max(0, (w.y - 20) / 40)), [X, Y] = at_(x, w.y, z);
          if (X > -.1 && X < 1.1) herd.set([X, Y, dir * S.span * w.size / w.y / wide * A, w.k * 12 + pic + (w.p * .9)], i * 4);
        });
        const y = near + 8, [fx, fy] = at_(dir * (gone * speed + long / 2), y, 0), [rx] = at_(dir * (gone * speed - long / 2), y, 0), late = (gone * speed - long / 2) / reach;
        dust = [fx, rx, fy + .004, Math.min(1, Math.max(0, 1 - (late - 1.3) / 1.6))]; alert = Math.min(1, Math.max(0, 1 - Math.abs(gone) / 9)); if (dust[3] <= 0) troop = null;
      }
      // the horse: dozes, looks up, listens; a troop has all its attention
      const h = horse; h.alert += (alert - h.alert) * (1 - Math.exp(-dt * 1.2)); if ((h.next -= dt) < 0) { h.next = rnd(4, 13); h.want = Math.random() < .4 ? rnd(-.20, -.10) : rnd(-.05, .06); }
      h.head += ((h.alert > .25 ? .11 + .02 * Math.sin(t * 1.7) : h.want) + .010 * Math.sin(t * .8) - h.head) * (1 - Math.exp(-dt * (h.alert > .25 ? 2.4 : .9)));
      if ((h.flick -= dt) < 0) { h.flick = rnd(2, 9); h.ear = 1; } h.ear *= Math.exp(-dt * 4.5); if ((h.swish -= dt) < 0) { h.swish = rnd(3, 11); h.tailV += rnd(3.5, 6) * (Math.random() < .5 ? -1 : 1); } h.tailV += (-h.tail * 9 - h.tailV * 1.7) * dt; h.tail += h.tailV * dt;
      if (h.breath > 0) { h.breath += dt * .55; if (h.breath > 1) h.breath = 0; } else if ((h.puff -= dt) < 0) { h.puff = rnd(1.4, 2.6) * (1 - .4 * h.alert); h.breath = .01; }
      return { values: { fireAt: F.at, fireTop: F.top, burns: [breathe * (1 - side), breathe * side], pot: place.pot, skyline: place.skyline, warmth: .9 + .1 * wave(2.1, 3) * wave(.7, 1), meteor: shoot ? [shoot.x, shoot.y, shoot.d, shoot.k] : [0, 0, 1, 0], herd, dust,
        moves: [h.head, h.ear * Math.sin(t * 26), h.tail + .12 * Math.sin(t * .9), h.alert * .8], breath: h.breath, neck: H.neck, poll: H.poll, ear: H.ear, ear2: H.ear2, nose: H.nose, tail: H.tail, tip: H.tip }, dots, glow: breathe,
        lamp: { x: F.at[0] + (side - .5) * .02, y: F.at[1] - tall * .35, depth: .62, c: [1, .50, .17], power: Math.min(1.25, breathe * .82), reach: .34, flare: .8, tongue: 1, shade: [.20, .28, .52] } };
    },
  };
}
