// UNDEAD ORCHESTRA, a demo (see ../demo.js): an accompaniment for one particular video. Clip and track (undead.mp4) are the work of this project's author
// and come with the demo; they are not covered by the repo's 0BSD license (see README.md here). What is played around it was written for this rack,
// to fit what was measured in the clip: 116 bpm, D minor, where it has its bass, where it has holes.
import { Orchestra, SECTIONS, WAYS } from '../../../devices/orchestra.js';
import { PLUGIN_NAMES } from '../../../devices/plugins.js';
import { FITS } from '../../../devices/sequencer.js';
import { SOUND_NAMES } from '../../../devices/drums.js';
import { MIRRORS } from '../../../kit/picture.js';
import { readClip, keepClip } from '../../../kit/clips.js';
import { steps, local, beat } from './notes.js';

const BPM = 116, BAR = 240 / BPM, FIRST = 0.18;            // the clip's own tempo, and where its first bar starts (s)
const CLIP = 'demo_undead', FILE = new URL('undead.mp4', import.meta.url);
const cue = bar => +(FIRST + bar * BAR).toFixed(3);
const [START, , BIG, OUT, E, F, G, H] = [0, 1, 2, 3, 4, 5, 6, 7], CUES = [0, 8, 16, 24, 16.5, 20, 22.5, 12].map(cue);

const D = 146.8324, MINOR = 4, [QUARTER, EIGHTH, , HALF] = [0, 1, 2, 3];
const how = (part, name) => (SECTIONS[part].ways ?? WAYS).indexOf(name), fit = name => FITS.indexOf(name), at = part => 'orchestra1:' + part;
const TIMPANI = 0, GONG = 4, CELESTA = 1, HARP = 0;

// the tune: two bars of eighths, at home until its last half bar, like the bass of the clip
const TUNE = '7 . 7 4 9 . 7 4 7 . 4 2 8 . 6 3', BIGGER = '9 . 9 7 8 7 . 4 9 . 9 7 8 . 6 3', HOME = '0 . . . . . . . . . . . . . . .';
const LOW = '1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1', STABS = '2 . 4 . 5 . 4 . 2 . 4 . 6 . 3 .', DRUM = '1 . . 1 1 . 1 . 1 . . 1 1 . 1 1';

const [LIGHT, FULL, FILL, TICK] = [0, 1, 2, 3];
const BEATS = {
  ...beat(LIGHT, { kick: 'x.x. .... ..x. x...', hat: '..o. ..o. ..o. ..oo', tom: '.... .... .... ..o.' }),
  ...beat(FULL, { kick: 'X.x. .... ..X. x..o', snare: '.... X..o .... X...', hat: 'xoxo xoxo xoxo xxxx', open: '.... .... ..x. ....', tom: '.... ..x. .... .x.x' }),
  ...beat(FILL, { kick: 'X... .... X... ....', snare: '.... x.x. xxxx XXXX', tom: '..x. ..x. .... ....' }),
  ...beat(TICK, { hat: 'o... o... o... o.o.', tom: '.... .... .... ..o.' }),
};
const seq = (n, to, params) => ({ id: `seq${n}`, type: 'seq', n, opts: { target: to[0], ...(to.length > 1 ? { also: to.slice(1) } : {}) }, params: { on: 0, ...params } });
const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'video1', type: 'video', n: 1, opts: { wants: 'on its way', beat: { bpm: BPM, at: FIRST }, cues: CUES }, params: { play: 0, sync: 1, loop: 0, level: 0.85 } },
    { id: 'repeat1', type: 'repeat', n: 1, params: { chance: 0, every: 5, size: 3, length: 1 } },
    { id: 'orchestra1', type: 'orchestra', n: 1, params: { ...Orchestra.fresh, scale: MINOR, conduct: 0.4, hall: 0.55, level: 0.8, harpPlayers: CELESTA, harpLevel: 0.8, harpVib: 0.7, highHow: how('high', 'trembling'), highLevel: 0.7, lowHow: how('low', 'trembling'), lowLevel: 0.75,
      woodLevel: 0.6, brassHow: how('brass', 'short'), brassLevel: 0.65, percPlayers: TIMPANI, percLevel: 0.6, allFx1: PLUGIN_NAMES.indexOf('squeeze'), allAmt1: 0.4, allSet1: 0.35 } },
    seq(1, [at('harp')], { rate: EIGHTH, gate: 0.7, on: 0 }),                                // the tune
    seq(2, [at('low')], { fit: fit('as bass'), rate: HALF, gate: 0.95 }),
    seq(3, [at('brass')], { fit: fit('answers'), rate: EIGHTH, gate: 0.5 }),
    seq(4, [at('wood')], { fit: fit('second voice'), gate: 0.85 }),
    seq(5, [at('perc')], { fit: fit('as bass'), rate: QUARTER, gate: 0.8 }),
    { id: 'drums1', type: 'drums', n: 1, params: { on: 0, kit: 5, punch: 0.5, level: 0.7, which: TICK, openLevel: 0.7, tomSound: SOUND_NAMES.indexOf('wood block'), ...local('drums1', BEATS) } },
    { id: 'comp1', type: 'comp', n: 1, params: { threshold: -16, ratio: 2, attack: 0.02, release: 0.2, gain: 3 } },
  ],
  channels: [{ id: 'ch1', params: { level: 0.95, send: 0 } }, { id: 'ch2', params: { level: 0.85, send: 0 } }, { id: 'ch3', params: { level: 0.5, send: 0 } }],
  wires: [['video1', 'repeat1'], ['repeat1', 'ch1'], ['orchestra1', 'ch2'], ['drums1', 'ch3']], spaceFx: [], masterFx: ['comp1'],
  master: { volume: 0.8, tone: 0 }, panel: { key: D, tempo: BPM, swing: 0 },
};
for (const [n, text] of [[1, TUNE], [2, LOW], [3, STABS], [4, LOW], [5, DRUM]]) Object.assign(RACK.devices.find(d => d.id === `seq${n}`).params, local(`seq${n}`, steps(`seq${n}`, text)));

