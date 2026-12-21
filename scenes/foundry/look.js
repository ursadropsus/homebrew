// FOUNDRY: a cast-iron hall built like a cathedral, at night in a storm. The hall is three pictures of the same haze:
// lit by the moon, by the furnaces and hot metal (they breathe), and by lightning (it flashes). Drawn here: the storm
// behind the windows with its rain, the bolt itself, the stream of metal from the ladle, smoke over it, air that
// shimmers in the heat, and sparks. The sound decides when lightning strikes (pop); the thunder follows a little later.
export const pictures = { hall: 'hall', hallF: 'hall-f', hallL: 'hall-l', near: 'near', nearF: 'near-f', nearL: 'near-l' };
export const steady = ['fire', 'flash'];

export const frag = `
uniform float fire, flash, pour, roseR; uniform vec2 lip, fill, rose; uniform vec4 bolt;            // bolt: x, top, bottom (picture), how bright
// the storm: low clouds racing, lit faintly by the moon behind them and fully by lightning
vec3 storm(vec2 q) {
  vec2 p = q * vec2(aspect, 1) * 2.2 + vec2(t * .05, 0.); float n = fbm(p + fbm(p * 1.7 - t * .03) * .9), m = fbm(p * 3. + 5. - t * .07);
  vec3 c = mix(vec3(.010, .012, .020), vec3(.030, .036, .052), smoothstep(.35, .75, n)) * (1. + .6 * m);
  c += vec3(.55, .65, .95) * flash * (.10 + .60 * smoothstep(.3, .8, n)) * (.4 + .6 * m);
  // the bolt: a crooked line down through the clouds, with branches
  if (bolt.w > .01 && q.y > bolt.y && q.y < bolt.z) {
    float k = (q.y - bolt.y) / (bolt.z - bolt.y), x = bolt.x + (fbm(vec2(q.y * 18., bolt.x * 40.)) - .5) * .09 + (noise(vec2(q.y * 90., bolt.x)) - .5) * .012;
    float d = abs(q.x - x) * aspect / px, b = exp(-d * d * .35) + .25 * exp(-d * .08);
    float x2 = x + (k - .35) * .06 * step(.35, k) * sign(bolt.x - .5); d = abs(q.x - x2) * aspect / px; b += step(.35, k) * step(k, .7) * exp(-d * d * .6) * .6;
    c += vec3(.85, .90, 1.) * b * bolt.w * 2.; }
  return c; }
void main() {
  // air shimmers over the hot metal
  vec2 q = look(.10), h = (q - fill) * vec2(aspect, 1); float heat = exp(-h.x * h.x * 90.) * smoothstep(.06, -.16, h.y) * smoothstep(-.45, -.10, h.y) * fire;
  q += vec2(noise(vec2(q.x * 60., q.y * 40. + t * 3.)) - .5, noise(vec2(q.x * 50. + 3., q.y * 30. + t * 2.6)) - .5) * .0035 * heat;
  // outside, through the windows: the storm, rain on it, old glass in front
  vec3 c = storm(q);
  float col = floor(q.x * aspect * 260. + q.y * 40.), drop = fract(q.y * 6. - t * (2.6 + hash(vec2(col, 2.)) * 1.2) + hash(vec2(col, 7.)));
  c += vec3(.35, .40, .55) * smoothstep(.97, 1., drop) * step(.55, hash(vec2(col, 3.))) * (.012 + .25 * flash);
  c *= vec3(.62, .70, .78) * (.7 + .5 * noise(q * vec2(aspect, 1) * 70.));
  // the hall: moonlight, the furnaces' light, lightning
  float f = fire * (1. + .10 * music.x) * .045, l = flash;
  vec3 k = light(hallF, q) * g_hallF * f + light(hallL, q) * g_hallL * l;
  over(c, hall, q, g_hall * 1.25, k + bloom(hallF, q) * g_hallF * f * .55 + bloom(hallL, q) * g_hallL * l * .25);
  // the stream of metal from the ladle into the mould, and the smoke that rises from it
  vec2 a = lip, b = fill; float s = (q.y - a.y) / (b.y - a.y);
  if (pour > .01 && s > -.02 && s < 1.03) {
    float x = a.x + (b.x - a.x) * (1. - (1. - clamp(s, 0., 1.)) * (1. - clamp(s, 0., 1.))), w = (1.4 + 1.6 * s) * pour, d = abs(q.x - x) * aspect / px;
    float flow = .75 + .25 * noise(vec2(s * 40. - t * 9., 0.)) + .2 * noise(vec2(s * 120. - t * 25., 3.));
    c += vec3(1., .58, .20) * exp(-d * d / (w * w)) * flow * 1.6 + vec3(1., .35, .08) * exp(-d / (w * 4.)) * .10 * pour; }
  vec2 g = (q - fill) * vec2(aspect, 1);
  c += vec3(1., .45, .14) * pour * fire * (exp(-dot(g, g) * 9000.) * .9 + exp(-dot(g, g) * 300.) * .05);            // the splash
  vec2 sp = g * vec2(1., -1.); if (sp.y > -.01 && sp.y < .5) {
    float x = sp.x - (fbm(vec2(sp.y * 6. - t * .25, 1.)) - .5) * .25 * sp.y - sp.y * .12, w = .015 + .20 * sp.y;
    float smoke = exp(-x * x / (w * w)) * smoothstep(.0, .05, sp.y) * smoothstep(.5, .15, sp.y) * smoothstep(.30, .80, fbm(vec2(x * 9., sp.y * 5. - t * .40)));
    c += mix(vec3(1., .32, .08) * .06, vec3(.05, .055, .07), smoothstep(.02, .25, sp.y)) * smoothstep(-.10, .25, 1. - sp.y * 2.) * smoke * (.6 + .5 * fire) + vec3(.4, .5, .8) * smoke * flash * .05; }
  // late in the music the rose window takes the colour of the harmony, as stained glass would in the sun
  float lit = smoothstep(.10, .80, mood.y) * (.30 + .70 * mood.x); vec4 hk = texture(hall, q);
  vec3 d = dabs(q * vec2(aspect, 1) * 160., vec2(0, 1), 9.);
  c += tone(mood.zw) * (1. - hk.a) * lit * smoothstep(.06, .0, length((q - rose) * vec2(aspect, 1)) - roseR * aspect) * (.010 + .030 * d.x * (.5 + .5 * music.y));
  // in front: the catwalk and chains
  q = look(1.);
  over(c, near, q, g_near * 1.4, light(nearF, q) * g_nearF * f + light(nearL, q) * g_nearL * l);
  o = finish(c, 2.2);
}`;

