// The rules of TINY GAME: coloured sand in bottles, to be sorted. Pure sums, no page and no sound.
// A bottle is a list of layers from the bottom up, each a colour 0..4 (the order of COLORS in tinygame.js), at most FULL of them.
export const FULL = 4, COUNT = 5;

export const done = b => b.length === FULL && b.every(c => c === b[0]);
export const won = sand => sand.every(b => !b.length || done(b));
// how many layers of one colour lie on top, as far as one can see (veil = how many at the bottom are still covered)
export function run(b, veil = 0) { let n = 0; while (n < b.length - veil && b[b.length - 1 - n] === b.at(-1)) n++; return n; }
// how many layers go from a to b: 0 = not allowed
export function pours(sand, a, b, veil = []) {
  const from = sand[a], to = sand[b]; if (a === b || !from?.length || !to || to.length >= FULL || done(from)) return 0;
  return to.length && to.at(-1) !== from.at(-1) ? 0 : Math.min(run(from, veil[a] ?? 0), FULL - to.length);
}
export function pour(sand, a, b, n) { const out = sand.map(x => [...x]); out[b].push(...out[a].splice(out[a].length - n, n)); return out; }

// runs of one colour, in all bottles together: five are left when everything is sorted, and a pour takes away one at most
const runs = sand => sand.reduce((s, b) => s + b.reduce((k, c, i) => k + (i === 0 || b[i - 1] !== c ? 1 : 0), 0), 0);
// → a short way to the end as [[from, to], ...], or null. `most` = how many positions it may look at
export function solve(sand, most = 20000) {
  const key = s => s.map(b => b.join('')).sort().join('|'), left = s => runs(s) - COUNT, piles = [], seen = new Set([key(sand)]);
  const put = q => { const f = Math.round(q.depth + 1.6 * left(q.sand)); (piles[f] ??= []).push(q); };
  put({ sand, depth: 0, by: null, from: null });
  for (let looked = 0; looked < most; looked++) {
    const f = piles.findIndex(p => p?.length); if (f < 0) return null; const q = piles[f].pop();
    if (won(q.sand)) { const way = []; for (let x = q; x.by; x = x.from) way.unshift(x.by); return way; }
    let empty = false;
    for (let b = 0; b < q.sand.length; b++) {
      if (!q.sand[b].length) { if (empty) continue; empty = true; }      // one empty bottle is like another
      for (let a = 0; a < q.sand.length; a++) {
        const n = pours(q.sand, a, b); if (!n || (!q.sand[b].length && n === q.sand[a].length)) continue;
        const next = pour(q.sand, a, b, n), k = key(next); if (seen.has(k)) continue; seen.add(k); put({ sand: next, depth: q.depth + 1, by: [a, b], from: q });
      }
    }
  }
  return null;
}

const dice = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// what a level is like: how mixed (runs of one colour), how many empty bottles, are the lower layers covered
export const kindOf = level => ({ mixed: Math.min(18, 9 + level), empty: level >= 6 && level % 3 === 0 ? 1 : 2, covered: level >= 5 && level % 3 === 2 });
// a level, the same every time: { sand, veil }. Always one that can be sorted, and no bottle is finished at the start
export function deal(level) {
  const { mixed, empty, covered } = kindOf(level); let best = null;
  for (let go = 0; go < 400; go++) {
    const r = dice(level * 7919 + go * 104729), all = Array.from({ length: COUNT * FULL }, (_, i) => Math.floor(i / FULL)), spare = go < 300 ? empty : 2;
    const cut = () => Array.from({ length: COUNT }, (_, i) => all.slice(i * FULL, i * FULL + FULL));
    for (let k = 0; k < 60; k++) { const s = cut(); if (runs(s) >= mixed && !s.some(done)) break; const a = Math.floor(r() * all.length), b = Math.floor(r() * all.length); [all[a], all[b]] = [all[b], all[a]]; }
    const sand = cut(); if (sand.some(done)) continue;
    for (let i = sand.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [sand[i], sand[j]] = [sand[j], sand[i]]; }
    for (let i = 0; i < spare; i++) sand.push([]);
    if (solve(sand)) { best = sand; break; }
  }
  return { sand: best, veil: best.map(b => (covered ? Math.max(0, b.length - 1) : 0)) };
}
