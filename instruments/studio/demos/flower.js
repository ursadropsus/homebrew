// FLOWER, a demo (see ../demo.js): the last minute of the film "Flower 7" (flower.mp4, not 0BSD, see README.md here) with players around it.
// The film's music swells and fades freely: no tempo, chords of four to seven seconds. So nothing pushes it. The players have its chords written down to
// the moment, and a VOLUME FOLLOWER lets its loudness move the conductor and open the picture. First it runs backwards at half speed, an octave
// lower, until it arrives at its own beginning. What was measured in it: where the chords change. What the players do with them was written here.
import { Orchestra, SECTIONS } from '../../../devices/orchestra.js';
import { SCALES } from '../../../devices/melody.js';
import { THING_NAMES } from '../../../devices/objects.js';
import { clipBringer, WAITS } from './clip.js';

const BAR = 16, TEMPO = 63, BACK = 2, OPEN = 10, HOLD = OPEN + 15, BARS = 31;       // bars. The film's attacks lie on 16ths at this tempo
const G = 195.9977, scale = name => Object.keys(SCALES).indexOf(name), HARP = 0, CELESTA = 1, at = part => 'orchestra1:' + part;
const seconds = bars => bars * BAR * 15 / TEMPO;

// ---- what the players play ----
// [when the chord comes (16ths since the film opens), chord, high strings, woodwinds]; notes as numbers, 60 = middle C
const Ab = [44, 0, 4, 7], Bb = [46, 0, 4, 7], Cm = [48, 0, 3, 7], Dm = [50, 0, 3, 7], C = [48, 0, 4, 7];
const CHART = [
  [2, Ab], [9, Bb], [29, Cm], [38, Dm, 0, 69], [53, Ab, 0, 72], [66, Bb, 0, 70],
  [83, Cm, 75, 67], [94, Dm, 77, 69], [109, Ab, 80, 72], [122, Bb, 82, 74], [136],
  [169, Ab, 75, 72], [177, Bb, 77, 70], [185, Ab, 79, 72], [195, Bb, 77, 74], [201, Ab, 80, 75], [209, Bb, 82, 74], [222, [48, 0, 7, 7], 79, 72], [235, C, 84, 76], [262],
];
const NOTES = [];                                          // [step, who, note, how many steps, how loud]
const write = (k, who, note, long, loud) => NOTES.push([OPEN * BAR + k, at(who), note, long, loud]);
CHART.forEach(([k, chord, high, wood], i) => {
  if (!chord) return;
  const long = CHART[i + 1][0] - k, [root, ...parts] = chord, big = k >= 169;
  write(k, 'low', root, long, 0.8);
  if (k >= 53) write(k, 'low', root + 7, long, 0.55);
  if (big) { write(k, 'brass', root + 12, long, 0.6); write(k, 'brass', root + 12 + parts[1], long, 0.5); }
  if (high) { write(k, 'high', high, long, 0.8); if (big) write(k, 'high', high - 12, long, 0.6); }
  if (wood) write(k, 'wood', wood, long, 0.7);
  // the harp opens the chord, after it has come
  const run = [0, 2, 4, 7, 9].map((_, n) => root + 12 + 12 * Math.floor(n / 3) + parts[n % 3]);
  run.forEach((note, n) => { if (2 + n * 2 < long) write(k + 2 + n * 2, 'harp', note, 8, 0.75 - n * 0.08); });
});
// the last chord, taken apart slowly
[72, 76, 79, 84, 88, 91].forEach((note, n) => write(262 + n * 6, 'harp', note, 16, 0.6 - n * 0.06));
write(262, 'high', 84, 44, 0.4); write(262, 'low', 48, 44, 0.5);

