// THE MODULES IN THE MANUAL: a page each, with a rack of its own that shows the module at its best and is launched from the page (showPage in main.js).
// Data only. For looking things up, in every mode: nothing is ticked off, earned or judged here. The coming tutorial is meant to stage the same material.
// Two spreads each: first what it is, with the module drawn and its parts lettered; then the things to try, drawn with their numbers.
//   words   the introduction, a list of paragraphs, for somebody who has never heard of such a thing: what it does to a sound and why anybody wants it
//   parts   the knobs worth knowing: [id, what it does, its name if the panel says something else], lettered on the first drawing
//   more    [title, html]: sections that open, for whoever wants to know more. The first stands open. As long as they need to be
//   code    the rack, a save code: heard as it was sent in, so what it starts with belongs to the page
//   rack    true = the drawing beside the tries is the whole rack: for a page whose tries turn knobs on several modules
//   from    how it starts, where that isn't as in the code: { param: value }
//   tries   two to four things worth hearing: { title, text, set: { param: value }, needs }. Pressed, the machine turns those knobs itself, pressed again it turns them back;
//           the first param in `set` is the one that gets the ring. needs = what has to be up (at least) for it to be heard at all
//           slow = ms it takes to get there · aim = what gets the ring, if it isn't the first of `set` · maness: true = a TSALAL MACHINE's key is pressed too
//           press = instead of knobs: a key on the module (data-…), and keeps = the settings it changes, which are put back when the try is pressed again
//           adds = instead of knobs: { type, set }: a module that is put on the reverb bus, the way a hand would do it (the plate is clicked first)
//   next    what it goes well with: [type, why]
// Every knob has its tooltip already (devices/help.js): only the ones that are the module's character belong here.
// where the sound goes, drawn: straight on, and a copy by way of the room
const path = `<svg class="path" viewBox="0 0 360 132" role="img" aria-label="The sound goes through its mixer channel straight to the speakers. The purple knob sends a copy to the reverb bus, and the room is added at the speakers.">
  <g class="box"><rect x="2" y="12" width="76" height="34" rx="3"/><rect x="122" y="12" width="96" height="34" rx="3"/><rect x="272" y="12" width="86" height="34" rx="3"/></g>
  <rect class="purple" x="122" y="92" width="96" height="34" rx="3"/>
  <g class="line"><path d="M78 29H116M109 24l8 5-8 5M218 29H266M259 24l8 5-8 5"/></g>
  <g class="line copy"><path d="M170 46V86M165 79l5 8 5-8M218 109H315V52M310 59l5-8 5 8"/></g>
  <circle class="knob" cx="170" cy="66" r="8"/><path class="line" d="M170 66l4-6"/>
  <g class="t"><text x="40" y="33">guitar</text><text x="170" y="33">channel</text><text x="315" y="33">speakers</text><text x="170" y="113">reverb bus</text></g>
  <g class="s"><text x="184" y="70">a copy</text><text x="228" y="104">only the room</text></g></svg>`;
