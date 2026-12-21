// GYMNOPÉDIE, a demo (see ../demo.js) and the music of the trailer: Satie's Gymnopédie No. 1 (public domain, notes in gymnopedie.js), played
// through once as written (bars 1 to 39, the first ending), each phrase handed to other modules and taken to another place:
//   1-12   FELT PIANO alone, on the city balcony
//   13-21  the strings take the tune and the bass, the piano keeps the chords; in orbit
//   22-31  the middle part stands on a low D: a TANPURA on D holds it, the tune rings on struck bells; on the beach
//   32-39  the first ending with everyone: strings and woodwinds on the tune, bells, the piano; the neon coast
// The piece is in 3/4: a bar of it is 12 steps, so 4 of its bars fill 3 of the studio's. Its bars are counted from 1, as in the score.
// Phrases don't always begin on a studio bar: a part of the score (scene, who comes in) is set on the studio bar where it starts or just before.
import { TUNE, CHORDS, BASS } from './gymnopedie.js';
import { Orchestra } from '../../../devices/orchestra.js';
import { THING_NAMES } from '../../../devices/objects.js';

const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = name => { const [, l, acc, o] = name.match(/^([A-G])([#b]?)(\d)$/); return 12 * (+o + 1) + NAMES[l] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0); };
const BAR = 12, BEAT = 4;
const notes = [];
// the score's bars from..to, starting at studio step `at`. Each of tune, chords and bass: [[who, how loud, octaves up], ...]
function play(from, to, at, { tune = [], chords = [], bass = [] }) {
  const put = (list, players, many) => {
    for (const [bar, beat, n, beats] of list) {
      if (bar < from || bar > to) continue;
      const s = at + (bar - from) * BAR + beat * BEAT;
      for (const name of many ? n : [n]) for (const [who, loud, up = 0] of players) notes.push([s, who, midi(name) + 12 * up, beats * BEAT, loud * (beat ? 0.92 : 1)]);
    }
  };
  put(TUNE, tune); put(CHORDS, chords, true); put(BASS, bass);
  return at + (to - from + 1) * BAR;
}
const O = part => 'orchestra1:' + part;
const at = [0];
at.push(play(1, 12, at.at(-1), { tune: [['piano1', 0.62]], chords: [['piano1', 0.36]], bass: [['piano1', 0.48]] }));
at.push(play(13, 21, at.at(-1), { tune: [[O('high'), 0.78]], chords: [['piano1', 0.3]], bass: [[O('low'), 0.62], ['piano1', 0.3]] }));
at.push(play(22, 31, at.at(-1), { tune: [['strike1', 0.8]], chords: [['piano1', 0.26]], bass: [[O('low'), 0.4]] }));
at.push(play(32, 39, at.at(-1), { tune: [[O('high'), 0.82], [O('wood'), 0.5], ['strike1', 0.55]], chords: [['piano1', 0.34]], bass: [[O('low'), 0.7], ['piano1', 0.4]] }));
const END = at.at(-1);
const bar = step => Math.floor(step / 16);                 // the studio bar a phrase starts in

const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'piano1', type: 'piano', n: 1, params: { felt: 0.62, pedal: 0.3, noise: 0.35, detune: 0.15, level: 0.75 } },
    { id: 'orchestra1', type: 'orchestra', n: 1, params: { ...Orchestra.fresh, hall: 0.55, level: 0.8, highSlow: 0.35, highLevel: 0.75, highBow: 0.35, lowSlow: 0.35, lowLevel: 0.7, woodSlow: 0.3, woodLevel: 0.5, brassLevel: 0, percLevel: 0, harpLevel: 0 } },
    { id: 'tanpura1', type: 'tanpura', n: 1, params: { on: 0, jawari: 0.6, level: 0.5 } },
    { id: 'strike1', type: 'strike', n: 1, params: { thing: THING_NAMES.indexOf('bell'), where: 0.4, force: 0.7, ring: 0.7, bright: 0.45, oct: 0, level: 0.9 } },
    { id: 'nebula1', type: 'nebula', n: 1, opts: { wetOnly: true }, params: { reverb: 0.5, decay: 4.5, shimmer: 0, echo: 0.05 } },
  ],
  channels: [
    { id: 'ch1', params: { level: 1.1, pan: 0, send: 0.34 } },
    { id: 'ch2', params: { level: 0.75, pan: 0, send: 0.15 } },
    { id: 'ch3', params: { level: 0.85, pan: 0, send: 0.3 } },
    { id: 'ch4', params: { level: 0.9, pan: 0, send: 0.4 } },
  ],
  wires: [['piano1', 'ch1'], ['orchestra1', 'ch2'], ['tanpura1', 'ch3'], ['strike1', 'ch4']],
  spaceFx: ['nebula1'], masterFx: [],
  master: { volume: 0.8, tone: 0 }, panel: { key: 146.8324, tempo: 76, swing: 0 },      // key D: the tanpura's Sa
};

const SCORE = [
  { at: 0, name: 'Gymnopédie No. 1, on the felt piano', show: 'piano1', scene: 'balcony', set: {}, turn: {} },
  { at: bar(at[1]), name: 'the strings take the tune', show: 'orchestra1', scene: 'orbit', set: {}, turn: {} },
  { at: bar(at[2]), name: 'a tanpura on D, the tune on bells', show: 'strike1', scene: 'beach', set: { 'tanpura1.on': 1 }, turn: {} },
  { at: bar(at[3]), name: 'everyone', show: 'orchestra1', scene: 'coast', set: {}, turn: { 'tanpura1.level': [0.3, 4], 'ch2.level': [1, 2], 'ch1.level': [1.25, 2] } },      // the loudest part
  { at: bar(END) - 1, name: 'home', show: 'piano1', set: {}, turn: { 'piano1.pedal': [0.6, 2], 'tanpura1.level': [0, 3] } },
];
const BARS = Math.ceil((END + 2 * BAR) / 16);
const page = () => ({ set: {} });
const seated = async studio => { while (Object.values(studio.inst.get('orchestra1')?.dev?.parts ?? {}).some(p => p.loading !== 'here')) await new Promise(r => setTimeout(r, 100)); };
export default { title: 'Gymnopédie', about: "Satie's Gymnopédie No. 1, passed from module to module", rack: RACK, score: SCORE, bars: BARS, page, notes, ready: seated };
