// LEARNING THE BASICS, and the pages GOOD TO KNOW (docs in CLAUDE.md, "THE BASICS"). Data only: main.js runs the steps the way it runs the explorations (lessons.js).
// The basics are what one has to know before any module matters: tooltips, switches, cables, the mixer. They have a small rack of their own (PRACTICE): a new TUTORIAL
// begins with it as the player's rack, anywhere else it is put in front of theirs (inside.js) until they go back, or keep it. Nothing is locked, anybody may wander off.
//   draw: what the left page shows, where that isn't the aim
//   step   as in lessons.js: { title, text, aim, start(c), checks(c) }, and
//          then: aim once its module is there (first the list, then the socket) · art: html for the left page instead of the drawing
import { FACES } from '../../devices/faces.js';
import { helpFor } from '../../devices/help.js';

const body = (type, f) => new URL(`../../devices/bodies/${type}/${f}.webp`, import.meta.url).href;
const icons = types => types.map(t => `<img src="${body(t, 'icon')}" alt="${FACES[t].model}" title="${FACES[t].model}">`).join('');
// a round piece of a module's ink drawing: x, y in its layout's px
const cut = (type, w, x, y, k, words) => `<figure><span class="cutout"><img src="${body(type, 'sketch')}" alt="" style="width:${w * k}px;left:${57 - x * k}px;top:${57 - y * k}px"></span><figcaption>${words}</figcaption></figure>`;
const inst = (c, id) => c.studio.inst.get(id), all = (c, type) => [...c.studio.inst.values()].filter(i => i.type === type);
const plays = c => c.studio.seqTargets('seq1').some(t => t.id === 'sitar1');
const running = c => ({ label: 'sound is running (space)', ok: c.studio.running });

export const PRACTICE = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'blip1', type: 'blip', n: 1, x: 0, y: 0, opts: {}, params: { on: 1, pitch: 55, level: 0.55, wave: 2 } },
    { id: 'sitar1', type: 'sitar', n: 1, x: 6, y: 0, opts: {}, params: {} },
    { id: 'seq1', type: 'seq', n: 1, x: 6, y: 9, opts: { target: 'sitar1' }, params: { on: 0 } },
    { id: 'nebula1', type: 'nebula', n: 1, x: 0, y: 22, opts: { wetOnly: true }, params: {} },
  ],
  channels: ['ch1', 'ch2'].map(id => ({ id, params: { level: 0.8, pan: 0, send: 0, mute: 0 } })),
  wires: [['blip1', 'ch1'], ['sitar1', 'ch2']],
  spaceFx: ['nebula1'], masterFx: [], master: { tone: 0, volume: 0.75 }, panel: { key: 55, tempo: 84, swing: 0 },
};
// is this (still) the practice rack? Then the steps can go on where they were
export const isPractice = studio => ['blip1', 'sitar1', 'seq1'].every(id => studio.inst.get(id)?.type === id.slice(0, -1));

const KINDS = [
  ['Instruments', ['sitar', 'guitar', 'poly'], 'silent until somebody tells them what to play'],
  ['Players', ['seq', 'arp', 'loom'], 'make no sound: they tell instruments what to play'],
  ['On their own', ['blip', 'space', 'riddim'], 'switch them on and they play'],
  ['Effects', ['delay', 'puff', 'tsalal'], 'take a sound and change it'],
  ['Helpers', ['split', 'combine', 'scaler'], 'share out, join and tidy up'],
];

