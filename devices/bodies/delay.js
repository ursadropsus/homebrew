// DELAY: a guitar pedal by Sundvakt, with an LED screen and a lamp that follows the echoes.
import { makeBody } from './body.js';
import { delayPainter, trackLevel } from '../painters.js';
import { DIVISIONS } from '../effects.js';

export default await makeBody('delay', [9, 14], {
  extra: (L, n) => `
    <hb-screen px="2" style="left:${L.screen.x}px;top:${L.screen.y}px;width:${L.screen.w}px;height:${L.screen.h}px"></hb-screen>
    <span class="number" aria-label="DELAY ${n}" style="right:${L.size[0] - 146}px;top:367px">no. ${n}</span>`,
  mount(el, inst, host) {
    const { p } = inst, calm = matchMedia('(prefers-reduced-motion: reduce)'), lit = el.querySelector('.lit');
    const level = inst.level = trackLevel(() => (inst.on() ? inst.dev?.echoes : null));
    const paint = delayPainter(p, () => DIVISIONS[p.time.option] * 15 / host.tempo.value, () => host.tempo.value);
    let shown = null;
    el.querySelector('hb-screen').paint = (...a) => {
      paint(...a);
      // the lamp: off, dim while the machine is stopped, and brighter with every echo
      const v = !p.on.value ? 0 : !inst.on() ? 0.3 : calm.matches ? 0.8 : 0.5 + 0.5 * level(), s = v.toFixed(2);
      if (s !== shown) { shown = s; lit.style.opacity = s; }
    };
  },
});
