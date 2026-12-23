// FIREFLIES: a glass lantern with a brass cage on a walnut stand by Casa Lumen. The flies are drawn live (fireflies/look.js);
// how bright each one is comes from the device (devices/fireflies.js), where they fly is worked out here: they wander, keep
// a little apart, gather closer and rise the more they are in step, and sink to the moss when they fall asleep.
import { makeBody } from './body.js';
import { creatureFace } from './creatures.js';
import { MOST } from '../fireflies.js';

const L = await (await fetch(new URL('fireflies/layout.json', import.meta.url))).json(), C = L.creature;
// what dark flies do to the glass round them: the live drawing only adds light (`screen`), so this lies under it and takes some away
function shadows(look, f, n) {
  const [x0, y0, x1, y1] = C.rect, w = x1 - x0, h = y1 - y0;
  let g = look.s.holes;
  if (!g) {
    if (!f.some((v, i) => i % 4 === 3 && v < 0)) return;
    const c = document.createElement('canvas'); c.className = 'holes'; c.width = w; c.height = h;
    look.box.querySelector('canvas').before(c); g = look.s.holes = c.getContext('2d');
  }
  g.clearRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const v = -f[i * 4 + 3];
    if (v <= 0) continue;
    // where a place in the glass is seen on the front (look() in critter-worker.js, turned round)
    const x = f[i * 4] - f[i * 4 + 2] * L.view.side - x0, y = -(f[i * 4 + 1] - f[i * 4 + 2] * L.view.top) - y0, r = 16 + 30 * v;
    const a = Math.min(0.92, 0.3 + v), s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, `rgba(3,1,8,${a})`); s.addColorStop(0.3, `rgba(3,1,8,${a * 0.6})`); s.addColorStop(1, 'rgba(3,1,8,0)');
    g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
}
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
    // something dark stands in the rack that they don't hear: now and then one fly goes to that side of the glass and is black for a moment
    const side = d?.scent ?? 0, lean = side && look.running && now % 11 < 3.2 ? Math.sin(Math.PI * (now % 11) / 3.2) : 0;
    for (let i = 0; i < n; i++) {
      const q = s.flies[i];
      q.w += dt * (0.7 + 0.5 * Math.sin(i));
      const drawn = i === 0 ? lean : 0;
      const ax = Math.sin(q.w * 1.3 + i) * wander * (1 - drawn) + (hx - q.x) * pull * (1 - drawn) + drawn * (X + side * (R - 8) - q.x) * 9, ay = Math.cos(q.w * 0.9 + i * 2) * wander * 0.7 + (hy - q.y) * pull, az = Math.sin(q.w * 1.1 + i * 3) * wander + (hz - q.z) * pull;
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
      // below 0 = black: a fly that turns goes out first, then comes back as its own shadow
      const dark = Math.max(d?.flies[i].dark ?? 0, Math.min(1, drawn * 1.3));
      f.set([q.x, q.y, q.z, dark ? Math.max(q.g, 0.4 * dark) * (1 - 2 * dark) : q.g], i * 4);
    }
    shadows(look, f, n);
    return { k: [together, n, X, FLOOR, TOP, Z, R], f };
  }, { outs: ['', '', '', ''] }),
});
