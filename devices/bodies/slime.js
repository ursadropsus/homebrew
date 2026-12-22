// SLIME: a lump of goo under a glass bell jar, on a walnut stand by Casa Lumen. The goo is drawn live (slime/look.js) between the
// stand and the glass; it squashes and sings exactly as the worklet does (devices/slime.js), sleeps when it has nothing to eat,
// and its eyes follow the mouse.
import { makeBody } from './body.js';
import { creatureFace } from './creatures.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');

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
    // being tickled (devices/tickle.js): it shivers, blushes and opens its eyes wide; an EARGASM turns it to jelly, eyes shut
    const tk = look.running ? d?.tickle : null, held = tk?.phase === 'held', bliss = tk?.phase === 'bliss' ? Math.exp(-Math.max(0, tk.since - 1.8) * 0.5) : 0;
    const ease = (key, to, rate) => (s[key] = (s[key] ?? 0) + (to - (s[key] ?? 0)) * Math.min(1, dt * rate));
    ease('shiver', still.matches ? 0 : held ? 1 : tk?.shiver ?? 0, 22);
    ease('hot', tk ? Math.max(tk.excited, held ? 1 : 0, tk.phase === 'bliss' ? 0.8 : 0) : 0, 4);
    ease('jelly', bliss * (still.matches ? 0.25 : 1), 9);
    ease('wide', held ? 1 : bliss > 0.1 || !tk || tk.phase === 'spent' ? 0 : Math.max(tk.near * 0.7, tk.excited * 0.5, tk.shiver * 0.8), 12);
    const droop = held ? 0 : bliss > 0.1 ? 1 : tk?.phase === 'bliss' ? 0.55 : tk?.phase === 'spent' ? 0.3 : 0;
    ease('droop', droop, 5);
    const k6 = Math.max(look.shut, s.droop) * (held ? 0 : 1);
    return [s.sq, b?.v ?? 0, s.hitK ?? 0, b?.vowel ?? 1.3, p.size.value, p.goo.value, k6, look.eyes, look.colour, since, look.level, Math.min(1, look.awake * 1.4), s.shiver, s.hot, s.jelly, s.wide];
  }),
});
