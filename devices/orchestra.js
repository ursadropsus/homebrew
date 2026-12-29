// ORCHESTRA: sections of players on a stage, a hall around them, and a conductor. Every section is a small instrument of its own with its own
// NOTES and OUT sockets: to the studio it is `orchestra1:high` (see `parts` in studio.js). A section whose OUT is plugged in somewhere leaves
// the hall and the main OUT. Needs the 'hb-players' worklet. New sections go at the END of SECTIONS: the param `keys` stores their place.
import { Device } from '../kit/device.js';
import { fmt } from '../kit/params.js';
import { SCALES, keyOf } from './melody.js';
import { PLUGIN_NAMES, PluginSlot } from './plugins.js';
import { record } from '../kit/recordings.js';

// low, high: what they can play (Hz); seat: [where they sit, how wide] -1..1; peaks: what the wood does [Hz, narrow, dB]; vibrato: [times a second, cents];
// ring: how long a plucked string sounds (s at 220 Hz); one: its recordings are of a single player; taped: how loud its recordings are
export const INSTRUMENTS = {
  violin: { low: 196, high: 3600, seat: [-0.5, 0.36], floor: 170, tone: 3300, vibrato: [5.9, 17], gain: 0.9, pluck: 1.5, ring: 0.55, rasp: 1, peaks: [[280, 4, 4], [460, 5, 5], [560, 5, 3], [1100, 1.4, -4], [2700, 1.1, 5]] },
  viola: { low: 130.8, high: 1400, seat: [-0.08, 0.16], floor: 115, tone: 2600, vibrato: [5.5, 17], gain: 0.95, pluck: 1.5, ring: 0.7, rasp: 0.9, peaks: [[225, 4, 4], [360, 5, 4], [620, 4, 3], [1100, 1.4, -2], [2000, 1.1, 5]] },
  cello: { low: 65.4, high: 1050, seat: [0.4, 0.22], floor: 56, tone: 2000, vibrato: [5.2, 16], gain: 1, pluck: 1.5, ring: 1.1, rasp: 0.8, peaks: [[102, 4, 3], [185, 4, 4], [260, 4, 3], [600, 1.4, -3], [1400, 1, 5]] },
  bass: { low: 30.8, high: 400, seat: [0.72, 0.16], floor: 28, tone: 1100, vibrato: [4.8, 10], gain: 0.9, one: true, pluck: 1.7, ring: 1.5, rasp: 0.7, peaks: [[62, 3, 3], [105, 3, 4], [400, 1.4, -2], [900, 1.1, 4]] },
};
// ---------- what is struck: modes = [times the pitch, loudness, seconds it fades (T60), seconds it takes to come up] ----------
// fixed: it has its own pitch; ref: the pitch its times are for; tone: how hard its sticks are (Hz); noise: [loudness, seconds, from Hz, to Hz]; rolls: hits a second
const metal = (n, top, low, high, rise, seed) => { const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647; return Array.from({ length: n }, (_, i) => { const r = 1 + (top - 1) * ((i + dice() * 0.8) / n) ** 1.5; return [r, (0.5 + dice()) / r ** 0.35, low + (high - low) * (i / n) ** 0.6, rise(i / n)]; }); };
const plain = { floor: 25, peaks: [] };
Object.assign(INSTRUMENTS, {
  timpani: { low: 65, high: 270, seat: [0.32, 0.1], gain: 1.05, tone: 420, ref: 110, rolls: 13, noise: [0.5, 0.06, 60, 900], modes: [[0.85, 0.55, 0.3], [1, 1, 2.6], [1.5, 0.62, 1.9], [1.99, 0.42, 1.4], [2.44, 0.25, 1], [2.89, 0.17, 0.8]], ...plain },
  bells: { low: 255, high: 710, seat: [-0.25, 0.12], gain: 0.52, tone: 2600, ref: 440, rolls: 9, modes: [[0.62, 0.1, 6], [1.21, 0.3, 5.5], [2, 1, 5], [2.99, 0.8, 4], [4.17, 0.55, 2.8], [5.56, 0.35, 1.9], [7.14, 0.2, 1.2]], ...plain },
  bassdrum: { fixed: 43, seat: [0.5, 0.1], gain: 1.5, tone: 190, rolls: 12, noise: [0.7, 0.05, 40, 500], modes: [[1, 1, 1.3], [1.59, 0.6, 0.8], [2.14, 0.45, 0.55], [2.65, 0.3, 0.45], [3.16, 0.2, 0.35], [4.2, 0.12, 0.25]], ...plain },
  cymbals: { fixed: 310, seat: [0.42, 0.35], gain: 0.18, tone: 5200, rolls: 15, noise: [2.2, 1.5, 3500, 9500], modes: metal(64, 34, 3.6, 1.6, u => 0.002 + 0.02 * u, 11), ...plain },
  gong: { fixed: 66, seat: [0.6, 0.3], gain: 0.23, tone: 1200, rolls: 11, modes: metal(60, 42, 13, 3.5, u => 0.012 + 0.5 * u ** 0.7, 77), ...plain },
  harp: { low: 32, high: 3200, seat: [-0.72, 0.1], harp: 0.8, floor: 30, tone: 4000, vibrato: [5, 0], gain: 1, pluck: 2, ring: 4, rasp: 0, rolls: 11, peaks: [[190, 2, 3], [420, 2, 2], [2400, 1, -3]] },
  celesta: { low: 255, high: 4300, seat: [-0.6, 0.08], gain: 1.1, tone: 2600, ref: 523, rolls: 11, noise: [0.12, 0.012, 300, 2500], modes: [[1, 1, 2.2], [2.01, 0.1, 1.2], [3.98, 0.16, 0.5], [9.9, 0.07, 0.15]], ...plain },
  glockenspiel: { low: 780, high: 4300, seat: [-0.45, 0.08], gain: 0.7, tone: 7000, ref: 1568, rolls: 12, modes: [[1, 1, 3.2], [2.756, 0.42, 1.2], [5.404, 0.3, 0.5], [8.933, 0.12, 0.2]], ...plain },
});
// brass: lips instead of a bow. Loud notes are much brighter, and every note opens up as it starts
Object.assign(INSTRUMENTS, {
  horn: { low: 61, high: 700, seat: [-0.22, 0.14], floor: 55, tone: 820, vibrato: [4.8, 5], gain: 0.95, peaks: [[340, 1.4, 5], [750, 1.6, 3], [1900, 1.2, -5]] },
  trumpet: { low: 164, high: 1200, seat: [0.02, 0.12], floor: 150, tone: 2100, vibrato: [5.4, 8], gain: 0.62, peaks: [[480, 1.4, 2], [1250, 1.3, 6], [2400, 1.5, 4]] },
  trombone: { low: 55, high: 520, seat: [0.2, 0.12], floor: 50, tone: 1250, vibrato: [4.8, 6], gain: 0.8, peaks: [[280, 1.5, 3], [560, 1.4, 4], [1400, 1.3, 2]] },
  tuba: { low: 32, high: 260, seat: [0.36, 0.06], floor: 28, tone: 520, vibrato: [4.5, 4], gain: 1.05, peaks: [[120, 1.4, 4], [260, 1.4, 3], [900, 1.2, -4]] },
});
for (const n of ['horn', 'trumpet', 'trombone', 'tuba']) Object.assign(INSTRUMENTS[n], { brass: true, one: true, rasp: 0.25, pluck: 1, ring: 0.5 });
for (const [n, v] of Object.entries({ violin: 1.65, viola: 1.65, cello: 1.9, bass: 2, horn: 1.8, trumpet: 1.7, trombone: 2, tuba: 2.1, timpani: 1.7, bassdrum: 1.3, cymbals: 4.2, gong: 3, harp: 1.4, glockenspiel: 1.2 })) INSTRUMENTS[n].taped = v;
// woodwinds. wave: how a made one sounds: 0 bright and full, 3 hollow, 4 nearly pure; rasp: breath
Object.assign(INSTRUMENTS, {
  flute: { low: 261, high: 2100, seat: [-0.2, 0.08], floor: 220, tone: 3400, vibrato: [5.2, 12], gain: 0.72, wave: 4, rasp: 1.5, peaks: [], taped: 1.7 },
  oboe: { low: 233, high: 1400, seat: [-0.06, 0.06], floor: 200, tone: 2600, vibrato: [5.5, 11], gain: 0.62, rasp: 0.3, peaks: [[420, 1, -6], [1080, 1.8, 8], [2900, 2, 5]], taped: 1.45 },
  clarinet: { low: 146, high: 1480, seat: [0.08, 0.06], floor: 130, tone: 1700, vibrato: [5, 2], gain: 0.78, wave: 3, rasp: 0.3, peaks: [[1500, 1.3, 3], [3200, 1.6, 2]], taped: 1.7 },
  bassoon: { low: 58, high: 620, seat: [0.22, 0.06], floor: 52, tone: 1100, vibrato: [5, 8], gain: 0.8, rasp: 0.3, peaks: [[230, 1, -3], [480, 2, 8], [1200, 2, 4]], taped: 1.8 },
});
for (const n of ['flute', 'oboe', 'clarinet', 'bassoon']) Object.assign(INSTRUMENTS[n], { blown: true, one: true, pluck: 1, ring: 0.5 });
const NAMES = Object.keys(INSTRUMENTS);
const RECORDED = ['violin', 'viola', 'cello', 'bass', 'horn', 'trumpet', 'trombone', 'tuba', 'flute', 'oboe', 'clarinet', 'bassoon', 'harp', 'glockenspiel', 'timpani', 'bassdrum', 'cymbals', 'gong'];
// what the made players can play on instead of their own instrument (KINDS and STUFF in players.js)
export const MADE_OF = ['natural', 'voices', 'glass', 'organ', 'synth'], STRUCK_OF = ['natural', 'wood', 'glass', 'electric'];
// The same seven knobs mean a little different things for `struck` sections: PLAYERS picks who plays (of, or everyone by pitch), VIBRATO is how long it rings.
// who: who plays a note, from its pitch · everyone: how the section joins in when all play together
export const SECTIONS = {
  high: { label: 'high strings', of: ['violin', 'viola'], players: 12, oct: 1, who: hz => (hz >= 196 ? 'violin' : 'viola') },
  low: { label: 'low strings', of: ['cello', 'bass'], players: 10, oct: -1, who: hz => (hz >= 82 ? 'cello' : 'bass'), lowest: true },
  perc: { label: 'percussion', struck: true, of: ['timpani', 'bells', 'bassdrum', 'cymbals', 'gong'], names: ['timpani', 'tubular bells', 'bass drum', 'cymbals', 'gong', 'by pitch'], players: 5, oct: -1, lowest: true, late: true,
    ways: ['ringing', 'short', 'double', 'roll'], who: hz => (hz < 50 ? 'gong' : hz < 80 ? 'bassdrum' : hz < 258 ? 'timpani' : hz < 1000 ? 'bells' : 'cymbals') },
  harp: { label: 'harp and keys', struck: true, of: ['harp', 'celesta', 'glockenspiel'], names: ['harp', 'celesta', 'glockenspiel', 'by pitch'], players: 0, oct: 1, late: true,
    ways: ['ringing', 'short', 'sweep', 'trembling'], who: hz => (hz < 520 ? 'harp' : hz < 1400 ? 'celesta' : 'glockenspiel') },
  brass: { label: 'brass', of: ['horn', 'trumpet', 'trombone', 'tuba'], players: 8, oct: 0, late: true, ways: ['long', 'short', 'muted', 'swelling'],
    who: hz => (hz < 82 ? 'tuba' : hz < 155 ? 'trombone' : hz < 390 ? 'horn' : 'trumpet') },
  wood: { label: 'woodwinds', of: ['flute', 'oboe', 'clarinet', 'bassoon'], players: 8, oct: 1, late: true, ways: ['long', 'short', 'trilling', 'swelling'],
    who: hz => (hz < 155 ? 'bassoon' : hz < 320 ? 'clarinet' : hz < 600 ? 'oboe' : 'flute') },
};
export const WAYS = ['long', 'short', 'plucked', 'trembling'];      // grows at the END
// what a way means for the worklet: [how it's played (0 long, 1 short, 2 plucked, 3 trembling), which recordings, more]
const MEANS = { long: [0, 'long'], short: [1, 'short'], plucked: [2, 'pluck'], trembling: [3, 'tremble'], muted: [0, 'mute', { mute: true }], swelling: [0, 'long', { grow: true }], trilling: [0, 'long', { trill: 1.1225 }] };
export const SLOTS = [1, 2], DESK = [...Object.keys(SECTIONS), 'all'];      // the strips of the mixing desk; `all` is the whole orchestra
const strip = (k, label) => SLOTS.flatMap(i => [
  { id: `${k}Fx${i}`, label: `${label} plug-in ${i}`, options: PLUGIN_NAMES, default: 0, mod: false },
  { id: `${k}Amt${i}`, label: `${label} plug-in ${i} amount`, min: 0, max: 1, default: 0.5, fmt: fmt.pct },
  { id: `${k}Set${i}`, label: `${label} plug-in ${i} shape`, min: 0, max: 1, default: 0.5, fmt: fmt.pct }]);
