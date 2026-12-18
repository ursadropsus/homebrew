// PITCH SHIFTER: black glass by Vantis Orbital. Two keys beside the screen move the copy one semitone at a time.
import { makeBody } from './body.js';
import { number, place } from './names.js';
import { pitchPainter } from '../painters.js';

const key = (way, y) => `<button class="slim nudge" data-way="${way}" aria-label="one semitone ${way > 0 ? 'up' : 'down'}" title="one semitone ${way > 0 ? 'up' : 'down'}" style="left:266px;top:${y}px;width:44px;height:30px"><svg viewBox="0 0 16 10" width="16" height="10" aria-hidden="true"><path d="${way > 0 ? 'M1 9 8 1 15 9Z' : 'M1 1 8 9 15 1Z'}"/></svg></button>`;
export default await makeBody('pitch', [12, 9], {
  extra: (L, n) => `<hb-screen px="2" led="crt" style="${place(L.screen)}"></hb-screen>${key(1, 56)}${key(-1, 92)}${number('PITCH SHIFTER', n, 'right:24px;top:224px')}`,
  mount(el, inst) {
    const { shift } = inst.p;
    for (const b of el.querySelectorAll('.nudge')) b.addEventListener('click', () => shift.set(shift.base + +b.dataset.way, 'ui'));
    el.querySelector('hb-screen').paint = pitchPainter(inst.p);
  },
});
