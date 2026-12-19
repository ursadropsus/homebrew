// DEMO: a track the studio plays by itself, "Counting Sideways". Two things, no DOM: a rack, and a score that turns its knobs
// and writes its SEQUENCERs' steps while it plays. Every sound comes from modules you can see; nothing is played back.
//
// An original piece in the style of early-2000s melodic electronica (the starting point was liking Plaid's "Squance"):
// bright plucked lines of different lengths running over each other, a broken beat, chords that keep moving.
// Only the style is borrowed. Notes, chords, beats and sounds were written for this rack: nothing was sampled, transcribed or
// copied, and it should stay that way when you change it.
import { getParam } from '../../kit/params.js';
import { stepsId, feelId } from '../../devices/drums.js';
import { SEQ_STEPS, REST } from '../../devices/sequencer.js';

export const TITLE = 'Counting Sideways';
const BAR = 16;

// ---------- notes: steps of D dorian, 0 = D. A dot is a rest ----------
const notes = text => Array.from({ length: SEQ_STEPS }, (_, i) => { const x = text.split(/\s+/).filter(c => c !== '|')[i]; return x == null || x === '.' ? REST : +x; });
const steps = (seq, text) => Object.fromEntries(notes(text).map((v, i) => [`${seq}.s${i + 1}`, v]));

// eight bars of harmony: Dm7 G7 C Am7 | Dm7 F G7 Em7. Everything below follows it bar by bar
const CHORDS = [0, 3, 6, 4, 0, 2, 3, 1];
const RIFF = [
  '4 . . 7 . 6 4 . 2 . 4 8 . . 7 .', '3 . . 7 . 5 3 . 5 . 7 9 . . 8 .', '3 . . 6 . 8 6 . 5 . 3 8 . . 6 .', '4 . . 8 . 6 4 . 3 . 4 8 . . 9 .',
  '4 . . 7 . 6 4 . 2 . 4 9 . . 8 .', '4 . . 9 . 8 6 . 4 . 6 8 . . 6 .', '5 . . 9 . 7 5 . 3 . 5 7 . . 8 .', '5 . . 8 . 7 5 . 3 . 1 5 . . 3 .',
];
const BASS = [
  '0 . . 0 . . 7 . . 0 . . 4 . 6 .', '3 . . 3 . . 7 . . 3 . . 5 . 3 .', '6 . . 6 . . 3 . . 6 . . 8 . 6 .', '4 . . 4 . . 8 . . 4 . . 3 . 4 .',
  '0 . . 0 . . 7 . . 0 . . 1 . 2 .', '2 . . 2 . . 9 . . 2 . . 4 . 2 .', '3 . . 3 . . 7 . . 3 . . 2 . 3 .', '1 . . 1 . . 8 . . 1 . . 3 . 1 .',
];
const stab = d => [2, 5, 8, 13].reduce((a, i) => ((a[i] = d), a), Array(16).fill('.')).join(' ');
// the tune: a note a beat, four bars at a time
const TUNE = ['4 6 7 4 5 7 8 7 6 3 . 5 4 . 3 4', '4 6 7 9 8 6 . 7 5 7 9 8 7 5 3 .'];
const CALM = ['7 . 4 . 5 . 7 . 6 . 3 . 4 . . .', '4 . 7 . 6 . 4 . 5 . 3 . 1 . . .'];
// a line that is not 16 steps long drifts against the bar: 12 steps (three beats), and 10 in the quiet part
const DRIFT = '7 . 4 . . 6 . . 4 . 8 .', DRIFT10 = '8 . 4 . 7 . . 6 . 4';