const size = v => (Math.abs(v) < 0.02 ? 'as they are' : (v < -0.6 ? 'tiny' : v < 0 ? 'small' : v > 0.6 ? 'giant' : 'big') + ' · ' + (v > 0 ? '+' : '') + fmt.pct(v));
// ---------- playing on the stage: on the beat, and players who are locked in ----------
export const BEATS = { free: 0, '1/16': 1, '1/8': 2, '1/4': 4 }, ROUNDS = { beat: 4, '2 beats': 8, bar: 16, '2 bars': 32, hold: 0 }, CROWD = 6;      // in 16th notes; CROWD: at most so many locked in per section (40 in all was the edge of what the audio thread can do)
// what is struck: the octave it plays in when it's clicked, where on it which note is, how wide it is
export const CLICKS = { timpani: { up: -1, steps: [0, 3], wide: 70 }, bells: { up: 1, wide: 46 }, harp: { up: 0, wide: 64 }, celesta: { up: 2, wide: 54 }, glockenspiel: { up: 3, wide: 54 } };
// the five notes of a scale that go together in any mixture (of the blues all but the blue note; the Locrian has no true fifth)
const five = s => (!s || s.length < 6 ? null : s.length === 6 && s.includes(3) ? [0, 1, 2, 4, 5] : s.includes(3) && s.includes(5) && s.includes(6) ? [0, 2, 3, 5, 6] : s.includes(3) ? [0, 2, 3, 4, 6] : [0, 1, 2, 4, 5]);
const PARTS = Object.keys(SECTIONS), octave = v => (v > 0 ? '+' : '') + v;

