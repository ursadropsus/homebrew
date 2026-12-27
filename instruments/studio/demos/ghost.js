// GHOST IN THE CONTROLLER, a demo to play yourself (see ../demo.js and ../passages.js): slow, dark and few sounds in a very large room. Every part of the GAMEPAD has one job:
//   touchpad      the choir: across is the note, up is how they shake; press it down for the great drum, spread two fingers and they open their mouths
//   right stick   up and down: who sings, from a breath through many to open throats · sideways: the same for the other choir, the one that sings by itself
//   L1 L2 R1 R2   long dark stabs, brighter the further a trigger is pulled
//   buttons       great drum, big hand drum, small bell, big bell
//   tilt, shake   rolls on the beat: bells to the left, toms to the right, wood forward, hand drums back; shake for a bell
//   left stick    forward and back: the halo over the room
//   arrows        have no cables, so they call the four passages, each on the next bar: a breath, the line, the drums, the swell. The one that's playing, pressed again: stillness
//   small right key   stillness too: nothing goes on by itself, only the hall rings. An opening, an ending, a solo
// The line and all else in it are our own; what it bows to is the way a village choir's throat meets a wedding song in an old film about ghosts.
// The tempo is double what it feels like (126, felt as 63), so rolls are quick and a passage never waits long.
import { HANDS, slotOf } from '../../../devices/gamepad.js';
import { SCALES } from '../../../devices/melody.js';

const PLAYS = { tx: ['choir1'], press: ['drums1'], l1: ['poly1', 'bass1'], l2: ['poly1', 'bass1'], r1: ['poly1', 'bass1'], r2: ['poly1', 'bass1'], face: ['drums1'], shake: ['drums1'], gl: ['drums1'], gr: ['drums1'], gf: ['drums1'], gb: ['drums1'] };
const TURNS = { ty: ['choir1.waver', .66], pinch: ['choir1.mouth', .8], ty2: ['choir1.pace', .5], ry: ['choir1.voices', .72], rx: ['choir2.voices', .6], l2: ['poly1.tone', .6], r2: ['bass1.drive', .6], ly: ['nebula1.shimmer', .6], gl: ['drums1.decay', .5], gb: ['bass1.sub', .5] };
const links = Array(HANDS.length).fill(null), amounts = {}, hands = Object.entries(PLAYS).flatMap(([k, ids]) => ids.map(id => [slotOf(k), id])), played = [...new Set(hands.map(h => h[1]))], ritual = Object.keys(SCALES).indexOf('ritual');
for (const [k, [knob, far]] of Object.entries(TURNS)) { links[slotOf(k)] = knob; amounts[`amt${slotOf(k) + 1}`] = far; }

const mix = (level, send) => ({ level, pan: 0, send, mute: 0, solo: 0 });
const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'gamepad1', type: 'gamepad', n: 1, opts: { target: played[0], also: played.slice(1), hands, links }, params: { smooth: .12, feel: .7, span: 11, ...amounts } },
    { id: 'choir1', type: 'choir', n: 1, opts: {}, params: { voices: .5, waver: .43, mouth: .25, scale: ritual, oct: 1, level: .72 } },
    { id: 'choir2', type: 'choir', n: 2, opts: {}, params: { voices: .05, waver: .06, mouth: .1, glide: .55, scale: ritual, oct: 1, level: .6 } },
    { id: 'drums1', type: 'drums', n: 1, opts: {}, params: { kit: 6, tone: .5, level: .54, punch: .15, decay: 1.15, kick: 0, snare: 0, hat: 0, clap: 0, open: 0, tom: 0 } },
    { id: 'poly1', type: 'poly', n: 1, opts: {}, params: { sound: 1, tone: .42, pluck: .5, detune: .55, attack: .02, decay: 3, sustain: .5, release: 2.6, chord: 0, scale: ritual, oct: -1, level: 1 } },
    { id: 'bass1', type: 'bass', n: 1, opts: {}, params: { sound: 0, tone: .3, drive: .2, sub: .7, length: 1, slide: .02, scale: ritual, oct: -2, level: .62 } },
    { id: 'blip1', type: 'blip', n: 1, opts: {}, params: { pitch: 73.42, level: .3, wave: 1 } },
    { id: 'nebula1', type: 'nebula', n: 1, opts: { wetOnly: true }, params: { reverb: .95, decay: 9, shimmer: .12, echo: .06 } },
    { id: 'comp1', type: 'comp', n: 1, opts: {}, params: { threshold: -14, ratio: 2.5, gain: 1 } },
  ],
  channels: [{ id: 'ch1', params: mix(1.6, .5) }, { id: 'ch2', params: mix(1.75, .6) }, { id: 'ch3', params: mix(1, .42) }, { id: 'ch4', params: mix(1.9, .4) }, { id: 'ch5', params: mix(.9, .06) }, { id: 'ch6', params: mix(.6, .3) }],
  wires: [['choir1', 'ch1'], ['choir2', 'ch2'], ['drums1', 'ch3'], ['poly1', 'ch4'], ['bass1', 'ch5'], ['blip1', 'ch6']],
  spaceFx: ['nebula1'], masterFx: ['comp1'], master: { tone: 0, volume: .75 }, panel: { key: 73.42, tempo: 126, swing: 0 },
};

