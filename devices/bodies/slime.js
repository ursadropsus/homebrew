// SLIME: a lump of goo under a glass bell jar, on a walnut stand by Casa Lumen. The goo is drawn live (slime/look.js) between the
// stand and the glass; it squashes and sings exactly as the worklet does (devices/slime.js), sleeps when it has nothing to eat,
// and its eyes follow the mouse.
import { makeBody } from './body.js';
import { creatureFace } from './creatures.js';

export default await makeBody('slime', [11, 12], {
  ...creatureFace('slime', (inst, look, now, dt) => {
    const d = inst.dev, b = d?.blob, p = inst.p, s = look.s;
    s.sq ??= 0; s.hitK ??= 0;
    // squash and wobble come from the worklet while it runs; asleep it only breathes
    const sq = b && look.running ? b.x : 0.04 * Math.sin(now * 1.3);
    s.sq += (sq - s.sq) * Math.min(1, dt * 30);
    if (b?.kick) { s.hitAt = now; s.hitK = Math.min(1, b.kick * 1.2); b.kick = 0; }
    const since = now - (s.hitAt ?? -99);
    s.hitK *= Math.exp(-dt * 1.2);
    return [s.sq, b?.v ?? 0, s.hitK ?? 0, b?.vowel ?? 1.3, p.size.value, p.goo.value, look.shut, look.eyes, look.colour, since, look.level, Math.min(1, look.awake * 1.4)];
  }),
});
