// CHAOS MACHINE, a demo to play yourself (see ../demo.js; `jam`: it goes on until it's stopped): a GAMEPAD with a cable in every one of its sockets, 36 that play
// instruments and 39 that turn knobs. Only a beat (DRUMS) and four chords (CHORDS on a POLY SYNTH) play by themselves; all else is the hands. Whatever they do,
// IN TIME puts it on the next 16th and CHORD makes it a note of the chord that sounds. Tilt left: a crash roll. Right: the TSALAL MACHINE eats holes into the mix.
// Forward: into the reverb, with a marimba. Back: the pad sinks and the piano rolls.
// lab/chaos.js has a robot that mashes it: run that after a change. 22 modules on purpose: with a ROBOT VOICE, a FREEZE or a GLITCHER as well there were seconds of dropouts.
import { HANDS, slotOf } from '../../../devices/gamepad.js';

// what each part plays (its brass socket), and what it turns (the steel one) and how far: 1 = all of the knob, below 0 the other way
const PLAYS = {
  tx: 'bass1', ty: 'poly2', tx2: 'melody1', ty2: 'strike1', pinch: 'guitar1', press: 'bass1',
  lx: 'poly2', ly: 'guitar1', rx: 'melody1', ry: 'pianos1', lwind: 'strike1', rwind: 'guitar1', lpush: 'pianos1', rpush: 'poly2', l3: 'drums2', r3: 'drums2',
  l2: 'bass1', r2: 'pianos1', l1: 'drums2', r1: 'drums2', dpad: 'guitar1', up: 'drums2', down: 'drums2', left: 'drums2', right: 'drums2',
  face: 'pianos1', cross: 'bass1', square: 'drums2', triangle: 'strike1', circle: 'melody1', create: 'strike1', options: 'poly2',
  shake: 'drums2', gl: 'drums2', gf: 'strike1', gb: 'pianos1',
};
const TURNS = {
  tx: ['bass1.squelch', .5], ty: ['bass1.drive', .5], tx2: ['melody1.colour', .5], ty2: ['delay2.mix', .45], pinch: ['melody1.release', .5], press: ['bass1.accent', .7],
  lx: ['poly2.tone', .55], ly: ['guitar1.pick', .6], rx: ['delay2.tone', .6], ry: ['delay2.repeats', .5], lwind: ['strike1.where', .6], rwind: ['nebula1.time', .4], lpush: ['poly2.decay', .5], rpush: ['melody1.attack', .3],
  l3: ['drums1.punch', .7], r3: ['delay1.mix', .7], l2: ['melody1.glide', .6], r2: ['pianos1.room', .6], l1: ['repeat1.chance', 1], r1: ['wreck1.mix', 1], dpad: ['poly1.tone', .45], face: ['pianos1.lid', .5],
  up: ['drums1.tone', .6], down: ['puff1.res', .45], left: ['guitar1.mute', .7], right: ['guitar1.ring', .7], cross: ['drive1.drive', .6], square: ['drums2.decay', .5], triangle: ['strike1.bright', .6], circle: ['guitar1.body', .5],
  create: ['poly2.pluck', .5], options: ['nebula1.echo', .6], shake: ['delay1.repeats', .5], gx: ['nebula1.shimmer', .5], gy: ['puff1.cutoff', .5],
  gl: ['drums2.level', .3], gr: ['tsalal1.own', 1], gf: ['nebula1.reverb', .65], gb: ['poly1.level', -.6],
};
const links = Array(HANDS.length).fill(null), amounts = {}, hands = Object.entries(PLAYS).map(([k, id]) => [slotOf(k), id]), played = [...new Set(hands.map(h => h[1]))];
for (const [k, [knob, far]] of Object.entries(TURNS)) { links[slotOf(k)] = knob; amounts[`amt${slotOf(k) + 1}`] = far; }

