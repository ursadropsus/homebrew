import { ALL_STEPS } from '../../devices/drums.js';
import { isSource } from './studio.js';

// Short lessons to pick after the tutorial, in any order. They work on whatever is on the rack and
// never lock anything. Each step: { title, text, aim, start?(c) → memo, checks(c) → [{ label, ok }] };
// it's done when every check is ok. The last step stays on the card until the next one is picked.
// c: { studio, rack (a snapshot, see phenomena.js), m (what start() returned), played: [{ type, hz }]
//   (notes the player pressed since the step began) }
// Steps without start() are skipped when they're already true.
// `aim` is where the beacon points, as in progress.js; ['sel', css] points at anything else.
const all = (c, ...types) => [...c.studio.inst.values()].filter(i => types.includes(i.type));
const has = (type, name) => c => ({ label: `${name} on the rack`, ok: all(c, type).length > 0 });
const add = (type, name, title, text) => ({ title, text: `${text} Click ${name} in the list on the left.`, aim: ['order', type], checks: c => [has(type, name)(c)] });
const links = (c, ...types) => all(c, ...types).filter(i => i.p.on.value).flatMap(i => (i.opts.links ?? []).map((id, s) => ({ i, id, amt: i.p[`amt${s + 1}`].base })).filter(l => l.id));
const keep = (c, types, ids) => Object.fromEntries(all(c, ...types).flatMap(i => ids.map(k => [`${i.id}.${k}`, i.p[k].base])));
// has any of these knobs been changed since the step began?
const changed = (c, types, ids) => all(c, ...types).some(i => ids.some(k => { const was = c.m[`${i.id}.${k}`]; return was !== undefined && was !== i.p[k].base; }));
const heard = (c, type) => new Set(c.played.filter(n => !type || n.type === type).map(n => Math.round(n.hz))).size;
const pct = v => Math.round(v * 100) + '%';
const running = c => ({ label: 'sound is running (space)', ok: c.studio.running });
const SEQ = Array.from({ length: 16 }, (_, i) => `s${i + 1}`);
const bits = n => { let k = 0; for (; n; n >>>= 1) k += n & 1; return k; };