// ---------- beats: X hard, x as it comes, o soft ----------
const DRUMS = {
  A: { kick: 'X... ..x. ..x. ....', snare: '.... X..o .o.. X..o', hat: 'x.o. x.oo x.o. x.o.', open: '.... .... .... ..x.', tom: '...o .... .x.. ....' },
  B: { kick: 'X..x ..x. ..X. .x..', snare: '.... X..o .o.o X.o.', hat: 'xoxo xoxo xoxo xoxo', open: '.... ..x. .... ....', tom: '.... ...o .... ..xo' },
  C: { kick: 'X..x ..x. X... ....', snare: '.... X..o ..x. xoxX', clap: '.... .... .... X...', hat: 'xoxo xoxo x.x. ....', open: '.... .... .... ..x.', tom: '.... .... .x.x ..x.' },
  D: { hat: 'o.o. x.oo o.o. x.o.', tom: '...o .... .o.. ..o.' },
};
const beats = {};
Object.values(DRUMS).forEach((beat, b) => {
  for (const track of ['kick', 'snare', 'clap', 'hat', 'open', 'tom']) {
    const s = [...(beat[track] ?? '').replace(/ /g, '')], mask = ch => s.reduce((m, c, i) => (c === ch ? m + 2 ** i : m), 0);
    beats[stepsId(track, b)] = mask('X') + mask('x') + mask('o');
    beats[feelId(track, b)] = mask('X') + mask('o') * 65536;
  }
});
const [A, B, FILL, LIGHT] = [0, 1, 2, 3];

// ---------- the rack ----------
const DORIAN = 3;
const seq = (n, target, params) => ({ id: `seq${n}`, type: 'seq', n, opts: { target }, params: { on: 0, ...params } });
const lead = (n, params) => ({ id: `melody${n}`, type: 'melody', n, params: { scale: DORIAN, ...params } });
const S16 = 2, S4 = 0, S2 = 3;          // step sizes of a SEQUENCER
const pick = (prefix, set) => Object.fromEntries(Object.entries(set).map(([k, v]) => [k.slice(prefix.length + 1), v]));
export const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'drums1', type: 'drums', n: 1, params: { on: 0, kit: 4, punch: 0.4, pump: 0.18, tone: 0.65, level: 0.62, decay: 0.85, which: LIGHT, ...beats } },
    { id: 'repeat1', type: 'repeat', n: 1, params: { chance: 0, every: 5, size: 3, length: 1 } },
    seq(1, 'melody1', { rate: S16, gate: 0.5, ...pick('seq1', steps('seq1', RIFF[0])) }),
    lead(1, { patch: 7, oct: 1, colour: 0.45, level: 0.6 }),                                    // thumb piano: the riff
    { id: 'delay1', type: 'delay', n: 1, params: { time: 2, repeats: 0.42, tone: 0.55, width: 0.9, mix: 0.28 } },
    seq(2, 'melody2', { on: 1, rate: S16, length: 12, gate: 0.5, ...pick('seq2', steps('seq2', DRIFT)) }),
    lead(2, { patch: 6, oct: 1, colour: 0.12, level: 0.45 }),                                   // glass: the drifting line
    { id: 'lfo1', type: 'lfo', n: 1, params: { sync: 1, cycle: 2, amt1: 0.3, amt2: 0.12 }, opts: { links: ['ch3.pan', 'melody1.colour', null, null] } },
    seq(3, 'melody3', { rate: S16, gate: 0.7, ...pick('seq3', steps('seq3', BASS[0])) }),
    lead(3, { patch: 5, oct: -1, colour: 0.16, glide: 0.04, attack: 0.004, release: 0.09, level: 1 }),      // bass
    { id: 'drive1', type: 'drive', n: 1, params: { drive: 0.3, tone: 0.55, level: 1.4 } },
    seq(4, 'poly1', { rate: S2, gate: 0.95, ...pick('seq4', steps('seq4', CHORDS.flatMap(c => [c, c]).join(' '))) }),
    { id: 'poly1', type: 'poly', n: 1, params: { sound: 0, scale: DORIAN, chord: 4, tone: 0.5, pluck: 0.1, detune: 0.5, attack: 0.35, decay: 2, sustain: 0.75, release: 1.8, level: 0.6 } },
    { id: 'puff1', type: 'puff', n: 1, params: { cutoff: 500, res: 2.5, depth: 0.2, breath: 0.12 } },
    { id: 'ensemble1', type: 'ensemble', n: 1, params: { ensemble: 0.5 } },
    seq(5, 'poly2', { rate: S16, gate: 0.6, ...pick('seq5', steps('seq5', stab(CHORDS[0]))) }),
    { id: 'poly2', type: 'poly', n: 2, params: { sound: 4, scale: DORIAN, chord: 3, oct: 1, tone: 0.55, pluck: 0.3, detune: 0.3, attack: 0.004, decay: 0.5, sustain: 0.2, release: 0.25, level: 0.85 } },
    seq(6, 'melody4', { rate: S4, gate: 1, ...pick('seq6', steps('seq6', TUNE[0])) }),
    lead(4, { patch: 1, oct: 1, colour: 0.35, glide: 0.09, attack: 0.04, release: 0.5, level: 0.5 }),         // theremin: the tune
    { id: 'delay2', type: 'delay', n: 2, params: { time: 3, repeats: 0.35, tone: 0.4, mix: 0.22 } },
    { id: 'nebula1', type: 'nebula', n: 1, opts: { wetOnly: true }, params: { reverb: 0.8, decay: 3.2, shimmer: 0.12, echo: 0.1 } },
    { id: 'comp1', type: 'comp', n: 1, params: { threshold: -20, ratio: 2.5, attack: 0.02, release: 0.2, gain: 7 } },      // on the master: glue, and the level back
  ],
  channels: [
    { id: 'ch1', params: { level: 0.6, send: 0.08 } },
    { id: 'ch2', params: { level: 0.6, pan: -0.2, send: 0.25 } },
    { id: 'ch3', params: { level: 1, pan: 0.1, send: 0.5 } },
    { id: 'ch4', params: { level: 1.15, send: 0 } },
    { id: 'ch5', params: { level: 1.1, send: 0.4 } },
    { id: 'ch6', params: { level: 0.95, pan: 0.25, send: 0.25 } },
    { id: 'ch7', params: { level: 1, pan: -0.05, send: 0.4 } },
  ],
  wires: [['drums1', 'repeat1'], ['repeat1', 'ch1'], ['melody1', 'delay1'], ['delay1', 'ch2'], ['melody2', 'ch3'], ['melody3', 'drive1'], ['drive1', 'ch4'],
    ['poly1', 'puff1'], ['puff1', 'ensemble1'], ['ensemble1', 'ch5'], ['poly2', 'ch6'], ['melody4', 'delay2'], ['delay2', 'ch7']],
  spaceFx: ['nebula1'], masterFx: ['comp1'],
  master: { volume: 0.75, tone: 0 },
  panel: { key: 73.4162, tempo: 126, swing: 0.14 },
};

