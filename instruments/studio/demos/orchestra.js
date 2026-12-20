// SMALL TUNE, BIG ROOM, a demo (see ../demo.js): what one ORCHESTRA and a few SEQUENCERs can do. One small tune, and everything else listens to it:
// the others are on FIT, so their chords, bass, second voice and answers are worked out from the tune while it plays (devices/harmony.js).
// Only the tune and where the others have room is written here. An original piece: nothing sampled from or modelled on someone's track.
import { Orchestra, SECTIONS, WAYS, TEMPLATES } from '../../../devices/orchestra.js';
import { PLUGIN_NAMES } from '../../../devices/plugins.js';
import { FITS } from '../../../devices/sequencer.js';
import { steps, local } from './notes.js';

const D = 146.8324, MINOR = 4, [QUARTER, EIGHTH, SIXTEENTH, HALF] = [0, 1, 2, 3];
const how = (part, name) => (SECTIONS[part].ways ?? WAYS).indexOf(name), fit = name => FITS.indexOf(name);
const TIMPANI = 0, CYMBALS = 3, at = part => 'orchestra1:' + part;

// the tune, two bars of eighths; 7 = an octave up
const TUNE = ['4 . 7 4 5 . 7 . 6 4 2 4 3 . 1 .', '4 . 7 4 5 . 7 . 9 . 6 4 8 6 3 1'];
const HIGH = ['9 . 6 9 8 . 6 8 7 5 3 5 4 . 2 4', '9 . 6 9 8 . 6 8 7 . 5 7 8 . 9 8'];
// the same thought, slowly: four bars of quarters
const SLOW = '7 4 5 7 6 4 3 1 5 7 3 5 4 . 2 .';
const LOW = '1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1', WALK = '1 1 1 3 1 1 1 3 1 1 1 3 1 1 2 3';
const RUN = '2 3 4 5 6 7 8 9 8 7 6 5 4 3 2 1', DROPS = '9 . 7 . 8 . 6 . 9 . 7 . 5 . 6 .';
const DRUM = '1 . . 1 1 . 1 . 1 . . 1 1 . 1 1', ROLL = '1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1', CRASH = '1 . . . . . . . . . . . . . . .', HOME = '0 . . . . . . . . . . . . . . .';

const seq = (n, to, params) => ({ id: `seq${n}`, type: 'seq', n, opts: { target: to[0], ...(to.length > 1 ? { also: to.slice(1) } : {}) }, params: { on: 0, ...params } });
const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'orchestra1', type: 'orchestra', n: 1, params: { ...Orchestra.fresh, scale: MINOR, conduct: 0.35, hall: 0.5, level: 0.8, highHow: how('high', 'plucked'), highLevel: 0.85, woodOct: 1, woodLevel: 0.7, lowLevel: 0.75, brassOct: 0, brassLevel: 0.6, percPlayers: TIMPANI, percLevel: 0.65, harpPlayers: 1, harpLevel: 0.6,
      allFx1: PLUGIN_NAMES.indexOf('squeeze'), allAmt1: TEMPLATES['film score'].allAmt1, allSet1: TEMPLATES['film score'].allSet1 } },
    seq(1, [at('high')], { rate: EIGHTH, gate: 0.9 }),                                  // the tune
    seq(2, [at('low')], { fit: fit('as bass'), rate: HALF, gate: 0.95 }),
    seq(3, [at('harp')], { fit: fit('answers'), rate: EIGHTH, gate: 0.8 }),
    seq(4, [at('wood')], { fit: fit('second voice'), gate: 0.9 }),
    seq(5, [at('perc')], { fit: fit('as bass'), rate: QUARTER, gate: 0.8 }),
    { id: 'comp1', type: 'comp', n: 1, params: { threshold: -16, ratio: 2, attack: 0.03, release: 0.25, gain: 4 } },
  ],
  channels: [{ id: 'ch1', params: { level: 1, send: 0 } }],
  wires: [['orchestra1', 'ch1']], spaceFx: [], masterFx: ['comp1'],
  master: { volume: 0.8, tone: 0 }, panel: { key: D, tempo: 100, swing: 0 },
};
for (const [n, text] of [[1, TUNE[0]], [2, LOW], [3, DROPS], [4, LOW], [5, DRUM]]) Object.assign(RACK.devices[n].params, local(`seq${n}`, steps(`seq${n}`, text)));

