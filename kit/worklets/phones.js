// The speech sounds SINGER is made of, as numbers. Shared by the page (how long is a syllable?) and by the worklet (what does it sound like?).
// Names are ARPAbet. F = where the first three resonances of the mouth lie, in Hz, for a grown man (SIZE moves them all). For a vowel that
// moves (AY, OW...) `to` is where it ends. Values are averages from the phonetics literature, then tuned by measuring how well a listener picks the right word.
export const VOWELS = {
  IY: { F: [300, 2320, 3000] }, IH: { F: [430, 2030, 2680] }, EH: { F: [580, 1800, 2600] }, AE: { F: [670, 1850, 2600] }, AA: { F: [770, 1330, 2520] },
  AO: { F: [640, 980, 2540] }, UH: { F: [470, 1180, 2430] }, UW: { F: [340, 1200, 2340] }, AH: { F: [630, 1280, 2550] }, AX: { F: [500, 1400, 2500] }, ER: { F: [470, 1380, 1710] },
  EY: { F: [500, 1850, 2500], to: [320, 2200, 2750] }, AY: { F: [740, 1200, 2500], to: [380, 2000, 2600] }, OW: { F: [540, 1020, 2400], to: [360, 800, 2300] },
  AW: { F: [790, 1450, 2500], to: [460, 950, 2350] }, OY: { F: [540, 860, 2450], to: [380, 1980, 2550] },
};
// d: how long (s) · av: voice · ah: breath through the mouth · fa: hiss at the narrow place · hiss: its colour, [Hz, width, how much] · n: through the nose
// stop: closed for `d`, then a burst of `burst` s and, without voice, a puff of breath `puff` s
const S = [[4900, 500, 0.8], [6300, 900, 1], [8200, 1400, 0.6]], SH = [[2300, 300, 1.4], [3000, 500, 1.2], [4500, 1500, 0.2]], F = [[1500, 1500, 0.15], [7500, 5000, 1]], TH = [[1500, 1200, 0.12], [6400, 4500, 0.8]];
export const CONSONANTS = {
  M: { d: 0.075, F: [280, 1150, 2400], av: 0.8, n: 1, lips: 1 }, N: { d: 0.065, F: [280, 1750, 2600], av: 0.8, n: 1 }, NG: { d: 0.075, F: [280, 2100, 2700], av: 0.8, n: 1 },
  L: { d: 0.065, F: [330, 1050, 2850], av: 0.6 }, R: { d: 0.065, F: [320, 1080, 1420], av: 0.65 }, W: { d: 0.065, F: [290, 620, 2150], av: 0.6 }, Y: { d: 0.06, F: [260, 2200, 3000], av: 0.6 },
  HH: { d: 0.085, ah: 0.6 },
  F: { d: 0.1, F: [340, 1050, 2200], fa: 0.07, hiss: F, lips: 0.8 }, TH: { d: 0.095, F: [320, 1290, 2540], fa: 0.12, hiss: TH }, S: { d: 0.115, F: [320, 1450, 2530], fa: 0.36, hiss: S }, SH: { d: 0.115, F: [300, 1850, 2700], fa: 0.42, hiss: SH },
  V: { d: 0.065, F: [230, 1050, 2080], av: 0.35, fa: 0.06, hiss: F, lips: 0.8 }, DH: { d: 0.06, F: [270, 1400, 2540], av: 0.32, fa: 0.07, hiss: TH }, Z: { d: 0.085, F: [240, 1450, 2530], av: 0.28, fa: 0.2, hiss: S }, ZH: { d: 0.085, F: [260, 1850, 2700], av: 0.28, fa: 0.24, hiss: SH },
  P: { stop: 1, d: 0.07, F: [300, 1100, 2400], fa: 0.4, hiss: [[900, 900, 1], [2200, 2500, 0.4]], burst: 0.012, puff: 0.06, lips: 1 }, T: { stop: 1, d: 0.06, F: [300, 1750, 2650], fa: 0.5, hiss: [[4200, 1800, 1], [6800, 3000, 0.7]], burst: 0.018, puff: 0.05 },
  K: { stop: 1, d: 0.065, F: [300, 0, 2500], fa: 0.45, hiss: [[0, 500, 1], [4000, 2000, 0.25]], burst: 0.026, puff: 0.05 },
  B: { stop: 1, d: 0.06, F: [220, 1100, 2400], av: 0.22, fa: 0.16, hiss: [[600, 600, 1], [2200, 2500, 0.2]], burst: 0.007, lips: 1 }, D: { stop: 1, d: 0.05, F: [200, 1750, 2650], av: 0.22, fa: 0.26, hiss: [[4000, 1800, 1], [6500, 3000, 0.5]], burst: 0.01 },
  G: { stop: 1, d: 0.055, F: [200, 0, 2400], av: 0.22, fa: 0.26, hiss: [[0, 500, 1], [3800, 2000, 0.2]], burst: 0.016 },
  CH: { stop: 1, d: 0.05, F: [300, 1850, 2700], fa: 0.45, hiss: SH, burst: 0.085 }, JH: { stop: 1, d: 0.045, F: [220, 1850, 2700], av: 0.14, fa: 0.3, hiss: SH, burst: 0.055 },
};
// how fast the mouth opens from each into the vowel, s: lips quickest, the back of the tongue and the half-vowels slowest
const OPENS = { P: 0.035, B: 0.035, M: 0.035, F: 0.05, V: 0.05, T: 0.055, D: 0.055, N: 0.05, L: 0.055, HH: 0.05, TH: 0.06, DH: 0.055, K: 0.075, G: 0.075, W: 0.09, R: 0.09, Y: 0.09 };
export const isVowel = p => Object.hasOwn(VOWELS, p);
const NEUTRAL = [500, 1500, 2500];
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// the back of the tongue closes where the vowel already is
const place = (c, v) => { const F = [...(c.F ?? v)]; if (F[1] === 0) F[1] = Math.max(1500, Math.min(2350, v[1] * 0.75 + 850)); return F; };
const hissOf = (c, F) => c.hiss?.map(([f, w, g]) => [f || F[1], w, g]);

