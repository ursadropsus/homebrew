// FILTER: a patched tin by Rattle & Son with one huge knob, for the cutoff.
import { makeBody } from './body.js';
import { around, number, pick, place } from './names.js';
import { filterPainter } from '../painters.js';

// what is let through: the lows, the middle, the highs
const ICONS = ['M1 3H8C11 3 11 9 15 10', 'M1 10C5 10 5 3 8 3S11 10 15 10', 'M1 10C5 9 5 3 8 3H15'];
export default await makeBody('puff', [12, 10], {
  extra: (L, n) => `<hb-screen px="2" led="vfd" style="${place(L.screen)}"></hb-screen>
    ${around(L, 'fmode', ICONS.map(d => `<svg viewBox="0 0 16 12" width="16" height="12" aria-hidden="true"><path d="${d}"/></svg>`), 24)}${number('FILTER', n, 'left:266px;top:256px')}`,
  mount(el, inst, host) {
    pick(el, inst, 'fmode');
    el.querySelector('hb-screen').paint = filterPainter(inst.p, () => ({ running: host.running, analyser: inst.dev?.analyser }));
  },
});