// ---------- templates: whole orchestras to start from ----------
// each: for every section; bowed: strings and brass; struck: percussion and keys; the rest by its own name. What isn't named goes back to how a new module has it.
export const TEMPLATES = {
  'concert hall': {},
  'chamber group': { hall: 0.28, bowed: { Players: 2, Loose: 0.42 } },
  'film score': { hall: 0.62, each: { Size: 0.2, Slow: 0.1 }, bowed: { Players: 12, Tone: 0.55 }, lowSize: 0.55, percSize: 0.6, percPlayers: 5, lowLevel: 0.82, allFx1: 'squeeze', allAmt1: 0.45, allSet1: 0.35 },
  'slow clouds': { hall: 0.8, each: { Slow: 0.6, Loose: 0.68, Bow: 0.2 }, struck: { Slow: 0.5, Vib: 0.9 }, highFx1: 'shimmer', highAmt1: 0.5, highSet1: 0.5, allFx1: 'cathedral', allAmt1: 0.4 },
  giants: { hall: 0.75, each: { Size: 1, Tone: 0.42, Loose: 0.6 }, lowFx1: 'drive', lowAmt1: 0.3, lowSet1: 0.3, brassFx1: 'harmony', brassAmt1: 0.4, brassSet1: 0 },
  'toy box': { hall: 0.12, each: { Size: -0.9, Tone: 0.62 }, bowed: { Players: 1 }, highHow: 2, lowHow: 2, brassHow: 1, woodHow: 1, struck: { Vib: 0.35 }, allFx1: 'old tape', allAmt1: 0.4, allSet1: 0.3 },
  glass: { hall: 0.7, each: { Made: 2, Real: 0 }, bowed: { Slow: 0.25 }, highFx1: 'echo', highAmt1: 0.35, highSet1: 0.5, harpFx1: 'echo', harpAmt1: 0.45, harpSet1: 0.5 },
  choir: { hall: 0.75, bowed: { Made: 1, Real: 0.25, Slow: 0.22, Players: 12 }, allFx1: 'cathedral', allAmt1: 0.3 },
  'old record': { hall: 0.25, bowed: { Players: 5, Vib: 0.8 }, allFx1: 'old tape', allAmt1: 0.9, allSet1: 0.65, allFx2: 'radio', allAmt2: 0.5, allSet2: 0.3 },
  'machine orchestra': { hall: 0.3, bowed: { Made: 4, Real: 0.12, Vib: 0.15 }, struck: { Made: 3, Real: 0 }, highFx1: 'pulse', highAmt1: 0.9, highSet1: 0.7, highFx2: 'chorus', lowFx1: 'drive', lowAmt1: 0.5, lowSet1: 0.35, harpFx1: 'echo', harpAmt1: 0.4 },
  'broken radio': { hall: 0.35, highFx1: 'bitcrush', highAmt1: 0.8, highSet1: 0.6, lowFx1: 'tremolo', lowAmt1: 0.7, lowSet1: 0.75, brassFx1: 'ring mod', brassAmt1: 0.6, brassSet1: 0.2, harpFx1: 'bitcrush', harpAmt1: 0.6, harpSet1: 0.75, allFx1: 'radio', allAmt1: 0.75, allSet1: 0.45 },
  'lost and drunk': { hall: 0.35, each: { Loose: 0.93 }, bowed: { Vib: 0.95 } },
  'metal storm': { hall: 0.5, each: { Size: 0.4, Bow: 0.85 }, highHow: 3, woodHow: 2, highFx1: 'resonator', highAmt1: 0.8, highSet1: 0.85, lowFx1: 'harmony', lowAmt1: 0.6, lowSet1: 0, lowFx2: 'drive', lowAmt2: 0.5, brassFx1: 'drive', brassAmt1: 0.6, brassSet1: 0.6, percFx1: 'squeeze', percAmt1: 0.7 },
  underwater: { hall: 0.7, each: { Slow: 0.3, Tone: 0.35, Loose: 0.65 }, allFx1: 'filter', allAmt1: 0.92, allSet1: 0.45, allFx2: 'chorus', allAmt2: 0.7, allSet2: 0.75 },
};
// all settings a template decides about: { id: value }. Who joins in, the keyboard, scale, conductor and the whole level stay yours
export function template(name, p) {
  const t = TEMPLATES[name], want = {};
  for (const id in p) if (!/Join$/.test(id) && !['pitch', 'keys', 'scale', 'conduct', 'level', 'beat', 'round', 'hover'].includes(id)) want[id] = Orchestra.fresh[id] ?? p[id].default;
  for (const k of PARTS) for (const group of [t.each, SECTIONS[k].struck ? t.struck : t.bowed]) for (const id in group ?? {}) want[k + id] = group[id];
  for (const id in t) if (id in want) want[id] = typeof t[id] === 'string' ? PLUGIN_NAMES.indexOf(t[id]) : t[id];
  return want;
}

