// LEARNING THE BASICS, and TIPS AND TRICKS (docs in CLAUDE.md, "THE BASICS"). Data only: main.js runs the steps the way it runs the explorations (lessons.js).
// The basics are what one has to know before any module matters: tooltips, switches, cables, the mixer. They have a small rack of their own (PRACTICE): a new TUTORIAL
// begins with it as the player's rack, anywhere else it is put in front of theirs (inside.js) until they go back, or keep it. Nothing is locked, anybody may wander off.
//   draw: what the left page shows, where that isn't the aim
//   step   as in lessons.js: { title, text, aim, start(c), checks(c) }, and
//          enter(c): once, as the step begins (start runs again whenever a module comes) · more: [[title, html]], sections that open, for who wants to know more
//          then: aim once its module is there (first the list, then the socket) · art: html for the left page instead of the drawing
import { helpFor } from '../../devices/help.js';

const body = (type, f) => new URL(`../../devices/bodies/${type}/${f}.webp`, import.meta.url).href;
// a round piece of a module's ink drawing: x, y in its layout's px
const cut = (type, w, x, y, k, words) => `<figure><span class="cutout"><img src="${body(type, 'sketch')}" alt="" style="width:${w * k}px;left:${57 - x * k}px;top:${57 - y * k}px"></span><figcaption>${words}</figcaption></figure>`;
const inst = (c, id) => c.studio.inst.get(id), all = (c, type) => [...c.studio.inst.values()].filter(i => i.type === type);
const plays = c => c.studio.seqTargets('seq1').some(t => t.id === 'sitar1');
const running = c => ({ label: 'sound is running (space)', ok: c.studio.running });

// everything a step asks for stands clear of the book, which covers the right part of the rack from the second row down
export const PRACTICE = {
  format: 'homebrew-rack', version: 2, instrument: 'studio',
  devices: [
    { id: 'blip1', type: 'blip', n: 1, x: 0, y: 0, opts: {}, params: { on: 1, pitch: 55, level: 0.55, wave: 2 } },
    { id: 'sitar1', type: 'sitar', n: 1, x: 6, y: 0, opts: {}, params: {} },
    { id: 'seq1', type: 'seq', n: 1, x: 0, y: 18, opts: { target: 'sitar1' }, params: { on: 0 } },
    { id: 'nebula1', type: 'nebula', n: 1, x: 6, y: 9, opts: { wetOnly: true }, params: {} },
  ],
  channels: ['ch1', 'ch2'].map(id => ({ id, params: { level: 0.8, pan: 0, send: 0, mute: 0 } })),
  wires: [['blip1', 'ch1'], ['sitar1', 'ch2']],
  spaceFx: ['nebula1'], masterFx: [], master: { tone: 0, volume: 0.75 }, panel: { key: 55, tempo: 84, swing: 0 },
};
// is this (still) the practice rack? Then the steps can go on where they were
export const isPractice = studio => ['blip1', 'sitar1', 'seq1'].every(id => studio.inst.get(id)?.type === id.slice(0, -1));

// one chain, as it stands on the practice rack (the DELAY joins it two steps later): who makes the notes, who plays them, who changes the sound.
// Whole modules as they are rendered: `make.py -- <type> --only thumb --large`, 1000 px wide; TUNE = the steps lit on a new SEQUENCER
const TUNE = [[0, 9], [2, 7], [4, 5], [6, 6], [8, 4], [10, 5], [11, 7], [13, 8]];
const LIT = TUNE.map(([c, r]) => `<rect x="${114 + 50.9 * c}" y="${52 + 32 * r}" width="43" height="24" rx="6" fill="#ff8a2b"/>`).join('');
const module = (type, x, y, w, h, more = '') => `<svg x="${x}" y="${y}" width="${w}" height="${w * h / 1000}" viewBox="0 0 1000 ${h}"><clipPath id="chain-${type}"><rect width="992" height="${h - 12}" rx="${type === 'delay' ? 70 : 22}"/></clipPath><image href="${body(type, 'thumb-large')}" width="1000" height="${h}" clip-path="url(#chain-${type})"/>${more}</svg>`;
const says = (x, y, n, name, ...lines) => `<circle cx="${x + 9}" cy="${y - 5}" r="9.5"/><text class="n" x="${x + 9}" y="${y - 1}">${n}</text><text x="${x + 25}" y="${y}"><tspan class="b">${name}</tspan>${lines.map(l => `<tspan x="${x}" dy="18">${l}</tspan>`).join('')}</text>`;
const wire = (kind, d) => `<path class="shade" d="${d}"/><path class="${kind}" d="${d}"/><path class="${kind} shine" d="${d}"/>`;
const CHAIN = `<svg class="chain" viewBox="0 0 330 452" role="img" aria-label="A cable carries notes from the SEQUENCER to the SITAR, another carries the sound of the SITAR to the DELAY, and from there it goes to the mixer">
  ${module('seq', 0, 4, 186, 625, LIT)}
  ${module('sitar', 0, 172, 214, 301)}
  ${module('delay', 34, 292, 98, 1574)}
  ${wire('notes', 'M163 84 C176 124 156 140 165 182')}
  ${wire('sound', 'M178 182 C214 268 60 236 46 305')}
  ${wire('sound', 'M113 305 C150 372 230 350 326 330')}
  <text class="i" x="176" y="150">notes</text><text class="i" x="164" y="258">sound</text><text class="i" x="222" y="366">to the mixer</text>
  ${says(204, 34, 1, 'SEQUENCER', 'makes the notes,', 'but no sound')}
  ${says(228, 196, 2, 'SITAR', 'plays the notes:', 'now it\'s a sound')}
  ${says(150, 398, 3, 'DELAY', 'takes the sound and', 'adds echoes to it')}</svg>`;
