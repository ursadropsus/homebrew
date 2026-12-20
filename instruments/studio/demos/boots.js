// BOP BOP BOOTS, a demo (see ../demo.js).
//
// An original piece in the spirit of Plaid's "Squance". Only how that track behaves was studied (tempo, balance, where the hits
// fall, how busy its lines are, when layers come and go): a bopping note that opens the track and never stops, a deep bass that
// slides and squelches, kicks in pairs, brass, and one long swell, a short gap and another. Notes, chords, beats and sounds were
// written for this rack: nothing was sampled, transcribed or copied, and it should stay that way when you change it.
import { stepsId, feelId, SOUND_NAMES } from '../../../devices/drums.js';
import { LEAD_NAMES } from '../../../devices/leads.js';
import { WAVES } from '../../../devices/blip.js';
import { steps, local, SILENT } from './notes.js';

// all in dorian, 7 = an octave up. The bass is the hook: two bars, round and round, and a run every eighth bar
const BASS = ['0! - - 7! -~ 6 - 4~ 3 - 4 . 0! -~ 2~ 3', '0! - - 7! -~ 6 - 4~ 3 - 1 . 3!~ 4~ 6~ 7'];
const RUN = '0! - 0 7!~ 6 - 4~ 3 0! . 7!~ 6~ 4~ 3 1!~ 2';
// the bop: one note on the eighths, from the first bar to the last, and a small answer at the end of each bar
const BOP = ['7! . 7 . 7 . 7 . 7! . 7 . 7 . 4 .', '7! . 7 . 7 . 7 . 8! . 7 . 4 . 6 .', '7! . 7 . 7 . 7 . 7! . 7 . 7 . 4 .', '7! . 7 . 7 . 7 . 9! . 8 . 6 . 4 .'];
// brass: answers between the beats
const BRASS = ['. . . 3! . . 3 . . . 2! . . 3! . .', '. . . 3! . . 6! . . . 4! . . . . .', '. . . 3! . . 3 . . . 2! . . 3! . .', '. . . 6! . . 4! . . . 3! . . 2 . 3'];
// an old keyboard, running up and down in leaps
const SQUIGGLE = ['0! 7 4 . 9! 6 . 4 2 8! . 5 3 9 6 .', '1! 9 6 . 8! 3 . 6 0 7! 4 . 9 8 2 4'];

// ---------- beats: X hard, x as it comes, o soft ----------
const TRACKS = ['kick', 'snare', 'clap', 'hat', 'open', 'tom'];
const beat = (b, rows) => Object.fromEntries(TRACKS.flatMap(track => {
  const s = [...(rows[track] ?? '').replace(/ /g, '')], mask = ch => s.reduce((m, c, i) => (c === ch ? m + 2 ** i : m), 0);
  return [[`drums1.${stepsId(track, b)}`, mask('X') + mask('x') + mask('o')], [`drums1.${feelId(track, b)}`, mask('X') + mask('o') * 65536]];
}));
const [VERSE, CHORUS, FILL, CLAPS] = [0, 1, 2, 3];
const beats = {
  ...beat(VERSE, { kick: 'X.X. .... X.X. ...o', clap: '.... X... .... X...', hat: 'x.X. x.X. x.X. x.Xo', tom: '.... ..x. .... .x..' }),
  ...beat(CHORUS, { kick: 'X.X. .... X.X. ...x', snare: '.... X..o ...o X.o.', clap: '.... X... .... X...', hat: 'xoXo xoXo xoXo xoXx', open: '.... .... .... ..x.', tom: '...x ..x. .... .x.x' }),
  ...beat(FILL, { kick: 'X.X. .... X.X. ....', snare: '.... X... .xx. XxXX', clap: '.... X... .... ....', hat: 'xoXo xoXo x.X. ....', tom: '.... ..x. .... ....' }),
  ...beat(CLAPS, { clap: '.... X... .... X...', hat: '..x. ..x. ..x. ..x.', tom: '.... ..x. .... .x..' }),
};

