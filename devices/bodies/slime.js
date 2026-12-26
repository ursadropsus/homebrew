// SLIME: a lump of goo under a glass bell jar, on a walnut stand by Casa Lumen. The goo is drawn live (slime/look.js) between the
// stand and the glass; it squashes and sings exactly as the worklet does (devices/slime.js), sleeps when it has nothing to eat,
// and its eyes follow the mouse.
import { makeBody } from './body.js';
import { creatureFace } from './creatures.js';
import { SUGARS } from '../sugars.js';

const LATER = [3, 6, 10], GLOW = ['street', 'burnt', 'sea', 'violet', 'steppe'];      // when the little ones repeat a hit, in 16ths (KIDS in kit/worklets/slime.js)
const still = matchMedia('(prefers-reduced-motion: reduce)');

export default await makeBody('slime', [11, 12], {
  ...creatureFace('slime', (inst, look, now, dt) => {
    const d = inst.dev, b = d?.blob, p = inst.p, s = look.s;
    s.sq ??= 0; s.hitK ??= 0;
    // squash and wobble come from the worklet while it runs; asleep it only breathes
    const sq = b && look.running ? b.x : 0.04 * Math.sin(now * 1.3);
    s.sq += (sq - s.sq) * Math.min(1, dt * 30);
    if (b?.kick) { s.hitAt = now; s.hitK = Math.min(1, b.kick * 1.2); if (p.street.value) LATER.forEach((n, i) => { s.later ??= []; if (s.later.length < 40) s.later.push([now + n * 15 / inst.dev.host.tempo.value, i, s.hitK]); }); b.kick = 0; }
    const since = now - (s.hitAt ?? -99);
    s.hitK *= Math.exp(-dt * 1.2);
    // being tickled (devices/tickle.js): it shivers, blushes and opens its eyes wide; an EARGASM turns it to jelly, eyes shut
    const tk = look.running ? d?.tickle : null, held = tk?.phase === 'held', bliss = tk?.phase === 'bliss' ? Math.exp(-Math.max(0, tk.since - 1.8) * 0.5) : 0;
    const ease = (key, to, rate) => (s[key] = (s[key] ?? 0) + (to - (s[key] ?? 0)) * Math.min(1, dt * rate));
    ease('shiver', still.matches ? 0 : held ? 1 : tk?.shiver ?? 0, 22);
    ease('hot', tk ? Math.max(tk.excited, held ? 1 : 0, tk.phase === 'bliss' ? 0.8 : 0) : 0, 4);
    ease('jelly', bliss * (still.matches ? 0.25 : 1), 9);
    ease('wide', held ? 1 : bliss > 0.1 || !tk || tk.phase === 'spent' ? 0 : Math.max(tk.near * 0.7, tk.excited * 0.5, tk.shiver * 0.8) * (1 - 0.8 * (s.melt ?? 0)) + 0.6 * (s.up ?? 0), 12);
    // what it wants, by its body: too slow and it stretches up and rocks at exactly the pace it would like; too fast and it ducks,
    // eyes squeezed; just right and it melts, swaying along
    const mood = tk?.mood ?? 0, good = tk?.stroked && tk.felt.kind === 'good' ? 1 : 0;
    ease('up', Math.max(0, mood), 6); ease('duck', Math.max(0, -mood), 14); ease('melt', good, 4);
    s.beat = (s.beat ?? 0) + dt / (tk?.want ?? 2);
    s.lean = Math.sin(s.beat * 6.283) * (0.38 * s.up + 0.1 * s.melt) * (still.matches ? 0.4 : 1);
    const pose = -0.45 * s.up + 0.6 * s.duck + 0.12 * s.melt;
    const droop = held ? 0 : bliss > 0.1 ? 1 : tk?.phase === 'bliss' ? 0.55 : tk?.phase === 'spent' ? 0.3 : Math.max(s.duck > 0.15 ? 1 : 0, 0.5 * s.melt);
    ease('droop', droop, s.duck > 0.15 ? 16 : 5);
    const k6 = Math.max(look.shut, s.droop) * (held ? 0 : 1);
    // sugar (sugars.js): a cube held near it and it opens wide; what it ate dissolves in it, and its colour spreads. f[0] = colour and how much, f[1] = moon, iron, pink, gape, f[2] = the cube's colour, seconds since the bite, f[3] = little ones, how high each of them hops, f[4] = burnt, sea, violet, steppe
    ease('gape', inst.offer ?? 0, 14); const felt = d?.felt ?? 1, tint = [0, 0, 0]; let much = 0; const ate = d?.ate, bite = ate ? (performance.now() - ate.t) / 1000 : 99, mixed = (list, to) => { let a = 0; for (const [i, n] of list) { SUGARS[i].tint.forEach((v, j) => { to[j] += v * n; }); a += n; } return a; };
    much = mixed([...SUGARS.flatMap((q, i) => (q.sound && p[q.sound].value ? [[i, p[q.sound].value * felt]] : []))], tint);
    s.tint ??= [0, 0, 0]; if (much) tint.forEach((v, j) => { s.tint[j] += (v / much - s.tint[j]) * (s.much > 0.02 ? Math.min(1, dt * 1.2) : 1); }); ease('much', Math.min(1, much), much > (s.much ?? 0) ? 0.9 : 3); ease('moon', p.moon.value * felt, 1.2); ease('iron', p.iron.value * felt, 1.2); ease('pink', p.pink.value * felt, 1.2);
    const cube = [0, 0, 0]; if (bite < 6) { const a = mixed(ate.mix, cube); cube.forEach((v, j) => { cube[j] = v / a; }); }
    const chew = bite < 1.6 ? Math.exp(-bite * 2) * Math.abs(Math.sin(bite * 8)) : 0, open = Math.max(s.gape, chew), awake = s.gape > 0.05 || bite < 3 ? 0 : 1;
    for (const g of GLOW) ease(g, p[g].value * felt, 1.2);
    s.hops ??= [0, 1, 2].map(() => ({ at: -9, high: 0 })); s.later = (s.later ?? []).filter(([at, i, high]) => { if (at > now) return true; s.hops[i] = { at, high }; return false; });
    const hops = s.hops.map(h => { const u = (now - h.at) / 0.3; return u > 0 && u < 1 && !still.matches ? 4 * u * (1 - u) * h.high : 0; });
    // throat singing: a small round mouth, and it nods along with the gallop
    const vowel = (b?.vowel ?? 1.3) * (1 - 0.7 * s.steppe) + 0.6 * 0.7 * s.steppe, nod = s.steppe && !still.matches && look.running ? 0.09 * s.steppe * Math.sin(now * 2 * Math.PI * inst.dev.host.tempo.value / 60) : 0;
    const f = Float32Array.of(...s.tint, s.much, s.moon, s.iron, s.pink, open, ...cube, Math.min(bite, 99), s.street, ...hops, s.burnt, s.sea, s.violet, s.steppe);
    return { f, k: [s.sq + pose - 0.25 * s.gape, s.lean + nod, s.hitK ?? 0, vowel * (1 - open) + 2 * open, p.size.value, p.goo.value, k6 * awake, look.eyes, look.colour, since, look.level, Math.min(1, look.awake * 1.4), s.shiver, s.hot, s.jelly, Math.max(s.wide, s.gape)] };
  }),
});