// step 5: the same two, above each other as on the rack, with both NOTES sockets ringed
const ringAt = (x, y, n) => `<circle class="here" cx="${x}" cy="${y}" r="12"/><circle cx="${x + 15}" cy="${y - 13}" r="8.5"/><text class="n" x="${x + 15}" y="${y - 9}">${n}</text>`;
const PAIR = `<svg class="chain" viewBox="0 0 330 420" role="img" aria-label="The cable goes from the NOTES socket on the SEQUENCER, at its lower right, to the NOTES socket on the SITAR, at its upper right">
  ${module('sitar', 0, 30, 300, 301)}
  ${module('seq', 0, 160, 230, 625, LIT)}
  ${wire('notes', 'M201 259 C222 300 262 190 232 45')}${ringAt(232, 45, 1)}${ringAt(201, 259, 2)}
  <text class="i" x="250" y="168">notes</text>
  ${says(0, 346, 1, 'NOTES on the SITAR', 'where the notes come in: pull the plug out here')}${says(0, 394, 2, 'NOTES on the SEQUENCER', 'where they go out: drag from here to the SITAR')}</svg>`;
// the same three side by side, for the picture on the manual's first page
export const ROW = `<svg class="chain" viewBox="0 0 372 118" aria-hidden="true">${module('seq', 0, 14, 150, 625, LIT)}${module('sitar', 162, 34, 134, 301)}${module('delay', 308, 7, 64, 1574)}${wire('notes', 'M131 79 C150 128 262 100 265 41')}${wire('sound', 'M273 41 C286 100 296 60 316 16')}</svg>`;