// one section: takes notes like any instrument
class Section extends Device {
  many = true;                   // every note has players of its own (MARBLES asks)
  constructor(host, p, name, id) {
    super(host, p);
    Object.assign(this, { id, name, q: SECTIONS[name], held: [], notes: [] });      // notes: for the picture, { ins, hz, how, t, end }
    this.node = this.track(new AudioWorkletNode(this.ac, 'hb-players', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { instruments: Object.entries(INSTRUMENTS).map(([name, q]) => ({ name, ...q })) } }));
    this.node.port.onmessage = () => console.warn('ORCHESTRA: the sound broke and was reset');
    this.lvl = this.gain(0);
    this.home = this.gain(1);                                    // to the hall and the main OUT, unless it's plugged in somewhere
    // the desk: two plug-ins, left to right, how loud
    const into = SLOTS.map(() => this.gain(1)), last = this.gain(1); this.pan = this.ac.createStereoPanner();
    this.node.connect(into[0]);
    this.slots = SLOTS.map((_, i) => new PluginSlot(host, into[i], into[i + 1] ?? last));
    last.connect(this.pan).connect(this.lvl).connect(this.home);
    this.unsubs.push(() => { for (const s of this.slots) s.use('none', 0, 0); last.disconnect(); this.pan.disconnect(); });
    this.meter = this.ac.createAnalyser(); this.meter.fftSize = 512; this.lvl.connect(this.meter);
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.ins.notes = { kind: 'note', node: this };
    this.hand = null;                                            // who is played by hand on the stage, { who, seat }: they play that note, whatever the knob says
    this.watch([p.level, p.vib, p.tone, p.conduct, p.pitch, p.real, p.size, p.slow, p.loose, p.pan, ...SLOTS.flatMap(i => [p['fx' + i], p['amt' + i], p['set' + i]])]);
  }
  apply() {
    const { p } = this, set = this.node.parameters;
    this.to(this.lvl.gain, p.level.value ** 2 * 1.5, 0.04);
    this.to(set.get('dyn'), p.conduct.value, 0.03); this.to(set.get('vib'), p.vib.value, 0.03); this.to(set.get('tone'), p.tone.value, 0.03);
    this.to(set.get('bend'), p.pitch.value, 0.02);
    for (const k of ['real', 'size', 'slow', 'loose']) this.to(set.get(k), p[k].value, 0.03);
    this.to(this.pan.pan, p.pan.value, 0.04);
    SLOTS.forEach((i, at) => this.slots[at].use(p['fx' + i].option, p['amt' + i].value, p['set' + i].value));
    if (p.real.value > 0.02 && !this.loading) this.load();
  }
  // the recordings come one after the other; until one is there its players play by themselves
  async load() { this.loading = 'on its way'; for (const n of this.q.of) if (RECORDED.includes(n)) { await record(this.ac, n, this.node.port); if (this.gone) return; } this.loading = 'here'; }
  tick(now) { for (const s of this.slots) s.control(now); }
  dispose() { this.gone = true; super.dispose(); }
  // notes nobody here can play move by octaves until somebody can
  fit(hz, of = this.q.of) { const low = Math.min(...of.map(n => INSTRUMENTS[n].low ?? 0)), high = Math.max(...of.map(n => INSTRUMENTS[n].high ?? 1e5)); while (hz < low * 0.98) hz *= 2; while (hz > high * 1.02) hz /= 2; return hz; }
  // by: one player on the stage, { who, seat }
  noteOn(id, hz, at = 0, loud = 1, by = id === 'click' ? this.hand : null) {
    if (!this.host.running) return false;
    const { p } = this, t = Math.max(at, this.ac.currentTime + 0.003), how = p.how.value;
    if (this.q.struck) return this.strike(id, hz, t, how, loud, by);
    const one = by?.who, f = this.fit(hz, one ? [one] : undefined), who = one || this.q.who(f), [play, take, more] = MEANS[(this.q.ways ?? WAYS)[how]];
    if (this.held.some(h => h.id === id)) this.noteOff(id, t);
    this.held.push({ id, hz });
    // several notes: the players share them out
    const n = Math.max(Math.min(by ? 1 : 2, p.players.value), Math.ceil(p.players.value / this.held.length));
    this.node.port.postMessage({ on: id, at: t, hz: f, ins: NAMES.indexOf(who), how: play, take, n, loud: 0.15 + 0.85 * loud ** 1.4, bow: p.bow.value, kind: p.made.value, keep: !!by, ...more, ...(more?.trill && { trill: this.above(f) }) });
    this.notes.push({ id, ins: who, seat: by?.seat, hz: f, how: play, loud, t, end: play === 1 ? t + 0.18 : play === 2 ? t + 0.25 : Infinity });
    if (this.notes.length > 40) this.notes.shift();
    this.host.noted?.(this.id, true, t);
    return true;
  }
  strike(id, hz, t, how, loud, by) {
    const { p, q } = this, who = by?.who || (q.of[p.players.value] ?? q.who(hz)), f = this.fit(hz, [who]), ROLL = 3;
    if (this.held.some(h => h.id === id)) this.noteOff(id, t);
    this.held.push({ id, hz });
    const hit = (at, hz, loud, how) => {
      this.node.port.postMessage({ on: id, at, hz, ins: NAMES.indexOf(who), how, n: 1, loud: 0.15 + 0.85 * loud ** 1.4, bow: p.bow.value, ring: p.vib.value, take: 'hit', kind: p.made.value });
      this.notes.push({ id, ins: who, hz, how, loud, t: at, end: how === ROLL ? Infinity : at + 0.22 });
    };
    if (how === 2 && q.ways[2] === 'double') { hit(t, f, loud * 0.45, 0); hit(t + 0.045, f, loud, 0); }
    else if (how === 2) this.run(f).forEach((hz, i) => hit(t + i * 0.055, hz, loud * (0.75 + 0.03 * i), 0));
    else hit(t, f, loud, how);
    if (this.notes.length > 40) this.notes.splice(0, this.notes.length - 40);
    this.host.noted?.(this.id, true, t);
    return true;
  }
  // how much higher the next note of the scale is: what a trill goes to
  above(hz) {
    const s = SCALES[this.p.scale.option]; if (!s) return 1.1225;
    const K = keyOf(this.host.home(), this.p); let d = -6 * s.length; while (d < 9 * s.length && K.degreeHz(d) < hz * 0.99) d++;
    return Math.min(1.2, K.degreeHz(d + 1) / K.degreeHz(d));
  }
  // eight notes up the scale
  run(hz) {
    const s = SCALES[this.p.scale.option];
    if (!s) return [0, 2, 4, 7, 9, 12, 14, 16].map(n => hz * 2 ** (n / 12));
    const K = keyOf(this.host.home(), this.p); let d = -6 * s.length; while (d < 9 * s.length && K.degreeHz(d) < hz * 0.99) d++;
    return Array.from({ length: 8 }, (_, i) => hz * K.degreeHz(d + i) / K.degreeHz(d)).filter(x => x < 4300);
  }
  noteOff(id, at = 0) {
    if (!this.held.some(h => h.id === id)) return;
    const t = Math.max(at, this.ac.currentTime);
    this.held = this.held.filter(h => h.id !== id);
    this.node.port.postMessage({ off: id, at: t });
    for (const q of this.notes) if (q.id === id && q.end === Infinity) q.end = t;
    if (!this.held.length) this.host.noted?.(this.id, false, t);
  }
  allNotesOff() {
    if (this.held.length) this.host.noted?.(this.id, false, this.ac.currentTime);
    this.held = []; this.notes = [];
    this.node.port.postMessage({ still: 1 });
  }
  // do notes end by themselves now? (1: yes, 2: yes, but it takes a while)
  get brief() { const how = this.p.how.value; return this.q.struck ? (how === 3 ? 0 : how === 2 && this.q.ways[2] !== 'double' ? 2 : 1) : MEANS[(this.q.ways ?? WAYS)[how]][0] % 3 ? 1 : 0; }
  vibrato() {}
  leave(out) { this.to(this.home.gain, out ? 0 : 1, 0.015); }
}

