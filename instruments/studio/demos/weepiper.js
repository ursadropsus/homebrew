// THE WEE PIPER, a demo to play yourself (see ../demo.js; `battle`: it opens over the whole window, piper/battle.view.js; the game of its own, piper/index.html, plays this same rack): the rack of Two Pipers and a Horse (demos/pipers.js, the user's own settings), with DRUMS that beat as hard as
// it is fought (the battle plays them, their own steps are empty) and the crowd's hoedown as it was. The arrows are free for the battle's four places (its `call`); the crowd is on the four buttons now, each a stomp, a clap, mugs or a holler besides what it switched before. esc shows the rack; the key at the bottom goes back.
import { slotOf } from '../../../devices/gamepad.js';
import pipers from './pipers.js';

const free = h => h[0] !== slotOf('dpad'), four = ['cross', 'square', 'triangle', 'circle'].map(k => [slotOf(k), 'crowd1']);
const R = pipers.rack, mix = (level, send) => ({ level, pan: 0, send, mute: 0, solo: 0 });
const RACK = {
  ...R, devices: [...R.devices.map(d => (d.id === 'crowd1' ? { ...d, params: { ...d.params, hollers: .5 } } : d.type === 'gamepad' ? { ...d, opts: { ...d.opts, hands: [...d.opts.hands.filter(free), ...four] } } : d)), { id: 'drums1', type: 'drums', n: 1, x: 0, y: 44, opts: {}, params: { kit: 6, tone: .5, level: .42, punch: .2, decay: .9, kick: 0, snare: 0, hat: 0, clap: 0, open: 0, tom: 0 } }],
  channels: [...R.channels, { id: 'ch5', params: mix(.9, .3) }], wires: [...R.wires, ['drums1', 'ch5']],
};
export default { ...pipers, title: 'The Wee Piper', about: 'yours to play with a game controller, or the mouse: a very small piper, a very large battle, and whatever you play is how the story goes', battle: true, rack: RACK, score: [{ ...pipers.score[0], name: 'whatever you play is right' }] };
