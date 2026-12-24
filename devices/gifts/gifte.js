// What joins the rack when this one is unwrapped (../gifts.js). It brings its maker along.
import { MusicBox } from '../gifte.js';
import body from '../bodies/gifte.js';
const maker = (await (await fetch(new URL('makers.json', import.meta.url))).json()).m4;
export const gift = {
  device: MusicBox, group: 'played by hand', css: 'gifte.css', maker: { id: 'm4', ...maker }, made: 'm4',
  help: {
    on: 'The comb reads the paper, or is lifted off it', strip: 'Which strip of paper is in. YOUR OWN is the one you punch yourself. NINE DAYS is how this studio was made: a hole for every change', comb: 'What the teeth are tuned to: as the strip was written, the scale the rack plays in, or another',
    rate: 'How long one column of the paper lasts, when the rack turns it', way: 'Put the strip in upside down and high becomes low; back to front and it ends where it began', long: 'How long your own strip is', turn: 'Up: only you turn it, with the crank. Down: it turns with the rack',
    ring: 'How long a tooth rings on', bright: 'Soft and round, or sharp with a lot of steel in it', wood: 'How much of the wooden case is heard', wear: 'How many years it has been played: teeth a little out of tune, a buzz here and there, and one that slips', room: 'The room it stands in', oct: 'Lower or higher by whole octaves', level: 'How loud it is',
  },
  face: { family: 'instrument', label: 'music box', model: 'MUSIC BOX', icon: 'note', jp: 'オルゴール', deco: 'dots', theme: () => 'drums',
    blurb: 'a strip of paper runs under a steel comb, and every hole is a note. Six strips come with it, or punch your own. It turns with the rack, or as fast as you turn the crank', by: 'Kukuk & Son', first: 'start the rack and listen, then take hold of the crank and turn it yourself. After that click a few holes into the paper', ...body },
};
