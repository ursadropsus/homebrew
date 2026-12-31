// THE MODULES IN THE MANUAL: a page each, with a rack of its own that shows the module at its best and is launched from the page (showPage in main.js).
// Data only. For looking things up, in every mode: nothing is ticked off, earned or judged here. The coming tutorial is meant to stage the same material.
// Two spreads each: first what it is, with the module drawn and its parts lettered; then the things to try, drawn with their numbers.
//   words   the introduction, a list of paragraphs, for somebody who has never heard of such a thing: what it does to a sound and why anybody wants it
//   parts   the knobs worth knowing: [id, what it does], lettered on the first drawing
//   more    [title, html]: sections that open, for whoever wants to know more. The first stands open. As long as they need to be
//   code    the rack, a save code: heard as it was sent in, so what it starts with belongs to the page
//   tries   two to four things worth hearing: { title, text, set: { param: value }, needs }. Pressed, the machine turns those knobs itself, pressed again it turns them back;
//           the first param in `set` is the one that gets the ring. needs = what has to be up (at least) for it to be heard at all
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
};
