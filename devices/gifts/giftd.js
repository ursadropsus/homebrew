// What joins the rack when this one is unwrapped (../gifts.js).
import { SnowGlobe } from '../giftd.js';
import body from '../bodies/giftd.js';
export const gift = {
  device: SnowGlobe, group: 'effects', css: 'giftd.css', maker: null, made: 'lumen', price: 0,
  help: {
    on: 'Off: what goes in comes out untouched', mix: 'Left: only the sound as it was. Right: only the flakes', always: 'How much it snows by itself while something goes in, without anybody shaking', settle: 'How long the flakes take to come down after a shake',
    flake: 'How long a piece of sound one flake is: dust, or large soft ones', up: 'How many flakes play an octave or two higher', ice: 'How loud it rings when a flake lands. It rings on notes of the chord', far: 'How far away it all is: a wide cold hall',
    every: 'It shakes itself on the first beat of every so many bars', time: 'What lands, lands on the beat, or whenever it likes',
  },
  face: { family: 'instrument', label: 'snow globe', model: 'SNOW GLOBE', icon: 'wave', jp: 'スノー', deco: 'dots', theme: () => 'texture',
    blurb: 'keeps the last eight seconds of your music as snow. Shake it and they whirl up in small pieces, then come down slowly, each one ringing like ice where it lands', by: 'Casa Lumen', first: 'plug any instrument into its IN, let it play a little, then take the globe with the mouse and shake it', ...body },
};