// ---------- the rack ----------
const G = 195.9977, DORIAN = 3, S16 = 2;                    // the key, the scale and the step size of a SEQUENCER
const seq = (n, target, params, text = SILENT) => ({ id: `seq${n}`, type: 'seq', n, opts: { target }, params: { on: 0, rate: S16, ...local(`seq${n}`, steps(`seq${n}`, text)), ...params } });
const lead = (n, params) => ({ id: `melody${n}`, type: 'melody', n, params: { scale: DORIAN, ...params } });
const GATE = { seq1: 0.35, seq2: 0.5, seq3: 0.8, seq4: 0.75, seq5: 0.6 };
const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'drums1', type: 'drums', n: 1, params: { kit: 2, punch: 0.6, pump: 0.35, tone: 1, level: 0.75, decay: 0.8, hatLevel: 1.5, openLevel: 1.2, which: VERSE, clapSound: SOUND_NAMES.indexOf('big clap'), tomSound: SOUND_NAMES.indexOf('wood block'), ...local('drums1', beats) } },
    { id: 'repeat1', type: 'repeat', n: 1, params: { chance: 0, every: 5, size: 3, length: 1 } },
    seq(3, 'melody3', { gate: GATE.seq3 }, BASS[0]),
    lead(3, { patch: LEAD_NAMES.indexOf('rubber'), oct: -2, colour: 0.4, glide: 0.11, attack: 0.008, release: 0.04, level: 1 }),      // the bass
    seq(2, 'melody2', { gate: GATE.seq2, on: 1 }, BOP[0]),
    lead(2, { patch: LEAD_NAMES.indexOf('toy'), oct: 1, colour: 0.45, level: 1 }),                                                 // the bop
    { id: 'lfo1', type: 'lfo', n: 1, params: { sync: 1, cycle: 2, amt1: 0.4 }, opts: { links: ['ch2.pan', null, null, null] } },
    seq(4, 'poly1', { gate: GATE.seq4 }, BRASS[0]),
    { id: 'poly1', type: 'poly', n: 1, params: { sound: 1, scale: DORIAN, chord: 3, oct: 0, tone: 0.75, pluck: 0.45, detune: 0.55, attack: 0.012, decay: 0.5, sustain: 0.7, release: 0.07, level: 1 } },      // brass
    { id: 'puff1', type: 'puff', n: 1, params: { cutoff: 450, res: 2, depth: 0, breath: 0.2 } },             // opens over the whole swell
    { id: 'drive1', type: 'drive', n: 1, params: { shape: 1, drive: 0.4, tone: 0.8, level: 1.5 } },
    { id: 'ensemble1', type: 'ensemble', n: 1, params: { ensemble: 0.4 } },
    seq(1, 'melody1', { gate: GATE.seq1 }, SQUIGGLE[0]),
    lead(1, { patch: 0, wave: WAVES.indexOf('square'), oct: 1, colour: 0.3, glide: 0.04, attack: 0.004, release: 0.04, level: 0.7 }),      // the old keyboard
    { id: 'delay1', type: 'delay', n: 1, params: { time: 2, repeats: 0.25, tone: 0.5, width: 0.9, mix: 0.14 } },
    seq(5, 'melody4', { gate: GATE.seq5 }, BRASS[0]),
    lead(4, { patch: LEAD_NAMES.indexOf('synth'), oct: 1, colour: 0.4, glide: 0.08, attack: 0.008, release: 0.06, level: 1 }),       // a trumpet of sorts, over the brass
    { id: 'nebula1', type: 'nebula', n: 1, opts: { wetOnly: true }, params: { reverb: 0.6, decay: 1, shimmer: 0, echo: 0 } },
    { id: 'comp1', type: 'comp', n: 1, params: { threshold: -18, ratio: 2.5, attack: 0.01, release: 0.1, gain: 9 } },      // on the master: glue, and the level back
  ],
  channels: [
    { id: 'ch1', params: { level: 0.52, send: 0.04 } },
    { id: 'ch2', params: { level: 0.8, pan: -0.15, send: 0.1 } },
    { id: 'ch3', params: { level: 0.4, pan: 0, send: 0.15 } },
    { id: 'ch4', params: { level: 0.9, send: 0 } },
    { id: 'ch5', params: { level: 0.8, send: 0.12 } },
    { id: 'ch6', params: { level: 0.95, pan: 0.2, send: 0.15 } },
  ],
  wires: [['drums1', 'repeat1'], ['repeat1', 'ch1'], ['melody1', 'delay1'], ['delay1', 'ch2'], ['melody2', 'ch3'], ['melody3', 'ch4'],
    ['poly1', 'puff1'], ['puff1', 'drive1'], ['drive1', 'ensemble1'], ['ensemble1', 'ch5'], ['melody4', 'ch6']],
  spaceFx: ['nebula1'], masterFx: ['comp1'],
  master: { volume: 0.8, tone: 0.1 },
  panel: { key: G, tempo: 128, swing: 0.08 },
};

