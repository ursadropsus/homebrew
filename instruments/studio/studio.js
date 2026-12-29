// Studio host: a rack of device instances you can add and remove, mixed on channel strips.
// No DOM. Params are declared as soon as a device is added (its panel needs them);
// audio nodes are built on the first start, and for later additions straight away.
//
//  routing: audio cables (`wires`) from a sound or effect to an effect or a mixer row.
//    sounds and effects ─ cables → row ─┬→ master
//                                       └ send → space bus → space fx … → master
//    master (PIP-OUT): volume → send → master fx … → return → tilt → comp → speakers
//  Whatever isn't plugged into an effect gets a mixer row of its own; a row nothing feeds goes
//  away (tidy()). A device may feed several places, and an effect or row may take several cables.
//  Effects on the two busses are plain lists, outside the cables.
import { keepTime } from './awake.js';
import { define, undefine, getParam } from '../../kit/params.js';
import { declare, fullId, Graph, RACK_FORMAT } from '../../kit/device.js';
import { createRecorder } from '../../kit/recorder.js';
import { Blip } from '../../devices/blip.js';
import { Puff } from '../../devices/puff.js';
import { Air } from '../../devices/air.js';
import { Ensemble } from '../../devices/ensemble.js';
import { Nebula } from '../../devices/nebula.js';
import { PipOut } from '../../devices/pipout.js';
import { Melody, SCALES, keyOf } from '../../devices/melody.js';
import { Sprout, ALWAYS, NOTES, WITH_IN, ANY_DRUM } from '../../devices/sprout.js';
import { Zap } from '../../devices/zap.js';
import { Drums } from '../../devices/drums.js';
import { Sequencer } from '../../devices/sequencer.js';
import { Delay, Drive, Eq, Compressor } from '../../devices/effects.js';
import { Lfo } from '../../devices/lfo.js';
import { Envelope } from '../../devices/envelope.js';
import { Arpeggiator } from '../../devices/arp.js';
import { ChordKeys } from '../../devices/chordkeys.js';
import { Ants } from '../../devices/ants.js';
import { SugarJar, under } from '../../devices/sugar.js';
import { Roll } from '../../devices/roll.js';
import { Loom } from '../../devices/loom.js';
import { Chance } from '../../devices/chance.js';
import { Scaler } from '../../devices/scaler.js';
import { Phrasing } from '../../devices/phrasing.js';
import { Tremolo } from '../../devices/tremolo.js';
import { Follower } from '../../devices/follower.js';
import { Drawpad } from '../../devices/drawpad.js';
import { Gamepad } from '../../devices/gamepad.js';
import { MidiKeys } from '../../devices/midikeys.js';
import { Poly } from '../../devices/poly.js';
import { Freeze } from '../../devices/freeze.js';
import { PitchShift } from '../../devices/pitch.js';
import { Sampler } from '../../devices/sampler.js';
import { BeatRepeat } from '../../devices/repeat.js';
import { Crossfader } from '../../devices/crossfader.js';
import { Video } from '../../devices/video.js';
import { Marbles } from '../../devices/marbles.js';
import { Pinball } from '../../devices/pinball.js';
import { Orchestra } from '../../devices/orchestra.js';
import { Ripples } from '../../devices/ripples.js';
import { StrikeBox } from '../../devices/strike.js';
import { Jar, seal, SEAM } from '../../devices/jar.js';
import { Disc } from '../../devices/disc.js';
import { TapePlayer } from '../../devices/cassette.js';
import { Tanpura } from '../../devices/tanpura.js';
import { Bansuri } from '../../devices/bansuri.js';
import { Sitar } from '../../devices/sitar.js';
import { HorseheadFiddle } from '../../devices/khuur.js';
import { Bagpipes } from '../../devices/pipes.js';
import { Fiddle } from '../../devices/fiddle.js';
import { Banjo } from '../../devices/banjo.js';
import { Upright } from '../../devices/upright.js';
import { Crowd } from '../../devices/crowd.js';
import { Piano } from '../../devices/piano.js';
import { RealPiano } from '../../devices/pianos.js';
import { Tabla } from '../../devices/tabla.js';
import { House } from '../../devices/house.js';
import { Broken } from '../../devices/broken.js';
import { Bass } from '../../devices/bass.js';
import { Singer } from '../../devices/singer.js';
import { VoiceRecorder } from '../../devices/tape.js';
import { Accompanist } from '../../devices/band.js';
import { DubVoice } from '../../devices/dub.js';
import { Riddim } from '../../devices/riddim.js';
import { Chatter } from '../../devices/chatter.js';
import { SpaceBand } from '../../devices/space.js';
import { EthioBand } from '../../devices/ethio.js';
import { ChichaBand } from '../../devices/chicha.js';
import { DeltaBlues } from '../../devices/delta.js';
import { AcousticGuitar } from '../../devices/guitar.js';
import { IndustrialBand } from '../../devices/industrial.js';
import { Captive } from '../../devices/captive.js';
import { Wrecker } from '../../devices/wrecker.js';
import { RobotVoice } from '../../devices/robot.js';
import { Tsalal } from '../../devices/tsalal.js';
import { Choir } from '../../devices/choir.js';
import { Glitcher } from '../../devices/glitcher.js';
import { Combiner } from '../../devices/combiner.js';
import { Splitter } from '../../devices/splitter.js';
import { Tapper } from '../../devices/tapper.js';
import { TrackWorld } from '../../devices/world.js';
import { Food } from '../../devices/food.js';
import { TinyDrums, TinyTune, TinyEffects, TinyBass, TinyNoises } from '../../devices/tiny.js';
import { TinyGame } from '../../devices/tinygame.js';
import { Harmonizer } from '../../devices/harmonizer.js';
import { Slime } from '../../devices/slime.js';
import { Fireflies } from '../../devices/fireflies.js';
import { Polyp } from '../../devices/polyp.js';
import { SPECIES } from '../../devices/creature.js';
import { sampleStore, capture } from '../../kit/samples.js';
import { Channel, Bus } from '../../devices/mixer.js';

export const TYPES = { blip: Blip, air: Air, sprout: Sprout, melody: Melody, puff: Puff, ensemble: Ensemble, nebula: Nebula, zap: Zap,
  drums: Drums, seq: Sequencer, delay: Delay, drive: Drive, eq: Eq, comp: Compressor, lfo: Lfo, sampler: Sampler, env: Envelope, arp: Arpeggiator, chords: ChordKeys, chance: Chance, phrase: Phrasing, scaler: Scaler, loom: Loom, ants: Ants, sugar: SugarJar, roll: Roll, broken: Broken, trem: Tremolo,
  poly: Poly, choir: Choir, harmonizer: Harmonizer, pitch: PitchShift, follow: Follower, drawpad: Drawpad, gamepad: Gamepad, midikeys: MidiKeys, freeze: Freeze, video: Video, repeat: BeatRepeat, cross: Crossfader, strike: StrikeBox, marbles: Marbles, ripples: Ripples, pinball: Pinball, orchestra: Orchestra, jar: Jar, disc: Disc, cassette: TapePlayer, chatter: Chatter, space: SpaceBand, tanpura: Tanpura, bansuri: Bansuri, sitar: Sitar, khuur: HorseheadFiddle, pipes: Bagpipes, fiddle: Fiddle, banjo: Banjo, upright: Upright, crowd: Crowd, tabla: Tabla, piano: Piano, pianos: RealPiano, guitar: AcousticGuitar, house: House, bass: Bass, singer: Singer, tape: VoiceRecorder, band: Accompanist, dub: DubVoice, riddim: Riddim, ethio: EthioBand, chicha: ChichaBand, delta: DeltaBlues, industrial: IndustrialBand, captive: Captive, wreck: Wrecker, tsalal: Tsalal, robot: RobotVoice, combine: Combiner, split: Splitter, tapper: Tapper, world: TrackWorld, tinygame: TinyGame, tinydrums: TinyDrums, tinytune: TinyTune, tinyfx: TinyEffects, tinybass: TinyBass, tinynoise: TinyNoises, glitch: Glitcher, slime: Slime, fireflies: Fireflies, polyp: Polyp, food: Food };