const mix = (level, send) => ({ level, pan: 0, send, mute: 0, solo: 0 });
const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'gamepad1', type: 'gamepad', n: 1, opts: { target: played[0], also: played.slice(1), hands, links }, params: { smooth: 0.12, feel: 0.6, time: 1, tune: 1, ...amounts } },
    { id: 'drums1', type: 'drums', n: 1, opts: {}, params: { kit: 3, tone: 0.45, level: 0.48, punch: 0.3, pump: 0.35, order: 2, hatSound: 17, hatLevel: 0.6, openSound: 23, kick: 1089, kickFeel: 1, snare: 4240, snareFeel: 8392720, hat: 54613, hatFeel: 3292790784, kickB: 17473, kickBFeel: 1, snareB: 53904, snareBFeel: 41979920, hatB: 5461, hatBFeel: 71565312 } },
    { id: 'drums2', type: 'drums', n: 2, opts: {}, params: { kit: 4, level: 0.42, punch: 0.35, kickSound: 29, snareSound: 13, clapSound: 16, hatSound: 22, openSound: 33, tomSound: 30, kick: 0, snare: 0, hat: 0, open: 0 } },
    { id: 'chords1', type: 'chords', n: 1, opts: { target: 'poly1' }, params: { play: 5, gate: 0.9 } },
    { id: 'poly1', type: 'poly', n: 1, opts: {}, params: { tone: 0.35, attack: 0.05, release: 1.2, level: 1 } },
    { id: 'bass1', type: 'bass', n: 1, opts: {}, params: { sound: 1, squelch: 0.35, drive: 0.2, slide: 0.07, scale: 4, level: 0.66 } },
    { id: 'poly2', type: 'poly', n: 2, opts: {}, params: { tone: 0.5, pluck: 0.65, detune: 0, attack: 0.004, decay: 0.25, sustain: 0, release: 0.08, oct: 1, level: 0.85 } },
    { id: 'melody1', type: 'melody', n: 1, opts: {}, params: { scale: 4, attack: 0.01, release: 0.3, level: 0.55 } },
    { id: 'guitar1', type: 'guitar', n: 1, opts: {}, params: { level: 0.42 } },
    { id: 'strike1', type: 'strike', n: 1, opts: {}, params: { thing: 1, ring: 0.22, oct: 1, level: 0.85 } },
    { id: 'pianos1', type: 'pianos', n: 1, opts: {}, params: { level: 0.38 } },
    { id: 'repeat1', type: 'repeat', n: 1, opts: {}, params: { every: 1, length: 0, chance: 0 } },
    { id: 'wreck1', type: 'wreck', n: 1, opts: {}, params: { way: 1, damage: 0.6, grow: 0, own: 0.3, bass: 0.8, mix: 0 } },
    { id: 'delay1', type: 'delay', n: 1, opts: {}, params: { time: 1, repeats: 0.35, mix: 0.08 } },
    { id: 'puff1', type: 'puff', n: 1, opts: {}, params: { cutoff: 2600, res: 1, depth: 0.15 } },
    { id: 'drive1', type: 'drive', n: 1, opts: {}, params: { drive: 0.2, level: 1.2 } },
    { id: 'combine1', type: 'combine', n: 1, opts: {}, params: {} },
    { id: 'combine2', type: 'combine', n: 2, opts: {}, params: {} },
    { id: 'delay2', type: 'delay', n: 2, opts: {}, params: { repeats: 0.35, mix: 0.22 } },
    { id: 'nebula1', type: 'nebula', n: 1, opts: { wetOnly: true }, params: { reverb: 0.45, shimmer: 0.1, echo: 0.08 } },
    { id: 'tsalal1', type: 'tsalal', n: 1, opts: {}, params: { a: 0, b: 0, len: 1.5, sink: 0.2, hunger: 0.7 } },
    { id: 'comp1', type: 'comp', n: 1, opts: {}, params: { threshold: -15, ratio: 3, gain: 2 } },
  ],
  channels: [{ id: 'ch1', params: mix(1, 0.06) }, { id: 'ch2', params: mix(0.875, 0.3) }, { id: 'ch3', params: mix(1.25, 0.35) }, { id: 'ch4', params: mix(1.1875, 0) }, { id: 'ch7', params: mix(0.975, 0.3) }],
  wires: [['drums1', 'repeat1'], ['repeat1', 'wreck1'], ['wreck1', 'ch1'], ['drums2', 'delay1'], ['delay1', 'ch2'], ['poly1', 'puff1'], ['puff1', 'ch3'], ['bass1', 'drive1'], ['drive1', 'ch4'], ['guitar1', 'combine1'], ['strike1', 'combine1', 'b'],
    ['pianos1', 'combine1', 'c'], ['poly2', 'combine1', 'd'], ['combine1', 'combine2'], ['melody1', 'combine2', 'b'], ['combine2', 'delay2'], ['delay2', 'ch7']],
  spaceFx: ['nebula1'], masterFx: ['comp1', 'tsalal1'], master: { tone: 0, volume: 0.75 }, panel: { key: 55, tempo: 112, swing: 0.08 },
};
export default { title: 'Chaos Machine', about: 'yours to play with a game controller: every stick, button and tilt is wired to something, and it stays in tune and on time', jam: true, rack: RACK, score: [{ at: 0, name: 'press any button on your controller', show: 'gamepad1', set: {}, turn: {} }], bars: 1, page: () => ({ set: {} }) };