const o = set => Object.fromEntries(Object.entries(set).map(([k, v]) => ['orchestra1.' + k, v]));
const SCORE = [
  { at: 0, name: 'one tune, plucked', show: 'seq1', set: { 'seq1.on': 1 }, turn: o({ conduct: [0.45, 4] }) },
  { at: 4, name: 'one more cable: woodwinds', show: 'orchestra1', plays: { seq1: [at('high'), at('wood')] }, set: {}, turn: o({ conduct: [0.5, 6] }) },
  { at: 8, name: 'a bass that listens', show: 'seq2', set: { 'seq2.on': 1 }, turn: {} },
  { at: 12, name: 'answers from the celesta', show: 'seq3', set: { 'seq3.on': 1 }, turn: o({ hall: [0.6, 8] }) },
  { at: 16, name: 'bows', show: 'orchestra1', plays: { seq2: [at('low'), at('brass')] }, set: { ...o({ highHow: how('high', 'long') }), 'seq5.on': 1 }, turn: o({ conduct: [0.68, 8] }) },
  { at: 24, name: 'woodwinds an octave up', show: 'orchestra1', set: { ...o({ woodOct: 2, woodLevel: 0.55 }), 'seq2.rate': QUARTER }, turn: o({ conduct: [0.75, 6] }) },
  { at: 32, name: 'slowly, a second voice', show: 'seq4', plays: { seq1: [at('high')], seq2: [at('low')] }, set: { ...o({ conduct: 0.22, highLevel: 0.6, lowLevel: 0.6, woodOct: 1, woodLevel: 0.6, harpPlayers: 0, harpLevel: 0.45 }), 'seq1.rate': QUARTER, 'seq1.gate': 0.97, 'seq2.rate': HALF, 'seq4.on': 1, 'seq5.on': 0, 'seq3.rate': SIXTEENTH }, turn: o({ conduct: [0.4, 8] }) },
  { at: 40, name: 'trembling', show: 'orchestra1', plays: { seq2: [at('low'), at('brass')] }, set: { ...o({ highHow: how('high', 'trembling'), percHow: how('perc', 'roll'), brassHow: how('brass', 'swelling'), percLevel: 0.4, highLevel: 0.75, lowLevel: 0.75 }), 'seq1.rate': EIGHTH, 'seq3.on': 0, 'seq4.on': 0, 'seq5.on': 1 }, turn: o({ conduct: [0.95, 4], percLevel: [0.75, 4] }) },
  { at: 44, name: 'everyone', show: 'orchestra1', plays: { seq1: [at('high'), at('harp')] }, set: { ...o({ conduct: 0.85, highHow: how('high', 'long'), highOct: 1, highLevel: 0.95, percHow: 0, percPlayers: CYMBALS, percLevel: 0.6, brassHow: 0, brassLevel: 0.7, harpPlayers: 2, harpLevel: 0.45, hall: 0.6 }), 'seq1.gate': 0.95, 'seq2.rate': QUARTER, 'seq4.on': 1 }, turn: {} },
  { at: 45, name: 'everyone', show: 'orchestra1', set: o({ percPlayers: TIMPANI, percLevel: 0.7 }), turn: o({ conduct: [0.95, 7] }) },
  { at: 52, name: 'one tune, plucked', show: 'seq1', plays: { seq1: [at('high')], seq2: [at('low')] }, set: { ...o({ conduct: 0.4, highHow: how('high', 'plucked'), harpPlayers: 1, harpLevel: 0.6 }), 'seq2.on': 0, 'seq4.on': 0, 'seq5.on': 0, 'seq3.on': 1, 'seq3.rate': EIGHTH }, turn: { ...o({ conduct: [0.3, 4] }), tempo: [66, 4] } },
  { at: 56, name: 'good night', show: 'orchestra1', plays: { seq1: [at('high'), at('low'), at('wood'), at('harp')] }, set: { ...o({ highHow: how('high', 'long'), conduct: 0.35, woodOct: 1 }), 'seq1.rate': HALF, 'seq1.gate': 0.97, 'seq3.on': 0 }, turn: o({ conduct: [0.15, 2] }) },
];
const BARS = 58;

function page(bar) {
  const tune = bar >= 56 ? HOME : bar >= 44 && bar < 52 ? HIGH[(bar >> 1) % 2] : bar >= 32 && bar < 40 ? SLOW : bar >= 24 && bar < 28 ? HIGH[(bar >> 1) % 2] : TUNE[bar < 4 || bar >= 52 ? 0 : (bar >> 1) % 2];
  const lines = { seq1: tune, seq2: bar >= 24 && bar < 32 || bar >= 44 ? WALK : LOW, seq3: bar >= 32 && bar < 40 ? RUN : DROPS, seq5: bar === 44 ? CRASH : bar >= 40 && bar < 44 ? ROLL : DRUM };
  return { set: Object.assign({}, ...Object.entries(lines).map(([id, text]) => steps(id, text))) };
}
// its recordings: until they are there, the orchestra plays with players made here
const ready = async studio => { while (Object.values(studio.inst.get('orchestra1')?.dev?.parts ?? {}).some(p => p.loading !== 'here')) await new Promise(r => setTimeout(r, 100)); };
export default { title: 'Small Tune, Big Room', about: 'one tune, and an orchestra that follows it', rack: RACK, score: SCORE, bars: BARS, page, ready };
