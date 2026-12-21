// What each control does, in plain words: shown as a tooltip. Keys: device type → local param id.
const loud = 'How loud it is';
export const HELP = {
  blip: { pitch: 'The note it plays', level: loud, wave: 'Sine is pure and soft, saw is bright and buzzy', spread: 'Detunes its four oscillators: more is thicker',
    drift: 'How much the pitch wanders, like old analogue gear', width: 'How far it spreads between left and right' },
  air: { air: 'How loud the noise is' },
  sprout: { tex: 'Which background sound it plays', level: loud, motion: 'How busy it is', tone: 'Darker to brighter',
    speed: 'Runs it like tape: slower is lower and sleepier, faster is higher and busier. An LFO on it wobbles', plays: 'When you hear it: all the time, on a drum, on a beat, on notes, or as loud as the sound plugged into its IN',
    rise: 'How fast it comes up when something sets it off', fall: 'How long it takes to die away again', chop: 'Cuts it up in time with the tempo' },
  melody: { patch: 'Which instrument sound it plays', colour: 'Changes the character of the sound', scale: 'Which notes the keys and ribbon give you', oct: 'Higher or lower by whole octaves',
    glide: 'How long it slides from note to note', attack: 'How slowly each note fades in', release: 'How long each note rings after it ends', wave: 'Waveform (for the classic sound)', level: loud },
  drums: { kit: 'A whole set of sounds at once (every drum goes back to the kit)', tune: 'Pitch of all drums, in semitones', decay: 'All drums: short and tight, or long and ringing', tone: 'Darker to brighter', level: loud,
    punch: 'Makes the whole kit thicker and heavier: more lows, pushed into a limit', pump: 'Every kick pulls the rest of the rack down for a moment. The mixer channel these drums are on stays up',
    order: 'Which beats play one after the other, a bar each. One beat = the one you picked',
    ...Object.fromEntries(['kick', 'snare', 'clap', 'hat', 'open', 'tom'].flatMap(t => [[t + 'Sound', 'What this drum sounds like: follow the kit, a hit you grabbed, or any other sound'], [t + 'Hit', 'Which of the grabbed hits this drum plays'],
      [t + 'Pitch', 'Pitch of this drum, in semitones'], [t + 'Length', 'This drum: short and tight, or long and ringing'], [t + 'Level', 'How loud this drum is']])) },
  seq: { rate: 'How long one step lasts', length: 'How many steps before it repeats', gate: 'Short notes, long notes, or tied together', order: 'Which way it runs through the steps',
    chance: 'How likely each note is to play: lower leaves random gaps',
    fit: 'Alone: plays just what you see. The others follow the first SEQUENCER that is alone and bend their notes to its chords' },
  lfo: { shape: 'The path the knobs follow', rate: 'Time for one cycle (when sync is off)', cycle: 'Cycle length in beats (when sync is on)',
    amt1: 'How far output 1 moves its knob; left of centre moves it the other way', amt2: 'How far output 2 moves its knob; left of centre moves it the other way',
    amt3: 'How far output 3 moves its knob; left of centre moves it the other way', amt4: 'How far output 4 moves its knob; left of centre moves it the other way' },
  poly: { sound: 'Which sound it plays', tone: 'Darker to brighter', pluck: 'Each note starts bright and closes down', detune: 'Two slightly different tunings per note: wider and richer', attack: 'How slowly each note fades in',
    decay: 'How long it takes to settle after the start', sustain: 'How loud a note stays while you hold it', release: 'How long each note rings after you let go', chord: 'What each key plays',
    scale: 'Which notes the keys give you', oct: 'Higher or lower by whole octaves', level: loud },
  tabla: { on: 'Plays the taal, or stops', taal: 'The cycle it plays: Teentaal 16 beats, Keherwa 8, Dadra 6, Rupak 7, Jhaptaal 10. Its first beat (sam) is lit',
    density: 'Only the main beats, the theka (the taal as it is always played), or more strokes in between', fills: 'How often it improvises before sam',
    tihai: 'How often it ends a cycle with a phrase played three times that lands exactly on sam', bend: 'How far the big drum\'s note rises when the heel of the hand presses in',
    tune: 'The small drum is tuned to Sa (the rack\'s KEY): this moves it by semitones', tone: 'Softer to brighter strokes', level: loud },
  bansuri: { breath: 'How much air you hear around the note', meend: 'How slowly it slides from one note to the next when you play them joined', kan: 'How often a note starts with a quick touch of the note above',
    andolan: 'A slow sway of the pitch on long notes', tone: 'Darker to brighter', oct: 'Higher or lower by an octave', scale: 'The notes a SEQUENCER or the keyboard plays: a raag, or any other scale', level: loud },
  tanpura: { on: 'Keeps plucking round and round, or stops and lets the strings ring out. Notes played on it go on either way', scale: 'The notes a SEQUENCER or the keyboard plays on its thin melody string: a raag, or any other scale', first: 'What the first string plays: Pa (the fifth) for most raags, Ma when the raag has no Pa, Ni, or Sa again',
    oct: 'Higher or lower by an octave. Sa is the rack\'s KEY', pace: 'How long one round of four plucks takes', jawari: 'The buzzing bridge: more makes every pluck bloom with overtones, none is a plain string',
    tone: 'Darker to brighter strings', wander: 'How much the tuning and the plucking drift, like hands', level: loud },
  jar: { on: 'Plays the loop in the jar, or not', level: 'How loud the jar is: 100% is as loud as the rack was', tone: 'Darker to as bright as it was recorded' },
  ripples: { time: 'How long a ring takes from one side of the tray to the other: short is a small room, long is a canyon', beat: 'To the right every echo waits for the beat, to the left it comes exactly when the ring arrives', grid: 'Which steps of the beat an echo can fall on',
    back: 'How much the stones pass rings on to each other: more keeps going longer', fade: 'How much softer a stone sounds when the ring had far to go', tone: 'Darker to brighter echoes', width: 'How far left and right the stones are heard', mix: 'How loud the echoes are next to the original',
    drops: 'Lets water drip at the buoy by itself, in time', drop: 'How loud a drop is', sound: 'What falls in: water, bubble, bell, glass, wood, pluck, soft or tick', pitch: 'Moves every drop up or down', range: 'How many notes lie across the water from left (low) to right (high). One note: the same everywhere', bend: 'Starts a drop lower (left) or higher (right), and it slides to its note', length: 'How long a drop rings: 100% is as it comes', bright: 'Left: dark, with a soft start. Right: bright, with a hard edge', on: 'Switches the echoes on and off: rings already on their way run out', follow: 'On: a hit from MARBLES or PINBALL starts its ring where it landed. Off: every ring starts at the buoy' },
  pinball: { on: 'On: the table shoots and flips by itself. Touch a flipper and it leaves them to you for a few seconds', skill: 'How seldom it misses when it plays itself: 100% hardly ever loses the ball', balls: 'How many balls it keeps in play by itself', slope: 'How steep the table is: steeper plays faster',
    kick: 'How hard the bumpers throw the ball back: harder means more hits', beat: 'To the right every hit waits for the beat, to the left it sounds exactly when it lands', grid: 'Which steps of the beat a hit can go to', kit: 'Which drums the bumpers sound like: the kits of DRUMS',
    range: 'How many notes the bells have from left (low) to right (high)', length: 'How long a bell rings, or how long the instrument plugged in holds each note', touch: 'How much softer a gentle touch sounds than a hard one', noise: 'How loud the machine itself is: flippers, plunger and a lost ball', level: 'How loud the table is' },
  marbles: { start: 'Where the marbles are dropped. The same place always gives the same fall, so the same tune', every: 'How often a marble drops by itself', gravity: 'How hard they are pulled down: slow as on the moon, or fast', bounce: 'How far they jump back from what they hit',
    beat: 'To the right every hit waits for the beat, to the left it sounds exactly when it lands', grid: 'Which steps of the beat a hit can go to', range: 'How many notes the board has from left (low) to right (high). They are the notes of the instrument it plays', length: 'How long each note is held',
    touch: 'How much softer a gentle landing sounds than a hard one', chance: 'Lets each marble start a little differently: 0% repeats itself exactly' },
  orchestra: { conduct: 'Everyone swells and fades with this: louder is brighter too, as with real players. You can also drag the conductor on the stage, or plug in an LFO', hall: 'How much of the concert hall you hear around them',
    scale: 'Which notes the keys give you, for every section', level: 'How loud the whole orchestra is. Sections with a cable in their own OUT are not part of it' },
  strike: { thing: 'What you hit. Picking another one also moves WHERE to its best place', hit: 'What you hit it with. Bow and scrape go on for as long as you hold the note', where: 'Where you hit it, from the edge (or end) to the middle: every place wakes up other tones. Click the thing itself to hit it there',
    force: 'How hard you hit it: harder is louder and brighter, and a gong opens up a moment later', ring: 'How long it rings', bright: 'Dull and soft, or bright and hard', size: 'Small and light, or big and heavy (the note stays the same)',
    chord: 'What each key plays', scale: 'Which notes the keys give you', oct: 'Higher or lower by whole octaves', level: loud },
  freeze: { every: 'Grabs a new moment by itself, in time with the beat', size: 'How long each repeated slice is: short buzzes, long is smooth', wander: 'Left stays on one instant, right roams over the last second and a half',
    shift: 'Plays the frozen sound higher or lower', tone: 'Darker to brighter', fade: 'How slowly the freeze comes and goes', dry: 'How much of the live sound you still hear while frozen', level: 'How loud the frozen sound is' },
  pitch: { shift: 'How far the copy is moved, in semitones (12 = one octave)', bend: 'Slides the copy by up to one semitone: good for a cable', spread: 'Splits the copy left and right, slightly out of tune', mix: 'Left is only the original, right only the copy' },
  follow: { from: 'Listen to the whole mix, or one mixer channel. Plugging a sound into IN sets it too', sens: 'Turn up for quiet sounds', rise: 'How quickly it reacts when things get louder', fall: 'How slowly it lets go when things get quieter',
    ...Object.fromEntries([1, 2, 3, 4].map(i => [`amt${i}`, `How far output ${i} pushes its knob: right pushes it up, left pulls it down`])) },
  env: { trigger: 'What sets it off: a note on a LEAD or SAMPLER, a drum hit, or the beat', attack: 'How long it takes to rise', decay: 'How long it takes to fall after the top',
    sustain: 'Where it stays while a note is held', release: 'How long it takes to fall after you let go',
    ...Object.fromEntries([1, 2, 3, 4].map(i => [`amt${i}`, `How far output ${i} pushes its knob: right pushes it up, left pulls it down`])) },
  arp: { rate: 'How fast the notes follow each other', order: 'Which way it runs through the notes', chord: 'Notes it adds to each key you hold (one note = only your keys)',
    octaves: 'How many octaves it climbs', gate: 'Short notes or long notes', chance: 'How likely each note is to play: lower leaves random gaps' },
  sampler: { from: 'Record the whole mix, or one mixer channel', bars: 'How much to record', mode: 'Freeze: a pad from one spot · In time: keeps the tempo · Tape: higher is faster · Once: plays one time',
    start: 'Which part of the recording plays', size: 'How big that part is', root: 'The note the recording is in (set for you; change it if it sounds out of tune)', chord: 'What each key plays',
    scale: 'Which notes the keys give you', oct: 'Higher or lower by whole octaves', attack: 'How slowly each note fades in', release: 'How long each note rings after you let go', tone: 'Darker to brighter', level: loud },
  video: { play: 'Runs or stops the clip (sound and picture)', speed: 'How fast it runs: left of the middle goes backwards, the middle stands still', from: 'The cue the loop starts at (start = the beginning of the clip). A knob cable can switch it', to: 'The cue the loop ends at (end = the end of the clip). A knob cable can switch it',
    sync: 'Runs the clip at the rack\'s tempo, loops whole beats and keeps its bars on the rack\'s bars', fit: 'Changes the speed so one loop lasts exactly this long, in step with the tempo (SYNC takes care of that itself)', jumps: 'Jump to the cues yourself, or let the beat do it', when: 'What a jump waits for, and how often it jumps by itself',
    light: 'Darker or brighter; to the right the shadows open up first', pixels: 'How big the pixels are', loop: 'Repeats the part between the cues LOOP FROM and LOOP TO; off plays the whole clip', look: 'Which colours it is drawn in', mirror: 'Folds the picture over', trails: 'Bright things leave a trail', level: loud },
  puff: { cutoff: 'Where the filter cuts: lower is darker (in LP mode)', res: 'Emphasises the edge of the filter: high settings whistle', fmode: 'LP keeps the lows, BP the middle, HP the highs',
    breath: 'How fast the filter opens and closes by itself', depth: 'How far it opens and closes' },
  ensemble: { ensemble: 'How much chorus: wider and thicker' },
  nebula: { reverb: 'How much reverb', decay: 'How long the reverb rings', shimmer: 'Adds a glow that climbs in octaves', echo: 'How loud the echoes are', time: 'Time between echoes' },
  delay: { time: 'Time between echoes, in step with the tempo', repeats: 'How many times it echoes', tone: 'Darker to brighter echoes', width: 'How far echoes bounce left and right', mix: 'How loud the echoes are', on: 'Echoes on or off: the last ones ring out' },
  drive: { drive: 'From gentle warmth to heavy distortion', shape: 'Warm is soft, tube is lopsided, hard is harsh, fold is metallic', tone: 'Darker to brighter', level: loud },
  repeat: { hold: 'Repeats what you hear right now, for as long as you hold it. A short click keeps it on until the next one', size: 'How long the piece is that it repeats. Turn it while it repeats for drum rolls',
    every: 'How often it repeats something by itself, always at the end of that time', length: 'How long it goes on repeating each time', chance: 'How likely it is each time: lower leaves some out',
    style: 'Faster and slower change the slice along the way, backwards plays it in reverse', pitch: 'Moves each repeat further up or down, in semitones', fade: 'Makes each repeat quieter than the one before', dry: 'How much of the live sound you still hear while it repeats' },
  cross: { fade: 'Goes from the sound plugged into A to the one in B', a: 'How loud sound A is', b: 'How loud sound B is', blend: 'Smooth: one fades into the other. Cut: both are full in the middle. Sweep: B takes over from the high sounds down',
    swap: 'Jumps to the other side and back in time with the beat. The further the fader is from the middle, the stronger', glide: 'How long the fader takes to get there when you press A or B' },
  eq: { low: 'More or less bass', mid: 'More or less of the middle', midhz: 'Where the middle band sits', high: 'More or less treble' },
  comp: { threshold: 'Anything louder than this gets turned down', ratio: 'How strongly it is turned down', attack: 'How quickly it reacts', release: 'How quickly it lets go', gain: 'Output level afterwards' },
  zap: { type: 'Which effect it is', mix: 'How much of the effect you hear', motion: 'How fast the effect moves', tone: 'Darker to brighter' },
  channel: { mute: 'Silences this channel', level: 'How loud this channel is', pan: 'Left or right', send: 'How much goes to the reverb bus' },
  master: { tone: 'The whole mix: darker or brighter', volume: 'Overall volume' },
  top: { key: 'The note the lead, textures and toms are tuned to', tempo: 'Speed of drums, sequencers and delays', swing: 'Delays every second step for a looser, shuffled beat',
    'scene.level': 'How loud the place behind the rack is; it is never in your recordings',
    'scene.light': 'How much light falls on the modules and into the lens. It moves with the music; 0% turns it off' },
};
// every section of ORCHESTRA has the same knobs
{
  const each = { How: 'How they play: long notes, short ones, plucked with a finger, or trembling', Players: 'How many of them play. One is a soloist', Bow: 'How the bow starts a note: a soft swell, or a hard attack',
    Vib: 'How much the notes waver', Tone: 'Dark and covered, or bright', Oct: 'Higher or lower by whole octaves', Level: 'How loud this section is next to the others' };
  Object.assign(each, { Real: 'Left: played by the made players. Right: by recordings of real ones. In between you hear both together', Made: 'What the made players play on: their own instrument, or voices, glass, an organ, a synth. Turn REAL down to hear it',
    Size: 'Tiny instruments or giant ones, at the same pitch', Slow: 'How long notes take to come and go: from at once to slow clouds', Loose: 'From playing like one person to everybody out of tune and out of time', Pan: 'Moves the section left or right' });
  const desk = i => ({ [`Fx${i}`]: 'An effect for this section', [`Amt${i}`]: 'How much of the plug-in you hear', [`Set${i}`]: 'What this does depends on the plug-in: point at its name to see' });
  for (const part of ['high', 'low', 'perc', 'harp', 'brass', 'wood', 'all']) for (const [k, text] of Object.entries({ ...(part === 'all' ? {} : each), ...desk(1), ...desk(2) })) HELP.orchestra[part + k] = text;
  HELP.orchestra.beat = 'What you play by hand on the stage waits for the next beat: every 16th, 8th or quarter note. FREE: at once';
  HELP.orchestra.hover = 'On: players sound as the mouse moves over them. Off: only while you hold the mouse button';
  HELP.orchestra.round = 'What a click on a player does: they hold their note until you click again, or come back by themselves every beat or bar. Short, plucked and struck notes can not be held: they come back every bar';
  HELP.orchestra.brassHow = 'How they play: long notes, short ones, with a mute in the bell, or swelling from soft to loud';
  HELP.orchestra.woodHow = 'How they play: long notes, short ones, trills to the next note of the scale, or swelling from soft to loud';
  HELP.orchestra.woodVib = 'How much the notes waver. Far left they are played quite straight';
  HELP.orchestra.brassBow = HELP.orchestra.woodBow = 'How the lips start a note: gently, or with a hard attack';
  for (const part of ['perc', 'harp']) Object.assign(HELP.orchestra, { [part + 'Bow']: 'Soft and round, or hard and bright', [part + 'Vib']: 'How long everything rings', [part + 'Made']: 'What the made instruments are made of: themselves, wood, glass, or an electric piano. Turn REAL down to hear it' });
  Object.assign(HELP.orchestra, { percPlayers: 'Who plays the notes. BY PITCH: low notes go to the gong and drums, high ones to bells and cymbals', harpPlayers: 'Who plays the notes. BY PITCH: the harp takes the low ones, the bells the high ones',
    percHow: 'Let it ring, stop it at once, two hits close together, or a roll for as long as the note lasts', harpHow: 'Let it ring, stop it at once, sweep up the scale, or tremble for as long as the note lasts' });
}
export const helpFor = (type, local) => HELP[type]?.[local] ?? '';
