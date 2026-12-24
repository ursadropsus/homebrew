// FAR SIDE, a demo (see ../demo.js): a rack by the project's author, made in the studio and handed over as a save code. Two ANT FARMs pluck two
// acoustic guitars, one of them through a TREMOLO, CHORDS lay strings under it that a GLITCHER picks apart, a LOOM weaves the notes for a small
// choir that only sings "o" and "oo", and RADIO CHATTER comes in from very far away. The author's rack is the peak (bar 40
// on); the way there and back was added here. It is a flight round the Moon: first only the radio, then strings and the crew one by one, then the
// signal is lost on the far side (no radio, no guitars, only voices and strings), and it comes back. Every channel
// and the master are a little louder than in the code (the same balance), to match the other demos.
const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    {"id": "guitar1", "type": "guitar", "n": 1, "x": 0, "y": 0, "opts": {}, "params": {}},
    {"id": "nebula2", "type": "nebula", "n": 2, "x": 0, "y": 14, "opts": {"wetOnly": true}, "params": {}},
    {"id": "ants1", "type": "ants", "n": 1, "x": 0, "y": 22, "opts": {"target": "guitar1"}, "params": {"on": 0, "ants": 1, "x1": 0.2420455, "y1": 0.6393939, "x2": 0.4784091, "y2": 0.1636364, "k3": 0, "k4": 0, "k5": 0, "k6": 0, "k7": 0, "k8": 0, "k9": 0, "k10": 0, "k11": 0, "k12": 0, "k13": 0}},
    {"id": "guitar2", "type": "guitar", "n": 2, "x": 0, "y": 40, "opts": {}, "params": {}},
    {"id": "ants2", "type": "ants", "n": 2, "x": 0, "y": 54, "opts": {"target": "guitar2"}, "params": {"on": 0, "ants": 2, "x1": 0.1534091, "y1": 0.8, "x2": 0.9102273, "y2": 0.5909091, "k3": 0, "k4": 0, "k5": 0, "k6": 0, "k7": 0, "k8": 0, "k9": 0, "k10": 0, "k11": 0, "k12": 0, "k13": 0}},
    {"id": "trem1", "type": "trem", "n": 1, "x": 24, "y": 54, "opts": {}, "params": {"rate": 20, "depth": 0.9909091, "shape": 3}},
    {"id": "orchestra1", "type": "orchestra", "n": 1, "x": 0, "y": 72, "opts": {}, "params": {"round": 4, "highLevel": 0, "highReal": 0.8, "highSlow": 0.1681818, "highFx1": 2, "highAmt1": 0.48, "lowReal": 0.8, "lowSlow": 0.1681818, "percJoin": 1, "percReal": 0.8, "percSlow": 0.1681818, "percAmt2": 0.48, "harpJoin": 1, "harpReal": 0.8, "harpSlow": 0.1681818, "brassJoin": 1, "brassReal": 0.8, "brassSlow": 0.1681818, "woodJoin": 1, "woodReal": 0.8, "woodSlow": 0.1681818}},
    {"id": "chords1", "type": "chords", "n": 1, "x": 0, "y": 99, "opts": {"target": "orchestra1:high"}, "params": {"s1": 2, "s3": 1, "s4": 3}},
    {"id": "glitch1", "type": "glitch", "n": 1, "x": 0, "y": 112, "opts": {}, "params": {"scratch": 0, "crumbs": 0}},
    {"id": "chatter1", "type": "chatter", "n": 1, "x": 0, "y": 123, "opts": {}, "params": {"voices": 0, "talkVol": 0.3727273, "beepsVol": 0.2818182, "sonarVol": 0.2272727, "breathVol": 0.2363636, "pictureVol": 0.1954545, "whistleVol": 0.1090909, "dialVol": 0.2227273, "busy": 0.75, "often": 0.2227273, "far": 0.9318182, "noise": 0.1181818, "hall": 0.8409091}},
    {"id": "singer1", "type": "singer", "n": 1, "x": 0, "y": 137, "opts": {"words": "o oo oo  oo oo  oo o o "}, "params": {"size": 0.6818182, "snap": 0.04545455, "machine": 0.1136364, "breath": 0.7, "steady": 0.2772727, "choir": 0.45, "glitch": 0.1727273, "mood": 2, "rhythm": 2, "loop": 1, "level": 0}},
    {"id": "loom2", "type": "loom", "n": 2, "x": 1, "y": 150, "opts": {"target": "singer1"}, "params": {"rate": 1, "turns": 1, "width": 8}},
  ],
  channels: [
    { id: 'ch1', params: {"level": 0.55, "pan": 0, "send": 0.35, "mute": 0} },
    { id: 'ch2', params: {"level": 0.96, "pan": 0, "send": 0.35, "mute": 0} },
    { id: 'ch3', params: {"level": 0.96, "pan": 0, "send": 0.35, "mute": 0} },
    { id: 'ch4', params: {"level": 0.96, "pan": 0, "send": 0.35, "mute": 0} },
    { id: 'ch5', params: {"level": 1, "pan": 0, "send": 0.7318182, "mute": 0} },
    { id: 'ch6', params: {"level": 0.9421428, "pan": 0, "send": 0.7409091, "mute": 0} },
  ],
  wires: [["guitar1", "ch1"], ["trem1", "ch2"], ["guitar2", "trem1"], ["glitch1", "ch3"], ["orchestra1:high", "glitch1"], ["orchestra1", "ch4"], ["chatter1", "ch5"], ["singer1", "ch6"]],
  spaceFx: ['nebula2'], masterFx: [],
  master: {"tone": 0, "volume": 1}, panel: { key: 55, tempo: 84, swing: 0 },
};