const SOURCE_FAMILIES = ['voice', 'instrument'];
// devices that play notes: the keyboard and sequencers can drive them
const PLAYABLE = ['melody', 'sampler', 'poly', 'strike', 'orchestra', 'bansuri', 'sitar', 'khuur', 'fiddle', 'banjo', 'upright', 'crowd', 'piano', 'pianos', 'guitar', 'bass', 'tape', 'singer', 'dub', 'robot', 'choir', 'pipes'];
// CHANCE, PHRASING and SCALER stand in a note cable: they take notes and hand them on
export const handsOn = type => type === 'chance' || type === 'phrase' || type === 'scaler';
// a GAMEPAD can hit DRUMS as well: `player` plays `type`?
export const takesHands = (player, type) => isPlayable(type) || (type === 'drums' && !!TYPES[player].hands);
export const isPlayable = type => PLAYABLE.includes(type) || type === 'sprout' || type === 'tanpura' || type === 'captive' || handsOn(type) || !!TYPES[type]?.playable;
// the ones that get notes without being asked: a TEXTURE or TANPURA only plays along when it's plugged in or selected
export const isSynth = type => PLAYABLE.includes(type);
export const isMover = type => TYPES[type].family === 'mover';
// devices that send notes. PINBALL and ACCOMPANIST also sound by themselves, so they play another one only when they're plugged in
const SOUNDS_TOO = ['pinball', 'band'];
const alsoSends = type => SOUNDS_TOO.includes(type) || !!TYPES[type].sends;
export const isPlayer = type => TYPES[type].family === 'player' || alsoSends(type);
export const isSource = type => SOURCE_FAMILIES.includes(TYPES[type].family);
// sound can go in and comes out again. TINY DRUMS and TINY TUNE do that too, besides sounding themselves (`passes`)
export const isEffect = type => TYPES[type].family === 'effect' || !!TYPES[type].passes;
// effects with several inputs: the names of their sockets. A cable into any but the first says so: [from, to, 'b']
export const SOCKETS = { cross: ['in', 'b'], combine: ['in', 'b', 'c', 'd'] };
export const hasTwo = type => !!SOCKETS[type];
// an effect with several OUTs (SPLITTER). Neither kind can sit on a bus: there it's one sound in, one out
export const hasOuts = type => !!type && isEffect(type) && !!TYPES[type].parts;
export const noBus = type => hasTwo(type) || hasOuts(type) || !!TYPES[type].passes;
export const otherSocket = (type, port) => !!port && !!SOCKETS[type] && SOCKETS[type].indexOf(port) > 0;
// new voices start on a chord (root, fifth, octave, …) so a few added in a row sound good
const VOICE_START = [[55, 0.7, 2], [82.5, 0.55, 1], [110.4, 0.45, 0], [164.6, 0.35, 1]];
const DEFAULT_OPTS = {
  blip: n => { const [hz, level, wave] = VOICE_START[(n - 1) % 4]; return { ownShape: true, on: 1, hz, level, wave }; },
  // each new texture starts on a different sound
  sprout: n => ({ tex: ['glass', 'waves', 'choir', 'stars', 'bowl', 'radio'][(n - 1) % 6] }),
};
// creatures (docs/creatures.md): the first of a kind looks as it's drawn, the others each a little different (opts.seed)
for (const type of Object.keys(SPECIES)) DEFAULT_OPTS[type] = n => ({ seed: n === 1 ? 0 : Math.round(Math.random() * 1000) / 1000 });
export const isCreature = type => !!SPECIES[type];

// how a new one is set; not the defaults of its knobs, because older racks get those for knobs they don't know
const FRESH = { orchestra: Orchestra.fresh, ants: Ants.fresh, drums: { kit: 3, punch: 0.35 }, broken: { level: 0.5 },      // BROKEN BEAT: as loud beside a PIANO as when it was worked out
  tinydrums: TinyDrums.fresh, tinytune: TinyTune.fresh, tinybass: TinyBass.fresh, tinyfx: TinyEffects.fresh, tinynoise: TinyNoises.fresh,
  gamepad: host => { const taken = [...host.inst.values()].filter(i => i.type === 'gamepad').map(i => i.p.which.base); return { which: [1, 2, 3, 4].find(n => !taken.includes(n)) ?? 1 }; } };      // one more GAMEPAD is for one more controller
// TINY boxes: other patterns every time

// The parts of a module (the sections of an ORCHESTRA) are little instruments of their own, with sockets and an address: `orchestra1:high`.
// Cables, targets and saves use the address; get() finds a part by it, but values() only gives whole modules.
export const splitId = id => { const i = id?.indexOf?.(':') ?? -1; return i < 0 ? [id, null] : [id.slice(0, i), id.slice(i + 1)]; };
class Rack extends Map {
  get(id) { const [base, part] = splitId(id), inst = super.get(base); return part ? inst?.parts?.get(part) : inst; }
  has(id) { return !!this.get(id); }
}
const partsOf = inst => new Map(Object.entries(TYPES[inst.type].parts ?? {}).map(([part, { label }]) => [part, { id: `${inst.id}:${part}`, type: inst.type, n: inst.n, base: inst, part, label, opts: {}, unsubs: [],
  p: TYPES[inst.type].partParams(inst.p, part), get dev() { return inst.dev?.parts?.[part] ?? null; } }]));

export class Studio extends EventTarget {
  constructor({ space = '' } = {}) {
    super();
    this.samples = sampleStore(space);
    this.ac = null;
    this.running = false;
    this.inst = new Rack();     // id → { id, type, prefix, n, opts, p, dev, x, y }
    this.channels = [];         // mixer rows: [{ id: 'ch1', p, dev }], by number
    this.wires = [];            // audio cables: [from device id, to effect or row id, and 'b', 'c'.. for another input than the first]
    this.spaceFx = [];          // ids on the space (send) bus
    this.masterFx = [];         // ids in the master insert
    this.counts = {};
    this.keyHz = define({ id: 'key', label: 'key', mod: false, min: 30, max: 480, curve: 'log', default: 55, coarse: 1 / 48, fine: 1 / 4800,
      fmt: hz => fmt0(hz), detail() { return fmt0(this.value); } });
    this.master = { id: 'master', p: declare(PipOut, 'master') };
    // ---- clock: 16th notes, handed out a little ahead of time to every device with step() ----
    this.tempo = define({ id: 'tempo', label: 'tempo', min: 40, max: 200, step: 1, default: 84, fmt: v => v + ' bpm' });
    this.heard = define({ id: 'paint.sound', label: 'paint', min: 0, max: 1, default: 0, fmt: v => Math.round(v * 100) + '%' });      // how much paint on a module is heard (strokes())
    this.heard.on(() => this.strokes());
    this.swing = define({ id: 'swing', label: 'swing', min: 0, max: 0.6, default: 0, fmt: v => Math.round(v * 100) + '%' });
    this.beat = { step: 0, next: null, heard: [] };
    this.conductor = null;      // the demo's score (demo.js): gets every step just before the devices do
    this.keyHz.on(() => this.dispatchEvent(new Event('key')));
  }

  // ---------- key (host service) ----------
  home() { let r = this.keyHz.value; while (r < 130) r *= 2; while (r >= 260) r /= 2; return r; }
  textureScale() {
    const lead = [...this.inst.values()].find(i => i.type === 'melody');
    return (lead && SCALES[lead.p.scale.option]) || SCALES['minor pent'];
  }
  textureHz(d, oct = 0) {
    const s = this.textureScale(), n = s.length, o = Math.floor(d / n);
    return this.home() * 2 ** (oct + (s[((d % n) + n) % n] + 12 * o) / 12);
  }
  onKey(fn) { this.addEventListener('key', fn); return () => this.removeEventListener('key', fn); }

