// FIREFLIES: a glass lantern with a brass cage on a walnut stand by Casa Lumen. The flies are drawn live (fireflies/look.js);
// how bright each one is comes from the device (devices/fireflies.js), where they fly is worked out here: they wander, keep
// a little apart, gather closer and rise the more they are in step, and sink to the moss when they fall asleep.
import { makeBody } from './body.js';
import { creatureFace } from './creatures.js';
import { MOST } from '../fireflies.js';

const L = await (await fetch(new URL('fireflies/layout.json', import.meta.url))).json(), C = L.creature;
const X = C.x, Z = C.z, FLOOR = -C.floor, TOP = -C.top, R = C.r;

export default await makeBody('fireflies', [13, 14], {
  ...creatureFace('fireflies', (inst, look, now, dt) => {
    const d = inst.dev, s = look.s, n = inst.p.count.value;
    if (!s.flies) {
      let h = 7 + Math.round((inst.opts.seed ?? 0) * 1000);
      const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822519) + 1013904223 | 0) >>> 0) / 4294967296;
      s.flies = Array.from({ length: MOST }, () => ({ x: X + (rnd() - 0.5) * R, y: FLOOR + 20 + rnd() * 60, z: Z + (rnd() - 0.5) * R, vx: 0, vy: 0, vz: 0, w: rnd() * 100, g: 0 }));
    }
    const awake = look.awake, together = d?.together ?? 0, height = d?.height ?? -0.6;
    // where the swarm gathers: it circles slowly, higher the more in step it is
    const hy = FLOOR + 22 + (TOP - FLOOR - 50) * (0.45 + 0.4 * height), hx = X + Math.cos(now * 0.31) * R * 0.25, hz = Z + Math.sin(now * 0.31) * R * 0.25;
    const pull = 0.4 + 1.8 * together, wander = (6 + 30 * awake) * (look.running ? 1 : 0.3);
    const f = new Float32Array(32 * 4);
    for (let i = 0; i < n; i++) {
      const q = s.flies[i];
      q.w += dt * (0.7 + 0.5 * Math.sin(i));
      const ax = Math.sin(q.w * 1.3 + i) * wander + (hx - q.x) * pull, ay = Math.cos(q.w * 0.9 + i * 2) * wander * 0.7 + (hy - q.y) * pull, az = Math.sin(q.w * 1.1 + i * 3) * wander + (hz - q.z) * pull;
      const drag = Math.exp(-dt * 1.6);
      q.vx = q.vx * drag + ax * dt; q.vy = q.vy * drag + ay * dt; q.vz = q.vz * drag + az * dt;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      // stay inside the glass
      const ox = q.x - X, oz = q.z - Z, r = Math.hypot(ox, oz), lim = R - 6;
      if (r > lim) { q.x = X + ox / r * lim; q.z = Z + oz / r * lim; q.vx *= -0.3; q.vz *= -0.3; }
      q.y = Math.max(FLOOR + 8, Math.min(TOP - 6, q.y));
      // how bright: the device's flash, or a faint glow while it sleeps
      // between flashes a fly still glows a little, each at its own slow pace, or the lantern looks empty
      const ember = 0.16 + 0.06 * Math.sin(now * (0.7 + 0.13 * (i % 5)) + i * 1.7);
      const want = d && look.running ? Math.max(ember, d.flies[i].glow) : ember * 0.55;
      q.g += (want - q.g) * Math.min(1, dt * (want > q.g ? 40 : 14));
      f.set([q.x, q.y, q.z, q.g], i * 4);
    }
    return { k: [together, n, X, FLOOR, TOP, Z, R], f };
  }, { outs: ['', '', '', ''] }),
});
