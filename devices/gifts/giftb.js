// What joins the rack when this one is unwrapped (../gifts.js).
import { Typewriter } from '../giftb.js';
import body from '../bodies/giftb.js';
export const gift = {
  device: Typewriter, group: 'drums and beats', css: 'giftb.css', maker: null, made: 'sundvakt',
  help: {
    on: 'It types what is on the paper, over and over, or stops', machine: 'Four machines: an office one of steel, a wooden toy, a heavy one from a cellar, and a soft one for the night', rate: 'How long one letter lasts',
    lines: 'Fills every line up to whole bars, so it stays with the rack. Off: a line is as long as you wrote it, and the beat shifts', type: 'How loud the consonants are: type, paper, desk, ratchet', tines: 'How loud the vowels are: the tuned tines', low: 'How loud M and N are: the low tine',
    bell: 'How loud the bell is: at a full stop, and at the end of a page\'s lines', ribbon: 'A worn ribbon is dull, a fresh one is bright and sharp', ring: 'How long tines and bell ring on', room: 'The office around it',
    typos: 'How often a finger lands on the key beside the right one, or a key sticks and strikes twice', oct: 'The tines lower or higher by whole octaves', level: 'How loud it is',
  },
  face: { family: 'instrument', label: 'typewriter', model: 'TYPEWRITER', icon: 'drums', jp: 'タイプ', deco: 'dots', theme: () => 'drums',
    blurb: 'write something and it plays: consonants are drums, vowels are notes, M and N the bass, a space is a rest. The same words always make the same tune, so your name has one', by: 'Sundvakt', first: 'start the rack, click on the paper and write your own name', ...body },
};
