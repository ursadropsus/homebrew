// DEMO: a track the studio plays by itself, "Wrong Foot Forward". Two things, no DOM: a rack, and a score that turns its knobs
// and writes its SEQUENCERs' steps while it plays. Every sound comes from modules you can see; nothing is played back.
//
// An original piece in the spirit of Plaid's "Squance", which reviewers describe as a bombastic square dance: stomps and claps, an
// oompah bass, a cheeky tune, sudden stops, and the whole band jumping to another key together.
// Only the style is borrowed. Notes, chords, beats and sounds were written for this rack: nothing was sampled, transcribed or
// copied, and it should stay that way when you change it.
import { getParam } from '../../kit/params.js';
import { stepsId, feelId, SOUND_NAMES } from '../../devices/drums.js';
import { SEQ_STEPS, REST } from '../../devices/sequencer.js';

export const TITLE = 'Wrong Foot Forward';
const BAR = 16;

// ---------- notes: steps of the scale, 0 = the key note. A dot is a rest, ! an accent, ~ slides into the next note ----------
const tokens = text => text.split(/\s+/).filter(c => c !== '|');
const steps = (seq, text) => { const x = tokens(text); return Object.fromEntries(Array.from({ length: SEQ_STEPS }, (_, i) => [`${seq}.s${i + 1}`, x[i] == null || x[i] === '.' ? REST : parseInt(x[i])])); };
const SILENT = '. . . . . . . . . . . . . . . .', HIT = '0! . . . . . . . . . . . . . . .', STOP = '0! . . 0! . . 0! . . . . . . . . .';

// the first tune, eight bars; the last bar stops dead so the claps can answer
const HOOK = [
  '5! . 5 3 4! . 5 . 7!~ 6 . 5 . 3 . .', '4! . 4 2 3! . 4 . 5!~ 3 . 2 . 0 . .', '5! . 5 3 4! . 5 . 8!~ 7 . 6 . 5! 5 .', '2! . 3 4 . 5! . 4 . 3 5! . 7 . 8 .',
  '5! . 5 3 4! . 5 . 7!~ 6 . 5 . 3 . .', '4! . 4 2 3! . 4 . 5!~ 3 . 2 . 0 . .', '9! 8 7 . 8! 7 6 . 7! 6 5 . 6! 5 3 .', '9! . . 8! . . 5! . . . . . . . . .',
];
// the second one counts in threes over the stomp
const TURN = [
  '7! . . 6 . . 5! . . 3 . . 5 . 6 .', '8!~ 7 . 5 . . 6! . . 3 . . 2 . 3 .', '7! . . 6 . . 5! . . 3 . . 5 . 6 .', '4! . . 5 . . 7! . . 8 . . 7 . 5 .',
  '7! . . 6 . . 5! . . 3 . . 5 . 6 .', '8!~ 7 . 5 . . 6! . . 3 . . 2 . 3 .', '9! . 9 7 8! . 8 6 7! . 7 5 6! . 5 .', '9! . . 8! . . 5! . . . . . . . . .',
];
const BASS = ['0! . . . 3 . . 0 5!~ 3 . . 3 . 2 .', '0! . . 0 3 . . . 0!~ 5 . 4 3 . 1 .'];
const PAH = ['. . 0! . . . 0 . . . 0! . . . 0 .', '. . 0! . . . 0 . . . 0! . . 0 0! .'];
// a yelp in the gaps of the tune
const YELP = [SILENT, '. . . . . . . . . . . . . 3!~ 8 .', SILENT, '. . . . . . . . . . . . 5!~ 9 . .'];
// lines that are not 16 steps long drift against the bar
const DRIFT = '5 . 3 7 . 5 . 8 . 3 . 2', DRIFT10 = '7 . 4 . 9 . . 6 . 4';
// the quiet part, in dorian: a chord a bar, a note a beat
const CHORDS = [0, 3, 6, 4, 0, 2, 3, 4], CALM = ['4~ 6~ 7 . 5~ 7~ 8 . 6~ 3~ 5 . 4~ 3~ 4 .', '4~ 6~ 9 . 8~ 6~ 4 . 5~ 7~ 5 . 8~ 6~ 4 .'];

