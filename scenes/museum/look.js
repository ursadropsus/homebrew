// MUSEUM: a drowned hall of natural history with a tree of life on its end wall, a tank in the middle, and somebody it can't catch. A bow to the end of a film of 1995; everything in it is our own.
// The hall is three pictures (the light from all around, the sun through the roof, the flash of the guns), and three of the water that mirrors it, quite still: what stirs it is drawn here.
// action.js knows what happens, actors.js draws the tank and the runner; here is the place round them: holes, dust, tracers, the lamp's beam, rings on the water.
import { projector } from '../project.js';
import { Action, HOLES, RINGS, PUFFS, SHOTS, HEATS } from './action.js';
import { createActors, assemble, SHADERS } from './actors.js';
import { Chorus, STONE, last } from './chorus.js';
export { last };
export { SHADERS };
export const pictures = { hall: 'hall', hallS: 'hall-s', hallF: 'hall-f', mirror: 'mirror', mirrorS: 'mirror-s', mirrorF: 'mirror-f' };
export const steady = ['flash', 'day', 'glare', 'sung'];
export const brushwork = { size: .0034, smear: .9, glow: .34, bristle: .28 };      // everything here is painted over once more, with one brush (../brushwork.js)
export const paint = { x: .48, y: .30, w: .24, depth: .3 };
const got = await fetch(new URL('figures.bin', import.meta.url)); if (!got.ok) throw new Error('figures.bin: ' + got.status);
const data = await got.arrayBuffer(); export const files = {}, painter = (gl, _, place) => createActors(gl, place, data);

