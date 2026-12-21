// MARBLES AND PINBALL, a demo (see ../demo.js): a rack by the project's author, made in the studio and kept in a JAR. Two bansuris, one played by
// marbles falling through pegs, one by a pinball game, over four tanpuras (Pa, Ma, Ni and Sa), two drones on E and two tablas in different taals.
// Every knob is as the author left it; only the order things come in was added here. The marbles and the ball fall the same way every time.
const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    {"id": "bansuri1", "type": "bansuri", "n": 1, "params": {"breath": 1, "meend": 0.3, "kan": 0.3, "andolan": 0.25, "tone": 0.5, "oct": 1, "scale": 10, "level": 0.3090909}},
    {"id": "marbles1", "type": "marbles", "n": 1, "opts": {"target": "bansuri1"}, "params": {"on": 0, "start": 0.5212022, "every": 1, "gravity": 620, "bounce": 0.6, "beat": 1, "grid": 0, "range": 10, "length": 0.35, "touch": 0.6, "chance": 0, "k1": 1, "x1": 0.37, "y1": 0.72, "t1": 0, "k2": 1, "x2": 0.78, "y2": 0.89, "t2": 0, "k3": 2, "x3": 0.88, "y3": 0.71, "t3": -30, "k4": 1, "x4": 0.49, "y4": 0.2, "t4": 0, "k5": 1, "x5": 0.62, "y5": 0.54, "t5": 0, "k6": 1, "x6": 0.11, "y6": 0.18, "t6": 0, "k7": 1, "x7": 0.86, "y7": 0.28, "t7": 0, "k8": 2, "x8": 0.47, "y8": 0.43, "t8": -30, "k9": 1, "x9": 0.68, "y9": 0.72, "t9": 0, "k10": 1, "x10": 0.64, "y10": 0.89, "t10": 0, "k11": 1, "x11": 0.13, "y11": 0.36, "t11": 0, "k12": 1, "x12": 0.2, "y12": 0.53, "t12": 0, "k13": 1, "x13": 0.52, "y13": 0.68, "t13": 0, "x14": 0.5, "y14": 0.5, "t14": 0, "x15": 0.5, "y15": 0.5, "t15": 0, "x16": 0.5, "y16": 0.5, "t16": 0, "x17": 0.5, "y17": 0.5, "t17": 0, "x18": 0.5, "y18": 0.5, "t18": 0, "x19": 0.5, "y19": 0.5, "t19": 0, "x20": 0.5, "y20": 0.5, "t20": 0, "x21": 0.5, "y21": 0.5, "t21": 0, "x22": 0.5, "y22": 0.5, "t22": 0, "x23": 0.5, "y23": 0.5, "t23": 0, "x24": 0.5, "y24": 0.5, "t24": 0}},
    {"id": "nebula1", "type": "nebula", "n": 1, "opts": {"wetOnly": true}, "params": {"reverb": 0.6318182, "decay": 7, "shimmer": 0.2, "echo": 0.25, "time": 0.62}},
    {"id": "blip1", "type": "blip", "n": 1, "opts": {"ownShape": true, "on": 1, "hz": 55, "level": 0.7, "wave": 2}, "params": {"spread": 9, "drift": 0.5, "width": 0.6, "on": 1, "pitch": 41.20344, "level": 0.5772727, "wave": 1}},
    {"id": "blip2", "type": "blip", "n": 2, "opts": {"ownShape": true, "on": 1, "hz": 82.5, "level": 0.55, "wave": 1}, "params": {"spread": 9, "drift": 0.5, "width": 0.6, "on": 1, "pitch": 164.8138, "level": 0.1909091, "wave": 0}},
    {"id": "bansuri2", "type": "bansuri", "n": 2, "params": {"breath": 0.35, "meend": 0.3, "kan": 0.3, "andolan": 0.25, "tone": 0.5, "oct": 1, "scale": 10, "level": 0.3772727}},
    {"id": "pinball1", "type": "pinball", "n": 1, "opts": {"target": "bansuri2"}, "params": {"on": 0, "skill": 0.9, "balls": 2, "slope": 266.8201, "kick": 480, "beat": 1, "grid": 0, "kit": 4, "range": 10, "length": 0.6, "touch": 0.7636364, "noise": 0.4, "level": 0.6, "k1": 1, "x1": 0.06451613, "y1": 0.7115385, "k2": 2, "x2": 0.06451613, "y2": 0.7115385, "k3": 3, "x3": 0.06451613, "y3": 0.7115385, "k4": 6, "x4": 0.4569892, "y4": 0.4126923, "k5": 6, "x5": 0.643871, "y5": 0.4038462, "k6": 6, "x6": 0.2517204, "y6": 0.4815385, "k7": 6, "x7": 0.5336022, "y7": 0.6269231, "k8": 3, "x8": 0.06451613, "y8": 0.6953846, "k9": 6, "x9": 0.3104839, "y9": 0.6211538, "k10": 6, "x10": 0.4072581, "y10": 0.175, "k11": 6, "x11": 0.5766129, "y11": 0.2173077, "k12": 6, "x12": 0.1572581, "y12": 0.3076923}},
    {"id": "tabla1", "type": "tabla", "n": 1, "params": {"on": 0, "taal": 0, "density": 0.5, "fills": 0.3, "tihai": 0.25, "bend": 0.5, "tune": 0, "tone": 0.5, "level": 0.7}},
    {"id": "tabla2", "type": "tabla", "n": 2, "params": {"on": 0, "taal": 1, "density": 0.6272727, "fills": 0.4454545, "tihai": 0.25, "bend": 0.6636364, "tune": 0, "tone": 0.5, "level": 0.6681818}},
    {"id": "tanpura1", "type": "tanpura", "n": 1, "params": {"on": 1, "first": 0, "oct": 0, "pace": 4.5, "jawari": 0.6181818, "tone": 0.6409091, "wander": 0.35, "level": 0.7, "scale": 6}},
    {"id": "tanpura2", "type": "tanpura", "n": 2, "params": {"on": 0, "first": 1, "oct": 0, "pace": 4.5, "jawari": 0.7045455, "tone": 0.7090909, "wander": 0.35, "level": 0.7, "scale": 6}},
    {"id": "tanpura3", "type": "tanpura", "n": 3, "params": {"on": 0, "first": 2, "oct": 0, "pace": 4.5, "jawari": 0.4863636, "tone": 0.6318182, "wander": 0.35, "level": 0.7, "scale": 6}},
    {"id": "tanpura4", "type": "tanpura", "n": 4, "params": {"on": 1, "first": 3, "oct": 0, "pace": 4.5, "jawari": 0.7272727, "tone": 0.6, "wander": 0.35, "level": 0.7, "scale": 6}},
  ],
  channels: [
    { id: 'ch1', params: {"level": 0.6214286, "pan": 0, "send": 0.6863636} },
    { id: 'ch2', params: {"level": 0.8, "pan": 0, "send": 0.35} },
    { id: 'ch3', params: {"level": 0.8, "pan": 0, "send": 0.35} },
    { id: 'ch4', params: {"level": 0.8, "pan": 0, "send": 0.6636364} },
    { id: 'ch5', params: {"level": 0.8, "pan": 0, "send": 0.4227273} },
    { id: 'ch6', params: {"level": 0.8, "pan": 0, "send": 0.4954545} },
    { id: 'ch7', params: {"level": 0.8, "pan": 0, "send": 0.5045455} },
    { id: 'ch8', params: {"level": 0.6214286, "pan": 0, "send": 0.5090909} },
    { id: 'ch9', params: {"level": 0.5916667, "pan": 0, "send": 0.4409091} },
    { id: 'ch10', params: {"level": 0.6958333, "pan": 0, "send": 0.4181818} },
    { id: 'ch11', params: {"level": 0.7255952, "pan": 0, "send": 0.4818182} },
  ],
  wires: [["bansuri1", "ch1"], ["blip1", "ch2"], ["blip2", "ch3"], ["bansuri2", "ch4"], ["pinball1", "ch5"], ["tabla1", "ch6"], ["tabla2", "ch7"], ["tanpura1", "ch8"], ["tanpura2", "ch9"], ["tanpura3", "ch10"], ["tanpura4", "ch11"]],
  spaceFx: ["nebula1"], masterFx: [],
  master: {"tone": 0, "volume": 0.75}, panel: { key: 55, tempo: 84, swing: 0 },
};

