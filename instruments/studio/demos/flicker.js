// FLICKER, a demo (see ../demo.js): a minute of the film "Flicker" (flicker.mp4, the author's own song and film, not 0BSD, see README.md here) and a small
// band around it. The film begins with a pattern in an old sequencer and the words "how it started", so this does too.
// The copy here has its beat straightened to an even 122 (it wandered between 121.4 and 122.1), so SYNC holds and every word can be cut on a 16th.
// D and G take turns, a bar each. What the band plays was written for this rack.
import { SCALES } from '../../../devices/melody.js';
import { LEAD_NAMES } from '../../../devices/leads.js';
import { SHAPES, CYCLES } from '../../../devices/lfo.js';
import { SIZES, EVERY, LENGTHS } from '../../../devices/repeat.js';
import { steps, local, beat, SILENT } from './notes.js';
import { clipBringer, WAITS } from './clip.js';

const BPM = 122, D = 146.8324, at = (map, name) => Object.keys(map).indexOf(name);
// ---- the film ---- cues by its beats
const CUES = [0, 14, 93, 96, 114], [START, BEAUTIFULLY, FLICKER, JUMPS, SO_BACK] = [0, 1, 2, 3, 4];
// ---- the form, in bars ---- the film's bars 0 to 23, then its "flicker" twice a bar long, then the rest of it, then its first drop once more
const FILM = 8, DROP = FILM + 4, VERSE = FILM + 12, HUSH = FILM + 20, STUCK = FILM + 24, BACK = STUCK + 2, AGAIN = BACK + 6, ALONE = AGAIN + 8, BARS = ALONE + 3;

// ---- what the band plays ----
// the pattern: [over D, over G], in the major pentatonic, 5 = an octave up
const SPARK = ['5 . . . . . 3 . . . 5 . . . . .', '4 . . . . . 5 . . . 4 . . . . .'];
const MORE = ['5 . . . 2 . 3 . . . 5 . 3 . . .', '4 . . . 6 . 5 . . . 4 . 5 . . .'];
const HOOK = ['5 . 3 . 2 . 3 5 . 6 . 5 3 . 2 .', '4 . 5 . 6 . 5 4 . 3 . 4 5 . 6 .'];
const HIGH = ['5 8 . 5 7 . 5 . 6 8 . 6 5 . 7 .', '4 6 . 4 9 . 6 . 8 6 . 4 5 . 6 8'];
const BASS = ['0 . . 0 . . 0 . 0 . . 0 . . 4 .', '3 . . 3 . . 3 . 3 . . 3 . 4 . 4'], ROOT = ['0 . . . . . . . 0 . . . . . . .', '3 . . . . . . . 3 . . . . . . .'];
const [TICK, FULL, FILL, SOFT] = [0, 1, 2, 3];
const BEATS = {
  ...beat(TICK, { hat: '..o. ..o. ..o. ..oo' }),
  ...beat(FULL, { kick: 'X.x. .... ..x. ..x.', clap: '.... X... .... X...', hat: 'xoXo xoXo xoXo xoXo', open: '.... .... .... ..x.' }),
  ...beat(FILL, { kick: 'X... X... X.X. XXXX', snare: '.... .... o.o. xxXX', hat: 'x.x. x.x. xxxx xxxx' }),
  ...beat(SOFT, { kick: 'x... .... ..o. ....', hat: 'o.x. o.x. o.x. o.xo', clap: '.... o... .... o...' }),
};
// chords for the POLY SYNTH, 60 = middle C: with the third where the song has one, open under the verse
const WARM = [[62, 66, 69, 76], [62, 67, 71, 74]], OPEN = [[57, 62, 64, 69], [57, 62, 67, 69]];
const NOTES = [];
for (let b = 4; b < ALONE; b++) {
  const chord = b >= STUCK && b < BACK ? [62, 69, 74, 81] : (b >= VERSE && b < BACK ? OPEN : WARM)[b % 2], loud = b < FILM ? 0.5 : b >= VERSE && b < STUCK ? 0.5 : b >= AGAIN ? 0.9 : 0.7;
  if (b >= STUCK && b < BACK) { for (let i = 0; i < 16; i += 2) chord.forEach(n => NOTES.push([b * 16 + i, 'poly1', n, 1, 0.4 + ((b - STUCK) * 16 + i) / 60])); }
  else chord.forEach(n => NOTES.push([b * 16, 'poly1', n, 15.5, loud]));
}
[50, 62, 69, 74, 78].forEach(n => NOTES.push([(BARS - 1) * 16, 'poly1', n, 12, 0.6]));

