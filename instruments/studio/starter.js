// What a new SANDBOX starts with: the author's own rack, exactly as if its save code had been pasted (the player's from the first moment:
// nothing ends or swaps back). Two ANT FARMS carry crumbs about and play an ACOUSTIC GUITAR each, so the song grows by itself; the second goes
// through a TREMOLO, both into a REVERB. Only what differs from a new module is written down. It must not make a find by itself (phenomena.js).
// TUTORIAL starts with the practice rack (basics.js), CAREER with its single DRONE: its story begins there.
const none = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`k${i + 3}`, 0]));      // two crumbs lie on each farm, the other places are empty
export const STARTER = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'guitar1', type: 'guitar', n: 1, x: 0, y: 0, opts: {}, params: {} },
    { id: 'nebula2', type: 'nebula', n: 2, x: 0, y: 14, opts: { wetOnly: true }, params: {} },
    { id: 'ants1', type: 'ants', n: 1, x: 0, y: 22, opts: { target: 'guitar1' }, params: { x1: 0.2420455, y1: 0.6393939, x2: 0.4784091, y2: 0.1636364, ...none } },
    { id: 'guitar2', type: 'guitar', n: 2, x: 0, y: 40, opts: {}, params: {} },
    { id: 'ants2', type: 'ants', n: 2, x: 0, y: 54, opts: { target: 'guitar2' }, params: { ants: 6, x1: 0.1534091, y1: 0.8, x2: 0.9102273, y2: 0.5909091, ...none } },
    { id: 'trem1', type: 'trem', n: 1, x: 24, y: 54, opts: {}, params: { rate: 20, depth: 0.9909091, shape: 3 } },
  ],
  channels: ['ch1', 'ch2'].map(id => ({ id, params: { level: 0.8, pan: 0, send: 0.35, mute: 0 } })),
  wires: [['guitar1', 'ch1'], ['trem1', 'ch2'], ['guitar2', 'trem1']],
  spaceFx: ['nebula2'], masterFx: [], master: { tone: 0, volume: 0.75 }, panel: { key: 55, tempo: 84, swing: 0 },
};