export const frag = `
uniform sampler2D actors, actorsWet; uniform float g_actors, flash, day, stir, alarm, shore, wallY; uniform vec2 jolt; uniform vec4 holes[${HOLES}], marks[${HOLES}], rings[${RINGS}], puffs[${PUFFS}], shots[${SHOTS}], beam, muzzle; uniform float shotAge[${SHOTS}], puffWet[${PUFFS}]; uniform vec3 eye, beamC; uniform vec2 bang; uniform vec4 heats[${HEATS}]; uniform float heatAge[${HEATS}], glare, sung, sheet, quiver; uniform vec3 choirC; uniform vec2 hum;
${STONE}
// holes: where in the hall, how large · marks: where in the picture, how large there, 1 on the end wall or 2 on the side of a pillar (+ how fresh) · shots, muzzle: picture · beam: from, to
vec2 slope(vec2 w, float far) {                              // which way the water leans
  float k = stir / (1. + far * .035); vec2 g = vec2(noise(w * vec2(1.3, 2.1) + vec2(t * .31, t * .22)) - .5, noise(w * vec2(1.5, 2.6) + vec2(7. - t * .24, t * .35)) - .5) * .020 + vec2(noise(w * 5.1 + t * .8) - .5, noise(w * 5.7 - t * .7 + 9.) - .5) * .011 / (1. + far * .06); g *= .35 + k;
  if (hum.x > .01) { vec2 z = (w - vec2(.4, 24.)) * hum.y; g += hum.x * .016 / (1. + far * .03) * vec2(sin(z.x) * cos(z.y * .5) + .5 * sin(length(z) * .9 - t * 3.), cos(z.x) * sin(z.y * .5)); }      // a voice stands in the water as a pattern, finer the higher it is

  for (int i = 0; i < ${RINGS}; i++) { vec4 r = rings[i]; if (r.w < .004) continue; vec2 d = w - r.xy; float l = length(d), f = r.z * 2.1, q = l - f; if (abs(q) > 1.6) continue; g += d / max(l, .1) * cos(q * 7.) * exp(-q * q * 2.6) * r.w * exp(-r.z * .95) * .085; }
  return g; }
float seg(vec2 p, vec2 a, vec2 b, out float k) { vec2 d = b - a, e = p - a; k = clamp(dot(e, d) / max(dot(d, d), 1e-6), 0., 1.); return length(e - d * k); }
void main() {
  vec2 q = look(.3) + jolt, A = vec2(aspect, 1);
  // the air is hot where a round went, and rises: what is behind it shivers
  for (int i = 0; i < ${HEATS}; i++) { float a = heatAge[i], s; if (a >= 1.) continue; vec2 p = q + vec2(0., a * .03); float d = seg(p * A, heats[i].xy * A, heats[i].zw * A, s), w = exp(-d * d * 5200.) * (1. - a) * (1. - a) * .007; if (w < 1e-4) continue; q += w * (vec2(noise(q * vec2(70., 45.) + vec2(0., t * 7.)), noise(q * vec2(60., 50.) + vec2(9., t * 8.))) - .5); }
  vec3 way = ray(q), c;
  // the sky over the broken roof
  float cl = fbm(vec2(q.x * 5. + t * .012, q.y * 9.)); c = mix(vec3(.30, .45, .62), vec3(.66, .78, .90), smoothstep(.35, .75, cl)) * (.75 + .35 * day);
  // the water: the hall upside down in it, pushed about by every wave, and the tank and her
  if (way.z < 0.) {
    float far = -eye.z / way.z; vec2 w = eye.xy + way.xy * far, g = slope(w, far), m = q + vec2(g.x * .55, g.y * 1.25); m.y = max(m.y, shore + abs(m.y - shore) * .2);
    vec3 r = light(mirror, m) * g_mirror + light(mirrorS, m) * g_mirrorS * day + light(mirrorF, m) * g_mirrorF * flash * .10; vec4 k = texture(actorsWet, m); float a = k.a; if (a > .003) r = r * (1. - a) + k.rgb * k.rgb / a * g_actors * .62;
    float up = clamp(g.y * 14., -.6, 1.); c = r * (1. + .35 * up) + vec3(.045, .065, .080) * max(0., up) * (.5 + day * .5) + vec3(.002, .006, .007); }
  vec4 k = texture(hall, q); float stone = k.a; vec3 l = k.a > .003 ? k.rgb * k.rgb / k.a : vec3(0), h = l * g_hall * k.a + light(hallS, q) * g_hallS * day * (.93 + .14 * fbm(vec2(q.x * 7. - t * .05, q.y * 5. + t * .03))) + light(hallF, q) * g_hallF * flash * .13;
  // holes shot into the stone: worked out on the stone itself, so they lie on it
  for (int i = 0; i < ${HOLES}; i++) {
    vec4 e = holes[i], n = marks[i]; if (e.w < .005) continue; vec2 near = (q - n.xy) * A; if (dot(near, near) > n.z * n.z * 5.) continue; bool wall = n.w < 1.5; float far = wall ? (e.y - eye.y) / way.y : (e.x - eye.x) / way.x; if (far < 0.) continue;
    vec3 w = eye + way * far - e.xyz; vec2 u = wall ? w.xz : w.yz; float an = atan(u.y, u.x); vec2 own = e.xz * 5. + e.y * 3.; float rag = .55 + .85 * fbm(u * 2.6 / e.w + own) + .20 * sin(an * 2. + own.x), d = length(u * vec2(1., .82)) / (e.w * rag);      // broken stone: no two alike

    float in_ = smoothstep(1.02, .86, d), rim = smoothstep(.5, .98, d) * in_, lit = dot(normalize(u + 1e-4), wall ? vec2(.45, -.89) : vec2(.30, -.95)); float fresh = clamp(1. - fract(n.w), 0., 1.);
    vec3 brick = vec3(.80, .60, .51) * (.42 + .38 * noise(u * vec2(9., 15.) + own) + .25 * step(.86, fract(u.y * 5.5 + own.y)));      // under the stone it's brick
    h *= mix(vec3(1.), brick, in_) + rim * lit * .42 + .15 * smoothstep(1.7, 1., d) * (1. - in_) * smoothstep(.45, .6, noise(u * 11. + own)); h += vec3(1., .42, .12) * in_ * exp(-d * d * 2.) * pow(fresh, 5.) * .35; }
  if (sung > .004 && stone > .01) { float z = upon(way), b = sheet - z; h = h * (1. - .5 * sung) + l * g_hall * k.a * choirC * sung * (b > 0. ? 20. * exp(-b * .5) + 2.5 : 20. * exp(b * 1.4)); }      // the note's own light on the stone, up to where it stands
  c = c * (1. - stone) + h;
  // the lamp on what it falls on, before anybody stands in front of it
  vec2 to = (q - beam.zw) * A * vec2(1., 1.25); float spot = exp(-dot(to, to) * 210.); c *= 1. + spot * 1.5 * beamC;
  over(c, actors, q, g_actors, vec3(0));
  // its beam through the haze
  { vec2 p = q * A, a = beam.xy * A, b = beam.zw * A; vec2 d = b - a; float L = length(d); d /= max(L, 1e-3); float along = dot(p - a, d), off = abs(dot(p - a, vec2(-d.y, d.x))), wide = .006 + max(along, 0.) * .085; if (along > 0.) c += beamC * exp(-off * off / (wide * wide)) * smoothstep(0., .02, along) * exp(-along * 2.6) * (.014 / (wide + .05)) * (.7 + .6 * fbm(p * 9. + vec2(t * .15, -t * .1))) * .55;
    float r = length(p - a); c += beamC * (exp(-r * r * 5200.) * .8 + exp(-r * 38.) * .10); }
  // what the guns do to the air: tracers, fire at their mouths, stone dust and spray
  for (int i = 0; i < ${SHOTS}; i++) { float a = shotAge[i], s; if (a >= 1.) continue; float d = seg(q * A, shots[i].xy * A, shots[i].zw * A, s) / px, head = a * 1.5; c += vec3(1., .66, .30) * exp(-d * d * .16) * smoothstep(head - .55, head, s) * step(s, head) * 1.3 * (1. - a * .5); }
  for (int i = 0; i < 2; i++) { vec2 e = (q - (i == 0 ? muzzle.xy : muzzle.zw)) * A; float b = i == 0 ? bang.x : bang.y; if (b < .03) continue; float r = length(e), an = atan(e.y, e.x); c += b * (vec3(1., .72, .38) * exp(-r * r * 2600.) * 2.2 + vec3(1., .50, .18) * exp(-r * (52. + 26. * sin(an * 6. + t * 40.))) * .9 + vec3(1., .5, .2) * exp(-r * 9.) * .05); }
  for (int i = 0; i < ${PUFFS}; i++) { vec4 p = puffs[i]; if (p.w >= 1.) continue; float wet = puffWet[i], grow = p.z * (.35 + .9 * sqrt(p.w)); vec2 e = (q - p.xy) * A / grow; e.y += wet > .5 ? .55 - p.w * .4 : p.w * .35; if (wet > .5) e.x *= 1.9; float r = dot(e, e); if (r > 4.) continue;
    float n = fbm(e * 1.7 + float(i) * 7. + vec2(0., p.w * 1.6)), a = clamp((exp(-r * 1.8) * 1.5 - .25 + (n - .5) * 1.1), 0., 1.) * (1. - p.w) * (1. - p.w); c = mix(c, (wet > .5 ? vec3(.34, .42, .47) : vec3(.33, .33, .31)) * (.35 + .65 * day) + vec3(1., .6, .3) * flash * .25, a * (wet > .5 ? .65 : .8)); }
  // it looks at us: its lamp in the lens. It swells and fades as its head turns, it never blinks
  if (glare > .004) { vec2 L = beam.xy, e = (q - L) * A; float r = length(e), an = atan(e.y, e.x); vec3 w = beamC * glare;
    c += w * (exp(-r * r * 240.) * 1.6 + exp(-r * 6.5) * .30 + exp(-abs(e.y) * 330.) * exp(-abs(e.x) * 2.0) * .85 + exp(-abs(e.y) * 60.) * exp(-abs(e.x) * 1.5) * .07 + pow(.5 + .5 * sin(an * 9. + sin(an * 4.) + t * .2), 8.) * exp(-r * 9.) * .5);
    for (int i = 0; i < 5; i++) { float f = i == 0 ? .35 : i == 1 ? .62 : i == 2 ? 1.25 : i == 3 ? 1.6 : 2.05, R = i == 2 ? .035 : i == 4 ? .15 : .05 + .016 * float(i); float d = length((q - mix(L, vec2(.5), f)) * A) / R; c += w * mix(vec3(.35, .8, 1.), vec3(1., .5, .3), fract(f * 1.7)) * (smoothstep(1., .93, d) * .035 + exp(-pow((d - .96) * 16., 2.)) * .05); } }
  // the harmony's colour, only in the haze and only late
  c += tone(mood.zw) * .010 * mood.y * smoothstep(.75, .1, q.y);
  vec3 z = clamp(develop(c, 1.6), 0., 1.); z += (z * z * (3. - 2. * z) - z) * .72; o = vec4(z, 1);
}`;

