// A career's catalogue (docs/career.md): which shop sells what, what it costs, what is given. Data and small sums only;
// main.js shows it in the module list, and the shops in the scenes (later) sell from it.
// Prices are in creature points (devices/creature.js KINDS). Tune them, never the creatures' rates: players have wallets.
import { KINDS } from '../../devices/creature.js';

// each place is a shop of the makers that belong there (makers.json says who makes what)
export const SHOPS = {
  campfire: ['rattle', 'saaz', 'tenger', 'levee', 'blackthorn'],
  balcony: ['pokko', 'depot'],
  beach: ['sundvakt', 'nightjar', 'kleinkram', 'platinchen'],
  orbit: ['vantis', 'institut', 'perigee'],
  foundry: ['grundwerk', 'entoto', 'deadshift', 'antistar'],
  coast: ['veloura', 'lumen', 'fosforo'],
};
// single things of other makers that somebody also has, on a table one walks up to (the picker at the night market, shops/market): same price, not on the stands
export const PICKED = { campfire: ['combine', 'split', 'scaler', 'tapper', 'follow', 'lfo'] };
// a journey to another place
export const TRAVEL = { light: 10 };
// and the one way that light can't pay for (travel.js): once in each mode, then it stays open there
export const HOUSE = { darkness: 15 };
// the first time a place's shop opens, one module there worth up to this many points in all is on the house (the player picks)
export const WELCOME = 50;
export const welcomes = type => !!PRICES[type] && Object.values(PRICES[type]).reduce((a, b) => a + b, 0) <= WELCOME;

// s = slime, l = light, w = warmth. The rush first (CAMPFIRE, slime only: that is all a career starts making),
// then mid modules, then instruments in mixed points, then the rare pieces.
const P = (s = 0, l = 0, w = 0) => Object.fromEntries([['slime', s], ['light', l], ['warmth', w]].filter(([, v]) => v));
export const PRICES = {
  // CAMPFIRE: Rattle & Son's cart, the Saaz Ghar traders, Tenger's wagon, Levee & Daughters' porch, Blackthorn's shed
  // (a lone DRONE feeds a SLIME about 4 points a minute: the first one in under a minute, four by about six)
  puff: P(3), sprout: P(6), chance: P(10), loom: P(40, 60, 40), tanpura: P(9), tabla: P(14), bansuri: P(20, 0, 6), sitar: P(40, 0, 25), band: P(60, 20, 40), khuur: P(50, 40, 30), pipes: P(60, 40, 40), delta: P(70, 50, 100), guitar: P(50, 20, 40), fiddle: P(50, 20, 30), banjo: P(50, 30, 20), upright: P(40, 20, 40), crowd: P(30, 10, 30), pinball: P(300, 200, 150),
  // CITY BALCONY: Pokko, Depot 44
  air: P(15), melody: P(40), drums: P(30, 15), arp: P(0, 50), chords: P(30, 60), glitch: P(60, 80), seq: P(20, 60), sampler: P(100, 0, 60), dub: P(80, 80, 40), marbles: P(0, 200, 100),
  // BEACH: Sundvakt, Nightjar Hi-Fi's sound system
  nebula: P(0, 0, 30), delay: P(0, 40), trem: P(0, 30), repeat: P(0, 90), ripples: P(0, 100, 220), riddim: P(60, 60, 120), ethio: P(40, 80, 160),
  // ORBIT: Vantis, Institut K
  lfo: P(0, 35), env: P(0, 0, 45), follow: P(0, 25, 25), pitch: P(0, 60), freeze: P(0, 70), zap: P(0, 80), drawpad: P(0, 120), tape: P(0, 150), cassette: P(0, 90), chatter: P(0, 110), space: P(50, 150, 80), singer: P(0, 130), video: P(300, 900, 300),
  // FOUNDRY: Grundwerk, Entoto Electric's bandstand, Dead Shift's closed hall
  drive: P(30), eq: P(40), comp: P(50), cross: P(60), industrial: P(160, 100, 60), captive: P(120, 0, 60), wreck: P(90, 60), tsalal: P(60, 90, 40), choir: P(90, 120, 60), swarm: P(80, 80, 60), robot: P(100, 60, 40), combine: P(15), split: P(15), scaler: P(15), tapper: P(15), world: P(15, 5), tinydrums: P(15, 10), tinytune: P(15, 10), tinyfx: P(15, 10), tinybass: P(15, 10), tinynoise: P(15, 10),
  // NEON COAST: Veloura, the Casa Lumen lounge, Fosforo's poster wall
  ants: P(60, 60, 160), roll: P(60, 40, 180), broken: P(120, 60, 120), phrase: P(20, 40, 40), ensemble: P(0, 0, 50), poly: P(0, 0, 150), strike: P(80, 0, 200), piano: P(0, 0, 350), pianos: P(150, 150, 500), house: P(80, 250), bass: P(40, 80), harmonizer: P(80, 60, 80), chicha: P(80, 120, 120), jar: P(0, 300, 600), orchestra: P(300, 400, 1200),
};
// what a career starts with, and what it is given on the way (creatures are never sold)
export const FIRST = ['blip', 'slime'];
// yours in every career, also one started before it existed: never sold, never in the owned list
// (food is for testing, while the studio is being built: take it out here and in faces.js GROUPS before a real release)
export const ALWAYS = ['disc', 'food', 'gamepad', 'midikeys', 'timer'];      // (timer: until there is a shop for Harz & Draht)
// what comes along with something bought, never sold by itself: { type: what it comes with }
export const WITH = { sugar: 'ants' };
export const GIFTS = [
  { type: 'fireflies', after: 2, why: 'it makes LIGHT, which pays for journeys' },
  { type: 'polyp', after: 4, why: 'it makes WARMTH' },
];

