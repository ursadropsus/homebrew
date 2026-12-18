// What each control does, in plain words: shown as a tooltip. Keys: device type → local param id.
const loud = 'How loud it is';
export const HELP = {
  blip: { pitch: 'The note it plays', level: loud, wave: 'Sine is pure and soft, saw is bright and buzzy', spread: 'Detunes its four oscillators: more is thicker',
    drift: 'How much the pitch wanders, like old analogue gear', width: 'How far it spreads between left and right' },
  air: { air: 'How loud the noise is' },
  sprout: { tex: 'Which background sound it plays', level: loud, motion: 'How busy it is', tone: 'Darker to brighter' },
  melody: { patch: 'Which instrument sound it plays', colour: 'Changes the character of the sound', scale: 'Which notes the keys and ribbon give you', oct: 'Higher or lower by whole octaves',
    glide: 'How long it slides from note to note', attack: 'How slowly each note fades in', release: 'How long each note rings after it ends', wave: 'Waveform (for the classic sound)', level: loud },
  drums: { kit: 'Which set of drum sounds', tune: 'Pitch of the drums, in semitones', decay: 'Short and tight, or long and ringing', tone: 'Darker to brighter', level: loud },
  seq: { rate: 'How long one step lasts', length: 'How many steps before it repeats', gate: 'Short notes, long notes, or tied together', order: 'Which way it runs through the steps',
    chance: 'How likely each note is to play: lower leaves random gaps' },
  puff: { cutoff: 'Where the filter cuts: lower is darker (in LP mode)', res: 'Emphasises the edge of the filter: high settings whistle', fmode: 'LP keeps the lows, BP the middle, HP the highs',
    breath: 'How fast the filter opens and closes by itself', depth: 'How far it opens and closes' },
  ensemble: { ensemble: 'How much chorus: wider and thicker' },
  nebula: { reverb: 'How much reverb', decay: 'How long the reverb rings', shimmer: 'Adds a glow that climbs in octaves', echo: 'How loud the echoes are', time: 'Time between echoes' },
  delay: { time: 'Time between echoes, in step with the tempo', repeats: 'How many times it echoes', tone: 'Darker to brighter echoes', width: 'How far echoes bounce left and right', mix: 'How loud the echoes are' },
  drive: { drive: 'From gentle warmth to heavy distortion', shape: 'Warm is soft, tube is lopsided, hard is harsh, fold is metallic', tone: 'Darker to brighter', level: loud },
  eq: { low: 'More or less bass', mid: 'More or less of the middle', midhz: 'Where the middle band sits', high: 'More or less treble' },
  comp: { threshold: 'Anything louder than this gets turned down', ratio: 'How strongly it is turned down', attack: 'How quickly it reacts', release: 'How quickly it lets go', gain: 'Output level afterwards' },
  zap: { type: 'Which effect it is', mix: 'How much of the effect you hear', motion: 'How fast the effect moves', tone: 'Darker to brighter' },
  channel: { level: 'How loud this channel is', pan: 'Left or right', send: 'How much goes to the reverb bus' },
  master: { tone: 'The whole mix: darker or brighter', volume: 'Overall volume' },
  top: { key: 'The note the lead, textures and toms are tuned to', tempo: 'Speed of drums, sequencers and delays', swing: 'Delays every second step for a looser, shuffled beat' },
};
export const helpFor = (type, local) => HELP[type]?.[local] ?? '';
