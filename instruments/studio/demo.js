// DEMO: a track the studio plays by itself, "Elbow Grease". Two things, no DOM: a rack, and a score that turns its knobs
// and writes its SEQUENCERs' steps while it plays. Every sound comes from modules you can see; nothing is played back.
//
// An original piece in the spirit of Plaid's "Squance". Only how that track behaves was studied (tempo, balance, where the hits
// fall, how busy its lines are, how it builds): a squelching bassline that never lets go, a light skipping beat, squiggly old
// keyboards, brassy chords, and one long swell instead of sections. Notes, chords, beats and sounds were written for this rack:
// nothing was sampled, transcribed or copied, and it should stay that way when you change it.
import { getParam } from '../../kit/params.js';
import { stepsId, feelId, SOUND_NAMES } from '../../devices/drums.js';
import { SEQ_STEPS, REST } from '../../devices/sequencer.js';
import { WAVES } from '../../devices/blip.js';

export const TITLE = 'Elbow Grease';
const BAR = 16;

// ---------- notes: steps of the scale, 0 = the key note. A dot is a rest, ! an accent, ~ slides into the next note ----------
const tokens = text => text.split(/\s+/).filter(c => c !== '|');
const steps = (seq, text) => { const x = tokens(text); return Object.fromEntries(Array.from({ length: SEQ_STEPS }, (_, i) => [`${seq}.s${i + 1}`, x[i] == null || x[i] === '.' ? REST : parseInt(x[i])])); };
const SILENT = '. . . . . . . . . . . . . . . .', HIT = '0! . . . . . . . . . . . . . . .';

// all in dorian, 7 = an octave up. The bass is the hook: two bars, round and round, and a run every eighth bar
const BASS = ['0! . . 0 7!~ 6 . 4 . . 0 . 3!~ 4 . 6', '0! . . 0 7!~ 6 . 4 . 2~ 3 . 0! . 6~ 7'];
const RUN = '0! 0 7~ 0 3!~ 4 0 6~ 7 . 9!~ 7 6~ 4 3~ 1';
// brass: the tune on top, in chords. It counts in threes over the beat
const BRASS = ['3! . . 3 . . 2~ 3 . . . . . . . .', '3! . . 3 . . 6! . . 4 . . . . . .', '3! . . 3 . . 2~ 3 . . . . . . . .', '6! . . 4 . . 3! . . 2 . . 3 . . .'];
// an old keyboard, running up and down in leaps, never quite the same bar twice
const SQUIGGLE = ['0! 7 4 . 9! 7 . 4 0 7! . 3 8 6 4 .', '2! 9 6 . 4! 8 . 6 2 7! 4 . 9 7 2 4', '0! 7 4 . 9! 7 . 4 3 8! . 5 9 7 3 .', '6! 1 8 4 . 9! 6 . 8 3! 7 . 4 9! 8 7'];
const PLINK = '7 . 4 9 . 6 . 8 4 . 7 2';               // twelve steps long: it drifts against the bar

// ---------- beats: X hard, x as it comes, o soft ----------
const TRACKS = ['kick', 'snare', 'clap', 'hat', 'open', 'tom'];
const beat = (b, rows) => Object.fromEntries(TRACKS.flatMap(track => {
  const s = [...(rows[track] ?? '').replace(/ /g, '')], mask = ch => s.reduce((m, c, i) => (c === ch ? m + 2 ** i : m), 0);
  return [[`drums1.${stepsId(track, b)}`, mask('X') + mask('x') + mask('o')], [`drums1.${feelId(track, b)}`, mask('X') + mask('o') * 65536]];
}));
const [VERSE, CHORUS, FILL, CLAPS] = [0, 1, 2, 3];
const beats = {
  ...beat(VERSE, { kick: 'X... ..X. .xX. ....', snare: '.... X..o .o.. X..o', hat: 'x.oo x.o. x.oo x.o.', open: '.... .... .... ..x.' }),
  ...beat(CHORUS, { kick: 'X..x ..X. .xX. ..x.', snare: '.... X..o .o.. X.oo', clap: '.... X... .... X...', hat: 'xoxo xoxo xoxo xo.o', open: '.... ..x. .... ..x.', tom: '...x .... ..x. .x..' }),
  ...beat(FILL, { kick: 'X... ..X. X... ....', snare: '.... X..o .x.o XxXX', clap: '.... X... .... ....', hat: 'xoxo xoxo x.x. ....' }),
  ...beat(CLAPS, { clap: '.... X... .... X...', hat: 'x.o. x.o. x.o. x.o.', tom: '...x .... ..x. .x..' }),
};
const LAST = beat(CLAPS, { kick: 'X...', snare: 'X...', clap: 'X...', open: 'X...' });