  // ---------- clock ----------
  clock(now, until) {
    const b = this.beat;
    if (!this.running || this.singing) return;      // (singing: the jar shelf plays, song.js)
    if (b.next == null || b.next < now - 0.1) b.next = now + 0.06;      // start, or catch up after a stall
    while (b.next < until && !(b.step >= this.lastStep)) {      // (lastStep: only in a silent render, lab/room/offline.js)
      const dur = 15 / this.tempo.value, t = b.next + (b.step % 2 ? this.swing.value * dur * 0.66 : 0), s = b.step;
      this.conductor?.step(s, t, dur);
      for (const i of this.inst.values()) i.dev?.before?.(s, t, dur);      // whoever changes what others are about to play (TINY GAME)
      for (const i of this.inst.values()) i.dev?.step?.(s, t, dur);
      b.heard.push({ s, t });
      if (b.heard.length > 32) b.heard.shift();
      b.step++;
      b.next += dur;
    }
  }
  // Move the beat: at time t the rack is `beat` beats from a "one", in a loop of `every` beats. Steps that are already
  // handed out stay; the next one comes where it belongs now.
  align(beat, t, every = 4) {
    const b = this.beat, dur = 15 / this.tempo.value, at = beat * 4, loop = Math.max(16, Math.round(every * 4));
    const from = Math.max(this.ac.currentTime + 0.01, (b.next ?? 0) - dur / 2), n = Math.ceil(at + (from - t) / dur - 1e-6);
    b.next = t + (n - at) * dur;
    b.step = n + loop * Math.ceil((b.step - n) / loop);      // on from here, so nothing that counts steps goes back
  }
  // a beat tapped by hand: { per: its length (s), first: when its "one" was }. Returns the tempo
  beatAt({ per, first }) {
    this.tempoOf(per);
    const now = this.ac.currentTime;
    this.align((now - first) * this.tempo.value / 60, now);
    return this.tempo.base;
  }
  // the rack's tempo from the length of a beat, halved or doubled until it fits
  tempoOf(per) {
    let bpm = 60 / per;
    while (bpm > this.tempo.max) bpm /= 2;
    while (bpm < this.tempo.min) bpm *= 2;
    this.tempo.set(Math.round(bpm), 'ui');
    return this.tempo.base;
  }
  // restart the beat right now, unless something is following it (then: false, wait for the next step)
  downbeat() {
    const follows = i => (i.type === 'lfo' && i.p.sync.value) || (i.type === 'env' && i.p.trigger.option.startsWith('every'));
    if (!this.running || this.rhythmic() || [...this.inst.values()].some(i => i.type === 'video' && i.p.sync.value && i.opts.beat) || [...this.inst.values()].some(i => i.p.on?.value && follows(i))) return false;
    const now = this.ac.currentTime;
    Object.assign(this.beat, { step: 0, next: now + 0.01, heard: [] });
    setTimeout(() => this.clock(now, now + 0.15));     // after the key is registered
    return true;
  }
  // count from 0 again, now
  restart() { Object.assign(this.beat, { step: 0, next: this.ac.currentTime + 0.06, heard: [] }); }
  // the 16th note being heard right now (-1 when stopped), for playheads
  heardStep() {
    if (!this.running) return -1;
    const t = this.ac.currentTime;
    return this.beat.heard.findLast(x => x.t <= t)?.s ?? -1;
  }
  // the devices a sequencer plays: `opts.target` and, with more cables, `opts.also`. Plugged into nothing yet: the first that takes notes
  seqTargets(id) {
    const i = this.inst.get(id);
    if (!i || i.opts.target === 'none') return [];      // unplugged by hand
    const list = [...new Set([i.opts.target, ...(i.opts.also ?? [])])].map(t => this.inst.get(t)).filter(x => x && takesHands(i.type, x.type));
    const any = !list.length && !alsoSends(i.type) && [...this.inst.values()].find(x => isSynth(x.type));
    return any ? [any] : list;
  }
  // the first of them: its scale is the one the notes are from
  seqTarget(id) { return this.seqTargets(id).find(t => isPlayable(t.type)) ?? null; }
  // the instrument at the end of the note cable: a CHANCE, PHRASING or SCALER hands its notes on
  behind(inst) { for (let n = 0; handsOn(inst?.type) && n < 8; n++) inst = this.seqTarget(inst.id); return handsOn(inst?.type) ? null : inst; }
  // would notes from this player come back to it?
  circles(id, to, n = 0) { return to === id || (n < 8 && handsOn(this.inst.get(to)?.type) && this.seqTargets(to).some(t => this.circles(id, t.id, n + 1))); }
  // the CHORDS that says which chords everybody is on
  chordsNow() { return [...this.inst.values()].find(i => i.type === 'chords' && i.dev && i.p.on.value) ?? null; }
  // the SEQUENCER that others follow (their FIT): the first one that is `alone`, rather one that's on
  hookFor(id) { const all = [...this.inst.values()].filter(i => i.type === 'seq' && i.id !== id && !i.p.fit.value); return all.find(i => i.p.on.value) ?? all[0] ?? null; }
  // does a SEQUENCER or ARPEGGIATOR play this one?
  played(id) { return [...this.inst.values()].some(i => isPlayer(i.type) && i.p.on.value && this.seqTargets(i.id).some(t => t.id === id)); }
  // the scale and octave of a device that plays notes. A TEXTURE has none of its own: it uses the LEAD's scale
  // the pitch of step d of the scale an instrument plays in
  // a demo in passages (passages.js): an arrow on a GAMEPAD calls one
  callUp(k) { return this.conductor?.call?.(k) ?? false; }
  noteOf(inst, d) { return keyOf(this.home(), this.tuning(inst)).degreeHz(d); }
  // a SCALER on the way says the scale (the last one, if there are several): something that reads and tells like a param, since it can be switched off
  scaled(inst) {
    const all = []; for (let i = inst, n = 0; handsOn(i?.type) && n < 8; n++) { if (i.type === 'scaler') all.unshift(i); i = this.seqTarget(i.id); } if (!all.length) return null;
    const end = this.behind(inst), own = end ? this.tuning(end).scale : FIXED('minor pent'), now = () => all.find(i => i.p.on.value && i.p.scale.value)?.p.scale ?? own;
    return { get option() { return now().option; }, get value() { return now().value; }, get base() { return now().base; }, on(f) { const offs = [...all.flatMap(i => [i.p.on, i.p.scale]), own].map(q => q.on?.(f)); return () => offs.forEach(x => x?.()); } };
  }
  tuning(inst) { if (handsOn(inst.type)) { const scale = this.scaled(inst); inst = this.behind(inst); if (scale) return { oct: inst ? this.tuning(inst).oct : FIXED(0), scale }; if (!inst) return { oct: FIXED(0), scale: FIXED('minor pent') }; } return inst.p.scale ? (inst.p.oct ? inst.p : { oct: FIXED(0), scale: inst.p.scale }) : { oct: FIXED(0), scale: [...this.inst.values()].find(i => i.type === 'melody')?.p.scale ?? FIXED('minor pent') }; }
  // the scale that is heard: the one a SEQUENCER or the like plays in right now, else the module's own. For notes that should fit in (an ORCHESTRA's stage)
  harmony(id) {
    // what is said by a SCALER on the way counts for what it plays; then those in a note cable come last, whoever plays into them knows more
    const players = [...this.inst.values()].filter(i => isPlayer(i.type) && i.p.on?.value); if (players.some(i => i.type === 'scaler')) players.sort((a, b) => handsOn(a.type) - handsOn(b.type));
    const all = players.map(i => this.seqTargets(i.id).map(t => { const to = this.behind(t), via = to && this.scaled(handsOn(i.type) ? i : t); return to && { id: to.id, via, scale: via ?? to.p.scale }; }).filter(Boolean)).filter(l => l.length), own = t => splitId(t.id)[0] === id, led = this.chordsNow();
    if (led) return led.p.scale;
    const l = all.find(l => own(l[0])) ?? all.find(l => l.some(own) && l[0].scale) ?? all.find(l => l[0].scale);
    return (l && (l[0].via || !own(l[0])) ? l[0].scale : this.inst.get(id)?.p.scale) ?? [...this.inst.values()].find(i => i.p.scale)?.p.scale ?? FIXED('minor pent');      // an effect has no scale of its own
  }
  // the chord on step s, for something that wants to play along with what runs through it: { chord: half-tones above the key, root first, near } or null.
  // near: somebody who knows it is in what comes in (a band, or an instrument that CHORDS or a SEQUENCER plays); else it's only somewhere in the rack
  chordFor(id, s) {
    const all = [...this.inst.values()].filter(i => i.dev?.says && !i.p.mute?.value), fed = this.busOf(id) ? null : new Set(this.upstream(id).map(x => splitId(x)[0])), led = this.chordsNow(), hook = led ? null : this.hookFor(null);
    const plays = i => (isPlayer(i.type) ? this.seqTargets(i.id).map(t => this.behind(t)).filter(Boolean).map(t => splitId(t.id)[0]) : [i.id]), heard = i => !fed || plays(i).some(x => fed.has(x));
    // bands first (their chords are written down), then CHORDS, then what a SEQUENCER's tune asks for
    const bands = all.filter(i => !isPlayer(i.type) || (i.type === 'roll' && i.p.on.value)), order = [...bands.filter(heard), ...(led && heard(led) ? [led] : []), ...bands.filter(i => !heard(i)), ...(led && !heard(led) ? [led] : []), ...(hook ? [hook] : [])];
    const near = bands.some(heard) || (led && heard(led)) || all.some(i => i.type === 'seq' && i.p.on.value && heard(i));
    for (const i of order) { const chord = i.dev?.says?.(s); if (chord) return { chord, near: !!near }; }
    return null;
  }
  // a TEXTURE that gets a cable (or loses it) starts to play with it
  suits(id, want) { const p = this.inst.get(id)?.p.plays; if (p && (want === ALWAYS || p.base === ALWAYS || p.base === WITH_IN)) p.set(want, 'ui'); }
  // position in 16th notes since the start, without swing
  position(now) { const b = this.beat; return b.next == null ? 0 : b.step - (b.next - now) * this.tempo.value / 15; }