export const LESSONS = [
  { id: 'beat', title: 'Make a beat', blurb: 'drums, tempo and a tune that plays itself',
    end: 'Change one thing at a time while it loops. Taking steps away often works better than adding them.',
    steps: [
      add('drums', 'DRUMS', 'Add drums', 'A drum machine runs through 16 steps, over and over.'),
      { title: 'Change the beat', aim: ['sel', '.dev[data-type="drums"] hb-grid'], text: 'Each row is a drum, each column a moment. Click squares to add or remove hits, or press NEW BEAT.',
        start: c => keep(c, ['drums'], ALL_STEPS),
        checks: c => { const n = all(c, 'drums').reduce((s, i) => s + ALL_STEPS.reduce((k, t) => k + bits(i.p[t].base ^ (c.m[`${i.id}.${t}`] ?? i.p[t].base)), 0), 0); return [running(c), { label: `steps changed: ${Math.min(n, 3)} of 3`, ok: n >= 3 }]; } },
      { title: 'Set the tempo', aim: ['sel', 'hb-knob[param="tempo"]'], text: 'TEMPO is at the top, in beats per minute. Slow (60 to 80) feels heavy, 120 feels like dancing.',
        start: c => c.studio.tempo.base, checks: c => [{ label: `tempo: ${Math.round(c.studio.tempo.base)} (turn it by 8 or more)`, ok: Math.abs(c.studio.tempo.base - c.m) >= 8 }] },
      { title: 'Swing it', aim: ['sel', 'hb-knob[param="swing"]'], text: 'SWING, next to the tempo, makes every second step late. A little of it makes a stiff beat feel played.',
        checks: c => [{ label: `swing above 25% (now ${pct(c.studio.swing.base)})`, ok: c.studio.swing.base > 0.25 }] },
      add('melody', 'LEAD', 'Something for a tune', 'A LEAD plays one note at a time. Next comes something that plays it for you.'),
      add('seq', 'SEQUENCER', 'Add a tune', 'A SEQUENCER plays a LEAD by itself, in time with the drums. Is there no cable between them? Drag one from its OUT to the LEAD.'),
      { title: 'Change the tune', aim: ['sel', '.dev[data-type="seq"] hb-grid'], text: 'Higher squares are higher notes, and every row fits the scale. Draw a tune, or press NEW TUNE until one sticks.',
        start: c => keep(c, ['seq'], SEQ), checks: c => [running(c), { label: 'the tune is different', ok: changed(c, ['seq'], SEQ) }] },
    ] },
  { id: 'play', title: 'Play it yourself', blurb: 'keys, scales, chords and arpeggios',
    end: 'Every key fits the scale, so you can\'t hit a wrong one. Try the arpeggiator on other sounds and speeds.',
    steps: [
      add('melody', 'LEAD', 'Add a lead', 'A LEAD plays one note at a time, from your keyboard.'),
      { title: 'Play some notes', aim: ['dev', 'melody'], text: 'Click the LEAD to select it, then press the keys A to L. Hold one and press another to slide between them.',
        checks: c => [running(c), { label: `different notes: ${Math.min(heard(c, 'melody'), 4)} of 4`, ok: heard(c, 'melody') >= 4 }] },
      { title: 'Change the scale', aim: ['knob', 'melody', 'scale', 'last'], text: 'SCALE picks which notes the keys give you. Minor sounds darker, major brighter. Pick another and play again.',
        start: c => keep(c, ['melody'], ['scale']), checks: c => [{ label: 'a different scale', ok: changed(c, ['melody'], ['scale']) }, { label: 'play a note in it', ok: changed(c, ['melody'], ['scale']) && heard(c, 'melody') >= 1 }] },
      add('poly', 'POLY SYNTH', 'Add a poly synth', 'A POLY SYNTH plays many notes at once.'),
      { title: 'One key, whole chord', aim: ['knob', 'poly', 'chord', 'last'], text: 'Turn its CHORD knob to "scale chord". Click the POLY SYNTH to select it, and each key plays a chord that fits.',
        checks: c => [{ label: 'CHORD is not "one note"', ok: all(c, 'poly').some(i => i.p.chord.base > 0) }, { label: `chords played: ${Math.min(heard(c, 'poly'), 3)} of 3`, ok: all(c, 'poly').some(i => i.p.chord.base > 0) && heard(c, 'poly') >= 3 }] },
      { title: 'Add an arpeggiator', aim: ['order', 'arp'], text: 'It plays the notes of a chord one after another. It attaches to the sound you have selected. Add one, then hold a key.',
        checks: c => [has('arp', 'ARPEGGIATOR')(c), { label: 'hold a key: three or more notes running', ok: c.rack.arping >= 3 }] },
      { title: 'Let it run', aim: ['sel', '.dev[data-type="arp"] [data-toggle$=".hold"]'], text: 'Switch HOLD on, press a key and let go. It keeps running, so your hands are free for the knobs.',
        checks: c => [{ label: 'HOLD is on', ok: all(c, 'arp').some(i => i.p.hold.value) }, { label: 'running with no key held', ok: all(c, 'arp').some(i => i.p.hold.value && i.dev?.keys.size && ![...i.dev.keys.values()].some(k => k.down)) }] },
    ] },
  { id: 'move', title: 'Knobs that move', blurb: 'cables, LFOs and pumping',
    end: 'Any smooth knob takes a cable: pitch, pan, reverb, even another LFO\'s speed. Small amounts go a long way.',
    steps: [
      add('puff', 'FILTER', 'Something to move', 'A FILTER\'s cutoff is the classic knob to move by itself.'),
      add('lfo', 'LFO', 'Add an LFO', 'An LFO turns knobs for you, slowly up and down.'),
      { title: 'Plug it in', aim: ['sel', '.dev[data-type="lfo"] .jack'], text: 'Drag a cable from the LFO\'s first socket onto the FILTER\'s CUTOFF. The ring shows how far it goes, the dot where it is.',
        checks: c => [running(c), { label: 'a cable from LFO to CUTOFF', ok: links(c, 'lfo').some(l => l.id.endsWith('.cutoff')) }] },
      { title: 'Lock it to the beat', aim: ['sel', '.dev[data-type="lfo"] [data-toggle$=".sync"]'], text: 'Press SYNC and the LFO follows the tempo. CYCLE sets how long one round takes.',
        start: c => keep(c, ['lfo'], ['cycle']), checks: c => [{ label: 'SYNC is on', ok: all(c, 'lfo').some(i => i.p.sync.value) }, { label: 'a different CYCLE', ok: changed(c, ['lfo'], ['cycle']) }] },
      add('env', 'ENVELOPE', 'Add an envelope', 'An ENVELOPE moves knobs too, but only when something happens: a note, a drum hit, a beat.'),
      { title: 'Make it pump', aim: ['knob', 'env', 'trigger', 'last'], text: 'Set TRIGGERED BY to "every beat". Drag a cable to a LEVEL knob in the mixer, then turn that cable\'s amount left. The sound ducks on each beat.',
        checks: c => [{ label: 'triggered by a beat or a drum', ok: all(c, 'env').some(i => i.p.trigger.base > 0) }, { label: 'a cable to a LEVEL knob', ok: links(c, 'env').some(l => l.id.endsWith('.level')) },
          { label: 'its amount turned left, past −30%', ok: links(c, 'env').some(l => l.id.endsWith('.level') && l.amt < -0.3) }] },
    ] },
  { id: 'sample', title: 'Sample yourself', blurb: 'record the rack and play it as an instrument',
    end: 'Now mute the originals and build something new from the recording. You can sample the sampler, too.',
    steps: [
      { title: 'Get something going', aim: ['order', 'sprout'], text: 'You\'ll record whatever is playing. Have at least two sounds running: DRONE, TEXTURE, NOISE or DRUMS, switched ON.',
        checks: c => [running(c), { label: `sounds playing: ${Math.min(c.rack.sounding, 2)} of 2`, ok: c.studio.running && c.rack.sounding >= 2 }] },
      add('sampler', 'SAMPLER', 'Add a sampler', 'It records the rack itself, no microphone needed.'),
      { title: 'Record', aim: ['sel', '.dev[data-type="sampler"] .sample'], text: 'Press SAMPLE. With a beat running it waits for the next bar, then records. HOW LONG sets how many bars.',
        start: c => all(c, 'sampler').map(i => i.opts.sample), checks: c => [running(c), { label: 'a new recording', ok: all(c, 'sampler').some(i => i.opts.sample && !c.m.includes(i.opts.sample)) }] },
      { title: 'Play it', aim: ['dev', 'sampler'], text: 'The keys A to L now play your recording at different notes. PLAYBACK starts on "freeze", which holds one moment as a pad.',
        checks: c => [{ label: `different notes: ${Math.min(heard(c, 'sampler'), 3)} of 3`, ok: heard(c, 'sampler') >= 3 }] },
      { title: 'Find another moment', aim: ['knob', 'sampler', 'start', 'last'], text: 'POSITION picks the part it plays from. Turn it while you hold a key and listen to it travel through the recording.',
        start: c => keep(c, ['sampler'], ['start']), checks: c => [{ label: 'POSITION moved', ok: changed(c, ['sampler'], ['start']) }, { label: 'a key pressed', ok: heard(c, 'sampler') >= 1 }] },
      { title: 'Turn it into chords', aim: ['knob', 'sampler', 'chord', 'last'], text: 'Set CHORD to "scale chord" and play again. One key, three copies of your own music in harmony.',
        checks: c => { const ok = all(c, 'sampler').some(i => i.p.chord.base > 0); return [{ label: 'CHORD is not "one note"', ok }, { label: 'play it', ok: ok && heard(c, 'sampler') >= 1 }]; } },
    ] },
  { id: 'fx', title: 'Bend the sound', blurb: 'delay, pitch shifting and distortion',
    end: 'Order matters: distortion before an echo is not the same as after it. Drag their cables to try another order.',
    steps: [
      { ...add('delay', 'DELAY', 'Add a delay', 'Echoes in time with the tempo.'), text: 'Echoes in time with the tempo. Click a sound on the rack first, so the effect plugs in after it. Then click DELAY in the list.' },
      { title: 'Build up echoes', aim: ['knob', 'delay', 'repeats', 'last'], text: 'REPEATS sets how long the echoes keep coming. It works best on something short, like drums or plucked notes.',
        checks: c => { const v = Math.max(0, ...all(c, 'delay').map(i => i.p.repeats.base)); return [running(c), { label: `REPEATS above 70% (now ${pct(v)})`, ok: v > 0.7 }]; } },
      add('pitch', 'PITCH SHIFTER', 'Add a pitch shifter', 'It adds a copy of the sound at another pitch.'),
      { title: 'Go down an octave', aim: ['knob', 'pitch', 'shift', 'last'], text: 'SEMITONES sets how far the copy moves. 12 is one octave: −12 adds weight, +12 adds sparkle, +7 makes a fifth.',
        checks: c => [{ label: `SEMITONES on −12 or +12${all(c, 'pitch').length ? ` (now ${all(c, 'pitch').at(-1).p.shift.format()})` : ''}`, ok: all(c, 'pitch').some(i => Math.abs(i.p.shift.base) === 12) }] },
      add('drive', 'DRIVE', 'Add some dirt', 'DRIVE goes from warm to wrecked.'),
      { title: 'Fold it', aim: ['knob', 'drive', 'shape', 'last'], text: 'Switch TYPE to "fold" and push DRIVE up. Folding bends the wave back on itself, which turns metallic.',
        checks: c => [{ label: 'TYPE is "fold"', ok: all(c, 'drive').some(i => i.p.shape.option === 'fold') }, { label: 'DRIVE above 50%', ok: all(c, 'drive').some(i => i.p.drive.base > 0.5) }] },
    ] },
  { id: 'patch', title: 'Plug things together', blurb: 'audio cables, splits and shared effects',
    end: 'Point at a device to see its cable to the mixer. Ctrl+Z undoes any cable, so try things.',
    steps: [
      { title: 'Two sounds', aim: ['order', 'melody'], text: 'You need two sounds to plug in. A DRONE and a LEAD will do. Each one gets its own mixer channel.',
        checks: c => { const n = [...c.studio.inst.values()].filter(i => isSource(i.type)).length; return [{ label: `sounds on the rack: ${Math.min(n, 2)} of 2`, ok: n >= 2 }]; } },
      add('delay', 'DELAY', 'Add a delay', 'It plugs in after the sound you have selected. The cable between them shows it.'),
      { title: 'Plug in a cable', aim: ['sel', '.dev[data-family="voice"] [data-port="out"], .dev[data-family="instrument"] [data-port="out"]'],
        text: 'Every sound has an OUT socket at the top left. Drag from the OUT of a different sound and drop it on the DELAY.',
        start: c => all(c, 'delay').flatMap(i => c.studio.insOf(i.id).map(a => a + i.id)),
        checks: c => [{ label: 'a new cable into the DELAY', ok: all(c, 'delay').some(i => c.studio.insOf(i.id).some(a => !c.m.includes(a + i.id))) }] },
      { title: 'Unplug it', aim: ['sel', '.dev[data-type="delay"] [data-port="in"]'], text: 'Both sounds echo now, and share a channel. Drag a cable off the DELAY\'s IN socket and drop it on nothing. That sound gets its own channel back.',
        start: c => all(c, 'delay').reduce((n, i) => n + c.studio.insOf(i.id).length, 0),
        checks: c => [{ label: 'one cable fewer in the DELAY', ok: all(c, 'delay').reduce((n, i) => n + c.studio.insOf(i.id).length, 0) < c.m }] },
      { title: 'Send it two ways', aim: ['sel', '.dev[data-family="voice"] [data-port="out"], .dev[data-family="instrument"] [data-port="out"]'],
        text: 'Hold Shift while you drop an OUT cable and the old cable stays too. Plug a sound into the DELAY and a mixer channel: clean on one, echoes on the other.',
        checks: c => [{ label: 'one sound with two cables', ok: [...c.studio.inst.values()].some(i => isSource(i.type) && c.studio.outsOf(i.id).length > 1) }] },
      add('freeze', 'FREEZE', 'Add a freeze', 'FREEZE holds a moment of sound.'),
      { title: 'Hold a moment', aim: ['sel', '.dev[data-type="freeze"] [data-toggle$=".hold"]'], text: 'While something plays through it, press FREEZE. That instant becomes a pad. Turn PITCH to −12 for a deep one.',
        checks: c => [running(c), { label: 'something is plugged into it', ok: all(c, 'freeze').some(i => c.studio.busOf(i.id) || c.studio.upstream(i.id).some(a => isSource(c.studio.inst.get(a).type))) }, { label: 'FREEZE is on', ok: all(c, 'freeze').some(i => i.p.hold.value) }] },
    ] },
  { id: 'mix', title: 'Mix it', blurb: 'balance, space and a finished sound',
    end: 'Turn it down and listen again. If you can still hear every part, the balance is good.',
    steps: [
      { title: 'Three channels', aim: ['order', 'sprout'], text: 'Every sound gets its own channel in the mixer on the right. Have at least three.',
        checks: c => [{ label: `mixer channels: ${Math.min(c.studio.channels.length, 3)} of 3`, ok: c.studio.channels.length >= 3 }] },
      { title: 'Balance', aim: ['sel', '.console'], text: 'LEVEL is the slider of each channel. Pick the sound that matters most and pull another one down.',
        start: c => Object.fromEntries(c.studio.channels.map(h => [h.id, h.p.level.base])),
        checks: c => [{ label: 'one LEVEL turned down clearly', ok: c.studio.channels.some(h => c.m[h.id] - h.p.level.base > 0.12) }] },
      { title: 'Spread it out', aim: ['sel', '.console'], text: 'PAN is the dark knob of each channel: left or right. Put two sounds on opposite sides and leave the bass in the middle.',
        checks: c => [{ label: 'one sound to the left', ok: c.studio.channels.some(h => h.p.pan.base < -0.15) }, { label: 'one sound to the right', ok: c.studio.channels.some(h => h.p.pan.base > 0.15) }] },
      { title: 'Share one room', aim: ['sel', '[data-bus="space"]'], text: 'Click the REVERB BUS at the bottom right, then add a REVERB. The purple knob of each channel sends that sound into it: less sounds closer.',
        start: c => Object.fromEntries(c.studio.channels.map(h => [h.id, h.p.send.base])),
        checks: c => [{ label: 'a REVERB on the reverb bus', ok: c.studio.spaceFx.some(id => c.studio.inst.get(id)?.type === 'nebula') }, { label: 'change how much one sound sends', ok: c.studio.channels.some(h => h.id in c.m && Math.abs(c.m[h.id] - h.p.send.base) > 0.1) }] },
      { title: 'Make room', aim: ['order', 'eq'], text: 'Too much bass from several sounds gets muddy. Click a sound that isn\'t the bass, add an EQ and turn its BASS down.',
        checks: c => [has('eq', 'EQ')(c), { label: 'BASS below −4 dB', ok: all(c, 'eq').some(i => i.p.low.base < -4) }] },
      { title: 'Glue it together', aim: ['sel', '[data-bus="master"]'], text: 'Click MASTER, then add a COMPRESSOR. On the whole mix it gently evens everything out.',
        checks: c => [{ label: 'a COMPRESSOR on the master', ok: c.studio.masterFx.some(id => c.studio.inst.get(id)?.type === 'comp') }] },
    ] },
];