// ---------- the score ----------
// at: bar; show: the module to look at; set: knobs that jump; turn: { knob: [to, over how many bars] }. Parts start in blocks of eight bars, so they stay with the chords
const D = 73.4162, F = 87.3071;
export const SCORE = [
  { at: 0, name: 'twelve steps', show: 'seq2', set: {}, turn: { 'melody2.colour': [0.35, 8] } },
  { at: 4, name: 'sixteen steps', show: 'seq1', set: { 'seq1.on': 1 }, turn: { 'delay1.mix': [0.4, 4] } },
  { at: 8, name: 'chords', show: 'seq4', set: { 'seq4.on': 1, 'drums1.on': 1, 'drums1.which': LIGHT }, turn: { 'puff1.cutoff': [1500, 8] } },
  { at: 16, name: 'the beat', show: 'drums1', set: { 'seq3.on': 1, 'drums1.which': A }, turn: { 'delay1.mix': [0.22, 2], 'melody3.colour': [0.3, 16], 'melody2.level': [0.36, 4] } },
  { at: 24, name: 'stabs', show: 'seq5', set: { 'seq5.on': 1 }, turn: { 'puff1.cutoff': [2400, 8] } },
  { at: 32, name: 'the tune', show: 'seq6', set: { 'seq6.on': 1, 'drums1.which': B }, turn: { 'melody4.colour': [0.6, 16] } },
  { at: 48, name: 'ten steps', show: 'seq2', set: { 'drums1.on': 0, 'seq3.on': 0, 'seq5.on': 0, 'seq1.on': 0, 'seq2.length': 10, ...steps('seq2', DRIFT10) },
    turn: { 'puff1.cutoff': [700, 4], 'nebula1.shimmer': [0.45, 4], 'melody2.level': [0.5, 2], 'ch5.send': [0.6, 4] } },
  { at: 52, name: 'opening up', show: 'puff1', set: { 'drums1.on': 1, 'drums1.which': LIGHT, 'seq1.on': 1 }, turn: { 'puff1.cutoff': [3600, 4], 'nebula1.shimmer': [0.12, 4], 'ch5.send': [0.4, 4] } },
  { at: 56, name: 'three up', show: 'drums1', set: { key: F, 'seq2.length': 12, ...steps('seq2', DRIFT), 'seq3.on': 1, 'seq5.on': 1, 'drums1.which': B, 'repeat1.chance': 0.7 },
    turn: { 'puff1.cutoff': [2600, 8], 'melody2.level': [0.36, 2], 'melody1.colour': [0.7, 16] } },
  { at: 72, name: 'home', show: 'seq1', set: { key: D, 'seq6.on': 0, 'seq5.on': 0, 'drums1.which': A, 'repeat1.chance': 0 }, turn: { 'puff1.cutoff': [900, 8], 'delay1.mix': [0.45, 8] } },
  { at: 80, name: 'home', show: 'seq4', set: { 'drums1.which': LIGHT, 'seq3.on': 0 }, turn: { 'melody2.level': [0.45, 4], 'puff1.cutoff': [350, 6] } },
  { at: 84, name: 'twelve steps', show: 'seq2', set: { 'drums1.on': 0, 'seq1.on': 0, 'seq4.on': 0 }, turn: { 'melody2.colour': [0.1, 4] } },
  { at: 88, name: 'the end', show: 'nebula1', set: { 'seq2.on': 0 }, turn: {} },
];
export const BARS = 91;                  // the last three let the echoes ring

