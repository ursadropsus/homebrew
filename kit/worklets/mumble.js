// A sentence in a language nobody speaks, for RADIO CHATTER: syllables picked by dice, with the melody of somebody reporting something.
// Shared by the page (how long is it?) and the worklet (what does it sound like?): the same seed is the same sentence.
const VOWELS = { i: [300, 2320, 3000], e: [580, 1800, 2600], a: [770, 1330, 2520], o: [560, 980, 2450], u: [340, 1200, 2340], x: [500, 1400, 2500], r: [470, 1380, 1710] };
const MOUTH = { m: [280, 1150, 2400], b: [220, 1100, 2400], p: [300, 1100, 2400], w: [290, 620, 2150], f: [340, 1050, 2200], g: [200, 1900, 2400], k: [300, 1900, 2500], l: [330, 1050, 2850], r: [320, 1080, 1420] }, REST = [280, 1750, 2600];
const VOICED = { m: 0.35, n: 0.35, l: 0.5, r: 0.55, w: 0.5, b: 0.08, d: 0.08, g: 0.08 }, HISS = { k: 1900, t: 3500, p: 1000, s: 5000, f: 2500 }, SAY = 'ieaouxxr', CONS = 'mnbdgwlrktspf';
const dice = seed => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// → { len (s), mouth: [[t, [F1, F2, F3], loud]], hiss: [[t, hz, len, loud]], tune: [half-tones], evenly spread }
export function sentence(seed, pace = 1) {
  const r = dice(seed), n = 5 + Math.floor(r() * 8), mouth = [], hiss = [], one = s => s[Math.floor(r() * s.length)]; let t = 0;
  for (let i = 0; i < n; i++) {
    const v = VOWELS[one(SAY)], c = one(CONS), long = (i < n - 1 ? 0.1 + 0.07 * r() : 0.26) / pace, shut = (0.045 + 0.03 * r()) / pace, at = MOUTH[c] ?? REST, loud = VOICED[c] ?? 0;
    mouth.push([t, at, loud], [t + shut, at, loud], [t + shut + 0.04, v, 1], [t + shut + long, v, 0.8]);
    if (HISS[c]) hiss.push([t + ('ktp'.includes(c) ? shut * 0.7 : 0), HISS[c], 'ktp'.includes(c) ? 0.03 : shut + 0.03, 'kt'.includes(c) ? 0.9 : 0.5]);
    t += shut + long + (r() < 0.12 ? 0.09 : 0);
  }
  mouth.push([t + 0.05, mouth.at(-1)[1], 0]); const tune = Array.from({ length: n + 1 }, (_, i) => -1.6 + 3.8 * r() + 2 - 4.5 * i / n); return { len: t + 0.12, mouth, hiss, tune };
}
