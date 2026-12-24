// PINES: a clearing in deep snow at the blue hour. The lamps on the tree take turns, snow falls near and far, smoke goes up from the cabin.
// Three boxes stand under the tree, each a cut-out of its own: the page tells how they are ({ boxes: { a: 'full' or 'open' } }) and moves them ({ nudge: 'a', by }).
// Which three is told too ({ set: 1 } = the second set, stage-worker.js changes the pictures): a, b and c are the places, left to right.
export const steady = ['lights'];
export const pictures = { sky: 'sky', far: 'far', trees: 'trees', ground: 'ground', groundA: 'ground-a', groundB: 'ground-b', near: 'near', fullA: 'full-a', openA: 'open-a', fullB: 'full-b', openB: 'open-b', fullC: 'full-c', openC: 'open-c' };
export const sets = [{ fullA: 'full-a', openA: 'open-a', fullB: 'full-b', openB: 'open-b', fullC: 'full-c', openC: 'open-c' }, { fullA: 'full-d', openA: 'open-d', fullB: 'full-e', openB: 'open-e', fullC: 'full-f', openC: 'open-f' }];
export const paint = { x: .40, y: .36, w: .26, depth: .6 };

export const frag = `
uniform vec2 lights, star, mid, lantern, chimney; uniform vec4 panes, rectA, rectB, rectC, poseA, poseB, poseC;
// a box: moved, turned round the middle of its foot. pose: x, y, angle, how much light comes out of it
void boxed(inout vec3 c, sampler2D s, float gain, vec4 r, vec4 pose, vec2 q) {
  vec2 foot = vec2((r.x + r.z) * .5, r.w), p = (q - foot - pose.xy) * vec2(aspect, 1); float a = pose.z, k = cos(a), d = sin(a); p = vec2(k * p.x + d * p.y, k * p.y - d * p.x) / vec2(aspect, 1) + foot;
  vec2 u = (p - r.xy) / (r.zw - r.xy); if (u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) over(c, s, u, gain * (.80 + .24 * (lights.x + lights.y) + pose.w * .5), vec3(0)); }
vec3 halo(vec2 q, vec2 at, vec3 col, float size) { vec2 d = (q - at) * vec2(aspect, 1) / size; float r = dot(d, d); return col * (exp(-r * 3.) * .8 + .22 / (1. + r * 5.)) * smoothstep(5., 1., r); }
// one sheet of falling snow; cells across the window, how fast it falls, how large a flake is
float flakes(float cells, float fall, float size, float seed) {
  vec2 p = vec2(uv.x * crop.x / crop.y * aspect, uv.y) * cells; p.x += seed * 7.3 + mouse.x * size * 1.4 + sin(t * .23 + seed) * .8 + t * .10 * fall; p.y -= t * fall; p.y += scroll * size * 3.;
  vec2 i = floor(p); float h = hash(i + seed * 31.); if (h > .42) return 0.; vec2 c = .5 + .20 * vec2(sin(t * (.5 + h * 1.6) + h * 90.), cos(h * 70.)); float r = length(fract(p) - c), w = size * (.5 + 1.2 * fract(h * 57.));
  return exp(-r * r / (w * w)) * smoothstep(.30, .20, r) * (.45 + .55 * fract(h * 91.)); }
void main() {
  vec2 q = look(.03); vec3 s = texture(sky, q).rgb, c = s * s * g_sky * .85; float low = 1. - smoothstep(.12, .40, q.y);
  c += (stars(q, 150., .10, .10, .1) + stars(q + 9.1, 60., .07, .40, .2)) * low * .9;
  over(c, far, look(.08), g_far, vec3(0));
  q = look(.26); vec2 sm = (q - chimney) * vec2(aspect, -1) / .10;                          // smoke, leaning with the air
  over(c, trees, q, g_trees * .93 + .05 * g_trees * noise(vec2(t * 2.3, 1.)), vec3(0));
  if (sm.y > -.1 && sm.y < 4.5) { float x = sm.x - sm.y * sm.y * .10 - (fbm(vec2(sm.y * .7 - t * .10, 2.)) - .5) * .9 * sqrt(max(sm.y, 0.)), w = .10 + .20 * sm.y; float puff = exp(-x * x / (w * w)) * smoothstep(-.1, .25, sm.y) * smoothstep(4.4, .8, sm.y) * smoothstep(.30, .85, fbm(vec2(x * 2.4, sm.y * 1.4 - t * .30))); c = mix(c, vec3(.16, .15, .22), puff * .42); }
  c += (halo(q, panes.xy, vec3(1., .46, .13), .034) + halo(q, panes.zw, vec3(1., .46, .13), .034)) * .22;
  q = look(.62); vec3 hue = mix(vec3(1), tone(mood.zw) * 1.7, .30 * mood.y), own = light(groundA, q) * g_groundA * lights.x + light(groundB, q) * g_groundB * lights.y;
  float hot = smoothstep(.45, .95, max(own.r / (g_groundA * lights.x + .001), own.r / (g_groundB * lights.y + .001))); own *= mix(vec3(1), vec3(2.6, 1.15, .34), hot);      // the lamps themselves are too bright for a picture: their colour comes back here
  over(c, ground, q, g_ground, own * hue * 1.0);
  c += (bloom(groundA, q) * g_groundA * lights.x + bloom(groundB, q) * g_groundB * lights.y) * hue * vec3(1., .72, .42) * .62;
  if (q.y > .60) {                                                                          // the snow glitters
    vec2 g = q * vec2(aspect, 1) * 520., i = floor(g); float h = hash(i); if (h > .985) { float tw = pow(max(0., sin(t * (.6 + 2. * hash(i + 3.)) + h * 4000. + mouse.x * 9.)), 18.); vec2 d = fract(g) - .5; c += mix(vec3(.55, .72, 1), vec3(1., .72, .42), smoothstep(.30, .0, length((q - mid) * vec2(aspect, 1.)) - .1)) * tw * exp(-dot(d, d) * 26.) * .55 * smoothstep(.60, .70, q.y); } }
  c += halo(q, star, vec3(1., .66, .28), .075) * (.30 + .10 * sin(t * 1.3) + .25 * music.w) + halo(q, lantern, vec3(1., .48, .15), .06) * (.26 + .05 * noise(vec2(t * 6., 4.)));
  if (poseA.w < -.5) boxed(c, openA, g_openA, rectA, vec4(poseA.xyz, 0.), q); else boxed(c, fullA, g_fullA, rectA, poseA, q);
  if (poseC.w < -.5) boxed(c, openC, g_openC, rectC, vec4(poseC.xyz, 0.), q); else boxed(c, fullC, g_fullC, rectC, poseC, q);
  if (poseB.w < -.5) boxed(c, openB, g_openB, rectB, vec4(poseB.xyz, 0.), q); else boxed(c, fullB, g_fullB, rectB, poseB, q);
  float warm = exp(-dot((q - mid) * vec2(aspect, 1.), (q - mid) * vec2(aspect, 1.)) * 14.) * (lights.x + lights.y) * .5; vec3 cold = vec3(.26, .32, .46), snow_ = mix(cold, vec3(.75, .50, .30), warm);
  c += snow_ * (flakes(34., 1.7, .10, 1.) * .20 + flakes(22., 1.9, .11, 2.) * .30);
  over(c, near, look(1.), g_near * 1.1, vec3(0));
  c += snow_ * (flakes(12., 1.55, .10, 3.) * .42 + flakes(6., 1.15, .12, 4.) * .26);
  o = finish(c, 2.15);
}`;

