// LIQUID PIANO, a demo (see ../demo.js): a rack by the project's author, made in the studio, and the first thing most people hear (HEARD in start.js). CHORDS throws dice whether a
// chord comes at all, an ARPEGGIATOR runs through it in 32nds, and a PIANO and an ORCHESTRA both get the notes. The orchestra is slow to start a note, so a fast run becomes a
// trembling smear behind the piano. It never ends and is never the same twice.
// The author's own two racks are its two ends, plain and dreamy; `tries` (../tryit.js) are the buttons that go between them. COMPRESSOR's GAIN is ours: the racks differ by 9 dB and both
// were very quiet, so `even` makes each mixture about as loud as the other demos (measured in the listening room: -20 to -25 LUFS). Turn a level here and measure all four again.
const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    {"id": "chords1", "type": "chords", "n": 1, "opts": {"target": "chance2"}, "params": {"length": 8, "gate": 0.16818, "strum": 0.078788, "s5": 1, "s6": 4, "s7": 6, "s8": 3}, "x": 0, "y": 0},
    {"id": "arp1", "type": "arp", "n": 1, "opts": {"target": "chance1"}, "params": {"rate": 3, "chord": 8, "gate": 0.41288}, "x": 0, "y": 13},
    {"id": "pianos1", "type": "pianos", "n": 1, "opts": {}, "params": {"touch": 0, "pedal": 2, "lid": 0.26061, "scale": 0, "level": 0.30101}, "x": 0, "y": 23},
    {"id": "chance1", "type": "chance", "n": 1, "opts": {"target": "pianos1", "also": ["orchestra1:low", "orchestra1:wood"]}, "params": {"odds": 1, "jump": 0}, "x": 20, "y": 13},
    {"id": "chance2", "type": "chance", "n": 2, "opts": {"target": "arp1"}, "params": {"odds": 0.20455}, "x": 22, "y": 3},
    {"id": "orchestra1", "type": "orchestra", "n": 1, "opts": {}, "params": {"conduct": 0.6, "hover": 0, "round": 4, "highReal": 0.8, "highSlow": 0.27778, "highLoose": 0.5, "lowReal": 0.8, "lowSlow": 0.27778, "lowLoose": 0.5, "percJoin": 1, "percReal": 0.8, "percSlow": 0.27778, "percLoose": 0.5, "harpJoin": 1, "harpReal": 0.8, "harpSlow": 0.27778, "harpLoose": 0.5, "brassJoin": 1, "brassReal": 0.8, "brassSlow": 0.27778, "brassLoose": 0.5, "woodJoin": 1, "woodReal": 0.8, "woodSlow": 0.27778, "woodLoose": 0.5}, "x": 0, "y": 40},
    {"id": "nebula1", "type": "nebula", "n": 1, "opts": {"wetOnly": true}, "params": {"reverb": 0, "shimmer": 0, "echo": 0}, "x": 0, "y": 67},
    {"id": "sprout1", "type": "sprout", "n": 1, "opts": {"tex": "glass"}, "params": {"on": 0, "tex": 7, "level": 0.26162}, "x": 17, "y": 67},
    {"id": "comp1", "type": "comp", "n": 1, "opts": {}, "params": {"threshold": 0, "ratio": 1, "attack": 0.0050089, "release": 0.31696, "gain": 15}, "x": 0, "y": 75},
  ],
  channels: [
    {"id": "ch1", "params": {"level": 0.78347, "pan": 0, "send": 0.35, "mute": 0, "solo": 0}},
    {"id": "ch2", "params": {"level": 0.8, "pan": 0, "send": 0.35, "mute": 0, "solo": 0}},
    {"id": "ch3", "params": {"level": 0.8, "pan": 0, "send": 0.35, "mute": 0, "solo": 0}},
  ],
  wires: [["pianos1", "ch1"], ["orchestra1", "ch2"], ["sprout1", "ch3"]],
  spaceFx: ['nebula1'], masterFx: ['comp1'], master: { tone: 0, volume: 0.75 }, panel: { key: 55, tempo: 84, swing: 0 },
};

const PARTS = ['high', 'low', 'perc', 'harp', 'brass', 'wood'], all = (k, v) => Object.fromEntries(PARTS.map(p => [`orchestra1.${p}${k}`, v]));
// in the order in which they win: where two turn the same knob, the later one has it (an orchestra that is awake stays awake in the dream)
//   look    what it does: [{ at: the module that stays lit, ring: the knob, says: [large, small], set: knobs }], one after another
//   back    the same when it is taken back, all at once
const TRIES = {
  dream: { name: 'Make it dreamy', icon: 'moon', look: [
    { at: 'orchestra1', ring: 'Loose', says: ['Loose: all over the place', 'Everybody takes their time and drifts a little apart'], set: { 'orchestra1.conduct': 0.75152, 'ch1.level': 0.40317, 'ch1.send': 0.51162, 'ch2.level': 0.98188, 'comp1.threshold': -23.636, 'comp1.ratio': 7.1081, ...all('Slow', 0.90909), ...all('Loose', 0.86869) } },
    { at: 'nebula1', ring: 'nebula1.reverb', says: ['Reverb: up', 'The room opens, and every note leaves an echo'], set: { 'nebula1.reverb': 0.6, 'nebula1.shimmer': 0.2, 'nebula1.echo': 0.25 } },
    { at: 'sprout1', ring: 'sprout1.tex', says: ['Texture: crackle', 'And something crackles quietly underneath'], set: { 'sprout1.on': 1 } },
  ], back: { at: 'nebula1', ring: 'nebula1.reverb', says: ['Reverb: none', 'Dry, close and clear again'] } },
  down: { name: 'Play it downwards', icon: 'down', look: [{ at: 'arp1', ring: 'arp1.order', says: ['Order: down', 'Every run of notes now falls instead of climbing'], set: { 'arp1.order': 1 } }],
    back: { at: 'arp1', ring: 'arp1.order', says: ['Order: up', 'Every run of notes climbs again'] } },
  wake: { name: 'Wake the orchestra', icon: 'baton', look: [{ at: 'orchestra1', ring: 'Slow', says: ['Slow: at once', 'Everybody sits up and plays every single note'], set: all('Slow', 0) }],
    back: { at: 'orchestra1', ring: 'Slow', says: ['Slow: half a second', 'They blur into a shimmer behind the piano again'] } },
};
const even = on => ({ 'comp1.gain': on.has('dream') ? (on.has('wake') ? 6 : 18) : on.has('wake') ? 11 : 15 });
// the recordings of the piano (and of the orchestra, if it wants any) have to be there
const seated = studio => new Promise(done => { const t = setInterval(() => { const at = id => studio.inst.get(id)?.dev?.loading; if (at('pianos1') || at('orchestra1') === 'on its way') return; clearInterval(t); done(); }, 100); setTimeout(() => { clearInterval(t); done(); }, 9000); });
export default { title: 'Liquid Piano', about: 'a piano that flows by itself, and an orchestra that turns its notes into a shimmer. Three buttons change it while it plays', jam: true, rack: RACK, tries: TRIES, order: ['down', 'wake', 'dream'], even, nudge: 'arp1', ready: seated,
  score: [{ at: 0, name: 'press a button and hear what changes', show: 'chords1', set: {}, turn: {} }], bars: 1, page: () => ({ set: {} }) };