// ---------- the score ----------
// at: bar; show: the module to look at; set: knobs that jump; turn: { knob: [to, over how many bars] }
// wow: how far the bass opens (its COLOUR), for a plain and an accented note. The bass hardly stops: what grows is everything above it
const ALL_OFF = Object.fromEntries([1, 2, 3, 4, 5].map(n => [`seq${n}.on`, 0]));
const SCORE = [
  { at: 0, name: 'bop', show: 'seq2', wow: [0.15, 0.4], set: { 'drums1.on': 0 }, turn: { 'ch3.level': [0.8, 8] } },
  { at: 4, name: 'bop bop', show: 'poly1', wow: [0.15, 0.4], set: { 'seq4.on': 1 }, turn: { 'puff1.cutoff': [1100, 8] } },
  { at: 8, name: 'boots on', show: 'melody3', wow: [0.2, 0.5], set: { 'seq3.on': 1 }, turn: {} },
  { at: 12, name: 'stepping out', show: 'drums1', wow: [0.2, 0.55], set: { 'drums1.on': 1, 'drums1.which': VERSE }, turn: {} },
  { at: 20, name: 'brass', show: 'puff1', wow: [0.25, 0.6], set: {}, turn: { 'puff1.cutoff': [6000, 24], 'ch5.level': [1.25, 20] } },
  { at: 28, name: 'old keyboard', show: 'seq1', wow: [0.3, 0.7], set: { 'seq1.on': 1, 'drums1.which': CHORUS }, turn: { 'ch2.level': [1.25, 16], 'melody1.colour': [0.8, 20] } },
  { at: 40, name: 'splash', show: 'seq3', wow: [0.4, 0.9], set: { 'seq5.on': 1 }, turn: { 'ch6.level': [1.25, 10], 'ch3.level': [1.1, 10], 'melody2.colour': [0.65, 10] } },
  { at: 52, name: 'one boot stuck', show: 'seq2', wow: [0.2, 0.5], set: { 'seq1.on': 0, 'seq3.on': 0, 'seq5.on': 0, 'drums1.which': CLAPS, 'puff1.cutoff': 700, 'ch2.level': 0.8, 'ch5.level': 0.9, 'ch6.level': 0.95, 'melody1.colour': 0.3, 'melody2.colour': 0.45, 'ch3.level': 0.75 }, turn: {} },
  { at: 56, name: 'boots on', show: 'melody3', wow: [0.3, 0.65], set: { 'seq3.on': 1, 'drums1.which': CHORUS }, turn: { 'puff1.cutoff': [8000, 24], 'ch5.level': [1.25, 16] } },
  { at: 64, name: 'old keyboard', show: 'seq1', wow: [0.35, 0.8], set: { 'seq1.on': 1 }, turn: { 'ch2.level': [1.25, 12], 'melody1.colour': [1, 20] } },
  { at: 72, name: 'bigger splash', show: 'seq5', wow: [0.45, 1], set: { 'seq5.on': 1 }, turn: { 'ch6.level': [1.25, 8], 'ch3.level': [1.15, 10], 'melody2.colour': [0.75, 10] } },
  { at: 88, name: 'bop', show: 'seq2', wow: [0.2, 0.5], set: { ...ALL_OFF, 'seq2.on': 1, 'drums1.on': 0, 'melody2.colour': 0.45 }, turn: { 'ch3.level': [0.6, 2] } },
  { at: 90, name: 'bye', show: 'seq2', wow: [0.2, 0.5], set: { ...ALL_OFF }, turn: {} },
];
const BARS = 91;                  // the last one lets the echoes ring

// what a bar needs written: → { set: knobs, lines: the text each SEQUENCER plays (for its accents and slides), wow }
function page(bar) {
  const part = SCORE.findLast(c => c.at <= bar), run = bar >= 8 && bar % 8 === 3, set = { 'repeat1.chance': 0 };
  const lines = { seq1: SQUIGGLE[bar % 2], seq2: BOP[bar % 4], seq3: run ? RUN : BASS[bar % 2], seq4: BRASS[bar % 4], seq5: BRASS[bar % 4] };
  for (const [id, text] of Object.entries(lines)) Object.assign(set, steps(id, text));
  const beat = SCORE.findLast(c => c.at <= bar && 'drums1.which' in c.set)?.set['drums1.which'] ?? VERSE;
  set['drums1.which'] = run && beat !== CLAPS ? FILL : beat;
  if (bar >= 20 && bar % 8 === 7) Object.assign(set, { 'repeat1.chance': 1, 'repeat1.size': [3, 5][(bar >> 3) % 2] });      // a stutter, now and then
  return { set, lines, wow: part.wow };
}
// accents: how bright a LEAD plays a plain and an accented note (the bass: see wow)
const BITE = { seq3: ['melody3.colour'], seq5: ['melody4.colour', 0.35, 0.65] };

export default { title: 'Bop Bop Boots', about: 'drums, a squelching bass and brass', rack: RACK, score: SCORE, bars: BARS, gate: GATE, bite: BITE, page };