export function create(place) {
  const pic = projector(place), CX = place.camera.x, at = p => pic(p[0] - CX, p[1], p[2]), wide = 36 / place.camera.lens, A = place.size[0] / place.size[1], act = new Action(place, at), choir = new Chorus(), size = (r, p) => r / Math.max(4, p[1]) / wide * A;
  const clock = () => (performance.timeOrigin + performance.now()) / 1000, motes = Array.from({ length: 46 }, () => ({ x: Math.random() * 14 - 6, y: 9 + Math.random() * 22, z: Math.random() * 9, w: Math.random() * 9, s: .5 + Math.random() })); let sun = 1;
  return {
    act, choir, beat(b) { act.beat = b; }, tell(m) { if (m.struck) act.strike(m.struck.kind, m.struck.at); if (m.hands !== undefined) act.hands(m.hands); if (m.sung !== undefined) choir.tell(m.sung, clock()); },
    pop(v) { if (v < 2) { const x = -4 + Math.random() * 9, y = 10 + Math.random() * 14; act.ring(x, y, .35 * v + .15); } },      // a drop from the roof was heard
    frame(dt, t, _, m) {
      choir.step(dt, clock(), t); act.sung = choir; act.step(dt, clock(), m); const S = choir.s, tint = choir.tint; sun += ((.80 + .22 * Math.sin(t * .11) * Math.sin(t * .047 + 1) + .12 * m.level) * (1 - .52 * S) - sun) * (1 - Math.exp(-dt * (.8 + 1.6 * S)));      // the day steps back for a voice
      const tank = act.tankNow, her = act.herNow, { lamp, guns, ahead } = assemble(place.figures, tank, her), fix = (n, k, list, f, none = 0) => { const o = new Float32Array(n * k).fill(none); list.slice(-n).forEach((q, i) => o.set(f(q), i * k)); return o; }, G = guns.map(at), a = act.alarm;
      const beamC = [.75 + .35 * a, .92 - .30 * a, 1.05 - .62 * a].map(v => v * (.75 + .25 * m.level)), shake = act.jolt * .0016, L = at(lamp), to = at(act.aim);
      const toEye = [CX - lamp[0], -lamp[1], place.camera.height - lamp[2]], far = Math.hypot(...toEye), looks = toEye.reduce((s, v, i) => s + v / far * ahead[i], 0), glare = Math.max(0, Math.min(1, (looks - .93) / .06)) ** 1.5;
      const dots = act.chips.map(c => { const [x, y] = at(c.p), k = Math.max(0, 1 - c.age / c.life), d = c.hot ? [1.1 * k, .55 * k, .18 * k] : c.wet ? [.24 * k, .30 * k, .34 * k] : [.30 * k, .30 * k, .28 * k]; return { x, y, depth: .3, size: Math.max(.0011, size(.055 * c.s, c.p) / A * 1.6), c: d }; });
      for (const q of motes) { const p = [q.x + Math.sin(t * .13 + q.w) * .8, q.y, ((q.z + t * .05 * q.s) % 9 + 9) % 9], [x, y] = at(p), k = .05 * q.s * sun * (.6 + .4 * Math.sin(t * .7 + q.w * 3)); dots.push({ x, y, depth: .3, size: .0010 + .0006 * q.s, c: [k, k * 1.05, k * 1.05] }); }
      const f = act.flash, sunAt = [.46, .02], g = G[act.side], w = f / (f + .35);
      return { values: { ...choir.values(at, (r, p) => size(r, p)), tank, her, stones: act.stonesNow, glare, heats: fix(HEATS, 4, act.heats, q => [...G[q.side], ...at(q.p)]), heatAge: fix(HEATS, 1, act.heats, q => [q.age], 1), aim: act.aim.slice(), flash: f, day: sun, stir: act.stir, alarm: a, eye: [CX, 0, place.camera.height], shore: at([0, place.hall.long - 1, 0])[1], wallY: place.tree.y, jolt: [shake * Math.sin(t * 71), shake * Math.sin(t * 83 + 2)], beamC, beam: [...L, ...to], muzzle: G.flat(), bang: [...act.bang],
        holes: fix(HOLES, 4, act.holes, q => [...q.p, q.r * Math.min(1, q.left * 3)]), marks: fix(HOLES, 4, act.holes, q => [...at(q.p), size(q.r, q.p), q.kind + Math.min(.98, q.age / 2.5)]), rings: fix(RINGS, 4, act.rings, q => [q.x, q.y, q.age, q.k]), puffs: fix(PUFFS, 4, act.puffs, q => [...at(q.p), size(q.size, q.p), q.age], 1), puffWet: fix(PUFFS, 1, act.puffs, q => [q.wet ? 1 : 0]),
        shots: fix(SHOTS, 4, act.shots, q => [...G[q.side], ...at(q.p)]), shotAge: fix(SHOTS, 1, act.shots, q => [q.age], 1) },
        dots, glow: .6 * sun + f * .6, lamp: { x: sunAt[0] + (g[0] - sunAt[0]) * w, y: sunAt[1] + (g[1] - sunAt[1]) * w, depth: .3, c: [.80 + .25 * w, .93 - .28 * w, 1 - .62 * w].map((v, i) => v + (tint[i] * 1.15 - v) * .8 * S * (1 - w)), power: Math.min(1.25, .62 * sun + .75 * f + .42 * S), reach: .44, flare: .35 + .3 * f, shade: [.16, .24, .32] } };
    },
  };
}
