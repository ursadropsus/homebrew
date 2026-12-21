// LATE SHIFT, a demo (see ../demo.js): a rack by the project's author, made in the studio. Five drones on A and E through a filter that an
// LFO keeps breathing, an orchestra with nine players locked in, its sound through BEAT REPEAT, marbles falling on the harp and the whole
// orchestra, and a GROOVE MAKER. The author's rack is the peak (bar 32 on); everything before it was added here, so the track grows into it:
// the room, the pulse, the strings, a break, a BUILD and the drop, then it all leaves again. The drums' channel is held back until the
// drop and only opens fully there, so the peak is really the loudest part. The marbles fall the same way every time.
const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    {"id": "house1", "type": "house", "n": 1, "params": {"on": 0, "energy": 0.3, "section": 0, "drive": 0.4363636}},
    {"id": "blip1", "type": "blip", "n": 1, "opts": {"ownShape": true, "on": 1, "hz": 55, "level": 0.7, "wave": 2}, "params": {}},
    {"id": "blip2", "type": "blip", "n": 2, "opts": {"ownShape": true, "on": 1, "hz": 82.5, "level": 0.55, "wave": 1}, "params": {"on": 0}},
    {"id": "blip3", "type": "blip", "n": 3, "opts": {"ownShape": true, "on": 1, "hz": 110.4, "level": 0.45, "wave": 0}, "params": {"on": 0}},
    {"id": "blip4", "type": "blip", "n": 4, "opts": {"ownShape": true, "on": 1, "hz": 164.6, "level": 0.35, "wave": 1}, "params": {"on": 0}},
    {"id": "blip5", "type": "blip", "n": 5, "opts": {"ownShape": true, "on": 1, "hz": 55, "level": 0.7, "wave": 2}, "params": {"width": 0.64}},
    {"id": "lfo1", "type": "lfo", "n": 1, "opts": {"links": ["blip1.level", "blip2.level", "blip4.level", "puff1.cutoff"]}, "params": {"amt1": 0.3090909, "amt2": 0.3545455, "amt3": 0.2909091, "amt4": 0.3818182}},
    {"id": "puff1", "type": "puff", "n": 1, "params": {"cutoff": 260}},
    {"id": "orchestra1", "type": "orchestra", "n": 1, "opts": {"locked": [["high", 9, "viola", 11, 8], ["wood", 1, "flute", 1, 16], ["brass", 3, "trumpet", 3, 2], ["brass", 5, "trombone", 5, 10], ["wood", 6, "bassoon", 6, 16], ["high", 4, "violin", 1, 18], ["high", 5, "violin", 2, 22], ["perc", 4, "bells", 7, 30], ["harp", 0, "harp", 5, 18]]},
      "params": {"conduct": 0.3863636, "scale": 2, "keys": 4, "round": 0, "highOct": -1, "highReal": 0.8, "highLevel": 0, "lowOct": -2, "lowReal": 0.8, "lowLevel": 0, "percOct": -2, "percJoin": 1, "percReal": 0.8, "percLevel": 0,
        "harpHow": 1, "harpPlayers": 2, "harpVib": 0.2181818, "harpTone": 0.03181818, "harpOct": 0, "harpJoin": 1, "harpReal": 0.8, "harpSlow": 0.3590909, "brassOct": -2, "brassJoin": 1, "brassReal": 0.8, "brassLevel": 0,
        "woodHow": 1, "woodOct": -1, "woodJoin": 1, "woodReal": 0.8, "woodLoose": 0.2636364, "woodLevel": 0}},
    {"id": "repeat1", "type": "repeat", "n": 1, "params": {"size": 4, "length": 1, "style": 1, "fade": 0.2136364, "chance": 0}},
    {"id": "marbles1", "type": "marbles", "n": 1, "opts": {"target": "orchestra1:harp", "also": ["orchestra1"]}, "params": {"on": 0, "gravity": 488.8452, "x1": 0.2, "y1": 0.21, "x2": 0.13, "y2": 0.59, "t2": 5, "k3": 2, "x3": 0.87, "y3": 0.74, "t3": 30, "x4": 0.79, "y4": 0.5, "t4": 30, "x5": 0.27, "y5": 0.41, "x6": 0.68, "y6": 0.27, "t6": 20, "x7": 0.41, "y7": 0.56, "t7": -10, "x8": 0.48, "y8": 0.81, "t8": 20, "x9": 0.38, "y9": 0.15, "x10": 0.31, "y10": 0.86, "x11": 0.69, "y11": 0.67, "x12": 0.46, "y12": 0.38, "x13": 0.15, "y13": 0.83}},
  ],
  channels: [
    { id: 'ch1', params: {"level": 0.5, "pan": 0, "send": 0.35, "mute": 0} },
    { id: 'ch2', params: {"level": 0.6363095, "pan": 0, "send": 0.35, "mute": 0} },
    { id: 'ch6', params: {"level": 0.6547619, "pan": 0, "send": 0.35, "mute": 0} },
  ],
  wires: [["house1", "ch1"], ["puff1", "ch6"], ["blip5", "puff1"], ["blip4", "puff1"], ["blip2", "puff1"], ["blip1", "puff1"], ["blip3", "puff1"], ["repeat1", "ch2"], ["orchestra1", "repeat1"]],
  spaceFx: [], masterFx: [],
  master: {"tone": 0, "volume": 0.75}, panel: { key: 55, tempo: 110, swing: 0 },
};