let makers = null;
export async function loadMakers() {
  if (makers) return makers;
  const m = await (await fetch(new URL('../../devices/makers/makers.json', import.meta.url))).json();
  return (makers = Object.fromEntries(Object.entries(m).filter(([, v]) => v?.devices)));
}
export const makersNow = () => makers ?? {};
// where a type is sold: { scene, maker, name } or null (makers must be loaded). `here` = the place one is at: if somebody there picked it up, that's the one (`picked`)
export function soldAt(type, here) {
  if (PICKED[here]?.includes(type)) { const maker = Object.keys(makers ?? {}).find(m => makers[m].devices.includes(type)); if (maker) return { scene: here, maker, name: makers[maker].name, picked: true }; }
  for (const [scene, list] of Object.entries(SHOPS)) for (const maker of list) if (makers?.[maker]?.devices.includes(type)) return { scene, maker, name: makers[maker].name };
  return null;
}
export const priceOf = type => PRICES[type] ?? null;
export const giftOf = type => GIFTS.find(g => g.type === type) ?? null;
// what is still missing to pay this, by kind ({} = enough)
export function missing(wallet, price) {
  return Object.fromEntries(Object.entries(price ?? {}).map(([k, v]) => [k, v - Math.floor(wallet[k] ?? 0)]).filter(([, v]) => v > 0));
}
// a price in words, short: "25 slime · 10 warmth"
export const say = price => Object.entries(price ?? {}).map(([k, v]) => `${v} ${KINDS[k]?.label ?? k}`).join(' · ');
// the one thing to try first, on the card a purchase ends with (knob labels as the panels show them)
export const TRY = {
  puff: 'turn CUTOFF slowly down while a drone plays, then raise SWEEP DEPTH',
  sprout: 'pick another TEXTURE 1, then turn MOTION up',
  tanpura: 'start the rack and let it play; turn JAWARI for more buzz',
  tabla: 'turn DENSITY up, then try another TAAL',
  bansuri: 'play it with the keyboard; MEEND slides between notes',
  sitar: 'play it with the keyboard; raise SYMPATHETIC to hear the strings answer',
  fiddle: 'plug a SEQUENCER into it, or turn TUNE to jig; then draw the bow yourself',
  banjo: 'plug CHORDS into it and it rolls, or set it to roll along with a FIDDLE',
  upright: 'hold one note with LINE on walking, or set it to play along with a FIDDLE',
  crowd: 'click the hat, then turn BEAT to hoedown',
  pipes: 'plug both sticks of a GAMEPAD into it, or press BY ITSELF under piper 1 and move the tune with a key',
  khuur: 'plug a LOOM into it, or press on its neck and slide; then turn BOWING to gallop',
  pinball: 'let it play itself, then take the flippers',
  air: 'plug it into a FILTER and sweep it',
  melody: 'play it with the keyboard, then turn GLIDE up',
  drums: 'start the rack, then turn PUNCH and PUMP',
  glitch: 'put it after a synth or a band, start the rack and hold the heart',
  chords: 'plug it into a POLY SYNTH and a BASS, then press the big keys',
  roll: 'plug it into a PIANO and start the rack; then turn DREAM up slowly',
  broken: 'start the rack beside a PIANO ROLL and press HOLD there: they go round together',
  ants: 'plug it into a POLY SYNTH or FELT PIANO, click a few crumbs onto the sand and let them find their round',
  loom: 'plug it into a POLY SYNTH or FELT PIANO, then press NEXT WEAVE',
  phrase: 'put it between a SEQUENCER and what it plays, a BANSURI above all, then turn JOINED and BREATH',
  chance: 'put it between a SEQUENCER and its LEAD, then turn CHANCE down',
  harmonizer: 'put headphones on, start the rack, press the microphone and sing. Then turn SOUND',
  choir: 'press on the window and drag: across is the note, up is the waver. Then turn VOICES',
  swarm: 'start the rack and wait: it builds up by itself. Then turn RING and RUN',
  tsalal: 'put it after a band or the DRUMS, start the rack and put out the light in a few houses',
  wreck: 'put it after a band or the DRUMS, start the rack and hold WRECK IT',
  tinydrums: 'start the rack, pick a sound and press some of the sixteen keys',
  tinytune: 'start the rack and drag up or down on a key; then stand it beside TINY DRUMS',
  tinyfx: 'stand it to the right of another TINY box, start the rack and hold the pads',
  tinybass: 'stand it beside TINY TUNE and start the rack: it goes along with the chords',
  tinynoise: 'start the rack and press the pads; REC writes them into the pattern',
  scaler: 'put it between a SEQUENCER and what it plays, then turn SCALE',
  tapper: 'tap along with a song you like, and your rack takes its tempo',
  world: 'get a few modules playing, press WALK IN and walk along with the curtain of light',
  split: 'put it behind a sound, then drag B, C and D to a few different effects',
  combine: 'plug a few DRONES into A, B, C and D, then its OUT into anything',
  trem: 'put it after a drone and turn LEFT / RIGHT up',
  arp: 'hold a chord on the keyboard, or plug CHORDS into it; it plays the notes one by one',
  seq: 'click a few steps on and start the rack',
  sampler: 'press sample to record a bar, then play it on the keyboard',
  marbles: 'start the rack and watch them fall; move a piece',
  nebula: 'raise DECAY, then add SHIMMER',
  delay: 'set ECHO TIME to the beat and raise REPEATS',
  repeat: 'start the rack and turn CHANCE up',
  ripples: 'drop a stone in the water and listen to it answer',
  lfo: 'drag OUT 1 onto any knob',
  env: 'drag OUT 1 onto a FILTER\'s CUTOFF',
  follow: 'drag OUT 1 onto any knob; it moves with how loud something is',
  pitch: 'set SEMITONES to 7 and lower MIX to half',
  freeze: 'press NEW MOMENT while something plays',
  zap: 'try every EFFECT 1, one after another',
  drawpad: 'drag OUT 1 onto a knob and draw on the pad',
  video: 'drop a video on it',
  drive: 'turn DRIVE up slowly',
  eq: 'take some BASS away from a busy sound',
  comp: 'lower THRESHOLD and raise RATIO on the drums',
  cross: 'plug a second sound into B and turn A / B',
  ensemble: 'put it after a drone: it gets wide',
  poly: 'play chords on the keyboard',
  strike: 'click the thing on its stage, then try another THING',
  piano: 'play it with the keyboard, then press PEDAL',
  pianos: 'plug CHORDS into it, start the rack and watch the hammers; then turn LID, or flip it to GRAND',
  house: 'start the rack and raise ENERGY',
  robot: 'plug a SEQUENCER into it, start the rack and hold WAIT for a bar',
  captive: 'press start, type something on the card and lean in',
  industrial: 'press start and let the pressure build, then hold CUT and let go again',
  guitar: 'plug CHORDS into it, then turn RIGHT HAND; or hold the mouse down and drag across the strings',
  delta: 'press start and let him cry, then press on a string and slide: near a good note the glass finds it',
  chicha: 'press start, then press on the neck of the guitar and slide along it: every fret fits the tune',
  chatter: 'press start, turn DISTANCE up, then press VOICES: how long until the ship answers?',
  space: 'press start, then hold the mouse on the window and move it: that is the melody',
  ethio: 'press start, then run the mouse along the vibraphone: every bar fits the tune',
  riddim: 'press start, then click the speaker boxes to take players out and bring them back',
  dub: 'hold talk, say a few words and let go: it does the rest',
  band: 'put headphones on, press MIC and hold a long low note',
  cassette: 'pick a tape, press PLAY, then hold the reel and turn it',
  tape: 'hold REC and say something, then turn the disc by hand',
  singer: 'type your name on the paper and press SPEAK',
  bass: 'stroke the velvet, then raise SQUELCH',
  jar: 'open it to see what is inside',
  orchestra: 'move the mouse over the players',
  disc: 'plug it into a creature, start the rack and leave it: it plays its tracks one after another',
};

