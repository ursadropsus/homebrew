// Device faces: the front panel of each device type, for any instance in a rack.
// FACES[type] = {
//   family, label, size: [cols, rows] in rack cells (dimension is part of the character:
//   each family has its own form factor), model, icon, jp, deco, theme(n),
//   html(q)   panel markup; q(local) → the instance's full param id
//   mount(el, inst, host)  wire screens and controls. inst: { p, n, dev (live device or null),
//     on() (host running and the device built), meter() (its channel's analyser), unsubs }
//     mount may set inst.level (0..1 getter) for the sound-reactive glow
//   body      set when the device has its own body (devices/bodies/) instead of a plate: a class name
// }
import delayBody from './bodies/delay.js';
import driveBody from './bodies/drive.js';
import videoBody from './bodies/video.js';
import lfoBody from './bodies/lfo.js';
import envBody from './bodies/env.js';
import followBody from './bodies/follow.js';
import drumsBody from './bodies/drums.js';
import melodyBody from './bodies/melody.js';
import arpBody from './bodies/arp.js';
import chordsBody from './bodies/chords.js';
import antsBody from './bodies/ants.js';
import sugarBody from './bodies/sugar.js';
import rollBody from './bodies/roll.js';
import loomBody from './bodies/loom.js';
import chanceBody from './bodies/chance.js';
import scalerBody from './bodies/scaler.js';
import phraseBody from './bodies/phrase.js';
import tremBody from './bodies/trem.js';
import eqBody from './bodies/eq.js';
import compBody from './bodies/comp.js';
import blipBody from './bodies/blip.js';
import nebulaBody from './bodies/nebula.js';
import sproutBody from './bodies/sprout.js';
import puffBody from './bodies/puff.js';
import polyBody from './bodies/poly.js';
import strikeBody from './bodies/strike.js';
import orchestraBody from './bodies/orchestra.js';
import marblesBody from './bodies/marbles.js';
import pinballBody from './bodies/pinball.js';
import ripplesBody from './bodies/ripples.js';
import ensembleBody from './bodies/ensemble.js';
import samplerBody from './bodies/sampler.js';
import seqBody from './bodies/seq.js';
import airBody from './bodies/air.js';
import pitchBody from './bodies/pitch.js';
import freezeBody from './bodies/freeze.js';
import repeatBody from './bodies/repeat.js';
import crossBody from './bodies/cross.js';
import zapBody from './bodies/zap.js';
import jarBody from './bodies/jar.js';
import discBody from './bodies/disc.js';
import cassetteBody from './bodies/cassette.js';
import chatterBody from './bodies/chatter.js';
import spaceBody from './bodies/space.js';
import tanpuraBody from './bodies/tanpura.js';
import bansuriBody from './bodies/bansuri.js';
import sitarBody from './bodies/sitar.js';
import khuurBody from './bodies/khuur.js';
import pipesBody from './bodies/pipes.js';
import fiddleBody from './bodies/fiddle.js';
import banjoBody from './bodies/banjo.js';
import uprightBody from './bodies/upright.js';
import crowdBody from './bodies/crowd.js';
import pianoBody from './bodies/piano.js';
import pianosBody from './bodies/pianos.js';
import guitarBody from './bodies/guitar.js';
import tablaBody from './bodies/tabla.js';
import houseBody from './bodies/house.js';
import brokenBody from './bodies/broken.js';
import bassBody from './bodies/bass.js';
import singerBody from './bodies/singer.js';
import bandBody from './bodies/band.js';
import dubBody from './bodies/dub.js';
import riddimBody from './bodies/riddim.js';
import ethioBody from './bodies/ethio.js';
import chichaBody from './bodies/chicha.js';
import deltaBody from './bodies/delta.js';
import industrialBody from './bodies/industrial.js';
import captiveBody from './bodies/captive.js';
import wreckBody from './bodies/wreck.js';
import swarmBody from './bodies/swarm.js';
import tsalalBody from './bodies/tsalal.js';
import choirBody from './bodies/choir.js';
import harmonizerBody from './bodies/harmonizer.js';
import robotBody from './bodies/robot.js';
import glitchBody from './bodies/glitch.js';
import combineBody from './bodies/combine.js';
import splitBody from './bodies/split.js';
import tinydrumsBody from './bodies/tinydrums.js';
import tinytuneBody from './bodies/tinytune.js';
import tinyfxBody from './bodies/tinyfx.js';
import tinybassBody from './bodies/tinybass.js';
import tinynoiseBody from './bodies/tinynoise.js';
import tinygameBody from './bodies/tinygame.js';
import tapperBody from './bodies/tapper.js';
import timerBody from './bodies/timer.js';
import worldBody from './bodies/world.js';
import foodBody from './bodies/food.js';
import tapeBody from './bodies/tape.js';
import drawpadBody from './bodies/drawpad.js';
import gamepadBody from './bodies/gamepad.js';
import midikeysBody from './bodies/midikeys.js';
import slimeBody from './bodies/slime.js';
import firefliesBody from './bodies/fireflies.js';
import polypBody from './bodies/polyp.js';

