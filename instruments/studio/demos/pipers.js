// TWO PIPERS AND A HORSE, a demo to play yourself (see ../demo.js; `jam`: it goes on until it's stopped): BAGPIPES with a piper on each stick,
// a HORSEHEAD FIDDLE that joins them under the finger on the touchpad and a BARN CROWD on the arrows. The buttons step the switches on: pipes, harmony, tune, drones; clicking a stick = its piper by itself; the triggers = the bag; tilting = a FILTER on the pipes.
// The settings are the user's own rack (their save code, 2026-12-28: "sounds a little better than demo setup"): touchpad on pipes and fiddle at once, tuned to the rack, a hoedown in the barn. Don't tidy them up.
// The pipes wait for a hand ("just open and be playable like pasting the code"); the reel is a click on the left stick away.
import { HANDS, slotOf } from '../../../devices/gamepad.js';

const PLAYS = [['lx', 'pipes1'], ['rx', 'pipes1'], ['dpad', 'crowd1'], ['tx', 'pipes1'], ['tx', 'khuur1']];
const TURNS = { l3: ['pipes1.auto1', .7], r3: ['pipes1.auto2', .7], square: ['pipes1.kind', .7], triangle: ['pipes1.harmony', .7], circle: ['pipes1.tune', .7], cross: ['pipes1.always', .7], l2: ['pipes1.bag', -1], r2: ['pipes1.bag', .63], gx: ['puff2.cutoff', .7], gy: ['puff2.res', .7] };
const links = Array(HANDS.length).fill(null), amounts = {}, hands = PLAYS.map(([k, id]) => [slotOf(k), id]), played = [...new Set(hands.map(h => h[1]))];
for (const [k, [knob, far]] of Object.entries(TURNS)) { links[slotOf(k)] = knob; amounts[`amt${slotOf(k) + 1}`] = far; }

const mix = (level, send) => ({ level, pan: 0, send, mute: 0, solo: 0 });
const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'pipes1', type: 'pipes', n: 1, x: 0, y: 0, opts: {}, params: { tune: 3, pure: 0, level: 0.65 } },
    { id: 'crowd1', type: 'crowd', n: 1, x: 16, y: 0, opts: {}, params: { beat: 1, stomps: 0.8, claps: 0.65, mugs: 0.4, hollers: 0.2, people: 8, level: 0.65 } },
    { id: 'gamepad1', type: 'gamepad', n: 1, x: 0, y: 17, opts: { target: played[0], also: played.slice(1), hands, links }, params: { feel: 0.01363636, ...amounts } },
    { id: 'khuur1', type: 'khuur', n: 1, x: 24, y: 17, opts: {}, params: {} },
    { id: 'nebula1', type: 'nebula', n: 1, x: 0, y: 34, opts: { wetOnly: true }, params: {} },
    { id: 'puff2', type: 'puff', n: 2, x: 24, y: 33, opts: {}, params: { cutoff: 1027.334, res: 2.693182 } },
  ],
  channels: [{ id: 'ch1', params: mix(0.8, 0.35) }, { id: 'ch2', params: mix(0.8, 0.35) }, { id: 'ch4', params: mix(0.8, 0.35) }],
  wires: [['crowd1', 'ch2'], ['puff2', 'ch1'], ['khuur1', 'ch4'], ['pipes1', 'puff2']],
  spaceFx: ['nebula1'], masterFx: [], master: { tone: 0, volume: 0.75 }, panel: { key: 110, tempo: 104, swing: 0 },
};
export default { title: 'Two Pipers and a Horse', about: 'yours to play with a game controller: a piper on each stick, pipes and a horsehead fiddle together on the touchpad and a barn full of people on the arrows', jam: true, rack: RACK, score: [{ at: 0, name: 'press any button on your controller', show: 'gamepad1', scene: 'steppe', set: {}, turn: {} }], bars: 1, page: () => ({ set: {} }) };
