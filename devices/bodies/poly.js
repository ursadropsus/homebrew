// POLY SYNTH: a small home organ by Casa Lumen. Ivory keys, and drawbars for how each note comes and goes.
import { makeBody } from './body.js';
import { around, number, pick, place, raised } from './names.js';
import { trackLevel, polyPainter } from '../painters.js';
import { pads, mountPads } from '../pads.js';

const SOUNDS = ['warm pad', 'strings', 'hollow', 'organ', 'e. piano', 'glass'];      // as in poly.js, short enough to go around the knob
export default await makeBody('poly', [24, 13], {
  extra: (L, n) => `<hb-screen px="2" style="${place(L.screen)}"></hb-screen>${around(L, 'sound', SOUNDS, 30)}
    ${pads(`${place(L.keys)};${raised(L, L.keys.lift)}`)}${number('POLY SYNTH', n, 'left:500px;top:39px')}`,
  mount(el, inst, host) {
    inst.level = trackLevel(() => inst.on() ? inst.meter() : null);
    pick(el, inst, 'sound');
    const light = mountPads(el, inst, host, () => { if (inst.on()) return true; host.say('press space', 'to start'); return false; });
    const paint = polyPainter(inst.p, () => (inst.on() ? inst.dev : null), () => host.home());
    el.querySelector('hb-screen').paint = (...a) => { paint(...a); light(); };
  },
});
