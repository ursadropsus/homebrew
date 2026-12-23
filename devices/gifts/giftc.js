// What joins the rack when this one is unwrapped (../gifts.js). It brings its maker along.
import { Gamelan, PLAYERS } from '../giftc.js';
import body from '../bodies/giftc.js';
const maker = (await (await fetch(new URL('makers.json', import.meta.url))).json()).m3;
export const gift = {
  device: Gamelan, group: 'bands in a box', css: 'giftc.css', maker: { id: 'm3', ...maker }, made: 'm3',
  help: {
    on: 'They play, or put their mallets down', piece: 'Five pieces: each has its own slow tune, its scale, its way of sharing the notes and its drumming', speed: 'Half or twice as fast as the rack\'s beat',
    dense: 'How much goes on around the slow tune: every second note, all of them, and more from the drums', waves: 'The whole band comes and goes, louder and softer, over four rounds', breaks: 'How often a round ends in a break by itself. The BREAK key asks for one now',
    shimmer: 'Every key and gong is there twice, tuned a hair apart. This is how fast a pair beats against itself', hard: 'Soft mallets are round and dark, hard ones bright and sharp', yard: 'The stone courtyard they sit in', tuned: 'Up: its scales fit the other modules. Down: tuned as the bronze was cast, with notes that no piano has', level: 'How loud it is',
    ...Object.fromEntries(Object.entries(PLAYERS).flatMap(([k, { label }]) => [[k, `The ${label}: in or out`], [k + 'Vol', `How loud the ${label} are`]])),
  },
  face: { family: 'instrument', label: 'gamelan', model: 'GAMELAN', icon: 'note', jp: 'ガムラン', deco: 'dots', theme: () => 'drums',
    blurb: 'a whole bronze orchestra from Bali: gongs, kettles, shimmering keys and drums. A slow tune at its heart, and everybody else weaves around it. Strike anything yourself', by: 'Lontar', first: 'start the rack, let the big gong come round once, then run the mouse along the bronze keys, and press BREAK', ...body },
};
