// CABIN: inside, at night. The room is three pictures of itself, lit by the snow outside, by the fire and by the small lamps. Drawn here: what is behind the panes (the clearing, its tree, snow that falls),
// the fire in the hearth, flames on the candles, steam over the cup. The cat breathes; a loud hit makes its ear twitch, and when the music has been quiet for a long time it stretches a little.
export const pictures = { outside: 'out', room: 'room', roomF: 'room-f', roomL: 'room-l', cat: 'cat', catF: 'cat-f', catL: 'cat-l', near: 'near', nearF: 'near-f' };
export const steady = ['burns', 'lamps'];
export const paint = { x: .14, y: .30, w: .22, depth: .3 };

export const frag = `
uniform vec2 fireAt, fireTop, lamps, star, cup; uniform float burns; uniform vec4 pane, catBox, puss; uniform vec2 wicks[5];      // puss: how deep it breathes in, its ear, a stretch, how far its foot is down
float sheet(vec2 q, float cells, float fall, float size, float seed) {
  vec2 p = q * vec2(aspect, 1) * cells; p.x += seed * 7.3 + sin(t * .23 + seed) * .8 + t * .12 * fall; p.y -= t * fall; vec2 i = floor(p); float h = hash(i + seed * 31.); if (h > .46) return 0.;
  vec2 c = .5 + .20 * vec2(sin(t * (.5 + h * 1.6) + h * 90.), cos(h * 70.)); float r = length(fract(p) - c), w = size * (.5 + 1.2 * fract(h * 57.)); return exp(-r * r / (w * w)) * (.45 + .55 * fract(h * 91.)); }
void main() {
  vec2 q = look(.3); vec3 c = vec3(0);
  if (q.x > pane.x - .02 && q.x < pane.z + .02 && q.y > pane.y - .02 && q.y < pane.w + .02) {      // through the window: everything out there is far away, so it goes by behind the panes
    vec2 f = look(.06); f = pane.xy + (f - pane.xy); float up = smoothstep(.46, .20, f.y);
    c = mix(vec3(.030, .040, .085), vec3(.006, .010, .034), up) + stars(f, 170., .10, .10, .15) * up * .5;
    over(c, outside, f, g_outside * .30, vec3(0)); vec2 s = (f - star) * vec2(aspect, 1); c += vec3(1., .62, .26) * (.05 * exp(-dot(s, s) * 900.) + .012 * exp(-dot(s, s) * 90.)) * (1. + .25 * sin(t * 1.3) + .5 * music.w);
    c += vec3(.30, .34, .46) * (sheet(f, 95., 2.2, .10, 1.) * .10 + sheet(f, 60., 2.4, .11, 2.) * .16 + sheet(f, 34., 2.1, .10, 3.) * .22);
    float cold = fbm(q * vec2(aspect, 1) * 46.), rim = max(abs(q.x - (pane.x + pane.z) * .5) / (pane.z - pane.x), abs(q.y - (pane.y + pane.w) * .5) / (pane.w - pane.y)) * 2.; c = mix(c, vec3(.10, .115, .16) * (.5 + .5 * lamps.x), smoothstep(.74, 1.25, rim + (cold - .5) * .55) * .55);      // frost creeps in from the edges
    c = c * .92 + vec3(1., .52, .18) * lamps.y * .0035; }
  // the room by three lights
  vec3 l = light(roomL, q) * g_roomL; float hot = smoothstep(.6, 2.2, l.r); vec3 small = l * lamps.y * mix(vec3(1), vec3(1.5, .80, .28), hot), mood_ = mix(vec3(1), tone(mood.zw) * 1.7, .22 * mood.y);
  float side = 1. + .16 * sin(q.x * 26. + t * 2.1) * sin(q.y * 17. - t * 1.7) * (1. - smoothstep(.0, .30, length((q - fireAt) * vec2(aspect, 1)))); vec3 own = light(roomF, q) * g_roomF * burns * side;
  over(c, room, q, g_room * 1.5, own + small * mood_ + bloom(roomL, q) * g_roomL * lamps.y * vec3(1., .60, .26) * .10);
  // the fire
  float tall = (fireAt.y - fireTop.y) * 2.; vec2 p = (q - fireAt) * vec2(aspect, -1) / tall, g = p - vec2(0, .22);
  c += vec3(1., .34, .08) * burns * (.050 * exp(-dot(g, g) * 5.) + .010 * exp(-dot(g, g) * .5));
  if (abs(p.x) < .62 && p.y > -.10 && p.y < 1.) {
    float y = max(0., p.y), v = t * 1.35, lean = (fbm(vec2(p.y * 1.6 - v * .8, 4.)) - .5) * .30 * y; vec2 w = vec2(p.x - lean, p.y) * 1.9; float n = fbm(vec2(w.x * 4.2, w.y * 2.1 - v * 2.)), m = fbm(vec2(w.x * 9. + 5., w.y * 4. - v * 3.1));
    float tongues = .60 + .60 * noise(vec2(w.x * 3.1 + 11., v * 1.1)), yy = max(0., w.y), width = .62 * pow(max(0., 1. - yy / (1.18 * tongues * (.60 + .42 * burns))), .72);
    float d = clamp((width - abs(w.x) + (n - .5) * (.24 + .34 * yy) + (m - .5) * .15) * 4.6 * smoothstep(-.12, .10, w.y), 0., 1.); d *= smoothstep(1.45, .45, yy + (1. - n) * .5);
    vec3 col = mix(vec3(1., .12, .008), vec3(1., .42, .06), smoothstep(.15, .75, d)); col = mix(col, vec3(1., .74, .30), smoothstep(.62, 1., d) * smoothstep(1., 0., yy)); c = c * (1. - .35 * d) + col * d * d * 1.05; }
  for (int i = 0; i < 5; i++) { vec2 e = (q - wicks[i]) * vec2(aspect, -1); e.x += .0016 * (noise(vec2(t * 2.2, float(i) * 9.)) - .5) * (1. + e.y * 300.); float r = length(e * vec2(1.9, e.y > 0. ? .75 : 1.5)), k = lamps.y * (.85 + .3 * noise(vec2(t * 5., float(i) * 7.))); c += (vec3(1., .72, .34) * exp(-r * r * 90000.) * 1.6 + vec3(1., .46, .13) * (.10 * exp(-r * r * 2600.) + .020 * exp(-r * r * 160.))) * k; }
  // the cat: its side goes up and down, the foot stays
  if (q.x > catBox.x && q.x < catBox.z && q.y > catBox.y && q.y < catBox.w) {
    vec2 b = (q - catBox.xy) / (catBox.zw - catBox.xy), z = q; float high = clamp((puss.w - q.y) / (puss.w - catBox.y), 0., 1.); z.y += (puss.x * .030 + puss.z * .05) * high * (catBox.w - catBox.y) * smoothstep(.10, .5, b.x + .1); z.x += (b.x - .5) * (puss.x * -.012 + puss.z * -.05) * high * (catBox.z - catBox.x);
    vec2 ear = (q - mouse_ear()) * vec2(aspect, 1); float nearEar = exp(-dot(ear, ear) * 9000.); z.x += puss.y * .004 * nearEar; z.y += abs(puss.y) * .0015 * nearEar;
    over(c, cat, z, g_cat * 1.5, light(catF, z) * g_catF * burns * 2.1 + light(catL, z) * g_catL * lamps.y * 1.2 * mood_); }
  // the air between here and there is warm
  c += vec3(1., .42, .14) * burns * .0035 * exp(-length((q - fireAt) * vec2(aspect, 1)) * 2.2);
  vec2 n1 = look(1.); vec2 st = (n1 - cup) * vec2(aspect, -1) / .055; 
  over(c, near, n1, g_near * 2.5, light(nearF, n1) * g_nearF * burns * 1.2);
  if (st.y > -.2 && st.y < 3.6 && abs(st.x) < 1.6) { float x = st.x - (fbm(vec2(st.y * .8 - t * .22, 6.)) - .5) * 1.1 * sqrt(max(st.y, 0.)), w = .20 + .16 * st.y, s = exp(-x * x / (w * w)) * smoothstep(-.1, .4, st.y) * smoothstep(3.4, .8, st.y) * smoothstep(.36, .85, fbm(vec2(x * 2.6, st.y * 1.5 - t * .5))); c += vec3(.75, .50, .32) * s * .045 * (.5 + .5 * burns); }
  o = finish(c, 2.5);
}`.replace('void main() {', 'uniform vec2 earAt; vec2 mouse_ear() { return earAt; }\nvoid main() {');