export const FACES = {
  blip: {
    family: 'voice', label: 'voice', model: 'DRONE', icon: 'robot', jp: 'ドローン', deco: 'vent',
    theme: n => `blip${((n - 1) % 4) + 1}`,
    blurb: 'a steady, layered tone',
    ...blipBody,
  },

  air: {
    family: 'instrument', label: 'air', model: 'NOISE', icon: 'cloud', jp: 'ノイズ', deco: 'grille',
    theme: () => 'wobble',
    blurb: 'soft noise, like wind',
    ...airBody,
  },

  sprout: {
    family: 'instrument', label: 'layer', model: 'TEXTURE', icon: 'sprout', jp: 'テクスチャ', deco: 'cart',
    theme: () => 'sprout',
    blurb: 'background sounds: glass, choir, waves',
    ...sproutBody,
  },

  melody: {
    family: 'instrument', label: 'lead', model: 'LEAD', icon: 'note', jp: 'リード', deco: 'dots',
    theme: () => 'melody',
    blurb: 'a melody synth you play',
    ...melodyBody,
  },

  puff: {
    family: 'effect', label: 'filter', model: 'FILTER', icon: 'cloud', jp: 'フィルター', deco: 'grille',
    theme: () => 'puff',
    blurb: 'darkens the sound and sweeps it',
    ...puffBody,
  },

  ensemble: {
    family: 'effect', label: 'chorus', model: 'CHORUS', icon: 'wave', jp: 'コーラス', deco: 'dots',
    theme: () => 'wobble',
    blurb: 'makes it wider and thicker',
    ...ensembleBody,
  },

  nebula: {
    family: 'effect', label: 'space', model: 'REVERB', icon: 'star', jp: 'リバーブ', deco: 'stripes',
    theme: () => 'nebula',
    blurb: 'puts it in a big space, with echoes',
    ...nebulaBody,
  },

  zap: {
    family: 'effect', label: 'fx', model: 'MULTI-FX', icon: 'bow', jp: 'エフェクト', deco: 'stripes',
    theme: () => 'zap',
    blurb: 'phaser, old tape, bitcrush and more',
    ...zapBody,
  },

  drums: {
    family: 'instrument', label: 'drums', model: 'DRUMS', icon: 'drum', jp: 'ドラム', deco: 'vent',
    theme: () => 'drums',
    blurb: 'a drum machine: make beats, or grab one. Every drum has an OUT of its own',
    ...drumsBody,
  },

  seq: {
    family: 'player', label: 'sequencer', model: 'SEQUENCER', icon: 'steps', jp: 'シーケンサー', deco: 'dots',
    theme: () => 'seq',
    blurb: 'plays a LEAD or SAMPLER for you',
    ...seqBody,
  },

  delay: {
    family: 'effect', label: 'delay', model: 'DELAY', icon: 'echo', jp: 'ディレイ', deco: 'dots',
    theme: () => 'delay',
    blurb: 'echoes in time with the tempo',
    ...delayBody,
  },

  drive: {
    family: 'effect', label: 'drive', model: 'DRIVE', icon: 'flame', jp: '歪み', deco: 'vent',
    theme: () => 'drive',
    blurb: 'warmth, up to heavy distortion',
    ...driveBody,
  },

  eq: {
    family: 'effect', label: 'eq', model: 'EQ', icon: 'sliders', jp: 'イコライザー', deco: 'grille',
    theme: () => 'eq',
    blurb: 'more or less bass, middle and treble',
    ...eqBody,
  },

  comp: {
    family: 'effect', label: 'compressor', model: 'COMPRESSOR', icon: 'press', jp: 'コンプ', deco: 'grille',
    theme: () => 'comp',
    blurb: 'evens out loud and quiet',
    ...compBody,
  },

  lfo: {
    family: 'mover', label: 'lfo', model: 'LFO', icon: 'wave', jp: 'モジュレーション', deco: 'grille',
    theme: () => 'lfo',
    blurb: 'moves knobs by itself: plug its cables into them',
    ...lfoBody,
  },

  env: {
    family: 'mover', label: 'envelope', model: 'ENVELOPE', icon: 'envelope', jp: 'エンベロープ', deco: 'vent',
    theme: () => 'env',
    blurb: 'moves knobs on every note, drum hit or beat',
    ...envBody,
  },

  arp: {
    family: 'player', label: 'arpeggiator', model: 'ARPEGGIATOR', icon: 'arp', jp: 'アルペジオ', deco: 'dots',
    theme: () => 'arp',
    blurb: 'turns held keys into a running pattern',
    ...arpBody,
  },
  chords: {
    family: 'player', label: 'chords', model: 'CHORDS', icon: 'chord', jp: 'コード', deco: 'dots',
    theme: () => 'arp',
    blurb: 'one key, one chord: steers the synths and the bass together',
    ...chordsBody,
  },
  roll: {
    family: 'player', label: 'piano roll', model: 'PIANO ROLL', icon: 'arp', jp: '自動ピアノ', deco: 'dots',
    theme: () => 'arp',
    blurb: 'plays Debussy on the PIANO as a pianist would, and with DREAM goes on from there by itself',
    ...rollBody,
  },
  ants: {
    family: 'player', label: 'ant farm', model: 'ANT FARM', icon: 'arp', jp: '蟻の巣', deco: 'dots',
    theme: () => 'arp',
    blurb: 'ants that find a tune: they follow scent from crumb to crumb, carry crumbs home, or dig a nest that plays',
    ...antsBody,
  },
  sugar: {
    family: 'player', label: 'sugar jar', model: 'SUGAR JAR', icon: 'arp', jp: '砂糖つぼ', deco: 'dots',
    theme: () => 'arp',
    blurb: 'hangs under an ANT FARM: the sugar its ants carry home falls in, on the beat, as notes. Every place has another sugar; pressed into cubes, a SLIME eats it and changes',
    ...sugarBody,
  },
  loom: {
    family: 'player', label: 'loom', model: 'LOOM', icon: 'arp', jp: '織機', deco: 'dots',
    theme: () => 'arp',
    blurb: 'weaves cloth and plays the pattern: as small chords, or as a melody that follows the shapes',
    ...loomBody,
  },
  chance: {
    family: 'player', label: 'chance', model: 'CHANCE', icon: 'arp', jp: 'チャンス', deco: 'dots',
    theme: () => 'arp',
    blurb: 'throws dice for every note between a sequencer and a synth',
    ...chanceBody,
  },
  phrase: {
    family: 'player', label: 'phrasing', model: 'PHRASING', icon: 'arp', jp: 'フレーズ', deco: 'dots',
    theme: () => 'arp',
    blurb: 'goes between a sequencer and an instrument and plays the tune like a person: joins notes into phrases, shapes them, and breathes in between',
    ...phraseBody,
  },
  scaler: {
    family: 'player', label: 'scaler', model: 'SCALER', icon: 'arp', jp: 'おんかい', deco: 'dots',
    theme: () => 'arp',
    blurb: 'goes between a sequencer or your keys and an instrument, and lets only the notes of one scale through: blues, phrygian, lydian and many more',
    ...scalerBody,
  },
  trem: {
    family: 'effect', label: 'tremolo', model: 'TREMOLO', icon: 'wave', jp: 'トレモロ', deco: 'dots',
    theme: () => 'wobble',
    blurb: 'turns the sound up and down in time, or from side to side',
    ...tremBody,
  },
  combine: {
    family: 'effect', label: 'combiner', model: 'COMBINER', icon: 'cross', jp: 'まとめ', deco: 'dots',
    theme: () => 'comp',
    blurb: 'four sounds in, one cable out, and nothing done to them. For whatever takes only one cable',
    ...combineBody,
  },
  split: {
    family: 'effect', label: 'splitter', model: 'SPLITTER', icon: 'cross', jp: 'わけわけ', deco: 'dots',
    theme: () => 'comp',
    blurb: 'one sound in, four cables out, each as loud as you like. Send the same sound to several places at once',
    ...splitBody,
  },
  tinydrums: {
    family: 'instrument', label: 'tiny drums', model: 'TINY DRUMS', icon: 'steps', jp: 'ちび太鼓', deco: 'dots',
    theme: () => 'drums',
    blurb: 'four small sounds and sixteen keys. Stand it beside another TINY box and they click together',
    ...tinydrumsBody,
  },
  tinytune: {
    family: 'instrument', label: 'tiny tune', model: 'TINY TUNE', icon: 'note', jp: 'ちび歌', deco: 'dots',
    theme: () => 'melody',
    blurb: 'a pocket melody: sixteen notes, an arpeggio or chords. Clicks together with other TINY boxes',
    ...tinytuneBody,
  },
  tinybass: {
    family: 'instrument', label: 'tiny bass', model: 'TINY BASS', icon: 'note', jp: 'ちび低音', deco: 'dots',
    theme: () => 'melody',
    blurb: 'a pocket bass that goes along with the chords of TINY TUNE. Clicks together with other TINY boxes',
    ...tinybassBody,
  },
  tinynoise: {
    family: 'instrument', label: 'tiny noises', model: 'TINY NOISES', icon: 'zap', jp: 'ちび雑音', deco: 'dots',
    theme: () => 'zap',
    blurb: 'sixteen odd noises under sixteen keys, in three sets: arcade, robot and jungle',
    ...tinynoiseBody,
  },
  tinyfx: {
    family: 'effect', label: 'tiny effects', model: 'TINY EFFECTS', icon: 'zap', jp: 'ちび魔法', deco: 'dots',
    theme: () => 'zap',
    blurb: 'sixteen effects to hold down, on every TINY box to its left or on any sound you plug in',
    ...tinyfxBody,
  },
  // not in the list: it comes by itself when all five are joined (main.js)
  tinygame: {
    family: 'tool', label: 'tiny game', model: 'TINY GAME', icon: 'steps', jp: 'ちび遊戯', deco: 'dots',
    theme: () => 'zap',
    blurb: 'sort the coloured sand, and each full bottle gives its TINY box something new to play',
    ...tinygameBody,
  },
  food: {
    family: 'instrument', label: 'food', model: 'FOOD', icon: 'cloud', jp: 'ごはん', deco: 'dots',
    theme: () => 'comp',
    blurb: 'for testing: plug it into any creature and it makes a heap of points, AMOUNT a second. With a Dead Shift module in between, FIREFLIES make DARKNESS',
    ...foodBody,
  },
  tapper: {
    family: 'tool', label: 'tapper', model: 'TAPPER', icon: 'steps', jp: 'トントン', deco: 'dots',
    theme: () => 'comp',
    blurb: 'tap along with anything and the whole rack takes that tempo',
    ...tapperBody,
  },
  timer: {
    family: 'tool', label: 'timer', model: 'TIMER', icon: 'steps', jp: 'タイマー', deco: 'dots',
    theme: () => 'comp',
    blurb: 'counts bars or seconds and presses buttons for you: its wire holds a MUTE or SOLO down for as long as it runs, and the next TIMER starts when it is done',
    ...timerBody,
  },
  world: {
    family: 'tool', label: 'track world', model: 'TRACK WORLD', icon: 'steps', jp: '音の国', deco: 'dots',
    theme: () => 'comp',
    blurb: 'your track as a place you can walk about in, a canyon by night, built out of the sound itself, high where it is loud. Walk through it along with the music',
    ...worldBody,
  },
  choir: {
    family: 'instrument', label: 'choir', model: 'CHOIR', icon: 'note', jp: '合唱', deco: 'dots',
    theme: () => 'drums',
    blurb: 'nine women behind a window, from a breath to open throats that nearly scream. One note is enough: they find the other two parts. Hold it, and let WAVER shake them',
    ...choirBody,
  },
  harmonizer: {
    family: 'instrument', label: 'harmonizer', model: 'HARMONIZER', icon: 'note', jp: '重唱', deco: 'dots',
    theme: () => 'poly',
    blurb: 'sing into it and you are a whole choir: copies of your voice on the notes of a chord, and your own brought in tune. From a warm choir to a tight machine to glass',
    ...harmonizerBody,
  },
  swarm: {
    family: 'instrument', label: 'swarm', model: 'SWARM', icon: 'wave', jp: '群れ', deco: 'dots',
    theme: () => 'drums',
    blurb: 'a pane of glass that starts to crack. One tick, then another, until you can\'t count them, over two clean tones that don\'t agree. You decide how the glass breaks and how it ends',
    after: 'Inspired by “Buffons Needle Pentagon” by Han Young',      // whose idea it goes back to: its card shows it
    ...swarmBody,
  },
  tsalal: {
    family: 'effect', label: 'silences', model: 'TSALAL MACHINE', icon: 'wave', jp: 'ツァラル', deco: 'dots',
    theme: () => 'drums',
    blurb: 'a sequencer the other way round: it plays silence into any sound. Put out the lights of a small town where nothing shall be heard, plug notes in to cut holes with them, or let it go hungry. MANESS gives it the whole mix',
    ...tsalalBody,
  },
  wreck: {
    family: 'effect', label: 'wrecker', model: 'WRECKER', icon: 'wave', jp: 'スクラップ', deco: 'dots',
    theme: () => 'drums',
    blurb: 'destroys any sound on the beat: a press, a shredder or a meltdown, worse from bar to bar and then whole again. A little boombox shows how it feels',
    ...wreckBody,
  },
  glitch: {
    family: 'effect', label: 'glitcher', model: 'GLITCHER', icon: 'wave', jp: 'グリッチ', deco: 'dots',
    theme: () => 'chords',
    blurb: 'cheerful glitches in tune with whatever you plug in: game bleeps, candy scratches and hopping crumbs. The place behind the rack glitches along, hearts and all',
    ...glitchBody,
  },
  ripples: {
    family: 'effect', label: 'ripples', model: 'RIPPLES', icon: 'again', jp: '波紋', deco: 'dots',
    theme: () => 'repeat',
    blurb: 'an echo made of rings on water: place the stones',
    ...ripplesBody,
  },
  pinball: {
    family: 'instrument', label: 'pinball', model: 'PINBALL', icon: 'arp', jp: 'ピンボール', deco: 'dots',
    theme: () => 'arp',
    blurb: 'a pinball table: every bumper is a drum or a bell',
    ...pinballBody,
  },
  marbles: {
    family: 'player', label: 'marbles', model: 'MARBLES', icon: 'arp', jp: 'ビー玉', deco: 'dots',
    theme: () => 'arp',
    blurb: 'marbles fall on pegs you place: every hit is a note',
    ...marblesBody,
  },

  poly: {
    family: 'instrument', label: 'poly synth', model: 'POLY SYNTH', icon: 'chord', jp: 'ポリシンセ', deco: 'dots',
    theme: () => 'poly',
    blurb: 'a synth that plays many notes at once: pads and chords',
    ...polyBody,
  },
  strike: {
    family: 'instrument', label: 'strike', model: 'STRIKE', icon: 'chord', jp: 'ストライク', deco: 'dots',
    theme: () => 'poly',
    blurb: 'a string, bell, gong, drum or bar: hit, pluck or bow it',
    ...strikeBody,
  },
  orchestra: {
    family: 'instrument', label: 'orchestra', model: 'ORCHESTRA', icon: 'chord', jp: 'オーケストラ', deco: 'dots',
    theme: () => 'poly',
    blurb: 'sections of players on a stage: play each one, or everyone',
    ...orchestraBody,
  },

  pitch: {
    family: 'effect', label: 'pitch shifter', model: 'PITCH SHIFTER', icon: 'updown', jp: 'ピッチ', deco: 'stripes',
    theme: () => 'pitch',
    blurb: 'adds a higher or lower copy of the sound',
    ...pitchBody,
  },

  freeze: {
    family: 'effect', label: 'freeze', model: 'FREEZE', icon: 'snow', jp: 'フリーズ', deco: 'vent',
    theme: () => 'freeze',
    blurb: 'holds a moment of sound as an endless pad',
    ...freezeBody,
  },

  repeat: {
    family: 'effect', label: 'beat repeat', model: 'BEAT REPEAT', icon: 'again', jp: 'リピート', deco: 'dots',
    theme: () => 'repeat',
    blurb: 'catches a piece of the beat and stutters it',
    ...repeatBody,
  },

  cross: {
    family: 'effect', label: 'crossfader', model: 'CROSSFADER', icon: 'cross', jp: 'クロスフェーダー', deco: 'grille',
    theme: () => 'cross',
    blurb: 'two sounds in: fade from one to the other',
    ...crossBody,
  },

  follow: {
    family: 'mover', label: 'volume follower', model: 'VOLUME FOLLOWER', icon: 'ear', jp: 'フォロワー', deco: 'grille',
    theme: () => 'follow',
    blurb: 'moves knobs by how loud something is',
    ...followBody,
  },

  drawpad: {
    family: 'mover', label: 'drawpad', model: 'DRAWPAD', icon: 'cross', jp: 'ドローパッド', deco: 'grille',
    theme: () => 'drawpad',
    blurb: 'a square you draw on with the mouse: moves four knobs, and can loop what you drew',
    ...drawpadBody,
  },
  gamepad: {
    family: 'mover', label: 'gamepad', model: 'GAMEPAD', icon: 'cross', jp: 'ゲームパッド', deco: 'dots',
    theme: () => 'drawpad',
    blurb: 'your game controller as an instrument: every stick, trigger, button and the touchpad has a brass socket that plays instruments and a steel one that turns knobs. Right above or below TINY GAME it plays that too',
    ...gamepadBody,
  },
  midikeys: {
    family: 'mover', label: 'midi keyboard', model: 'MIDI KEYBOARD', icon: 'cross', jp: 'MIDIキーボード', deco: 'dots',
    theme: () => 'drawpad',
    blurb: 'your real MIDI keyboard on the rack: every knob, slider, pad, wheel and button of it has a brass socket that plays instruments and a steel one that turns knobs. Two instruments side by side on the keys, too',
    ...midikeysBody,
  },

  video: {
    family: 'instrument', label: 'video', model: 'VIDEO', icon: 'video', jp: 'ビデオ', deco: 'dots',
    theme: () => 'video',
    blurb: 'plays a video clip like an instrument, sound and picture',
    ...videoBody,
  },

  tabla: {
    family: 'instrument', label: 'tabla', model: 'TABLA', icon: 'drum', jp: 'タブラ', deco: 'dots',
    theme: () => 'drums',
    blurb: 'the pair of drums of Indian music, playing a taal: theka, fills and tihais',
    ...tablaBody,
  },
  broken: {
    family: 'instrument', label: 'broken beat', model: 'BROKEN BEAT', icon: 'drum', jp: 'ブロークンビート', deco: 'dots',
    theme: () => 'drums',
    blurb: 'one hook that swells, swaps single hits for odd guests and slows down into the next round; goes round with a held PIANO ROLL',
    ...brokenBody,
  },
  house: {
    family: 'instrument', label: 'groove maker', model: 'GROOVE MAKER', icon: 'drum', jp: 'グルーヴ', deco: 'dots',
    theme: () => 'drums',
    blurb: 'grooves for house, disco, garage and breaks that you steer: style, energy, build and drop',
    ...houseBody,
  },
  bass: {
    family: 'instrument', label: 'bass', model: 'BASS', icon: 'note', jp: 'ベース', deco: 'dots',
    theme: () => 'poly',
    blurb: 'one deep voice, from warm to squelchy and dirty: stroke the velvet to play it',
    ...bassBody,
  },
  singer: {
    family: 'instrument', label: 'singer', model: 'SINGER', icon: 'note', jp: 'シンガー', deco: 'dots',
    theme: () => 'poly',
    blurb: 'type a line and it sings it, a syllable for every note, or says it by itself: from almost human to cold machine',
    ...singerBody,
  },
  chatter: {
    family: 'instrument', label: 'radio chatter', model: 'RADIO CHATTER', icon: 'note', jp: 'ラジオ', deco: 'dots',
    theme: () => 'poly',
    blurb: 'a ground station and a ship talk across space, with beeps, sonar, breathing and whistling lightning around them: each with a knob and a key',
    ...chatterBody,
  },
  space: {
    family: 'instrument', label: 'space band', model: 'SPACE BAND', icon: 'note', jp: 'スペース', deco: 'dots',
    theme: () => 'drums',
    blurb: 'a band for floating over a planet, for the long way out, or for a bar on the Moon: strings, choir, glass bells and a melody you can play on the window',
    ...spaceBody,
  },
  ethio: {
    family: 'instrument', label: 'ethio jazz band', model: 'ETHIO JAZZ BAND', icon: 'note', jp: 'エチオ', deco: 'dots',
    theme: () => 'drums',
    blurb: 'an Ethiopian jazz band: drums, bass, organ, vibraphone and horns play tunes in the old scales, take solos in turn, and you can join in on the bars',
    ...ethioBody,
  },
  chicha: {
    family: 'instrument', label: 'chicha band', model: 'CHICHA BAND', icon: 'note', jp: 'チチャ', deco: 'dots',
    theme: () => 'drums',
    blurb: 'a psychedelic cumbia band from Peru: hand drums, scraped gourd, bass, organ and a surf guitar with four pedals, which you can play and slide yourself',
    ...chichaBody,
  },
  delta: {
    family: 'instrument', label: 'delta blues', model: 'DELTA BLUES', icon: 'note', jp: 'ブルース', deco: 'dots',
    theme: () => 'drums',
    blurb: 'a slide guitar, a stomping boot and a lot of space: slow, sad twelve-bar blues on a steel or a wooden guitar, with a glass you can slide yourself',
    ...deltaBody,
  },
  industrial: {
    family: 'instrument', label: 'industrial band', model: 'INDUSTRIAL BAND', icon: 'note', jp: 'インダストリアル', deco: 'dots',
    theme: () => 'drums',
    blurb: 'seven layers of machines, dirt and guitars that pile up as the pressure rises, then drop out to a worn piano. Plug in your own sound and it goes through the same furnace',
    ...industrialBody,
  },
  robot: {
    family: 'instrument', label: 'robot voice', model: 'ROBOT VOICE', icon: 'note', jp: 'ロボットの声', deco: 'dots',
    theme: () => 'drums',
    blurb: 'a deep bass with a mouth: it growls, says your words or drips. Turn it from one long voice into a rhythm, hold WAIT, and let it drop on the bar',
    ...robotBody,
  },
  captive: {
    family: 'instrument', label: 'captive', model: 'CAPTIVE', icon: 'note', jp: 'とらわれ', deco: 'dots',
    theme: () => 'drums',
    blurb: 'something in a cage that whispers the words you type. It feels the INDUSTRIAL BAND next door and speaks up in its cuts. Plug a voice in and that whispers too',
    ...captiveBody,
  },
  riddim: {
    family: 'instrument', label: 'riddim section', model: 'RIDDIM SECTION', icon: 'note', jp: 'リディム', deco: 'dots',
    theme: () => 'drums',
    blurb: 'a reggae rhythm section in a wall of speakers: drums, bass, skank and organ, mixed live as dub, with echo, fills and a pull-up',
    ...riddimBody,
  },
  dub: {
    family: 'instrument', label: 'dub voice', model: 'DUB VOICE', icon: 'note', jp: 'ダブ', deco: 'dots',
    theme: () => 'poly',
    blurb: 'say a few words: it chops them up and plays them on the beat through tape echo and springs, as dub, dubstep, pirate radio or jungle',
    ...dubBody,
  },
  band: {
    family: 'instrument', label: 'accompanist', model: 'ACCOMPANIST', icon: 'note', jp: '伴奏', deco: 'dots',
    theme: () => 'poly',
    blurb: 'sing into it and a small band plays along, tuned to you: made for throat singing, with fiddle, jaw harp, ringing strings and drum',
    ...bandBody,
  },
  tape: {
    family: 'instrument', label: 'recorder', model: 'VOICE RECORDER', icon: 'sampler', jp: 'ボイス', deco: 'dots',
    theme: () => 'poly',
    blurb: 'record your voice and play with it: scratch, loop, slow down, stack, cut into words for the keys, with its own echo and room',
    ...tapeBody,
  },
  bansuri: {
    family: 'instrument', label: 'bansuri', model: 'BANSURI', icon: 'note', jp: 'バンスリ', deco: 'dots',
    theme: () => 'poly',
    blurb: 'a bamboo flute: notes slide into each other, with a breath of air',
    ...bansuriBody,
  },
  sitar: {
    family: 'instrument', label: 'sitar', model: 'SITAR', icon: 'note', jp: 'シタール', deco: 'dots',
    theme: () => 'poly',
    blurb: 'a long-necked lute: pulled notes, a buzzing bridge and strings that ring along',
    ...sitarBody,
  },
  khuur: {
    family: 'instrument', label: 'horsehead fiddle', model: 'HORSEHEAD FIDDLE', icon: 'note', jp: '馬頭琴', deco: 'dots',
    theme: () => 'poly',
    blurb: 'the bowed fiddle of the steppe, two of them: raw with a skin front, or singing with a wooden one. A drone string underneath, a bow that can gallop, and with a LOOM it plays long bows',
    ...khuurBody,
  },
  pipes: {
    family: 'instrument', label: 'bagpipes', model: 'BAGPIPES', icon: 'note', jp: 'バグパイプ', deco: 'dots',
    theme: () => 'poly',
    blurb: 'two pipers in one box, always in harmony: a stick of a GAMEPAD each, or let them play by themselves and steer. Highland, uilleann and gaida, with drones that climb into tune',
    ...pipesBody,
  },
  piano: {
    family: 'instrument', label: 'felt piano', model: 'FELT PIANO', icon: 'chord', jp: 'フェルトピアノ', deco: 'dots',
    theme: () => 'poly',
    blurb: 'a small upright with felt on the hammers: soft, close and warm',
    ...pianoBody,
  },
  pianos: {
    family: 'instrument', label: 'piano', model: 'PIANO', icon: 'chord', jp: 'ピアノ', deco: 'dots',
    theme: () => 'poly',
    blurb: 'a real piano, recorded note by note: an old upright or a concert grand. Look inside while it plays, open or shut the lid, and put your foot on the pedal',
    ...pianosBody,
  },
  guitar: {
    family: 'instrument', label: 'acoustic guitar', model: 'ACOUSTIC GUITAR', icon: 'chord', jp: 'ギター', deco: 'dots',
    theme: () => 'poly',
    blurb: 'a real guitar with nylon or steel strings: send it notes and it plays them, send it chords and it strums or picks them the way a guitarist would hold them. Or drag across the strings yourself',
    ...guitarBody,
  },
  fiddle: {
    family: 'instrument', label: 'fiddle', model: 'FIDDLE', icon: 'note', jp: 'フィドル', deco: 'dots',
    theme: () => 'poly',
    blurb: 'a real fiddle for barn dances: send it notes and it bows them the Irish or the bluegrass way, with slurs, slides and open strings. It also knows a few tunes of its own',
    ...fiddleBody,
  },
  banjo: {
    family: 'instrument', label: 'banjo', model: 'BANJO', icon: 'chord', jp: 'バンジョー', deco: 'dots',
    theme: () => 'poly',
    blurb: 'a real five-string banjo from the 1920s: send it notes and it picks them, send it chords and it rolls through them. Beside a FIDDLE it can roll along with its tune by itself',
    ...banjoBody,
  },
  upright: {
    family: 'instrument', label: 'upright', model: 'UPRIGHT BASS', icon: 'note', jp: 'ウッドベース', deco: 'dots',
    theme: () => 'poly',
    blurb: 'a real double bass, plucked: send it notes and it plays them, or let it make a two-beat or walking line out of one held note. It can play along with a FIDDLE or with any chords in the rack, and slap',
    ...uprightBody,
  },
  crowd: {
    family: 'instrument', label: 'crowd', model: 'BARN CROWD', icon: 'drum', jp: 'さかば', deco: 'dots',
    theme: () => 'poly',
    blurb: 'boots, clapping hands, beer mugs and hollers, all of them real. Send it notes and each step of the scale is one of the four, click them, or give the crowd a beat to keep',
    ...crowdBody,
  },
  tanpura: {
    family: 'instrument', label: 'tanpura', model: 'TANPURA', icon: 'chord', jp: 'タンプーラ', deco: 'dots',
    theme: () => 'poly',
    blurb: 'four strings plucked round and round: the drone a raag sits on',
    ...tanpuraBody,
  },
  jar: {
    family: 'instrument', label: 'jar', model: 'JAR', icon: 'sampler', jp: 'ジャー', deco: 'dots',
    theme: () => 'poly',
    blurb: 'a whole rack in one loop, filled on the jar shelf: go inside, change it, copy it',
    ...jarBody,
  },
  cassette: {
    family: 'instrument', label: 'tape player', model: 'TAPE PLAYER', icon: 'sampler', jp: 'カセット', deco: 'dots',
    theme: () => 'poly',
    blurb: 'a shelf of old voices, from the Moon back to 1860: turn the reel by hand, mark a phrase and hand it to your other voice modules',
    ...cassetteBody,
  },
  disc: {
    family: 'instrument', label: 'disc player', model: 'DISC PLAYER', icon: 'sampler', jp: 'ディスク', deco: 'dots',
    theme: () => 'poly',
    blurb: 'an old pocket disc player with a few whole tracks on it: something for your creatures to eat while you leave the studio alone. Or play a sound file of your own',
    ...discBody,
  },

  slime: {
    family: 'effect', label: 'slime', model: 'SLIME', icon: 'sprout', jp: 'スライム', deco: 'dots',
    theme: () => 'poly',
    blurb: 'a creature: sound goes through its goo, hits make it wobble and sing vowels. Fed, it makes SLIME points',
    ...slimeBody,
  },
  fireflies: {
    family: 'mover', label: 'fireflies', model: 'FIREFLIES', icon: 'cloud', jp: 'ホタル', deco: 'dots',
    theme: () => 'follow',
    blurb: 'a creature: a swarm that falls into step with the beat it hears and moves four knobs with its light. Fed, it makes LIGHT points',
    ...firefliesBody,
  },
  polyp: {
    family: 'instrument', label: 'polyp', model: 'POLYP', icon: 'note', jp: 'ポリプ', deco: 'dots',
    theme: () => 'poly',
    blurb: 'a creature: fed long notes, its mouths open and hum along with the chords. Fed, it makes WARMTH points',
    ...polypBody,
  },

  sampler: {
    family: 'instrument', label: 'sampler', model: 'SAMPLER', icon: 'sampler', jp: 'サンプラー', deco: 'stripes',
    theme: () => 'sampler',
    blurb: 'records what you are playing, replays it as notes and chords',
    ...samplerBody,
  },
};

