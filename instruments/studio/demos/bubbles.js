// BUBBLES II, a demo (see ../demo.js): a rack by the project's author, made in the studio and handed over as a save code. A bowed bar played by a
// SEQUENCER rings through a reverb into RIPPLES, a glassy POLY SYNTH holds chords through a filter, two tanpuras on Ma and Pa hum under it all,
// and a GROOVE MAKER (garage, stuttered by BEAT REPEAT) and DRUMS play one beat between them. The author's rack is the peak (bar 32 on);
// everything before it was added here, so the track grows into it: the tanpuras, the water, the chords, the beat a drum at a time, a break,
// a BUILD and the drop, then it all leaves again. Both drum channels are held back until the drop, so the peak is really the loudest part. Every channel
// and the master are a little louder than in the code (the same balance), to match the other demos.
const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    {"id": "ripples1", "type": "ripples", "n": 1, "x": 0, "y": 52, "opts": {}, "params": {"time": 3.258392, "grid": 1, "back": 0.492, "tone": 0.2545455, "mix": 0.3136364, "follow": 0, "drops": 2, "drop": 0.1136364, "sound": 1, "range": 4, "bright": 0, "x1": 0.088659, "y1": 0.1521127, "x2": 0.8245211, "y2": 0.1319718, "x3": 0.9223755, "y3": 0.7915493, "x4": 0.3216858, "y4": 0.7647887}},
    {"id": "nebula1", "type": "nebula", "n": 1, "x": 0, "y": 73, "opts": {"wetOnly": false}, "params": {}},
    {"id": "seq1", "type": "seq", "n": 1, "x": 0, "y": 94, "opts": {"target": "strike1"}, "params": {"on": 0, "gate": 0.125, "fit": 2, "s2": 1, "s4": 1, "s5": 2, "s7": 0, "s9": -1, "s10": 2, "s11": 5, "s12": -1, "s13": 6, "s14": 8, "s15": 5, "s16": 4}},
    {"id": "strike1", "type": "strike", "n": 1, "x": 0, "y": 81, "opts": {}, "params": {"thing": 1, "where": 0.95}},
    {"id": "poly1", "type": "poly", "n": 1, "x": 0, "y": 22, "opts": {}, "params": {"sound": 5, "detune": 0.55, "attack": 1.879358, "decay": 0.5811751, "sustain": 0.4571429, "release": 0.3827866, "chord": 2, "level": 0.4318182, "hold": 1}},
    {"id": "seq2", "type": "seq", "n": 2, "x": 2, "y": 0, "opts": {"target": "poly1"}, "params": {"on": 0, "rate": 0, "gate": 1, "fit": 1, "s3": -1, "s5": 2, "s7": -1, "s9": 4, "s11": -1, "s12": -1, "s13": 9, "s14": -1}},
    {"id": "puff1", "type": "puff", "n": 1, "x": 24, "y": 14, "opts": {}, "params": {"cutoff": 420, "res": 7.068182}},
    {"id": "tanpura1", "type": "tanpura", "n": 1, "x": 0, "y": 43, "opts": {}, "params": {"first": 1, "jawari": 0.6909091}},
    {"id": "nebula2", "type": "nebula", "n": 2, "x": 19, "y": 35, "opts": {}, "params": {}},
    {"id": "tanpura2", "type": "tanpura", "n": 2, "x": 0, "y": 13, "opts": {}, "params": {"on": 0}},
    {"id": "house1", "type": "house", "n": 1, "x": 0, "y": 107, "opts": {}, "params": {"on": 0, "style": 3, "energy": 0.3, "section": 0, "variety": 0.3772727, "feel": 0.8409091, "pump": 0.6636364, "drive": 0.8181818, "tail": 0.2136364, "tone": 0.8545455}},
    {"id": "repeat2", "type": "repeat", "n": 2, "x": 3, "y": 117, "opts": {}, "params": {"size": 6, "every": 4, "length": 0, "chance": 0, "style": 3, "fade": 0.1272727, "dry": 0.6363636}},
    {"id": "drums1", "type": "drums", "n": 1, "x": 0, "y": 127, "opts": {}, "params": {"on": 0, "kit": 3, "decay": 0.3851515, "punch": 0.4727273, "pump": 0.1136364, "which": 0, "order": 0, "kick": 257, "kickFeel": 1, "snare": 37008, "snareFeel": 2147488000, "clap": 1026, "hat": 5461, "hatFeel": 2863268000, "open": 0, "tom": 33796, "kickB": 257, "kickBFeel": 1, "snareB": 4368, "snareBFeel": 4112, "hatB": 19741, "hatBFeel": 2863268000, "openB": 1024, "tomB": 16384}},
  ],
  channels: [
    { id: 'ch1', params: {"level": 0.9064286, "pan": 0, "send": 0.35, "mute": 0} },
    { id: 'ch2', params: {"level": 0.5, "pan": 0, "send": 0.35, "mute": 0} },
    { id: 'ch3', params: {"level": 0.8528571, "pan": 0, "send": 0.5090909, "mute": 0} },
    { id: 'ch4', params: {"level": 0.5, "pan": 0, "send": 0.35, "mute": 0} },
  ],
  wires: [["ripples1", "ch3"], ["nebula1", "ripples1"], ["strike1", "nebula1"], ["nebula2", "ch1"], ["poly1", "puff1"], ["puff1", "nebula2"], ["tanpura1", "nebula2"], ["tanpura2", "nebula2"], ["house1", "repeat2"], ["drums1", "ch4"], ["repeat2", "ch2"]],
  spaceFx: [], masterFx: [],
  master: {"tone": 0, "volume": 1}, panel: { key: 55, tempo: 84, swing: 0 },
};