// one consonant as a list of moments: { p, d, F, av, ah, fa, hiss, n, tr (how long the mouth takes to get there), ta (the same for loudness) }
function moments(p, F0, { after, vowelNext, last }) {
  const c = CONSONANTS[p], F = place(c, F0), base = { p, F, av: c.av ?? 0, ah: c.ah ?? 0, fa: 0, n: c.n ?? 0, tr: 0.035, ta: 0.015 };
  if (!c.stop) return [{ ...base, d: c.d, fa: c.fa ?? 0, hiss: hissOf(c, F), tr: p === 'HH' ? 0.02 : 0.035, ta: c.n ? 0.012 : 0.02 }];
  const out = [{ ...base, d: c.d, closed: true, ta: 0.01 }, { ...base, av: 0, d: c.burst * (last ? 0.8 : 1), fa: c.fa * (last ? 0.3 : 0.6), hiss: hissOf(c, F), tr: 0.005, ta: c.burst > 0.04 ? 0.012 : 0.002 }];
  if (c.puff && after !== 'S') out.push({ ...base, av: 0, d: last ? 0.03 : vowelNext ? c.puff : 0.025, F: mix(F, F0, 0.4), ah: last ? 0.08 : 0.4, tr: 0.05, ta: 0.006 });
  return out;
}
// a syllable { on: [...], v, off: [...] } → { head, vowel, tail }: head before the vowel, the vowel (lasts as long as the note), tail once the note ends
// pace: how long the consonants take (1 = calm speech)
export function shape({ on = [], v, off = [] }, pace = 1) {
  const V = VOWELS[v] ?? VOWELS.AX, end = V.to ?? V.F, head = [], tail = [];
  on.forEach((p, i) => head.push(...moments(p, V.F, { after: on[i - 1], vowelNext: i === on.length - 1 })));
  const soft = on.length && CONSONANTS[on.at(-1)].av && !CONSONANTS[on.at(-1)].stop, vowel = { p: v, d: Infinity, F: V.F, av: 1, ah: 0, fa: 0, n: 0, tr: on.length ? OPENS[on.at(-1)] ?? 0.07 : 0.03, ta: soft ? (CONSONANTS[on.at(-1)].n ? 0.01 : 0.03) : 0.012 };
  if (V.to) tail.push({ ...vowel, d: 0.16, F: end, tr: 0.15 });
  off.forEach((p, i) => {
    if (!i) { const c = CONSONANTS[p], F = place(c, end); tail.push({ ...vowel, d: 0.06, F: mix(end, F, 0.75), av: 0.85, n: (c.n ?? 0) * 0.5, tr: 0.07 }); }
    tail.push(...moments(p, end, { after: off[i - 1], last: i === off.length - 1 }));
  });
  tail.push({ p: '', d: 0.07, F: off.length ? tail.at(-1).F : end, av: 0, ah: 0, fa: 0, n: 0, tr: 0.05, ta: 0.05, rest: true });
  if (pace !== 1) for (const m of [...head, ...tail]) if (!m.rest && m.ta !== 0.002) { m.d *= pace; m.tr *= Math.min(1, pace); }
  return { head, vowel, tail };
}
export const lasts = list => list.reduce((s, m) => s + (m.rest || m.d === Infinity ? 0 : m.d), 0);
export { NEUTRAL };