  // ---------- the player's notes: through an ARPEGGIATOR if one is on for that device ----------
  // (several on one instrument: `first` = the id of the one that is meant, the selected one)
  arpFor(inst, first = null) { return [...this.inst.values()].sort((a, b) => (b.id === first) - (a.id === first)).find(i => i.type === 'arp' && i.dev && i.p.on.value && this.seqTargets(i.id).some(t => t === inst || this.behind(t) === inst))?.dev; }
  press(inst, id, hz, first = null, loud = undefined) {
    this.dispatchEvent(new CustomEvent('press', { detail: { type: inst.type, hz } }));
    // an ARPEGGIATOR counts from the octave of the first one it plays
    const arp = this.arpFor(inst, first); if (arp) arp.press(id, hz * 2 ** (this.tuning(this.seqTarget(arp.id)).oct.value - this.tuning(inst).oct.value)); else inst.dev?.noteOn(id, hz, ...(loud == null ? [] : [0, loud]));
  }
  lift(inst, id) { for (const i of this.inst.values()) if (i.type === 'arp') i.dev?.lift(id); inst.dev?.noteOff(id); }
  // devices report their notes and drum hits here, with exact times; envelopes listen
  noted(id, on, t) { for (const i of this.inst.values()) if (i.type === 'env') i.dev?.note(id, on, t || this.ac.currentTime); }
  // is this sound heard through that effect?
  through(id, fx) { if (splitId(id)[1] && !this.outsOf(id).length) id = splitId(id)[0]; const bus = this.busOf(fx), row = this.channelOf(id); return bus ? !(row && this.hushed(row.p)) && (bus === 'master' || (row?.p.send?.value ?? 1) > 0.01) : this.upstream(fx).includes(id); }
  // a MARBLES or PINBALL hit something at x, y (0..1) at time t, and this device sounds: RIPPLES start their ring there
  // an ant came home with a crumb: the SUGAR JAR below its farm gets it. `pantry` (pantry.js) and `place` (the scene's id) are given by the page
  brought(id, t, loud) { const farm = this.inst.get(id), jar = farm && [...this.inst.values()].find(i => i.type === 'sugar' && i.dev && under(farm, i)); jar?.dev.caught(t, loud); }
  landed(ids, x, y, t) { for (const i of this.inst.values()) if (i.type === 'ripples' && i.dev && ids.some(id => this.through(id, i.id))) i.dev.landed(x, y, t); }
  // a BEAT REPEAT plays its slice again (or stops): for the light. Only what can be heard counts
  repeated(dev, m) {
    const inst = [...this.inst.values()].find(i => i.dev === dev);
    if (!inst || (m.end == null && (m.peak * m.gain < 0.003 || this.silent(inst.id)))) return;
    this.dispatchEvent(new CustomEvent('repeat', { detail: { ...m, id: inst.id } }));
  }
  // a GLITCHER glitches: for the place behind the rack. Only what can be heard counts
  glitched(dev, m) {
    const inst = [...this.inst.values()].find(i => i.dev === dev);
    if (inst && !this.silent(inst.id)) this.dispatchEvent(new CustomEvent('glitch', { detail: m }));
  }
  // what a FREEZE holds and a DELAY echoes right now, for the light: { hold, echo }, only what can be heard
  forLight() {
    const got = { hold: null, echo: null };
    if (!this.running) return got;
    for (const i of this.inst.values()) {
      if (!i.dev || (i.type !== 'freeze' && i.type !== 'delay') || this.silent(i.id)) continue;
      const l = i.dev.light(this.ac.currentTime);
      if (i.type === 'freeze') { if (l && !(got.hold?.at > l.at)) got.hold = { ...l, id: i.id }; }
      else if (!got.echo || l.level * l.mix > got.echo.level * got.echo.mix) got.echo = l;
    }
    return got;
  }
  // what a TSALAL MACHINE takes away right now: { c: how closed it is, share: how much of all that would be heard that is, much: its SCENERY }, the one that takes most
  darkest() {
    let got = null, mix = -1;
    for (const i of this.inst.values()) {
      if (i.type !== 'tsalal' || !i.dev || this.silent(i.id)) continue;
      const { c, lv, much } = i.dev.dark(); if (c < 0.02 || much < 0.01 || lv < 0.002) continue;
      if (mix < 0) { const a = this.analyser, b = (this.mixed ??= new Float32Array(a.fftSize)); a.getFloatTimeDomainData(b); let e = 0; for (const v of b) e += v * v; mix = Math.sqrt(e / b.length); }
      const lost = lv * c * 0.6, share = lost / (lost + mix); if (!got || c * share * much > got.c * got.share * got.much) got = { c, share, much };
    }
    return got;
  }
  // every DRAWPAD that paints the scene: where its spot is now, for the light in the place
  forPaint() {
    const out = [];
    if (this.running) for (const i of this.inst.values()) if (i.type === 'drawpad' && i.dev && i.p.on.value && i.p.light.value) {
      i.dev.sim();
      out.push({ id: i.id, x: i.dev.pos.x, y: i.dev.pos.y, press: i.dev.press, z: i.p.z.value });
    }
    return out;
  }
  // what the hands on the GAMEPADs do, for a place that answers them (scenes/museum), plugged in or not: { finger: [x, y] 0..1 or null, lean: [right, forward], pull: [L2, R2], stick: [x, y], shake }.
  // Several players add up. A right stick leads the light too, for controllers without a touchpad. null without a controller
  forHands() {
    let got = null; const most = (a, b) => (Math.abs(b) > Math.abs(a) ? b : a);
    if (this.running) for (const i of this.inst.values()) {
      if (i.type !== 'gamepad' || !i.dev || !i.p.on.value) continue; const h = i.dev.hands(); if (!h) continue;
      got = got ? { finger: got.finger ?? h.finger, lean: got.lean.map((v, k) => most(v, h.lean[k])), pull: got.pull.map((v, k) => Math.max(v, h.pull[k])), stick: got.stick.map((v, k) => most(v, h.stick[k])), shake: Math.max(got.shake, h.shake) } : h;
    }
    return got;
  }
  // the CHOIRs that can be heard, the first one on the rack first: two at most, null when nobody sings
  forChoir() { const out = []; if (this.running) for (const i of this.inst.values()) { if (i.type !== 'choir' || !i.dev || out.length > 1 || this.silent(i.id)) continue; const c = i.dev.chorus(); if (c || !out.length) out.push(c); } return out.some(c => c) ? out : null; }
  struck(track, t, from) {
    for (const i of this.inst.values()) if (i.type === 'env' || i.type === 'sprout') i.dev?.hit(track, t, from);
    const own = `${from}:${track}`, out = this.outsOf(own).length ? own : from;      // the OUT it leaves by: a drum of DRUMS can have a cable of its own
    if (!this.silent(out)) this.dispatchEvent(new CustomEvent('struck', { detail: { from, out, t, track } }));
  }
  // a player sent a note down its cable, to sound at t: for the sparks on the cables
  sent(from, to, t, loud = 1, slot = null) { this.dispatchEvent(new CustomEvent('sent', { detail: { from, to, t, loud, slot } })); }      // slot: which socket of a GAMEPAD
  // when audio time t is heard, in performance.now() time
  heardAt(t) { return performance.now() + (t + (this.ac.outputLatency || 0) - this.ac.currentTime) * 1000; }
  // how loud a module's OUT is right now (peak, 0..1), for the glow on its cables. Only a tap: the sound doesn't change
  level(id) {
    const node = this.running && this.inst.get(id)?.dev?.outs?.out?.node;
    if (!node?.connect) return 0;
    let a = (this.taps ??= new WeakMap()).get(node);
    if (!a) { a = this.ac.createAnalyser(); a.fftSize = 256; a.buf = new Float32Array(256); node.connect(a); this.taps.set(node, a); }
    a.getFloatTimeDomainData(a.buf);
    let m = 0;
    for (const v of a.buf) if (v > m) m = v; else if (-v > m) m = -v;
    return m;
  }

  // DRUMS' PUMP: everything except the rows these drums are on dips at time t and swells back. dur: a 16th note
  duck(id, t, depth, dur) {
    const own = [id, ...this.partWires(id).map(w => w[0])].flatMap(i => this.rowsOf(i)), kick = this.rowsOf(`${id}:kick`);      // (the kick may be on a channel of its own)
    if (kick.length && kick.every(c => this.hushed(c.p))) return;
    for (const { gain } of [...this.channels.filter(c => !own.includes(c)), this.master].map(c => c.dev?.dip).filter(Boolean)) {
      gain.setTargetAtTime(1 - 0.94 * depth, t, 0.006);
      gain.setTargetAtTime(1, t + 0.05, dur * 0.7);
    }
  }

  // ---------- cables from LFOs and ENVELOPEs to knobs ----------
  link(id, slot, param) {
    const inst = this.inst.get(id);
    if (!inst) return;
    inst.opts.links = Object.assign([null, null, null, null], inst.opts.links, { [slot]: param });
    this.dispatchEvent(new Event('links'));
  }
  // Every knob an inst turns, [[slot, param id]...]. A GAMEPAD's or MIDI KEYBOARD's socket can turn several: the first is in `links` like everybody's, the others are in `opts.fan`
  linksOf(id) { const { links, fan } = this.inst.get(id).opts; return [...(links ?? []).flatMap((p, s) => (p ? [[s, p]] : [])), ...(fan ?? [])]; }
  dial(id, slot, param, on = true) {
    const list = this.linksOf(id).filter(l => !(l[0] === slot && l[1] === param)); if (on) list.push([slot, param]);
    this.lay(this.inst.get(id), list); this.dispatchEvent(new Event('links'));
  }
  lay({ opts }, list) {
    const links = Array(Math.max(4, opts.links?.length ?? 0, ...list.map(l => l[0] + 1))).fill(null), fan = [];
    for (const [s, p] of list) if (links[s]) fan.push([s, p]); else links[s] = p;
    opts.links = links; if (fan.length) opts.fan = fan; else delete opts.fan;
  }
  // a SEQUENCER's or ARPEGGIATOR's notes: which devices they play (their ids, the first one decides the scale)
  aim(id, ids) {
    const { opts, dev } = this.inst.get(id), was = this.seqTargets(id);
    const [first, ...also] = new Set(ids.filter(t => !this.circles(id, t)));
    opts.target = first ?? 'none';
    if (also.length) opts.also = also; else delete opts.also;
    const now = this.seqTargets(id);
    for (const t of was) if (!now.includes(t)) { dev?.leave(t); if (t.p.plays?.base === NOTES && !this.played(t.id)) this.suits(t.id, ALWAYS); }
    for (const t of now) if (!was.includes(t)) this.suits(t.id, NOTES);
    this.changed();
  }
  // one more cable / one less / a cable moved from one instrument to another
  aimAlso(id, t) { this.aim(id, [...this.seqTargets(id).map(x => x.id), t]); }
  // GAMEPAD: which of its sockets plays whom, [[slot, id]...]. An instrument plugged in without saying by what is played by the buttons
  handsOf(id) {
    const i = this.inst.get(id), all = this.seqTargets(id).map(t => t.id), list = (i?.opts.hands ?? []).filter(([, t]) => all.includes(t));
    return [...list, ...all.filter(t => !list.some(h => h[1] === t)).map(t => [TYPES[i.type].first ?? 0, t])];
  }
  aimHand(id, slot, t, on = true) {
    const list = this.handsOf(id).filter(h => !(h[0] === slot && h[1] === t)), { opts } = this.inst.get(id); if (on && !this.circles(id, t)) list.push([slot, t]);
    if (list.length) opts.hands = list; else delete opts.hands; this.aim(id, list.map(h => h[1]));
  }
  aimNot(id, t) { this.aim(id, this.seqTargets(id).map(x => x.id).filter(x => x !== t)); }
  aimInstead(id, old, t) { this.aim(id, this.seqTargets(id).map(x => (x.id === old ? t : x.id))); }
  // the mixer row a sound ends up on, as a VOLUME FOLLOWER counts them (0 = none)
  rowNumber(id) { const n = +(this.channelOf(id)?.id.slice(2) ?? 0); return n <= 24 ? n : 0; }
  // a VOLUME FOLLOWER's IN: follow this sound wherever it's plugged in, or (no sound) just this row
  hear(id, source, row = source ? this.rowNumber(source) : 0) {
    const i = this.inst.get(id);
    i.opts.hears = source ? [source, row] : null;
    i.p.from.set(row, 'ui');
    if (i.p.plays) {
      const kind = this.inst.get(source)?.type;
      if (row) this.suits(id, kind === 'drums' ? ANY_DRUM : WITH_IN);
      else if (i.p.plays.base === WITH_IN || i.p.plays.base <= ANY_DRUM) this.suits(id, ALWAYS);
    }
    this.changed();
  }
  keepHearing() {
    for (const i of this.inst.values()) {
      if (!i.opts.hears) continue;
      const [source, row] = i.opts.hears;
      if (i.p.from.base !== row) { i.opts.hears = null; continue; }        // LISTENS TO was turned by hand since
      const now = this.inst.has(source) ? this.rowNumber(source) : 0;
      if (now !== row) { i.opts.hears = this.inst.has(source) ? [source, now] : null; i.p.from.set(now, 'restore'); if (!now) this.suits(i.id, ALWAYS); }
    }
  }
  // add up what every LFO and ENVELOPE does to every linked knob
  modulate() {
    const sums = new Map();
    if (this.running) {
      const now = this.ac.currentTime, pos = this.position(now);
      for (const i of this.inst.values()) {
        if (!isMover(i.type) || !i.dev || !i.p.on.value) continue;
        i.dev.advance(now, pos);
        const turn = (id, slot) => {
          const p = id && getParam(id);
          if (!p?.canMod) return;
          const s = sums.get(p) ?? { v: 0, down: 0, up: 0 }, d = i.dev.depth(slot), [down, up] = i.dev.reach(d, slot);
          s.v += d * (i.dev.out ? i.dev.out(slot, p) : i.dev.value);      // a DRAWPAD sends something else from each output
          s.down += down; s.up += up;
          sums.set(p, s);
        };
        i.opts.links?.forEach(turn); if (i.opts.fan) for (const [slot, id] of i.opts.fan) turn(id, slot);
      }
    }
    for (const p of this.moved ?? []) if (!sums.has(p)) p.setMod(0);
    for (const [p, s] of sums) p.setMod(s.v, s.down, s.up);
    this.moved = [...sums.keys()];
  }