export class Orchestra extends Device {
  static type = 'orchestra';
  static family = 'instrument';
  static parts = SECTIONS;
  // how a new one starts, where that isn't the default (defaults must leave older racks as they were)
  static fresh = Object.fromEntries([['round', Object.keys(ROUNDS).indexOf('hold')], ...PARTS.flatMap(k => [[k + 'Real', 0.8], ...(SECTIONS[k].late ? [[k + 'Join', 1]] : [])])]);
  static params() {
    return [
      { id: 'conduct', label: 'conductor', min: 0, max: 1, default: 0.6, fmt: v => ['very soft', 'soft', 'medium', 'loud', 'very loud'][Math.min(4, Math.floor(v * 5))] + ' · ' + fmt.pct(v) },
      { id: 'hall', label: 'hall', min: 0, max: 1, default: 0.45, fmt: fmt.pct },
      { id: 'scale', label: 'scale', options: Object.keys(SCALES), default: 4 },
      { id: 'level', label: 'level', min: 0, max: 1, default: 0.7, fmt: fmt.pct },
      { id: 'keys', label: 'keyboard plays', options: ['everyone', ...PARTS.map(k => SECTIONS[k].label)], default: 0, mod: false },
      { id: 'beat', label: 'hand plays on', options: Object.keys(BEATS), default: 2, mod: false },
      { id: 'hover', label: 'moving over the players plays them', options: ['off', 'on'], default: 1, mod: false },
      { id: 'round', label: 'a click: holds the note, or it comes back every', options: Object.keys(ROUNDS), default: 2, mod: false },
      ...strip('all', 'orchestra'),
      // everything that sounds glides along, held notes too: for the pitch wheel of a keyboard
      { id: 'pitch', label: 'pitch', min: -12, max: 12, bipolar: true, default: 0, fmt: v => (Math.abs(v) < 0.05 ? 'as played' : (v > 0 ? '+' : '') + v.toFixed(1) + ' half-tones') },
      ...PARTS.flatMap(k => { const { label, players, oct, struck, names, ways, late } = SECTIONS[k]; return [
        { id: k + 'How', label: `${label} how`, options: ways ?? WAYS, mod: true, default: 0 },
        struck ? { id: k + 'Players', label: `${label} who`, options: names, mod: true, default: players } : { id: k + 'Players', label: `${label} players`, min: 1, max: 12, step: 1, mod: true, default: players, fmt: v => (v === 1 ? 'solo' : v + ' players') },
        { id: k + 'Bow', label: `${label} ${struck ? 'touch' : 'bow'}`, min: 0, max: 1, default: 0.5, fmt: v => (v < 0.35 ? 'soft' : v > 0.65 ? 'hard' : 'medium') + ' · ' + fmt.pct(v) },
        { id: k + 'Vib', label: `${label} ${struck ? 'ring' : 'vibrato'}`, min: 0, max: 1, default: 0.5, fmt: fmt.pct },
        { id: k + 'Tone', label: `${label} brightness`, min: 0, max: 1, default: 0.5, fmt: fmt.pct },
        { id: k + 'Oct', label: `${label} octave`, min: -2, max: 3, step: 1, mod: true, bipolar: true, default: oct, fmt: octave },
        { id: k + 'Level', label: `${label} level`, min: 0, max: 1, default: 0.75, fmt: fmt.pct },
        // sections that came later are out by default, so that older racks sound as they did (a new module has them in: FRESH in studio.js)
        { id: k + 'Join', label: `${label} with everyone`, options: ['off', 'on'], default: late ? 0 : 1 },
        // what came later starts where nothing changes: an older rack has no recordings in it (a new module does: FRESH)
        { id: k + 'Real', label: `${label} made / recorded`, min: 0, max: 1, default: 0, fmt: v => (v < 0.02 ? 'all made here' : v > 0.98 ? 'all recorded' : fmt.pct(v) + ' recorded') },
        { id: k + 'Made', label: `${label} made of`, options: struck ? STRUCK_OF : MADE_OF, mod: true, default: 0 },
        { id: k + 'Size', label: `${label} size`, min: -1, max: 1, bipolar: true, default: 0, fmt: size },
        { id: k + 'Slow', label: `${label} slowness`, min: 0, max: 1, default: 0, fmt: v => (v < 0.02 ? 'at once' : (v * v * 6).toFixed(1) + ' s') },
        { id: k + 'Loose', label: `${label} looseness`, min: 0, max: 1, default: 0.5, fmt: v => (v < 0.2 ? 'like one' : v < 0.65 ? 'together' : v < 0.85 ? 'loose' : 'all over the place') + ' · ' + fmt.pct(v) },
        { id: k + 'Pan', label: `${label} left / right`, min: -1, max: 1, bipolar: true, default: 0, fmt: v => (Math.abs(v) < 0.02 ? 'middle' : (v < 0 ? 'left ' : 'right ') + fmt.pct(Math.abs(v))) },
        ...strip(k, label),
      ]; }),
    ];
  }
  // a section's own settings, by their short names
  static partParams(p, k) { const own = {}; for (const id in p) if (id.startsWith(k) && /^[A-Z]/.test(id.slice(k.length))) own[id[k.length].toLowerCase() + id.slice(k.length + 1)] = p[id]; return { ...own, scale: p.scale, conduct: p.conduct, pitch: p.pitch }; }
  // which part the keyboard plays: its name, or null = everyone
  static picked(p) { return PARTS[p.keys.base - 1] ?? null; }
  constructor(host, p, opts) {
    super(host, p, opts);
    this.many = true;
    this.opts = opts; this.lines = new Map(); this.steps = []; this.timers = new Set(); this.count = 0;
    this.stage = this.gain(1); this.dry = this.gain(1); this.wet = this.gain(0); this.lvl = this.gain(0);
    const hall = this.ac.createConvolver(); hall.normalize = false; hall.buffer = room(this.ac);
    const into = SLOTS.map(() => this.gain(1));                    // the plug-ins for everybody come after the hall
    this.stage.connect(this.dry).connect(into[0]);
    this.stage.connect(hall).connect(this.wet).connect(into[0]);
    this.slots = SLOTS.map((_, i) => new PluginSlot(host, into[i], into[i + 1] ?? this.lvl));
    this.outs.out = { kind: 'audio', node: this.lvl };
    this.ins.notes = { kind: 'note', node: this };
    this.held = [];                       // notes for everyone
    this.parts = {};
    this.watch([p.hall, p.level, ...SLOTS.flatMap(i => [p['allFx' + i], p['allAmt' + i], p['allSet' + i]])]);
  }
  ready() {                               // its id is known only now
    for (const k of PARTS) { const s = (this.parts[k] = new Section(this.host, Orchestra.partParams(this.p, k), k, `${this.id}:${k}`)); s.home.connect(this.stage); }
  }
  apply() {
    const { p } = this, { hall, level } = p;
    SLOTS.forEach((i, at) => this.slots[at].use(p['allFx' + i].option, p['allAmt' + i].value, p['allSet' + i].value));
    this.to(this.lvl.gain, level.value ** 2 * 1.1, 0.04);
    this.to(this.wet.gain, hall.value ** 1.5 * 1.5, 0.05); this.to(this.dry.gain, 1 - 0.45 * hall.value, 0.05);
  }
  // which sections have a cable of their own in OUT
  split(out) { for (const k of PARTS) this.parts[k]?.leave(out.has(k)); }
  each(f) { for (const k of PARTS) if (this.parts[k]) f(this.parts[k], SECTIONS[k]); }
  // ---------- played by hand on the stage, and locked in ----------
  // A touch is { part, seat, who, step, run }: one player and a place in the scale. On the beat: it sounds at the next one, where the one before it ends.
  // Who is locked in is in opts.locked: [part, seat, who, step, when], when = the 16th note (0..31) they come in on. lines: what they play now, by `part:seat`.
  later(t, fn) { const id = setTimeout(() => { this.timers.delete(id); fn(); }, Math.max(0, (t - this.ac.currentTime) * 1000 - 25)); this.timers.add(id); }
  pitch({ part, who, step }) {
    const scale = this.host.harmony(this.id), s = SCALES[scale.option], to = five(s), k = CLICKS[who], d = to ? to[step % 5] + s.length * Math.floor(step / 5) : step;
    return keyOf(this.host.home(), { oct: { value: k ? k.up : this.parts[part].p.oct.value }, scale }).degreeHz(d);
  }
  sound(x, t, s) {
    const part = this.parts[x.part], was = x.id;
    x.id = 'stage' + ++this.count; x.t = t; x.s = s; x.hz = this.pitch(x); x.how = part.p.how.value;
    part.noteOn(x.id, x.hz, t, 1, { who: x.who, seat: x.seat });
    if (was) part.noteOff(was, t);
  }
  hush(x, t = 0) { if (x?.id) { this.parts[x.part].noteOff(x.id, Math.max(t, x.t + 0.06)); x.id = null; } }
  // the hand is on this player now (null: on nobody)
  touch(x) {
    const was = this.hand; this.hand = x;
    if (!x) { if (was && !was.locked) this.hush(was, was.t + this.grid(was) * 15 / this.host.tempo.value * 0.9); this.hush(this.before); this.before = null; return; }
    if (was?.id && !was.locked) { this.hush(this.before); this.before = was; }
    const now = this.ac.currentTime;
    // nothing else has a beat: the first touch makes one, and sounds at once
    if (!(now - this.lately < 4) && this.host.downbeat?.()) this.steps = [];
    this.lately = now;
    const at = this.grid(x) ? this.steps.find(q => q.s % this.grid(x) === 0 && q.t > now - 0.015 && q.s !== this.last) : { s: Math.round(this.host.position(now)), t: 0 };
    if (at) this.line(x, at);
  }
  grid(x) { const g = BEATS[this.p.beat.option]; return x.run ? Math.min(1, g) : g; }      // along the strings of a harp it goes faster
  line(x, { s, t }) {
    if (x.due != null) return;
    x.due = s;
    this.later(t, () => {
      x.due = null;
      if (!this.host.running || (this.hand !== x && !x.locked)) return;
      const at = Math.max(t, this.ac.currentTime + 0.003);
      if (x.locked && this.lines.get(`${x.part}:${x.seat}`) !== x) return;
      this.sound(x, at, s); this.last = s; this.lately = at;
      if (this.before) { this.hush(this.before, at); this.before = null; }
    });
  }
  isLocked(part, seat) { return (this.opts.locked ?? []).some(l => l[0] === part && l[1] === seat); }
  // the player under the hand goes on by themselves from here: what they just played (or are about to) is the first time
  lock(x) {
    const s = x.s ?? x.due ?? (this.steps.findLast(q => q.s % (this.grid(x) || 1) === 0)?.s ?? 0) + (this.grid(x) || 1), key = `${x.part}:${x.seat}`;
    x.locked = true; this.lines.set(key, x); x.first = s;
    if (this.before) { this.hush(this.before); this.before = null; }
    this.opts.locked = [...(this.opts.locked ?? []).filter(l => l[0] !== x.part || l[1] !== x.seat), [x.part, x.seat, x.who, x.step, ((s % 32) + 32) % 32]];
    this.hand = null;
  }
  free(part, seat) { this.opts.locked = (this.opts.locked ?? []).filter(l => part && (l[0] !== part || l[1] !== seat)); if (!this.opts.locked.length) delete this.opts.locked; this.tidy(); }
  // those who are no longer locked in (by hand, undo, another rack) stop
  tidy() { for (const [key, x] of this.lines) { const [part, seat] = key.split(':'); if (!this.isLocked(part, +seat)) { x.locked = false; this.hush(x); this.lines.delete(key); } } }
  step(s, t) {
    this.steps.push({ s, t }); if (this.steps.length > 8) this.steps.shift();
    this.tidy();
    const x = this.hand;
    if (x && this.grid(x) && s % this.grid(x) === 0 && (x.s == null || this.parts[x.part].brief === 1) && s !== x.s) this.line(x, { s, t });
    const every = ROUNDS[this.p.round.option], crowd = {};
    for (const [part, seat, who, step, when] of this.opts.locked ?? []) {
      if (!SECTIONS[part]?.of.includes(who) || (crowd[part] = (crowd[part] ?? 0) + 1) > CROWD) continue;
      const key = `${part}:${seat}`; let l = this.lines.get(key);
      // hold: what can last goes on until they're clicked again, and only starts anew on a beat when its pitch or HOW changed. What ends by itself comes back every bar
      if (!every && l?.id && !this.parts[part].brief) { if (s % 4 || (Math.abs(this.pitch(l) / l.hz - 1) < 1e-4 && l.how === this.parts[part].p.how.value)) continue; }
      else if ((s - when) % (every || 16)) continue;
      if (!l) this.lines.set(key, (l = { part, seat, who, step, locked: true }));
      if (l.s === s || l.due === s) continue;
      l.step = step;
      this.later(t, () => { if (this.host.running && l.locked && this.lines.get(key) === l) this.sound(l, Math.max(t, this.ac.currentTime + 0.003), s); });
    }
  }
  quiet() { this.timers.forEach(clearTimeout); this.timers.clear(); this.lines.clear(); this.hand = this.before = null; this.steps = []; this.last = null; }

