// THE WEE PIPER, a demo to play yourself (see ../demo.js; `battle`: it opens over the whole window, devices/bodies/battle.view.js): the rack of Two Pipers and a Horse (demos/pipers.js, the user's own settings), with DRUMS that beat as hard as
// it is fought (the battle plays them, their own steps are empty) and a crowd that waits for the arrows. Every part of the controller does what it did there, and the battle listens. esc shows the rack; the key at the bottom goes back.
import pipers from './pipers.js';

const R = pipers.rack, mix = (level, send) => ({ level, pan: 0, send, mute: 0, solo: 0 });
const RACK = {
  ...R, devices: [...R.devices.map(d => (d.id === 'crowd1' ? { ...d, params: { ...d.params, beat: 0, hollers: .5 } } : d)), { id: 'drums1', type: 'drums', n: 1, x: 0, y: 44, opts: {}, params: { kit: 6, tone: .5, level: .5, punch: .2, decay: .9, kick: 0, snare: 0, hat: 0, clap: 0, open: 0, tom: 0 } }],
  channels: [...R.channels, { id: 'ch5', params: mix(.9, .3) }], wires: [...R.wires, ['drums1', 'ch5']],
};
export default { ...pipers, title: 'The Wee Piper', about: 'yours to play with a game controller, or the mouse: a very small piper, a very large battle, and whatever you play is how the story goes', battle: true, rack: RACK, score: [{ ...pipers.score[0], name: 'whatever you play is right' }] };