const o = set => Object.fromEntries(Object.entries(set).map(([k, v]) => ['orchestra1.' + k, v]));
const SCORE = [
  { at: 0, name: 'music box', show: 'orchestra1', set: { 'seq1.on': 1 }, turn: o({ conduct: [0.5, 4] }) },
  { at: 4, name: 'something under the stage', show: 'orchestra1', set: { 'seq2.on': 1, 'drums1.on': 1, 'drums1.which': TICK }, turn: o({ conduct: [0.75, 4] }) },
  { at: 6, name: 'something under the stage', show: 'orchestra1', set: { ...o({ percHow: how('perc', 'roll'), percLevel: 0.4 }), 'seq5.on': 1 }, turn: o({ percLevel: [0.7, 2] }) },
  // the clip comes in: it has a bass of its own, so ours stays away
  { at: 8, name: 'the guest', show: 'video1', roll: { video1: START }, plays: { seq1: [at('high'), at('harp')] }, set: { ...o({ conduct: 0.45, highHow: how('high', 'short'), harpLevel: 0.5, percHow: 0 }), 'seq2.on': 0, 'seq5.on': 0, 'drums1.which': LIGHT }, turn: {} },
  { at: 16, name: 'brass answers', show: 'orchestra1', set: { 'seq3.on': 1, 'seq4.on': 1 }, turn: o({ conduct: [0.6, 6] }) },
  // the hole in the clip
  { at: 22, name: 'hold your breath', show: 'orchestra1', set: { ...o({ brassHow: how('brass', 'swelling'), percHow: how('perc', 'roll'), percLevel: 0.45, highHow: how('high', 'trembling') }), 'seq2.on': 1, 'seq3.on': 0, 'seq5.on': 1 }, plays: { seq2: [at('low'), at('brass')] }, turn: o({ conduct: [0.9, 2], percLevel: [0.75, 2] }) },
  { at: 24, name: 'everyone up', show: 'video1', plays: { seq2: [at('low')] }, set: { ...o({ conduct: 0.68, highHow: how('high', 'long'), highLevel: 0.8, lowHow: how('low', 'short'), lowLevel: 0.6, brassHow: how('brass', 'short'), percHow: 0, percLevel: 0.55 }), 'seq3.on': 1, 'seq2.rate': QUARTER, 'drums1.which': FULL }, turn: {} },
  // its bass is gone: ours takes over
  { at: 32, name: 'the dead take over', show: 'orchestra1', plays: { seq2: [at('low'), at('brass')] }, set: { ...o({ conduct: 0.85, lowHow: how('low', 'long'), lowLevel: 0.8, brassHow: how('brass', 'long'), woodOct: 2, woodLevel: 0.5 }), 'seq3.on': 0 }, turn: o({ conduct: [0.95, 3] }) },
  { at: 35, name: 'lights flicker', show: 'orchestra1', halt: ['video1'], set: {}, turn: {} },
  { at: 36, name: 'cut to pieces', show: 'video1', plays: { seq1: [at('high')], seq2: [at('low')] }, set: { ...o({ conduct: 0.5, highHow: how('high', 'plucked'), lowHow: how('low', 'plucked'), woodOct: 1 }), 'seq4.on': 0, 'seq5.on': 0, 'video1.mirror': MIRRORS.indexOf('sideways'), 'video1.trails': 0.35 }, turn: o({ conduct: [0.7, 4] }) },
  { at: 40, name: 'last dance', show: 'video1', roll: { video1: BIG }, plays: { seq1: [at('high'), at('harp')], seq2: [at('low')] },
    set: { ...o({ conduct: 0.82, highHow: how('high', 'long'), highLevel: 0.9, lowHow: how('low', 'short'), brassHow: how('brass', 'short'), brassLevel: 0.75, harpPlayers: 2, harpLevel: 0.4, woodOct: 2 }), 'seq3.on': 1, 'seq4.on': 1, 'seq5.on': 1, 'video1.mirror': 0, 'video1.trails': 0 }, turn: o({ conduct: [0.95, 8] }) },
  { at: 48, name: 'lights out', show: 'orchestra1', halt: ['video1'], plays: { seq1: [at('high'), at('low'), at('wood'), at('brass'), at('perc')] },
    set: { ...o({ percPlayers: GONG, percLevel: 0.6, brassHow: 0, lowHow: 0, woodOct: 1, conduct: 0.8 }), 'seq1.rate': HALF, 'seq1.gate': 0.97, 'seq2.on': 0, 'seq3.on': 0, 'seq4.on': 0, 'seq5.on': 0, 'drums1.on': 0 }, turn: {} },
];
const BARS = 51;
// which cue the clip jumps to on each beat while it's cut up
const CUT = { 36: [BIG, BIG, E, F], 37: [BIG, BIG, G, G], 38: [H, H, F, E], 39: [BIG, BIG, BIG, BIG] };