const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'video1', type: 'video', n: 1, opts: { wants: WAITS, cues: [0, +(seconds(OPEN - BACK) / 2 + 0.06).toFixed(3), ...Array(6).fill(null)] }, params: { play: 0, sync: 0, loop: 0, speed: -0.5, level: 0.5, pixels: 7, trails: 0.45 } },
    { id: 'freeze1', type: 'freeze', n: 1, params: { hold: 0, fade: 1.5, size: 0.5, wander: 0.5, level: 0.6, tone: 0.7 } },
    { id: 'follow1', type: 'follow', n: 1, opts: { links: ['orchestra1.conduct', 'video1.pixels', 'ripples1.mix', null], hears: ['video1', 1] }, params: { from: 1, sens: 0.35, rise: 0.5, fall: 1.4, amt1: 0.7, amt2: -0.65, amt3: 0.45 } },
    { id: 'marbles1', type: 'marbles', n: 1, opts: { target: 'strike1' }, params: { on: 1, every: 3, gravity: 170, bounce: 0.62, range: 9, length: 3, touch: 0.7 } },
    { id: 'strike1', type: 'strike', n: 1, params: { thing: THING_NAMES.indexOf('bar'), hit: 0, where: 0.4, force: 0.75, ring: 0.8, bright: 0.5, oct: 1, scale: scale('minor pent'), level: 1 } },
    { id: 'ripples1', type: 'ripples', n: 1, params: { back: 0.5, fade: 0.4, tone: 0.6, mix: 0.45 } },
    { id: 'orchestra1', type: 'orchestra', n: 1, params: { ...Orchestra.fresh, scale: scale('minor pent'), conduct: 0.3, hall: 0.65, level: 0.8, highSlow: 0.45, highLevel: 0.75, highBow: 0.3, lowSlow: 0.4, lowLevel: 0.75, woodSlow: 0.35, woodLevel: 0.55,
      brassHow: SECTIONS.brass.ways.indexOf('swelling'), brassSlow: 0.4, brassLevel: 0.45, harpPlayers: HARP, harpLevel: 0.65, harpVib: 0.8 } },
    { id: 'nebula1', type: 'nebula', n: 1, params: { reverb: 0.6, shimmer: 0.15, echo: 0.1 } },
  ],
  channels: [{ id: 'ch1', params: { level: 0.95, send: 0.1 } }, { id: 'ch2', params: { level: 0.72, send: 0.15 } }, { id: 'ch3', params: { level: 1, send: 0.35 } }],
  wires: [['video1', 'freeze1'], ['freeze1', 'ch1'], ['orchestra1', 'ch2'], ['strike1', 'ripples1'], ['ripples1', 'ch3']], spaceFx: ['nebula1'], masterFx: [],
  master: { volume: 0.8, tone: 0 }, panel: { key: G, tempo: TEMPO, swing: 0 },
};
const [FILM, LATE] = [0, 1];
const SCORE = [
  { at: 0, name: 'seeds', show: 'marbles1', scene: 'campfire', set: {}, turn: {} },
  { at: BACK, name: 'folding shut', show: 'video1', roll: { video1: LATE }, set: { 'video1.level': 0.4 }, turn: { 'video1.level': [0.75, 2] } },
  { at: 5, name: 'folding shut', show: 'marbles1', set: { 'marbles1.every': 2 }, turn: {} },
  { at: 8, name: 'folding shut', show: 'video1', set: {}, turn: {} },
  { at: OPEN, name: 'opening', show: 'video1', roll: { video1: FILM }, set: { 'video1.speed': 1, 'marbles1.every': 3 }, turn: { 'video1.level': [0.85, 1], 'video1.trails': [0.15, 2] } },
  { at: OPEN + 5, name: 'the room leans in', show: 'orchestra1', set: {}, turn: { 'orchestra1.conduct': [0.4, 4] } },
  { at: OPEN + 8, name: 'held breath', show: 'marbles1', set: { 'marbles1.every': 2 }, turn: {} },
  { at: OPEN + 10, name: 'in flower', show: 'orchestra1', set: { 'marbles1.every': 3 }, turn: { 'orchestra1.conduct': [0.5, 4] } },
  { at: OPEN + 13, name: 'in flower', show: 'video1', set: {}, turn: {} },
  // the film turns to major for its last chord, and so do the bells
  { at: OPEN + 14, name: 'light', show: 'video1', set: {}, turn: {} },
  { at: HOLD, name: 'and stays', show: 'video1', set: { 'freeze1.hold': 1, 'strike1.scale': scale('major pent'), 'orchestra1.scale': scale('major pent') }, turn: {} },
  { at: HOLD + 2, name: 'and stays', show: 'marbles1', halt: ['video1'], set: { 'orchestra1.harpPlayers': CELESTA }, turn: { 'freeze1.level': [0, 4], 'orchestra1.conduct': [0.15, 4] } },
  { at: BARS - 2, name: 'and stays', show: 'marbles1', set: { 'marbles1.on': 0 }, turn: {} },
];
// every marble is dropped somewhere else, always in the same order
const DROPS = [0.36, 0.62, 0.2, 0.8, 0.48, 0.28, 0.7, 0.12, 0.55, 0.9];
const page = bar => ({ set: { 'marbles1.start': DROPS[bar % DROPS.length] } });

// ---- the camera (../cinema.js): the film on a sheet by the campfire ----
const camera = { film: 'video1', file: 'flower.mp4', sheet: [0.6, BARS - 1.2], shots: [
  { at: 0, see: 'place' },                                    // the sheet falls open, the film starts backwards
  { at: 3, see: 'marbles1' },
  { at: 4, see: 'strike1' },
  { at: 5, see: 'film', z: [1.5, 1.2] },
  { at: 6.5, see: ['marbles1', 'ripples1'] },
  { at: 8, see: 'place', z: [1, .9] },
  { at: OPEN - 1, see: 'film', glide: 1 },                    // arrives as the film opens
  { at: OPEN + 3, see: 'follow1' },
  { at: OPEN + 4, see: ['follow1', 'orchestra1'] },
  { at: OPEN + 5, see: 'orchestra1' },
  { at: OPEN + 7, see: 'film' },
  { at: OPEN + 8, see: 'marbles1' },
  { at: OPEN + 9, see: 'ripples1' },
  { at: OPEN + 10, see: 'rack' },                             // in flower: everything at once, in the film's light
  { at: OPEN + 11.5, see: 'film' },
  { at: OPEN + 13, see: 'video1' },
  { at: OPEN + 14, see: 'film', z: [1.05, 1.3] },             // light
  { at: HOLD, see: 'place', z: [.8, 1], glide: 1.5 },
  { at: HOLD + 2, see: 'orchestra1' },
  { at: HOLD + 3.5, see: 'strike1' },
  { at: BARS - 1.5, see: 'place', z: [.94, 1] },              // the sheet goes, the fire stays
] };

const bring = clipBringer('flower.mp4', 'flower 7');
const seated = async studio => { while (Object.values(studio.inst.get('orchestra1')?.dev?.parts ?? {}).some(p => p.loading !== 'here')) await new Promise(r => setTimeout(r, 100)); };
export default { title: 'Flower', about: 'a film that breathes, and everything around it breathes along', rack: RACK, score: SCORE, bars: BARS, page, camera, notes: NOTES, ready: studio => Promise.all([bring(studio), seated(studio)]) };