const seq = (n, target, params) => ({ id: `seq${n}`, type: 'seq', n, opts: { target }, params: { on: 0, rate: 2, ...local(`seq${n}`, steps(`seq${n}`, SILENT)), ...params } });
const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    seq(1, 'melody1', { on: 1, gate: 0.5 }),
    { id: 'melody1', type: 'melody', n: 1, params: { patch: LEAD_NAMES.indexOf('synth'), scale: at(SCALES, 'major pent'), oct: 1, glide: 0, attack: 0.004, release: 0.18, colour: 0.3, level: 1 } },
    { id: 'delay1', type: 'delay', n: 1, params: { repeats: 0.4, mix: 0.3 } },
    { id: 'video1', type: 'video', n: 1, opts: { wants: WAITS, beat: { bpm: BPM, at: 0 }, cues: [...CUES.map(b => +(b * 60 / BPM).toFixed(3)), null, null, null] }, params: { play: 0, sync: 1, loop: 0, level: 0.78 } },
    { id: 'repeat1', type: 'repeat', n: 1, params: { chance: 0, every: at(EVERY, 'every beat'), size: at(SIZES, '1/32'), length: at(LENGTHS, '1/2 beat') } },
    { id: 'lfo1', type: 'lfo', n: 1, opts: { links: ['video1.light', 'poly1.tone', 'melody1.colour', null] }, params: { shape: at(SHAPES, 'random steps'), sync: 1, cycle: at(CYCLES, '1/8'), amt1: 0, amt2: 0, amt3: 0.35 } },
    { id: 'poly1', type: 'poly', n: 1, params: { scale: at(SCALES, 'major'), tone: 0.35, attack: 0.02, decay: 1.6, sustain: 0.5, release: 0.5, level: 0.75 } },
    seq(2, 'melody2', { gate: 0.7 }),
    { id: 'melody2', type: 'melody', n: 2, params: { patch: LEAD_NAMES.indexOf('rubber'), scale: at(SCALES, 'major'), oct: -1, glide: 0.03, attack: 0.004, release: 0.12, colour: 0.3, level: 0.85 } },
    { id: 'drums1', type: 'drums', n: 1, params: { on: 0, kit: 3, punch: 0.45, level: 0.65, which: TICK, hatLevel: 0.8, ...local('drums1', BEATS) } },
    { id: 'nebula1', type: 'nebula', n: 1, params: { reverb: 0.6, shimmer: 0.1, echo: 0.05 } },
    { id: 'comp1', type: 'comp', n: 1, params: { threshold: -16, ratio: 2, attack: 0.02, release: 0.15, gain: 6 } },
  ],
  channels: [{ id: 'ch1', params: { level: 0.95, send: 0 } }, { id: 'ch2', params: { level: 1.1, send: 0.2 } }, { id: 'ch3', params: { level: 1, send: 0.25 } }, { id: 'ch4', params: { level: 0.95, send: 0 } }, { id: 'ch5', params: { level: 0.4, send: 0.03 } }],
  wires: [['video1', 'repeat1'], ['repeat1', 'ch1'], ['melody1', 'delay1'], ['delay1', 'ch2'], ['poly1', 'ch3'], ['melody2', 'ch4'], ['drums1', 'ch5']], spaceFx: ['nebula1'], masterFx: ['comp1'],
  master: { volume: 0.8, tone: 0 }, panel: { key: D, tempo: BPM, swing: 0 },
};
const SCORE = [
  { at: 0, name: 'how it started', show: 'seq1', set: {}, turn: { 'melody1.colour': [0.5, 8] } },
  { at: 2, name: 'how it started', show: 'seq1', set: { 'drums1.on': 1 }, turn: {} },
  { at: 4, name: 'two friends', show: 'poly1', set: { 'seq2.on': 1 }, turn: { 'poly1.tone': [0.5, 4] } },
  { at: FILM, name: 'and a film', show: 'video1', roll: { video1: START }, set: { 'seq1.on': 0, 'seq2.on': 0, 'drums1.on': 0, 'poly1.tone': 0.3 }, turn: {} },
  { at: DROP, name: 'beautifully', show: 'video1', set: { 'seq1.on': 1, 'drums1.on': 1, 'poly1.tone': 0.5, 'melody1.level': 0.7 }, turn: {} },
  { at: DROP + 4, name: 'the old pattern joins in', show: 'seq1', set: {}, turn: {} },
  { at: VERSE, name: 'under the words', show: 'video1', set: { 'seq1.on': 0, 'poly1.tone': 0.3 }, turn: {} },
  { at: HUSH, name: 'close to the flicker', show: 'video1', set: { 'drums1.on': 0 }, turn: { 'lfo1.amt1': [0.85, 4], 'lfo1.amt2': [0.8, 4] } },
  { at: STUCK, name: 'flicker flicker flicker', show: 'video1', set: { 'drums1.on': 1 }, turn: { 'poly1.tone': [0.7, 2], 'video1.pixels': [0.35, 2] } },
  { at: BACK, name: 'jumps again', show: 'video1', set: { 'lfo1.amt1': 0.5, 'lfo1.amt2': 0.5, 'video1.pixels': 1, 'poly1.tone': 0.5, 'seq1.on': 1 }, turn: { 'lfo1.amt1': [0.5, 2], 'lfo1.amt2': [0.5, 2] } },
  { at: AGAIN, name: 'beautifully, everyone', show: 'video1', set: { 'seq2.on': 1, 'drums1.pump': 0.25, 'poly1.tone': 0.6, 'melody1.level': 0.8 }, turn: {} },
  { at: AGAIN + 4, name: 'beautifully, everyone', show: 'drums1', set: {}, turn: {} },
  { at: ALONE, name: 'so back', show: 'seq1', halt: ['video1'], set: { 'seq2.on': 0, 'drums1.on': 0, 'drums1.pump': 0, 'melody1.level': 1 }, turn: { 'melody1.colour': [0.2, 2] } },
];
// where the film jumps, by 16ths. A word starts a moment before its beat, so it's called one 16th early
const cut = (...calls) => Array.from({ length: 16 }, (_, i) => calls.find(c => c[0] === i)?.[1] ?? null);
const CUTS = {
  [STUCK - 1]: cut([15, FLICKER]),
  [STUCK]: cut([3, FLICKER], [7, FLICKER], [11, FLICKER], [15, FLICKER]), [STUCK + 1]: cut([3, FLICKER], [7, FLICKER], [11, FLICKER], [15, FLICKER]),
  [BACK]: cut([0, JUMPS]),
  [AGAIN - 1]: cut([7, BEAUTIFULLY]),
  [ALONE - 1]: cut([7, SO_BACK]),
};
function page(bar) {
  const g = bar % 2, tune = bar < 2 ? SPARK : bar < 4 ? MORE : bar < DROP + 4 ? HOOK : bar < VERSE ? HIGH : bar >= ALONE ? (bar === BARS - 1 ? null : SPARK) : bar >= AGAIN + 4 ? HIGH : HOOK;
  const which = bar === STUCK + 1 || bar === AGAIN + 3 || bar === DROP + 7 ? FILL : bar < FILM || bar === STUCK ? TICK : bar >= VERSE && bar < HUSH ? SOFT : FULL;
  return {
    set: { ...steps('seq1', tune ? tune[g] : '0 . . . . . . . . . . . . . . .'), ...steps('seq2', (bar >= VERSE && bar < HUSH ? ROOT : BASS)[g]), 'drums1.which': which, 'repeat1.chance': bar === STUCK + 1 ? 1 : 0 },
    cuts: CUTS[bar] && { video1: CUTS[bar] },
  };
}
export default { title: 'Flicker', about: 'how it started: one pattern, a small band, and a song that comes back', rack: RACK, score: SCORE, bars: BARS, page, notes: NOTES, ready: clipBringer('flicker.mp4', 'flicker') };