// ---------- which key each bar is in: everything moves along with it ----------
const D = 146.8324, semi = n => D * 2 ** (n / 12);          // all between C and B: there the octave stays put
const HOOK_KEYS = [0, 0, 3, 5, 0, 0, -2, 5], TURN_KEYS = [3, 3, 5, 5, 8, 8, -2, -2], CLIMB = [-2, -1, 0, 1];

// ---------- beats: X hard, x as it comes, o soft ----------
const TRACKS = ['kick', 'snare', 'clap', 'hat', 'open', 'tom'];
const beat = (b, rows) => Object.fromEntries(TRACKS.flatMap(track => {
  const s = [...(rows[track] ?? '').replace(/ /g, '')], mask = ch => s.reduce((m, c, i) => (c === ch ? m + 2 ** i : m), 0);
  return [[`drums1.${stepsId(track, b)}`, mask('X') + mask('x') + mask('o')], [`drums1.${feelId(track, b)}`, mask('X') + mask('o') * 65536]];
}));
const [VERSE, CHORUS, STOPS, STOMP] = [0, 1, 2, 3];
const CLAPS = '.... X... .... X...';
const STOMPING = { kick: 'X... .... X.x. ....', clap: CLAPS, tom: '..o. ..x. ..o. .x.o' };
const beats = {
  ...beat(VERSE, { kick: 'X..x .... X.x. ....', snare: '.... X..o .o.. X..o', clap: CLAPS, hat: 'x..o x..o x..o x.o.', open: '..x. ..x. ..x. ....' }),
  ...beat(CHORUS, { kick: 'X..x ..x. X.xx ....', snare: '.o.. X..o .oo. X.oo', clap: CLAPS, hat: 'x.oo x.oo x.oo x.o.', open: '..x. ..x. ..x. ..x.', tom: 'x..x ..x. .x.. x.x.' }),
  ...beat(STOPS, { kick: 'X..X ..X. .... ....', snare: 'X..X ..X. .... ...o', clap: '.... .... X.X. XX..' }),
  ...beat(STOMP, STOMPING),
};
// the roll before the last big part gets fuller bar by bar, and leaves a hole at the end
const ROLL = ['x... x... x... x...', 'x.x. x.x. x.x. x.x.', 'xoxo xoxo xoxo xoxo', 'XxXx XxXx XXXX ....'].map((snare, i) => beat(STOMP, { kick: i < 3 ? 'X... X... X... X...' : 'X.X. X.X. X.X. ....', snare }));
const LAST = beat(STOMP, { kick: 'X...', snare: 'X...', clap: 'X...', open: 'X...' });