export const BASICS = {
  id: 'basics', title: 'Learning the basics', end: 'That is all you need to start. Everything in the module list is yours to try.',
  steps: [
    { title: 'Make a sound', aim: ['knob', 'blip', 'pitch', 'first'],
      text: `Everything you see here is a <b>rack</b>: a frame with modules in it. Each module is a small machine that does one thing. The red one on the left is a DRONE, and what it does is hum.</p>
        <p>Press the <b>space bar</b>, or START at the top left, and the whole rack starts. Press it again to stop, whenever you like.</p>
        <p>Then change the hum with its big PITCH dial, which sets how high or low the note is. Hold the mouse button down on the dial and move the mouse <b>up or down</b>, not round in a circle. The mouse wheel works too.</p>
        <p>Two useful tricks: hold <b>shift</b> to turn a dial in tiny steps, and <b>double-click</b> it to put it back where it was at the start.`,
      start: c => ({ hz: inst(c, 'blip1')?.p.pitch.base }),
      checks: c => [running(c), { label: 'turn PITCH and hear it move', ok: Math.abs(12 * Math.log2((inst(c, 'blip1')?.p.pitch.base ?? c.m.hz) / c.m.hz)) > 1.5 }] },
    { title: 'Ask anything what it is',
      text: `There are a lot of dials here, and you don't have to learn them by heart. Rest the mouse on one for a moment, without clicking, and a small note appears that says what it does.</p>
        <p>Nearly everything has such a note: dials, switches, the sockets that cables go into, and the keys along the top of the page.</p>
        <p>So whenever you meet a module you don't know, move the mouse over its dials and read. Then turn one and listen to what changes. You can't damage anything.</p>
        <p>Try it on three different things now.`,
      art: `<div class="asking"><span class="cutout big"><img src="${body('blip', 'sketch')}" alt="" style="width:246px;left:-28px;top:-190px"></span><span class="tipnote">${helpFor('blip', 'pitch')}</span><svg viewBox="0 0 20 28" aria-hidden="true"><path d="M2 2V22L7 17.5L10.5 25.5L14 24L10.5 16.5H17Z"/></svg></div>`,
      start: () => ({}), checks: c => [{ label: `things you have asked: ${Math.min(c.tips, 3)} of 3`, ok: c.tips >= 3 }] },
    { title: 'On and off', aim: ['sel', '.dev[data-type="blip"] [data-toggle$=".on"]'],
      text: `Many modules can be switched off while they stay on the rack. That's useful for hearing what a module adds: switch it off, listen, and switch it on again.</p>
        <p>The switch looks different from module to module. The drawing shows the three kinds you'll meet most: a small lever, a big round button like the ones guitarists step on, and a key that lights up while it's on.</p>
        <p>The DRONE has a lever at its top left. Click it to silence the drone, and once more to bring it back. Then switch it <b>off and leave it off</b>, so that you can hear the next module by itself.`,
      art: `<div class="threeways">${cut('blip', 170, 32, 36, 1.5, 'a lever')}${cut('delay', 260, 184, 358, 1.05, 'a footswitch')}${cut('freeze', 645, 496, 92, 0.85, 'a key that lights')}</div>`,
      start: () => ({}), checks: c => { const on = !!inst(c, 'blip1')?.p.on.base; if (!on) c.m.off = true; if (on && c.m.off) c.m.back = true; return [
        { label: 'switch the DRONE off', ok: !!c.m.off }, { label: 'and on again', ok: !!c.m.back }, { label: 'then off, and leave it', ok: !!c.m.back && !on }]; } },
    { title: 'Who does what', aim: ['sel', '.dev[data-type="seq"] [data-toggle$=".on"]'], art: CHAIN,
      enter: c => { const on = inst(c, 'blip1')?.p.on; if (on?.base) on.set(0, 'motor'); },      // whoever skipped the last step should hear the SITAR alone too
      text: `Most music here is made by a few modules in a chain, each with its own job. The drawing shows one, and the first two are on your rack already. The third, an effect, you'll add soon.</p>
        <p>The SITAR is an <b>instrument</b>. It doesn't play notes by itself. It needs to be fed notes by something that generates them, and that's why it has been quiet until now.</p>
        <p>The SEQUENCER is one of those. Each lit step on it is a note, and it goes through them from left to right, over and over. Switch it <b>on</b>, with the lever at its lower left, and the SITAR plays them.</p>
        <p>Homebrew has many other ways to make notes. You can pick chords with CHORDS, for example. Some are more experimental: an ANT FARM turns the movement of ants into a tune, and a LOOM plays the pattern of the cloth it weaves.`,
      more: [['Modules that need no notes', '<p>Some play as soon as you switch them on. The DRONE is one. Others, like SPACE BAND, are a whole band in a box, with their own drums, bass and tunes.</p><p>A few do both. A FIDDLE plays the notes it\'s sent, but it also knows some tunes and can play them alone.</p>'],
        ['Small helpers', '<p>These make no sound and no notes. They sit in between. A SPLITTER sends one sound to several places, a COMBINER joins several into one, and a SCALER makes sure that every note fits the scale you choose.</p>']],
      checks: c => [running(c), { label: 'the SEQUENCER is on, and the SITAR plays', ok: !!inst(c, 'seq1')?.p.on.base && plays(c) }] },
    { title: 'Cables', aim: ['sel', '.dev[data-type="sitar"] .jack[data-port="notes"]'], art: PAIR,
      text: `Modules are joined with cables. The blue one here runs from the NOTES socket on the SEQUENCER to the NOTES socket on the SITAR, and the notes travel along it. You can see them run through as small lights.</p>
        <p>To see what it does, take it out. Press on its plug in the <b>NOTES socket on the SITAR</b>, drag it away, and let go over an empty place. The SEQUENCER still runs, but nobody gets its notes any more, so the SITAR falls silent.</p>
        <p>Now plug it back in. Press on the <b>NOTES socket on the SEQUENCER</b>, at its lower right, and drag to the SITAR. You can let go anywhere on it. While you hold a cable, everything it fits lights up.`,
      more: [['Telling cables apart', '<p>A woven cable carries <b>notes</b>. A thick, smooth one carries <b>sound</b>, and glows as the sound gets louder. A thin, shiny one <b>turns a dial</b>: you\'ll use one of those soon.</p><p>If they\'re in your way, <b>C</b> hides them and brings them back.</p>']],
      start: () => ({}), checks: c => { if (!plays(c)) c.m.out = true; return [{ label: 'pull the cable out', ok: !!c.m.out }, { label: 'plug it back in', ok: !!c.m.out && plays(c) }]; } },
    { title: 'Some plug themselves in', aim: ['order', 'delay'],
      text: `You don't have to plug in every cable yourself. When you add a module and it's clear where it belongs, it's connected for you. The third module in the chain is a good example: an <b>effect</b>. It takes a sound in, changes it, and sends it on. It goes behind whatever you clicked last.</p>
        <p>Click the <b>SITAR</b>, on the wood and not on a dial. A dashed line round it shows that it's selected.</p>
        <p>Then find <b>DELAY</b> in the list of modules on the left, and click it. It makes echoes, and it's now plugged in behind the SITAR: the sound goes from the SITAR into the DELAY, and from there to the mixer.</p>
        <p>That's the whole chain from the drawing: notes, an instrument, an effect.`,
      more: [['If it went to the wrong place', '<p>Press <b>ctrl+Z</b> to take it back, click the right module, and add it again. Or move the cable by hand: pull out its plug and drop it where it should go.</p>']],
      checks: c => [{ label: 'a DELAY behind the SITAR', ok: all(c, 'delay').some(d => c.studio.upstream(d.id).includes('sitar1')) }] },
    { title: 'Some wait for you', aim: ['order', 'lfo'], then: ['sel', '.dev[data-type="lfo"] .jack'],
      text: `Other modules could go to a hundred places, and only you can say which. An LFO is one of them. It turns a dial for you, slowly up and down, over and over, like an invisible hand. It makes no sound itself. You hear it in what it moves.</p>
        <p>Click <b>LFO</b> in the list. It arrives with nothing plugged in, so nothing happens yet.</p>
        <p>Now choose a dial for it. Drag a cable from its <b>OUT 1</b> socket, at the bottom left, to BRIGHTNESS on the SITAR. The dials it can turn light up while you drag. Then listen: the sitar gets brighter and duller by itself.</p>
        <p>Remember this one. If you add a module and it seems to do nothing, look at its sockets first. An empty one is usually why.`,
      more: [['More or less of it', '<p>AMOUNT 1, beside the socket, is how far it turns the dial. SPEED is how fast. Very slow is often nicest: you don\'t notice it move, but the sound never stands still.</p>']],
      checks: c => [{ label: 'an LFO on the rack', ok: all(c, 'lfo').length > 0 }, { label: 'a cable from it to a dial', ok: all(c, 'lfo').some(i => (i.opts.links ?? []).some(Boolean)) }] },
    { title: 'The mixer', aim: ['sel', '.console'],
      draw: ['page', 'channel', [['a', 'send'], ['b', 'pan'], ['c', 'mute'], ['d', 'level']], [], 0, [['a', 'send', 'how much of it echoes in the room', 'reverb'], ['b', 'pan', 'more to the left or the right ear', 'pan'], ['c', 'mute', 'silence it, and SOLO beside it', 'mute'], ['d', 'level', 'how loud it is', 'the slider']]],
      text: `On the right is the mixer. All sounds end up there, and it's where you decide how loud each one is. Every sound gets an upright strip of its own, called a <b>channel</b>. The label at the bottom says whose it is: the SITAR and its DELAY share channel 2.</p>
        <p>The <b>slider</b> makes a channel louder or quieter. <b>MUTE</b> silences it. <b>SOLO</b> does the opposite: you hear that channel and none of the others, which helps when you want to listen closely to one thing.</p>
        <p>The purple <b>REVERB</b> dial puts a sound in a large room. All channels share the same room, the REVERB module at the lower left of your rack. The further you turn the dial up, the more the sound rings in it, and the further away it seems.`,
      more: [['The parts below the channels', '<p>REVERB BUS is where the shared room is plugged in. MASTER is the last stop: every channel goes through it, and its VOLUME is how loud everything is together.</p>']],
      start: c => ({ lv: Object.fromEntries(c.studio.channels.map(h => [h.id, h.p.level.base])), send: Object.fromEntries(c.studio.channels.map(h => [h.id, h.p.send.base])) }),
      checks: c => { const ch = c.studio.channels; if (ch.some(h => h.p.mute.base)) c.m.hush = true; return [
        { label: 'pull one slider down', ok: (c.m.down ||= ch.some(h => (c.m.lv[h.id] ?? 0) - h.p.level.base > 0.1)) }, { label: 'MUTE a sound, then let it back in', ok: !!c.m.hush && !ch.some(h => h.p.mute.base) },
        { label: 'turn up a purple REVERB dial', ok: (c.m.wet ||= ch.some(h => h.p.send.base - (c.m.send[h.id] ?? 1) > 0.15)) }]; } },
    { title: 'You can\'t break anything', aim: ['dev', 'lfo'],
      text: `Everything you do here can be undone, so try things without worrying.</p>
        <p>Take a module away to see. Click the <b>LFO</b> on its plate, not on a dial, so that it's selected, and press <b>Del</b> on your keyboard. It's gone, and its cable with it.</p>
        <p>Now press <b>ctrl+Z</b>. It comes back, with its cable where it was. Ctrl+Z takes back whatever you did last, whether that was a dial, a cable or a whole module, and you can press it many times to go further back.</p>
        <p>You don't need to save either. Your rack is kept in this browser all the time. Close the page, come back tomorrow, and it's as you left it.`,
      start: c => ({ n: c.studio.inst.size }),
      checks: c => { const n = c.studio.inst.size; c.m.n = Math.max(c.m.n, n); if (n < c.m.n) c.m.gone = true; return [{ label: 'take a module away', ok: !!c.m.gone }, { label: 'and bring it back', ok: !!c.m.gone && n >= c.m.n }]; } },
  ],
};

