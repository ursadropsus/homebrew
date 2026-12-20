// SAMIYA, a demo (see ../demo.js): a minute of the film "Samiya" (samiya.mp4, the author's own song and film, not 0BSD, see README.md here). It sings in
// Hindustani and English of a storm, a world that sets itself on fire, and dancing on. The projector (../projector.js) throws film and words over the rack.
// The song is at exactly 150. Four bars go round: B flat, D, G, and one to breathe. What the rack plays in that breath was written here.
import { SCALES } from '../../../devices/melody.js';
import { LEAD_NAMES } from '../../../devices/leads.js';
import { THING_NAMES, HITTERS } from '../../../devices/objects.js';
import { KITS } from '../../../devices/drumkit.js';
import { SIZES, EVERY, LENGTHS } from '../../../devices/repeat.js';
import { LOOKS } from '../../../kit/picture.js';
import { local, beat } from './notes.js';
import { clipBringer, WAITS } from './clip.js';

const BPM = 150, at = (map, name) => (Array.isArray(map) ? map : Object.keys(map)).indexOf(name);
// ---- the film ---- two parts of it in one clip: bars 1 to 9 (the first two lines), then bars 35 to 64 (second verse and chorus)
const clip = s => +(s < 15 ? s - 1.845 : s - 43.445).toFixed(3);              // a moment in the film (s) → in the clip
const [STORM, VERSE, RUING, CHORUS] = [0, 1, 2, 3], CUES = [1.845, 56.245, 69.445, 70.245].map(clip);
// ---- the form, in bars ----
const FILM = 5, ALONE = 13, TWO = 17, STUCK = 26, WORLD = 28, AGAIN = 48, ASHES = 56, BARS = 61;