// ---------- the rack ----------
const G = 195.9977, DORIAN = 3, S16 = 2;                    // the key, the scale and the step size of a SEQUENCER
const local = (id, set) => Object.fromEntries(Object.entries(set).map(([k, v]) => [k.slice(id.length + 1), v]));
const seq = (n, target, params, text = SILENT) => ({ id: `seq${n}`, type: 'seq', n, opts: { target }, params: { on: 0, rate: S16, ...local(`seq${n}`, steps(`seq${n}`, text)), ...params } });
const lead = (n, params) => ({ id: `melody${n}`, type: 'melody', n, params: { scale: DORIAN, ...params } });
const GATE = { seq1: 0.4, seq3: 0.6, seq4: 0.7, seq5: 0.45, seq6: 0.6 };
export const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'drums1', type: 'drums', n: 1, params: { kit: 2, punch: 0.7, pump: 0.25, tone: 1, level: 0.7, hatLevel: 1.5, openLevel: 1.4, snareLevel: 1.15, decay: 0.8, which: VERSE, kickSound: SOUND_NAMES.indexOf('thick kick'), tomSound: SOUND_NAMES.indexOf('conga'), ...local('drums1', beats) } },
    { id: 'repeat1', type: 'repeat', n: 1, params: { chance: 0, every: 5, size: 3, length: 1 } },
    seq(3, 'melody3', { gate: GATE.seq3 }, BASS[0]),
    lead(3, { patch: 5, oct: -1, colour: 0.3, glide: 0.09, attack: 0.004, release: 0.06, level: 1 }),        // the bass...
    { id: 'puff2', type: 'puff', n: 2, params: { cutoff: 400, res: 14, depth: 0, breath: 0.1 } },            // ...and its squelch: moved on every note
    { id: 'drive1', type: 'drive', n: 1, params: { shape: 1, drive: 0.5, tone: 0.95, level: 1.5 } },
    seq(4, 'melody5', { gate: GATE.seq4 }, BASS[0]),
    lead(5, { patch: 1, oct: -2, colour: 0.1, glide: 0.06, attack: 0.006, release: 0.06, level: 1 }),        // the same notes an octave lower: the floor
    seq(2, 'melody2', { length: 12, gate: 0.5, on: 1 }, PLINK),
    lead(2, { patch: 7, oct: 1, colour: 0.4, level: 0.7 }),                                                  // thumb piano
    { id: 'lfo1', type: 'lfo', n: 1, params: { sync: 1, cycle: 2, amt1: 0.5, amt2: 0.2 }, opts: { links: ['ch3.pan', 'melody2.colour', null, null] } },
    seq(1, 'melody1', { gate: GATE.seq1 }, SQUIGGLE[0]),
    lead(1, { patch: 0, wave: WAVES.indexOf('square'), oct: 1, colour: 0.1, glide: 0.04, attack: 0.004, release: 0.05, level: 0.7 }),      // the old keyboard
    { id: 'delay1', type: 'delay', n: 1, params: { time: 2, repeats: 0.3, tone: 0.5, width: 0.9, mix: 0.18 } },
    seq(5, 'poly2', { gate: GATE.seq5 }, BRASS[0]),
    { id: 'poly2', type: 'poly', n: 2, params: { sound: 1, scale: DORIAN, chord: 3, oct: 0, tone: 0.75, pluck: 0.45, detune: 0.55, attack: 0.012, decay: 0.5, sustain: 0.7, release: 0.09, level: 1 } },      // brass
    { id: 'puff1', type: 'puff', n: 1, params: { cutoff: 700, res: 2, depth: 0, breath: 0.2 } },             // opens over the whole swell
    { id: 'ensemble1', type: 'ensemble', n: 1, params: { ensemble: 0.4 } },
    seq(6, 'melody4', { gate: GATE.seq6 }, BRASS[0]),
    lead(4, { patch: 5, oct: 1, colour: 0.4, glide: 0.08, attack: 0.008, release: 0.08, level: 1 }),         // a trumpet of sorts, over the brass
    { id: 'nebula1', type: 'nebula', n: 1, opts: { wetOnly: true }, params: { reverb: 0.7, decay: 1.4, shimmer: 0, echo: 0 } },
    { id: 'comp1', type: 'comp', n: 1, params: { threshold: -18, ratio: 2, attack: 0.02, release: 0.12, gain: 7 } },      // on the master: glue, and the level back
  ],
  channels: [
    { id: 'ch1', params: { level: 0.42, send: 0.05 } },
    { id: 'ch2', params: { level: 0.5, pan: -0.15, send: 0.12 } },
    { id: 'ch3', params: { level: 0.42, pan: 0.1, send: 0.3 } },
    { id: 'ch4', params: { level: 0.9, send: 0 } },
    { id: 'ch5', params: { level: 1.15, send: 0 } },
    { id: 'ch6', params: { level: 0.75, send: 0.15 } },
    { id: 'ch7', params: { level: 0.95, pan: 0.2, send: 0.2 } },
  ],
  wires: [['drums1', 'repeat1'], ['repeat1', 'ch1'], ['melody1', 'delay1'], ['delay1', 'ch2'], ['melody2', 'ch3'], ['melody3', 'puff2'], ['puff2', 'drive1'], ['drive1', 'ch4'],
    ['melody5', 'ch5'], ['poly2', 'puff1'], ['puff1', 'ensemble1'], ['ensemble1', 'ch6'], ['melody4', 'ch7']],
  spaceFx: ['nebula1'], masterFx: ['comp1'],
  master: { volume: 0.8, tone: 0.1 },
  panel: { key: G, tempo: 129, swing: 0.1 },
};