// ---------- the rack ----------
const PENT = 2, DORIAN = 3, MAJOR = 5, S16 = 2, S4 = 0, S2 = 3;          // scales, and step sizes of a SEQUENCER
const local = (id, set) => Object.fromEntries(Object.entries(set).map(([k, v]) => [k.slice(id.length + 1), v]));
const seq = (n, target, params, text = SILENT) => ({ id: `seq${n}`, type: 'seq', n, opts: { target }, params: { on: 0, rate: S16, ...local(`seq${n}`, steps(`seq${n}`, text)), ...params } });
const lead = (n, params) => ({ id: `melody${n}`, type: 'melody', n, params: { scale: PENT, ...params } });
const GATE = { seq1: 0.5, seq3: 0.55, seq5: 0.4, seq6: 0.8 };
export const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'drums1', type: 'drums', n: 1, params: { kit: 3, punch: 0.6, pump: 0.4, tone: 0.75, level: 0.65, decay: 0.85, which: STOMP, tomSound: SOUND_NAMES.indexOf('cowbell'), tomLevel: 0.6, tomLength: 0.6, clapLevel: 1.1, ...local('drums1', beats) } },
    { id: 'repeat1', type: 'repeat', n: 1, params: { chance: 0, every: 5, size: 3, length: 1 } },
    seq(1, 'melody1', { gate: GATE.seq1 }, HOOK[0]),
    lead(1, { patch: 5, oct: 1, colour: 0.4, glide: 0.07, attack: 0.004, release: 0.12, level: 1 }),       // the tune
    { id: 'delay1', type: 'delay', n: 1, params: { time: 2, repeats: 0.25, tone: 0.5, width: 0.9, mix: 0.14 } },
    seq(2, 'melody2', { length: 12, gate: 0.5 }, DRIFT),
    lead(2, { patch: 7, oct: 1, colour: 0.4, level: 0.7 }),                                                  // thumb piano: the drifting line
    { id: 'lfo1', type: 'lfo', n: 1, params: { sync: 1, cycle: 2, amt1: 0.5, amt2: 0.2 }, opts: { links: ['ch3.pan', 'melody2.colour', null, null] } },
    seq(3, 'melody3', { gate: GATE.seq3 }, BASS[0]),
    lead(3, { patch: 5, oct: -1, colour: 0.15, glide: 0.1, attack: 0.004, release: 0.08, level: 1 }),        // oompah
    { id: 'drive1', type: 'drive', n: 1, params: { drive: 0.45, tone: 0.6, level: 1.4 } },
    seq(5, 'poly2', { gate: GATE.seq5 }, PAH[0]),
    { id: 'poly2', type: 'poly', n: 2, params: { sound: 3, scale: MAJOR, chord: 3, oct: 1, tone: 0.65, pluck: 0.3, detune: 0.6, attack: 0.005, decay: 0.3, sustain: 0.6, release: 0.08, level: 1 } },      // pah: a squeezebox
    seq(6, 'melody4', { gate: GATE.seq6 }),
    lead(4, { patch: 4, oct: 1, colour: 0.5, glide: 0.22, attack: 0.02, release: 0.15, level: 1 }),        // a voice: yelps, and the quiet song
    { id: 'delay2', type: 'delay', n: 2, params: { time: 3, repeats: 0.35, tone: 0.45, mix: 0.25 } },
    seq(4, 'poly1', { rate: S2, gate: 0.95 }, Array(16).fill(0).join(' ')),
    { id: 'poly1', type: 'poly', n: 1, params: { sound: 1, scale: MAJOR, chord: 3, tone: 0.5, pluck: 0.1, detune: 0.6, attack: 0.12, decay: 2, sustain: 0.8, release: 0.6, level: 0.7 } },
    { id: 'puff1', type: 'puff', n: 1, params: { cutoff: 1200, res: 3, depth: 0.2, breath: 0.2 } },
    { id: 'ensemble1', type: 'ensemble', n: 1, params: { ensemble: 0.6 } },
    { id: 'nebula1', type: 'nebula', n: 1, opts: { wetOnly: true }, params: { reverb: 0.7, decay: 1.8, shimmer: 0.05, echo: 0 } },
    { id: 'comp1', type: 'comp', n: 1, params: { threshold: -20, ratio: 2.5, attack: 0.02, release: 0.15, gain: 8 } },      // on the master: glue, and the level back
  ],
  channels: [
    { id: 'ch1', params: { level: 0.5, send: 0.12 } },
    { id: 'ch2', params: { level: 1.2, send: 0.12 } },
    { id: 'ch3', params: { level: 0.6, pan: 0.1, send: 0.35 } },
    { id: 'ch4', params: { level: 1.25, send: 0 } },
    { id: 'ch5', params: { level: 0.9, send: 0.35 } },
    { id: 'ch6', params: { level: 1.2, pan: -0.25, send: 0.15 } },
    { id: 'ch7', params: { level: 1.2, pan: 0.2, send: 0.4 } },
  ],
  wires: [['drums1', 'repeat1'], ['repeat1', 'ch1'], ['melody1', 'delay1'], ['delay1', 'ch2'], ['melody2', 'ch3'], ['melody3', 'drive1'], ['drive1', 'ch4'],
    ['poly1', 'puff1'], ['puff1', 'ensemble1'], ['ensemble1', 'ch5'], ['poly2', 'ch6'], ['melody4', 'delay2'], ['delay2', 'ch7']],
  spaceFx: ['nebula1'], masterFx: ['comp1'],
  master: { volume: 0.42, tone: 0.1 },
  panel: { key: D, tempo: 118, swing: 0.24 },
};

