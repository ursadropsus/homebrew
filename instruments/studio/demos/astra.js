// ASTRA, a demo (see ../demo.js): a minute of the film "Astra" (astra.mp4, the author's own song and film, not 0BSD, see README.md here): a flight through
// the layers of a glowing map, until a whale with a city on its back comes by. Here marbles are the stars: now and then one falls on a soft wooden bar.
// The song is at exactly 128, in F, and it leads: the rack stays under it and plays out only where the film waits. What it plays then was written here.
import { SCALES } from '../../../devices/melody.js';
import { LEAD_NAMES } from '../../../devices/leads.js';
import { THING_NAMES, HITTERS } from '../../../devices/objects.js';
import { KITS } from '../../../devices/drumkit.js';
import { SIZES, EVERY, LENGTHS } from '../../../devices/repeat.js';
import { LOOKS } from '../../../kit/picture.js';
import { local, beat } from './notes.js';
import { clipBringer, WAITS } from './clip.js';

const BPM = 128, F = 174.6141, at = (map, name) => (Array.isArray(map) ? map : Object.keys(map)).indexOf(name);
// ---- the form, in bars ---- the film's first 16 bars, the whale on its own, the film's other 16
const FILM = 6, RINGS = FILM + 4, THREAD = FILM + 8, HUSH = FILM + 12, WHALE = FILM + 16, CITY = WHALE + 4, BAR = CITY + 8, INSIDE = CITY + 12, HOME = CITY + 16, BARS = HOME + 4;
const [START, WHALES] = [0, 1], CUES = [0, 30];
const filmBar = b => (b >= FILM && b < WHALE ? b - FILM : b >= CITY && b < HOME ? b - CITY + 16 : -1);

// ---- what the rack plays ---- notes as numbers, 60 = middle C
const CHORDS = [[53, 60, 63, 67], [53, 61, 65, 68], [53, 58, 61, 65], [52, 55, 60, 67]], ROOT = [29, 25, 34, 36];
const CALL = [[0, 72, 7], [8, 77, 3], [11, 75, 12], [24, 72, 7], [32, 70, 6], [38, 73, 9], [48, 72, 6], [54, 67, 9]];       // the whale's own song, sliding
const NOTES = [], write = (b, i, ...n) => NOTES.push([b * 16 + i, ...n]);
for (let b = 0; b < BARS; b++) {
  const film = filmBar(b), swim = b >= WHALE && b < CITY, c = (b >= HOME ? b - HOME : b - WHALE + 24) % 4;
  if (film >= 0) [53, 60].forEach(n => write(b, 0, 'poly1', n, 15.5, 0.5));      // under the song only F and C, which fit whatever it sings
  else if (b < BARS - 1) CHORDS[b < FILM ? (b >> 1 & 1) * 2 : c].forEach(n => write(b, 0, 'poly1', n, 15.5, swim ? 1 : 0.7));
  else [41, 53, 60, 67].forEach(n => write(b, 0, 'poly1', n, 12, 0.6));
  if (swim) [[0, 5, 0], [6, 3, 0], [10, 2, 12], [12, 2, 0], [14, 2, 12]].forEach(([i, long, up]) => write(b, i, 'melody1', ROOT[c] + up, long, up ? 0.7 : 1));
}
CALL.forEach(([i, n, long]) => write(WHALE, i, 'melody2', n, long, 0.8));
CALL.slice(0, 4).forEach(([i, n, long]) => write(HOME, i, 'melody2', n - 12, long, 0.6));