// the peak is the author's own balance: the first guitar and the choir are held back a little until then
const HIGH = 'orchestra1.highLevel', CHOIR = 'singer1.level', RADIO = 'ch5.level', GUITAR = 'ch1.level';
const SCORE = [
  { at: 0, name: 'a voice from very far away', show: 'chatter1', scene: 'orbit', set: {}, turn: {} },
  { at: 4, name: 'strings, picked apart by the GLITCHER', show: 'glitch1', set: {}, turn: { [HIGH]: [0.34, 3] } },
  { at: 8, name: 'one ant, one guitar', show: 'ants1', set: { 'ants1.on': 1 }, turn: {} },
  { at: 10, name: 'two more ants', show: 'ants1', set: { 'ants1.ants': 3 }, turn: { [GUITAR]: [0.72, 8], [RADIO]: [0.7814286, 6] } },
  { at: 14, name: 'the second guitar, through the TREMOLO', show: 'trem1', set: { 'ants2.on': 1 }, turn: {} },
  { at: 18, name: 'a choir on the LOOM', show: 'loom2', set: { 'ants2.ants': 4 }, turn: { [CHOIR]: [0.43, 3], [HIGH]: [0.2628205, 4] } },
  { at: 22, name: 'everyone', show: 'singer1', set: { 'ants2.ants': 6 }, turn: { [GUITAR]: [0.82, 4] } },
  { at: 30, name: 'the signal breaks up', show: 'chatter1', set: { 'ants2.on': 0 }, turn: { 'chatter1.far': [1, 2], 'chatter1.noise': [0.4, 2], [GUITAR]: [0.55, 2] } },
  { at: 32, name: 'the far side: no radio, no guitars', show: 'singer1', set: { 'ants1.on': 0, 'chatter1.on': 0 }, turn: { [HIGH]: [0.34, 3] } },
  { at: 38, name: 'a carrier tone', show: 'chatter1', set: { 'chatter1.on': 1 }, turn: { 'chatter1.far': [0.9318182, 2], 'chatter1.noise': [0.1181818, 2], [HIGH]: [0.2628205, 2] } },
  { at: 40, name: 'contact', show: 'guitar1', set: { 'ants1.on': 1, 'ants2.on': 1, [GUITAR]: 0.96, [CHOIR]: 0.4863636 }, turn: {} },
  { at: 52, name: 'the second guitar leaves', show: 'ants2', set: { 'ants2.on': 0 }, turn: { [GUITAR]: [0.7, 4] } },
  { at: 54, name: 'the choir moves off', show: 'loom2', set: { 'ants1.ants': 2 }, turn: { [CHOIR]: [0, 5], [HIGH]: [0.34, 3], [RADIO]: [1, 4] } },
  { at: 58, name: 'one ant is still up', show: 'ants1', set: { 'ants1.ants': 1 }, turn: { [HIGH]: [0, 5] } },
  { at: 60, name: 'the radio, further and further off', show: 'chatter1', set: { 'ants1.on': 0 }, turn: {} },
  { at: 62, name: 'out of range', show: 'chatter1', set: {}, turn: { [RADIO]: [0.3, 2] } },
];
const BARS = 64;
const page = () => ({ set: {} });
// the strings, the guitars and the voices on the radio are recordings: they have to be there first
const here = i => i.dev && i.dev.loading !== true && (i.type !== 'chatter' || i.dev.clip) && !Object.values(i.dev.parts ?? {}).some(p => p.loading === 'on its way');
const seated = async studio => { while (['guitar1', 'guitar2', 'orchestra1', 'chatter1'].some(id => { const i = studio.inst.get(id); return i && !here(i); })) await new Promise(r => setTimeout(r, 100)); };
export default { title: 'Far Side', about: 'ants on two guitars, a small choir and a radio, on a flight round the Moon: the signal goes, and comes back', rack: RACK, score: SCORE, bars: BARS, page, ready: seated };