// TIPS AND TRICKS: a new one needs a picture in home.js. { id, title, blurb, aim (what gets the ring on the page), key ([its label, where it is]) or draw (a module's ink drawing) or art, words, more: [[title, html]] }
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
  { id: 'mic', title: 'Use a microphone', blurb: 'sing, speak, or record a sound at home', draw: 'tape',
    words: ['A few modules can listen to your microphone, and each has its own key for it. The VOICE RECORDER is the one to start with. Add it from the module list, start the rack with the space bar, and press the REC key on the module. Press it again when you\'re done, and it plays back what you said.',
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
    art: `<div class="threemodes">${sheet('blip', '<b>TUTORIAL</b> every module, and this manual to guide you')}${sheet('slime', '<b>CAREER</b> start small and earn your modules')}${sheet('drums', '<b>SANDBOX</b> every module, and nobody tells you what to do')}</div>`,
    words: ['The key at the far right of the top bar says which one you\'re in. Press it to go back to the opening screen and pick another. Each keeps a rack of its own, so nothing gets lost.',
      '<b>TUTORIAL</b> and <b>SANDBOX</b> have every module from the start. The tutorial begins with the basics, the sandbox with a rack that already plays. After that they\'re the same.'],
    more: [['What a career is', '<p>You begin with very little. Small creatures in glass jars listen to what you play and turn it into points. Each kind likes something else, so different music feeds different creatures.</p><p>With the points you buy modules in the shops, and every place has other goods.</p>'],
      ['Which one to pick', '<p>To make music, take the sandbox. For something to work towards, a career. This book lies on the desk in all three.</p>']] },
  { id: 'places', title: 'The place behind the rack', blurb: 'a fire, a beach, a balcony by night', aim: ['sel', '#scene'],
    art: `<div class="sixplaces">${PLACES.map(p => `<img src="${new URL(`../../scenes/${p}/card.webp`, import.meta.url).href}" alt="">`).join('')}</div>`,
    words: ['Behind the rack is a place: a campfire, a beach, a city at night. Press the SCENE key at the bottom right to pick another. The two dials beside it are how loud the place is and how much light it throws on your modules.',
      'The place reacts to your music. The fire flares when a drum hits, for example, and the longer you play, the more there is to see. It never changes your music, and it\'s never in a recording.'],
    more: [['Hide all', '<p>The key at the very bottom right moves the camera away until your rack stands in the place, still playing. Then it follows the music by itself. Good for listening, for guests and for filming. Esc brings everything back.</p>'],
      ['In a career', '<p>There a place is somewhere you travel to, and each has its own shop.</p>']] },
  { id: 'paint', title: 'Paint your rack', blurb: 'a brush, and nearly everything takes paint', aim: ['sel', '#paintkey'], key: ['paint', 'at the bottom right'],
    words: ['Press PAINT and the mouse becomes a brush. Pick a colour and a size from the palette, then drag over whatever you like: modules, dials, the mixer, even the rails of the rack. The right mouse button is a rag that wipes it off again. Esc puts the brush away.',
      'It\'s kept with your rack, and a saved file takes it along.'],
    more: [['Paint you can hear', '<p>The PAINT dial on the palette is down to begin with. Turn it up, and the more of a module you\'ve painted, the more its sound breaks up into brush strokes.</p>'],
      ['The wheel', '<p>WHEEL on the palette takes you to a pottery wheel, where you can paint pots, plates and a few other things. It turns with the beat of your music, so if you hold the brush still, it paints a ring.</p>']] },
];