// ---- the words ---- until when, when each word is sung, in our letters, in Urdu, what it means. _ keeps two words together, * throws one large
const song = (to, times, say, script, means) => { const a = times.map(clip); return { from: a[0], to: clip(to), at: a, say: say.split(' '), script: script.split(' ').map(w => w.replace('_', '\u00a0')), means }; };
const rap = (to, times, say) => { const a = times.map(clip), words = say.split(' '); return { from: a[0], to: clip(to), at: a, say: words.map(w => w.replace('*', '')), big: words.flatMap((w, i) => (w[0] === '*' ? i : [])) }; };
const LINES = [
  song(8.2, [2.225, 2.63, 3.21, 3.81, 5.03, 5.55, 5.87, 6.47], 'Kal raat suna tha, aandhi aane waali hai', 'کل رات سنا تھا، آندھی آنے والی ہے', 'last night I heard: a storm is on its way'),
  song(14.5, [8.6, 9.06, 10.21, 10.63, 11.05, 12.05, 12.87], 'Laal aasmaan pe likhi kahaani puraani hai', 'لال آسمان پہ لکھی کہانی پرانی ہے', 'on a red sky an old story is written'),
  rap(58.48, [57.03, 57.41, 57.67], '*Red *light *ruining,'),
  rap(61.6, [58.54, 59, 59.43, 59.89, 60.03, 60.23, 60.61, 60.87, 61.03], "*String *plucks *tuning and we *groovin' *baby we *groovin'"),
  rap(63.3, [61.69, 62.39, 62.59], "*Apocalypse *hum *blues'ing"),
  rap(66.15, [63.42, 64.2, 64.89, 65.21, 65.53], "Downright *travesty what we're *undoing"),
  rap(67.85, [66.21, 66.69, 66.91, 67.15, 67.41], '*Snake *eats its own *tail'),
  rap(70.2, [67.87, 68.01, 68.25, 68.67, 68.83, 69.28, 69.44], "and we're *ruing and *ruing and *ruing"),
  song(74.6, [70.42, 71.1, 71.38, 72.25, 72.59, 72.85], 'Haaye re duniya, haaye re duniya', 'ہائے رے دنیا، ہائے رے دنیا', 'oh, this world, oh, this world'),
  song(77.8, [75.04, 75.22, 75.42, 76.03, 76.89], 'Kaisi yeh teri manmaani hai?', 'کیسی یہ تیری من_مانی ہے؟', 'what is this whim of yours?'),
  song(80.8, [78.06, 78.26, 78.4, 78.91, 79.11, 79.88], 'Khoon se likhi jo daastaan hai,', 'خون سے لکھی جو داستان ہے،', 'the story that is written in blood,'),
  song(83.5, [81, 81.79, 82.13, 82.73], 'Kiski yeh hukmraani hai?', 'کس_کی یہ حکمرانی ہے؟', 'whose rule is this?'),
  song(86.4, [83.8, 84.23, 84.71, 85.03, 85.94], 'Dhaaga dhaaga toot raha hai,', 'دھاگا دھاگا ٹوٹ رہا ہے،', 'thread by thread it is breaking,'),
  song(89.5, [86.6, 87.03, 87.55, 87.77, 88.43], 'Saaz magar ab bajta jaaye,', 'ساز مگر اب بجتا جائے،', 'yet the strings play on,'),
  song(92.8, [89.78, 90.25, 90.57, 91.01, 91.39, 91.66], 'Saanp ne apni dum ko kaata,', 'سانپ نے اپنی دم کو کاٹا،', 'the snake has bitten its own tail,'),
  song(95.3, [93.04, 93.41, 93.63, 94.17, 94.88], 'Phir bhi dekho naachta jaaye!', 'پھر بھی دیکھو ناچتا جائے!', 'and look, still it goes on dancing!'),
  song(98.4, [95.48, 96.13, 96.37, 96.65, 96.85, 97.21, 97.66], 'Haaye re, haaye re, kya kar diya!', 'ہائے رے، ہائے رے، کیا کر دیا!', 'oh, oh, what have we done!'),
  song(101.42, [98.52, 99.23, 99.45, 99.81, 100.25, 100.84], 'Apne hi ghar ko jala diya!', 'اپنے ہی گھر کو جلا دیا!', 'set fire to our own house!'),
  song(102.6, [101.44, 102.25], 'Haaye re,', 'ہائے رے،', ''),
];
// the song's last line isn't in the clip: it stands there when the film is over
const LAST = { bar: ASHES + 1, to: BARS - 0.2, at: [0, 0.3, 0.6, 0.9, 1.3].map(b => ASHES + 1.2 + b), say: 'Jalte jalte bhi gaa diya!'.split(' '), script: 'جلتے جلتے بھی گا دیا!'.split(' '), means: 'burning, burning, still we sang!' };
const BEAM = {
  lines: LINES, titles: [{ bar: 1, to: 4.6, big: 'SAMIYA' }, LAST],
  cut: { bar: 34, at: [83.8, 84.23, 84.71, 85.03, 85.445, 85.94].map(clip) },
  fx: {
    film: [[FILM, 0], [FILM + 2, 0.3], [ALONE, 0.3], [TWO, 0.35], [STUCK, 0.35], [WORLD, 0.6], [WORLD + 4, 0.42], [46, 0.5], [AGAIN, 0.65], [ASHES, 0.55], [ASHES + 0.5, 0]],
    red: [[FILM + 3, 0], [FILM + 5, 0.9], [ALONE, 0.5], [TWO, 0.7], [TWO + 2, 0], [STUCK, 0], [WORLD, 0.6], [WORLD + 4, 0.2], [AGAIN, 0.5], [ASHES, 0.5], [BARS, 0]],
    dust: [[0, 0.1], [FILM, 0.35], [ALONE, 0.8], [TWO, 1], [TWO + 2, 0.15], [STUCK, 0], [AGAIN, 0.2], [ASHES, 0.4], [BARS, 0.05]],
    bolt: [[ALONE, 1], [TWO + 0.99, 1], [TWO + 1, 0]],
    strings: [[TWO + 1, 0], [TWO + 1.3, 1], [TWO + 3, 0.9], [TWO + 4, 0], [33.7, 0], [34, 1], [37, 1], [37.1, 0], [38, 0], [38.2, 1], [39.7, 0.9], [40, 0]],
    snake: [[23, 0], [25, 0.72], [STUCK, 0.8], [WORLD - 0.3, 0.95], [WORLD, 0], [39.6, 0], [41.1, 1], [43.5, 1], [44, 0], [AGAIN, 0], [AGAIN + 6, 1], [ASHES, 1], [ASHES + 0.6, 0]],
    fire: [[WORLD, 0], [WORLD + 0.5, 0.55], [WORLD + 3, 0.35], [WORLD + 6, 0], [44, 0], [47, 0.95], [AGAIN, 0.9], [ASHES, 0.75], [ASHES + 2, 0]],
    embers: [[WORLD, 0], [WORLD + 1, 0.7], [WORLD + 8, 0.3], [44, 0.4], [AGAIN, 1], [ASHES, 1], [BARS, 0.5]],
  },
};