function page(bar) {
  const big = (bar >= 24 && bar < 36) || (bar >= 40 && bar < 48), part = SCORE.findLast(c => c.at <= bar && 'drums1.which' in c.set)?.set['drums1.which'] ?? TICK;
  const lines = { seq1: bar >= 48 ? HOME : big ? BIGGER : TUNE, seq2: LOW, seq3: STABS, seq5: bar === 6 || bar === 7 || bar === 22 || bar === 23 ? LOW : DRUM };
  return { set: { ...Object.assign({}, ...Object.entries(lines).map(([id, text]) => steps(id, text))), 'drums1.which': [7, 23, 35, 39].includes(bar) ? FILL : part, 'repeat1.chance': bar === 39 ? 1 : 0 }, cuts: CUT[bar] && { video1: CUT[bar] } };
}
// read once, then kept in memory; given to the VIDEO once it's there (later than the first bar is fine: it starts with its next cue)
let reading = null;
async function bring(studio) {
  reading ??= fetch(FILE).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => readClip(new File([b], 'undead orchestra.mp4', { type: 'video/mp4' })));
  try {
    const clip = await reading, inst = studio.inst.get('video1');
    if (!inst || inst.opts.wants !== RACK.devices[0].opts.wants) return;      // another rack by now
    keepClip(CLIP, clip);
    delete inst.opts.wants;
    inst.opts.sample = CLIP;
    inst.dev?.recall();
  } catch (err) { reading = null; console.info('the clip did not come, the orchestra plays alone:', err.message); }
}
const seated = async studio => { while (Object.values(studio.inst.get('orchestra1')?.dev?.parts ?? {}).some(p => p.loading !== 'here')) await new Promise(r => setTimeout(r, 100)); };
export default { title: 'Undead Orchestra', about: 'zombies on film, and a live orchestra in front of them', rack: RACK, score: SCORE, bars: BARS, page, ready: studio => Promise.all([bring(studio), seated(studio)]) };