// ---------- the score ----------
// at: bar; show: the module to look at; set: knobs that jump; turn: { knob: [to, over how many bars] }
// wah: how far the bass' filter opens, for a plain and an accented note. The bass hardly stops: what grows is everything above it
const ALL_OFF = Object.fromEntries([1, 2, 3, 4, 5, 6].map(n => [`seq${n}.on`, 0]));
const BOTTOM = { 'seq3.on': 1, 'seq4.on': 1, 'drums1.on': 1 };
export const SCORE = [
  { at: 0, name: 'plinks', show: 'seq2', wah: [200, 600], set: { 'drums1.on': 0 }, turn: {} },
  { at: 2, name: 'something stirs', show: 'puff2', wah: [140, 380], set: { 'seq3.on': 1 }, turn: {} },
  { at: 4, name: 'elbow', show: 'seq3', wah: [260, 1100], set: { ...BOTTOM, 'drums1.which': VERSE }, turn: {} },
  { at: 12, name: 'old keyboard', show: 'seq1', wah: [280, 1400], set: { 'seq1.on': 1 }, turn: { 'ch2.level': [1, 16], 'melody1.colour': [0.6, 24] } },
  { at: 20, name: 'brass', show: 'poly2', wah: [300, 1700], set: { 'seq5.on': 1, 'drums1.which': CHORUS }, turn: { 'ch4.level': [1.15, 20], 'puff1.cutoff': [6500, 20], 'ch6.level': [1.25, 20] } },
  { at: 32, name: 'grease', show: 'puff2', wah: [340, 2400], set: { 'seq6.on': 1 }, turn: { 'ch7.level': [1.15, 10] } },
  { at: 44, name: 'slip', show: 'seq2', wah: [140, 420], set: { 'seq1.on': 0, 'seq5.on': 0, 'seq6.on': 0, 'seq4.on': 0, 'drums1.which': CLAPS, 'puff1.cutoff': 700, 'ch4.level': 1, 'ch2.level': 0.6, 'ch6.level': 0.8 }, turn: {} },
  { at: 48, name: 'elbow', show: 'seq3', wah: [280, 1500], set: { ...BOTTOM, 'drums1.which': CHORUS, 'seq1.on': 1 }, turn: { 'ch2.level': [1, 16] } },
  { at: 56, name: 'brass', show: 'poly2', wah: [320, 2000], set: { 'seq5.on': 1 }, turn: { 'puff1.cutoff': [9000, 16], 'ch4.level': [1.25, 16], 'ch6.level': [1.25, 12] } },
  { at: 64, name: 'more grease', show: 'seq6', wah: [380, 3000], set: { 'seq6.on': 1 }, turn: { 'ch7.level': [1.25, 12], 'ch2.level': [1.25, 12], 'melody1.colour': [0.85, 16] } },
  { at: 80, name: 'just the elbow', show: 'seq3', wah: [300, 2600], set: { 'seq1.on': 0, 'seq2.on': 0, 'seq5.on': 0, 'seq6.on': 0, 'drums1.which': CLAPS }, turn: {} },
  { at: 84, name: 'done', show: 'drums1', wah: [300, 2600], last: true, set: { 'drums1.which': CLAPS, ...LAST, 'seq5.on': 1 }, turn: {} },
  { at: 85, name: 'done', show: 'nebula1', wah: [200, 200], last: true, set: { ...ALL_OFF, 'drums1.on': 0 }, turn: {} },
];
export const BARS = 87;                  // the last two let the echoes ring