  // is a creature fed: a cable into its IN (an effect), or its IN listening to a mixer channel
  fed(inst) { return SPECIES[inst.type]?.listens ? !!inst.p.from?.value : this.wires.some(w => w[1] === inst.id); }
  oneOut(opts) { const i = this.inst.get(opts?.hears?.[0]); return i?.part && hasOuts(i.type) ? i : null; }
  outOf(opts) { return this.oneOut(opts)?.dev ?? null; }
  // a meter to read: 0 = the whole mix, n = the nth mixer row
  // opts: the listener's; with one OUT of a SPLITTER in its IN it hears just that one, not the channel
  listen(n, opts) { const own = this.outOf(opts); return own ? own.tap : n ? this.channels.find(c => +c.id.slice(2) === n)?.dev?.meter : this.analyser; }

  // ---------- for the sampler ----------
  rhythmic() { return [...this.inst.values()].some(i => (i.p.on ? i.p.on.value : TYPES[i.type].beats) && (TYPES[i.type].beats?.(i) || ['drums', 'seq', 'marbles', 'loom', 'ants', 'roll', 'pinball', 'jar', 'tabla', 'house', 'riddim', 'ethio', 'chicha', 'delta', 'industrial', 'space', 'tinydrums', 'tinytune', 'tinybass', 'tinynoise'].includes(i.type) || (i.type === 'band' && i.dev?.seen?.warm > 0.02) || (i.type === 'dub' && i.dev?.words.length) || (i.type === 'chords' && i.p.loop.value) || (i.type === 'arp' && i.dev?.keys.size)) || i.opts.locked?.length > 0); }
  // when a recording should start: on the next bar if there's a beat, else right away
  nextBar() {
    const now = this.ac.currentTime, b = this.beat;
    if (!this.rhythmic() || b.next == null) return now + 0.05;
    const dur = 15 / this.tempo.value;
    let t = b.next + ((16 - (b.step % 16)) % 16) * dur;
    if (t - 16 * dur > now + 0.03) t -= 16 * dur;        // that bar is scheduled but not heard yet
    return t;
  }
  // 0 = the whole mix, n = the nth mixer row
  sampleSource(n, opts) { const own = this.outOf(opts); return own ? own.outs.out.node : n ? this.channels.find(c => +c.id.slice(2) === n)?.dev?.outs.out.node : this.master.dev.comp; }
  // the note a recording is based on: its lowest drone, else the key; folded next to the keyboard's octave
  sampleRoot(n) {
    const drones = [...this.inst.values()].filter(i => i.type === 'blip' && i.p.on.value && i.p.level.value > 0.05 && !this.silent(i.id) && (!n || +this.channelOf(i.id).id.slice(2) === n));
    const home = this.home();
    let hz = drones.length ? Math.min(...drones.map(i => i.p.pitch.base)) : home;
    while (hz < home / Math.SQRT2) hz *= 2;
    while (hz > home * Math.SQRT2) hz /= 2;
    return Math.round(69 + 12 * Math.log2(hz / 440));
  }

  // ---------- jars: the whole rack as one loop (devices/jar.js) ----------
  // Record everything that sounds for `bars` bars, from the next bar (without a beat: the next even step).
  // warm: the rack has only just started, so a bar goes by first (the loop's start then has the tails of what came before).
  // → { at, len, done: Promise<{ l, r, rate, body, phase, bpm } | null if silent>, cancel() }
  fill(bars, { warm = false } = {}) {
    const b = this.beat, dur = 15 / this.tempo.value, len = bars * 16 * dur, steps = bars * 16;
    let at, s0;
    if (this.rhythmic()) { at = this.nextBar(); s0 = Math.round(b.step - (b.next - at) / dur); }
    else { s0 = b.step + (b.step % 2); at = b.next + (s0 - b.step) * dur; }
    if (warm) { at += 16 * dur; s0 += 16; }
    const volume = this.master.p.volume.value, take = capture(this.ac, this.master.dev.ins.return.node, at, len + SEAM);
    const done = take.done.then(({ l, r }) => {
      const g = 1 / Math.max(volume, 1e-3);       // taken after the master's volume knob, which the jar then goes through again
      let loud = 0;
      for (const c of [l, r]) for (let i = 0; i < c.length; i++) { c[i] *= g; loud = Math.max(loud, Math.abs(c[i])); }
      if (loud < 0.001) return null;
      const [L, R] = seal(l, r, this.ac.sampleRate, len);
      return { l: L, r: R, rate: this.ac.sampleRate, body: len, phase: ((s0 % steps) + steps) % steps, bpm: this.tempo.value };
    });
    return { at, len, done, cancel: () => take.cancel() };
  }
  // a rack holding only a jar of `recipe` (a rack doc): one flat channel, so it sounds as the rack did
  jarDoc(recipe, { sample, bars, bpm, phase, name }) {
    return {
      format: RACK_FORMAT, version: 2, instrument: 'studio',
      devices: [{ id: 'jar1', type: 'jar', n: 1, opts: { sample, recipe: plain(recipe), bars, bpm, phase, ...(name && { name }) }, params: {} }],
      channels: [{ id: 'ch1', params: { level: 1, pan: 0, send: 0, mute: 0 } }],
      wires: [['jar1', 'ch1']], spaceFx: [], masterFx: [],
      master: { ...recipe.master }, panel: { ...recipe.panel }, ...(recipe.paint && { paint: plain(recipe.paint) }),
    };
  }
  // This rack with a jar opened: what it holds comes back beside everything else, renamed where a name is taken.
  // move: { x, y } in cells, so they land where the jar was. A jar alone gives its rack back as it was
  opened(id, move = { x: 0, y: 0 }) {
    const jar = this.inst.get(id), recipe = modern(plain(jar.opts.recipe)), now = this.doc();
    const rest = now.devices.filter(d => d.id !== id);
    if (!rest.length) return recipe;
    // who was on SOLO in the jar must not silence what stands beside it now: the others in it are muted instead
    if (recipe.channels.some(c => c.params?.solo)) for (const c of recipe.channels) c.params = { ...c.params, mute: c.params.solo ? 0 : 1, solo: 0 };
    const own = new Set(this.outsOf(id).filter(to => this.channels.some(c => c.id === to) && this.insOf(to).every(f => f === id)));
    const taken = new Set(rest.map(d => d.id)), rows = new Set(now.channels.filter(c => !own.has(c.id)).map(c => c.id)), ids = {}, chs = {};
    for (const d of recipe.devices) {
      let n = d.n ?? 1, to = d.id;
      while (taken.has(to)) to = `${d.type}${++n}`;
      taken.add(to); ids[d.id] = { id: to, n };
    }
    for (const c of recipe.channels) { let n = 1; while (rows.has(`ch${n}`)) n++; rows.add(`ch${n}`); chs[c.id] = `ch${n}`; }
    const rename = x => { if (typeof x !== 'string') return x; if (chs[x]) return chs[x]; const [base, part] = splitId(x); return ids[base] ? ids[base].id + (part ? ':' + part : '') : x; };
    const knob = l => { if (!l) return l; const i = l.indexOf('.'); return ids[l.slice(0, i)] ? ids[l.slice(0, i)].id + l.slice(i) : l; };
    const devices = recipe.devices.map(d => {
      const { id: to, n } = ids[d.id], o = { ...d.opts, n, index: n - 1 };
      if (o.target && o.target !== 'none') o.target = rename(o.target);
      if (o.also) o.also = o.also.map(rename);
      if (o.hands) o.hands = o.hands.map(([slot, t]) => [slot, rename(t)]);
      if (o.hears) o.hears = [rename(o.hears[0]), o.hears[1]];
      if (o.links) o.links = o.links.map(knob);
      if (o.fan) o.fan = o.fan.map(([slot, l]) => [slot, knob(l)]);
      return { ...d, id: to, prefix: to, n, opts: o, x: d.x == null ? d.x : Math.max(0, d.x + move.x), y: d.y == null ? d.y : Math.max(0, d.y + move.y) };
    });
    return {
      ...now,
      devices: [...rest, ...devices],
      channels: [...now.channels.filter(c => !own.has(c.id)), ...recipe.channels.map(c => ({ ...c, id: chs[c.id] }))],
      wires: [...now.wires.filter(w => w[0] !== id && w[1] !== id), ...recipe.wires.map(([a, b, ...port]) => [rename(a), rename(b), ...port])],
      spaceFx: [...now.spaceFx, ...(recipe.spaceFx ?? []).map(rename)], masterFx: [...now.masterFx, ...(recipe.masterFx ?? []).map(rename)],
    };
  }