// A module's picture and 3D parts load when it's needed: what is on the rack asks for its own, and `getReady` a moment
// earlier for what is about to be added, so it's there by the click. Never all of them: that was 20 MB at every start.
export const getReady = types => Promise.all([...new Set(types)].map(t => FACES[t]?.preload?.()));

// what a device is called everywhere: DRONE 1, FILTER 2 …
export const nameOf = inst => inst.type === 'jar' && inst.opts.name ? inst.opts.name : `${FACES[inst.type].model} ${inst.n}${inst.part ? (inst.type === 'split' ? inst.label : ': ' + inst.label) : ''}`;

// what the list on the left offers, in this order
// name, modules, the tint behind their pictures
export const GROUPS = [
  ['drones and textures', ['blip', 'sprout', 'air', 'tanpura', 'swarm'], '#6f5a4c'],
  ['keys and synths', ['melody', 'bass', 'poly', 'pianos', 'piano', 'singer', 'choir', 'harmonizer', 'captive', 'robot'], '#4d5b80'],
  ['bands in a box', ['riddim', 'ethio', 'chicha', 'delta', 'industrial', 'space', 'band'], '#7a4d50'],
  ['played by hand', ['guitar', 'fiddle', 'banjo', 'upright', 'crowd', 'bansuri', 'sitar', 'khuur', 'pipes', 'strike', 'orchestra'], '#7b6a3f'],
  ['drums and beats', ['drums', 'house', 'broken', 'tabla', 'pinball'], '#7d5540'],
  ['samples and film', ['tape', 'cassette', 'chatter', 'dub', 'sampler', 'video', 'disc'], '#4c6d72'],
  ['play and move by itself', ['seq', 'chords', 'arp', 'phrase', 'chance', 'marbles', 'loom', 'ants', 'roll', 'lfo', 'env', 'follow', 'drawpad'], '#5d6b48'],
  ['effects', ['nebula', 'delay', 'ripples', 'repeat', 'puff', 'ensemble', 'trem', 'drive', 'pitch', 'freeze', 'zap', 'wreck', 'glitch', 'tsalal'], '#5a4d7c'],
  ['mixing tools', ['cross', 'eq', 'comp'], '#5c626b'],
  ['tiny boxes', ['tinydrums', 'tinybass', 'tinytune', 'tinynoise', 'tinyfx'], '#456b86'],
  ['gadgets', ['gamepad', 'midikeys', 'combine', 'split', 'scaler', 'tapper', 'world', 'sugar'], '#76704f'],
  ['press buttons by themselves', ['timer'], '#2f6f5c'],
  ['creatures', ['slime', 'fireflies', 'polyp', 'food'], '#3f6a58'],
];