// ---- what the rack plays ---- notes as numbers, 60 = middle C
const turn = b => (b < STUCK ? b + 2 : b) % 4;                                  // which bar of the four
const CHORDS = [[58, 62, 65], [57, 62, 69], [55, 62, 67], [55, 62, 67]], ROOT = [34, 38, 31, 31];
// the plucked string, per bar of the four: [16th, note, how loud]
const SLOW = [
  [[0, 70, 1], [6, 74, 0.7], [10, 72, 0.6], [12, 70, 0.8]], [[0, 69, 1], [7, 70, 0.4], [8, 69, 0.7], [12, 66, 0.8]],
  [[0, 67, 1], [6, 70, 0.6], [10, 69, 0.6], [12, 67, 0.8]], [[0, 62, 0.9], [6, 66, 0.6], [8, 67, 0.9]],
];
const FAST = [
  [[0, 70, 1], [3, 72, 0.6], [4, 74, 0.9], [6, 77, 0.8], [8, 74, 0.9], [10, 72, 0.7], [12, 74, 0.9], [14, 70, 0.7]],
  [[0, 69, 1], [2, 74, 0.7], [4, 69, 0.8], [6, 66, 0.8], [8, 69, 0.9], [10, 70, 0.7], [11, 69, 0.5], [12, 66, 0.9], [14, 62, 0.7]],
  [[0, 67, 1], [2, 70, 0.7], [4, 74, 0.9], [6, 70, 0.7], [8, 67, 0.9], [11, 69, 0.5], [12, 70, 0.9], [14, 69, 0.7]],
  [[0, 67, 1], [4, 62, 0.8], [6, 63, 0.7], [8, 66, 0.8], [9, 67, 0.7], [10, 69, 0.8], [12, 70, 0.9], [13, 72, 0.8], [14, 74, 1]],
];
const ANSWER = [[], [], [[12, 67, 0.7], [14, 69, 0.7]], [[0, 70, 0.9], [3, 69, 0.6], [4, 67, 0.8], [8, 66, 0.7], [10, 67, 0.8]]];     // only where the singer breathes
const NOTES = [], write = (b, i, ...n) => NOTES.push([b * 16 + i, ...n]);
for (let b = 0; b < BARS; b++) {
  const c = turn(b), stuck = b >= STUCK && b < WORLD, all = (b >= ALONE && b < TWO) || (b >= AGAIN && b < ASHES), sung = !all && b >= FILM && b < ASHES, plays = b >= WORLD + 10 && b < WORLD + 12;
  const riff = stuck ? [] : b === BARS - 1 ? [[0, 55, 1], [1, 62, 0.8], [2, 67, 0.7]] : (all && b < TWO) || plays ? FAST[c] : sung || b >= AGAIN && b < ASHES ? ANSWER[c] : SLOW[c];
  riff.forEach(([i, n, loud]) => write(b, i, 'strike1', n, 3, loud));
  if (stuck) {
    for (let i = 0; i < (b === STUCK ? 16 : 12); i += 2) write(b, i, 'strike1', [62, 74, 66, 74, 69, 74, 72, 74][i / 2], 2, 0.5 + ((b - STUCK) * 16 + i) / 60);
    [57, 62, 69, 74].forEach(n => write(b, 0, 'poly1', n, b === STUCK ? 15.5 : 12, 0.8));
  } else if (b >= 2 && b < BARS - 1) CHORDS[c].forEach(n => write(b, 0, 'poly1', n + (b >= AGAIN && b < ASHES && n < 60 ? 12 : 0), 15.5, b >= AGAIN && b < ASHES ? 0.7 : all ? 1 : b >= WORLD ? 0.75 : 0.55));
  if (all) [[0, 5, 0], [6, 3, 0], [10, 2, 12], [12, 3, 0]].forEach(([i, long, up]) => write(b, i, 'melody1', ROOT[c] + up, long, c === 3 && i > 6 ? 0.6 : 1));
}
const [STORMY, LIGHT, ROLL, DANCE] = [0, 1, 2, 3];
const BEATS = {
  ...beat(STORMY, { kick: 'X... ..X. ..x. ....', snare: '.... .... X... ..o.', hat: 'x.o. x.ox x.o. xoxo', tom: '...o ..x. .... .x.x' }),
  ...beat(LIGHT, { hat: 'o.o. x.o. o.o. x.oo', tom: '.... ..o. .... ....' }),
  ...beat(ROLL, { snare: 'o.o. o.o. x.x. xxxx', tom: 'x... x... x.x. x.x.' }),
  ...beat(DANCE, { kick: 'X..x ..X. ..X. ..x.', clap: '.... .... X... ....', snare: '.... .... x... .o.o', hat: 'xoxo xoxo xoxo xoxx', open: '.... ..x. .... ..x.' }),
};
const RACK = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'strike1', type: 'strike', n: 1, params: { thing: THING_NAMES.indexOf('string'), hit: HITTERS.indexOf('pluck'), where: 0.12, force: 0.7, ring: 0.62, bright: 0.7, scale: at(SCALES, 'minor'), level: 0.9 } },
    { id: 'delay1', type: 'delay', n: 1, params: { time: 2, repeats: 0.35, mix: 0.25 } },
    { id: 'video1', type: 'video', n: 1, opts: { wants: WAITS, beat: { bpm: BPM, at: 0 }, cues: [...CUES, null, null, null, null] }, params: { play: 0, sync: 1, loop: 0, level: 1, trails: 0.3 } },
    { id: 'repeat1', type: 'repeat', n: 1, params: { chance: 0, every: at(EVERY, 'every beat'), size: at(SIZES, '1/32'), length: at(LENGTHS, '1/2 beat') } },
    { id: 'blip1', type: 'blip', n: 1, params: { on: 1, pitch: 97.9989, level: 0.4, wave: 2, spread: 7, drift: 0.6 } },
    { id: 'puff1', type: 'puff', n: 1, params: { cutoff: 420, res: 4, breath: 0.12, depth: 0.5 } },
    { id: 'poly1', type: 'poly', n: 1, params: { sound: 1, scale: at(SCALES, 'minor'), tone: 0.35, attack: 0.12, decay: 2, sustain: 0.8, release: 0.6, level: 0.6 } },
    { id: 'melody1', type: 'melody', n: 1, params: { patch: LEAD_NAMES.indexOf('rubber'), scale: at(SCALES, 'minor'), glide: 0.05, attack: 0.004, release: 0.1, colour: 0.3, level: 0.9 } },
    { id: 'drums1', type: 'drums', n: 1, params: { on: 0, kit: at(KITS, 'dusty'), punch: 0.5, level: 0.7, which: LIGHT, tomLevel: 1.2, ...local('drums1', BEATS) } },
    { id: 'nebula1', type: 'nebula', n: 1, params: { reverb: 0.65, shimmer: 0.12, echo: 0.05 } },
    { id: 'comp1', type: 'comp', n: 1, params: { threshold: -16, ratio: 2, attack: 0.02, release: 0.15, gain: 6 } },
  ],
  channels: [
    { id: 'ch1', params: { level: 0.95, send: 0 } }, { id: 'ch2', params: { level: 0.9, send: 0.3 } }, { id: 'ch3', params: { level: 0.5, send: 0.3 } },
    { id: 'ch4', params: { level: 0.9, send: 0.3 } }, { id: 'ch5', params: { level: 0.9, send: 0 } }, { id: 'ch6', params: { level: 0.45, send: 0.06 } },
  ],
  wires: [['video1', 'repeat1'], ['repeat1', 'ch1'], ['strike1', 'delay1'], ['delay1', 'ch2'], ['blip1', 'puff1'], ['puff1', 'ch3'], ['poly1', 'ch4'], ['melody1', 'ch5'], ['drums1', 'ch6']],
  spaceFx: ['nebula1'], masterFx: ['comp1'],
  master: { volume: 0.8, tone: 0 }, panel: { key: 195.9977, tempo: BPM, swing: 0 },
};
// The song leads. Under it the rack stays well behind, and only steps forward where the film stands still
const band = (string, chords, bass, drums) => ({ 'strike1.level': string, 'poly1.level': chords, 'melody1.level': bass, 'drums1.level': drums });
const look = name => ({ 'video1.look': at(LOOKS, name) }), DANCING = 'everything burns, everyone dances';
const SCORE = [
  { at: 0, name: 'a string, before the storm', show: 'strike1', set: {}, turn: { 'puff1.cutoff': [0.45, 5] } },
  { at: FILM, name: 'last night I heard', show: 'video1', roll: { video1: STORM }, set: band(0.5, 0.5, 0.5, 0.45), turn: { 'blip1.level': [0.15, 6] } },
  { at: ALONE, name: 'the storm', show: 'strike1', halt: ['video1'], set: { 'drums1.on': 1, 'blip1.level': 0, ...band(0.7, 0.6, 0.7, 0.55) }, turn: {} },
  { at: TWO, name: 'red light', show: 'video1', roll: { video1: VERSE }, set: { ...look('red ink'), ...band(0.5, 0.45, 0.5, 0.45) }, turn: {} },
  { at: TWO + 1, name: 'string plucks tuning', show: 'video1', set: look('all colours'), turn: {} },
  { at: 20, name: 'apocalypse hum', show: 'video1', set: look('outlines'), turn: {} },
  { at: 23, name: 'snake eats its own tail', show: 'video1', set: look('all colours'), turn: {} },
  { at: STUCK, name: 'and ruing and ruing', show: 'video1', set: look('red ink'), turn: { 'video1.pixels': [0.4, 1.7] } },
  { at: WORLD, name: 'oh, this world', show: 'video1', set: { 'video1.pixels': 1, 'video1.trails': 0.2, ...look('all colours') }, turn: {} },
  { at: 34, name: 'thread by thread', show: 'video1', set: { 'drums1.on': 0 }, turn: {} },
  { at: 38, name: 'the strings play on', show: 'strike1', set: { 'drums1.on': 1, 'strike1.level': 0.6 }, turn: {} },
  { at: 39, name: 'the snake', show: 'video1', set: {}, turn: {} },
  { at: 40, name: 'the snake bites its tail', show: 'video1', set: { ...look('outlines'), 'strike1.level': 0.5 }, turn: {} },
  { at: 42, name: 'and it goes on dancing', show: 'video1', set: look('all colours'), turn: {} },
  { at: 44, name: 'what have we done', show: 'video1', set: {}, turn: { 'video1.trails': [0.55, 4] } },
  { at: AGAIN, name: DANCING, show: 'video1', set: { 'video1.trails': 0.3, ...band(0.5, 0.5, 0.5, 0.42), ...look('red ink') }, turn: {} },
  { at: AGAIN + 2, name: DANCING, show: 'video1', set: look('heat'), turn: {} },
  { at: AGAIN + 4, name: DANCING, show: 'video1', set: look('all colours'), turn: {} },
  { at: AGAIN + 6, name: DANCING, show: 'video1', set: look('heat'), turn: {} },
  { at: ASHES, name: 'ashes', show: 'strike1', halt: ['video1'], set: { 'drums1.on': 0, 'strike1.level': 0.85, 'poly1.level': 0.6 }, turn: { 'blip1.level': [0.4, 2], 'puff1.cutoff': [0.2, 4] } },
];
// the film stops on its last "ruing" and says it on every beat; the chorus comes in with its upbeat, a beat early
const CUTS = { [STUCK]: [RUING, RUING, RUING, RUING], [STUCK + 1]: [RUING, RUING, RUING, CHORUS], [AGAIN - 1]: [null, null, null, CHORUS] };
const page = bar => ({
  set: { 'drums1.which': bar >= STUCK && bar < WORLD ? ROLL : bar >= AGAIN && bar < ASHES ? DANCE : bar >= ALONE && bar < TWO ? STORMY : LIGHT, 'repeat1.chance': bar === STUCK + 1 ? 1 : 0 },
  cuts: CUTS[bar] && { video1: CUTS[bar] },
});
export default { title: 'Samiya', about: 'a storm, a snake and a fire: a song that writes its words across the rack', rack: RACK, score: SCORE, bars: BARS, page, notes: NOTES, beam: BEAM, ready: clipBringer('samiya.mp4', 'samiya') };