  // ---------- devices ----------
  nextN(type) { return (this.counts[type] = (this.counts[type] || 0) + 1); }
  // add a device. where: { after: id } plugs an effect in right behind that device;
  // { bus: 'space' | 'master' }; nothing: on its own
  add(type, { id, n, opts, params, where, x, y } = {}) {
    const cls = TYPES[type];
    n ??= this.nextN(type);
    if (n > (this.counts[type] || 0)) this.counts[type] = n;
    id ??= `${type}${n}`;
    while (this.inst.has(id)) id = `${type}${(n = this.nextN(type))}`;
    opts = { ...DEFAULT_OPTS[type]?.(n), ...(type === 'nebula' && where?.bus === 'space' ? { wetOnly: true } : {}), ...opts, n, index: n - 1 };
    const inst = { id, type, prefix: id, n, opts, p: declare(cls, id, opts), dev: null, x, y, unsubs: [] };
    inst.parts = partsOf(inst);
    for (const [k, v] of Object.entries(params ?? (typeof FRESH[type] === 'function' ? FRESH[type](this) : FRESH[type]) ?? {})) inst.p[k]?.set(v, 'restore');
    this.inst.set(id, inst);
    if (where?.bus) this.busFx(where.bus).push(id);
    else if (where?.after && this.inst.has(where.after)) {
      this.wires = [...this.wires.map(([a, ...b]) => [a === where.after ? id : a, ...b]), [where.after, id]];
    }
    if (this.ac) this.build(inst);
    this.changed();
    return inst;
  }
  addChannel(id, params) {
    if (!id) { let n = 1; while (this.channels.some(c => c.id === `ch${n}`)) n++; id = `ch${n}`; }
    const ch = { id, p: declare(Channel, id), dev: null };
    if (params) for (const [k, v] of Object.entries(params)) ch.p[k]?.set(v, 'restore');
    this.channels.push(ch);
    this.channels.sort((a, b) => a.id.slice(2) - b.id.slice(2));
    ch.p.solo.on(() => this.hush());
    if (this.ac) ch.dev = this.make(Channel, ch);
    if (ch.p.solo.value) this.hush();
    return ch;
  }
  // a copy with the same settings, plugged into the same effects, or on a mixer row of its own set like this one
  duplicate(id) {
    const { type, opts, p } = this.inst.get(id), vals = q => Object.fromEntries(Object.entries(q).map(([k, x]) => [k, x.base]));
    let copy;
    this.batch(() => {
      copy = this.add(type, { opts: plain(opts), params: vals(p) });
      if (this.isAudio(id) && !this.busOf(id)) for (const [from, to, ...port] of this.wires.filter(w => splitId(w[0])[0] === id)) {
        const row = this.channels.find(c => c.id === to), part = splitId(from)[1];
        this.wires.push([part ? `${copy.id}:${part}` : copy.id, row ? this.addChannel(null, vals(row.p)).id : to, ...port]);
      }
    });
    return copy;
  }
  // an effect taken out leaves its neighbours connected
  remove(id) {
    const inst = this.inst.get(id);
    if (!inst) return;
    this.detach(id);
    const plays = isPlayer(inst.type) ? this.seqTargets(id) : [];
    this.inst.delete(id);
    for (const t of plays) if (t.p.plays?.base === NOTES && !this.played(t.id)) this.suits(t.id, ALWAYS);      // a TEXTURE goes on by itself
    // a CHANCE, PHRASING or SCALER taken out: whatever played through it plays what it played
    if (handsOn(inst.type)) for (const i of [...this.inst.values()]) if ([i.opts.target, ...(i.opts.also ?? [])].includes(id)) {
      const now = [i.opts.target, ...(i.opts.also ?? [])].flatMap(t => (t === id ? plays.map(q => q.id) : [t])), [first, ...also] = new Set(now);
      i.opts.target = first ?? 'none'; if (also.length) i.opts.also = also; else delete i.opts.also;
    }
    // what played it and others too goes on with the others
    for (const i of this.inst.values()) {
      if (!i.opts.also) continue;
      const left = [i.opts.target, ...i.opts.also].filter(t => splitId(t)[0] !== id);
      if (left.length > i.opts.also.length) continue;
      i.opts.target = left[0] ?? i.opts.target;
      if (left.length > 1) i.opts.also = left.slice(1); else delete i.opts.also;
    }
    this.retire(inst);
    this.changed();
  }
  // out of the signal path: whatever fed it now feeds what it fed
  detach(id) {
    const ins = this.insOf(id), outs = this.wires.filter(w => w[0] === id).map(w => w.slice(1));
    // a SPLITTER: they go on to every effect it fed, but to one mixer channel only, or they'd be louder than before
    if (hasOuts(this.inst.get(id)?.type)) {
      for (const w of this.partWires(id)) if (this.inst.has(w[1]) || !outs.some(o => !this.inst.has(o[0]))) outs.push(w.slice(1));
      this.wires = this.wires.filter(w => splitId(w[0])[0] !== id);
    }
    this.wires = [...this.wires.filter(w => !w.includes(id)), ...ins.flatMap(a => outs.map(b => [a, ...b]))];
    for (const bus of ['space', 'master']) { const l = this.busFx(bus), i = l.indexOf(id); if (i >= 0) l.splice(i, 1); }
  }
  // unplug first (cables fade out), then free the nodes and the params
  retire(obj) {
    obj.unsubs?.forEach(u => u());
    obj.level?.stop?.();
    const dev = obj.dev;
    setTimeout(() => dev?.dispose(), 120);
    Object.values(obj.p).forEach(p => undefine(p.id));
    if (obj.p.solo?.value) this.hush();
    // unplug cables that went to it
    const ids = new Set(Object.values(obj.p).map(p => p.id));
    for (const i of this.inst.values()) if (this.linksOf(i.id).some(l => ids.has(l[1]))) this.lay(i, this.linksOf(i.id).filter(l => !ids.has(l[1])));
  }