// ---------- the score ----------
// at: bar; show: the module to look at; the master's volume makes the quiet parts quiet; set: knobs that jump; turn: { knob: [to, over how many bars] }; tune: what the LEAD plays from here;
// up: semitones added to the key. Parts start in blocks of eight bars, so the stops fall at the end of one
const scales = (leads, chords) => ({ 'melody1.scale': leads, 'melody2.scale': leads, 'melody3.scale': leads, 'melody4.scale': leads, 'poly1.scale': chords, 'poly2.scale': chords });
const ALL_OFF = Object.fromEntries([1, 2, 3, 4, 5, 6].map(n => [`seq${n}.on`, 0]));
export const SCORE = [
  { at: 0, name: 'stomp', show: 'drums1', set: {}, turn: {} },
  { at: 4, name: 'oom', show: 'seq3', set: { 'seq3.on': 1 }, turn: { 'master.volume': [0.5, 4] } },
  { at: 6, name: 'pah', show: 'seq5', set: { 'seq5.on': 1 }, turn: {} },
  { at: 8, name: 'take your partner', show: 'seq1', tune: HOOK, set: { 'master.volume': 0.62, 'seq1.on': 1, 'drums1.which': VERSE }, turn: {} },
  { at: 16, name: 'yelp', show: 'seq6', set: { 'master.volume': 0.76, 'seq6.on': 1, 'seq2.on': 1, 'drums1.which': CHORUS }, turn: { 'delay1.mix': [0.25, 8] } },
  { at: 24, name: 'turn in threes', show: 'seq1', tune: TURN, set: { 'seq4.on': 1 }, turn: { 'puff1.cutoff': [3500, 8] } },
  { at: 32, name: 'once more', show: 'drums1', tune: HOOK, set: { 'seq4.on': 0 }, turn: { 'delay1.mix': [0.14, 4] } },
  { at: 40, name: 'out of breath', show: 'seq6', calm: true, set: { ...ALL_OFF, 'master.volume': 0.3, ...scales(DORIAN, DORIAN), 'drums1.on': 0, 'seq2.on': 1, 'seq2.length': 10, ...steps('seq2', DRIFT10), 'seq4.on': 1, 'seq6.on': 1, 'seq6.rate': S4,
    'melody4.oct': 0, 'melody4.level': 0.35, 'nebula1.reverb': 1, 'poly1.attack': 0.5, 'poly1.chord': 4, 'puff1.cutoff': 900 }, turn: { 'puff1.cutoff': [2200, 8] } },
  { at: 48, name: 'everybody back', show: 'drums1', roll: true, tune: HOOK, set: { ...scales(PENT, MAJOR), 'drums1.on': 1, 'drums1.which': STOMP, 'seq2.length': 12, ...steps('seq2', DRIFT), 'seq6.on': 0, 'seq6.rate': S16, 'melody4.oct': 1, 'melody4.level': 1, 'seq3.on': 1,
    'nebula1.reverb': 0.7, 'poly1.attack': 0.12, 'poly1.chord': 3, 'puff1.cutoff': 400 }, turn: { 'puff1.cutoff': [6000, 4], 'master.volume': [0.6, 4] } },
  { at: 52, name: 'wrong foot', show: 'seq1', tune: HOOK, up: 2, from: 52, set: { 'master.volume': 0.88, 'seq1.on': 1, 'seq5.on': 1, 'seq6.on': 1, 'drums1.which': CHORUS }, turn: { 'puff1.cutoff': [3500, 4] } },
  { at: 60, name: 'turn in threes', show: 'seq5', tune: TURN, up: 2, from: 60, set: {}, turn: { 'delay1.mix': [0.28, 8] } },
  { at: 68, name: 'other foot', show: 'seq2', tune: null, from: 68, set: { 'master.volume': 0.5, 'seq1.on': 0, 'seq4.on': 0, 'seq6.on': 0, 'drums1.which': STOMP, ...beat(STOMP, STOMPING) }, turn: { 'delay1.mix': [0.14, 1] } },
  { at: 72, name: 'last time round', show: 'seq1', tune: HOOK, from: 72, set: { 'master.volume': 0.88, 'seq1.on': 1, 'seq4.on': 1, 'seq6.on': 1, 'drums1.which': CHORUS }, turn: {} },
  { at: 80, name: 'and bow', show: 'drums1', last: true, set: { 'drums1.which': STOMP, ...LAST, 'seq2.on': 0 }, turn: {} },
  { at: 81, name: 'and bow', show: 'nebula1', last: true, set: { ...ALL_OFF, 'drums1.on': 0 }, turn: {} },
];
export const BARS = 83;                  // the last two let the echoes ring