  // everyone: each section in its own octave, the low ones only the lowest note
  noteOn(id, hz, at = 0, loud = 1) {
    if (!this.host.running) return false;
    this.held = [...this.held.filter(h => h.id !== id), { id, hz, loud }];
    this.each((s, q) => { if (!s.p.join.value) return; if (q.lowest) this.ground(s, at); else s.noteOn('all:' + id, hz * 2 ** s.p.oct.value, at, loud); });
    return true;
  }
  noteOff(id, at = 0) {
    this.held = this.held.filter(h => h.id !== id);
    this.each((s, q) => { if (q.lowest) this.ground(s, at); else s.noteOff('all:' + id, at); });
  }
  ground(s, at) {
    const low = s.p.join.value ? this.held.reduce((a, b) => (a && a.hz <= b.hz ? a : b), null) : null, was = s.ground;
    if (low && was && was.id === low.id && was.hz === low.hz && this.held.length > 1) return;
    if (was) s.noteOff('all', at);
    s.ground = low;
    if (low) s.noteOn('all', low.hz * 2 ** s.p.oct.value, at, low.loud);
  }
  allNotesOff() { this.quiet(); this.held = []; this.each(s => { s.ground = null; s.allNotesOff(); }); }
  vibrato() {}
  tick(now) { for (const s of this.slots) s.control(now); this.each(s => s.tick(now)); }
  dispose() { this.quiet(); this.each(s => s.dispose()); for (const s of this.slots) s.use('none', 0, 0); super.dispose(); }
}

