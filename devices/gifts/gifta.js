// What joins the rack when this one is unwrapped (../gifts.js).
import { OvertoneOrgan } from '../gifta.js';
import body from '../bodies/gifta.js';
export const gift = {
  device: OvertoneOrgan, group: 'played by hand', css: 'gifta.css', maker: null, made: 'institut', price: 0,
  help: {
    on: 'Off: what goes in comes out untouched, and its own voice is silent', tune: 'The song it sings by itself, in overtones. BY HAND: it waits for the mouse or for notes', rate: 'How long one step of the song lasts',
    ground: 'The low note all twelve belong to: the root of the chord that is playing, or always the same one', oct: 'Lower or higher by whole octaves', amt: 'How loud the whistled overtones are', dry: 'How much of what goes in you still hear as it was',
    focus: 'Left: soft and breathy, neighbours sing along. Right: one overtone alone, clear as a whistle', growl: 'Every second beat of the voice is held back: a shadow an octave below, as in the deepest throat singing', cave: 'A hall of rock around it',
    glide: 'How slowly it slides from one overtone to the next', voice: 'Its own low voice. It sings when nothing goes in', always: 'Does its own voice stay when something goes in?', level: 'How loud it is',
  },
  face: { family: 'instrument', label: 'overtone organ', model: 'OVERTONE ORGAN', icon: 'note', jp: 'オルガン', deco: 'dots', theme: () => 'texture',
    blurb: 'makes any sound sing like a throat singer: twelve brass hollows pull the overtones out of it, one clear whistle at a time. With nothing plugged in it sings on its own low voice', by: 'Institut K', first: 'start the rack and listen, then press on the brass hollows yourself. After that, plug a drone or a band into its IN', ...body },
};
