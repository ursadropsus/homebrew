// The tunes BAGPIPES can keep going by themselves, in steps of a scale of seven notes above the key: pure sums, no sound. Our own.
// per = places in a bar; place = how many steps of the rack one lasts at a tempo. '-' goes on, '.' rest. TUNES grows at the END (params store the index).
const mod = (a, n) => ((a % n) + n) % n;
export const TUNES = {
  march: { per: 12, place: bpm => (bpm >= 150 ? 8 : 4) / 3, text: `0 - - - - - - - - 2 - - | 4 - - - - - - - - 3 - 2 | 1 - - - - - 0 - - -1 - - | 0 - - - - - - - - 4 - - | 7 - - - - - - - - 6 - 5 | 4 - - - - - 2 - - 4 - - |
    0 - 2 4 - 2 5 - 4 2 - - | 1 - -1 1 - 3 2 - 1 0 - - | 0 - 2 4 - 5 7 - - 6 5 4 | 5 - 4 2 - 4 1 - - 3 - 1 | 0 - 2 4 - 5 7 - - 6 5 4 | 2 - 4 1 - -1 0 - - - - -` },
  'slow air': { per: 8, place: bpm => (bpm >= 100 ? 4 : 2), text: `4 - - 5 7 - - - | 6 5 4 - 2 - 3 1 | 0 - - - 1 2 4 - | - - - 3 1 - -1 - | 0 - - - 2 - 4 - | 7 - - 8 9 - - - | 8 7 5 - 4 - 6 5 | 4 - - 3 2 1 2 - | 1 - -1 - 0 - - -` },
  jig: { per: 6, place: bpm => (bpm >= 150 ? 8 : 4) / 3, text: `0 2 4 4 2 4 | 5 4 5 7 - 5 | 4 2 4 5 4 2 | 1 2 1 -1 - 1 | 0 2 4 4 2 4 | 5 4 5 7 8 9 | 8 7 5 4 2 1 | 0 - 0 0 - - |
    7 - 5 4 5 7 | 8 7 8 9 - 7 | 5 4 5 7 5 4 | 2 4 2 1 - -1 | 7 - 5 4 5 7 | 8 9 8 7 5 4 | 5 4 2 1 2 -1 | 0 - 0 0 - -` },
  reel: { per: 8, place: bpm => (bpm >= 130 ? 2 : 1), text: `0 - 4 0 5 0 4 2 | 0 2 4 5 7 5 4 2 | 1 - 3 1 5 1 3 1 | -1 1 3 2 1 0 -1 1 | 0 - 4 0 5 0 4 2 | 0 2 4 5 7 8 9 7 | 8 7 5 4 3 5 4 2 | 1 3 2 1 0 - 0 - |
    7 - 9 7 8 7 5 7 | 5 7 4 5 2 4 0 2 | 3 - 5 3 6 3 5 3 | 1 3 5 3 6 5 3 1 | 7 - 9 7 8 7 5 7 | 9 8 7 5 4 5 7 8 | 9 7 8 6 7 5 4 2 | 1 3 2 1 0 - 0 -` },
  'in seven': { per: 7, place: bpm => (bpm >= 90 ? 2 : 1), text: `0 - 2 - 3 2 1 | 2 - 4 - 5 4 3 | 4 5 6 - 5 4 3 | 2 - 1 - 0 - - | 0 - 2 - 3 2 1 | 2 - 4 - 5 4 3 | 4 5 6 - 5 4 3 | 2 - 1 - 0 - - |
    7 - 6 5 4 - - | 5 4 3 2 3 2 1 | 4 5 6 - 5 4 3 | 2 - 1 - 0 - - | 7 - 6 5 4 - - | 5 4 3 2 3 2 1 | 2 - 4 - 5 4 3 | 2 - 1 - 0 - -` },
  'long notes': { per: 4, place: () => 4, text: '0 - - - | - - - -' },      // only what the hand says, and it goes on
};
const read = new Map();
// [{ u (place it starts at), end, d (step of the scale), first (of a bar) }]
export function notesOf(name) {
  if (read.has(name)) return read.get(name); const { per, text } = TUNES[name], out = [];
  text.split('|').forEach((bar, b) => bar.trim().split(/\s+/).forEach((c, i) => { const u = b * per + i; if (c === '-') out.at(-1).end = u + 1; else if (c !== '.') out.push({ u, end: u + 1, d: +c, first: !i }); })); out.long = text.split('|').length * per; read.set(name, out); return out;
}
// what starts on step s of the rack, and what goes on there: { now: [{ d, off (parts of a step after s), long (steps), first }], on: d }
export function tuneAt(name, s, bpm) {
  const list = notesOf(name), U = TUNES[name].place(bpm), L = list.long * U, from = mod(s, L), now = [];
  // a round is not always a whole number of steps: what begins on the way to the next one, also over the seam
  for (const q of list) for (const pass of [0, L]) { const at = q.u * U + pass; if (at > from - 1e-6 && at < from + 1 - 1e-6) now.push({ d: q.d, off: at - from, long: (q.end - q.u) * U, first: q.first }); }
  const on = list.findLast(q => q.u * U <= from + 1e-6 && q.end * U > from + 1e-6); return { now, on: on?.d ?? null };
}
