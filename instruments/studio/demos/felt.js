// LATE LIGHT, a demo (see ../demo.js): FELT PIANO alone, in D minor, in the manner of today's quiet piano pieces: the left hand rolls the
// same broken chord through every bar, the right hand sings a short tune over it, comes back louder an octave up, then thins out to a
// few notes and a last chord left ringing. The notes are played on the piano directly: each left-hand note is held to the end of its bar,
// the way the pedal holds a chord until the next one.
// An original piece: style borrowed, nothing transcribed or taken from anyone's music.
const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = name => { const [, l, acc, o] = name.match(/^([A-G])([#b]?)(\d)$/); return 12 * (+o + 1) + NAMES[l] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0); };
const notes = [];
// the right hand: 'A4:6 G4:2 r:4' = name and length in 16ths, r = a rest, from a bar on
function sing(bar, text, { loud = 0.7, oct = 0, under = 0 } = {}) {
  let s = bar * 16;
  for (const t of text.trim().split(/\s+/)) {
    const [name, long] = t.split(':'), n = +long;
    if (name !== 'r') {
      notes.push([s, 'piano1', midi(name) + 12 * oct, n, loud * (s % 8 ? 0.9 : 1)]);
      if (under) notes.push([s, 'piano1', midi(name) + 12 * oct - 12, n, loud * under]);       // doubled an octave below
    }
    s += n;
  }
}
// the left hand: a chord per bar as its bass note and whether it's minor, rolled in eighths (or 16ths) and held to the end of the bar
const CHORDS = { Dm: ['D2', 1], Bb: ['Bb1', 0], F: ['F2', 0], C: ['C2', 0], Gm: ['G2', 1], Am: ['A2', 1] };
function roll(bar, names, { loud = 0.5, every = 2, hold = 16, shape = [0, 7, 12, 3, 19, 3, 12, 7] } = {}) {
  names.trim().split(/\s+/).forEach((c, i) => {
    const [bass, minor] = CHORDS[c], r = midi(bass), at = (bar + i) * 16, tones = shape.map(x => r + (x === 3 ? (minor ? 15 : 16) : x));
    for (let s = 0; s < 16; s += every) notes.push([at + s, 'piano1', tones[(s / every) % tones.length], s ? Math.min(16 - s, hold) : 16, loud * (s ? 0.78 + 0.06 * ((s * 7 + i * 3) % 5) / 4 : 1)]);
  });
}
const A = 'Dm Bb F C', B = 'Gm Bb Am C';
const TUNE = ['A4:6 G4:2 F4:4 E4:4', 'D4:12 F4:4', 'C5:6 A4:2 G4:4 F4:4', 'E4:8 G4:8'];
const TURN = ['A4:6 G4:2 F4:4 E4:4', 'D4:12 F4:4', 'C5:6 A4:2 G4:4 F4:4', 'E4:4 F4:4 G4:8'];
const RISE = ['Bb4:8 A4:4 G4:4', 'F4:8 D5:8', 'C5:6 A4:2 E5:8', 'D5:4 C5:4 E5:8'];

roll(0, A, { loud: 0.42 });                                                        // the left hand alone
roll(4, A + ' ' + A, { loud: 0.45 }); TUNE.forEach((t, i) => sing(4 + i, t, { loud: 0.6 })); TURN.forEach((t, i) => sing(8 + i, t, { loud: 0.62 }));
roll(12, B, { loud: 0.5 }); RISE.forEach((t, i) => sing(12 + i, t, { loud: 0.68 }));
roll(16, A + ' ' + A, { loud: 0.58, every: 1, hold: 6, shape: [0, 7, 12, 3, 12, 19, 15, 12, 7, 12, 3, 19, 12, 7, 3, 12] });     // louder: 16ths, the tune an octave up, doubled
TUNE.forEach((t, i) => sing(16 + i, t, { loud: 0.82, oct: 1, under: 0.55 })); TURN.forEach((t, i) => sing(20 + i, t, { loud: 0.86, oct: 1, under: 0.6 }));
// a breath: held bass notes and a few high ones
for (const [bar, c] of [[24, 'Bb'], [25, 'C'], [26, 'Dm'], [27, 'Dm']]) { const r = midi(CHORDS[c][0]); notes.push([bar * 16, 'piano1', r, 16, 0.45], [bar * 16 + 4, 'piano1', r + 19, 12, 0.3]); }
sing(24, 'r:8 F5:8', { loud: 0.5 }); sing(25, 'r:8 E5:8', { loud: 0.48 }); sing(26, 'D5:16', { loud: 0.45 });
// once more, quietly, and home
roll(28, A, { loud: 0.36, every: 4, shape: [0, 12, 3, 12] }); TUNE.forEach((t, i) => sing(28 + i, t, { loud: 0.45 }));
for (const n of ['D2', 'A2', 'F3', 'A3', 'D4', 'F4']) notes.push([32 * 16 + (n === 'F4' ? 2 : 0), 'piano1', midi(n), 32, n === 'F4' ? 0.42 : 0.38]);

const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'piano1', type: 'piano', n: 1, params: { felt: 0.6, pedal: 0.25, noise: 0.4, detune: 0.18, level: 0.75 } },
    { id: 'nebula1', type: 'nebula', n: 1, opts: { wetOnly: true }, params: { reverb: 0.5, decay: 4.5, shimmer: 0, echo: 0.05 } },
  ],
  channels: [{ id: 'ch1', params: { level: 1.1, pan: 0, send: 0.32 } }],
  wires: [['piano1', 'ch1']],
  spaceFx: ['nebula1'], masterFx: [],
  master: { volume: 0.8, tone: 0 }, panel: { key: 146.8324, tempo: 72, swing: 0 },
};

const SCORE = [
  { at: 0, name: 'the left hand', show: 'piano1', set: {}, turn: {} },
  { at: 4, name: 'the tune', show: 'piano1', set: {}, turn: {} },
  { at: 12, name: 'rising', show: 'piano1', set: {}, turn: { 'piano1.pedal': [0.35, 4] } },
  { at: 16, name: 'an octave up', show: 'piano1', set: {}, turn: { 'piano1.felt': [0.45, 4] } },
  { at: 24, name: 'a breath', show: 'piano1', set: { 'piano1.pedal': 0.7 }, turn: { 'piano1.felt': [0.65, 4] } },
  { at: 28, name: 'once more, quietly', show: 'piano1', set: { 'piano1.pedal': 0.3 }, turn: {} },
  { at: 32, name: 'home', show: 'piano1', set: { 'piano1.pedal': 0.85 }, turn: {} },
];
const BARS = 36;
const page = () => ({ set: {} });
export default { title: 'Late Light', about: 'felt piano alone: a rolling left hand, a small tune, a last chord left ringing', rack: RACK, score: SCORE, bars: BARS, page, notes };
