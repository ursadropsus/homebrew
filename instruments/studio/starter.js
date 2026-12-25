// What a new SANDBOX starts with: a small rack that plays music as soon as START is pressed.
// CHORDS says the chords (Am F C G) and plays the POLY SYNTH; the SEQUENCER's bass line follows them (FIT: as bass). The LFO is left unplugged on
// purpose: a knob cable is a discovery (phenomena.js), and the rack must not make any by itself. Only what differs from a new module is written down. TUTORIAL and CAREER keep their single DRONE: their story begins there.
// Checked in the listening room: about -18 LUFS, bass and drums equally loud, the chords 2 dB under them.
export const STARTER = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'poly1', type: 'poly', n: 1, x: 0, y: 0, params: { sound: 4, tone: 0.52, scale: 4, level: 0.85 } },
    { id: 'delay1', type: 'delay', n: 1, x: 25, y: 0, params: { time: 2, repeats: 0.36, mix: 0.3 } },
    { id: 'chords1', type: 'chords', n: 1, x: 0, y: 13, opts: { target: 'poly1' }, params: { kind: 1, play: 5, every: 2, gate: 0.73, scale: 4 } },
    { id: 'lfo1', type: 'lfo', n: 1, x: 23, y: 14 },
    { id: 'drums1', type: 'drums', n: 1, x: 0, y: 27, params: { kit: 3, punch: 0.35, level: 0.5, pump: 0.25, kick: 1089, kickFeel: 1, snare: 36880, snareFeel: 2147487760, hat: 54613, hatFeel: 3292790784, open: 16384 } },
    { id: 'bass1', type: 'bass', n: 1, x: 0, y: 43, params: { sound: 1, tone: 0.5, sub: 0.65, scale: 4, level: 0.95 } },
    { id: 'seq1', type: 'seq', n: 1, x: 0, y: 53, opts: { target: 'bass1' }, params: { rate: 1, length: 8, gate: 0.62, fit: 2, feel: 2097153, s1: 0, s2: -1, s3: -1, s4: 0, s5: -1, s6: 4, s7: 0, s8: -1 } },
  ],
  channels: [
    { id: 'ch1', params: { level: 0.8, pan: 0, send: 0.35, mute: 0 } },
    { id: 'ch2', params: { level: 0.8, pan: 0, send: 0.25, mute: 0 } },
    { id: 'ch3', params: { level: 0.8, pan: 0, send: 0.35, mute: 0 } },
  ],
  wires: [['drums1', 'ch1'], ['delay1', 'ch2'], ['bass1', 'ch3'], ['poly1', 'delay1']],
  spaceFx: [], masterFx: [], master: { tone: 0, volume: 0.75 }, panel: { key: 55, tempo: 96, swing: 0.12 },
};
