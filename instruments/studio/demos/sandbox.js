// SANDBOX ITERATION, a demo (see ../demo.js): a rack by the project's author, made in the studio and handed over as a save code. It is what they
// did with the rack a new SANDBOX starts with (starter.js): two ANT FARMS on two ACOUSTIC GUITARS, then CHORDS with a BASS under them, then a LOOM
// that plays a third guitar, and DRUMS. From bar 40 on the LOOM gets a new weave every few bars, as if MAKE ONE UP were pressed: the melody goes
// wherever the cloth goes. The author's rack is what plays from bar 32 on; only the way there, the weaves (with their guitar a little louder)
// and the way out were added here.
const none = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`k${i + 3}`, 0]));      // two crumbs on each farm
const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'guitar1', type: 'guitar', n: 1, x: 0, y: 0, opts: {}, params: {} },
    { id: 'nebula2', type: 'nebula', n: 2, x: 0, y: 14, opts: { wetOnly: true }, params: {} },
    { id: 'ants1', type: 'ants', n: 1, x: 0, y: 22, opts: { target: 'guitar1' }, params: { x1: 0.2420455, y1: 0.6393939, x2: 0.4784091, y2: 0.1636364, ...none } },
    { id: 'guitar2', type: 'guitar', n: 2, x: 0, y: 40, opts: {}, params: { room: 0.38 } },
    { id: 'ants2', type: 'ants', n: 2, x: 0, y: 54, opts: { target: 'guitar2' }, params: { on: 0, ants: 6, x1: 0.1534091, y1: 0.8, x2: 0.9102273, y2: 0.5909091, ...none } },
    { id: 'trem1', type: 'trem', n: 1, x: 24, y: 54, opts: {}, params: { rate: 20, time: 0, depth: 0.9909091, shape: 3, width: 0.14 } },
    { id: 'bass1', type: 'bass', n: 1, x: 0, y: 72, opts: {}, params: { sound: 3, tone: 0.7545455, squelch: 0.7409091, drive: 0.4545455, oct: -1, level: 0.8681818 } },
    { id: 'chords1', type: 'chords', n: 1, x: 0, y: 82, opts: { target: 'guitar1', also: ['bass1'] }, params: { on: 0, s1: 2, s2: 3, s3: 0, s4: 5 } },
    { id: 'loom1', type: 'loom', n: 1, x: 0, y: 95, opts: { target: 'guitar3' }, params: { on: 0, oct: -1 } },
    { id: 'guitar3', type: 'guitar', n: 3, x: 0, y: 111, opts: {}, params: { level: 0.55 } },
    { id: 'nebula3', type: 'nebula', n: 3, x: 0, y: 125, opts: { wetOnly: true }, params: {} },
    { id: 'drums1', type: 'drums', n: 1, x: 0, y: 133, opts: {}, params: { on: 0, kit: 4, decay: 0.4200504, punch: 0.6045455, pump: 0.6227273 } },
  ],
  channels: [
    { id: 'ch1', params: { level: 0.8928571, pan: 0, send: 0.4181818, mute: 0 } },
    { id: 'ch2', params: { level: 0.9755294, pan: 0, send: 0.5181818, mute: 0 } },
    { id: 'ch3', params: { level: 0.479497, pan: 0, send: 0.5227273, mute: 0 } },
    { id: 'ch4', params: { level: 0.8928571, pan: 0, send: 0.6818182, mute: 0 } },
    { id: 'ch5', params: { level: 0.925926, pan: 0, send: 0.7727273, mute: 0 } },
  ],
  wires: [['guitar1', 'ch1'], ['trem1', 'ch2'], ['guitar2', 'trem1'], ['bass1', 'ch3'], ['guitar3', 'ch4'], ['drums1', 'ch5']],
  spaceFx: ['nebula2', 'nebula3'], masterFx: [], master: { tone: 0, volume: 0.75 }, panel: { key: 55, tempo: 84, swing: 0 },
};

// a weave as MAKE ONE UP makes them: which groups the threads hang in, which pedal comes next (both from ORDERS in loom.js), the groups every pedal
// lifts, and how far they move along from pedal to pedal. Picked out of 1700 by their melody: a wide one that mostly goes by step and rarely repeats
const weave = (threads, pedals, groups, turn) => ({ 'loom1.threads': threads, 'loom1.pedals': pedals,
  ...Object.fromEntries(Array.from({ length: 8 }, (_, p) => [`loom1.p${p + 1}`, groups.reduce((bits, g) => bits | 1 << (p * turn + g) % 8, 0)])) });
const SCORE = [
  { at: 0, name: 'the sandbox: ants on a guitar', show: 'ants1', set: {}, turn: {} },
  { at: 4, name: 'more ants, and a TREMOLO', show: 'ants2', set: { 'ants2.on': 1 }, turn: {} },
  { at: 12, name: 'chords, and a bass under them', show: 'bass1', set: { 'chords1.on': 1, 'guitar1.hand': 2 }, turn: {} },
  { at: 20, name: 'a LOOM weaves for a third guitar', show: 'loom1', set: { 'loom1.on': 1 }, turn: {} },
  { at: 32, name: 'drums', show: 'drums1', set: { 'drums1.on': 1 }, turn: {} },
  { at: 40, name: 'a new weave', show: 'loom1', set: weave(1, 5, [0, 2, 5], 1), turn: { 'guitar3.level': [0.7, 4] } },
  { at: 44, name: 'and another', show: 'loom1', set: weave(2, 1, [0, 1, 4], 3), turn: {} },
  { at: 48, name: 'the melody goes where the cloth goes', show: 'guitar3', set: weave(0, 1, [0, 2, 5], 1), turn: {} },
  { at: 52, name: 'a new weave', show: 'loom1', set: weave(4, 1, [0, 2, 4, 5], 1), turn: {} },
  { at: 56, name: 'only strings', show: 'loom1', set: { 'drums1.on': 0, 'chords1.on': 0, ...weave(1, 1, [0, 4], 1) }, turn: {} },
  { at: 60, name: 'everyone, one more weave', show: 'loom1', set: { 'drums1.on': 1, 'chords1.on': 1, ...weave(4, 4, [0, 3], 7) }, turn: {} },
  { at: 64, name: 'and one more', show: 'loom1', set: weave(2, 5, [0, 1, 4], 5), turn: {} },
  { at: 68, name: 'the drums and the bass leave', show: 'ants2', set: { 'drums1.on': 0, 'chords1.on': 0, 'guitar1.hand': 0 }, turn: {} },
  { at: 72, name: 'it could go on for ever', show: 'loom1', set: { 'ants1.on': 0, 'ants2.on': 0, ...weave(1, 1, [0, 1, 4], 1) }, turn: { 'ch4.level': [0.45, 4] } },
  { at: 76, name: 'yours next', show: 'loom1', set: { 'loom1.on': 0 }, turn: {} },
];
const BARS = 78;
const page = () => ({ set: {} });
// the guitars are recordings: they have to be there first
const strung = async studio => { while (['guitar1', 'guitar2', 'guitar3'].some(id => { const i = studio.inst.get(id); return i && (!i.dev || i.dev.loading); })) await new Promise(r => setTimeout(r, 100)); };
export default { title: 'Sandbox Iteration', about: 'the rack a new sandbox starts with, taken further: ants on two guitars, then a bass, then a LOOM that weaves a melody without end', rack: RACK, score: SCORE, bars: BARS, page, ready: strung };