export function create(place) {
  const F = place.fire, A = place.size[0] / place.size[1], tall = (F.at[1] - F.top[1]) * 2; let sparks = [], burst = 0, was = 0, breath = 0, ear = 0, earV = 0, stretch = 0, calm = 0, next = 25, which = 0, scratch = 0;
  const spark = (n, v = 0) => { for (let i = 0; i < n && sparks.length < 60; i++) sparks.push({ x: (Math.random() - .5) * .5, y: .1 + Math.random() * .2, vx: (Math.random() - .5) * .4, vy: .5 + Math.random() * (.6 + v), age: 0, life: .5 + Math.random() * 1.1, w: Math.random() * 9, s: .5 + Math.random() }); };
  const dust = Array.from({ length: 16 }, () => ({ x: .3 + Math.random() * .6, y: .30 + Math.random() * .45, a: Math.random() * 6.3, s: Math.random() }));
  return {
    pop(v) { spark(2 + Math.round(v * 7), v); burst = Math.max(burst, v); if (v > .7) earV += (Math.random() < .5 ? -1 : 1) * 26 * v; },
    frame(dt, t, at, m) {
      const wave = (a, s) => Math.sin(t * a + s); burst *= Math.exp(-dt * 7);
      if (m.hit > was + .2) { spark(1 + Math.round(m.hit * 3), m.hit * .4); if (m.hit > .6 && t - scratch > 2.6) { scratch = t; earV += (Math.random() < .5 ? -1 : 1) * 30 * m.hit; which = Math.random() < .5 ? 0 : 1; } } was = m.hit;
      if (Math.random() < dt * 1.2) spark(1);
      // it sleeps: a breath takes about four seconds, in a little quicker than out
      breath += dt * (.235 + .02 * wave(.13, 1)); const b = breath % 1, inn = b < .42 ? .5 - .5 * Math.cos(Math.PI * b / .42) : .5 + .5 * Math.cos(Math.PI * (b - .42) / .58);
      earV += (-ear * 420 - earV * 16) * dt; ear += earV * dt; ear = Math.max(-1.5, Math.min(1.5, ear));
      calm = m.low + m.hit + m.high < .12 ? calm + dt : 0; if ((next -= dt) < 0) { next = 40 + Math.random() * 60; earV += 20; if (calm > 20) stretch = .001; }
      if (stretch) { stretch += dt / 3.4; if (stretch >= 1) stretch = 0; }
      const burns = (1 + .10 * wave(1.3, 0) * wave(.37, 2) + .07 * wave(5.1, 1) * wave(2.3, 4) + .05 * wave(11.7, 3) * wave(3.9, 0) + burst * .25 + .16 * m.low + .12 * m.hit + .10 * m.unfold) * 1.0, lamps = [1, (.92 + .05 * wave(.7, 2) + .10 * m.unfold + .05 * m.high)];
      const dots = sparks.map(s => { s.age += dt; s.vx += Math.sin(s.w + t * 3 + s.y * 4) * dt * .9; s.x += s.vx * dt; s.y += s.vy * dt; const k = Math.max(0, 1 - s.age / s.life) * (.75 + .25 * Math.sin(t * 20 + s.w)) * Math.max(0, Math.min(1, (.95 - s.y) * 4)); return { x: F.at[0] + s.x * tall / A, y: F.at[1] - s.y * tall, depth: .3, size: s.s * .0020, c: [k, .5 * k, .16 * k] }; });
      sparks = sparks.filter(s => s.age < s.life);
      for (const d of dust) { d.a += dt * (.1 + .2 * d.s); d.x += Math.sin(d.a) * dt * .004; d.y += (Math.cos(d.a * .7) * .003 - .0012) * dt; if (d.y < .28) d.y = .74; const k = (.10 + .10 * Math.sin(t * .6 + d.s * 40)) * burns; dots.push({ x: d.x, y: d.y, depth: .5, size: .0011 + .0008 * d.s, c: [k, .55 * k, .26 * k] }); }      // dust in the warm light
      return { values: { fireAt: F.at, fireTop: F.top, burns, lamps, star: place.star, cup: place.cup, pane: place.window, catBox: place.cat.box, earAt: place.cat.ears[which], wicks: place.candles.flat(), puss: [inn, ear, stretch ? Math.sin(Math.PI * stretch) ** 2 : 0, place.cat.foot[1]] }, dots, glow: burns,
        lamp: { x: F.at[0], y: F.at[1] - tall * .22, depth: .3, c: [1, .50, .17], power: .80 * burns, reach: .42, flare: .32, shade: [.24, .18, .22], tongue: 1 } };
    },
  };
}