const level = (ids, to, bars) => Object.fromEntries(ids.map(id => [`${id}.level`, [to, bars]]));
const SCORE = [
  { at: 0, name: 'two tanpuras and the drones', show: 'tanpura1', set: {}, turn: {} },
  { at: 4, name: 'Ma and Ni join in', show: 'tanpura2', set: { 'tanpura2.on': 1, 'tanpura3.on': 1 }, turn: {} },
  { at: 8, name: 'marbles play the flute', show: 'marbles1', set: { 'marbles1.on': 1 }, turn: {} },
  { at: 16, name: 'tabla: Teentaal', show: 'tabla1', set: { 'tabla1.on': 1 }, turn: {} },
  { at: 24, name: 'a pinball plays the other flute', show: 'pinball1', set: { 'pinball1.on': 1 }, turn: {} },
  { at: 32, name: 'a second tabla, in Keherwa', show: 'tabla2', set: { 'tabla2.on': 1 }, turn: {} },
  { at: 40, name: 'the drums rest', show: 'marbles1', set: { 'tabla1.on': 0, 'tabla2.on': 0, 'pinball1.on': 0 }, turn: {} },
  { at: 44, name: 'the marbles settle', show: 'tanpura1', set: { 'marbles1.on': 0 }, turn: level(['tanpura1', 'tanpura2', 'tanpura3', 'tanpura4', 'blip1', 'blip2'], 0, 4) },
];
const BARS = 49;
const page = () => ({ set: {} });
export default { title: 'Marbles and Pinball', about: 'two flutes, played by falling marbles and a pinball, over four tanpuras', rack: RACK, score: SCORE, bars: BARS, page };