const [DUST, SWIM, LIFT] = [0, 1, 2];
const BEATS = {
  ...beat(DUST, { hat: '..o. ..o. ..o. ..oo' }),
  ...beat(SWIM, { kick: 'X... X... X... X.x.', clap: '.... X... .... X...', hat: 'o.x. o.x. o.x. oxxo', tom: '...o .... ..x. ....' }),
  ...beat(LIFT, { kick: 'X... X... X.X. ....', snare: 'o.o. o.x. x.x. XXXX', hat: 'x.x. x.x. x.x. ....' }),
};
// the board a new MARBLES starts with, but emptier: a marble touches three or four things on its way
const FEW = { k4: 0, k8: 0, k10: 0, k11: 0 };
const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'marbles1', type: 'marbles', n: 1, opts: { target: 'strike1' }, params: { every: 3, gravity: 420, bounce: 0.5, range: 6, length: 0.5, touch: 0.8, ...FEW } },
    { id: 'strike1', type: 'strike', n: 1, params: { thing: THING_NAMES.indexOf('bar'), hit: HITTERS.indexOf('soft mallet'), where: 0.2, force: 0.4, ring: 0.5, bright: 0.2, scale: at(SCALES, 'minor pent'), level: 0.85 } },
    { id: 'delay1', type: 'delay', n: 1, params: { repeats: 0.25, mix: 0.12 } },
    { id: 'video1', type: 'video', n: 1, opts: { wants: WAITS, beat: { bpm: BPM, at: 0 }, cues: [...CUES, null, null, null, null, null, null] }, params: { play: 0, sync: 1, loop: 0, level: 1, trails: 0.3 } },
    { id: 'repeat1', type: 'repeat', n: 1, params: { chance: 0, every: at(EVERY, 'every beat'), size: at(SIZES, '1/32'), length: at(LENGTHS, '1/2 beat') } },
    { id: 'poly1', type: 'poly', n: 1, params: { sound: 1, scale: at(SCALES, 'minor'), tone: 0.2, attack: 0.5, decay: 2, sustain: 0.8, release: 0.8, level: 0.65 } },
    { id: 'melody1', type: 'melody', n: 1, params: { patch: LEAD_NAMES.indexOf('rubber'), scale: at(SCALES, 'minor'), glide: 0.04, attack: 0.004, release: 0.1, colour: 0.35, level: 0.8 } },
    { id: 'melody2', type: 'melody', n: 2, params: { patch: LEAD_NAMES.indexOf('whale'), scale: at(SCALES, 'minor'), glide: 0.35, attack: 0.12, release: 0.5, colour: 0.3, level: 0.75 } },
    { id: 'drums1', type: 'drums', n: 1, params: { on: 0, kit: at(KITS, 'deep'), punch: 0.4, level: 0.42, which: DUST, ...local('drums1', BEATS) } },
    { id: 'nebula1', type: 'nebula', n: 1, params: { reverb: 0.75, shimmer: 0, echo: 0.05 } },
    { id: 'comp1', type: 'comp', n: 1, params: { threshold: -16, ratio: 2, attack: 0.02, release: 0.15, gain: 6 } },
  ],
  channels: [
    { id: 'ch1', params: { level: 0.95, send: 0 } }, { id: 'ch2', params: { level: 0.9, send: 0.25 } }, { id: 'ch3', params: { level: 0.9, send: 0.3 } },
    { id: 'ch4', params: { level: 0.9, send: 0 } }, { id: 'ch5', params: { level: 0.8, send: 0.5 } }, { id: 'ch6', params: { level: 0.5, send: 0.04 } },
  ],
  wires: [['video1', 'repeat1'], ['repeat1', 'ch1'], ['strike1', 'delay1'], ['delay1', 'ch2'], ['poly1', 'ch3'], ['melody1', 'ch4'], ['melody2', 'ch5'], ['drums1', 'ch6']],
  spaceFx: ['nebula1'], masterFx: ['comp1'],
  master: { volume: 0.8, tone: 0 }, panel: { key: F, tempo: BPM, swing: 0 },
};