  // ---------- audio cables ----------
  isAudio(id) { const i = this.inst.get(id); return !!i && (isSource(i.type) || isEffect(i.type)); }
  busFx(bus) { return bus === 'space' ? this.spaceFx : this.masterFx; }
  busOf(id) { return this.spaceFx.includes(id) ? 'space' : this.masterFx.includes(id) ? 'master' : null; }
  insOf(id) { return this.wires.filter(w => w[1] === id).map(w => w[0]); }
  outsOf(id) { return this.wires.filter(w => w[0] === id).map(w => w[1]); }
  partWires(id) { return this.wires.filter(w => splitId(w[0])[1] && splitId(w[0])[0] === id); }
  // everything that feeds this effect or row, in signal order
  upstream(id, seen = new Set()) {
    const [base, part] = splitId(id);
    if (part && hasOuts(this.inst.get(base)?.type) && !seen.has(base)) { this.upstream(base, seen); seen.add(base); }      // an OUT of a SPLITTER carries all that goes into it
    for (const a of this.insOf(id)) if (!seen.has(a)) { this.upstream(a, seen); seen.add(a); }
    return [...seen];
  }
  // the mixer rows a device ends up in
  // (a part that isn't plugged in anywhere goes the way of its module)
  rowsOf(id) { if (splitId(id)[1] && !this.outsOf(id).length) id = splitId(id)[0]; const outs = this.outsOf(id); if (hasOuts(this.inst.get(id)?.type) && !splitId(id)[1]) outs.push(...this.partWires(id).map(w => w[1])); const r = outs.flatMap(b => this.channels.find(c => c.id === b) ?? this.rowsOf(b)); return [...new Set(r)]; }
  channelOf(id) { return this.rowsOf(id)[0]; }
  // is a channel not heard: with any on SOLO only those are (a muted one too), else MUTE decides. Whatever only counts when heard asks here, never MUTE itself
  hushed(p) { return this.channels.some(c => c.p.solo.value) ? !p.solo.value : !!p.mute.value; }
  silent(id) { const row = this.channelOf(id); return !!row && this.hushed(row.p); }
  hush() { for (const c of this.channels) c.dev?.apply(); }      // one SOLO changes what all the others do
  // where a new effect for this device goes: behind the effects that are only for it
  endOf(id) {
    for (;;) {
      const o = this.outsOf(id);
      if (o.length !== 1 || !this.inst.has(o[0]) || this.insOf(o[0]).length !== 1) return id;
      id = o[0];
    }
  }
  // '' if this cable fits, else why not. to: an effect, or a mixer row
  whyNot(from, to) {
    if (!this.isAudio(from)) return 'it makes no sound';
    if (this.channels.some(c => c.id === to)) return '';
    const b = this.inst.get(to);
    if (!b || !isEffect(b.type)) return 'it has no audio input';
    if (this.busOf(to)) return this.busOf(to) === 'space' ? 'it is on the reverb bus: use the row\'s reverb knob' : 'it is on the master';
    if (from === to || this.upstream(from).includes(to)) return 'that would make a loop';
    return '';
  }
  // plug one device into another. add: keep its other cables; only: replace just the cable to there; port: 'b' and so on = another input than the first
  plug(from, to, { add = false, only = null, port = null } = {}) {
    if (this.whyNot(from, to)) return false;
    const second = otherSocket(this.inst.get(to)?.type, port) ? [port] : [];
    this.offBus(from);
    const was = this.outsOf(from), row = was.length === 1 && this.channels.find(c => c.id === was[0]);
    // an effect nothing was plugged into takes over the sound's mixer row, with its settings
    if (!add && row && this.insOf(row.id).length === 1 && this.inst.has(to) && !this.insOf(to).length)
      this.wires = this.wires.map(([a, b, ...p]) => [a, a === to && this.insOf(b).length === 1 && !this.inst.has(b) ? row.id : b, ...p]);
    this.wires = [...this.wires.filter(([a, b]) => !(a === from && (b === to || (only ? b === only : !add)))), [from, to, ...second]];
    this.changed();
    return true;
  }
  // pull out one cable, or all of them: back to a mixer row of its own. false: it already was
  unplug(from, to = null) {
    const bus = this.offBus(from), outs = this.outsOf(from);
    const own = outs.find(b => !this.inst.has(b) && this.insOf(b).length === 1);
    if (!bus && !to && (splitId(from)[1] ? !outs.length : outs.length === 1 && own)) return false;
    this.wires = this.wires.filter(([a, b]) => a !== from || (to ? b !== to : b === own && !splitId(from)[1]));
    this.changed();
    return true;
  }
  // put an effect on the reverb bus or the master
  toBus(id, bus) {
    if (noBus(this.inst.get(id).type)) return;
    this.detach(id);
    this.busFx(bus).push(id);
    this.wetOnly(id, bus === 'space');
    this.changed();
  }
  // TSALAL MACHINE's MANESS: from wherever it is to the very end of the master, and back between the cables it had (inst.was: not saved; without it, it comes back with nothing plugged in)
  maness(id) {
    const i = this.inst.get(id), on = this.busOf(id) !== 'master';
    if (on) { i.was = { ins: this.wires.filter(w => w[1] === id).map(w => w[0]), outs: this.wires.filter(w => w[0] === id).map(w => w.slice(1)) }; this.toBus(id, 'master'); return true; }
    const { ins, outs } = i.was ?? { ins: [], outs: [] }; i.was = null; this.offBus(id);
    const real = ([b]) => this.channels.some(c => c.id === b) || (this.inst.has(b) && !this.busOf(b)), now = a => this.wires.filter(w => w[0] === a).map(w => w.slice(1));
    let from = ins.filter(a => this.inst.has(splitId(a)[0]) && !this.busOf(a)), to = outs.filter(real); if (!to.length && from.length) to = now(from[0]);      // what it fed is gone: it goes where its first sound goes now
    from = from.filter(a => now(a).some(([b]) => to.some(o => o[0] === b)));                                                                                  // one that was plugged in elsewhere meanwhile stays there
    if (from.length && !to.some(([b]) => from.some(a => a === b || this.upstream(a).includes(b)))) this.wires = [...this.wires.filter(([a, b]) => !(from.includes(a) && to.some(o => o[0] === b))), ...from.map(a => [a, id]), ...to.map(o => [id, ...o])];
    this.changed();
    return false;
  }
  offBus(id) {
    if (!this.busOf(id)) return false;
    this.detach(id);
    this.wetOnly(id, false);
    return true;
  }
  wetOnly(id, on) {
    const i = this.inst.get(id);
    if (i.type !== 'nebula' || !!i.opts.wetOnly === on) return;
    i.opts.wetOnly = on;
    if (i.dev) { i.dev.wetOnly = on; i.dev.apply(); }
  }
  // every sound and effect leads somewhere, and every row has something in it
  tidy() {
    const seen = new Set(), real = id => this.inst.has(id) || this.channels.some(c => c.id === id);
    this.wires = this.wires.filter(([a, b]) => real(a) && real(b) && !this.busOf(a) && !seen.has(a + '>' + b) && seen.add(a + '>' + b));
    for (const ch of this.channels.filter(c => !this.insOf(c.id).length)) { this.channels.splice(this.channels.indexOf(ch), 1); this.retire(ch); }
    for (const id of this.inst.keys()) if (this.isAudio(id) && !this.busOf(id) && !this.outsOf(id).length) this.wires.push([id, this.addChannel().id]);
  }

  // ---------- audio ----------
  make(cls, obj) {
    const dev = new cls(this, obj.p, obj.opts || {});
    Object.assign(dev, { id: obj.id });
    return dev;
  }
  build(inst) { inst.dev = this.make(TYPES[inst.type], inst); if (inst.dev.ready) inst.dev.ready(); }
  // PAINT IS HEARD: a painted module's sound goes through strokes (kit/worklets/strokes.js) right behind its OUT, so cables, meters and recordings all get it.
  // How much: the PAINT knob, times how much of the module is painted (opts.cover, 0..1, from paint.js). Nothing is put in before it's needed
  strokes() {
    if (!this.graph) return;
    for (const inst of this.inst.values()) {
      const amount = +(this.heard.value * Math.max(0, Math.min(1, +inst.opts.cover || 0)) ** 0.6).toFixed(3); if (!inst.dev) continue;
      const devs = [inst.dev, ...[...inst.parts?.values() ?? []].filter(p => amount && this.wires.some(w => w[0] === p.id) || p.dev?.brush).map(p => p.dev)].filter(Boolean);
      for (const dev of devs) for (const [name, out] of Object.entries(dev.outs)) {
        if (out.kind !== 'audio' || !(out.node instanceof AudioNode)) continue;
        if (dev.brush?.[name]) { const b = dev.brush[name]; if (b.amount !== amount) { b.amount = amount; b.node.port.postMessage({ amount }); } continue; }
        if (!amount) continue;
        let seed = 7; for (const c of `${inst.id}${dev.id ?? ''}${name}`) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
        const plain = out.node, node = new AudioWorkletNode(this.ac, 'hb-strokes', { outputChannelCount: [2], channelCount: 2, channelCountMode: 'explicit', processorOptions: { seed, amount: 0 } });
        (dev.brush ??= {})[name] = { node, amount }; plain.connect(node); (dev.tracked ??= []).push(node);
        // it is silent until it runs: only then the cables move over, in one go, and it comes in softly
        node.port.onmessage = () => {
          if (this.inst.get(inst.id) !== inst || inst.dev?.outs !== devs[0].outs) return; out.node = node;
          for (const c of this.graph.cables) if (c.from === dev && c.outName === name && c.g) { node.connect(c.g); plain.disconnect(c.g); }
          node.port.postMessage({ amount: dev.brush[name].amount });
        };
      }
    }
  }

  context() { return new AudioContext({ latencyHint: 'interactive' }); }      // latency.js puts its own here: another buffer, or the sound helper. `quick` = somebody plays live (pipout.js)
  async init() {
    const made = this.context(), ac = (this.ac = made.then ? await made : made);
    await Promise.all(['shifter', 'crusher', 'capture', 'freeze', 'clip', 'repeat', 'strike', 'ripples', 'players', 'tanpura', 'bansuri', 'tabla', 'sitar', 'khuur', 'piano', 'house', 'bass', 'singer', 'tape', 'band', 'dub', 'riddim', 'ethio', 'chicha', 'delta', 'industrial', 'captive', 'wreck', 'glitch', 'slime', 'trem', 'reel', 'chatter', 'space-band', 'tiny', 'strokes', 'quickcomp', ...Object.values(TYPES).flatMap(t => t.worklets ?? [])].map(w => ac.audioWorklet.addModule(new URL(`../../kit/worklets/${w}.js`, import.meta.url))));
    this.graph = new Graph(ac);
    this.master.dev = this.make(PipOut, this.master);
    this.space = { id: 'space', dev: this.make(Bus, { id: 'space', p: {} }) };
    for (const ch of this.channels) ch.dev = this.make(Channel, ch);
    for (const inst of this.inst.values()) this.build(inst);
    this.analyser = this.master.dev.analyser;
    this.meters = this.master.dev.meters;
    this.recorder = await createRecorder(ac, this.master.dev.comp);
    this.rewire();
    const every = [[20, () => this.modulate()], [50, () => {
      const now = this.ac.currentTime;
      this.clock(now, now + 0.15);
      for (const i of this.inst.values()) i.dev?.tick?.(now, now + 0.15);
    }]];
    for (const [ms, go] of every) setInterval(go, ms);
    if (ac instanceof AudioContext) keepTime(every);      // also while the page is covered (not when a rack is only worked out, lab/room)
  }
  // a module that came along while the page runs (devices/gifts.js)
  async learn(type) { if (!this._init) return; await this._init; for (const w of TYPES[type].worklets ?? []) await this.ac.audioWorklet.addModule(new URL(`../../kit/worklets/${w}.js`, import.meta.url)); }
  async start() {
    this._init ??= this.init();
    await this._init;
    // waking up while still falling asleep leaves the clock standing still: wait until it sleeps
    clearTimeout(this.rest);
    await this.asleep;
    await this.ac.resume();
    Object.assign(this.beat, { step: 0, next: null, heard: [] });
    this.running = true;
    this.master.dev.apply();
  }
  stop() {
    this.running = false;
    for (const i of this.inst.values()) i.dev?.allNotesOff?.();
    this.master.dev?.apply();
    clearTimeout(this.rest);
    this.rest = setTimeout(() => { if (!this.running && !this.recorder?.recording) this.asleep = this.ac?.suspend(); }, 600);
  }