export const BASICS = {
  id: 'basics', title: 'Learning the basics', end: 'That is all you need to start. Everything in the module list is yours to try.',
  steps: [
    { title: 'Make a sound', aim: ['knob', 'blip', 'pitch', 'first'],
      text: `Press the <b>space bar</b>, or START at the top left. That hum is the DRONE. Space stops it again, whenever you like.</p>
        <p>Now take its big PITCH dial. Hold the mouse button down on it and move <b>up or down</b>, not round in a circle. The mouse wheel works too. Hold shift for small steps, and double-click to put a dial back where it was made to stand.`,
      start: c => ({ hz: inst(c, 'blip1')?.p.pitch.base }),
      checks: c => [running(c), { label: 'turn PITCH and hear it move', ok: Math.abs(12 * Math.log2((inst(c, 'blip1')?.p.pitch.base ?? c.m.hz) / c.m.hz)) > 1.5 }] },
    { title: 'Ask anything what it is',
      text: `Rest the mouse on something for a moment, without clicking. A small note says what it does. Nearly everything here has one: dials, switches, sockets, the keys on the top bar.</p>
        <p>So you never need to know a module before you use it. When you wonder what a dial is for, ask it.`,
      art: `<div class="asking"><span class="cutout big"><img src="${body('blip', 'sketch')}" alt="" style="width:246px;left:-28px;top:-190px"></span><span class="tipnote">${helpFor('blip', 'pitch')}</span><svg viewBox="0 0 20 28" aria-hidden="true"><path d="M2 2V22L7 17.5L10.5 25.5L14 24L10.5 16.5H17Z"/></svg></div>`,
      start: () => ({}), checks: c => [{ label: `things you have asked: ${Math.min(c.tips, 3)} of 3`, ok: c.tips >= 3 }] },
    { title: 'On and off', aim: ['sel', '.dev[data-type="blip"] [data-toggle$=".on"]'],
      text: `Many modules can be switched off without taking them away. The switch looks different from maker to maker: a small lever, a round button to step on, a key that lights up.</p>
        <p>The DRONE has a lever at its top left. Click it to silence the drone, and click it again to have it back. Some modules have no switch at all. Those are quiet when nobody plays them.`,
      art: `<div class="threeways">${cut('blip', 170, 32, 36, 1.5, 'a lever')}${cut('delay', 260, 184, 358, 1.05, 'a footswitch')}${cut('freeze', 645, 496, 92, 0.85, 'a key that lights')}</div>`,
      start: () => ({}), checks: c => { const on = inst(c, 'blip1')?.p.on.base; if (!on) c.m.off = true; return [{ label: 'switch the DRONE off', ok: !!c.m.off }, { label: 'and on again', ok: !!c.m.off && !!on }]; } },
    { title: 'Who does what', aim: ['sel', '.dev[data-type="seq"] [data-toggle$=".on"]'],
      text: `There are five kinds of module, and it helps to know which one you're looking at.</p>
        <p>The SITAR has been silent all this time. It's an instrument, and nobody has told it what to play. The SEQUENCER below it can. Switch the SEQUENCER <b>on</b> and listen.</p>
        <p>A few can do both. A FIDDLE plays the notes it's sent, or a tune it knows.`,
      art: `<div class="fivekinds">${KINDS.map(([name, types, words]) => `<div><span>${icons(types)}</span><p><b>${name}</b><br>${words}</p></div>`).join('')}</div>`,
      checks: c => [running(c), { label: 'the SEQUENCER is on, and the SITAR plays', ok: !!inst(c, 'seq1')?.p.on.base && plays(c) }] },
    { title: 'Cables', aim: ['sel', '.dev[data-type="sitar"] .jack[data-port="notes"]'],
      text: `The cable between the two carries the notes. Take its plug out of the NOTES socket on the SITAR: press on it, drag it away, and let go over nothing. The SITAR falls silent.</p>
        <p>Now plug it in again. Drag from the PLAYS socket on the SEQUENCER to the SITAR. While you hold a cable, everything it fits lights up.`,
      start: () => ({}), checks: c => { if (!plays(c)) c.m.out = true; return [{ label: 'pull the cable out', ok: !!c.m.out }, { label: 'plug it back in', ok: !!c.m.out && plays(c) }]; } },
    { title: 'Some plug themselves in', aim: ['order', 'delay'],
      text: `To save you time, a new module is plugged in for you where there's only one sensible place. It goes to whatever you clicked last.</p>
        <p>Click the SITAR, so that it's selected. Then find DELAY in the module list on the left and click it. It makes echoes, and the SITAR now runs through it. The cable shows the way the sound goes.`,
      checks: c => [{ label: 'a DELAY behind the SITAR', ok: all(c, 'delay').some(d => c.studio.upstream(d.id).includes('sitar1')) }] },
    { title: 'Some wait for you', aim: ['order', 'lfo'], then: ['sel', '.dev[data-type="lfo"] .jack'],
      text: `Sometimes only you can decide. An LFO is an invisible hand that turns a dial slowly up and down. But which dial?</p>
        <p>Click LFO in the list. Then drag a cable from its first socket to any dial that lights up. BRIGHTNESS on the SITAR is a good one, or PITCH on the DRONE if you like it seasick.</p>
        <p>If a new module seems to do nothing, look at its sockets first. An empty one is usually why.`,
      checks: c => [{ label: 'an LFO on the rack', ok: all(c, 'lfo').length > 0 }, { label: 'a cable from it to a dial', ok: all(c, 'lfo').some(i => (i.opts.links ?? []).some(Boolean)) }] },
    { title: 'The mixer', aim: ['sel', '.console'],
      draw: ['page', 'channel', [['a', 'send'], ['b', 'pan'], ['c', 'mute'], ['d', 'level']], [], 0, [['a', 'send', 'how much goes to the shared room', 'reverb'], ['b', 'pan', 'left or right', 'pan'], ['c', 'mute', 'silence, and SOLO beside it', 'mute'], ['d', 'level', 'how loud', 'the slider']]],
      text: `Every sound ends up in the mixer on the right, in a channel of its own. The name at the bottom of the strip says whose it is.</p>
        <p>The slider is how loud it is. MUTE silences it, SOLO silences all the others. PAN moves it left or right. The purple dial sends it into a shared room, the REVERB BUS, and makes it sound further away.`,
      start: c => ({ lv: Object.fromEntries(c.studio.channels.map(h => [h.id, h.p.level.base])), send: Object.fromEntries(c.studio.channels.map(h => [h.id, h.p.send.base])) }),
      checks: c => { const ch = c.studio.channels; if (ch.some(h => h.p.mute.base)) c.m.hush = true; return [
        { label: 'pull one slider down', ok: (c.m.down ||= ch.some(h => (c.m.lv[h.id] ?? 0) - h.p.level.base > 0.1)) }, { label: 'MUTE a sound, then let it back in', ok: !!c.m.hush && !ch.some(h => h.p.mute.base) },
        { label: 'turn up a purple REVERB dial', ok: (c.m.wet ||= ch.some(h => h.p.send.base - (c.m.send[h.id] ?? 1) > 0.15)) }]; } },
    { title: 'You can\'t break anything', aim: ['dev', 'lfo'],
      text: `Click the LFO on its plate, not on a dial, and press <b>Del</b>. It's gone, and its cables with it. Now press <b>ctrl+Z</b>. That takes back whatever you did last: a dial, a cable, a whole module. Press it again to go further back.</p>
        <p>Your rack is kept by itself in this browser, all the time. Close the page, come back tomorrow, and it stands there as you left it.`,
      start: c => ({ n: c.studio.inst.size }),
      checks: c => { const n = c.studio.inst.size; c.m.n = Math.max(c.m.n, n); if (n < c.m.n) c.m.gone = true; return [{ label: 'take a module away', ok: !!c.m.gone }, { label: 'and bring it back', ok: !!c.m.gone && n >= c.m.n }]; } },
  ],
};