// ---- over the rack ----
const BEAM = {
  titles: [{ bar: 1, to: 4.8, big: 'ASTRA' }, { bar: RINGS + 0.5, to: RINGS + 3, big: 'YOU GOT STARS' }, { bar: WHALE + 0.3, to: WHALE + 2, big: 'YOU GOT WHALES' }, { bar: BAR, to: BAR + 2, big: 'AND A BAR' }],
  whale: [{ from: WHALE, to: CITY + 1 }],
  fx: {
    film: [[FILM, 0], [FILM + 1, 0.45], [RINGS, 0.35], [WHALE, 0.35], [CITY, 0.55], [CITY + 4, 0.5], [HOME - 1, 0.6], [HOME, 0]],
    stars: [[0, 0.25], [FILM - 1, 0.45], [FILM, 1], [FILM + 1, 0.5], [RINGS, 0.35], [HUSH, 0.4], [WHALE, 0.9], [CITY, 0.45], [INSIDE, 0.5], [HOME, 0.8], [BARS, 0.1]],
    rings: [[RINGS - 1, 0], [RINGS, 0.6], [THREAD - 1, 0.6], [THREAD, 0], [INSIDE, 0], [INSIDE + 1, 0.45], [HOME, 0.6], [HOME + 2, 0]],
    thread: [[THREAD, 0], [THREAD + 0.5, 0.75], [HUSH, 0.75], [WHALE, 0.4], [WHALE + 0.5, 0], [BAR, 0], [BAR + 1, 0.6], [HOME, 0.7], [BARS - 0.5, 0]],
  },
};
const look = name => ({ 'video1.look': at(LOOKS, name) });
const SCORE = [
  { at: 0, name: 'stars fall on wood', show: 'marbles1', set: {}, turn: {} },
  { at: 4, name: 'stars fall on wood', show: 'strike1', set: { 'drums1.on': 1 }, turn: {} },
  { at: FILM, name: 'through the layers', show: 'video1', roll: { video1: START }, set: { 'drums1.on': 0, 'poly1.level': 0.5 }, turn: {} },
  { at: RINGS, name: 'rings', show: 'video1', set: {}, turn: {} },
  { at: THREAD, name: 'weave the thread', show: 'video1', set: {}, turn: {} },
  { at: HUSH, name: 'closer to the light', show: 'marbles1', set: {}, turn: { 'video1.trails': [0.5, 4] } },
  { at: WHALE, name: 'a whale swims by', show: 'melody2', halt: ['video1'], set: { 'drums1.on': 1, 'poly1.level': 0.6, 'video1.trails': 0.3 }, turn: {} },
  { at: CITY, name: 'a city on its back', show: 'video1', roll: { video1: WHALES }, set: { 'drums1.on': 0, 'poly1.level': 0.5 }, turn: {} },
  { at: BAR, name: 'a room inside', show: 'video1', set: {}, turn: {} },
  { at: INSIDE, name: 'the lights of the city', show: 'video1', set: look('heat'), turn: {} },
  { at: INSIDE + 2, name: 'the lights of the city', show: 'video1', set: look('all colours'), turn: {} },
  { at: HOME, name: 'only stars', show: 'marbles1', halt: ['video1'], set: { 'poly1.level': 0.55 }, turn: {} },
];
// the marbles rest while the film sings. Where each one is let go: every place is another way down the board
const DROPS = [0.36, 0.62, 0.45, 0.28, 0.7];
const page = bar => {
  const film = filmBar(bar);
  return { set: {
    'marbles1.start': DROPS[(bar >> 1) % 5], 'marbles1.on': film >= 0 || bar >= BARS - 2 ? 0 : 1,
    'drums1.which': bar === CITY - 1 || bar === FILM - 1 ? LIFT : bar >= WHALE && bar < CITY ? SWIM : DUST,
    'repeat1.chance': film === 27 ? 0.6 : 0,
  } };
};
export default { title: 'Astra', about: 'a few falling stars, a flight through glowing layers, and a whale with a city on its back', rack: RACK, score: SCORE, bars: BARS, page, notes: NOTES, beam: BEAM, ready: clipBringer('astra.mp4', 'astra') };