// ---------- the four passages. Written in slow beats (8 steps); two bars of the rack are one slow bar ----------
const B = 8, hit = (drum, loud, ...at) => at.map(b => [Math.round(b * B), 'drums1', drum, 1, loud]);
// a phrase: [note, how many slow beats]...; null = they breathe. Each note runs into the next, the last before a breath ends a little early
const sung = (at, ...line) => { const out = []; line.forEach(([n, long], i) => { if (n != null) out.push([at * B, 'choir2', n, long * B - (line[i + 1]?.[0] == null ? 1 : 0), .9]); at += long; }); return out; };
const stab = (at, long, loud, low, ...notes) => [[at * B, 'bass1', low, long * B * .8, loud], ...notes.map(n => [at * B, 'poly1', n, long * B, loud])];
const passages = {
  left: { name: 'a breath', about: 'a low choir, a bell, and room for you', bars: 16, then: 'up', set: { 'choir2.harmony': 2, 'choir2.voices': .04, 'choir2.waver': .04, 'choir2.mouth': .05, 'blip1.level': .34 }, turn: { 'choir2.voices': [.14, 16] },
    notes: [...sung(0, [62, 7], [null, 1], [62, 5], [63, 2], [null, 1], [62, 7], [null, 1], [67, 4], [62, 3], [null, 1]), ...hit('open', .5, 0, 16), ...hit('hat', .4, 3.5, 11, 14.5, 19.5, 27), ...hit('hat', .25, 6, 22, 27.5), ...hit('kick', .55, 8, 24)] },
  up: { name: 'the line', about: 'the other choir sings', bars: 16, then: 'down', set: { 'choir2.harmony': 0, 'choir2.voices': .5, 'choir2.waver': .06, 'choir2.mouth': .2, 'blip1.level': .3 }, turn: { 'choir2.waver': [.4, 6] },
    notes: [...sung(0, [69, 2], [70, 1], [69, 3], [67, 1], [69, 1], [null, 0], [74, 7], [75, 1], [72, 1], [70, 1], [69, 5], [null, 1], [67, 2], [63, 1], [67, 1], [62, 3], [null, 1]), ...hit('kick', .9, 0, 8, 18, 24), ...hit('kick', .5, 7, 15, 23.5), ...hit('hat', .45, 3.5, 6, 11, 17, 27), ...hit('clap', .3, 21, 29, 31), ...stab(0, 7, .5, 38, 50, 57), ...stab(8, 7, .6, 34, 46, 53), ...stab(18, 5, .5, 38, 50, 57), ...stab(24, 7, .5, 31, 43, 50)] },
  down: { name: 'the drums', about: 'skin and wood alone in the hall', bars: 16, then: 'right', set: { 'choir2.harmony': 2, 'choir2.voices': .02, 'choir2.waver': .02, 'choir2.mouth': .05, 'blip1.level': .22 },
    notes: [...[0, 8, 16, 24].flatMap(a => [...hit('kick', 1, a, a + 3, a + 4), ...hit('kick', .6, a + 6.5), ...hit('snare', .6, a + 1.5, a + 5.5), ...hit('snare', .35, a + 1.75, a + 2.5, a + 5.75), ...hit('clap', .4, a + 2, a + 6)]), ...hit('tom', .5, 14, 14.5, 15, 15.5), ...hit('snare', .7, 30, 30.5, 31, 31.25, 31.5, 31.75), ...hit('tom', .7, 30.25, 30.75), ...hit('open', .5, 0, 16), ...sung(6, [62, 1.5]), ...sung(22, [62, 1.5])] },
  right: { name: 'the swell', about: 'everything rises until the throats are open', bars: 16, then: 'left', set: { 'choir2.harmony': 0, 'choir2.voices': .5, 'choir2.waver': .1, 'choir2.mouth': .2, 'blip1.level': .32 }, turn: { 'choir2.voices': [1, 12], 'choir2.waver': [.85, 14], 'choir2.mouth': [.8, 14] },
    notes: [...sung(0, [69, 6], [70, 2], [72, 6], [70, 1], [72, 1], [74, 7], [75, 1], [74, 7], [null, 1]), ...stab(0, 7, .55, 38, 50, 57), ...stab(8, 7, .65, 36, 48, 55), ...stab(16, 7, .75, 34, 46, 53), ...stab(24, 6, .9, 38, 50, 57, 62),
      ...hit('kick', .8, 0, 8, 16, 20, 24, 26, 28), ...hit('kick', .5, 7, 15, 19, 23, 27, 29), ...hit('snare', .4, 12, 14, 17.5, 21.5, 25, 25.5, 27, 27.5, 29.5), ...hit('snare', .7, 30, 30.5, 31, 31.5), ...hit('hat', .5, 4, 12, 20), ...hit('open', .6, 16, 24), ...hit('tom', .5, 29, 30.25, 30.75, 31.25, 31.75)] },
  centre: { name: 'stillness', about: 'nothing plays by itself: only you, and the hall', turn: { 'blip1.level': [0, 2] } },
};
export default { title: 'Ghost in the Controller', about: 'yours to play with a PS5 controller: a choir on the touchpad, bells and drums on buttons and tilt, dark stabs on the triggers, and the arrows call up passages, or stillness', jam: true, scene: 'museum', rack: RACK, first: 'left', passages, bars: 64, score: [] };