// GOOD TO KNOW: { id, title, blurb, aim (what gets the ring on the page), key ([its label, where it is]) or draw (a module's ink drawing) or art, words, more: [[title, html]] }
const sheet = (type, words) => `<div><img src="${body(type, 'sketch')}" alt=""><p>${words}</p></div>`;
const PLACES = ['campfire', 'balcony', 'beach', 'orbit', 'foundry', 'coast'];
export const TOPICS = [
  { id: 'keys', title: 'Play it with your keyboard', blurb: 'the letters on your computer are notes',
    art: `<div class="typing"><div>${[...'WETYUOP'].map(k => `<kbd>${k}</kbd>`).join('')}</div><div>${[...'ASDFGHJKL'].map(k => `<kbd>${k}</kbd>`).join('')}</div><p>A to L play the notes, from low to high</p></div>`,
    words: ['Click an instrument on the rack, a SITAR or a LEAD, so that it\'s selected. Then press the letters <b>A to L</b> on your computer\'s keyboard. Each one is a note, and holding it down lets it ring.',
      'Most instruments have a SCALE dial. It picks a family of notes that sound well together, and the letters only play those. So you can\'t hit a wrong one.'],
    more: [['Other keys worth knowing', '<p><b>Space</b> starts and stops the sound. <b>Esc</b> lets go of everything.</p><p><b>B</b> puts this book away and takes it out again. <b>C</b> hides the cables. <b>/</b> finds a module by name.</p><p><b>Del</b> takes away the module you have clicked. <b>Ctrl+Z</b> undoes, <b>ctrl+Y</b> does it again.</p>'],
      ['Play a chord with one finger', '<p>A POLY SYNTH has a CHORD dial. Set it to "scale chord" and each letter plays a whole chord that fits.</p>']] },
  { id: 'save', title: 'Save, load and share', blurb: 'keep more than one rack, send one to a friend', aim: ['sel', '#codekey'], key: ['save / load', 'on the top bar, to the right'],
    words: ['The rack you\'re working on is kept by this browser without you doing anything. SAVE / LOAD is for keeping more than one, and for giving them to other people.',
      'There are two ways. A <b>file</b> holds everything. A <b>save code</b> is a piece of text you can paste into a chat.'],
    more: [['As a file', '<p>Press SAVE TO A FILE, or <b>ctrl+S</b> at any time. The file goes to your downloads. It holds the modules, cables and dials, what you painted, and everything you recorded or loaded.</p><p>To open one, drop it anywhere on this page.</p>'],
      ['As a code', '<p>Press COPY and paste it to a friend. They copy it and press <b>ctrl+V</b> anywhere in the studio, and your rack stands in front of them.</p><p>A code carries the music and nothing else. Recordings, films and paint are too large for text: use a file for those.</p>'],
      ['Before you load', '<p>What you load takes the place of the rack you have. Ctrl+Z brings yours back.</p>'],
      ['In a career', '<p>There a rack is something you earn, so it can\'t be loaded. Codes and files open in SANDBOX and TUTORIAL.</p>']] },
  { id: 'rec', title: 'Record your music', blurb: 'a sound file of what you hear', aim: ['sel', '#rec'], key: ['rec', 'on the top bar, beside START'],
    words: ['Press REC, play, and press it again to stop. What you heard is now a WAV file in your downloads. Any player opens it, and any music or film program.',
      'It records the whole mix, just as it leaves the rack. The sounds of the place, the fire or the sea, are not in it, and neither are the clicks of the switches.'],
    more: [['How long', '<p>Up to twenty minutes in one go.</p>'], ['Into a jar', '<p>The JARS key records a few bars of your rack into a glass jar that plays them round and round. The rack it came from is kept inside, so you can open the jar and change it. Put several on the shelf and they play one after another, as a song.</p>'],
      ['Into an instrument', '<p>A SAMPLER records the rack as well, but then you play the recording with your keyboard, higher and lower.</p>']] },
  { id: 'mic', title: 'Use a microphone', blurb: 'sing, speak or record the kettle', draw: 'tape',
    words: ['There\'s no switch for it anywhere. A few modules listen by themselves once you ask them to, and the VOICE RECORDER is the one to start with. Add it, start the rack, and press its REC.',
      'The first time, your browser asks whether this page may use the microphone. Say yes. The sound stays on your computer: nothing is sent anywhere.'],
    more: [['What you can do with it', '<p><b>VOICE RECORDER</b> records you, in layers, and plays you back faster, slower or in pieces.</p><p><b>HARMONIZER</b> makes a choir out of your voice, in the key of the music.</p><p><b>ACCOMPANIST</b> listens to what you sing and plays along.</p><p><b>DUB VOICE</b> turns what you say into echoes and shouts over a beat.</p>'],
      ['Wear headphones', '<p>With loudspeakers the microphone hears the music as well, and then itself, and then itself again. Headphones stop that.</p>'],
      ['If nothing comes in', '<p>Look for a small microphone or camera sign beside the address at the top of your browser. If the page was refused once, that\'s where you allow it.</p><p>Then check that Windows or your Mac listens to the right microphone.</p>']] },
  { id: 'midi', title: 'Play with a MIDI keyboard', blurb: 'what MIDI is, and how to plug one in', aim: ['sel', '#midi'], draw: 'midikeys',
    words: ['MIDI is how electronic instruments talk to each other. It carries no sound, only what your hands do: this key went down, this hard, now it came up. The keyboard sends that, and a module here makes the sound.',
      'Plug the keyboard into your computer and press <b>MIDI</b>, at the bottom right of this page. Your browser asks for permission once. Then click an instrument on the rack and play. It needs Chrome or Edge.'],
    more: [['Its dials and sliders', '<p>Rest the mouse on a dial here and turn one on your keyboard. From then on they belong together.</p>'],
      ['As a module', '<p>Add a MIDI KEYBOARD to the rack and every part of the real one has sockets, for notes and for turning dials. If a part does nothing, press LEARN on it.</p>'],
      ['If it feels late', '<p>The DELAY key, next to MIDI, shows how long it takes from your finger to the sound, and has settings that make it shorter.</p>'],
      ['A game controller', '<p>That works too. Add a GAMEPAD, and sticks, buttons and triggers play notes and turn dials.</p>']] },
  { id: 'modes', title: 'Tutorial, career, sandbox', blurb: 'three ways to play, each with its own rack', aim: ['sel', '#modekey'],
    art: `<div class="threemodes">${sheet('blip', '<b>TUTORIAL</b> everything open, and somebody beside you')}${sheet('slime', '<b>CAREER</b> earn your modules')}${sheet('drums', '<b>SANDBOX</b> everything open, all by yourself')}</div>`,
    words: ['The key at the far right of the top bar says which one you\'re in. Press it to go back to the opening screen and pick another. Each keeps a rack of its own, so nothing gets lost.',
      '<b>TUTORIAL</b> and <b>SANDBOX</b> have every module from the start. The tutorial begins with the basics, the sandbox with a rack that already plays. After that they\'re the same.'],
    more: [['What a career is', '<p>You begin with very little. Small creatures in glass jars listen to what you play and turn it into points. Each kind likes something else, so different music feeds different creatures.</p><p>With the points you buy modules in the shops, and every place has other goods.</p>'],
      ['Which one to pick', '<p>To make music, take the sandbox. For something to work towards, a career. This book lies on the desk in all three.</p>']] },
  { id: 'places', title: 'The place behind the rack', blurb: 'a fire, a beach, a balcony by night', aim: ['sel', '#scene'],
    art: `<div class="sixplaces">${PLACES.map(p => `<img src="${new URL(`../../scenes/${p}/card.webp`, import.meta.url).href}" alt="">`).join('')}</div>`,
    words: ['Your rack stands somewhere. Press the SCENE key at the bottom right to go somewhere else. The two dials beside it are how loud the place is and how much light it throws on your modules.',
      'The place listens. Hits, chords and echoes show up in it, each in its own way, and the longer you play the more there is to see. It never changes your music, and it\'s never in a recording.'],
    more: [['Hide all', '<p>The key at the very bottom right moves the camera away until your rack stands in the place, still playing. Then it follows the music by itself. Good for listening, for guests and for filming. Esc brings everything back.</p>'],
      ['In a career', '<p>There a place is somewhere you travel to, and each has its own shop.</p>']] },
  { id: 'paint', title: 'Paint your rack', blurb: 'a brush, and nearly everything takes paint', aim: ['sel', '#paintkey'], key: ['paint', 'at the bottom right'],
    words: ['Press PAINT and you hold a brush. Modules, dials, the mixer, the rails of the rack: paint what you like. The right mouse button is a rag that wipes it off again. Esc puts the brush away.',
      'It\'s kept with your rack, and a saved file takes it along.'],
    more: [['Paint you can hear', '<p>The PAINT dial on the palette is down to begin with. Turn it up, and the more of a module you\'ve painted, the more its sound breaks up into brush strokes.</p>'],
      ['The wheel', '<p>WHEEL on the palette takes you to a pottery wheel that turns with the beat. Hold the brush still and the pot paints itself in rings.</p>']] },
];
