// The trailer's shots (docs/trailer.md), in the order they are filmed. Each is a small demo (see ../demo.js) that shows one thing, plus
// { id, focus: the module the camera goes to, seconds }. The music is kept safe: one key (D), one note, drums, or a five-note scale.
// The edit keeps 3 to 6 seconds of each, so every shot plays a little longer than that and settles before its best moment.
import { lengthOf } from '../demo.js';
import { SCALES } from '../../../devices/melody.js';
import { THING_NAMES } from '../../../devices/objects.js';
import { STYLES } from '../../../devices/house.js';

const D = 146.8324, scale = name => Object.keys(SCALES).indexOf(name), style = name => Object.keys(STYLES).indexOf(name);
const rack = (devices, wires, { tempo = 96, space = ['nebula1'] } = {}) => ({
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [...devices, { id: 'nebula1', type: 'nebula', n: 1, opts: { wetOnly: true }, params: { reverb: 0.5, decay: 4.5, shimmer: 0, echo: 0.05 } }],
  channels: wires.map((_, i) => ({ id: `ch${i + 1}`, params: { level: 0.9, pan: 0, send: 0.3 } })),
  wires: wires.map((w, i) => [w, `ch${i + 1}`]),
  spaceFx: space, masterFx: [],
  master: { volume: 0.8, tone: 0 }, panel: { key: D, tempo, swing: 0 },
});
const page = () => ({ set: {} });
const shot = s => ({ page, ...s, seconds: lengthOf(s) });

// 2 · marbles fall through pegs; every hit is a note on a bell, over a tanpura. It opens on the rack being switched on (1 · power)
const marbles = shot({
  id: 'marbles', title: 'Marbles', about: 'marbles fall through pegs onto a bell', focus: 'marbles1',
  rack: rack([
    { id: 'marbles1', type: 'marbles', n: 1, opts: { target: 'strike1' }, params: { on: 1, every: 2, range: 7, length: 1 } },
    { id: 'strike1', type: 'strike', n: 1, params: { thing: THING_NAMES.indexOf('bell'), where: 0.4, force: 0.7, ring: 0.7, bright: 0.45, scale: scale('major pent'), level: 0.9 } },
    { id: 'tanpura1', type: 'tanpura', n: 1, params: { on: 1, level: 0.45 } },
  ], ['strike1', 'tanpura1']),
  score: [{ at: 0, name: 'marbles fall onto a bell', show: 'marbles1', scene: 'beach', set: {}, turn: {} }],
  bars: 5,
});

// 5 · a plate struck on one note, harder and nearer its middle each time: it bends as it rings
const notes = Array.from({ length: 8 }, (_, i) => [i * 8, 'strike1', 50, 8, 0.45 + i * 0.07]);
const strike = shot({
  id: 'strike', title: 'Strike', about: 'a struck plate bends as it rings', focus: 'strike1',
  rack: rack([
    { id: 'strike1', type: 'strike', n: 1, params: { thing: THING_NAMES.indexOf('plate'), where: 0.15, force: 0.8, ring: 0.8, bright: 0.5, level: 0.9 } },
  ], ['strike1']),
  score: [{ at: 0, name: 'a struck plate', show: 'strike1', scene: 'orbit', set: {}, turn: { 'strike1.where': [0.9, 4] } }],
  notes, bars: 5,
});

// 9 · the GROOVE MAKER: a groove, BUILD, and the drop on the next four-bar line
const groove = shot({
  id: 'groove', title: 'Groove Maker', about: 'a groove, BUILD and the drop', focus: 'house1',
  rack: rack([
    { id: 'house1', type: 'house', n: 1, params: { on: 1, style: style('tech house'), energy: 0.55, section: 1, drive: 0.4, level: 0.75 } },
  ], ['house1'], { tempo: 122 }),
  score: [
    { at: 0, name: 'a groove', show: 'house1', scene: 'coast', set: {}, turn: {} },
    { at: 2, name: 'BUILD', show: 'house1', set: {}, turn: {}, build: ['house1'] },
    { at: 4, name: 'the drop', show: 'house1', set: { 'house1.energy': 1 }, turn: {} },
  ],
  bars: 7,
});

// 11 · FREEZE holds a moment of a beat, and the place behind the rack stops with it
const freeze = shot({
  id: 'freeze', title: 'Freeze', about: 'a moment held: the place stops with it', focus: 'freeze1',
  rack: rack([
    { id: 'house1', type: 'house', n: 1, params: { on: 1, style: style('deep house'), energy: 0.6, section: 1, level: 0.75 } },
    { id: 'freeze1', type: 'freeze', n: 1, params: { hold: 0, size: 0.5, fade: 0.3, level: 0.8 } },
  ], ['freeze1'], { tempo: 110 }),
  score: [
    { at: 0, name: 'a beat on the balcony', show: 'freeze1', scene: 'balcony', set: {}, turn: {} },
    { at: 2, name: 'FREEZE', show: 'freeze1', set: { 'freeze1.hold': 1, 'freeze1.dry': 0 }, turn: {} },
    { at: 4, name: 'and on', show: 'freeze1', set: { 'freeze1.hold': 0, 'freeze1.dry': 1 }, turn: {} },
  ],
  bars: 6,
});
// FREEZE takes its sound from the beat, not from a channel
freeze.rack.wires = [['house1', 'freeze1'], ['freeze1', 'ch1']];

export const SHOTS = [marbles, strike, groove, freeze];