export function create(place) {
  let sparks = [], flash = 0, strikes = [], bolt = [0, 0, 0, 0], was = 0, pour = 1, pouring = true, left = 70;
  const spray = (n, [x, y], up, hot) => { for (let i = 0; i < n && sparks.length < 160; i++) sparks.push({ x, y, vx: (Math.random() - .5) * .07, vy: -(.05 + Math.random() * up), age: 0, life: .4 + Math.random() * (hot ? 1.4 : 3.5), hot, s: .5 + Math.random() }); };
  return {
    // lightning: two or three flashes close together, sometimes a bolt seen through a window
    pop(v = 1) {
      const n = 2 + (Math.random() < .5); let at = 0;
      for (let i = 0; i < n; i++) { strikes.push({ at, k: (i ? .5 + Math.random() * .5 : 1) * (.6 + .4 * v) }); at += .07 + Math.random() * .16; }
      bolt = [.15 + Math.random() * .75, .02, .16 + Math.random() * .2, 0];
    },
    frame(dt, t, at, m) {
      // the furnaces breathe, the pour comes and goes
      const wave = (a, s) => Math.sin(t * a + s);
      const fire = 1 + .08 * wave(1.1, 0) * wave(.31, 2) + .05 * wave(4.7, 1) * wave(1.9, 3) + .12 * m.low + .10 * m.hit;
      if ((left -= dt) < 0) { pouring = !pouring; left = pouring ? 50 + Math.random() * 40 : 14 + Math.random() * 20; }
      pour += (+pouring - pour) * (1 - Math.exp(-dt * (pouring ? 1.5 : .6)));
      // lightning
      let goal = 0;
      for (const s of strikes) { s.at -= dt; if (s.at < 0 && s.at > -.09) goal = Math.max(goal, s.k); }
      strikes = strikes.filter(s => s.at > -.5);
      flash = goal > flash ? goal : flash * Math.exp(-dt * 11);
      bolt[3] = flash > .3 ? flash : 0;
      // sparks: from the splash all the time, more on a hit; embers out of the furnaces
      if (pour > .3 && Math.random() < dt * 14 * pour) spray(1, place.fill, .45, true);
      if (m.hit > was + .2) spray(3 + Math.round(m.hit * 8), place.fill, .7, true);
      was = m.hit;
      for (const p of place.furnaces) if (Math.random() < dt * .8) spray(1, [p[0] + .01, p[1] - .02], .05, false);
      const dots = sparks.map(s => {
        s.age += dt;
        if (s.hot) { s.vy += dt * .35; s.x += s.vx * dt; s.y += s.vy * dt; } else { s.vy -= dt * .005; s.x += (Math.sin(s.age * 2 + s.s * 9) * .006 + .004) * dt; s.y += s.vy * dt * .25; }
        const k = Math.max(0, 1 - s.age / s.life) * (.7 + .3 * Math.sin(t * 25 + s.s * 40));
        return { x: s.x, y: s.y, depth: .1, size: (s.hot ? .0016 : .0012) * s.s, c: s.hot ? [k * 1.3, k * .62, k * .18] : [k * .7, k * .24, k * .05] };
      });
      sparks = sparks.filter(s => s.age < s.life);
      return { values: { fire, flash, pour, lip: place.ladle, fill: place.fill, bolt, rose: place.rose, roseR: place.rose_r }, dots, glow: fire * (.7 + .3 * pour) + flash * .8,
        // the hot metal lights the gear from below and to the left; lightning turns everything blue-white for a moment
        lamp: { x: place.fill[0] * .6 + place.furnaces[0][0] * .4, y: place.fill[1], depth: .1, c: [1 + flash * .3, .46 + flash * .55, .16 + flash * .9], power: Math.min(1.3, .55 * fire * (.6 + .4 * pour) + .9 * flash), reach: .40, flare: .5 + .3 * flash, shade: [.20 + flash * .4, .26 + flash * .4, .55 + flash * .4] } };
    },
  };
}
