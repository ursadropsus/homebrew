// POLYP: a specimen tube of amber fluid on a walnut stand by Casa Lumen. The creature is drawn live (polyp/look.js): each mouth
// opens as far as its voice sings (devices/polyp.js), and it breathes faster when it is fed.
import { makeBody } from './body.js';
import { creatureFace } from './creatures.js';
import { MOUTHS } from '../polyp.js';

const L = await (await fetch(new URL('polyp/layout.json', import.meta.url))).json(), C = L.creature;

export default await makeBody('polyp', [11, 14], {
  ...creatureFace('polyp', (inst, look, now, dt) => {
    const d = inst.dev, s = look.s, t = d?.ac.currentTime;
    s.open ??= Array(MOUTHS).fill(0);
    for (let i = 0; i < MOUTHS; i++) { const want = d && look.running ? d.open(i, t) : 0; s.open[i] += (want - s.open[i]) * Math.min(1, dt * 12); }
    // a heartbeat: slow while it sleeps, quicker when fed
    s.beat = ((s.beat ?? 0) + dt * (0.6 + 0.9 * look.awake)) % 1;
    const pulse = Math.exp(-((s.beat * 6) ** 2)) + 0.5 * Math.exp(-(((s.beat - 0.18) * 7) ** 2));
    return [...s.open, inst.p.mouths.value, -C.fluid, -C.floor, C.x, C.z, C.r, pulse];
  }),
});