// what a bar needs written: → { set: knobs, lines: the text each SEQUENCER plays (for its accents and slides) }
function page(bar) {
  const part = SCORE.findLast(c => c.at <= bar), i = (bar - (part.from ?? 0)) % 8, ending = !part.roll && !part.calm && !part.last && bar >= 8 && i === 7;
  const tune = SCORE.findLast(c => c.at <= bar && 'tune' in c)?.tune, set = { 'repeat1.chance': 0 }, lines = {};
  if (part.calm) {
    if (bar % 4 === 0) Object.assign(set, steps('seq6', CALM[(bar / 4) % 2]), steps('seq4', CHORDS.flatMap(c => [c, c]).join(' ')));
    set.key = D;
    return { set, lines };
  }
  if (part.last) Object.assign(lines, { seq1: HIT, seq3: HIT, seq5: HIT, seq6: SILENT });
  else if (ending) Object.assign(lines, { seq1: (tune ?? HOOK)[7], seq3: STOP, seq5: STOP, seq6: SILENT });
  else Object.assign(lines, { seq1: (tune ?? HOOK)[i], seq3: BASS[i % 2], seq5: PAH[i % 2], seq6: YELP[i % 4] });
  for (const [id, text] of Object.entries(lines)) Object.assign(set, steps(id, text));
  Object.assign(set, steps('seq4', ending ? '0 . 0 . 0 . 0 . 0 . 0 . 0 . 0 .' : Array(16).fill(0).join(' ')));
  set.key = part.last || bar < 8 ? D : part.roll ? semi(CLIMB[bar - part.at]) : semi((tune === TURN ? TURN_KEYS : HOOK_KEYS)[i] + (part.up ?? 0));
  if (part.roll) Object.assign(set, ROLL[bar - part.at]);
  else if (!part.last) {
    set['drums1.which'] = ending ? STOPS : SCORE.findLast(c => c.at <= bar && 'drums1.which' in c.set)?.set['drums1.which'] ?? STOMP;
    // a stutter in the middle of every eight bars, never the same one twice running
    if (bar >= 16 && bar % 4 === 3 && !ending) Object.assign(set, { 'repeat1.chance': 1, 'repeat1.size': [3, 2, 5][(bar >> 2) % 3] });
  }
  return { set, lines };
}
// accents: how bright a LEAD plays a plain and an accented note
const BITE = { seq1: ['melody1.colour', 0.3, 0.75], seq3: ['melody3.colour', 0.1, 0.42], seq6: ['melody4.colour', 0.3, 0.6] };

// Plays the score on a studio that holds RACK. The studio's clock calls step() just before its devices get the same step, so
// what is written here is what they play. onPart(part), onEnd() come when that moment is heard. A hand on a knob wins.
export function createConductor(studio, { onPart, onEnd } = {}) {
  const hands = new Set(), turns = new Map(), timers = new Set(), offs = [];
  const ids = new Set([...SCORE.flatMap(c => [...Object.keys(c.set), ...Object.keys(c.turn)]), ...Object.values(BITE).map(b => b[0]), ...Object.keys(GATE).map(id => `${id}.gate`)]);
  for (let b = 0; b < BARS; b++) Object.keys(page(b).set).forEach(id => ids.add(id));
  for (const id of ids) offs.push(getParam(id).on((v, p, src) => { if (src !== 'demo' && src !== 'mod') { hands.add(id); turns.delete(id); } }));
  let lines = {};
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
    lines = now.lines;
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
      }
    },
    stop() { clearInterval(turning); timers.forEach(clearTimeout); offs.forEach(f => f()); turns.clear(); },
  };
}