export const PAGES = {
  nebula: {
    words: [
      'Reverb gives a sound a place to be. In a real room a note reaches you more than once: it bounces off the walls, the floor and the ceiling, and thousands of faint copies arrive a moment later. You never notice them one by one, but your ears use them to tell how big the room is.',
      'This module makes such a room for any sound. The same guitar can be in a small room, a concert hall or a cathedral. Without any reverb a sound is called <b>dry</b>: very close, and a little bare.',
    ],
    parts: [
      ['reverb', 'how loud the room is'],
      ['decay', 'how long it rings, so how big it seems'],
      ['shimmer', 'a glow that keeps climbing in octaves'],
      ['echo', 'separate echoes, which you can count'],
      ['time', 'how far apart those echoes are'],
    ],
    more: [
      ['Why it has its own knob in the mixer', `<p>Reverb is so common and so important that it gets a dial of its own: the purple REVERB knob on every mixer channel.</p>
        <p>It also works differently from other effects. Most of them sit in the cable, and the whole sound goes through. Here the sound goes straight on as always, and the purple knob sends a <i>copy</i> of it into the room.</p>${path}
        <p>Turn it up and the sound moves away from you, into the room. Turn it down and it comes close.</p>`],
      ['What the REVERB BUS is', `<img class="platepic" src="${new URL('../../devices/bodies/bus/sketch.webp', import.meta.url)}" alt="the reverb bus, a long low plate">
        <p>The long purple plate under the mixer channels. All the copies meet there, and the module on it is the room they share.</p>
        <p>So one REVERB is enough for the whole rack. Drums, guitar and singer are in the same hall, each as near or as far as its own purple knob says. Add a REVERB with nothing selected and it goes there by itself.</p>
        <p>With nothing on the plate there is no room. The purple knobs then only make a sound louder.</p>`],
      ['Other effects on the bus', `<p>Click the REVERB BUS, then pick an effect in the list. It lands on the plate, behind the REVERB, instead of on a sound.</p>
        <p>There it changes only the room and leaves the sounds themselves alone. A TREMOLO makes the room pulse while the guitar stays steady. A FREEZE holds the room still while you play over it.</p>
        <p>When you're done, click a module, so the next effect goes there again. The MASTER plate works the same way, for the whole mix.</p>`],
      ['A REVERB for one sound only', `<p>Click a module first, then add a REVERB. Now it sits in that module's cable like any other effect, and nothing else goes through it.</p>
        <p>The big REVERB knob on it then goes from dry to mostly room. Good for one huge, faraway thing in a mix that is otherwise close.</p>`],
      ['Habits that help', `<p>Give kick and bass only a little. Low sounds fill a long room quickly, and everything turns to mud.</p>
        <p>Slow, sparse notes love a long DECAY. Fast ones are clearer in a short one.</p>
        <p>If a mix sounds blurry and far away, turn some purple knobs down before you try anything else.</p>`],
    ],
    show: 'nebula5',
    // the user's own rack (2026-12-31): Debussy from a PIANO ROLL, rolled by a guitar so fast that hardly anybody knows it again
    code: 'HB1.ZZBdboMwEITvMs-ryPy4gr1ED2D5wQUroBiIHJM0Qr57ZSCkVd92VzvfzuyCFqwW9C0Y57kPxucghKMDYQTnhG-wIDzBWUWYwEskXMELLv3YgjNCZ1KRE7wJdp34aRrAIkbaL_jJuRc_1f_pYoMjGH-24Y-pqzONBdf74Td1tF-zM3Lnbt1Glr_IRb6jHzZ8ju4JDn62rxStbUwK93GSdVUVhFvXD4P1q9o23QQWp7Is6qKWMWpCA1YKTZeBFjh7ty5tSJnVVZnkNj1DRK0Jj3X1HSSJ0vwGVod5TRjASh_PvYCVlFQLEjr-AA.7q84',
    tries: [
      { title: 'Open the door', text: 'The purple REVERB knob on a mixer channel lets that sound in.', set: { 'ch1.send': 0.85 } },
      { title: 'Shrink the room', text: 'DECAY is how long it rings: 17 seconds here, under 2 in a small room.', set: { 'nebula5.decay': 1.6 }, needs: { 'ch1.send': 0.85 } },
      { title: 'Make it glow', text: 'SHIMMER sends the ringing round again an octave higher.', set: { 'nebula5.shimmer': 0.75 }, needs: { 'ch1.send': 0.85 } },
      { title: 'Bend the echoes', text: 'Turn ECHO TIME while it plays: the echoes slide, like tape.', set: { 'nebula5.time': 0.2, 'nebula5.echo': 0.7 }, needs: { 'ch1.send': 0.85 } },
      { title: 'Make the room pulse', text: 'Click the REVERB BUS, then add a TREMOLO. Only the room beats, the guitar plays on as before.', adds: { type: 'trem', set: { depth: 1, time: 2 } }, set: {}, needs: { 'ch1.send': 0.85 } },
    ],
    next: [['freeze', 'holds one moment of it'], ['tsalal', 'cuts holes in it']],
  },
  delay: {
    words: [
      'Shout across a valley and your voice comes back, a moment later and a little quieter. Then again, quieter still. That is an echo, and a delay makes them for any sound.',
      'Reverb is thousands of copies that melt together into a room. A delay gives you a few you can count, and here they keep time with the rack. So the echoes become part of the rhythm, and one banjo can sound like two or three.',
    ],
    parts: [
      ['time', 'how long until the echo comes, as a part of a beat'],
      ['mix', 'how loud the echoes are'],
      ['repeats', 'how many come back before they fade out'],
      ['tone', 'dark echoes sound far away, bright ones close'],
      ['width', 'how far they jump from left to right'],
      ['on', 'the footswitch: off, and the last echoes still ring out', 'on / off'],
    ],
    show: 'delay2',
    // the user's own rack (2026-12-31): a banjo that climbs a scale and comes down again, so an echo two notes late is always a third away
    code: 'HB1.bZDBbsMgEET_Zc6rCjA49v4K4uDGKGnrxE2w0kaIf68MuD60p9Ewy9vRRoxgG_E2gvE6XN9nCcKyGRCuYEn4BgvCEywbwgyOifAJjrjP8yVnk3_4CSxejO50p_uUqGKDv23Q4G9_kaIQsQz3k1_2HtuKoPJ80OCGEFqwIYQDuCWEDnwghB7cEYIU4H5VWb0qsWzKtNTlszRgvWoLbvamo5-Gp6pdsyltVW6r1H8XSMkRjmBrcTxLUEzOEb7ywy9vTRzZ_cI1WUcD2DrCpUglf4CtMdRpEi79AA.y1kk',
    from: { 'delay2.on': 0 },
    tries: [
      { title: 'Switch the echoes on', text: 'The footswitch, with AMOUNT turned up. The banjo itself plays on as it was.', set: { 'delay2.on': 1, 'delay2.mix': 0.8 } },
      { title: 'Play in harmony with yourself', text: 'ECHO TIME at 1/8: the echo comes two notes late. In a tune that goes up and down a scale, that makes chords.', set: { 'delay2.time': 1 }, needs: { 'delay2.on': 1, 'delay2.mix': 0.8 } },
      { title: 'Go up while you come down', text: 'ECHO TIME at 1/2, only one echo: half a bar late, the two banjos run past each other.', set: { 'delay2.time': 5, 'delay2.repeats': 0.1 }, needs: { 'delay2.on': 1, 'delay2.mix': 0.8 } },
      { title: 'Fade into the distance', text: 'Many REPEATS and little BRIGHTNESS. Each echo is duller than the one before.', set: { 'delay2.repeats': 0.85, 'delay2.tone': 0.1 }, needs: { 'delay2.on': 1, 'delay2.mix': 0.8 } },
    ],
    more: [
      ['What the echo times mean', `<p>The times are parts of a bar, so they fit whatever TEMPO the rack has. A bar here has four beats.</p>
        <p><b>1/4</b> is one beat: calm, and easy to follow. <b>1/8</b> is half a beat, <b>1/16</b> a quarter of one: quick, close to a stutter. <b>1/2</b> is two beats, long enough to answer you.</p>
        <p><b>Dotted</b> means half as long again. 1/8 dotted falls between the beats, so the echoes land in the gaps you leave. It makes simple playing sound busy, and it is where this rack starts.</p>`],
      ['Harmony for nothing', `<p>An echo is an old note over a new one. If your tune walks along a scale, the two are always the same distance apart, and with 1/8 here that distance is a third: the sound of two singers in harmony.</p>
        <p>So play one line at a time, leave the rest to the echoes, and try each ECHO TIME. Some will rub, some will sing.</p>`],
      ['Where to plug it', `<p>Click a sound, then add a DELAY: it goes into that sound's cable. The sound itself always comes through untouched, and the echoes are added to it.</p>
        <p>Behind a FILTER it repeats what the filter lets through. In front of one, sound and echoes are filtered together. Both are worth hearing.</p>
        <p>It also works on the REVERB BUS. There it echoes the room, and leaves the sound itself alone.</p>`],
      ['Habits that help', `<p>The more notes you play, the fewer echoes you need. For a busy part turn REPEATS down, for a single long note turn it up.</p>
        <p>If the echoes get in the way, make them darker before you make them quieter.</p>
        <p>The footswitch only shuts the way in. Switch it off on the last note of a phrase, and that note goes on echoing into the silence.</p>`],
    ],
    next: [['nebula', 'puts the echoes in a room'], ['puff', 'makes them thin or dull']],
  },
  puff: {
    words: [
      'Think of a club, heard from its bathroom. The bass comes through the wall, but the voices and cymbals stay behind. Then somebody opens the door and it is all there. The wall is a filter: it lets some of a sound through and holds the rest back.',
      'This module is that wall, and CUTOFF is how far the door is open. Low sounds, like a kick drum, sit at one end and high ones, like a cymbal, at the other. Moving slowly from one to the other is one of the great tricks of dance music, and it is just one knob.',
    ],
    parts: [
      ['cutoff', 'where it cuts: with LP, everything above this is held back'],
      ['res', 'makes the edge ring, until it whistles'],
      ['fmode', 'LP keeps the lows, BP the middle, HP the highs'],
      ['breath', 'how fast it opens and closes by itself'],
      ['depth', 'how far it opens and closes by itself'],
    ],
    show: 'puff2',
    // the user's own rack (2026-12-31): pipes, drums and a broken beat behind one filter, nearly shut; opening it brings them in one after another
    code: 'HB1.ZZLdjqMwDIXf5VxbFQkEUj_A3s4DIC4ohKEqhQjCzo6qvvso4W9HgARxfGx_dvJCDc5fuNdg2Ls1kwDBbQYIPVgQ_oEjwnf4DuDXm2D9701rbDcMzy3Ur8-RIl1C4crx07ij3poL1tRlN4EVwc1jP4VwN8xVC44uQiutdEawAqwEwUqwiCTBxmAZJQSbgIWKCVatknSTZJtEB8nBbeemkVvLc9Ms3DJwe-JTy6hmNzQNWEeE0XhKcYmuOrkeSetxfu6DDMZ5HLH8nfZxd2DPPvdLw7EiPO7VAyxVtiz_GNOFLFNfjgacilSuxuqKk1jJq5CEtnRgpXUah_XilzqNZZrpxPdkTQ-ODurbODxMv2Ev1pk70b-5TdUOHldmwr-EdujqIL6V0xQaycJD6MxfDxFd1FG0N7e5K7eii3Uumor17nwZ99F332A3zma_hAWhAuc5qlaAXv8VSrUSOnsXBeErKLbz9sqC8uPOLw6_dczh2NtPdN0qCBM43_ELwhOcF_tsHuBcKRKRoqh4_wA.o4it',
    tries: [
      { title: 'Open the door', text: 'CUTOFF goes up slowly. First only the kick, then the rest of the drums, then the pipes, last the cymbals.', set: { 'puff2.cutoff': 6000 }, slow: 10000 },
      { title: 'Take the bass away', text: 'MODE to HP. Now the lows are held back and the highs come through, like a small radio.', set: { 'puff2.fmode': 2, 'puff2.cutoff': 1000 } },
      { title: 'Let it breathe', text: 'SWEEP DEPTH all the way up and SWEEP RATE faster: the door swings by itself.', set: { 'puff2.depth': 1, 'puff2.breath': 0.4 }, needs: { 'puff2.cutoff': 900 } },
      { title: 'Make it whistle', text: 'RESONANCE up. You hear the edge itself, as a tone that moves with the sweep.', set: { 'puff2.res': 17.5 }, needs: { 'puff2.cutoff': 900 } },
    ],
    more: [
      ['Every sound is many sounds', `<p>A note on the pipes isn't only that note. There are higher, quieter tones on top of it, and they are what makes it sound like pipes and not like a flute.</p>
        <p>A filter takes some of them away. That is why it does more than a volume knob: the same note turns dull, hollow, thin or sharp.</p>`],
      ['LP, BP and HP', `<p><b>LP</b> (lowpass) lets the low part pass: dull and warm, the wall of the club. The usual one.</p>
        <p><b>HP</b> (highpass) lets the high part pass: thin and light. Good for making room when two sounds are both full of bass.</p>
        <p><b>BP</b> (bandpass) keeps only a piece in the middle: an old telephone.</p>`],
      ['The build-up', `<p>Shut the filter on the whole beat, then open it over eight bars or so. Everybody in the room knows something is coming. It works because nothing new is added: you only stop hiding what was there.</p>
        <p>To do that to the whole mix, click MASTER, then add a FILTER. To do it to a few sounds, plug them all into its IN, as here.</p>`],
      ['Let something else turn it', `<p>CUTOFF is one of the best knobs to put a cable on. Drag one there from an LFO and it moves with the beat. From an ENVELOPE it opens on every note. From a DRAWPAD or a GAMEPAD you play it with your hand.</p>
        <p>Turn SWEEP DEPTH down first, or two things will be pulling at it.</p>`],
      ['Habits that help', `<p>High RESONANCE is loud right at the edge. Turn it up slowly.</p>
        <p>If a sound seems to have vanished, look at the filter first. With LP and a low CUTOFF, anything without bass is gone.</p>`],
    ],
    next: [['lfo', 'can swing the door in time'], ['drums', 'comes back the hardest when it opens']],
  },
  freeze: {
    words: [
      'A photograph stops one moment, and you can look at it for as long as you like. FREEZE does that to a sound. Press the block of ice while a chord rings, and that chord stays, for as long as you want.',
      'What it holds is no longer a guitar being plucked. It is a still, wide sound with the colour of a guitar, and you can play on top of it. That way one instrument makes its own background.',
    ],
    parts: [
      ['hold', 'the block of ice: press it to hold, again to let go'],
      ['every', 'catches a new moment by itself, in time'],
      ['size', 'the piece it repeats: tiny ones buzz, long ones are smooth'],
      ['wander', 'stays on one instant, or roams through the last second and a half'],
      ['shift', 'the frozen sound higher or lower, in half-tones'],
      ['fade', 'how slowly it comes and goes'],
      ['dry', 'how much of the live sound you hear meanwhile'],
    ],
    show: 'freeze1',
    // the user's own rack (2026-12-31): a guitar woven by a LOOM, in a room
    code: 'HB1.dZBNDoIwEIXv8tazoBESnUt4gKYLhIpEfkwtQWx6d1P-JEE3bV9nvjcv45CDpUOZg1F0pU2NAMGuCoQGLAgvcEQYxrMFO094hMvTTFdtWy9seO9JEU8obGoKbTcTd2ZXo_VbL3aT2hse_mVp9KWr0gWf1A_8NOfptT031QC2ptOrmSJkYCmR3QTIeaUI_fjxTRdKiuRmdUstdD_Bcs2iCDVYqjXyHSyThI4xRcp_AA.6tj7',
    tries: [
      { title: 'Hold this moment', text: 'The block of ice. The chord you hear now stays, and the guitar plays on over it.', set: { 'freeze1.hold': 1 } },
      { title: 'Only the ice', text: 'ORIGINAL down: the guitar is gone, and you hear what was held.', set: { 'freeze1.dry': 0 }, needs: { 'freeze1.hold': 1 } },
      { title: 'Lift it up', text: 'PITCH at +12, an octave higher. Something like a choir, over the guitar it came from.', set: { 'freeze1.shift': 12 }, needs: { 'freeze1.hold': 1 } },
      { title: 'Follow the guitar', text: 'NEW MOMENT on every beat. The ice keeps up with the chords, always a little behind, like a long, soft echo.', set: { 'freeze1.every': 1 }, needs: { 'freeze1.hold': 1 } },
    ],
    more: [
      ['How it holds a sound', `<p>It always remembers the last second and a half. When you press the ice it keeps that piece, and plays short slices of it over each other, again and again, so softly joined that you hear no edges.</p>
        <p>SLICE is how long those are. WANDER is where they come from: all the way down they are all from one instant, up they come from anywhere in the piece, so the sound shimmers and moves.</p>`],
      ['When to press', `<p>It keeps what has just been, not what comes next. So press just after a chord, while it rings, not before.</p>
        <p>Press on the pluck itself and you get the scratch of the strings as well. That can be good too. GRAB AGAIN takes a new moment without letting go in between.</p>`],
      ['Look at the place', `<p>While it holds a sound, the place behind the rack stands still as well. The fire, the stars, the snow: they wait until you let go.</p>`],
      ['A frozen room', `<p>Click the REVERB BUS, then add a FREEZE. Now it holds only the room. Press the ice after one loud note, and you have a hall that never stops ringing, with everything else playing dry in front of it.</p>`],
      ['Habits that help', `<p>One frozen chord fits some tunes and rubs against others. If it turns sour, hold a single note instead of a chord, or let NEW MOMENT follow the changes.</p>
        <p>PITCH at &minus;12 makes a deep floor to stand on. A long FADE lets it creep in, so that nobody notices when it began.</p>`],
    ],
    next: [['nebula', 'softens its edges'], ['loom', 'keeps bringing it new chords']],
  },
  tsalal: {
    words: [
      'Most machines here add something. This one takes away. Whatever you plug in runs through it, and on some steps there is nothing at all.',
      'In the window stand two rows of houses, sixteen in each, a house for every step of a bar. A lit one lets the sound through. A dark one is silence. Click a house to change it. Silence has a rhythm too, and a plain beat with the right holes in it becomes another beat.',
    ],
    parts: [
      ['on', 'the footswitch: silences on or off', 'on / off'],
      ['hold', 'the SILENCE key: nothing, for as long as you press it', 'silence'],
      ['own', 'how many more it adds by itself in every bar'],
      ['hunger', 'what it takes then: quiet moments, or the biggest hits'],
      ['grow', 'the silences spread, until nothing is left. Then all is back'],
      ['maness', 'takes the whole mix, not only what is plugged in', 'maness'],
    ],
    show: 'tsalal1',
    // the user's own rack (2026-12-31): a guitar on a LOOM and a drum beat, "that becomes a more distinct pattern after turning the machine on". Its REVERB switch is up
    code: 'HB1.ZVJbboMwELzLfG8rbDBN9xI9APKHAxZEcQCBaRoh7l7xcEjLj72zO54djTyiAGcjLgUY5XDxphMg-CcCoQYLwg84IjyWswGPE6EFj6hMXYAlock9-E1ME21yrmluQWyuj1IiWbXgTVda_2IhqPuqs6bowTGhtYVxa7ntIrQCrOZbgkUkCW0MllFCaBOwUPMztVHSQPkIlNNC2R373jjjgucVHV3H_xIw4DiNJeEMliKNCNVQl7Zb-JWpS_BLKrU9D86EHSs67khCMnfrv2r3APtusNvGXazohlsftBZwlFLyr93rxa9xDnVegaP3WE2TJuTgLENeCdAIZ7-tm4fpKZHq9DlpTbgvjD2kmaspe_0322zu7t5CUxN6cPaMQBNu4Ew__V3BmVIkZESRnn4B.1zij',
    from: { 'tsalal1.on': 0 },
    tries: [
      { title: 'Switch the silences on', text: 'The footswitch. Same guitar, same drums, and now a pattern.', set: { 'tsalal1.on': 1 } },
      { title: 'Let it choose', text: 'ITS OWN at 3 a bar and HUNGER all the way up: it listens, and takes the biggest hits.', set: { 'tsalal1.own': 3, 'tsalal1.hunger': 1 }, needs: { 'tsalal1.on': 1 } },
      { title: 'Let the stops hang', text: 'The purple REVERB knob on the channel, up. The sound is cut, the room rings on into the hole.', set: { 'ch1.send': 0.9 }, needs: { 'tsalal1.on': 1 } },
      { title: 'Stop the room as well', text: 'MANESS: the whole mix goes through it. With its REVERB switch down, not even the room is left.', set: { 'tsalal1.hang': 0 }, maness: true, aim: 'tsalal1.maness', needs: { 'tsalal1.on': 1, 'ch1.send': 0.9 } },
    ],
    more: [
      ['Draw your own', `<p>Click the houses while it plays. Start with all of them lit and put out one at a time, and listen to each before the next.</p>
        <p>A silence just before a strong beat makes that beat hit harder. A silence on the beat itself pulls the floor away. Two or three side by side are one long hole.</p>
        <p>The upper street is the first bar, the lower street the second.</p>`],
      ['What the silence is like', `<p><b>LENGTH</b>: below one step it is only a nick, above it runs into the next houses. <b>SINK</b>: cut off at once, or sinking away and coming up again. <b>REMAINS</b>: nothing at all, or the sound as if from the house next door. <b>CHANCE</b>: down, and some houses only pretend to be dark.</p>`],
      ['Play the silence', `<p>It has a NOTES socket. Plug a SEQUENCER or a keyboard player into it, and every note is a hole, as long as the note.</p>
        <p>Or press SILENCE with the mouse. It comes back on the next step, so you can't get it wrong.</p>`],
      ['MANESS and the REVERB switch', `<p>As one effect in a cable, it silences only what runs through that cable. MANESS moves it to the very end, behind everything.</p>
        <p>The REVERB switch says what happens then to the room. Up: reverb and echoes on the reverb bus ring on, so every stop hangs in the air. Down: they stop too, and there is nothing.</p>`],
      ['Look out of the window', `<p>The place behind the rack goes dark with the sound. SCENERY is how far.</p>`],
    ],
    next: [['nebula', 'rings on through the holes'], ['seq', 'can play them as notes']],
  },
  seq: {
    words: [
      'Think of a music box. A drum with little pins turns round, and each pin plucks a note as it comes past. Move a pin and the tune changes. A sequencer is that drum, laid out flat.',
      'It makes no sound of its own. It plays another module for you, over the cable from its NOTES socket: here a PIANO. Every column is a step in time, from left to right, and every row is a note, the highest at the top. A lit key is a note, an empty column is a rest. Click the keys while it plays, and you hear your change the next time round.',
    ],
    parts: [
      ['gate', 'how much of its step each note fills: short and dry, or held until the next'],
      ['rate', 'how long one step lasts, as a part of a bar'],
      ['length', 'how many steps are played before it starts again'],
      ['order', 'forward, backward, there and back, or any step at random'],
      ['chance', 'how likely each note is: down, and some are left out'],
      ['new', 'makes up another tune', 'new tune'],
    ],
    show: 'seq1', rack: true,
    // the user's own rack (2026-12-31): one tune on a piano. Added for the page: an LFO, switched off, on NOTE LENGTH. The piano's pedal starts up, or it would hold the notes whatever NOTE LENGTH says
    code: 'HB1.ZVDLboMwEPyXOa8ijDGQ_RXkAyJOiuKYNKYPhPzvlW0QrXrZWa9nVjuz4gLuVowXMLx5FyDMuQXBgQXhG1wQllQn8Iq5f91MYo1z_xIIhGec3_rZgIuTkpU6qzPBC3BF8GXSepnW-SqDylDnvwZcEnwLlgR_zjpRgFXEElxHlJklKnATUYHbiDVYhECbj-fYu8nvVvLrvxshs53t-kNur9Outdfpt7D8m4Md3d2DuxTcKbkn92HtUfQezeSyzcUNadmwDNakrn_MIobWhKAJA7jrMLwJ0AprPo1NgdatEq0MWhO-EuOwGLlxHg_RhEeGzdgd3ClFbUWFDj8.jg7g',
    from: { 'pianos1.pedal': 0 },
    tries: [
      { title: 'Short and dry', text: 'NOTE LENGTH nearly all the way down. The same tune, but now it hops.', set: { 'seq1.gate': 0.08 } },
      { title: 'Long and held', text: 'NOTE LENGTH all the way up. Every note lasts until the next one, and the tune sings.', set: { 'seq1.gate': 1 } },
      { title: 'Let an LFO do it', text: 'The LFO beside it has a cable to NOTE LENGTH. Switched on, it goes from short to long and back, every two bars.', set: { 'lfo1.on': 1 } },
      { title: 'Ask for a new tune', text: 'The NEW TUNE key makes one up. Press this again for the old one, or press NEW TUNE itself for as many as you like.', press: 'new', aim: 'seq1.new', set: {}, keeps: Array.from({ length: 16 }, (_, i) => `seq1.s${i + 1}`) },
      { title: 'Go round sooner', text: 'STEPS at 6. Only the first six columns are played, over and over, and the tune becomes a pattern.', set: { 'seq1.length': 6 } },
    ],
    more: [
      ['Write your own tune', `<p>Press CLEAR and start with nothing. Put one note in the first column, then one in the fifth, the ninth and the thirteenth. Those are the four strong places, and already it has a pulse. Then fill in what you miss between them.</p>
        <p>You can't really hit a wrong note. The rows aren't all the keys of a piano, only the notes of one scale, and those get along. The scale is the one set on the instrument it plays.</p>
        <p>Leave gaps. A tune with rests in it is easier to remember than one that never stops.</p>`],
      ['What NEW TUNE does', `<p>It throws dice, but not blindly. It begins on one of the lowest notes and then walks: mostly one or two rows up or down at a time, now and then three up. That is how most tunes people sing are made, in small steps with a leap here and there.</p>
        <p>About one step in three stays empty, so that the tune can breathe.</p>
        <p>There are no ready-made tunes behind it, so you never get the same one twice, except by luck. If you like most of one, keep it and move the notes you don't like. Did you press too soon? In your own rack ctrl+Z brings the last one back.</p>`],
      ['When NOTE LENGTH seems to do nothing', `<p>It says when a note is let go. What happens then is up to the instrument.</p>
        <p>A PIANO with its pedal down goes on ringing after you let go, so short and long notes sound nearly alike. That's why the PEDAL on this PIANO is set to UP. Turn it to WITH THE CHORDS and listen to the tune melt together.</p>
        <p>Plucked strings, like the SITAR, also ring on by themselves. An organ or a flute stops at once.</p>`],
      ['Loud and soft notes', `<p>Click a lit key with the right mouse button. The first time it becomes a hard note, the second time a soft one, then a normal one again. A few hard notes in the right places do more for a tune than many extra ones.</p>`],
      ['Two that go together', `<p>Add a second SEQUENCER, plug it into another instrument, and look at the small window called FIT. The first one stays on ALONE. The second can play IN HARMONY with it, AS BASS under it, as a SECOND VOICE beside it, or in ANSWERS to it.</p>
        <p>It listens to the first and bends its own notes until they go with it. With FIT set, NEW TUNE makes up a part that suits the first tune.</p>`],
      ['Habits that help', `<p>Give two SEQUENCERS different numbers of STEPS, say 16 and 6. They drift apart and meet again, and it takes a long time until you hear the same thing twice.</p>
        <p>CHANCE at about 80&nbsp;% makes a loop feel less like a loop.</p>`],
    ],
    next: [['lfo', 'can turn its knobs while it plays'], ['delay', 'answers each note with an echo']],
  },
  sitar: {
    words: [
      'You know this sound even if you have never seen one: a bright, buzzing string that bends from note to note as if somebody were singing. The sitar is a long lute from India, and it is really several instruments in one.',
      'One string plays the tune. Two high ones beside it are struck for rhythm. Eleven more lie underneath, and nobody touches those: they start to ring by themselves when a note in the tune is one of theirs. Each of the three has a dial here. A LOOM plays the tune, so you can leave your hands free for the dials.',
    ],
    parts: [
      ['pull', 'how often the string is pulled sideways into a note, instead of plucked again'],
      ['chikari', 'the two high strings struck between the notes, for rhythm'],
      ['taraf', 'the eleven strings underneath that ring along'],
      ['buzz', 'the buzz of the bridge: down, and it is a plain string'],
      ['scale', 'which notes there are, so what mood it is in'],
      ['tone', 'darker or brighter'],
    ],
    show: 'sitar1',
    // the user's own rack (2026-12-31): a LOOM in ROWS plays it, with some reverb. Only moved round, so that the sitar stands on top
    code: 'HB1.ZZBBjoMwDEXv8tfWKClDYHyJOUCURQrRFDVAFYI6Fcrdq1Cgi24s2_p6_9sLWrBe0LVgTF20QYIQ9wGEASwJ_2BBeKx1BC-JcAMvuM3eg8VXpWpVq4rQXLqrDV3eFYUoxKlOiTa-H8d-x-f-k_7zoiPa8OfiO9Ju14-tW7XBRgeWb_bgzrO3O_01ffJP5WZwd_F38A9wDLPb6CkZQgPWGs1FghZMbmjzJd9KSSVVMoZwXwXHq7IyryewPkIYQg_W5vjVFazLkipBwqQn.n2qb',
    tries: [
      { title: 'Strike the high strings', text: 'CHIKARI all the way up. The two high strings are struck on every step between the notes, and the slow tune gets a drummer.', set: { 'sitar1.chikari': 1 } },
      { title: 'Wake the strings underneath', text: 'SYMPATHETIC all the way up. A soft cloud of the notes just played hangs behind the tune. You see them glow under the frets.', set: { 'sitar1.taraf': 1 } },
      { title: 'Take the buzz away', text: 'BUZZ down to nothing. A round, plain string, more like a harp. Press again and hear the sitar come back.', set: { 'sitar1.buzz': 0 } },
      { title: 'Pluck every note', text: 'PULL down to nothing. No more sliding: each note is plucked cleanly, and it sounds less like a voice.', set: { 'sitar1.pull': 0 } },
      { title: 'Change the mood', text: 'SCALE from YAMAN to BHAIRAV: from a calm evening to something darker and more solemn.', set: { 'sitar1.scale': 7 } },
    ],
    more: [
      ['PULL: singing with one string', `<p>A guitarist who wants the next note puts a finger on another fret and plucks again. A sitar player can also stay on the fret and pull the string sideways. It gets tighter, and the note climbs without a new pluck. The Indian word for it is <b>meend</b>.</p>
        <p>PULL says how often that happens, and how slowly. Watch the finger on the neck: when a note is pulled, you see the string bend.</p>
        <p>Low, it plays like a lute. Around the middle some notes slide. High, hardly any tune goes by without one.</p>`],
      ['CHIKARI: the built-in drummer', `<p>Two thin strings, tuned high, always the same notes. The player flicks them between the notes of the tune, so there is a beat even when nobody drums.</p>
        <p>A little gives a stroke now and then. In the middle they come more often. From about three quarters up they fill every step, the strong ones louder. That is called <b>jhala</b>, and it's how many sitar pieces end, faster and faster.</p>
        <p>They only play while the sitar is being played. Stop the LOOM and they stop as well.</p>`],
      ['SYMPATHETIC: strings nobody plays', `<p>Sing into an open piano with the pedal down and it hums back at you. The strings that match your note have started to ring. A sitar has eleven strings just for that.</p>
        <p>Up to the middle you hardly notice them, they only make the sound a little rounder. Above the middle they step forward, until they are about as loud as the tune itself.</p>
        <p>They are easiest to hear in the gaps. Give the sitar a slow tune with room in it, or stop the notes and listen to what is left.</p>
        <p>They are tuned to the SCALE, so they only ever answer with notes that fit.</p>`],
      ['BUZZ: the bridge', `<p>On a guitar the strings lie on a sharp edge. On a sitar they lie on a wide, nearly flat piece of bone or horn. As a string swings it keeps brushing over that surface, and this makes the long, bright buzz.</p>
        <p>Up, every note opens like a flower after it has been plucked. Down, you hear how much of a sitar is only that bridge.</p>`],
      ['The scales with Indian names', `<p>YAMAN, BHAIRAV, TODI, KAFI, BHUPALI and MALKAUNS are the notes of six ragas. A raga is much more than its notes: it has its own turns, and often its own time of day. Yaman belongs to the evening, Bhairav to the early morning.</p>
        <p>What you get here is only the notes, but they already change the mood completely. BHUPALI and MALKAUNS have just five notes each and are the easiest to play with.</p>
        <p>The LOOM reads the scale from the sitar, so the tune changes with it.</p>`],
      ['Habits that help', `<p>Slow it down. A sitar needs time for its notes to open, so try a lower TEMPO before you add anything.</p>
        <p>A TANPURA underneath is what it has in real life: one deep, steady sound to play over.</p>`],
    ],
    next: [['loom', 'weaves it a tune that never quite repeats'], ['nebula', 'gives the ringing strings a hall']],
  },
  blip: {
    words: [
      'A drone is one note that doesn\'t stop. Bagpipes have one under the tune, and so does a fridge at night. After a while you don\'t hear it as a note any more, but as a place. Films use that all the time: before anything happens on the screen, a drone has told you how to feel.',
      'This module holds one such note, with four slightly different voices in it, so that it never stands quite still. One DRONE is calm. The fun starts when you put several together, because then it matters how they get along.',
    ],
    parts: [
      ['pitch', 'the note it holds', 'pitch'],
      ['wave', 'its character: sine is soft and round, saw is hard and buzzing', 'wave'],
      ['spread', 'pulls its voices apart, which makes it thicker', 'detune'],
      ['drift', 'lets them wander, like an old machine warming up'],
      ['width', 'how far they spread from left to right', 'stereo'],
      ['on', 'fades it in and out', 'on'],
    ],
    show: 'blip1', rack: true,
    // the user's own rack (2026-12-31): four drones and three LFOs, built up one after another: "it's like something in a space / horror film's score when that 4th drone hits".
    // The third LFO is slower and goes further than it was sent: a DRONE's LEVEL follows slowly, and at 1.4 Hz nothing of it could be heard (measured)
    code: 'HB1.jZPBjqMwEET_pc4tZHcbTPwbe0Qc2IRRoiEBJWQysxH_vrINEwijUS6my7Jdz9X4jh1cccdhB4e_zaHTIPRjDcIJThM-4RThK4wt3B3t7fRnX3U1XH--1oQ2rtv_g0tTQlN_1A2cSizhVn3UcDwQOr8zSjUMNDPllSkH0-xV05yTua1niEb6V19Z-Urw1fyqsdYqMTNn8-2sJufu0G_3cMzqEcaCwqwoTKTIX6bITJLNKGR9_5FCzCZhzvkHlOatnZrfvLXr3uvNCNIcTu8XuCLCJ_FkGlVkoNO1acJQTgAeVxGqY689orKpTa1sFv787B9_Ay2_AEhy6c51tRsJeCn1UppJLrEWEPIMIbMQhH9i0NO1R4S5knkkz2lcYkOFcK56367EKLth_chJm8xkxoQJ9hNsrbW-gdWxl9BsySX3QZaELVxRYLvXoPtQki_5UcqjNKEsCbewY3r5fqdfMD1Kv33SErR8axO0gT_FJ1ESjvHjAxoI73BFmlJuSJXDfw.62ak',
    from: { 'blip2.on': 0, 'blip3.on': 0, 'blip4.on': 0, 'lfo3.rate': 0.15, 'lfo3.amt1': 0.6, 'lfo3.amt2': 0.6, 'lfo3.amt3': 0.6 },
    tries: [
      { title: 'Give it company', text: 'The second DRONE, on E. It gets along so well with the first that the two become one large sound.', set: { 'blip2.on': 1 } },
      { title: 'Add an edge', text: 'The third is a saw, not a sine. It plays A again, two octaves up, and suddenly the sound has teeth.', set: { 'blip3.on': 1 }, needs: { 'blip2.on': 1 } },
      { title: 'Now something is wrong', text: 'The fourth holds an F, which rubs against the E. The others wrap it up, and you are in a horror film.', set: { 'blip4.on': 1 }, needs: { 'blip2.on': 1, 'blip3.on': 1 } },
      { title: 'Let the wrong one sway', text: 'The first LFO moves its PITCH a hair up and down, and its LEVEL as well. It won\'t keep still any more.', set: { 'lfo1.on': 1 }, needs: { 'blip2.on': 1, 'blip3.on': 1, 'blip4.on': 1 } },
      { title: 'Blur them all', text: 'The second LFO turns DETUNE on all four. The sound swells up and pulls itself together again.', set: { 'lfo2.on': 1 }, needs: { 'blip2.on': 1, 'blip3.on': 1, 'blip4.on': 1 } },
      { title: 'Make it breathe', text: 'The third moves the LEVEL of the other three, so the wrong one stays while they sink away. With all three LFOs on, this is the peak.', set: { 'lfo3.on': 1 }, needs: { 'blip2.on': 1, 'blip3.on': 1, 'blip4.on': 1 } },
    ],
    more: [
      ['Why the fourth one sounds wrong', `<p>Some notes melt together and some rub. The first three DRONES play A, E and A again. Those melt: that is the sound at the start of a great many film scores and rock songs, strong and open, neither happy nor sad.</p>
        <p>The fourth plays F, the direct neighbour of E. Neighbours rub harder than any other two notes, and your ears don't like to leave it there. They wait for one of them to move. A composer who wants you nervous simply doesn't move it.</p>
        <p>Turn the PITCH of the fourth down to E and all the fear is gone. Turn it back up and it returns.</p>`],
      ['Soft ones and hard ones', `<p>The first two are on SINE, the plainest sound there is, only the note itself. You feel it more than you hear it, and small speakers hardly play it at all.</p>
        <p>The other two are on SAW, which has a whole row of higher tones on top. That is what gives them their buzz, and what makes you notice them.</p>
        <p>Soft below and hard above is a good rule. Several saws in the bass quickly turn to mud.</p>`],
      ['Build it up slowly', `<p>All four at once is just a chord. One after another it is a story. Give each one time until the ear has got used to it, then bring in the next. Each comes in gently by itself, so you can't do it too suddenly.</p>
        <p>It also works backwards. Switch off the first two and only the thin, uneasy part is left hanging.</p>`],
      ['DETUNE and DRIFT', `<p>Two singers on the same note are never exactly on the same note, and that is why a choir sounds large. DETUNE does that with the four voices inside one DRONE. With a little, they beat slowly against each other. With a lot, it is a swarm.</p>
        <p>DRIFT lets each of them stray by itself, so that no two moments are alike. Turn both all the way down and it is as still as a test tone.</p>`],
      ['Habits that help', `<p>A drone fills a lot of room. When you add drums or a tune, turn it down further than you think: you only have to miss it when it is gone.</p>
        <p>A FILTER behind it, opening slowly, can carry a piece for minutes.</p>`],
    ],
    next: [['lfo', 'keeps it moving'], ['puff', 'opens and closes it like a door']],
  },
  lfo: {
    words: [
      'Imagine an extra hand that turns a knob for you, back and forth, for as long as you like, and never gets tired. That is an LFO. You will hear musicians speak of it as if it were a sound, but it makes none. You only hear what it does to others.',
      'The name is short for "low frequency oscillator", which only means: something that goes up and down slowly. Drag a cable from one of its four OUT sockets to a knob on another module, and that knob begins to move. Here three of them move four DRONES, and we look at the first one.',
    ],
    parts: [
      ['shape', 'the way it goes: smooth, in a straight line, in jumps, at random'],
      ['rate', 'how fast, from most of a minute to eight times a second'],
      ['amt1', 'how far it turns the knob on OUT 1, and which way first'],
      ['sync', 'keeps it in time with the rack', 'sync'],
      ['cycle', 'with SYNC on: how long one round lasts'],
      ['on', 'switched off, the knobs go back to where you set them', 'on'],
    ],
    show: 'lfo1', rack: true,
    // the user's own rack again, the one of the DRONE page (2026-12-31: "pulls double duty, but this time we explain the LFOs better"), with the LFOs on top
    code: 'HB1.jZPRjoIwEEX_5T5PSNspFPsb-0h4YBWjEYUo6u4a_n3TFhTE3fgCc5tO7-FOuWEFm92wXcHis9o2EoS2r0E4wErCF6wgfMNKJtSwN9TXw8emaErY9nguCXXYuPmBjWNCVV7KClZEhnAtLiWs6giN6wxSdB2NXNXMVXnX5G3XVEVjXwcRnOS_xjwzZm8s1dvOUopIj6z13VoM1s22XW5glRKPOCYYeoahA0b6Pkaio2SEwfMEegzWi0ipVL1gqdb1cAGqdT2fv-g5qu1hd4LNAnwUDqZeBQQ6nKvKP_LB39EKQrFvpSMUJjax4cXEXj3bh4vgEvjLn6NTcyyLVQ-gplJOpR7klGrCwM8MPIqA5SsGOXx1jzBWPE7kOYxTGCcTjkXrhhVpYRZKPmKSOtGJ1n5BuQVljDFufMW-ZT9qTjl1OeaEJWyWYbmRoFuXkyvVo-RHqX2ZE66-Y_j3XafbMPyVrn3Q7DXftfZaw53iksgJ-_ByAXWEHWwWx5RqEnn3Cw.xy2i',
    from: { 'lfo3.rate': 0.15, 'lfo3.amt1': 0.6, 'lfo3.amt2': 0.6, 'lfo3.amt3': 0.6 },
    tries: [
      { title: 'Switch it on', text: 'Its cables go to PITCH and LEVEL of the fourth DRONE. The highest note begins to sway, only just.', set: { 'lfo1.on': 1 } },
      { title: 'Go much further', text: 'AMOUNT 1 up. What was a tremble is now a slow siren. Nothing else has changed.', set: { 'lfo1.amt1': 0.35 }, needs: { 'lfo1.on': 1 } },
      { title: 'Go faster', text: 'SPEED up to three times a second. The siren turns into an alarm.', set: { 'lfo1.rate': 3 }, needs: { 'lfo1.on': 1, 'lfo1.amt1': 0.35 } },
      { title: 'Jump instead of sliding', text: 'SHAPE to RANDOM STEPS. Now it leaps from one note to another, like a computer thinking in an old film.', set: { 'lfo1.shape': 5, 'lfo1.rate': 3 }, aim: 'lfo1.shape', needs: { 'lfo1.on': 1, 'lfo1.amt1': 0.35 } },
      { title: 'Turn four knobs at once', text: 'The second LFO has a cable to DETUNE on all four DRONES. One hand, and all of them swell together.', set: { 'lfo2.on': 1 } },
      { title: 'Lift and lower the floor', text: 'The third moves the LEVEL of the three deeper DRONES. The ground comes up and sinks away under the rest.', set: { 'lfo3.on': 1 } },
    ],
    more: [
      ['How to plug one in', `<p>Take hold of an OUT socket with the mouse and drag. Every knob it can turn lights up. Let go over one, and it's connected. Pull the cable off again to set the knob free.</p>
        <p>Each OUT has an AMOUNT of its own right beside it, so one LFO can turn four knobs, one of them a little and another a lot.</p>`],
      ['What it does to your knob', `<p>The knob stays yours. Where you set it is the middle, and the LFO swings to both sides of that. So if something moves in the wrong place, turn the knob. If it moves too far, turn the AMOUNT.</p>
        <p>An AMOUNT in the middle does nothing. To the left it works the other way round: when one goes up, the other goes down. Give two outputs opposite AMOUNTS and two sounds take turns.</p>`],
      ['The shapes', `<p><b>SINE</b> and <b>TRIANGLE</b> go gently to and fro. You use those most.</p>
        <p><b>RAMP UP</b> climbs and then drops back at once, <b>RAMP DOWN</b> does it the other way. Those pull and push.</p>
        <p><b>SQUARE</b> knows only two places and jumps between them, like a switch.</p>
        <p><b>RANDOM STEPS</b> jumps somewhere new each time. <b>RANDOM DRIFT</b> wanders there instead, like weather. That is the one for things that should seem alive.</p>`],
      ['SYNC: in time or not', `<p>With SYNC off it goes its own way, by the SPEED dial. Good for drones, wind and anything that shouldn't sound like a machine.</p>
        <p>With SYNC on it goes by the beat, and CYCLE says how long one round is. Put that on the CUTOFF of a FILTER, with CYCLE at 1/4, and you have the pumping sound of dance music.</p>`],
      ['Slow or fast', `<p>Slower than about ten seconds and nobody hears a movement, only that the sound is never boring. Around one second it is a pulse. Five times a second or more is a shiver, the way singers shake a long note.</p>
        <p>Some knobs can't follow everything. The LEVEL of a DRONE fades gently on purpose, so a fast LFO hardly moves it. PITCH follows at once.</p>`],
      ['Knobs worth trying', `<p>CUTOFF on a FILTER, always. NOTE LENGTH on a SEQUENCER. PAN on a mixer channel, so a sound walks from left to right. The purple REVERB knob there, so it comes close and goes far away.</p>
        <p>And the SPEED of another LFO. Then even the movement moves.</p>`],
    ],
    next: [['puff', 'has the best knob to put it on'], ['seq', 'changes its feel when NOTE LENGTH moves']],
  },
};