// The will (docs/career.md, The will): a new career begins with a letter from someone who left you their workshop.
// Three blanks in it are the player's choices, kept in the career's 'homebrew.studio.origin' and applied once by main.js.
// heirloom: one module, however dear; it isn't a purchase, but it counts as one for GIFTS (so FIREFLIES come after the first present)
export const HEIRLOOMS = [
  { type: 'pinball', what: 'pinball table', why: 'from a bar that closed years ago. It still keeps score' },
  { type: 'orchestra', what: 'orchestra', why: 'all of them, small enough to sit on a shelf. Be kind to the violas' },
  { type: 'piano', what: 'felt piano', why: 'the little upright everyone learned on, felt and all' },
  { type: 'video', what: 'projector', why: 'and the films nobody else has seen' },
  { type: 'sitar', what: 'sitar', why: 'strung again every winter, whether it needed it or not' },
  { type: 'ants', what: 'ant farm', why: 'most people only see ants. Look at what they carry home, and keep it' },
];
// knack: for the whole career. double = a kind of point that comes twice as fast; free journeys for the infomorph
export const KNACKS = [
  { id: 'slime', what: 'slime', says: 'SLIME comes twice as fast', double: 'slime', creature: 'slime' },
  { id: 'light', what: 'fireflies', says: 'LIGHT comes twice as fast', double: 'light', creature: 'fireflies' },
  { id: 'warmth', what: 'warm sounds', says: 'WARMTH comes twice as fast', double: 'warmth', creature: 'polyp' },
  { id: 'infomorph', what: 'travelling as an infomorph', says: 'journeys cost nothing: you go as a mind, not a body', free: true },
];
export const knackOf = origin => KNACKS.find(k => k.id === origin?.knack) ?? null;
