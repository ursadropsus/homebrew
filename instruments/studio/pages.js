// THE MODULES IN THE MANUAL: a page each, with a rack of its own that shows the module at its best and is launched from the page (showPage in main.js).
// Data only. For looking things up, in every mode: nothing is ticked off, earned or judged here. The coming tutorial is meant to stage the same material.
//   words   what it is, in a line or two
//   code    the rack, a save code: heard as it was sent in, so what it starts with belongs to the page
//   tries   two to four things worth hearing: { title, text, set: { param: value }, needs }. Pressed, the machine turns those knobs itself, pressed again it turns them back;
//           the first param in `set` is the one that gets the ring. needs = what has to be up (at least) for it to be heard at all
//   next    what it goes well with: [type, why]
// Every knob has its tooltip already (devices/help.js): only the ones that are the module's character belong here.
export const PAGES = {
  nebula: {
    words: 'Puts a sound in a place, from a small room to a cathedral. The guitar starts out dry.',
    show: 'nebula5',
    // the user's own rack (2026-12-31): Debussy from a PIANO ROLL, rolled by a guitar so fast that hardly anybody knows it again
    code: 'HB1.ZZBdboMwEITvMs-ryPy4gr1ED2D5wQUroBiIHJM0Qr57ZSCkVd92VzvfzuyCFqwW9C0Y57kPxucghKMDYQTnhG-wIDzBWUWYwEskXMELLv3YgjNCZ1KRE7wJdp34aRrAIkbaL_jJuRc_1f_pYoMjGH-24Y-pqzONBdf74Td1tF-zM3Lnbt1Glr_IRb6jHzZ8ju4JDn62rxStbUwK93GSdVUVhFvXD4P1q9o23QQWp7Is6qKWMWpCA1YKTZeBFjh7ty5tSJnVVZnkNj1DRK0Jj3X1HSSJ0vwGVod5TRjASh_PvYCVlFQLEjr-AA.7q84',
    tries: [
      { title: 'Open the door', text: 'The purple REVERB knob on a mixer channel lets that sound in.', set: { 'ch1.send': 0.85 } },
      { title: 'Shrink the room', text: 'DECAY is how long it rings: 17 seconds here, under 2 in a small room.', set: { 'nebula5.decay': 1.6 }, needs: { 'ch1.send': 0.85 } },
      { title: 'Make it glow', text: 'SHIMMER sends the ringing round again an octave higher.', set: { 'nebula5.shimmer': 0.75 }, needs: { 'ch1.send': 0.85 } },
      { title: 'Bend the echoes', text: 'Turn ECHO TIME while it plays: the echoes slide, like tape.', set: { 'nebula5.time': 0.2, 'nebula5.echo': 0.7 }, needs: { 'ch1.send': 0.85 } },
    ],
    next: [['freeze', 'holds one moment of it'], ['tsalal', 'cuts holes in it']],
  },
};
