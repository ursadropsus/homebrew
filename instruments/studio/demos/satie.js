// GYMNOPÉDIE, a demo (see ../demo.js) and the music of the trailer: Satie's Gymnopédie No. 1 (public domain, notes in gymnopedie.js),
// one theme passed from module to module. Built a section at a time; so far only the first: FELT PIANO alone, the piece as written from
// bar 1 to 21, then the close of the first ending (bars 38 and 39) so it comes home.
// The piece is in 3/4: a bar of it is 12 steps, so 4 of its bars fill 3 of the studio's. Its bars are counted from 1, as in the score.
import { TUNE, CHORDS, BASS } from './gymnopedie.js';

const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = name => { const [, l, acc, o] = name.match(/^([A-G])([#b]?)(\d)$/); return 12 * (+o + 1) + NAMES[l] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0); };
const BAR = 12, BEAT = 4;
const notes = [];
// the score's bars from..to played on `who`, starting at studio step `at`
function play(who, from, to, at, { tune = 0.62, chords = 0.36, bass = 0.48 } = {}) {
  const put = (list, loud, many) => {
    for (const [bar, beat, n, beats] of list) {
      if (bar < from || bar > to) continue;
      const s = at + (bar - from) * BAR + beat * BEAT;
      for (const name of many ? n : [n]) notes.push([s, who, midi(name), beats * BEAT, loud * (beat ? 0.92 : 1)]);
    }
  };
  put(TUNE, tune); put(CHORDS, chords, true); put(BASS, bass);
  return at + (to - from + 1) * BAR;
}

let at = play('piano1', 1, 21, 0);
at = play('piano1', 38, 39, at, { tune: 0.5, chords: 0.32, bass: 0.42 });

const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'piano1', type: 'piano', n: 1, params: { felt: 0.62, pedal: 0.3, noise: 0.35, detune: 0.15, level: 0.75 } },
    { id: 'nebula1', type: 'nebula', n: 1, opts: { wetOnly: true }, params: { reverb: 0.5, decay: 4.5, shimmer: 0, echo: 0.05 } },
  ],
  channels: [{ id: 'ch1', params: { level: 1.1, pan: 0, send: 0.34 } }],
  wires: [['piano1', 'ch1']],
  spaceFx: ['nebula1'], masterFx: [],
  master: { volume: 0.8, tone: 0 }, panel: { key: 146.8324, tempo: 76, swing: 0 },
};

const SCORE = [
  { at: 0, name: 'Gymnopédie No. 1, on the felt piano', show: 'piano1', set: {}, turn: {} },
  { at: 15, name: 'home', show: 'piano1', set: {}, turn: { 'piano1.pedal': [0.6, 2] } },
];
const BARS = Math.ceil((at + 2 * BAR) / 16);
const page = () => ({ set: {} });
export default { title: 'Gymnopédie', about: "Satie's Gymnopédie No. 1, passed from module to module", rack: RACK, score: SCORE, bars: BARS, page, notes };