// a wooden hall, worked out once: a few first reflections, then a tail that gets darker as it fades
const rooms = new WeakMap();
export function room(ac) {
  if (rooms.has(ac)) return rooms.get(ac);
  const rate = ac.sampleRate, long = 2.6, b = ac.createBuffer(2, Math.round(rate * long), rate); let seed = 5;
  const dice = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2147483648 - 1;
  for (let c = 0; c < 2; c++) {
    const x = b.getChannelData(c); let y = 0, z = 0, e = 0;
    for (let i = Math.round(rate * 0.022); i < x.length; i++) { const t = i / rate, dark = 0.5 * Math.exp(-t * 1.5) + 0.07; y += (dice() - y) * dark; z += (y - z) * 0.012; x[i] = (y - z) * Math.exp(-t * 6.9 / 2.1) * Math.min(1, (t - 0.022) / 0.05) / Math.sqrt(dark); e += x[i] ** 2; }
    for (let i = 0; i < x.length; i++) x[i] *= 0.55 / Math.sqrt(e);
    for (const [ms, g] of c ? [[13, 0.2], [21, -0.16], [34, 0.13], [47, 0.1], [63, -0.08]] : [[11, 0.2], [24, 0.15], [31, -0.13], [51, 0.1], [59, 0.08]]) x[Math.round(ms * rate / 1000)] += g * 0.5;
  }
  rooms.set(ac, b);
  return b;
}