// what a bar needs written: the chord's notes, the next lines of the tune, a fill at the end of every eight
function page(bar) {
  const i = bar % 8, quiet = bar >= 48 && bar < 56, set = { ...steps('seq1', RIFF[i]), ...steps('seq3', BASS[i]), ...steps('seq5', stab(CHORDS[i])) };
  if (bar % 4 === 0) Object.assign(set, steps('seq6', (quiet ? CALM : TUNE)[(bar / 4) % 2]));
  if (bar >= 16 && bar < 80 && !quiet) {
    const now = SCORE.findLast(c => c.at <= bar && 'drums1.which' in c.set).set['drums1.which'];
    set['drums1.which'] = i === 7 ? FILL : now;
  }
  return set;
}

// Plays the score on a studio that holds RACK. The studio's clock calls step() just before its devices get the same step, so
// what is written here is what they play. onPart(part), onEnd() come when that moment is heard. A hand on a knob wins.
export function createConductor(studio, { onPart, onEnd } = {}) {
  const hands = new Set(), turns = new Map(), timers = new Set(), offs = [];
  const ids = new Set(SCORE.flatMap(c => [...Object.keys(c.set), ...Object.keys(c.turn)]));
  for (let b = 0; b < 8; b++) Object.keys(page(b)).forEach(id => ids.add(id));
  for (const id of ids) offs.push(getParam(id).on((v, p, src) => { if (src !== 'demo' && src !== 'mod') { hands.add(id); turns.delete(id); } }));
  const put = (id, v) => {
    const p = getParam(id);
    if (!p || hands.has(id)) return;
    p.quiet = true;                      // the display is for the player and the names of the parts
    try { p.set(v, 'demo'); } finally { p.quiet = false; }
  };
  const heard = (t, fn) => { const id = setTimeout(() => { timers.delete(id); fn(); }, Math.max(0, (t - studio.ac.currentTime) * 1000)); timers.add(id); };
  const turning = setInterval(() => {
    const now = studio.ac?.currentTime ?? 0;
    for (const [id, { from, to, at, long }] of turns) {
      const k = Math.min(1, (now - at) / long);
      if (k < 0) continue;
      const p = getParam(id);
      if (p) put(id, p.fromNorm(from + (p.toNorm(to) - from) * k));
      if (k === 1 || !p) turns.delete(id);
    }
  }, 40);
  return {
    step(s, t, dur) {
      if (s % BAR) return;
      const bar = s / BAR;
      if (bar >= BARS) { if (bar === BARS) heard(t, () => onEnd?.()); return; }
      const part = SCORE.find(c => c.at === bar);
      for (const [id, v] of Object.entries({ ...part?.set, ...page(bar) })) put(id, v);
      if (!part) return;
      for (const [id, [to, bars]] of Object.entries(part.turn)) if (!hands.has(id)) turns.set(id, { from: getParam(id)?.norm ?? 0, to, at: t, long: bars * BAR * dur });
      heard(t, () => onPart?.(part));
    },
    stop() { clearInterval(turning); timers.forEach(clearTimeout); offs.forEach(f => f()); turns.clear(); },
  };
}