const O = 'orchestra1.', up = (ids, bars, to = 0.75) => Object.fromEntries(ids.map(id => [O + id + 'Level', [to, bars]]));
const SCORE = [
  { at: 0, name: 'two low drones, the filter closed', show: 'blip1', set: {}, turn: { 'puff1.cutoff': [900, 14] } },
  { at: 4, name: 'marbles fall on the harp', show: 'marbles1', set: { 'marbles1.on': 1, 'blip3.on': 1 }, turn: {} },
  { at: 8, name: 'the pulse: kick and hats', show: 'house1', set: { 'house1.on': 1, 'blip2.on': 1 }, turn: { 'house1.energy': [0.5, 8] } },
  { at: 12, name: 'the fifth up high', show: 'blip4', set: { 'blip4.on': 1 }, turn: {} },
  { at: 16, name: 'the groove, and the strings', show: 'orchestra1', set: { 'house1.section': 1 }, turn: { 'house1.energy': [0.8, 8], 'ch1.level': [0.62, 8], ...up(['high'], 4), ...up(['low'], 8) } },
  { at: 20, name: 'flute and bassoon', show: 'orchestra1', set: {}, turn: up(['wood'], 4) },
  { at: 24, name: 'the break', show: 'repeat1', set: { 'house1.section': 2, 'repeat1.chance': 0.6 }, turn: {} },
  { at: 28, name: 'BUILD, and the brass underneath', show: 'house1', set: { 'house1.section': 1 }, build: ['house1'], turn: up(['brass'], 4) },
  { at: 32, name: 'the drop: everyone', show: 'orchestra1', set: { 'house1.energy': 1, 'repeat1.chance': 1, 'ch1.level': 0.8482143 }, turn: up(['perc'], 1) },
  { at: 48, name: 'the brass and the bells rest', show: 'orchestra1', set: { 'repeat1.chance': 0.5 }, turn: { ...up(['brass', 'perc'], 2, 0), 'house1.energy': [0.7, 4], 'ch1.level': [0.68, 4] } },
  { at: 52, name: 'one more break', show: 'house1', set: { 'house1.section': 2 }, turn: up(['high', 'low', 'wood'], 6, 0) },
  { at: 56, name: 'the drums leave', show: 'blip1', set: { 'house1.on': 0 }, turn: { 'puff1.cutoff': [260, 8], 'blip2.level': [0, 6], 'blip4.level': [0, 6] } },
  { at: 60, name: 'the marbles settle', show: 'marbles1', set: { 'marbles1.on': 0 }, turn: { 'blip1.level': [0, 4], 'blip3.level': [0, 4], 'blip5.level': [0, 4] } },
];
const BARS = 65;
const page = () => ({ set: {} });
export default { title: 'Late Shift', about: 'two drones grow into a groove, a full orchestra and a drop: the GROOVE MAKER at work', rack: RACK, score: SCORE, bars: BARS, page };