// what a bar needs written: → { set: knobs, lines: the text each SEQUENCER plays (for its accents and slides), wah }
function page(bar) {
  const part = SCORE.findLast(c => c.at <= bar), run = !part.last && bar >= 8 && bar % 8 === 3, bass = part.last ? HIT : run ? RUN : BASS[bar % 2];
  const lines = { seq1: SQUIGGLE[bar % 4], seq3: bass, seq4: bass, seq5: part.last ? '3! . . . . . . . . . . . . . . .' : BRASS[bar % 4], seq6: BRASS[bar % 4] };
  const set = { 'repeat1.chance': 0 };
  for (const [id, text] of Object.entries(lines)) Object.assign(set, steps(id, text));
  if (!part.last) {
    const beat = SCORE.findLast(c => c.at <= bar && 'drums1.which' in c.set)?.set['drums1.which'] ?? VERSE;
    set['drums1.which'] = run && beat !== CLAPS ? FILL : beat;
    if (bar >= 20 && bar % 8 === 7) Object.assign(set, { 'repeat1.chance': 1, 'repeat1.size': [3, 5][(bar >> 3) % 2] });      // a stutter, now and then
  }
  return { set, lines, wah: part.wah };
}
// accents: how bright a LEAD plays a plain and an accented note. The bass has its filter for that as well (wah)
const BITE = { seq3: ['melody3.colour', 0.3, 0.7], seq6: ['melody4.colour', 0.35, 0.65] }, WAH = 'puff2.cutoff';

// Plays the score on a studio that holds RACK. The studio's clock calls step() just before its devices get the same step, so
// what is written here is what they play. onPart(part), onEnd() come when that moment is heard. A hand on a knob wins.
export function createConductor(studio, { onPart, onEnd } = {}) {
  const hands = new Set(), turns = new Map(), timers = new Set(), offs = [];
  const ids = new Set([...SCORE.flatMap(c => [...Object.keys(c.set), ...Object.keys(c.turn)]), ...Object.values(BITE).map(b => b[0]), ...Object.keys(GATE).map(id => `${id}.gate`), WAH]);
  for (let b = 0; b < BARS; b++) Object.keys(page(b).set).forEach(id => ids.add(id));
  for (const id of ids) offs.push(getParam(id).on((v, p, src) => { if (src !== 'demo' && src !== 'mod') { hands.add(id); turns.delete(id); } }));
  let lines = {}, wah = [400, 400];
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
  function turnPage(bar, t, dur) {
    const part = SCORE.find(c => c.at === bar), now = page(bar);
    ({ lines, wah } = now);
    for (const id in part?.set) turns.delete(id);      // a turn that ends right here would undo the jump
    for (const [id, v] of Object.entries({ ...part?.set, ...now.set })) put(id, v);
    if (!part) return;
    for (const [id, [to, bars]] of Object.entries(part.turn)) if (!hands.has(id)) turns.set(id, { from: getParam(id)?.norm ?? 0, to, at: t, long: bars * BAR * dur });
    heard(t, () => onPart?.(part));
  }
  return {
    step(s, t, dur) {
      const bar = Math.floor(s / BAR), i = s % BAR;
      if (bar >= BARS) { if (s === BARS * BAR) heard(t, () => onEnd?.()); return; }
      if (!i) turnPage(bar, t, dur);
      // how this one note is played: the SEQUENCER reads its note length now, the LEAD its colour just before the note
      for (const [id, gate] of Object.entries(GATE)) {
        const note = lines[id] ? tokens(lines[id])[i] : '.~';
        if (note === '.') continue;
        put(`${id}.gate`, note.includes('~') ? 1 : gate);
        const bite = lines[id] && BITE[id];
        if (bite) heard(t - 0.045, () => put(bite[0], bite[note.includes('!') ? 2 : 1]));
        // the squelch: it snaps open on an accent, half open on a slide, and has closed again by the next step
        const [shut, open] = wah;
        if (id === 'seq3') heard(t - 0.02, () => put(WAH, note.includes('!') ? open : note.includes('~') ? Math.sqrt(shut * open) : shut));
        if (id === 'seq3' && note.includes('!')) heard(t + dur * 0.8, () => put(WAH, shut));
      }
    },
    stop() { clearInterval(turning); timers.forEach(clearTimeout); offs.forEach(f => f()); turns.clear(); },
  };
}