// the peak, as the author left it
const PEAK = { 'house1.section': 1, 'house1.energy': 1, 'repeat2.chance': 1, 'drums1.which': 1, 'drums1.order': 1, 'ch2.level': 0.96, 'ch4.level': 0.96 };
const SCORE = [
  { at: 0, name: 'a tanpura on Ma', show: 'tanpura1', set: {}, turn: {} },
  { at: 2, name: 'and one on Pa', show: 'tanpura2', set: { 'tanpura2.on': 1 }, turn: {} },
  { at: 4, name: 'a bowed bar rings into the water', show: 'ripples1', set: { 'seq1.on': 1 }, turn: {} },
  { at: 8, name: 'glass chords, the filter opening', show: 'poly1', set: { 'seq2.on': 1 }, turn: { 'puff1.cutoff': [1806.818, 14] } },
  { at: 12, name: 'the drums: kick, snare and hats', show: 'drums1', set: { 'drums1.on': 1 }, turn: { 'ch4.level': [0.62, 4] } },
  { at: 16, name: 'the garage groove comes in under them', show: 'house1', set: { 'house1.on': 1 }, turn: { 'house1.energy': [0.55, 4], 'ch2.level': [0.6, 4] } },
  { at: 20, name: 'the groove, and the second beat', show: 'house1', set: { 'house1.section': 1, 'drums1.order': 1 }, turn: { 'house1.energy': [0.8, 4], 'ch2.level': [0.66, 4] } },
  { at: 24, name: 'the break', show: 'ripples1', set: { 'house1.section': 2, 'drums1.on': 0 }, turn: { 'puff1.cutoff': [700, 3] } },
  { at: 28, name: 'BUILD', show: 'house1', set: { 'house1.section': 1, 'drums1.on': 1, 'drums1.order': 0, 'drums1.which': 0 }, build: ['house1'], turn: { 'puff1.cutoff': [1806.818, 4], 'repeat2.chance': [0.5, 4] } },
  { at: 32, name: 'the drop: the whole rack', show: 'house1', set: PEAK, turn: {} },
  { at: 48, name: 'the beat thins out', show: 'drums1', set: { 'repeat2.chance': 0.4, 'drums1.order': 0, 'drums1.which': 0 }, turn: { 'house1.energy': [0.6, 4], 'ch2.level': [0.8, 4], 'ch4.level': [0.8, 4] } },
  { at: 52, name: 'the drums leave', show: 'poly1', set: { 'house1.on': 0, 'drums1.on': 0 }, turn: { 'puff1.cutoff': [420, 6] } },
  { at: 56, name: 'the chords stop, the water rings on', show: 'ripples1', set: { 'seq2.on': 0 }, turn: {} },
  { at: 58, name: 'the bar falls quiet', show: 'tanpura1', set: { 'seq1.on': 0 }, turn: { 'tanpura1.level': [0, 4], 'tanpura2.level': [0, 4] } },
];
const BARS = 63;
const page = () => ({ set: {} });
export default { title: 'Bubbles II', about: 'a bowed bar rings into water over glass chords and tanpuras, then a garage beat grows into a drop', rack: RACK, score: SCORE, bars: BARS, page };
