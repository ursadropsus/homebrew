// The tunes TINY GAME gives to the TINY boxes: tune n is what level n is played for. Eight are written by hand; after those every box takes its part from one of the eight, drawn by the
// tune's number, so it's always the same one. Any mixture fits: the bass counts from the chords of the tune, and the tune decides major or minor for all.
// Written as sixteen places a bar, four bars: `.` = nothing, x = a hit, 1..f = a note (TINY TUNE: a step of the scale, and the first of each half bar says its chord; TINY BASS: counted from the chord), 1..g = an effect or a noise.
// The list grows at the END, and nothing in it changes: racks remember tunes by their number.
import { BASSES, KITS, NOISE_SETS, SOUNDS, WAYS, pack } from './tiny.js';

const NO = '................';
const WORLDS = [
  { name: 'morning', major: 1,
    drums: { kit: 'tape', kick: ['x.......x.x.....', 'x.......x.x.....', 'x.......x.x.....', 'x.....x.x.x.....'], snare: ['....x.......x...', '....x.......x...', '....x.......x...', '....x.......x.xx'], hat: ['x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.xx', 'x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x...'], click: [NO, '...x......x.....', NO, '...x......x.....'] },
    tune: { sound: 'soft', way: 'tune', n: ['1.3.5..38..5.3..', '6.8.a..86..5.3..', '4.6.8..64.6.8.9.', '5.7.9..7c..b.9.7'] }, bass: { sound: 'round', n: ['1.....1.1...5...', '1.....1.1...5...', '1.....1.1...5...', '1.....1.1.5.8...'] },
    fx: [NO, NO, NO, '..............ff'], noise: { set: 'jungle', c: ['..1.............', NO, '..........1.....', '......3.........'] } },
  { name: 'arcade', major: 0,
    drums: { kit: 'chip', kick: ['x...x...x...x...', 'x...x...x...x...', 'x...x...x...x...', 'x...x...x..xx.x.'], snare: ['....x.......x...', '....x.......x..x', '....x.......x...', '....x.......xxxx'], hat: ['..x...x...x...x.', '..x...x...x...x.', '..x...x...x...x.', '..x...x...x.....'], click: [NO, NO, '.......x.......x', NO] },
    tune: { sound: 'pulse', way: 'tune', n: ['8.8.a.8.6.6.8.6.', '7.7.9.7.5.5.7.9.', '8.8.a.c.6.8.a.8.', '7.9.b.9.cbab9...'] }, bass: { sound: 'pluck', n: ['1.1.8.1.1.1.8.1.', '1.1.8.1.1.1.8.1.', '1.1.8.1.1.1.8.1.', '1.1.8.1.1.1.5.8.'] },
    fx: [NO, NO, NO, '............2233'], noise: { set: 'arcade', c: ['..............2.', '......3.........', '..............2.', '..........3...6.'] } },
  { name: 'rain', major: 0,
    drums: { kit: 'tape', kick: ['x......x........', 'x......x..x.....', 'x......x........', 'x......x..x.....'], snare: ['........x.......', '........x.......', '........x.......', '........x.....x.'], hat: ['x..x..x.x..x..x.', 'x..x..x.x..x..x.', 'x..x..x.x..x..x.', 'x..x..x.x..x.xxx'], click: ['.....x.......x..', '..x.......x.....', '.....x.......x..', '..x..x..........'] },
    tune: { sound: 'pluck', way: 'tune', n: ['1...5..a..8..5..', '6...8..c..a..8..', '4...8..b..b..8..', '7...9..b..c..9..'] }, bass: { sound: 'sub', n: ['1.........1.....', '1.........1.....', '1.........1.....', '1.........1..5..'] },
    fx: [NO, '..............ff', NO, '............gggg'], noise: { set: 'jungle', c: [NO, '...........9....', '...c............', NO] } },
  { name: 'parade', major: 1,
    drums: { kit: 'scrap', kick: ['x..x..x.x..x..x.', 'x..x..x.x..x..x.', 'x..x..x.x..x..x.', 'x..x..x.x.x.x.x.'], snare: ['....x..x....x...', '....x..x....x...', '....x..x....x...', '....x..x.x.x.x.x'], hat: ['x.xxx.xxx.xxx.xx', 'x.xxx.xxx.xxx.xx', 'x.xxx.xxx.xxx.xx', 'x.xxx.xx........'], click: ['x.....x...x.....', 'x.....x...x.....', 'x.....x...x.....', 'x.....x.........'] },
    tune: { sound: 'organ', way: 'chords', n: ['1..1..1.4..4..4.', '5..5..5.1..1.1..', '6..6..6.4..4..4.', '5..5..5.5.5.5.5.'] }, bass: { sound: 'rubber', n: ['1..5..8.1..5..8.', '1..5..8.1..5..8.', '1..5..8.1..5..8.', '1..5..8.1.3.5.8.'] },
    fx: [NO, NO, NO, NO], noise: { set: 'arcade', c: [NO, '..............8.', NO, '............8.8.'] } },
  { name: 'midnight', major: 0,
    drums: { kit: 'boom', kick: ['x.....x...x.....', 'x.....x...x..x..', 'x.....x...x.....', 'x.....x...x.x...'], snare: ['........x.......', '........x.......', '........x.......', '........x......x'], hat: ['x.x.x.x.x.x.x.x.', 'x.x.x.xxx.x.x.x.', 'x.x.x.x.x.x.x.x.', 'x.x.x.xxx.x.xxxx'], click: [NO, '...x............', NO, '.....x......x...'] },
    tune: { sound: 'buzz', way: 'arp', n: ['1..1..1.1..1..1.', '6..6..6.6..6..6.', '4..4..4.4..4..4.', '7..7..7.5..5..5.'] }, bass: { sound: 'growl', slide: 1, n: ['1.......1..8..5.', '1.......1..8..5.', '1.......1..8..5.', '1.......1.......'] },
    fx: [NO, NO, NO, '............9999'], noise: { set: 'robot', c: [NO, NO, '......b.........', '..............b.'] } },
  { name: 'snow', major: 1,
    drums: { kit: 'tape', kick: ['x.........x.....', 'x.........x.....', 'x.........x.....', 'x.....x...x.....'], snare: [NO, '............x...', NO, '............x...'], hat: ['..x...x...x...x.', '..x...x...x...x.', '..x...x...x...x.', '..x...x...x...x.'], click: ['...x.....x......', '...x.....x......', '...x.....x......', '...x.....x...x..'] },
    tune: { sound: 'bell', way: 'arp', n: ['1..1....5..5....', '6..6....3..3....', '4..4....1..1....', '4..4....5..5..5.'] }, bass: { sound: 'round', n: ['1.......1.......', '1.......1.......', '1.......1.......', '1.......1...5...'] },
    fx: [NO, NO, NO, '............ffff'], noise: { set: 'jungle', c: [NO, '..........2.....', NO, NO] } },
  { name: 'market', major: 0,
    drums: { kit: 'scrap', kick: ['x..x..x...x.x...', 'x..x..x...x.x...', 'x..x..x...x.x...', 'x..x..x...x.x.x.'], snare: ['......x.......x.', '......x.......x.', '......x.......x.', '......x...x..xxx'], hat: ['x.xx.xx.x.xx.xx.', 'x.xx.xx.x.xx.xx.', 'x.xx.xx.x.xx.xx.', 'x.xx.xx.x.xx....'], click: ['...x.......x....', '...x.......x....', '...x.......x....', '...x.......x....'] },
    tune: { sound: 'soft', way: 'tune', n: ['8.9a9.8.8.5.6.5.', '6.786...7.897...', '8.9a9.8.b.a.9.8.', '7.a.9.7.5..5.789'] }, bass: { sound: 'fuzz', n: ['1..1..8.1..1..5.', '1..1..8.1..1..5.', '1..1..8.1..1..5.', '1..1..8.1..5.8..'] },
    fx: [NO, NO, NO, '..............66'], noise: { set: 'jungle', c: [NO, '..............4.', NO, '......4.........'] } },
  { name: 'rocket', major: 1,
    drums: { kit: 'boom', kick: ['x...x...x...x...', 'x...x...x...x.x.', 'x...x...x...x...', 'x...x...x.x.xxxx'], snare: ['....x.......x...', '....x.......x...', '....x.......x...', '....x...x.x.xxxx'], hat: ['..x...x...x...x.', '..x...x...x...x.', '..xx..xx..xx..xx', '..xx..xx........'], click: [NO, '..........x..x..', NO, '..........x..x..'] },
    tune: { sound: 'pulse', way: 'tune', n: ['8.5.8.9.8.a.c.a.', '6.a.6.a.6.8.a.d.', 'b.8.6.8.b.d.f.d.', 'c.9.7.9.c.d.e.9.'] }, bass: { sound: 'round', jump: 1, n: ['1.1.1.1.1.1.1.1.', '1.1.1.1.1.1.1.1.', '1.1.1.1.1.1.1.1.', '1.1.1.1.1.1.5.5.'] },
    fx: [NO, NO, NO, '............aaaa'], noise: { set: 'arcade', c: ['1...............', NO, NO, '..........a.....'] } },
];
export const WRITTEN = WORLDS.length;
const chars = s => [...s].map(c => (c === '.' ? 0 : parseInt(c, 17))), hits = s => [...s].reduce((a, c, i) => a | (c === 'x' ? 1 << i : 0), 0);
const cells = (what, base, bars) => Object.fromEntries(bars.flatMap((bar, n) => [1, 2, 3, 4].map(q => [`${what}${n + 1}${q}`, pack(chars(bar).slice(q * 4 - 4, q * 4), base)])));
const luck = (n, k) => { let h = Math.imul(n * 31 + k, 2654435761) ^ 0x9e3779b9; h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return (h ^ (h >>> 16)) >>> 0; };
// whose part a box plays in tune n (from 1)
const from = (n, k) => WORLDS[n <= WRITTEN ? n - 1 : luck(n, k) % WRITTEN];
export const tuneName = n => (n <= WRITTEN ? WORLDS[n - 1].name : `${from(n, 1).name} ${n}`);
// the written tune its melody is from: the picture behind the bottles goes with it
export const worldOf = n => WORLDS.indexOf(from(n, 1));
const kept = new Map();
// → { type of box: { setting: value } }
export function partsOfTune(n) {
  if (kept.has(n)) return kept.get(n);
  const d = from(n, 0).drums, t = from(n, 1), b = from(n, 2).bass, x = from(n, 3).fx, z = from(n, 4).noise;
  const out = {
    tinydrums: { kit: KITS.indexOf(d.kit), ...Object.fromEntries(['kick', 'snare', 'hat', 'click'].flatMap(k => d[k].map((s, i) => [k + (i + 1), hits(s)]))) },
    tinytune: { sound: SOUNDS.indexOf(t.tune.sound), way: WAYS.indexOf(t.tune.way), major: t.major, ...cells('n', 16, t.tune.n) },
    tinybass: { sound: BASSES.indexOf(b.sound), follow: 1, slide: b.slide ?? 0, jump: b.jump ?? 0, ...cells('n', 16, b.n) },
    tinyfx: cells('c', 17, x),
    tinynoise: { set: NOISE_SETS.indexOf(z.set), ...cells('c', 17, z.c) },
  };
  kept.set(n, out); return out;
}