  // the cables the current layout needs: [fromObj, out, toObj, in]
  wanted() {
    const D = id => this.inst.get(id)?.dev, out = [], chain = (from, ids, to, inName = 'in') => {
      let prev = from;
      for (const id of ids) { const d = D(id); if (!d) continue; out.push([prev[0], prev[1], d, 'in']); prev = [d, 'out']; }
      out.push([prev[0], prev[1], to, inName]);
    };
    const M = this.master.dev, S = this.space.dev;
    for (const ch of this.channels) if (ch.dev) out.push([ch.dev, 'out', M, 'in'], [ch.dev, 'send', S, 'in']);
    for (const [a, b, port] of this.wires) { const to = D(b) ?? this.channels.find(c => c.id === b)?.dev; if (D(a) && to) out.push([D(a), 'out', to, port ?? 'in']); }
    chain([S, 'out'], this.spaceFx, M, 'space');
    if (this.masterFx.some(D)) chain([M, 'send'], this.masterFx, M, 'return');
    return out;
  }
  rewire() {
    if (!this.graph) return;
    const want = this.wanted(), same = (c, w) => c.from === w[0] && c.outName === w[1] && c.to === w[2] && c.inName === w[3];
    for (const c of [...this.graph.cables]) {
      const i = want.findIndex(w => same(c, w));
      if (i < 0) this.graph.disconnect(c); else want.splice(i, 1);
    }
    for (const w of want) this.graph.connect(...w);
    this.strokes();
    for (const i of this.inst.values()) if (i.dev?.split) i.dev.split(new Set(this.wires.map(w => splitId(w[0])).filter(([a, part]) => a === i.id && part).map(q => q[1])));
  }

  // ---------- saves (rack doc v2) ----------
  // after any change to the rack. Inside batch(), only once, at the end
  changed() {
    if (this.quiet) return;
    this.tidy();
    this.keepHearing();
    this.rewire();
    this.dispatchEvent(new Event('change'));
  }
  batch(fn) { this.quiet = true; try { fn(); } finally { this.quiet = false; } this.changed(); }
  doc() {
    const vals = p => Object.fromEntries(Object.entries(p).map(([k, q]) => [k, q.base]));
    return {
      format: RACK_FORMAT, version: 2, instrument: 'studio',
      devices: [...this.inst.values()].map(i => ({ id: i.id, type: i.type, prefix: i.prefix, n: i.n, opts: plain(i.opts), params: vals(i.p), x: i.x, y: i.y })),
      channels: this.channels.map(c => ({ id: c.id, params: vals(c.p) })),
      wires: this.wires.map(w => [...w]),
      spaceFx: [...this.spaceFx], masterFx: [...this.masterFx],   // copies: a doc must survive clearing the rack
      master: vals(this.master.p),
      panel: { key: this.keyHz.base, tempo: this.tempo.base, swing: this.swing.base, ...(this.heard.base && { heard: this.heard.base }) },
      ...(Object.keys(this.paint).length && { paint: plain(this.paint) }),      // what isn't a module and is painted (paint.js): mixer, top bar, rails
    };
  }
  paint = {};      // where → strokes
  // an empty rack with every mixer and panel knob at its default
  blank() {
    const start = p => Object.fromEntries(Object.entries(p).map(([k, q]) => [k, q.default]));
    return { devices: [], channels: [], master: start(this.master.p), panel: { key: this.keyHz.default } };
  }
  clear() {
    this.batch(() => {
      const gone = [...this.inst.values()];
      this.inst.clear();
      this.wires = []; this.spaceFx = []; this.masterFx = []; this.paint = {};
      gone.forEach(i => this.retire(i));
    });
    this.counts = {};
  }
  load(doc) { this.clear(); this.apply(doc); }
  // become this rack, touching only what differs (so undo doesn't interrupt the sound)
  apply(doc) {
    doc = modern(doc); this.paint = plain(doc.paint ?? {});
    if (doc.devices.some(d => !TYPES[d.type])) { const known = doc.devices.filter(d => TYPES[d.type]), ids = new Set([...known, ...doc.channels].map(d => d.id)); doc = { ...doc, devices: known, wires: doc.wires.filter(([a, b]) => ids.has(splitId(a)[0]) && ids.has(b)) }; }      // a module this page doesn't have
    this.batch(() => {
      const want = new Set(doc.devices.map(d => d.id)), rows = new Map(doc.channels.map(c => [c.id, c]));
      for (const i of [...this.inst.values()]) if (!want.has(i.id)) { this.inst.delete(i.id); this.retire(i); }
      for (const c of this.channels.filter(c => !rows.has(c.id))) { this.channels.splice(this.channels.indexOf(c), 1); this.retire(c); }
      const put = (p, vals = {}) => { for (const [k, q] of Object.entries(p)) if (k in vals) q.set(vals[k], 'restore'); };
      for (const c of rows.values()) { const have = this.channels.find(x => x.id === c.id); if (have) put(have.p, c.params); else this.addChannel(c.id, c.params); }
      for (const d of doc.devices) {
        const i = this.inst.get(d.id);
        if (!i) { this.add(d.type, plain(d)); continue; }
        put(i.p, d.params);
        Object.assign(i, { x: d.x, y: d.y });
        const { sample, beat, cues } = i.opts;
        for (const k of Object.keys(i.opts)) if (k !== 'shape' && !(k in (d.opts ?? {}))) delete i.opts[k];
        Object.assign(i.opts, plain(d.opts ?? {}));
        if (i.opts.sample !== sample) i.dev?.recall();
        if (JSON.stringify(i.opts.beat) !== JSON.stringify(beat)) i.dev?.apply();
        if (JSON.stringify(i.opts.cues) !== JSON.stringify(cues)) i.dev?.recue?.();
      }
      // links last: removing a device clears the cables that went to it
      for (const d of doc.devices) if (d.opts?.links) { const { opts } = this.inst.get(d.id); opts.links = [...d.opts.links]; if (d.opts.fan) opts.fan = plain(d.opts.fan); }
      const order = doc.devices.map(d => this.inst.get(d.id));
      this.inst.clear();
      order.forEach(i => this.inst.set(i.id, i));
      this.wires = doc.wires.map(w => [...w]);
      this.spaceFx = [...doc.spaceFx ?? []].filter(id => this.inst.has(id));
      this.masterFx = [...doc.masterFx ?? []].filter(id => this.inst.has(id));
      for (const i of order) if (i.dev && i.type === 'nebula') { i.dev.wetOnly = !!i.opts.wetOnly; i.dev.apply(); }
      put(this.master.p, doc.master);
      if (doc.panel?.key) this.keyHz.set(doc.panel.key, 'restore');
      for (const k of ['tempo', 'swing', 'heard']) this[k].set(doc.panel?.[k] ?? this[k].default, 'restore');
    });
    this.dispatchEvent(new Event('links'));
  }
}

// racks saved before audio cables: each channel listed its sources and effects. Same routing, but
// sounds that only shared a row get a row each (same settings, so it sounds the same)
function modern(doc) {
  if (doc.wires) return doc;
  const channels = [], wires = [], known = new Set(doc.devices.map(d => d.id));
  const used = new Set((doc.channels ?? []).map(c => c.id)), linked = id => doc.devices.some(d => d.opts?.links?.some(l => l?.startsWith(id + '.')));
  const free = () => { let n = 1; while (used.has(`ch${n}`)) n++; used.add(`ch${n}`); return `ch${n}`; };
  for (const c of doc.channels ?? []) {
    const src = c.sources.filter(s => known.has(s)), fx = c.fx.filter(f => known.has(f));
    channels.push({ id: c.id, params: c.params });
    if (!fx.length && !linked(c.id)) {
      src.forEach((s, i) => { const id = i ? free() : c.id; if (i) channels.push({ id, params: c.params }); wires.push([s, id]); });
      continue;
    }
    for (const s of src) wires.push([s, fx[0] ?? c.id]);
    fx.forEach((f, i) => wires.push([f, fx[i + 1] ?? c.id]));
  }
  return { ...doc, channels, wires };
}

// a copy that can be saved, without the live voice shape a drone may hold (settings called 'shape' are numbers: keep them)
const plain = o => JSON.parse(JSON.stringify(o, (k, v) => (k === 'shape' && typeof v === 'object' ? undefined : v)));
const FIXED = v => ({ value: v, option: v, on: () => () => {} });
const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const fmt0 = hz => { const m = Math.round(69 + 12 * Math.log2(hz / 440)); return NOTE[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); };
export { fullId };