// where the pictures of open boxes are differs from the closed ones: each has its own rectangle
export function create(place) {
  const { tree, boxes, branches } = place, KEYS = ['a', 'b', 'c'], how = Object.fromEntries(KEYS.map(k => [k, { state: 'full', a: 0, v: 0, y: 0, w: 0, warm: 0, over: false }]));
  let powder = [], turn = 0, ids = ['a', 'b', 'c'];
  const fall = (x, y, n, depth, wide) => { for (let i = 0; i < n && powder.length < 140; i++) powder.push({ x: x + (Math.random() - .5) * wide, y: y + Math.random() * .01, vx: (Math.random() - .5) * .02, vy: Math.random() * .03, age: 0, life: 1.4 + Math.random() * 1.6, s: .5 + Math.random(), depth }); };
  return {
    tell(m) {
      if (m.set != null) ids = m.set ? ['d', 'e', 'f'] : ['a', 'b', 'c'];
      for (const k in m.boxes ?? {}) if (how[k]) how[k].state = m.boxes[k];
      if ('over' in m) for (const k of KEYS) how[k].over = m.over === k;
      if (how[m.nudge]) { const b = how[m.nudge]; b.v += (Math.random() < .5 ? -1 : 1) * 1.5 * (m.by ?? 1); b.w -= .10 * (m.by ?? 1); }
    },
    pop(v) { const [x, y] = Math.random() < .5 ? branches[Math.random() * branches.length | 0] : [.1 + Math.random() * .8, .05 + Math.random() * .05]; fall(x, y, 14 + Math.round(v * 26), y < .12 ? .95 : .62, .02 + v * .03); },
    frame(dt, t, at, m) {
      // the lamps: two halves that take turns, slowly; a hit in the music gives a little push
      const wave = .5 + .5 * Math.sin(t * .85), soft = wave * wave * (3 - 2 * wave), up = .92 + .12 * m.low + .16 * m.hit + .10 * m.unfold, flick = 1 + .03 * Math.sin(t * 9.1) * Math.sin(t * 3.7), lights = [(.42 + .62 * soft) * up * flick, (.42 + .62 * (1 - soft)) * up];
      turn += dt; const pose = {};
      for (const k of KEYS) {                                                              // each box on a stiff spring; under the mouse it leans up a little and gets warm
        const b = how[k], n = Math.max(1, Math.ceil(dt / .008)); for (let i = 0; i < n; i++) { const h = dt / n; b.v += (-b.a * 520 - b.v * 7) * h; b.a += b.v * h; b.w += ((b.over ? -.010 : 0) - b.y) * 420 * h - b.w * 17 * h; b.y += b.w * h; } b.y = Math.min(0, b.y); b.warm += ((b.over ? 1 : 0) - b.warm) * (1 - Math.exp(-dt * 8));
        pose[k] = [0, b.y, b.a * (b.state === 'open' ? .2 : 1), b.state === 'open' ? -1 : b.warm];
      }
      const dots = powder.map(p => { p.age += dt; p.vy += dt * .16; p.vy *= Math.exp(-dt * 1.2); p.vx += Math.sin(p.s * 40 + t * 3) * dt * .02; p.x += p.vx * dt; p.y += p.vy * dt; const k = Math.min(1, p.age * 6) * Math.max(0, 1 - p.age / p.life) * .16; return { x: p.x, y: p.y, depth: p.depth, size: .0022 + p.s * .0030, c: [k, k * 1.08, k * 1.3] }; }); powder = powder.filter(p => p.age < p.life);
      const rect = k => boxes[`${how[k].state === 'open' ? 'open' : 'full'}-${ids[KEYS.indexOf(k)]}`], all = lights[0] + lights[1];
      return { values: { lights, star: tree.top, mid: tree.mid, lantern: place.lantern, chimney: place.chimney, panes: [...place.windows[0], ...place.windows[1]], rectA: rect('a'), rectB: rect('b'), rectC: rect('c'), poseA: pose.a, poseB: pose.b, poseC: pose.c }, dots, glow: .75 * all,
        lamp: { x: tree.mid[0], y: tree.mid[1], depth: .62, c: [1, .60, .28], power: .36 * all, reach: .34, flare: .5, shade: [.26, .32, .62] } };
    },
  };
}
